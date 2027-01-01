(function () {
  "use strict";

  const OM = window.OM;
  const BRAND = window.BF_BRAND;

  const W = 1920;
  const H = 1080;

  const RAMP_WHIP = OM.bezier(0.83, 0, 0.17, 1);
  const RAMP_SILK = OM.bezier(0.22, 1, 0.36, 1);
  const RAMP_GLIDE = OM.bezier(0.65, 0, 0.35, 1);

  // Exact verified pixel centers on the z=0 1280x800 page plane
  const POS_EDIT_LAPTOP = [1149.8, 291.8];
  const POS_DROP_ZONE = [482, 418];
  const POS_BRIEF_BISAYA = [1118.4, 120];

  // Exact 1-pixel measured highlight boxes
  const BOX = {
    homeUrgent: { x: 307, y: 486, w: 588, h: 188, color: "#BA1A1A" },
    homeHigh: { x: 307, y: 688, w: 588, h: 110, color: "#D99B26" },
    editLaptop: { x: 1074, y: 273, w: 152, h: 38, color: "#0D5C54" },
    laptopRow: { x: 288, y: 636, w: 952, h: 113, color: "#BA1A1A" },
    dropZone: { x: 285, y: 295, w: 394, h: 247, color: "#0D5C54" },
    intakeMint: { x: 782, y: 150, w: 456, h: 194, color: "#0D5C54" },
  };

  let BEATS_DATA = null;
  let PAPER_BOXES = null;
  let DUR = 49.2;
  let BEAT = 60 / 84; // 0.7142857s
  let DROP = 22.8571; // Exact 1:20.06 beat drop — APP FEATURES LAUNCH RIGHT HERE!
  let BOOM = 45.0;    // Exact final impact boom
  let CAM3D = [];
  let IMPACTS = [];
  let CUES = [];

  const $ = (id) => document.getElementById(id);
  const elGround = $("ground");
  const elBgCanvas = $("bg-canvas");
  const ctxBg = elBgCanvas.getContext("2d");
  const elDotCanvas = $("dot-matrix-canvas");
  const ctxDot = elDotCanvas.getContext("2d");

  const elTeal = $("teal-stage");
  const elTealMark = $("teal-mark");
  const elTealWord = $("teal-wordmark");
  const elTealTag = $("teal-tagline");
  const elTealCredit = $("teal-credit");
  const elCam3D = $("camera-3d");

  const elAppFrame = $("app-shell-frame");
  const elAppNext = $("app-shell-next");
  const elAppViewport = $("app-shell-viewport");
  const elPlateA = $("app-plate-a");
  const elPlateB = $("app-plate-b");
  const elPlateNext = $("app-plate-next");
  const elAppScrim = $("app-shell-scrim");
  const elSpotRing = $("app-spot-ring");
  const elAppCursor = $("app-cursor");
  const elAppRipple = $("app-ripple");

  const elFanCards = $("fan-cards");
  const elMorph = $("morph-squircle");
  const elMisprint = $("paper-misprint-wrap");
  const elMisprintScan = $("misprint-scan");
  const elMisprintMarker = $("misprint-marker");
  const elMisprintCallout = $("misprint-callout");

  const elBudget = $("budget-flow-stage");
  const elBfBanner = $("bf-banner-pill");
  const elBfCapVal = $("bf-cap-val");
  const elBfSliderFill = $("bf-slider-fill");
  const elBfSliderThumb = $("bf-slider-thumb");
  const elBfSigLine = $("bf-sig-line");
  const elBfArrow = $("bf-arrow");
  const elBfPulse = $("bf-pulse");
  const elBfSigLabel = $("bf-sig-label");
  const elBfRight = $("bf-right-card");
  const elBfCapLine = $("bf-cap-line");
  const elBfReqBar = $("bf-req-bar");
  const elBfStatusPill = $("bf-status-pill");
  const elBfDiffNum = $("bf-diff-num");

  const elCourt = $("paper-court-wrap");
  const elScanBeam = $("scan-beam");
  const elRedactLayer = $("redact-layer");
  const elRedactBadge = $("redact-badge");

  const elSeal = $("seal-chain-stage");

  const elAi = $("ai-chat-stage");
  const elAiPill = $("ai-lang-pill");
  const elAlEn = $("al-en"), elAlCeb = $("al-ceb"), elAlTl = $("al-tl");
  const elAiUser = $("ai-user-bubble"), elAiBadge = $("ai-bot-badge"), elAiText = $("ai-bot-text");
  const elAiFlag = $("ai-flag-card"), elAfTitle = $("af-title"), elAfDesc = $("af-desc");

  const elBrief = $("brief-stage");
  const elBriefCeb = $("brief-ceb");
  const elBriefFx = $("brief-fx");
  const ctxBriefFx = elBriefFx.getContext("2d");
  const elBriefCursor = $("brief-cursor"), elBriefRipple = $("brief-ripple");
  const elPhone = $("phone-frame"), elPhoneB = $("phone-b");

  const elHeroLayer = $("hero-type-layer");
  const elHeroStar = $("hero-star");
  const elHeroType = $("hero-type");
  const elSplitLayer = $("split-type-layer");
  const elSplitHead = $("split-headline");
  const elPillars = $("pillars-layer");
  const elPillarsSub = $("pillars-sub");
  const elImpact = $("impact-flash");
  const elImpactRing = $("impact-ring");

  const b = (n) => n * BEAT;

  const srcCache = new WeakMap();
  function setImg(el, src) {
    if (srcCache.get(el) !== src) { el.src = src; srcCache.set(el, src); }
  }

  function preloadImg(src) {
    return new Promise((res) => {
      const im = new Image(); im.onload = () => res(im); im.onerror = () => res(im); im.src = src;
    });
  }

  function lerpColor(hexA, hexB, k) {
    const t = OM.clamp(k);
    const pa = (h, i) => parseInt(h.slice(i, i + 2), 16);
    return `rgb(${Math.round(OM.lerp(pa(hexA, 1), pa(hexB, 1), t))}, ${Math.round(OM.lerp(pa(hexA, 3), pa(hexB, 3), t))}, ${Math.round(OM.lerp(pa(hexA, 5), pa(hexB, 5), t))})`;
  }

  function smoothWindow(t, t0, t1, fIn = 0.18, fOut = 0.18) {
    if (t < t0 || t > t1) return 0;
    return Math.min(OM.seg(t, t0, t0 + fIn), 1 - OM.seg(t, t1 - fOut, t1));
  }

  function findCurveTime(t0, t1, targetK, curveFn) {
    let lo = 0, hi = 1;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) * 0.5;
      if (curveFn(mid) < targetK) lo = mid; else hi = mid;
    }
    return t0 + ((lo + hi) * 0.5) * (t1 - t0);
  }

  function sampleEnergy(t, key) {
    if (!BEATS_DATA || !BEATS_DATA.energy30fps) return 0;
    const arr = BEATS_DATA.energy30fps[key];
    const idx = Math.max(0, Math.min(arr.length - 1, Math.round(t * 30)));
    return arr[idx] || 0;
  }

  function evalCam3D(t) {
    if (!CAM3D.length) return { fx: 640, fy: 400, zoom: 1, rx: 0, ry: 0, rz: 0, ox: 0, oy: 0 };
    if (t <= CAM3D[0].t) return { ...CAM3D[0] };
    const last = CAM3D[CAM3D.length - 1];
    if (t >= last.t) return { ...last };
    let i = 0;
    while (CAM3D[i + 1].t < t) i++;
    const a = CAM3D[i], c2 = CAM3D[i + 1];
    const k = (c2.curve || RAMP_GLIDE)(OM.seg(t, a.t, c2.t));
    return {
      fx: OM.lerp(a.fx, c2.fx, k),
      fy: OM.lerp(a.fy, c2.fy, k),
      zoom: Math.exp(OM.lerp(Math.log(Math.max(0.2, a.zoom)), Math.log(Math.max(0.2, c2.zoom)), k)),
      rx: OM.lerp(a.rx ?? 0, c2.rx ?? 0, k),
      ry: OM.lerp(a.ry ?? 0, c2.ry ?? 0, k),
      rz: OM.lerp(a.rz ?? 0, c2.rz ?? 0, k),
      ox: OM.lerp(a.ox ?? 0, c2.ox ?? 0, k),
      oy: OM.lerp(a.oy ?? 0, c2.oy ?? 0, k),
    };
  }

  function impactShake(t) {
    let sx = 0, sy = 0;
    for (const imp of IMPACTS) {
      const dt = t - imp.t;
      if (dt >= 0 && dt <= 0.22) {
        const amp = (imp.amp || 7) * Math.exp(-18 * dt);
        sx += Math.sin(dt * 120) * amp;
        sy += Math.cos(dt * 145) * amp * 0.7;
      }
    }
    return { sx, sy };
  }

  function applyCam3D(c, t) {
    const sh = impactShake(t);
    const bass = sampleEnergy(t, "bass");
    // Gentle bass pulse during Act II drop (smooth, readable!)
    const bassPulse = t >= DROP && t < BOOM ? Math.max(0, bass - 0.38) * 0.03 : 0;
    const z = c.zoom * (1 + bassPulse);
    const tx = (640 - c.fx) * z + c.ox + sh.sx;
    const ty = (400 - c.fy) * z + c.oy + sh.sy;
    elCam3D.style.transform =
      `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0px) ` +
      `rotateZ(${c.rz.toFixed(3)}deg) rotateX(${c.rx.toFixed(3)}deg) rotateY(${c.ry.toFixed(3)}deg) ` +
      `scale(${z.toFixed(4)})`;

    // Unified dark civic charcoal during Bar 5..8 AND Finale (NO sudden jarring green wall!)
    const inDark = (t >= b(16) && t < DROP) || t >= BOOM;
    elGround.style.background = inDark ? "#0E1715" : "#F6F7F4";
    ctxBg.clearRect(0, 0, W, H);

    if (inDark) {
      const cx = W / 2, cy = H / 2;
      const lead = sampleEnergy(t, "lead");
      for (let ring = 0; ring < 5; ring++) {
        const phase = ((t - b(16)) * 0.48 + ring * 0.20) % 1;
        const tight = t < DROP ? RAMP_GLIDE(OM.seg(t, b(28), DROP)) : 0;
        const r = OM.lerp(130 + phase * 820, 140 + ring * 55, tight) + bass * 22;
        const alpha = (1 - phase) * (0.24 + bass * 0.18 + lead * 0.10);
        ctxBg.strokeStyle = ring % 2 === 0
          ? `rgba(185, 239, 230, ${alpha.toFixed(3)})`
          : `rgba(217, 155, 38, ${(alpha * 0.65).toFixed(3)})`;
        ctxBg.lineWidth = 2.0 + bass * 2.0;
        ctxBg.beginPath();
        ctxBg.arc(cx, cy, Math.max(10, r), 0, Math.PI * 2);
        ctxBg.stroke();
      }
      ctxBg.strokeStyle = "rgba(185, 239, 230, 0.07)";
      ctxBg.lineWidth = 1.5;
      ctxBg.beginPath();
      ctxBg.moveTo(0, cy); ctxBg.lineTo(W, cy);
      ctxBg.moveTo(cx, 0); ctxBg.lineTo(cx, H);
      ctxBg.stroke();
    } else {
      const sp = 56;
      const ox = (-(c.fx - 640) * 0.22) % sp;
      const oy = (-(c.fy - 400) * 0.22) % sp;
      ctxBg.fillStyle = "rgba(23, 29, 27, 0.065)";
      for (let x = ox - sp; x < W + sp; x += sp) {
        for (let y = oy - sp; y < H + sp; y += sp) {
          ctxBg.beginPath();
          ctxBg.arc(x, y, 1.4, 0, Math.PI * 2);
          ctxBg.fill();
        }
      }
    }
  }

  function buildRedactBars() {
    elRedactLayer.innerHTML = "";
    const cw = 620, ch = 1102;
    PAPER_BOXES.court.redactions.forEach((item) => {
      const [nx, ny, nw, nh] = item.box;
      const div = document.createElement("div");
      div.className = "redact-bar";
      div.id = `rb-${item.id}`;
      div.style.left = `${Math.max(4, nx * cw - 12)}px`;
      div.style.top = `${Math.max(4, ny * ch - 5)}px`;
      div.style.width = `${Math.max(126, nw * cw + 26)}px`;
      div.style.height = `${Math.max(30, nh * ch + 12)}px`;
      div.textContent = "REDACTED";
      elRedactLayer.appendChild(div);
    });
  }

  function drawMarker(ctx, rect, t, t0, t1, color, alpha = 0.25) {
    if (t < t0 || t > t1 + 0.24) return;
    const k = RAMP_SILK(OM.seg(t, t0, t0 + 0.24));
    const fade = 1 - OM.seg(t, t1, t1 + 0.24);
    ctx.save();
    ctx.globalAlpha = alpha * fade;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w * k, rect.h, 8);
    ctx.fill();
    ctx.restore();
  }

  function buildTimeline() {
    // Beat-locked Impact Frames — 1:20 DROP launches the REAL APP FEATURES!
    IMPACTS = [
      { t: b(10), color: "#BA1A1A", alpha: 0.24, amp: 7, ring: true },       // 7.14s Audit nightmare
      { t: b(16), color: "#0D5C54", alpha: 0.20, amp: 5, ring: true },       // 11.43s Dark radar shift
      { t: DROP, color: "#B9EFE6", alpha: 0.34, amp: 10, ring: true },       // 22.86s 1:20 DROP -> APP LAUNCHES!!
      { t: b(44), color: "#BA1A1A", alpha: 0.28, amp: 9, ring: true },       // 31.43s -₱15,000 Short!
      { t: b(49.5), color: "#FFFFFF", alpha: 0.56, amp: 5, ring: false },    // 35.36s DSLR Shutter Flash!
      { t: b(51.5) + 0.36, color: "#BA1A1A", alpha: 0.28, amp: 8, ring: true }, // 37.14s REDACTED Stamp!
      { t: b(58.5), color: "#BA1A1A", alpha: 0.22, amp: 6, ring: true },     // 41.79s AI Flag card!
      { t: BOOM, color: "#B9EFE6", alpha: 0.28, amp: 8, ring: true },        // 45.00s Final Boom!
    ];

    // UNHURRIED, READABLE 4-FEATURE SHOWCASE AFTER 1:20 DROP!
    // Every single important feature gets ~5.0-5.7s with a FULL 1.0-1.4s calm readable hold!
    CAM3D = [
      // Act I Bar 2-3: Paper misprint right 2/3 macro sweep
      { t: 0.0, fx: 640, fy: 440, zoom: 1.0, rx: 6, ry: 11, rz: 1.8 },
      { t: b(4), fx: 650, fy: 460, zoom: 1.30, rx: 6, ry: 11, rz: 1.8, curve: RAMP_GLIDE },
      { t: b(8), fx: 690, fy: 540, zoom: 1.60, rx: 5, ry: 9, rz: 1.4, curve: RAMP_GLIDE },
      { t: b(10), fx: 725, fy: 625, zoom: 2.12, rx: 4, ry: 7, rz: 1.1, curve: RAMP_SILK },
      { t: b(12), fx: 640, fy: 400, zoom: 1.0, rx: 0, ry: 0, rz: 0, curve: RAMP_GLIDE },

      // FEATURE 1 — Bars 9-10 (22.86 -> 28.57s, 5.71s): 1:20 DROP INTO REAL HOME RADAR!
      // 22.86 -> 24.4s: 3 KPI cards land 1:1 into Home + 1.1s calm full-dashboard hold!
      { t: DROP, fx: 640, fy: 400, zoom: 1.08, rx: 4, ry: -8, rz: -1.2 },
      { t: b(34.2), fx: 640, fy: 365, zoom: 1.16, rx: 4, ry: -7, rz: -1.1, curve: RAMP_GLIDE },
      // 24.5 -> 26.8s: Smooth zoom onto crimson Urgent over-budget card + FULL 1.2s CALM HOLD!
      { t: b(35.0), fx: 600, fy: 575, zoom: 1.98, rx: 3, ry: -6, rz: -0.9, curve: RAMP_SILK },
      { t: b(36.8), fx: 600, fy: 575, zoom: 2.02, rx: 3, ry: -6, rz: -0.9, curve: RAMP_GLIDE },
      // 26.8 -> 28.4s: Smooth glide down to High misprint card + 1.0s CALM HOLD!
      { t: b(37.6), fx: 600, fy: 740, zoom: 1.98, rx: 3, ry: -5, rz: -0.8, curve: RAMP_GLIDE },
      { t: b(39.4), fx: 600, fy: 740, zoom: 2.00, rx: 3, ry: -5, rz: -0.8, curve: RAMP_GLIDE },

      // FEATURE 2 — Bars 11-12 (28.57 -> 34.29s, 5.71s): LIVE MID-YEAR BUDGET CUT!
      // 28.57 -> 29.7s: Lateral slide into Budget -> 2.45x macro click Edit laptop budget!
      { t: b(40.3), fx: 1065, fy: 292, zoom: 2.40, rx: 2, ry: 5, rz: 0.7, curve: RAMP_GLIDE },
      { t: b(41.2), fx: 1065, fy: 292, zoom: 2.42, rx: 2, ry: 5, rz: 0.7 },
      // 29.7 -> 32.55s: Centered Slider cuts ₱80k -> ₱65k + -₱15k SLAM + FULL 1.1s CALM HOLD!
      { t: b(41.9), fx: 640, fy: 400, zoom: 1.15, rx: 2, ry: 5, rz: 0.7, curve: RAMP_GLIDE },
      { t: b(44.2), fx: 645, fy: 400, zoom: 1.18, rx: 2, ry: 6, rz: 0.8, curve: RAMP_SILK },
      { t: b(45.4), fx: 645, fy: 400, zoom: 1.19, rx: 2, ry: 6, rz: 0.8 },
      // 32.55 -> 34.29s: Compresses onto REAL flagged laptop row + FULL 1.2s CALM HOLD!
      { t: b(46.0), fx: 755, fy: 690, zoom: 1.94, rx: 3, ry: 6, rz: 0.9, curve: RAMP_GLIDE },
      { t: b(47.6), fx: 760, fy: 690, zoom: 1.98, rx: 3, ry: 6, rz: 0.9, curve: RAMP_GLIDE },

      // FEATURE 3 — Bars 13-14 (34.29 -> 40.00s, 5.71s): RA 10173 AUTO-REDACTION!
      // 34.29 -> 35.35s: Lateral slide into Intake -> 2.05x macro click Drop a photo!
      { t: b(48.3), fx: 495, fy: 418, zoom: 2.02, rx: 2, ry: -4, rz: -0.5, curve: RAMP_GLIDE },
      { t: b(49.4), fx: 495, fy: 418, zoom: 2.06, rx: 2, ry: -4, rz: -0.5 },
      // 35.35 -> 37.85s: Real court notice macro scan + 4-snap REDACTED + FULL 1.0s CALM HOLD!
      { t: b(50.2), fx: 640, fy: 262, zoom: 1.96, rx: 2, ry: 4, rz: 0.6, curve: RAMP_GLIDE },
      { t: b(52.8), fx: 640, fy: 260, zoom: 2.04, rx: 2, ry: 5, rz: 0.7, curve: RAMP_SILK },
      // 37.85 -> 40.00s: Lifts away into REAL 05-intake-redacted Personal info hidden + FULL 1.4s CALM HOLD!
      { t: b(53.6), fx: 845, fy: 265, zoom: 1.72, rx: 3, ry: -5, rz: -0.7, curve: RAMP_GLIDE },
      { t: b(55.5), fx: 850, fy: 265, zoom: 1.76, rx: 3, ry: -5, rz: -0.7, curve: RAMP_GLIDE },

      // FEATURE 4 — Bars 15-16 (40.00 -> 45.00s, 5.00s): TRILINGUAL AI + 1-PAGE A4 BRIEF & MOBILE!
      // 40.00 -> 42.50s: Lateral slide into Assistant -> calm EN -> CEB -> TL + Flag + 1.0s CALM HOLD!
      { t: b(56.3), fx: 640, fy: 400, zoom: 1.15, rx: 2, ry: 5, rz: 0.7, curve: RAMP_GLIDE },
      { t: b(59.2), fx: 640, fy: 412, zoom: 1.18, rx: 2, ry: 5, rz: 0.7, curve: RAMP_SILK },
      // 42.50 -> 45.00s: Lateral slide into 1-page A4 Brief -> Bisaya ink-wipe + Mobile Phone + 1.4s CALM HOLD!
      { t: b(59.8), fx: 930, fy: 495, zoom: 0.88, rx: 4, ry: 6, rz: 1.2, curve: RAMP_GLIDE },
      { t: BOOM, fx: 960, fy: 500, zoom: 0.92, rx: 4, ry: 7, rz: 1.3, curve: RAMP_SILK },
    ];

    // Frame-locked la-sfx-skill foley synced to the new unhurried timeline!
    CUES = [
      { t: 0.05, type: "pop" },
      { t: b(2), type: "pop" },
      { t: b(4), type: "paper_slide" },
      { t: b(9), type: "scan" },
      { t: b(10), type: "alert" },
      { t: b(12), type: "pop" },
      { t: b(13), type: "pop" },
      { t: b(14), type: "pop" },
      { t: b(15), type: "pop" },
      { t: b(16), type: "panel_in" },
      { t: b(20), type: "pop" },
      { t: b(21), type: "pop" },
      { t: b(22), type: "pop" },
      // Logo reveal BEFORE 1:20 (Bar 8: b(28) logo, b(29) Barangay, b(30) Foresight!)
      { t: b(28), type: "logo_sting" },
      { t: b(29), type: "pop" },
      { t: b(30), type: "pop" },
      // 1:20 DROP launches REAL APP FEATURES!
      { t: DROP, type: "swipe_up" },
      { t: b(35.0), type: "alert" },
      { t: b(39.6), type: "swipe_up" },
      { t: b(41.15), type: "click" },
      { t: b(44.0), type: "alert" },
      { t: b(45.6), type: "panel_in" },
      { t: b(47.8), type: "swipe_up" },
      { t: b(49.25), type: "click" },
      { t: b(49.5), type: "camera_shutter" },
      { t: b(50.2), type: "scan" },
      { t: b(51.5) + 0.00, type: "redact_snap" },
      { t: b(51.5) + 0.09, type: "redact_snap" },
      { t: b(51.5) + 0.18, type: "redact_snap" },
      { t: b(51.5) + 0.27, type: "redact_snap" },
      { t: b(53.2), type: "success" },
      { t: b(55.8), type: "msg_in" },
      { t: b(56.5), type: "tab_click" },
      { t: b(57.5), type: "tab_click" },
      { t: b(58.5), type: "tab_click" },
      { t: b(58.55), type: "alert" },
      { t: b(59.6), type: "swipe_up" },
      { t: b(60.6), type: "click" },
      { t: b(60.75), type: "wipe_air" },
      { t: b(61.1), type: "sparkle" },
      { t: BOOM, type: "logo_sting" },
      { t: BOOM + 1.2, type: "chime" },
    ];
    // 12 crisp mechanical slider ticks synced to Bar 11-12 slider cut (b(42.0) -> b(43.8))!
    for (let step = 1; step <= 12; step++) {
      const ts = findCurveTime(b(42.0), b(43.8), step / 12, RAMP_WHIP);
      CUES.push({ t: Number(ts.toFixed(4)), type: "slider_tick", step });
    }
    CUES.sort((a, b2) => a.t - b2.t);
  }

  function renderPageCursor(elCur, elRip, t, segments) {
    let active = null;
    for (const seg of segments) {
      if (t >= seg.t0 && t <= seg.tEnd) { active = seg; break; }
    }
    if (!active) { elCur.style.display = "none"; elRip.style.display = "none"; return; }
    const op = smoothWindow(t, active.t0, active.tEnd, 0.10, 0.12);
    elCur.style.display = "block";
    elCur.style.opacity = op.toFixed(3);
    const mk = RAMP_SILK(OM.seg(t, active.t0, active.tClick - 0.03));
    const cx = OM.lerp(active.from[0], active.to[0], mk);
    const cy = OM.lerp(active.from[1], active.to[1], mk);
    const dt = t - active.tClick;
    const sc = (dt >= -0.02 && dt <= 0.11) ? 0.84 : 1.0;
    elCur.style.transform = `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px) scale(${sc.toFixed(3)})`;
    if (dt >= 0 && dt <= 0.30) {
      const k = dt / 0.30;
      elRip.style.display = "block";
      elRip.style.left = `${active.to[0].toFixed(1)}px`;
      elRip.style.top = `${active.to[1].toFixed(1)}px`;
      elRip.style.opacity = String((1 - k) * 0.92);
      elRip.style.transform = `scale(${(0.3 + k * 1.45).toFixed(3)})`;
    } else elRip.style.display = "none";
  }

  // ACT I PURE TYPOGRAPHY + LOGO REVEAL ON DARK CHARCOAL BEFORE 1:20 DROP (0.00 -> 22.86s)!
  function renderActOne(t) {
    elHeroLayer.style.display = "none";
    elSplitLayer.style.display = "none";
    elPillars.style.display = "none";
    elMisprint.style.display = "none";
    elMorph.style.display = "none";

    if (t >= DROP) return;

    // Bar 1 (0.00 -> 2.86s): "42,000+ / barangays."
    if (t < b(4)) {
      elHeroLayer.style.display = "flex";
      const exit = RAMP_GLIDE(OM.seg(t, b(3.55), b(4)));
      elHeroLayer.style.opacity = String(1 - exit);
      const kM = RAMP_SILK(OM.seg(t, 0, 0.58));
      elHeroType.style.transform = `scale(${(OM.lerp(3.2, 1.0, kM) * OM.lerp(1.0, 0.88, exit)).toFixed(3)})`;
      const r1 = OM.wordRise(t, 0.0, { dist: 28, s0: 0.90 });
      const r2 = OM.wordRise(t, b(2), { dist: 32, s0: 0.88 });
      elHeroType.innerHTML =
        `<span class="ht-line" style="opacity:${r1.op.toFixed(3)}; transform:translateY(${r1.y.toFixed(1)}px)">42,000+</span>` +
        `<span class="ht-line ht-sub accent" style="opacity:${r2.op.toFixed(3)}; transform:translateY(${r2.y.toFixed(1)}px)">barangays.</span>`;
      const sp = OM.seg(t, 0.08, b(3.5));
      elHeroStar.style.display = sp > 0 && sp < 1 ? "block" : "none";
      const ang = OM.lerp(-2.5, -0.35, OM.ease.cubicOut(sp));
      elHeroStar.style.left = `${(960 + Math.cos(ang) * 520).toFixed(1)}px`;
      elHeroStar.style.top = `${(540 + Math.sin(ang) * 220).toFixed(1)}px`;
      elHeroStar.style.transform = `translate(-50%, -50%) rotate(${(sp * 260).toFixed(1)}deg) scale(${(Math.sin(sp * Math.PI) * 1.15).toFixed(3)})`;
      return;
    }
    elHeroStar.style.display = "none";

    // Bar 2-3 (2.86 -> 8.57s): Rule-of-Thirds Split + Real Paper Macro + Audit Nightmare!
    if (t >= b(4) && t < b(12)) {
      elSplitLayer.style.display = "flex";
      const exit = RAMP_GLIDE(OM.seg(t, b(11.45), b(12)));
      elSplitLayer.style.opacity = String(1 - exit);
      elSplitLayer.style.transform = `translateX(${(-exit * 180).toFixed(1)}px)`;
      if (t < b(8)) {
        const lines = [
          { txt: "Paper", t0: b(4), cls: "" },
          { txt: "logbooks.", t0: b(5), cls: "" },
          { txt: "Spreadsheets.", t0: b(6), cls: "accent" },
        ];
        elSplitHead.innerHTML = lines.map((ln) => {
          const r = OM.wordRise(t, ln.t0, { dist: 28, s0: 0.92 });
          return `<span class="st-line ${ln.cls}" style="opacity:${r.op.toFixed(3)}; transform:translateY(${r.y.toFixed(1)}px)">${ln.txt}</span>`;
        }).join("");
      } else {
        const lines = [
          { txt: "One wrong", t0: b(8), cls: "" },
          { txt: "edit.", t0: b(8.6), cls: "accent" },
          { txt: "Audit nightmare.", t0: b(10), cls: "warn" },
        ];
        elSplitHead.innerHTML = lines.map((ln) => {
          const r = OM.wordRise(t, ln.t0, { dist: 28, s0: 0.92 });
          return `<span class="st-line ${ln.cls}" style="opacity:${r.op.toFixed(3)}; transform:translateY(${r.y.toFixed(1)}px)">${ln.txt}</span>`;
        }).join("");
      }
      elMisprint.style.display = "block";
      const enter = RAMP_SILK(OM.seg(t, b(4), b(4.7)));
      elMisprint.style.opacity = String(1 - exit);
      elMisprint.style.transform = `translateY(${(OM.lerp(340, 0, enter) - exit * 260).toFixed(1)}px) scale(${OM.lerp(0.90, 1.0, enter).toFixed(3)})`;
      const sp = OM.seg(t, b(8.4), b(10));
      elMisprintScan.style.display = sp > 0 && sp < 1 ? "block" : "none";
      if (sp > 0 && sp < 1) elMisprintScan.style.top = `${OM.lerp(220, 820, sp).toFixed(1)}px`;
      const [nx, ny, nw, nh] = PAPER_BOXES.summary.misprintRow;
      const mk = RAMP_SILK(OM.seg(t, b(10) - 0.05, b(10) + 0.24));
      if (mk > 0) {
        elMisprintMarker.style.display = "block";
        elMisprintMarker.style.left = `${(nx * 680 - 6).toFixed(1)}px`;
        elMisprintMarker.style.top = `${(ny * 1209 + 18).toFixed(1)}px`;
        elMisprintMarker.style.width = `${(nw * 680 + 12).toFixed(1)}px`;
        elMisprintMarker.style.height = `${(nh * 1209 - 14).toFixed(1)}px`;
        elMisprintMarker.style.transform = `scaleX(${mk.toFixed(3)})`;
        const ck = OM.spring(t - b(10), 0.65, 22);
        elMisprintCallout.style.display = "block";
        elMisprintCallout.style.left = `${(nx * 680 + 20).toFixed(1)}px`;
        elMisprintCallout.style.top = `${(ny * 1209 - 38).toFixed(1)}px`;
        elMisprintCallout.style.transform = `scale(${OM.lerp(0.70, 1.0, ck).toFixed(3)})`;
      } else { elMisprintMarker.style.display = "none"; elMisprintCallout.style.display = "none"; }
      return;
    }

    // Bar 4 (8.57 -> 11.43s): Staccato beat-locked word pops ("Catch" / "mistakes" / "before" / "anyone signs.")
    if (t >= b(12) && t < b(16)) {
      elHeroLayer.style.display = "flex";
      const exit = RAMP_GLIDE(OM.seg(t, b(15.65), b(16)));
      elHeroLayer.style.opacity = String(1 - exit);
      const beatIdx = Math.min(3, Math.floor((t - b(12)) / BEAT));
      const local = (t - (b(12) + beatIdx * BEAT)) / BEAT;
      const punch = OM.spring(local * BEAT, 0.62, 24);
      elHeroType.style.transform = `scale(${OM.lerp(1.22, 1.0, punch).toFixed(3)})`;
      const seq = [
        `<span class="ht-line">Catch</span>`,
        `<span class="ht-line accent">mistakes</span>`,
        `<span class="ht-line">before</span>`,
        `<span class="ht-line warn">anyone signs.</span>`,
      ];
      elHeroType.innerHTML = seq[beatIdx];
      return;
    }

    // Bar 5 (11.43 -> 14.29s): Dark civic charcoal + radar rings + "One calm / financial radar."
    if (t >= b(16) && t < b(20)) {
      elHeroLayer.style.display = "flex";
      const exit = RAMP_GLIDE(OM.seg(t, b(19.65), b(20)));
      elHeroLayer.style.opacity = String(1 - exit);
      const bass = sampleEnergy(t, "bass");
      elHeroType.style.transform = `scale(${(1 + bass * 0.04).toFixed(3)})`;
      const r1 = OM.wordRise(t, b(16), { dist: 28, s0: 0.90 });
      const r2 = OM.wordRise(t, b(18), { dist: 28, s0: 0.90 });
      elHeroType.innerHTML =
        `<span class="ht-line light" style="opacity:${r1.op.toFixed(3)}; transform:translateY(${r1.y.toFixed(1)}px)">One calm</span>` +
        `<span class="ht-line ht-sub mint" style="opacity:${r2.op.toFixed(3)}; transform:translateY(${r2.y.toFixed(1)}px)">financial radar.</span>`;
      return;
    }

    // Bar 6 (14.29 -> 17.14s): Checkmark pillars on dark charcoal!
    if (t >= b(20) && t < b(24)) {
      elPillars.style.display = "flex";
      const exit = RAMP_GLIDE(OM.seg(t, b(23.75), b(24)));
      elPillars.style.opacity = String(1 - exit);
      elPillars.style.transform = `scale(${OM.lerp(1.0, 0.90, exit).toFixed(3)})`;
      ["pr-1", "pr-2", "pr-3"].forEach((id, i) => {
        const el = $(id);
        const ts = b(20 + i);
        if (t >= ts) {
          const sp = OM.spring(t - ts, 0.64, 22);
          el.style.opacity = String(Math.min(1, sp * 2.5));
          el.style.transform = `translateX(${OM.lerp(-80, 0, sp).toFixed(1)}px) scale(${OM.lerp(0.92, 1.0, sp).toFixed(3)})`;
        } else el.style.opacity = "0";
      });
      elPillarsSub.style.opacity = OM.wordRise(t, b(23), { dist: 16 }).op.toFixed(3);
      return;
    }

    // Bar 7 (17.14 -> 20.00s): "Clear numbers. / Zero blind spots." -> "Meet" seamlessly into logo on Bar 8 (BEFORE 1:20!)
    if (t >= b(24) && t < b(28.05)) {
      elHeroLayer.style.display = "flex";
      const exit = RAMP_GLIDE(OM.seg(t, b(27.65), b(28.05)));
      elHeroLayer.style.opacity = String(1 - exit);
      const bass = sampleEnergy(t, "bass");
      elHeroType.style.transform = `scale(${(1 + bass * 0.04).toFixed(3)})`;
      if (t < b(26.6)) {
        const r1 = OM.wordRise(t, b(24), { dist: 28, s0: 0.90 });
        const r2 = OM.wordRise(t, b(25), { dist: 28, s0: 0.90 });
        elHeroType.innerHTML =
          `<span class="ht-line light" style="opacity:${r1.op.toFixed(3)}; transform:translateY(${r1.y.toFixed(1)}px)">Clear numbers.</span>` +
          `<span class="ht-line ht-sub gold" style="opacity:${r2.op.toFixed(3)}; transform:translateY(${r2.y.toFixed(1)}px)">Zero blind spots.</span>`;
      } else {
        const sp = OM.spring(t - b(26.6), 0.65, 22);
        elHeroType.innerHTML = `<span class="ht-line mint" style="opacity:${Math.min(1, sp * 2.5).toFixed(3)}; transform:scale(${OM.lerp(0.84, 1.0, sp).toFixed(3)})">Meet</span>`;
      }
    }
  }

  // LOGO REVEAL ON UNIFIED DARK CHARCOAL BEFORE 1:20 (Bar 8: b(28) -> DROP) + 1:20 DROP INTO REAL APP!
  // NO abrupt green wall covering the screen! Text pops cleanly in sync with the beats!
  function renderBrandAndFan(t) {
    ctxDot.clearRect(0, 0, W, H);

    // 3 KPI cards explode straight out of the logo ON THE EXACT 1:20 DROP and land 1:1 into real 01-home.png!
    if (t >= DROP && t <= b(34.3)) {
      elFanCards.style.display = "block";
      const kBurst = RAMP_SILK(OM.seg(t, DROP, DROP + 0.55));
      const kLand = RAMP_GLIDE(OM.seg(t, DROP + 0.42, DROP + 1.25));
      const kFade = RAMP_GLIDE(OM.seg(t, DROP + 1.15, DROP + 1.55));
      const slots = [
        { id: "fc-1", midX: -310, midY: -20, endX: -239, endY: -169 },
        { id: "fc-2", midX: 0, midY: -60, endX: 3, endY: -169 },
        { id: "fc-3", midX: 310, midY: -20, endX: 245, endY: -169 },
      ];
      slots.forEach((s) => {
        const el = $(s.id);
        const x = OM.lerp(OM.lerp(0, s.midX, kBurst), s.endX, kLand);
        const y = OM.lerp(OM.lerp(40, s.midY, kBurst), s.endY, kLand);
        const z = OM.lerp(70, 0, kLand);
        const sc = OM.lerp(OM.lerp(0.45, 1.18, kBurst), 1.0, kLand);
        el.style.opacity = (Math.min(1, kBurst * 2.5) * (1 - kFade)).toFixed(3);
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) scale(${sc.toFixed(3)})`;
      });
    } else elFanCards.style.display = "none";

    // Bar 8 Pre-Drop Brand Reveal (20.00 -> 22.86s, RIGHT ON #0E1715 — ZERO green wall!)
    const inPreDrop = t >= b(27.8) && t < DROP + 0.22;
    const inFinale = t >= BOOM - 0.28;
    if (!inPreDrop && !inFinale) {
      elTeal.style.display = "none";
      elTeal.className = "";
      return;
    }

    elTeal.style.display = "flex";
    const bfB = elTealWord.querySelector(".bf-b");
    const bfF = elTealWord.querySelector(".bf-f");

    if (inPreDrop) {
      elTeal.className = ""; // Transparent over unified #0E1715 radar stage!
      const exitDrop = RAMP_WHIP(OM.seg(t, DROP - 0.06, DROP + 0.22));
      elTeal.style.opacity = String(1 - exitDrop);
      elTeal.style.transform = `scale(${OM.lerp(1.0, 1.45, exitDrop).toFixed(3)})`;

      // Logo builds cleanly on b(28) (20.00s)
      BRAND.animateLogo(elTealMark, Math.max(0, t - b(28)));

      // Beat-synced popping text: "Barangay" pops on b(29), "Foresight" pops on b(30), tagline pops on b(31)!
      const p1 = OM.spring(t - b(29), 0.62, 24);
      const p2 = OM.spring(t - b(30), 0.62, 24);
      const p3 = OM.spring(t - b(31), 0.66, 20);
      bfB.style.opacity = t >= b(29) ? Math.min(1, p1 * 2.8).toFixed(3) : "0";
      bfB.style.transform = `scale(${OM.lerp(0.74, 1.0, p1).toFixed(3)}) translateY(${OM.lerp(24, 0, p1).toFixed(1)}px)`;
      bfF.style.opacity = t >= b(30) ? Math.min(1, p2 * 2.8).toFixed(3) : "0";
      bfF.style.transform = `scale(${OM.lerp(0.74, 1.0, p2).toFixed(3)}) translateY(${OM.lerp(24, 0, p2).toFixed(1)}px)`;
      elTealTag.textContent = "Civic financial radar.";
      elTealTag.style.opacity = t >= b(31) ? Math.min(1, p3 * 2.5).toFixed(3) : "0";
      elTealCredit.style.display = "none";
    } else {
      // Smooth fade into dark #0E1715 Finale (NO harsh green wall!)
      elTeal.className = "finale-bg";
      const kIn = RAMP_GLIDE(OM.seg(t, BOOM - 0.28, BOOM + 0.14));
      elTeal.style.opacity = kIn.toFixed(3);
      elTeal.style.transform = "scale(1)";
      BRAND.animateLogo(elTealMark, Math.max(0, t - (BOOM - 0.04)));
      const p1 = OM.spring(t - (BOOM + 0.06), 0.64, 22);
      const p2 = OM.spring(t - (BOOM + 0.24), 0.64, 22);
      bfB.style.opacity = Math.min(1, p1 * 2.6).toFixed(3);
      bfB.style.transform = `scale(${OM.lerp(0.80, 1.0, p1).toFixed(3)})`;
      bfF.style.opacity = Math.min(1, p2 * 2.6).toFixed(3);
      bfF.style.transform = `scale(${OM.lerp(0.80, 1.0, p2).toFixed(3)})`;
      elTealTag.textContent = "Clear numbers for every barangay hall.";
      elTealTag.style.opacity = String(OM.wordRise(t, BOOM + 0.55).op);
      elTealCredit.style.display = "inline-block";
      elTealCredit.style.opacity = String(OM.wordRise(t, BOOM + 1.05).op);
    }
  }

  // ACT II REAL APP STAGE (22.86s -> 45.00s): 4 HERO FEATURES WITH FULL 1.0-1.4s CALM READABLE HOLDS!
  function renderAppStage(t) {
    let showA = false, srcA = "", blurPx = 0, scrimOp = 0, ax = 0;
    let showNext = false, nextSrc = "", nx = 1380;
    let spot = null, spotOp = 0;
    const pickSpot = (box, t0, t1) => {
      const o = smoothWindow(t, t0, t1, 0.20, 0.20);
      if (o > 0.01) { spot = box; spotOp = o; }
    };

    // FEATURE 1 (22.86 -> 28.57s): 1:20 DROP INTO REAL HOME RADAR -> Urgent (1.2s hold) -> High (1.0s hold) -> lateral slide to Budget!
    if (t >= DROP && t < b(40.15)) {
      showA = true;
      srcA = "assets/app/01-home.png";
      elAppFrame.style.opacity = RAMP_SILK(OM.seg(t, DROP, DROP + 0.45)).toFixed(3);
      pickSpot(BOX.homeUrgent, b(34.9), b(37.0));
      pickSpot(BOX.homeHigh, b(37.5), b(39.5));
      if (t >= b(39.65)) {
        const sk = RAMP_GLIDE(OM.seg(t, b(39.65), b(40.15)));
        ax = -sk * 1360; showNext = true; nextSrc = "assets/app/02-vouchers-full.png"; nx = (1 - sk) * 1360;
      }
    }
    // FEATURE 2 (28.57 -> 34.29s): REAL BUDGET -> Edit laptop budget click -> Slider (-₱15k + 1.1s hold) -> REAL Flagged Row (1.2s hold) -> slide to Intake!
    else if (t >= b(40.15) && t < b(48.15)) {
      showA = true;
      elAppFrame.style.opacity = "1";
      if (t < b(45.65)) {
        srcA = "assets/app/02-vouchers-full.png";
        const bp = RAMP_SILK(OM.seg(t, b(41.45), b(41.80)));
        blurPx = bp * 8; scrimOp = bp * 0.32;
        pickSpot(BOX.editLaptop, b(40.25), b(41.55));
      } else {
        srcA = "assets/app/03-vouchers-after.png";
        const unb = 1 - RAMP_SILK(OM.seg(t, b(45.65), b(46.00)));
        blurPx = unb * 7; scrimOp = unb * 0.24;
        pickSpot(BOX.laptopRow, b(45.95), b(47.65));
      }
      if (t >= b(47.65)) {
        const sk = RAMP_GLIDE(OM.seg(t, b(47.65), b(48.15)));
        ax = -sk * 1360; showNext = true; nextSrc = "assets/app/04-intake-empty.png"; nx = (1 - sk) * 1360;
      }
    }
    // FEATURE 3 (34.29 -> 40.00s): REAL INTAKE -> Drop click -> Court Notice 4-snap REDACTED (1.0s hold) -> REAL Personal info hidden (1.4s hold) -> slide to Assistant!
    else if (t >= b(48.15) && t < b(56.15)) {
      showA = true;
      elAppFrame.style.opacity = "1";
      if (t < b(53.15)) {
        srcA = "assets/app/04-intake-empty.png";
        const bp = RAMP_SILK(OM.seg(t, b(49.45), b(49.80)));
        blurPx = bp * 7.5; scrimOp = bp * 0.28;
        pickSpot(BOX.dropZone, b(48.25), b(49.50));
      } else {
        srcA = "assets/app/05-intake-redacted.png";
        const unb = 1 - RAMP_SILK(OM.seg(t, b(53.15), b(53.55)));
        blurPx = unb * 5; scrimOp = unb * 0.20;
        pickSpot(BOX.intakeMint, b(53.45), b(55.60));
      }
      if (t >= b(55.65)) {
        const sk = RAMP_GLIDE(OM.seg(t, b(55.65), b(56.15)));
        ax = -sk * 1360; showNext = true; nextSrc = "assets/app/08-assistant-ask.png"; nx = (1 - sk) * 1360;
      }
    }
    // FEATURE 4a (40.00 -> 42.50s): REAL ASSISTANT -> Trilingual Switch -> lateral slide to Brief!
    else if (t >= b(56.15) && t < b(59.90)) {
      showA = true;
      elAppFrame.style.opacity = "1";
      srcA = "assets/app/08-assistant-ask.png";
      const bp = RAMP_SILK(OM.seg(t, b(56.18), b(56.45))) * (1 - RAMP_SILK(OM.seg(t, b(59.35), b(59.70))));
      blurPx = bp * 8; scrimOp = bp * 0.30;
      if (t >= b(59.45)) {
        const sk = RAMP_GLIDE(OM.seg(t, b(59.45), b(59.90)));
        ax = -sk * 1360;
      }
    }

    if (!showA) { elAppFrame.style.display = "none"; elAppNext.style.display = "none"; return; }
    elAppFrame.style.display = "block";
    elAppFrame.style.transform = ax !== 0 ? `translateX(${ax.toFixed(1)}px)` : "none";
    setImg(elPlateA, srcA);
    elPlateB.style.display = "none";
    elAppViewport.style.filter = blurPx > 0.1 ? `blur(${blurPx.toFixed(2)}px)` : "none";
    elAppScrim.style.opacity = scrimOp.toFixed(3);
    if (showNext) { elAppNext.style.display = "block"; setImg(elPlateNext, nextSrc); elAppNext.style.transform = `translateX(${nx.toFixed(1)}px)`; }
    else elAppNext.style.display = "none";
    if (spot && spotOp > 0.01) {
      elSpotRing.style.display = "block"; elSpotRing.style.opacity = spotOp.toFixed(3);
      elSpotRing.style.left = `${spot.x}px`; elSpotRing.style.top = `${spot.y}px`;
      elSpotRing.style.width = `${spot.w}px`; elSpotRing.style.height = `${spot.h}px`;
      elSpotRing.style.borderColor = spot.color;
      elSpotRing.style.background = spot.color === "#BA1A1A" ? "rgba(186,26,26,0.08)" : (spot.color === "#D99B26" ? "rgba(217,155,38,0.10)" : "rgba(13,92,84,0.08)");
    } else elSpotRing.style.display = "none";

    renderPageCursor(elAppCursor, elAppRipple, t, [
      { t0: b(40.35), tClick: b(41.15), tEnd: b(41.52), from: [940, 360], to: POS_EDIT_LAPTOP },
      { t0: b(48.40), tClick: b(49.25), tEnd: b(49.48), from: [650, 480], to: POS_DROP_ZONE },
    ]);
  }

  function renderPopOuts(t) {
    elSeal.style.display = "none";

    // FEATURE 2: Budget Flow Slider (29.7 -> 32.6s, FULL 1.1s CALM HOLD on -₱15,000 Short!)
    if (t >= b(41.55) && t < b(45.95)) {
      elBudget.style.display = "flex";
      const enter = OM.spring(t - b(41.55), 0.72, 18);
      const exit = RAMP_GLIDE(OM.seg(t, b(45.45), b(45.92)));
      elBudget.style.opacity = String(Math.min(1, enter * 2.4) * (1 - exit));
      elBudget.style.transform = `translateZ(68px) scale(${(OM.lerp(0.84, 0.96, enter) * OM.lerp(1.0, 0.78, exit)).toFixed(3)}) translateY(${(exit * 140).toFixed(1)}px)`;
      const cutK = RAMP_WHIP(OM.seg(t, b(42.0), b(43.8)));
      const cap = Math.round(OM.lerp(80000, 65000, cutK) / 1000) * 1000;
      const pct = (cap - 50000) / 30000;
      elBfCapVal.textContent = `₱${cap.toLocaleString("en-US")}`;
      elBfSliderFill.style.width = `${(pct * 100).toFixed(1)}%`;
      elBfSliderThumb.style.left = `${(pct * 100).toFixed(1)}%`;
      const sigK = RAMP_SILK(OM.seg(t, b(43.55), b(44.0)));
      elBfSigLine.setAttribute("stroke-dashoffset", String((1 - sigK) * 100));
      elBfPulse.setAttribute("cx", String(OM.lerp(4, 136, sigK)));
      elBfPulse.setAttribute("opacity", sigK > 0.02 && sigK < 0.98 ? "1" : "0");
      elBfArrow.setAttribute("stroke", sigK > 0.8 ? "#BA1A1A" : "#BFC9C5");
      elBfSigLabel.textContent = sigK > 0.7 ? "Flagged!" : (sigK > 0.1 ? "Updating…" : "Linked");
      elBfSigLabel.style.color = sigK > 0.7 ? "#BA1A1A" : "#3F4946";
      const overK = RAMP_SILK(OM.seg(t, b(43.92), b(44.28)));
      elBfCapLine.style.left = `${OM.lerp(100, 81.25, cutK).toFixed(1)}%`;
      elBfReqBar.style.background = lerpColor("#0D5C54", "#BA1A1A", overK);
      elBfRight.style.background = lerpColor("#F1F3EE", "#FFF1F0", overK);
      elBfRight.style.borderColor = lerpColor("#BFC9C5", "#BA1A1A", overK);
      if (overK > 0.30) {
        elBfStatusPill.textContent = "! Over budget — Hold check";
        elBfStatusPill.style.background = "#FFDAD6"; elBfStatusPill.style.color = "#BA1A1A";
        elBfDiffNum.textContent = "-₱15,000 short"; elBfDiffNum.style.color = "#BA1A1A";
        elBfBanner.textContent = "1 pending check flagged"; elBfBanner.style.background = "#FFDAD6"; elBfBanner.style.color = "#BA1A1A";
      } else {
        elBfStatusPill.textContent = "✓ Within budget";
        elBfStatusPill.style.background = "#B9EFE6"; elBfStatusPill.style.color = "#00201C";
        elBfDiffNum.textContent = "₱0 left"; elBfDiffNum.style.color = "#0D5C54";
        elBfBanner.textContent = "Monitoring pending checks"; elBfBanner.style.background = "#E9ECE6"; elBfBanner.style.color = "#3F4946";
      }
    } else elBudget.style.display = "none";

    // FEATURE 3: Court Notice 4-snap REDACTED (35.35 -> 38.0s, FULL 1.0s CALM HOLD on REDACTED stamp!)
    if (t >= b(49.5) - 0.02 && t < b(53.45)) {
      elCourt.style.display = "block";
      const enter = OM.spring(t - b(49.5), 0.72, 16);
      const out = RAMP_GLIDE(OM.seg(t, b(52.95), b(53.42)));
      elCourt.style.opacity = String(1 - out);
      elCourt.style.transform = `translateZ(64px) translateY(${(OM.lerp(240, 0, enter) - out * 620).toFixed(1)}px) scale(${(OM.lerp(0.68, 0.98, enter) * OM.lerp(1.0, 0.74, out)).toFixed(3)})`;
      const sp = OM.seg(t, b(50.15), b(51.55));
      elScanBeam.style.display = sp > 0 && sp < 1 ? "block" : "none";
      if (sp > 0 && sp < 1) elScanBeam.style.top = `${(sp * 1102).toFixed(1)}px`;
      PAPER_BOXES.court.redactions.forEach((item, i) => {
        const bar = $(`rb-${item.id}`);
        if (!bar) return;
        const ts = b(51.5) + i * 0.09;
        if (t >= ts) {
          bar.style.display = "flex";
          const k = RAMP_SILK(OM.seg(t, ts, ts + 0.14));
          bar.style.transform = `rotate(-2.2deg) scale(${OM.lerp(1.45, 1.0, k).toFixed(3)})`;
        } else bar.style.display = "none";
      });
      if (t >= b(51.5) + 0.36) {
        const sk = OM.spring(t - (b(51.5) + 0.36), 0.62, 20);
        elRedactBadge.style.display = "block";
        elRedactBadge.style.transform = `translateX(-50%) scale(${OM.lerp(1.38, 1.0, sk).toFixed(3)})`;
      } else elRedactBadge.style.display = "none";
    } else elCourt.style.display = "none";

    // FEATURE 4a: Trilingual AI Assistant (40.0 -> 42.6s, calm EN -> CEB -> TL + 1.0s HOLD on Flag!)
    if (t >= b(56.22) && t < b(59.75)) {
      elAi.style.display = "flex";
      const enter = OM.spring(t - b(56.22), 0.72, 18);
      const exit = RAMP_GLIDE(OM.seg(t, b(59.35), b(59.72)));
      elAi.style.opacity = String(Math.min(1, enter * 2.4) * (1 - exit));
      elAi.style.transform = `translateZ(68px) scale(${(OM.lerp(0.84, 0.96, enter) * OM.lerp(1.0, 0.78, exit)).toFixed(3)})`;
      const p1 = RAMP_GLIDE(OM.seg(t, b(57.35), b(57.70)));
      const p2 = RAMP_GLIDE(OM.seg(t, b(58.35), b(58.70)));
      const pos = p1 + p2;
      elAiPill.style.left = `${(4 + pos * 112).toFixed(1)}px`;
      elAlEn.style.color = pos < 0.5 ? "#FFFFFF" : "#3F4946";
      elAlCeb.style.color = pos >= 0.5 && pos < 1.5 ? "#FFFFFF" : "#3F4946";
      elAlTl.style.color = pos >= 1.5 ? "#FFFFFF" : "#3F4946";
      if (pos < 0.5) {
        elAiUser.textContent = "Which requests are over budget?";
        elAiBadge.textContent = "Checked live spending";
        elAiText.innerHTML = `Multipurpose outpost materials exceed budget by <strong>₱8,500</strong>.`;
      } else if (pos < 1.5) {
        elAiUser.textContent = "Unsa nga mga request ang lapas sa budget?";
        elAiBadge.textContent = "Nasusi ang live nga gastos";
        elAiText.innerHTML = `Ang materyales sa outpost lapas sa budget ug <strong>₱8,500</strong>.`;
      } else {
        elAiUser.textContent = "Aling mga request ang lagpas sa budget?";
        elAiBadge.textContent = "Nasuri ang live na gastos";
        elAiText.innerHTML = `Ang materyales sa outpost ay lampas sa budget ng <strong>₱8,500</strong>.`;
        elAfTitle.textContent = "Lagpas sa budget · Kulang ng ₱8,500";
        elAfDesc.textContent = "Ang materyales sa outpost ay lumampas sa natitirang pondo.";
      }
      if (t >= b(58.5)) {
        const fk = OM.spring(t - b(58.5), 0.66, 20);
        elAiFlag.style.display = "flex";
        elAiFlag.style.transform = `translateY(${OM.lerp(24, 0, fk).toFixed(1)}px) scale(${OM.lerp(0.92, 1.0, fk).toFixed(3)})`;
      } else elAiFlag.style.display = "none";
    } else elAi.style.display = "none";

    // FEATURE 4b: 1-Page A4 Brief + Mobile Phone (42.5 -> 45.0s, FULL 1.4s CALM HOLD!)
    if (t >= b(59.45) && t < BOOM + 0.14) {
      elBrief.style.display = "block";
      const sk = RAMP_GLIDE(OM.seg(t, b(59.45), b(59.95)));
      elBrief.style.transform = sk < 0.999 ? `translateX(${((1 - sk) * 1360).toFixed(1)}px)` : "none";
      ctxBriefFx.clearRect(0, 0, 1280, 1320);
      const wk = RAMP_GLIDE(OM.seg(t, b(60.60), b(61.15)));
      elBriefCeb.style.clipPath = `inset(0 0 ${((1 - wk) * 100).toFixed(2)}% 0)`;
      drawMarker(ctxBriefFx, { x: 382, y: 470, w: 360, h: 32 }, t, b(59.9), b(60.6), "#0D5C54", 0.25);
      renderPageCursor(elBriefCursor, elBriefRipple, t, [
        { t0: b(60.10), tClick: b(60.60), tEnd: b(60.90), from: [980, 220], to: POS_BRIEF_BISAYA },
      ]);
      elPhone.style.display = "block";
      const mp = OM.spring(t - b(59.85), 0.74, 16);
      elPhone.style.transform = `translateX(${OM.lerp(280, 0, mp).toFixed(1)}px) translateZ(36px) scale(${OM.lerp(0.92, 1.0, mp).toFixed(3)})`;
      elPhoneB.style.clipPath = "inset(0 0 100% 0)";
    } else {
      elBrief.style.display = "none";
      elPhone.style.display = "none";
    }
  }

  function renderImpacts(t) {
    let active = null;
    for (const imp of IMPACTS) {
      const dt = t - imp.t;
      if (dt >= 0 && dt <= 0.16) { active = { ...imp, dt }; break; }
    }
    if (!active) { elImpact.style.display = "none"; elImpactRing.style.display = "none"; return; }
    const fk = Math.max(0, 1 - active.dt / 0.10);
    elImpact.style.display = fk > 0.01 ? "block" : "none";
    if (fk > 0.01) {
      elImpact.style.background = active.color;
      elImpact.style.opacity = (active.alpha * fk).toFixed(3);
      elImpact.style.borderColor = active.color;
    }
    if (active.ring) {
      const rk = active.dt / 0.16;
      elImpactRing.style.display = "block";
      elImpactRing.style.borderColor = active.color;
      elImpactRing.style.opacity = String((1 - rk) * 0.76);
      elImpactRing.style.transform = `scale(${(0.45 + rk * 3.2).toFixed(3)})`;
    } else elImpactRing.style.display = "none";
  }

  window.RENDER_AT = function (rawT) {
    const t = OM.clamp(rawT, 0, DUR);
    applyCam3D(evalCam3D(t), t);
    renderActOne(t);
    renderAppStage(t);
    renderPopOuts(t);
    renderBrandAndFan(t);
    renderImpacts(t);
    return true;
  };

  window.__motion = function (t0, t1) {
    const c0 = evalCam3D(t0), c1 = evalCam3D(t1);
    let m = Math.hypot((c1.fx - c0.fx) * c1.zoom, (c1.fy - c0.fy) * c1.zoom) + Math.abs(c1.ry - c0.ry) * 14 + Math.abs(c1.zoom - c0.zoom) * 320;
    if (t0 < 0.6 || (t0 >= DROP - 0.12 && t0 <= DROP + 0.20) || (t0 >= BOOM - 0.2 && t0 <= BOOM + 0.15)) m = Math.max(m, 64);
    return Number.isFinite(m) ? m : 0;
  };

  window.VIDEO_CUES = () => CUES;

  async function init() {
    elHeroStar.innerHTML = BRAND.starSvg(56, "#D99B26");
    elTealMark.innerHTML = BRAND.logoMarkSvg(224, "bf-hero");
    elAppCursor.innerHTML = BRAND.cursorSvg();
    elBriefCursor.innerHTML = BRAND.cursorSvg();

    const [beatsResp, boxesResp] = await Promise.all([
      fetch("data/beats.json").then((r) => r.json()),
      fetch("assets/papers/paper-boxes.json").then((r) => r.json()),
    ]);
    BEATS_DATA = beatsResp;
    PAPER_BOXES = boxesResp;
    DUR = Number(beatsResp.duration || 49.2);
    BEAT = Number(beatsResp.beatSec || 60 / 84);
    DROP = Number(beatsResp.dropTime || 22.857);
    BOOM = Number(beatsResp.finalBoomTime || 45.0);

    await Promise.all([
      document.fonts.ready,
      preloadImg("assets/papers/summary-misprint.jpg"),
      preloadImg("assets/papers/court-notice-sample.jpg"),
      preloadImg("assets/app/01-home.png"),
      preloadImg("assets/app/02-vouchers-full.png"),
      preloadImg("assets/app/03-vouchers-after.png"),
      preloadImg("assets/app/04-intake-empty.png"),
      preloadImg("assets/app/05-intake-redacted.png"),
      preloadImg("assets/app/08-assistant-ask.png"),
      preloadImg("assets/app/09-brief-english-full.png"),
      preloadImg("assets/app/10-brief-bisaya-full.png"),
      preloadImg("assets/app/11-mobile-brief.png"),
      preloadImg("assets/app/12-mobile-home.png"),
    ]);

    buildRedactBars();
    buildTimeline();
    window.VIDEO_META = { duration: DUR, width: W, height: H, fps: 30 };
    window.RENDER_AT(0);
    window.VIDEO_READY = true;
  }

  init().catch((err) => console.error("Music Promo init error:", err));
})();
