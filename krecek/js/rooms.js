// Room backgrounds — themed scenes painted with plain Canvas 2D (one wall and one floor per world).
// Wall decor is drawn in "design units" (wall strip ≈ 120 units tall, origin on the
// floor line) so it scales with the wall height; floors are drawn in CSS px × u.
// The static scene is rendered once per (room, size) into a cached canvas; each frame
// is one blit plus a few small animated details (lights, snow, bubbles, clouds…).

export const ROOM_IDS = ['pokoj', 'kuchyn', 'zahrada', 'koupelna', 'vanoce', 'puda', 'dilna', 'zima', 'obyvak', 'vesmir'];

const PALETTES = {
  pokoj:    { wall: '#FFE9E1', floor: '#EBC99B', floorDark: '#C99B66', accent: '#F4A0B9', ink: '#8A5A4A' },
  kuchyn:   { wall: '#DDF2E6', floor: '#F6ECD9', floorDark: '#CDBB98', accent: '#7CCBA6', ink: '#55786A' },
  zahrada:  { wall: '#BDE6FB', floor: '#C6E8A8', floorDark: '#8FC777', accent: '#F7C948', ink: '#4E7F45' },
  koupelna: { wall: '#D5F1F2', floor: '#ECF8F8', floorDark: '#A9D6DB', accent: '#57C3CC', ink: '#4B8A93' },
  vanoce:   { wall: '#D4877D', floor: '#EDCBA0', floorDark: '#C2946A', accent: '#5FB07A', ink: '#8A4A44' },
  puda:     { wall: '#5A5488', floor: '#7A6A86', floorDark: '#5B4E6C', accent: '#FFE27A', ink: '#2E2A52' },
  dilna:    { wall: '#F4E6CC', floor: '#E8D3AC', floorDark: '#C4A777', accent: '#E8743B', ink: '#7A5A3C' },
  zima:     { wall: '#C2DFF7', floor: '#E6F1FC', floorDark: '#BDD4EC', accent: '#5FA8D8', ink: '#4D6B8E' },
  obyvak:   { wall: '#FCE8C8', floor: '#EBC99B', floorDark: '#C79B68', accent: '#EF8B68', ink: '#7E5438' },
  vesmir:   { wall: '#2B2B63', floor: '#BDC4DC', floorDark: '#949EC0', accent: '#FFD34D', ink: '#282A54' },
};

export function roomPalette(roomId) {
  return { ...(PALETTES[roomId] || PALETTES.pokoj) };
}

const TAU = Math.PI * 2;
const LW = 1.2;
// Cheap deterministic noise for scattered details
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const frac = (x) => x - Math.floor(x);

// ───── Tiny drawing helpers ─────
function rr(c, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function paint(c, fill, stroke, lw) {
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || LW; c.stroke(); }
}
function box(c, x, y, w, h, r, fill, stroke, lw) { rr(c, x, y, w, h, r); paint(c, fill, stroke, lw); }
function disc(c, x, y, r, fill, stroke, lw) { c.beginPath(); c.arc(x, y, r, 0, TAU); paint(c, fill, stroke, lw); }
function oval(c, x, y, rx, ry, fill, stroke, lw) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); paint(c, fill, stroke, lw); }
function line(c, x1, y1, x2, y2, stroke, lw) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = stroke; c.lineWidth = lw || LW; c.stroke();
}
function vgrad(c, y0, y1, c0, c1) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, c0); g.addColorStop(1, c1);
  return g;
}
function heart(c, x, y, s) {
  c.beginPath();
  c.moveTo(x, y + s * 0.42);
  c.bezierCurveTo(x - s * 0.75, y - s * 0.05, x - s * 0.38, y - s * 0.6, x, y - s * 0.2);
  c.bezierCurveTo(x + s * 0.38, y - s * 0.6, x + s * 0.75, y - s * 0.05, x, y + s * 0.42);
  c.closePath();
}
function star(c, x, y, r) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r;
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.closePath();
}
// Union-outlined blob: stroke every circle first, then fill them all
function blob(c, pts, fill, stroke, lw) {
  if (stroke) {
    c.strokeStyle = stroke; c.lineWidth = lw || LW * 2;
    for (const p of pts) { c.beginPath(); c.arc(p[0], p[1], p[2], 0, TAU); c.stroke(); }
  }
  c.fillStyle = fill;
  c.beginPath();
  for (const p of pts) { c.moveTo(p[0] + p[2], p[1]); c.arc(p[0], p[1], p[2], 0, TAU); }
  c.fill();
}
function cloud(c, x, y, s, fill) {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x - s * 0.9, y, s * 0.55, 0, TAU); c.arc(x - s * 0.25, y - s * 0.35, s * 0.75, 0, TAU);
  c.arc(x + s * 0.6, y - s * 0.1, s * 0.6, 0, TAU); c.rect(x - s * 0.9, y - s * 0.1, s * 1.5, s * 0.65);
  c.fill();
}
function pottedPlant(c, x, y, s, pot, leaf, leafD) {
  c.lineCap = 'round';
  for (const a of [-0.9, -0.3, 0.3, 0.9]) {
    c.beginPath(); c.ellipse(x + Math.sin(a) * s * 0.55, y - s * 0.95 - Math.cos(a) * s * 0.45, s * 0.24, s * 0.52, a, 0, TAU);
    paint(c, leaf, leafD, LW * 0.8);
  }
  c.beginPath();
  c.moveTo(x - s * 0.5, y - s * 0.7); c.lineTo(x + s * 0.5, y - s * 0.7); c.lineTo(x + s * 0.36, y); c.lineTo(x - s * 0.36, y);
  c.closePath(); paint(c, pot, 'rgba(120,70,50,0.45)');
}
function baseboard(c, W, hgt, fill, edge) {
  c.fillStyle = fill; c.fillRect(0, -hgt, W, hgt);
  c.fillStyle = edge; c.fillRect(0, -hgt, W, 1); c.fillRect(0, -1, W, 1);
}
// Daytime window with fluffy clouds
function dayWindow(c, x, y, ww, wh, edge) {
  rr(c, x, y, ww, wh, 6); c.fillStyle = vgrad(c, y, y + wh, '#BFE6FB', '#E6F6FF'); c.fill();
  c.save(); rr(c, x, y, ww, wh, 6); c.clip();
  cloud(c, x + ww * 0.42, y + wh * 0.36, ww * 0.16, 'rgba(255,255,255,0.92)');
  cloud(c, x + ww * 0.80, y + wh * 0.70, ww * 0.10, 'rgba(255,255,255,0.92)');
  c.restore();
  rr(c, x, y, ww, wh, 6); paint(c, null, '#FFFDF8', 4.5);
  c.lineWidth = 3; c.beginPath();
  c.moveTo(x + ww / 2, y); c.lineTo(x + ww / 2, y + wh);
  c.moveTo(x, y + wh / 2); c.lineTo(x + ww, y + wh / 2); c.stroke();
  rr(c, x - 2.3, y - 2.3, ww + 4.6, wh + 4.6, 8); paint(c, null, edge);
  box(c, x - 7, y + wh + 1.5, ww + 14, 6, 3, '#FFFDF8', edge);
}

// ───── Floors (CSS px) ─────
function topShadow(c, w, floorY, u, rgb, a) {
  const g = c.createLinearGradient(0, floorY, 0, floorY + 26 * u);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(0, floorY, w, 26 * u);
}
function plankFloor(c, w, h, floorY, u, c0, c1, seam) {
  c.fillStyle = vgrad(c, floorY, h, c0, c1); c.fillRect(0, floorY, w, h - floorY);
  // Planks: rows get taller towards the viewer
  c.strokeStyle = seam; c.lineWidth = 1.5; c.lineCap = 'butt';
  c.beginPath();
  let y = floorY, ph = 24 * u, i = 0;
  while (y < h) {
    const y2 = y + ph, pw = ph * 4.2;
    c.moveTo(0, y2); c.lineTo(w, y2);
    for (let x = -rnd(i) * pw; x < w; x += pw) if (x > 0) { c.moveTo(x, y); c.lineTo(x, y2); }
    y = y2; ph *= 1.12; i++;
  }
  c.stroke();
}
// Square tiles in gentle perspective; tint = alternate-tile fill (or null), seam = joint colour
function tileFloor(c, w, h, floorY, u, size, tint, seam, dots) {
  const cx = w / 2, f = (y) => 1 + (y - floorY) / (700 * u), tw = size * u;
  const kMax = Math.ceil(cx / tw) + 1;
  if (tint) {
    c.fillStyle = tint; c.beginPath();
    for (let y = floorY, i = 0; y < h; i++) {
      const y2 = y + tw * 0.62 * f(y), a = tw * f(y), b = tw * f(y2);
      for (let k = -kMax + ((i + kMax) & 1); k < kMax; k += 2) {
        if (cx + (k + 1) * b < 0 || cx + k * b > w) continue;
        c.moveTo(cx + k * a, y); c.lineTo(cx + (k + 1) * a, y); c.lineTo(cx + (k + 1) * b, y2); c.lineTo(cx + k * b, y2); c.closePath();
      }
      y = y2;
    }
    c.fill();
  }
  if (seam) {
    c.strokeStyle = seam; c.lineWidth = 1.2; c.beginPath();
    for (let y = floorY; y < h;) { y += tw * 0.62 * f(y); c.moveTo(0, y); c.lineTo(w, y); }
    for (let k = -kMax; k <= kMax; k++) { c.moveTo(cx + k * tw, floorY); c.lineTo(cx + k * tw * f(h), h); }
    c.stroke();
  }
  if (dots) {
    c.fillStyle = dots; c.beginPath();
    for (let y = floorY; y < h;) {
      y += tw * 0.62 * f(y);
      const a = tw * f(y), r = 2.2 * u * f(y);
      for (let k = -kMax; k <= kMax; k++) {
        const x = cx + k * a;
        if (x < -r || x > w + r) continue;
        c.moveTo(x, y - r); c.lineTo(x + r * 1.3, y); c.lineTo(x, y + r); c.lineTo(x - r * 1.3, y); c.closePath();
      }
    }
    c.fill();
  }
}

function floorPokoj(c, w, h, floorY, u) {
  plankFloor(c, w, h, floorY, u, '#F0D3A8', '#E5BD8C', 'rgba(160,110,60,0.22)');
  topShadow(c, w, floorY, u, '140,90,50', 0.20);
}

function floorKuchyn(c, w, h, floorY, u) {
  c.fillStyle = vgrad(c, floorY, h, '#FBF4E6', '#F3E8D3'); c.fillRect(0, floorY, w, h - floorY);
  tileFloor(c, w, h, floorY, u, 46, 'rgba(140,205,175,0.20)', 'rgba(150,170,150,0.16)', null);
  // A few crumbs
  const fh = h - floorY;
  for (let g = 0; g < 3; g++) {
    const gx = w * (0.12 + 0.3 * g + rnd(g + 40) * 0.1), gy = floorY + fh * (0.16 + rnd(g + 50) * 0.6);
    for (let i = 0; i < 5; i++) {
      const s = g * 10 + i;
      oval(c, gx + (rnd(s) - 0.5) * 34 * u, gy + (rnd(s + 7) - 0.5) * 16 * u, (1.3 + rnd(s + 3) * 1.4) * u, (1 + rnd(s + 5)) * u,
        i % 2 ? '#D9AE72' : '#C4935A');
    }
  }
  topShadow(c, w, floorY, u, '110,120,90', 0.16);
}

function floorZahrada(c, w, h, floorY, u) {
  const fh = h - floorY;
  c.fillStyle = vgrad(c, floorY, h, '#CFEDB2', '#BEE4A1'); c.fillRect(0, floorY, w, fh);
  // Mowed stripes
  c.fillStyle = 'rgba(255,255,255,0.13)';
  for (let y = floorY, ph = 30 * u, i = 0; y < h; y += ph, ph *= 1.12, i++) if (i % 2) c.fillRect(0, y, w, ph);
  // Grass tufts
  const n = Math.min(150, Math.floor(w * fh / 7000));
  c.strokeStyle = 'rgba(96,165,84,0.42)'; c.lineWidth = 1.4 * u; c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const x = rnd(i * 3 + 1) * w, y = floorY + 12 * u + rnd(i * 3 + 2) * (fh - 14 * u), s = (3 + rnd(i) * 2.5) * u;
    c.moveTo(x - s * 0.7, y - s); c.lineTo(x, y); c.lineTo(x + s * 0.7, y - s);
    c.moveTo(x, y); c.lineTo(x, y - s * 1.25);
  }
  c.stroke();
  // Daisies and a few pink blossoms
  const m = Math.min(26, Math.floor(w * fh / 30000));
  for (let i = 0; i < m; i++) {
    const x = rnd(i * 5 + 100) * w, y = floorY + 20 * u + rnd(i * 5 + 101) * (fh - 28 * u), r = (2.1 + rnd(i + 9) * 0.9) * u;
    c.fillStyle = i % 4 === 3 ? '#FFD3E2' : '#FFFFFF';
    c.beginPath();
    for (let p = 0; p < 5; p++) {
      const a = p * TAU / 5 + i;
      c.moveTo(x + Math.cos(a) * r + r * 0.72, y + Math.sin(a) * r * 0.8);
      c.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, r * 0.72, r * 0.6, 0, 0, TAU);
    }
    c.fill();
    oval(c, x, y, r * 0.6, r * 0.5, '#F9CF4A');
  }
  topShadow(c, w, floorY, u, '70,130,60', 0.20);
  // Grass edge creeping up the fence
  c.fillStyle = '#C3E7A6'; c.beginPath(); c.moveTo(0, floorY + 2);
  const sw = 7 * u;
  for (let x = 0, i = 0; x < w + sw; x += sw, i++) {
    c.lineTo(x + sw * 0.5, floorY - (3 + rnd(i + 300) * 6) * u); c.lineTo(x + sw, floorY + 1);
  }
  c.lineTo(w, floorY + 2); c.closePath(); c.fill();
}

function floorKoupelna(c, w, h, floorY, u) {
  const fh = h - floorY;
  c.fillStyle = vgrad(c, floorY, h, '#F5FCFC', '#E7F6F6'); c.fillRect(0, floorY, w, fh);
  tileFloor(c, w, h, floorY, u, 50, 'rgba(130,210,215,0.10)', 'rgba(110,185,195,0.30)', 'rgba(110,200,208,0.42)');
  // Small puddles
  if (fh > 70 * u) {
    for (const [fx, fy, s] of [[0.20, 0.30, 1], [0.63, 0.62, 1.25], [0.34, 0.88, 0.85]]) {
      const x = w * fx, y = floorY + fh * fy, r = 17 * u * s;
      c.beginPath();
      c.ellipse(x, y, r, r * 0.42, 0, 0, TAU);
      c.ellipse(x + r * 0.85, y + r * 0.12, r * 0.5, r * 0.26, 0, 0, TAU);
      c.fillStyle = 'rgba(150,218,236,0.50)'; c.fill();
      c.beginPath(); c.ellipse(x, y, r, r * 0.42, 0, 0, TAU);
      paint(c, null, 'rgba(110,190,215,0.45)', 1.2);
      c.beginPath(); c.ellipse(x - r * 0.25, y - r * 0.06, r * 0.5, r * 0.2, 0, Math.PI * 1.05, Math.PI * 1.75);
      c.lineCap = 'round'; paint(c, null, 'rgba(255,255,255,0.95)', 2 * u);
    }
  }
  topShadow(c, w, floorY, u, '70,140,150', 0.16);
}

function floorVanoce(c, w, h, floorY, u, d) {
  const fh = h - floorY;
  plankFloor(c, w, h, floorY, u, '#F3D8B2', '#E9C397', 'rgba(165,105,65,0.20)');
  // Big soft rug (flat decal)
  const rx = Math.min(w * 0.38, 270 * u), ry = Math.min(fh * 0.27, rx * 0.62), cx = w * 0.46, cy = floorY + fh * 0.58;
  if (ry > 24 * u) {
    oval(c, cx, cy, rx, ry, '#F8E8D4', 'rgba(203,104,94,0.42)', 3 * u);
    oval(c, cx, cy, rx - 9 * u, ry - 8 * u, null, 'rgba(95,176,122,0.36)', 2 * u);
    c.fillStyle = 'rgba(214,120,110,0.30)';
    c.beginPath();
    const n = Math.max(10, Math.round(rx / (13 * u)));
    for (let i = 0; i < n; i++) {
      const a = i * TAU / n, px = cx + Math.cos(a) * (rx - 19 * u), py = cy + Math.sin(a) * (ry - 17 * u);
      c.moveTo(px + 2.4 * u, py); c.arc(px, py, 2.4 * u, 0, TAU);
    }
    if (ry > 40 * u) c.fill();
  }
  topShadow(c, w, floorY, u, '130,70,50', 0.20);
  // Fallen needles under the tree
  c.strokeStyle = 'rgba(70,150,100,0.60)'; c.lineWidth = Math.max(1, 1.2 * d); c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < 12; i++) {
    const x = (6 + rnd(i + 70) * 96) * d, y = floorY + (4 + rnd(i + 80) * 15) * d, a = rnd(i + 90) * Math.PI;
    if (y > h - 3) continue;
    c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 4 * d, y + Math.sin(a) * 2 * d);
  }
  c.stroke();
}

// ───── Walls (design units: y = 0 is the floor line, y = T the top of the strip) ─────
function wallPokoj(c, L, flipped) {
  const { W, T, avail } = L, edge = '#E8CFC0';
  // Wallpaper dots
  c.fillStyle = 'rgba(244,160,180,0.24)'; c.beginPath();
  for (let y = T + 12, row = 0; y < -14; y += 21, row++) {
    for (let x = (row % 2 ? 13 : 0) + 8; x < W; x += 26) { c.moveTo(x + 2, y); c.arc(x, y, 2, 0, TAU); }
  }
  c.fill();
  baseboard(c, W, 9, '#FFFDF8', edge);

  // Window with curtains
  // (in the upside-down secret level a smaller one sits low by the baseboard: on the flipped
  // screen its rod and the rising curtains stay clear of the hint along the bottom edge)
  const ww = flipped ? 82 : 92, wh = flipped ? Math.min(54, -T - 46) : Math.min(82, -T - 50);
  const wx = 22, wy = flipped ? -17 - wh : T + (-T - 9 - wh) * 0.42;
  dayWindow(c, wx, wy, ww, wh, edge);
  for (const s of [1, -1]) {
    const cx = s > 0 ? wx - 4 : wx + ww + 4;
    c.beginPath();
    c.moveTo(cx, wy - 6); c.lineTo(cx + s * ww * 0.36, wy - 6);
    c.quadraticCurveTo(cx + s * ww * 0.32, wy + wh * 0.5, cx + s * ww * 0.07, wy + wh * 0.80);
    c.lineTo(cx, wy + wh * 0.86); c.closePath();
    paint(c, '#F9B4C8', '#E88FAB');
    c.beginPath(); c.moveTo(cx + s * ww * 0.17, wy - 5); c.quadraticCurveTo(cx + s * ww * 0.16, wy + wh * 0.4, cx + s * ww * 0.04, wy + wh * 0.72);
    paint(c, null, 'rgba(232,143,171,0.55)', 1);
    box(c, cx + s * ww * 0.02 - 4, wy + wh * 0.74, 8, 4.5, 2, '#FFE9A8', '#E0B95A', 0.9);
  }
  c.lineCap = 'round'; line(c, wx - 10, wy - 7, wx + ww + 10, wy - 7, '#C9A27A', 3.2);
  disc(c, wx - 10, wy - 7, 2.6, '#E2B77E', '#B5895A', 0.9); disc(c, wx + ww + 10, wy - 7, 2.6, '#E2B77E', '#B5895A', 0.9);
  // a flower pot on the sill (upside down it hangs from the top of the window)
  if (flipped) pottedPlant(c, wx + ww * 0.7, wy + wh + 1.5, 11, '#F7A8B8', '#9ED6A5', '#6DB37B');

  if (avail >= 270) {
    // Framed heart + shelf with books and a plant
    const py = T + (-T) * 0.17;
    box(c, 152, py, 42, 36, 4, '#FFF8EC', '#D9A6B8', 3.6);
    heart(c, 173, py + 18, 19); paint(c, '#F58BA8', '#D96C8C', 1);
    const sy = T * 0.40;
    box(c, 204, sy, 62, 5.5, 2.5, '#E2B77E', '#B5895A');
    const books = [['#F7A8B8', 7, 22], ['#A8D8F0', 6, 19], ['#FFE08A', 7, 24], ['#B8E6C4', 6, 18]];
    let bx = 209;
    for (const [col, bw, bh] of books) { box(c, bx, sy - bh, bw, bh, 1.5, col, 'rgba(120,80,70,0.35)', 0.9); bx += bw + 0.8; }
    pottedPlant(c, 252, sy, 9, '#F7A8B8', '#9ED6A5', '#6DB37B');
  }
  if (avail >= 395) {
    // Pennant garland + teddy bear
    const gy = T + 13, cols = ['#F7A8B8', '#FFE08A', '#A8D8F0', '#B8E6C4', '#D9C2F0'];
    c.beginPath(); c.moveTo(284, gy); c.quadraticCurveTo(338, gy + 22, 392, gy); paint(c, null, '#C9A27A', 1.3);
    for (let i = 0; i < 6; i++) {
      const q = (i + 0.5) / 6, x = 284 + 108 * q, y = gy + 22 * 2 * q * (1 - q) + 0.5;
      c.beginPath(); c.moveTo(x - 6.5, y - 0.5); c.lineTo(x + 6.5, y - 0.5); c.lineTo(x, y + 14); c.closePath();
      paint(c, cols[i % 5], 'rgba(120,80,70,0.30)', 0.9);
    }
    const tx = 338, ty = -9, f = '#D9A878', o = '#A9774E';
    disc(c, tx - 11, ty - 5, 5.5, f, o); disc(c, tx + 11, ty - 5, 5.5, f, o);
    oval(c, tx, ty - 13, 12, 13, f, o); oval(c, tx, ty - 11, 6.5, 8, '#F3D9B5');
    disc(c, tx - 12, ty - 18, 4.2, f, o); disc(c, tx + 12, ty - 18, 4.2, f, o);
    disc(c, tx - 8, ty - 41, 4.5, f, o); disc(c, tx + 8, ty - 41, 4.5, f, o);
    disc(c, tx, ty - 32, 10.5, f, o); oval(c, tx, ty - 29, 4.6, 3.6, '#F3D9B5');
    disc(c, tx - 4, ty - 34, 1.2, '#5B4038'); disc(c, tx + 4, ty - 34, 1.2, '#5B4038'); oval(c, tx, ty - 30.4, 1.5, 1.1, '#5B4038');
    heart(c, tx, ty - 12, 6); paint(c, '#F58BA8');
  }
}

function wallKuchyn(c, L) {
  const { W, T, avail } = L, ink = '#8DB5A3', cream = '#FFF8EC', mint = '#BFE5D0', wood = '#E9C79A', woodD = '#C29A66';
  // Brick-laid wall tiles
  c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 1; c.beginPath();
  for (let y = -8, row = 0; y > T; y -= 13, row++) {
    c.moveTo(0, y); c.lineTo(W, y);
    for (let x = row % 2 ? 13 : 0; x < W; x += 26) { c.moveTo(x, y); c.lineTo(x, Math.max(T, y - 13)); }
  }
  c.stroke();
  baseboard(c, W, 8, cream, '#CFE3D6');

  const cabinet = (x, cw, doors) => {
    c.fillStyle = '#C9B79A'; c.fillRect(x + 2, -3, cw - 4, 3);
    box(c, x, -47, cw, 44, 2, cream, ink);
    const dw = (cw - 4) / doors;
    for (let i = 0; i < doors; i++) {
      box(c, x + 3.5 + i * dw, -43, dw - 3, 36, 3, mint, ink, 0.9);
      disc(c, x + 3.5 + i * dw + (i % 2 ? 4.5 : dw - 7.5), -27, 1.8, '#FFFDF8', ink, 0.8);
    }
  };
  // Counter with cabinets and a stove
  cabinet(-3, 73, 2);
  box(c, 70, -47, 58, 44, 2, '#F6F3EE', '#A9B8B4');
  box(c, 76, -33, 46, 25, 4, '#9FB6BC', '#7E979D');
  box(c, 79, -30, 40, 19, 3, '#C6DADF');
  line(c, 83, -27, 96, -27, 'rgba(255,255,255,0.8)', 1.6);
  box(c, 78, -37.5, 42, 2.2, 1.1, '#D9DEDC', '#A9B8B4', 0.7);
  for (let i = 0; i < 4; i++) disc(c, 80 + i * 12.6, -42.3, 2.2, i === 1 ? '#F49A8C' : '#FFFDF8', '#A9B8B4', 0.8);
  box(c, -4, -52, 136, 6, 2.5, wood, woodD);
  box(c, 76, -53.6, 46, 2.4, 1, '#8E9B9E');
  // Pot
  box(c, 82, -62.5, 6, 3, 1.5, '#D9776A'); box(c, 110, -62.5, 6, 3, 1.5, '#D9776A');
  box(c, 86, -65, 26, 11.5, 3, '#F49A8C', '#D9776A');
  box(c, 85, -67.5, 28, 3.6, 1.8, '#F7B3A7', '#D9776A'); disc(c, 99, -69, 1.9, '#FFE9A8', '#D9A84A', 0.8);
  // Fruit bowl + cutting board
  box(c, 46, -74, 15, 22, 3, '#EFD0A0', woodD); disc(c, 53.5, -69.5, 1.6, '#FBF4E6', woodD, 0.7);
  disc(c, 18, -62, 5, '#F58B7C', '#D96C5E', 0.9); disc(c, 27, -63, 5, '#FFD35E', '#E0A93A', 0.9); disc(c, 34, -61, 4.4, '#A8D97A', '#7DB658', 0.9);
  c.beginPath(); c.moveTo(8, -61); c.quadraticCurveTo(10, -52, 18, -52); c.lineTo(32, -52); c.quadraticCurveTo(40, -52, 42, -61); c.closePath();
  paint(c, '#A8D8F0', '#77B3D3');
  // Shelf with jars, utensil rail
  const sy = Math.min(-84, T * 0.70);
  box(c, 6, sy, 68, 5, 2.5, wood, woodD);
  line(c, 14, sy + 5, 14, sy + 10, woodD, 1.6); line(c, 66, sy + 5, 66, sy + 10, woodD, 1.6);
  const jars = [[12, 14, 18, '#F7B3A7'], [31, 13, 14, '#FFE08A'], [49, 16, 20, '#B9E0F2']];
  for (const [jx, jw, jh, col] of jars) {
    box(c, jx, sy - jh, jw, jh, 3.5, 'rgba(255,255,255,0.85)', ink, 0.9);
    box(c, jx + 1.5, sy - jh * 0.62, jw - 3, jh * 0.62 - 1.5, 2.5, col);
    box(c, jx - 1, sy - jh - 3, jw + 2, 4, 1.5, wood, woodD, 0.8);
  }
  const ry = sy - 13;
  c.lineCap = 'round'; line(c, 82, ry, 128, ry, '#A9B8B4', 2.2);
  line(c, 90, ry, 90, ry + 16, '#C29A66', 2); oval(c, 90, ry + 20, 4.2, 5, '#E9C79A', woodD, 0.9);
  line(c, 105, ry, 105, ry + 14, '#A9B8B4', 2); box(c, 101, ry + 13, 8, 10, 2, '#F49A8C', '#D9776A', 0.9);
  line(c, 120, ry, 120, ry + 13, '#C29A66', 2); oval(c, 120, ry + 18.5, 3.8, 6, 'rgba(255,255,255,0.5)', '#A9B8B4', 1.1);
  line(c, 120, ry + 13, 120, ry + 24, '#A9B8B4', 0.9);

  if (avail >= 270) {
    // Fridge, small cabinet with a plant, wall clock
    const fy = Math.max(T + 9, -108), fh = -2 - fy;
    box(c, 150, fy, 50, fh, 6, '#F8FCFA', ink);
    line(c, 150.6, fy + fh * 0.36, 199.4, fy + fh * 0.36, ink, 1);
    box(c, 155, fy + fh * 0.36 - 15, 3.2, 11, 1.6, '#C9D6D2'); box(c, 155, fy + fh * 0.36 + 5, 3.2, 17, 1.6, '#C9D6D2');
    heart(c, 180, fy + fh * 0.17, 7); paint(c, '#F58BA8');
    star(c, 187, fy + fh * 0.55, 4.5); paint(c, '#FFD35E');
    box(c, 168, fy + fh * 0.60, 11, 13, 1.5, '#FFFDF8', '#CFE3D6', 0.8);
    c.fillStyle = '#B4BFB9'; c.fillRect(154, -2, 6, 2); c.fillRect(190, -2, 6, 2);
    cabinet(207, 56, 2);
    box(c, 205, -52, 60, 6, 2.5, wood, woodD);
    pottedPlant(c, 248, -52, 10, '#F7B3A7', '#9ED6A5', '#6DB37B');
    box(c, 212, -64, 20, 12, 3, '#FFE08A', '#E0B95A'); box(c, 211, -66.5, 22, 3.5, 1.5, '#FFF3C4', '#E0B95A', 0.9);
    const cy = Math.min(-84, T * 0.70);
    disc(c, 236, cy, 13, '#FFFDF8', '#F49A8C', 3);
    c.fillStyle = '#C9B8A8'; c.beginPath();
    for (let i = 0; i < 12; i += 3) { const q = i * TAU / 12; c.moveTo(236 + Math.cos(q) * 9.5 + 1, cy + Math.sin(q) * 9.5); c.arc(236 + Math.cos(q) * 9.5, cy + Math.sin(q) * 9.5, 1, 0, TAU); }
    c.fill();
  }
  if (avail >= 395) {
    // Window with a gingham valance and a herb pot
    const wh = Math.min(64, -T - 50), wy = T + (-T - 9 - wh) * 0.36;
    dayWindow(c, 296, wy, 84, wh, '#B9D8C6');
    c.save(); c.beginPath();
    c.moveTo(290, wy - 6); c.lineTo(386, wy - 6); c.lineTo(386, wy + 12);
    for (let i = 5; i >= 0; i--) c.quadraticCurveTo(290 + i * 16 + 8, wy + 20, 290 + i * 16, wy + 12);
    c.closePath(); c.fillStyle = '#FFFDF8'; c.fill(); c.clip();
    c.fillStyle = 'rgba(244,154,140,0.55)';
    for (let x = 290; x < 386; x += 12) c.fillRect(x, wy - 6, 6, 30);
    for (let y = wy - 6; y < wy + 22; y += 12) c.fillRect(290, y, 96, 6);
    c.restore();
    line(c, 288, wy - 6, 388, wy - 6, woodD, 2.6);
    pottedPlant(c, 362, wy + wh + 1.5, 8, '#F7B3A7', '#9ED6A5', '#6DB37B');
  }
}

function animKuchyn(c, L, t) {
  // Steam above the pot, clock hands
  c.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const p = frac(t * 0.22 + i / 3), sx = 93 + i * 6;
    c.beginPath(); c.moveTo(sx, -71 - p * 10);
    c.bezierCurveTo(sx + 4, -75 - p * 10, sx - 4, -79 - p * 10, sx, -83 - p * 10);
    c.globalAlpha = 0.85 * Math.sin(p * Math.PI); paint(c, null, '#FFFFFF', 2);
  }
  c.globalAlpha = 1;
  if (L.avail >= 270) {
    const cy = Math.min(-84, L.T * 0.70), a = t * 0.1;
    line(c, 236, cy, 236 + Math.sin(a) * 8, cy - Math.cos(a) * 8, '#7A6A60', 1.5);
    line(c, 236, cy, 236 + 5, cy - 2.5, '#7A6A60', 1.9); disc(c, 236, cy, 1.4, '#F49A8C');
  }
}

function wallZahrada(c, L) {
  const { W, T, avail } = L;
  // Sun (rays are animated)
  const sx = 30, sy = T + 28;
  disc(c, sx, sy, 24, 'rgba(255,236,150,0.35)');
  disc(c, sx, sy, 13, '#FFE27A', '#F4BE3F');
  // Hedge behind the fence
  c.fillStyle = '#A6DA8C'; c.beginPath();
  for (let x = -6, i = 0; x < W + 20; x += 21, i++) { const r = 15 + rnd(i + 60) * 7; c.moveTo(x + r, -50); c.arc(x, -50 - rnd(i + 61) * 6, r, 0, TAU); }
  c.rect(0, -52, W, 52); c.fill();
  c.fillStyle = 'rgba(126,196,112,0.55)'; c.beginPath();
  for (let x = 4, i = 0; x < W + 20; x += 34, i++) { const r = 5 + rnd(i + 64) * 3; c.moveTo(x + r, -58); c.arc(x, -58 - rnd(i + 65) * 5, r, 0, TAU); }
  c.fill();

  const post = (x, top) => box(c, x - 2, top, 4, -top, 1.5, '#D9B98C', '#B39063', 0.9);
  if (avail >= 395) {
    // Apple tree
    box(c, 331, -66, 9, 66, 3, '#C99B6B', '#A27748');
    blob(c, [[318, -80, 17], [336, -92, 19], [354, -80, 17], [336, -74, 18], [324, -92, 12], [349, -93, 12]], '#8CCB78', '#62A856', 2.4);
    for (const [ax, ay] of [[322, -82], [341, -96], [352, -76], [333, -72], [347, -86]]) disc(c, ax, ay, 3.2, '#F2706B', '#CF4F4D', 0.8);
  }
  // Fence: rails, then pickets in one path
  c.fillStyle = '#EBD3AA'; c.fillRect(0, -39, W, 5); c.fillRect(0, -17, W, 5);
  c.beginPath();
  for (let x = 2; x < W; x += 16) {
    c.moveTo(x, 0); c.lineTo(x, -45); c.quadraticCurveTo(x, -50, x + 6.5, -54); c.quadraticCurveTo(x + 13, -50, x + 13, -45); c.lineTo(x + 13, 0);
  }
  paint(c, '#FBEBCF', '#D6B98C');
  c.fillStyle = '#E3C79A'; c.beginPath();
  for (let x = 2; x < W; x += 16) { c.moveTo(x + 7.7, -36.5); c.arc(x + 6.5, -36.5, 1.2, 0, TAU); c.moveTo(x + 7.7, -14.5); c.arc(x + 6.5, -14.5, 1.2, 0, TAU); }
  c.fill();

  // Birdhouse on a pole (the bird is animated)
  post(104, -74);
  box(c, 91, -96, 26, 23, 3, '#FFF3DC', '#C9A27A');
  c.beginPath(); c.moveTo(87, -94); c.lineTo(104, -110); c.lineTo(121, -94); c.closePath(); c.lineJoin = 'round'; paint(c, '#F28B82', '#CF625C');
  disc(c, 104, -87, 4.6, '#8A6A50'); c.lineCap = 'round'; line(c, 104, -79.5, 104, -76.5, '#C9A27A', 1.6); line(c, 100, -78.5, 108, -78.5, '#C9A27A', 1.8);
  // Flowering bush in front of the fence
  blob(c, [[20, -10, 12], [36, -18, 14], [52, -11, 12], [66, -6, 8], [8, -5, 8], [36, -6, 12]], '#86CB78', '#5FA856', 2.4);
  for (let i = 0; i < 7; i++) {
    const fx = 10 + rnd(i + 110) * 54, fy = -6 - rnd(i + 120) * 20;
    disc(c, fx, fy, 2.6, i % 3 ? '#FFB3CB' : '#FFFFFF'); disc(c, fx, fy, 1, '#FFD35E');
  }
  if (avail >= 270) {
    // Sunflowers
    for (const [fx, fh, fr] of [[170, 66, 9], [194, 82, 10.5], [219, 60, 8.5]]) {
      c.beginPath(); c.moveTo(fx, 0); c.quadraticCurveTo(fx - 2, -fh * 0.5, fx, -fh); c.lineCap = 'round'; paint(c, null, '#6DB35E', 2.6);
      c.beginPath(); c.ellipse(fx + 6, -fh * 0.42, 7, 3.4, -0.5, 0, TAU); paint(c, '#86CB78', '#5FA856', 0.8);
      c.beginPath(); c.ellipse(fx - 7, -fh * 0.26, 7, 3.4, 0.5, 0, TAU); paint(c, '#86CB78', '#5FA856', 0.8);
      c.beginPath();
      for (let p = 0; p < 12; p++) { const a = p * TAU / 12; c.moveTo(fx + Math.cos(a) * fr + fr * 0.36, -fh + Math.sin(a) * fr); c.ellipse(fx + Math.cos(a) * fr, -fh + Math.sin(a) * fr, fr * 0.36, fr * 0.36, 0, 0, TAU); }
      paint(c, '#FFD23F', '#EDA92C', 0.9);
      disc(c, fx, -fh, fr * 0.72, '#A9713F', '#87552A', 0.9);
    }
  }
}

function animZahrada(c, L, t) {
  const { W, T, avail } = L, sx = 30, sy = T + 28;
  c.strokeStyle = '#FFD35E'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = i * TAU / 10 + t * 0.08;
    c.moveTo(sx + Math.cos(a) * 16.5, sy + Math.sin(a) * 16.5); c.lineTo(sx + Math.cos(a) * 21, sy + Math.sin(a) * 21);
  }
  c.stroke();
  // Clouds drift across the free sky right of the decor and fade in/out at its ends
  const x0 = avail >= 395 ? 372 : avail >= 270 ? 262 : 128, span = Math.max(60, W - x0);
  for (let i = 0; i < 3; i++) {
    const p = frac(rnd(i + 20) + i * 0.31 + t * (0.004 + i * 0.0012)), s = 9 + rnd(i + 25) * 5;
    c.globalAlpha = Math.min(1, p * span / 26, (1 - p) * span / 26);
    cloud(c, x0 + p * span, T + 17 + rnd(i + 30) * Math.max(9, -T - 112), s, '#FFFFFF');
  }
  c.globalAlpha = 1;
  // Little bird on the birdhouse roof
  const bob = Math.sin(t * 2.2) * 0.6;
  c.beginPath(); c.moveTo(121, -106 + bob); c.lineTo(127, -109 + bob); c.lineTo(121.5, -103 + bob); c.closePath(); paint(c, '#6FB6E8');
  oval(c, 116, -104 + bob, 6, 4.8, '#8CCBF2', '#5C9FD0', 0.9); disc(c, 111.5, -108 + bob, 3.6, '#8CCBF2', '#5C9FD0', 0.9);
  c.beginPath(); c.moveTo(108.3, -108.6 + bob); c.lineTo(105.3, -107.4 + bob); c.lineTo(108.5, -106.6 + bob); c.closePath(); paint(c, '#F7B03F');
  disc(c, 110.6, -108.8 + bob, 0.75, '#3F4A5A'); oval(c, 116.5, -103 + bob, 3, 2.2, '#FFFFFF');
  if (avail >= 270) {
    // Butterfly
    const bx = 244 + Math.sin(t * 0.7) * 9, by = -74 + Math.sin(t * 1.3) * 6, fl = 0.55 + Math.abs(Math.sin(t * 7)) * 0.45;
    oval(c, bx - 3.2 * fl, by - 1, 3.4 * fl, 4.2, '#F9A8C4', '#E07FA3', 0.7); oval(c, bx + 3.2 * fl, by - 1, 3.4 * fl, 4.2, '#F9A8C4', '#E07FA3', 0.7);
    line(c, bx, by - 3.5, bx, by + 3, '#7A5A6A', 1.3);
  }
}

function wallKoupelna(c, L) {
  const { W, T, avail } = L, ink = '#8CC3CB', chrome = '#C3D3D8', chromeD = '#93AAB2';
  // Wall tiles with one decorated row
  const band = -112 + 16 * Math.max(0, Math.floor((-T - 120) / 16));
  c.fillStyle = 'rgba(87,195,204,0.20)';
  if (-T > 100) for (let x = 0, i = 0; x < W; x += 16, i++) if (i % 2) c.fillRect(x, band, 16, 16);
  c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1.1; c.beginPath();
  for (let y = 0; y > T; y -= 16) { c.moveTo(0, y); c.lineTo(W, y); }
  for (let x = 0; x < W; x += 16) { c.moveTo(x, T); c.lineTo(x, 0); }
  c.stroke();
  baseboard(c, W, 7, '#FFFFFF', '#B5DEE2');

  // Tap
  c.lineCap = 'round'; c.beginPath(); c.moveTo(20, -50); c.lineTo(20, -76); c.quadraticCurveTo(20, -86, 30, -86); c.quadraticCurveTo(38, -86, 38, -78);
  paint(c, null, chromeD, 6.4); paint(c, null, chrome, 4.2);
  box(c, 34.5, -79, 7, 3.5, 1.5, chrome, chromeD, 0.8);
  disc(c, 20, -66, 3.6, '#F7B3A7', '#D9776A', 0.9);
  // Foam piled high in the tub (behind the rim)
  blob(c, [[24, -54, 9], [38, -60, 11], [54, -66, 13], [72, -62, 12], [88, -64, 12], [104, -58, 11], [116, -53, 8], [62, -54, 12], [94, -54, 11], [46, -73, 7], [66, -76, 6]],
    '#FFFFFF', '#A5D9E0', 2.4);
  // Rubber duck
  const dx = 86, dy = -76;
  c.beginPath(); c.moveTo(dx + 9, dy - 2); c.lineTo(dx + 14.5, dy - 6); c.lineTo(dx + 11, dy + 2); c.closePath(); paint(c, '#FFD23F', '#E0A62A', 0.9);
  oval(c, dx, dy, 11, 7.5, '#FFD93F', '#E0A62A'); disc(c, dx - 8, dy - 9, 6.6, '#FFD93F', '#E0A62A');
  oval(c, dx + 2, dy + 0.5, 5, 3.2, '#FFE680');
  c.beginPath(); c.moveTo(dx - 13.5, dy - 10); c.lineTo(dx - 19.5, dy - 8); c.lineTo(dx - 13.5, dy - 6); c.closePath(); c.lineJoin = 'round'; paint(c, '#F78F3F', '#D9702A', 0.8);
  disc(c, dx - 9.5, dy - 10.5, 1.1, '#3F4A5A');
  blob(c, [[70, -68, 6], [80, -66, 6], [92, -66.5, 6], [102, -66, 6]], '#FFFFFF');
  // Tub: feet, body, rim
  for (const fx of [30, 106]) { c.beginPath(); c.moveTo(fx - 6, -12); c.lineTo(fx + 6, -12); c.lineTo(fx + 8, -1); c.lineTo(fx - 8, -1); c.closePath(); paint(c, '#F6CF6A', '#D9A84A', 0.9); }
  c.beginPath(); c.moveTo(13, -46); c.bezierCurveTo(13, -18, 22, -9, 36, -9); c.lineTo(100, -9); c.bezierCurveTo(114, -9, 123, -18, 123, -46); c.closePath();
  c.fillStyle = vgrad(c, -46, -9, '#FFFFFF', '#E6F4F6'); c.fill(); paint(c, null, ink);
  c.beginPath(); c.moveTo(27, -36); c.quadraticCurveTo(28, -18, 40, -15); c.lineCap = 'round'; paint(c, null, 'rgba(255,255,255,0.95)', 3);
  box(c, 7, -52, 122, 7.5, 3.75, '#FFFFFF', ink);
  // Foam spilling over the rim and onto the floor line
  blob(c, [[46, -47, 7], [56, -44, 6], [50, -38, 5.5], [52, -30, 4], [98, -47, 6.5], [106, -43, 5], [102, -36, 3.6], [72, -49, 5]], '#FFFFFF', '#A5D9E0', 2);
  blob(c, [[126, -4, 5.5], [134, -3.5, 4.5], [120, -3, 3.6]], '#FFFFFF', '#A5D9E0', 2);
  disc(c, 51, -22, 2, 'rgba(255,255,255,0.9)', '#A5D9E0', 0.8);

  if (avail >= 270) {
    // Towel rail + basket, sink with round mirror
    c.lineCap = 'round'; line(c, 154, -80, 214, -80, chromeD, 3.4); line(c, 154, -80, 214, -80, chrome, 1.8);
    box(c, 160, -82, 20, 36, 3, '#F9A8A0', '#DD7F78');
    c.fillStyle = '#FFE1DC'; c.fillRect(160.8, -55, 18.4, 2.6); c.fillRect(160.8, -60, 18.4, 1.4);
    box(c, 186, -82, 22, 30, 3, '#FFE08A', '#E0B95A');
    c.fillStyle = '#FFF3C4'; c.fillRect(186.8, -60.5, 20.4, 2.6);
    c.beginPath(); c.moveTo(160, -27); c.lineTo(208, -27); c.lineTo(203, -1); c.lineTo(165, -1); c.closePath(); c.lineJoin = 'round'; paint(c, '#EBCB9A', '#C29A66');
    c.strokeStyle = 'rgba(194,154,102,0.6)'; c.lineWidth = 0.9; c.beginPath();
    for (let y = -21; y < -3; y += 6) { c.moveTo(162, y); c.lineTo(206, y); }
    c.stroke();
    box(c, 158, -30, 52, 4.5, 2.2, '#F3DDB5', '#C29A66', 0.9);
    blob(c, [[172, -33, 6], [184, -35, 7], [196, -33, 6]], '#B9E6EA', '#8CC3CB', 1.6);
    const my = Math.min(-86, T * 0.70);
    disc(c, 243, my, 15, '#E9F8FB', '#FFFFFF', 4); disc(c, 243, my, 17, null, ink);
    c.lineCap = 'round'; line(c, 236, my - 3, 242, my - 9, 'rgba(255,255,255,0.95)', 2); line(c, 241, my + 1, 249, my - 7, 'rgba(255,255,255,0.8)', 1.4);
    box(c, 237.5, -44, 11, 43, 3, '#FFFFFF', ink);
    c.beginPath(); c.moveTo(223, -52); c.lineTo(263, -52); c.quadraticCurveTo(262, -38, 249, -37); c.lineTo(237, -37); c.quadraticCurveTo(224, -38, 223, -52); c.closePath(); paint(c, '#FFFFFF', ink);
    c.beginPath(); c.moveTo(243, -53); c.lineTo(243, -60); c.quadraticCurveTo(243, -64, 248, -63.5); paint(c, null, chromeD, 2.6);
    box(c, 252, -59, 6, 7, 2, '#F9A8A0', '#DD7F78', 0.8);
  }
  if (avail >= 395) {
    // Shelf with bottles, potted plant
    const sy = Math.min(-66, T * 0.55);
    box(c, 292, sy, 60, 5, 2.5, '#FFFFFF', ink);
    const bottles = [[298, 10, 20, '#F9A8A0'], [312, 9, 15, '#FFE08A'], [325, 12, 23, '#B5A8F0'], [340, 8, 13, '#9EDDB5']];
    for (const [bx, bw, bh, col] of bottles) {
      box(c, bx + bw * 0.3, sy - bh - 4, bw * 0.4, 5, 1, '#FFFFFF', ink, 0.8);
      box(c, bx, sy - bh, bw, bh, 3, col, 'rgba(70,110,120,0.35)', 0.9);
      box(c, bx + 1.6, sy - bh * 0.6, bw - 3.2, bh * 0.3, 1, 'rgba(255,255,255,0.75)');
    }
    pottedPlant(c, 372, -1, 15, '#FFFFFF', '#8FD3A0', '#5FAE78');
  }
}

function animKoupelna(c, L, t) {
  // Rising bubbles
  const rise = -L.T - 74;
  for (let i = 0; i < 8; i++) {
    const p = frac(rnd(i + 10) + t * (0.035 + rnd(i + 12) * 0.03));
    const x = 26 + rnd(i + 14) * 90 + Math.sin(t * 0.9 + i * 2) * 3, y = -70 - p * rise, r = 2.2 + rnd(i + 16) * 2.8;
    c.globalAlpha = Math.min(1, p * 6, (1 - p) * 3);
    disc(c, x, y, r, 'rgba(255,255,255,0.45)', 'rgba(120,200,215,0.75)', 0.9);
    disc(c, x - r * 0.35, y - r * 0.35, r * 0.22, '#FFFFFF');
  }
  c.globalAlpha = 1;
}

function snowWindow(c, x, y, ww, wh, seed) {
  rr(c, x, y, ww, wh, 6); c.fillStyle = vgrad(c, y, y + wh, '#7C9FD8', '#C9DCF6'); c.fill();
  c.save(); rr(c, x, y, ww, wh, 6); c.clip();
  disc(c, x + ww * 0.74, y + wh * 0.24, ww * 0.10, '#FFF6D0');
  for (const [px, ps] of [[0.22, 1], [0.60, 0.72]]) {
    const bx = x + ww * px, by = y + wh * 0.86, s = wh * 0.34 * ps;
    c.beginPath(); c.moveTo(bx, by - s); c.lineTo(bx + s * 0.42, by); c.lineTo(bx - s * 0.42, by); c.closePath(); c.fillStyle = '#6FA38F'; c.fill();
    c.beginPath(); c.moveTo(bx, by - s); c.lineTo(bx + s * 0.2, by - s * 0.5); c.lineTo(bx - s * 0.2, by - s * 0.5); c.closePath(); c.fillStyle = '#FFFFFF'; c.fill();
  }
  oval(c, x + ww * 0.3, y + wh * 1.02, ww * 0.7, wh * 0.26, '#FFFFFF'); oval(c, x + ww * 0.9, y + wh * 1.0, ww * 0.5, wh * 0.18, '#F1F7FF');
  c.restore();
  rr(c, x, y, ww, wh, 6); paint(c, null, '#FFF6E6', 4.5);
  c.lineWidth = 3; c.beginPath();
  c.moveTo(x + ww / 2, y); c.lineTo(x + ww / 2, y + wh); c.moveTo(x, y + wh / 2); c.lineTo(x + ww, y + wh / 2); c.stroke();
  rr(c, x - 2.3, y - 2.3, ww + 4.6, wh + 4.6, 8); paint(c, null, '#B8665F');
  box(c, x - 6, y + wh + 1.5, ww + 12, 6, 3, '#FFF6E6', '#B8665F');
  // Snow heaped on the frame and sill
  const n = Math.max(3, Math.round(ww / 12));
  c.fillStyle = '#FFFFFF'; c.beginPath();
  for (let i = 0; i < n; i++) { const sx = x - 2 + (i + 0.5) * (ww + 4) / n; c.moveTo(sx + 7, y + wh + 2); c.ellipse(sx, y + wh + 2, 7, 3 + rnd(seed + i + 20) * 1.6, 0, Math.PI, TAU); }
  for (let i = 0; i < n; i++) { const sx = x + (i + 0.5) * ww / n; c.moveTo(sx + 6.5, y - 1.6); c.ellipse(sx, y - 1.6, 6.5, 2.4 + rnd(seed + i + 30) * 1.4, 0, Math.PI, TAU); }
  c.fill();
}

function snowFlakes(c, x, y, ww, wh, t, seed) {
  c.save(); c.beginPath(); c.rect(x + 1, y + 1, ww - 2, wh - 2); c.clip();
  c.fillStyle = '#FFFFFF'; c.beginPath();
  for (let i = 0; i < 12; i++) {
    const fx = x + rnd(seed + i) * ww + Math.sin(t * 0.8 + i) * 2, fy = y + frac(rnd(seed + i * 3 + 1) + t * (0.05 + rnd(seed + i + 5) * 0.05)) * wh;
    const r = 0.9 + rnd(seed + i + 9) * 0.8;
    c.moveTo(fx + r, fy); c.arc(fx, fy, r, 0, TAU);
  }
  c.fill(); c.restore();
}

function present(c, x, w, hgt, col, dark, ribbon) {
  box(c, x, -1 - hgt, w, hgt, 2, col, dark);
  c.fillStyle = ribbon; c.fillRect(x + w / 2 - 1.6, -1 - hgt + 0.6, 3.2, hgt - 1.2);
  box(c, x - 1.2, -1 - hgt - 2.5, w + 2.4, 5, 1.5, col, dark);
  c.fillRect(x + w / 2 - 1.6, -1 - hgt - 2, 3.2, 4);
  oval(c, x + w / 2 - 3.4, -1 - hgt - 4.6, 3.4, 2.2, ribbon, dark, 0.7); oval(c, x + w / 2 + 3.4, -1 - hgt - 4.6, 3.4, 2.2, ribbon, dark, 0.7);
}

const LIGHTS = ['#FFE27A', '#A6F0C6', '#A9DCFA', '#FFF8E0', '#FFC2D4'];

function wallVanoce(c, L) {
  const { W, T, avail } = L, ink = '#B8665F', cream = '#FBEFDD';
  // Subtle wallpaper snow dots, cream wainscot
  c.fillStyle = 'rgba(255,240,225,0.20)'; c.beginPath();
  for (let y = T + 24, row = 0; y < -40; y += 17, row++) for (let x = (row % 2 ? 13 : 0) + 6; x < W; x += 26) { c.moveTo(x + 1.6, y); c.arc(x, y, 1.6, 0, TAU); }
  c.fill();
  c.fillStyle = cream; c.fillRect(0, -32, W, 32);
  c.strokeStyle = 'rgba(205,160,130,0.38)'; c.lineWidth = 1; c.beginPath();
  for (let x = 14; x < W; x += 28) { c.moveTo(x, -28); c.lineTo(x, -8); }
  c.stroke();
  box(c, -4, -35, W + 8, 5, 2, '#FFF8EC', '#DDB9A0', 0.9);
  baseboard(c, W, 7, '#FFF8EC', '#DDB9A0');

  // String lights across the top
  const sw = 62, ly = T + 5;
  c.beginPath();
  for (let x = -8; x < W; x += sw) { c.moveTo(x, ly); c.quadraticCurveTo(x + sw / 2, ly + 19, x + sw, ly); }
  paint(c, null, '#8E4A48', 1.1);
  for (let x = -8, s = 0; x < W; x += sw, s++) {
    for (let i = 0; i < 5; i++) {
      const q = (i + 0.5) / 5, bx = x + sw * q, by = ly + 19 * 2 * q * (1 - q) + 2.4, k = s * 5 + i;
      disc(c, bx, by + 1, 6.5, 'rgba(255,244,190,0.12)');
      oval(c, bx, by + 1, 2.4, 3.3, LIGHTS[k % 5]);
      c.fillStyle = '#8E4A48'; c.fillRect(bx - 1.2, by - 3, 2.4, 1.8);
    }
  }

  // Snowy window right of the tree
  const wh = Math.min(52, -T - 62), wy = T + 24 + Math.max(0, (-T - 120) * 0.35);
  snowWindow(c, 96, wy, 40, wh, 3);

  // Christmas tree
  const tx = 48;
  box(c, tx - 4.5, -18, 9, 13, 2, '#B98557', '#8E6238');
  const tier = (top, base, hw) => {
    c.beginPath(); c.moveTo(tx, top);
    c.quadraticCurveTo(tx + hw * 0.42, base - (base - top) * 0.38, tx + hw, base - 3);
    for (let i = 0; i < 4; i++) c.quadraticCurveTo(tx + hw - (i + 0.5) * hw / 2, base + 5, tx + hw - (i + 1) * hw / 2, base - (i === 3 ? 3 : 1));
    c.quadraticCurveTo(tx - hw * 0.42, base - (base - top) * 0.38, tx, top);
    c.closePath(); c.lineJoin = 'round';
    c.fillStyle = vgrad(c, top, base, '#7CC48F', '#55A772'); c.fill(); paint(c, null, '#3F8C5C');
  };
  tier(-58, -14, 41); tier(-80, -40, 31); tier(-99, -64, 21);
  // Snow-tipped garlands, baubles, twinkles
  c.lineCap = 'round';
  for (const [gy, hw] of [[-75, 9], [-52, 15], [-28, 21]]) {
    c.beginPath(); c.moveTo(tx - hw, gy - 3); c.quadraticCurveTo(tx, gy + 9, tx + hw, gy - 3); paint(c, null, 'rgba(255,246,220,0.9)', 1.8);
  }
  const baubles = [[-7, -70, 0], [8, -76, 1], [-15, -47, 2], [1, -44, 3], [16, -50, 0], [-25, -23, 1], [-8, -19, 2], [10, -20, 0], [27, -24, 3]];
  const bcol = [['#F0605A', '#C9423F'], ['#FFD23F', '#DFA62A'], ['#8CCBF2', '#5C9FD0'], ['#FFF6E6', '#DDB9A0']];
  for (const [bx, by, k] of baubles) {
    disc(c, tx + bx, by, 3.7, bcol[k][0], bcol[k][1], 0.9); disc(c, tx + bx - 1.2, by - 1.2, 1, 'rgba(255,255,255,0.85)');
  }
  disc(c, tx, -102, 12, 'rgba(255,236,150,0.16)');
  star(c, tx, -102, 8.5); c.lineJoin = 'round'; paint(c, '#FFD93F', '#E0A62A', 1);
  // Presents
  present(c, 4, 25, 17, '#F0706A', '#C9423F', '#FFF6E6');
  present(c, 62, 24, 14, '#8CCBF2', '#5C9FD0', '#FFD23F');
  present(c, 31, 17, 10, '#FFD76A', '#DFA62A', '#F0706A');
  present(c, 88, 16, 10, '#8FD3A0', '#5FAE78', '#FFF6E6');

  if (avail >= 270) {
    // Fireplace with stockings and a wreath
    box(c, 160, -62, 100, 62, 4, '#F8E8D4', '#C9A088');
    c.strokeStyle = 'rgba(201,160,136,0.5)'; c.lineWidth = 0.9; c.beginPath();
    for (let y = -50, r = 0; y < -2; y += 12, r++) { c.moveTo(161, y); c.lineTo(259, y); for (let x = 168 + (r % 2) * 10; x < 258; x += 20) { c.moveTo(x, y); c.lineTo(x, Math.min(-1, y + 12)); } }
    c.stroke();
    c.beginPath(); c.moveTo(182, -1); c.lineTo(182, -30); c.quadraticCurveTo(182, -46, 210, -46); c.quadraticCurveTo(238, -46, 238, -30); c.lineTo(238, -1); c.closePath();
    paint(c, '#8A5650', '#70433F');
    box(c, 154, -68, 112, 7.5, 2.5, '#FFF8EC', '#C9A088');
    // Greenery on the mantel
    blob(c, [[172, -70, 5], [180, -71, 5.5], [189, -70, 5], [231, -70, 5], [240, -71, 5.5], [248, -70, 5]], '#6DB886', '#3F8C5C', 1.6);
    disc(c, 180, -71, 1.8, '#F0605A'); disc(c, 240, -71, 1.8, '#F0605A');
    const sock = (x, col, dark) => {
      line(c, x + 3, -61, x + 3, -57, '#8E4A48', 1);
      c.beginPath(); c.moveTo(x, -54); c.lineTo(x + 8, -54); c.lineTo(x + 8, -42);
      c.quadraticCurveTo(x + 8, -36, x + 2, -36); c.lineTo(x - 5, -36); c.quadraticCurveTo(x - 9, -36, x - 9, -40); c.quadraticCurveTo(x - 9, -44, x - 4, -44); c.lineTo(x, -44); c.closePath();
      c.lineJoin = 'round'; paint(c, col, dark, 0.9);
      box(c, x - 1.2, -57.5, 10.4, 5, 2, '#FFFDF8', '#DDB9A0', 0.8);
    };
    sock(166, '#F0706A', '#C9423F'); sock(250, '#7CC48F', '#3F8C5C');
    // Wreath
    const top = T + 28, r = Math.min(13, (-76 - top) / 2), cy = (top - 76) / 2;
    if (r > 7) {
      c.beginPath(); c.arc(210, cy, r, 0, TAU); paint(c, null, '#3F8C5C', r * 0.62); paint(c, null, '#6DB886', r * 0.44);
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.5; disc(c, 210 + Math.cos(a) * r, cy + Math.sin(a) * r, r * 0.13, '#FFF6E6'); }
      c.beginPath(); c.moveTo(210, cy + r); c.lineTo(204, cy + r - 4.5); c.lineTo(204, cy + r + 4.5); c.closePath();
      c.moveTo(210, cy + r); c.lineTo(216, cy + r - 4.5); c.lineTo(216, cy + r + 4.5); c.closePath(); c.lineJoin = 'round'; paint(c, '#F0605A', '#C9423F', 0.8);
      disc(c, 210, cy + r, 1.8, '#F0605A', '#C9423F', 0.8);
    }
  }
  if (avail >= 395) {
    // Second, wider window with a poinsettia-ish gift pile below
    snowWindow(c, 300, wy, 78, Math.min(58, -T - 62), 41);
    present(c, 312, 22, 15, '#8FD3A0', '#5FAE78', '#F0706A');
    present(c, 338, 28, 20, '#F0706A', '#C9423F', '#FFD76A');
    present(c, 369, 15, 10, '#FFF6E6', '#DDB9A0', '#F0706A');
  }
}

function animVanoce(c, L, t) {
  const { W, T, avail } = L, sw = 62, ly = T + 5, tx = 48;
  // Twinkling string lights: a warm glow breathing over every bulb
  c.fillStyle = '#FFF6C8';
  for (let x = -8, s = 0; x < W; x += sw, s++) {
    for (let i = 0; i < 5; i++) {
      const q = (i + 0.5) / 5, k = s * 5 + i, tw = 0.5 + 0.5 * Math.sin(t * 2.4 + k * 2.1);
      if (tw < 0.25) continue;
      c.globalAlpha = 0.30 * tw;
      c.beginPath(); c.arc(x + sw * q, ly + 19 * 2 * q * (1 - q) + 3.4, 5.5, 0, TAU); c.fill();
    }
  }
  // Tree twinkles and star glow
  for (let i = 0; i < 9; i++) {
    const q = rnd(i + 200), yy = -86 + q * 66, hw = 6 + q * 28, xx = tx + (rnd(i + 210) * 2 - 1) * hw * 0.8;
    const tw = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.9);
    c.globalAlpha = 0.45 + 0.55 * tw; disc(c, xx, yy, 1.3 + tw * 0.7, '#FFF6BE');
  }
  c.globalAlpha = 0.16 + 0.14 * Math.sin(t * 2.2); disc(c, tx, -102, 12, '#FFF0A0');
  c.globalAlpha = 1;
  // Snow behind the windows
  const wy = T + 24 + Math.max(0, (-T - 120) * 0.35);
  snowFlakes(c, 96, wy, 40, Math.min(52, -T - 62), t, 3);
  if (avail >= 395) snowFlakes(c, 300, wy, 78, Math.min(58, -T - 62), t, 41);
  if (avail >= 270) {
    // Fire in the fireplace
    c.globalAlpha = 0.22 + 0.06 * Math.sin(t * 5); disc(c, 210, -12, 20, '#FFBE6E'); c.globalAlpha = 1;
    for (const [fx, fh, col, ph] of FLAMES) {
      const hh = fh * (0.86 + 0.14 * Math.sin(t * 7 + ph * 1.7)), lean = Math.sin(t * 4 + ph) * 1.6;
      c.beginPath(); c.moveTo(fx - fh * 0.3, -6); c.quadraticCurveTo(fx - fh * 0.42, -6 - hh * 0.5, fx + lean, -6 - hh);
      c.quadraticCurveTo(fx + fh * 0.42, -6 - hh * 0.5, fx + fh * 0.3, -6); c.closePath(); c.fillStyle = col; c.fill();
    }
    box(c, 194, -8, 32, 6, 3, '#B98557', '#8E6238'); box(c, 199, -11.5, 22, 5, 2.5, '#C99668', '#8E6238', 0.9);
  }
}

// ───── Půda za tmy (the attic at night) ─────
function floorPuda(c, w, h, floorY, u) {
  plankFloor(c, w, h, floorY, u, '#84738F', '#6C5D7C', 'rgba(40,30,70,0.30)');
  // knots in the old boards
  c.fillStyle = 'rgba(52,40,80,0.22)';
  for (let i = 0; i < 16; i++) {
    c.beginPath(); c.ellipse(rnd(i + 40) * w, floorY + (0.06 + rnd(i + 70) * 0.92) * (h - floorY), (3 + rnd(i) * 4) * u, (1.6 + rnd(i + 9) * 1.6) * u, 0, 0, TAU); c.fill();
  }
  topShadow(c, w, floorY, u, '30,24,70', 0.34);
}
function wallPuda(c, L) {
  const { W, T, avail } = L;
  // boards of the gable wall, rafters leaning under the roof
  c.strokeStyle = 'rgba(34,28,74,0.22)'; c.lineWidth = 1; c.beginPath();
  for (let x = 11; x < W; x += 22) { c.moveTo(x, T); c.lineTo(x, 0); }
  c.stroke();
  for (let x = -30, i = 0; x < W + 60; x += 118, i++) {
    c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 9, 0); c.lineTo(x + 9 + 46, T); c.lineTo(x + 46, T); c.closePath();
    paint(c, '#4B4276', '#3A335F', 1);
  }
  box(c, -4, T - 2, W + 8, 11, 0, '#4B4276', '#3A335F', 1);
  box(c, -4, -6, W + 8, 6, 0, '#4B4276', '#3A335F', 1);

  // round window: the moon and a few stars
  const wr = Math.min(31, -T * 0.27), wx = 112, wy = T + 20 + wr;
  disc(c, wx, wy, wr, '#27356F');
  c.save(); c.beginPath(); c.arc(wx, wy, wr, 0, TAU); c.clip();
  c.fillStyle = vgrad(c, wy - wr, wy + wr, '#1F2B63', '#3A4D92'); c.fillRect(wx - wr, wy - wr, wr * 2, wr * 2);
  disc(c, wx + wr * 0.28, wy - wr * 0.2, wr * 0.5, 'rgba(255,244,190,0.16)');
  disc(c, wx + wr * 0.28, wy - wr * 0.2, wr * 0.36, '#FFF2B8');
  disc(c, wx + wr * 0.16, wy - wr * 0.3, wr * 0.07, 'rgba(226,200,130,0.55)'); disc(c, wx + wr * 0.38, wy - wr * 0.08, wr * 0.05, 'rgba(226,200,130,0.55)');
  c.fillStyle = '#FFFBE0';
  for (const [sx, sy, sr] of [[-0.55, -0.4, 2.6], [-0.3, 0.35, 2], [-0.7, 0.1, 1.6], [0.5, 0.55, 1.8], [-0.1, -0.7, 1.5]]) { star(c, wx + sx * wr, wy + sy * wr, sr); c.fill(); }
  c.restore();
  disc(c, wx, wy, wr, null, '#8D7FB8', 4.5);
  line(c, wx - wr, wy, wx + wr, wy, '#8D7FB8', 2.6); line(c, wx, wy - wr, wx, wy + wr, '#8D7FB8', 2.6);
  disc(c, wx, wy, wr + 2.6, null, '#3A335F', 1);

  // cobweb in the corner
  c.strokeStyle = 'rgba(226,222,255,0.42)'; c.lineWidth = 0.8; c.beginPath();
  for (let i = 0; i < 4; i++) { const a = 0.12 + i * 0.44; c.moveTo(0, T + 9); c.lineTo(Math.cos(a) * 34, T + 9 + Math.sin(a) * 34); }
  for (const q of [12, 22, 32]) c.arc(0, T + 9, q, 0.12, 1.44);
  c.stroke();

  if (avail >= 270) {
    c.save(); c.translate(22, 0);
    // boxes of old things, a lampshade, a rolled-up carpet
    box(c, 150, -39, 46, 33, 2.5, '#A98463', '#6F5340'); box(c, 150, -39, 46, 8, 2, '#BC9874', '#6F5340');
    line(c, 173, -39, 173, -6, 'rgba(111,83,64,0.6)', 1);
    box(c, 158, -60, 30, 21, 2, '#B79A6E', '#6F5340'); line(c, 158, -52, 188, -52, 'rgba(111,83,64,0.6)', 1);
    c.beginPath(); c.moveTo(205, -6); c.lineTo(211, -30); c.lineTo(229, -30); c.lineTo(235, -6); c.closePath(); paint(c, '#D98D86', '#8F4F55');
    line(c, 220, -30, 220, -40, '#8F6F58', 2); disc(c, 220, -42, 3, '#E0B95A', '#8F6F58');
    box(c, 244, -18, 12, 12, 6, '#7F9AD0', '#4E5F95'); box(c, 248, -76, 4, 60, 0, '#7F9AD0', '#4E5F95'); disc(c, 250, -12, 3.4, '#C9D6F2');
    c.restore();
  }
  if (avail >= 395) {
    // rocking horse and a string of forgotten pennants
    const hx = 340, hy = -6;
    c.beginPath(); c.moveTo(hx - 30, hy - 4); c.quadraticCurveTo(hx, hy + 6, hx + 30, hy - 4); paint(c, null, '#8F6F58', 3.4);
    line(c, hx - 14, hy - 2, hx - 10, hy - 22, '#B08A66', 3.2); line(c, hx + 14, hy - 2, hx + 10, hy - 22, '#B08A66', 3.2);
    oval(c, hx, hy - 27, 19, 9, '#C9A27A', '#8F6F58');
    c.beginPath(); c.moveTo(hx + 12, hy - 30); c.lineTo(hx + 20, hy - 50); c.lineTo(hx + 33, hy - 44); c.lineTo(hx + 31, hy - 38); c.lineTo(hx + 22, hy - 38); c.lineTo(hx + 19, hy - 26); c.closePath(); paint(c, '#C9A27A', '#8F6F58');
    c.beginPath(); c.moveTo(hx + 20, hy - 50); c.lineTo(hx + 17, hy - 56); c.lineTo(hx + 24, hy - 52); c.closePath(); paint(c, '#C9A27A', '#8F6F58');
    disc(c, hx + 25, hy - 45, 1.3, '#3A2E2A');
    c.beginPath(); c.moveTo(hx - 18, hy - 30); c.quadraticCurveTo(hx - 30, hy - 26, hx - 27, hy - 14); paint(c, null, '#E9D9B8', 3);
    box(c, hx - 7, hy - 37, 14, 6, 2.5, '#D98D86', '#8F4F55');
    const gy = T + 20, cols = ['#D98D86', '#E0C36A', '#7F9AD0', '#8FBF9A'];
    c.beginPath(); c.moveTo(296, gy); c.quadraticCurveTo(346, gy + 18, 398, gy + 2); paint(c, null, 'rgba(226,222,255,0.5)', 1);
    for (let i = 0; i < 5; i++) {
      const q = (i + 0.5) / 5, x = 296 + 102 * q, y = gy + 18 * 2 * q * (1 - q) + 1;
      c.beginPath(); c.moveTo(x - 5.5, y); c.lineTo(x + 5.5, y); c.lineTo(x, y + 12); c.closePath(); paint(c, cols[i % 4], 'rgba(30,24,70,0.4)', 0.9);
    }
  }
}
function animPuda(c, L, t) {
  // the stars in the round window twinkle
  const { T } = L, wr = Math.min(31, -T * 0.27), wx = 112, wy = T + 20 + wr;
  c.fillStyle = '#FFFFFF';
  [[-0.55, -0.4], [-0.3, 0.35], [0.5, 0.55]].forEach(([sx, sy], i) => {
    c.globalAlpha = 0.25 + 0.6 * Math.max(0, Math.sin(t * 2.2 + i * 2.1));
    disc(c, wx + sx * wr, wy + sy * wr, 1.3, '#FFFFFF');
  });
  c.globalAlpha = 1;
}

// ───── Dílna (the workshop) ─────
function floorDilna(c, w, h, floorY, u) {
  plankFloor(c, w, h, floorY, u, '#EFDDB8', '#E0C693', 'rgba(150,110,60,0.22)');
  // sawdust and a few curly shavings
  for (let i = 0; i < 60; i++) {
    c.fillStyle = i % 3 ? 'rgba(201,160,100,0.5)' : 'rgba(255,244,214,0.75)';
    c.beginPath(); c.ellipse(rnd(i + 5) * w, floorY + (0.04 + rnd(i + 90) * 0.94) * (h - floorY), (1.4 + rnd(i) * 1.8) * u, (0.8 + rnd(i + 3) * 0.8) * u, rnd(i + 1) * 3, 0, TAU); c.fill();
  }
  c.strokeStyle = 'rgba(190,140,80,0.6)'; c.lineWidth = 1.6 * u; c.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const x = rnd(i + 200) * w, y = floorY + (0.1 + rnd(i + 300) * 0.85) * (h - floorY), r = (4 + rnd(i + 17) * 3) * u;
    c.beginPath(); c.arc(x, y, r, rnd(i) * 6, rnd(i) * 6 + 4.4); c.stroke();
  }
  topShadow(c, w, floorY, u, '140,100,50', 0.20);
}
// The pegboard of the workshop: where the board and its tools hang (wall units). `cut` are the two
// borders between the tools' columns. On a low wall (small d) the saw and the wrench move to the
// right, so that each tool keeps a column of its own at least 48 px wide for a finger.
export function pegboard(L) {
  const { T, avail, d } = L, bx = 14, c1 = Math.max(bx + 35, 50 / d), more = c1 - bx - 35;
  const ds = more + Math.min(4, more), c2 = Math.max(bx + 95 + ds, c1 + 50 / d), dw = c2 - bx - 95;
  const bw = Math.min(124 + dw, avail - 16), bh = Math.min(74, -T - 44);
  return { bx, by: T + (-T - 8 - bh) * 0.36, bw, bh, sx: bx + ds, wx: bx + dw, wrench: bw > 110 + dw, cut: [c1, c2] };
}
function wallDilna(c, L) {
  const { W, T, avail } = L, edge = '#CDB086';
  baseboard(c, W, 8, '#D9BD8F', '#B5925E');
  // pegboard with tools
  const { bx, by, bw, bh, sx, wx, wrench } = pegboard(L);
  box(c, bx, by, bw, bh, 4, '#E7CFA2', '#B5925E', 1.6);
  c.fillStyle = 'rgba(150,110,60,0.32)'; c.beginPath();
  for (let y = by + 7; y < by + bh - 3; y += 9) for (let x = bx + 7; x < bx + bw - 3; x += 9) { c.moveTo(x + 0.9, y); c.arc(x, y, 0.9, 0, TAU); }
  c.fill();
  c.lineCap = 'round';
  // hammer
  line(c, bx + 20, by + 22, bx + 20, by + bh - 12, '#C98A4E', 4); box(c, bx + 9, by + 12, 22, 10, 2.5, '#9AA6B8', '#6E7B90');
  // saw
  c.beginPath(); c.moveTo(sx + 42, by + 18); c.lineTo(sx + 92, by + 26); c.lineTo(sx + 92, by + 32); c.lineTo(sx + 42, by + 36); c.closePath(); paint(c, '#DCE3EC', '#8A96A8');
  c.beginPath(); for (let x = sx + 46; x < sx + 92; x += 5) { c.moveTo(x, by + 35.6 - (x - sx - 42) * 0.076); c.lineTo(x + 2.5, by + 39 - (x - sx - 42) * 0.076); c.lineTo(x + 5, by + 35.2 - (x - sx - 42) * 0.076); } paint(c, null, '#8A96A8', 0.9);
  box(c, sx + 32, by + 14, 14, 26, 5, '#E8743B', '#B5521F'); box(c, sx + 36, by + 20, 6, 13, 3, '#E7CFA2', '#B5521F', 0.9);
  // wrench and screwdriver
  if (wrench) {
    line(c, wx + 104, by + 20, wx + 104, by + bh - 14, '#9AA6B8', 4.2); disc(c, wx + 104, by + 17, 6, '#9AA6B8', '#6E7B90'); disc(c, wx + 104, by + 14.5, 2.6, '#E7CFA2');
    if (bh > 60) { line(c, sx + 58, by + 50, sx + 84, by + 50, '#8A96A8', 2.2); box(c, sx + 44, by + 46, 16, 8, 4, '#5FA8D8', '#3E7FAE'); }
  }

  if (avail >= 270) {
    // workbench with a vice, a shelf with paint tins
    const tx = 152, tw = 108;
    box(c, tx, -34, tw, 7, 2, '#C99668', '#8E6238'); box(c, tx + 6, -27, 7, 21, 1, '#B98557', '#8E6238'); box(c, tx + tw - 13, -27, 7, 21, 1, '#B98557', '#8E6238');
    box(c, tx + 13, -20, tw - 26, 5, 1, '#B98557', '#8E6238');
    box(c, tx + 10, -46, 20, 12, 2, '#7C8BA8', '#566380'); box(c, tx + 14, -52, 5, 8, 1, '#9AA6B8', '#566380'); box(c, tx + 22, -52, 5, 8, 1, '#9AA6B8', '#566380');
    line(c, tx + 30, -40, tx + 40, -40, '#566380', 2); disc(c, tx + 41, -40, 2, '#E8743B');
    box(c, tx + 56, -43, 34, 9, 1.5, '#EBCB92', '#B98A4E'); box(c, tx + 62, -50, 30, 7, 1.5, '#F3DDB0', '#B98A4E');
    const sy = T * 0.56;
    box(c, tx + 8, sy, 92, 5, 2, '#C99668', '#8E6238');
    [['#E8743B', 0], ['#5FA8D8', 1], ['#7CCB8F', 2], ['#FFC83D', 3]].forEach(([col, i]) => {
      const x = tx + 14 + i * 21, hgt = 15 + (i % 2) * 4;
      box(c, x, sy - hgt, 15, hgt, 2, '#E8ECF2', '#8A96A8'); box(c, x, sy - hgt * 0.72, 15, hgt * 0.42, 0, col, null);
      c.beginPath(); c.arc(x + 7.5, sy - hgt, 6, Math.PI, 0); paint(c, null, '#8A96A8', 1);
    });
  }
  if (avail >= 395) {
    // window to the yard and a wall clock
    dayWindow(c, 292, T + (-T - 8) * 0.2, 70, Math.min(64, -T - 44), edge);
    const cx = 392, cy = T + (-T) * 0.34;
    disc(c, cx, cy, 13, '#FFFDF8', '#E8743B', 3); line(c, cx, cy, cx, cy - 8, '#7A5A3C', 1.6); line(c, cx, cy, cx + 6, cy + 3, '#7A5A3C', 1.6); disc(c, cx, cy, 1.5, '#7A5A3C');
  }
}

// ───── Zimní zahrada (snowy winter garden) ─────
function floorZima(c, w, h, floorY, u) {
  const fh = h - floorY;
  c.fillStyle = vgrad(c, floorY, h, '#EAF3FC', '#D7E7F7'); c.fillRect(0, floorY, w, fh);
  // soft snow drifts across the lawn
  c.fillStyle = 'rgba(255,255,255,0.48)';
  for (let i = 0; i < 4; i++) {
    const dy = floorY + fh * (0.18 + i * 0.23);
    c.beginPath(); c.ellipse(w * (0.25 + (i % 2) * 0.45), dy, w * 0.44, 18 * u, 0, 0, TAU); c.fill();
  }
  // icy shimmer speckles on the snow
  const n = Math.min(70, Math.floor(w * fh / 11000));
  for (let i = 0; i < n; i++) {
    const x = rnd(i * 5 + 11) * w, y = floorY + 14 * u + rnd(i * 5 + 13) * (fh - 20 * u);
    const r = (1.1 + rnd(i + 7) * 1.4) * u;
    disc(c, x, y, r, i % 3 ? 'rgba(255,255,255,0.85)' : 'rgba(155,190,228,0.42)');
  }
  topShadow(c, w, floorY, u, '105,135,175', 0.22);
  // soft snow bank along the fence base
  c.fillStyle = '#F7FBFF'; c.beginPath(); c.moveTo(0, floorY + 2);
  const sw = 28 * u;
  for (let x = 0, i = 0; x < w + sw; x += sw, i++) {
    c.quadraticCurveTo(x + sw * 0.5, floorY - (3 + rnd(i + 90) * 5) * u, x + sw, floorY + 1);
  }
  c.lineTo(w, floorY + 2); c.closePath(); c.fill();
}

function wallZima(c, L) {
  const { W, T, avail } = L;
  // pale winter sun
  const sx = 34, sy = T + 26;
  disc(c, sx, sy, 22, 'rgba(255,248,215,0.38)');
  disc(c, sx, sy, 11.5, '#FFF2BE', '#EBC970', 0.9);
  // snowy evergreens behind the fence
  const pine = (x, s) => {
    for (let k = 0; k < 3; k++) {
      const y0 = -28 - k * s * 0.34, hw = s * (0.46 - k * 0.10), hh = s * 0.44;
      c.beginPath(); c.moveTo(x, y0 - hh); c.lineTo(x + hw, y0); c.lineTo(x - hw, y0); c.closePath();
      paint(c, '#6FA28C', '#4D7E6A', 1);
      // snow tip on each tier
      c.beginPath(); c.moveTo(x, y0 - hh); c.lineTo(x + hw * 0.56, y0 - hh * 0.45);
      c.quadraticCurveTo(x, y0 - hh * 0.32, x - hw * 0.56, y0 - hh * 0.45); c.closePath();
      c.fillStyle = '#F4F9FF'; c.fill();
    }
  };
  for (let x = 18, i = 0; x < W + 40; x += 68, i++) pine(x + (i % 2) * 16, 48 + rnd(i + 5) * 18);

  // Snowman the secret riddle names, right of centre (the name pill is bottom-left).
  // Feet sit on the snow at the fence line. Phone cards (d < 0.5) are 18% larger;
  // the name and the star counter still clear the arms. Desktop uses the same drawing.
  const d = L.d || 1;
  const k = 1.9 * (d < 0.5 ? 1.18 : 1);
  const snx = W * 0.64;
  const sny = -4 * k;
  const bodyR = 12 * k, headR = 8.5 * k;
  const bodyY = sny - 8 * k, headY = sny - 26 * k;
  // The fence runs behind the near fir and snowman.
  c.fillStyle = '#C9B199';
  c.fillRect(0, -37, W, 5);
  c.fillRect(0, -16, W, 5);
  c.beginPath();
  for (let x = 2; x < W; x += 16) {
    c.moveTo(x, 0); c.lineTo(x, -44); c.quadraticCurveTo(x, -49, x + 6.5, -52); c.quadraticCurveTo(x + 13, -49, x + 13, -44); c.lineTo(x + 13, 0);
  }
  paint(c, '#EDE2D5', '#B9A490');
  c.fillStyle = '#FFFFFF'; c.beginPath();
  for (let x = 2; x < W; x += 16) {
    c.moveTo(x + 13, -46); c.ellipse(x + 6.5, -49, 7, 3.6, 0, Math.PI, TAU);
  }
  c.fill();

  // Overlapping boughs, with the crown offset from the snowman's head.
  const fx = snx - headR * 1.65;
  const tierH = (-7 * k - headY) / 1.3;
  const tiers = [
    [1.65, '#3C7560', '#346552'],
    [2.08, '#346A56', '#2D5C4A'],
    [2.50, '#2D5E4C', '#265141'],
  ];
  const trunkW = 0.42 * headR;
  c.fillStyle = '#8B6046';
  c.fillRect(fx - trunkW / 2, -10 * k, trunkW, 10 * k);
  c.fillStyle = '#6F4935';
  c.fillRect(fx, -10 * k, trunkW / 2, 10 * k);
  tiers.forEach(([width, light, shade], i) => {
    const hw = headR * width;
    const base = headY + i * tierH * 0.65;
    const tip = base - tierH;

    c.beginPath();
    c.moveTo(fx, tip);
    c.lineTo(fx - hw, base);
    c.lineTo(fx + hw, base);
    c.closePath();
    c.fillStyle = light; c.fill();

    c.beginPath();
    c.moveTo(fx, tip);
    c.lineTo(fx, base);
    c.lineTo(fx + hw, base);
    c.closePath();
    c.fillStyle = shade; c.fill();

    // Each bough has a snow cap and a scalloped shelf along the edge.
    const cap = 0.23;
    const capY = tip + tierH * cap;
    c.beginPath();
    c.moveTo(fx, tip);
    c.lineTo(fx + hw * cap, capY);
    c.quadraticCurveTo(fx + hw * 0.06, capY + tierH * 0.07, fx - hw * 0.04, capY);
    c.quadraticCurveTo(fx - hw * 0.14, capY - tierH * 0.04, fx - hw * cap, capY);
    c.closePath();
    c.fillStyle = '#F7FBFF'; c.fill();

    const hem = tierH * 0.12;
    c.beginPath();
    c.moveTo(fx - hw, base);
    c.quadraticCurveTo(fx - hw * 0.74, base - hem * 1.58, fx - hw * 0.42, base - hem);
    c.quadraticCurveTo(fx - hw * 0.17, base - hem * 0.58, fx + hw * 0.07, base - hem);
    c.quadraticCurveTo(fx + hw * 0.42, base - hem * 1.55, fx + hw, base);
    c.closePath();
    c.fillStyle = '#FFFFFF'; c.fill();
  });

  // Soft blue ground shadow, then the figure standing on it.
  {
    const rx = bodyR + 5, ry = 4.6 * k;
    c.save();
    c.translate(snx, 0.3);
    c.scale(1, ry / rx);
    const sg = c.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
    sg.addColorStop(0, 'rgba(110,150,200,0.42)');
    sg.addColorStop(0.6, 'rgba(110,150,200,0.12)');
    sg.addColorStop(1, 'rgba(110,150,200,0)');
    c.fillStyle = sg;
    c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill();
    c.restore();
  }
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(snx - 10 * k, sny - 12 * k);
  c.lineTo(snx - 22 * k, sny - 20 * k);
  c.moveTo(snx + 10 * k, sny - 12 * k);
  c.lineTo(snx + 22 * k, sny - 19 * k);
  const armW = Math.max(2.5 / d, 2.4 * k);
  c.strokeStyle = '#E4C4A0'; c.lineWidth = armW + 2 / d; c.stroke();
  c.strokeStyle = '#6B4428'; c.lineWidth = armW; c.stroke();
  c.lineCap = 'butt';
  {
    const ball = (x, y, r) => {
      const light = c.createLinearGradient(x - r * 0.6, y - r * 0.8, x + r * 0.7, y + r * 0.9);
      light.addColorStop(0, '#FFFFFF');
      light.addColorStop(0.35, '#FAFDFF');
      light.addColorStop(1, '#E0EBF6');
      disc(c, x, y, r, light);

      // A tapered crescent where the snow curves away from the light.
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI / 2);
      c.quadraticCurveTo(x + r * 0.78, y + r * 0.78, x + r, y);
      c.closePath();
      c.fillStyle = '#B4C9E1'; c.fill();
    };
    const eyes = Math.max(2.8, 1.2 * k), coal = Math.max(2.4, 1.3 * k);
    ball(snx, bodyY, bodyR);

    // Contact shadow tucked between the balls.
    c.save();
    c.translate(snx + headR * 0.12, headY + headR * 1.03);
    c.scale(headR * 0.82, headR * 0.32);
    const chin = c.createRadialGradient(0, 0, 0.1, 0, 0, 1);
    chin.addColorStop(0, 'rgba(125,155,183,0.44)');
    chin.addColorStop(1, 'rgba(125,155,183,0)');
    disc(c, 0, 0, 1, chin);
    c.restore();
    ball(snx, headY, headR);
    disc(c, snx - 3 * k, sny - 28.5 * k, eyes, '#3A2E2A');
    disc(c, snx + 3 * k, sny - 28.5 * k, eyes, '#3A2E2A');
    disc(c, snx, sny - 11 * k, coal, '#3A2E2A');
    disc(c, snx, sny - 6 * k, coal, '#3A2E2A');

    c.save();
    c.translate(snx, sny);
    c.scale(k, k);

    // Carrot with a crisp point and a shaded lower facet.
    c.beginPath();
    c.moveTo(1.2, -25.6);
    c.lineTo(13, -24);
    c.lineTo(1.2, -21.4);
    c.closePath();
    c.fillStyle = '#F08A24'; c.fill();
    c.beginPath();
    c.moveTo(1.2, -22.6);
    c.lineTo(13, -24);
    c.lineTo(1.2, -21.4);
    c.closePath();
    c.fillStyle = '#BB5819'; c.fill();

    // The scarf wraps the neck, with one end tucked into a side knot.
    c.beginPath();
    c.moveTo(-8.1, -18.2);
    c.quadraticCurveTo(-0.2, -16.3, 7.8, -18.3);
    c.quadraticCurveTo(9.2, -17.9, 8.6, -15.5);
    c.quadraticCurveTo(2.5, -12.4, -8.3, -15.1);
    c.quadraticCurveTo(-9.1, -16.2, -8.1, -18.2);
    c.closePath();
    paint(c, '#E8535B', '#B8323B', 0.6);

    c.beginPath();
    c.moveTo(-4.4, -15.5);
    c.quadraticCurveTo(-4.2, -10.6, -6.5, -7.9);
    c.lineTo(-8, -9.1);
    c.lineTo(-9.6, -8.8);
    c.quadraticCurveTo(-7.8, -12.4, -7.9, -15.8);
    c.closePath();
    paint(c, '#D74B56', '#B8323B', 0.6);

    c.beginPath();
    c.ellipse(-6, -15.6, 2.4, 1.8, 0.27, 0, TAU);
    paint(c, '#F16E72', '#B8323B', 0.6);
    c.restore();
  }

  // snowy bush with red winter berries on the left
  blob(c, [[24, -10, 12], [40, -17, 14], [56, -10, 11], [38, -6, 12]], '#7CA98E', '#578269', 2.2);
  blob(c, [[26, -19, 8], [41, -24, 10], [54, -18, 7]], '#FFFFFF', '#C8DCF0', 1.4);
  for (const [bx, by] of [[24, -12], [36, -14], [48, -10], [32, -8], [52, -13]]) disc(c, bx, by, 2.2, '#E8535B', '#B8323B', 0.6);

  if (avail >= 270) {
    // garden lantern on a post + snowy birdhouse
    box(c, 186, -68, 4, 68, 1.5, '#9F846E', '#755D4B', 0.9);
    box(c, 179, -86, 18, 18, 3, '#FFF6D0', '#755D4B', 1.2);
    c.beginPath(); c.moveTo(175, -86); c.lineTo(188, -96); c.lineTo(201, -86); c.closePath(); paint(c, '#6E7F96', '#4C5B70');
    disc(c, 188, -77, 4.5, '#FFE27A');
    // snowy shrub beside it
    blob(c, [[222, -9, 11], [238, -14, 12], [252, -9, 9]], '#7CA98E', '#578269', 2);
    blob(c, [[226, -16, 7], [240, -20, 8]], '#FFFFFF', '#C8DCF0', 1.2);
  }
  if (avail >= 395) {
    // Rowan. On the wide world card it sits in the open band beside the snowman
    // and outshines him: tuck it left into the pines and quiet the berries.
    const d = L.d || 1;
    const gapPx = (snx - bodyR - 358) * d;
    const tuck = (W * d) >= 440 && gapPx < 130;
    const tx = tuck ? 300 : 336;
    const canopy = tuck ? '#C9D8EA' : '#E4F0FC';
    const canopyInk = tuck ? '#93A9C2' : '#B0C9E2';
    const berry = tuck ? '#C98B93' : '#E8535B';
    const berryInk = tuck ? '#A86E76' : '#B8323B';
    const br = tuck ? 1.8 : 2.6;
    box(c, tx, -64, 9, 64, 3, tuck ? '#C6A888' : '#9E7958', tuck ? '#AA8C70' : '#78583C');
    blob(c, [[tx - 14, -78, 16], [tx + 4, -90, 18], [tx + 22, -78, 16], [tx + 4, -72, 17]], canopy, canopyInk, 2.2);
    for (const [ax, ay] of [[tx - 10, -80], [tx + 8, -92], [tx + 18, -76], [tx, -74], [tx + 12, -84]]) disc(c, ax, ay, br, berry, berryInk, 0.7);
  }
}

function animZima(c, L, t) {
  const { W, T } = L;
  // drifting snowflakes across the sky strip
  c.fillStyle = '#FFFFFF';
  for (let i = 0; i < 26; i++) {
    const x = frac(rnd(i + 10) + Math.sin(t * 0.4 + i) * 0.02 + t * 0.008) * W;
    const y = T + frac(rnd(i * 3 + 21) + t * (0.045 + rnd(i + 7) * 0.04)) * (-T);
    const r = 1.1 + rnd(i + 3) * 1.5;
    c.globalAlpha = 0.55 + 0.35 * Math.sin(t * 2 + i);
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
}

// ───── Pes Bobík (cozy living room) ─────
function floorObyvak(c, w, h, floorY, u) {
  const fh = h - floorY;
  plankFloor(c, w, h, floorY, u, '#EED0A2', '#DFB682', 'rgba(155,105,55,0.22)');
  // cheerful pastel living-room rug in the centre
  const rx = Math.min(w * 0.36, 250 * u), ry = Math.min(fh * 0.25, rx * 0.58), cx = w * 0.48, cy = floorY + fh * 0.56;
  if (ry > 24 * u) {
    oval(c, cx, cy, rx, ry, '#FBF1DF', 'rgba(239,139,104,0.52)', 3 * u);
    oval(c, cx, cy, rx - 10 * u, ry - 8 * u, null, 'rgba(118,186,180,0.45)', 2 * u);
    oval(c, cx, cy, rx - 20 * u, ry - 15 * u, null, 'rgba(244,196,92,0.42)', 1.6 * u);
  }
  topShadow(c, w, floorY, u, '135,85,45', 0.20);
}

function wallObyvak(c, L) {
  const { W, T, avail } = L, edge = '#D9BE9E';
  // warm subtle wallpaper stripes
  c.fillStyle = 'rgba(255,255,255,0.25)';
  for (let x = 0; x < W; x += 28) c.fillRect(x, T, 14, -T);
  baseboard(c, W, 9, '#FFFDF8', edge);

  // cozy teal living-room sofa against the left wall
  const sx = 12, sw = 120;
  box(c, sx + 8, -50, sw - 16, 36, 9, '#7EC0B9', '#569790');
  box(c, sx + 4, -26, sw - 8, 19, 6, '#92CFC8', '#569790');
  // armrests & wooden feet
  box(c, sx, -38, 14, 31, 6, '#7EC0B9', '#569790');
  box(c, sx + sw - 14, -38, 14, 31, 6, '#7EC0B9', '#569790');
  box(c, sx + 10, -7, 6, 7, 1.5, '#A87548', '#7A5230'); box(c, sx + sw - 16, -7, 6, 7, 1.5, '#A87548', '#7A5230');
  // colorful throw pillows
  c.save(); c.translate(sx + 26, -34); c.rotate(-0.15); box(c, -11, -9, 22, 18, 5, '#F6A47E', '#CE744E'); c.restore();
  c.save(); c.translate(sx + sw - 28, -34); c.rotate(0.14); box(c, -11, -9, 22, 18, 5, '#FFE08A', '#D6AC46'); c.restore();
  // framed dog-paw portrait above the sofa
  const py = Math.min(-96, T + 16);
  box(c, sx + 42, py, 36, 30, 4, '#FFFDF8', '#C99668', 3.2);
  // paw print inside frame
  disc(c, sx + 60, py + 18, 5, '#DFA058');
  for (const [dx, dy] of [[-5.5, -5], [-2, -7.5], [2, -7.5], [5.5, -5]]) disc(c, sx + 60 + dx, py + 18 + dy, 2.1, '#DFA058');

  if (avail >= 270) {
    // warm floor lamp + bookshelf with books and plant
    const lx = 158;
    box(c, lx - 8, -5, 16, 4, 2, '#B98A5A', '#8A6038');
    line(c, lx, -5, lx, -68, '#B98A5A', 3);
    c.beginPath(); c.moveTo(lx - 15, -66); c.lineTo(lx - 10, -86); c.lineTo(lx + 10, -86); c.lineTo(lx + 15, -66); c.closePath();
    paint(c, '#FFF0B8', '#D9A84A');
    // small wooden bookcase
    const bx = 190, bw = 72;
    box(c, bx, -56, bw, 54, 3, '#DFB682', '#B08552');
    box(c, bx + 4, -50, bw - 8, 19, 1.5, '#F5E4C8', '#C69D6B', 0.9);
    box(c, bx + 4, -27, bw - 8, 21, 1.5, '#F5E4C8', '#C69D6B', 0.9);
    const bks = [['#EF8B68', 8, 16], ['#7EC0B9', 7, 14], ['#FFE08A', 8, 17], ['#B79AE0', 7, 15], ['#F58FB0', 8, 16]];
    let x0 = bx + 8;
    for (const [col, w0, h0] of bks) { box(c, x0, -31 - h0, w0, h0, 1.2, col, 'rgba(110,70,40,0.35)', 0.8); x0 += w0 + 2; }
    pottedPlant(c, bx + 20, -56, 9, '#EF8B68', '#89C98E', '#5CA063');
    box(c, bx + 40, -68, 20, 12, 3, '#FFFDF8', '#C69D6B');
    heart(c, bx + 50, -62, 6); paint(c, '#EF8B68');
  }
  if (avail >= 395) {
    const wh = Math.min(72, -T - 44), wy = T + (-T - 9 - wh) * 0.36;
    dayWindow(c, 294, wy, 86, wh, edge);
  }
}

function animObyvak(c, L, t) {
  if (L.avail >= 270) {
    // warm breathing glow around the floor lamp
    c.globalAlpha = 0.16 + 0.05 * Math.sin(t * 2.5);
    disc(c, 158, -74, 24, '#FFE694');
    c.globalAlpha = 1;
  }
}

// ───── Vesmír (storybook Moon surface & starry cosmos) ─────
function floorVesmir(c, w, h, floorY, u) {
  const fh = h - floorY;
  c.fillStyle = vgrad(c, floorY, h, '#C9CEE4', '#AEB6D4'); c.fillRect(0, floorY, w, fh);
  // soft Moon craters across the floor
  const craters = [[0.14, 0.24, 26], [0.42, 0.68, 34], [0.76, 0.42, 22], [0.28, 0.82, 18], [0.64, 0.84, 28], [0.86, 0.72, 16]];
  for (const [fx, fy, sr] of craters) {
    const x = w * fx, y = floorY + fh * fy, rx = sr * u, ry = rx * 0.44;
    if (y + ry > h - 2 || y - ry < floorY + 4) continue;
    oval(c, x, y, rx, ry, 'rgba(128,136,174,0.34)', 'rgba(242,246,255,0.45)', 1.8 * u);
    oval(c, x + rx * 0.08, y + ry * 0.12, rx * 0.72, ry * 0.65, 'rgba(110,118,158,0.22)');
  }
  // scattered lunar pebbles
  for (let i = 0; i < 36; i++) {
    const x = rnd(i * 5 + 3) * w, y = floorY + 10 * u + rnd(i * 5 + 9) * (fh - 16 * u);
    oval(c, x, y, (1.8 + rnd(i) * 2.2) * u, (1.1 + rnd(i + 2) * 1.2) * u, i % 2 ? 'rgba(115,122,162,0.42)' : 'rgba(245,248,255,0.52)');
  }
  topShadow(c, w, floorY, u, '42,42,95', 0.26);
  // gentle curved lunar horizon mounds
  c.fillStyle = '#C9CEE4'; c.beginPath(); c.moveTo(0, floorY + 2);
  for (let x = 0, i = 0; x < w + 60 * u; x += 60 * u, i++) {
    c.quadraticCurveTo(x + 30 * u, floorY - (4 + rnd(i + 40) * 7) * u, x + 60 * u, floorY + 1);
  }
  c.lineTo(w, floorY + 2); c.closePath(); c.fill();
}

function wallVesmir(c, L) {
  const { W, T, avail } = L;
  // cratered moon and a saucer — drawn objects, where two faint discs used to read as a missing picture
  const moonX = Math.min(Math.max(120, W * 0.32), W - 70), moonY = T + (-T) * 0.30, moonR = 15;
  disc(c, moonX, moonY, moonR * 1.35, 'rgba(255,236,180,0.20)');
  disc(c, moonX, moonY, moonR, '#F6E7C0', '#C9B27A', 1.4);
  disc(c, moonX - 5, moonY - 2, 3.2, 'rgba(168,140,84,0.62)');
  disc(c, moonX + 4.5, moonY + 3, 2.4, 'rgba(168,140,84,0.55)');
  disc(c, moonX + 1, moonY - 6, 1.8, 'rgba(168,140,84,0.48)');
  disc(c, moonX - 2, moonY + 6, 1.6, 'rgba(168,140,84,0.42)');
  const ufx = Math.min(Math.max(moonX + 58, W * 0.58), W - 36), ufy = T + (-T) * 0.62;
  c.save(); c.translate(ufx, ufy);
  disc(c, 0, -6, 6.5, '#C8F5D4', '#3E8F74', 1.1);
  c.beginPath(); c.ellipse(0, 0, 17, 5.6, 0, 0, TAU); paint(c, '#E7EEFF', '#6E7FB8', 1.4);
  for (const dx of [-8, 0, 8]) disc(c, dx, 1.4, 1.6, '#FFE27A', '#C9A24A', 0.7);
  c.restore();
  // static star field
  for (let i = 0; i < 42; i++) {
    const x = rnd(i * 7 + 1) * W, y = T + 6 + rnd(i * 7 + 2) * (-T - 18);
    const r = 0.8 + rnd(i + 5) * 1.5;
    if (i % 6 === 0) { star(c, x, y, r * 2.1); c.fillStyle = '#FFF5C2'; c.fill(); }
    else disc(c, x, y, r, i % 3 ? '#FFFFFF' : '#CFE2FF');
  }
  // ringed pastel Saturn on the left
  const px = 64, py = T + (-T) * 0.46, pr = 19;
  c.save(); c.translate(px, py); c.rotate(-0.26);
  // back half of ring
  c.strokeStyle = '#FFD97A'; c.lineWidth = 5;
  c.beginPath(); c.ellipse(0, 0, pr * 1.9, pr * 0.44, 0, Math.PI, TAU); c.stroke();
  // planet body
  disc(c, 0, 0, pr, '#E9B5D8', '#B87EA8', 1.4);
  c.save(); c.beginPath(); c.arc(0, 0, pr, 0, TAU); c.clip();
  c.fillStyle = 'rgba(255,235,205,0.45)'; c.fillRect(-pr, -pr * 0.35, pr * 2, pr * 0.24);
  c.fillStyle = 'rgba(184,126,168,0.35)'; c.fillRect(-pr, pr * 0.16, pr * 2, pr * 0.22);
  c.restore();
  // front half of ring
  c.strokeStyle = '#FFE499'; c.lineWidth = 5;
  c.beginPath(); c.ellipse(0, 0, pr * 1.9, pr * 0.44, 0, 0, Math.PI); c.stroke();
  c.restore();

  if (avail >= 240) {
    // friendly blue-green Earth glowing in the sky
    const ex = 196, ey = T + (-T) * 0.38, er = 17;
    disc(c, ex, ey, er * 1.38, 'rgba(140,210,255,0.16)');
    disc(c, ex, ey, er, '#6FB8F0', '#4A8EC6', 1.2);
    c.save(); c.beginPath(); c.arc(ex, ey, er, 0, TAU); c.clip();
    oval(c, ex - 6, ey - 4, 8, 6, '#7CCB8B');
    oval(c, ex + 7, ey + 5, 7, 5, '#7CCB8B');
    oval(c, ex + 2, ey - 10, 6, 3, 'rgba(255,255,255,0.72)');
    c.restore();
  }
  if (avail >= 395) {
    // distant little moon rocks & tiny glowing star cluster
    const mx = 342, my = T + (-T) * 0.48;
    disc(c, mx, my, 12, '#FFE8A3', '#D9B65B', 1.1);
    disc(c, mx - 4, my - 3, 2.5, 'rgba(205,165,80,0.45)');
    disc(c, mx + 4, my + 3, 2, 'rgba(205,165,80,0.45)');
  }
}

function animVesmir(c, L, t) {
  const { W, T } = L;
  // twinkling stars
  for (let i = 0; i < 12; i++) {
    const x = rnd(i * 11 + 50) * W, y = T + 8 + rnd(i * 11 + 53) * (-T - 20);
    const tw = 0.5 + 0.5 * Math.sin(t * 2.8 + i * 1.7);
    c.globalAlpha = 0.25 + 0.75 * tw;
    star(c, x, y, 2.2 + tw * 1.8);
    c.fillStyle = '#FFFBE0'; c.fill();
  }
  // occasional gentle shooting star
  const ph = (t * 0.16) % 1;
  if (ph < 0.22) {
    const k = ph / 0.22, sx = W * (0.25 + k * 0.45), sy = T + 14 + k * 34;
    c.globalAlpha = Math.sin(k * Math.PI) * 0.85;
    c.strokeStyle = '#FFF8CC'; c.lineWidth = 1.8; c.lineCap = 'round';
    c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx - 22, sy - 8); c.stroke();
    disc(c, sx, sy, 1.8, '#FFFFFF');
  }
  c.globalAlpha = 1;
}

const FLAMES = [[202, 20, '#FF9F4A', 0], [218, 18, '#FF9F4A', 2], [210, 26, '#FFB84A', 1], [210, 14, '#FFE27A', 3]];

// ───── Public entry ─────
const WALL_FILL = {
  pokoj: ['#FFEFE6', '#FFE3DC'], kuchyn: ['#E4F5EB', '#D5EEDF'], zahrada: ['#A9DDF9', '#E6F7FF'],
  koupelna: ['#DDF4F4', '#CCEDEE'], vanoce: ['#DB9087', '#CE7C73'],
  puda: ['#5E588E', '#514A80'], dilna: ['#F8ECD6', '#F1E0C2'],
  zima: ['#B6D6F4', '#E2F1FD'], obyvak: ['#FFF1D8', '#F6DFBC'], vesmir: ['#1F2454', '#393275'],
};
const WALLS = { pokoj: wallPokoj, kuchyn: wallKuchyn, zahrada: wallZahrada, koupelna: wallKoupelna, vanoce: wallVanoce, puda: wallPuda, dilna: wallDilna, zima: wallZima, obyvak: wallObyvak, vesmir: wallVesmir };
const FLOORS = { pokoj: floorPokoj, kuchyn: floorKuchyn, zahrada: floorZahrada, koupelna: floorKoupelna, vanoce: floorVanoce, puda: floorPuda, dilna: floorDilna, zima: floorZima, obyvak: floorObyvak, vesmir: floorVesmir };
const ANIMS = { kuchyn: animKuchyn, zahrada: animZahrada, koupelna: animKoupelna, vanoce: animVanoce, puda: animPuda, zima: animZima, obyvak: animObyvak, vesmir: animVesmir };
const LAYOUT = { W: 0, T: 0, avail: 0, d: 1 };

// Worlds painted in their own module (worlds3.js) bring their wall, floor and moving details here
export function registerRoom(id, { wall, floor, anim, fill, palette }) {
  WALLS[id] = wall; FLOORS[id] = floor; WALL_FILL[id] = fill;
  if (anim) ANIMS[id] = anim;
  if (palette) PALETTES[id] = palette;
}

// Design-unit scale: the wall strip is at least 120 units tall, the left half at least 135 wide
function setLayout(w, hudH, floorY, u) {
  const wallH = Math.max(24, floorY - hudH);
  const d = Math.min(wallH / 120, (w * 0.5) / 135, u * 1.6);
  LAYOUT.d = d; LAYOUT.W = w / d; LAYOUT.T = -wallH / d; LAYOUT.avail = (w > 700 ? 0.6 : 0.52) * w / d;
  return LAYOUT;
}
function enterWall(c, w, hudH, floorY, d) {
  // Clipped to the wall strip (+ a sliver so the baseboard meets the floor)
  c.save();
  c.beginPath(); c.rect(0, hudH, w, floorY - hudH + 0.5); c.clip();
  c.translate(0, floorY); c.scale(d, d);
  c.lineCap = 'butt'; c.lineJoin = 'miter'; c.globalAlpha = 1;
}

function drawStatic(c, id, w, h, hudH, floorY, u, flipped) {
  const L = setLayout(w, hudH, floorY, u), wf = WALL_FILL[id];
  c.save();
  c.lineCap = 'butt'; c.lineJoin = 'miter'; c.globalAlpha = 1;
  c.fillStyle = wf[0]; c.fillRect(0, 0, w, Math.max(0, hudH));
  c.fillStyle = vgrad(c, hudH, floorY, wf[0], wf[1]); c.fillRect(0, hudH, w, floorY - hudH);
  FLOORS[id](c, w, h, floorY, u, L.d);
  enterWall(c, w, hudH, floorY, L.d);
  WALLS[id](c, L, flipped);
  c.restore();
  c.restore();
}

// Small LRU cache of pre-rendered static scenes (game view + a few menu thumbnails)
const CACHE = [];
const CACHE_MAX = 8, CACHE_PIXELS = 12e6;
let cacheTick = 0;

function cachedScene(id, w, h, hudH, floorY, u, sx, sy, flipped) {
  for (let i = 0; i < CACHE.length; i++) {
    const e = CACHE[i];
    if (e.id === id && e.flipped === flipped && e.w === w && e.h === h && e.hudH === hudH && e.floorY === floorY && e.u === u && e.sx === sx && e.sy === sy) {
      e.tick = ++cacheTick; return e.cv;
    }
  }
  const width = Math.max(1, Math.ceil(w * sx)), height = Math.max(1, Math.ceil(h * sy));
  let pixels = CACHE.reduce((sum, entry) => sum + entry.cv.width * entry.cv.height, width * height);
  while (CACHE.length && (CACHE.length >= CACHE_MAX || pixels > CACHE_PIXELS)) {
    let oldest = 0;
    for (let i = 1; i < CACHE.length; i++) if (CACHE[i].tick < CACHE[oldest].tick) oldest = i;
    const [entry] = CACHE.splice(oldest, 1);
    pixels -= entry.cv.width * entry.cv.height;
  }
  const cv = document.createElement('canvas');
  const e = { id, flipped, w, h, hudH, floorY, u, sx, sy, cv, tick: ++cacheTick };
  CACHE.push(e);
  cv.width = width;
  cv.height = height;
  const c = e.cv.getContext('2d', { alpha: false });
  c.setTransform(e.cv.width / w, 0, 0, e.cv.height / h, 0, 0);
  drawStatic(c, id, w, h, hudH, floorY, u, flipped);
  return e.cv;
}

// After a GPU reset the cached rooms are blank: drop them (see flushSprites)
export function flushRooms() { CACHE.length = 0; }

const quant = (s) => Math.min(4, Math.max(1, Math.ceil(s * 2 - 0.01) / 2));

// The same, painted into the cache a band of rows at a time (a generator, one band a step)
export function* prepareRoomBackgroundSteps(roomId, w, h, hudH, floorY, u, scale, flipped) {
  if (!(w > 0 && h > 0 && w * h < 6e6)) return;
  const id = WALLS[roomId] ? roomId : 'pokoj';
  const ready = () => CACHE.some(e => e.id === id && e.flipped === flipped && e.w === w && e.h === h && e.hudH === hudH && e.floorY === floorY && e.u === u && e.sx === scale && e.sy === scale);
  if (ready()) return;
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.ceil(w * scale)); cv.height = Math.max(1, Math.ceil(h * scale));
  const c = cv.getContext('2d', { alpha: false });
  c.setTransform(cv.width / w, 0, 0, cv.height / h, 0, 0);
  yield* roomSceneryBands(c, id, w, h, hudH, floorY, u, flipped, 4);
  if (ready()) return; // a frame painted it meanwhile
  // only the finished scene joins the cache (cachedScene finds it there)
  let pixels = CACHE.reduce((sum, entry) => sum + entry.cv.width * entry.cv.height, cv.width * cv.height);
  while (CACHE.length && (CACHE.length >= CACHE_MAX || pixels > CACHE_PIXELS)) {
    let oldest = 0;
    for (let i = 1; i < CACHE.length; i++) if (CACHE[i].tick < CACHE[oldest].tick) oldest = i;
    const [entry] = CACHE.splice(oldest, 1);
    pixels -= entry.cv.width * entry.cv.height;
  }
  CACHE.push({ id, flipped, w, h, hudH, floorY, u, sx: scale, sy: scale, cv, tick: ++cacheTick });
}

// flipped: the room is drawn under an upside-down transform (secret level 1)
export function drawRoomBackground(ctx, roomId, w, h, hudH, floorY, u, t, flipped = false, artScale = null) {
  drawRoomScenery(ctx, roomId, w, h, hudH, floorY, u, flipped, artScale);
  drawRoomAnimation(ctx, roomId, w, h, hudH, floorY, u, t);
}

// The static scene straight into a canvas that keeps it (the game's background), in bands of
// whole device rows, one band a step: a big room is never painted in one long task
export function* roomSceneryBands(ctx, roomId, w, h, hudH, floorY, u, flipped, bands = 4) {
  const id = WALLS[roomId] ? roomId : 'pokoj', rows = ctx.canvas.height;
  for (let i = 0; i < bands; i++) {
    const y0 = Math.round(rows * i / bands), y1 = Math.round(rows * (i + 1) / bands), m = ctx.getTransform();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.beginPath(); ctx.rect(0, y0, ctx.canvas.width, y1 - y0); ctx.clip();
    ctx.setTransform(m);
    drawStatic(ctx, id, w, h, hudH || 0, floorY, u || 1, flipped);
    ctx.restore();
    yield;
  }
}

// A menu picture of a room: painted straight into its own canvas (it is kept by the menu,
// so it does not take one of the few cached scenes the game uses)
export function drawRoomPicture(ctx, roomId, w, h, hudH, floorY, u, t) {
  if (!(w > 0 && h > 0)) return;
  drawStatic(ctx, WALLS[roomId] ? roomId : 'pokoj', w, h, hudH || 0, floorY, u || 1, false);
  drawRoomAnimation(ctx, roomId, w, h, hudH, floorY, u, t);
}

export function drawRoomScenery(ctx, roomId, w, h, hudH, floorY, u, flipped, artScale) {
  const id = WALLS[roomId] ? roomId : 'pokoj';
  u = u || 1; hudH = hudH || 0;
  if (!(w > 0 && h > 0)) return;

  // Static layer: one blit from the cache (rendered at the context's device scale)
  let cv = null;
  if (typeof document !== 'undefined' && ctx.getTransform && w * h < 6e6) {
    const m = artScale ? null : ctx.getTransform();
    const sx = artScale || quant(Math.hypot(m.a, m.b)), sy = artScale || quant(Math.hypot(m.c, m.d));
    cv = cachedScene(id, w, h, hudH, floorY, u, sx, sy, flipped);
  }
  if (cv) ctx.drawImage(cv, 0, 0, w, h); else drawStatic(ctx, id, w, h, hudH, floorY, u, flipped);
}

export function drawRoomAnimation(ctx, roomId, w, h, hudH, floorY, u, t) {
  const anim = ANIMS[roomId];
  if (!anim || !(w > 0 && h > 0)) return;
  u = u || 1; hudH = hudH || 0;
  const L = setLayout(w, hudH, floorY, u);
  enterWall(ctx, w, hudH, floorY, L.d);
  anim(ctx, L, t || 0);
  ctx.restore();
}
