(function () {
  "use strict";

  const OM = window.OM;
  const BRAND = window.BF_BRAND;

  const W = 1920;
  const H = 1080;

  // Smooth After Effects-style speed-ramp curves
  const RAMP_WHIP = OM.bezier(0.83, 0, 0.17, 1);
  const RAMP_SILK = OM.bezier(0.22, 1, 0.36, 1);
  const RAMP_GLIDE = OM.bezier(0.65, 0, 0.35, 1);

  // Exact verified pixel centers on the z=0 1280x800 page plane (ZERO parallax error!)
  const POS_NAV_BUDGET = [127.5, 226];
  const POS_NAV_INTAKE = [127.5, 278];
  const POS_NAV_RECORDS = [127.5, 330];
  const POS_NAV_ASSISTANT = [127.5, 382];
  const POS_NAV_BRIEF = [127.5, 434];
  const POS_EDIT_LAPTOP = [1149.8, 291.8];
  const POS_DROP_ZONE = [482, 418];
  const POS_CHECK_ALL = [1041.2, 200.8];
  const POS_BRIEF_BISAYA = [1118.4, 120];

  // Exact 1-pixel measured highlight boxes from assets/app/*.png
  const BOX = {
    homeUrgent: { x: 307, y: 486, w: 588, h: 188, color: "#BA1A1A" },
    homeDisaster: { x: 938, y: 696, w: 304, h: 102, color: "#D99B26" },
    homeHigh: { x: 307, y: 688, w: 588, h: 110, color: "#D99B26" },
    navBudget: { x: 12, y: 202, w: 231, h: 48, color: "#0D5C54" },
    navIntake: { x: 12, y: 254, w: 231, h: 48, color: "#0D5C54" },
    navRecords: { x: 12, y: 306, w: 231, h: 48, color: "#0D5C54" },
    navAssistant: { x: 12, y: 358, w: 231, h: 48, color: "#0D5C54" },
    navBrief: { x: 12, y: 410, w: 231, h: 48, color: "#0D5C54" },
    editLaptop: { x: 1074, y: 273, w: 152, h: 38, color: "#0D5C54" },
    laptopRow: { x: 288, y: 636, w: 952, h: 113, color: "#BA1A1A" },
    dropZone: { x: 285, y: 295, w: 394, h: 247, color: "#0D5C54" },
    intakeMint: { x: 782, y: 150, w: 456, h: 194, color: "#0D5C54" },
    checkAll: { x: 988, y: 178, w: 106, h: 46, color: "#0D5C54" },
    tamperBanner: { x: 287, y: 154, w: 954, h: 94, color: "#BA1A1A" },
    assistantFlag: { x: 379, y: 379, w: 399, h: 99, color: "#BA1A1A" },
  };

  let LINES = [];
  let WORDS = [];
  let TARGETS = null;
  let PAPER_BOXES = null;
  let DUR = 92.66;
  let T = {};
  let CUES = [];
  let CAM3D = [];
  let IMPACTS = [];

  const $ = (id) => document.getElementById(id);
  const elLattice = $("lattice-canvas");
  const ctxLat = elLattice.getContext("2d");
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
  const elScC2 = $("sc-c2");
  const elScP2 = $("sc-p2");
  const elScV2 = $("sc-v2");
  const elScH2 = $("sc-h2");
  const elScBar1 = $("sc-bar-1"), elScDot1 = $("sc-dot-1");
  const elScBar2 = $("sc-bar-2"), elScDot2 = $("sc-dot-2");
  const elScAlert = $("sc-alert-bar");
  const elScAlertText = $("sc-alert-text");

  const elAi = $("ai-chat-stage");
  const elAiPill = $("ai-lang-pill");
  const elAlEn = $("al-en"), elAlCeb = $("al-ceb"), elAlTl = $("al-tl");
  const elAiUser = $("ai-user-bubble");
  const elAiBadge = $("ai-bot-badge");
  const elAiText = $("ai-bot-text");
  const elAiFlag = $("ai-flag-card");
  const elAfTitle = $("af-title");
  const elAfDesc = $("af-desc");

  const elBrief = $("brief-stage");
  const elBriefCeb = $("brief-ceb");
  const elBriefFx = $("brief-fx");
  const ctxBriefFx = elBriefFx.getContext("2d");
  const elBriefCursor = $("brief-cursor");
  const elBriefRipple = $("brief-ripple");
  const elPhone = $("phone-frame");
  const elPhoneB = $("phone-b");

  const elSplitLayer = $("split-type-layer");
  const elSplitHead = $("split-headline");
  const elTypeLayer = $("type-layer");
  const elTypeStar = $("type-star");
  const elTypeHead = $("type-headline");
  const elImpact = $("impact-flash");
  const elImpactRing = $("impact-ring");

  const srcCache = new WeakMap();
  function setImg(el, src) {
    if (srcCache.get(el) !== src) {
      el.src = src;
      srcCache.set(el, src);
    }
  }

  function preloadImg(src) {
    return new Promise((res) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => res(im);
      im.src = src;
    });
  }

  function wordAt(regex, afterT = 0, fallback = afterT + 0.5) {
    for (const w of WORDS) {
      if (w.s >= afterT - 0.12 && regex.test(w.w)) return w.s;
    }
    return fallback;
  }

  function lerpColor(hexA, hexB, k) {
    const t = OM.clamp(k);
    const pa = (h, i) => parseInt(h.slice(i, i + 2), 16);
    return `rgb(${Math.round(OM.lerp(pa(hexA, 1), pa(hexB, 1), t))}, ${Math.round(OM.lerp(pa(hexA, 3), pa(hexB, 3), t))}, ${Math.round(OM.lerp(pa(hexA, 5), pa(hexB, 5), t))})`;
  }

  function findCurveTime(t0, t1, targetK, curveFn) {
    let lo = 0, hi = 1;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) * 0.5;
      if (curveFn(mid) < targetK) lo = mid;
      else hi = mid;
    }
    return t0 + ((lo + hi) * 0.5) * (t1 - t0);
  }

  function smoothWindow(t, t0, t1, fadeIn = 0.22, fadeOut = 0.22) {
    if (t < t0 || t > t1) return 0;
    const a = OM.seg(t, t0, t0 + fadeIn);
    const b = 1 - OM.seg(t, t1 - fadeOut, t1);
    return Math.min(a, b);
  }

  function evalCam3D(t) {
    if (!CAM3D.length) return { fx: 640, fy: 400, zoom: 1, rx: 0, ry: 0, rz: 0, ox: 0, oy: 0 };
    if (t <= CAM3D[0].t) return { ...CAM3D[0] };
    const last = CAM3D[CAM3D.length - 1];
    if (t >= last.t) return { ...last };
    let i = 0;
    while (CAM3D[i + 1].t < t) i++;
    const a = CAM3D[i], b = CAM3D[i + 1];
    const k = (b.curve || RAMP_GLIDE)(OM.seg(t, a.t, b.t));
    return {
      fx: OM.lerp(a.fx, b.fx, k),
      fy: OM.lerp(a.fy, b.fy, k),
      zoom: Math.exp(OM.lerp(Math.log(Math.max(0.2, a.zoom)), Math.log(Math.max(0.2, b.zoom)), k)),
      rx: OM.lerp(a.rx ?? 0, b.rx ?? 0, k),
      ry: OM.lerp(a.ry ?? 0, b.ry ?? 0, k),
      rz: OM.lerp(a.rz ?? 0, b.rz ?? 0, k),
      ox: OM.lerp(a.ox ?? 0, b.ox ?? 0, k),
      oy: OM.lerp(a.oy ?? 0, b.oy ?? 0, k),
    };
  }

  function impactShake(t) {
    let sx = 0, sy = 0;
    for (const imp of IMPACTS) {
      const dt = t - imp.t;
      if (dt >= 0 && dt <= 0.24) {
        const amp = (imp.amp || 7) * Math.exp(-17 * dt);
        sx += Math.sin(dt * 110) * amp;
        sy += Math.cos(dt * 135) * amp * 0.7;
      }
    }
    return { sx, sy };
  }

  function applyCam3D(c, t) {
    const sh = impactShake(t);
    const tx = (640 - c.fx) * c.zoom + c.ox + sh.sx;
    const ty = (400 - c.fy) * c.zoom + c.oy + sh.sy;
    elCam3D.style.transform =
      `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0px) ` +
      `rotateZ(${c.rz.toFixed(3)}deg) rotateX(${c.rx.toFixed(3)}deg) rotateY(${c.ry.toFixed(3)}deg) ` +
      `scale(${c.zoom.toFixed(4)})`;
    ctxLat.clearRect(0, 0, W, H);
    const sp = 56;
    const ox = (-(c.fx - 640) * 0.22) % sp;
    const oy = (-(c.fy - 400) * 0.22) % sp;
    ctxLat.fillStyle = "rgba(23, 29, 27, 0.065)";
    for (let x = ox - sp; x < W + sp; x += sp) {
      for (let y = oy - sp; y < H + sp; y += sp) {
        ctxLat.beginPath();
        ctxLat.arc(x, y, 1.4, 0, Math.PI * 2);
        ctxLat.fill();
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

  function drawMarker(ctx, rect, t, t0, t1, color, alpha = 0.24) {
    if (t < t0 || t > t1 + 0.35) return;
    const k = RAMP_SILK(OM.seg(t, t0, t0 + 0.34));
    const fade = 1 - OM.seg(t, t1, t1 + 0.34);
    ctx.save();
    ctx.globalAlpha = alpha * fade;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w * k, rect.h, 8);
    ctx.fill();
    ctx.restore();
  }

  function buildTimeline() {
    const byId = Object.fromEntries(LINES.map((l) => [l.id, l]));
    const L = (id) => byId[id] || { start: 0, end: 4 };
    const v1 = L("v1"), v2 = L("v2"), v3 = L("v3"), v4 = L("v4"), v5 = L("v5");
    const v6 = L("v6"), v7 = L("v7"), v8 = L("v8"), v9 = L("v9"), v10 = L("v10");

    T = {
      // v1: Calm, human opening (0.50 -> 12.58)
      v1Start: 0.0,
      wLogbooks: wordAt(/logbooks|spreadsheets/i, v1.start, 4.4),
      wFormula: wordAt(/formula|mistake/i, v1.start + 4.0, 7.6),
      wAudit: wordAt(/audit|nightmare/i, v1.start + 6.0, 10.6),

      // v2 -> v3: Emotional question -> squircle morph -> diagonal brand wipe (13.25 -> 19.02)
      v2Start: v2.start,
      wCatch: wordAt(/catch|every/i, v2.start, 14.1),
      wSigned: wordAt(/check|signed/i, v2.start + 1.5, 15.6),
      v3WipeStart: v3.start - 0.38,
      v3Drop: v3.start,
      wBF: wordAt(/foresight|barang|bering/i, v3.start, 17.8),

      // v4: 3 cards fly from logo & LAND 1:1 into real 01-home.png KPI cards -> smooth macro sweeps (19.75 -> 29.38)
      v4Start: v4.start - 0.35,
      v4LandEnd: v4.start + 1.15,
      wOverBudget: wordAt(/over-?budget|requests/i, v4.start + 1.5, 23.2),
      wExpiring: wordAt(/expiring|disaster/i, v4.start + 3.0, 25.0),
      wMisprints: wordAt(/spreadsheet|misprints/i, v4.start + 4.5, 26.8),

      // v4 -> v5: Smooth OneTake sidebar click Budget -> lateral slide into 02-vouchers-full!
      v5NavStart: v4.end + 0.02,
      v5NavClick: v5.start - 0.36,
      v5PageIn: v5.start - 0.24,
      v5PageDone: v5.start + 0.26,
      v5ClickEdit: v5.start + 1.65,
      v5PopIn: v5.start + 1.90,
      v5SliderStart: v5.start + 2.25,
      v5SliderEnd: v5.start + 4.85,
      wShortfall: wordAt(/shortfall|instantly/i, v5.start + 4.0, 37.2),
      v5ReturnSite: v5.start + 8.10,

      // v5 -> v6: Smooth OneTake sidebar click Add paper -> lateral slide into 04-intake-empty! (ZERO 0.2s flash!)
      v6NavStart: v5.end + 0.02,
      v6NavClick: v6.start - 0.36,
      v6PageIn: v6.start - 0.24,
      v6PageDone: v6.start + 0.26,
      v6ClickDrop: v6.start + 1.18,
      wSnap: v6.start + 1.32,
      wReads: wordAt(/reads/i, v6.start + 1.2, 44.6),
      wHides: wordAt(/hides|private/i, v6.start + 2.5, 46.2),
      wClean: wordAt(/keeps|clean/i, v6.start + 5.0, 49.0),

      // v6 -> v7: Smooth OneTake sidebar click Records -> lateral slide into 06-ledger-intact!
      v7NavStart: v6.end + 0.05,
      v7NavClick: v7.start - 0.38,
      v7PageIn: v7.start - 0.26,
      v7PageDone: v7.start + 0.26,
      v7PopIn: v7.start + 1.65,
      wChange: wordAt(/changes|peso/i, v7.start + 2.0, 56.4),
      v7ReturnSite: v7.start + 5.55,
      wClickSeal: wordAt(/click|catches/i, v7.start + 5.0, 58.6),

      // v7 -> v8: Smooth OneTake sidebar click Assistant -> lateral slide into 08-assistant-ask! (ZERO 0.2s flash!)
      v8NavStart: v7.end + 0.05,
      v8NavClick: v8.start - 0.38,
      v8PageIn: v8.start - 0.26,
      v8PageDone: v8.start + 0.26,
      v8PopIn: v8.start + 1.65,
      wEn: wordAt(/english/i, v8.start + 1.5, 65.2),
      wCeb: wordAt(/bisia|bisaya/i, v8.start + 2.0, 66.2),
      wTl: wordAt(/tagalog/i, v8.start + 2.5, 67.2),
      wExact: wordAt(/exact|numbers|seconds/i, v8.start + 4.5, 68.4),
      v8PopOut: v8.end - 0.42,

      // v8 -> v9: Smooth OneTake sidebar click Brief -> lateral slide into 09-brief-english-full! (ZERO 0.2s flash!)
      v9NavStart: v8.end + 0.05,
      v9NavClick: v9.start - 0.38,
      v9PageIn: v9.start - 0.26,
      v9PageDone: v9.start + 0.28,
      wHappening: wordAt(/happening/i, v9.start + 2.0, 75.2),
      wNext: wordAt(/next/i, v9.start + 3.5, 76.6),
      wNow: wordAt(/\bnow\b|\bdo\b/i, v9.start + 4.5, 78.0),
      wSwitch: wordAt(/switch/i, v9.start + 6.0, 79.4),
      wPhone: wordAt(/phone/i, v9.start + 7.5, 81.8),

      // v10: Diagonal teal brand wipe (ZERO blank teal!)
      v10WipeStart: v10.start - 0.42,
      v10Drop: v10.start,
      wClear: wordAt(/clear/i, v10.start, 85.4),
      end: DUR,
    };

    // Crisp, motivated Impact Frames (flash + shock ring + damped camera micro-shake)
    IMPACTS = [
      { t: T.wAudit, color: "#BA1A1A", alpha: 0.22, amp: 6, ring: true },
      { t: T.v3Drop, color: "#B9EFE6", alpha: 0.24, amp: 5, ring: true },
      { t: T.wShortfall, color: "#BA1A1A", alpha: 0.26, amp: 8, ring: true },
      { t: T.wSnap, color: "#FFFFFF", alpha: 0.50, amp: 4, ring: false },
      { t: T.wHides + 0.44, color: "#BA1A1A", alpha: 0.28, amp: 7, ring: true },
      { t: T.wChange, color: "#BA1A1A", alpha: 0.25, amp: 7, ring: true },
      { t: T.wClickSeal + 0.04, color: "#BA1A1A", alpha: 0.20, amp: 5, ring: false },
      { t: T.wExact, color: "#BA1A1A", alpha: 0.20, amp: 5, ring: true },
    ];

    // UNHURRIED, EMOTIONAL, CONSISTENT ONETAKE CAMERA RIG (ZERO erratic snaps!)
    CAM3D = [
      // v1: Macro paper glide on right 2/3 while Rule-of-Thirds typography tells the human story on left 1/3
      { t: 0.0, fx: 640, fy: 440, zoom: 1.0, rx: 6, ry: 11, rz: 1.8 },
      { t: T.wLogbooks, fx: 650, fy: 450, zoom: 1.28, rx: 6, ry: 11, rz: 1.9, curve: RAMP_GLIDE },
      { t: T.wFormula, fx: 690, fy: 545, zoom: 1.58, rx: 5, ry: 9, rz: 1.5, curve: RAMP_GLIDE },
      { t: T.wAudit + 0.20, fx: 725, fy: 625, zoom: 2.08, rx: 4, ry: 7, rz: 1.2, curve: RAMP_SILK },
      { t: T.v2Start, fx: 725, fy: 625, zoom: 2.12, rx: 4, ry: 7, rz: 1.2 },
      // v2 -> v3: Smooth pull to center as squircle morphs into logo
      { t: T.v3WipeStart, fx: 640, fy: 400, zoom: 1.0, rx: 0, ry: 0, rz: 0, curve: RAMP_GLIDE },

      // v4: Calm establishing Home view (3 cards land 1:1!) -> smooth unhurried macro glides over exact measured cards
      { t: T.v4Start, fx: 640, fy: 400, zoom: 1.08, rx: 4, ry: -8, rz: -1.3 },
      { t: T.v4LandEnd + 0.80, fx: 640, fy: 365, zoom: 1.18, rx: 4, ry: -8, rz: -1.2, curve: RAMP_GLIDE },
      { t: T.wOverBudget + 0.25, fx: 600, fy: 575, zoom: 1.98, rx: 3, ry: -6, rz: -0.9, curve: RAMP_SILK },
      { t: T.wExpiring + 0.25, fx: 1055, fy: 735, zoom: 2.05, rx: 3, ry: -7, rz: -1.0, curve: RAMP_GLIDE },
      { t: T.wMisprints + 0.25, fx: 600, fy: 740, zoom: 1.98, rx: 3, ry: -6, rz: -0.8, curve: RAMP_GLIDE },

      // v4 -> v5: Calm sidebar pan -> Budget click -> lateral slide -> Edit laptop budget macro click -> centered slider -> macro laptop row!
      { t: T.v5NavStart + 0.25, fx: 190, fy: 226, zoom: 2.25, rx: 2, ry: -4, rz: -0.4, curve: RAMP_GLIDE },
      { t: T.v5NavClick + 0.10, fx: 190, fy: 226, zoom: 2.28, rx: 2, ry: -4, rz: -0.4 },
      { t: T.v5PageDone + 0.15, fx: 640, fy: 360, zoom: 1.14, rx: 4, ry: 9, rz: 1.4, curve: RAMP_GLIDE },
      { t: T.v5ClickEdit - 0.15, fx: 1065, fy: 292, zoom: 2.40, rx: 2, ry: 5, rz: 0.7, curve: RAMP_SILK },
      { t: T.v5ClickEdit + 0.15, fx: 1065, fy: 292, zoom: 2.42, rx: 2, ry: 5, rz: 0.7 },
      { t: T.v5PopIn + 0.35, fx: 640, fy: 400, zoom: 1.14, rx: 2, ry: 5, rz: 0.7, curve: RAMP_GLIDE },
      { t: T.wShortfall + 0.20, fx: 645, fy: 400, zoom: 1.18, rx: 2, ry: 6, rz: 0.8, curve: RAMP_SILK },
      { t: T.v5ReturnSite + 0.45, fx: 755, fy: 690, zoom: 1.92, rx: 3, ry: 6, rz: 0.8, curve: RAMP_GLIDE },
      { t: T.v6NavStart - 0.10, fx: 765, fy: 690, zoom: 1.96, rx: 3, ry: 6, rz: 0.8, curve: RAMP_GLIDE },

      // v5 -> v6: Calm sidebar pan -> Add paper click -> lateral slide -> macro dropZone click -> paper scan/redact -> macro mint preview!
      { t: T.v6NavStart + 0.25, fx: 190, fy: 278, zoom: 2.25, rx: 2, ry: 4, rz: 0.4, curve: RAMP_GLIDE },
      { t: T.v6NavClick + 0.10, fx: 190, fy: 278, zoom: 2.28, rx: 2, ry: 4, rz: 0.4 },
      { t: T.v6PageDone + 0.15, fx: 530, fy: 418, zoom: 1.65, rx: 3, ry: -5, rz: -0.7, curve: RAMP_GLIDE },
      { t: T.v6ClickDrop, fx: 490, fy: 418, zoom: 2.02, rx: 2, ry: -4, rz: -0.5, curve: RAMP_SILK },
      { t: T.wSnap + 0.35, fx: 640, fy: 310, zoom: 1.44, rx: 2, ry: -2, rz: -0.3, curve: RAMP_GLIDE },
      { t: T.wReads + 0.25, fx: 640, fy: 255, zoom: 1.94, rx: 2, ry: 4, rz: 0.6, curve: RAMP_GLIDE },
      { t: T.wHides + 0.50, fx: 640, fy: 258, zoom: 2.04, rx: 2, ry: 5, rz: 0.7, curve: RAMP_SILK },
      { t: T.wClean + 0.35, fx: 845, fy: 270, zoom: 1.68, rx: 3, ry: -5, rz: -0.7, curve: RAMP_GLIDE },
      { t: T.v7NavStart - 0.10, fx: 855, fy: 270, zoom: 1.72, rx: 3, ry: -5, rz: -0.7, curve: RAMP_GLIDE },

      // v6 -> v7: Calm sidebar pan -> Records click -> lateral slide -> Seal Chain -> tamper -> macro Check all -> real Tampered!
      { t: T.v7NavStart + 0.28, fx: 190, fy: 330, zoom: 2.25, rx: 2, ry: -4, rz: -0.4, curve: RAMP_GLIDE },
      { t: T.v7NavClick + 0.10, fx: 190, fy: 330, zoom: 2.28, rx: 2, ry: -4, rz: -0.4 },
      { t: T.v7PageDone + 0.18, fx: 640, fy: 385, zoom: 1.18, rx: 4, ry: -9, rz: -1.3, curve: RAMP_GLIDE },
      { t: T.v7PopIn + 0.35, fx: 640, fy: 400, zoom: 1.14, rx: 2, ry: -5, rz: -0.7, curve: RAMP_GLIDE },
      { t: T.wChange + 0.20, fx: 640, fy: 402, zoom: 1.18, rx: 2, ry: -6, rz: -0.8, curve: RAMP_SILK },
      { t: T.v7ReturnSite + 0.35, fx: 995, fy: 205, zoom: 2.30, rx: 2, ry: -4, rz: -0.5, curve: RAMP_GLIDE },
      { t: T.wClickSeal + 0.10, fx: 995, fy: 205, zoom: 2.34, rx: 2, ry: -4, rz: -0.5 },
      { t: T.wClickSeal + 0.55, fx: 720, fy: 340, zoom: 1.50, rx: 3, ry: -6, rz: -0.8, curve: RAMP_GLIDE },
      { t: T.v8NavStart - 0.10, fx: 720, fy: 345, zoom: 1.54, rx: 3, ry: -6, rz: -0.8, curve: RAMP_GLIDE },

      // v7 -> v8: Calm sidebar pan -> Assistant click -> lateral slide -> Trilingual Switch -> smooth fade-out before Brief click!
      { t: T.v8NavStart + 0.28, fx: 190, fy: 382, zoom: 2.25, rx: 2, ry: -4, rz: -0.4, curve: RAMP_GLIDE },
      { t: T.v8NavClick + 0.10, fx: 190, fy: 382, zoom: 2.28, rx: 2, ry: -4, rz: -0.4 },
      { t: T.v8PageDone + 0.18, fx: 660, fy: 380, zoom: 1.24, rx: 4, ry: 8, rz: 1.2, curve: RAMP_GLIDE },
      { t: T.v8PopIn + 0.35, fx: 640, fy: 400, zoom: 1.14, rx: 2, ry: 5, rz: 0.7, curve: RAMP_GLIDE },
      { t: T.wTl + 0.20, fx: 642, fy: 398, zoom: 1.16, rx: 2, ry: 6, rz: 0.8, curve: RAMP_GLIDE },
      { t: T.wExact + 0.25, fx: 640, fy: 416, zoom: 1.18, rx: 2, ry: 5, rz: 0.7, curve: RAMP_SILK },

      // v8 -> v9: Calm sidebar pan -> Brief click -> lateral slide into 1-page A4 Brief -> diagonal magazine sweep -> Bisaya click -> Mobile Phone!
      { t: T.v9NavStart + 0.28, fx: 190, fy: 434, zoom: 2.25, rx: 2, ry: 4, rz: 0.4, curve: RAMP_GLIDE },
      { t: T.v9NavClick + 0.10, fx: 190, fy: 434, zoom: 2.28, rx: 2, ry: 4, rz: 0.4 },
      { t: T.v9PageDone + 0.20, fx: 740, fy: 390, zoom: 1.28, rx: 9, ry: -12, rz: -2.4, curve: RAMP_GLIDE },
      { t: T.wHappening + 0.15, fx: 750, fy: 530, zoom: 1.72, rx: 9, ry: -12, rz: -2.4, curve: RAMP_GLIDE },
      { t: T.wNext + 0.15, fx: 755, fy: 735, zoom: 1.76, rx: 8, ry: -11, rz: -2.1, curve: RAMP_GLIDE },
      { t: T.wNow + 0.15, fx: 755, fy: 935, zoom: 1.72, rx: 7, ry: -10, rz: -1.8, curve: RAMP_GLIDE },
      { t: T.wSwitch + 0.08, fx: 1085, fy: 145, zoom: 1.88, rx: 4, ry: -7, rz: -1.0, curve: RAMP_GLIDE },
      { t: T.wPhone + 0.10, fx: 960, fy: 495, zoom: 0.90, rx: 4, ry: 7, rz: 1.3, curve: RAMP_GLIDE },
      { t: T.v10WipeStart, fx: 980, fy: 505, zoom: 0.94, rx: 4, ry: 8, rz: 1.4, curve: RAMP_SILK },
    ];

    // Dense, exact frame-locked la-sfx-skill sound cues!
    CUES = [
      // v1 & v2
      { t: 0.26, type: "whoosh", dur: 0.42 },
      { t: 0.35, type: "pop" },
      { t: 0.65, type: "pop" },
      { t: 0.95, type: "pop" },
      { t: T.wLogbooks - 0.05, type: "paper_slide" },
      { t: T.wFormula, type: "scan", dur: 0.80 },
      { t: T.wAudit, type: "impact_warn" },
      { t: T.wAudit + 0.05, type: "alert" },
      { t: T.v2Start, type: "pop" },
      { t: T.wCatch, type: "swish_pop" },
      // v3 morph drop
      { t: T.v3Drop, type: "riser_hit", lead: 0.65 },
      { t: T.v3Drop, type: "logo_sting" },
      { t: T.v3Drop, type: "drop" },
      // v4 Home Radar landing + smooth card sweeps
      { t: T.v4Start + 0.12, type: "panel_in" },
      { t: T.v4Start + 0.32, type: "pop" },
      { t: T.v4Start + 0.46, type: "pop" },
      { t: T.v4Start + 0.60, type: "pop" },
      { t: T.wOverBudget, type: "alert" },
      { t: T.wExpiring, type: "whoosh", dur: 0.38 },
      { t: T.wMisprints, type: "alert" },
      // v4 -> v5 Budget
      { t: T.v5NavStart, type: "whoosh", dur: 0.38 },
      { t: T.v5NavClick, type: "click" },
      { t: T.v5PageIn, type: "swipe_up" },
      { t: T.v5ClickEdit, type: "click" },
      { t: T.v5PopIn, type: "swish_pop" },
      { t: T.v5SliderEnd + 0.04, type: "signal_swoop" },
      { t: T.wShortfall, type: "impact_warn" },
      { t: T.wShortfall + 0.04, type: "alert" },
      { t: T.v5ReturnSite, type: "panel_in" },
      // v5 -> v6 Add paper
      { t: T.v6NavStart, type: "whoosh", dur: 0.38 },
      { t: T.v6NavClick, type: "click" },
      { t: T.v6PageIn, type: "swipe_up" },
      { t: T.v6ClickDrop, type: "click" },
      { t: T.wSnap, type: "camera_shutter" },
      { t: T.wReads - 0.04, type: "scan", dur: 0.80 },
      { t: T.wHides + 0.00, type: "redact_snap" },
      { t: T.wHides + 0.11, type: "redact_snap" },
      { t: T.wHides + 0.22, type: "redact_snap" },
      { t: T.wHides + 0.33, type: "redact_snap" },
      { t: T.wHides + 0.44, type: "impact_stamp" },
      { t: T.wClean, type: "swipe_up" },
      { t: T.wClean + 0.26, type: "success" },
      // v6 -> v7 Records
      { t: T.v7NavStart, type: "whoosh", dur: 0.38 },
      { t: T.v7NavClick, type: "click" },
      { t: T.v7PageIn, type: "swipe_up" },
      { t: T.v7PopIn, type: "lock_seal" },
      { t: T.wChange, type: "seal_break" },
      { t: T.wChange + 0.04, type: "impact_warn" },
      { t: T.v7ReturnSite, type: "panel_in" },
      { t: T.wClickSeal, type: "click" },
      { t: T.wClickSeal + 0.06, type: "alert" },
      // v7 -> v8 Assistant
      { t: T.v8NavStart, type: "whoosh", dur: 0.38 },
      { t: T.v8NavClick, type: "click" },
      { t: T.v8PageIn, type: "swipe_up" },
      { t: T.v8PopIn, type: "msg_in" },
      { t: T.wEn, type: "tab_click" },
      { t: T.wCeb, type: "tab_click" },
      { t: T.wTl, type: "tab_click" },
      { t: T.wExact, type: "impact_warn" },
      { t: T.wExact + 0.04, type: "alert" },
      // v8 -> v9 Brief
      { t: T.v9NavStart, type: "whoosh", dur: 0.38 },
      { t: T.v9NavClick, type: "click" },
      { t: T.v9PageIn, type: "swipe_up" },
      { t: T.wHappening, type: "marker_tick" },
      { t: T.wNext, type: "marker_tick" },
      { t: T.wNow, type: "marker_tick" },
      { t: T.wSwitch + 0.08, type: "click" },
      { t: T.wSwitch + 0.18, type: "wipe_air" },
      { t: T.wSwitch + 0.34, type: "sparkle" },
      { t: T.wPhone, type: "whoosh", dur: 0.42 },
      { t: T.wPhone + 0.55, type: "toggle_off" },
      // v10 Finale
      { t: T.v10Drop, type: "riser_hit", lead: 0.65 },
      { t: T.v10Drop + 0.04, type: "logo_sting" },
      { t: T.wClear + 0.30, type: "chime" },
    ];

    // Exact 15 mechanical slider ratchet ticks along RAMP_WHIP (₱79,000 -> ₱65,000)
    for (let step = 1; step <= 15; step++) {
      const k = step / 15;
      const ts = findCurveTime(T.v5SliderStart, T.v5SliderEnd, k, RAMP_WHIP);
      CUES.push({ t: Number(ts.toFixed(4)), type: "slider_tick", step });
    }
    CUES.sort((a, b) => a.t - b.t);
  }

  // Zero-parallax cursor with smooth opacity fade-in and fade-out (never pops in/out harshly!)
  function renderPageCursor(elCur, elRip, t, segments) {
    let active = null;
    for (const seg of segments) {
      if (t >= seg.t0 && t <= seg.tEnd) { active = seg; break; }
    }
    if (!active) {
      elCur.style.display = "none";
      elRip.style.display = "none";
      return;
    }
    const op = smoothWindow(t, active.t0, active.tEnd, 0.12, 0.14);
    elCur.style.display = "block";
    elCur.style.opacity = op.toFixed(3);
    const mk = RAMP_SILK(OM.seg(t, active.t0, active.tClick - 0.03));
    const cx = OM.lerp(active.from[0], active.to[0], mk);
    const cy = OM.lerp(active.from[1], active.to[1], mk);
    const dt = t - active.tClick;
    const sc = (dt >= -0.02 && dt <= 0.12) ? 0.84 : 1.0;
    elCur.style.transform = `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px) scale(${sc.toFixed(3)})`;
    if (dt >= 0 && dt <= 0.34) {
      const k = dt / 0.34;
      elRip.style.display = "block";
      elRip.style.left = `${active.to[0].toFixed(1)}px`;
      elRip.style.top = `${active.to[1].toFixed(1)}px`;
      elRip.style.opacity = String((1 - k) * 0.92);
      elRip.style.transform = `scale(${(0.3 + k * 1.45).toFixed(3)})`;
    } else {
      elRip.style.display = "none";
    }
  }

  // Continuous OneTake multi-page stage: EVERY section transition is a real sidebar click + smooth lateral slide!
  function renderAppStage(t) {
    let showA = false;
    let srcA = "";
    let srcB = "";
    let bMix = 0;
    let blurPx = 0;
    let scrimOp = 0;
    let ax = 0;
    let showNext = false;
    let nextSrc = "";
    let nx = 1380;
    let spot = null;
    let spotOp = 0;

    function pickSpot(box, t0, t1) {
      const o = smoothWindow(t, t0, t1, 0.20, 0.20);
      if (o > 0.01) { spot = box; spotOp = o; }
    }

    // 1. v4 Home -> sidebar click Budget -> lateral slide to 02-vouchers-full
    if (t >= T.v4Start + 0.28 && t < T.v5PageDone) {
      showA = true;
      srcA = "assets/app/01-home.png";
      elAppFrame.style.opacity = RAMP_SILK(OM.seg(t, T.v4Start + 0.28, T.v4Start + 0.85)).toFixed(3);
      pickSpot(BOX.homeUrgent, T.wOverBudget - 0.15, T.wExpiring - 0.15);
      pickSpot(BOX.homeDisaster, T.wExpiring - 0.15, T.wMisprints - 0.15);
      pickSpot(BOX.homeHigh, T.wMisprints - 0.15, T.v5NavStart - 0.05);
      pickSpot(BOX.navBudget, T.v5NavStart, T.v5PageIn + 0.08);
      if (t >= T.v5PageIn) {
        const sk = RAMP_GLIDE(OM.seg(t, T.v5PageIn, T.v5PageDone));
        ax = -sk * 1360;
        showNext = true;
        nextSrc = "assets/app/02-vouchers-full.png";
        nx = (1 - sk) * 1360;
      }
    }
    // 2. v5 Budget -> Edit laptop budget -> Pop-out slider -> real 03-vouchers-after -> sidebar click Add paper -> lateral slide to 04-intake-empty!
    else if (t >= T.v5PageDone && t < T.v6PageDone) {
      showA = true;
      elAppFrame.style.opacity = "1";
      if (t < T.v5ReturnSite) {
        srcA = "assets/app/02-vouchers-full.png";
        const bp = RAMP_SILK(OM.seg(t, T.v5PopIn - 0.06, T.v5PopIn + 0.30));
        blurPx = bp * 8;
        scrimOp = bp * 0.32;
        pickSpot(BOX.editLaptop, T.v5ClickEdit - 0.60, T.v5PopIn);
      } else {
        srcA = "assets/app/03-vouchers-after.png";
        const unb = 1 - RAMP_SILK(OM.seg(t, T.v5ReturnSite, T.v5ReturnSite + 0.36));
        blurPx = unb * 7;
        scrimOp = unb * 0.24;
        pickSpot(BOX.laptopRow, T.v5ReturnSite + 0.20, T.v6NavStart - 0.05);
        pickSpot(BOX.navIntake, T.v6NavStart, T.v6PageIn + 0.08);
      }
      if (t >= T.v6PageIn) {
        const sk = RAMP_GLIDE(OM.seg(t, T.v6PageIn, T.v6PageDone));
        ax = -sk * 1360;
        showNext = true;
        nextSrc = "assets/app/04-intake-empty.png";
        nx = (1 - sk) * 1360;
      }
    }
    // 3. v6 Intake -> click Drop zone -> paper scan/redact -> real 05-intake-redacted -> sidebar click Records -> lateral slide to 06-ledger-intact!
    else if (t >= T.v6PageDone && t < T.v7PageDone) {
      showA = true;
      elAppFrame.style.opacity = "1";
      if (t < T.wClean + 0.05) {
        srcA = "assets/app/04-intake-empty.png";
        const bp = RAMP_SILK(OM.seg(t, T.wSnap - 0.04, T.wSnap + 0.28));
        blurPx = bp * 7.5;
        scrimOp = bp * 0.28;
        pickSpot(BOX.dropZone, T.v6PageDone + 0.15, T.wSnap);
      } else {
        srcA = "assets/app/05-intake-redacted.png";
        const unb = 1 - RAMP_SILK(OM.seg(t, T.wClean + 0.05, T.wClean + 0.38));
        blurPx = unb * 6;
        scrimOp = unb * 0.22;
        pickSpot(BOX.intakeMint, T.wClean + 0.25, T.v7NavStart - 0.05);
        pickSpot(BOX.navRecords, T.v7NavStart, T.v7PageIn + 0.08);
      }
      if (t >= T.v7PageIn) {
        const sk = RAMP_GLIDE(OM.seg(t, T.v7PageIn, T.v7PageDone));
        ax = -sk * 1360;
        showNext = true;
        nextSrc = "assets/app/06-ledger-intact.png";
        nx = (1 - sk) * 1360;
      }
    }
    // 4. v7 Records -> Seal Chain -> Check all -> real 07-ledger-tampered -> sidebar click Assistant -> lateral slide to 08-assistant-ask!
    else if (t >= T.v7PageDone && t < T.v8PageDone) {
      showA = true;
      elAppFrame.style.opacity = "1";
      srcA = "assets/app/06-ledger-intact.png";
      srcB = "assets/app/07-ledger-tampered.png";
      if (t < T.v7ReturnSite) {
        const bp = RAMP_SILK(OM.seg(t, T.v7PopIn - 0.06, T.v7PopIn + 0.30));
        blurPx = bp * 8;
        scrimOp = bp * 0.30;
      } else {
        const unb = 1 - RAMP_SILK(OM.seg(t, T.v7ReturnSite, T.v7ReturnSite + 0.32));
        blurPx = unb * 6;
        scrimOp = unb * 0.22;
        if (t < T.wClickSeal + 0.04) {
          pickSpot(BOX.checkAll, T.v7ReturnSite + 0.15, T.wClickSeal + 0.12);
        } else {
          bMix = RAMP_SILK(OM.seg(t, T.wClickSeal + 0.03, T.wClickSeal + 0.26));
          pickSpot(BOX.tamperBanner, T.wClickSeal + 0.12, T.v8NavStart - 0.05);
        }
        pickSpot(BOX.navAssistant, T.v8NavStart, T.v8PageIn + 0.08);
      }
      if (t >= T.v8PageIn) {
        const sk = RAMP_GLIDE(OM.seg(t, T.v8PageIn, T.v8PageDone));
        ax = -sk * 1360;
        showNext = true;
        nextSrc = "assets/app/08-assistant-ask.png";
        nx = (1 - sk) * 1360;
      }
    }
    // 5. v8 Assistant -> Pop-out trilingual chat -> smooth fade-out -> sidebar click Brief -> lateral slide into Brief!
    else if (t >= T.v8PageDone && t < T.v9PageDone) {
      showA = true;
      elAppFrame.style.opacity = "1";
      srcA = "assets/app/08-assistant-ask.png";
      const bpIn = RAMP_SILK(OM.seg(t, T.v8PopIn - 0.06, T.v8PopIn + 0.30));
      const bpOut = RAMP_SILK(OM.seg(t, T.v8PopOut, T.v8PopOut + 0.34));
      const bp = bpIn * (1 - bpOut);
      blurPx = bp * 8;
      scrimOp = bp * 0.30;
      pickSpot(BOX.assistantFlag, T.v8PageDone + 0.15, T.v8PopIn);
      pickSpot(BOX.navBrief, T.v9NavStart, T.v9PageIn + 0.08);
      if (t >= T.v9PageIn) {
        const sk = RAMP_GLIDE(OM.seg(t, T.v9PageIn, T.v9PageDone));
        ax = -sk * 1360;
      }
    }

    if (!showA) {
      elAppFrame.style.display = "none";
      elAppNext.style.display = "none";
      return;
    }
    elAppFrame.style.display = "block";
    elAppFrame.style.transform = ax !== 0 ? `translateX(${ax.toFixed(1)}px)` : "none";
    setImg(elPlateA, srcA);
    if (srcB && bMix > 0.005) {
      setImg(elPlateB, srcB);
      elPlateB.style.display = "block";
      elPlateB.style.opacity = bMix.toFixed(3);
    } else {
      elPlateB.style.display = "none";
    }
    elAppViewport.style.filter = blurPx > 0.1 ? `blur(${blurPx.toFixed(2)}px)` : "none";
    elAppScrim.style.opacity = scrimOp.toFixed(3);

    if (showNext) {
      elAppNext.style.display = "block";
      setImg(elPlateNext, nextSrc);
      elAppNext.style.transform = `translateX(${nx.toFixed(1)}px)`;
    } else {
      elAppNext.style.display = "none";
    }

    if (spot && spotOp > 0.01) {
      elSpotRing.style.display = "block";
      elSpotRing.style.opacity = spotOp.toFixed(3);
      elSpotRing.style.left = `${spot.x}px`;
      elSpotRing.style.top = `${spot.y}px`;
      elSpotRing.style.width = `${spot.w}px`;
      elSpotRing.style.height = `${spot.h}px`;
      elSpotRing.style.borderColor = spot.color;
      elSpotRing.style.background = spot.color === "#BA1A1A" ? "rgba(186,26,26,0.07)" : (spot.color === "#D99B26" ? "rgba(217,155,38,0.09)" : "rgba(13,92,84,0.07)");
    } else {
      elSpotRing.style.display = "none";
    }

    // Zero-parallax cursor inside #app-shell-frame
    renderPageCursor(elAppCursor, elAppRipple, t, [
      { t0: T.v5NavStart, tClick: T.v5NavClick, tEnd: T.v5PageIn + 0.06, from: [210, 174], to: POS_NAV_BUDGET },
      { t0: T.v5ClickEdit - 0.65, tClick: T.v5ClickEdit, tEnd: T.v5PopIn - 0.04, from: [920, 380], to: POS_EDIT_LAPTOP },
      { t0: T.v6NavStart, tClick: T.v6NavClick, tEnd: T.v6PageIn + 0.06, from: [210, 226], to: POS_NAV_INTAKE },
      { t0: T.v6PageDone + 0.12, tClick: T.v6ClickDrop, tEnd: T.wSnap - 0.02, from: [650, 480], to: POS_DROP_ZONE },
      { t0: T.v7NavStart, tClick: T.v7NavClick, tEnd: T.v7PageIn + 0.06, from: [210, 278], to: POS_NAV_RECORDS },
      { t0: T.v7ReturnSite + 0.10, tClick: T.wClickSeal, tEnd: T.wClickSeal + 0.16, from: [860, 280], to: POS_CHECK_ALL },
      { t0: T.v8NavStart, tClick: T.v8NavClick, tEnd: T.v8PageIn + 0.06, from: [210, 330], to: POS_NAV_ASSISTANT },
      { t0: T.v9NavStart, tClick: T.v9NavClick, tEnd: T.v9PageIn + 0.06, from: [210, 382], to: POS_NAV_BRIEF },
    ]);
  }

  // Opening v1 kinetic type + Rule-of-Thirds Split editorial typography (ZERO 0.2s flashing bridges!)
  function renderTypography(t) {
    if (t < T.wLogbooks + 0.12) {
      elTypeLayer.style.display = "flex";
      elTypeLayer.style.opacity = String(1 - RAMP_GLIDE(OM.seg(t, T.wLogbooks - 0.24, T.wLogbooks + 0.12)));
      const kMacro = RAMP_SILK(OM.seg(t, 0.0, 0.72));
      elTypeHead.style.transform = `scale(${OM.lerp(3.8, 1.0, kMacro).toFixed(3)})`;
      const words = [
        { txt: "Paper", t0: 0.25, cls: "" },
        { txt: "logbooks", t0: 0.58, cls: "" },
        { txt: "& spreadsheets.", t0: 0.95, cls: "accent" },
      ];
      elTypeHead.innerHTML = words.map((w) => {
        const r = OM.wordRise(t, w.t0, { dist: 24, s0: 0.90 });
        return `<span class="word ${w.cls}" style="opacity:${r.op.toFixed(3)}; transform:translateY(${r.y.toFixed(1)}px)">${w.txt}</span>`;
      }).join("");
      const sp = OM.seg(t, 0.15, 1.80);
      elTypeStar.style.display = sp > 0 && sp < 1 ? "block" : "none";
      const ang = OM.lerp(-2.5, -0.35, OM.ease.cubicOut(sp));
      elTypeStar.style.left = `${(960 + Math.cos(ang) * 520).toFixed(1)}px`;
      elTypeStar.style.top = `${(540 + Math.sin(ang) * 220).toFixed(1)}px`;
      elTypeStar.style.transform = `translate(-50%, -50%) rotate(${(sp * 240).toFixed(1)}deg) scale(${(Math.sin(sp * Math.PI) * 1.15).toFixed(3)})`;
    } else {
      elTypeLayer.style.display = "none";
    }

    // Rule-of-Thirds Split Editorial Typography (Left 1/3, smooth entrance & smooth exit)
    if (t >= T.wLogbooks - 0.08 && t < T.v2Start - 0.06) {
      elSplitLayer.style.display = "flex";
      const exit = RAMP_GLIDE(OM.seg(t, T.v2Start - 0.42, T.v2Start - 0.06));
      elSplitLayer.style.opacity = String(1 - exit);
      elSplitLayer.style.transform = `translateX(${(-exit * 140).toFixed(1)}px)`;
      const lines = [
        { txt: "One small", t0: T.wLogbooks + 0.10, cls: "" },
        { txt: "formula mistake.", t0: T.wFormula - 0.25, cls: "accent" },
        { txt: "Audit nightmare.", t0: T.wAudit - 0.25, cls: "warn" },
      ];
      elSplitHead.innerHTML = lines.map((ln) => {
        const r = OM.wordRise(t, ln.t0, { dist: 28, s0: 0.94 });
        return `<span class="st-line ${ln.cls}" style="opacity:${r.op.toFixed(3)}; transform:translateY(${r.y.toFixed(1)}px)">${ln.txt}</span>`;
      }).join("");
    } else if (t >= T.v2Start - 0.10 && t <= T.v3WipeStart + 0.30) {
      elSplitLayer.style.display = "flex";
      const exit = RAMP_GLIDE(OM.seg(t, T.v3WipeStart - 0.08, T.v3WipeStart + 0.28));
      elSplitLayer.style.opacity = String(1 - exit);
      elSplitLayer.style.transform = `translateX(${(-exit * 220).toFixed(1)}px)`;
      const lines = [
        { txt: "Catch every", t0: T.v2Start - 0.05, cls: "" },
        { txt: "mistake", t0: T.wCatch - 0.12, cls: "accent" },
        { txt: "before a check is signed.", t0: T.wSigned - 0.35, cls: "warn" },
      ];
      elSplitHead.innerHTML = lines.map((ln) => {
        const r = OM.wordRise(t, ln.t0, { dist: 24, s0: 0.94 });
        return `<span class="st-line ${ln.cls}" style="opacity:${r.op.toFixed(3)}; transform:translateY(${r.y.toFixed(1)}px)">${ln.txt}</span>`;
      }).join("");
    } else {
      elSplitLayer.style.display = "none";
    }
  }

  function renderMisprint(t) {
    if (t < T.wLogbooks - 0.16 || t > T.v2Start + 0.50) {
      elMisprint.style.display = "none";
      return;
    }
    elMisprint.style.display = "block";
    const enter = RAMP_SILK(OM.seg(t, T.wLogbooks - 0.16, T.wLogbooks + 0.45));
    const exit = RAMP_GLIDE(OM.seg(t, T.v2Start - 0.06, T.v2Start + 0.48));
    elMisprint.style.opacity = String(1 - exit);
    elMisprint.style.transform = `translateY(${(OM.lerp(340, 0, enter) - exit * 200).toFixed(1)}px) scale(${(OM.lerp(0.90, 1.0, enter) * OM.lerp(1.0, 0.28, exit)).toFixed(3)})`;

    const sp = OM.seg(t, T.wFormula - 0.50, T.wAudit - 0.08);
    if (sp > 0 && sp < 1) {
      elMisprintScan.style.display = "block";
      elMisprintScan.style.top = `${(OM.lerp(220, 820, sp)).toFixed(1)}px`;
    } else {
      elMisprintScan.style.display = "none";
    }

    const [nx, ny, nw, nh] = PAPER_BOXES.summary.misprintRow;
    const mk = RAMP_SILK(OM.seg(t, T.wAudit - 0.14, T.wAudit + 0.28));
    if (mk > 0) {
      elMisprintMarker.style.display = "block";
      elMisprintMarker.style.left = `${(nx * 680 - 6).toFixed(1)}px`;
      elMisprintMarker.style.top = `${(ny * 1209 + 18).toFixed(1)}px`;
      elMisprintMarker.style.width = `${(nw * 680 + 12).toFixed(1)}px`;
      elMisprintMarker.style.height = `${(nh * 1209 - 14).toFixed(1)}px`;
      elMisprintMarker.style.transform = `scaleX(${mk.toFixed(3)})`;

      const ck = OM.spring(t - T.wAudit, 0.65, 20);
      elMisprintCallout.style.display = "block";
      elMisprintCallout.style.left = `${(nx * 680 + 20).toFixed(1)}px`;
      elMisprintCallout.style.top = `${(ny * 1209 - 38).toFixed(1)}px`;
      elMisprintCallout.style.transform = `scale(${OM.lerp(0.70, 1.0, ck).toFixed(3)})`;
    } else {
      elMisprintMarker.style.display = "none";
      elMisprintCallout.style.display = "none";
    }
  }

  // v2 -> v3 Squircle Morph -> Exact Logo -> v3 -> v4 3 Cards FLY AND LAND 1:1 INTO REAL HOME KPI SLOTS!
  function renderMorphAndBrand(t) {
    if (t >= T.v2Start + 0.18 && t < T.v3Drop + 0.08) {
      elMorph.style.display = "flex";
      const pop = OM.spring(t - (T.v2Start + 0.18), 0.70, 16);
      const goCenter = RAMP_GLIDE(OM.seg(t, T.v3WipeStart - 0.20, T.v3Drop));
      const mx = OM.lerp(280, 0, goCenter);
      const rot = OM.lerp(-18, 0, goCenter);
      const sc = OM.lerp(0.65, 1.0, pop) * OM.lerp(0.86, 1.0, goCenter);
      elMorph.style.transform = `translateX(${mx.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
      elMorphStar.style.transform = `rotate(${((t - T.v2Start) * 80).toFixed(1)}deg)`;
    } else {
      elMorph.style.display = "none";
    }

    // 3 Hero Metric Cards ALWAYS run independently of elTeal so they NEVER get cut off abruptly!
    // They burst out from center, fly straight into the EXACT 1:1 KPI slots of 01-home.png (-239, +3, +245; y=-168.8),
    // settle on top of the real KPI cards, and cross-dissolve seamlessly into them!
    if (t >= T.v4Start + 0.06 && t <= T.v4LandEnd + 0.35) {
      elFanCards.style.display = "block";
      const kBurst = RAMP_SILK(OM.seg(t, T.v4Start + 0.06, T.v4Start + 0.62));
      const kLand = RAMP_GLIDE(OM.seg(t, T.v4Start + 0.50, T.v4LandEnd));
      const kSettleFade = RAMP_GLIDE(OM.seg(t, T.v4LandEnd - 0.06, T.v4LandEnd + 0.34));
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
        const op = Math.min(1, kBurst * 2.4) * (1 - kSettleFade);
        el.style.opacity = op.toFixed(3);
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) scale(${sc.toFixed(3)})`;
      });
    } else {
      elFanCards.style.display = "none";
    }

    const inReveal = t >= T.v3WipeStart && t < T.v4Start + 0.60;
    const inFinale = t >= T.v10WipeStart;
    if (!inReveal && !inFinale) {
      elTeal.style.display = "none";
      elTeal.style.clipPath = "none";
      return;
    }

    elTeal.style.display = "flex";
    if (inReveal) {
      const wipeIn = RAMP_GLIDE(OM.seg(t, T.v3WipeStart, T.v3Drop + 0.05));
      const wipeOut = RAMP_GLIDE(OM.seg(t, T.v4Start, T.v4Start + 0.56));
      if (wipeOut > 0.001) {
        const yCut = (1 - wipeOut) * 100;
        elTeal.style.clipPath = `polygon(0 0, 100% 0, 100% ${yCut.toFixed(2)}%, 0 ${Math.max(0, yCut - 14).toFixed(2)}%)`;
      } else if (wipeIn < 0.999) {
        const xCut = wipeIn * 124;
        elTeal.style.clipPath = `polygon(0 0, ${Math.min(100, xCut).toFixed(2)}% 0, ${Math.max(0, xCut - 24).toFixed(2)}% 100%, 0 100%)`;
      } else {
        elTeal.style.clipPath = "none";
      }
      BRAND.animateLogo(elTealMark, Math.max(0.08, t - (T.v3WipeStart + 0.12)));
      const wk = RAMP_SILK(OM.seg(t, T.v3Drop - 0.04, T.v3Drop + 0.38));
      elTealWord.style.opacity = String(wk);
      elTealWord.style.transform = `translateY(${OM.lerp(96, 0, wk).toFixed(1)}px)`;
      elTealTag.textContent = "Civic financial radar for every barangay hall.";
      elTealTag.style.opacity = String(OM.wordRise(t, T.v3Drop + 0.38).op);
      elTealCredit.style.display = "none";
    } else {
      const wipeIn = RAMP_GLIDE(OM.seg(t, T.v10WipeStart, T.v10Drop + 0.06));
      if (wipeIn < 0.999) {
        const xCut = wipeIn * 124;
        elTeal.style.clipPath = `polygon(0 0, ${Math.min(100, xCut).toFixed(2)}% 0, ${Math.max(0, xCut - 24).toFixed(2)}% 100%, 0 100%)`;
      } else {
        elTeal.style.clipPath = "none";
      }
      BRAND.animateLogo(elTealMark, Math.max(0.08, t - (T.v10WipeStart + 0.12)));
      const wk = RAMP_SILK(OM.seg(t, T.v10Drop - 0.02, T.v10Drop + 0.40));
      elTealWord.style.opacity = String(wk);
      elTealWord.style.transform = `translateY(${OM.lerp(96, 0, wk).toFixed(1)}px)`;
      elTealTag.textContent = "Clear numbers, honest records, and peace of mind.";
      elTealTag.style.opacity = String(OM.wordRise(t, T.wClear - 0.08).op);
      elTealCredit.style.display = "inline-block";
      elTealCredit.style.opacity = String(OM.wordRise(t, T.wClear + 0.40).op);
    }
  }

  function renderBudgetFlow(t) {
    if (t < T.v5PopIn - 0.05 || t >= T.v5ReturnSite + 0.36) {
      elBudget.style.display = "none";
      return;
    }
    elBudget.style.display = "flex";
    const enter = OM.spring(t - T.v5PopIn, 0.74, 16);
    const exit = RAMP_GLIDE(OM.seg(t, T.v5ReturnSite - 0.10, T.v5ReturnSite + 0.34));
    elBudget.style.opacity = String(Math.min(1, enter * 2.2) * (1 - exit));
    elBudget.style.transform = `translateZ(68px) scale(${(OM.lerp(0.84, 0.96, enter) * OM.lerp(1.0, 0.78, exit)).toFixed(3)}) translateY(${(exit * 140).toFixed(1)}px)`;

    const cutK = RAMP_WHIP(OM.seg(t, T.v5SliderStart, T.v5SliderEnd));
    const cap = Math.round(OM.lerp(80000, 65000, cutK) / 1000) * 1000;
    const pct = (cap - 50000) / 30000;
    elBfCapVal.textContent = `₱${cap.toLocaleString("en-US")}`;
    elBfSliderFill.style.width = `${(pct * 100).toFixed(1)}%`;
    elBfSliderThumb.style.left = `${(pct * 100).toFixed(1)}%`;

    const sigK = RAMP_SILK(OM.seg(t, T.v5SliderEnd - 0.05, T.wShortfall - 0.08));
    elBfSigLine.setAttribute("stroke-dashoffset", String((1 - sigK) * 100));
    elBfPulse.setAttribute("cx", String(OM.lerp(4, 136, sigK)));
    elBfPulse.setAttribute("opacity", sigK > 0.02 && sigK < 0.98 ? "1" : "0");
    elBfArrow.setAttribute("stroke", sigK > 0.8 ? "#BA1A1A" : "#BFC9C5");
    elBfSigLabel.textContent = sigK > 0.7 ? "Flagged!" : (sigK > 0.1 ? "Updating…" : "Linked");
    elBfSigLabel.style.color = sigK > 0.7 ? "#BA1A1A" : "#3F4946";

    const overK = RAMP_SILK(OM.seg(t, T.wShortfall - 0.12, T.wShortfall + 0.25));
    elBfCapLine.style.left = `${OM.lerp(100, 81.25, cutK).toFixed(1)}%`;
    elBfReqBar.style.background = lerpColor("#0D5C54", "#BA1A1A", overK);
    elBfRight.style.background = lerpColor("#F1F3EE", "#FFF1F0", overK);
    elBfRight.style.borderColor = lerpColor("#BFC9C5", "#BA1A1A", overK);
    if (overK > 0.30) {
      const sp = OM.spring(t - (T.wShortfall - 0.04), 0.62, 20);
      elBfStatusPill.textContent = "! Over budget — Hold check";
      elBfStatusPill.style.background = "#FFDAD6";
      elBfStatusPill.style.color = "#BA1A1A";
      elBfStatusPill.style.transform = `scale(${OM.lerp(0.80, 1.0, sp).toFixed(3)})`;
      elBfDiffNum.textContent = "-₱15,000 short";
      elBfDiffNum.style.color = "#BA1A1A";
      elBfBanner.textContent = "1 pending check flagged";
      elBfBanner.style.background = "#FFDAD6";
      elBfBanner.style.color = "#BA1A1A";
    } else {
      elBfStatusPill.textContent = "✓ Within budget";
      elBfStatusPill.style.background = "#B9EFE6";
      elBfStatusPill.style.color = "#00201C";
      elBfStatusPill.style.transform = "scale(1)";
      elBfDiffNum.textContent = "₱0 left";
      elBfDiffNum.style.color = "#0D5C54";
      elBfBanner.textContent = "Monitoring pending checks";
      elBfBanner.style.background = "#E9ECE6";
      elBfBanner.style.color = "#3F4946";
    }
  }

  function renderCourtFast(t) {
    if (t < T.wSnap - 0.04 || t > T.wClean + 0.42) {
      elCourt.style.display = "none";
      return;
    }
    const enter = OM.spring(t - T.wSnap, 0.74, 15);
    const out = RAMP_GLIDE(OM.seg(t, T.wClean - 0.10, T.wClean + 0.40));
    elCourt.style.display = "block";
    elCourt.style.opacity = String(1 - out);
    elCourt.style.transform = `translateZ(64px) translateY(${(OM.lerp(240, 0, enter) - out * 620).toFixed(1)}px) scale(${(OM.lerp(0.68, 0.98, enter) * OM.lerp(1.0, 0.74, out)).toFixed(3)})`;

    const sp = OM.seg(t, T.wReads - 0.10, T.wHides + 0.10);
    if (sp > 0 && sp < 1) {
      elScanBeam.style.display = "block";
      elScanBeam.style.top = `${(sp * 1102).toFixed(1)}px`;
    } else {
      elScanBeam.style.display = "none";
    }

    PAPER_BOXES.court.redactions.forEach((item, i) => {
      const bar = $(`rb-${item.id}`);
      if (!bar) return;
      const ts = T.wHides + i * 0.11;
      if (t >= ts) {
        bar.style.display = "flex";
        const k = RAMP_SILK(OM.seg(t, ts, ts + 0.16));
        bar.style.transform = `rotate(-2.2deg) scale(${OM.lerp(1.45, 1.0, k).toFixed(3)})`;
      } else {
        bar.style.display = "none";
      }
    });

    if (t >= T.wHides + 0.44) {
      const sk = OM.spring(t - (T.wHides + 0.44), 0.62, 20);
      elRedactBadge.style.display = "block";
      elRedactBadge.style.transform = `translateX(-50%) scale(${OM.lerp(1.38, 1.0, sk).toFixed(3)})`;
    } else {
      elRedactBadge.style.display = "none";
    }
  }

  function renderSealChain(t) {
    if (t < T.v7PopIn - 0.05 || t >= T.v7ReturnSite + 0.34) {
      elSeal.style.display = "none";
      return;
    }
    elSeal.style.display = "flex";
    const enter = OM.spring(t - T.v7PopIn, 0.74, 16);
    const exit = RAMP_GLIDE(OM.seg(t, T.v7ReturnSite - 0.10, T.v7ReturnSite + 0.32));
    elSeal.style.opacity = String(Math.min(1, enter * 2.2) * (1 - exit));
    elSeal.style.transform = `translateZ(68px) scale(${(OM.lerp(0.84, 0.96, enter) * OM.lerp(1.0, 0.76, exit)).toFixed(3)}) translateY(${(-exit * 64).toFixed(1)}px)`;

    const chK = RAMP_SILK(OM.seg(t, T.wChange - 0.06, T.wChange + 0.24));
    if (chK > 0.2) {
      elScV2.textContent = "₱205,945";
      elScV2.style.color = "#BA1A1A";
      elScH2.textContent = "#ff3a…00d8";
      elScH2.style.color = "#BA1A1A";
      elScBar1.style.background = "#BA1A1A";
      elScBar2.style.background = "#BA1A1A";
      elScDot1.textContent = "✕"; elScDot1.style.background = "#BA1A1A";
      elScDot2.textContent = "✕"; elScDot2.style.background = "#BA1A1A";
      elScC2.style.background = "#FFF1F0";
      elScC2.style.borderColor = "#BA1A1A";
      elScP2.textContent = "! Modified";
      elScP2.style.background = "#FFDAD6";
      elScP2.style.color = "#BA1A1A";
      elScAlert.style.background = "#FFDAD6";
      elScAlert.style.borderColor = "#BA1A1A";
      elScAlert.style.color = "#BA1A1A";
      elScAlertText.textContent = "Modified outside app: Quarterly report seal broken.";
    } else {
      elScV2.textContent = "₱255,945";
      elScV2.style.color = "#171D1B";
      elScH2.textContent = "#91bc…84e0";
      elScH2.style.color = "#0D5C54";
      elScBar1.style.background = "#0D5C54";
      elScBar2.style.background = "#0D5C54";
      elScDot1.textContent = "✓"; elScDot1.style.background = "#0D5C54";
      elScDot2.textContent = "✓"; elScDot2.style.background = "#0D5C54";
      elScC2.style.background = "#F1F3EE";
      elScC2.style.borderColor = "#8DD4CA";
      elScP2.textContent = "Intact";
      elScP2.style.background = "#B9EFE6";
      elScP2.style.color = "#00201C";
      elScAlert.style.background = "#EDF8F6";
      elScAlert.style.borderColor = "#8DD4CA";
      elScAlert.style.color = "#0D5C54";
      elScAlertText.textContent = "All 3 linked records match their saved fingerprint.";
    }
  }

  function renderAiChat(t) {
    if (t < T.v8PopIn - 0.05 || t >= T.v8PopOut + 0.36) {
      elAi.style.display = "none";
      return;
    }
    elAi.style.display = "flex";
    const enter = OM.spring(t - T.v8PopIn, 0.74, 16);
    const exit = RAMP_GLIDE(OM.seg(t, T.v8PopOut, T.v8PopOut + 0.34));
    elAi.style.opacity = String(Math.min(1, enter * 2.2) * (1 - exit));
    elAi.style.transform = `translateZ(68px) scale(${(OM.lerp(0.84, 0.96, enter) * OM.lerp(1.0, 0.80, exit)).toFixed(3)}) translateY(${(exit * 52).toFixed(1)}px)`;

    const p1 = RAMP_GLIDE(OM.seg(t, T.wCeb - 0.10, T.wCeb + 0.28));
    const p2 = RAMP_GLIDE(OM.seg(t, T.wTl - 0.10, T.wTl + 0.28));
    const pos = p1 + p2;
    elAiPill.style.left = `${(4 + pos * 112).toFixed(1)}px`;
    elAlEn.style.color = pos < 0.5 ? "#FFFFFF" : "#3F4946";
    elAlCeb.style.color = pos >= 0.5 && pos < 1.5 ? "#FFFFFF" : "#3F4946";
    elAlTl.style.color = pos >= 1.5 ? "#FFFFFF" : "#3F4946";

    if (pos < 0.5) {
      elAiUser.textContent = "Which requests are over budget?";
      elAiBadge.textContent = "Checked live spending";
      elAiText.innerHTML = `Multipurpose outpost materials exceed budget by <strong>₱8,500</strong>.`;
      elAfTitle.textContent = "Over budget · Short by ₱8,500";
      elAfDesc.textContent = "Multipurpose outpost materials exceed the remaining fund limit.";
    } else if (pos < 1.5) {
      elAiUser.textContent = "Unsa nga mga request ang lapas sa budget?";
      elAiBadge.textContent = "Nasusi ang live nga gastos";
      elAiText.innerHTML = `Ang materyales sa outpost lapas sa budget ug <strong>₱8,500</strong>.`;
      elAfTitle.textContent = "Lapas sa budget · Kulang ug ₱8,500";
      elAfDesc.textContent = "Ang materyales sa outpost milapas sa nabilin nga pondo.";
    } else {
      elAiUser.textContent = "Aling mga request ang lagpas sa budget?";
      elAiBadge.textContent = "Nasuri ang live na gastos";
      elAiText.innerHTML = `Ang materyales sa outpost ay lampas sa budget ng <strong>₱8,500</strong>.`;
      elAfTitle.textContent = "Lagpas sa budget · Kulang ng ₱8,500";
      elAfDesc.textContent = "Ang materyales sa outpost ay lumampas sa natitirang pondo.";
    }

    if (t >= T.wExact - 0.14) {
      const fk = OM.spring(t - (T.wExact - 0.14), 0.68, 18);
      elAiFlag.style.display = "flex";
      elAiFlag.style.transform = `translateY(${OM.lerp(24, 0, fk).toFixed(1)}px) scale(${OM.lerp(0.92, 1.0, fk).toFixed(3)})`;
    } else {
      elAiFlag.style.display = "none";
    }
  }

  function renderBrief(t) {
    if (t < T.v9PageIn || t >= T.v10Drop + 0.08) {
      elBrief.style.display = "none";
      elPhone.style.display = "none";
      return;
    }
    elBrief.style.display = "block";
    // Smooth lateral slide-in from right right after clicking Brief on Assistant's sidebar!
    const sk = RAMP_GLIDE(OM.seg(t, T.v9PageIn, T.v9PageDone));
    elBrief.style.transform = sk < 0.999 ? `translateX(${((1 - sk) * 1360).toFixed(1)}px)` : "none";
    ctxBriefFx.clearRect(0, 0, 1280, 1320);

    const wk = RAMP_GLIDE(OM.seg(t, T.wSwitch + 0.08, T.wSwitch + 0.56));
    elBriefCeb.style.clipPath = `inset(0 0 ${((1 - wk) * 100).toFixed(2)}% 0)`;

    drawMarker(ctxBriefFx, { x: 382, y: 470, w: 360, h: 32 }, t, T.wHappening - 0.25, T.wNext - 0.1, "#0D5C54", 0.24);
    drawMarker(ctxBriefFx, { x: 382, y: 648, w: 390, h: 32 }, t, T.wNext - 0.25, T.wNow - 0.1, "#D99B26", 0.30);
    drawMarker(ctxBriefFx, { x: 382, y: 844, w: 380, h: 32 }, t, T.wNow - 0.25, T.wSwitch - 0.15, "#0D5C54", 0.24);

    renderPageCursor(elBriefCursor, elBriefRipple, t, [
      { t0: T.wSwitch - 0.48, tClick: T.wSwitch + 0.08, tEnd: T.wSwitch + 0.34, from: [980, 220], to: POS_BRIEF_BISAYA },
    ]);

    if (t >= T.wPhone - 0.26) {
      elPhone.style.display = "block";
      const mp = OM.spring(t - (T.wPhone - 0.26), 0.74, 15);
      elPhone.style.transform = `translateX(${OM.lerp(280, 0, mp).toFixed(1)}px) translateZ(36px) scale(${OM.lerp(0.92, 1.0, mp).toFixed(3)})`;
      const pk = RAMP_GLIDE(OM.seg(t, T.wPhone + 0.55, T.wPhone + 1.05));
      elPhoneB.style.clipPath = `inset(0 0 ${((1 - pk) * 100).toFixed(2)}% 0)`;
    } else {
      elPhone.style.display = "none";
    }
  }

  function renderImpacts(t) {
    let active = null;
    for (const imp of IMPACTS) {
      const dt = t - imp.t;
      if (dt >= 0 && dt <= 0.18) {
        active = { ...imp, dt };
        break;
      }
    }
    if (!active) {
      elImpact.style.display = "none";
      elImpactRing.style.display = "none";
      return;
    }
    const fk = Math.max(0, 1 - active.dt / 0.11);
    if (fk > 0.01) {
      elImpact.style.display = "block";
      elImpact.style.background = active.color;
      elImpact.style.opacity = (active.alpha * fk).toFixed(3);
      elImpact.style.borderColor = active.color;
    } else {
      elImpact.style.display = "none";
    }
    if (active.ring) {
      const rk = active.dt / 0.18;
      elImpactRing.style.display = "block";
      elImpactRing.style.borderColor = active.color;
      elImpactRing.style.opacity = String((1 - rk) * 0.72);
      elImpactRing.style.transform = `scale(${(0.45 + rk * 3.1).toFixed(3)})`;
    } else {
      elImpactRing.style.display = "none";
    }
  }

  window.RENDER_AT = function (rawT) {
    const t = OM.clamp(rawT, 0, DUR);
    applyCam3D(evalCam3D(t), t);
    renderAppStage(t);
    renderMisprint(t);
    renderMorphAndBrand(t);
    renderBudgetFlow(t);
    renderCourtFast(t);
    renderSealChain(t);
    renderAiChat(t);
    renderBrief(t);
    renderTypography(t);
    renderImpacts(t);
    return true;
  };

  window.__motion = function (t0, t1) {
    const c0 = evalCam3D(t0), c1 = evalCam3D(t1);
    let m = Math.hypot((c1.fx - c0.fx) * c1.zoom, (c1.fy - c0.fy) * c1.zoom) + Math.abs(c1.ry - c0.ry) * 14 + Math.abs(c1.zoom - c0.zoom) * 320;
    if (t0 < 0.7) m = Math.max(m, 64);
    if (t0 >= T.v3WipeStart && t0 <= T.v3Drop + 0.1) m = Math.max(m, 68);
    if (t0 >= T.v10WipeStart && t0 <= T.v10Drop + 0.1) m = Math.max(m, 64);
    return Number.isFinite(m) ? m : 0;
  };

  window.VIDEO_CUES = () => CUES;

  async function init() {
    elTypeStar.innerHTML = BRAND.starSvg(56, "#D99B26");
    elMorphStar.innerHTML = BRAND.starSvg(72, "#F5C156");
    elTealMark.innerHTML = BRAND.logoMarkSvg(210, "bf-hero");
    elAppCursor.innerHTML = BRAND.cursorSvg();
    elBriefCursor.innerHTML = BRAND.cursorSvg();

    const [linesResp, wordsResp, targetsResp, boxesResp] = await Promise.all([
      fetch("data/lines.json").then((r) => r.json()),
      fetch("data/words.json").then((r) => r.json()),
      fetch("data/targets.json").then((r) => r.json()),
      fetch("assets/papers/paper-boxes.json").then((r) => r.json()),
    ]);
    LINES = linesResp.lines || [];
    WORDS = wordsResp.words || [];
    DUR = Number(linesResp.duration || 92.66);
    TARGETS = targetsResp;
    PAPER_BOXES = boxesResp;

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
    window.VIDEO_META = { duration: DUR, width: W, height: H, fps: 30, beatTimes: T };
    window.RENDER_AT(0);
    window.VIDEO_READY = true;
  }

  init().catch((err) => console.error("Promo init error:", err));
})();
