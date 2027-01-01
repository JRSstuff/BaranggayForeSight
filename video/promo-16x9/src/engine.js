import { logoMarkSvg, cursorSvg, starSvg } from "./brand.js";
import {
  clamp,
  lerp,
  prog,
  easeOutCubic,
  easeInCubic,
  easeInOutCubic,
  easeOutExpo,
  easeOutBack,
  spring,
  quadBezier,
  formatPHP,
  drawHalftoneWipe,
  applyBlurReveal,
  setCursor,
} from "./motion.js";

const CAPTION_HIGHLIGHTS = {
  s1: ["mid-year budget edit", "audit problem"],
  s2: ["before anyone signs", "BarangayForesight"],
  s3: ["offline-first financial radar"],
  s4: ["hidden automatically", "RA 10173"],
  s5: ["tamper-evident log", "unlogged change"],
  s6: ["English, Bisaya, or Tagalog", "report highlights", "one-page brief"],
  s7: ["completely offline", "never blocks your desk"],
  s8: ["BarangayForesight", "Clear numbers"],
};

function highlightCaption(text, id) {
  let out = text;
  for (const phrase of CAPTION_HIGHLIGHTS[id] || []) {
    out = out.replace(phrase, `<span class="hl">${phrase}</span>`);
  }
  return out;
}

function animateLogoBuild(svgRoot, p) {
  if (!svgRoot) return;
  const setPart = (sel, lp, tx = 0, ty = 0, sc = 1) => {
    const el = svgRoot.querySelector(sel);
    if (!el) return;
    const e = easeOutBack(lp, 1.45);
    el.style.opacity = String(clamp(lp * 2.2));
    el.style.transformOrigin = "256px 256px";
    el.style.transform = `translate(${lerp(tx, 0, e)}px, ${lerp(ty, 0, e)}px) scale(${lerp(sc, 1, e)})`;
  };
  setPart(".lg-backdrop", prog(p, 0.0, 0.35), 0, 0, 0.72);
  setPart(".lg-base", prog(p, 0.14, 0.42), 0, 32, 1);
  setPart(".lg-left", prog(p, 0.18, 0.48), -40, 0, 1);
  setPart(".lg-right", prog(p, 0.18, 0.48), 40, 0, 1);
  setPart(".lg-eaves", prog(p, 0.32, 0.58), 0, -28, 1);
  setPart(".lg-center", prog(p, 0.36, 0.68), 0, 36, 1);
  setPart(".lg-roof", prog(p, 0.50, 0.76), 0, -32, 1);
  setPart(".lg-door", prog(p, 0.58, 0.84), 0, 14, 0.8);
  setPart(".lg-star", prog(p, 0.68, 0.92), 0, -16, 0.4);
  setPart(".lg-arc-inner", prog(p, 0.74, 0.96), 0, 8, 0.85);
  setPart(".lg-arc-outer", prog(p, 0.80, 1.0), 0, 12, 0.82);
}

function buildStageDOM() {
  const stage = document.getElementById("stage");
  stage.innerHTML = `
    <!-- Persistent Corner Bug (light scenes) -->
    <div id="corner-bug">
      ${logoMarkSvg(40, "bug")}
      <span style="font-size:20px;font-weight:700;letter-spacing:-0.4px;color:#171D1B;">Barangay<span style="color:#0D5C54;">Foresight</span></span>
    </div>

    <!-- SCENE 1: Macro Zoom-Out Kinetic Hook + Role Badge Stack -->
    <section id="scene-1" class="scene">
      <div class="ambient-light"></div>
      <svg id="s1-arc-svg" width="1920" height="1080" style="position:absolute;inset:0;pointer-events:none;">
        <path id="s1-arc-path" d="M 1500 220 Q 1700 660 880 790 Q 320 860 360 340"
          fill="none" stroke="#0D5C54" stroke-opacity="0.34" stroke-width="5" stroke-linecap="round"
          stroke-dasharray="2400" stroke-dashoffset="2400" />
      </svg>
      <div id="s1-star" style="position:absolute;left:0;top:0;width:54px;height:54px;pointer-events:none;">
        ${starSvg(54, "#D99B26")}
      </div>
      <div id="s1-headline" style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;">
        <div id="s1-hero-line" style="display:flex;align-items:baseline;font-size:102px;font-weight:900;letter-spacing:-3.5px;color:#171D1B;line-height:1;">
          <span id="s1-big-o" style="display:inline-block;color:#0D5C54;transform-origin:center center;">O</span><span id="s1-rest-o" style="display:inline-block;">ne&nbsp;</span><span id="s1-w2" style="display:inline-block;color:#0D5C54;">mid-year&nbsp;</span><span id="s1-w3" style="display:inline-block;">budget edit</span>
        </div>
        <div id="s1-sub" style="font-size:48px;font-weight:500;letter-spacing:-1px;color:#3F4946;">
          can turn a normal voucher into an <span style="color:#BA1A1A;font-weight:800;">audit problem.</span>
        </div>
      </div>

      <!-- Beat 1B: Overlapping role badges + ticking counter -->
      <div id="s1-stack-wrap" style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;opacity:0;">
        <div style="display:flex;align-items:center;">
          <div class="s1-av" id="s1-av0" style="width:188px;height:188px;border-radius:999px;background:#0D5C54;border:7px solid #FFFFFF;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#FFFFFF;box-shadow:0 22px 48px rgba(7,60,55,0.22);z-index:1;">
            <span style="font-size:16px;font-weight:700;letter-spacing:1.2px;color:#B9EFE6;">OFFICE 1</span>
            <span style="font-size:25px;font-weight:900;margin-top:4px;">Captain</span>
          </div>
          <div class="s1-av" id="s1-av1" style="margin-left:-24px;width:188px;height:188px;border-radius:999px;background:#0F7066;border:7px solid #FFFFFF;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#FFFFFF;box-shadow:0 22px 48px rgba(7,60,55,0.22);z-index:2;">
            <span style="font-size:16px;font-weight:700;letter-spacing:1.2px;color:#FFDFB0;">OFFICE 2</span>
            <span style="font-size:24px;font-weight:900;margin-top:4px;">Treasurer</span>
          </div>
          <div class="s1-av" id="s1-av2" style="margin-left:-24px;width:188px;height:188px;border-radius:999px;background:#1A4E49;border:7px solid #FFFFFF;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#FFFFFF;box-shadow:0 22px 48px rgba(7,60,55,0.22);z-index:3;">
            <span style="font-size:16px;font-weight:700;letter-spacing:1.2px;color:#B9EFE6;">OFFICE 3</span>
            <span style="font-size:24px;font-weight:900;margin-top:4px;">Secretary</span>
          </div>
          <div class="s1-av" id="s1-av3" style="margin-left:-24px;width:188px;height:188px;border-radius:999px;background:#8B5B00;border:7px solid #FFFFFF;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#FFFFFF;box-shadow:0 22px 48px rgba(7,60,55,0.22);z-index:4;">
            <span style="font-size:16px;font-weight:700;letter-spacing:1.2px;color:#FFDFB0;">OFFICE 4</span>
            <span style="font-size:25px;font-weight:900;margin-top:4px;">BAC</span>
          </div>
          <div id="s1-counter-pill" style="margin-left:-20px;width:168px;height:168px;border-radius:999px;background:#171D1B;border:7px solid #FFFFFF;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#FFFFFF;box-shadow:0 22px 48px rgba(0,0,0,0.24);z-index:5;">
            <span id="s1-count-num" class="mono" style="font-size:52px;font-weight:700;color:#F2B94B;line-height:1;">+1</span>
            <span style="font-size:15px;font-weight:600;color:#CBEAE4;margin-top:4px;letter-spacing:0.6px;">ALERTS</span>
          </div>
        </div>
        <div id="s1-stack-label" style="font-size:40px;font-weight:700;color:#171D1B;letter-spacing:-0.8px;">
          4 offices. <span style="color:#BA1A1A;">Disconnected spreadsheets.</span>
        </div>
      </div>
    </section>

    <!-- SCENE 2: Macro 2.4x Cursor Status Flip -> Deep Teal Logo Reveal -->
    <section id="scene-2" class="scene">
      <div class="ambient-light"></div>
      <div id="s2-cam" style="position:absolute;inset:0;transform-origin:1160px 540px;">
        <div class="m3-card" style="position:absolute;left:260px;top:300px;width:1400px;padding:42px 54px;border-radius:36px;">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #E9ECE6;padding-bottom:24px;">
            <div>
              <span class="mono" style="font-size:22px;font-weight:700;color:#0D5C54;">BL-CO-01  ·  Capital Outlay</span>
              <h2 style="font-size:42px;font-weight:900;color:#171D1B;margin-top:6px;">Procurement of 1 Laptop</h2>
            </div>
            <div style="text-align:right;">
              <div style="font-size:20px;color:#3F4946;font-weight:600;">Approved Budget</div>
              <div id="s2-budget-val" class="mono" style="font-size:44px;font-weight:700;color:#0D5C54;">PHP 80,000.00</div>
            </div>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;padding-top:34px;">
            <div>
              <span class="mono" style="font-size:26px;font-weight:700;color:#0D5C54;background:#CBEAE4;padding:8px 18px;border-radius:12px;">DV-2026-014</span>
              <div style="font-size:28px;color:#3F4946;margin-top:16px;font-weight:500;">Pending voucher requests <strong class="mono" style="color:#171D1B;">PHP 80,000.00</strong></div>
              <div id="s2-shortfall" class="mono" style="font-size:26px;color:#BA1A1A;font-weight:700;margin-top:10px;opacity:0;">Remaining balance: -PHP 15,000.00 (v1 to v2)</div>
            </div>

            <div id="s2-status-pill" style="min-width:340px;height:96px;border-radius:999px;background:#B9EFE6;color:#00201C;display:flex;align-items:center;justify-content:center;gap:14px;font-size:34px;font-weight:800;box-shadow:0 14px 30px rgba(13,92,84,0.18);">
              <span id="s2-pill-icon">✓</span>
              <span id="s2-pill-txt">OK to Sign</span>
            </div>
          </div>
        </div>
        <div id="s2-cursor" class="cursor">${cursorSvg("#171D1B", "#FFFFFF", 56)}</div>
      </div>

      <!-- Dark reveal panel shown after halftone wipe -->
      <div id="s2-brand-panel" style="position:absolute;inset:0;opacity:0;">
        <div class="ambient-dark"></div>
        <div class="arch-grid"></div>
        <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;">
          <div style="display:flex;align-items:center;gap:44px;">
            <div id="s2-logo-wrap">${logoMarkSvg(210, "s2l")}</div>
            <div id="s2-wordmark-wrap" style="overflow:hidden;">
              <div id="s2-wordmark" style="font-size:112px;font-weight:900;letter-spacing:-3.5px;color:#F6F7F4;line-height:1;">
                Barangay<span style="color:#8DD4CA;">Foresight</span>
              </div>
              <div id="s2-tagline" style="display:flex;align-items:center;gap:18px;margin-top:18px;">
                <span style="display:inline-block;width:72px;height:6px;border-radius:4px;background:#F2B94B;"></span>
                <span style="font-size:28px;font-weight:700;letter-spacing:4px;color:#B9EFE6;">CIVIC FINANCIAL RADAR</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- SCENE 3: Bento Cards -> Browser Assembly -> 3D Perspective Tilt -->
    <section id="scene-3" class="scene">
      <div class="ambient-dark"></div>
      <div class="arch-grid"></div>
      <div style="position:absolute;inset:0;perspective:2200px;display:flex;align-items:center;justify-content:center;">
        <div id="s3-browser" class="browser" style="transform-style:preserve-3d;">
          <div class="browser-chrome">
            <span class="dot dot-r"></span><span class="dot dot-y"></span><span class="dot dot-g"></span>
            <div class="browser-url">barangayforesight.app  ·  CY 2026</div>
            <div style="margin-left:auto;display:flex;gap:10px;">
              <span class="pill pill-teal" style="font-size:14px;padding:5px 14px;">Online</span>
              <span class="pill pill-gold" style="font-size:14px;padding:5px 14px;">Punong Barangay</span>
            </div>
          </div>

          <div style="flex:1;display:flex;background:#F6F7F4;">
            <!-- Sidebar -->
            <div style="width:250px;background:#E9ECE6;border-right:1.5px solid #D1DBD7;padding:24px 18px;display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;align-items:center;gap:12px;margin-bottom:18px;padding:0 6px;">
                ${logoMarkSvg(46, "s3nav")}
                <span style="font-size:19px;font-weight:800;color:#171D1B;">Barangay<span style="color:#0D5C54;">Foresight</span></span>
              </div>
              <div id="s3-nav-home" style="padding:12px 18px;border-radius:999px;background:#CBEAE4;font-weight:700;color:#05201C;font-size:18px;">Home</div>
              <div id="s3-nav-budget" style="padding:12px 18px;border-radius:999px;color:#3F4946;font-weight:600;font-size:18px;">Budget</div>
              <div style="padding:12px 18px;border-radius:999px;color:#3F4946;font-weight:600;font-size:18px;">Add paper</div>
              <div style="padding:12px 18px;border-radius:999px;color:#3F4946;font-weight:600;font-size:18px;">Records</div>
              <div style="padding:12px 18px;border-radius:999px;color:#3F4946;font-weight:600;font-size:18px;">Assistant</div>
              <div style="padding:12px 18px;border-radius:999px;color:#3F4946;font-weight:600;font-size:18px;">Brief</div>
            </div>

            <!-- Main Bento Area -->
            <div style="flex:1;padding:28px 34px;display:flex;flex-direction:column;gap:22px;position:relative;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <div>
                  <h3 style="font-size:32px;font-weight:900;color:#171D1B;">Good day, Punong Barangay</h3>
                  <p style="font-size:18px;color:#3F4946;margin-top:4px;">Barangay Poblacion Uno (Sample CDO), 2026</p>
                </div>
                <span class="pill pill-solid-teal" style="font-size:17px;">8 items to review</span>
              </div>

              <!-- 4 KPI Cards -->
              <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:18px;">
                <div class="m3-card s3-card" id="s3-c0" style="padding:22px;">
                  <div style="font-size:16px;color:#3F4946;font-weight:600;">Annual budget</div>
                  <div id="s3-kpi-budget" class="mono" style="font-size:21px;font-weight:700;color:#171D1B;margin-top:12px;white-space:nowrap;">PHP 0.00</div>
                  <div style="height:8px;background:#E2E6DE;border-radius:99px;margin-top:14px;overflow:hidden;"><div id="s3-bar-main" style="height:100%;width:0%;background:#0D5C54;border-radius:99px;"></div></div>
                </div>
                <div class="m3-card s3-card" id="s3-c1" style="padding:22px;">
                  <div style="font-size:16px;color:#3F4946;font-weight:600;">Flagged vouchers</div>
                  <div id="s3-kpi-flag" class="mono" style="font-size:36px;font-weight:700;color:#BA1A1A;margin-top:8px;">2</div>
                  <span class="pill pill-red" style="font-size:14px;padding:4px 12px;margin-top:6px;">Needs review</span>
                </div>
                <div class="m3-card s3-card" id="s3-c2" style="padding:22px;">
                  <div style="font-size:16px;color:#3F4946;font-weight:600;">Saved records</div>
                  <div class="mono" style="font-size:30px;font-weight:700;color:#0D5C54;margin-top:10px;">10/10</div>
                  <span class="pill pill-teal" style="font-size:14px;padding:4px 12px;margin-top:8px;">All intact</span>
                </div>
                <div class="m3-card s3-card" id="s3-c3" style="padding:22px;">
                  <div style="font-size:16px;color:#3F4946;font-weight:600;">Disaster fund</div>
                  <div class="mono" style="font-size:30px;font-weight:700;color:#8B5B00;margin-top:10px;">3% used</div>
                  <span class="pill pill-gold" style="font-size:14px;padding:4px 12px;margin-top:8px;">PHP 3,800 expiring</span>
                </div>
              </div>

              <!-- Lower split: Fund limits + Lifted Floating Voucher Card -->
              <div style="display:grid;grid-template-columns:1.15fr 0.85fr;gap:20px;flex:1;">
                <div class="m3-card s3-card" id="s3-c4" style="padding:24px;display:flex;flex-direction:column;gap:16px;">
                  <div style="font-size:21px;font-weight:800;color:#171D1B;">Statutory Fund Limits</div>
                  ${[
                    ["Personal Services Cap", "44.9%", "#0D5C54", "s3-f0"],
                    ["20% Development Fund", "20.0%", "#0D5C54", "s3-f1"],
                    ["5% Calamity (BDRRMF)", "5.0%", "#D99B26", "s3-f2"],
                    ["10% SK Youth Fund", "10.0%", "#0D5C54", "s3-f3"],
                  ]
                    .map(
                      ([lbl, pct, col, id]) => `
                    <div>
                      <div style="display:flex;justify-content:space-between;font-size:16px;font-weight:600;color:#3F4946;">
                        <span>${lbl}</span><span class="mono" style="color:${col};font-weight:700;">${pct}</span>
                      </div>
                      <div style="height:12px;background:#E9ECE6;border-radius:99px;margin-top:6px;overflow:hidden;">
                        <div id="${id}" style="height:100%;width:0%;background:${col};border-radius:99px;"></div>
                      </div>
                    </div>`
                    )
                    .join("")}
                </div>

                <div class="m3-card" id="s3-float-card" style="padding:24px;border:2px solid #BA1A1A;background:#FFF7F6;display:flex;flex-direction:column;justify-content:space-between;transform-style:preserve-3d;">
                  <div>
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <span class="mono" style="font-size:18px;font-weight:700;color:#0D5C54;">DV-2026-018</span>
                      <span class="pill pill-solid-red" style="font-size:14px;padding:5px 12px;">Over budget</span>
                    </div>
                    <h4 style="font-size:24px;font-weight:800;color:#171D1B;margin-top:14px;">Construction Materials</h4>
                    <p style="font-size:17px;color:#3F4946;margin-top:6px;">Multipurpose Outpost · BL-DEV-03</p>
                  </div>
                  <div style="background:#FFFFFF;border-radius:16px;padding:16px 18px;border:1px solid #FFDAD6;">
                    <div style="display:flex;justify-content:space-between;font-size:17px;">
                      <span style="color:#3F4946;">Requested</span>
                      <span class="mono" style="font-weight:700;color:#171D1B;">PHP 108,500.00</span>
                    </div>
                    <div style="display:flex;justify-content:space-between;font-size:17px;margin-top:8px;">
                      <span style="color:#BA1A1A;font-weight:700;">Shortfall</span>
                      <span class="mono" style="font-weight:700;color:#BA1A1A;">-PHP 8,500.00</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div id="s3-cursor" class="cursor">${cursorSvg("#171D1B", "#FFFFFF", 52)}</div>
      </div>
    </section>

    <!-- SCENE 4: Figma Corner-Handle Morph -> RA 10173 Laser Privacy Scan -->
    <section id="scene-4" class="scene">
      <div class="ambient-light"></div>

      <!-- Beat 4A: Figma corner-handle 1->3 pill fan -->
      <div id="s4-morph-wrap" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;">
        <div id="s4-selbox" style="position:relative;border:3px solid #0D5C54;background:rgba(185,239,230,0.16);border-radius:18px;display:flex;align-items:center;justify-content:center;gap:28px;padding:28px;">
          <div class="figma-handle" style="left:-9px;top:-9px;"></div>
          <div class="figma-handle" style="right:-9px;top:-9px;"></div>
          <div class="figma-handle" style="left:-9px;bottom:-9px;"></div>
          <div class="figma-handle" style="right:-9px;bottom:-9px;"></div>
          <div id="s4-p0" style="width:270px;height:130px;border-radius:28px;background:#E9ECE6;display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:800;color:#3F4946;">Budget</div>
          <div id="s4-p1" style="width:290px;height:130px;border-radius:28px;background:linear-gradient(135deg,#0F7066,#073C37);display:flex;align-items:center;justify-content:center;font-size:36px;font-weight:900;color:#FFFFFF;box-shadow:0 22px 48px rgba(7,60,55,0.3);">Privacy</div>
          <div id="s4-p2" style="width:270px;height:130px;border-radius:28px;background:#E9ECE6;display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:800;color:#3F4946;">Records</div>
        </div>
        <div id="s4-cursor" class="cursor">${cursorSvg("#171D1B", "#FFFFFF", 54)}</div>
      </div>

      <!-- Beat 4B: Side-by-side RA 10173 laser scan redaction -->
      <div id="s4-scan-wrap" style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;opacity:0;">
        <div style="display:flex;align-items:center;gap:16px;">
          <span class="pill pill-solid-teal" style="font-size:20px;">RA 10173 Privacy Guard</span>
          <span style="font-size:36px;font-weight:800;color:#171D1B;">Hidden before saving or uploading</span>
        </div>

        <div style="position:relative;width:1520px;display:grid;grid-template-columns:1fr 1fr;gap:34px;">
          <!-- Original -->
          <div class="m3-card" style="padding:36px 40px;background:#FFF7F6;border-color:#F2B8B5;position:relative;overflow:hidden;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
              <span class="pill pill-red">Original paper photo</span>
              <span class="mono" style="font-size:18px;color:#BA1A1A;font-weight:700;">RAW INPUT</span>
            </div>
            <div class="mono" style="font-size:24px;line-height:1.95;color:#171D1B;">
              <div>NOTICE: Municipal Trial Court (Sample)</div>
              <div>Case: <span style="background:#FFDAD6;padding:2px 8px;border-radius:6px;color:#BA1A1A;">CRIM-CDO-26-00000</span></div>
              <div>Name: <span style="background:#FFDAD6;padding:2px 8px;border-radius:6px;color:#BA1A1A;">Juan Dela Cruz (Mock)</span></div>
              <div>Phone: <span style="background:#FFDAD6;padding:2px 8px;border-radius:6px;color:#BA1A1A;">0917-000-0000</span></div>
              <div>Email: <span style="background:#FFDAD6;padding:2px 8px;border-radius:6px;color:#BA1A1A;">sample@example.ph</span></div>
            </div>
          </div>

          <!-- Redacted -->
          <div class="m3-card" style="padding:36px 40px;background:#F3FBF9;border-color:#8DD4CA;position:relative;overflow:hidden;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
              <span class="pill pill-teal">Personal info hidden</span>
              <span class="mono" style="font-size:18px;color:#0D5C54;font-weight:700;">SAVED CLEAN</span>
            </div>
            <div class="mono" style="font-size:24px;line-height:1.95;color:#171D1B;">
              <div>NOTICE: Municipal Trial Court (Sample)</div>
              <div>Case: <span id="s4-r0" class="pill pill-gold" style="font-size:20px;padding:3px 14px;opacity:0.2;">[Case no. hidden]</span></div>
              <div>Name: <span id="s4-r1" class="pill pill-gold" style="font-size:20px;padding:3px 14px;opacity:0.2;">[Name hidden]</span></div>
              <div>Phone: <span id="s4-r2" class="pill pill-gold" style="font-size:20px;padding:3px 14px;opacity:0.2;">[Phone hidden]</span></div>
              <div>Email: <span id="s4-r3" class="pill pill-gold" style="font-size:20px;padding:3px 14px;opacity:0.2;">[Email hidden]</span></div>
            </div>
            <div id="s4-laser" style="position:absolute;left:0;right:0;top:0;height:8px;background:linear-gradient(90deg,transparent,#0D5C54,#B9EFE6,#0D5C54,transparent);box-shadow:0 0 28px 8px rgba(13,92,84,0.45);opacity:0;"></div>
          </div>
        </div>
      </div>
    </section>

    <!-- SCENE 5: Multi-Cursor Collaboration + Tamper-Evident Restore -->
    <section id="scene-5" class="scene">
      <div class="ambient-light"></div>
      <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;">
        <div id="s5-banner" class="m3-card" style="width:1460px;padding:30px 42px;display:flex;align-items:center;justify-content:space-between;border:2.5px solid #BA1A1A;background:#FFDAD6;">
          <div style="display:flex;align-items:center;gap:22px;">
            <div id="s5-banner-icon" style="width:74px;height:74px;border-radius:22px;background:#BA1A1A;color:#FFFFFF;display:flex;align-items:center;justify-content:center;font-size:40px;font-weight:900;">!</div>
            <div>
              <h3 id="s5-banner-title" style="font-size:36px;font-weight:900;color:#410002;">File change detected</h3>
              <p id="s5-banner-sub" style="font-size:22px;color:#690005;margin-top:4px;">BFR-A7-2026-Q2 does not match the locked SHA-256 copy.</p>
            </div>
          </div>
          <div id="s5-restore-btn" class="pill pill-solid-teal" style="height:68px;padding:0 36px;font-size:24px;box-shadow:0 12px 28px rgba(13,92,84,0.28);">Restore</div>
        </div>

        <div class="m3-card" style="width:1460px;padding:24px 36px;">
          ${[
            ["ORD-04-S2025-V1", "CY 2026 Annual Budget Ordinance", "v1", "Intact", "#B9EFE6", "#00201C", "s5-row0"],
            ["BFR-A7-2026-Q2", "Quarterly Annex 7 Report (Q2)", "v2", "Changed", "#FFDAD6", "#BA1A1A", "s5-row1"],
            ["MEMO-PUB-2026-08", "Public Notice (RA 10173 Screened)", "v1", "Intact", "#B9EFE6", "#00201C", "s5-row2"],
            ["BFDP-MON-2026-Q3", "DILG Full Disclosure Validation", "v1", "Intact", "#B9EFE6", "#00201C", "s5-row3"],
          ]
            .map(
              ([code, title, ver, st, bg, col, id], idx) => `
            <div id="${id}" style="display:flex;align-items:center;justify-content:space-between;padding:22px 16px;border-bottom:${idx < 3 ? "1.5px solid #E9ECE6" : "none"};border-radius:16px;">
              <div style="display:flex;align-items:center;gap:24px;">
                <span class="mono" style="width:240px;font-size:20px;font-weight:700;color:#0D5C54;">${code}</span>
                <span style="font-size:23px;font-weight:700;color:#171D1B;">${title}</span>
              </div>
              <div style="display:flex;align-items:center;gap:18px;">
                <span class="mono" style="background:#E9ECE6;padding:6px 14px;border-radius:99px;font-size:18px;font-weight:700;color:#3F4946;">${ver}</span>
                <span id="${id}-st" class="pill" style="background:${bg};color:${col};font-size:19px;min-width:136px;justify-content:center;">${st}</span>
              </div>
            </div>`
            )
            .join("")}
        </div>
      </div>

      <!-- 3 Named Role Cursors -->
      <div id="s5-cur-a" class="named-cursor">
        ${cursorSvg("#0D5C54", "#FFFFFF", 42)}
        <div class="cursor-tag" style="background:#0D5C54;">Captain</div>
        <div class="cursor-bubble">Check v2?</div>
      </div>
      <div id="s5-cur-b" class="named-cursor">
        ${cursorSvg("#8B5B00", "#FFFFFF", 42)}
        <div class="cursor-tag" style="background:#8B5B00;">Treasurer</div>
        <div class="cursor-bubble" id="s5-bub-b">Hash mismatch</div>
      </div>
      <div id="s5-cur-c" class="named-cursor">
        ${cursorSvg("#1D5A73", "#FFFFFF", 42)}
        <div class="cursor-tag" style="background:#1D5A73;">Secretary</div>
        <div class="cursor-bubble">PII hidden</div>
      </div>
    </section>

    <!-- SCENE 6: ChatGPT-style Highlight Card + A4 Brief + Mobile Phone Mockup -->
    <section id="scene-6" class="scene">
      <div class="ambient-light"></div>
      <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:56px;padding:0 96px;">
        <!-- Left: Chat + A4 Brief Deck -->
        <div style="width:1180px;display:flex;flex-direction:column;gap:24px;">
          <!-- Chat Card -->
          <div id="s6-chat" class="m3-card" style="padding:30px 36px;display:flex;flex-direction:column;gap:20px;">
            <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1.5px solid #E9ECE6;padding-bottom:14px;">
              <div style="display:flex;align-items:center;gap:10px;font-size:20px;font-weight:700;color:#3F4946;">
                <span style="width:12px;height:12px;border-radius:99px;background:#0D5C54;display:inline-block;"></span>
                Grounded in 2026 records
              </div>
              <div style="display:flex;gap:8px;background:#E9ECE6;padding:5px;border-radius:999px;">
                <span id="s6-lang-en" class="pill pill-solid-teal" style="font-size:16px;padding:6px 16px;">English</span>
                <span id="s6-lang-ceb" class="pill" style="font-size:16px;padding:6px 16px;color:#3F4946;">Bisaya</span>
                <span id="s6-lang-tl" class="pill" style="font-size:16px;padding:6px 16px;color:#3F4946;">Tagalog</span>
              </div>
            </div>

            <div style="display:flex;justify-content:flex-end;">
              <div id="s6-user-pill" style="background:#0D5C54;color:#FFFFFF;padding:16px 26px;border-radius:24px;border-bottom-right-radius:6px;font-size:25px;font-weight:600;min-height:64px;">
                <span id="s6-typed"></span>
              </div>
            </div>

            <div id="s6-reply" style="display:flex;align-items:flex-start;gap:18px;opacity:0;">
              ${logoMarkSvg(48, "s6l")}
              <div style="flex:1;display:flex;flex-direction:column;gap:14px;">
                <div style="display:flex;gap:10px;align-items:center;">
                  <span class="pill pill-teal" style="font-size:16px;padding:6px 14px;">✓ Checked vouchers</span>
                  <span class="pill pill-gold" style="font-size:16px;padding:6px 14px;">1ms cached</span>
                </div>
                <div style="background:#FFF3F2;border:2px solid #F2B8B5;border-radius:20px;padding:18px 24px;display:flex;justify-content:space-between;align-items:center;">
                  <div>
                    <div class="mono" style="font-size:18px;font-weight:700;color:#171D1B;">DV-2026-018 · BL-DEV-03</div>
                    <div style="font-size:26px;font-weight:900;color:#BA1A1A;margin-top:2px;">Over budget</div>
                    <div id="s6-reply-text" style="font-size:19px;color:#3F4946;margin-top:4px;">Short by PHP 8,500.00 against approved line.</div>
                  </div>
                  <span class="pill pill-solid-red" style="font-size:17px;">Review</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Compact One-Page A4 Brief Strip -->
          <div id="s6-brief" class="m3-card" style="padding:26px 34px;border-top:7px solid #0D5C54;opacity:0;display:flex;align-items:center;justify-content:space-between;gap:28px;">
            <div style="display:flex;align-items:center;gap:20px;">
              ${logoMarkSvg(66, "s6b")}
              <div>
                <div style="font-size:26px;font-weight:900;color:#171D1B;">One-Page A4 Council Brief</div>
                <div id="s6-brief-sub" style="font-size:20px;color:#3F4946;margin-top:4px;">What is happening · What might happen next · What should we do now</div>
              </div>
            </div>
            <div style="display:flex;gap:12px;">
              <span class="pill pill-teal" style="font-size:18px;">Print A4</span>
              <span class="pill pill-solid-teal" style="font-size:18px;">Save PDF</span>
            </div>
          </div>
        </div>

        <!-- Right: 3D Mobile Phone Mockup -->
        <div id="s6-phone-wrap" style="perspective:1600px;opacity:0;">
          <div class="phone-frame" style="transform:rotateY(-12deg) rotateX(4deg);">
            <div class="phone-screen">
              <div style="height:64px;background:#FFFFFF;border-bottom:1.5px solid #DBE0D7;display:flex;align-items:center;justify-content:space-between;padding:0 18px;">
                <div style="display:flex;align-items:center;gap:8px;">
                  ${logoMarkSvg(32, "s6m")}
                  <span style="font-size:16px;font-weight:800;color:#171D1B;">2026</span>
                </div>
                <span class="pill pill-teal" style="font-size:12px;padding:4px 10px;">Online</span>
              </div>

              <div style="flex:1;padding:18px;display:flex;flex-direction:column;gap:14px;">
                <div style="font-size:22px;font-weight:900;color:#171D1B;">Good day</div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                  <div style="background:#FFFFFF;border:1.5px solid #D1DBD7;border-radius:16px;padding:14px;">
                    <div style="font-size:12px;color:#3F4946;font-weight:600;">Budget</div>
                    <div class="mono" style="font-size:15px;font-weight:700;color:#171D1B;margin-top:6px;">PHP 5.1M</div>
                  </div>
                  <div style="background:#FFFFFF;border:1.5px solid #D1DBD7;border-radius:16px;padding:14px;">
                    <div style="font-size:12px;color:#3F4946;font-weight:600;">Records</div>
                    <div style="font-size:16px;font-weight:800;color:#0D5C54;margin-top:6px;">10/10 OK</div>
                  </div>
                </div>
                <div style="background:#FFF3F2;border:1.5px solid #F2B8B5;border-radius:18px;padding:14px;">
                  <span class="pill pill-solid-red" style="font-size:11px;padding:3px 9px;">Urgent</span>
                  <div style="font-size:15px;font-weight:800;color:#171D1B;margin-top:8px;">DV-2026-018</div>
                  <div style="font-size:13px;color:#3F4946;margin-top:2px;">Over by PHP 8,500</div>
                </div>
                <div style="background:#FFFFFF;border:1.5px solid #D1DBD7;border-radius:18px;padding:14px;">
                  <span class="pill pill-gold" style="font-size:11px;padding:3px 9px;">Disaster 5%</span>
                  <div style="font-size:15px;font-weight:800;color:#171D1B;margin-top:8px;">3% used</div>
                  <div style="font-size:13px;color:#3F4946;margin-top:2px;">PHP 3,800 expiring</div>
                </div>
              </div>

              <div style="height:68px;background:#E9ECE6;border-top:1.5px solid #C8D2CE;display:grid;grid-template-columns:repeat(4,1fr);align-items:center;text-align:center;font-size:12px;font-weight:700;color:#3F4946;">
                <div style="background:#CBEAE4;color:#00201C;margin:8px;padding:8px 0;border-radius:99px;">Home</div>
                <div>Budget</div>
                <div>Ask</div>
                <div>Brief</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- SCENE 7: Checkmark Marquee -> Beacon Orb -> Corner Brackets -->
    <section id="scene-7" class="scene">
      <div class="ambient-light"></div>
      <div id="s7-marquee-wrap" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;">
        <div id="s7-list" style="display:flex;flex-direction:column;gap:26px;">
          ${[
            "Budget Radar",
            "Voucher Cross-Check",
            "RA 10173 Privacy Guard",
            "Tamper-Evident Records",
            "Offline Ready",
          ]
            .map(
              (item, i) => `
            <div class="s7-row" id="s7-r${i}" style="display:flex;align-items:center;gap:28px;font-size:74px;font-weight:900;letter-spacing:-2px;color:#171D1B;">
              <span id="s7-chk-${i}" style="width:78px;height:78px;border-radius:999px;background:#0D5C54;color:#FFFFFF;display:inline-flex;align-items:center;justify-content:center;font-size:42px;box-shadow:0 14px 32px rgba(13,92,84,0.28);">✓</span>
              <span>${item}</span>
            </div>`
            )
            .join("")}
        </div>
      </div>

      <!-- Beat 7B: Corner-Bracket Framing Statement -->
      <div id="s7-bracket-wrap" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:0;">
        <div id="s7-brackets" style="position:relative;padding:64px 96px;text-align:center;">
          <div style="position:absolute;left:0;top:0;width:44px;height:44px;border-top:6px solid #0D5C54;border-left:6px solid #0D5C54;border-top-left-radius:10px;"></div>
          <div style="position:absolute;right:0;top:0;width:44px;height:44px;border-top:6px solid #0D5C54;border-right:6px solid #0D5C54;border-top-right-radius:10px;"></div>
          <div style="position:absolute;left:0;bottom:0;width:44px;height:44px;border-bottom:6px solid #0D5C54;border-left:6px solid #0D5C54;border-bottom-left-radius:10px;"></div>
          <div style="position:absolute;right:0;bottom:0;width:44px;height:44px;border-bottom:6px solid #0D5C54;border-right:6px solid #0D5C54;border-bottom-right-radius:10px;"></div>
          <div style="display:inline-flex;align-items:center;gap:14px;margin-bottom:18px;">
            <span class="pill pill-teal" style="font-size:22px;">100% Offline Ready</span>
            <span class="pill pill-gold" style="font-size:22px;">Guidance Only</span>
          </div>
          <h2 style="font-size:80px;font-weight:900;letter-spacing:-2.5px;color:#171D1B;line-height:1.06;">
            Never blocks your <span style="color:#0D5C54;">desk.</span>
          </h2>
          <p style="font-size:32px;color:#3F4946;margin-top:18px;font-weight:500;">
            Every barangay office stays aligned on the same live numbers.
          </p>
        </div>
      </div>
    </section>

    <!-- SCENE 8: Finale Deep Teal Studio Brand Lockup -->
    <section id="scene-8" class="scene">
      <div class="ambient-dark"></div>
      <div class="arch-grid"></div>
      <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:30px;">
        <div id="s8-logo-wrap">${logoMarkSvg(236, "s8l")}</div>
        <div style="text-align:center;">
          <div id="s8-wordmark" style="font-size:112px;font-weight:900;letter-spacing:-3.5px;color:#F6F7F4;line-height:1;">
            Barangay<span style="color:#8DD4CA;">Foresight</span>
          </div>
          <div id="s8-rule" style="width:128px;height:6px;border-radius:99px;background:#F2B94B;margin:24px auto;"></div>
          <div id="s8-tag" style="font-size:38px;font-weight:500;color:#B9EFE6;letter-spacing:-0.4px;">
            Clear numbers for every barangay hall.
          </div>
        </div>
        <div id="s8-footer" style="margin-top:24px;display:flex;align-items:center;gap:18px;font-size:21px;font-weight:600;color:#8DD4CA;letter-spacing:0.6px;">
          <span>Team Pew Pew</span>
          <span style="color:#F2B94B;">·</span>
          <span>USTP</span>
          <span style="color:#F2B94B;">·</span>
          <span>INNOVATEHACK+ 2.0</span>
          <span style="color:#F2B94B;">·</span>
          <span>UN SDG 16</span>
        </div>
      </div>
    </section>

    <!-- Full-stage Radial Halftone Dot-Grid Wipe Canvas -->
    <canvas id="wipe-canvas" width="1920" height="1080"></canvas>

    <!-- Kinetic Sound-Off Caption Pill -->
    <div id="caption-bar" style="opacity:0;"></div>
  `;
}

async function init() {
  buildStageDOM();

  // Load exact Kokoro voice timings from data/lines.json
  let linesMeta;
  try {
    const res = await fetch("data/lines.json", { cache: "no-store" });
    linesMeta = await res.json();
  } catch {
    // Fallback preview timings if lines.json is not generated yet
    linesMeta = {
      duration: 42,
      lines: [
        { id: "s1", start: 0.3, end: 4.4, text: "One mid-year budget edit can turn a normal voucher into an audit problem." },
        { id: "s2", start: 4.7, end: 9.0, text: "How do you catch it before anyone signs? Meet BarangayForesight." },
        { id: "s3", start: 9.35, end: 14.5, text: "An offline-first financial radar built beside the paper workflows barangays already use." },
        { id: "s4", start: 14.8, end: 20.1, text: "Scan any photo or spreadsheet. Personal details are hidden automatically under RA 10173." },
        { id: "s5", start: 20.4, end: 26.2, text: "Every ordinance and report stays locked in a tamper-evident log. One click spots any unlogged change." },
        { id: "s6", start: 26.5, end: 32.8, text: "Ask in English, Bisaya, or Tagalog, see instant report highlights, and print a one-page brief from desktop or phone." },
        { id: "s7", start: 33.1, end: 37.8, text: "Works completely offline. Gives clear guidance before signing, and never blocks your desk." },
        { id: "s8", start: 38.1, end: 41.2, text: "BarangayForesight. Clear numbers for every barangay hall." },
      ],
    };
  }

  const L = {};
  for (const ln of linesMeta.lines) L[ln.id] = ln;
  const DUR = Number(linesMeta.duration);

  // Scene windows tightly bound to exact spoken line starts/ends
  const W = {
    s1: [0, L.s2.start],
    s2: [L.s2.start, L.s3.start],
    s3: [L.s3.start, L.s4.start],
    s4: [L.s4.start, L.s5.start],
    s5: [L.s5.start, L.s6.start],
    s6: [L.s6.start, L.s7.start],
    s7: [L.s7.start, L.s8.start],
    s8: [L.s8.start, DUR],
  };

  const s2Mid = L.s2.start + (L.s2.end - L.s2.start) * 0.56;
  const wipe1Start = s2Mid - 0.34;
  const wipe1End = s2Mid + 0.14;
  const wipe2Start = L.s8.start - 0.36;
  const wipe2End = L.s8.start + 0.14;

  // Export exact SFX cues for mix.py
  window.VIDEO_META = { width: 1920, height: 1080, fps: 30, duration: DUR };
  window.VIDEO_CUES = () => [
    { t: 0.08, type: "whoosh", dur: 0.42 },
    { t: 0.42, type: "sparkle" },
    { t: 2.35, type: "pop" },
    { t: 2.52, type: "pop" },
    { t: 2.68, type: "pop" },
    { t: 2.84, type: "pop" },
    { t: 3.10, type: "tick" },
    { t: 3.25, type: "tick" },
    { t: 3.40, type: "tick" },
    { t: 3.55, type: "tick" },
    { t: W.s2[0] + 0.05, type: "whoosh", dur: 0.34 },
    { t: W.s2[0] + 0.74, type: "click" },
    { t: W.s2[0] + 0.82, type: "alert" },
    { t: wipe1Start, type: "riser", dur: 0.45 },
    { t: wipe1End + 0.05, type: "chime" },
    { t: W.s3[0] + 0.15, type: "pop" },
    { t: W.s3[0] + 0.32, type: "pop" },
    { t: W.s3[0] + 0.48, type: "pop" },
    { t: W.s3[0] + 0.64, type: "pop" },
    { t: W.s3[0] + 2.55, type: "click" },
    { t: W.s3[0] + 2.75, type: "whoosh", dur: 0.42 },
    { t: W.s4[0] + 0.12, type: "snap" },
    { t: W.s4[0] + 0.85, type: "click" },
    { t: W.s4[0] + 1.85, type: "scan", dur: 1.55 },
    { t: W.s4[0] + 2.25, type: "tick" },
    { t: W.s4[0] + 2.60, type: "tick" },
    { t: W.s4[0] + 2.95, type: "tick" },
    { t: W.s4[0] + 3.30, type: "tick" },
    { t: W.s5[0] + 0.25, type: "pop" },
    { t: W.s5[0] + 0.60, type: "pop" },
    { t: W.s5[0] + 0.95, type: "pop" },
    { t: W.s5[0] + 2.85, type: "click" },
    { t: W.s5[0] + 2.92, type: "chime" },
    { t: W.s6[0] + 0.12, type: "pop" },
    { t: W.s6[0] + 1.15, type: "snap" },
    { t: W.s6[0] + 2.25, type: "whoosh", dur: 0.38 },
    { t: W.s6[0] + 2.65, type: "click" },
    { t: W.s6[0] + 3.15, type: "pop" },
    { t: W.s7[0] + 0.15, type: "tick" },
    { t: W.s7[0] + 0.42, type: "tick" },
    { t: W.s7[0] + 0.69, type: "tick" },
    { t: W.s7[0] + 0.96, type: "tick" },
    { t: W.s7[0] + 1.23, type: "tick" },
    { t: W.s7[0] + 2.45, type: "snap" },
    { t: wipe2Start, type: "riser", dur: 0.48 },
    { t: wipe2End + 0.18, type: "chime" },
    { t: wipe2End + 0.85, type: "sparkle" },
  ];

  const wipeCanvas = document.getElementById("wipe-canvas");
  const cornerBug = document.getElementById("corner-bug");
  const captionBar = document.getElementById("caption-bar");

  const showOnly = (id) => {
    for (let i = 1; i <= 8; i++) {
      const el = document.getElementById(`scene-${i}`);
      el.classList.toggle("active", `scene-${i}` === id);
    }
  };

  // Pure deterministic renderer called for EVERY frame
  window.RENDER_AT = function RENDER_AT(t) {
    // 1. Halftone radial wipe overlay math
    let wipeProg = 0;
    let wipeColor = "#09453F";
    if (t >= wipe1Start && t <= wipe1End + 0.32) {
      if (t <= wipe1End) {
        wipeProg = easeInOutCubic(prog(t, wipe1Start, wipe1End));
      } else {
        wipeProg = 1 - easeOutCubic(prog(t, wipe1End, wipe1End + 0.32));
      }
      wipeColor = "#09453F";
    } else if (t >= wipe2Start && t <= wipe2End + 0.36) {
      if (t <= wipe2End) {
        wipeProg = easeInOutCubic(prog(t, wipe2Start, wipe2End));
      } else {
        wipeProg = 1 - easeOutCubic(prog(t, wipe2End, wipe2End + 0.36));
      }
      wipeColor = "#073C37";
    }
    drawHalftoneWipe(wipeCanvas, wipeProg, wipeColor, 960, 540);

    // 2. Determine active scene
    let activeId = "scene-8";
    for (let i = 1; i <= 8; i++) {
      const key = `s${i}`;
      if (t >= W[key][0] && t < W[key][1]) {
        activeId = `scene-${i}`;
        break;
      }
    }
    showOnly(activeId);

    // Persistent top-right bug on light scenes 1, 4, 5, 6, 7
    const isDark =
      activeId === "scene-3" ||
      activeId === "scene-8" ||
      (activeId === "scene-2" && t >= s2Mid);
    cornerBug.style.opacity =
      isDark || activeId === "scene-1" ? "0" : "0.94";

    // 3. Caption bar synced to spoken lines (hide on finale s8 lockup for clean end-card)
    let activeLine = null;
    for (const ln of linesMeta.lines) {
      if (t >= ln.start - 0.12 && t <= ln.end + 0.25) {
        activeLine = ln;
        break;
      }
    }
    if (activeLine && activeLine.id !== "s8") {
      const inP = easeOutCubic(prog(t, activeLine.start - 0.12, activeLine.start + 0.18));
      const outP = 1 - easeInCubic(prog(t, activeLine.end + 0.05, activeLine.end + 0.25));
      captionBar.innerHTML = highlightCaption(activeLine.text, activeLine.id);
      captionBar.classList.toggle("on-dark", isDark);
      captionBar.style.opacity = String(clamp(Math.min(inP, outP)));
      captionBar.style.transform = `translate3d(-50%, ${lerp(14, 0, inP)}px, 0)`;
    } else {
      captionBar.style.opacity = "0";
    }

    // 4. Scene-by-scene deterministic choreography
    if (activeId === "scene-1") {
      const d = W.s1[1] - W.s1[0];
      const splitT = Math.min(2.25, d * 0.52);

      // Headline beat
      const headline = document.getElementById("s1-headline");
      const hOut = prog(t, splitT - 0.18, splitT + 0.08);
      headline.style.opacity = String(1 - hOut);
      headline.style.transform = `scale(${lerp(1, 0.92, hOut)})`;

      const oScaleP = easeOutExpo(prog(t, 0.0, 0.65));
      const bigO = document.getElementById("s1-big-o");
      bigO.style.transform = `scale(${lerp(6.8, 1, oScaleP)})`;
      bigO.style.filter = oScaleP < 0.92 ? `blur(${lerp(14, 0, oScaleP).toFixed(1)}px)` : "none";

      applyBlurReveal(document.getElementById("s1-rest-o"), prog(t, 0.36, 0.72), 26, 0, 10);
      applyBlurReveal(document.getElementById("s1-w2"), prog(t, 0.48, 0.88), 34, 0, 12);
      applyBlurReveal(document.getElementById("s1-w3"), prog(t, 0.62, 1.02), 34, 0, 12);
      applyBlurReveal(document.getElementById("s1-sub"), prog(t, 0.96, 1.48), 0, 26, 8);

      // Curved arc + star trail
      const arcP = easeInOutCubic(prog(t, 0.15, 2.05));
      const arcPath = document.getElementById("s1-arc-path");
      arcPath.style.strokeDashoffset = String(lerp(2400, 0, arcP));
      arcPath.style.opacity = String(1 - hOut);
      const starEl = document.getElementById("s1-star");
      const sp =
        arcP < 0.5
          ? quadBezier({ x: 1500, y: 220 }, { x: 1700, y: 660 }, { x: 880, y: 790 }, arcP * 2)
          : quadBezier({ x: 880, y: 790 }, { x: 320, y: 860 }, { x: 360, y: 340 }, (arcP - 0.5) * 2);
      starEl.style.transform = `translate3d(${sp.x - 27}px, ${sp.y - 27}px, 0) rotate(${(arcP * 360).toFixed(1)}deg) scale(${lerp(0.55, 1.1, Math.sin(arcP * Math.PI))})`;
      starEl.style.opacity = String(clamp(arcP * 4) * (1 - hOut));

      // Role badge stack + ticking +1 -> +8 counter
      const stack = document.getElementById("s1-stack-wrap");
      const sIn = prog(t, splitT, splitT + 0.25);
      stack.style.opacity = String(sIn);
      ["s1-av0", "s1-av1", "s1-av2", "s1-av3"].forEach((id, i) => {
        const av = document.getElementById(id);
        const ap = spring(prog(t, splitT + i * 0.14, splitT + i * 0.14 + 0.45), 9, 4.8);
        av.style.opacity = String(clamp(ap * 2));
        av.style.transform = `scale(${lerp(0.45, 1, ap)}) translateY(${lerp(26, 0, ap)}px)`;
      });
      const cp = spring(prog(t, splitT + 0.58, splitT + 0.98), 9, 4.8);
      const cpEl = document.getElementById("s1-counter-pill");
      cpEl.style.opacity = String(clamp(cp * 2));
      cpEl.style.transform = `scale(${lerp(0.4, 1, cp)})`;
      const numP = easeOutCubic(prog(t, splitT + 0.72, splitT + 1.45));
      document.getElementById("s1-count-num").textContent = `+${Math.max(1, Math.round(lerp(1, 8, numP)))}`;
      applyBlurReveal(document.getElementById("s1-stack-label"), prog(t, splitT + 0.75, splitT + 1.25), 0, 20, 6);
    }

    if (activeId === "scene-2") {
      const lt = t - W.s2[0];
      const d = W.s2[1] - W.s2[0];
      const s2MidLocal = d * 0.56;
      const brandPanel = document.getElementById("s2-brand-panel");
      if (t < s2Mid) {
        brandPanel.style.opacity = "0";
        // Crisp centered zoom in onto the status pill
        const zoomP = easeInOutCubic(prog(lt, 0.35, 1.05));
        document.getElementById("s2-cam").style.transform = `scale(${lerp(1.0, 1.24, zoomP)}) translate3d(${lerp(0, -64, zoomP)}px, ${lerp(0, -14, zoomP)}px, 0)`;

        // Cursor flies to pill and clicks early so viewer sees crimson flash before wipe
        const cp = easeInOutCubic(prog(lt, 0.05, 0.68));
        const pos = quadBezier({ x: 680, y: 740 }, { x: 1120, y: 740 }, { x: 1410, y: 550 }, cp);
        const clickPress = lt > 0.72 && lt < 0.90 ? Math.sin(prog(lt, 0.72, 0.90) * Math.PI) : 0;
        setCursor(document.getElementById("s2-cursor"), pos.x, pos.y, clickPress, 1);

        const flipped = lt >= 0.80 && s2MidLocal > 0;
        const pill = document.getElementById("s2-status-pill");
        const pillScale = flipped ? 1 + (1 - easeOutCubic(prog(lt, 1.06, 1.32))) * 0.14 : 1 - clickPress * 0.08;
        pill.style.transform = `scale(${pillScale.toFixed(3)})`;
        if (flipped) {
          pill.style.background = "#BA1A1A";
          pill.style.color = "#FFFFFF";
          document.getElementById("s2-pill-icon").textContent = "!";
          document.getElementById("s2-pill-txt").textContent = "Outdated & over";
          document.getElementById("s2-budget-val").textContent = "PHP 65,000.00";
          document.getElementById("s2-budget-val").style.color = "#BA1A1A";
          document.getElementById("s2-shortfall").style.opacity = "1";
        } else {
          pill.style.background = "#B9EFE6";
          pill.style.color = "#00201C";
          document.getElementById("s2-pill-icon").textContent = "✓";
          document.getElementById("s2-pill-txt").textContent = "OK to Sign";
          document.getElementById("s2-budget-val").textContent = "PHP 80,000.00";
          document.getElementById("s2-budget-val").style.color = "#0D5C54";
          document.getElementById("s2-shortfall").style.opacity = "0";
        }
      } else {
        brandPanel.style.opacity = "1";
        const bt = t - s2Mid;
        animateLogoBuild(document.querySelector("#s2-logo-wrap svg"), clamp(bt / 0.85));
        applyBlurReveal(document.getElementById("s2-wordmark"), prog(bt, 0.25, 0.78), 46, 0, 12);
        applyBlurReveal(document.getElementById("s2-tagline"), prog(bt, 0.55, 1.05), 32, 0, 8);
      }
    }

    if (activeId === "scene-3") {
      const lt = t - W.s3[0];
      const browserP = easeOutExpo(prog(lt, 0.0, 0.85));
      const tiltP = easeInOutCubic(prog(lt, 2.5, 3.85));
      const rotY = lerp(0, -11, tiltP);
      const rotX = lerp(0, 4.5, tiltP);
      const scale = lerp(0.84, 1.0, browserP) * lerp(1.0, 0.96, tiltP);
      document.getElementById("s3-browser").style.transform = `scale(${scale.toFixed(3)}) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg)`;
      document.getElementById("s3-browser").style.opacity = String(clamp(browserP * 1.4));

      // Stagger cards settling in
      ["s3-c0", "s3-c1", "s3-c2", "s3-c3", "s3-c4"].forEach((id, i) => {
        const el = document.getElementById(id);
        const cp = spring(prog(lt, 0.14 + i * 0.11, 0.65 + i * 0.11), 9, 5.2);
        el.style.transform = `translate3d(0, ${lerp(44, 0, cp)}px, 0) scale(${lerp(0.92, 1, cp)})`;
        el.style.opacity = String(clamp(cp * 1.6));
      });

      // Rolling budget KPI + progress bars
      const rollP = easeOutCubic(prog(lt, 0.35, 1.85));
      document.getElementById("s3-kpi-budget").textContent = formatPHP(5118897 * rollP);
      document.getElementById("s3-bar-main").style.width = `${(21 * rollP).toFixed(1)}%`;
      const fVals = [89.8, 68, 32, 54];
      fVals.forEach((pct, i) => {
        document.getElementById(`s3-f${i}`).style.width = `${(pct * rollP).toFixed(1)}%`;
      });

      // Cursor clicks Budget tab, then card lifts forward in Z-depth
      const cPos = quadBezier({ x: 960, y: 800 }, { x: 460, y: 580 }, { x: 380, y: 318 }, easeInOutCubic(prog(lt, 1.35, 2.45)));
      const press = lt > 2.48 && lt < 2.66 ? Math.sin(prog(lt, 2.48, 2.66) * Math.PI) : 0;
      setCursor(document.getElementById("s3-cursor"), cPos.x, cPos.y, press, lt > 1.25 && lt < 3.6 ? 1 : 0);

      const navActive = lt >= 2.55;
      document.getElementById("s3-nav-home").style.background = navActive ? "transparent" : "#CBEAE4";
      document.getElementById("s3-nav-budget").style.background = navActive ? "#CBEAE4" : "transparent";

      const liftEl = document.getElementById("s3-float-card");
      const liftY = lerp(24, -18, tiltP);
      const liftScale = lerp(0.95, 1.07, tiltP);
      liftEl.style.transform = `translate3d(${lerp(0, 14, tiltP)}px, ${liftY}px, ${lerp(0, 70, tiltP)}px) scale(${liftScale.toFixed(3)})`;
      liftEl.style.boxShadow = `0 ${lerp(18, 48, tiltP)}px ${lerp(36, 92, tiltP)}px rgba(186,26,26,${lerp(0.10, 0.24, tiltP)})`;
    }

    if (activeId === "scene-4") {
      const lt = t - W.s4[0];
      const morphWrap = document.getElementById("s4-morph-wrap");
      const scanWrap = document.getElementById("s4-scan-wrap");

      if (lt < 1.45) {
        morphWrap.style.opacity = String(1 - prog(lt, 1.2, 1.45));
        scanWrap.style.opacity = "0";
        const fanP = easeOutBack(prog(lt, 0.08, 0.65), 1.4);
        const w = lerp(350, 960, clamp(fanP));
        document.getElementById("s4-selbox").style.width = `${w}px`;
        document.getElementById("s4-p0").style.opacity = String(clamp((fanP - 0.15) * 1.6));
        document.getElementById("s4-p2").style.opacity = String(clamp((fanP - 0.15) * 1.6));
        document.getElementById("s4-p0").style.transform = `translateX(${lerp(80, 0, clamp(fanP))}px)`;
        document.getElementById("s4-p2").style.transform = `translateX(${lerp(-80, 0, clamp(fanP))}px)`;

        const curPos = quadBezier({ x: 1320, y: 820 }, { x: 1080, y: 690 }, { x: 960, y: 555 }, easeInOutCubic(prog(lt, 0.35, 0.85)));
        const press = lt > 0.86 && lt < 1.06 ? Math.sin(prog(lt, 0.86, 1.06) * Math.PI) : 0;
        setCursor(document.getElementById("s4-cursor"), curPos.x, curPos.y, press, 1);
      } else {
        morphWrap.style.opacity = "0";
        const st = lt - 1.45;
        const sIn = easeOutCubic(prog(st, 0, 0.45));
        scanWrap.style.opacity = String(sIn);
        scanWrap.style.transform = `scale(${lerp(0.95, 1, sIn)})`;

        // Laser scan bar sweeps down redacted card
        const laserP = prog(st, 0.35, 1.95);
        const laser = document.getElementById("s4-laser");
        laser.style.opacity = laserP > 0 && laserP < 1 ? "1" : "0";
        laser.style.top = `${lerp(84, 345, laserP)}px`;

        ["s4-r0", "s4-r1", "s4-r2", "s4-r3"].forEach((id, idx) => {
          const el = document.getElementById(id);
          const trigger = 0.62 + idx * 0.32;
          const rp = easeOutBack(prog(st, trigger, trigger + 0.34), 1.5);
          el.style.opacity = String(lerp(0.2, 1, clamp(rp)));
          el.style.transform = `scale(${lerp(0.86, 1, rp)})`;
        });
      }
    }

    if (activeId === "scene-5") {
      const lt = t - W.s5[0];
      const restored = lt >= 2.9;

      // Banner state flip on Restore click
      const banner = document.getElementById("s5-banner");
      const icon = document.getElementById("s5-banner-icon");
      const title = document.getElementById("s5-banner-title");
      const sub = document.getElementById("s5-banner-sub");
      const row1 = document.getElementById("s5-row1");
      const row1St = document.getElementById("s5-row1-st");

      if (restored) {
        banner.style.background = "#B9EFE6";
        banner.style.borderColor = "#0D5C54";
        icon.style.background = "#0D5C54";
        icon.textContent = "✓";
        title.style.color = "#00201C";
        title.textContent = "All records intact (10 of 10)";
        sub.style.color = "#05201C";
        sub.textContent = "Every saved file matches its locked SHA-256 original copy.";
        row1.style.background = "transparent";
        row1St.style.background = "#B9EFE6";
        row1St.style.color = "#00201C";
        row1St.textContent = "Intact";
        document.getElementById("s5-bub-b").textContent = "Hash verified";
      } else {
        banner.style.background = "#FFDAD6";
        banner.style.borderColor = "#BA1A1A";
        icon.style.background = "#BA1A1A";
        icon.textContent = "!";
        title.style.color = "#410002";
        title.textContent = "File change detected";
        sub.style.color = "#690005";
        sub.textContent = "BFR-A7-2026-Q2 does not match the locked SHA-256 copy.";
        row1.style.background = "#FFF3F2";
        row1St.style.background = "#FFDAD6";
        row1St.style.color = "#BA1A1A";
        row1St.textContent = "Changed";
        document.getElementById("s5-bub-b").textContent = "Hash mismatch";
      }

      // 3 Named Role Cursors gliding smoothly
      const aPos = quadBezier({ x: 260, y: 800 }, { x: 460, y: 660 }, { x: 640, y: 500 }, easeInOutCubic(prog(lt, 0.1, 1.5)));
      setCursor(document.getElementById("s5-cur-a"), aPos.x, aPos.y, 0, clamp(prog(lt, 0, 0.35)));

      const bPos =
        lt < 2.2
          ? quadBezier({ x: 1620, y: 840 }, { x: 1420, y: 640 }, { x: 1260, y: 540 }, easeInOutCubic(prog(lt, 0.25, 1.45)))
          : quadBezier({ x: 1260, y: 540 }, { x: 1450, y: 400 }, { x: 1580, y: 295 }, easeInOutCubic(prog(lt, 2.2, 2.82)));
      const bPress = lt > 2.82 && lt < 3.0 ? Math.sin(prog(lt, 2.82, 3.0) * Math.PI) : 0;
      setCursor(document.getElementById("s5-cur-b"), bPos.x, bPos.y, bPress, clamp(prog(lt, 0.15, 0.45)));

      const cPos = quadBezier({ x: 1080, y: 920 }, { x: 960, y: 780 }, { x: 860, y: 660 }, easeInOutCubic(prog(lt, 0.45, 1.75)));
      setCursor(document.getElementById("s5-cur-c"), cPos.x, cPos.y, 0, clamp(prog(lt, 0.35, 0.65)));
    }

    if (activeId === "scene-6") {
      const lt = t - W.s6[0];
      const promptStr = "Are any vouchers over budget?";
      const chars = Math.floor(clamp(prog(lt, 0.08, 1.05)) * promptStr.length);
      document.getElementById("s6-typed").textContent = promptStr.slice(0, chars);

      const repP = spring(prog(lt, 1.12, 1.65), 9, 5.2);
      const repEl = document.getElementById("s6-reply");
      repEl.style.opacity = String(clamp(repP * 1.4));
      repEl.style.transform = `translate3d(0, ${lerp(24, 0, repP)}px, 0)`;

      const briefP = easeOutCubic(prog(lt, 2.15, 2.68));
      const briefEl = document.getElementById("s6-brief");
      briefEl.style.opacity = String(briefP);
      briefEl.style.transform = `translate3d(0, ${lerp(34, 0, briefP)}px, 0)`;

      // Language flip English -> Bisaya
      const isCeb = lt >= 2.65;
      document.getElementById("s6-lang-en").className = isCeb ? "pill" : "pill pill-solid-teal";
      document.getElementById("s6-lang-en").style.color = isCeb ? "#3F4946" : "#FFFFFF";
      document.getElementById("s6-lang-ceb").className = isCeb ? "pill pill-solid-teal" : "pill";
      document.getElementById("s6-lang-ceb").style.color = isCeb ? "#FFFFFF" : "#3F4946";
      document.getElementById("s6-reply-text").textContent = isCeb
        ? "Kulang og PHP 8,500.00 kontra sa budget line."
        : "Short by PHP 8,500.00 against approved line.";

      // Phone mockup glides in from right
      const phoneP = easeOutExpo(prog(lt, 2.85, 3.65));
      const phoneWrap = document.getElementById("s6-phone-wrap");
      phoneWrap.style.opacity = String(clamp(phoneP * 1.5));
      phoneWrap.style.transform = `translate3d(${lerp(180, 0, phoneP)}px, ${lerp(26, 0, phoneP)}px, 0)`;
    }

    if (activeId === "scene-7") {
      const lt = t - W.s7[0];
      const d = W.s7[1] - W.s7[0];
      const splitT = Math.min(2.35, d * 0.54);
      const mWrap = document.getElementById("s7-marquee-wrap");
      const bWrap = document.getElementById("s7-bracket-wrap");

      if (lt < splitT) {
        mWrap.style.opacity = String(1 - prog(lt, splitT - 0.25, splitT));
        bWrap.style.opacity = "0";
        const scrollY = lerp(80, -80, easeInOutCubic(prog(lt, 0, splitT)));
        document.getElementById("s7-list").style.transform = `translate3d(0, ${scrollY}px, 0)`;
        for (let i = 0; i < 5; i++) {
          const cp = spring(prog(lt, 0.1 + i * 0.24, 0.45 + i * 0.24), 10, 4.6);
          const chk = document.getElementById(`s7-chk-${i}`);
          chk.style.transform = `scale(${lerp(0.25, 1, cp)})`;
          document.getElementById(`s7-r${i}`).style.opacity = String(clamp(0.25 + cp * 0.85));
        }
      } else {
        mWrap.style.opacity = "0";
        const bt = lt - splitT;
        const bp = easeOutBack(prog(bt, 0, 0.55), 1.3);
        bWrap.style.opacity = String(clamp(bp * 1.4));
        document.getElementById("s7-brackets").style.transform = `scale(${lerp(0.86, 1, bp)})`;
      }
    }

    if (activeId === "scene-8") {
      const lt = t - W.s8[0];
      animateLogoBuild(document.querySelector("#s8-logo-wrap svg"), clamp(lt / 0.88));
      applyBlurReveal(document.getElementById("s8-wordmark"), prog(lt, 0.28, 0.82), 0, 32, 12);
      const rp = easeOutExpo(prog(lt, 0.55, 0.98));
      document.getElementById("s8-rule").style.transform = `scaleX(${rp})`;
      applyBlurReveal(document.getElementById("s8-tag"), prog(lt, 0.68, 1.25), 0, 22, 8);
      applyBlurReveal(document.getElementById("s8-footer"), prog(lt, 0.98, 1.5), 0, 18, 6);
    }
  };

  // Signal ready to Chrome CDP after fonts attempt load
  try {
    await Promise.race([
      document.fonts?.ready || Promise.resolve(),
      new Promise((r) => setTimeout(r, 1500)),
    ]);
  } catch {}
  window.RENDER_AT(0);
  window.VIDEO_READY = true;
}

init();
