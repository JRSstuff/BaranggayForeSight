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
  let DROP = 22.8571; // Exact 1:20.06 beat drop — APP FEATURES LAUNCH HERE!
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
  const elBfLeft = $("bf-left-card");
  const elBfRight = $("bf-right-card");
  const elBfBanner = $("bf-banner-pill");
  const elBfCapVal = $("bf-cap-val");
  const elBfSliderFill = $("bf-slider-fill");
  const elBfSliderThumb = $("bf-slider-thumb");
  const elBfSigLine = $("bf-sig-line");
  const elBfArrow = $("bf-arrow");
  const elBfPulse = $("bf-pulse");
  const elBfSigLabel = $("bf-sig-label");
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

  const elBrief = $("brief-stage");
  const elBriefCeb = $("brief-ceb");
  const elBriefFx = $("brief-fx");
  const ctxBriefFx = elBriefFx.getContext("2d");
  const elBriefQ = $("brief-q-pill");
  const elBqNum = $("bq-num");
  const elBqTitle = $("bq-title");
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

  // Subtle camera shake ONLY on major payoff slams (NEVER bouncing every beat!)
  function impactShake(t) {
    let sx = 0, sy = 0;
    for (const imp of IMPACTS) {
      if (!imp.amp) continue;
      const dt = t - imp.t;
      if (dt >= 0 && dt <= 0.18) {
        const amp = imp.amp * Math.exp(-20 * dt);
        sx += Math.sin(dt * 115) * amp;
        sy += Math.cos(dt * 140) * amp * 0.65;
      }
    }
    return { sx, sy };
  }

  function applyCam3D(c, t) {
    const sh = impactShake(t);
    // ZERO page zoom-bounce on beats! Smooth, steady, filmic dolly pull-outs only!
    const z = c.zoom;
    const tx = (640 - c.fx) * z + c.ox + sh.sx;
    const ty = (400 - c.fy) * z + c.oy + sh.sy;
    elCam3D.style.transform =
      `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0px) ` +
      `rotateZ(${c.rz.toFixed(3)}deg) rotateX(${c.rx.toFixed(3)}deg) rotateY(${c.ry.toFixed(3)}deg) ` +
      `scale(${z.toFixed(4)})`;

    const bass = sampleEnergy(t, "bass");
    const inDark = (t >= b(16) && t < DROP) || t >= BOOM;
    elGround.style.background = inDark ? "#0E1715" : "#F6F7F4";
    ctxBg.clearRect(0, 0, W, H);

    if (inDark) {
      const cx = W / 2, cy = H / 2;
      const lead = sampleEnergy(t, "lead");
      for (let ring = 0; ring < 5; ring++) {
        const phase = ((t - b(16)) * 0.45 + ring * 0.20) % 1;
        const tight = t < DROP ? RAMP_GLIDE(OM.seg(t, b(28), DROP)) : 0;
        const r = OM.lerp(130 + phase * 820, 145 + ring * 55, tight) + bass * 20;
        const alpha = (1 - phase) * (0.24 + bass * 0.16 + lead * 0.10);
        ctxBg.strokeStyle = ring % 2 === 0
          ? `rgba(185, 239, 230, ${alpha.toFixed(3)})`
          : `rgba(217, 155, 38, ${(alpha * 0.65).toFixed(3)})`;
        ctxBg.lineWidth = 2.0 + bass * 1.8;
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

  function drawMarker(ctx, rect, t, t0, t1, color, alpha = 0.26) {
    if (t < t0 || t > t1 + 0.28) return;
    const k = RAMP_SILK(OM.seg(t, t0, t0 + 0.28));
    const fade = 1 - OM.seg(t, t1, t1 + 0.28);
    ctx.save();
    ctx.globalAlpha = alpha * fade;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w * k, rect.h, 8);
    ctx.fill();
    ctx.restore();
  }

  function buildTimeline() {
    // Clean, motivated impacts (NO constant jitter!)
    IMPACTS = [
      { t: b(10), color: "#BA1A1A", alpha: 0.22, amp: 5, ring: true },
      { t: DROP, color: "#B9EFE6", alpha: 0.28, amp: 6, ring: true },
      { t: b(42.5), color: "#BA1A1A", alpha: 0.24, amp: 6, ring: true },     // 30.36s -₱15,000 Short!
      { t: b(48.0), color: "#FFFFFF", alpha: 0.54, amp: 4, ring: false },    // 34.29s DSLR Shutter Flash!
      { t: b(50.0) + 0.36, color: "#BA1A1A", alpha: 0.24, amp: 6, ring: true }, // 36.07s REDACTED Stamp!
      { t: BOOM, color: "#B9EFE6", alpha: 0.24, amp: 5, ring: true },        // 45.00s Final Boom!
    ];

    // CONTINUOUS SLOW CINEMATIC PULL-OUTS WHILE SHOWING EVERY FEATURE (NEVER STATIC, NEVER BOUNCY!)
    // Feature 1: Home Radar (22.86 -> 27.60s)
    // Feature 2: Mid-Year Budget Cut (27.60 -> 33.10s)
    // Feature 3: RA 10173 Photo Redaction (33.10 -> 38.60s)
    // Feature 4: FULL 3-Question Council Brief (Q1 Happening -> Q2 Next -> Q3 Do Now) + Bisaya + Mobile (38.60 -> 45.00s = 6.40s!)
    CAM3D = [
      // Act I Bar 2-3: Paper misprint right 2/3 macro glide
      { t: 0.0, fx: 640, fy: 440, zoom: 1.0, rx: 6, ry: 11, rz: 1.8 },
      { t: b(4), fx: 650, fy: 460, zoom: 1.32, rx: 6, ry: 11, rz: 1.8, curve: RAMP_GLIDE },
      { t: b(8), fx: 690, fy: 540, zoom: 1.62, rx: 5, ry: 9, rz: 1.4, curve: RAMP_GLIDE },
      { t: b(10), fx: 725, fy: 625, zoom: 2.12, rx: 4, ry: 7, rz: 1.1, curve: RAMP_SILK },
      { t: b(12), fx: 640, fy: 400, zoom: 1.0, rx: 0, ry: 0, rz: 0, curve: RAMP_GLIDE },

      // FEATURE 1 (22.86 -> 27.60s): 1:20 DROP -> 3 KPI cards land -> SLOW PULL-OUT on Home & Urgent/High!
      { t: DROP, fx: 640, fy: 390, zoom: 1.20, rx: 4, ry: -8, rz: -1.2 },
      { t: b(34.2), fx: 640, fy: 375, zoom: 1.08, rx: 4, ry: -7, rz: -1.0, curve: RAMP_GLIDE }, // slow pull-out!
      { t: b(35.0), fx: 600, fy: 575, zoom: 2.10, rx: 3, ry: -6, rz: -0.9, curve: RAMP_SILK },
      { t: b(36.7), fx: 600, fy: 585, zoom: 1.90, rx: 3, ry: -5, rz: -0.7, curve: RAMP_GLIDE }, // slow pull-out while reading Urgent!
      { t: b(37.4), fx: 600, fy: 740, zoom: 2.04, rx: 3, ry: -5, rz: -0.7, curve: RAMP_GLIDE },
      { t: b(38.4), fx: 600, fy: 740, zoom: 1.88, rx: 3, ry: -4, rz: -0.6, curve: RAMP_GLIDE }, // slow pull-out while reading High!

      // FEATURE 2 (27.60 -> 33.10s): Budget -> Edit laptop budget click -> Building Slider -> SLOW PULL-OUT on -₱15k & real flagged row!
      { t: b(39.1), fx: 1065, fy: 292, zoom: 2.46, rx: 2, ry: 5, rz: 0.7, curve: RAMP_GLIDE },
      { t: b(39.9), fx: 1065, fy: 292, zoom: 2.34, rx: 2, ry: 5, rz: 0.7, curve: RAMP_GLIDE },
      { t: b(40.5), fx: 640, fy: 400, zoom: 1.24, rx: 2, ry: 5, rz: 0.7, curve: RAMP_SILK },
      { t: b(44.0), fx: 640, fy: 400, zoom: 1.13, rx: 2, ry: 4, rz: 0.5, curve: RAMP_GLIDE }, // smooth slow pull-out across slider & -₱15k hold!
      { t: b(44.6), fx: 755, fy: 690, zoom: 2.06, rx: 3, ry: 6, rz: 0.9, curve: RAMP_SILK },
      { t: b(46.2), fx: 755, fy: 690, zoom: 1.86, rx: 3, ry: 5, rz: 0.7, curve: RAMP_GLIDE }, // smooth slow pull-out while reading real flagged row!

      // FEATURE 3 (33.10 -> 38.60s): Add paper -> Drop click -> Court Notice 4-snap REDACTED -> SLOW PULL-OUT on Personal info hidden!
      { t: b(46.8), fx: 495, fy: 418, zoom: 2.12, rx: 2, ry: -4, rz: -0.5, curve: RAMP_GLIDE },
      { t: b(47.8), fx: 495, fy: 418, zoom: 1.98, rx: 2, ry: -4, rz: -0.5, curve: RAMP_GLIDE },
      { t: b(48.6), fx: 640, fy: 262, zoom: 2.10, rx: 2, ry: 4, rz: 0.6, curve: RAMP_SILK },
      { t: b(51.4), fx: 640, fy: 266, zoom: 1.90, rx: 2, ry: 3, rz: 0.4, curve: RAMP_GLIDE }, // smooth slow pull-out across scan & REDACTED hold!
      { t: b(52.1), fx: 845, fy: 265, zoom: 1.84, rx: 3, ry: -5, rz: -0.7, curve: RAMP_SILK },
      { t: b(53.8), fx: 845, fy: 265, zoom: 1.64, rx: 3, ry: -4, rz: -0.5, curve: RAMP_GLIDE }, // smooth slow pull-out while reading Personal info hidden!

      // FEATURE 4 (38.60 -> 45.00s, FULL 6.40 SECONDS!): 1-PAGE 3-QUESTION COUNCIL BRIEF + BISAYA + MOBILE!
      // Q1: 1. What is happening? (38.60 -> 40.25s) — macro diagonal + slow pull-out!
      { t: b(54.4), fx: 745, fy: 515, zoom: 1.84, rx: 9, ry: -12, rz: -2.2, curve: RAMP_SILK },
      { t: b(56.2), fx: 745, fy: 525, zoom: 1.68, rx: 9, ry: -11, rz: -2.0, curve: RAMP_GLIDE },
      // Q2: 2. What might happen next? (40.25 -> 41.60s) — glide down + slow pull-out!
      { t: b(56.7), fx: 750, fy: 705, zoom: 1.82, rx: 8, ry: -11, rz: -1.9, curve: RAMP_SILK },
      { t: b(58.1), fx: 750, fy: 715, zoom: 1.66, rx: 8, ry: -10, rz: -1.7, curve: RAMP_GLIDE },
      // Q3: 3. What should we do now? (41.60 -> 42.95s) — glide down + slow pull-out!
      { t: b(58.6), fx: 750, fy: 910, zoom: 1.80, rx: 7, ry: -10, rz: -1.6, curve: RAMP_SILK },
      { t: b(60.0), fx: 750, fy: 920, zoom: 1.64, rx: 7, ry: -9, rz: -1.4, curve: RAMP_GLIDE },
      // Pull out cleanly to reveal Bisaya tap + Real Mobile Phone side by side (42.95 -> 45.00s) — continuous slow pull-out!
      { t: b(60.6), fx: 930, fy: 495, zoom: 0.96, rx: 4, ry: 6, rz: 1.2, curve: RAMP_SILK },
      { t: BOOM, fx: 950, fy: 500, zoom: 0.86, rx: 4, ry: 7, rz: 1.3, curve: RAMP_GLIDE },
    ];

    // Frame-locked la-sfx-skill foley synced to the new 3-question Brief timeline!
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
      // Logo reveal BEFORE 1:20
      { t: b(28), type: "logo_sting" },
      { t: b(29), type: "pop" },
      { t: b(30), type: "pop" },
      // 1:20 DROP launches REAL APP!
      { t: DROP, type: "swipe_up" },
      { t: b(35.0), type: "alert" },
      // Feature 2: Budget
      { t: b(38.5), type: "swipe_up" },
      { t: b(39.75), type: "click" },
      { t: b(40.2), type: "pop" },
      { t: b(40.4), type: "pop" },
      { t: b(42.5), type: "alert" },
      { t: b(44.2), type: "panel_in" },
      // Feature 3: Redaction
      { t: b(46.3), type: "swipe_up" },
      { t: b(47.65), type: "click" },
      { t: b(48.0), type: "camera_shutter" },
      { t: b(48.7), type: "scan" },
      { t: b(50.0) + 0.00, type: "redact_snap" },
      { t: b(50.0) + 0.09, type: "redact_snap" },
      { t: b(50.0) + 0.18, type: "redact_snap" },
      { t: b(50.0) + 0.27, type: "redact_snap" },
      { t: b(51.8), type: "success" },
      // Feature 4: 3-Question Council Brief (Q1, Q2, Q3) + Bisaya + Mobile!
      { t: b(54.0), type: "swipe_up" },
      { t: b(54.45), type: "pop" },
      { t: b(56.60), type: "pop" },
      { t: b(58.50), type: "pop" },
      { t: b(60.55), type: "click" },
      { t: b(60.70), type: "wipe_air" },
      { t: b(61.05), type: "sparkle" },
      // Finale
      { t: BOOM, type: "logo_sting" },
      { t: BOOM + 1.2, type: "chime" },
    ];
    // 12 crisp mechanical slider ticks synced to Feature 2 slider cut (b(40.7) -> b(42.3))!
    for (let step = 1; step <= 12; step++) {
      const ts = findCurveTime(b(40.7), b(42.3), step / 12, RAMP_WHIP);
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

  function renderActOne(t) {
    elHeroLayer.style.display = "none";
    elSplitLayer.style.display = "none";
    elPillars.style.display = "none";
    elMisprint.style.display = "none";
    elMorph.style.display = "none";
    if (t >= DROP) return;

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

    if (t >= b(12) && t < b(16)) {
      elHeroLayer.style.display = "flex";
      const exit = RAMP_GLIDE(OM.seg(t, b(15.65), b(16)));
      elHeroLayer.style.opacity = String(1 - exit);
      const beatIdx = Math.min(3, Math.floor((t - b(12)) / BEAT));
      const local = (t - (b(12) + beatIdx * BEAT)) / BEAT;
      const punch = OM.spring(local * BEAT, 0.62, 24);
      elHeroType.style.transform = `scale(${OM.lerp(1.20, 1.0, punch).toFixed(3)})`;
      const seq = [
        `<span class="ht-line">Catch</span>`,
        `<span class="ht-line accent">mistakes</span>`,
        `<span class="ht-line">before</span>`,
        `<span class="ht-line warn">anyone signs.</span>`,
      ];
      elHeroType.innerHTML = seq[beatIdx];
      return;
    }

    if (t >= b(16) && t < b(20)) {
      elHeroLayer.style.display = "flex";
      const exit = RAMP_GLIDE(OM.seg(t, b(19.65), b(20)));
      elHeroLayer.style.opacity = String(1 - exit);
      elHeroType.style.transform = `scale(${OM.lerp(1.03, 0.98, OM.seg(t, b(16), b(20))).toFixed(3)})`;
      const r1 = OM.wordRise(t, b(16), { dist: 28, s0: 0.90 });
      const r2 = OM.wordRise(t, b(18), { dist: 28, s0: 0.90 });
      elHeroType.innerHTML =
        `<span class="ht-line light" style="opacity:${r1.op.toFixed(3)}; transform:translateY(${r1.y.toFixed(1)}px)">One calm</span>` +
        `<span class="ht-line ht-sub mint" style="opacity:${r2.op.toFixed(3)}; transform:translateY(${r2.y.toFixed(1)}px)">financial radar.</span>`;
      return;
    }

    if (t >= b(20) && t < b(24)) {
      elPillars.style.display = "flex";
      const exit = RAMP_GLIDE(OM.seg(t, b(23.75), b(24)));
      elPillars.style.opacity = String(1 - exit);
      elPillars.style.transform = `scale(${OM.lerp(1.0, 0.92, exit).toFixed(3)})`;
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

    if (t >= b(24) && t < b(28.05)) {
      elHeroLayer.style.display = "flex";
      const exit = RAMP_GLIDE(OM.seg(t, b(27.65), b(28.05)));
      elHeroLayer.style.opacity = String(1 - exit);
      elHeroType.style.transform = `scale(${OM.lerp(1.03, 0.98, OM.seg(t, b(24), b(28))).toFixed(3)})`;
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

  function renderBrandAndFan(t) {
    ctxDot.clearRect(0, 0, W, H);

    // 3 KPI cards build out of logo ON THE 1:20 DROP and land 1:1 into real 01-home.png!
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

    const inPreDrop = t >= b(27.8) && t < DROP + 0.22;
    const inFinale = t >= BOOM - 0.30;
    if (!inPreDrop && !inFinale) { elTeal.style.display = "none"; elTeal.className = ""; return; }

    elTeal.style.display = "flex";
    const bfB = elTealWord.querySelector(".bf-b");
    const bfF = elTealWord.querySelector(".bf-f");

    if (inPreDrop) {
      elTeal.className = "";
      const exitDrop = RAMP_WHIP(OM.seg(t, DROP - 0.06, DROP + 0.22));
      elTeal.style.opacity = String(1 - exitDrop);
      elTeal.style.transform = `scale(${OM.lerp(1.0, 1.42, exitDrop).toFixed(3)})`;
      BRAND.animateLogo(elTealMark, Math.max(0, t - b(28)));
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
      elTeal.className = "finale-bg";
      const kIn = RAMP_GLIDE(OM.seg(t, BOOM - 0.30, BOOM + 0.14));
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

  // ACT II REAL APP STAGE: Beat-reactive highlight glow (NEVER bouncing the whole page!)
  function renderAppStage(t) {
    let showA = false, srcA = "", blurPx = 0, scrimOp = 0, ax = 0;
    let showNext = false, nextSrc = "", nx = 1380;
    let spot = null, spotOp = 0;
    const pickSpot = (box, t0, t1) => {
      const o = smoothWindow(t, t0, t1, 0.20, 0.20);
      if (o > 0.01) { spot = box; spotOp = o; }
    };

    // Feature 1: Home Radar -> lateral slide to Budget at b(38.45)
    if (t >= DROP && t < b(38.95)) {
      showA = true;
      srcA = "assets/app/01-home.png";
      elAppFrame.style.opacity = RAMP_SILK(OM.seg(t, DROP, DROP + 0.45)).toFixed(3);
      pickSpot(BOX.homeUrgent, b(34.9), b(36.9));
      pickSpot(BOX.homeHigh, b(37.3), b(38.45));
      if (t >= b(38.45)) {
        const sk = RAMP_GLIDE(OM.seg(t, b(38.45), b(38.95)));
        ax = -sk * 1360; showNext = true; nextSrc = "assets/app/02-vouchers-full.png"; nx = (1 - sk) * 1360;
      }
    }
    // Feature 2: Budget -> Edit click -> Building Slider -> Flagged Row -> lateral slide to Intake at b(46.25)
    else if (t >= b(38.95) && t < b(46.75)) {
      showA = true;
      elAppFrame.style.opacity = "1";
      if (t < b(44.25)) {
        srcA = "assets/app/02-vouchers-full.png";
        const bp = RAMP_SILK(OM.seg(t, b(40.05), b(40.40)));
        blurPx = bp * 8; scrimOp = bp * 0.32;
        pickSpot(BOX.editLaptop, b(39.0), b(40.15));
      } else {
        srcA = "assets/app/03-vouchers-after.png";
        const unb = 1 - RAMP_SILK(OM.seg(t, b(44.25), b(44.60)));
        blurPx = unb * 7; scrimOp = unb * 0.24;
        pickSpot(BOX.laptopRow, b(44.55), b(46.25));
      }
      if (t >= b(46.25)) {
        const sk = RAMP_GLIDE(OM.seg(t, b(46.25), b(46.75)));
        ax = -sk * 1360; showNext = true; nextSrc = "assets/app/04-intake-empty.png"; nx = (1 - sk) * 1360;
      }
    }
    // Feature 3: Intake -> Drop click -> Court Notice REDACTED -> Personal info hidden -> lateral slide to Brief at b(53.95)!
    else if (t >= b(46.75) && t < b(54.45)) {
      showA = true;
      elAppFrame.style.opacity = "1";
      if (t < b(51.70)) {
        srcA = "assets/app/04-intake-empty.png";
        const bp = RAMP_SILK(OM.seg(t, b(47.95), b(48.30)));
        blurPx = bp * 7.5; scrimOp = bp * 0.28;
        pickSpot(BOX.dropZone, b(46.85), b(48.0));
      } else {
        srcA = "assets/app/05-intake-redacted.png";
        const unb = 1 - RAMP_SILK(OM.seg(t, b(51.70), b(52.10)));
        blurPx = unb * 5; scrimOp = unb * 0.20;
        pickSpot(BOX.intakeMint, b(52.00), b(53.90));
      }
      if (t >= b(53.95)) {
        const sk = RAMP_GLIDE(OM.seg(t, b(53.95), b(54.45)));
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

    // Beat-reactive highlight glow (replaces bouncing the whole page!)
    if (spot && spotOp > 0.01) {
      const bass = sampleEnergy(t, "bass");
      const glow = 10 + bass * 24;
      const rgba = spot.color === "#BA1A1A" ? `rgba(186,26,26,${(0.18 + bass * 0.24).toFixed(2)})`
        : (spot.color === "#D99B26" ? `rgba(217,155,38,${(0.20 + bass * 0.24).toFixed(2)})`
          : `rgba(13,92,84,${(0.18 + bass * 0.24).toFixed(2)})`);
      elSpotRing.style.display = "block"; elSpotRing.style.opacity = spotOp.toFixed(3);
      elSpotRing.style.left = `${spot.x}px`; elSpotRing.style.top = `${spot.y}px`;
      elSpotRing.style.width = `${spot.w}px`; elSpotRing.style.height = `${spot.h}px`;
      elSpotRing.style.borderColor = spot.color;
      elSpotRing.style.background = spot.color === "#BA1A1A" ? "rgba(186,26,26,0.08)" : (spot.color === "#D99B26" ? "rgba(217,155,38,0.10)" : "rgba(13,92,84,0.08)");
      elSpotRing.style.boxShadow = `0 0 ${glow.toFixed(1)}px ${rgba}`;
    } else elSpotRing.style.display = "none";

    renderPageCursor(elAppCursor, elAppRipple, t, [
      { t0: b(39.05), tClick: b(39.75), tEnd: b(40.10), from: [940, 360], to: POS_EDIT_LAPTOP },
      { t0: b(46.90), tClick: b(47.65), tEnd: b(47.95), from: [650, 480], to: POS_DROP_ZONE },
    ]);
  }

  function renderPopOuts(t) {
    elSeal.style.display = "none";
    elAi.style.display = "none";

    // FEATURE 2: Staggered-build Live Budget Flow (Left card pops -> Connector draws -> Right card pops!)
    if (t >= b(40.12) && t < b(44.55)) {
      elBudget.style.display = "flex";
      const enter = OM.spring(t - b(40.12), 0.72, 18);
      const exit = RAMP_GLIDE(OM.seg(t, b(44.05), b(44.52)));
      elBudget.style.opacity = String(Math.min(1, enter * 2.4) * (1 - exit));
      elBudget.style.transform = `translateZ(68px) scale(${(OM.lerp(0.86, 0.96, enter) * OM.lerp(1.0, 0.78, exit)).toFixed(3)}) translateY(${(exit * 140).toFixed(1)}px)`;

      // Staggered live building of the inner nodes!
      const kL = OM.spring(t - (b(40.12) + 0.08), 0.66, 20);
      const kR = OM.spring(t - (b(40.12) + 0.24), 0.66, 20);
      elBfLeft.style.opacity = Math.min(1, kL * 2.6).toFixed(3);
      elBfLeft.style.transform = `translateY(${OM.lerp(26, 0, kL).toFixed(1)}px) scale(${OM.lerp(0.92, 1.0, kL).toFixed(3)})`;
      elBfRight.style.opacity = Math.min(1, kR * 2.6).toFixed(3);
      elBfRight.style.transform = `translateY(${OM.lerp(26, 0, kR).toFixed(1)}px) scale(${OM.lerp(0.92, 1.0, kR).toFixed(3)})`;

      const cutK = RAMP_WHIP(OM.seg(t, b(40.7), b(42.3)));
      const cap = Math.round(OM.lerp(80000, 65000, cutK) / 1000) * 1000;
      const pct = (cap - 50000) / 30000;
      elBfCapVal.textContent = `₱${cap.toLocaleString("en-US")}`;
      elBfSliderFill.style.width = `${(pct * 100).toFixed(1)}%`;
      elBfSliderThumb.style.left = `${(pct * 100).toFixed(1)}%`;
      const sigK = RAMP_SILK(OM.seg(t, b(42.05), b(42.5)));
      elBfSigLine.setAttribute("stroke-dashoffset", String((1 - sigK) * 100));
      elBfPulse.setAttribute("cx", String(OM.lerp(4, 136, sigK)));
      elBfPulse.setAttribute("opacity", sigK > 0.02 && sigK < 0.98 ? "1" : "0");
      elBfArrow.setAttribute("stroke", sigK > 0.8 ? "#BA1A1A" : "#BFC9C5");
      elBfSigLabel.textContent = sigK > 0.7 ? "Flagged!" : (sigK > 0.1 ? "Updating…" : "Linked");
      elBfSigLabel.style.color = sigK > 0.7 ? "#BA1A1A" : "#3F4946";
      const overK = RAMP_SILK(OM.seg(t, b(42.42), b(42.78)));
      elBfCapLine.style.left = `${OM.lerp(100, 81.25, cutK).toFixed(1)}%`;
      elBfReqBar.style.background = lerpColor("#0D5C54", "#BA1A1A", overK);
      elBfRight.style.background = lerpColor("#F1F3EE", "#FFF1F0", overK);
      elBfRight.style.borderColor = lerpColor("#BFC9C5", "#BA1A1A", overK);
      if (overK > 0.30) {
        const bass = sampleEnergy(t, "bass");
        elBfRight.style.boxShadow = `0 0 ${(14 + bass * 22).toFixed(1)}px rgba(186,26,26,${(0.16 + bass * 0.22).toFixed(2)})`;
        elBfStatusPill.textContent = "! Over budget. Hold check";
        elBfStatusPill.style.background = "#FFDAD6"; elBfStatusPill.style.color = "#BA1A1A";
        elBfDiffNum.textContent = "-₱15,000 short"; elBfDiffNum.style.color = "#BA1A1A";
        elBfBanner.textContent = "1 pending check flagged"; elBfBanner.style.background = "#FFDAD6"; elBfBanner.style.color = "#BA1A1A";
      } else {
        elBfRight.style.boxShadow = "none";
        elBfStatusPill.textContent = "✓ Within budget";
        elBfStatusPill.style.background = "#B9EFE6"; elBfStatusPill.style.color = "#00201C";
        elBfDiffNum.textContent = "₱0 left"; elBfDiffNum.style.color = "#0D5C54";
        elBfBanner.textContent = "Monitoring pending checks"; elBfBanner.style.background = "#E9ECE6"; elBfBanner.style.color = "#3F4946";
      }
    } else elBudget.style.display = "none";

    // FEATURE 3: Court Notice 4-snap REDACTED
    if (t >= b(48.0) - 0.02 && t < b(52.0)) {
      elCourt.style.display = "block";
      const enter = OM.spring(t - b(48.0), 0.72, 16);
      const out = RAMP_GLIDE(OM.seg(t, b(51.5), b(51.96)));
      elCourt.style.opacity = String(1 - out);
      elCourt.style.transform = `translateZ(64px) translateY(${(OM.lerp(240, 0, enter) - out * 620).toFixed(1)}px) scale(${(OM.lerp(0.68, 0.98, enter) * OM.lerp(1.0, 0.74, out)).toFixed(3)})`;
      const sp = OM.seg(t, b(48.65), b(50.05));
      elScanBeam.style.display = sp > 0 && sp < 1 ? "block" : "none";
      if (sp > 0 && sp < 1) elScanBeam.style.top = `${(sp * 1102).toFixed(1)}px`;
      PAPER_BOXES.court.redactions.forEach((item, i) => {
        const bar = $(`rb-${item.id}`);
        if (!bar) return;
        const ts = b(50.0) + i * 0.09;
        if (t >= ts) {
          bar.style.display = "flex";
          const k = RAMP_SILK(OM.seg(t, ts, ts + 0.14));
          bar.style.transform = `rotate(-2.2deg) scale(${OM.lerp(1.45, 1.0, k).toFixed(3)})`;
        } else bar.style.display = "none";
      });
      if (t >= b(50.0) + 0.36) {
        const sk = OM.spring(t - (b(50.0) + 0.36), 0.62, 20);
        elRedactBadge.style.display = "block";
        elRedactBadge.style.transform = `translateX(-50%) scale(${OM.lerp(1.38, 1.0, sk).toFixed(3)})`;
      } else elRedactBadge.style.display = "none";
    } else elCourt.style.display = "none";

    // FEATURE 4 (38.60 -> 45.00s, FULL 6.40s!): 3-QUESTION COUNCIL BRIEF (Q1 -> Q2 -> Q3) + BISAYA + MOBILE!
    if (t >= b(53.95) && t < BOOM + 0.16) {
      elBrief.style.display = "block";
      const sk = RAMP_GLIDE(OM.seg(t, b(53.95), b(54.45)));
      elBrief.style.transform = sk < 0.999 ? `translateX(${((1 - sk) * 1360).toFixed(1)}px)` : "none";
      ctxBriefFx.clearRect(0, 0, 1280, 1320);

      // Animated full-row marker highlights synced cleanly across Q1, Q2, and Q3!
      drawMarker(ctxBriefFx, { x: 382, y: 468, w: 790, h: 34 }, t, b(54.45), b(56.35), "#0D5C54", 0.18);
      drawMarker(ctxBriefFx, { x: 382, y: 646, w: 790, h: 34 }, t, b(56.60), b(58.25), "#D99B26", 0.22);
      drawMarker(ctxBriefFx, { x: 382, y: 842, w: 790, h: 34 }, t, b(58.50), b(60.15), "#0D5C54", 0.18);

      // Live popping question pill sitting cleanly in-place on the heading row (zero overlap above or below!)
      let qCfg = null;
      if (t >= b(54.45) && t < b(56.38)) {
        qCfg = { num: "01", title: "What is happening?", top: 466, color: "#0D5C54", glow: "13,92,84", t0: b(54.45), t1: b(56.38) };
      } else if (t >= b(56.60) && t < b(58.28)) {
        qCfg = { num: "02", title: "What might happen next?", top: 644, color: "#8B5B00", glow: "217,155,38", t0: b(56.60), t1: b(58.28) };
      } else if (t >= b(58.50) && t < b(60.18)) {
        qCfg = { num: "03", title: "What should we do now?", top: 840, color: "#0D5C54", glow: "13,92,84", t0: b(58.50), t1: b(60.18) };
      }
      if (qCfg) {
        const sp = OM.spring(t - qCfg.t0, 0.64, 22);
        const out = RAMP_GLIDE(OM.seg(t, qCfg.t1 - 0.18, qCfg.t1));
        const bass = sampleEnergy(t, "bass");
        elBriefQ.style.display = "flex";
        elBriefQ.style.top = `${qCfg.top}px`;
        elBriefQ.style.background = qCfg.color;
        elBriefQ.style.opacity = String(Math.min(1, sp * 2.6) * (1 - out));
        elBriefQ.style.transform = `translateX(${OM.lerp(-18, 0, sp).toFixed(1)}px) scale(${OM.lerp(0.88, 1.0, sp).toFixed(3)})`;
        elBriefQ.style.boxShadow = `0 8px ${(20 + bass * 18).toFixed(0)}px rgba(${qCfg.glow},${(0.24 + bass * 0.24).toFixed(2)})`;
        elBqNum.textContent = qCfg.num;
        elBqTitle.textContent = qCfg.title;
      } else elBriefQ.style.display = "none";

      // Bisaya ink-wipe + Mobile Phone gliding smoothly in as camera pulls out!
      const wk = RAMP_GLIDE(OM.seg(t, b(60.55), b(61.15)));
      elBriefCeb.style.clipPath = `inset(0 0 ${((1 - wk) * 100).toFixed(2)}% 0)`;
      renderPageCursor(elBriefCursor, elBriefRipple, t, [
        { t0: b(60.15), tClick: b(60.55), tEnd: b(60.88), from: [980, 220], to: POS_BRIEF_BISAYA },
      ]);
      if (t >= b(60.35)) {
        elPhone.style.display = "block";
        const mp = OM.spring(t - b(60.35), 0.74, 16);
        elPhone.style.transform = `translateX(${OM.lerp(280, 0, mp).toFixed(1)}px) translateZ(36px) scale(${OM.lerp(0.92, 1.0, mp).toFixed(3)})`;
        elPhoneB.style.clipPath = "inset(0 0 100% 0)";
      } else elPhone.style.display = "none";
    } else {
      elBrief.style.display = "none";
      elBriefQ.style.display = "none";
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
      elImpactRing.style.opacity = String((1 - rk) * 0.74);
      elImpactRing.style.transform = `scale(${(0.45 + rk * 3.1).toFixed(3)})`;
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
      preloadImg("assets/app/09-brief-english-full.png"),
      preloadImg("assets/app/10-brief-bisaya-full.png"),
      preloadImg("assets/app/11-mobile-brief.png"),
    ]);

    buildRedactBars();
    buildTimeline();
    window.VIDEO_META = { duration: DUR, width: W, height: H, fps: 30 };
    window.RENDER_AT(0);
    window.VIDEO_READY = true;
  }

  init().catch((err) => console.error("Music Promo init error:", err));
})();
