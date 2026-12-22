// Worlds 11+ — Kostičkový svět (61–66), Pódium (67–72), Pláž (73–78).
// Their rooms, hiding places, creatures and events live here; the game calls in
// through a few hooks (createWorld3, W3_PROPS, registered skins and rooms).
// Levels 1–60 and the secret levels never get a controller, so they stay as they were.
import { registerRoom } from './rooms.js';
import { registerSkin } from './render.js';
import { PERSONALITIES } from './hamster.js';
import { addSfx } from './audio.js';
import { LINES } from './texts.js';
import { W3_TEXT } from './texts3.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const ease = (k) => k * k * (3 - 2 * k);

const W3_ROOMS = new Set(['kostky', 'podium', 'plaz']);

// ───── Drawing helpers ─────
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
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1.2; c.stroke(); }
}
function disc(c, x, y, r, fill, stroke, lw) { c.beginPath(); c.arc(x, y, r, 0, TAU); paint(c, fill, stroke, lw); }
function oval(c, x, y, rx, ry, fill, stroke, lw) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); paint(c, fill, stroke, lw); }
function vgrad(c, y0, y1, c0, c1) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, c0); g.addColorStop(1, c1); return g; }
function shadow(c, x, y, rx, ry, a = 0.2) { oval(c, x, y, rx, ry, `rgba(90,60,40,${a})`); }
function stitch(c, col, lw, dash) { c.save(); c.setLineDash(dash); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); c.restore(); }

// Felt shapes on the toy cubes (no letters, no numbers)
function shapePath(c, shape, x, y, s) {
  c.beginPath();
  if (shape === 'circle') c.arc(x, y, s, 0, TAU);
  else if (shape === 'square') { c.rect(x - s * 0.86, y - s * 0.86, s * 1.72, s * 1.72); }
  else if (shape === 'triangle') { c.moveTo(x, y - s * 1.05); c.lineTo(x + s * 1.05, y + s * 0.8); c.lineTo(x - s * 1.05, y + s * 0.8); c.closePath(); }
  else if (shape === 'star') {
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? s * 0.5 : s * 1.12; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    c.closePath();
  } else if (shape === 'heart') {
    const h = s * 1.15;
    c.moveTo(x, y + h * 0.62);
    c.bezierCurveTo(x - h * 1.1, y - h * 0.05, x - h * 0.55, y - h * 0.9, x, y - h * 0.32);
    c.bezierCurveTo(x + h * 0.55, y - h * 0.9, x + h * 1.1, y - h * 0.05, x, y + h * 0.62);
    c.closePath();
  } else {   // moon
    c.arc(x, y, s, Math.PI * 0.3, Math.PI * 1.7, false);
    c.arc(x + s * 0.55, y, s * 0.82, Math.PI * 1.6, Math.PI * 0.4, true);
    c.closePath();
  }
}

// Warm wooden and felt toy colours
const CUBES = [
  { face: '#E98A63', top: '#F4AE8C', side: '#C96A45', ink: '#8E4A2E', felt: '#FFE6D2' },
  { face: '#E9B94E', top: '#F5D589', side: '#C4952E', ink: '#83601E', felt: '#FFF5D6' },
  { face: '#86BB84', top: '#B0D6AB', side: '#659A63', ink: '#406A40', felt: '#F0FAE9' },
  { face: '#7DAFD8', top: '#A9CBEA', side: '#5B8CB6', ink: '#3C6287', felt: '#EAF4FD' },
  { face: '#D889AE', top: '#ECB1CC', side: '#B6688E', ink: '#854468', felt: '#FDE8F1' },
];
const SHAPES = ['circle', 'triangle', 'star', 'heart', 'square', 'moon'];

// A toy cube standing on the floor; (x, y) = bottom middle of its front face, s = front side.
// Seen a little from above and from the left: the top and the right face show.
function toyCube(c, x, y, s, pal, shape, lw, o = {}) {
  const ox = s * 0.17, oy = -s * 0.21, l = x - s / 2, t = y - s, rad = s * 0.09;
  c.lineJoin = 'round';
  if (!o.flat) {
    // right face
    c.beginPath(); c.moveTo(x + s / 2 - rad * 0.3, t + rad * 0.3); c.lineTo(x + s / 2 + ox, t + oy + rad * 0.4); c.lineTo(x + s / 2 + ox, y + oy - rad * 0.2); c.lineTo(x + s / 2 - rad * 0.3, y - rad * 0.2); c.closePath();
    paint(c, pal.side, pal.ink, lw);
    // top face
    c.beginPath(); c.moveTo(l + rad * 0.4, t); c.lineTo(l + ox + rad * 0.5, t + oy); c.lineTo(x + s / 2 + ox - rad * 0.2, t + oy); c.lineTo(x + s / 2, t); c.closePath();
    paint(c, pal.top, pal.ink, lw);
  }
  rr(c, l, t, s, s, rad); paint(c, pal.face, pal.ink, lw);
  // soft bevel
  rr(c, l + s * 0.07, t + s * 0.07, s * 0.86, s * 0.86, rad * 0.8); paint(c, null, 'rgba(255,255,255,0.28)', lw * 0.9);
  if (o.door) {
    // the gap in the wall: an arched opening
    const dw = s * 0.62, dh = s * 0.7, dx = x - dw / 2, dy = y - dh;
    c.beginPath(); c.moveTo(dx, y); c.lineTo(dx, dy + dw / 2); c.arc(x, dy + dw / 2, dw / 2, Math.PI, 0); c.lineTo(dx + dw, y); c.closePath();
    paint(c, vgrad(c, dy, y, '#4E3226', '#6B4433'), pal.ink, lw);
    return;
  }
  if (shape) {
    shapePath(c, shape, x, t + s * 0.5, s * 0.2); paint(c, pal.felt);
    stitch(c, pal.ink, lw * 0.8, [lw * 1.6, lw * 1.4]);
  }
}

// ═════════════════════════ World 11: Kostičkový svět ═════════════════════════

// The felt play mat: big patchwork squares in gentle perspective, stitched seams
function floorKostky(c, w, h, floorY, u) {
  const fh = h - floorY;
  c.fillStyle = vgrad(c, floorY, h, '#D7B58F', '#CCA57C'); c.fillRect(0, floorY, w, fh);
  const PATCH = ['#A9C39F', '#A4B7D0', '#DCA996', '#BBAECF', '#D9C08A'];
  const cx = w / 2, tw = 76 * u, f = (y) => 1 + (y - floorY) / (700 * u);
  const kMax = Math.ceil(cx / tw) + 2;
  const rows = [];
  for (let y = floorY, i = 0; y < h; i++) { const y2 = y + tw * 0.6 * f(y); rows.push([y, y2, i]); y = y2; }
  const quad = (k, y, y2, inset) => {
    const a = tw * f(y), b = tw * f(y2), ia = inset * f(y), ib = inset * f(y2);
    c.moveTo(cx + k * a + ia, y + ia * 0.6); c.lineTo(cx + (k + 1) * a - ia, y + ia * 0.6);
    c.lineTo(cx + (k + 1) * b - ib, y2 - ib * 0.6); c.lineTo(cx + k * b + ib, y2 - ib * 0.6); c.closePath();
  };
  for (const [y, y2, i] of rows) {
    for (let k = -kMax; k < kMax; k++) {
      c.beginPath(); quad(k, y, y2, 0);
      c.fillStyle = PATCH[(((i * 3 + k * 2) % 5) + 5) % 5]; c.fill();
    }
  }
  // stitched seams a little inside every patch
  c.save(); c.setLineDash([5 * u, 4 * u]); c.strokeStyle = 'rgba(255,250,240,0.62)'; c.lineWidth = 1.4 * u;
  c.beginPath();
  for (const [y, y2] of rows) for (let k = -kMax; k < kMax; k++) quad(k, y, y2, 6 * u);
  c.stroke(); c.restore();
  // seams between the patches
  c.strokeStyle = 'rgba(120,85,60,0.22)'; c.lineWidth = 1.2; c.beginPath();
  for (const [, y2] of rows) { c.moveTo(0, y2); c.lineTo(w, y2); }
  for (let k = -kMax; k <= kMax; k++) { c.moveTo(cx + k * tw, floorY); c.lineTo(cx + k * tw * f(h), h); }
  c.stroke();
  const g = c.createLinearGradient(0, floorY, 0, floorY + 26 * u);
  g.addColorStop(0, 'rgba(120,80,50,0.22)'); g.addColorStop(1, 'rgba(120,80,50,0)');
  c.fillStyle = g; c.fillRect(0, floorY, w, 26 * u);
}

// The wall: a row of big toy cubes along the floor, a felt button sun, paper clouds on threads
function wallKostky(c, L) {
  const { W, T, avail } = L;
  // soft felt stripes with stitches
  c.fillStyle = 'rgba(235,170,130,0.16)';
  for (let x = 6; x < W; x += 30) c.fillRect(x, T, 13, -T);
  c.save(); c.setLineDash([3, 3]); c.strokeStyle = 'rgba(214,140,100,0.30)'; c.lineWidth = 0.8; c.beginPath();
  for (let x = 6; x < W; x += 30) { c.moveTo(x + 2, T); c.lineTo(x + 2, 0); c.moveTo(x + 11, T); c.lineTo(x + 11, 0); }
  c.stroke(); c.restore();
  // the button sun: a round felt disc, a stitched rim, four holes and a cross of thread
  const sr = Math.min(21, -T * 0.17), sx = 30 + sr, sy = T + sr + 12;
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12;
    c.beginPath(); c.ellipse(sx + Math.cos(a) * sr * 1.42, sy + Math.sin(a) * sr * 1.42, sr * 0.3, sr * 0.14, a, 0, TAU);
    paint(c, '#F6B04A', '#D98A2A', 1);
  }
  disc(c, sx, sy, sr, '#FFC857', '#D98A2A', 1.6);
  c.beginPath(); c.arc(sx, sy, sr * 0.82, 0, TAU); stitch(c, '#C77A22', 1, [2.4, 2]);
  disc(c, sx - sr * 0.05, sy - sr * 0.08, sr * 0.62, null, 'rgba(255,255,255,0.35)', 2);
  const hp = sr * 0.26;
  c.strokeStyle = '#9C5E1C'; c.lineWidth = 1.5; c.beginPath();
  c.moveTo(sx - hp, sy - hp); c.lineTo(sx + hp, sy + hp); c.moveTo(sx + hp, sy - hp); c.lineTo(sx - hp, sy + hp); c.stroke();
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) disc(c, sx + dx * hp, sy + dy * hp, sr * 0.12, '#C77A22');
  // baseboard of plain wood
  c.fillStyle = '#E9C99C'; c.fillRect(0, -7, W, 7); c.fillStyle = '#C9A274'; c.fillRect(0, -7, W, 1);
  // the cube wall: one row along the whole floor, a second row and a little tower here and there
  const s = 24;
  let i = 0;
  for (let x = s * 0.5 + 2; x < W + s; x += s + 1.5, i++) {
    const h2 = rnd(i + 3) < 0.34 && x < avail + 40;
    toyCube(c, x, -2, s, CUBES[(i * 2) % 5], SHAPES[i % 6], 1.1);
    if (h2) toyCube(c, x + (rnd(i) - 0.5) * 4, -2 - s - 1, s, CUBES[(i * 2 + 3) % 5], SHAPES[(i + 3) % 6], 1.1);
  }
  if (avail >= 300) {
    // a little tower of three, slightly crooked
    const tx = Math.min(avail - 40, 250);
    toyCube(c, tx, -2 - (s + 1) * 2, s, CUBES[1], 'star', 1.1);
    toyCube(c, tx + 3, -2 - (s + 1) * 3, s * 0.86, CUBES[4], 'heart', 1.1);
  }
}

// Paper clouds swaying on their threads (animated layer)
function animKostky(c, L, t) {
  const { T, avail } = L;
  const spots = [[0.30, 0.42, 1], [0.58, 0.30, 0.8], [0.84, 0.46, 0.92]];
  const span = Math.max(150, Math.min(avail, 460));
  for (let i = 0; i < spots.length; i++) {
    const [fx, fy, k] = spots[i];
    const x0 = 40 + span * fx, top = T, y = T + (-T - 52) * fy + 22;
    const sw = Math.sin(t * 0.9 + i * 1.7) * 3.5, s = 15 * k;
    c.strokeStyle = 'rgba(150,110,90,0.55)'; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(x0, top); c.lineTo(x0 + sw, y - s * 0.6); c.stroke();
    const x = x0 + sw;
    c.beginPath();
    c.arc(x - s * 0.9, y, s * 0.55, 0, TAU); c.arc(x - s * 0.2, y - s * 0.4, s * 0.75, 0, TAU);
    c.arc(x + s * 0.65, y - s * 0.05, s * 0.6, 0, TAU); c.rect(x - s * 0.9, y - s * 0.05, s * 1.55, s * 0.6);
    c.fillStyle = '#FFFFFF'; c.fill();
    // the fold of the paper
    c.fillStyle = 'rgba(190,200,225,0.45)'; c.fillRect(x - s * 0.9, y + s * 0.18, s * 1.55, s * 0.37);
    c.beginPath(); c.moveTo(x - s * 1.4, y + s * 0.55); c.lineTo(x + s * 1.2, y + s * 0.55);
    stitch(c, 'rgba(150,160,190,0.7)', 0.8, [2, 2]);
  }
}

registerRoom('kostky', {
  wall: wallKostky, floor: floorKostky, anim: animKostky,
  fill: ['#FFF0DD', '#FCE2C6'],
  palette: { wall: '#FFEBD6', floor: '#C9A57E', floorDark: '#A5825E', accent: '#E98A63', ink: '#8E4A2E' },
});

// The hiding place: a big toy cube. A tap knocks it aside (it rolls back after a while);
// whoever hid behind it is left standing there in surprise.
const cubeSide = (s) => Math.min(s.w * 0.8, s.h * 0.86);
registerSkin('house', 'cube', (ctx, s, u, occ, t, outfit) => {
  const side = cubeSide(s), k = ease(clamp(s.rollK || 0, 0, 1)), dir = s.rollDir || 1;
  const pal = CUBES[s.pal ?? 0], shape = SHAPES[s.shape ?? 0];
  const x = s.px + dir * side * 1.18 * k, y = s.py;
  const lw = 1.8 * u;
  if (k > 0.02) {
    // where the cube stood: a lighter square pressed into the felt
    ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.5);
    ctx.beginPath(); ctx.ellipse(s.px, s.py - 2 * u, side * 0.55, side * 0.17, 0, 0, TAU);
    ctx.fillStyle = 'rgba(255,245,230,0.35)'; ctx.fill(); stitch(ctx, 'rgba(140,100,70,0.45)', 1.2 * u, [4 * u, 3 * u]);
    ctx.restore();
  }
  shadow(ctx, x + side * 0.08, y + 1 * u, side * 0.62, side * 0.13);
  // ears and eyes over the top: somebody is hiding behind it
  const peek = occ[0];
  if (peek && k < 0.05) {
    const fr = side * 0.42, top = y - side - side * 0.21;
    const rise = 0.42 + Math.sin(t * 2.6 + s.px) * 0.08;
    ctx.save();
    ctx.beginPath(); ctx.rect(x - side, top - side * 2, side * 2, side * 2 + side * 0.12); ctx.clip();
    ctx.translate(x + side * 0.05, top + fr * (0.95 - rise));
    peek.drawPeek(ctx, outfit, fr, t);
    ctx.restore();
  }
  const wob = s.wob > 0 ? Math.sin(s.wob * 30) * 0.05 * Math.min(1, s.wob * 4) : 0;
  const rolling = k > 0 && k < 1;
  ctx.save();
  ctx.translate(x, y - side / 2);
  ctx.rotate(wob + (rolling ? dir * k * Math.PI / 2 : 0));
  ctx.translate(-x, -(y - side / 2));
  toyCube(ctx, x, y, side, pal, shape, lw, { flat: rolling });
  ctx.restore();
});

// The gap in the wall: a low wall of cubes with an arch at both ends (works like a tube)
registerSkin('tube', 'cubewall', (ctx, s, u, inside, outfit) => {
  const r = s.r, len = s.length;
  ctx.save();
  ctx.translate(s.px1, s.py1);
  shadow(ctx, Math.cos(s.angle) * len / 2, Math.sin(s.angle) * len / 2 + r * 0.98, len / 2 + r * 1.1, r * 0.3);
  ctx.rotate(s.angle);
  const n = Math.max(2, Math.round(len / (r * 1.9)) + 1), step = (len + r * 1.9) / n, side = step * 0.97;
  const base = Math.round(s.px1 + s.py1);
  for (let i = 0; i < n; i++) {
    const x = -r * 0.95 + step * (i + 0.5), door = i === 0 || i === n - 1;
    toyCube(ctx, x, r, side, CUBES[(base + i * 2) % 5], SHAPES[(base + i) % 6], 1.8 * u, { door });
  }
  if (inside && inside.length) {
    ctx.save();
    const BIG = 4000, dw = side * 0.62, dh = side * 0.7;
    ctx.beginPath();
    ctx.rect(-BIG, -BIG, BIG, BIG * 2);
    ctx.rect(-dw / 2, r - dh, dw, dh);
    ctx.rect(len, -BIG, BIG, BIG * 2);
    ctx.rect(len - dw / 2, r - dh, dw, dh);
    ctx.clip();
    for (const h of inside) {
      ctx.save();
      ctx.translate(h.tunnelData.along, r - h.radius * 0.68 - 4 * u);
      if (!h.facingRight) ctx.scale(-1, 1);
      h.drawLocal(ctx, outfit, true);
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.restore();
});

// Kýchal: an orange jack-in-the-box. He wobbles (warning ring on the floor), then pops
// out and sneezes confetti; hamsters standing in the ring tumble away. Tap him while he
// wobbles and the sneeze goes away; tap him any other time and he says hello; drag his box.
const JACK_WARN = 1.4;
function jackBox(o) {
  const s = o.s;
  o.bbox = { x: o.px - s * 0.62, y: o.py - s * 1.2, w: s * 1.3, h: s * 1.22 };
  o.sortY = o.py;
}
function drawJack(ctx, j, g, t) {
  const u = g.u, s = j.s, x = j.px, y = j.py, lw = 1.8 * u;
  const warnK = j.state === 'warn' ? clamp(j.t / JACK_WARN, 0, 1) : 0;
  shadow(ctx, x + s * 0.08, y + 1 * u, s * 0.66, s * 0.14);
  ctx.save();
  // the wobble grows towards the sneeze; a little hop at the end
  const wob = warnK > 0 ? Math.sin(j.t * (18 + warnK * 16)) * (0.04 + warnK * 0.1) : j.wob > 0 ? Math.sin(j.wob * 28) * 0.06 : 0;
  const hop = warnK > 0.7 ? Math.abs(Math.sin(j.t * 22)) * 3 * u : 0;
  ctx.translate(x, y - hop); ctx.rotate(wob); ctx.translate(-x, -y);
  // spring and Kýchal (behind the front of the box)
  const out = j.state === 'pop' ? Math.min(1, j.t * 9) : j.state === 'hello' ? Math.min(1, j.t * 9) * 0.75
    : j.state === 'down' ? Math.max(0, 1 - j.t * 3.2) * (j.prevOut || 1) : 0;
  const bounce = j.state === 'pop' || j.state === 'hello' ? Math.sin(j.t * 15) * Math.exp(-j.t * 2.6) * 0.22 : 0;
  const top = y - s * 0.92;
  if (out > 0.02) {
    const ext = s * (0.95 * out + bounce * out);
    ctx.strokeStyle = '#9AA3AE'; ctx.lineWidth = 2.6 * u; ctx.lineJoin = 'round'; ctx.beginPath();
    const n = 6;
    for (let i = 0; i <= n; i++) ctx.lineTo(x + (i % 2 ? 1 : -1) * s * 0.13 * (i > 0 && i < n ? 1 : 0), top - ext * i / n);
    ctx.stroke();
    drawKychal(ctx, x, top - ext - s * 0.3, s * 0.36, u, t, j.state === 'pop' && j.t < 0.5 ? 'sneeze' : j.state === 'hello' ? 'wink' : 'happy');
  }
  // the box: a felt-covered toy cube with a crank
  const pal = { face: '#F08A4B', top: '#F7AE7C', side: '#CC6A30', ink: '#8C4318', felt: '#FFE3C9' };
  toyCube(ctx, x, y, s * 0.92, pal, null, lw);
  // felt triangles around the front
  ctx.fillStyle = '#FFD66B';
  for (let i = 0; i < 4; i++) {
    const bx = x - s * 0.34 + i * s * 0.227;
    ctx.beginPath(); ctx.moveTo(bx - s * 0.08, y - s * 0.1); ctx.lineTo(bx + s * 0.08, y - s * 0.1); ctx.lineTo(bx, y - s * 0.24); ctx.closePath(); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(x, y - s * 0.55, s * 0.17, 0, TAU); paint(ctx, '#3FA7A0', pal.ink, lw * 0.8);
  ctx.beginPath(); ctx.arc(x, y - s * 0.55, s * 0.12, 0, TAU); stitch(ctx, '#E9FFFB', lw * 0.7, [2 * u, 2 * u]);
  // the crank on the right side turns
  const cx = x + s * 0.55, cy = y - s * 0.5, ca = t * (warnK > 0 ? 9 : 1.6);
  ctx.strokeStyle = '#8C6A4A'; ctx.lineWidth = 2.4 * u; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ca) * s * 0.2, cy + Math.sin(ca) * s * 0.2); ctx.stroke();
  disc(ctx, cx + Math.cos(ca) * s * 0.2, cy + Math.sin(ca) * s * 0.2, s * 0.06, '#FFD66B', '#8C6A4A', 1.2 * u);
  disc(ctx, cx, cy, s * 0.05, '#C9A274');
  // the lid: rattling while he wobbles (eyes in the gap), flung open while he is out
  const lidUp = out > 0.02 ? 1 : warnK > 0 ? Math.abs(Math.sin(j.t * 20)) * 0.2 : 0;
  const lt = y - s * 0.92 - s * 0.2;
  ctx.save();
  if (lidUp >= 1) { ctx.translate(x - s * 0.46, lt + s * 0.16); ctx.rotate(-1.9); ctx.translate(-(x - s * 0.46), -(lt + s * 0.16)); }
  else ctx.translate(0, -lidUp * s * 0.5);
  ctx.beginPath(); ctx.moveTo(x - s * 0.48, lt + s * 0.21); ctx.lineTo(x - s * 0.32, lt); ctx.lineTo(x + s * 0.62, lt); ctx.lineTo(x + s * 0.47, lt + s * 0.21); ctx.closePath();
  paint(ctx, '#FFD66B', pal.ink, lw);
  ctx.restore();
  if (warnK > 0 && lidUp > 0.08) {
    for (const d of [-1, 1]) disc(ctx, x + d * s * 0.1, lt + s * 0.12, s * 0.035, '#3A2418');
  }
  ctx.restore();
}

// Kýchal himself: an orange pompom with big eyes, a felt cap and little mitten hands
function drawKychal(ctx, x, y, r, u, t, mood) {
  const lw = 1.6 * u;
  for (const d of [-1, 1]) disc(ctx, x + d * r * 1.05, y + r * 0.55, r * 0.26, '#FFC2A0', '#B85A26', lw * 0.8);
  ctx.beginPath();
  for (let i = 0; i < 14; i++) {
    const a = i * TAU / 14, q = r * (1 + (i % 2 ? 0.08 : 0));
    ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath(); paint(ctx, '#F7913E', '#B85A26', lw);
  disc(ctx, x, y + r * 0.1, r * 0.72, '#FBA45A');
  // cap with a bobble
  ctx.beginPath(); ctx.moveTo(x - r * 0.72, y - r * 0.6); ctx.quadraticCurveTo(x, y - r * 1.55, x + r * 0.72, y - r * 0.6); ctx.closePath();
  paint(ctx, '#3FA7A0', '#22706B', lw);
  disc(ctx, x + r * 0.1, y - r * 1.2, r * 0.2, '#FFE08A', '#C99A3A', lw * 0.8);
  // face
  if (mood === 'sneeze') {
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + d * r * 0.5, y - r * 0.15); ctx.lineTo(x + d * r * 0.22, y - r * 0.05); ctx.lineTo(x + d * r * 0.5, y + r * 0.05); paint(ctx, null, '#3A2418', 2 * u); }
    oval(ctx, x, y + r * 0.42, r * 0.22, r * 0.26, '#7A2E1C');
  } else {
    for (const d of [-1, 1]) {
      if (mood === 'wink' && d > 0) { ctx.beginPath(); ctx.arc(x + d * r * 0.35, y - r * 0.05, r * 0.16, Math.PI * 1.1, Math.PI * 1.9); paint(ctx, null, '#3A2418', 2 * u); continue; }
      oval(ctx, x + d * r * 0.35, y - r * 0.08, r * 0.22, r * 0.27, '#FFFFFF', '#3A2418', lw * 0.7);
      disc(ctx, x + d * r * 0.33, y - r * 0.04, r * 0.12, '#3A2418');
      disc(ctx, x + d * r * 0.3, y - r * 0.1, r * 0.04, '#FFFFFF');
    }
    ctx.beginPath(); ctx.arc(x, y + r * 0.36, r * 0.24, 0.15, Math.PI - 0.15); paint(ctx, null, '#3A2418', 2 * u);
  }
  oval(ctx, x, y + r * 0.2, r * 0.14, r * 0.1, '#F06A7A');
  for (const d of [-1, 1]) oval(ctx, x + d * r * 0.62, y + r * 0.3, r * 0.16, r * 0.1, 'rgba(240,90,110,0.45)');
}

// Lights out: little felt lanterns on wooden stands, lit with a tap
function drawLantern(ctx, l, u, t) {
  const x = l.x, y = l.y, lit = l.k;
  shadow(ctx, x, y + 1 * u, 15 * u, 4.5 * u, 0.22);
  ctx.fillStyle = '#C9A274'; ctx.strokeStyle = '#8C6A4A'; ctx.lineWidth = 1.4 * u;
  rr(ctx, x - 11 * u, y - 8 * u, 22 * u, 8 * u, 2 * u); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - 8 * u); ctx.lineTo(x, y - 30 * u); ctx.lineWidth = 2.4 * u; ctx.stroke();
  const ly = y - 44 * u, r = 13 * u;
  if (lit > 0) {
    const g = ctx.createRadialGradient(x, ly, 2 * u, x, ly, r * 3.2);
    g.addColorStop(0, `rgba(255,214,120,${0.55 * lit})`); g.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, ly, r * 3.2, 0, TAU); ctx.fill();
  }
  const body = lit > 0 ? `rgb(${255},${Math.round(196 + 40 * lit)},${Math.round(120 + 60 * lit)})` : '#E9D9C2';
  oval(ctx, x, ly, r, r * 1.15, body, '#B5895A', 1.6 * u);
  ctx.strokeStyle = 'rgba(181,137,90,0.6)'; ctx.lineWidth = 1 * u;
  for (const k of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.ellipse(x, ly, r * Math.abs(k) + 0.5, r * 1.12, 0, 0, TAU); ctx.stroke(); }
  rr(ctx, x - 7 * u, ly - r * 1.25, 14 * u, 4 * u, 1.5 * u); paint(ctx, '#C9A274', '#8C6A4A', 1.2 * u);
  rr(ctx, x - 7 * u, ly + r * 1.05, 14 * u, 4 * u, 1.5 * u); paint(ctx, '#C9A274', '#8C6A4A', 1.2 * u);
  if (!l.on) {
    // waiting to be lit: a soft blinking sparkle
    const a = 0.5 + Math.sin(t * 4 + x) * 0.4;
    ctx.fillStyle = `rgba(255,236,170,${a})`;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const ang = i * Math.PI / 4, q = i % 2 ? 2.4 * u : 7 * u; ctx.lineTo(x + Math.cos(ang) * q, ly + Math.sin(ang) * q); }
    ctx.closePath(); ctx.fill();
  } else disc(ctx, x, ly + 2 * u, 3.4 * u, '#FFF6C8');
}

// The somersault artist: every few seconds a forward roll, then a dizzy moment (easy to catch)
PERSONALITIES.kotrmelec = (h, dt) => {
  const g = h.g;
  if (h._rollCd === undefined) h._rollCd = 2.5 + Math.random() * 2;
  h._rollCd -= dt;
  if (h._rollCd <= 0 && h.state === 'wander' && h.lift < 2) {
    h._rollCd = 4.5 + Math.random() * 2.5;
    const a = h.area;
    // roll towards the open side of the room
    if (h.x < a.minX + h.radius * 3) h.facingRight = true; else if (h.x > a.maxX - h.radius * 3) h.facingRight = false;
    h._go('tumble', 0.7); h.sqv = 4;
    g.say(h, 'roll'); g.sfx('boing');
    return true;
  }
  return false;
};

// ═════════════════════════ Props placed on the floor ═════════════════════════
export const W3_PROPS = {
  jack(g, cell, { cx, cy, jit, rng }) {
    const u = g.u, s = Math.min(62 * u, cell.w * 0.34, cell.h * 0.48);
    const px = cx + jit(Math.max(0, cell.w / 2 - s - 14 * u)), py = cy + s * 0.55;
    const o = { type: 'jack', px, py, s, R: 112 * u, state: 'idle', t: 0, cd: 2.2 + rng() * 1.4, wob: 0,
      draw(ctx, game, t) { drawJack(ctx, this, game, t); } };
    jackBox(o);
    return o;
  },
};

// ═════════════════════════ Controller ═════════════════════════
export function createWorld3(g) {
  const lv = g.level;
  if (!lv.w3 && !W3_ROOMS.has(lv.room.id)) return null;
  return new World3(g, lv.w3 || {});
}

class World3 {
  constructor(g, cfg) {
    this.g = g; this.cfg = cfg;
    this.darkMul = 1;
    this.lanterns = [];
    this.drag = null;
    this.stats = { sneezes: 0, firstSneeze: null, scattered: 0, rolled: 0, lit: 0, warned: null };
    this._skinCubes();
  }

  // colours and shapes of the cubes (fixed per level), the side they roll to
  _skinCubes() {
    const g = this.g, num = g.level.num || 1;
    let i = 0;
    for (const s of g.structures) {
      if (s.type !== 'house' || s.skin !== 'cube') continue;
      s.pal = (num * 3 + i * 2) % 5; s.shape = (num + i * 4) % 6; i++;
      s.rollDir = s.px < (g.area.minX + g.area.maxX) / 2 ? 1 : -1;
      s.away = false; s.rollK = 0; s.backT = 0;
    }
  }

  start() {
    if (this.cfg.lanterns) this._placeLanterns(this.cfg.lanterns);
  }

  // the structures were laid out anew: Kýchal goes on where he was, the lanterns keep their light
  relayout() {
    const old = this.lanterns, jk = this._jk || [];
    this._skinCubes();
    this.jacks.forEach((j, i) => { const o = jk[i]; if (o) { j.state = o.state; j.t = o.t; j.cd = o.cd; j.prevOut = o.prevOut; } });
    if (old.length) {
      const lit = old.map(l => l.on);
      this._placeLanterns(old.length);
      this.lanterns.forEach((l, i) => { l.on = !!lit[i]; l.k = l.on ? 1 : 0; });
    }
    this.drag = null;
  }

  _placeLanterns(n) {
    const g = this.g, u = g.u, a = g.area, b = a.block;
    const pad = 30 * u;
    const blocked = (x, y) => (x > b.x0 - pad && y < b.y1 + pad) ||
      g.structures.some(s => { const q = s.bbox; return x > q.x - pad && x < q.x + q.w + pad && y > q.y - pad * 0.5 && y < q.y + q.h + pad * 1.6; });
    const cands = [];
    for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) {
      const x = a.minX + 16 * u + (i + 0.5) * (a.maxX - a.minX - 32 * u) / 9;
      const y = a.minY + 60 * u + (j + 0.5) * (a.maxY - a.minY - 64 * u) / 7;
      if (!blocked(x, y)) cands.push({ x, y });
    }
    const out = [];
    while (out.length < n && cands.length) {
      let best = 0, bd = -1;
      cands.forEach((p, i) => {
        const d = out.length ? Math.min(...out.map(q => Math.hypot(q.x - p.x, (q.y - p.y) * 1.4))) : Math.hypot(p.x - (a.minX + a.maxX) / 2, p.y - a.maxY) + Math.random() * 40 * u;
        if (d > bd) { bd = d; best = i; }
      });
      out.push(cands.splice(best, 1)[0]);
    }
    while (out.length < n) out.push({ x: a.minX + 40 * u + out.length * 60 * u, y: a.maxY - 10 * u });
    this.lanterns = out.map(p => ({ x: p.x, y: p.y, on: false, k: 0 }));
  }

  get jacks() { return this.g.structures.filter(s => s.type === 'jack'); }
  get cubes() { return this.g.structures.filter(s => s.type === 'house' && s.skin === 'cube'); }

  update(dt, frozen) {
    const g = this.g;
    this._jk = this.jacks;
    if (!frozen) for (const j of this._jk) this._updateJack(j, dt);
    for (const s of this.cubes) {
      const want = s.away ? 1 : 0;
      s.rollK = clamp((s.rollK || 0) + (want ? 1 : -1) * dt / 0.45, 0, 1);
      if (s.away && !frozen) {
        s.backT -= dt;
        // it rolls back when nobody stands right where it wants to be
        if (s.backT <= 0 && !g.hamsters.some(h => h.isVisible() && h.state !== 'home' && Math.abs(h.x - s.px) < s.w * 0.6 && Math.abs(h.y - s.py) < s.h * 0.5)) {
          s.away = false; g.sfx('bonk');
        }
      }
    }
    for (const l of this.lanterns) l.k = clamp(l.k + (l.on ? dt * 3 : -dt * 3), 0, 1);
    if (this.lanterns.length) {
      const all = this.lanterns.every(l => l.on);
      this.darkMul += ((all ? 0.45 : 1) - this.darkMul) * Math.min(1, dt * 2.5);
    }
  }

  _updateJack(j, dt) {
    const g = this.g;
    j.t += dt;
    if (j.wob > 0) j.wob -= dt;
    if (j.state === 'idle') {
      j.cd -= dt;
      if (j.cd <= 0) {
        j.state = 'warn'; j.t = 0; g.sfx('jackWarn');
        if (this.stats.warned === null) this.stats.warned = g.levelTime;
        g.sayAt(j.px, j.py - j.s * 1.35, pick(LINES.kychalWarn));
      }
    } else if (j.state === 'warn') {
      if (j.t >= JACK_WARN) this._sneeze(j);
    } else if (j.state === 'pop' || j.state === 'hello') {
      if (j.t > (j.state === 'pop' ? 1.7 : 1.1)) { j.prevOut = j.state === 'hello' ? 0.75 : 1; j.state = 'down'; j.t = 0; }
    } else if (j.state === 'down') {
      if (j.t > 0.35) { j.state = 'idle'; j.t = 0; j.cd = 5.5 + Math.random() * 3; g.sfx('lid'); }
    }
  }

  _sneeze(j) {
    const g = this.g, u = g.u;
    j.state = 'pop'; j.t = 0;
    this.stats.sneezes++;
    if (this.stats.firstSneeze === null) this.stats.firstSneeze = g.levelTime;
    g.sfx('jackSneeze'); g.fx.confetti(j.px, j.py - j.s * 1.7, 34, u); g.fx.shake(3 * u, 0.2);
    g.sayAt(j.px, j.py - j.s * 2.3, pick(LINES.kychalSneeze));
    const cx = j.px, cy = j.py - j.s * 0.2, R = j.R;
    let said = false;
    for (const h of g.hamsters) {
      if (h === g.grabbedHamster || !(h.free || h.state === 'sleep' || h.state === 'eat' || h.state === 'pant' || h.state === 'dizzy')) continue;
      const dx = h.x - cx, dy = h.y - cy;
      if ((dx / R) ** 2 + (dy / (R * 0.62)) ** 2 > 1) continue;
      const d = Math.hypot(dx, dy) || 1, far = (120 + Math.random() * 30) * u;
      h.food = null;
      h.launch(h.x + dx / d * far, h.y + dy / d * far * 0.7, { T: 0.5, H: 40, next: 'dizzy', nextT: 0.9, spin: dx > 0 ? 1 : -1 });
      if (!said) { g.say(h, 'kychal', true); said = true; }
      this.stats.scattered++;
      g.discover('m_kychal');
    }
  }

  // ── input ──
  pointerDown(x, y) {
    const g = this.g, u = g.u;
    // lanterns
    for (const l of this.lanterns) {
      if (!l.on && Math.hypot(x - l.x, y - (l.y - 34 * u)) < 36 * u) {
        l.on = true; this.stats.lit++;
        g.sfx('lantern'); g.fx.sparkle(l.x, l.y - 44 * u, 10, u, '#FFE27A');
        const near = g.hamsters.find(h => h.free && Math.hypot(h.x - l.x, h.y - l.y) < 160 * u);
        if (near) g.say(near, 'lantern', true);
        if (this.lanterns.every(q => q.on)) { g.fx.text(g.W / 2, g.floorY + 60 * u, W3_TEXT.allLit, { col: '#B5741A', size: 22 * u, life: 1.8, icon: 'sun' }); g.sfx('fanfare'); }
        return true;
      }
    }
    // Kýchal's box: tap or drag
    for (const j of this.jacks) {
      const q = j.bbox, p = 10 * u;
      if (x > q.x - p && x < q.x + q.w + p && y > q.y - p - (j.state === 'pop' || j.state === 'hello' ? j.s * 1.2 : 0) && y < q.y + q.h + p) {
        this.drag = { j, x0: x, y0: y, ox: j.px - x, oy: j.py - y, moved: false };
        return 'drag';
      }
    }
    // a toy cube: knock it away
    for (const s of this.cubes) {
      const q = s.bbox;
      if (s.away || !(x > q.x - 6 * u && x < q.x + q.w + 6 * u && y > q.y - 10 * u && y < q.y + q.h + 6 * u)) continue;
      this._knock(s);
      return true;
    }
    return false;
  }

  _knock(s) {
    const g = this.g, u = g.u;
    s.away = true; s.backT = 5.5; s.wob = 0.3; this.stats.rolled++;
    g.sfx('cubeRoll'); g.fx.dust(s.px + s.rollDir * s.w * 0.3, s.py, 6, u);
    let n = 0;
    for (const h of g.hamsters) {
      if (h.state !== 'hiding' || h.inHouse !== s) continue;
      h.inHouse = null; h.peekTimer = 0;
      const p = h._fit(s.px - s.rollDir * n * h.radius * 1.4, s.py + h.radius * 0.4);
      h.x = p.x; h.y = p.y; h.escapedCooldown = 3; h.facingRight = s.rollDir < 0;
      h._idle(1.6, 'stand');
      g.say(h, 'cubeFound', n === 0);
      n++;
    }
  }

  pointerMove(x, y) {
    const d = this.drag;
    if (!d) return;
    const g = this.g, u = g.u, j = d.j;
    if (!d.moved && Math.hypot(x - d.x0, y - d.y0) > 12 * u) d.moved = true;
    if (!d.moved) return;
    const a = g.area, b = a.block;
    let px = clamp(x + d.ox, a.minX + j.s * 0.4, a.maxX - j.s * 0.4), py = clamp(y + d.oy, a.minY + j.s * 1.1, a.maxY + g.hamR * 0.5);
    if (px > b.x0 - j.s * 0.6 && py < b.y1 + j.s * 0.2) py = b.y1 + j.s * 0.2;
    j.px = px; j.py = py; jackBox(j);
  }

  pointerUp() {
    const d = this.drag;
    if (!d) return;
    this.drag = null;
    const g = this.g, u = g.u, j = d.j;
    if (d.moved) { g.fx.dust(j.px, j.py, 5, u); g.sfx('land'); if (Math.random() < 0.6) g.sayAt(j.px, j.py - j.s * 1.3, pick(LINES.kychalMove)); return; }
    j.wob = 0.4;
    if (j.state === 'warn') {
      j.state = 'idle'; j.t = 0; j.cd = 5 + Math.random() * 2;
      g.sfx('magic'); g.fx.sparkle(j.px, j.py - j.s, 8, u);
      g.sayAt(j.px, j.py - j.s * 1.35, pick(LINES.kychalStop));
    } else if (j.state === 'idle') {
      j.state = 'hello'; j.t = 0; j.cd = Math.max(j.cd, 2.5);
      g.sfx('toy'); g.sayAt(j.px, j.py - j.s * 2.1, pick(LINES.kychalHello));
    } else g.sfx('bonk');
  }

  onGrab() {}
  onArrive() {}

  // ── drawing ──
  drawFloor(ctx, t) {
    const g = this.g, u = g.u;
    for (const j of this.jacks) {
      if (j.state !== 'warn') continue;
      const k = clamp(j.t / JACK_WARN, 0, 1), cx = j.px, cy = j.py - j.s * 0.2;
      ctx.save();
      ctx.beginPath(); ctx.ellipse(cx, cy, j.R, j.R * 0.62, 0, 0, TAU);
      ctx.fillStyle = `rgba(255,140,60,${0.10 + 0.12 * k})`; ctx.fill();
      ctx.setLineDash([9 * u, 6 * u]); ctx.lineDashOffset = -t * 30 * u;
      ctx.strokeStyle = `rgba(230,100,30,${0.55 + 0.4 * Math.abs(Math.sin(t * 8))})`; ctx.lineWidth = 3 * u; ctx.stroke();
      ctx.restore();
    }
  }

  items(items, ctx, t) {
    const u = this.g.u;
    for (const l of this.lanterns) items.push({ y: l.y, draw: () => drawLantern(ctx, l, u, t) });
  }

  lightHoles(holes) {
    const u = this.g.u;
    for (const l of this.lanterns) {
      if (l.k > 0) holes.push({ x: l.x, y: l.y - 30 * u, rx: 130 * u * l.k, ry: 104 * u * l.k, k: 0.95 * l.k });
      else holes.push({ x: l.x, y: l.y - 40 * u, rx: 24 * u, ry: 26 * u, k: 0.45 });
    }
    for (const j of this.jacks) if (j.state === 'warn') holes.push({ x: j.px, y: j.py - j.s * 0.2, rx: j.R, ry: j.R * 0.62, k: 0.5, flat: 0.7 });
  }

  drawOver(ctx, t) {
    const g = this.g, u = g.u;
    for (const j of this.jacks) {
      if (j.state !== 'warn') continue;
      // the warning badge above the box
      const x = j.px, y = j.py - j.s * 1.55 - Math.abs(Math.sin(t * 7)) * 4 * u, r = 13 * u;
      disc(ctx, x, y, r, '#FF8A3D', '#FFFFFF', 2.4 * u);
      ctx.fillStyle = '#FFFFFF';
      rr(ctx, x - 2.2 * u, y - 8 * u, 4.4 * u, 10 * u, 2 * u); ctx.fill();
      disc(ctx, x, y + 6 * u, 2.4 * u, '#FFFFFF');
    }
  }

  state() {
    const g = this.g;
    return {
      jacks: this.jacks.map(j => ({ state: j.state, x: j.px, y: j.py, R: j.R })),
      cubes: this.cubes.map(s => ({ away: !!s.away, x: s.px, y: s.py })),
      lanterns: this.lanterns.map(l => ({ x: l.x, y: l.y - 34 * g.u, on: l.on })),
      darkMul: this.darkMul,
      stats: { ...this.stats },
    };
  }
}

// ═════════════════════════ Sounds ═════════════════════════
addSfx('jackWarn', (ac, tone) => { for (let i = 0; i < 5; i++) tone({ f0: 520 + i * 90, dur: 0.07, vol: 0.07, type: 'triangle', at: i * 0.22 }); });
addSfx('jackSneeze', (ac, tone, noise) => { tone({ f0: 420, f1: 980, dur: 0.22, vol: 0.12 }); noise({ dur: 0.3, vol: 0.24, freq: 2800, at: 0.22 }); tone({ f0: 1300, f1: 700, dur: 0.25, vol: 0.08, type: 'triangle', at: 0.3 }); });
addSfx('lantern', (ac, tone) => { tone({ f0: 880, dur: 0.18, vol: 0.1, type: 'triangle' }); tone({ f0: 1318.5, dur: 0.3, vol: 0.09, type: 'triangle', at: 0.09 }); });
addSfx('cubeRoll', (ac, tone, noise) => { for (let i = 0; i < 3; i++) { tone({ f0: 260 - i * 30, f1: 160, dur: 0.07, vol: 0.12, type: 'triangle', at: i * 0.12 }); noise({ dur: 0.05, vol: 0.08, freq: 700, at: i * 0.12 }); } });

// ═════════════════════════ Album ═════════════════════════
// Looks of the new cards (see drawCardArt in main.js); extra(ctx, w, h, layer) draws
// around the hamster: layer 'under' before it, 'over' after it.
export const ALBUM_LOOK3 = {
  t_kotrmelec: { eyes: 'dizzy', mouth: 'grin', extra(c, w, h, layer) {
    if (layer !== 'over') return;
    c.strokeStyle = '#E98A63'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.arc(w / 2, h * 0.5, 40, -2.6, -0.6); c.stroke();
    c.beginPath(); c.moveTo(w / 2 + 40 * Math.cos(-0.6) - 7, h * 0.5 + 40 * Math.sin(-0.6) - 3); c.lineTo(w / 2 + 40 * Math.cos(-0.6), h * 0.5 + 40 * Math.sin(-0.6)); c.lineTo(w / 2 + 40 * Math.cos(-0.6) - 1, h * 0.5 + 40 * Math.sin(-0.6) - 8); c.stroke();
  } },
  m_kychal: { eyes: 'squint', mouth: 'o', extra(c, w, h, layer) {
    if (layer !== 'over') return;
    const cols = ['#FF8A3D', '#3FA7A0', '#FFD66B', '#D889AE', '#7DAFD8'];
    for (let i = 0; i < 16; i++) {
      c.save(); c.translate(10 + rnd(i) * (w - 20), 6 + rnd(i + 30) * h * 0.5); c.rotate(rnd(i + 60) * 3);
      c.fillStyle = cols[i % 5]; c.fillRect(-3, -1.5, 6, 3); c.restore();
    }
  } },
};
