// Brand SVG marks + exact (0,0) tip-anchored cursor pointer for BarangayForesight 16:9 promo.
window.BF_BRAND = (function () {
  function logoMarkSvg(size = 112) {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="4" y="4" width="112" height="112" rx="28" fill="#0B4741" stroke="rgba(185,239,230,0.28)" stroke-width="2.5"/>
        <!-- Radar arcs -->
        <path d="M29 45 C44 26, 76 26, 91 45" stroke="#7FE2D2" stroke-width="4.2" stroke-linecap="round" opacity="0.9"/>
        <path d="M40 53 C50 40, 70 40, 80 53" stroke="#B9EFE6" stroke-width="3.6" stroke-linecap="round"/>
        <!-- Four-point compass beacon star -->
        <path d="M60 15 L63.2 25.4 L73.5 28.5 L63.2 31.6 L60 42 L56.8 31.6 L46.5 28.5 L56.8 25.4 Z" fill="#F0B642"/>
        <!-- Stepped barangay hall roof -->
        <rect x="34" y="54" width="52" height="7" rx="3" fill="#B9EFE6"/>
        <rect x="26" y="61" width="68" height="8" rx="3" fill="#F6F7F4"/>
        <!-- Hall body -->
        <rect x="31" y="69" width="58" height="28" rx="4" fill="#F6F7F4"/>
        <!-- Twin mint pilasters -->
        <rect x="31" y="69" width="8" height="28" rx="2" fill="#8CD8CC"/>
        <rect x="81" y="69" width="8" height="28" rx="2" fill="#8CD8CC"/>
        <!-- Vertical slit windows -->
        <rect x="44" y="75" width="4.5" height="13" rx="2" fill="#0D5C54"/>
        <rect x="71.5" y="75" width="4.5" height="13" rx="2" fill="#0D5C54"/>
        <!-- Open gold civic arch portal -->
        <path d="M52 97 V82 C52 77.6, 55.6 74, 60 74 C64.4 74, 68 77.6, 68 82 V97 Z" fill="#D99B26"/>
        <!-- Base plinth -->
        <rect x="24" y="96" width="72" height="6.5" rx="3" fill="#B9EFE6"/>
      </svg>
    `;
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

  return { logoMarkSvg, starSvg, cursorSvg };
})();
