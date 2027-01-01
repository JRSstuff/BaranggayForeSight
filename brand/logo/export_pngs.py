"""Rasterizes all BarangayForesight layered SVG logos to crisp multi-size PNGs.

Uses headless Chrome (with true RGBA alpha via --default-background-color=00000000
and pathlib file URI) to render exact SVG typography, gradients, and shapes at
every icon, app, print, and 4K SaaS video resolution. Also creates a tactile
3D-shaded badge render (layer-04-logo-3d-cutout.png) for the SaaS video pack.
"""

from __future__ import annotations

import base64
import os
import subprocess
import tempfile
import time
from typing import List, Tuple

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.abspath(__file__))
SVG_DIR = os.path.join(ROOT, "svg")
PNG_DIR = os.path.join(ROOT, "png")
NANO_DIR = os.path.join(os.path.dirname(ROOT), "nano-banana")
os.makedirs(PNG_DIR, exist_ok=True)
os.makedirs(NANO_DIR, exist_ok=True)

CHROME_CANDIDATES = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
]


def find_browser() -> str:
    for path in CHROME_CANDIDATES:
        if os.path.exists(path):
            return path
    raise FileNotFoundError("Chrome or Edge executable not found for SVG rasterization.")


def _capture_svg_on_bg(
    browser: str,
    svg_text: str,
    width: int,
    height: int,
    bg_css: str,
) -> Image.Image:
    html = f"""<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  * {{ margin: 0; padding: 0; box-sizing: border-box; }}
  html, body {{
    width: {width}px;
    height: {height}px;
    overflow: hidden;
    background: {bg_css};
  }}
  svg {{
    width: {width}px;
    height: {height}px;
    display: block;
  }}
</style>
</head>
<body>{svg_text}</body>
</html>"""

    with tempfile.TemporaryDirectory() as tmp:
        user_dir = os.path.join(tmp, "profile")
        raw_shot = os.path.join(tmp, "raw.png")
        os.makedirs(user_dir, exist_ok=True)
        b64 = base64.b64encode(html.encode("utf-8")).decode("ascii")
        url = f"data:text/html;base64,{b64}"

        win_h = height + 140
        ps_cmd = (
            f'Start-Process -FilePath "{browser}" -ArgumentList '
            f'@("--headless=new","--disable-gpu","--user-data-dir=`"{user_dir}`"",'
            f'"--window-size={width},{win_h}","--screenshot=`"{raw_shot}`"","{url}") '
            f'-Wait'
        )
        res = subprocess.run(
            ["powershell", "-NoProfile", "-Command", ps_cmd],
            capture_output=True,
            text=True,
        )
        for _ in range(25):
            if os.path.exists(raw_shot) and os.path.getsize(raw_shot) > 0:
                break
            time.sleep(0.1)
        if not os.path.exists(raw_shot):
            raise RuntimeError(
                f"Chrome screenshot failed (rc={res.returncode}): {res.stderr[:400]}"
            )
        return Image.open(raw_shot).convert("RGB").crop((0, 0, width, height))


def render_svg_png(
    browser: str,
    svg_path: str,
    out_path: str,
    width: int,
    height: int,
    bg_hex: str | None = None,
) -> None:
    svg_text = open(svg_path, "r", encoding="utf-8").read()
    if bg_hex is not None:
        im = _capture_svg_on_bg(browser, svg_text, width, height, bg_hex).convert("RGBA")
        im.save(out_path, "PNG", optimize=True)
        return

    # Lossless two-pass black + white difference matting for mathematically exact alpha
    black = np.array(_capture_svg_on_bg(browser, svg_text, width, height, "#000000"), dtype=np.float32)
    white = np.array(_capture_svg_on_bg(browser, svg_text, width, height, "#FFFFFF"), dtype=np.float32)

    # For pixel with premultiplied foreground F and alpha a:
    # black = F, white = F + 255*(1 - a) => 1 - a = (white - black) / 255
    diff = np.clip(white - black, 0.0, 255.0)
    alpha_f = np.clip(1.0 - (diff.mean(axis=2) / 255.0), 0.0, 1.0)
    alpha_u8 = np.round(alpha_f * 255.0).astype(np.uint8)

    fg = np.zeros_like(black)
    mask = alpha_f > 1e-4
    fg[mask] = np.clip(black[mask] / alpha_f[mask, None], 0.0, 255.0)

    rgba = np.dstack([np.round(fg).astype(np.uint8), alpha_u8])
    Image.fromarray(rgba, mode="RGBA").save(out_path, "PNG", optimize=True)


def build_3d_extruded_logo(mark_1024_path: str, out_path: str) -> None:
    """Create a tactile 3D extruded Civic Teal logo badge cutout for SaaS video intros."""
    base = Image.open(mark_1024_path).convert("RGBA").resize((720, 720), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (960, 960), (0, 0, 0, 0))
    ox, oy = 112, 74

    # Smooth unclipped studio elliptical contact shadow drawn directly on full canvas
    shadow_layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    sdraw = ImageDraw.Draw(shadow_layer)
    sdraw.ellipse((150, 818, 830, 892), fill=(13, 45, 42, 85))
    shadow_layer = shadow_layer.filter(ImageFilter.GaussianBlur(radius=28))
    canvas.alpha_composite(shadow_layer, (0, 0))

    # Stacked dark teal extrusion layers for real 3D slab depth
    alpha = base.split()[3]
    depth_steps = 26
    for step in range(depth_steps, 0, -1):
        shade_factor = 0.38 + 0.32 * (1.0 - step / depth_steps)
        r = int(13 * shade_factor)
        g = int(92 * shade_factor)
        b = int(84 * shade_factor)
        slab = Image.new("RGBA", base.size, (r, g, b, 255))
        slab.putalpha(alpha)
        dx = int(step * 0.55)
        dy = int(step * 0.95)
        canvas.alpha_composite(slab, (ox + dx, oy + dy))

    # Subtle glossy top highlight across upper half of the front face
    gloss = Image.new("RGBA", base.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(gloss)
    for y in range(base.height // 2):
        a = int(34 * (1.0 - y / (base.height / 2)))
        draw.line([(0, y), (base.width, y)], fill=(185, 239, 230, a))
    gloss.putalpha(ImageChops.multiply(gloss.split()[3], alpha))

    front = Image.alpha_composite(base, gloss)
    canvas.alpha_composite(front, (ox, oy))
    canvas.save(out_path, "PNG", optimize=True)


def main() -> None:
    browser = find_browser()
    mark_svg = os.path.join(SVG_DIR, "barangayforesight-mark.svg")
    trans_svg = os.path.join(SVG_DIR, "barangayforesight-mark-transparent.svg")
    dark_svg = os.path.join(SVG_DIR, "barangayforesight-mark-dark.svg")
    horiz_svg = os.path.join(SVG_DIR, "barangayforesight-horizontal.svg")
    horiz_dark_svg = os.path.join(SVG_DIR, "barangayforesight-horizontal-dark.svg")
    stack_svg = os.path.join(SVG_DIR, "barangayforesight-stacked.svg")

    mark_1024 = os.path.join(PNG_DIR, "logo-mark-1024.png")
    render_svg_png(browser, mark_svg, mark_1024, 1024, 1024)

    master_mark = Image.open(mark_1024).convert("RGBA")
    for sz in (16, 32, 48, 64, 128, 180, 192, 256, 512):
        master_mark.resize((sz, sz), Image.Resampling.LANCZOS).save(
            os.path.join(PNG_DIR, f"logo-mark-{sz}.png"), "PNG", optimize=True
        )

    trans_1024 = os.path.join(PNG_DIR, "logo-transparent-1024.png")
    render_svg_png(browser, trans_svg, trans_1024, 1024, 1024)
    master_trans = Image.open(trans_1024).convert("RGBA")
    for sz in (256, 512):
        master_trans.resize((sz, sz), Image.Resampling.LANCZOS).save(
            os.path.join(PNG_DIR, f"logo-transparent-{sz}.png"), "PNG", optimize=True
        )

    dark_1024 = os.path.join(PNG_DIR, "logo-dark-1024.png")
    render_svg_png(browser, dark_svg, dark_1024, 1024, 1024)
    Image.open(dark_1024).convert("RGBA").resize((512, 512), Image.Resampling.LANCZOS).save(
        os.path.join(PNG_DIR, "logo-dark-512.png"), "PNG", optimize=True
    )

    horiz_jobs: List[Tuple[int, int, str]] = [
        (2400, 640, "logo-horizontal-2400x640.png"),
        (1200, 320, "logo-horizontal-1200x320.png"),
        (600, 160, "logo-horizontal-600x160.png"),
    ]
    render_svg_png(browser, horiz_svg, os.path.join(PNG_DIR, horiz_jobs[0][2]), 2400, 640)
    master_horiz = Image.open(os.path.join(PNG_DIR, horiz_jobs[0][2])).convert("RGBA")
    for w, h, name in horiz_jobs[1:]:
        master_horiz.resize((w, h), Image.Resampling.LANCZOS).save(
            os.path.join(PNG_DIR, name), "PNG", optimize=True
        )

    horiz_dark_2400 = os.path.join(PNG_DIR, "logo-horizontal-dark-2400x640.png")
    render_svg_png(browser, horiz_dark_svg, horiz_dark_2400, 2400, 640)
    master_horiz_dark = Image.open(horiz_dark_2400).convert("RGBA")
    master_horiz_dark.resize((1200, 320), Image.Resampling.LANCZOS).save(
        os.path.join(PNG_DIR, "logo-horizontal-dark-1200x320.png"), "PNG", optimize=True
    )

    stack_1600 = os.path.join(PNG_DIR, "logo-stacked-1600.png")
    render_svg_png(browser, stack_svg, stack_1600, 1600, 1600)
    Image.open(stack_1600).convert("RGBA").resize((800, 800), Image.Resampling.LANCZOS).save(
        os.path.join(PNG_DIR, "logo-stacked-800.png"), "PNG", optimize=True
    )

    # 1920x1080 HD SaaS Video Intro Plate (warm stone #F6F7F4 background + centered horizontal logo)
    plate = Image.new("RGBA", (1920, 1080), (246, 247, 244, 255))
    h_fit = master_horiz.resize((1320, 352), Image.Resampling.LANCZOS)
    plate.alpha_composite(h_fit, ((1920 - 1320) // 2, (1080 - 352) // 2))
    plate.save(os.path.join(PNG_DIR, "video-intro-plate-1920x1080.png"), "PNG", optimize=True)

    # 3D extruded emblem cutout for the SaaS video layer pack
    build_3d_extruded_logo(mark_1024, os.path.join(NANO_DIR, "layer-04-logo-3d-cutout.png"))

    files = sorted(os.listdir(PNG_DIR))
    print(f"EXPORTED_PNG_COUNT={len(files)}")
    for fn in files:
        im = Image.open(os.path.join(PNG_DIR, fn))
        print(f"  {fn}: {im.size[0]}x{im.size[1]} mode={im.mode}")


if __name__ == "__main__":
    main()
