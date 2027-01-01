/* Refined BarangayForesight SVG mark + vector cursor helpers */

export function logoMarkSvg(size = 120, idPrefix = "bf") {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="${size}" height="${size}" style="display:block;flex-shrink:0;">
    <defs>
      <linearGradient id="${idPrefix}-bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0F7066" />
        <stop offset="100%" stop-color="#073C37" />
      </linearGradient>
      <radialGradient id="${idPrefix}-glow" cx="50%" cy="22%" r="48%">
        <stop offset="0%" stop-color="#B9EFE6" stop-opacity="0.24" />
        <stop offset="100%" stop-color="#B9EFE6" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="${idPrefix}-mint" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#B9EFE6" />
        <stop offset="100%" stop-color="#6FD0C1" />
      </linearGradient>
      <linearGradient id="${idPrefix}-gold" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#F2B94B" />
        <stop offset="100%" stop-color="#9E6604" />
      </linearGradient>
      <clipPath id="${idPrefix}-clip">
        <rect x="24" y="24" width="464" height="464" rx="116" />
      </clipPath>
    </defs>
    <g class="lg-backdrop">
      <rect x="24" y="24" width="464" height="464" rx="116" fill="url(#${idPrefix}-bg)" />
      <rect x="24" y="24" width="464" height="464" fill="url(#${idPrefix}-glow)" clip-path="url(#${idPrefix}-clip)" />
      <rect x="32" y="32" width="448" height="448" rx="108" fill="none" stroke="#B9EFE6" stroke-opacity="0.3" stroke-width="3.5" />
    </g>
    <g class="lg-radar" fill="none" stroke-linecap="round">
      <path class="lg-arc-outer" d="M 176 96 A 94 94 0 0 1 336 96" stroke="#B9EFE6" stroke-opacity="0.52" stroke-width="8" />
      <path class="lg-arc-inner" d="M 206 120 A 56 56 0 0 1 306 120" stroke="#B9EFE6" stroke-width="11" />
      <g class="lg-star">
        <circle cx="256" cy="134" r="14" fill="#FFDFB0" fill-opacity="0.24" />
        <path d="M 256 116 L 261 129 L 274 134 L 261 139 L 256 152 L 251 139 L 238 134 L 251 129 Z" fill="#F5C156" />
        <circle cx="256" cy="134" r="3.5" fill="#FFFFFF" />
      </g>
    </g>
    <g class="lg-base">
      <rect x="88" y="392" width="336" height="16" rx="8" fill="#B9EFE6" fill-opacity="0.36" />
      <rect x="212" y="395" width="88" height="10" rx="5" fill="#F2B94B" fill-opacity="0.92" />
    </g>
    <g class="lg-left">
      <rect x="110" y="250" width="86" height="142" rx="8" fill="#F6F7F4" />
      <rect x="130" y="280" width="18" height="76" rx="6" fill="#0D5C54" fill-opacity="0.26" />
      <rect x="158" y="280" width="18" height="76" rx="6" fill="#0D5C54" fill-opacity="0.26" />
    </g>
    <g class="lg-right">
      <rect x="316" y="250" width="86" height="142" rx="8" fill="#F6F7F4" />
      <rect x="336" y="280" width="18" height="76" rx="6" fill="#0D5C54" fill-opacity="0.26" />
      <rect x="364" y="280" width="18" height="76" rx="6" fill="#0D5C54" fill-opacity="0.26" />
    </g>
    <g class="lg-eaves">
      <rect x="90" y="228" width="114" height="24" rx="7" fill="#FFFFFF" />
      <rect x="308" y="228" width="114" height="24" rx="7" fill="#FFFFFF" />
    </g>
    <g class="lg-center">
      <rect x="192" y="200" width="128" height="192" rx="6" fill="#EAF0ED" />
      <rect x="184" y="196" width="28" height="196" rx="7" fill="url(#${idPrefix}-mint)" />
      <rect x="300" y="196" width="28" height="196" rx="7" fill="url(#${idPrefix}-mint)" />
      <rect x="224" y="232" width="64" height="10" rx="5" fill="#0D5C54" fill-opacity="0.82" />
      <rect x="238" y="250" width="36" height="6" rx="3" fill="#D99B26" />
    </g>
    <g class="lg-roof">
      <rect x="160" y="176" width="192" height="26" rx="8" fill="#FFFFFF" />
      <rect x="146" y="162" width="220" height="16" rx="7" fill="#B9EFE6" />
    </g>
    <g class="lg-door">
      <path d="M 228 392 V 314 A 28 28 0 0 1 284 314 V 392 Z" fill="url(#${idPrefix}-gold)" />
      <path d="M 237 392 V 318 A 19 19 0 0 1 275 318 V 392 Z" fill="#FFDFB0" fill-opacity="0.3" />
    </g>
  </svg>`;
}

export function cursorSvg(fill = "#171D1B", stroke = "#FFFFFF", size = 44) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M6 4L29 17.5L17.8 20.4L12.6 31L6 4Z" fill="${fill}" stroke="${stroke}" stroke-width="2.6" stroke-linejoin="round"/>
  </svg>`;
}

export function starSvg(size = 46, color = "#D99B26") {
  return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M24 2L29.5 18.5L46 24L29.5 29.5L24 46L18.5 29.5L2 24L18.5 18.5L24 2Z" fill="${color}"/>
    <circle cx="24" cy="24" r="4.5" fill="#FFFFFF" fill-opacity="0.9"/>
  </svg>`;
}
