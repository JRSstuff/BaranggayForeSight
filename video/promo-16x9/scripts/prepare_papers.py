"""Copy and strictly sanitize two real field photos for the BarangayForesight 16:9 promo.

NEVER modifies source photos in the parent directory.
Outputs:
  video/promo-16x9/assets/papers/summary-misprint.jpg
  video/promo-16x9/assets/papers/court-notice-sample.jpg
  video/promo-16x9/assets/papers/paper-boxes.json
"""

import json
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

PARENT_DIR = r"C:\Users\BeboyPC\Downloads\innovatehack"
OUT_DIR = r"c:\Users\BeboyPC\Downloads\innovatehack\barangay-foresight\video\promo-16x9\assets\papers"
os.makedirs(OUT_DIR, exist_ok=True)

ARIAL = r"C:\Windows\Fonts\arial.ttf"
ARIAL_B = r"C:\Windows\Fonts\arialbd.ttf"
TIMES = r"C:\Windows\Fonts\times.ttf"
TIMES_B = r"C:\Windows\Fonts\timesbd.ttf"


def make_paper_patch(arr: np.ndarray, x0: int, y0: int, x1: int, y1: int, seed: int = 7) -> np.ndarray:
    """Create a smoothly blended paper-tone patch using bright percentiles to avoid dark ink streaks."""
    h, w, _ = arr.shape
    ring_t = np.percentile(arr[max(0, y0 - 18):max(1, y0 - 2), x0:x1], 88, axis=0)
    ring_b = np.percentile(arr[min(h - 1, y1 + 2):min(h, y1 + 18), x0:x1], 88, axis=0)
    # Smooth horizontally with a 1D box filter so adjacent columns blend seamlessly
    k = 15
    pad = k // 2
    def smooth1d(row: np.ndarray) -> np.ndarray:
        padded = np.pad(row, ((pad, pad), (0, 0)), mode="edge")
        out = np.empty_like(row)
        for c in range(3):
            out[:, c] = np.convolve(padded[:, c], np.ones(k) / k, mode="valid")
        return out
    ring_t = smooth1d(ring_t.astype(np.float32))
    ring_b = smooth1d(ring_b.astype(np.float32))
    ph = y1 - y0
    pw = x1 - x0
    grad_y = np.linspace(0.0, 1.0, ph, dtype=np.float32)[:, None, None]
    patch = ring_t[None, :, :] * (1.0 - grad_y) + ring_b[None, :, :] * grad_y
    rng = np.random.default_rng(seed)
    grain = rng.normal(0.0, 1.8, size=(ph, pw, 3)).astype(np.float32)
    return np.clip(patch + grain, 0, 255).astype(np.uint8)


def paste_patch(im: Image.Image, box: tuple[int, int, int, int], seed: int = 7, feather: int = 5) -> None:
    arr = np.asarray(im, dtype=np.float32)
    x0, y0, x1, y1 = box
    patch = make_paper_patch(arr, x0, y0, x1, y1, seed=seed)
    pw, ph = x1 - x0, y1 - y0
    mask = Image.new("L", (pw, ph), 255)
    dr = ImageDraw.Draw(mask)
    if feather > 0:
        dr.rectangle([0, 0, pw - 1, ph - 1], outline=0, width=feather)
        mask = mask.filter(ImageFilter.GaussianBlur(radius=feather))
    im.paste(Image.fromarray(patch), (x0, y0), mask)


def draw_rotated_text(
    im: Image.Image,
    xy: tuple[int, int],
    text: str,
    font: ImageFont.FreeTypeFont,
    fill: tuple[int, int, int] = (28, 30, 34),
    angle: float = 0.0,
    anchor: str = "lt",
    underline: bool = False,
) -> tuple[int, int, int, int]:
    """Draw slightly rotated text onto `im` and return its tight axis-aligned bounding box."""
    tmp = Image.new("RGBA", (900, 180), (0, 0, 0, 0))
    td = ImageDraw.Draw(tmp)
    pad_x, pad_y = 40, 40
    bbox = td.textbbox((pad_x, pad_y), text, font=font, anchor="lt")
    td.text((pad_x, pad_y), text, font=font, fill=(*fill, 238), anchor="lt")
    if underline:
        uy = bbox[3] + 2
        td.line([(bbox[0], uy), (bbox[2], uy)], fill=(*fill, 220), width=2)
    # Trim around text
    crop = tmp.crop((bbox[0] - 6, bbox[1] - 6, bbox[2] + 6, bbox[3] + 10))
    rot = crop.rotate(angle, resample=Image.BICUBIC, expand=True)
    rw, rh = rot.size
    if anchor == "mt":
        px, py = xy[0] - rw // 2, xy[1]
    elif anchor == "mm":
        px, py = xy[0] - rw // 2, xy[1] - rh // 2
    else:
        px, py = xy[0], xy[1]
    im.paste(rot, (px, py), rot)
    return (px + 4, py + 4, px + rw - 4, py + rh - 4)


def sanitize_summary() -> dict:
    src = os.path.join(PARENT_DIR, "958276188_3103492336670721_1781291470060268768_n.jpg")
    im = Image.open(src).convert("RGB")
    w, h = im.size

    # Cover real top barangay seal (left) & city seal (right) subtly with soft blur
    for sbox in [(100, 82, 265, 212), (885, 58, 1060, 190)]:
        region = im.crop(sbox).filter(ImageFilter.GaussianBlur(radius=16))
        im.paste(region, sbox[:2])

    # Cover top header text (Barangay No. 1, street, mobile numbers)
    paste_patch(im, (270, 178, 928, 310), seed=11, feather=6)
    draw_rotated_text(
        im, (600, 208), "BARANGAY POBLACION UNO (SAMPLE)",
        ImageFont.truetype(ARIAL_B, 28), fill=(36, 40, 44), angle=1.8, anchor="mt"
    )
    draw_rotated_text(
        im, (600, 244), "Sample District, Sample City, Philippines",
        ImageFont.truetype(ARIAL, 18), fill=(48, 52, 56), angle=1.8, anchor="mt"
    )
    draw_rotated_text(
        im, (600, 268), "Mobile No. 0917-555-0100 (Sample)",
        ImageFont.truetype(ARIAL, 17), fill=(48, 52, 56), angle=1.8, anchor="mt"
    )

    # Cover mid-header "BARANGAY NO. 1"
    paste_patch(im, (430, 404, 690, 452), seed=12, feather=5)
    draw_rotated_text(
        im, (560, 412), "BARANGAY POBLACION UNO (SAMPLE)",
        ImageFont.truetype(ARIAL_B, 20), fill=(38, 42, 46), angle=1.6, anchor="mt"
    )

    # Cover bottom-left real Treasurer name
    paste_patch(im, (100, 1435, 355, 1492), seed=13, feather=4)
    draw_rotated_text(
        im, (118, 1456), "SAMPLE TREASURER",
        ImageFont.truetype(ARIAL_B, 17), fill=(35, 38, 42), angle=1.2, underline=True
    )

    # Cover bottom-right real Punong Barangay name
    paste_patch(im, (570, 1418, 845, 1478), seed=14, feather=4)
    draw_rotated_text(
        im, (592, 1440), "SAMPLE PUNONG BARANGAY",
        ImageFont.truetype(ARIAL_B, 16), fill=(35, 38, 42), angle=1.0, underline=True
    )

    out_path = os.path.join(OUT_DIR, "summary-misprint.jpg")
    im.save(out_path, quality=92)
    print(f"Saved {out_path} ({w}x{h})")

    # Return normalized highlight box for the real printed misprint row:
    # "TOTAL BUDGETARY APPROPRIATION | 80,000.00"
    return {
        "image": "assets/papers/summary-misprint.jpg",
        "width": w,
        "height": h,
        "misprintRow": [108 / w, 1304 / h, (1108 - 108) / w, (1374 - 1304) / h],
        "laptopRow": [108 / w, 1270 / h, (1108 - 108) / w, (1304 - 1270) / h],
        "misprintAmount": [755 / w, 1308 / h, (915 - 755) / w, (1356 - 1308) / h],
    }


def sanitize_court_notice() -> dict:
    src = os.path.join(PARENT_DIR, "958747252_2107602483436089_7589712336143474352_n.jpg")
    im = Image.open(src).convert("RGB")
    w, h = im.size

    # Slight paper angle clockwise in original photo -> text rotated -2.6 deg? Wait:
    # Left side of text is slightly HIGHER than right side ("E-mail" at y~490, "Contact No" at y~515),
    # which in PIL rotate (CCW positive) means angle ≈ -2.3 deg!
    ang = -2.3

    # Cover real city line ("Cagayan de Oro City")
    paste_patch(im, (485, 486, 725, 518), seed=20, feather=4)
    draw_rotated_text(
        im, (605, 488), "Sample City",
        ImageFont.truetype(TIMES, 22), fill=(36, 36, 40), angle=ang, anchor="mt"
    )

    # Cover real E-mail + Contact No. line cleanly including stray left "E-mail"
    paste_patch(im, (335, 480, 905, 550), seed=21, feather=5)
    draw_rotated_text(
        im, (605, 480), "Sample City",
        ImageFont.truetype(TIMES, 22), fill=(36, 36, 40), angle=ang, anchor="mt"
    )
    b_lbl_e = draw_rotated_text(
        im, (350, 506), "E-mail:",
        ImageFont.truetype(ARIAL, 15), fill=(38, 38, 42), angle=ang
    )
    b_email = draw_rotated_text(
        im, (b_lbl_e[2] + 4, 508), "sample.court@example.gov.ph",
        ImageFont.truetype(ARIAL, 15), fill=(32, 62, 118), angle=ang, underline=True
    )
    b_lbl_p = draw_rotated_text(
        im, (b_email[2] + 10, 517), "Contact No.:",
        ImageFont.truetype(ARIAL, 15), fill=(38, 38, 42), angle=ang
    )
    b_phone = draw_rotated_text(
        im, (b_lbl_p[2] + 5, 521), "0917-555-0148",
        ImageFont.truetype(ARIAL, 15), fill=(34, 36, 40), angle=ang
    )

    # Cover real CRIM CASE NO.
    paste_patch(im, (748, 568, 955, 608), seed=22, feather=4)
    b_case = draw_rotated_text(
        im, (754, 574), "M-CDO-26-00000-CR",
        ImageFont.truetype(ARIAL, 16), fill=(34, 36, 40), angle=ang
    )

    # Cover real Accused name ("RODRIGO MERCID RADOC")
    paste_patch(im, (256, 616, 510, 662), seed=23, feather=4)
    b_name = draw_rotated_text(
        im, (268, 625), "JUAN DELA CRUZ",
        ImageFont.truetype(ARIAL_B, 18), fill=(34, 36, 40), angle=ang
    )

    # Replace full WHEREAS paragraph cleanly so zero ghosting or real judge/city/address leaks
    paste_patch(im, (242, 742, 932, 956), seed=24, feather=6)
    whereas_lines = [
        "WHEREAS, by virtue of the Writ of Execution, issued in the above-entitled case by the",
        "Hon. PRESIDING JUDGE (SAMPLE), MTCC Judge Branch 3, Sample City, in favor of",
        "the plaintiff and against the accused, to satisfy the amount of ONE HUNDRED TEN",
        "THOUSAND AND THIRTY (Php 110,030.00) PESOS Only as principal obligation, all in",
        "Philippine currency and other lawful fees in the service of the execution. The",
        "undersigned announces that on September 7, 2026 at 10:00 o'clock in the morning or",
        "soon thereafter, at the entrance of the Sample Hall of Justice, Sample Civic Ave.,",
        "Sample City, he will SELL at public auction to the highest buyer/bidders in CASH the",
        "personal property described to wit:",
    ]
    wy = 746
    for idx, line in enumerate(whereas_lines):
        draw_rotated_text(
            im, (254, wy + idx * 22), line,
            ImageFont.truetype(ARIAL, 15), fill=(36, 36, 40), angle=ang
        )

    # Cover remaining "Cagayan de Oro" mention in "Let this notice..." paragraph
    paste_patch(im, (218, 1140, 922, 1206), seed=26, feather=5)
    draw_rotated_text(
        im, (226, 1144), "Let this notice of auction sale be posted in conspicuous places in Sample City",
        ImageFont.truetype(ARIAL, 15), fill=(36, 36, 40), angle=ang
    )
    draw_rotated_text(
        im, (226, 1166), "and in the place where the auction takes place.",
        ImageFont.truetype(ARIAL, 15), fill=(36, 36, 40), angle=ang
    )
    # Cover stray "Cagayan" tail on right edge
    paste_patch(im, (845, 1152, 922, 1206), seed=28, feather=4)

    # Cover closing date line cleanly
    paste_patch(im, (216, 1222, 570, 1265), seed=27, feather=4)
    draw_rotated_text(
        im, (226, 1230), "Sample City, August 27, 2026.",
        ImageFont.truetype(ARIAL, 15), fill=(38, 38, 42), angle=ang
    )

    # Cover real Sheriff name + handwritten signature
    paste_patch(im, (662, 1252, 922, 1368), seed=25, feather=6)
    draw_rotated_text(
        im, (790, 1296), "SHERIFF III (SAMPLE)",
        ImageFont.truetype(ARIAL_B, 16), fill=(34, 36, 40), angle=ang, anchor="mt"
    )
    draw_rotated_text(
        im, (790, 1320), "Deputy Sheriff",
        ImageFont.truetype(ARIAL, 15), fill=(48, 50, 54), angle=ang, anchor="mt"
    )

    out_path = os.path.join(OUT_DIR, "court-notice-sample.jpg")
    im.save(out_path, quality=92)
    print(f"Saved {out_path} ({w}x{h})")

    def norm(box: tuple[int, int, int, int], pad: int = 8) -> list[float]:
        x0, y0, x1, y1 = box
        return [
            round(max(0, x0 - pad) / w, 4),
            round(max(0, y0 - pad) / h, 4),
            round((min(w, x1 + pad) - max(0, x0 - pad)) / w, 4),
            round((min(h, y1 + pad) - max(0, y0 - pad)) / h, 4),
        ]

    return {
        "image": "assets/papers/court-notice-sample.jpg",
        "width": w,
        "height": h,
        "redactions": [
            {"id": "email", "label": "[EMAIL HIDDEN]", "box": norm(b_email, 8)},
            {"id": "phone", "label": "[PHONE HIDDEN]", "box": norm(b_phone, 8)},
            {"id": "caseNo", "label": "[CASE NO. HIDDEN]", "box": norm(b_case, 8)},
            {"id": "name", "label": "[NAME HIDDEN]", "box": norm(b_name, 10)},
        ],
    }


def main() -> None:
    summary = sanitize_summary()
    court = sanitize_court_notice()
    out_json = os.path.join(OUT_DIR, "paper-boxes.json")
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump({"summary": summary, "court": court}, f, indent=2)
    print(f"Saved {out_json}")


if __name__ == "__main__":
    main()
