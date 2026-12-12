// Icon set — one definition per icon, rendered either as inline SVG (DOM)
// or onto a canvas (Path2D). All icons live in a 24×24 box.
// Colour 'cur' means "current colour": currentColor in SVG, the colour
// argument on canvas.

const circ = (cx, cy, r) => ell(cx, cy, r, r);
const ell  = (cx, cy, rx, ry) =>
  `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
const rr = (x, y, w, h, r) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}` +
  `h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;

function starPath(cx, cy, R, r) {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rad = i % 2 === 0 ? R : r;
    d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rad).toFixed(2) + ' ' + (cy + Math.sin(a) * rad).toFixed(2);
  }
  return d + 'Z';
}

const INK    = '#6B4A3A';
const FUR    = '#958472';
const PINK   = '#F08CA8';
const STAR_D = starPath(12, 12.6, 9.6, 4.5);
const SEED_D = 'M12 2.5C16.5 7 18.5 12 17.5 16.5C16.8 20 14.6 21.5 12 21.5C9.4 21.5 7.2 20 6.5 16.5C5.5 12 7.5 7 12 2.5Z';

// shape: { d, f: fill, s: stroke, w: strokeWidth }
export const ICONS = {
  // Dzungarian hamster face: small ears set to the side, dark crown and thin
  // stripe, bead eyes, white cheeks and muzzle, pink nose
  hamster: [
    { d: ell(4.3, 7.9, 2.2, 2.5), f: '#7C6B5D' }, { d: ell(19.7, 7.9, 2.2, 2.5), f: '#7C6B5D' },
    { d: ell(4.4, 8.1, 1.2, 1.5), f: '#D9AAA6' }, { d: ell(19.6, 8.1, 1.2, 1.5), f: '#D9AAA6' },
    { d: ell(12, 13.4, 9.7, 8.6), f: FUR },
    { d: 'M5.6 7.6C8 4.3 16 4.3 18.4 7.6C16.5 9.2 7.5 9.2 5.6 7.6Z', f: '#7C6B5D' },
    { d: 'M12 5V10', s: '#2B231E', w: 1.2 },
    { d: ell(12, 18.2, 8.6, 3.8), f: '#F8F4EC' },
    { d: ell(7.0, 15.6, 3.9, 2.9), f: '#F8F4EC' }, { d: ell(17.0, 15.6, 3.9, 2.9), f: '#F8F4EC' },
    { d: circ(12, 14.6, 2.7), f: '#F8F4EC' },
    { d: circ(7.7, 11.8, 1.45), f: '#17100E' }, { d: circ(16.3, 11.8, 1.45), f: '#17100E' },
    { d: circ(7.25, 11.3, 0.5), f: '#fff' }, { d: circ(15.85, 11.3, 0.5), f: '#fff' },
    { d: ell(12, 13.9, 1.0, 0.75), f: '#E2848F' },
    { d: 'M12 14.7V15.6M10.8 16.4Q11.7 16.5 12 15.6Q12.3 16.5 13.2 16.4', s: INK, w: 0.7 },
  ],
  seed: [
    { d: SEED_D, f: '#4A3B33' },
    { d: 'M12 6.5C12.8 10 12.8 15 12 19', s: '#F4E9D8', w: 1.4 },
    { d: 'M9.3 11C9 14 9.4 16.5 10 18.5', s: '#F4E9D8', w: 1.1 },
    { d: 'M14.7 11C15 14 14.6 16.5 14 18.5', s: '#F4E9D8', w: 1.1 },
  ],
  seedpale: [   // title screen: a soft warm beige seed (a dark one in the air reads as a bug)
    { d: SEED_D, f: '#C4AE93', s: '#AB957B', w: 0.9 },
    { d: 'M12 6.5C12.8 10 12.8 15 12 19', s: '#F8F0E2', w: 1.4 },
    { d: 'M9.3 11C9 14 9.4 16.5 10 18.5', s: '#F8F0E2', w: 1.1 },
    { d: 'M14.7 11C15 14 14.6 16.5 14 18.5', s: '#F8F0E2', w: 1.1 },
  ],
  coin: [
    { d: circ(12, 12, 10.2), f: '#F9C846', s: '#D99A1B', w: 1.5 },
    { d: circ(12, 12, 7.6), s: '#FCE59A', w: 1.2 },
    { d: 'M12 6.2C14.6 8.8 15.7 11.7 15.1 14.2C14.7 16.3 13.5 17.4 12 17.4C10.5 17.4 9.3 16.3 8.9 14.2C8.3 11.7 9.4 8.8 12 6.2Z', f: '#B5741A' },
    { d: 'M12 9.2V15.4', s: '#FCE59A', w: 1.1 },
  ],
  lock: [
    { d: 'M8 11V8a4 4 0 0 1 8 0V11', s: '#8F8494', w: 2.4 },
    { d: rr(5, 10.5, 14, 10.5, 3), f: '#B9AEBB' },
    { d: circ(12, 14.8, 1.6), f: '#6E6474' },
    { d: 'M12 15.4V18', s: '#6E6474', w: 1.6 },
  ],
  bag: [
    { d: 'M8.5 11V7.5a3.5 3.5 0 0 1 7 0V11', s: '#C2255C', w: 1.8 },
    { d: 'M5.2 8.8H18.8L20.2 19.3a2 2 0 0 1-2 2.2H5.8a2 2 0 0 1-2-2.2Z', f: '#F58FB0', s: '#C2255C', w: 1.2 },
    { d: starPath(12, 15.6, 3.4, 1.6), f: '#FFF3C4' },
  ],
  star:      [{ d: STAR_D, f: '#FFC83D', s: '#E59E0B', w: 1.5 }],
  starEmpty: [{ d: STAR_D, f: '#FFFDF8', s: '#A07850', w: 2 }],   // an empty slot: a clear outline
  clock: [
    { d: 'M10 2.6H14M12 2.6V4.6', s: INK, w: 2 },
    { d: circ(12, 13, 8.3), f: '#FFFDF8', s: INK, w: 2 },
    { d: 'M12 8.6V13L15 15', s: '#C2255C', w: 2 },
  ],
  pause: [{ d: rr(6, 5, 4.4, 14, 1.6), f: 'cur' }, { d: rr(13.6, 5, 4.4, 14, 1.6), f: 'cur' }],
  play:  [{ d: 'M8.5 5.6L18.5 12L8.5 18.4Z', f: 'cur', s: 'cur', w: 2.2 }],
  soundOn: [
    { d: 'M4 9.6H7.4L12 5.6V18.4L7.4 14.4H4Z', f: 'cur', s: 'cur', w: 1.4 },
    { d: 'M15.2 9a4.4 4.4 0 0 1 0 6', s: 'cur', w: 2 },
    { d: 'M17.8 6.4a8 8 0 0 1 0 11.2', s: 'cur', w: 2 },
  ],
  soundOff: [
    { d: 'M4 9.6H7.4L12 5.6V18.4L7.4 14.4H4Z', f: 'cur', s: 'cur', w: 1.4 },
    { d: 'M15.6 9.4L20.8 14.6M20.8 9.4L15.6 14.6', s: 'cur', w: 2.2 },
  ],
  grid: [
    { d: rr(4, 4, 7, 7, 2), f: 'cur' }, { d: rr(13, 4, 7, 7, 2), f: 'cur' },
    { d: rr(4, 13, 7, 7, 2), f: 'cur' }, { d: rr(13, 13, 7, 7, 2), f: 'cur' },
  ],
  home: [
    { d: rr(5.5, 10.5, 13, 10, 1.5), f: '#FFE9C7', s: INK, w: 1.4 },
    { d: 'M2.8 12L12 3.8L21.2 12Z', f: '#F27BA5', s: '#C2255C', w: 1.4 },
    { d: 'M10 20.5V16a2 2 0 0 1 4 0V20.5Z', f: '#8A5A3C' },
  ],
  back:  [{ d: 'M14.5 5.5L8 12L14.5 18.5', s: 'cur', w: 3 }],
  next:  [{ d: 'M9.5 5.5L16 12L9.5 18.5', s: 'cur', w: 3 }],
  down:  [{ d: 'M5.5 9L12 15.5L18.5 9', s: 'cur', w: 3 }],
  retry: [
    { d: 'M18.6 12.6a6.6 6.6 0 1 1-2-5.3', s: 'cur', w: 2.4 },
    { d: 'M17.4 3.4V7.8H13', s: 'cur', w: 2.4 },
  ],
  check: [{ d: 'M5.5 12.5L10 17L18.5 7.5', s: 'cur', w: 3 }],
  // Power-ups
  bait: [
    { d: 'M8 3.4C9.6 5 10.2 6.8 9.9 8.3C9.6 9.6 8.9 10.2 8 10.2C7.1 10.2 6.4 9.6 6.1 8.3C5.8 6.8 6.4 5 8 3.4Z', f: '#4A3B33' },
    { d: 'M13.5 2.4C15.1 4 15.7 5.8 15.4 7.3C15.1 8.6 14.4 9.2 13.5 9.2C12.6 9.2 11.9 8.6 11.6 7.3C11.3 5.8 11.9 4 13.5 2.4Z', f: '#5A4A40' },
    { d: 'M17.6 5C18.9 6.3 19.4 7.8 19.1 9C18.9 10 18.3 10.5 17.6 10.5C16.9 10.5 16.3 10 16.1 9C15.8 7.8 16.3 6.3 17.6 5Z', f: '#4A3B33' },
    { d: 'M8 5.6V9M13.5 4.6V8M17.6 6.8V9.6', s: '#F4E9D8', w: 0.9 },
    { d: 'M3 11.5H21a9 8.6 0 0 1-18 0Z', f: '#F58FB0', s: '#C2255C', w: 1.3 },
    { d: 'M8.4 20.4H15.6', s: '#C2255C', w: 2 },
  ],
  slowmo: [
    { d: 'M4.8 8.6L3.8 5.6M6.9 8.6L7.9 5.6', s: '#B98A2E', w: 1.3 },
    { d: 'M3.6 19.4V10.4a2.3 2.3 0 0 1 4.6 0V15.6H19a2.2 2.2 0 0 1 0 4.4H4.2Z', f: '#F6D58A', s: '#B98A2E', w: 1.2 },
    { d: circ(14.2, 11.6, 5.7), f: '#C9A0DC', s: '#9B6DB5', w: 1.3 },
    { d: 'M17 12a2.8 2.8 0 1 0-2.8 2.8', s: '#9B6DB5', w: 1.3 },
    { d: circ(5.4, 10.9, 0.75), f: INK },
  ],
  magnet: [
    { d: 'M4.6 4H9.6V12a2.4 2.4 0 0 0 4.8 0V4H19.4V12a7.4 7.4 0 0 1-14.8 0Z', f: '#EF6B7B', s: '#B8394B', w: 1.3 },
    { d: 'M4.6 4H9.6V7.6H4.6ZM14.4 4H19.4V7.6H14.4Z', f: '#F4F1F6', s: '#B8394B', w: 1.3 },
    { d: 'M2.2 16.6L3.8 15.8M21.8 16.6L20.2 15.8M12 22.4V20.9', s: '#F9C846', w: 1.4 },
  ],
  freeze: [
    { d: 'M12 2.8V21.2M4 7.4L20 16.6M20 7.4L4 16.6', s: '#4FA9DD', w: 2 },
    { d: 'M9.7 4.4L12 6.7L14.3 4.4M9.7 19.6L12 17.3L14.3 19.6', s: '#4FA9DD', w: 1.7 },
    { d: 'M4.3 10.6L7.4 9.4L6.6 6.2M19.7 13.4L16.6 14.6L17.4 17.8', s: '#4FA9DD', w: 1.7 },
    { d: 'M19.7 10.6L16.6 9.4L17.4 6.2M4.3 13.4L7.4 14.6L6.6 17.8', s: '#4FA9DD', w: 1.7 },
  ],
  // Landing page
  tree: [
    { d: rr(10.4, 18.5, 3.2, 4, 0.8), f: '#9A6B45' },
    { d: 'M12 4.2L17.2 10.6H14.9L19 15.2H16.4L20.4 19.6H3.6L7.6 15.2H5L9.1 10.6H6.8Z', f: '#6DBE8C', s: '#3F8F63', w: 1.2 },
    { d: starPath(12, 4, 2.9, 1.3), f: '#FFC83D', s: '#E59E0B', w: 0.8 },
    { d: circ(9.4, 13.4, 1), f: '#F27BA5' }, { d: circ(14.2, 16.6, 1), f: '#F9C846' }, { d: circ(13.4, 10.4, 0.9), f: '#7CC4F0' },
  ],
  album: [
    { d: rr(4.5, 3.5, 15, 17, 2.2), f: '#C7AEEB', s: '#7A4FC0', w: 1.4 },
    { d: 'M8.2 3.8V20.2', s: '#7A4FC0', w: 1.4 },
    { d: starPath(13.8, 11.8, 3.7, 1.7), f: '#FFE08A', s: '#E59E0B', w: 0.7 },
  ],
  heart: [
    { d: 'M12 20.4C5 15.6 3.2 12 3.2 9.2a4.6 4.6 0 0 1 8.8-1.9a4.6 4.6 0 0 1 8.8 1.9C20.8 12 19 15.6 12 20.4Z', f: '#F27BA5', s: '#C2255C', w: 1.3 },
  ],
  drop: [
    { d: 'M12 2.8C9.7 6.5 5.2 11 5.2 15a6.8 6.8 0 0 0 13.6 0c0-4-4.5-8.5-6.8-12.2Z', f: '#B9E6F3', s: '#317990', w: 1.7 },
    { d: 'M8.7 14.8c0 1.6.7 2.7 2.2 3.2', s: '#317990', w: 1.5 },
  ],
  sun: [
    { d: circ(12, 12, 4.8), f: '#FFD574', s: '#9B6227', w: 1.5 },
    { d: 'M12 2.5V4m0 16v1.5M2.5 12H4m16 0h1.5M5.2 5.2l1.2 1.2m11.2 11.2 1.2 1.2m0-13.6-1.2 1.2M6.4 17.6l-1.2 1.2', s: '#9B6227', w: 1.6 },
  ],
  moon: [
    { d: 'M13.5 3.2a8.9 8.9 0 1 0 7.3 12.5A7.8 7.8 0 0 1 13.5 3.2Z', f: '#DBD4F5', s: '#655189', w: 1.65 },
  ],
  bedding: [
    { d: 'M3 16.8c2.4-2.8 5-2.8 7.6-1.2 2.1-2.8 4.6-2.5 6.2-.8 1.6-.8 3.3-.1 4.2 2v3H3Z', f: '#EAD4AE', s: '#875A39', w: 1.6 },
    { d: 'M7 7.4l2.2 2.2m7.2-3.1-2.2 3.9m5.4 0 1.2-1.3', s: '#875A39', w: 1.7 },
  ],
  wheel: [
    { d: circ(12, 10.1, 7.4), f: '#C6E8D8', s: '#386859', w: 1.6 },
    { d: 'M12 5.6v9m-4.5-4.5h9M4.6 21h14.8M12 17.5V21', s: '#386859', w: 1.6 },
  ],
};

const paint = (c) => (c === 'cur' ? 'currentColor' : c);

// Inline SVG markup for DOM use.
export function icon(name, size = 24, cls = '') {
  const shapes = ICONS[name];
  if (!shapes) return '';
  let body = '';
  for (const sh of shapes) {
    body += `<path d="${sh.d}" fill="${sh.f ? paint(sh.f) : 'none'}"` +
      (sh.s ? ` stroke="${paint(sh.s)}" stroke-width="${sh.w || 1}" stroke-linecap="round" stroke-linejoin="round"` : '') + '/>';
  }
  return `<svg class="ic${cls ? ' ' + cls : ''}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
}

// HUD star that empties from the top: grey base, gold fill behind a clip
// rect (move its y from 0 to 24), dark outline on top.
export function drainStar(size, id) {
  return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">` +
    `<clipPath id="${id}"><rect x="0" y="0" width="24" height="24"/></clipPath>` +
    `<path class="star-base" d="${STAR_D}"/><path class="star-fill" d="${STAR_D}" clip-path="url(#${id})"/>` +
    `<path class="star-line" d="${STAR_D}" fill="none" stroke-linejoin="round"/></svg>`;
}

// Replace <i data-icon="name" data-size="24"></i> placeholders with inline SVG.
export function hydrateIcons(root = document) {
  for (const el of root.querySelectorAll('[data-icon]')) {
    el.innerHTML = icon(el.dataset.icon, Number(el.dataset.size) || 24);
    el.classList.add('ic-wrap');
  }
}

// Canvas rendering — the same shapes, centred on (cx, cy).
const _paths = {};
export function drawIcon(ctx, name, cx, cy, size = 24, color = '#fff') {
  const shapes = ICONS[name];
  if (!shapes) return;
  const paths = _paths[name] || (_paths[name] = shapes.map(sh => new Path2D(sh.d)));
  const k = size / 24;
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(k, k);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  shapes.forEach((sh, i) => {
    if (sh.f) { ctx.fillStyle = sh.f === 'cur' ? color : sh.f; ctx.fill(paths[i]); }
    if (sh.s) { ctx.strokeStyle = sh.s === 'cur' ? color : sh.s; ctx.lineWidth = sh.w || 1; ctx.stroke(paths[i]); }
  });
  ctx.restore();
}
