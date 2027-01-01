/* Pure deterministic motion math helpers — zero wall-clock timers */

export function clamp(v, min = 0, max = 1) {
  return Math.max(min, Math.min(max, v));
}

export function lerp(a, b, p) {
  return a + (b - a) * p;
}

export function prog(t, start, end) {
  if (end <= start) return t >= end ? 1 : 0;
  return clamp((t - start) / (end - start), 0, 1);
}

export function easeOutCubic(p) {
  const x = clamp(p);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInCubic(p) {
  const x = clamp(p);
  return x * x * x;
}

export function easeInOutCubic(p) {
  const x = clamp(p);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutExpo(p) {
  const x = clamp(p);
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

export function easeOutQuint(p) {
  const x = clamp(p);
  return 1 - Math.pow(1 - x, 5);
}

export function easeOutBack(p, s = 1.65) {
  const x = clamp(p);
  const c = s + 1;
  return 1 + c * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);
}

export function spring(p, stiffness = 9.5, damping = 5.2) {
  const x = clamp(p);
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const val = 1 - Math.exp(-damping * x) * Math.cos(stiffness * x);
  const endVal = 1 - Math.exp(-damping) * Math.cos(stiffness);
  return val / (endVal || 1);
}

export function quadBezier(p0, p1, p2, u) {
  const t = clamp(u);
  const m = 1 - t;
  return {
    x: m * m * p0.x + 2 * m * t * p1.x + t * t * p2.x,
    y: m * m * p0.y + 2 * m * t * p1.y + t * t * p2.y,
  };
}

export function formatPHP(n, decimals = 2) {
  return (
    "PHP " +
    n.toLocaleString("en-PH", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
  );
}

export function drawHalftoneWipe(canvas, progress, color, originX = 960, originY = 540) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  if (progress <= 0.001) return;

  const spacing = 44;
  const maxDist = Math.hypot(
    Math.max(originX, w - originX),
    Math.max(originY, h - originY)
  );
  const maxR = spacing * 0.78;
  ctx.fillStyle = color;

  if (progress >= 0.999) {
    ctx.fillRect(0, 0, w, h);
    return;
  }

  for (let y = spacing / 2; y < h + spacing; y += spacing) {
    for (let x = spacing / 2; x < w + spacing; x += spacing) {
      const dist = Math.hypot(x - originX, y - originY) / maxDist;
      // Spread wave from center outward
      const localP = clamp((progress * 1.48 - dist * 0.58) / 0.62, 0, 1);
      if (localP <= 0.01) continue;
      const r = maxR * easeInOutCubic(localP);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function applyBlurReveal(el, p, dx = 28, dy = 0, maxBlur = 10) {
  const e = easeOutCubic(p);
  el.style.opacity = String(clamp(e * 1.15));
  el.style.transform = `translate3d(${lerp(dx, 0, e)}px, ${lerp(dy, 0, e)}px, 0)`;
  const blur = lerp(maxBlur, 0, e);
  el.style.filter = blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : "none";
}

export function setCursor(el, x, y, press = 0, opacity = 1) {
  const s = 1 - press * 0.16;
  el.style.opacity = String(clamp(opacity));
  el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${s.toFixed(3)})`;
}
