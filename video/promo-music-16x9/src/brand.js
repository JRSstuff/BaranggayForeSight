// Exact BarangayForesight logo from public/brand/logo-mark.svg + deterministic f(t) layer-by-layer build animator.
// Zero fake recreated SVGs: verbatim 512x512 geometry and layer IDs.
window.BF_BRAND = (function () {
  const OM = window.OM;

  function logoMarkSvg(size = 180, uid = "bf") {
    return `
      <svg id="${uid}-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="${size}" height="${size}" role="img" aria-label="BarangayForesight logo mark" style="overflow:visible; display:block;">
        <defs>
          <linearGradient id="${uid}-bg-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#0F7066" />
            <stop offset="100%" stop-color="#073C37" />
          </linearGradient>
          <radialGradient id="${uid}-glow-grad" cx="50%" cy="22%" r="48%">
            <stop offset="0%" stop-color="#B9EFE6" stop-opacity="0.22" />
            <stop offset="100%" stop-color="#B9EFE6" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="${uid}-mint-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#B9EFE6" />
            <stop offset="100%" stop-color="#6FD0C1" />
          </linearGradient>
          <linearGradient id="${uid}-gold-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#F2B94B" />
            <stop offset="100%" stop-color="#9E6604" />
          </linearGradient>
          <clipPath id="${uid}-squircle-clip">
            <rect x="24" y="24" width="464" height="464" rx="116" />
          </clipPath>
        </defs>

        <g class="bf-l-backdrop" style="transform-origin:256px 256px;">
          <rect x="24" y="24" width="464" height="464" rx="116" fill="url(#${uid}-bg-grad)" />
          <rect x="24" y="24" width="464" height="464" fill="url(#${uid}-glow-grad)" clip-path="url(#${uid}-squircle-clip)" />
          <rect x="32" y="32" width="448" height="448" rx="108" fill="none" stroke="#B9EFE6" stroke-opacity="0.30" stroke-width="4" />
        </g>

        <g class="bf-l-radar" fill="none" stroke-linecap="round">
          <path class="bf-r-outer" pathLength="100" d="M 176 96 A 94 94 0 0 1 336 96" stroke="#B9EFE6" stroke-opacity="0.55" stroke-width="8" />
          <path class="bf-r-inner" pathLength="100" d="M 206 120 A 56 56 0 0 1 306 120" stroke="#B9EFE6" stroke-width="11" />
          <g class="bf-r-dot" style="transform-origin:256px 134px;">
            <circle cx="256" cy="134" r="14" fill="#FFDFB0" fill-opacity="0.22" />
            <path d="M 256 116 L 261 129 L 274 134 L 261 139 L 256 152 L 251 139 L 238 134 L 251 129 Z" fill="#F5C156" />
            <circle cx="256" cy="134" r="3.5" fill="#FFFFFF" />
          </g>
        </g>

        <g class="bf-l-base" style="transform-origin:256px 400px;">
          <rect x="88" y="392" width="336" height="16" rx="8" fill="#B9EFE6" fill-opacity="0.38" />
          <rect x="212" y="395" width="88" height="10" rx="5" fill="#F2B94B" fill-opacity="0.92" />
        </g>

        <g class="bf-l-left-wing" style="transform-origin:153px 392px;">
          <rect x="110" y="250" width="86" height="142" rx="8" fill="#F6F7F4" />
          <rect x="130" y="280" width="18" height="76" rx="6" fill="#0D5C54" fill-opacity="0.26" />
          <rect x="158" y="280" width="18" height="76" rx="6" fill="#0D5C54" fill-opacity="0.26" />
        </g>

        <g class="bf-l-right-wing" style="transform-origin:359px 392px;">
          <rect x="316" y="250" width="86" height="142" rx="8" fill="#F6F7F4" />
          <rect x="336" y="280" width="18" height="76" rx="6" fill="#0D5C54" fill-opacity="0.26" />
          <rect x="364" y="280" width="18" height="76" rx="6" fill="#0D5C54" fill-opacity="0.26" />
        </g>

        <g class="bf-l-lower-eaves" style="transform-origin:256px 240px;">
          <rect x="90" y="228" width="114" height="24" rx="7" fill="#FFFFFF" />
          <rect x="308" y="228" width="114" height="24" rx="7" fill="#FFFFFF" />
        </g>

        <g class="bf-l-center" style="transform-origin:256px 392px;">
          <rect x="192" y="200" width="128" height="192" rx="6" fill="#EAF0ED" />
          <rect x="184" y="196" width="28" height="196" rx="7" fill="url(#${uid}-mint-grad)" />
          <rect x="300" y="196" width="28" height="196" rx="7" fill="url(#${uid}-mint-grad)" />
          <rect x="224" y="232" width="64" height="10" rx="5" fill="#0D5C54" fill-opacity="0.82" />
          <rect x="238" y="250" width="36" height="6" rx="3" fill="#D99B26" />
        </g>

        <g class="bf-l-upper-roof" style="transform-origin:256px 175px;">
          <rect x="160" y="176" width="192" height="26" rx="8" fill="#FFFFFF" />
          <rect x="146" y="162" width="220" height="16" rx="7" fill="#B9EFE6" />
        </g>

        <g class="bf-l-door" style="transform-origin:256px 392px;">
          <path d="M 228 392 V 314 A 28 28 0 0 1 284 314 V 392 Z" fill="url(#${uid}-gold-grad)" />
          <path d="M 237 392 V 318 A 19 19 0 0 1 275 318 V 392 Z" fill="#FFDFB0" fill-opacity="0.3" />
        </g>
      </svg>
    `;
  }

  // Deterministic layer-by-layer build of the exact real logo mark as a pure function of localT (0.0 -> 0.95s)
  function animateLogo(container, localT) {
    const svg = container.querySelector("svg");
    if (!svg) return;
    const silk = OM.bezier(0.22, 1, 0.36, 1);

    const setLayer = (sel, t0, dur, fn) => {
      const el = svg.querySelector(sel);
      if (!el) return;
      const k = OM.seg(localT, t0, t0 + dur);
      const e = silk(k);
      fn(el, e, k, OM.spring(localT - t0, 0.66, 20));
    };

    setLayer(".bf-l-backdrop", 0.00, 0.34, (el, e, k, sp) => {
      el.style.opacity = String(Math.min(1, k * 2.4));
      el.style.transform = `scale(${OM.lerp(0.68, 1.0, sp).toFixed(3)})`;
    });
    setLayer(".bf-l-base", 0.08, 0.28, (el, e, k) => {
      el.style.opacity = String(Math.min(1, k * 3));
      el.style.transform = `scaleX(${OM.lerp(0.15, 1.0, e).toFixed(3)})`;
    });
    setLayer(".bf-l-left-wing", 0.14, 0.32, (el, e, k) => {
      el.style.opacity = String(Math.min(1, k * 3));
      el.style.transform = `translateY(${OM.lerp(56, 0, e).toFixed(1)}px) scaleY(${OM.lerp(0.3, 1.0, e).toFixed(3)})`;
    });
    setLayer(".bf-l-right-wing", 0.18, 0.32, (el, e, k) => {
      el.style.opacity = String(Math.min(1, k * 3));
      el.style.transform = `translateY(${OM.lerp(56, 0, e).toFixed(1)}px) scaleY(${OM.lerp(0.3, 1.0, e).toFixed(3)})`;
    });
    setLayer(".bf-l-lower-eaves", 0.26, 0.26, (el, e, k) => {
      el.style.opacity = String(Math.min(1, k * 3));
      el.style.transform = `translateY(${OM.lerp(-28, 0, e).toFixed(1)}px)`;
    });
    setLayer(".bf-l-center", 0.28, 0.34, (el, e, k) => {
      el.style.opacity = String(Math.min(1, k * 3));
      el.style.transform = `scaleY(${OM.lerp(0.12, 1.0, e).toFixed(3)})`;
    });
    setLayer(".bf-l-upper-roof", 0.38, 0.28, (el, e, k, sp) => {
      el.style.opacity = String(Math.min(1, k * 3));
      el.style.transform = `translateY(${OM.lerp(-40, 0, sp).toFixed(1)}px)`;
    });
    setLayer(".bf-l-door", 0.44, 0.28, (el, e, k, sp) => {
      el.style.opacity = String(Math.min(1, k * 3));
      el.style.transform = `scaleY(${OM.lerp(0.05, 1.0, sp).toFixed(3)})`;
    });

    // Radar arcs draw on live via stroke-dashoffset
    const innerArc = svg.querySelector(".bf-r-inner");
    const outerArc = svg.querySelector(".bf-r-outer");
    if (innerArc) {
      const k = silk(OM.seg(localT, 0.50, 0.78));
      innerArc.style.strokeDasharray = "100";
      innerArc.style.strokeDashoffset = String((1 - k) * 100);
      innerArc.style.opacity = k > 0.02 ? "1" : "0";
    }
    if (outerArc) {
      const k = silk(OM.seg(localT, 0.58, 0.88));
      outerArc.style.strokeDasharray = "100";
      outerArc.style.strokeDashoffset = String((1 - k) * 100);
      outerArc.style.opacity = k > 0.02 ? "0.55" : "0";
    }
    setLayer(".bf-r-dot", 0.54, 0.36, (el, e, k, sp) => {
      el.style.opacity = String(Math.min(1, k * 3));
      el.style.transform = `scale(${OM.lerp(0.1, 1.0, sp).toFixed(3)}) rotate(${OM.lerp(-180, 0, e).toFixed(1)}deg)`;
    });
  }

  function starSvg(size = 44, fill = "#D99B26") {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M24 2 L28.5 19.5 L46 24 L28.5 28.5 L24 46 L19.5 28.5 L2 24 L19.5 19.5 Z" fill="${fill}"/>
      </svg>
    `;
  }

  // Cursor tip sits EXACTLY at SVG coordinate (0, 0) for dead-center DOM clicks.
  function cursorSvg() {
    return `
      <svg width="34" height="38" viewBox="0 0 34 38" fill="none" xmlns="http://www.w3.org/2000/svg" style="overflow:visible; display:block;">
        <path d="M0 0 L0 29 L8.2 21.8 L14.4 34.8 L19.6 32.3 L13.6 19.5 L24.5 18.8 Z"
              fill="#171D1B" stroke="#FFFFFF" stroke-width="2.4" stroke-linejoin="round" />
      </svg>
    `;
  }

  return { logoMarkSvg, animateLogo, starSvg, cursorSvg };
})();
