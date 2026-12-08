// Small shared helpers (math, colours, paths, text)
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Deterministic pseudo-random generator (mulberry32)
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

// amt < 0 darkens, amt > 0 lightens (-1..1)
export function shade(hex, amt) {
  const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
  const [r, g, b] = rgb(hex).map(v => Math.round(v + (t - v) * p));
  return `rgb(${r},${g},${b})`;
}

export function hexA(hex, a) {
  const [r, g, b] = rgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

export function luminance(hex) {
  const [r, g, b] = rgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

export function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

export function starPath(c, x, y, R, r, n = 5, rot = -Math.PI / 2) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = rot + i * Math.PI / n, d = i % 2 ? r : R;
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
    if (i) c.lineTo(px, py); else c.moveTo(px, py);
  }
  c.closePath();
}

// Smooth curve through a flat [x0,y0,x1,y1,...] point list
export function tracePath(c, p) {
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length - 2; i += 2) {
    c.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
  }
  c.lineTo(p[p.length - 2], p[p.length - 1]);
}

// Evenly spaced samples {x,y,a} along a flat polyline
export function resample(p, step) {
  const out = [];
  let carry = 0;
  for (let i = 0; i < p.length - 2; i += 2) {
    const x0 = p[i], y0 = p[i + 1], dx = p[i + 2] - x0, dy = p[i + 3] - y0;
    const L = Math.hypot(dx, dy);
    if (!L) continue;
    const a = Math.atan2(dy, dx);
    let d = carry;
    while (d <= L) {
      out.push({ x: x0 + dx * d / L, y: y0 + dy * d / L, a });
      d += step;
    }
    carry = d - L;
  }
  if (!out.length) out.push({ x: p[0] || 0, y: p[1] || 0, a: 0 });
  return out;
}

export function pathLength(p) {
  let L = 0;
  for (let i = 0; i < p.length - 2; i += 2) L += Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]);
  return L;
}

export function distToPath(p, x, y) {
  if (p.length < 4) return Math.hypot(x - p[0], y - p[1]);
  let best = Infinity;
  for (let i = 0; i < p.length - 2; i += 2) {
    const x0 = p[i], y0 = p[i + 1], dx = p[i + 2] - x0, dy = p[i + 3] - y0;
    const l2 = dx * dx + dy * dy;
    const t = l2 ? clamp(((x - x0) * dx + (y - y0) * dy) / l2, 0, 1) : 0;
    best = Math.min(best, Math.hypot(x - x0 - dx * t, y - y0 - dy * t));
  }
  return best;
}

// Lower-case text without diacritics, for forgiving comparisons
export function norm(s) {
  return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

// Czech plural: 1 baňka, 2-4 baňky, 5+ baněk
export function plural(n, one, few, many) {
  return n === 1 ? one : (n >= 2 && n <= 4 ? few : many);
}
