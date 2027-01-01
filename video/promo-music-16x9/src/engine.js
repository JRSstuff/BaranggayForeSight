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
  const POS_CHECK_ALL = [1041.2, 200.8];
  const POS_BRIEF_BISAYA = [1118.4, 120];

  // Exact 1-pixel measured card boxes
  const BOX = {
    homeUrgent: { x: 307, y: 486, w: 588, h: 188, color: "#BA1A1A" },
    homeDisaster: { x: 938, y: 696, w: 304, h: 102, color: "#D99B26" },
    homeHigh: { x: 307, y: 688, w: 588, h: 110, color: "#D99B26" },
    editLaptop: { x: 1074, y: 273, w: 152, h: 38, color: "#0D5C54" },
    laptopRow: { x: 288, y: 636, w: 952, h: 113, color: "#BA1A1A" },
    dropZone: { x: 285, y: 295, w: 394, h: 247, color: "#0D5C54" },
    intakeMint: { x: 782, y: 150, w: 456, h: 194, color: "#0D5C54" },
    checkAll: { x: 988, y: 178, w: 106, h: 46, color: "#0D5C54" },
    tamperBanner: { x: 287, y: 154, w: 954, h: 94, color: "#BA1A1A" },
  };

  let BEATS_DATA = null;
  let PAPER_BOXES = null;
  let DUR = 49.2;
  let BEAT = 60 / 84; // 0.7142857s
  let BAR = BEAT * 4; // 2.8571428s
  let DROP = 22.8571; // Exact 1:20.06 beat drop (Bar 9, Beat 32)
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
  const elMorphStar = $("morph-inner-star");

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
  const elScC2 = $("sc-c2"), elScP2 = $("sc-p2"), elScV2 = $("sc-v2"), elScH2 = $("sc-h2");
  const elScBar1 = $("sc-bar-1"), elScDot1 = $("sc-dot-1");
  const elScBar2 = $("sc-bar-2"), elScDot2 = $("sc-dot-2");
  const elScAlert = $("sc-alert-bar"), elScAlertText = $("sc-alert-text");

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

  const b = (n) => n * BEAT; // exact beat n in seconds!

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

  function smoothWindow(t, t0, t1, fIn = 0.16, fOut = 0.16) {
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
        const amp = (imp.amp || 8) * Math.exp(-18 * dt);
        sx += Math.sin(dt * 125) * amp;
        sy += Math.cos(dt * 150) * amp * 0.7;
      }
    }
    return { sx, sy };
  }

  function applyCam3D(c, t) {
    const sh = impactShake(t);
    // Subtle real librosa bass-reactive zoom kick during Act II drop (never nauseating: max +2.5%!)
    const bass = sampleEnergy(t, "bass");
    const bassPulse = t >= DROP && t < BOOM ? Math.max(0, bass - 0.35) * 0.045 : 0;
    const z = c.zoom * (1 + bassPulse);
    const tx = (640 - c.fx) * z + c.ox + sh.sx;
    const ty = (400 - c.fy) * z + c.oy + sh.sy;
    elCam3D.style.transform =
      `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0px) ` +
      `rotateZ(${c.rz.toFixed(3)}deg) rotateX(${c.rx.toFixed(3)}deg) rotateY(${c.ry.toFixed(3)}deg) ` +
      `scale(${z.toFixed(4)})`;

    // Background lattice OR dark bass-reactive radar rings (Bar 5..8)!
    const inDark = t >= b(16) && t < DROP + 0.1;
    elGround.style.background = inDark ? "#0E1715" : "#F6F7F4";
    ctxBg.clearRect(0, 0, W, H);

    if (inDark) {
      // Bass-reactive concentric civic radar rings pulsing on every kick!
      const cx = W / 2, cy = H / 2;
      const lead = sampleEnergy(t, "lead");
      for (let ring = 0; ring < 5; ring++) {
        const phase = ((t - b(16)) * 0.55 + ring * 0.20) % 1;
        // Tighten inward during Bar 7-8 pre-drop build!
        const tight = RAMP_WHIP(OM.seg(t, b(26), DROP));
        const r = OM.lerp(120 + phase * 820, 110 + ring * 38, tight) + bass * 26;
        const alpha = (1 - phase) * (0.28 + bass * 0.22 + lead * 0.12);
        ctxBg.strokeStyle = ring % 2 === 0 ? `rgba(185, 239, 230, ${alpha.toFixed(3)})` : `rgba(217, 155, 38, ${(alpha * 0.7).toFixed(3)})`;
        ctxBg.lineWidth = 2.2 + bass * 2.4;
        ctxBg.beginPath();
        ctxBg.arc(cx, cy, Math.max(10, r), 0, Math.PI * 2);
        ctxBg.stroke();
      }
      // Subtle crosshairs
      ctxBg.strokeStyle = "rgba(185, 239, 230, 0.08)";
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
    if (t < t0 || t > t1 + 0.22) return;
    const k = RAMP_SILK(OM.seg(t, t0, t0 + 0.20));
    const fade = 1 - OM.seg(t, t1, t1 + 0.22);
    ctx.save();
    ctx.globalAlpha = alpha * fade;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w * k, rect.h, 8);
    ctx.fill();
    ctx.restore();
  }

  function buildTimeline() {
    // High-energy beat-locked impacts synced to librosa 84 BPM kicks & 1:20 Drop!
    IMPACTS = [
      { t: b(10), color: "#BA1A1A", alpha: 0.26, amp: 8, ring: true },     // 7.14s Audit nightmare
      { t: b(16), color: "#0D5C54", alpha: 0.24, amp: 6, ring: true },     // 11.43s Dark radar shift
      { t: DROP, color: "#B9EFE6", alpha: 0.36, amp: 12, ring: true },     // 22.86s MASSIVE 1:20 DROP!!
      { t: b(36), color: "#BA1A1A", alpha: 0.22, amp: 7, ring: false },    // 25.71s Urgent over-budget slam
      { t: b(43), color: "#BA1A1A", alpha: 0.30, amp: 10, ring: true },    // 30.71s -₱15,000 Short!
      { t: b(47), color: "#FFFFFF", alpha: 0.58, amp: 6, ring: false },    // 33.57s DSLR Shutter Flash!
      { t: b(49) + 0.34, color: "#BA1A1A", alpha: 0.30, amp: 9, ring: true }, // 35.34s REDACTED Stamp!
      { t: b(54), color: "#BA1A1A", alpha: 0.28, amp: 9, ring: true },     // 38.57s Digital seal break!
      { t: b(59), color: "#BA1A1A", alpha: 0.24, amp: 7, ring: true },     // 42.14s AI Flag card!
      { t: BOOM, color: "#B9EFE6", alpha: 0.34, amp: 10, ring: true },     // 45.00s FINAL BOOM!!
    ];

    // Exact 84 BPM Camera Choreography — EVERY cut/whip lands dead-on a beat!
    CAM3D = [
      // Bar 2-3: Right 2/3 paper misprint macro sweep
      { t: 0.0, fx: 640, fy: 440, zoom: 1.0, rx: 6, ry: 12, rz: 2.0 },
      { t: b(4), fx: 650, fy: 460, zoom: 1.32, rx: 6, ry: 11, rz: 1.9, curve: RAMP_GLIDE },
      { t: b(8), fx: 690, fy: 540, zoom: 1.62, rx: 5, ry: 9, rz: 1.5, curve: RAMP_GLIDE },
      { t: b(10), fx: 725, fy: 625, zoom: 2.15, rx: 4, ry: 7, rz: 1.2, curve: RAMP_WHIP },
      { t: b(12), fx: 640, fy: 400, zoom: 1.0, rx: 0, ry: 0, rz: 0, curve: RAMP_WHIP },

      // Bar 9-10 (22.86 -> 28.57s): Drop -> 3 KPI cards land into Home -> Macro slams onto Urgent, Disaster, High!
      { t: b(34), fx: 640, fy: 400, zoom: 1.08, rx: 4, ry: -8, rz: -1.3 },
      { t: b(36) - 0.04, fx: 640, fy: 365, zoom: 1.18, rx: 4, ry: -8, rz: -1.2, curve: RAMP_SILK },
      { t: b(36) + 0.16, fx: 600, fy: 575, zoom: 2.10, rx: 3, ry: -6, rz: -0.9, curve: RAMP_WHIP },
      { t: b(38) + 0.14, fx: 1055, fy: 735, zoom: 2.12, rx: 3, ry: -7, rz: -1.0, curve: RAMP_WHIP },
      { t: b(39) + 0.12, fx: 600, fy: 740, zoom: 2.08, rx: 3, ry: -6, rz: -0.8, curve: RAMP_WHIP },

      // Bar 11 (28.57 -> 31.43s): Lateral slide to Budget -> 2.5x Macro click Edit -> Centered Slider -> -₱15k Slam!
      { t: b(40) + 0.16, fx: 1065, fy: 292, zoom: 2.45, rx: 2, ry: 6, rz: 0.8, curve: RAMP_WHIP },
      { t: b(41) + 0.18, fx: 640, fy: 400, zoom: 1.15, rx: 3, ry: 6, rz: 0.9, curve: RAMP_WHIP },
      { t: b(43) + 0.10, fx: 645, fy: 400, zoom: 1.20, rx: 3, ry: 7, rz: 1.0, curve: RAMP_SILK },

      // Bar 12 (31.43 -> 34.29s): 2.0x Macro flagged laptop row -> Lateral slide to Intake -> 2.08x Macro Drop click!
      { t: b(44) + 0.18, fx: 755, fy: 690, zoom: 1.98, rx: 3, ry: 7, rz: 1.0, curve: RAMP_WHIP },
      { t: b(46) + 0.18, fx: 495, fy: 418, zoom: 2.06, rx: 2, ry: -5, rz: -0.6, curve: RAMP_WHIP },

      // Bar 13 (34.29 -> 37.14s): Paper macro scan -> 4-snap REDACTED -> 1.82x Macro Personal info hidden!
      { t: b(48) + 0.14, fx: 640, fy: 265, zoom: 1.95, rx: 2, ry: 4, rz: 0.6, curve: RAMP_WHIP },
      { t: b(49) + 0.35, fx: 640, fy: 258, zoom: 2.08, rx: 2, ry: 5, rz: 0.8, curve: RAMP_SILK },
      { t: b(50) + 0.22, fx: 845, fy: 268, zoom: 1.78, rx: 3, ry: -5, rz: -0.8, curve: RAMP_WHIP },

      // Bar 14 (37.14 -> 40.00s): Lateral slide to Ledger -> Centered Seal Chain (stays centered until exit!) -> 2.38x Check all -> Tampered!
      { t: b(52) + 0.18, fx: 640, fy: 400, zoom: 1.15, rx: 3, ry: -6, rz: -0.9, curve: RAMP_WHIP },
      { t: b(54.62), fx: 640, fy: 402, zoom: 1.18, rx: 3, ry: -7, rz: -1.0, curve: RAMP_SILK },
      { t: b(54.96), fx: 995, fy: 205, zoom: 2.36, rx: 2, ry: -4, rz: -0.5, curve: RAMP_WHIP },
      { t: b(55) + 0.30, fx: 720, fy: 325, zoom: 1.54, rx: 3, ry: -6, rz: -0.8, curve: RAMP_WHIP },

      // Bar 15 (40.00 -> 42.86s): Lateral slide to Assistant -> Centered Trilingual Switch (EN -> CEB -> TL) + Flag!
      { t: b(56) + 0.20, fx: 640, fy: 400, zoom: 1.15, rx: 3, ry: 6, rz: 0.9, curve: RAMP_WHIP },
      { t: b(59) + 0.12, fx: 640, fy: 416, zoom: 1.20, rx: 3, ry: 6, rz: 0.8, curve: RAMP_SILK },

      // Bar 16 (42.86 -> 45.00s): 1-Page A4 Brief rapid diagonal sweep -> Bisaya tap -> Mobile Phone!
      { t: b(60) + 0.16, fx: 750, fy: 540, zoom: 1.70, rx: 9, ry: -12, rz: -2.4, curve: RAMP_WHIP },
      { t: b(61) + 0.04, fx: 755, fy: 855, zoom: 1.72, rx: 8, ry: -11, rz: -2.0, curve: RAMP_GLIDE },
      { t: b(61.55), fx: 1085, fy: 145, zoom: 1.88, rx: 4, ry: -7, rz: -1.0, curve: RAMP_WHIP },
      { t: b(62.15), fx: 960, fy: 495, zoom: 0.90, rx: 4, ry: 7, rz: 1.4, curve: RAMP_WHIP },
      { t: BOOM, fx: 970, fy: 500, zoom: 0.94, rx: 4, ry: 8, rz: 1.5, curve: RAMP_SILK },
    ];

    // Subtle, razor-crisp la-sfx-skill tactile foley layered smoothly WITH True Aura (never fighting the track!)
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
      { t: DROP, type: "logo_sting" },
      { t: b(34), type: "swipe_up" },
      { t: b(36), type: "alert" },
      { t: b(40), type: "swipe_up" },
      { t: b(40.65), type: "click" },
      { t: b(43), type: "alert" },
      { t: b(44), type: "panel_in" },
      { t: b(46), type: "swipe_up" },
      { t: b(46.78), type: "click" },
      { t: b(47), type: "camera_shutter" },
      { t: b(48), type: "scan" },
      { t: b(49) + 0.00, type: "redact_snap" },
      { t: b(49) + 0.09, type: "redact_snap" },
      { t: b(49) + 0.18, type: "redact_snap" },
      { t: b(49) + 0.27, type: "redact_snap" },
      { t: b(50), type: "success" },
      { t: b(52), type: "lock_seal" },
      { t: b(54), type: "seal_break" },
      { t: b(55), type: "click" },
      { t: b(55) + 0.06, type: "alert" },
      { t: b(56), type: "msg_in" },
      { t: b(57), type: "tab_click" },
      { t: b(58), type: "tab_click" },
      { t: b(59), type: "tab_click" },
      { t: b(59) + 0.06, type: "alert" },
      { t: b(60), type: "swipe_up" },
      { t: b(61.55), type: "click" },
      { t: b(61.65), type: "wipe_air" },
      { t: b(62.10), type: "sparkle" },
      { t: BOOM, type: "logo_sting" },
      { t: BOOM + 1.2, type: "chime" },
    ];
    // 12 rapid mechanical slider ratchet ticks synced to Bar 11 slider cut (b(41.2) -> b(42.8))!
    for (let step = 1; step <= 12; step++) {
      const ts = findCurveTime(b(41.2), b(42.8), step / 12, RAMP_WHIP);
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
    const op = smoothWindow(t, active.t0, active.tEnd, 0.08, 0.10);
    elCur.style.display = "block";
    elCur.style.opacity = op.toFixed(3);
    const mk = RAMP_SILK(OM.seg(t, active.t0, active.tClick - 0.02));
    const cx = OM.lerp(active.from[0], active.to[0], mk);
    const cy = OM.lerp(active.from[1], active.to[1], mk);
    const dt = t - active.tClick;
    const sc = (dt >= -0.02 && dt <= 0.10) ? 0.84 : 1.0;
    elCur.style.transform = `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px) scale(${sc.toFixed(3)})`;
    if (dt >= 0 && dt <= 0.28) {
      const k = dt / 0.28;
      elRip.style.display = "block";
      elRip.style.left = `${active.to[0].toFixed(1)}px`;
      elRip.style.top = `${active.to[1].toFixed(1)}px`;
      elRip.style.opacity = String((1 - k) * 0.92);
      elRip.style.transform = `scale(${(0.3 + k * 1.45).toFixed(3)})`;
    } else {
      elRip.style.display = "none";
    }
  }

  // ACT I PURE TYPOGRAPHY + MOTION GRAPHICS (0.00s -> 22.857s)
  function renderActOne(t) {
    elHeroLayer.style.display = "none";
    elSplitLayer.style.display = "none";
    elPillars.style.display = "none";
    elMisprint.style.display = "none";
    elMorph.style.display = "none";

    if (t >= DROP + 0.08) return;

    // Bar 1 (0.00 -> 2.86s): Macro "42,000+ / barangays."
    if (t < b(4)) {
      elHeroLayer.style.display = "flex";
      const exit = RAMP_WHIP(OM.seg(t, b(3.6), b(4)));
      elHeroLayer.style.opacity = String(1 - exit);
      const kM = RAMP_SILK(OM.seg(t, 0, 0.55));
      elHeroType.style.transform = `scale(${(OM.lerp(3.2, 1.0, kM) * OM.lerp(1.0, 0.86, exit)).toFixed(3)})`;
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

    // Bar 2-3 (2.86 -> 8.57s): Rule-of-Thirds Split + Real Paper Macro + Audit Nightmare Slam!
    if (t >= b(4) && t < b(12)) {
      elSplitLayer.style.display = "flex";
      const exit = RAMP_WHIP(OM.seg(t, b(11.5), b(12)));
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

      // Real paper on right 2/3
      elMisprint.style.display = "block";
      const enter = RAMP_SILK(OM.seg(t, b(4), b(4.7)));
      elMisprint.style.opacity = String(1 - exit);
      elMisprint.style.transform = `translateY(${(OM.lerp(340, 0, enter) - exit * 260).toFixed(1)}px) scale(${OM.lerp(0.90, 1.0, enter).toFixed(3)})`;
      const sp = OM.seg(t, b(8.4), b(10));
      if (sp > 0 && sp < 1) {
        elMisprintScan.style.display = "block";
        elMisprintScan.style.top = `${OM.lerp(220, 820, sp).toFixed(1)}px`;
      } else {
        elMisprintScan.style.display = "none";
      }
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
      } else {
        elMisprintMarker.style.display = "none";
        elMisprintCallout.style.display = "none";
      }
      return;
    }

    // Bar 4 (8.57 -> 11.43s): Staccato beat-locked word punches ("Catch" / "mistakes" / "before" / "anyone signs.")
    if (t >= b(12) && t < b(16)) {
      elHeroLayer.style.display = "flex";
      const exit = RAMP_WHIP(OM.seg(t, b(15.6), b(16)));
      elHeroLayer.style.opacity = String(1 - exit);
      const beatIdx = Math.min(3, Math.floor((t - b(12)) / BEAT));
      const local = (t - (b(12) + beatIdx * BEAT)) / BEAT;
      const punch = OM.spring(local * BEAT, 0.62, 24);
      const sc = OM.lerp(1.24, 1.0, punch);
      elHeroType.style.transform = `scale(${sc.toFixed(3)})`;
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
      const exit = RAMP_WHIP(OM.seg(t, b(19.6), b(20)));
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

    // Bar 6 (14.29 -> 17.14s): Nexyn 00:40 checkmark pillars on dark charcoal!
    if (t >= b(20) && t < b(24)) {
      elPillars.style.display = "flex";
      const exit = RAMP_WHIP(OM.seg(t, b(23.82), b(24)));
      elPillars.style.opacity = String(1 - exit);
      elPillars.style.transform = `scale(${OM.lerp(1.0, 0.88, exit).toFixed(3)})`;
      ["pr-1", "pr-2", "pr-3"].forEach((id, i) => {
        const el = $(id);
        const ts = b(20 + i);
        if (t >= ts) {
          const sp = OM.spring(t - ts, 0.64, 22);
          el.style.opacity = String(Math.min(1, sp * 2.5));
          el.style.transform = `translateX(${OM.lerp(-80, 0, sp).toFixed(1)}px) scale(${OM.lerp(0.92, 1.0, sp).toFixed(3)})`;
        } else {
          el.style.opacity = "0";
        }
      });
      const subK = OM.wordRise(t, b(23), { dist: 16 });
      elPillarsSub.style.opacity = subK.op.toFixed(3);
      return;
    }

    // Bar 7 (17.14 -> 20.00s): "Clear numbers." -> "Zero blind spots."
    if (t >= b(24) && t < b(28)) {
      elHeroLayer.style.display = "flex";
      const exit = RAMP_WHIP(OM.seg(t, b(27.6), b(28)));
      elHeroLayer.style.opacity = String(1 - exit);
      const bass = sampleEnergy(t, "bass");
      elHeroType.style.transform = `scale(${(1 + bass * 0.045).toFixed(3)})`;
      const r1 = OM.wordRise(t, b(24), { dist: 28, s0: 0.90 });
      const r2 = OM.wordRise(t, b(26), { dist: 28, s0: 0.90 });
      elHeroType.innerHTML =
        `<span class="ht-line light" style="opacity:${r1.op.toFixed(3)}; transform:translateY(${r1.y.toFixed(1)}px)">Clear numbers.</span>` +
        `<span class="ht-line ht-sub gold" style="opacity:${r2.op.toFixed(3)}; transform:translateY(${r2.y.toFixed(1)}px)">Zero blind spots.</span>`;
      return;
    }

    // Bar 8 (20.00 -> 22.86s): Pre-drop "Meet" -> Squircle spin & suck-in straight into 1:20 DROP!
    if (t >= b(28) && t < DROP + 0.08) {
      if (t < b(29.8)) {
        elHeroLayer.style.display = "flex";
        const exit = RAMP_WHIP(OM.seg(t, b(29.3), b(29.8)));
        elHeroLayer.style.opacity = String(1 - exit);
        elHeroType.style.transform = `scale(${OM.lerp(1.0, 1.35, exit).toFixed(3)})`;
        const r1 = OM.wordRise(t, b(28), { dist: 24, s0: 0.90 });
        elHeroType.innerHTML = `<span class="ht-line mint" style="opacity:${r1.op.toFixed(3)}">Meet</span>`;
      }
      if (t >= b(29.5)) {
        elMorph.style.display = "flex";
        const kIn = OM.spring(t - b(29.5), 0.66, 20);
        const kSpin = RAMP_WHIP(OM.seg(t, b(30.2), DROP));
        const bass = sampleEnergy(t, "bass");
        const sc = OM.lerp(0.35, 1.0, kIn) * (1 + bass * 0.10);
        elMorph.style.transform = `rotate(${OM.lerp(-90, 0, kSpin).toFixed(1)}deg) scale(${sc.toFixed(3)})`;
        elMorphStar.style.transform = `rotate(${(kSpin * 360).toFixed(1)}deg)`;
      }
    }
  }

  // 1:20 DROP BRAND REVEAL + 3 KPI CARDS LANDING 1:1 + 45.0s FINAL BOOM DOT-MATRIX COLLAPSE!
  function renderBrandAndFan(t) {
    // 3 KPI cards bursting from 1:20 brand reveal and landing 1:1 into real 01-home.png KPI slots
    if (t >= b(34) && t <= b(36) + 0.18) {
      elFanCards.style.display = "block";
      const kBurst = RAMP_SILK(OM.seg(t, b(34), b(34.7)));
      const kLand = RAMP_GLIDE(OM.seg(t, b(34.55), b(35.65)));
      const kFade = RAMP_GLIDE(OM.seg(t, b(35.55), b(36.05)));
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
    } else {
      elFanCards.style.display = "none";
    }

    // Nexyn 00:44-style geometric dot-matrix sweep into Final Boom (44.62 -> 45.12s)
    ctxDot.clearRect(0, 0, W, H);
    if (t >= BOOM - 0.36 && t <= BOOM + 0.14) {
      const kp = RAMP_WHIP(OM.seg(t, BOOM - 0.36, BOOM + 0.04));
      const fade = 1 - OM.seg(t, BOOM + 0.02, BOOM + 0.14);
      ctxDot.save();
      ctxDot.globalAlpha = fade;
      const step = 48;
      for (let x = 24; x < W; x += step) {
        for (let y = 24; y < H; y += step) {
          const dist = Math.hypot(x - W / 2, y - H / 2) / 1100;
          const local = OM.clamp((kp * 1.45 - dist * 0.65) * 1.8);
          if (local > 0.02) {
            ctxDot.fillStyle = (x + y) % 96 === 0 ? "#B9EFE6" : "#0D5C54";
            ctxDot.beginPath();
            ctxDot.arc(x, y, local * 28, 0, Math.PI * 2);
            ctxDot.fill();
          }
        }
      }
      ctxDot.restore();
    }

    const inDrop = t >= DROP - 0.14 && t < b(34.60);
    const inFinale = t >= BOOM - 0.04;
    if (!inDrop && !inFinale) {
      elTeal.style.display = "none";
      elTeal.style.clipPath = "none";
      return;
    }

    elTeal.style.display = "flex";
    if (inDrop) {
      const wipeIn = RAMP_WHIP(OM.seg(t, DROP - 0.14, DROP + 0.02));
      const wipeOut = RAMP_WHIP(OM.seg(t, b(34), b(34.55)));
      if (wipeOut > 0.001) {
        const yCut = (1 - wipeOut) * 100;
        elTeal.style.clipPath = `polygon(0 0, 100% 0, 100% ${yCut.toFixed(2)}%, 0 ${Math.max(0, yCut - 14).toFixed(2)}%)`;
      } else if (wipeIn < 0.999) {
        const xCut = wipeIn * 124;
        elTeal.style.clipPath = `polygon(0 0, ${Math.min(100, xCut).toFixed(2)}% 0, ${Math.max(0, xCut - 24).toFixed(2)}% 100%, 0 100%)`;
      } else {
        elTeal.style.clipPath = "none";
      }
      BRAND.animateLogo(elTealMark, Math.max(0.10, t - (DROP - 0.08)));
      const wk = RAMP_SILK(OM.seg(t, DROP, DROP + 0.34));
      elTealWord.style.opacity = String(wk);
      elTealWord.style.transform = `translateY(${OM.lerp(96, 0, wk).toFixed(1)}px)`;
      elTealTag.textContent = "Civic financial radar.";
      elTealTag.style.opacity = String(OM.wordRise(t, DROP + 0.32).op);
      elTealCredit.style.display = "none";
    } else {
      elTeal.style.clipPath = "none";
      BRAND.animateLogo(elTealMark, Math.max(0.10, t - (BOOM - 0.06)));
      const wk = RAMP_SILK(OM.seg(t, BOOM + 0.04, BOOM + 0.42));
      elTealWord.style.opacity = String(wk);
      elTealWord.style.transform = `translateY(${OM.lerp(96, 0, wk).toFixed(1)}px)`;
      elTealTag.textContent = "Clear numbers for every barangay hall.";
      elTealTag.style.opacity = String(OM.wordRise(t, BOOM + 0.42).op);
      elTealCredit.style.display = "inline-block";
      elTealCredit.style.opacity = String(OM.wordRise(t, BOOM + 0.85).op);
    }
  }

  // ACT II REAL APP STAGE (24.29s -> 45.00s, every transition on the exact 84 BPM beat!)
  function renderAppStage(t) {
    let showA = false, srcA = "", srcB = "", bMix = 0, blurPx = 0, scrimOp = 0, ax = 0;
    let showNext = false, nextSrc = "", nx = 1380;
    let spot = null, spotOp = 0;
    const pickSpot = (box, t0, t1) => {
      const o = smoothWindow(t, t0, t1, 0.14, 0.14);
      if (o > 0.01) { spot = box; spotOp = o; }
    };

    // Bar 9-10: Home Radar -> lateral slide into Budget at b(40)
    if (t >= b(34.2) && t < b(40.25)) {
      showA = true;
      srcA = "assets/app/01-home.png";
      elAppFrame.style.opacity = RAMP_SILK(OM.seg(t, b(34.2), b(34.8))).toFixed(3);
      pickSpot(BOX.homeUrgent, b(36), b(37.9));
      pickSpot(BOX.homeDisaster, b(38), b(38.95));
      pickSpot(BOX.homeHigh, b(39), b(39.85));
      if (t >= b(39.80)) {
        const sk = RAMP_WHIP(OM.seg(t, b(39.80), b(40.25)));
        ax = -sk * 1360; showNext = true; nextSrc = "assets/app/02-vouchers-full.png"; nx = (1 - sk) * 1360;
      }
    }
    // Bar 11-12: Budget -> Edit click -> Slider -> Flagged row -> lateral slide into Intake at b(46)
    else if (t >= b(40.25) && t < b(46.25)) {
      showA = true;
      elAppFrame.style.opacity = "1";
      if (t < b(44) - 0.06) {
        srcA = "assets/app/02-vouchers-full.png";
        const bp = RAMP_SILK(OM.seg(t, b(40.85), b(41.15)));
        blurPx = bp * 8; scrimOp = bp * 0.32;
        pickSpot(BOX.editLaptop, b(40.25), b(40.95));
      } else {
        srcA = "assets/app/03-vouchers-after.png";
        const unb = 1 - RAMP_SILK(OM.seg(t, b(44) - 0.06, b(44.28)));
        blurPx = unb * 7; scrimOp = unb * 0.24;
        pickSpot(BOX.laptopRow, b(44.15), b(45.75));
      }
      if (t >= b(45.80)) {
        const sk = RAMP_WHIP(OM.seg(t, b(45.80), b(46.25)));
        ax = -sk * 1360; showNext = true; nextSrc = "assets/app/04-intake-empty.png"; nx = (1 - sk) * 1360;
      }
    }
    // Bar 12-13: Intake -> Drop click -> Court Notice 4-snap REDACTED -> Real Mint Preview -> lateral slide into Ledger at b(52)
    else if (t >= b(46.25) && t < b(52.25)) {
      showA = true;
      elAppFrame.style.opacity = "1";
      if (t < b(50) - 0.05) {
        srcA = "assets/app/04-intake-empty.png";
        const bp = RAMP_SILK(OM.seg(t, b(47) - 0.04, b(47.24)));
        blurPx = bp * 7.5; scrimOp = bp * 0.28;
        pickSpot(BOX.dropZone, b(46.25), b(47));
      } else {
        srcA = "assets/app/05-intake-redacted.png";
        const unb = 1 - RAMP_SILK(OM.seg(t, b(50) - 0.05, b(50.25)));
        blurPx = unb * 5; scrimOp = unb * 0.20;
        pickSpot(BOX.intakeMint, b(50.20), b(51.75));
      }
      if (t >= b(51.80)) {
        const sk = RAMP_WHIP(OM.seg(t, b(51.80), b(52.25)));
        ax = -sk * 1360; showNext = true; nextSrc = "assets/app/06-ledger-intact.png"; nx = (1 - sk) * 1360;
      }
    }
    // Bar 14: Ledger -> Seal Chain -> Tamper -> Check all click -> Real Tampered -> lateral slide into Assistant at b(56)
    else if (t >= b(52.25) && t < b(56.25)) {
      showA = true;
      elAppFrame.style.opacity = "1";
      srcA = "assets/app/06-ledger-intact.png";
      srcB = "assets/app/07-ledger-tampered.png";
      if (t < b(54.70)) {
        const bp = RAMP_SILK(OM.seg(t, b(52.30), b(52.58)));
        blurPx = bp * 8; scrimOp = bp * 0.30;
      } else {
        const unb = 1 - RAMP_SILK(OM.seg(t, b(54.70), b(54.96)));
        blurPx = unb * 6; scrimOp = unb * 0.22;
        if (t < b(55) + 0.03) {
          pickSpot(BOX.checkAll, b(54.78), b(55.06));
        } else {
          bMix = RAMP_SILK(OM.seg(t, b(55) + 0.02, b(55) + 0.20));
          pickSpot(BOX.tamperBanner, b(55.08), b(55.80));
        }
      }
      if (t >= b(55.80)) {
        const sk = RAMP_WHIP(OM.seg(t, b(55.80), b(56.25)));
        ax = -sk * 1360; showNext = true; nextSrc = "assets/app/08-assistant-ask.png"; nx = (1 - sk) * 1360;
      }
    }
    // Bar 15: Assistant -> Trilingual Switch -> lateral slide into Brief at b(60)
    else if (t >= b(56.25) && t < b(60.25)) {
      showA = true;
      elAppFrame.style.opacity = "1";
      srcA = "assets/app/08-assistant-ask.png";
      const bp = RAMP_SILK(OM.seg(t, b(56.30), b(56.58))) * (1 - RAMP_SILK(OM.seg(t, b(59.65), b(59.95))));
      blurPx = bp * 8; scrimOp = bp * 0.30;
      if (t >= b(59.80)) {
        const sk = RAMP_WHIP(OM.seg(t, b(59.80), b(60.25)));
        ax = -sk * 1360;
      }
    }

    if (!showA) { elAppFrame.style.display = "none"; elAppNext.style.display = "none"; return; }
    elAppFrame.style.display = "block";
    elAppFrame.style.transform = ax !== 0 ? `translateX(${ax.toFixed(1)}px)` : "none";
    setImg(elPlateA, srcA);
    if (srcB && bMix > 0.005) { setImg(elPlateB, srcB); elPlateB.style.display = "block"; elPlateB.style.opacity = bMix.toFixed(3); }
    else elPlateB.style.display = "none";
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
      { t0: b(40.25), tClick: b(40.65), tEnd: b(40.92), from: [960, 360], to: POS_EDIT_LAPTOP },
      { t0: b(46.28), tClick: b(46.78), tEnd: b(46.98), from: [650, 480], to: POS_DROP_ZONE },
      { t0: b(54.72), tClick: b(55.00), tEnd: b(55.16), from: [860, 270], to: POS_CHECK_ALL },
    ]);
  }

  function renderPopOuts(t) {
    // Bar 11 Budget Flow
    if (t >= b(40.90) && t < b(44.20)) {
      elBudget.style.display = "flex";
      const enter = OM.spring(t - b(40.90), 0.70, 20);
      const exit = RAMP_WHIP(OM.seg(t, b(43.85), b(44.18)));
      elBudget.style.opacity = String(Math.min(1, enter * 2.4) * (1 - exit));
      elBudget.style.transform = `translateZ(68px) scale(${(OM.lerp(0.84, 0.96, enter) * OM.lerp(1.0, 0.76, exit)).toFixed(3)}) translateY(${(exit * 140).toFixed(1)}px)`;
      const cutK = RAMP_WHIP(OM.seg(t, b(41.2), b(42.8)));
      const cap = Math.round(OM.lerp(80000, 65000, cutK) / 1000) * 1000;
      const pct = (cap - 50000) / 30000;
      elBfCapVal.textContent = `₱${cap.toLocaleString("en-US")}`;
      elBfSliderFill.style.width = `${(pct * 100).toFixed(1)}%`;
      elBfSliderThumb.style.left = `${(pct * 100).toFixed(1)}%`;
      const sigK = RAMP_SILK(OM.seg(t, b(42.6), b(43.0)));
      elBfSigLine.setAttribute("stroke-dashoffset", String((1 - sigK) * 100));
      elBfPulse.setAttribute("cx", String(OM.lerp(4, 136, sigK)));
      elBfPulse.setAttribute("opacity", sigK > 0.02 && sigK < 0.98 ? "1" : "0");
      elBfArrow.setAttribute("stroke", sigK > 0.8 ? "#BA1A1A" : "#BFC9C5");
      elBfSigLabel.textContent = sigK > 0.7 ? "Flagged!" : (sigK > 0.1 ? "Updating…" : "Linked");
      elBfSigLabel.style.color = sigK > 0.7 ? "#BA1A1A" : "#3F4946";
      const overK = RAMP_SILK(OM.seg(t, b(42.95), b(43.25)));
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

    // Bar 13 Court Notice 4-snap REDACTED
    if (t >= b(47) - 0.02 && t < b(50.25)) {
      elCourt.style.display = "block";
      const enter = OM.spring(t - b(47), 0.72, 18);
      const out = RAMP_WHIP(OM.seg(t, b(49.85), b(50.22)));
      elCourt.style.opacity = String(1 - out);
      elCourt.style.transform = `translateZ(64px) translateY(${(OM.lerp(240, 0, enter) - out * 620).toFixed(1)}px) scale(${(OM.lerp(0.68, 0.98, enter) * OM.lerp(1.0, 0.74, out)).toFixed(3)})`;
      const sp = OM.seg(t, b(47.85), b(49.05));
      elScanBeam.style.display = sp > 0 && sp < 1 ? "block" : "none";
      if (sp > 0 && sp < 1) elScanBeam.style.top = `${(sp * 1102).toFixed(1)}px`;
      PAPER_BOXES.court.redactions.forEach((item, i) => {
        const bar = $(`rb-${item.id}`);
        if (!bar) return;
        const ts = b(49) + i * 0.09;
        if (t >= ts) {
          bar.style.display = "flex";
          const k = RAMP_SILK(OM.seg(t, ts, ts + 0.12));
          bar.style.transform = `rotate(-2.2deg) scale(${OM.lerp(1.45, 1.0, k).toFixed(3)})`;
        } else bar.style.display = "none";
      });
      if (t >= b(49) + 0.34) {
        const sk = OM.spring(t - (b(49) + 0.34), 0.60, 22);
        elRedactBadge.style.display = "block";
        elRedactBadge.style.transform = `translateX(-50%) scale(${OM.lerp(1.38, 1.0, sk).toFixed(3)})`;
      } else elRedactBadge.style.display = "none";
    } else elCourt.style.display = "none";

    // Bar 14 Digital Seal Chain
    if (t >= b(52.32) && t < b(54.96)) {
      elSeal.style.display = "flex";
      const enter = OM.spring(t - b(52.32), 0.72, 20);
      const exit = RAMP_WHIP(OM.seg(t, b(54.62), b(54.94)));
      elSeal.style.opacity = String(Math.min(1, enter * 2.4) * (1 - exit));
      elSeal.style.transform = `translateZ(68px) scale(${(OM.lerp(0.84, 0.96, enter) * OM.lerp(1.0, 0.76, exit)).toFixed(3)}) translateY(${(-exit * 64).toFixed(1)}px)`;
      const brk = t >= b(54);
      elScV2.textContent = brk ? "₱205,945" : "₱255,945";
      elScV2.style.color = brk ? "#BA1A1A" : "#171D1B";
      elScH2.textContent = brk ? "#ff3a…00d8" : "#91bc…84e0";
      elScH2.style.color = brk ? "#BA1A1A" : "#0D5C54";
      elScBar1.style.background = brk ? "#BA1A1A" : "#0D5C54";
      elScBar2.style.background = brk ? "#BA1A1A" : "#0D5C54";
      elScDot1.textContent = brk ? "✕" : "✓"; elScDot1.style.background = brk ? "#BA1A1A" : "#0D5C54";
      elScDot2.textContent = brk ? "✕" : "✓"; elScDot2.style.background = brk ? "#BA1A1A" : "#0D5C54";
      elScC2.style.background = brk ? "#FFF1F0" : "#F1F3EE";
      elScC2.style.borderColor = brk ? "#BA1A1A" : "#8DD4CA";
      elScP2.textContent = brk ? "! Modified" : "Intact";
      elScP2.style.background = brk ? "#FFDAD6" : "#B9EFE6"; elScP2.style.color = brk ? "#BA1A1A" : "#00201C";
      elScAlert.style.background = brk ? "#FFDAD6" : "#EDF8F6"; elScAlert.style.borderColor = brk ? "#BA1A1A" : "#8DD4CA";
      elScAlert.style.color = brk ? "#BA1A1A" : "#0D5C54";
      elScAlertText.textContent = brk ? "Modified outside app: Quarterly report seal broken." : "All 3 linked records match their saved fingerprint.";
    } else elSeal.style.display = "none";

    // Bar 15 Trilingual AI Chat (switches ON EVERY BEAT: b(57) EN -> b(58) CEB -> b(59) TL + Flag!)
    if (t >= b(56.32) && t < b(60.0)) {
      elAi.style.display = "flex";
      const enter = OM.spring(t - b(56.32), 0.72, 20);
      const exit = RAMP_WHIP(OM.seg(t, b(59.65), b(59.98)));
      elAi.style.opacity = String(Math.min(1, enter * 2.4) * (1 - exit));
      elAi.style.transform = `translateZ(68px) scale(${(OM.lerp(0.84, 0.96, enter) * OM.lerp(1.0, 0.78, exit)).toFixed(3)})`;
      const p1 = RAMP_WHIP(OM.seg(t, b(57.85), b(58.18)));
      const p2 = RAMP_WHIP(OM.seg(t, b(58.85), b(59.18)));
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
      if (t >= b(59)) {
        const fk = OM.spring(t - b(59), 0.64, 22);
        elAiFlag.style.display = "flex";
        elAiFlag.style.transform = `translateY(${OM.lerp(24, 0, fk).toFixed(1)}px) scale(${OM.lerp(0.92, 1.0, fk).toFixed(3)})`;
      } else elAiFlag.style.display = "none";
    } else elAi.style.display = "none";

    // Bar 16 1-Page A4 Brief + Mobile Phone
    if (t >= b(59.80) && t < BOOM + 0.06) {
      elBrief.style.display = "block";
      const sk = RAMP_WHIP(OM.seg(t, b(59.80), b(60.25)));
      elBrief.style.transform = sk < 0.999 ? `translateX(${((1 - sk) * 1360).toFixed(1)}px)` : "none";
      ctxBriefFx.clearRect(0, 0, 1280, 1320);
      const wk = RAMP_WHIP(OM.seg(t, b(61.55), b(61.98)));
      elBriefCeb.style.clipPath = `inset(0 0 ${((1 - wk) * 100).toFixed(2)}% 0)`;
      drawMarker(ctxBriefFx, { x: 382, y: 470, w: 360, h: 32 }, t, b(60.15), b(60.9), "#0D5C54", 0.25);
      drawMarker(ctxBriefFx, { x: 382, y: 648, w: 390, h: 32 }, t, b(60.60), b(61.3), "#D99B26", 0.30);
      drawMarker(ctxBriefFx, { x: 382, y: 844, w: 380, h: 32 }, t, b(61.00), b(61.5), "#0D5C54", 0.25);
      renderPageCursor(elBriefCursor, elBriefRipple, t, [
        { t0: b(61.25), tClick: b(61.55), tEnd: b(61.78), from: [980, 220], to: POS_BRIEF_BISAYA },
      ]);
      if (t >= b(61.95)) {
        elPhone.style.display = "block";
        const mp = OM.spring(t - b(61.95), 0.72, 18);
        elPhone.style.transform = `translateX(${OM.lerp(280, 0, mp).toFixed(1)}px) translateZ(36px) scale(${OM.lerp(0.92, 1.0, mp).toFixed(3)})`;
        const pk = RAMP_GLIDE(OM.seg(t, b(62.40), b(62.80)));
        elPhoneB.style.clipPath = `inset(0 0 ${((1 - pk) * 100).toFixed(2)}% 0)`;
      } else elPhone.style.display = "none";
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
      elImpactRing.style.opacity = String((1 - rk) * 0.78);
      elImpactRing.style.transform = `scale(${(0.45 + rk * 3.3).toFixed(3)})`;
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
    if (t0 < 0.6 || (t0 >= DROP - 0.2 && t0 <= DROP + 0.15) || (t0 >= BOOM - 0.4 && t0 <= BOOM + 0.15)) m = Math.max(m, 68);
    return Number.isFinite(m) ? m : 0;
  };

  window.VIDEO_CUES = () => CUES;

  async function init() {
    elHeroStar.innerHTML = BRAND.starSvg(56, "#D99B26");
    elMorphStar.innerHTML = BRAND.starSvg(78, "#F5C156");
    elTealMark.innerHTML = BRAND.logoMarkSvg(220, "bf-hero");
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
    BAR = BEAT * 4;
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
      preloadImg("assets/app/06-ledger-intact.png"),
      preloadImg("assets/app/07-ledger-tampered.png"),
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
