(function () {
  "use strict";

  const OM = window.OM;
  const UIK = window.UIK;
  const BRAND = window.BF_BRAND;

  const W = 1920;
  const H = 1080;

  let LINES = [];
  let WORDS = [];
  let TARGETS = null;
  let PAPER_BOXES = null;
  let DUR = 67.18;
  let T = {};
  let CUES = [];
  let CAM3D = [];
  let HAND_KNOTS = [];
  let CLICKS = [];

  const $ = (id) => document.getElementById(id);
  const elLattice = $("lattice-canvas");
  const ctxLat = elLattice.getContext("2d");
  const elTeal = $("teal-stage");
  const elTealMark = $("teal-mark");
  const elTealWord = $("teal-wordmark");
  const elTealTag = $("teal-tagline");
  const elTealCredit = $("teal-credit");

  const elCam3D = $("camera-3d");
  const elAppPlane = $("app-plane");
  const elPlateA = $("plate-a");
  const elPlateB = $("plate-b");
  const elPlaneFx = $("plane-fx");
  const ctxFx = elPlaneFx.getContext("2d");
  const elPopCard = $("pop-card");
  const elPopImg = $("pop-img");
  const elBudgetCounter = $("budget-counter");
  const elBudgetVal = $("bc-val");
  const elCursor = $("cursor-wrap");
  const elRipple = $("click-ripple");

  const elMisprint = $("paper-misprint-wrap");
  const elMisprintMarker = $("misprint-marker");

  const elCourt = $("paper-court-wrap");
  const elScanBeam = $("scan-beam");
  const elRedactLayer = $("redact-layer");
  const elRedactBadge = $("redact-badge");

  const elPhone = $("phone-frame");
  const elPhoneA = $("phone-a");
  const elPhoneB = $("phone-b");

  const elBentoLayer = $("bento-layer");
  const elPromptPill = $("prompt-pill");
  const elPromptTyped = $("prompt-typed");

  const elTypeLayer = $("type-layer");
  const elTypeStar = $("type-star");
  const elTypeHead = $("type-headline");

  const elMarqueeLayer = $("marquee-layer");
  const elMarqueeTrack = $("marquee-track");

  const elHalftone = $("halftone-canvas");
  const ctxHT = elHalftone.getContext("2d");

  let curA = "", curB = "";
  function setPlate(el, src, which) {
    if (which === "a" && curA !== src) { el.src = src; curA = src; }
    if (which === "b" && curB !== src) { el.src = src; curB = src; }
  }

  function preloadImg(src) {
    return new Promise((res) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => res(im);
      im.src = src;
    });
  }

  // Fuzzy keyword lookup against REAL faster-whisper word timestamps
  function wordAt(regex, afterT = 0, fallback = afterT + 0.5) {
    for (const w of WORDS) {
      if (w.s >= afterT - 0.12 && regex.test(w.w)) return w.s;
    }
    return fallback;
  }

  // Center of a DOM-measured rect inside the 1280px app plane
  function rc(r) {
    if (!r) return [640, 400];
    return [r.x + r.w / 2, r.y + r.h / 2];
  }

  // 3D Camera keyframe interpolator:
  //   fx, fy: focus point inside the 1280x800 (or 1280x1320) plane centered on screen
  //   zoom: scale factor (1.0 - 2.9x)
  //   rx, ry, rz: 3D diagonal "magazine" perspective tilt angles in degrees
  //   ox, oy: optional screen offset (px)
  function evalCam3D(t) {
    if (!CAM3D.length) return { fx: 640, fy: 400, zoom: 1, rx: 0, ry: 0, rz: 0, ox: 0, oy: 0 };
    if (t <= CAM3D[0].t) return { ...CAM3D[0] };
    const last = CAM3D[CAM3D.length - 1];
    if (t >= last.t) return { ...last };
    let i = 0;
    while (CAM3D[i + 1].t < t) i++;
    const a = CAM3D[i], b = CAM3D[i + 1];
    const fn = b.curve || OM.ease.cubicInOut;
    const k = fn(OM.seg(t, a.t, b.t));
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

  function applyCam3D(c) {
    // Shift plane so (fx, fy) sits at screen center (640, 400 inside #camera-3d), then apply 3D diagonal magazine tilt + zoom!
    const tx = (640 - c.fx) * c.zoom + c.ox;
    const ty = (400 - c.fy) * c.zoom + c.oy;
    elCam3D.style.transform =
      `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0px) ` +
      `rotateZ(${c.rz.toFixed(3)}deg) rotateX(${c.rx.toFixed(3)}deg) rotateY(${c.ry.toFixed(3)}deg) ` +
      `scale(${c.zoom.toFixed(4)})`;
    // Keep subtle parallax lattice aligned with camera focus
    drawLattice(c);
  }

  function drawLattice(c) {
    ctxLat.clearRect(0, 0, W, H);
    const sp = 56;
    const ox = (-(c.fx - 640) * 0.25) % sp;
    const oy = (-(c.fy - 400) * 0.25) % sp;
    ctxLat.fillStyle = "rgba(13, 92, 84, 0.12)";
    for (let x = ox - sp; x < W + sp; x += sp) {
      for (let y = oy - sp; y < H + sp; y += sp) {
        ctxLat.beginPath();
        ctxLat.arc(x, y, 1.5, 0, Math.PI * 2);
        ctxLat.fill();
      }
    }
  }

  // Exact Nexyn 00:10.0 / 00:44.5 Canvas halftone dot-grid radial wipe
  function drawHalftoneWipe(progress, color = "#0D5C54") {
    ctxHT.clearRect(0, 0, W, H);
    if (progress <= 0.001 || progress >= 0.999) return;
    const cols = 32;
    const rows = 18;
    const cellW = W / cols;
    const cellH = H / rows;
    const maxR = Math.hypot(cellW, cellH) * 0.72;
    const cx = W / 2, cy = H / 2;
    const maxDist = Math.hypot(cx, cy);
    ctxHT.fillStyle = color;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const px = (c + 0.5) * cellW;
        const py = (r + 0.5) * cellH;
        const dNorm = Math.hypot(px - cx, py - cy) / maxDist;
        const local = OM.clamp((progress * 1.65 - dNorm * 0.72) / 0.52);
        if (local <= 0) continue;
        const rad = maxR * OM.ease.expoOut(local);
        ctxHT.beginPath();
        ctxHT.arc(px, py, rad, 0, Math.PI * 2);
        ctxHT.fill();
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
      div.textContent = item.label;
      elRedactLayer.appendChild(div);
    });
  }

  function buildBentoCards() {
    // Crop 4 real regions from 01-home.png: Annual budget, Needs attention, All intact, Fund limits
    const specs = [
      { id: "bc-1", crop: TARGETS.homeCards.budgetCard, w: 300, h: 196, x: 240, y: 185 },
      { id: "bc-2", crop: TARGETS.homeCards.attentionCard, w: 300, h: 196, x: 1380, y: 170 },
      { id: "bc-3", crop: TARGETS.homeCards.recordsCard, w: 300, h: 196, x: 270, y: 690 },
      { id: "bc-4", crop: TARGETS.homeCards.fundLimitsCard, w: 330, h: 360, x: 1350, y: 540 },
    ];
    specs.forEach((s) => {
      const el = $(s.id);
      const img = el.querySelector("img");
      const scale = s.w / s.crop.w;
      el.style.width = `${s.w}px`;
      el.style.height = `${s.h}px`;
      img.style.width = `${1280 * scale}px`;
      img.style.left = `${-s.crop.x * scale}px`;
      img.style.top = `${-s.crop.y * scale}px`;
      el.dataset.tx = String(s.x);
      el.dataset.ty = String(s.y);
    });
  }

  function drawMarkerFill(rect, t, t0, t1, color, alpha = 0.24) {
    if (t < t0 || t > t1 + 0.35) return;
    const drawK = OM.ease.expoOut(OM.seg(t, t0, t0 + 0.30));
    const fadeOut = 1 - OM.seg(t, t1, t1 + 0.35);
    ctxFx.save();
    ctxFx.globalAlpha = alpha * fadeOut;
    ctxFx.fillStyle = color;
    ctxFx.beginPath();
    ctxFx.roundRect(rect.x, rect.y, rect.w * drawK, rect.h, 8);
    ctxFx.fill();
    ctxFx.restore();
  }

  function buildTimeline() {
    const byId = Object.fromEntries(LINES.map((l) => [l.id, l]));
    const L = (id) => byId[id] || { start: 0, end: 5 };
    const b1 = L("b1"), b2 = L("b2"), b3 = L("b3"), b4 = L("b4"), b5 = L("b5");
    const b6 = L("b6"), b7 = L("b7"), b8 = L("b8"), b9 = L("b9"), b10 = L("b10"), b11 = L("b11");

    // Exact acoustic timestamps directly from faster-whisper words.json!
    T = {
      b1Start: 0.0,
      wTypo: wordAt(/typo/i, b1.start, 2.16),
      wAudit: wordAt(/audit/i, b1.start, 3.34),

      b2Start: b2.start,
      wCatch: wordAt(/catch/i, b2.start, 4.84),
      b2ZoomOut: b2.end - 0.15,

      ht1Start: b2.end - 0.28,
      ht1Mid: b3.start - 0.05,
      ht1End: b3.start + 0.28,
      b3Drop: b3.start,
      wBF: wordAt(/foresight|bering|barang/i, b3.start, 7.25),

      b4Start: b4.start - 0.15,
      bentoIn: b4.start - 0.05,
      b4HomeIn: b4.start + 1.45,
      b4HomeEnd: b5.start - 0.10,

      b5Start: b5.start - 0.10,
      wCut: wordAt(/^cut/i, b5.start, 14.75),
      w80: wordAt(/80|\$80|eighty/i, b5.start, 16.14),
      w65: wordAt(/65|\$65|sixty/i, b5.start, 17.16),
      wOutdated: wordAt(/outdated/i, b5.start, 21.66),
      b5End: b6.start - 0.10,

      b6Start: b6.start - 0.10,
      wSnap: wordAt(/snap/i, b6.start, 24.50),
      wReads: wordAt(/reads/i, b6.start, 26.70),
      wEmails: wordAt(/e-?mails?|mail/i, b6.start, 28.88),
      wPhone: wordAt(/phone/i, b6.start, 29.74),
      wCase: wordAt(/case/i, b6.start, 30.52),
      wNames: wordAt(/names?/i, b6.start, 31.92),
      wRA: wordAt(/10173|r\.?a|republic/i, b6.start, 32.50),
      b6End: b7.start - 0.10,

      b7Start: b7.start - 0.10,
      wClickTamper: wordAt(/click/i, b7.start, 37.24),
      wChange: wordAt(/change/i, b7.start, 38.58),
      b7End: b8.start - 0.10,

      b8Start: b8.start - 0.10,
      wAsk: wordAt(/ask/i, b8.start, 39.54),
      wCheck: wordAt(/check|live/i, b8.start, 43.96),
      wHighlight: wordAt(/highlight|flagged/i, b8.start, 45.06),
      b8End: b9.start - 0.10,

      b9Start: b9.start - 0.10,
      wHappening: wordAt(/happening/i, b9.start, 51.24),
      wNext: wordAt(/next/i, b9.start, 52.50),
      wNow: wordAt(/\bnow\b|\bdo\b/i, b9.start + 4.5, 53.30),

      b10Start: b10.start - 0.15,
      wBisaya: wordAt(/bisia|bisaya|cebuano/i, b10.start, 54.74),
      wMobile: wordAt(/mobile/i, b10.start, 57.00),
      b10End: b11.start - 0.12,

      b11Start: b11.start - 0.12,
      wAssisted: wordAt(/assisted/i, b11.start, 58.52),
      wOffline: wordAt(/offline/i, b11.start, 59.14),
      wBlocks: wordAt(/block/i, b11.start, 60.30),
      ht2Start: wordAt(/foresight|bering|barang/i, b11.start + 2.5, 61.74) - 0.32,
      ht2Mid: wordAt(/foresight|bering|barang/i, b11.start + 2.5, 61.74),
      ht2End: wordAt(/foresight|bering|barang/i, b11.start + 2.5, 61.74) + 0.30,
      wClear: wordAt(/clear/i, b11.start + 3.5, 62.88),
      end: DUR,
    };

    const cEditLaptop = rc(TARGETS.vouchersBefore.editLaptopBtn);
    const cTestTamper = rc(TARGETS.ledgerIntact.testTamperBtn);
    const cBisaya = rc(TARGETS.briefEn.langBisayaBtn);

    // 3D DIAGONAL MAGAZINE PERSPECTIVE + MACRO WORD ZOOM CAMERA TRACK
    CAM3D = [
      // b1: angled sanitized summary misprint zoomed straight onto 80,000.00!
      { t: 0.0, fx: 640, fy: 400, zoom: 1.0, rx: 10, ry: -14, rz: -3, ox: 0, oy: 0 },
      { t: T.wTypo - 0.1, fx: 640, fy: 540, zoom: 1.32, rx: 11, ry: -15, rz: -4, ox: 0, oy: 0 },
      { t: T.wAudit + 0.15, fx: 685, fy: 605, zoom: 1.98, rx: 9, ry: -12, rz: -3, ox: 0, oy: 0, curve: OM.ease.expoOut },
      { t: b2.start, fx: 685, fy: 605, zoom: 2.02, rx: 9, ry: -12, rz: -3, ox: 0, oy: 0 },

      // b4: real Home dashboard enters cleanly then sweeps diagonally like a glossy magazine
      { t: T.b4HomeIn, fx: 640, fy: 360, zoom: 1.06, rx: 7, ry: -12, rz: -2, ox: 0, oy: 0 },
      { t: T.b4HomeEnd, fx: 720, fy: 380, zoom: 1.48, rx: 11, ry: -17, rz: -3.5, ox: 0, oy: -10, curve: OM.ease.cubicInOut },

      // b5: MACRO 2.6x zoom onto Edit laptop budget -> diagonal whip to DV-2026-014 Outdated & over!
      { t: T.b5Start + 0.35, fx: cEditLaptop[0] - 40, fy: cEditLaptop[1] + 20, zoom: 2.25, rx: 6, ry: -10, rz: -1.5, ox: 0, oy: 0, curve: OM.ease.expoOut },
      { t: T.w65 + 0.45, fx: cEditLaptop[0] - 40, fy: cEditLaptop[1] + 20, zoom: 2.38, rx: 5, ry: -8, rz: -1.2, ox: 0, oy: 0 },
      { t: T.wOutdated - 0.15, fx: 870, fy: 688, zoom: 2.05, rx: 9, ry: 12, rz: 2.2, ox: 0, oy: 0, curve: OM.ease.expoInOut },
      { t: T.b5End, fx: 895, fy: 690, zoom: 2.22, rx: 8, ry: 11, rz: 2.0, ox: 0, oy: 0 },

      // b6: court notice photo in 3D diagonal -> tight zoom for the 4 RA 10173 slams -> real redacted screen
      { t: T.b6Start + 0.25, fx: 640, fy: 260, zoom: 1.08, rx: 8, ry: -11, rz: -2, ox: 0, oy: 0, curve: OM.ease.cubicInOut },
      { t: T.wReads - 0.1, fx: 640, fy: 230, zoom: 1.56, rx: 8, ry: -12, rz: -2.2, ox: 0, oy: 0, curve: OM.ease.cubicInOut },
      { t: T.wNames + 0.35, fx: 640, fy: 230, zoom: 1.72, rx: 6, ry: -9, rz: -1.8, ox: 0, oy: 0 },
      { t: T.wRA + 0.15, fx: 760, fy: 235, zoom: 1.48, rx: 8, ry: -13, rz: -2.2, ox: 0, oy: 0, curve: OM.ease.expoInOut },
      { t: T.b6End, fx: 760, fy: 235, zoom: 1.56, rx: 7, ry: -11, rz: -1.8, ox: 0, oy: 0 },

      // b7: macro zoom straight onto Test tamper -> diagonal crimson File change detected!
      { t: T.b7Start + 0.35, fx: cTestTamper[0] - 80, fy: cTestTamper[1] + 10, zoom: 2.15, rx: 6, ry: -11, rz: -1.8, ox: 0, oy: 0, curve: OM.ease.expoOut },
      { t: T.wClickTamper + 0.15, fx: cTestTamper[0] - 80, fy: cTestTamper[1] + 10, zoom: 2.15, rx: 6, ry: -11, rz: -1.8, ox: 0, oy: 0 },
      { t: T.wChange + 0.15, fx: 740, fy: 410, zoom: 1.38, rx: 9, ry: -14, rz: -2.6, ox: 0, oy: 0, curve: OM.ease.expoOut },
      { t: T.b7End, fx: 740, fy: 410, zoom: 1.44, rx: 8, ry: -13, rz: -2.4, ox: 0, oy: 0 },

      // b8: diagonal AI Assistant sweep lifting DV-2026-018 highlight card forward!
      { t: T.b8Start + 1.35, fx: 760, fy: 350, zoom: 1.32, rx: 8, ry: -13, rz: -2.2, ox: 0, oy: 0 },
      { t: T.wCheck, fx: 640, fy: 355, zoom: 1.85, rx: 9, ry: -15, rz: -2.8, ox: 0, oy: 0, curve: OM.ease.cubicInOut },
      { t: T.wHighlight + 0.1, fx: 600, fy: 425, zoom: 2.02, rx: 10, ry: -16, rz: -3.2, ox: 0, oy: 0, curve: OM.ease.expoOut },
      { t: T.b8End, fx: 600, fy: 425, zoom: 2.08, rx: 9, ry: -15, rz: -3.0, ox: 0, oy: 0 },

      // b9: THE SIGNATURE 3D DIAGONAL MAGAZINE READING SWEEP across the FULL 1-page A4 Brief!
      { t: T.b9Start + 0.35, fx: 760, fy: 360, zoom: 1.18, rx: 13, ry: -18, rz: -4.2, ox: 0, oy: 20, curve: OM.ease.expoOut },
      { t: T.wHappening, fx: 750, fy: 530, zoom: 1.72, rx: 14, ry: -17, rz: -4.0, ox: 0, oy: 10, curve: OM.ease.expoOut },
      { t: T.wNext, fx: 755, fy: 735, zoom: 1.74, rx: 13, ry: -16, rz: -3.6, ox: 0, oy: 10, curve: OM.ease.cubicInOut },
      { t: T.wNow, fx: 755, fy: 945, zoom: 1.72, rx: 12, ry: -15, rz: -3.2, ox: 0, oy: 10, curve: OM.ease.cubicInOut },

      // b10: whip diagonally up to Bisaya button -> click -> ease out beside REAL mobile phone!
      { t: T.wBisaya - 0.15, fx: cBisaya[0] - 80, fy: cBisaya[1] + 55, zoom: 1.95, rx: 8, ry: -12, rz: -2.0, ox: 0, oy: 0, curve: OM.ease.expoOut },
      { t: T.wBisaya + 0.45, fx: cBisaya[0] - 80, fy: cBisaya[1] + 55, zoom: 1.95, rx: 8, ry: -12, rz: -2.0, ox: 0, oy: 0 },
      { t: T.wMobile - 0.05, fx: 960, fy: 510, zoom: 0.90, rx: 6, ry: -10, rz: -1.8, ox: 0, oy: 0, curve: OM.ease.expoOut },
      { t: T.b10End, fx: 980, fy: 520, zoom: 0.92, rx: 5, ry: -9, rz: -1.5, ox: 0, oy: 0 },
    ];

    // Dead-center cursor coordinates inside the 1280px app plane
    HAND_KNOTS = [
      { t: T.b5Start + 0.1, x: cEditLaptop[0] - 110, y: cEditLaptop[1] + 90 },
      { t: T.wCut + 0.05, x: cEditLaptop[0], y: cEditLaptop[1] },
      { t: T.wCut + 0.35, x: cEditLaptop[0], y: cEditLaptop[1] },
      { t: T.b7Start + 0.1, x: cTestTamper[0] - 120, y: cTestTamper[1] + 80 },
      { t: T.wClickTamper - 0.02, x: cTestTamper[0], y: cTestTamper[1] },
      { t: T.wClickTamper + 0.25, x: cTestTamper[0], y: cTestTamper[1] },
      { t: T.b10Start + 0.1, x: cBisaya[0] - 90, y: cBisaya[1] + 90 },
      { t: T.wBisaya - 0.02, x: cBisaya[0], y: cBisaya[1] },
      { t: T.wBisaya + 0.30, x: cBisaya[0], y: cBisaya[1] },
    ];
    CLICKS = [T.wCut + 0.05, T.wClickTamper, T.wBisaya];

    // SFX locked directly to Faster-Whisper word hits + 120 BPM bass drop!
    CUES = [
      { t: 0.08, type: "whoosh" },
      { t: T.wTypo, type: "whoosh" },
      { t: T.wAudit, type: "alert" },
      { t: T.b2Start, type: "whoosh" },
      { t: T.ht1Start, type: "riser", dur: 0.45 },
      { t: T.b3Drop, type: "drop" },
      { t: T.bentoIn, type: "pop" },
      { t: T.b4HomeIn, type: "whoosh" },
      { t: T.wCut + 0.05, type: "click" },
      { t: T.w80, type: "tick" },
      { t: T.w65, type: "tick" },
      { t: T.wOutdated, type: "alert" },
      { t: T.wSnap, type: "snap" },
      { t: T.wReads, type: "scan", dur: 0.8 },
      { t: T.wEmails, type: "snap" },
      { t: T.wPhone, type: "snap" },
      { t: T.wCase, type: "snap" },
      { t: T.wNames, type: "snap" },
      { t: T.wRA, type: "chime" },
      { t: T.wClickTamper, type: "click" },
      { t: T.wChange, type: "alert" },
      { t: T.wAsk, type: "pop" },
      { t: T.wHighlight, type: "alert" },
      { t: T.wHappening, type: "tick" },
      { t: T.wNext, type: "tick" },
      { t: T.wNow, type: "tick" },
      { t: T.wBisaya, type: "click" },
      { t: T.wBisaya + 0.14, type: "sparkle" },
      { t: T.wMobile, type: "whoosh" },
      { t: T.wAssisted, type: "pop" },
      { t: T.wOffline, type: "pop" },
      { t: T.wBlocks, type: "pop" },
      { t: T.ht2Mid, type: "chime" },
    ];
  }

  function renderTypeInterludes(t) {
    // Interlude 1 (b1 opening: Nexyn 00:00 macro word zoom-out + curved beacon star!)
    if (t < T.wTypo + 0.12) {
      elTypeLayer.style.display = "flex";
      const kMacro = OM.ease.expoOut(OM.seg(t, 0.0, 0.62));
      const exit = OM.sstep(T.wTypo - 0.18, T.wTypo + 0.12, t);
      elTypeLayer.style.opacity = String(1 - exit);
      elTypeHead.style.transform = `scale(${OM.lerp(4.4, 1.0, kMacro).toFixed(3)})`;
      const words = [
        { txt: "One", t0: 0.02, cls: "" },
        { txt: "budget", t0: 0.35, cls: "accent" },
        { txt: "edit.", t0: 0.72, cls: "accent" },
      ];
      elTypeHead.innerHTML = words.map((w) => {
        const r = OM.wordRise(t, w.t0, { dist: 24, s0: 0.90 });
        const blur = Math.max(0, (1 - r.op) * 8);
        return `<span class="word ${w.cls}" style="opacity:${r.op.toFixed(3)}; transform:translateX(${((1 - r.op) * 28).toFixed(1)}px) translateY(${r.y.toFixed(1)}px); filter:${blur > 0.2 ? `blur(${blur.toFixed(1)}px)` : "none"}">${w.txt}</span>`;
      }).join("");

      // Curved 4-point beacon star arc
      const sp = OM.seg(t, 0.05, 1.25);
      elTypeStar.style.display = sp > 0 && sp < 1 ? "block" : "none";
      const ang = OM.lerp(-2.5, -0.35, OM.ease.cubicOut(sp));
      elTypeStar.style.left = `${(960 + Math.cos(ang) * 520).toFixed(1)}px`;
      elTypeStar.style.top = `${(540 + Math.sin(ang) * 220).toFixed(1)}px`;
      elTypeStar.style.transform = `translate(-50%, -50%) rotate(${(sp * 240).toFixed(1)}deg) scale(${(Math.sin(sp * Math.PI) * 1.2).toFixed(3)})`;
      return;
    }

    // Interlude 2 (b2: Nexyn 00:07.5 horizontal blur-reveal -> MACRO WORD ZOOM-IN into Halftone Wipe!)
    if (t >= T.b2Start - 0.12 && t <= T.ht1Mid + 0.08) {
      elTypeLayer.style.display = "flex";
      elTypeStar.style.display = "none";
      const zi = OM.ease.expoIn(OM.seg(t, T.b2ZoomOut - 0.25, T.ht1Mid + 0.06));
      elTypeLayer.style.opacity = String(1 - zi * 0.7);
      elTypeHead.style.transform = `scale(${OM.lerp(1.0, 5.2, zi).toFixed(3)})`;
      const words = [
        { txt: "How", t0: T.b2Start, cls: "" },
        { txt: "do", t0: T.b2Start + 0.12, cls: "" },
        { txt: "you", t0: T.b2Start + 0.22, cls: "" },
        { txt: "catch", t0: T.wCatch - 0.05, cls: "accent" },
        { txt: "it?", t0: T.wCatch + 0.18, cls: "warn" },
      ];
      elTypeHead.innerHTML = words.map((w) => {
        const r = OM.wordRise(t, w.t0, { dist: 20, s0: 0.92 });
        const blur = Math.max(0, (1 - r.op) * 8);
        return `<span class="word ${w.cls}" style="opacity:${r.op.toFixed(3)}; transform:translateX(${((1 - r.op) * 26).toFixed(1)}px) translateY(${r.y.toFixed(1)}px); filter:${blur > 0.2 ? `blur(${blur.toFixed(1)}px)` : "none"}">${w.txt}</span>`;
      }).join("");
      return;
    }

    elTypeLayer.style.display = "none";
  }

  function renderTealBrand(t) {
    // Active during b3 Brand Reveal (halftone wipe 1) and b11 Finale (halftone wipe 2)
    const inReveal = t >= T.ht1Mid - 0.02 && t < T.b4HomeIn;
    const inFinale = t >= T.ht2Mid - 0.02;
    if (!inReveal && !inFinale) {
      elTeal.style.display = "none";
      return;
    }
    elTeal.style.display = "flex";
    if (inReveal) {
      const fadeOut = 1 - OM.sstep(T.b4HomeIn - 0.35, T.b4HomeIn, t);
      elTeal.style.opacity = String(fadeOut);
      const m = OM.spring(t - T.b3Drop, 0.65, 19);
      elTealMark.style.transform = `scale(${OM.lerp(0.58, 1.0, m).toFixed(3)})`;
      elTealMark.style.opacity = String(Math.min(1, m * 2));
      const w = OM.wordRise(t, T.wBF - 0.12, { dist: 20, s0: 0.92 });
      elTealWord.style.opacity = String(w.op);
      elTealWord.style.transform = `translateY(${w.y.toFixed(1)}px) scale(${w.s.toFixed(3)})`;
      elTealTag.textContent = "AI-assisted · Offline-first civic radar";
      const tg = OM.wordRise(t, T.b4Start + 0.15, { dist: 14, s0: 0.96 });
      elTealTag.style.opacity = String(tg.op);
      elTealTag.style.transform = `translateY(${tg.y.toFixed(1)}px)`;
      elTealCredit.style.display = "none";
    } else {
      elTeal.style.opacity = "1";
      const m = OM.spring(t - T.ht2Mid, 0.68, 18);
      elTealMark.style.transform = `scale(${OM.lerp(0.62, 1.0, m).toFixed(3)})`;
      elTealMark.style.opacity = String(Math.min(1, m * 2));
      const w = OM.wordRise(t, T.ht2Mid + 0.12, { dist: 20, s0: 0.92 });
      elTealWord.style.opacity = String(w.op);
      elTealWord.style.transform = `translateY(${w.y.toFixed(1)}px) scale(${w.s.toFixed(3)})`;
      elTealTag.textContent = "Clear numbers for every barangay hall.";
      const tg = OM.wordRise(t, T.wClear - 0.08, { dist: 16, s0: 0.95 });
      elTealTag.style.opacity = String(tg.op);
      elTealTag.style.transform = `translateY(${tg.y.toFixed(1)}px)`;
      elTealCredit.style.display = "inline-block";
      const cr = OM.wordRise(t, T.wClear + 0.35, { dist: 14, s0: 0.96 });
      elTealCredit.style.opacity = String(cr.op);
      elTealCredit.style.transform = `translateY(${cr.y.toFixed(1)}px)`;
    }
  }

  function renderBento(t) {
    if (t < T.bentoIn - 0.05 || t > T.b4HomeIn + 0.35) {
      elBentoLayer.style.display = "none";
      return;
    }
    elBentoLayer.style.display = "block";
    const corners = [[-420, -260], [2100, -260], [-420, 1200], [2100, 1180]];
    const fade = 1 - OM.sstep(T.b4HomeIn - 0.25, T.b4HomeIn + 0.28, t);
    ["bc-1", "bc-2", "bc-3", "bc-4"].forEach((id, i) => {
      const el = $(id);
      const tx = Number(el.dataset.tx), ty = Number(el.dataset.ty);
      const k = OM.spring(t - (T.bentoIn + i * 0.09), 0.72, 16);
      const x = OM.lerp(corners[i][0], tx, k);
      const y = OM.lerp(corners[i][1], ty, k);
      const rot = OM.lerp(i % 2 === 0 ? -12 : 12, i % 2 === 0 ? -3 : 3, Math.min(1, k));
      el.style.left = `${x.toFixed(1)}px`;
      el.style.top = `${y.toFixed(1)}px`;
      el.style.opacity = String(Math.min(1, Math.max(0, k * 2.2)) * fade);
      el.style.transform = `rotate(${rot.toFixed(2)}deg) scale(${OM.lerp(0.84, 1.0, k).toFixed(3)})`;
    });
  }

  function renderMisprint(t) {
    if (t < T.wTypo - 0.15 || t > T.b2Start + 0.15) {
      elMisprint.style.display = "none";
      return;
    }
    elMisprint.style.display = "block";
    const enter = OM.ease.expoOut(OM.seg(t, T.wTypo - 0.12, T.wTypo + 0.35));
    const exit = OM.sstep(T.b2Start - 0.18, T.b2Start + 0.12, t);
    elMisprint.style.opacity = String(Math.min(1, enter * 2.2) * (1 - exit));
    elMisprint.style.transform = `translateY(${OM.lerp(280, 0, enter).toFixed(1)}px) scale(${OM.lerp(0.92, 1.0, enter).toFixed(3)})`;

    const [nx, ny, nw, nh] = PAPER_BOXES.summary.misprintRow;
    const mk = OM.ease.expoOut(OM.seg(t, T.wAudit - 0.15, T.wAudit + 0.25));
    if (mk > 0) {
      elMisprintMarker.style.display = "block";
      elMisprintMarker.style.left = `${(nx * 680 - 6).toFixed(1)}px`;
      elMisprintMarker.style.top = `${(ny * 1209 + 18).toFixed(1)}px`;
      elMisprintMarker.style.width = `${(nw * 680 + 12).toFixed(1)}px`;
      elMisprintMarker.style.height = `${(nh * 1209 - 14).toFixed(1)}px`;
      elMisprintMarker.style.transform = `scaleX(${mk.toFixed(3)})`;
    } else {
      elMisprintMarker.style.display = "none";
    }
  }

  function renderCourt(t) {
    if (t < T.wSnap - 0.08 || t > T.wRA + 0.45) {
      elCourt.style.display = "none";
      return;
    }
    elCourt.style.display = "block";
    const enter = OM.spring(t - T.wSnap, 0.72, 16);
    const exit = OM.ease.expoIn(OM.seg(t, T.wRA - 0.05, T.wRA + 0.35));
    elCourt.style.opacity = String(Math.min(1, enter * 2.5) * (1 - exit));
    elCourt.style.transform = `translateY(${(OM.lerp(320, 0, enter) - exit * 240).toFixed(1)}px) rotate(${OM.lerp(-5, 0.5, Math.min(1, enter)).toFixed(2)}deg) scale(${(OM.lerp(0.84, 1.0, enter) * OM.lerp(1.0, 0.72, exit)).toFixed(3)})`;

    // Glowing AI vision scan beam on exact word "reads"
    const sp = OM.seg(t, T.wReads - 0.1, T.wNames + 0.25);
    if (sp > 0 && sp < 1) {
      elScanBeam.style.display = "block";
      elScanBeam.style.top = `${(sp * 1102).toFixed(1)}px`;
      elScanBeam.style.opacity = String(Math.min(1, sp * 6) * Math.min(1, (1 - sp) * 6));
    } else {
      elScanBeam.style.display = "none";
    }

    // EXACT millisecond Faster-Whisper word-synced RA 10173 redaction slams!
    const slams = { email: T.wEmails, phone: T.wPhone, caseNo: T.wCase, name: T.wNames };
    for (const item of PAPER_BOXES.court.redactions) {
      const bar = $(`rb-${item.id}`);
      if (!bar) continue;
      const ts = slams[item.id];
      if (t >= ts - 0.04) {
        bar.style.display = "flex";
        const k = OM.ease.expoOut(OM.seg(t, ts - 0.04, ts + 0.18));
        bar.style.opacity = String(Math.min(1, k * 2.8));
        bar.style.transform = `rotate(-2.2deg) scale(${OM.lerp(1.48, 1.0, k).toFixed(3)})`;
      } else {
        bar.style.display = "none";
      }
    }

    if (t >= T.wNames + 0.25) {
      const sk = OM.spring(t - (T.wNames + 0.25), 0.62, 22);
      elRedactBadge.style.display = "block";
      elRedactBadge.style.opacity = String(Math.min(1, sk * 2));
      elRedactBadge.style.transform = `translateX(-50%) scale(${OM.lerp(1.3, 1.0, sk).toFixed(3)})`;
    } else {
      elRedactBadge.style.display = "none";
    }
  }

  function renderPromptPill(t) {
    if (t < T.b8Start || t > T.b8Start + 1.55) {
      elPromptPill.style.display = "none";
      return;
    }
    elPromptPill.style.display = "flex";
    const enter = OM.spring(t - T.b8Start, 0.72, 18);
    const exit = OM.ease.expoIn(OM.seg(t, T.b8Start + 1.15, T.b8Start + 1.52));
    elPromptPill.style.opacity = String(Math.min(1, enter * 2.5) * (1 - exit));
    elPromptPill.style.transform = `translate(-50%, -50%) translateX(${(exit * 420).toFixed(1)}px) scale(${(OM.lerp(0.88, 1.0, enter) * OM.lerp(1.0, 0.9, exit)).toFixed(3)})`;
    const msg = "Are any vouchers over budget or outdated?";
    const n = Math.min(msg.length, Math.floor(OM.seg(t, T.b8Start + 0.08, T.b8Start + 1.02) * msg.length));
    elPromptTyped.textContent = msg.slice(0, n);
  }

  function renderAppPlane(t) {
    const show = t >= T.b4HomeIn - 0.1 && t < T.b11Start;
    if (!show) {
      elAppPlane.style.display = "none";
      elPhone.style.display = "none";
      return;
    }
    elAppPlane.style.display = "block";
    elAppPlane.style.height = t >= T.b9Start ? "1320px" : "800px";
    elPlateB.style.opacity = "0";
    elBudgetCounter.style.display = "none";
    elPopCard.style.display = "none";
    ctxFx.clearRect(0, 0, 1280, 1320);

    // b4: Home
    if (t < T.b5Start) {
      setPlate(elPlateA, "assets/app/01-home.png", "a");
      elAppPlane.style.opacity = String(OM.sstep(T.b4HomeIn - 0.05, T.b4HomeIn + 0.30, t));
      UIK.glowRing(ctxFx, TARGETS.homeCards.budgetCard, t, T.b4HomeIn + 0.35, T.b5Start - 0.25, "#0D5C54", { zoom: 1.2, pad: 6 });
      UIK.glowRing(ctxFx, TARGETS.homeCards.attentionCard, t, T.b4HomeIn + 0.65, T.b5Start - 0.25, "#BA1A1A", { zoom: 1.2, pad: 6 });
    }
    // b5: Vouchers cut 80,000 -> 65,000 -> DV-2026-014 Outdated & over
    else if (t < T.b6Start) {
      elAppPlane.style.opacity = "1";
      if (t < T.wOutdated - 0.18) {
        setPlate(elPlateA, "assets/app/02-vouchers-before.png", "a");
        UIK.glowRing(ctxFx, TARGETS.vouchersBefore.editLaptopBtn, t, T.wCut - 0.1, T.wOutdated - 0.2, "#D99B26", { zoom: 2.1, pad: 6 });
        if (t >= T.w80 - 0.1) {
          const btn = TARGETS.vouchersBefore.editLaptopBtn;
          elBudgetCounter.style.display = "flex";
          elBudgetCounter.style.left = `${(btn.x - 135).toFixed(1)}px`;
          elBudgetCounter.style.top = `${(btn.y + 44).toFixed(1)}px`;
          const rk = OM.ease.expoOut(OM.seg(t, T.w80 + 0.12, T.w65 + 0.18));
          const val = Math.round(OM.lerp(80000, 65000, rk) / 500) * 500;
          elBudgetVal.textContent = `₱${val.toLocaleString("en-US")}`;
        }
      } else {
        setPlate(elPlateA, "assets/app/03-vouchers-after.png", "a");
        UIK.glowRing(ctxFx, TARGETS.vouchersAfter.dv014Row, t, T.wOutdated - 0.08, T.b6Start - 0.15, "#BA1A1A", { zoom: 2.0, pad: 6 });
      }
    }
    // b6: Intake empty behind photo scan -> real redacted Privacy check
    else if (t < T.b7Start) {
      elAppPlane.style.opacity = "1";
      if (t < T.wRA - 0.02) {
        setPlate(elPlateA, "assets/app/04-intake-empty.png", "a");
      } else {
        setPlate(elPlateA, "assets/app/05-intake-redacted.png", "a");
        UIK.glowRing(ctxFx, { x: 762, y: 128, w: 468, h: 205 }, t, T.wRA + 0.05, T.b7Start - 0.15, "#0D5C54", { zoom: 1.5, pad: 6 });
      }
    }
    // b7: Ledger intact -> click Test tamper -> crimson File change detected!
    else if (t < T.b8Start) {
      elAppPlane.style.opacity = "1";
      if (t < T.wClickTamper + 0.12) {
        setPlate(elPlateA, "assets/app/06-ledger-intact.png", "a");
        UIK.glowRing(ctxFx, TARGETS.ledgerIntact.testTamperBtn, t, T.b7Start + 0.3, T.wClickTamper + 0.1, "#D99B26", { zoom: 2.0, pad: 5 });
      } else {
        setPlate(elPlateA, "assets/app/07-ledger-tampered.png", "a");
        UIK.glowRing(ctxFx, { x: 286, y: 150, w: 956, h: 98 }, t, T.wChange - 0.15, T.b8Start - 0.15, "#BA1A1A", { zoom: 1.4, pad: 6 });
        UIK.glowRing(ctxFx, TARGETS.ledgerTampered.changedRow, t, T.wChange + 0.05, T.b8Start - 0.15, "#BA1A1A", { zoom: 1.4, pad: 5 });
      }
    }
    // b8: AI Assistant diagonal sweep + Z-depth lifted DV-2026-018 highlight card!
    else if (t < T.b9Start) {
      setPlate(elPlateA, "assets/app/08-assistant-ask.png", "a");
      elAppPlane.style.opacity = String(OM.sstep(T.b8Start + 1.15, T.b8Start + 1.45, t));
      drawMarkerFill({ x: TARGETS.assistant.checkedPill.x - 4, y: TARGETS.assistant.checkedPill.y - 3, w: TARGETS.assistant.checkedPill.w + 8, h: TARGETS.assistant.checkedPill.h + 6 }, t, T.wCheck - 0.08, T.wHighlight - 0.05, "#0D5C54", 0.25);

      // Lift DV-2026-018 Over budget card forward in Z-space (Levo 00:10.0!)
      const hc = TARGETS.assistant.highlightCard;
      const pk = OM.ease.expoOut(OM.seg(t, T.wHighlight - 0.05, T.wHighlight + 0.35));
      if (pk > 0.01) {
        elPopCard.style.display = "block";
        elPopImg.src = "assets/app/08-assistant-ask.png";
        elPopCard.style.left = `${hc.x}px`;
        elPopCard.style.top = `${hc.y}px`;
        elPopCard.style.width = `${hc.w}px`;
        elPopCard.style.height = `${hc.h}px`;
        elPopImg.style.left = `${-hc.x}px`;
        elPopImg.style.top = `${-hc.y}px`;
        elPopCard.style.transform = `translateZ(${(pk * 54).toFixed(1)}px) scale(${OM.lerp(1.0, 1.08, pk).toFixed(3)})`;
      }
    }
    // b9 & b10: FULL 1-page A4 Brief diagonal magazine sweep + Bisaya flip + Mobile phone pair!
    else {
      elAppPlane.style.opacity = "1";
      setPlate(elPlateA, "assets/app/09-brief-english-full.png", "a");
      if (t >= T.wBisaya + 0.14) {
        setPlate(elPlateB, "assets/app/10-brief-bisaya-full.png", "b");
        elPlateB.style.opacity = String(OM.seg(t, T.wBisaya + 0.14, T.wBisaya + 0.38));
      }
      // Exact word-synced left-to-right marker sweeps across ALL 3 questions on the angled A4 sheet!
      drawMarkerFill({ x: 382, y: 470, w: 360, h: 32 }, t, T.wHappening - 0.25, T.wNext - 0.1, "#0D5C54", 0.24);
      drawMarkerFill({ x: 382, y: 648, w: 390, h: 32 }, t, T.wNext - 0.25, T.wNow - 0.1, "#D99B26", 0.30);
      drawMarkerFill({ x: 382, y: 844, w: 380, h: 32 }, t, T.wNow - 0.25, T.wBisaya - 0.2, "#0D5C54", 0.24);
      UIK.glowRing(ctxFx, TARGETS.briefEn.langBisayaBtn, t, T.wBisaya - 0.18, T.wMobile - 0.25, "#D99B26", { zoom: 1.8, pad: 6 });

      // Real mobile phone glides cleanly beside the Bisaya A4 Brief on exact word "mobile"
      if (t >= T.wMobile - 0.25) {
        elPhone.style.display = "block";
        const mp = OM.spring(t - (T.wMobile - 0.25), 0.72, 16);
        elPhone.style.opacity = String(Math.min(1, mp * 2.2));
        elPhone.style.transform = `translateX(${OM.lerp(240, 0, mp).toFixed(1)}px) translateZ(36px) scale(${OM.lerp(0.92, 1.0, mp).toFixed(3)})`;
        elPhoneB.style.opacity = String(OM.seg(t, T.wMobile + 0.65, T.wMobile + 0.92));
      } else {
        elPhone.style.display = "none";
      }
    }

    // Dead-center vector cursor (only visible around actual click moments!)
    const showCur =
      (t >= T.b5Start + 0.1 && t <= T.wCut + 0.45) ||
      (t >= T.b7Start + 0.1 && t <= T.wClickTamper + 0.35) ||
      (t >= T.b10Start + 0.1 && t <= T.wBisaya + 0.38);

    if (showCur) {
      elCursor.style.display = "block";
      const cur = OM.cursor(t, HAND_KNOTS, CLICKS, { down: 0.84, hold: 0.12 });
      elCursor.style.transform = `translate(${cur.x.toFixed(1)}px, ${cur.y.toFixed(1)}px) scale(${cur.s.toFixed(3)})`;
      let rip = false;
      for (const tc of CLICKS) {
        const dt = t - tc;
        if (dt >= 0 && dt <= 0.34) {
          rip = true;
          const k = dt / 0.34;
          elRipple.style.display = "block";
          elRipple.style.left = `${cur.x.toFixed(1)}px`;
          elRipple.style.top = `${cur.y.toFixed(1)}px`;
          elRipple.style.opacity = String((1 - k) * 0.9);
          elRipple.style.transform = `scale(${(0.3 + k * 1.5).toFixed(3)})`;
          break;
        }
      }
      if (!rip) elRipple.style.display = "none";
    } else {
      elCursor.style.display = "none";
      elRipple.style.display = "none";
    }
  }

  function renderMarquee(t) {
    if (t < T.b11Start || t >= T.ht2Mid) {
      elMarqueeLayer.style.display = "none";
      return;
    }
    elMarqueeLayer.style.display = "flex";
    const rows = [
      { label: "AI-assisted", t0: T.wAssisted - 0.18 },
      { label: "Offline-ready", t0: T.wOffline - 0.14 },
      { label: "Never blocks signing", t0: T.wBlocks - 0.22 },
    ];
    const checkSvg = `<svg width="42" height="42" viewBox="0 0 24 24" fill="none"><path d="M5 13l4 4L19 7" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    elMarqueeTrack.innerHTML = rows.map((row) => {
      const k = OM.spring(t - row.t0, 0.65, 20);
      if (t < row.t0) return `<div class="mq-row" style="opacity:0; transform:translateY(36px)"><div class="mq-check">${checkSvg}</div><span>${row.label}</span></div>`;
      return `<div class="mq-row" style="opacity:${Math.min(1, k * 2.4).toFixed(3)}; transform:translateY(${OM.lerp(42, 0, k).toFixed(1)}px) scale(${OM.lerp(0.92, 1.0, k).toFixed(3)})"><div class="mq-check">${checkSvg}</div><span>${row.label}</span></div>`;
    }).join("");
  }

  window.RENDER_AT = function (rawT) {
    const t = OM.clamp(rawT, 0, DUR);
    const c = evalCam3D(t);
    applyCam3D(c);

    renderTypeInterludes(t);
    renderMisprint(t);
    renderTealBrand(t);
    renderBento(t);
    renderAppPlane(t);
    renderCourt(t);
    renderPromptPill(t);
    renderMarquee(t);

    // Dual Canvas halftone dot-grid radial wipes (Nexyn 00:10.0 & 00:44.5)
    let ht = 0;
    if (t >= T.ht1Start && t <= T.ht1End) {
      ht = t <= T.ht1Mid
        ? OM.seg(t, T.ht1Start, T.ht1Mid)
        : 1 - OM.seg(t, T.ht1Mid, T.ht1End);
    } else if (t >= T.ht2Start && t <= T.ht2End) {
      ht = t <= T.ht2Mid
        ? OM.seg(t, T.ht2Start, T.ht2Mid)
        : 1 - OM.seg(t, T.ht2Mid, T.ht2End);
    }
    drawHalftoneWipe(ht, "#0D5C54");
    return true;
  };

  window.__motion = function (t0, t1) {
    const c0 = evalCam3D(t0), c1 = evalCam3D(t1);
    const camTravel = Math.hypot((c1.fx - c0.fx) * c1.zoom, (c1.fy - c0.fy) * c1.zoom) + Math.abs(c1.ry - c0.ry) * 14 + Math.abs(c1.zoom - c0.zoom) * 320;
    let m = camTravel;
    if (t0 < 0.7 || (t0 >= T.b2ZoomOut - 0.2 && t0 <= T.ht1End)) m = Math.max(m, 64);
    if (t0 >= T.ht2Start && t0 <= T.ht2End) m = Math.max(m, 60);
    if (t0 >= T.wSnap - 0.05 && t0 <= T.wSnap + 0.45) m = Math.max(m, 48);
    if (t0 >= T.bentoIn - 0.05 && t0 <= T.b4HomeIn + 0.2) m = Math.max(m, 52);
    return Number.isFinite(m) ? m : 0;
  };

  window.VIDEO_CUES = () => CUES;

  async function init() {
    elTypeStar.innerHTML = BRAND.starSvg(58, "#D99B26");
    elTealMark.innerHTML = BRAND.logoMarkSvg(146);
    elCursor.innerHTML = BRAND.cursorSvg();

    const [linesResp, wordsResp, targetsResp, boxesResp] = await Promise.all([
      fetch("data/lines.json").then((r) => r.json()),
      fetch("data/words.json").then((r) => r.json()),
      fetch("data/targets.json").then((r) => r.json()),
      fetch("assets/papers/paper-boxes.json").then((r) => r.json()),
    ]);

    LINES = linesResp.lines || [];
    WORDS = wordsResp.words || [];
    DUR = Number(linesResp.duration || 67.18);
    TARGETS = targetsResp;
    PAPER_BOXES = boxesResp;

    const imgs = [
      "assets/app/01-home.png", "assets/app/02-vouchers-before.png",
      "assets/app/03-vouchers-after.png", "assets/app/04-intake-empty.png",
      "assets/app/05-intake-redacted.png", "assets/app/06-ledger-intact.png",
      "assets/app/07-ledger-tampered.png", "assets/app/08-assistant-ask.png",
      "assets/app/09-brief-english-full.png", "assets/app/10-brief-bisaya-full.png",
      "assets/app/11-mobile-brief.png", "assets/app/12-mobile-home.png",
      "assets/papers/summary-misprint.jpg", "assets/papers/court-notice-sample.jpg",
    ];
    await Promise.all([document.fonts.ready, ...imgs.map(preloadImg)]);

    buildRedactBars();
    buildBentoCards();
    buildTimeline();

    window.VIDEO_META = { duration: DUR, width: W, height: H, fps: 30, beatTimes: T };
    window.RENDER_AT(0);
    window.VIDEO_READY = true;
  }

  init().catch((err) => console.error("Promo init error:", err));
})();
