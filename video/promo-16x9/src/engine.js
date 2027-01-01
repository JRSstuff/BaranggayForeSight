(function () {
  "use strict";

  const OM = window.OM;
  const UIK = window.UIK;
  const BRAND = window.BF_BRAND;

  const W = 1920;
  const H = 1080;
  const APP_X = 320;
  const APP_Y = 120;
  const APP_W = 1280;

  let LINES = [];
  let TARGETS = null;
  let PAPER_BOXES = null;
  let DUR = 70.38;
  let CUES = [];
  let CAM_KEYS = [];
  let HAND_KNOTS = [];
  let CLICKS = [];
  let T = {}; // named beat times derived straight from lines.json

  const $ = (id) => document.getElementById(id);
  const elLattice = $("lattice-canvas");
  const ctxLat = elLattice.getContext("2d");
  const elWorld = $("world");
  const elAppStage = $("app-stage");
  const elPlateA = $("plate-a");
  const elPlateB = $("plate-b");
  const elBudgetChip = $("budget-edit-chip");
  const elBrandRing = $("brand-beacon-ring");

  const elMisprintWrap = $("paper-misprint-wrap");
  const elMisprintHi = $("misprint-highlight");
  const elMisprintTag = $("misprint-tag");

  const elCourtWrap = $("paper-court-wrap");
  const elScanBeam = $("scan-beam");
  const elRedactLayer = $("redact-layer");
  const elRedactStamp = $("redact-stamp");

  const elPhone = $("phone-frame");
  const elPhoneA = $("phone-plate-a");
  const elPhoneB = $("phone-plate-b");

  const elFxCanvas = $("fx-canvas");
  const ctxFx = elFxCanvas.getContext("2d");

  const elCursor = $("cursor-wrap");
  const elRipple = $("click-ripple");

  const elIntro = $("intro-layer");
  const elIntroStar = $("intro-star");
  const elIntroKicker = $("intro-kicker");
  const elIntroHeadline = $("intro-headline");

  const elCallout = $("callout-pill");
  const elCalloutDot = $("callout-dot");
  const elCalloutText = $("callout-text");

  const elCaptionBar = $("caption-bar");
  const elCaptionText = $("caption-text");

  const elFinale = $("finale-iris");
  const elFinaleMark = $("finale-mark");
  const elFinaleWord = $("finale-wordmark");
  const elFinaleSub = $("finale-sub");
  const elFinaleCredit = $("finale-credit");

  // Map a 1280x800 (or 1280x1320) DOM target rect into world coordinates.
  function wr(r) {
    if (!r) return { x: APP_X + 640, y: APP_Y + 400, w: 80, h: 40 };
    return { x: APP_X + r.x, y: APP_Y + r.y, w: r.w, h: r.h };
  }
  function wc(r) {
    const b = wr(r);
    return [b.x + b.w / 2, b.y + b.h / 2];
  }

  function preloadImg(src) {
    return new Promise((resolve) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => resolve(im);
      im.src = src;
    });
  }

  let curPlateA = "";
  let curPlateB = "";
  function setPlate(el, src, which) {
    if (which === "a" && curPlateA !== src) { el.src = src; curPlateA = src; }
    if (which === "b" && curPlateB !== src) { el.src = src; curPlateB = src; }
  }

  function drawLattice(cam) {
    const g = OM.lattice(cam, { depth: 1.25, spacing: 54, px: 1.6, W, H });
    ctxLat.setTransform(1, 0, 0, 1, 0, 0);
    ctxLat.clearRect(0, 0, W, H);
    ctxLat.setTransform(...g.matrix);
    ctxLat.fillStyle = "rgba(13, 92, 84, 0.14)";
    for (let x = g.x0; x <= g.x1; x += g.spacing) {
      for (let y = g.y0; y <= g.y1; y += g.spacing) {
        ctxLat.beginPath();
        ctxLat.arc(x, y, g.r, 0, Math.PI * 2);
        ctxLat.fill();
      }
    }
    ctxLat.setTransform(1, 0, 0, 1, 0, 0);
  }

  function buildRedactBars() {
    elRedactLayer.innerHTML = "";
    const cw = 576, ch = 1024;
    const reds = PAPER_BOXES.court.redactions;
    reds.forEach((item) => {
      const [nx, ny, nw, nh] = item.box;
      const div = document.createElement("div");
      div.className = "redact-bar";
      div.id = `rb-${item.id}`;
      // Expand slightly so label fits boldly & covers the full text line
      const px = Math.max(4, nx * cw - 10);
      const py = Math.max(4, ny * ch - 4);
      const pw = Math.max(118, nw * cw + 24);
      const ph = Math.max(28, nh * ch + 10);
      div.style.left = `${px}px`;
      div.style.top = `${py}px`;
      div.style.width = `${pw}px`;
      div.style.height = `${ph}px`;
      div.style.transform = `rotate(-2.2deg)`;
      div.textContent = item.label;
      elRedactLayer.appendChild(div);
    });
  }

  function buildTimeline() {
    const byId = Object.fromEntries(LINES.map((l) => [l.id, l]));
    const L = (id) => byId[id] || { start: 0, end: 5 };

    const s1 = L("s1"), s2 = L("s2"), s3 = L("s3"), s4 = L("s4");
    const s5 = L("s5"), s6 = L("s6"), s7 = L("s7"), s8 = L("s8");

    T = {
      s1Start: 0,
      misprintIn: 2.1,
      misprintFocus: 3.1,
      s1End: s2.start - 0.12,

      s2Start: s2.start - 0.12,
      homeBeacon: s2.start + 0.35,
      homeKpiHold: s2.start + 1.15,
      homeUrgentFocus: s2.start + 3.4,
      clickBudget: s2.end - 0.1,

      s3Start: s2.end,
      clickEditLaptop: s3.start + 1.55,
      budgetFlip: s3.start + 2.35,
      dv014Hold: s3.start + 3.15,
      clickAddPaper: s3.end - 0.08,

      s4Start: s3.end,
      clickDropZone: s4.start + 1.15,
      courtDrop: s4.start + 1.35,
      scanStart: s4.start + 2.25,
      scanEnd: s4.start + 5.75,
      slamEmail: s4.start + 3.10,
      slamPhone: s4.start + 3.38,
      slamCase: s4.start + 3.72,
      slamName: s4.start + 4.10,
      stampIn: s4.start + 4.75,
      courtExit: s4.start + 6.4,
      intakeRedactedHold: s4.start + 6.85,
      clickRecords: s4.end - 0.08,

      s5Start: s4.end,
      clickTestTamper: s5.start + 1.85,
      tamperFlip: s5.start + 2.02,
      tamperHold: s5.start + 2.65,
      clickRestore: s5.start + 5.35,
      restoreFlip: s5.start + 5.52,
      clickAssistant: s5.end - 0.08,

      s6Start: s5.end,
      assistTopHold: s6.start + 0.65,
      assistCardFocus: s6.start + 2.65,
      assistWideHold: s6.start + 5.15,
      clickBrief: s6.end - 0.08,

      s7Start: s6.end,
      briefQ1Hold: s7.start + 0.85,
      briefQ23Hold: s7.start + 3.15,
      clickBisaya: s7.start + 5.25,
      briefBisayaFlip: s7.start + 5.42,
      phoneIn: s7.start + 6.25,
      phoneSwapHome: s7.start + 7.75,

      s8Start: s8.start - 0.12,
      irisDone: s8.start + 0.62,
      end: DUR,
    };

    // Exact DOM-measured centers for dead-center clicks
    const cNavBudget = wc(TARGETS.home.navBudget);
    const cEditLaptop = wc(TARGETS.vouchersBefore.editLaptopBtn);
    const cNavIntake = wc(TARGETS.vouchersAfter.navIntake);
    const cDropZone = wc(TARGETS.intakeEmpty.dropZone);
    const cNavRecords = wc(TARGETS.intakeRedacted.navRecords);
    const cTestTamper = wc(TARGETS.ledgerIntact.testTamperBtn);
    const cRestore = wc(TARGETS.ledgerTampered.restoreBtn);
    const cNavAssistant = wc(TARGETS.ledgerTampered.navAssistant);
    const cNavBrief = wc(TARGETS.assistant.navBrief);
    const cBisaya = wc(TARGETS.briefEn.langBisayaBtn);

    // Pure 2D camera keyframes (dead-still on every read window!)
    CAM_KEYS = [
      // s1: intro & real sanitized misprint paper zoomed straight onto 80,000.00
      { t: 0.0, x: 960, y: 540, zoom: 1.0 },
      { t: T.misprintIn, x: 960, y: 540, zoom: 1.0 },
      { t: T.misprintFocus, x: 985, y: 615, zoom: 1.38, curve: OM.ease.expoOut },
      { t: T.s1End - 0.1, x: 985, y: 615, zoom: 1.38 },

      // s2: real Home dashboard (dead-still KPI + urgent card hold)
      { t: T.s2Start + 0.55, x: 960, y: 520, zoom: 1.04, curve: OM.ease.expoInOut },
      { t: T.homeKpiHold, x: 960, y: 490, zoom: 1.16, curve: OM.ease.cubicInOut },
      { t: T.homeUrgentFocus - 0.35, x: 960, y: 490, zoom: 1.16 },
      { t: T.homeUrgentFocus + 0.35, x: 890, y: 660, zoom: 1.32, curve: OM.ease.cubicInOut },
      { t: T.clickBudget - 0.55, x: 890, y: 660, zoom: 1.32 },
      { t: T.clickBudget - 0.05, x: 640, y: 460, zoom: 1.10, curve: OM.ease.cubicInOut },

      // s3: real Vouchers -> click Edit laptop budget -> whip to DV-2026-014 Outdated & over
      { t: T.s3Start + 0.45, x: 1020, y: 420, zoom: 1.24, curve: OM.ease.cubicInOut },
      { t: T.budgetFlip - 0.05, x: 1020, y: 420, zoom: 1.24 },
      { t: T.dv014Hold, x: 1045, y: 785, zoom: 1.48, curve: OM.ease.expoOut },
      { t: T.clickAddPaper - 0.75, x: 1045, y: 785, zoom: 1.48 },
      { t: T.clickAddPaper - 0.12, x: 740, y: 420, zoom: 1.05, curve: OM.ease.cubicInOut },

      // s4: real Add paper -> dramatic court notice photo drop + RA 10173 redaction -> real Privacy check
      { t: T.s4Start + 0.45, x: 960, y: 515, zoom: 1.06, curve: OM.ease.cubicInOut },
      { t: T.courtDrop + 0.25, x: 960, y: 460, zoom: 1.12, curve: OM.ease.cubicInOut },
      { t: T.slamEmail - 0.15, x: 960, y: 390, zoom: 1.46, curve: OM.ease.cubicInOut },
      { t: T.stampIn, x: 960, y: 390, zoom: 1.46 },
      { t: T.courtExit - 0.1, x: 960, y: 520, zoom: 1.04, curve: OM.ease.cubicInOut },
      { t: T.intakeRedactedHold, x: 1045, y: 385, zoom: 1.32, curve: OM.ease.cubicInOut },
      { t: T.clickRecords - 0.65, x: 1045, y: 385, zoom: 1.32 },
      { t: T.clickRecords - 0.1, x: 640, y: 480, zoom: 1.08, curve: OM.ease.cubicInOut },

      // s5: real Records -> Test tamper -> crimson banner & Changed row -> Restore
      { t: T.s5Start + 0.45, x: 1020, y: 400, zoom: 1.14, curve: OM.ease.cubicInOut },
      { t: T.tamperHold, x: 1025, y: 515, zoom: 1.24, curve: OM.ease.cubicInOut },
      { t: T.clickRestore - 0.55, x: 1025, y: 515, zoom: 1.24 },
      { t: T.restoreFlip + 0.55, x: 1020, y: 400, zoom: 1.12, curve: OM.ease.cubicInOut },
      { t: T.clickAssistant - 0.08, x: 680, y: 485, zoom: 1.06, curve: OM.ease.cubicInOut },

      // s6: real AI Assistant chat -> Checked vouchers + DV-2026-018 highlight card
      { t: T.s6Start + 0.45, x: 980, y: 495, zoom: 1.18, curve: OM.ease.cubicInOut },
      { t: T.assistCardFocus - 0.25, x: 980, y: 495, zoom: 1.18 },
      { t: T.assistCardFocus + 0.35, x: 935, y: 540, zoom: 1.44, curve: OM.ease.cubicInOut },
      { t: T.assistWideHold - 0.45, x: 935, y: 540, zoom: 1.44 },
      { t: T.assistWideHold + 0.35, x: 980, y: 440, zoom: 1.08, curve: OM.ease.cubicInOut },
      { t: T.clickBrief - 0.08, x: 740, y: 500, zoom: 1.04, curve: OM.ease.cubicInOut },

      // s7: FULL 1-page A4 Brief (1280x1320 plate) pan through ALL 3 questions -> click Bisaya -> mobile phone companion
      { t: T.briefQ1Hold, x: 1060, y: 590, zoom: 1.24, curve: OM.ease.cubicInOut },
      { t: T.briefQ23Hold - 0.55, x: 1060, y: 590, zoom: 1.24 },
      { t: T.briefQ23Hold + 0.35, x: 1060, y: 925, zoom: 1.22, curve: OM.ease.cubicInOut },
      { t: T.clickBisaya - 0.75, x: 1060, y: 925, zoom: 1.22 },
      { t: T.clickBisaya - 0.15, x: 1080, y: 430, zoom: 1.12, curve: OM.ease.cubicInOut },
      { t: T.phoneIn - 0.25, x: 1080, y: 430, zoom: 1.12 },
      { t: T.phoneIn + 0.55, x: 1175, y: 585, zoom: 0.84, curve: OM.ease.expoOut },
      { t: T.s8Start, x: 1175, y: 585, zoom: 0.84 },
    ];

    // Continuous cursor spline targeting EXACT dead-center coordinates from targets.json
    HAND_KNOTS = [
      { t: T.s2Start + 2.2, x: 920, y: 610 },
      { t: T.clickBudget - 0.08, x: cNavBudget[0], y: cNavBudget[1] },
      { t: T.clickBudget + 0.18, x: cNavBudget[0], y: cNavBudget[1] },
      { t: T.clickEditLaptop - 0.08, x: cEditLaptop[0], y: cEditLaptop[1] },
      { t: T.clickEditLaptop + 0.20, x: cEditLaptop[0], y: cEditLaptop[1] },
      { t: T.dv014Hold + 0.8, x: 1080, y: 810 },
      { t: T.clickAddPaper - 0.08, x: cNavIntake[0], y: cNavIntake[1] },
      { t: T.clickAddPaper + 0.18, x: cNavIntake[0], y: cNavIntake[1] },
      { t: T.clickDropZone - 0.08, x: cDropZone[0], y: cDropZone[1] },
      { t: T.clickDropZone + 0.18, x: cDropZone[0], y: cDropZone[1] },
      { t: T.intakeRedactedHold + 1.4, x: 980, y: 380 },
      { t: T.clickRecords - 0.08, x: cNavRecords[0], y: cNavRecords[1] },
      { t: T.clickRecords + 0.18, x: cNavRecords[0], y: cNavRecords[1] },
      { t: T.clickTestTamper - 0.08, x: cTestTamper[0], y: cTestTamper[1] },
      { t: T.clickTestTamper + 0.18, x: cTestTamper[0], y: cTestTamper[1] },
      { t: T.clickRestore - 0.08, x: cRestore[0], y: cRestore[1] },
      { t: T.clickRestore + 0.18, x: cRestore[0], y: cRestore[1] },
      { t: T.clickAssistant - 0.08, x: cNavAssistant[0], y: cNavAssistant[1] },
      { t: T.clickAssistant + 0.18, x: cNavAssistant[0], y: cNavAssistant[1] },
      { t: T.assistWideHold + 0.5, x: 1020, y: 310 },
      { t: T.clickBrief - 0.08, x: cNavBrief[0], y: cNavBrief[1] },
      { t: T.clickBrief + 0.18, x: cNavBrief[0], y: cNavBrief[1] },
      { t: T.clickBisaya - 0.08, x: cBisaya[0], y: cBisaya[1] },
      { t: T.clickBisaya + 0.22, x: cBisaya[0], y: cBisaya[1] },
    ];

    CLICKS = [
      T.clickBudget,
      T.clickEditLaptop,
      T.clickAddPaper,
      T.clickDropZone,
      T.clickRecords,
      T.clickTestTamper,
      T.clickRestore,
      T.clickAssistant,
      T.clickBrief,
      T.clickBisaya,
    ];

    CUES = [
      { t: 0.15, type: "whoosh" },
      { t: T.misprintIn, type: "whoosh" },
      { t: T.misprintFocus, type: "alert" },
      { t: T.s2Start + 0.1, type: "whoosh" },
      { t: T.clickBudget, type: "click" },
      { t: T.clickEditLaptop, type: "click" },
      { t: T.budgetFlip, type: "alert" },
      { t: T.clickAddPaper, type: "click" },
      { t: T.clickDropZone, type: "click" },
      { t: T.courtDrop, type: "snap" },
      { t: T.scanStart, type: "scan" },
      { t: T.slamEmail, type: "snap" },
      { t: T.slamPhone, type: "snap" },
      { t: T.slamCase, type: "snap" },
      { t: T.slamName, type: "snap" },
      { t: T.stampIn, type: "chime" },
      { t: T.clickRecords, type: "click" },
      { t: T.clickTestTamper, type: "click" },
      { t: T.tamperFlip, type: "alert" },
      { t: T.clickRestore, type: "click" },
      { t: T.restoreFlip, type: "chime" },
      { t: T.clickAssistant, type: "click" },
      { t: T.assistCardFocus, type: "pop" },
      { t: T.clickBrief, type: "click" },
      { t: T.clickBisaya, type: "click" },
      { t: T.briefBisayaFlip, type: "sparkle" },
      { t: T.phoneIn, type: "whoosh" },
      { t: T.s8Start, type: "whoosh" },
      { t: T.irisDone + 0.2, type: "chime" },
    ];
  }

  function renderIntro(t) {
    if (t >= T.misprintIn + 0.35) {
      elIntro.style.display = "none";
      return;
    }
    elIntro.style.display = "flex";
    const fadeOut = 1 - OM.sstep(T.misprintIn - 0.15, T.misprintIn + 0.30, t);
    elIntro.style.opacity = String(fadeOut);

    // Macro zoom-out kinetic hook on headline words
    const kZoom = OM.ease.expoOut(OM.seg(t, 0.0, 0.65));
    const macroScale = OM.lerp(2.4, 1.0, kZoom);
    elIntroHeadline.style.transform = `scale(${macroScale.toFixed(4)})`;

    elIntroKicker.textContent = "PHILIPPINE BARANGAY BUDGETS";
    const kK = OM.wordRise(t, 0.04, { dist: 18, s0: 0.92 });
    elIntroKicker.style.opacity = String(kK.op);
    elIntroKicker.style.transform = `translateY(${kK.y.toFixed(1)}px)`;

    const words = [
      { txt: "One", t0: 0.08, cls: "" },
      { txt: "budget", t0: 0.18, cls: "accent" },
      { txt: "edit.", t0: 0.28, cls: "accent" },
      { txt: "One", t0: 0.56, cls: "" },
      { txt: "audit", t0: 0.68, cls: "warn" },
      { txt: "finding.", t0: 0.80, cls: "warn" },
    ];
    elIntroHeadline.innerHTML = words
      .map((w) => {
        const r = OM.wordRise(t, w.t0, { dist: 28, s0: 0.88 });
        const blur = Math.max(0, (1 - r.op) * 6);
        return `<span class="word ${w.cls}" style="opacity:${r.op.toFixed(3)}; transform:translateY(${r.y.toFixed(1)}px) scale(${r.s.toFixed(3)}); filter:${blur > 0.2 ? `blur(${blur.toFixed(1)}px)` : "none"}">${w.txt}</span>`;
      })
      .join("");

    // Curved 4-point beacon star arc
    const sp = OM.seg(t, 0.05, 1.3);
    if (sp > 0 && sp < 1) {
      elIntroStar.style.display = "block";
      const ang = OM.lerp(-2.5, -0.45, OM.ease.cubicOut(sp));
      const sx = 960 + Math.cos(ang) * 560;
      const sy = 560 + Math.sin(ang) * 260;
      elIntroStar.style.left = `${sx.toFixed(1)}px`;
      elIntroStar.style.top = `${sy.toFixed(1)}px`;
      elIntroStar.style.transform = `translate(-50%, -50%) rotate(${(sp * 220).toFixed(1)}deg) scale(${(Math.sin(sp * Math.PI) * 1.15).toFixed(3)})`;
    } else {
      elIntroStar.style.display = "none";
    }
  }

  function renderMisprintPaper(t) {
    if (t < T.misprintIn - 0.1 || t > T.s2Start + 0.55) {
      elMisprintWrap.style.display = "none";
      return;
    }
    elMisprintWrap.style.display = "block";
    const enter = OM.ease.expoOut(OM.seg(t, T.misprintIn - 0.05, T.misprintIn + 0.55));
    const exit = OM.sstep(T.s2Start - 0.05, T.s2Start + 0.45, t);
    const y = OM.lerp(420, -40, enter) - exit * 120;
    const rot = OM.lerp(-9, -2.5, enter);
    elMisprintWrap.style.opacity = String(Math.min(1, enter * 2) * (1 - exit));
    elMisprintWrap.style.transform = `translateY(${y.toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(${OM.lerp(0.92, 1.0, enter).toFixed(3)})`;

    // Exact misprint box from paper-boxes.json on 640x1138 card
    const [nx, ny, nw, nh] = PAPER_BOXES.summary.misprintRow;
    const hOn = OM.seg(t, T.misprintFocus - 0.15, T.misprintFocus + 0.25);
    if (hOn > 0) {
      elMisprintHi.style.display = "block";
      elMisprintHi.style.left = `${(nx * 640 - 6).toFixed(1)}px`;
      elMisprintHi.style.top = `${(ny * 1138 - 4).toFixed(1)}px`;
      elMisprintHi.style.width = `${(nw * 640 + 12).toFixed(1)}px`;
      elMisprintHi.style.height = `${(nh * 1138 + 8).toFixed(1)}px`;
      elMisprintHi.style.opacity = String(hOn);

      elMisprintTag.style.display = "flex";
      elMisprintTag.style.left = "50%";
      elMisprintTag.style.top = `${(ny * 1138 - 94).toFixed(1)}px`;
      elMisprintTag.style.border = "2px solid #FF5449";
      elMisprintTag.style.transform = `translateX(-50%) scale(${OM.lerp(0.88, 1.0, OM.ease.expoOut(hOn)).toFixed(3)})`;
      elMisprintTag.style.opacity = String(hOn);
    } else {
      elMisprintHi.style.display = "none";
      elMisprintTag.style.display = "none";
    }
  }

  function renderCourtNotice(t) {
    if (t < T.courtDrop - 0.1 || t > T.courtExit + 0.5) {
      elCourtWrap.style.display = "none";
      return;
    }
    elCourtWrap.style.display = "block";
    const enter = OM.spring(t - T.courtDrop, 0.72, 16);
    const exit = OM.ease.expoIn(OM.seg(t, T.courtExit, T.courtExit + 0.42));
    const y = OM.lerp(360, 0, enter) - exit * 260;
    const scale = OM.lerp(0.78, 1.0, enter) * OM.lerp(1.0, 0.72, exit);
    const rot = OM.lerp(-5, 0.6, Math.min(1, enter)) + exit * 4;
    elCourtWrap.style.opacity = String(Math.min(1, Math.max(0, enter * 2.2)) * (1 - exit));
    elCourtWrap.style.transform = `translateY(${y.toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(3)})`;

    // Glowing AI vision scan beam sweeping vertically across real court notice photo
    const sp = OM.seg(t, T.scanStart, T.scanEnd);
    if (sp > 0 && sp < 1) {
      elScanBeam.style.display = "block";
      elScanBeam.style.top = `${(sp * 1024).toFixed(1)}px`;
      elScanBeam.style.opacity = String(Math.min(1, sp * 8) * Math.min(1, (1 - sp) * 8));
    } else {
      elScanBeam.style.display = "none";
    }

    // 4 high-impact RA 10173 redaction slams directly over the exact photo fields!
    const slamTimes = {
      email: T.slamEmail,
      phone: T.slamPhone,
      caseNo: T.slamCase,
      name: T.slamName,
    };
    for (const item of PAPER_BOXES.court.redactions) {
      const bar = $(`rb-${item.id}`);
      if (!bar) continue;
      const ts = slamTimes[item.id] ?? T.slamEmail;
      if (t >= ts) {
        bar.style.display = "flex";
        const k = OM.ease.expoOut(OM.seg(t, ts, ts + 0.22));
        const sc = OM.lerp(1.45, 1.0, k);
        bar.style.opacity = String(Math.min(1, k * 2.5));
        bar.style.transform = `rotate(-2.2deg) scale(${sc.toFixed(3)})`;
      } else {
        bar.style.display = "none";
      }
    }

    if (t >= T.stampIn) {
      const sk = OM.spring(t - T.stampIn, 0.6, 22);
      elRedactStamp.style.display = "block";
      elRedactStamp.style.opacity = String(Math.min(1, sk * 2));
      elRedactStamp.style.transform = `translateX(-50%) scale(${OM.lerp(1.3, 1.0, sk).toFixed(3)})`;
    } else {
      elRedactStamp.style.display = "none";
    }
  }

  function renderAppStage(t) {
    if (t < T.s2Start - 0.1 || t > T.irisDone + 0.1) {
      elAppStage.style.display = "none";
      return;
    }
    elAppStage.style.display = "block";
    const enter = OM.sstep(T.s2Start, T.s2Start + 0.48, t);
    elAppStage.style.opacity = String(enter);

    // Tall 1320px height only during the FULL 1-page A4 Brief (s7)
    const isBrief = t >= T.s7Start;
    elAppStage.style.height = isBrief ? "1320px" : "800px";

    // Select active real 2x Retina plate(s)
    elPlateB.style.opacity = "0";
    elBudgetChip.style.display = "none";
    elBrandRing.style.display = "none";

    if (t < T.s3Start) {
      setPlate(elPlateA, "assets/app/01-home.png", "a");
      // Pulse top-left brand logo beacon in s2
      if (t >= T.homeBeacon && t <= T.homeBeacon + 1.8) {
        elBrandRing.style.display = "block";
        const bp = (t - T.homeBeacon) / 1.8;
        elBrandRing.style.opacity = String(Math.sin(bp * Math.PI));
      }
    } else if (t < T.budgetFlip) {
      setPlate(elPlateA, "assets/app/02-vouchers-before.png", "a");
      if (t >= T.clickEditLaptop + 0.08) {
        const ck = OM.ease.expoOut(OM.seg(t, T.clickEditLaptop + 0.08, T.clickEditLaptop + 0.32));
        const btn = TARGETS.vouchersBefore.editLaptopBtn;
        elBudgetChip.style.display = "flex";
        elBudgetChip.style.left = `${(btn.x - 105).toFixed(1)}px`;
        elBudgetChip.style.top = `${(btn.y + 46).toFixed(1)}px`;
        elBudgetChip.style.opacity = String(ck);
        elBudgetChip.style.transform = `scale(${OM.lerp(0.84, 1.0, ck).toFixed(3)})`;
      }
    } else if (t < T.s4Start) {
      setPlate(elPlateA, "assets/app/03-vouchers-after.png", "a");
    } else if (t < T.courtExit) {
      setPlate(elPlateA, "assets/app/04-intake-empty.png", "a");
    } else if (t < T.s5Start) {
      setPlate(elPlateA, "assets/app/05-intake-redacted.png", "a");
    } else if (t < T.tamperFlip) {
      setPlate(elPlateA, "assets/app/06-ledger-intact.png", "a");
    } else if (t < T.restoreFlip) {
      setPlate(elPlateA, "assets/app/07-ledger-tampered.png", "a");
    } else if (t < T.s6Start) {
      setPlate(elPlateA, "assets/app/06-ledger-intact.png", "a");
    } else if (t < T.s7Start) {
      setPlate(elPlateA, "assets/app/08-assistant-ask.png", "a");
    } else if (t < T.briefBisayaFlip) {
      setPlate(elPlateA, "assets/app/09-brief-english-full.png", "a");
    } else {
      setPlate(elPlateA, "assets/app/09-brief-english-full.png", "a");
      setPlate(elPlateB, "assets/app/10-brief-bisaya-full.png", "b");
      const fk = OM.seg(t, T.briefBisayaFlip, T.briefBisayaFlip + 0.25);
      elPlateB.style.opacity = String(fk);
    }
  }

  function renderPhone(t) {
    if (t < T.phoneIn - 0.1 || t > T.irisDone + 0.1) {
      elPhone.style.display = "none";
      return;
    }
    elPhone.style.display = "block";
    const enter = OM.spring(t - T.phoneIn, 0.72, 16);
    const x = OM.lerp(240, 0, enter);
    elPhone.style.opacity = String(Math.min(1, enter * 2));
    elPhone.style.transform = `translateX(${x.toFixed(1)}px) scale(${OM.lerp(0.92, 1.0, enter).toFixed(3)})`;
    const swap = OM.seg(t, T.phoneSwapHome, T.phoneSwapHome + 0.28);
    elPhoneB.style.opacity = String(swap);
  }

  function renderHighlights(t, cam) {
    ctxFx.setTransform(1, 0, 0, 1, 0, 0);
    ctxFx.clearRect(0, 0, 2400, 2200);
    const z = cam.zoom;

    // 1. s2 Home KPI & Urgent card
    UIK.glowRing(ctxFx, wr(TARGETS.homeCards.budgetCard), t, T.homeKpiHold, T.homeUrgentFocus - 0.25, "#0D5C54", { zoom: z, pad: 6 });
    UIK.glowRing(ctxFx, wr(TARGETS.homeCards.attentionCard), t, T.homeKpiHold + 0.15, T.homeUrgentFocus - 0.25, "#BA1A1A", { zoom: z, pad: 6 });
    UIK.glowRing(ctxFx, { x: APP_X + 292, y: APP_Y + 465, w: 616, h: 170 }, t, T.homeUrgentFocus + 0.05, T.clickBudget - 0.25, "#BA1A1A", { zoom: z, pad: 6 });

    // 2. s3 Edit button highlight + DV-2026-014 Outdated & over
    UIK.glowRing(ctxFx, wr(TARGETS.vouchersBefore.editLaptopBtn), t, T.clickEditLaptop - 0.25, T.budgetFlip - 0.1, "#D99B26", { zoom: z, pad: 6 });
    UIK.glowRing(ctxFx, wr(TARGETS.vouchersAfter.dv014Row), t, T.dv014Hold - 0.05, T.clickAddPaper - 0.2, "#BA1A1A", { zoom: z, pad: 5 });

    // 3. s4 Intake redacted "Personal info hidden" green box
    UIK.glowRing(ctxFx, { x: APP_X + 762, y: APP_Y + 128, w: 468, h: 205 }, t, T.intakeRedactedHold, T.clickRecords - 0.25, "#0D5C54", { zoom: z, pad: 6 });

    // 4. s5 Tamper banner + Changed row
    UIK.glowRing(ctxFx, { x: APP_X + 286, y: APP_Y + 150, w: 956, h: 98 }, t, T.tamperHold - 0.1, T.clickRestore - 0.25, "#BA1A1A", { zoom: z, pad: 5 });
    UIK.glowRing(ctxFx, wr(TARGETS.ledgerTampered.changedRow), t, T.tamperHold + 0.15, T.clickRestore - 0.25, "#BA1A1A", { zoom: z, pad: 4 });

    // 5. s6 AI Assistant highlight card + Checked vouchers pill
    UIK.glowRing(ctxFx, wr(TARGETS.assistant.checkedPill), t, T.assistCardFocus - 0.1, T.assistWideHold - 0.25, "#0D5C54", { zoom: z, pad: 4 });
    UIK.glowRing(ctxFx, wr(TARGETS.assistant.highlightCard), t, T.assistCardFocus + 0.1, T.assistWideHold - 0.15, "#BA1A1A", { zoom: z, pad: 6 });

    // 6. s7 FULL 1-page A4 Brief (all 3 questions highlighted cleanly!)
    UIK.glowRing(ctxFx, { x: APP_X + 375, y: APP_Y + 468, w: 778, h: 162 }, t, T.briefQ1Hold, T.briefQ23Hold - 0.25, "#0D5C54", { zoom: z, pad: 5 });
    UIK.glowRing(ctxFx, { x: APP_X + 375, y: APP_Y + 646, w: 778, h: 185 }, t, T.briefQ23Hold + 0.05, T.clickBisaya - 0.35, "#D99B26", { zoom: z, pad: 5 });
    UIK.glowRing(ctxFx, { x: APP_X + 375, y: APP_Y + 842, w: 778, h: 214 }, t, T.briefQ23Hold + 0.35, T.clickBisaya - 0.35, "#0D5C54", { zoom: z, pad: 5 });
  }

  function renderCursor(t) {
    // Show cursor only from s2 through s7 Bisaya click (hide during intro, paper scan, and finale)
    const inScan = t >= T.courtDrop && t <= T.courtExit + 0.2;
    if (t < T.s2Start + 2.0 || t > T.phoneIn + 0.3 || inScan) {
      elCursor.style.display = "none";
      elRipple.style.display = "none";
      return;
    }
    elCursor.style.display = "block";
    const c = OM.cursor(t, HAND_KNOTS, CLICKS, { down: 0.84, hold: 0.12 });
    elCursor.style.transform = `translate(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px) scale(${c.s.toFixed(3)})`;

    // Crisp concentric click ripple
    let showRipple = false;
    for (const tc of CLICKS) {
      const dt = t - tc;
      if (dt >= 0 && dt <= 0.36) {
        const k = dt / 0.36;
        showRipple = true;
        elRipple.style.display = "block";
        elRipple.style.left = `${c.x.toFixed(1)}px`;
        elRipple.style.top = `${c.y.toFixed(1)}px`;
        elRipple.style.opacity = String((1 - k) * 0.9);
        elRipple.style.transform = `scale(${(0.3 + k * 1.45).toFixed(3)})`;
        break;
      }
    }
    if (!showRipple) elRipple.style.display = "none";
  }

  function renderCallout(t) {
    const items = [
      { t0: T.s2Start + 0.1, t1: T.s3Start - 0.15, label: "AI-assisted offline radar · Real Home dashboard", dot: "#0D5C54" },
      { t0: T.s3Start, t1: T.s4Start - 0.15, label: "Mid-year budget cut flags DV-2026-014 automatically", dot: "#BA1A1A" },
      { t0: T.s4Start, t1: T.s5Start - 0.15, label: "AI photo scan + automatic RA 10173 redaction", dot: "#D99B26" },
      { t0: T.s5Start, t1: T.s6Start - 0.15, label: "Tamper-evident record fingerprint · One-click check", dot: "#0D5C54" },
      { t0: T.s6Start, t1: T.s7Start - 0.15, label: "AI assistant · English, Bisaya & Tagalog", dot: "#0D5C54" },
      { t0: T.s7Start, t1: T.s8Start - 0.05, label: "Complete 1-page A4 brief · Desktop & mobile", dot: "#D99B26" },
    ];
    const active = items.find((i) => t >= i.t0 && t < i.t1);
    if (!active) {
      elCallout.style.display = "none";
      return;
    }
    const enter = OM.ease.expoOut(OM.seg(t, active.t0, active.t0 + 0.35));
    const exit = OM.sstep(active.t1 - 0.25, active.t1, t);
    elCallout.style.display = "flex";
    elCalloutDot.style.background = active.dot;
    elCalloutText.textContent = active.label;
    elCallout.style.opacity = String(enter * (1 - exit));
    elCallout.style.transform = `translateX(-50%) translateY(${OM.lerp(-18, 0, enter).toFixed(1)}px)`;
  }

  function renderCaption(t) {
    if (t < 0.25 || t >= T.s8Start) {
      elCaptionBar.style.display = "none";
      return;
    }
    const active = LINES.find((l) => t >= l.start - 0.08 && t <= l.end + 0.18);
    if (!active) {
      elCaptionBar.style.display = "none";
      return;
    }
    elCaptionBar.style.display = "flex";
    elCaptionText.textContent = active.text;
    const op = OM.sstep(active.start - 0.08, active.start + 0.14, t) * (1 - OM.sstep(active.end, active.end + 0.18, t));
    elCaptionBar.style.opacity = String(op);
  }

  function renderFinale(t) {
    if (t < T.s8Start) {
      elFinale.style.display = "none";
      return;
    }
    elFinale.style.display = "flex";
    const ir = OM.ease.expoInOut(OM.seg(t, T.s8Start, T.irisDone));
    const radiusPct = ir * 142;
    elFinale.style.clipPath = ir < 0.999 ? `circle(${radiusPct.toFixed(2)}% at 50% 50%)` : "none";

    const m = OM.spring(t - (T.s8Start + 0.28), 0.68, 18);
    elFinaleMark.style.opacity = String(Math.min(1, m * 2));
    elFinaleMark.style.transform = `scale(${OM.lerp(0.65, 1.0, m).toFixed(3)})`;

    const w = OM.wordRise(t, T.s8Start + 0.48, { dist: 22, s0: 0.94 });
    elFinaleWord.style.opacity = String(w.op);
    elFinaleWord.style.transform = `translateY(${w.y.toFixed(1)}px) scale(${w.s.toFixed(3)})`;

    const s = OM.wordRise(t, T.s8Start + 0.72, { dist: 16, s0: 0.96 });
    elFinaleSub.style.opacity = String(s.op);
    elFinaleSub.style.transform = `translateY(${s.y.toFixed(1)}px)`;

    const c = OM.wordRise(t, T.s8Start + 0.98, { dist: 14, s0: 0.96 });
    elFinaleCredit.style.opacity = String(c.op);
    elFinaleCredit.style.transform = `translateY(${c.y.toFixed(1)}px)`;
  }

  window.RENDER_AT = function (rawT) {
    const t = OM.clamp(rawT, 0, DUR);
    const cam = OM.camera(t, CAM_KEYS, { W, H });
    const M = OM.view(cam, { W, H, depth: 0 });
    elWorld.style.transform = `matrix(${M.join(",")})`;
    drawLattice(cam);

    renderIntro(t);
    renderMisprintPaper(t);
    renderAppStage(t);
    renderCourtNotice(t);
    renderPhone(t);
    renderHighlights(t, cam);
    renderCursor(t);
    renderCallout(t);
    renderCaption(t);
    renderFinale(t);
    return true;
  };

  // Shutter motion blur travel estimator (OneTake OM.screenTravel)
  window.__motion = function (t0, t1) {
    const tm = (t0 + t1) / 2;
    const c0 = OM.camera(t0, CAM_KEYS, { W, H });
    const c1 = OM.camera(t1, CAM_KEYS, { W, H });
    const cm = OM.camera(tm, CAM_KEYS, { W, H });
    let travel = OM.screenTravel(c0, c1, cm, { W, H });
    // Account for fast intro macro zoom, paper drops, & redaction slams
    if (t0 < 0.7) travel = Math.max(travel, 64);
    if (t0 >= T.misprintIn - 0.1 && t0 <= T.misprintIn + 0.5) travel = Math.max(travel, 54);
    if (t0 >= T.courtDrop - 0.1 && t0 <= T.courtDrop + 0.5) travel = Math.max(travel, 54);
    if (t0 >= T.phoneIn - 0.1 && t0 <= T.phoneIn + 0.5) travel = Math.max(travel, 48);
    if (t0 >= T.s8Start && t0 <= T.irisDone) travel = Math.max(travel, 58);
    return Number.isFinite(travel) ? travel : 0;
  };

  window.VIDEO_CUES = () => CUES;

  async function init() {
    elIntroStar.innerHTML = BRAND.starSvg(54, "#D99B26");
    elCursor.innerHTML = BRAND.cursorSvg();
    elFinaleMark.innerHTML = BRAND.logoMarkSvg(144);

    const [linesResp, targetsResp, boxesResp] = await Promise.all([
      fetch("data/lines.json").then((r) => r.json()),
      fetch("data/targets.json").then((r) => r.json()),
      fetch("assets/papers/paper-boxes.json").then((r) => r.json()),
    ]);

    LINES = linesResp.lines || [];
    DUR = Number(linesResp.duration || 70.38);
    TARGETS = targetsResp;
    PAPER_BOXES = boxesResp;

    const appAssets = [
      "assets/app/01-home.png",
      "assets/app/02-vouchers-before.png",
      "assets/app/03-vouchers-after.png",
      "assets/app/04-intake-empty.png",
      "assets/app/05-intake-redacted.png",
      "assets/app/06-ledger-intact.png",
      "assets/app/07-ledger-tampered.png",
      "assets/app/08-assistant-ask.png",
      "assets/app/09-brief-english-full.png",
      "assets/app/10-brief-bisaya-full.png",
      "assets/app/11-mobile-brief.png",
      "assets/app/12-mobile-home.png",
      "assets/papers/summary-misprint.jpg",
      "assets/papers/court-notice-sample.jpg",
    ];
    await Promise.all([document.fonts.ready, ...appAssets.map(preloadImg)]);

    buildRedactBars();
    buildTimeline();

    window.VIDEO_META = { duration: DUR, width: W, height: H, fps: 30, beatTimes: T };
    window.RENDER_AT(0);
    window.VIDEO_READY = true;
  }

  init().catch((err) => {
    console.error("Failed to initialize BarangayForesight promo stage:", err);
  });
})();
