"""Extracts clean transparent-background PNG cutouts from Nano Banana studio plates.

Uses border flood-fill matting (with int32 luminance math and soft shadow alpha
feathering) so white architectural eaves, walls, and highlights INSIDE the
building stay 100% opaque while the exterior uniform studio white background
becomes clean alpha transparency with smooth edges.
"""

from __future__ import annotations

import os
from collections import deque

import numpy as np
from PIL import Image, ImageFilter

DIR = os.path.dirname(os.path.abspath(__file__))


def remove_exterior_white_bg(
    src_path: str,
    dst_path: str,
    white_thresh: int = 238,
    sat_thresh: int = 18,
    trim_pad: int = 20,
) -> tuple[int, int]:
    img = Image.open(src_path).convert("RGBA")
    arr = np.array(img)
    h, w, _ = arr.shape

    rgb = arr[:, :, :3].astype(np.int32)
    max_c = rgb.max(axis=2)
    min_c = rgb.min(axis=2)
    sat = max_c - min_c
    lum = (rgb[:, :, 0] * 299 + rgb[:, :, 1] * 587 + rgb[:, :, 2] * 114) // 1000

    # Candidate exterior background pixels: near-white and low-saturation
    bg_candidate = (lum >= white_thresh) & (sat <= sat_thresh)

    # Flood-fill from all 4 borders so interior white roofs/walls stay 100% solid
    exterior = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()

    for x in range(w):
        if bg_candidate[0, x] and not exterior[0, x]:
            exterior[0, x] = True
            q.append((0, x))
        if bg_candidate[h - 1, x] and not exterior[h - 1, x]:
            exterior[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(h):
        if bg_candidate[y, 0] and not exterior[y, 0]:
            exterior[y, 0] = True
            q.append((y, 0))
        if bg_candidate[y, w - 1] and not exterior[y, w - 1]:
            exterior[y, w - 1] = True
            q.append((y, w - 1))

    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not exterior[ny, nx] and bg_candidate[ny, nx]:
                exterior[ny, nx] = True
                q.append((ny, nx))

    alpha = np.where(exterior, 0, 255).astype(np.uint8)

    # Expand 2px into faint neutral ground shadow directly touching exterior so no harsh white/gray rim appears
    soft_shadow_candidate = (~exterior) & (lum >= 218) & (sat <= 12)
    shadow_touch = np.zeros((h, w), dtype=bool)
    sq: deque[tuple[int, int, int]] = deque()
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            if soft_shadow_candidate[y, x] and (
                exterior[y - 1, x] or exterior[y + 1, x] or exterior[y, x - 1] or exterior[y, x + 1]
            ):
                shadow_touch[y, x] = True
                sq.append((y, x, 0))
    while sq:
        cy, cx, dist = sq.popleft()
        if dist >= 55:
            continue
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not exterior[ny, nx] and not shadow_touch[ny, nx] and soft_shadow_candidate[ny, nx]:
                shadow_touch[ny, nx] = True
                sq.append((ny, nx, dist + 1))

    if np.any(shadow_touch):
        # Convert soft white-background shadow into true translucent dark shadow alpha
        sh_lum = lum[shadow_touch].astype(np.float32)
        sh_alpha = np.clip((244.0 - sh_lum) * 2.2, 0.0, 90.0).astype(np.uint8)
        alpha[shadow_touch] = sh_alpha
        # Darken shadow RGB so it tints whatever backdrop sits underneath cleanly
        arr[shadow_touch, 0] = 28
        arr[shadow_touch, 1] = 44
        arr[shadow_touch, 2] = 42

    # Crisp 0.8px anti-aliased silhouette edge
    alpha_img = Image.fromarray(alpha, mode="L").filter(ImageFilter.GaussianBlur(radius=0.7))
    alpha_arr = np.array(alpha_img)
    alpha_arr[exterior] = 0
    alpha_arr[(~exterior) & (~shadow_touch) & (alpha_arr > 210)] = 255

    arr[:, :, 3] = alpha_arr
    out = Image.fromarray(arr, mode="RGBA")

    bbox = out.getbbox()
    if bbox:
        x0 = max(0, bbox[0] - trim_pad)
        y0 = max(0, bbox[1] - trim_pad)
        x1 = min(w, bbox[2] + trim_pad)
        y1 = min(h, bbox[3] + trim_pad)
        out = out.crop((x0, y0, x1, y1))

    out.save(dst_path, "PNG", optimize=True)
    return out.size


def split_props_sheet(src_path: str, left_dst: str, right_dst: str) -> None:
    """Split the 2-object props plate cleanly into two individual transparent cutouts."""
    full_tmp = os.path.join(DIR, "_tmp_props_cutout.png")
    remove_exterior_white_bg(src_path, full_tmp, white_thresh=238, sat_thresh=18, trim_pad=0)
    im = Image.open(full_tmp).convert("RGBA")
    arr = np.array(im)
    w, h = im.size
    col_alpha = arr[:, :, 3].max(axis=0)

    mid_start, mid_end = int(w * 0.30), int(w * 0.70)
    empty_cols = [x for x in range(mid_start, mid_end) if col_alpha[x] < 10]
    split_x = empty_cols[len(empty_cols) // 2] if empty_cols else w // 2

    left = im.crop((0, 0, split_x, h))
    right = im.crop((split_x, 0, w, h))

    for part, path in ((left, left_dst), (right, right_dst)):
        bb = part.getbbox()
        if bb:
            pad = 16
            part = part.crop(
                (
                    max(0, bb[0] - pad),
                    max(0, bb[1] - pad),
                    min(part.width, bb[2] + pad),
                    min(part.height, bb[3] + pad),
                )
            )
        part.save(path, "PNG", optimize=True)

    if os.path.exists(full_tmp):
        os.remove(full_tmp)


def main() -> None:
    hall_src = os.path.join(DIR, "layer-02-barangay-hall-3d.png")
    props_src = os.path.join(DIR, "layer-03-floating-props-3d.png")

    if os.path.exists(hall_src):
        sz = remove_exterior_white_bg(
            hall_src, os.path.join(DIR, "layer-02-barangay-hall-cutout.png")
        )
        print("CUTOUT hall:", sz)

    if os.path.exists(props_src):
        split_props_sheet(
            props_src,
            os.path.join(DIR, "layer-03a-shield-radar-cutout.png"),
            os.path.join(DIR, "layer-03b-civic-card-cutout.png"),
        )
        print("CUTOUT props split into shield + civic card")


if __name__ == "__main__":
    main()
