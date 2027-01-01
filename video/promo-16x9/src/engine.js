(function () {
  "use strict";

  const OM = window.OM;
  const BRAND = window.BF_BRAND;

  const W = 1920;
  const H = 1080;

  // True After Effects-style speed-ramp curves
  const RAMP_WHIP = OM.bezier(0.83, 0, 0.17, 1);
  const RAMP_SILK = OM.bezier(0.22, 1, 0.36, 1);
  const RAMP_GLIDE = OM.bezier(0.65, 0, 0.35, 1);

  let LINES = [];
  let WORDS = [];
  let TARGETS = null;
  let PAPER_BOXES = null;
  let DUR = 60.04;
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

  const elMisprint = $("paper-misprint-wrap");
  const elMisprintMarker = $("misprint-marker");

  const elOffline = $("offline-stage");
  const elWifiPill = $("wifi-pill");
  const elWifiLabel = $("wifi-label");
  const elWfSlash = $("wf-slash");
  const elWf1 = $("wf-1"), elWf2 = $("wf-2"), elWf3 = $("wf-3");
  const elOfflineFill = $("offline-bar-fill");
  const elOfflinePct = $("offline-pct");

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
  const elSavedPill = $("redacted-saved-pill");

  const elSeal = $("seal-chain-stage");
  const elScBtn = $("sc-check-btn");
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
  const elPhone = $("phone-frame");
  const elPhoneB = $("phone-b");

  const elCursor = $("cursor-wrap");
  const elRipple = $("click-ripple");
  const elTypeLayer = $("type-layer");
  const elTypeStar = $("type-star");
  const elTypeHead = $("type-headline");
  const elWipe = $("wipe-canvas");
  const ctxWipe = elWipe.getContext("2d");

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

  function applyCam3D(c) {
    const tx = (640 - c.fx) * c.zoom + c.ox;
    const ty = (400 - c.fy) * c.zoom + c.oy;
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

  function drawIrisBloom(progress, color = "#0D5C54") {
    ctxWipe.clearRect(0, 0, W, H);
    if (progress <= 0.001 || progress >= 0.999) return;
    const r = Math.hypot(W / 2, H / 2) * 1.06 * RAMP_WHIP(progress);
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
      div.textContent = "REDACTED";
      elRedactLayer.appendChild(div);
    });
  }

  function drawMarker(ctx, rect, t, t0, t1, color, alpha = 0.24) {
    if (t < t0 || t > t1 + 0.3) return;
    const k = RAMP_SILK(OM.seg(t, t0, t0 + 0.30));
    const fade = 1 - OM.seg(t, t1, t1 + 0.30);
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
      v1Start: 0.0,
      wWrong: wordAt(/logbooks|spreadsheets/i, v1.start, 2.3),
      wAudit: wordAt(/audit/i, v1.start, 5.5),

      v2Start: v2.start,
      wCatch: wordAt(/catch/i, v2.start, 7.6),
      iris1Start: v2.end - 0.34,
      iris1End: v3.start + 0.06,

      v3Drop: v3.start,
      wBF: wordAt(/foresight|barang|bering/i, v3.start, 10.2),

      v4Start: v4.start - 0.12,
      curtainEnd: v4.start + 0.42,
      wWifi: wordAt(/wi-?fi|drop/i, v4.start, 15.0),
      v4End: v5.start - 0.10,

      v5Start: v5.start - 0.10,
      wLower: wordAt(/lower/i, v5.start, 16.8),
      wUpdates: wordAt(/updates|live/i, v5.start, 19.6),
      wOver: wordAt(/over/i, v5.start, 21.8),
      v5End: v6.start - 0.10,

      v6Start: v6.start - 0.10,
      wSnap: wordAt(/snap/i, v6.start, 25.0),
      wReads: wordAt(/reads/i, v6.start, 27.1),
      wRedacts: wordAt(/redacts|redact/i, v6.start, 28.4),
      wMoves: wordAt(/moves|straight/i, v6.start, 29.8),
      v6End: v7.start - 0.10,

      v7Start: v7.start - 0.10,
      wChange: wordAt(/change/i, v7.start, 34.0),
      wClickSeal: wordAt(/click/i, v7.start, 36.2),
      v7End: v8.start - 0.10,

      v8Start: v8.start - 0.10,
      wEn: wordAt(/english/i, v8.start, 39.2),
      wCeb: wordAt(/bisia|bisaya/i, v8.start, 40.0),
      wTl: wordAt(/tagalog/i, v8.start, 40.8),
      wFlag: wordAt(/flag|problem/i, v8.start, 42.6),
      v8End: v9.start - 0.10,

      v9Start: v9.start - 0.10,
      wHappening: wordAt(/happening/i, v9.start, 48.0),
      wNext: wordAt(/next/i, v9.start, 49.1),
      wNow: wordAt(/\bnow\b|\bdo\b/i, v9.start + 3.5, 50.0),
      wSwitch: wordAt(/switch/i, v9.start, 51.0),
      wPhone: wordAt(/phone/i, v9.start, 52.8),
      v9End: v10.start - 0.10,

      iris2Start: v10.start - 0.34,
      iris2End: v10.start + 0.08,
      wClear: wordAt(/clear/i, v10.start, 55.6),
      end: DUR,
    };

    // ALTERNATING 3D CAMERA ANGLES: RIGHT -> CENTER -> LEFT -> RIGHT -> CENTER/RIGHT -> LEFT -> RIGHT -> LEFT -> RIGHT!
    CAM3D = [
      // v1: paper misprint angled RIGHT (+14deg)
      { t: 0.0, fx: 640, fy: 440, zoom: 1.0, rx: 8, ry: 13, rz: 2.4 },
      { t: T.wWrong, fx: 640, fy: 540, zoom: 1.24, rx: 9, ry: 14, rz: 2.6, curve: RAMP_GLIDE },
      { t: T.wAudit + 0.25, fx: 620, fy: 605, zoom: 1.88, rx: 7, ry: 11, rz: 2.0, curve: RAMP_SILK },
      { t: v2.start, fx: 620, fy: 605, zoom: 1.92, rx: 7, ry: 11, rz: 2.0 },

      // v4: PURE-CODE Offline-First angled LEFT (-12deg)
      { t: T.v4Start, fx: 640, fy: 400, zoom: 0.98, rx: 6, ry: -12, rz: -2.0 },
      { t: T.wWifi + 0.25, fx: 680, fy: 390, zoom: 1.12, rx: 7, ry: -14, rz: -2.2, curve: RAMP_WHIP },
      { t: T.v4End, fx: 660, fy: 410, zoom: 1.06, rx: 6, ry: -10, rz: -1.6, curve: RAMP_GLIDE },

      // v5: PURE-CODE Live Budget Flow angled RIGHT (+12deg, sweeping left -> right!)
      { t: T.v5Start + 0.35, fx: 460, fy: 410, zoom: 1.18, rx: 6, ry: 13, rz: 2.2, curve: RAMP_WHIP },
      { t: T.wUpdates + 0.15, fx: 640, fy: 400, zoom: 1.02, rx: 5, ry: 10, rz: 1.6, curve: RAMP_GLIDE },
      { t: T.wOver + 0.25, fx: 840, fy: 405, zoom: 1.24, rx: 6, ry: 14, rz: 2.4, curve: RAMP_WHIP },
      { t: T.v5End, fx: 840, fy: 405, zoom: 1.26, rx: 6, ry: 14, rz: 2.4 },

      // v6: Real court notice photo fast time-remap (centered -> subtle RIGHT whip!)
      { t: T.v6Start + 0.30, fx: 640, fy: 320, zoom: 1.06, rx: 4, ry: -6, rz: -1.0, curve: RAMP_WHIP },
      { t: T.wReads, fx: 640, fy: 260, zoom: 1.48, rx: 3, ry: 4, rz: 0.8, curve: RAMP_GLIDE },
      { t: T.wRedacts + 0.45, fx: 640, fy: 260, zoom: 1.56, rx: 3, ry: 6, rz: 1.2, curve: RAMP_SILK },
      { t: T.v6End, fx: 640, fy: 400, zoom: 1.08, rx: 0, ry: 0, rz: 0, curve: RAMP_WHIP },

      // v7: PURE-CODE Locked Digital Seal Chain angled LEFT (-13deg)
      { t: T.v7Start + 0.35, fx: 640, fy: 400, zoom: 1.02, rx: 6, ry: -13, rz: -2.2, curve: RAMP_WHIP },
      { t: T.wChange + 0.2, fx: 640, fy: 410, zoom: 1.18, rx: 7, ry: -14, rz: -2.4, curve: RAMP_WHIP },
      { t: T.v7End, fx: 640, fy: 410, zoom: 1.10, rx: 6, ry: -11, rz: -1.8, curve: RAMP_GLIDE },

      // v8: PURE-CODE Live Trilingual AI Assistant angled RIGHT (+12deg)
      { t: T.v8Start + 0.35, fx: 640, fy: 395, zoom: 1.04, rx: 6, ry: 12, rz: 2.0, curve: RAMP_WHIP },
      { t: T.wTl + 0.15, fx: 650, fy: 380, zoom: 1.12, rx: 7, ry: 13, rz: 2.2, curve: RAMP_GLIDE },
      { t: T.wFlag + 0.25, fx: 640, fy: 470, zoom: 1.18, rx: 6, ry: 11, rz: 1.8, curve: RAMP_WHIP },
      { t: T.v8End, fx: 640, fy: 470, zoom: 1.20, rx: 6, ry: 11, rz: 1.8 },

      // v9: Real 1-page A4 Brief (LEFT -15deg diagonal reading sweep -> pivots cleanly to RIGHT +7deg with phone!)
      { t: T.v9Start + 0.40, fx: 750, fy: 390, zoom: 1.18, rx: 12, ry: -15, rz: -3.2, curve: RAMP_WHIP },
      { t: T.wHappening, fx: 750, fy: 530, zoom: 1.66, rx: 12, ry: -15, rz: -3.2, curve: RAMP_GLIDE },
      { t: T.wNext, fx: 755, fy: 735, zoom: 1.68, rx: 11, ry: -14, rz: -2.8, curve: RAMP_GLIDE },
      { t: T.wNow, fx: 755, fy: 935, zoom: 1.64, rx: 10, ry: -13, rz: -2.4, curve: RAMP_GLIDE },
      { t: T.wSwitch + 0.05, fx: 1060, fy: 165, zoom: 1.62, rx: 6, ry: -9, rz: -1.4, curve: RAMP_WHIP },
      { t: T.wPhone + 0.10, fx: 960, fy: 495, zoom: 0.88, rx: 5, ry: 7, rz: 1.4, curve: RAMP_WHIP },
      { t: T.v9End, fx: 980, fy: 505, zoom: 0.90, rx: 5, ry: 8, rz: 1.5, curve: RAMP_SILK },
    ];

    const cCheckAll = [1108, 160];
    const cBisaya = [TARGETS.briefEn.langBisayaBtn.x + 31, TARGETS.briefEn.langBisayaBtn.y + 12];
    HAND_KNOTS = [
      { t: T.v7Start + 1.2, x: 950, y: 270 },
      { t: T.wClickSeal - 0.02, x: cCheckAll[0], y: cCheckAll[1] },
      { t: T.wClickSeal + 0.25, x: cCheckAll[0], y: cCheckAll[1] },
      { t: T.wSwitch - 0.45, x: 960, y: 260 },
      { t: T.wSwitch + 0.08, x: cBisaya[0], y: cBisaya[1] },
      { t: T.wSwitch + 0.35, x: cBisaya[0], y: cBisaya[1] },
    ];
    CLICKS = [T.wClickSeal, T.wSwitch + 0.08];

    // Energetic 120 BPM SFX locked to exact Faster-Whisper beats + FAST 4-snap time-remap burst!
    CUES = [
      { t: 0.08, type: "whoosh" },
      { t: T.wWrong, type: "whoosh" },
      { t: T.wAudit, type: "alert" },
      { t: T.v2Start, type: "pop" },
      { t: T.iris1Start, type: "riser", dur: 0.40 },
      { t: T.v3Drop, type: "drop" },
      { t: T.v4Start, type: "whoosh" },
      { t: T.wWifi, type: "alert" },
      { t: T.v5Start, type: "whoosh" },
      { t: T.wLower, type: "tick" },
      { t: T.wUpdates, type: "scan", dur: 0.45 },
      { t: T.wOver, type: "alert" },
      { t: T.wSnap, type: "snap" },
      { t: T.wReads, type: "scan", dur: 0.42 },
      // RAPID TIME-REMAP 4-SNAP REDACTION BURST (0.09s spacing!)
      { t: T.wRedacts + 0.00, type: "snap" },
      { t: T.wRedacts + 0.09, type: "snap" },
      { t: T.wRedacts + 0.18, type: "snap" },
      { t: T.wRedacts + 0.27, type: "snap" },
      { t: T.wRedacts + 0.38, type: "chime" },
      { t: T.wMoves, type: "whoosh" },
      { t: T.v7Start, type: "whoosh" },
      { t: T.wChange, type: "alert" },
      { t: T.wClickSeal, type: "click" },
      { t: T.v8Start, type: "whoosh" },
      { t: T.wEn, type: "tick" },
      { t: T.wCeb, type: "tick" },
      { t: T.wTl, type: "tick" },
      { t: T.wFlag, type: "alert" },
      { t: T.v9Start, type: "whoosh" },
      { t: T.wHappening, type: "tick" },
      { t: T.wNext, type: "tick" },
      { t: T.wNow, type: "tick" },
      { t: T.wSwitch + 0.08, type: "click" },
      { t: T.wSwitch + 0.22, type: "sparkle" },
      { t: T.wPhone, type: "whoosh" },
      { t: T.iris2End, type: "chime" },
    ];
  }

  function renderTypeInterludes(t) {
    // v1 opening macro zoom-out
    if (t < T.wWrong + 0.10) {
      elTypeLayer.style.display = "flex";
      elTypeLayer.style.opacity = String(1 - RAMP_WHIP(OM.seg(t, T.wWrong - 0.16, T.wWrong + 0.10)));
      const kMacro = RAMP_SILK(OM.seg(t, 0.0, 0.58));
      elTypeHead.style.transform = `scale(${OM.lerp(4.2, 1.0, kMacro).toFixed(3)})`;
      const words = [
        { txt: "Paper", t0: 0.04, cls: "" },
        { txt: "&", t0: 0.30, cls: "" },
        { txt: "spreadsheets.", t0: 0.52, cls: "accent" },
      ];
      elTypeHead.innerHTML = words.map((w) => {
        const r = OM.wordRise(t, w.t0, { dist: 24, s0: 0.90 });
        return `<span class="word ${w.cls}" style="opacity:${r.op.toFixed(3)}; transform:translateY(${r.y.toFixed(1)}px)">${w.txt}</span>`;
      }).join("");
      const sp = OM.seg(t, 0.05, 1.35);
      elTypeStar.style.display = sp > 0 && sp < 1 ? "block" : "none";
      const ang = OM.lerp(-2.5, -0.35, OM.ease.cubicOut(sp));
      elTypeStar.style.left = `${(960 + Math.cos(ang) * 520).toFixed(1)}px`;
      elTypeStar.style.top = `${(540 + Math.sin(ang) * 220).toFixed(1)}px`;
      elTypeStar.style.transform = `translate(-50%, -50%) rotate(${(sp * 240).toFixed(1)}deg) scale(${(Math.sin(sp * Math.PI) * 1.15).toFixed(3)})`;
      return;
    }

    // v2 question — EXPLICITLY reset opacity to "1" so ZERO blank white space can ever happen!
    if (t >= T.v2Start - 0.22 && t <= T.iris1End) {
      elTypeLayer.style.display = "flex";
      elTypeLayer.style.opacity = "1";
      elTypeStar.style.display = "none";
      const zi = RAMP_WHIP(OM.seg(t, T.iris1Start - 0.26, T.iris1End));
      elTypeHead.style.transform = `scale(${OM.lerp(1.0, 5.2, zi).toFixed(3)})`;
      const words = [
        { txt: "How", t0: T.v2Start - 0.14, cls: "" },
        { txt: "do", t0: T.v2Start - 0.04, cls: "" },
        { txt: "you", t0: T.v2Start + 0.06, cls: "" },
        { txt: "catch", t0: T.wCatch - 0.08, cls: "accent" },
        { txt: "mistakes?", t0: T.wCatch + 0.18, cls: "warn" },
      ];
      elTypeHead.innerHTML = words.map((w) => {
        const r = OM.wordRise(t, w.t0, { dist: 20, s0: 0.92 });
        return `<span class="word ${w.cls}" style="opacity:${r.op.toFixed(3)}; transform:translateY(${r.y.toFixed(1)}px)">${w.txt}</span>`;
      }).join("");
      return;
    }

    elTypeLayer.style.display = "none";
  }

  function renderTealBrand(t) {
    const inReveal = t >= T.iris1End - 0.02 && t < T.v4Start + 0.44;
    const inFinale = t >= T.iris2End - 0.02;
    if (!inReveal && !inFinale) {
      elTeal.style.display = "none";
      elTeal.style.clipPath = "none";
      return;
    }
    elTeal.style.display = "flex";
    if (inReveal) {
      const cp = RAMP_WHIP(OM.seg(t, T.v4Start, T.curtainEnd));
      elTeal.style.clipPath = cp > 0.001 ? `inset(0 0 ${(cp * 100).toFixed(2)}% 0)` : "none";
      BRAND.animateLogo(elTealMark, t - T.v3Drop);
      const w = OM.wordRise(t, T.wBF - 0.05, { dist: 22, s0: 0.92 });
      elTealWord.style.opacity = String(w.op);
      elTealWord.style.transform = `translateY(${w.y.toFixed(1)}px)`;
      elTealTag.textContent = "AI-assisted · Offline-first civic radar";
      elTealTag.style.opacity = String(OM.wordRise(t, T.v3Drop + 0.65).op);
      elTealCredit.style.display = "none";
    } else {
      elTeal.style.clipPath = "none";
      BRAND.animateLogo(elTealMark, t - T.iris2End);
      const w = OM.wordRise(t, T.iris2End + 0.25, { dist: 22, s0: 0.92 });
      elTealWord.style.opacity = String(w.op);
      elTealWord.style.transform = `translateY(${w.y.toFixed(1)}px)`;
      elTealTag.textContent = "Clear numbers for every barangay hall.";
      elTealTag.style.opacity = String(OM.wordRise(t, T.wClear - 0.08).op);
      elTealCredit.style.display = "inline-block";
      elTealCredit.style.opacity = String(OM.wordRise(t, T.wClear + 0.35).op);
    }
  }

  function renderMisprint(t) {
    if (t < T.wWrong - 0.16 || t > T.v2Start + 0.08) {
      elMisprint.style.display = "none";
      return;
    }
    elMisprint.style.display = "block";
    const enter = RAMP_SILK(OM.seg(t, T.wWrong - 0.16, T.wWrong + 0.36));
    const exit = RAMP_WHIP(OM.seg(t, T.v2Start - 0.24, T.v2Start + 0.08));
    elMisprint.style.transform = `translateY(${(OM.lerp(360, 0, enter) - exit * 1020).toFixed(1)}px) scale(${OM.lerp(0.92, 1.0, enter).toFixed(3)})`;
    const [nx, ny, nw, nh] = PAPER_BOXES.summary.misprintRow;
    const mk = RAMP_SILK(OM.seg(t, T.wAudit - 0.15, T.wAudit + 0.26));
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

  function renderOffline(t) {
    if (t < T.v4Start || t >= T.v5Start + 0.35) {
      elOffline.style.display = "none";
      return;
    }
    elOffline.style.display = "flex";
    const exit = RAMP_WHIP(OM.seg(t, T.v5Start - 0.15, T.v5Start + 0.35));
    elOffline.style.transform = `translateX(${(-exit * 1450).toFixed(1)}px)`;

    // Wi-Fi drops right on spoken word "Wi-Fi"!
    const offK = RAMP_SILK(OM.seg(t, T.wWifi - 0.12, T.wWifi + 0.25));
    elWfSlash.setAttribute("stroke-dashoffset", String((1 - offK) * 100));
    elWf1.style.opacity = String(1 - offK * 0.65);
    elWf2.style.opacity = String(1 - offK * 0.65);
    elWf3.style.opacity = String(1 - offK * 0.65);
    elWifiPill.style.background = lerpColor("#B9EFE6", "#FFDFB0", offK);
    elWifiPill.style.borderColor = lerpColor("#7FD1C4", "#D99B26", offK);
    elWifiPill.style.color = lerpColor("#00201C", "#8B5B00", offK);
    elWifiLabel.textContent = offK > 0.35 ? "Offline" : "Online";

    // Local engine cards pop in sequentially and STAY green even offline!
    ["lc-1", "lc-2", "lc-3"].forEach((id, i) => {
      const k = OM.spring(t - (T.curtainEnd + 0.05 + i * 0.16), 0.66, 20);
      $(id).style.transform = `translateY(${OM.lerp(28, 0, k).toFixed(1)}px) scale(${OM.lerp(0.92, 1.0, k).toFixed(3)})`;
      $(id).style.opacity = String(Math.min(1, k * 2.5));
    });
    const prog = RAMP_GLIDE(OM.seg(t, T.v4Start + 0.3, T.v4End - 0.2));
    elOfflineFill.style.width = `${Math.round(prog * 100)}%`;
    elOfflinePct.textContent = `${Math.round(prog * 100)}%`;
  }

  function renderBudgetFlow(t) {
    if (t < T.v5Start - 0.05 || t >= T.v6Start + 0.35) {
      elBudget.style.display = "none";
      return;
    }
    elBudget.style.display = "flex";
    const enter = RAMP_WHIP(OM.seg(t, T.v5Start - 0.05, T.v5Start + 0.35));
    const exit = RAMP_WHIP(OM.seg(t, T.v6Start - 0.12, T.v6Start + 0.32));
    elBudget.style.transform = `translateX(${(OM.lerp(1400, 0, enter) - exit * 1450).toFixed(1)}px)`;

    // Live budget cut slider 80,000 -> 65,000
    const cutK = RAMP_WHIP(OM.seg(t, T.wLower + 0.25, T.wUpdates - 0.15));
    const cap = Math.round(OM.lerp(80000, 65000, cutK) / 500) * 500;
    const pct = (cap - 50000) / 30000; // 1.0 -> 0.5
    elBfCapVal.textContent = `₱${cap.toLocaleString("en-US")}`;
    elBfSliderFill.style.width = `${(pct * 100).toFixed(1)}%`;
    elBfSliderThumb.style.left = `${(pct * 100).toFixed(1)}%`;

    // Signal pulse fires left-to-right across SVG bridge!
    const sigK = RAMP_SILK(OM.seg(t, T.wUpdates - 0.15, T.wOver - 0.1));
    elBfSigLine.setAttribute("stroke-dashoffset", String((1 - sigK) * 100));
    elBfPulse.setAttribute("cx", String(OM.lerp(4, 146, sigK)));
    elBfPulse.setAttribute("opacity", sigK > 0.02 && sigK < 0.98 ? "1" : "0");
    elBfArrow.setAttribute("stroke", sigK > 0.8 ? "#BA1A1A" : "#BFC9C5");
    elBfSigLabel.textContent = sigK > 0.7 ? "Flagged!" : (sigK > 0.1 ? "Updating…" : "Linked");
    elBfSigLabel.style.color = sigK > 0.7 ? "#BA1A1A" : "#3F4946";

    // Right pending request overflows past cap & flips live!
    const overK = RAMP_SILK(OM.seg(t, T.wOver - 0.18, T.wOver + 0.25));
    elBfCapLine.style.left = `${OM.lerp(100, 81.25, cutK).toFixed(1)}%`;
    elBfReqBar.style.background = lerpColor("#0D5C54", "#BA1A1A", overK);
    elBfRight.style.background = lerpColor("#F1F3EE", "#FFF1F0", overK);
    elBfRight.style.borderColor = lerpColor("#BFC9C5", "#BA1A1A", overK);
    if (overK > 0.30) {
      const sp = OM.spring(t - (T.wOver - 0.05), 0.62, 22);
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
    if (t < T.wSnap - 0.08 || t > T.v7Start + 0.15) {
      elCourt.style.display = "none";
      elSavedPill.style.display = "none";
      return;
    }
    const enter = OM.spring(t - T.wSnap, 0.72, 16);
    const out = RAMP_WHIP(OM.seg(t, T.wMoves - 0.12, T.wMoves + 0.38));
    if (out < 0.99) {
      elCourt.style.display = "block";
      elCourt.style.transform = `translateY(${(OM.lerp(320, 0, enter) - out * 980).toFixed(1)}px) scale(${OM.lerp(0.84, 1.0, enter).toFixed(3)})`;
      // Fast 0.40s scan beam
      const sp = OM.seg(t, T.wReads - 0.08, T.wRedacts + 0.10);
      if (sp > 0 && sp < 1) {
        elScanBeam.style.display = "block";
        elScanBeam.style.top = `${(sp * 1102).toFixed(1)}px`;
      } else {
        elScanBeam.style.display = "none";
      }
      // FAST TIME-REMAP 4-bar burst (0.09s spacing!)
      PAPER_BOXES.court.redactions.forEach((item, i) => {
        const bar = $(`rb-${item.id}`);
        if (!bar) return;
        const ts = T.wRedacts + i * 0.09;
        if (t >= ts) {
          bar.style.display = "flex";
          const k = RAMP_SILK(OM.seg(t, ts, ts + 0.14));
          bar.style.transform = `rotate(-2.2deg) scale(${OM.lerp(1.5, 1.0, k).toFixed(3)})`;
        } else {
          bar.style.display = "none";
        }
      });
      if (t >= T.wRedacts + 0.32) {
        const sk = OM.spring(t - (T.wRedacts + 0.32), 0.60, 22);
        elRedactBadge.style.display = "block";
        elRedactBadge.style.transform = `translateX(-50%) scale(${OM.lerp(1.38, 1.0, sk).toFixed(3)})`;
      } else {
        elRedactBadge.style.display = "none";
      }
    } else {
      elCourt.style.display = "none";
    }

    // Crisp saved pill right after photo zips out!
    if (t >= T.wMoves + 0.18 && t < T.v7Start + 0.10) {
      elSavedPill.style.display = "flex";
      const pk = OM.spring(t - (T.wMoves + 0.18), 0.66, 20);
      const pe = RAMP_WHIP(OM.seg(t, T.v7Start - 0.18, T.v7Start + 0.10));
      elSavedPill.style.transform = `translateX(${(-pe * 1400).toFixed(1)}px) scale(${OM.lerp(0.75, 1.0, pk).toFixed(3)})`;
    } else {
      elSavedPill.style.display = "none";
    }
  }

  function renderSealChain(t) {
    if (t < T.v7Start - 0.05 || t >= T.v8Start + 0.32) {
      elSeal.style.display = "none";
      return;
    }
    elSeal.style.display = "flex";
    const enter = RAMP_WHIP(OM.seg(t, T.v7Start - 0.05, T.v7Start + 0.35));
    const exit = RAMP_WHIP(OM.seg(t, T.v8Start - 0.12, T.v8Start + 0.32));
    elSeal.style.transform = `translateX(${(OM.lerp(1400, 0, enter) - exit * 1450).toFixed(1)}px)`;

    const chK = RAMP_SILK(OM.seg(t, T.wChange - 0.10, T.wChange + 0.28));
    const spotK = RAMP_SILK(OM.seg(t, T.wClickSeal + 0.05, T.wClickSeal + 0.32));
    if (chK > 0.2) {
      elScV2.textContent = "₱205,945";
      elScV2.style.color = "#BA1A1A";
      elScH2.textContent = "#ff3a…00d8";
      elScH2.style.color = "#BA1A1A";
      elScBar1.style.background = "#BA1A1A";
      elScBar2.style.background = "#BA1A1A";
      elScDot1.textContent = "✕"; elScDot1.style.background = "#BA1A1A";
      elScDot2.textContent = "✕"; elScDot2.style.background = "#BA1A1A";
    } else {
      elScV2.textContent = "₱255,945";
      elScV2.style.color = "#171D1B";
      elScH2.textContent = "#91bc…84e0";
      elScH2.style.color = "#0D5C54";
      elScBar1.style.background = "#0D5C54";
      elScBar2.style.background = "#0D5C54";
      elScDot1.textContent = "✓"; elScDot1.style.background = "#0D5C54";
      elScDot2.textContent = "✓"; elScDot2.style.background = "#0D5C54";
    }

    if (spotK > 0.2) {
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
    elScBtn.style.transform = t >= T.wClickSeal - 0.04 && t <= T.wClickSeal + 0.12 ? "scale(0.92)" : "scale(1)";
  }

  function renderAiChat(t) {
    if (t < T.v8Start - 0.05 || t >= T.v9Start + 0.35) {
      elAi.style.display = "none";
      return;
    }
    elAi.style.display = "flex";
    const enter = RAMP_WHIP(OM.seg(t, T.v8Start - 0.05, T.v8Start + 0.35));
    const exit = RAMP_WHIP(OM.seg(t, T.v9Start - 0.12, T.v9Start + 0.35));
    elAi.style.transform = `translateX(${(OM.lerp(-1400, 0, enter) + exit * 1450).toFixed(1)}px)`;

    const p1 = RAMP_WHIP(OM.seg(t, T.wCeb - 0.10, T.wCeb + 0.24));
    const p2 = RAMP_WHIP(OM.seg(t, T.wTl - 0.10, T.wTl + 0.24));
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

    if (t >= T.wFlag - 0.12) {
      const fk = OM.spring(t - (T.wFlag - 0.12), 0.66, 20);
      elAiFlag.style.display = "flex";
      elAiFlag.style.transform = `translateY(${OM.lerp(28, 0, fk).toFixed(1)}px) scale(${OM.lerp(0.92, 1.0, fk).toFixed(3)})`;
    } else {
      elAiFlag.style.display = "none";
    }
  }

  function renderBrief(t) {
    if (t < T.v9Start - 0.05 || t >= T.iris2End) {
      elBrief.style.display = "none";
      elPhone.style.display = "none";
      return;
    }
    elBrief.style.display = "block";
    ctxBriefFx.clearRect(0, 0, 1280, 1320);

    const wk = RAMP_WHIP(OM.seg(t, T.wSwitch + 0.08, T.wSwitch + 0.50));
    elBriefCeb.style.clipPath = `inset(0 0 ${((1 - wk) * 100).toFixed(2)}% 0)`;

    drawMarker(ctxBriefFx, { x: 382, y: 470, w: 360, h: 32 }, t, T.wHappening - 0.25, T.wNext - 0.1, "#0D5C54", 0.24);
    drawMarker(ctxBriefFx, { x: 382, y: 648, w: 390, h: 32 }, t, T.wNext - 0.25, T.wNow - 0.1, "#D99B26", 0.30);
    drawMarker(ctxBriefFx, { x: 382, y: 844, w: 380, h: 32 }, t, T.wNow - 0.25, T.wSwitch - 0.15, "#0D5C54", 0.24);

    if (t >= T.wPhone - 0.22) {
      elPhone.style.display = "block";
      const mp = OM.spring(t - (T.wPhone - 0.22), 0.72, 16);
      elPhone.style.transform = `translateX(${OM.lerp(280, 0, mp).toFixed(1)}px) translateZ(36px) scale(${OM.lerp(0.92, 1.0, mp).toFixed(3)})`;
      const pk = RAMP_WHIP(OM.seg(t, T.wPhone + 0.45, T.wPhone + 0.85));
      elPhoneB.style.clipPath = `inset(0 0 ${((1 - pk) * 100).toFixed(2)}% 0)`;
    } else {
      elPhone.style.display = "none";
    }
  }

  function renderCursor(t) {
    const show = (t >= T.v7Start + 1.2 && t <= T.wClickSeal + 0.35) || (t >= T.wSwitch - 0.45 && t <= T.wSwitch + 0.40);
    if (!show) {
      elCursor.style.display = "none";
      elRipple.style.display = "none";
      return;
    }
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
  }

  window.RENDER_AT = function (rawT) {
    const t = OM.clamp(rawT, 0, DUR);
    applyCam3D(evalCam3D(t));
    renderTypeInterludes(t);
    renderMisprint(t);
    renderTealBrand(t);
    renderOffline(t);
    renderBudgetFlow(t);
    renderCourtFast(t);
    renderSealChain(t);
    renderAiChat(t);
    renderBrief(t);
    renderCursor(t);

    let irisP = 0;
    if (t >= T.iris1Start && t < T.iris1End) irisP = OM.seg(t, T.iris1Start, T.iris1End);
    else if (t >= T.iris2Start && t < T.iris2End) irisP = OM.seg(t, T.iris2Start, T.iris2End);
    drawIrisBloom(irisP, "#0D5C54");
    return true;
  };

  window.__motion = function (t0, t1) {
    const c0 = evalCam3D(t0), c1 = evalCam3D(t1);
    let m = Math.hypot((c1.fx - c0.fx) * c1.zoom, (c1.fy - c0.fy) * c1.zoom) + Math.abs(c1.ry - c0.ry) * 14 + Math.abs(c1.zoom - c0.zoom) * 320;
    if (t0 < 0.7 || (t0 >= T.iris1Start - 0.1 && t0 <= T.iris1End + 0.1)) m = Math.max(m, 64);
    if (t0 >= T.iris2Start && t0 <= T.iris2End + 0.1) m = Math.max(m, 60);
    return Number.isFinite(m) ? m : 0;
  };

  window.VIDEO_CUES = () => CUES;

  async function init() {
    elTypeStar.innerHTML = BRAND.starSvg(56, "#D99B26");
    elTealMark.innerHTML = BRAND.logoMarkSvg(196, "bf-hero");
    elCursor.innerHTML = BRAND.cursorSvg();

    const [linesResp, wordsResp, targetsResp, boxesResp] = await Promise.all([
      fetch("data/lines.json").then((r) => r.json()),
      fetch("data/words.json").then((r) => r.json()),
      fetch("data/targets.json").then((r) => r.json()),
      fetch("assets/papers/paper-boxes.json").then((r) => r.json()),
    ]);
    LINES = linesResp.lines || [];
    WORDS = wordsResp.words || [];
    DUR = Number(linesResp.duration || 60.04);
    TARGETS = targetsResp;
    PAPER_BOXES = boxesResp;

    await Promise.all([
      document.fonts.ready,
      preloadImg("assets/papers/summary-misprint.jpg"),
      preloadImg("assets/papers/court-notice-sample.jpg"),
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
