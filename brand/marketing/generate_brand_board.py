"""Generates the BarangayForesight Brand Identity & Color Palette Board PNG (1600x1000).

Renders a crisp, print- and GitHub-ready marketing sheet using headless Chrome
with embedded SVG lockups, icon scale strip, Material Design 3 color swatches,
typography specimen, and SaaS motion cues.
"""

from __future__ import annotations

import os
import subprocess
import tempfile
import time
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parents[1]
SVG_DIR = REPO / "brand" / "logo" / "svg"
DOCS_OUT = REPO / "docs" / "brand-identity-board.png"
LOCAL_OUT = ROOT / "brand-identity-board.png"

CHROME_CANDIDATES = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
]


def find_browser() -> str:
    for path in CHROME_CANDIDATES:
        if os.path.exists(path):
            return path
    raise FileNotFoundError("Chrome or Edge executable not found.")


def read_svg(name: str, id_prefix: str = "") -> str:
    txt = (SVG_DIR / name).read_text(encoding="utf-8")
    if id_prefix:
        for old_id in (
            "bf-bg-grad",
            "bf-glow-grad",
            "bf-mint-grad",
            "bf-gold-grad",
            "bf-squircle-clip",
        ):
            txt = txt.replace(old_id, f"{id_prefix}-{old_id}")
    return txt


def build_html() -> str:
    horiz_light = read_svg("barangayforesight-horizontal.svg")
    horiz_dark = read_svg("barangayforesight-horizontal-dark.svg")
    mark_120 = read_svg("barangayforesight-mark.svg", "m120")
    mark_64 = read_svg("barangayforesight-mark.svg", "m64")
    mark_40 = read_svg("barangayforesight-mark.svg", "m40")
    mark_24 = read_svg("barangayforesight-mark.svg", "m24")
    mark_16 = read_svg("barangayforesight-mark.svg", "m16")
    trans_svg = read_svg("barangayforesight-mark-transparent.svg")

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{
    width: 1600px;
    height: 1000px;
    overflow: hidden;
    background: #F6F7F4;
    color: #171D1B;
    font-family: "Roboto", system-ui, sans-serif;
  }}
  .board {{
    width: 1600px;
    height: 1000px;
    padding: 28px 40px 28px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }}
  .top-meta {{
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    border-bottom: 2px solid #DBE0D7;
    padding-bottom: 12px;
  }}
  .top-meta h1 {{
    font-size: 22px;
    font-weight: 700;
    letter-spacing: -0.3px;
    color: #171D1B;
  }}
  .top-meta h1 span {{
    color: #0D5C54;
  }}
  .top-meta .meta-right {{
    font-family: "JetBrains Mono", monospace;
    font-size: 13px;
    font-weight: 600;
    color: #48645F;
    background: #E9ECE6;
    padding: 6px 14px;
    border-radius: 999px;
  }}
  .lockup-row {{
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 18px;
    height: 196px;
  }}
  .card {{
    background: #FFFFFF;
    border: 1px solid #D3DCD8;
    border-radius: 22px;
    padding: 22px 26px;
    position: relative;
  }}
  .card-dark {{
    background: #0E1715;
    border: 1px solid #213631;
    color: #F6F7F4;
  }}
  .label {{
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 1.4px;
    text-transform: uppercase;
    color: #48645F;
    margin-bottom: 10px;
  }}
  .card-dark .label {{
    color: #8DD4CA;
  }}
  .lockup-box {{
    display: flex;
    align-items: center;
    justify-content: center;
    height: 146px;
  }}
  .lockup-box svg {{
    width: auto;
    height: 136px;
    max-width: 100%;
    display: block;
  }}
  .middle-row {{
    display: grid;
    grid-template-columns: 540px 1fr;
    gap: 18px;
    height: 382px;
  }}
  .scale-grid {{
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 10px;
    padding: 22px 8px 14px;
    border-bottom: 1px solid #E2E6DE;
  }}
  .scale-item {{
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }}
  .scale-item svg {{
    display: block;
  }}
  .scale-item span {{
    font-family: "JetBrains Mono", monospace;
    font-size: 11px;
    font-weight: 600;
    color: #3F4946;
  }}
  .trans-strip {{
    display: flex;
    align-items: center;
    gap: 18px;
    margin-top: 18px;
    padding: 14px 18px;
    border-radius: 16px;
    background: #F1F3EE;
    border: 1px dashed #BFC9C5;
  }}
  .trans-strip svg {{
    width: 96px;
    height: 96px;
    flex-shrink: 0;
  }}
  .trans-strip h3 {{
    font-size: 15px;
    font-weight: 700;
    color: #171D1B;
    margin-bottom: 4px;
  }}
  .trans-strip p {{
    font-size: 12.5px;
    line-height: 1.45;
    color: #3F4946;
  }}
  .swatch-grid {{
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 14px;
    margin-top: 6px;
  }}
  .swatch {{
    border-radius: 16px;
    overflow: hidden;
    border: 1px solid #D3DCD8;
    background: #FFFFFF;
    display: flex;
    flex-direction: column;
    height: 138px;
  }}
  .swatch-color {{
    flex: 1;
    display: flex;
    align-items: flex-end;
    justify-content: flex-end;
    padding: 8px 10px;
    font-family: "JetBrains Mono", monospace;
    font-size: 11px;
    font-weight: 700;
  }}
  .swatch-info {{
    padding: 9px 12px 10px;
    background: #FFFFFF;
  }}
  .swatch-info strong {{
    display: block;
    font-size: 13px;
    font-weight: 700;
    color: #171D1B;
  }}
  .swatch-info span {{
    display: block;
    font-size: 11.5px;
    color: #3F4946;
    margin-top: 2px;
  }}
  .bottom-row {{
    display: grid;
    grid-template-columns: 1.15fr 0.85fr;
    gap: 18px;
    flex: 1;
  }}
  .type-grid {{
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 18px;
    margin-top: 4px;
    align-items: center;
  }}
  .type-sample h2 {{
    font-size: 34px;
    font-weight: 700;
    letter-spacing: -0.8px;
    color: #171D1B;
    line-height: 1.1;
  }}
  .type-sample .sub {{
    margin-top: 6px;
    font-size: 13px;
    color: #3F4946;
  }}
  .mono-card {{
    background: #F1F3EE;
    border-radius: 16px;
    padding: 16px 18px;
    border: 1px solid #D3DCD8;
  }}
  .mono-card .mono-big {{
    font-family: "JetBrains Mono", monospace;
    font-size: 24px;
    font-weight: 700;
    color: #0D5C54;
    font-variant-numeric: tabular-nums;
  }}
  .mono-card .mono-row {{
    display: flex;
    justify-content: space-between;
    font-family: "JetBrains Mono", monospace;
    font-size: 12px;
    color: #3F4946;
    margin-top: 8px;
    padding-top: 8px;
    border-top: 1px solid #D3DCD8;
  }}
  .motion-row {{
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
    margin-top: 8px;
  }}
  .motion-step {{
    background: #F1F3EE;
    border-radius: 14px;
    padding: 14px 14px 12px;
    border: 1px solid #D3DCD8;
  }}
  .motion-num {{
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    border-radius: 999px;
    background: #0D5C54;
    color: #FFFFFF;
    font-family: "JetBrains Mono", monospace;
    font-size: 12px;
    font-weight: 700;
    margin-bottom: 8px;
  }}
  .motion-step strong {{
    display: block;
    font-size: 14px;
    color: #171D1B;
  }}
  .motion-step p {{
    font-size: 11.5px;
    line-height: 1.4;
    color: #3F4946;
    margin-top: 4px;
  }}
  .s-128 svg {{ width: 120px; height: 120px; }}
  .s-64 svg {{ width: 64px; height: 64px; }}
  .s-40 svg {{ width: 40px; height: 40px; }}
  .s-24 svg {{ width: 24px; height: 24px; }}
  .s-16 svg {{ width: 16px; height: 16px; }}
</style>
</head>
<body>
  <div class="board">
    <div class="top-meta">
      <h1>Barangay<span>Foresight</span> brand identity and color palette</h1>
      <div class="meta-right">v0.6.1-beta  |  Material Design 3  |  Team Pew Pew</div>
    </div>

    <div class="lockup-row">
      <div class="card">
        <div class="label">Primary horizontal lockup (light surface)</div>
        <div class="lockup-box">{horiz_light}</div>
      </div>
      <div class="card card-dark">
        <div class="label">Primary horizontal lockup (dark surface)</div>
        <div class="lockup-box">{horiz_dark}</div>
      </div>
    </div>

    <div class="middle-row">
      <div class="card">
        <div class="label">Icon scale and print emblem</div>
        <div class="scale-grid">
          <div class="scale-item s-128">{mark_120}<span>120px hero</span></div>
          <div class="scale-item s-64">{mark_64}<span>64px</span></div>
          <div class="scale-item s-40">{mark_40}<span>40px nav</span></div>
          <div class="scale-item s-24">{mark_24}<span>24px</span></div>
          <div class="scale-item s-16">{mark_16}<span>16px tab</span></div>
        </div>
        <div class="trans-strip">
          {trans_svg}
          <div>
            <h3>Stepped hall silhouette and beacon star</h3>
            <p>Models the real stepped barangay hall facade with twin mint pilasters, an open gold civic arch portal, and a compass beacon star. Clean vector layers stay sharp in print, favicons, and 4K video.</p>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="label">Color palette (Material Design 3 tokens)</div>
        <div class="swatch-grid">
          <div class="swatch">
            <div class="swatch-color" style="background:#0D5C54;color:#FFFFFF;">#0D5C54</div>
            <div class="swatch-info"><strong>Civic Teal</strong><span>Primary actions, trust, verified bars</span></div>
          </div>
          <div class="swatch">
            <div class="swatch-color" style="background:#B9EFE6;color:#00201C;">#B9EFE6</div>
            <div class="swatch-info"><strong>Mint Container</strong><span>Add paper CTA, intact status pills</span></div>
          </div>
          <div class="swatch">
            <div class="swatch-color" style="background:#D99B26;color:#1C1100;">#D99B26 / #8B5B00</div>
            <div class="swatch-info"><strong>Foresight Gold</strong><span>Portal arch, beacon star, warnings</span></div>
          </div>
          <div class="swatch">
            <div class="swatch-color" style="background:#BA1A1A;color:#FFFFFF;">#BA1A1A</div>
            <div class="swatch-info"><strong>Alert Crimson</strong><span>Overdrafts and file change alerts</span></div>
          </div>
          <div class="swatch">
            <div class="swatch-color" style="background:#F6F7F4;color:#171D1B;border-bottom:1px solid #E2E6DE;">#F6F7F4 / #E9ECE6</div>
            <div class="swatch-info"><strong>Warm Stone</strong><span>Paper-like surface and nav rail</span></div>
          </div>
          <div class="swatch">
            <div class="swatch-color" style="background:#171D1B;color:#FFFFFF;">#171D1B</div>
            <div class="swatch-info"><strong>Charcoal Ink</strong><span>High-contrast body and titles</span></div>
          </div>
        </div>
      </div>
    </div>

    <div class="bottom-row">
      <div class="card">
        <div class="label">Typography pairing</div>
        <div class="type-grid">
          <div class="type-sample">
            <h2>Roboto Bold</h2>
            <p class="sub">Aa Bb Cc 1234567890. Used for clear headings, plain-language labels, and fast reading on desktop, mobile, and printed A4 briefs.</p>
          </div>
          <div class="mono-card">
            <div class="mono-big">PHP 5,118,897.00</div>
            <div class="mono-row">
              <span>JetBrains Mono</span>
              <span>DV-2026-014  |  v1 to v2</span>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="label">SaaS motion system (3 beats)</div>
        <div class="motion-row">
          <div class="motion-step">
            <div class="motion-num">1</div>
            <strong>Build</strong>
            <p>Wings, eaves, portico, arch, and beacon assemble cleanly in 600ms.</p>
          </div>
          <div class="motion-step">
            <div class="motion-num">2</div>
            <strong>Pulse</strong>
            <p>Radar arcs breathe smoothly while loading cards run a sliding bar.</p>
          </div>
          <div class="motion-step">
            <div class="motion-num">3</div>
            <strong>Verify</strong>
            <p>Budget checks and tamper scans snap into clear teal or crimson pills.</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>"""


def main() -> None:
    browser = find_browser()
    html = build_html()
    html_out = ROOT / "brand-identity-board.html"
    html_out.write_text(html, encoding="utf-8")

    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        user_dir = tmp_path / "profile"
        user_dir.mkdir(exist_ok=True)
        raw_shot = tmp_path / "raw.png"
        url = html_out.as_uri()
        ps_cmd = (
            f'Start-Process -FilePath "{browser}" -ArgumentList '
            f'@("--headless=new","--disable-gpu","--user-data-dir=`"{user_dir}`"",'
            f'"--window-size=1600,1140","--screenshot=`"{raw_shot}`"","{url}") -Wait'
        )
        res = subprocess.run(
            ["powershell", "-NoProfile", "-Command", ps_cmd],
            capture_output=True,
            text=True,
            timeout=30,
        )
        for _ in range(30):
            if raw_shot.exists() and raw_shot.stat().st_size > 0:
                break
            time.sleep(0.1)
        if not raw_shot.exists():
            raise RuntimeError(
                f"Board capture failed (rc={res.returncode}): {res.stderr[:400]}"
            )

        im = Image.open(raw_shot).convert("RGB").crop((0, 0, 1600, 1000))
        DOCS_OUT.parent.mkdir(parents=True, exist_ok=True)
        LOCAL_OUT.parent.mkdir(parents=True, exist_ok=True)
        im.save(DOCS_OUT, "PNG", optimize=True)
        im.save(LOCAL_OUT, "PNG", optimize=True)
        print(f"SAVED_BOARD={DOCS_OUT} ({im.size[0]}x{im.size[1]})")


if __name__ == "__main__":
    main()
