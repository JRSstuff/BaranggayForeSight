(function () {
  "use strict";

  const OM = window.OM;
  const BRAND = window.BF_BRAND;

  const W = 1920;
  const H = 1080;

  // After Effects-style speed-ramp curves
  const RAMP_WHIP = OM.bezier(0.83, 0, 0.17, 1);
  const RAMP_SILK = OM.bezier(0.22, 1, 0.36, 1);
  const RAMP_GLIDE = OM.bezier(0.65, 0, 0.35, 1);

  // Exact verified pixel centers on the z=0 1280x800 page plane (ZERO parallax error!)
  const POS_NAV_BUDGET = [127.5, 226];
  const POS_NAV_RECORDS = [127.5, 330];
  const POS_EDIT_LAPTOP = [1149.8, 291.8];
  const POS_DROP_ZONE = [482, 418];
  const POS_CHECK_ALL = [1041.2, 200.8];
  const POS_BRIEF_BISAYA = [1118.4, 120];

  let LINES = [];
  let WORDS = [];
  let TARGETS = null;
  let PAPER_BOXES = null;
  let DUR = 62.04;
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
  const elHighBar = $("app-highlight-bar");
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
  const elBridgeLayer = $("bridge-layer");
  const elBridgeText = $("bridge-text");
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
      if (dt >= 0 && dt <= 0.22) {
        const amp = (imp.amp || 7) * Math.exp(-19 * dt);
        sx += Math.sin(dt * 120) * amp;
        sy += Math.cos(dt * 145) * amp * 0.7;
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
      wWrong: wordAt(/logbooks|spreadsheets/i, v1.start, 2.2),
      wOneWrong: wordAt(/\bone\b|wrong/i, v1.start + 2.5, 3.6),
      wAudit: wordAt(/audit/i, v1.start, 5.5),

      v2Start: v2.start,
      wCatch: wordAt(/catch/i, v2.start, 7.6),
      wSigns: wordAt(/signs/i, v2.start, 9.1),
      v3WipeStart: v3.start - 0.30,
      v3Drop: v3.start,
      wBF: wordAt(/foresight|barang|bering/i, v3.start, 10.2),

      // v4: Logo fans out into REAL Home Radar -> macro sweeps over real alerts (NO offline fluff!)
      v4Start: v4.start - 0.15,
      v4FanEnd: v4.start + 0.90,
      wVouchers: wordAt(/over-?budget|vouchers/i, v4.start, 13.0),
      wExpiring: wordAt(/expiring|funds/i, v4.start, 14.7),
      wErrors: wordAt(/spreadsheet|errors/i, v4.start, 16.0),

      // v4 -> v5 OneTake Sidebar Carry: click real Budget link -> lateral slide to 02-vouchers-full!
      v5NavStart: v5.start - 0.55,
      v5NavClick: v5.start - 0.08,
      v5PageSlideIn: v5.start + 0.02,
      v5PageSlideEnd: v5.start + 0.44,
      v5ClickEdit: v5.start + 1.48,
      v5PopIn: v5.start + 1.66,
      v5SliderStart: v5.start + 1.82,
      v5SliderEnd: v5.start + 3.82,
      wUpdates: wordAt(/updates|live/i, v5.start, 22.4),
      wOver: wordAt(/over/i, v5.start, 23.8),
      v5ReturnSite: v5.start + 5.75,

      // v5 -> v6: Crisp 0.46s kinetic whip-bridge "Snap. Redact." -> macro zoom onto real dropZone!
      v6BridgeStart: v6.start - 0.34,
      v6BridgeEnd: v6.start + 0.14,
      v6ClickDrop: v6.start + 0.72,
      wSnap: v6.start + 0.84,
      wReads: wordAt(/reads/i, v6.start, 29.1),
      wRedacts: wordAt(/redacts|redact/i, v6.start, 30.3),
      wMoves: wordAt(/moves|straight/i, v6.start, 31.7),

      // v6 -> v7 OneTake Sidebar Carry (FIXES 0:31 hard cut!): whip to sidebar -> click Records -> lateral slide!
      v7NavStart: v7.start - 0.58,
      v7NavClick: v7.start - 0.10,
      v7SlideIn: v7.start + 0.02,
      v7SlideEnd: v7.start + 0.44,
      v7PopIn: v7.start + 1.38,
      wChange: wordAt(/change/i, v7.start, 35.8),
      v7ReturnSite: v7.start + 3.85,
      wClickSeal: wordAt(/click/i, v7.start, 38.2),

      // v7 -> v8: Crisp 0.46s kinetic whip-bridge "English · Bisaya · Tagalog" -> real Assistant -> centered trilingual!
      v8BridgeStart: v8.start - 0.34,
      v8BridgeEnd: v8.start + 0.14,
      v8PopIn: v8.start + 1.15,
      wEn: wordAt(/english/i, v8.start, 41.2),
      wCeb: wordAt(/bisia|bisaya/i, v8.start, 42.0),
      wTl: wordAt(/tagalog/i, v8.start, 42.8),
      wFlag: wordAt(/flag|problem/i, v8.start, 44.6),

      // v8 -> v9: Crisp 0.46s kinetic whip-bridge "1-page council brief." -> diagonal macro reading sweep + Phone!
      v9BridgeStart: v9.start - 0.34,
      v9BridgeEnd: v9.start + 0.14,
      wHappening: wordAt(/happening/i, v9.start, 50.0),
      wNext: wordAt(/next/i, v9.start, 51.1),
      wNow: wordAt(/\bnow\b|\bdo\b/i, v9.start + 3.5, 52.0),
      wSwitch: wordAt(/switch/i, v9.start, 53.0),
      wPhone: wordAt(/phone/i, v9.start, 54.8),

      // v10: Diagonal teal brand wipe (ZERO blank teal!)
      v10WipeStart: v10.start - 0.32,
      v10Drop: v10.start,
      wClear: wordAt(/clear/i, v10.start, 57.6),
      end: DUR,
    };

    // 8 Punchy Impact Frames (flash + expanding shock ring + damped camera micro-shake!)
    IMPACTS = [
      { t: T.wAudit, color: "#BA1A1A", alpha: 0.24, amp: 7, ring: true },
      { t: T.v3Drop, color: "#B9EFE6", alpha: 0.26, amp: 6, ring: true },
      { t: T.wVouchers, color: "#BA1A1A", alpha: 0.20, amp: 5, ring: false },
      { t: T.wOver - 0.02, color: "#BA1A1A", alpha: 0.28, amp: 9, ring: true },
      { t: T.wSnap, color: "#FFFFFF", alpha: 0.55, amp: 5, ring: false }, // crisp camera flash!
      { t: T.wRedacts + 0.32, color: "#BA1A1A", alpha: 0.30, amp: 8, ring: true },
      { t: T.wChange + 0.04, color: "#BA1A1A", alpha: 0.26, amp: 8, ring: true },
      { t: T.wClickSeal + 0.04, color: "#BA1A1A", alpha: 0.22, amp: 6, ring: false },
      { t: T.wFlag, color: "#BA1A1A", alpha: 0.22, amp: 6, ring: true },
    ];

    // MACRO-ZOOM + RULE-OF-THIRDS + ALTERNATING ANGLES CAMERA RIG (Nexyn & Levo scale!)
    CAM3D = [
      // v1: Right 2/3 real paper macro sweep (leaves Left 1/3 clean for editorial split typography!)
      { t: 0.0, fx: 640, fy: 440, zoom: 1.0, rx: 6, ry: 12, rz: 2.0 },
      { t: T.wWrong, fx: 640, fy: 460, zoom: 1.32, rx: 7, ry: 12, rz: 2.2, curve: RAMP_GLIDE },
      { t: T.wOneWrong, fx: 680, fy: 540, zoom: 1.62, rx: 6, ry: 10, rz: 1.8, curve: RAMP_GLIDE },
      { t: T.wAudit + 0.15, fx: 720, fy: 625, zoom: 2.15, rx: 5, ry: 8, rz: 1.4, curve: RAMP_WHIP },
      { t: T.v2Start, fx: 720, fy: 625, zoom: 2.20, rx: 5, ry: 8, rz: 1.4 },
      // v2 -> v3: Pull smoothly to center as radar squircle morphs into logo!
      { t: T.v3WipeStart, fx: 640, fy: 400, zoom: 1.0, rx: 0, ry: 0, rz: 0, curve: RAMP_WHIP },

      // v4: Logo fans out into REAL Home Radar -> MACRO GLIDE across real urgent alerts!
      { t: T.v4Start, fx: 640, fy: 400, zoom: 1.12, rx: 5, ry: -10, rz: -1.6 },
      { t: T.v4FanEnd, fx: 640, fy: 360, zoom: 1.24, rx: 5, ry: -9, rz: -1.4, curve: RAMP_SILK },
      { t: T.wVouchers, fx: 580, fy: 530, zoom: 2.15, rx: 4, ry: -7, rz: -1.0, curve: RAMP_WHIP },
      { t: T.wExpiring, fx: 1040, fy: 695, zoom: 2.20, rx: 4, ry: -8, rz: -1.2, curve: RAMP_WHIP },
      { t: T.wErrors, fx: 580, fy: 735, zoom: 2.15, rx: 4, ry: -6, rz: -0.9, curve: RAMP_WHIP },

      // v4 -> v5 OneTake Sidebar Carry: whip LEFT to sidebar at 2.45x macro zoom -> click Budget!
      { t: T.v5NavStart + 0.10, fx: 185, fy: 235, zoom: 2.40, rx: 2, ry: -4, rz: -0.5, curve: RAMP_WHIP },
      { t: T.v5NavClick + 0.08, fx: 185, fy: 226, zoom: 2.45, rx: 2, ry: -4, rz: -0.5 },

      // v5: REAL 02-vouchers-full slides in -> diagonal sweep -> 2.55x MACRO ZOOM on Edit laptop budget!
      { t: T.v5PageSlideEnd, fx: 640, fy: 360, zoom: 1.18, rx: 5, ry: 10, rz: 1.5, curve: RAMP_WHIP },
      { t: T.v5ClickEdit - 0.12, fx: 1065, fy: 292, zoom: 2.48, rx: 3, ry: 6, rz: 0.8, curve: RAMP_WHIP },
      { t: T.v5ClickEdit + 0.10, fx: 1065, fy: 292, zoom: 2.52, rx: 3, ry: 6, rz: 0.8 },
      // Centered Pop-Out Slider (DEAD-CENTER, generous margins, ZERO edge clipping!)
      { t: T.v5PopIn + 0.24, fx: 640, fy: 400, zoom: 1.14, rx: 3, ry: 6, rz: 0.9, curve: RAMP_WHIP },
      { t: T.wOver + 0.12, fx: 645, fy: 400, zoom: 1.18, rx: 3, ry: 7, rz: 1.0, curve: RAMP_SILK },
      // Carry back down into REAL 03-vouchers-after.png at 2.05x MACRO ZOOM on flagged crimson laptop row!
      { t: T.v5ReturnSite + 0.34, fx: 755, fy: 690, zoom: 2.02, rx: 4, ry: 7, rz: 1.0, curve: RAMP_WHIP },
      { t: T.v6BridgeStart, fx: 770, fy: 690, zoom: 2.10, rx: 4, ry: 7, rz: 1.0, curve: RAMP_GLIDE },

      // v6: REAL 04-intake-empty.png at 2.05x MACRO ZOOM on dropZone -> paper rises & zooms 2.10x -> REAL 05-intake-redacted!
      { t: T.v6BridgeEnd, fx: 520, fy: 418, zoom: 1.98, rx: 3, ry: -5, rz: -0.7 },
      { t: T.v6ClickDrop, fx: 490, fy: 418, zoom: 2.12, rx: 2, ry: -4, rz: -0.5, curve: RAMP_SILK },
      { t: T.wSnap + 0.25, fx: 640, fy: 310, zoom: 1.48, rx: 3, ry: -2, rz: -0.3, curve: RAMP_WHIP },
      { t: T.wReads, fx: 640, fy: 255, zoom: 2.00, rx: 2, ry: 4, rz: 0.6, curve: RAMP_GLIDE },
      { t: T.wRedacts + 0.38, fx: 640, fy: 255, zoom: 2.12, rx: 2, ry: 5, rz: 0.8, curve: RAMP_SILK },
      { t: T.wMoves + 0.32, fx: 815, fy: 295, zoom: 1.85, rx: 3, ry: -5, rz: -0.8, curve: RAMP_WHIP },
      { t: T.v7NavStart - 0.08, fx: 825, fy: 295, zoom: 1.92, rx: 3, ry: -5, rz: -0.8, curve: RAMP_GLIDE },

      // v6 -> v7 OneTake Sidebar Carry (FIXES 0:31!): whip LEFT to sidebar at 2.45x -> click Records!
      { t: T.v7NavStart + 0.14, fx: 185, fy: 330, zoom: 2.42, rx: 2, ry: -4, rz: -0.5, curve: RAMP_WHIP },
      { t: T.v7NavClick + 0.08, fx: 185, fy: 330, zoom: 2.46, rx: 2, ry: -4, rz: -0.5 },

      // v7: REAL 06-ledger-intact slides in -> diagonal sweep -> centered Seal Chain -> 2.45x MACRO Check all -> REAL tampered!
      { t: T.v7SlideEnd, fx: 640, fy: 390, zoom: 1.22, rx: 5, ry: -10, rz: -1.5, curve: RAMP_WHIP },
      { t: T.v7PopIn + 0.24, fx: 640, fy: 400, zoom: 1.14, rx: 3, ry: -6, rz: -0.9, curve: RAMP_WHIP },
      { t: T.wChange + 0.12, fx: 640, fy: 402, zoom: 1.18, rx: 3, ry: -7, rz: -1.0, curve: RAMP_WHIP },
      { t: T.v7ReturnSite + 0.28, fx: 990, fy: 205, zoom: 2.38, rx: 2, ry: -5, rz: -0.6, curve: RAMP_WHIP },
      { t: T.wClickSeal + 0.06, fx: 990, fy: 205, zoom: 2.44, rx: 2, ry: -5, rz: -0.6 },
      { t: T.wClickSeal + 0.42, fx: 720, fy: 355, zoom: 1.62, rx: 4, ry: -7, rz: -1.0, curve: RAMP_WHIP },
      { t: T.v8BridgeStart, fx: 720, fy: 365, zoom: 1.68, rx: 4, ry: -7, rz: -1.0, curve: RAMP_GLIDE },

      // v8: REAL 08-assistant-ask establishing macro -> centered Trilingual Switch + Flag!
      { t: T.v8BridgeEnd, fx: 680, fy: 375, zoom: 1.34, rx: 5, ry: 9, rz: 1.4 },
      { t: T.v8PopIn + 0.26, fx: 640, fy: 400, zoom: 1.14, rx: 3, ry: 6, rz: 0.9, curve: RAMP_WHIP },
      { t: T.wTl + 0.12, fx: 642, fy: 398, zoom: 1.16, rx: 3, ry: 7, rz: 1.0, curve: RAMP_GLIDE },
      { t: T.wFlag + 0.20, fx: 640, fy: 420, zoom: 1.19, rx: 3, ry: 6, rz: 0.8, curve: RAMP_WHIP },
      { t: T.v9BridgeStart, fx: 640, fy: 424, zoom: 1.20, rx: 3, ry: 6, rz: 0.8 },

      // v9: Real 1-page A4 Brief diagonal macro reading sweep -> 2.40x MACRO Bisaya click -> Mobile Phone!
      { t: T.v9BridgeEnd, fx: 750, fy: 395, zoom: 1.32, rx: 10, ry: -13, rz: -2.8 },
      { t: T.wHappening, fx: 750, fy: 530, zoom: 1.78, rx: 10, ry: -13, rz: -2.8, curve: RAMP_GLIDE },
      { t: T.wNext, fx: 755, fy: 735, zoom: 1.82, rx: 9, ry: -12, rz: -2.4, curve: RAMP_GLIDE },
      { t: T.wNow, fx: 755, fy: 935, zoom: 1.78, rx: 8, ry: -11, rz: -2.0, curve: RAMP_GLIDE },
      { t: T.wSwitch + 0.04, fx: 1085, fy: 145, zoom: 1.88, rx: 4, ry: -7, rz: -1.0, curve: RAMP_WHIP },
      { t: T.wPhone + 0.12, fx: 960, fy: 495, zoom: 0.90, rx: 5, ry: 7, rz: 1.4, curve: RAMP_WHIP },
      { t: T.v10WipeStart, fx: 980, fy: 505, zoom: 0.94, rx: 5, ry: 8, rz: 1.5, curve: RAMP_SILK },
    ];

    // Dense, exact frame-locked SFX cues mapped to la-sfx-skill presets & recipes!
    CUES = [
      // v1 & v2
      { t: 0.24, type: "whoosh", dur: 0.42 },
      { t: 0.08, type: "pop" },
      { t: 0.34, type: "pop" },
      { t: 0.56, type: "pop" },
      { t: T.wWrong - 0.04, type: "paper_slide" },
      { t: T.wOneWrong, type: "scan", dur: 0.80 },
      { t: T.wAudit, type: "impact_warn" },
      { t: T.wAudit + 0.04, type: "alert" },
      { t: T.v2Start, type: "pop" },
      { t: T.wCatch, type: "swish_pop" },
      // v3 morph drop
      { t: T.v3Drop, type: "riser_hit", lead: 0.65 },
      { t: T.v3Drop, type: "logo_sting" },
      { t: T.v3Drop, type: "drop" },
      // v4 Home Radar fan-out + alert sweep
      { t: T.v4Start + 0.10, type: "panel_in" },
      { t: T.v4Start + 0.22, type: "pop" },
      { t: T.v4Start + 0.34, type: "pop" },
      { t: T.v4Start + 0.46, type: "pop" },
      { t: T.wVouchers, type: "impact_warn" },
      { t: T.wExpiring, type: "whoosh", dur: 0.38 },
      { t: T.wErrors, type: "alert" },
      // v5 Sidebar click -> lateral slide -> Edit laptop budget -> 15 slider ticks -> impact -> real After!
      { t: T.v5NavStart, type: "whoosh", dur: 0.36 },
      { t: T.v5NavClick, type: "click" },
      { t: T.v5PageSlideIn, type: "swipe_up" },
      { t: T.v5ClickEdit, type: "click" },
      { t: T.v5PopIn, type: "swish_pop" },
      { t: T.v5SliderEnd + 0.02, type: "signal_swoop" },
      { t: T.wOver - 0.02, type: "impact_warn" },
      { t: T.wOver + 0.02, type: "alert" },
      { t: T.v5ReturnSite, type: "panel_in" },
      // v6 Bridge -> macro dropZone click -> DSLR flash -> scan -> 4-snap REDACTED -> real Redacted!
      { t: T.v6BridgeStart, type: "whoosh", dur: 0.38 },
      { t: T.v6BridgeStart + 0.08, type: "pop" },
      { t: T.v6ClickDrop, type: "click" },
      { t: T.wSnap, type: "camera_shutter" },
      { t: T.wReads - 0.04, type: "scan", dur: 0.80 },
      { t: T.wRedacts + 0.00, type: "redact_snap" },
      { t: T.wRedacts + 0.09, type: "redact_snap" },
      { t: T.wRedacts + 0.18, type: "redact_snap" },
      { t: T.wRedacts + 0.27, type: "redact_snap" },
      { t: T.wRedacts + 0.32, type: "impact_stamp" },
      { t: T.wMoves, type: "swipe_up" },
      { t: T.wMoves + 0.22, type: "success" },
      // v7 Sidebar click Records -> lateral slide -> seal chain -> tamper -> Check all -> real Tampered!
      { t: T.v7NavStart, type: "whoosh", dur: 0.36 },
      { t: T.v7NavClick, type: "click" },
      { t: T.v7SlideIn, type: "swipe_up" },
      { t: T.v7PopIn, type: "lock_seal" },
      { t: T.wChange, type: "seal_break" },
      { t: T.wChange + 0.04, type: "impact_warn" },
      { t: T.v7ReturnSite, type: "panel_in" },
      { t: T.wClickSeal, type: "click" },
      { t: T.wClickSeal + 0.06, type: "alert" },
      // v8 Bridge -> Assistant -> Trilingual switch -> flag!
      { t: T.v8BridgeStart, type: "whoosh", dur: 0.38 },
      { t: T.v8PopIn, type: "msg_in" },
      { t: T.wEn, type: "tab_click" },
      { t: T.wCeb, type: "tab_click" },
      { t: T.wTl, type: "tab_click" },
      { t: T.wFlag, type: "impact_warn" },
      { t: T.wFlag + 0.04, type: "alert" },
      // v9 Bridge -> A4 Brief -> Q1/Q2/Q3 -> Bisaya click & wipe -> Phone!
      { t: T.v9BridgeStart, type: "whoosh", dur: 0.40 },
      { t: T.wHappening, type: "marker_tick" },
      { t: T.wNext, type: "marker_tick" },
      { t: T.wNow, type: "marker_tick" },
      { t: T.wSwitch + 0.08, type: "click" },
      { t: T.wSwitch + 0.16, type: "wipe_air" },
      { t: T.wSwitch + 0.32, type: "sparkle" },
      { t: T.wPhone, type: "whoosh", dur: 0.42 },
      { t: T.wPhone + 0.45, type: "toggle_off" },
      // v10 Finale
      { t: T.v10Drop, type: "riser_hit", lead: 0.65 },
      { t: T.v10Drop + 0.04, type: "logo_sting" },
      { t: T.wClear + 0.25, type: "chime" },
    ];

    // Exact 15 mechanical slider ratchet ticks along RAMP_WHIP (₱79,000 -> ₱65,000)
    for (let step = 1; step <= 15; step++) {
      const k = step / 15;
      const ts = findCurveTime(T.v5SliderStart, T.v5SliderEnd, k, RAMP_WHIP);
      CUES.push({ t: Number(ts.toFixed(4)), type: "slider_tick", step });
    }
    CUES.sort((a, b) => a.t - b.t);
  }

  // Zero-parallax cursor helper mounted directly inside the 1280x800 page plane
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
    elCur.style.display = "block";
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
    } else {
      elRip.style.display = "none";
    }
  }

  // Continuous real-website stage (A + B for true OneTake lateral transitions, ZERO hard cuts!)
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
    let high = null;

    // v4 -> v5 lateral transition (Home slides left, Budget slides in!)
    if (t >= T.v4Start + 0.30 && t < T.v5PageSlideEnd) {
      showA = true;
      srcA = "assets/app/01-home.png";
      if (t < T.v4FanEnd) {
        const k = RAMP_SILK(OM.seg(t, T.v4Start + 0.30, T.v4FanEnd));
        elAppFrame.style.opacity = k.toFixed(3);
      } else {
        elAppFrame.style.opacity = "1";
      }
      if (t >= T.wVouchers - 0.10 && t < T.wExpiring - 0.15) {
        spot = { x: 300, y: 458, w: 604, h: 174, color: "#BA1A1A" };
      } else if (t >= T.wExpiring - 0.10 && t < T.wErrors - 0.15) {
        spot = { x: 938, y: 696, w: 302, h: 100, color: "#D99B26" };
      } else if (t >= T.wErrors - 0.10 && t < T.v5NavStart) {
        spot = { x: 300, y: 648, w: 604, h: 144, color: "#D99B26" };
      } else if (t >= T.v5NavStart && t < T.v5PageSlideIn) {
        spot = { x: 12, y: 202, w: 231, h: 48, color: "#0D5C54" };
      }
      if (t >= T.v5PageSlideIn) {
        const sk = RAMP_WHIP(OM.seg(t, T.v5PageSlideIn, T.v5PageSlideEnd));
        ax = -sk * 1360;
        showNext = true;
        nextSrc = "assets/app/02-vouchers-full.png";
        nx = (1 - sk) * 1360;
      }
    } else if (t >= T.v5PageSlideEnd && t < T.v6BridgeStart + 0.20) {
      showA = true;
      elAppFrame.style.opacity = "1";
      if (t < T.v5ReturnSite) {
        srcA = "assets/app/02-vouchers-full.png";
        const bp = RAMP_SILK(OM.seg(t, T.v5PopIn - 0.06, T.v5PopIn + 0.26));
        blurPx = bp * 8;
        scrimOp = bp * 0.34;
        if (t >= T.v5ClickEdit - 0.55 && t < T.v5PopIn) {
          spot = { x: 1072, y: 271, w: 156, h: 42, color: "#0D5C54" };
        }
      } else {
        srcA = "assets/app/03-vouchers-after.png";
        const unb = 1 - RAMP_SILK(OM.seg(t, T.v5ReturnSite, T.v5ReturnSite + 0.30));
        blurPx = unb * 7;
        scrimOp = unb * 0.26;
        if (t >= T.v5ReturnSite + 0.16) {
          spot = { x: 286, y: 634, w: 956, h: 115, color: "#BA1A1A" };
        }
      }
    } else if (t >= T.v6BridgeEnd - 0.12 && t < T.v7SlideEnd) {
      showA = true;
      elAppFrame.style.opacity = "1";
      if (t < T.wMoves + 0.08) {
        srcA = "assets/app/04-intake-empty.png";
        const bp = RAMP_SILK(OM.seg(t, T.wSnap - 0.04, T.wSnap + 0.24));
        blurPx = bp * 7.5;
        scrimOp = bp * 0.30;
        if (t >= T.v6BridgeEnd && t < T.wSnap) {
          spot = { x: 284, y: 294, w: 396, h: 250, color: "#0D5C54" };
        }
      } else {
        srcA = "assets/app/05-intake-redacted.png";
        const unb = 1 - RAMP_SILK(OM.seg(t, T.wMoves + 0.08, T.wMoves + 0.34));
        blurPx = unb * 5;
        scrimOp = unb * 0.22;
        if (t >= T.wMoves + 0.28 && t < T.v7NavStart) {
          spot = { x: 774, y: 146, w: 450, h: 194, color: "#0D5C54" };
        } else if (t >= T.v7NavStart && t < T.v7SlideIn) {
          spot = { x: 12, y: 306, w: 231, h: 48, color: "#0D5C54" };
        }
      }
      // v6 -> v7 TRUE ONETAKE LATERAL SLIDE (FIXES 0:31 hard cut!)
      if (t >= T.v7SlideIn) {
        const sk = RAMP_WHIP(OM.seg(t, T.v7SlideIn, T.v7SlideEnd));
        ax = -sk * 1360;
        showNext = true;
        nextSrc = "assets/app/06-ledger-intact.png";
        nx = (1 - sk) * 1360;
      }
    } else if (t >= T.v7SlideEnd && t < T.v8BridgeStart + 0.20) {
      showA = true;
      elAppFrame.style.opacity = "1";
      srcA = "assets/app/06-ledger-intact.png";
      srcB = "assets/app/07-ledger-tampered.png";
      if (t < T.v7ReturnSite) {
        const bp = RAMP_SILK(OM.seg(t, T.v7PopIn - 0.06, T.v7PopIn + 0.24));
        blurPx = bp * 8;
        scrimOp = bp * 0.32;
      } else {
        const unb = 1 - RAMP_SILK(OM.seg(t, T.v7ReturnSite, T.v7ReturnSite + 0.26));
        blurPx = unb * 6;
        scrimOp = unb * 0.24;
        if (t < T.wClickSeal + 0.04) {
          spot = { x: 986, y: 176, w: 111, h: 50, color: "#0D5C54" };
        } else {
          bMix = RAMP_SILK(OM.seg(t, T.wClickSeal + 0.03, T.wClickSeal + 0.22));
          spot = { x: 284, y: 165, w: 960, h: 74, color: "#BA1A1A" };
        }
      }
    } else if (t >= T.v8BridgeEnd - 0.12 && t < T.v9BridgeStart + 0.20) {
      showA = true;
      elAppFrame.style.opacity = "1";
      srcA = "assets/app/08-assistant-ask.png";
      const bp = RAMP_SILK(OM.seg(t, T.v8PopIn - 0.06, T.v8PopIn + 0.24));
      blurPx = bp * 8;
      scrimOp = bp * 0.32;
      if (t < T.v8PopIn) {
        spot = { x: 376, y: 376, w: 405, h: 105, color: "#BA1A1A" };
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

    if (spot) {
      elSpotRing.style.display = "block";
      elSpotRing.style.left = `${spot.x}px`;
      elSpotRing.style.top = `${spot.y}px`;
      elSpotRing.style.width = `${spot.w}px`;
      elSpotRing.style.height = `${spot.h}px`;
      elSpotRing.style.borderColor = spot.color;
      elSpotRing.style.background = spot.color === "#BA1A1A" ? "rgba(186,26,26,0.08)" : (spot.color === "#D99B26" ? "rgba(217,155,38,0.10)" : "rgba(13,92,84,0.08)");
    } else {
      elSpotRing.style.display = "none";
    }
    elHighBar.style.display = high ? "block" : "none";

    // Zero-parallax cursor inside #app-shell-frame (0.0px miss!)
    renderPageCursor(elAppCursor, elAppRipple, t, [
      { t0: T.v5NavStart, tClick: T.v5NavClick, tEnd: T.v5PageSlideIn + 0.04, from: [210, 174], to: POS_NAV_BUDGET },
      { t0: T.v5ClickEdit - 0.55, tClick: T.v5ClickEdit, tEnd: T.v5PopIn - 0.04, from: [940, 380], to: POS_EDIT_LAPTOP },
      { t0: T.v6BridgeEnd + 0.06, tClick: T.v6ClickDrop, tEnd: T.wSnap - 0.02, from: [650, 480], to: POS_DROP_ZONE },
      { t0: T.v7NavStart, tClick: T.v7NavClick, tEnd: T.v7SlideIn + 0.04, from: [210, 278], to: POS_NAV_RECORDS },
      { t0: T.v7ReturnSite + 0.06, tClick: T.wClickSeal, tEnd: T.wClickSeal + 0.14, from: [860, 280], to: POS_CHECK_ALL },
    ]);
  }

  // Opening v1 kinetic type + Rule-of-Thirds Split editorial typography (v1 & v2 — ZERO pauses!)
  function renderTypography(t) {
    // 1. v1 opening macro zoom-out (0.00 -> wWrong)
    if (t < T.wWrong + 0.08) {
      elTypeLayer.style.display = "flex";
      elTypeLayer.style.opacity = String(1 - RAMP_WHIP(OM.seg(t, T.wWrong - 0.16, T.wWrong + 0.08)));
      const kMacro = RAMP_SILK(OM.seg(t, 0.0, 0.55));
      elTypeHead.style.transform = `scale(${OM.lerp(4.2, 1.0, kMacro).toFixed(3)})`;
      const words = [
        { txt: "Paper", t0: 0.04, cls: "" },
        { txt: "&", t0: 0.28, cls: "" },
        { txt: "spreadsheets.", t0: 0.48, cls: "accent" },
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
    } else {
      elTypeLayer.style.display = "none";
    }

    // 2. Rule-of-Thirds Split Editorial Typography (Left 1/3, ZERO boxes — fills 0:02.2 -> 0:09.7 with continuous motion!)
    if (t >= T.wWrong - 0.05 && t < T.v2Start - 0.05) {
      elSplitLayer.style.display = "flex";
      const exit = RAMP_WHIP(OM.seg(t, T.v2Start - 0.30, T.v2Start - 0.05));
      elSplitLayer.style.opacity = String(1 - exit);
      elSplitLayer.style.transform = `translateX(${(-exit * 140).toFixed(1)}px)`;
      const lines = [
        { txt: "One wrong", t0: T.wWrong + 0.08, cls: "" },
        { txt: "spreadsheet edit.", t0: T.wOneWrong - 0.30, cls: "accent" },
        { txt: "Audit headache.", t0: T.wAudit - 0.20, cls: "warn" },
      ];
      elSplitHead.innerHTML = lines.map((ln) => {
        const r = OM.wordRise(t, ln.t0, { dist: 28, s0: 0.94 });
        return `<span class="st-line ${ln.cls}" style="opacity:${r.op.toFixed(3)}; transform:translateY(${r.y.toFixed(1)}px)">${ln.txt}</span>`;
      }).join("");
    } else if (t >= T.v2Start - 0.08 && t <= T.v3WipeStart + 0.26) {
      elSplitLayer.style.display = "flex";
      const exit = RAMP_WHIP(OM.seg(t, T.v3WipeStart - 0.06, T.v3WipeStart + 0.22));
      elSplitLayer.style.opacity = String(1 - exit);
      elSplitLayer.style.transform = `translateX(${(-exit * 220).toFixed(1)}px)`;
      const lines = [
        { txt: "How do you", t0: T.v2Start - 0.05, cls: "" },
        { txt: "catch mistakes", t0: T.wCatch - 0.10, cls: "accent" },
        { txt: "before anyone signs?", t0: T.wSigns - 0.38, cls: "warn" },
      ];
      elSplitHead.innerHTML = lines.map((ln) => {
        const r = OM.wordRise(t, ln.t0, { dist: 24, s0: 0.94 });
        return `<span class="st-line ${ln.cls}" style="opacity:${r.op.toFixed(3)}; transform:translateY(${r.y.toFixed(1)}px)">${ln.txt}</span>`;
      }).join("");
    } else {
      elSplitLayer.style.display = "none";
    }

    // 3. Full-bleed Kinetic Whip-Bridges (Levo 00:12 style — 0.46s fast momentum carries between major sections!)
    const bridges = [
      { t0: T.v6BridgeStart, t1: T.v6BridgeEnd, html: `Snap. <span class="warn">Redact.</span>` },
      { t0: T.v8BridgeStart, t1: T.v8BridgeEnd, html: `English · <span class="accent">Bisaya</span> · Tagalog` },
      { t0: T.v9BridgeStart, t1: T.v9BridgeEnd, html: `1-page <span class="accent">council brief.</span>` },
    ];
    let bActive = null;
    for (const b of bridges) {
      if (t >= b.t0 && t <= b.t1) { bActive = b; break; }
    }
    if (bActive) {
      elBridgeLayer.style.display = "flex";
      const kIn = RAMP_WHIP(OM.seg(t, bActive.t0, bActive.t0 + 0.14));
      const kOut = RAMP_WHIP(OM.seg(t, bActive.t1 - 0.14, bActive.t1));
      elBridgeLayer.style.clipPath = kOut > 0.001
        ? `inset(0 ${(kOut * 100).toFixed(2)}% 0 0)`
        : `inset(0 0 0 ${((1 - kIn) * 100).toFixed(2)}%)`;
      elBridgeText.innerHTML = bActive.html;
      elBridgeText.style.transform = `translateX(${(OM.lerp(120, 0, kIn) - kOut * 140).toFixed(1)}px) scale(${OM.lerp(0.90, 1.0, kIn).toFixed(3)})`;
    } else {
      elBridgeLayer.style.display = "none";
    }
  }

  // v1 paper misprint (Right 2/3 macro glide with scan beam + error callout — ZERO 0:03 pause!)
  function renderMisprint(t) {
    if (t < T.wWrong - 0.14 || t > T.v2Start + 0.45) {
      elMisprint.style.display = "none";
      return;
    }
    elMisprint.style.display = "block";
    const enter = RAMP_SILK(OM.seg(t, T.wWrong - 0.14, T.wWrong + 0.34));
    const exit = RAMP_WHIP(OM.seg(t, T.v2Start - 0.04, T.v2Start + 0.42));
    elMisprint.style.opacity = String(1 - exit);
    elMisprint.style.transform = `translateY(${(OM.lerp(340, 0, enter) - exit * 220).toFixed(1)}px) scale(${(OM.lerp(0.90, 1.0, enter) * OM.lerp(1.0, 0.25, exit)).toFixed(3)})`;

    // Animated amber scan line fills 0:03–0:05 so the paper is NEVER static!
    const sp = OM.seg(t, T.wOneWrong - 0.40, T.wAudit - 0.05);
    if (sp > 0 && sp < 1) {
      elMisprintScan.style.display = "block";
      elMisprintScan.style.top = `${(OM.lerp(220, 820, sp)).toFixed(1)}px`;
    } else {
      elMisprintScan.style.display = "none";
    }

    const [nx, ny, nw, nh] = PAPER_BOXES.summary.misprintRow;
    const mk = RAMP_SILK(OM.seg(t, T.wAudit - 0.12, T.wAudit + 0.24));
    if (mk > 0) {
      elMisprintMarker.style.display = "block";
      elMisprintMarker.style.left = `${(nx * 680 - 6).toFixed(1)}px`;
      elMisprintMarker.style.top = `${(ny * 1209 + 18).toFixed(1)}px`;
      elMisprintMarker.style.width = `${(nw * 680 + 12).toFixed(1)}px`;
      elMisprintMarker.style.height = `${(nh * 1209 - 14).toFixed(1)}px`;
      elMisprintMarker.style.transform = `scaleX(${mk.toFixed(3)})`;

      const ck = OM.spring(t - T.wAudit, 0.65, 22);
      elMisprintCallout.style.display = "block";
      elMisprintCallout.style.left = `${(nx * 680 + 20).toFixed(1)}px`;
      elMisprintCallout.style.top = `${(ny * 1209 - 38).toFixed(1)}px`;
      elMisprintCallout.style.transform = `scale(${OM.lerp(0.70, 1.0, ck).toFixed(3)})`;
    } else {
      elMisprintMarker.style.display = "none";
      elMisprintCallout.style.display = "none";
    }
  }

  // v2 -> v3 Animated Squircle Morph -> Exact real logo-mark.svg (ZERO ugly circle, ZERO blank teal!)
  function renderMorphAndBrand(t) {
    // Morphing squircle carries directly from v2 right side to dead-center at v3Drop!
    if (t >= T.v2Start + 0.15 && t < T.v3Drop + 0.06) {
      elMorph.style.display = "flex";
      const pop = OM.spring(t - (T.v2Start + 0.15), 0.70, 18);
      const goCenter = RAMP_WHIP(OM.seg(t, T.v3WipeStart - 0.15, T.v3Drop));
      const mx = OM.lerp(280, 0, goCenter);
      const rot = OM.lerp(-18, 0, goCenter);
      const sc = OM.lerp(0.65, 1.0, pop) * OM.lerp(0.86, 1.0, goCenter);
      elMorph.style.transform = `translateX(${mx.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
      elMorphStar.style.transform = `rotate(${((t - T.v2Start) * 90).toFixed(1)}deg)`;
    } else {
      elMorph.style.display = "none";
    }

    // Teal Brand Stage (v3 Reveal AND v10 Finale) — diagonal sweep with logo ALREADY building immediately!
    const inReveal = t >= T.v3WipeStart && t < T.v4Start + 0.50;
    const inFinale = t >= T.v10WipeStart;
    if (!inReveal && !inFinale) {
      elTeal.style.display = "none";
      elTeal.style.clipPath = "none";
      elFanCards.style.display = "none";
      return;
    }

    elTeal.style.display = "flex";
    if (inReveal) {
      const wipeIn = RAMP_WHIP(OM.seg(t, T.v3WipeStart, T.v3Drop + 0.04));
      const wipeOut = RAMP_WHIP(OM.seg(t, T.v4Start, T.v4Start + 0.44));
      if (wipeOut > 0.001) {
        const yCut = (1 - wipeOut) * 100;
        elTeal.style.clipPath = `polygon(0 0, 100% 0, 100% ${yCut.toFixed(2)}%, 0 ${Math.max(0, yCut - 14).toFixed(2)}%)`;
      } else if (wipeIn < 0.999) {
        const xCut = wipeIn * 124;
        elTeal.style.clipPath = `polygon(0 0, ${Math.min(100, xCut).toFixed(2)}% 0, ${Math.max(0, xCut - 24).toFixed(2)}% 100%, 0 100%)`;
      } else {
        elTeal.style.clipPath = "none";
      }
      // Logo starts building AT v3WipeStart + 0.14 so ZERO blank teal frames ever appear!
      BRAND.animateLogo(elTealMark, Math.max(0.08, t - (T.v3WipeStart + 0.10)));
      const wk = RAMP_SILK(OM.seg(t, T.v3Drop - 0.04, T.v3Drop + 0.34));
      elTealWord.style.opacity = String(wk);
      elTealWord.style.transform = `translateY(${OM.lerp(96, 0, wk).toFixed(1)}px)`;
      elTealTag.textContent = "Civic financial radar for every barangay hall.";
      elTealTag.style.opacity = String(OM.wordRise(t, T.v3Drop + 0.36).op);
      elTealCredit.style.display = "none";
    } else {
      const wipeIn = RAMP_WHIP(OM.seg(t, T.v10WipeStart, T.v10Drop + 0.04));
      if (wipeIn < 0.999) {
        const xCut = wipeIn * 124;
        elTeal.style.clipPath = `polygon(0 0, ${Math.min(100, xCut).toFixed(2)}% 0, ${Math.max(0, xCut - 24).toFixed(2)}% 100%, 0 100%)`;
      } else {
        elTeal.style.clipPath = "none";
      }
      BRAND.animateLogo(elTealMark, Math.max(0.08, t - (T.v10WipeStart + 0.10)));
      const wk = RAMP_SILK(OM.seg(t, T.v10Drop - 0.02, T.v10Drop + 0.36));
      elTealWord.style.opacity = String(wk);
      elTealWord.style.transform = `translateY(${OM.lerp(96, 0, wk).toFixed(1)}px)`;
      elTealTag.textContent = "Clear numbers for every barangay hall.";
      elTealTag.style.opacity = String(OM.wordRise(t, T.wClear - 0.08).op);
      elTealCredit.style.display = "inline-block";
      elTealCredit.style.opacity = String(OM.wordRise(t, T.wClear + 0.35).op);
    }

    // v3 -> v4 Fan-out metric cards (Nexyn 00:13 -> 00:15 carry into real Home!)
    if (t >= T.v4Start + 0.05 && t < T.v4FanEnd + 0.15) {
      elFanCards.style.display = "block";
      const kIn = RAMP_SILK(OM.seg(t, T.v4Start + 0.05, T.v4Start + 0.55));
      const kOut = RAMP_WHIP(OM.seg(t, T.v4FanEnd - 0.25, T.v4FanEnd + 0.15));
      const targets = [
        { id: "fc-1", x: -370, y: -155 },
        { id: "fc-2", x: 0, y: -175 },
        { id: "fc-3", x: 370, y: -155 },
      ];
      targets.forEach((c) => {
        const el = $(c.id);
        const x = OM.lerp(0, c.x, kIn);
        const y = OM.lerp(40, c.y, kIn);
        const sc = OM.lerp(0.45, 1.0, kIn) * OM.lerp(1.0, 0.72, kOut);
        el.style.opacity = String(Math.min(1, kIn * 2.5) * (1 - kOut));
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 60px) scale(${sc.toFixed(3)})`;
      });
    } else {
      elFanCards.style.display = "none";
    }
  }

  function renderBudgetFlow(t) {
    if (t < T.v5PopIn - 0.05 || t >= T.v5ReturnSite + 0.28) {
      elBudget.style.display = "none";
      return;
    }
    elBudget.style.display = "flex";
    const enter = OM.spring(t - T.v5PopIn, 0.72, 18);
    const exit = RAMP_WHIP(OM.seg(t, T.v5ReturnSite - 0.08, T.v5ReturnSite + 0.26));
    elBudget.style.opacity = String(Math.min(1, enter * 2.4) * (1 - exit));
    elBudget.style.transform = `translateZ(68px) scale(${(OM.lerp(0.84, 0.96, enter) * OM.lerp(1.0, 0.78, exit)).toFixed(3)}) translateY(${(exit * 140).toFixed(1)}px)`;

    const cutK = RAMP_WHIP(OM.seg(t, T.v5SliderStart, T.v5SliderEnd));
    const cap = Math.round(OM.lerp(80000, 65000, cutK) / 1000) * 1000;
    const pct = (cap - 50000) / 30000;
    elBfCapVal.textContent = `₱${cap.toLocaleString("en-US")}`;
    elBfSliderFill.style.width = `${(pct * 100).toFixed(1)}%`;
    elBfSliderThumb.style.left = `${(pct * 100).toFixed(1)}%`;

    const sigK = RAMP_SILK(OM.seg(t, T.v5SliderEnd - 0.05, T.wOver - 0.10));
    elBfSigLine.setAttribute("stroke-dashoffset", String((1 - sigK) * 100));
    elBfPulse.setAttribute("cx", String(OM.lerp(4, 136, sigK)));
    elBfPulse.setAttribute("opacity", sigK > 0.02 && sigK < 0.98 ? "1" : "0");
    elBfArrow.setAttribute("stroke", sigK > 0.8 ? "#BA1A1A" : "#BFC9C5");
    elBfSigLabel.textContent = sigK > 0.7 ? "Flagged!" : (sigK > 0.1 ? "Updating…" : "Linked");
    elBfSigLabel.style.color = sigK > 0.7 ? "#BA1A1A" : "#3F4946";

    const overK = RAMP_SILK(OM.seg(t, T.wOver - 0.12, T.wOver + 0.22));
    elBfCapLine.style.left = `${OM.lerp(100, 81.25, cutK).toFixed(1)}%`;
    elBfReqBar.style.background = lerpColor("#0D5C54", "#BA1A1A", overK);
    elBfRight.style.background = lerpColor("#F1F3EE", "#FFF1F0", overK);
    elBfRight.style.borderColor = lerpColor("#BFC9C5", "#BA1A1A", overK);
    if (overK > 0.30) {
      const sp = OM.spring(t - (T.wOver - 0.04), 0.62, 22);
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
    if (t < T.wSnap - 0.04 || t > T.wMoves + 0.34) {
      elCourt.style.display = "none";
      return;
    }
    const enter = OM.spring(t - T.wSnap, 0.72, 16);
    const out = RAMP_WHIP(OM.seg(t, T.wMoves - 0.08, T.wMoves + 0.32));
    elCourt.style.display = "block";
    elCourt.style.opacity = String(1 - out);
    elCourt.style.transform = `translateZ(64px) translateY(${(OM.lerp(240, 0, enter) - out * 680).toFixed(1)}px) scale(${(OM.lerp(0.68, 0.98, enter) * OM.lerp(1.0, 0.72, out)).toFixed(3)})`;

    const sp = OM.seg(t, T.wReads - 0.08, T.wRedacts + 0.10);
    if (sp > 0 && sp < 1) {
      elScanBeam.style.display = "block";
      elScanBeam.style.top = `${(sp * 1102).toFixed(1)}px`;
    } else {
      elScanBeam.style.display = "none";
    }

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
  }

  function renderSealChain(t) {
    if (t < T.v7PopIn - 0.05 || t >= T.v7ReturnSite + 0.24) {
      elSeal.style.display = "none";
      return;
    }
    elSeal.style.display = "flex";
    const enter = OM.spring(t - T.v7PopIn, 0.72, 18);
    const exit = RAMP_WHIP(OM.seg(t, T.v7ReturnSite - 0.08, T.v7ReturnSite + 0.24));
    elSeal.style.opacity = String(Math.min(1, enter * 2.4) * (1 - exit));
    elSeal.style.transform = `translateZ(68px) scale(${(OM.lerp(0.84, 0.96, enter) * OM.lerp(1.0, 0.76, exit)).toFixed(3)}) translateY(${(-exit * 64).toFixed(1)}px)`;

    const chK = RAMP_SILK(OM.seg(t, T.wChange - 0.06, T.wChange + 0.22));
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
    if (t < T.v8PopIn - 0.05 || t >= T.v9BridgeStart + 0.12) {
      elAi.style.display = "none";
      return;
    }
    elAi.style.display = "flex";
    const enter = OM.spring(t - T.v8PopIn, 0.72, 18);
    elAi.style.opacity = String(Math.min(1, enter * 2.4));
    elAi.style.transform = `translateZ(68px) scale(${OM.lerp(0.84, 0.96, enter).toFixed(3)})`;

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
      elAiFlag.style.transform = `translateY(${OM.lerp(24, 0, fk).toFixed(1)}px) scale(${OM.lerp(0.92, 1.0, fk).toFixed(3)})`;
    } else {
      elAiFlag.style.display = "none";
    }
  }

  function renderBrief(t) {
    if (t < T.v9BridgeEnd - 0.12 || t >= T.v10Drop + 0.04) {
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

    // Zero-parallax cursor inside #brief-stage
    renderPageCursor(elBriefCursor, elBriefRipple, t, [
      { t0: T.wSwitch - 0.42, tClick: T.wSwitch + 0.08, tEnd: T.wSwitch + 0.30, from: [980, 220], to: POS_BRIEF_BISAYA },
    ]);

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

  function renderImpacts(t) {
    let active = null;
    for (const imp of IMPACTS) {
      const dt = t - imp.t;
      if (dt >= 0 && dt <= 0.16) {
        active = { ...imp, dt };
        break;
      }
    }
    if (!active) {
      elImpact.style.display = "none";
      elImpactRing.style.display = "none";
      return;
    }
    const fk = Math.max(0, 1 - active.dt / 0.10);
    if (fk > 0.01) {
      elImpact.style.display = "block";
      elImpact.style.background = active.color;
      elImpact.style.opacity = (active.alpha * fk).toFixed(3);
      elImpact.style.borderColor = active.color;
    } else {
      elImpact.style.display = "none";
    }
    if (active.ring) {
      const rk = active.dt / 0.16;
      elImpactRing.style.display = "block";
      elImpactRing.style.borderColor = active.color;
      elImpactRing.style.opacity = String((1 - rk) * 0.78);
      elImpactRing.style.transform = `scale(${(0.45 + rk * 3.2).toFixed(3)})`;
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
    DUR = Number(linesResp.duration || 62.04);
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
