(function () {
  "use strict";

  const OM = window.OM;
  const UIK = window.UIK;
  const BRAND = window.BF_BRAND;

  const W = 1920;
  const H = 1080;

  // True After Effects-style speed-ramp graphs (NO linear/default S-curves!)
  const RAMP_WHIP = OM.bezier(0.83, 0, 0.17, 1);  // slow -> fast whip -> silky settle
  const RAMP_SILK = OM.bezier(0.22, 1, 0.36, 1);  // crisp launch -> long silky settle
  const RAMP_GLIDE = OM.bezier(0.65, 0, 0.35, 1); // smooth diagonal magazine glide

  let LINES = [];
  let WORDS = [];
  let TARGETS = null;
  let PAPER_BOXES = null;
  let DUR = 67.69;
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

  const elAmendCard = $("live-amend-card");
  const elAmendVal = $("la-val");
  const elAmendCaret = $("la-caret");
  const elAmendSave = $("la-save-btn");

  const elLiveDv = $("live-dv014-row");
  const elDvVer = $("ld-ver");
  const elDvLeft = $("ld-left");
  const elDvStatus = $("ld-status");

  const elPrivacyPanel = $("live-privacy-panel");
  const elTamperBanner = $("live-tamper-banner");
  const elLtIcon = $("lt-icon");
  const elLtTitle = $("lt-title");
  const elLtSub = $("lt-sub");
  const elLtBtn = $("lt-btn-action");
  const elLiveQ2 = $("live-q2-badge");
  const elLq2Pill = $("lq2-pill");

  const elLangBar = $("live-lang-bar");
  const elLangPill = $("ll-active-pill");
  const elLangEn = $("ll-en");
  const elLangCeb = $("ll-ceb");
  const elLangTl = $("ll-tl");
  const elChatPanel = $("live-chat-panel");
  const elChatUser = $("lc-user-bubble");
  const elChatChecked = $("lc-checked-pill");
  const elChatBot = $("lc-bot-text");

  const elPopCard = $("pop-card");
  const elPopImg = $("pop-img");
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

  const elWipe = $("wipe-canvas");
  const ctxWipe = elWipe.getContext("2d");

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

  function wordAt(regex, afterT = 0, fallback = afterT + 0.5) {
    for (const w of WORDS) {
      if (w.s >= afterT - 0.12 && regex.test(w.w)) return w.s;
    }
    return fallback;
  }

  function rc(r) {
    if (!r) return [640, 400];
    return [r.x + r.w / 2, r.y + r.h / 2];
  }

  function lerpColor(hexA, hexB, k) {
    const t = OM.clamp(k);
    const pa = (h, i) => parseInt(h.slice(i, i + 2), 16);
    const r = Math.round(OM.lerp(pa(hexA, 1), pa(hexB, 1), t));
    const g = Math.round(OM.lerp(pa(hexA, 3), pa(hexB, 3), t));
    const b = Math.round(OM.lerp(pa(hexA, 5), pa(hexB, 5), t));
    return `rgb(${r}, ${g}, ${b})`;
  }

  function evalCam3D(t) {
    if (!CAM3D.length) return { fx: 640, fy: 400, zoom: 1, rx: 0, ry: 0, rz: 0, ox: 0, oy: 0 };
    if (t <= CAM3D[0].t) return { ...CAM3D[0] };
    const last = CAM3D[CAM3D.length - 1];
    if (t >= last.t) return { ...last };
    let i = 0;
    while (CAM3D[i + 1].t < t) i++;
    const a = CAM3D[i], b = CAM3D[i + 1];
    const fn = b.curve || RAMP_GLIDE;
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
    const tx = (640 - c.fx) * c.zoom + c.ox;
    const ty = (400 - c.fy) * c.zoom + c.oy;
    elCam3D.style.transform =
      `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0px) ` +
      `rotateZ(${c.rz.toFixed(3)}deg) rotateX(${c.rx.toFixed(3)}deg) rotateY(${c.ry.toFixed(3)}deg) ` +
      `scale(${c.zoom.toFixed(4)})`;
    drawLattice(c);
  }

  function drawLattice(c) {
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

  function drawIrisBloom(progress, color = "#0D5C54") {
    ctxWipe.clearRect(0, 0, W, H);
    if (progress <= 0.001 || progress >= 0.999) return;
    const r = Math.hypot(W / 2, H / 2) * 1.05 * RAMP_WHIP(progress);
    ctxWipe.fillStyle = color;
    ctxWipe.beginPath();
    ctxWipe.arc(W / 2, H / 2, r, 0, Math.PI * 2);
    ctxWipe.fill();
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
    const drawK = RAMP_SILK(OM.seg(t, t0, t0 + 0.34));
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

    T = {
      b1Start: 0.0,
      wTypo: wordAt(/typo/i, b1.start, 2.16),
      wAudit: wordAt(/audit/i, b1.start, 3.34),

      b2Start: b2.start,
      wCatch: wordAt(/catch/i, b2.start, 4.84),
      iris1Start: b2.end - 0.34,
      iris1End: b3.start + 0.06,
      b3Drop: b3.start,
      wBF: wordAt(/foresight|bering|barang/i, b3.start, 7.25),

      b4Start: b4.start - 0.12,
      bentoIn: b4.start - 0.02,
      b4CurtainStart: b4.start + 1.15,
      b4CurtainEnd: b4.start + 1.72,
      b4HomeEnd: b5.start - 0.08,

      b5Start: b5.start - 0.08,
      wCut: wordAt(/^cut/i, b5.start, 14.75),
      w80: wordAt(/80|\$80|eighty/i, b5.start, 16.14),
      w65: wordAt(/65|\$65|sixty/i, b5.start, 17.16),
      amendSave: wordAt(/and|voucher/i, b5.start + 2.8, 18.45),
      wOutdated: wordAt(/outdated/i, b5.start, 21.66),
      b5End: b6.start - 0.08,

      b6Start: b6.start - 0.08,
      wSnap: wordAt(/snap/i, b6.start, 24.50),
      wReads: wordAt(/reads/i, b6.start, 26.70),
      wEmails: wordAt(/e-?mails?|mail/i, b6.start, 28.88),
      wPhone: wordAt(/phone/i, b6.start, 29.74),
      wCase: wordAt(/case/i, b6.start, 30.52),
      wNames: wordAt(/names?/i, b6.start, 31.92),
      // SMOOTH 0.95s speed-ramped dock from redacted court notice -> live Privacy Check!
      dockStart: wordAt(/names?/i, b6.start, 31.92) + 0.55,
      dockEnd: wordAt(/names?/i, b6.start, 31.92) + 1.50,
      wRA: wordAt(/10173|r\.?a|republic/i, b6.start, 33.1),
      b6End: b7.start - 0.08,

      b7Start: b7.start - 0.08,
      wClickTamper: wordAt(/click/i, b7.start, 37.90),
      wChange: wordAt(/change/i, b7.start, 39.25),
      b7End: b8.start - 0.08,

      b8Start: b8.start - 0.08,
      wAsk: wordAt(/ask/i, b8.start, 40.25),
      wEnglish: wordAt(/english/i, b8.start, 42.30),
      wBisayaLang: wordAt(/bisia|bisaya/i, b8.start, 43.00),
      wTagalog: wordAt(/tagalog/i, b8.start, 43.75),
      wCheck: wordAt(/check|live/i, b8.start, 44.55),
      wHighlight: wordAt(/highlight|flagged/i, b8.start, 45.75),
      b8End: b9.start - 0.08,

      b9Start: b9.start - 0.08,
      wHappening: wordAt(/happening/i, b9.start, 51.70),
      wNext: wordAt(/next/i, b9.start, 53.00),
      wNow: wordAt(/\bnow\b|\bdo\b/i, b9.start + 4.5, 53.80),

      b10Start: b10.start - 0.12,
      wBisaya: wordAt(/bisia|bisaya|cebuano/i, b10.start, 55.20),
      wMobile: wordAt(/mobile/i, b10.start, 57.50),
      b10End: b11.start - 0.10,

      b11Start: b11.start - 0.10,
      wAssisted: wordAt(/assisted/i, b11.start, 59.0),
      wOffline: wordAt(/offline/i, b11.start, 59.65),
      wBlocks: wordAt(/block/i, b11.start, 60.80),
      iris2Start: wordAt(/foresight|bering|barang/i, b11.start + 2.5, 62.24) - 0.34,
      iris2End: wordAt(/foresight|bering|barang/i, b11.start + 2.5, 62.24) + 0.08,
      wClear: wordAt(/clear/i, b11.start + 3.5, 63.4),
      end: DUR,
    };

    const cEditLaptop = rc(TARGETS.vouchersFull.editLaptopBtn);
    const cTestTamper = rc(TARGETS.ledgerIntact.testTamperBtn);
    const cBisaya = rc(TARGETS.briefEn.langBisayaBtn);
    const cSaveBtn = [cEditLaptop[0] - 25, cEditLaptop[1] + 152];

    // Smooth speed-ramped 3D diagonal camera track (ZERO abrupt snaps!)
    CAM3D = [
      // b1: angled sanitized summary misprint zoomed cleanly onto 80,000.00
      { t: 0.0, fx: 640, fy: 400, zoom: 1.0, rx: 9, ry: -13, rz: -2.8 },
      { t: T.wTypo - 0.15, fx: 640, fy: 530, zoom: 1.28, rx: 10, ry: -14, rz: -3.2 },
      { t: T.wAudit + 0.25, fx: 685, fy: 605, zoom: 1.94, rx: 8, ry: -11, rz: -2.6, curve: RAMP_SILK },
      { t: b2.start, fx: 685, fy: 605, zoom: 1.98, rx: 8, ry: -11, rz: -2.6 },

      // b4: Home dashboard diagonal magazine glide
      { t: T.b4CurtainStart, fx: 640, fy: 365, zoom: 1.02, rx: 6, ry: -11, rz: -1.8 },
      { t: T.b4HomeEnd, fx: 725, fy: 380, zoom: 1.44, rx: 10, ry: -16, rz: -3.0, curve: RAMP_GLIDE },

      // b5: ONE CONTINUOUS tall 02-vouchers-full.png sheet! Edit laptop budget -> SPEED-RAMP down to DV-2026-014!
      { t: T.b5Start + 0.45, fx: cEditLaptop[0] - 90, fy: cEditLaptop[1] + 75, zoom: 1.92, rx: 5, ry: -9, rz: -1.2, curve: RAMP_WHIP },
      { t: T.amendSave + 0.22, fx: cEditLaptop[0] - 90, fy: cEditLaptop[1] + 75, zoom: 1.98, rx: 5, ry: -8, rz: -1.0 },
      { t: T.wOutdated - 0.10, fx: 725, fy: 928, zoom: 1.48, rx: 7, ry: 9, rz: 1.6, curve: RAMP_WHIP },
      { t: T.b5End, fx: 755, fy: 932, zoom: 1.58, rx: 6, ry: 8, rz: 1.4, curve: RAMP_SILK },

      // b6: Court notice photo scan -> smooth 0.95s speed-ramped dock to live side-by-side Privacy Check!
      { t: T.b6Start + 0.35, fx: 640, fy: 280, zoom: 1.08, rx: 7, ry: -10, rz: -1.8, curve: RAMP_WHIP },
      { t: T.wReads, fx: 640, fy: 235, zoom: 1.46, rx: 7, ry: -11, rz: -2.0, curve: RAMP_GLIDE },
      { t: T.dockStart, fx: 640, fy: 235, zoom: 1.54, rx: 5, ry: -8, rz: -1.4 },
      { t: T.dockEnd, fx: 640, fy: 315, zoom: 1.12, rx: 4, ry: -7, rz: -1.0, curve: RAMP_WHIP },
      { t: T.b6End, fx: 660, fy: 315, zoom: 1.16, rx: 4, ry: -7, rz: -1.0, curve: RAMP_SILK },

      // b7: Ledger intact -> click Test tamper -> smooth pull back to crimson File change detected & Changed pill!
      { t: T.b7Start + 0.45, fx: cTestTamper[0] - 110, fy: cTestTamper[1] + 20, zoom: 1.92, rx: 5, ry: -9, rz: -1.4, curve: RAMP_WHIP },
      { t: T.wClickTamper + 0.18, fx: cTestTamper[0] - 110, fy: cTestTamper[1] + 20, zoom: 1.92, rx: 5, ry: -9, rz: -1.4 },
      { t: T.wChange + 0.22, fx: 750, fy: 405, zoom: 1.28, rx: 8, ry: -12, rz: -2.2, curve: RAMP_WHIP },
      { t: T.b7End, fx: 750, fy: 405, zoom: 1.32, rx: 7, ry: -11, rz: -2.0, curve: RAMP_SILK },

      // b8: Trilingual AI Assistant (English / Bisaya / Tagalog) + Checked vouchers + lifted DV-2026-018 card!
      { t: T.b8Start + 1.35, fx: 840, fy: 255, zoom: 1.24, rx: 7, ry: -11, rz: -1.8, curve: RAMP_SILK },
      { t: T.wTagalog + 0.25, fx: 820, fy: 290, zoom: 1.32, rx: 7, ry: -12, rz: -2.0, curve: RAMP_GLIDE },
      { t: T.wHighlight + 0.22, fx: 640, fy: 420, zoom: 1.80, rx: 9, ry: -14, rz: -2.6, curve: RAMP_WHIP },
      { t: T.b8End, fx: 640, fy: 420, zoom: 1.86, rx: 8, ry: -13, rz: -2.4, curve: RAMP_SILK },

      // b9: SIGNATURE 3D DIAGONAL MAGAZINE READING SWEEP across FULL 1-page A4 Brief!
      { t: T.b9Start + 0.45, fx: 760, fy: 360, zoom: 1.18, rx: 12, ry: -17, rz: -3.8, curve: RAMP_WHIP },
      { t: T.wHappening, fx: 750, fy: 530, zoom: 1.70, rx: 13, ry: -16, rz: -3.6, curve: RAMP_GLIDE },
      { t: T.wNext, fx: 755, fy: 735, zoom: 1.72, rx: 12, ry: -15, rz: -3.2, curve: RAMP_GLIDE },
      { t: T.wNow, fx: 755, fy: 945, zoom: 1.70, rx: 11, ry: -14, rz: -2.8, curve: RAMP_GLIDE },

      // b10: Bisaya click -> ink wipe -> ease out beside REAL mobile phone!
      { t: T.wBisaya - 0.12, fx: cBisaya[0] - 80, fy: cBisaya[1] + 55, zoom: 1.88, rx: 7, ry: -11, rz: -1.8, curve: RAMP_WHIP },
      { t: T.wBisaya + 0.48, fx: cBisaya[0] - 80, fy: cBisaya[1] + 55, zoom: 1.88, rx: 7, ry: -11, rz: -1.8 },
      { t: T.wMobile + 0.12, fx: 960, fy: 510, zoom: 0.88, rx: 5, ry: -9, rz: -1.4, curve: RAMP_WHIP },
      { t: T.b10End, fx: 980, fy: 520, zoom: 0.90, rx: 5, ry: -8, rz: -1.2, curve: RAMP_SILK },
    ];

    HAND_KNOTS = [
      { t: T.b5Start + 0.1, x: cEditLaptop[0] - 110, y: cEditLaptop[1] + 90 },
      { t: T.wCut + 0.05, x: cEditLaptop[0], y: cEditLaptop[1] },
      { t: T.wCut + 0.35, x: cEditLaptop[0], y: cEditLaptop[1] },
      { t: T.amendSave - 0.05, x: cSaveBtn[0], y: cSaveBtn[1] },
      { t: T.amendSave + 0.20, x: cSaveBtn[0], y: cSaveBtn[1] },
      { t: T.b7Start + 0.1, x: cTestTamper[0] - 110, y: cTestTamper[1] + 75 },
      { t: T.wClickTamper - 0.02, x: cTestTamper[0], y: cTestTamper[1] },
      { t: T.wClickTamper + 0.25, x: cTestTamper[0], y: cTestTamper[1] },
      { t: T.b10Start + 0.1, x: cBisaya[0] - 90, y: cBisaya[1] + 90 },
      { t: T.wBisaya - 0.02, x: cBisaya[0], y: cBisaya[1] },
      { t: T.wBisaya + 0.32, x: cBisaya[0], y: cBisaya[1] },
    ];
    CLICKS = [T.wCut + 0.05, T.amendSave, T.wClickTamper, T.wBisaya];

    CUES = [
      { t: 0.08, type: "whoosh" },
      { t: T.wTypo, type: "whoosh" },
      { t: T.wAudit, type: "alert" },
      { t: T.b2Start, type: "whoosh" },
      { t: T.iris1Start, type: "riser", dur: 0.42 },
      { t: T.b3Drop, type: "drop" },
      { t: T.bentoIn, type: "pop" },
      { t: T.b4CurtainStart, type: "whoosh" },
      { t: T.wCut + 0.05, type: "click" },
      { t: T.w80, type: "tick" },
      { t: T.w65, type: "tick" },
      { t: T.amendSave, type: "click" },
      { t: T.wOutdated, type: "alert" },
      { t: T.wSnap, type: "snap" },
      { t: T.wReads, type: "scan", dur: 0.85 },
      { t: T.wEmails, type: "snap" },
      { t: T.wPhone, type: "snap" },
      { t: T.wCase, type: "snap" },
      { t: T.wNames, type: "snap" },
      { t: T.dockStart, type: "whoosh" },
      { t: T.wRA, type: "chime" },
      { t: T.wClickTamper, type: "click" },
      { t: T.wChange, type: "alert" },
      { t: T.wAsk, type: "pop" },
      { t: T.wEnglish, type: "tick" },
      { t: T.wBisayaLang, type: "tick" },
      { t: T.wTagalog, type: "tick" },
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
      { t: T.iris2End, type: "chime" },
    ];
  }

  function renderTypeInterludes(t) {
    if (t < T.wTypo + 0.10) {
      elTypeLayer.style.display = "flex";
      const kMacro = RAMP_SILK(OM.seg(t, 0.0, 0.62));
      const exit = RAMP_WHIP(OM.seg(t, T.wTypo - 0.18, T.wTypo + 0.10));
      elTypeLayer.style.opacity = String(1 - exit);
      elTypeHead.style.transform = `translateY(${(-exit * 48).toFixed(1)}px) scale(${OM.lerp(4.4, 1.0, kMacro).toFixed(3)})`;
      const words = [
        { txt: "One", t0: 0.02, cls: "" },
        { txt: "budget", t0: 0.35, cls: "accent" },
        { txt: "edit.", t0: 0.72, cls: "accent" },
      ];
      elTypeHead.innerHTML = words.map((w) => {
        const r = OM.wordRise(t, w.t0, { dist: 24, s0: 0.90 });
        return `<span class="word ${w.cls}" style="opacity:${r.op.toFixed(3)}; transform:translateX(${((1 - r.op) * 28).toFixed(1)}px) translateY(${r.y.toFixed(1)}px)">${w.txt}</span>`;
      }).join("");

      const sp = OM.seg(t, 0.05, 1.25);
      elTypeStar.style.display = sp > 0 && sp < 1 ? "block" : "none";
      const ang = OM.lerp(-2.5, -0.35, OM.ease.cubicOut(sp));
      elTypeStar.style.left = `${(960 + Math.cos(ang) * 520).toFixed(1)}px`;
      elTypeStar.style.top = `${(540 + Math.sin(ang) * 220).toFixed(1)}px`;
      elTypeStar.style.transform = `translate(-50%, -50%) rotate(${(sp * 240).toFixed(1)}deg) scale(${(Math.sin(sp * Math.PI) * 1.15).toFixed(3)})`;
      return;
    }

    if (t >= T.b2Start - 0.10 && t <= T.iris1End) {
      elTypeLayer.style.display = "flex";
      elTypeStar.style.display = "none";
      const zi = RAMP_WHIP(OM.seg(t, T.iris1Start - 0.25, T.iris1End));
      elTypeHead.style.transform = `scale(${OM.lerp(1.0, 5.4, zi).toFixed(3)})`;
      const words = [
        { txt: "How", t0: T.b2Start, cls: "" },
        { txt: "do", t0: T.b2Start + 0.12, cls: "" },
        { txt: "you", t0: T.b2Start + 0.22, cls: "" },
        { txt: "catch", t0: T.wCatch - 0.05, cls: "accent" },
        { txt: "it?", t0: T.wCatch + 0.18, cls: "warn" },
      ];
      elTypeHead.innerHTML = words.map((w) => {
        const r = OM.wordRise(t, w.t0, { dist: 20, s0: 0.92 });
        return `<span class="word ${w.cls}" style="opacity:${r.op.toFixed(3)}; transform:translateX(${((1 - r.op) * 26).toFixed(1)}px) translateY(${r.y.toFixed(1)}px)">${w.txt}</span>`;
      }).join("");
      return;
    }

    elTypeLayer.style.display = "none";
  }

  function renderTealBrand(t) {
    const inReveal = t >= T.iris1End - 0.02 && t < T.b4CurtainEnd + 0.05;
    const inFinale = t >= T.iris2End - 0.02;
    if (!inReveal && !inFinale) {
      elTeal.style.display = "none";
      elTeal.style.clipPath = "none";
      return;
    }
    elTeal.style.display = "flex";
    if (inReveal) {
      // Smooth upward curtain wipe (ZERO opacity dissolve!)
      const cp = RAMP_WHIP(OM.seg(t, T.b4CurtainStart, T.b4CurtainEnd));
      elTeal.style.clipPath = cp > 0.001 ? `inset(0 0 ${(cp * 100).toFixed(2)}% 0)` : "none";
      // REAL exact logo-mark.svg builds piece by piece!
      BRAND.animateLogo(elTealMark, t - T.b3Drop);
      const w = OM.wordRise(t, T.wBF - 0.08, { dist: 20, s0: 0.92 });
      elTealWord.style.opacity = String(w.op);
      elTealWord.style.transform = `translateY(${w.y.toFixed(1)}px)`;
      elTealTag.textContent = "AI-assisted · Offline-first civic radar";
      const tg = OM.wordRise(t, T.b4Start + 0.15, { dist: 14, s0: 0.96 });
      elTealTag.style.opacity = String(tg.op);
      elTealTag.style.transform = `translateY(${tg.y.toFixed(1)}px)`;
      elTealCredit.style.display = "none";
    } else {
      elTeal.style.clipPath = "none";
      BRAND.animateLogo(elTealMark, t - T.iris2End);
      const w = OM.wordRise(t, T.iris2End + 0.25, { dist: 20, s0: 0.92 });
      elTealWord.style.opacity = String(w.op);
      elTealWord.style.transform = `translateY(${w.y.toFixed(1)}px)`;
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
    if (t < T.bentoIn - 0.05 || t > T.b4CurtainEnd) {
      elBentoLayer.style.display = "none";
      return;
    }
    elBentoLayer.style.display = "block";
    const corners = [[-420, -260], [2100, -260], [-420, 1200], [2100, 1180]];
    const wipeOut = RAMP_WHIP(OM.seg(t, T.b4CurtainStart, T.b4CurtainEnd));
    ["bc-1", "bc-2", "bc-3", "bc-4"].forEach((id, i) => {
      const el = $(id);
      const tx = Number(el.dataset.tx), ty = Number(el.dataset.ty);
      const k = OM.spring(t - (T.bentoIn + i * 0.08), 0.72, 16);
      const x = OM.lerp(corners[i][0], tx, k);
      const y = OM.lerp(corners[i][1], ty, k) - wipeOut * 620;
      const rot = OM.lerp(i % 2 === 0 ? -10 : 10, i % 2 === 0 ? -2.5 : 2.5, Math.min(1, k));
      el.style.left = `${x.toFixed(1)}px`;
      el.style.top = `${y.toFixed(1)}px`;
      el.style.transform = `rotate(${rot.toFixed(2)}deg) scale(${OM.lerp(0.84, 1.0, k).toFixed(3)})`;
    });
  }

  function renderMisprint(t) {
    if (t < T.wTypo - 0.15 || t > T.b2Start + 0.12) {
      elMisprint.style.display = "none";
      return;
    }
    elMisprint.style.display = "block";
    const enter = RAMP_SILK(OM.seg(t, T.wTypo - 0.15, T.wTypo + 0.42));
    const exit = RAMP_WHIP(OM.seg(t, T.b2Start - 0.22, T.b2Start + 0.12));
    elMisprint.style.transform = `translateY(${(OM.lerp(360, 0, enter) - exit * 980).toFixed(1)}px) scale(${OM.lerp(0.92, 1.0, enter).toFixed(3)})`;

    const [nx, ny, nw, nh] = PAPER_BOXES.summary.misprintRow;
    const mk = RAMP_SILK(OM.seg(t, T.wAudit - 0.15, T.wAudit + 0.28));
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
    if (t < T.wSnap - 0.08 || t > T.b6End + 0.12) {
      elCourt.style.display = "none";
      return;
    }
    elCourt.style.display = "block";
    const enter = OM.spring(t - T.wSnap, 0.72, 16);
    // SMOOTH 0.95s speed-ramped dock LEFT into Original side-by-side column!
    const dock = RAMP_WHIP(OM.seg(t, T.dockStart, T.dockEnd));
    const x = OM.lerp(0, -345, dock);
    const y = OM.lerp(340, 0, enter) + OM.lerp(0, -108, dock);
    const scale = OM.lerp(0.84, 1.0, enter) * OM.lerp(1.0, 0.62, dock);
    const rot = OM.lerp(-4.5, 0.4, Math.min(1, enter)) * (1 - dock);
    elCourt.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(3)})`;

    // Glowing AI vision scan beam on exact word "reads"
    const sp = OM.seg(t, T.wReads - 0.10, T.wNames + 0.25);
    if (sp > 0 && sp < 1) {
      elScanBeam.style.display = "block";
      elScanBeam.style.top = `${(sp * 1102).toFixed(1)}px`;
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
        const k = RAMP_SILK(OM.seg(t, ts - 0.04, ts + 0.20));
        bar.style.transform = `rotate(-2.2deg) scale(${OM.lerp(1.45, 1.0, k).toFixed(3)})`;
      } else {
        bar.style.display = "none";
      }
    }

    if (t >= T.wNames + 0.25 && dock < 0.35) {
      const sk = OM.spring(t - (T.wNames + 0.25), 0.62, 22);
      elRedactBadge.style.display = "block";
      elRedactBadge.style.transform = `translateX(-50%) scale(${OM.lerp(1.3, 1.0 - dock, sk).toFixed(3)})`;
    } else {
      elRedactBadge.style.display = "none";
    }
  }

  function renderPromptPill(t) {
    if (t < T.b8Start || t > T.b8Start + 1.38) {
      elPromptPill.style.display = "none";
      return;
    }
    elPromptPill.style.display = "flex";
    const enter = OM.spring(t - T.b8Start, 0.72, 18);
    const exit = RAMP_WHIP(OM.seg(t, T.b8Start + 0.95, T.b8Start + 1.38));
    elPromptPill.style.transform = `translate(-50%, -50%) translateX(${(exit * 1450).toFixed(1)}px) scale(${OM.lerp(0.86, 1.0, enter).toFixed(3)})`;
    const msg = "Which vouchers are over budget?";
    const n = Math.min(msg.length, Math.floor(OM.seg(t, T.b8Start + 0.08, T.b8Start + 0.85) * msg.length));
    elPromptTyped.textContent = msg.slice(0, n);
  }

  function renderAppPlane(t) {
    const show = t >= T.b4CurtainStart - 0.05 && t < T.b11Start;
    if (!show) {
      elAppPlane.style.display = "none";
      elPhone.style.display = "none";
      return;
    }
    elAppPlane.style.display = "block";
    elAppPlane.style.height = t >= T.b9Start ? "1320px" : (t >= T.b5Start && t < T.b6Start ? "1240px" : "800px");
    elPlateB.style.clipPath = "inset(0 0 100% 0)";
    elAmendCard.style.display = "none";
    elLiveDv.style.display = "none";
    elPrivacyPanel.style.display = "none";
    elTamperBanner.style.display = "none";
    elLiveQ2.style.display = "none";
    elLangBar.style.display = "none";
    elChatPanel.style.display = "none";
    elPopCard.style.display = "none";
    elPhone.style.display = "none";
    ctxFx.clearRect(0, 0, 1280, 1320);

    // b4: Home
    if (t < T.b5Start) {
      setPlate(elPlateA, "assets/app/01-home.png", "a");
      UIK.glowRing(ctxFx, TARGETS.homeCards.budgetCard, t, T.b4CurtainEnd + 0.15, T.b5Start - 0.2, "#0D5C54", { zoom: 1.2, pad: 6 });
      UIK.glowRing(ctxFx, TARGETS.homeCards.attentionCard, t, T.b4CurtainEnd + 0.45, T.b5Start - 0.2, "#BA1A1A", { zoom: 1.2, pad: 6 });
    }
    // b5: ONE continuous 02-vouchers-full.png sheet + LIVE amend popover + LIVE DV-2026-014 row animation!
    else if (t < T.b6Start) {
      setPlate(elPlateA, "assets/app/02-vouchers-full.png", "a");
      const btn = TARGETS.vouchersFull.editLaptopBtn;
      UIK.glowRing(ctxFx, btn, t, T.wCut - 0.1, T.amendSave + 0.1, "#D99B26", { zoom: 1.9, pad: 6 });

      // Live Edit Laptop Budget popover visibly typing 80,000 -> 65,000!
      if (t >= T.wCut + 0.10 && t <= T.amendSave + 0.26) {
        const popK = OM.spring(t - (T.wCut + 0.10), 0.72, 20);
        const closeK = RAMP_WHIP(OM.seg(t, T.amendSave + 0.08, T.amendSave + 0.26));
        elAmendCard.style.display = "block";
        elAmendCard.style.left = `${(btn.x - 144).toFixed(1)}px`;
        elAmendCard.style.top = `${(btn.y + 42).toFixed(1)}px`;
        elAmendCard.style.transform = `scale(${(OM.lerp(0.75, 1.0, popK) * (1 - closeK * 0.25)).toFixed(3)})`;
        elAmendCard.style.opacity = String(1 - closeK);
        // Backspace & type sequence driven by Faster-Whisper word times
        if (t < T.w80 + 0.40) elAmendVal.textContent = "80,000";
        else if (t < T.w80 + 0.56) elAmendVal.textContent = "80,00";
        else if (t < T.w80 + 0.72) elAmendVal.textContent = "8,0";
        else if (t < T.w65 - 0.10) elAmendVal.textContent = "6";
        else if (t < T.w65 + 0.06) elAmendVal.textContent = "65";
        else if (t < T.w65 + 0.20) elAmendVal.textContent = "65,0";
        else elAmendVal.textContent = "65,000";
        elAmendCaret.style.opacity = Math.floor(t * 4) % 2 === 0 ? "1" : "0.15";
        elAmendSave.style.transform = t >= T.amendSave - 0.04 && t <= T.amendSave + 0.10 ? "scale(0.93)" : "scale(1)";
      }

      // Live pixel-matched DV-2026-014 row animating in real time on exact word "outdated"!
      elLiveDv.style.display = "flex";
      const fk = RAMP_SILK(OM.seg(t, T.wOutdated - 0.18, T.wOutdated + 0.42));
      elLiveDv.style.background = lerpColor("#FFFFFF", "#FFF1F0", fk);
      elLiveDv.style.borderTopColor = lerpColor("#E2E6DE", "#F4B4B0", fk);
      elLiveDv.style.borderBottomColor = lerpColor("#E2E6DE", "#F4B4B0", fk);
      if (fk > 0.25) {
        elDvVer.textContent = "v1 to v2";
        elDvVer.style.background = "#FFDFB0";
        elDvVer.style.color = "#8B5B00";
      } else {
        elDvVer.textContent = "v1 to v1";
        elDvVer.style.background = "#E9ECE6";
        elDvVer.style.color = "#3F4946";
      }
      const leftVal = Math.round(OM.lerp(0, -15000, fk));
      elDvLeft.textContent = leftVal < 0 ? `-₱${Math.abs(leftVal).toLocaleString("en-US")}.00` : "₱0.00";
      elDvLeft.style.color = fk > 0.15 ? "#BA1A1A" : "#171D1B";

      if (fk > 0.30) {
        const sp = OM.spring(t - (T.wOutdated - 0.02), 0.60, 22);
        elDvStatus.textContent = "! Outdated & over";
        elDvStatus.style.background = "#FFDAD6";
        elDvStatus.style.color = "#BA1A1A";
        elDvStatus.style.transform = `scale(${OM.lerp(0.75, 1.0, sp).toFixed(3)})`;
      } else {
        elDvStatus.textContent = "OK";
        elDvStatus.style.background = "#B9EFE6";
        elDvStatus.style.color = "#00201C";
        elDvStatus.style.transform = "scale(1)";
      }
      UIK.glowRing(ctxFx, TARGETS.vouchersFull.dv014Row, t, T.wOutdated - 0.05, T.b6Start - 0.12, "#BA1A1A", { zoom: 1.6, pad: 6 });
    }
    // b6: Intake empty -> smooth 0.95s speed-ramped dock + LIVE unfolding Privacy Check panel!
    else if (t < T.b7Start) {
      setPlate(elPlateA, "assets/app/04-intake-empty.png", "a");
      const dock = RAMP_WHIP(OM.seg(t, T.dockStart, T.dockEnd));
      if (dock > 0.02) {
        elPrivacyPanel.style.display = "block";
        elPrivacyPanel.style.transform = `translateX(${OM.lerp(180, 0, dock).toFixed(1)}px) scale(${OM.lerp(0.86, 1.0, dock).toFixed(3)})`;
        elPrivacyPanel.style.clipPath = `inset(0 ${((1 - dock) * 100).toFixed(1)}% 0 0)`;
        ["lp-p1", "lp-p2", "lp-p3", "lp-p4"].forEach((id, i) => {
          const p = $(id);
          const pk = OM.spring(t - (T.dockStart + 0.35 + i * 0.11), 0.66, 22);
          p.style.transform = `scale(${OM.lerp(0.4, 1.0, pk).toFixed(3)})`;
          p.style.opacity = String(Math.min(1, pk * 2.5));
        });
      }
    }
    // b7: Ledger intact -> LIVE morph banner & live Q2 pill (ZERO image cut!)
    else if (t < T.b8Start) {
      setPlate(elPlateA, "assets/app/06-ledger-intact.png", "a");
      elTamperBanner.style.display = "flex";
      elLiveQ2.style.display = "block";
      const tk = RAMP_SILK(OM.seg(t, T.wClickTamper + 0.08, T.wClickTamper + 0.42));
      elTamperBanner.style.background = lerpColor("#EDF8F6", "#FFDAD6", tk);
      elTamperBanner.style.borderColor = lerpColor("#8DD4CA", "#BA1A1A", tk);
      elLtIcon.style.background = lerpColor("#0D5C54", "#BA1A1A", tk);
      elLtTitle.style.color = lerpColor("#0D5C54", "#BA1A1A", tk);
      if (tk > 0.35) {
        elLtTitle.textContent = "File change detected";
        elLtSub.textContent = "BFR-A7-2026-Q2 does not match the saved copy.";
        elLtBtn.textContent = "Restore";
        elLtBtn.style.background = "#0D5C54";
        elLtBtn.style.color = "#FFFFFF";
        elLtBtn.style.borderColor = "#0D5C54";
        const qp = OM.spring(t - (T.wClickTamper + 0.14), 0.62, 22);
        elLq2Pill.textContent = "! Changed";
        elLq2Pill.style.background = "#FFDAD6";
        elLq2Pill.style.color = "#BA1A1A";
        elLq2Pill.style.transform = `scale(${OM.lerp(0.75, 1.0, qp).toFixed(3)})`;
      } else {
        elLtTitle.textContent = "All records intact";
        elLtSub.textContent = "All 11 saved files match their original copy.";
        elLtBtn.textContent = "Test tamper";
        elLtBtn.style.background = "#FFFFFF";
        elLtBtn.style.color = "#171D1B";
        elLtBtn.style.borderColor = "#BFC9C5";
        elLq2Pill.textContent = "Intact";
        elLq2Pill.style.background = "#B9EFE6";
        elLq2Pill.style.color = "#00201C";
        elLq2Pill.style.transform = "scale(1)";
      }
      UIK.glowRing(ctxFx, TARGETS.ledgerIntact.testTamperBtn, t, T.b7Start + 0.25, T.wClickTamper + 0.15, "#D99B26", { zoom: 1.8, pad: 5 });
      UIK.glowRing(ctxFx, TARGETS.ledgerLive.ledgerQ2Row, t, T.wChange - 0.12, T.b8Start - 0.12, "#BA1A1A", { zoom: 1.3, pad: 4 });
    }
    // b8: LIVE Trilingual AI Assistant (English / Bisaya / Tagalog!) + lifted DV-2026-018 card!
    else if (t < T.b9Start) {
      setPlate(elPlateA, "assets/app/08-assistant-ask.png", "a");
      elLangBar.style.display = "flex";
      elChatPanel.style.display = "flex";

      // Sliding active language pill position across English (0) -> Bisaya (1) -> Tagalog (2)
      const p1 = RAMP_WHIP(OM.seg(t, T.wBisayaLang - 0.10, T.wBisayaLang + 0.26));
      const p2 = RAMP_WHIP(OM.seg(t, T.wTagalog - 0.10, T.wTagalog + 0.26));
      const pos = p1 + p2; // 0 -> 1 -> 2
      elLangPill.style.left = `${(2 + pos * 70).toFixed(1)}px`;
      elLangEn.style.color = pos < 0.5 ? "#FFFFFF" : "#3F4946";
      elLangCeb.style.color = pos >= 0.5 && pos < 1.5 ? "#FFFFFF" : "#3F4946";
      elLangTl.style.color = pos >= 1.5 ? "#FFFFFF" : "#3F4946";

      if (pos < 0.5) {
        elChatUser.textContent = "Which vouchers are over budget?";
        elChatChecked.textContent = "Checked vouchers";
        elChatBot.innerHTML = `<strong>DV-2026-018</strong> exceeds budget by <strong>PHP 8,500.00</strong> under BL-DEV-03.`;
      } else if (pos < 1.5) {
        elChatUser.textContent = "Unsa nga vouchers ang lapas sa budget?";
        elChatChecked.textContent = "Nasusi ang vouchers";
        elChatBot.innerHTML = `Ang <strong>DV-2026-018</strong> lapas sa budget ug <strong>PHP 8,500.00</strong> ubos sa BL-DEV-03.`;
      } else {
        elChatUser.textContent = "Aling mga voucher ang lagpas sa budget?";
        elChatChecked.textContent = "Nasuri ang vouchers";
        elChatBot.innerHTML = `Ang <strong>DV-2026-018</strong> ay lampas sa budget ng <strong>PHP 8,500.00</strong> sa BL-DEV-03.`;
      }

      // Lifted DV-2026-018 Over budget highlight card in 3D Z-space on word "highlight"
      const hc = TARGETS.assistant.highlightCard;
      const pk = RAMP_SILK(OM.seg(t, T.wHighlight - 0.08, T.wHighlight + 0.36));
      if (pk > 0.01) {
        elPopCard.style.display = "block";
        elPopImg.src = "assets/app/08-assistant-ask.png";
        elPopCard.style.left = `${hc.x}px`;
        elPopCard.style.top = `${hc.y}px`;
        elPopCard.style.width = `${hc.w}px`;
        elPopCard.style.height = `${hc.h}px`;
        elPopImg.style.left = `${-hc.x}px`;
        elPopImg.style.top = `${-hc.y}px`;
        elPopCard.style.transform = `translateZ(${(pk * 56).toFixed(1)}px) scale(${OM.lerp(1.0, 1.09, pk).toFixed(3)})`;
      }
    }
    // b9 & b10: FULL 1-page A4 Brief diagonal sweep + crisp clip-path ink wipe to Bisaya + real Mobile phone!
    else {
      setPlate(elPlateA, "assets/app/09-brief-english-full.png", "a");
      if (t >= T.wBisaya + 0.12) {
        setPlate(elPlateB, "assets/app/10-brief-bisaya-full.png", "b");
        const wk = RAMP_WHIP(OM.seg(t, T.wBisaya + 0.12, T.wBisaya + 0.56));
        elPlateB.style.clipPath = `inset(0 0 ${((1 - wk) * 100).toFixed(2)}% 0)`;
      }
      drawMarkerFill({ x: 382, y: 470, w: 360, h: 32 }, t, T.wHappening - 0.25, T.wNext - 0.1, "#0D5C54", 0.24);
      drawMarkerFill({ x: 382, y: 648, w: 390, h: 32 }, t, T.wNext - 0.25, T.wNow - 0.1, "#D99B26", 0.30);
      drawMarkerFill({ x: 382, y: 844, w: 380, h: 32 }, t, T.wNow - 0.25, T.wBisaya - 0.2, "#0D5C54", 0.24);
      UIK.glowRing(ctxFx, TARGETS.briefEn.langBisayaBtn, t, T.wBisaya - 0.18, T.wMobile - 0.2, "#D99B26", { zoom: 1.8, pad: 6 });

      if (t >= T.wMobile - 0.25) {
        elPhone.style.display = "block";
        const mp = OM.spring(t - (T.wMobile - 0.25), 0.72, 16);
        elPhone.style.transform = `translateX(${OM.lerp(280, 0, mp).toFixed(1)}px) translateZ(36px) scale(${OM.lerp(0.92, 1.0, mp).toFixed(3)})`;
        const pk = RAMP_WHIP(OM.seg(t, T.wMobile + 0.55, T.wMobile + 0.92));
        elPhoneB.style.clipPath = `inset(0 0 ${((1 - pk) * 100).toFixed(2)}% 0)`;
      }
    }

    // Dead-center vector cursor
    const showCur =
      (t >= T.b5Start + 0.1 && t <= T.amendSave + 0.25) ||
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
    if (t < T.b11Start || t >= T.iris2End) {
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
      if (t < row.t0) return `<div class="mq-row" style="opacity:0; transform:translateY(38px)"><div class="mq-check">${checkSvg}</div><span>${row.label}</span></div>`;
      const k = OM.spring(t - row.t0, 0.65, 20);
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

    // Pure flat OneTake circular iris blooms (ZERO opacity cross-fades!)
    let irisP = 0;
    if (t >= T.iris1Start && t < T.iris1End) {
      irisP = OM.seg(t, T.iris1Start, T.iris1End);
    } else if (t >= T.iris2Start && t < T.iris2End) {
      irisP = OM.seg(t, T.iris2Start, T.iris2End);
    }
    drawIrisBloom(irisP, "#0D5C54");
    return true;
  };

  window.__motion = function (t0, t1) {
    const c0 = evalCam3D(t0), c1 = evalCam3D(t1);
    let m = Math.hypot((c1.fx - c0.fx) * c1.zoom, (c1.fy - c0.fy) * c1.zoom) + Math.abs(c1.ry - c0.ry) * 14 + Math.abs(c1.zoom - c0.zoom) * 320;
    if (t0 < 0.7 || (t0 >= T.iris1Start - 0.1 && t0 <= T.iris1End + 0.1)) m = Math.max(m, 64);
    if (t0 >= T.b4CurtainStart && t0 <= T.b4CurtainEnd) m = Math.max(m, 60);
    if (t0 >= T.dockStart && t0 <= T.dockEnd) m = Math.max(m, 52);
    if (t0 >= T.iris2Start && t0 <= T.iris2End + 0.1) m = Math.max(m, 60);
    return Number.isFinite(m) ? m : 0;
  };

  window.VIDEO_CUES = () => CUES;

  async function init() {
    elTypeStar.innerHTML = BRAND.starSvg(56, "#D99B26");
    elTealMark.innerHTML = BRAND.logoMarkSvg(188, "bf-hero");
    elCursor.innerHTML = BRAND.cursorSvg();

    const [linesResp, wordsResp, targetsResp, boxesResp] = await Promise.all([
      fetch("data/lines.json").then((r) => r.json()),
      fetch("data/words.json").then((r) => r.json()),
      fetch("data/targets.json").then((r) => r.json()),
      fetch("assets/papers/paper-boxes.json").then((r) => r.json()),
    ]);

    LINES = linesResp.lines || [];
    WORDS = wordsResp.words || [];
    DUR = Number(linesResp.duration || 67.69);
    TARGETS = targetsResp;
    PAPER_BOXES = boxesResp;

    const imgs = [
      "assets/app/01-home.png", "assets/app/02-vouchers-full.png",
      "assets/app/04-intake-empty.png", "assets/app/06-ledger-intact.png",
      "assets/app/08-assistant-ask.png", "assets/app/09-brief-english-full.png",
      "assets/app/10-brief-bisaya-full.png", "assets/app/11-mobile-brief.png",
      "assets/app/12-mobile-home.png", "assets/papers/summary-misprint.jpg",
      "assets/papers/court-notice-sample.jpg",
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
