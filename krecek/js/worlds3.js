// Worlds 11+ — Kostičkový svět (61–66), Pódium (67–72), Pláž (73–78).
// Their rooms, hiding places, creatures and events live here; the game calls in
// through a few hooks (createWorld3, W3_PROPS, registered skins and rooms).
// Levels 1–60 and the secret levels never get a controller, so they stay as they were.
import { registerRoom } from './rooms.js';
import { registerSkin, FONT, homeBounds } from './render.js';
import { PERSONALITIES, drawHamsterFront } from './hamster.js';
import { addSfx } from './audio.js';
import { LINES } from './texts.js';
import { W3_TEXT } from './texts3.js';
import { bubbleRect, hamsterRect } from './scene.js';
import { drawIcon } from './icons.js';
import { stamp } from './material.js';
import { HUD_H } from './game.js';   // (a live binding, read only while drawing)

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const ease = (k) => k * k * (3 - 2 * k);

const W3_ROOMS = new Set(['kostky', 'podium', 'plaz']);
// hamsters not standing on the floor (the crab's zone leaves them be)
const OFF_FLOOR = new Set(['home', 'hiding', 'in_tube', 'in_wheel', 'riding', 'carried', 'fly', 'burrow', 'dig']);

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
    const rise = (s.peekUp ? 0.86 : 0.42) + Math.sin(t * 2.6 + s.px) * 0.08;   // lights out: up to the eyes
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
const JACK_GAP = 0.25;   // "Hep… hep…" fades out, then "Hepčí!" pops up
const BIG_LIFE = 1.2;   // how long "Velký úder!" stays up
// the top of the wall under the HUD (where the banner may start)
const HUD_TOP = (g) => { const r = g._bannerRegion(); return r.cy - r.maxH / 2; };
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
  if (h._rollCd === undefined) h._rollCd = 1.5 + Math.random() * 1.5;
  h._rollCd -= dt;
  if (h._rollCd <= 0 && (h.state === 'wander' || h.state === 'sniff' || h.state === 'run') && h.lift < 2) {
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

// ═════════════════════════ World 12: Pódium ═════════════════════════

// Stage boards: dusky blue planks (warm coats and white bellies stand out on them)
function floorPodium(c, w, h, floorY, u) {
  c.fillStyle = vgrad(c, floorY, h, '#55578F', '#46487D'); c.fillRect(0, floorY, w, h - floorY);
  c.strokeStyle = 'rgba(25,22,60,0.35)'; c.lineWidth = 1.5; c.beginPath();
  let y = floorY, ph = 22 * u, i = 0;
  while (y < h) {
    const y2 = y + ph, pw = ph * 5;
    c.moveTo(0, y2); c.lineTo(w, y2);
    for (let x = -rnd(i + 20) * pw; x < w; x += pw) if (x > 0) { c.moveTo(x, y); c.lineTo(x, y2); }
    y = y2; ph *= 1.12; i++;
  }
  c.stroke();
  // a soft sheen on every board
  c.strokeStyle = 'rgba(255,255,255,0.06)'; c.lineWidth = 3 * u; c.beginPath();
  y = floorY; ph = 22 * u;
  while (y < h) { c.moveTo(0, y + 3 * u); c.lineTo(w, y + 3 * u); y += ph; ph *= 1.12; }
  c.stroke();
  // the front edge of the stage glows a little
  const g = c.createLinearGradient(0, floorY, 0, floorY + 30 * u);
  g.addColorStop(0, 'rgba(20,15,50,0.45)'); g.addColorStop(1, 'rgba(20,15,50,0)');
  c.fillStyle = g; c.fillRect(0, floorY, w, 30 * u);
}

function speakerBox(c, x, y, bw, bh, lw, pulse = 0) {
  rr(c, x - bw / 2, y - bh, bw, bh, bw * 0.08); paint(c, '#2C2640', '#15111F', lw);
  rr(c, x - bw / 2 + bw * 0.06, y - bh + bw * 0.06, bw * 0.88, bh - bw * 0.12, bw * 0.05); paint(c, '#383150');
  const wr = Math.min(bw * 0.34, bh * 0.24) * (1 + pulse * 0.07), wy = y - bh * 0.32;
  disc(c, x, wy, wr, '#1B1727', '#5D5480', lw);
  disc(c, x, wy, wr * 0.62, '#2A2440', '#4A4268', lw * 0.8);
  disc(c, x, wy, wr * 0.24, '#7A6FA6');
  const tr = wr * 0.42, ty = y - bh * 0.74;
  disc(c, x, ty, tr, '#1B1727', '#5D5480', lw);
  disc(c, x, ty, tr * 0.4, '#9D93C9');
  if (pulse > 0) { c.beginPath(); c.arc(x, wy, wr * (1.15 + pulse * 0.25), 0, TAU); paint(c, null, `rgba(140,230,255,${0.5 * pulse})`, lw * 1.2); }
}

// The backdrop: a dark curtain wall, a light truss with lamps and speaker stacks on both sides
function wallPodium(c, L) {
  const { W, T, avail } = L;
  // soft folds of the backdrop
  for (let x = 0, i = 0; x < W; x += 18, i++) {
    c.fillStyle = i % 2 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.10)';
    c.fillRect(x, T, 9, -T);
  }
  // little stars of light on the backdrop
  c.fillStyle = 'rgba(255,240,200,0.55)'; c.beginPath();
  for (let i = 0; i < 40; i++) { const x = rnd(i + 5) * W, y = T + 22 + rnd(i + 9) * (-T - 60), r = 0.6 + rnd(i) * 1.1; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); }
  c.fill();
  // the truss
  const ty = T + 8;
  c.strokeStyle = '#B8BCCF'; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(0, ty); c.lineTo(W, ty); c.moveTo(0, ty + 9); c.lineTo(W, ty + 9);
  for (let x = 0; x < W; x += 12) { c.moveTo(x, ty); c.lineTo(x + 6, ty + 9); c.lineTo(x + 12, ty); }
  c.stroke();
  // lamps on the truss
  const lampCols = ['#FF6FAE', '#5FD8EA', '#FFD34D', '#9D7BFF'];
  for (let x = 30, i = 0; x < Math.min(W, avail + 60); x += 58, i++) {
    rr(c, x - 6, ty + 9, 12, 11, 3); paint(c, '#4A4560', '#22202E', 1);
    disc(c, x, ty + 21, 4, lampCols[i % 4]);
  }
  // speaker stacks
  const sx = 16;
  speakerBox(c, sx + 6, 0, 30, 34, 1.2);
  speakerBox(c, sx + 6, -35, 26, 26, 1.2);
  if (avail > 230) { speakerBox(c, avail - 4, 0, 30, 34, 1.2); speakerBox(c, avail - 4, -35, 26, 26, 1.2); }
  // the front edge of the stage
  c.fillStyle = '#2B2550'; c.fillRect(0, -6, W, 6);
  c.fillStyle = '#FFD34D';
  for (let x = 8; x < W; x += 16) { c.beginPath(); c.arc(x, -3, 1.4, 0, TAU); c.fill(); }
}

// Coloured beams sweeping across the stage (animated layer)
function animPodium(c, L, t) {
  const { W, T, avail } = L;
  const cols = ['255,111,174', '95,216,234', '255,211,77', '157,123,255'];
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let x = 30, i = 0; x < Math.min(W, avail + 60); x += 58, i++) {
    const a = Math.sin(t * 0.8 + i * 1.3) * 0.5, len = -T, y0 = T + 21;
    const g = c.createLinearGradient(x, y0, x, 0);
    g.addColorStop(0, `rgba(${cols[i % 4]},0.30)`); g.addColorStop(1, `rgba(${cols[i % 4]},0)`);
    c.fillStyle = g; c.beginPath();
    c.moveTo(x - 3, y0); c.lineTo(x + 3, y0);
    c.lineTo(x + Math.sin(a) * len + 18, 0); c.lineTo(x + Math.sin(a) * len - 18, 0); c.closePath(); c.fill();
  }
  c.restore();
}

registerRoom('podium', {
  wall: wallPodium, floor: floorPodium, anim: animPodium,
  fill: ['#211A3C', '#342859'],
  palette: { wall: '#2A2148', floor: '#4E5086', floorDark: '#3A3C6A', accent: '#FF6FAE', ink: '#1C1636' },
});

// The hiding place: a loudspeaker. The hamster pops up over its top; the big beat shakes him out.
registerSkin('house', 'speaker', (ctx, s, u, occ, t, outfit) => {
  const { px, py, w, h } = s;
  const bw = w * 0.72, bh = h * 0.92, lw = 1.8 * u;
  const peeking = occ.filter(o => o.peekTimer > 0)[0];
  const rise = peeking ? Math.min(1, (2.2 - peeking.peekTimer) * 5, peeking.peekTimer * 5) : 0;
  const wob = s.wob > 0 ? Math.sin(s.wob * 30) * 0.05 * Math.min(1, s.wob * 4) : 0;
  const top = py - bh, fr = bw * 0.36;
  shadow(ctx, px, py + 2 * u, bw * 0.62, 8 * u, 0.3);
  ctx.save();
  ctx.translate(px, py); ctx.rotate(wob); ctx.translate(-px, -py);
  if (peeking) {
    ctx.save();
    ctx.beginPath(); ctx.rect(px - w, top - h * 3, w * 2, h * 3 + 3 * u); ctx.clip();
    ctx.translate(px, top + fr * 0.55 - rise * fr * 1.25);
    peeking.drawPeek(ctx, outfit, fr, t);
    ctx.restore();
  } else if (occ.length && (t + occ[0].id) % 2.6 > 0.15) {
    ctx.fillStyle = '#FFF3C4';
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(px + d * bw * 0.12, top - 2 * u - Math.abs(Math.sin(t * 5 + px)) * 1.5 * u, 2.4 * u, 0, TAU); ctx.fill(); }
  }
  speakerBox(ctx, px, py, bw, bh, lw, s.pulse || 0);
  ctx.restore();
});

// The audience at the front edge of the stage: hamster silhouettes waving light sticks
const CROWD_H = 46;
function drawCrowd(ctx, g, t, beat, cheer) {
  const u = g.u, W = g.W, H = g.H, n = Math.ceil(W / (34 * u)) + 1;
  const cols = ['#FF6FAE', '#5FD8EA', '#FFD34D', '#9D7BFF', '#7CF2B0'];
  const bp = beat ? beat.pulse : 0;
  for (let i = 0; i < n; i++) {
    const x = (i + (i % 2 ? 0.3 : 0)) * 34 * u - 6 * u, jump = (cheer > 0 ? Math.abs(Math.sin(t * 12 + i)) * 7 * cheer : 0) + bp * (i % 3 === 0 ? 3 : 1.5);
    const hy = H - 12 * u - (i % 2) * 5 * u - jump * u, r = 15 * u;
    // light stick
    const a = Math.sin(t * 3 + i * 0.9) * 0.5 + (cheer > 0 ? Math.sin(t * 14 + i) * 0.4 : 0), sx = x + (i % 2 ? 1 : -1) * r * 0.9, sy = hy - r * 0.4;
    const ex = sx + Math.sin(a) * 26 * u, ey = sy - Math.cos(a) * 26 * u;
    ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = cols[i % 5]; ctx.globalAlpha = 0.35; ctx.lineWidth = 10 * u;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.globalAlpha = 1; ctx.lineWidth = 4.5 * u;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.6 * u;
    ctx.beginPath(); ctx.moveTo(sx + (ex - sx) * 0.3, sy + (ey - sy) * 0.3); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.restore();
    // head and ears
    disc(ctx, x - r * 0.62, hy - r * 0.78, r * 0.36, '#2A2144');
    disc(ctx, x + r * 0.62, hy - r * 0.78, r * 0.36, '#2A2144');
    oval(ctx, x, hy, r * 1.08, r, '#2A2144');
    ctx.beginPath(); ctx.ellipse(x, hy, r * 1.08, r, 0, Math.PI * 1.1, Math.PI * 1.9); paint(ctx, null, 'rgba(255,190,230,0.35)', 1.6 * u);
    oval(ctx, x, hy + r * 1.1, r * 1.3, r * 0.8, '#2A2144');
  }
}

// Star hamsters of the concert stand on little risers until it is their turn
function drawRiser(ctx, x, y, u, n, next) {
  const r = 30 * u, hgt = 20 * u;
  shadow(ctx, x, y + 2 * u, r * 1.1, r * 0.3, 0.35);
  ctx.beginPath(); ctx.moveTo(x - r, y - hgt); ctx.lineTo(x - r, y); ctx.ellipse(x, y, r, r * 0.32, 0, Math.PI, 0, true); ctx.lineTo(x + r, y - hgt); ctx.closePath();
  paint(ctx, vgrad(ctx, y - hgt, y + r * 0.32, '#8A63D2', '#5B3FA0'), '#2E1E5C', 1.6 * u);
  oval(ctx, x, y - hgt, r, r * 0.32, '#B28CF2', '#2E1E5C', 1.6 * u);
  starBadge(ctx, x, y - hgt * 0.35, 8.5 * u, n, u, next);
}
function starBadge(ctx, x, y, r, n, u, glow) {
  ctx.save();
  if (glow) { ctx.shadowColor = 'rgba(255,220,90,0.9)'; ctx.shadowBlur = 10 * u; }
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.55 : r * 1.15; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  ctx.closePath(); paint(ctx, '#FFD34D', '#B07A12', 1.4 * u);
  ctx.restore();
  ctx.fillStyle = '#6A3E08'; ctx.font = `900 ${Math.round(r * 1.05)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(n), x, y + r * 0.08);
}

// A star waiting on a riser: standing up, smiling at the audience (a tap makes it bounce)
function drawStanding(ctx, h, outfit, t) {
  const r = h.radius, fr = r * 0.86;
  const hop = Math.max(0, Math.sin(t * 5 + h.id)) ** 4 * r * 0.1 + Math.max(0, -h.sq) * r * 0.5;
  ctx.save();
  ctx.translate(h.x, h.y + r * 0.68 - hop);
  oval(ctx, 0, hop + 1, r * 0.55, r * 0.14, 'rgba(20,10,40,0.3)');
  ctx.translate(0, -fr);
  drawHamsterFront(ctx, h.variant, fr, h.t, { ...h._opts(outfit), shadow: false, seed: false, pose: 'stand', k: 0.5, eyes: 'happy', mouth: 'grin' });
  ctx.restore();
}

// The dancer: hops on every beat and stops to groove on every fourth one
PERSONALITIES.tanecnik = (h, dt) => {
  const w = h.g.w3, b = w && w.beat;
  if (!b || h._beatN === b.n) return false;
  h._beatN = b.n;
  if (h.state !== 'wander' && h.state !== 'run') return false;
  h.sqv = -5;
  if (b.n % 4 === 2) {
    h._idle(1.1, 'stand'); h._groove = b.n;
    h.g.say(h, 'groove');
    h.g.fx.sparkle(h.x, h.y - h.radius * 1.4, 4, h.g.u, '#FF8FC4');
    return true;
  }
  return false;
};

// ═════════════════════════ World 13: Pláž ═════════════════════════

// Warm sand with ripple marks, a few shells and pebbles, a striped towel
function floorPlaz(c, w, h, floorY, u) {
  const fh = h - floorY;
  c.fillStyle = vgrad(c, floorY, h, '#D3B184', '#C7A273'); c.fillRect(0, floorY, w, fh);
  // ripple marks
  c.strokeStyle = 'rgba(255,240,210,0.30)'; c.lineWidth = 1.6 * u; c.lineCap = 'round'; c.beginPath();
  for (let i = 0; i < Math.min(90, Math.floor(w * fh / 5200)); i++) {
    const x = rnd(i * 3 + 1) * w, y = floorY + 20 * u + rnd(i * 3 + 2) * (fh - 24 * u), s = (9 + rnd(i) * 9) * u;
    c.moveTo(x - s, y); c.quadraticCurveTo(x, y - s * 0.35, x + s, y);
  }
  c.stroke();
  // sand grains
  c.fillStyle = 'rgba(140,100,60,0.22)'; c.beginPath();
  for (let i = 0; i < Math.min(260, Math.floor(w * fh / 1600)); i++) {
    const x = rnd(i * 7 + 400) * w, y = floorY + rnd(i * 7 + 401) * fh, r = (0.7 + rnd(i + 3) * 0.9) * u;
    c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU);
  }
  c.fill();
  // a beach towel lying flat
  if (fh > 260 * u) {
    const tx = w * 0.08, ty = floorY + fh * 0.84, tw = Math.min(150 * u, w * 0.32), th = 34 * u;
    c.save(); c.beginPath(); c.moveTo(tx + 8 * u, ty); c.lineTo(tx + tw + 8 * u, ty); c.lineTo(tx + tw, ty + th); c.lineTo(tx, ty + th); c.closePath(); c.clip();
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#FFF4E2' : '#5FC4C8'; c.fillRect(tx + i * tw / 8, ty, tw / 8 + 1, th); }
    c.restore();
  }
  // shells and a starfish
  for (let i = 0; i < 7; i++) {
    const x = (0.1 + 0.8 * rnd(i + 900)) * w, y = floorY + (0.25 + 0.7 * rnd(i + 950)) * fh, s = (4 + rnd(i + 990) * 3) * u;
    if (i % 3 === 0) {
      c.beginPath();
      for (let q = 0; q < 10; q++) { const a = -Math.PI / 2 + q * Math.PI / 5, r = q % 2 ? s * 0.45 : s * 1.2; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7); }
      c.closePath(); paint(c, '#F29A6E', 'rgba(170,80,40,0.5)', 1 * u);
    } else {
      c.beginPath(); c.moveTo(x - s, y + s * 0.4); c.quadraticCurveTo(x, y - s * 1.1, x + s, y + s * 0.4); c.closePath();
      paint(c, i % 2 ? '#FBE6EA' : '#F5E9D2', 'rgba(150,110,90,0.6)', 1 * u);
      c.strokeStyle = 'rgba(150,110,90,0.5)'; c.beginPath(); c.moveTo(x, y + s * 0.4); c.lineTo(x, y - s * 0.55); c.moveTo(x - s * 0.5, y + s * 0.35); c.lineTo(x - s * 0.25, y - s * 0.35); c.moveTo(x + s * 0.5, y + s * 0.35); c.lineTo(x + s * 0.25, y - s * 0.35); c.stroke();
    }
  }
}

function parasol(c, x, s, a, b) {
  c.strokeStyle = '#8C6A4A'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + s * 0.12, -s * 1.15); c.stroke();
  const cx = x + s * 0.12, cy = -s * 1.15;
  for (let i = 0; i < 6; i++) {
    const a0 = Math.PI + i * Math.PI / 6, a1 = a0 + Math.PI / 6;
    c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a0) * s, cy + Math.sin(a0) * s * 0.5); c.lineTo(cx + Math.cos(a1) * s, cy + Math.sin(a1) * s * 0.5); c.closePath();
    c.fillStyle = i % 2 ? a : b; c.fill();
  }
  c.beginPath(); c.ellipse(cx, cy, s, s * 0.5, 0, Math.PI, TAU); paint(c, null, 'rgba(90,60,40,0.4)', 0.8);
  disc(c, cx, cy - s * 0.5, 1.6, '#8C6A4A');
}

// The wall: sky, a bright sun, the sea up to the horizon, parasols along the shore
function wallPlaz(c, L) {
  const { W, T, avail } = L;
  const sea = T * 0.42;
  // sun with soft rays
  const sx = 34, sy = T + 26, sr = Math.min(15, -T * 0.12);
  c.fillStyle = 'rgba(255,214,90,0.5)';
  for (let i = 0; i < 10; i++) {
    const a = i * TAU / 10;
    c.beginPath(); c.moveTo(sx + Math.cos(a - 0.12) * sr * 1.25, sy + Math.sin(a - 0.12) * sr * 1.25); c.lineTo(sx + Math.cos(a) * sr * 1.9, sy + Math.sin(a) * sr * 1.9); c.lineTo(sx + Math.cos(a + 0.12) * sr * 1.25, sy + Math.sin(a + 0.12) * sr * 1.25); c.closePath(); c.fill();
  }
  disc(c, sx, sy, sr, '#FFD34D', '#F2B233', 1.2);
  // fluffy clouds
  for (const [fx, fy, s] of [[0.32, 0.2, 9], [0.62, 0.12, 7], [0.86, 0.26, 8]]) {
    const x = 40 + Math.max(150, avail) * fx, y = T + (-T) * fy + 6;
    c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath();
    c.arc(x - s, y, s * 0.7, 0, TAU); c.arc(x, y - s * 0.4, s, 0, TAU); c.arc(x + s, y, s * 0.75, 0, TAU); c.fill();
  }
  // the sea
  c.fillStyle = vgrad(c, sea, 0, '#3EA9C7', '#7FD6D6'); c.fillRect(0, sea, W, -sea);
  c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(0, sea, W, 1.2);
  c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 1; c.beginPath();
  for (let i = 0; i < 26; i++) { const x = rnd(i + 70) * W, y = sea + 4 + rnd(i + 80) * (-sea - 14), s = 3 + rnd(i) * 4; c.moveTo(x - s, y); c.quadraticCurveTo(x, y - 2, x + s, y); }
  c.stroke();
  // a little sailing boat far away
  const bx = Math.min(avail * 0.55, 200), by = sea + 6;
  c.beginPath(); c.moveTo(bx - 9, by); c.lineTo(bx + 9, by); c.lineTo(bx + 6, by + 4); c.lineTo(bx - 6, by + 4); c.closePath(); paint(c, '#E98A63');
  c.beginPath(); c.moveTo(bx, by - 1); c.lineTo(bx, by - 17); c.lineTo(bx + 9, by - 2); c.closePath(); paint(c, '#FFFFFF', 'rgba(80,110,140,0.4)', 0.6);
  // the dry beach strip in front of the sea, parasols on it
  c.fillStyle = '#D9BA8C'; c.fillRect(0, -9, W, 9);
  c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.moveTo(0, -9);
  for (let x = 0; x <= W; x += 8) c.lineTo(x, -9 - Math.sin(x * 0.15) * 1.6);
  c.lineTo(W, -7.5); c.lineTo(0, -7.5); c.closePath(); c.fill();
  parasol(c, 74, 20, '#F2786C', '#FFF4E2');
  if (avail > 200) parasol(c, avail * 0.62 + 60, 17, '#4FB9C2', '#FFF4E2');
  if (avail > 380) parasol(c, avail * 0.92, 19, '#FFC857', '#FFF4E2');
}

// The water of the waves; `sea` is the colour the painted sea ends with at the shore
const WATER = { sea: '#7FD6D6', deep: '#58BDD0', rim: '#9BE6E2' };
const mixHex = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

// Shimmer on the sea (animated layer)
function animPlaz(c, L, t) {
  const { W, T } = L, sea = T * 0.42;
  c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 1.2; c.lineCap = 'round'; c.beginPath();
  for (let i = 0; i < 12; i++) {
    const x = ((rnd(i + 300) * W + t * (8 + rnd(i) * 10)) % (W + 30)) - 15, y = sea + 8 + rnd(i + 310) * (-sea - 22);
    c.moveTo(x - 5, y); c.lineTo(x + 5, y);
  }
  c.stroke();
}

registerRoom('plaz', {
  wall: wallPlaz, floor: floorPlaz, anim: animPlaz,
  fill: ['#A8DDF6', '#DDF3FD'],
  palette: { wall: '#BDE6F8', floor: '#CFAD80', floorDark: '#AE8A5E', accent: '#3EA9C7', ink: '#6E4F2E' },
});

// The hiding place: a sand castle; the hamster peeks out of the middle tower
registerSkin('house', 'castle', (ctx, s, u, occ, t, outfit) => {
  const { px, py, w, h } = s, lw = 1.7 * u;
  const sand = '#EDD3A2', dark = '#C99D62', ink = '#A57A45';
  const peeking = occ.filter(o => o.peekTimer > 0)[0];
  const rise = peeking ? Math.min(1, (2.2 - peeking.peekTimer) * 5, peeking.peekTimer * 5) : 0;
  const wob = s.wob > 0 ? Math.sin(s.wob * 30) * 0.04 * Math.min(1, s.wob * 4) : 0;
  shadow(ctx, px, py + 2 * u, w * 0.6, 8 * u, 0.25);
  ctx.save(); ctx.translate(px, py); ctx.rotate(wob); ctx.translate(-px, -py);
  ctx.lineJoin = 'round';
  const crenel = (x, y, ww) => {
    const n = 3, cw = ww / (n * 2 - 1);
    ctx.beginPath(); ctx.moveTo(x, y + cw);
    for (let i = 0; i < n; i++) { const x0 = x + i * 2 * cw; ctx.lineTo(x0, y); ctx.lineTo(x0 + cw, y); ctx.lineTo(x0 + cw, y + cw); if (i < n - 1) ctx.lineTo(x0 + 2 * cw, y + cw); }
    ctx.lineTo(x + ww, y + cw);
  };
  // the middle tower (the hamster pops up over its top)
  const mw = w * 0.34, mh = h * 0.9, mtop = py - mh;
  if (peeking) {
    const fr = mw * 0.5;
    ctx.save(); ctx.beginPath(); ctx.rect(px - w, mtop - h * 3, w * 2, h * 3 + 2 * u); ctx.clip();
    ctx.translate(px, mtop + fr * 0.5 - rise * fr * 1.2);
    peeking.drawPeek(ctx, outfit, fr, t);
    ctx.restore();
  }
  // flag
  ctx.strokeStyle = ink; ctx.lineWidth = 1.4 * u; ctx.beginPath(); ctx.moveTo(px + mw * 0.3, mtop); ctx.lineTo(px + mw * 0.3, mtop - h * 0.3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(px + mw * 0.3, mtop - h * 0.3); ctx.lineTo(px + mw * 0.3 + 14 * u, mtop - h * 0.25 + Math.sin(t * 6) * 1.5 * u); ctx.lineTo(px + mw * 0.3, mtop - h * 0.18); ctx.closePath();
  paint(ctx, '#F2786C', '#B84A3E', 1 * u);
  rr(ctx, px - mw / 2, mtop + mw * 0.12, mw, mh - mw * 0.12, 3 * u); paint(ctx, sand, ink, lw);
  crenel(px - mw / 2, mtop, mw); ctx.lineTo(px + mw / 2, mtop + mw * 0.3); ctx.lineTo(px - mw / 2, mtop + mw * 0.3); ctx.closePath(); paint(ctx, sand, ink, lw);
  // side towers
  for (const d of [-1, 1]) {
    const tw = w * 0.26, th = h * 0.64, tx = px + d * w * 0.34 - tw / 2, ty = py - th;
    rr(ctx, tx, ty + tw * 0.14, tw, th - tw * 0.14, 3 * u); paint(ctx, sand, ink, lw);
    crenel(tx, ty, tw); ctx.lineTo(tx + tw, ty + tw * 0.3); ctx.lineTo(tx, ty + tw * 0.3); ctx.closePath(); paint(ctx, sand, ink, lw);
    rr(ctx, tx + tw * 0.36, ty + th * 0.35, tw * 0.28, th * 0.2, tw * 0.14); paint(ctx, '#7A5634');
  }
  // the wall between, with a door
  const bw = w * 0.86, bh = h * 0.42;
  rr(ctx, px - bw / 2, py - bh, bw, bh, 4 * u); paint(ctx, sand, ink, lw);
  ctx.beginPath(); ctx.moveTo(px - w * 0.1, py); ctx.lineTo(px - w * 0.1, py - bh * 0.55); ctx.arc(px, py - bh * 0.55, w * 0.1, Math.PI, 0); ctx.lineTo(px + w * 0.1, py); ctx.closePath();
  paint(ctx, '#7A5634', ink, lw * 0.8);
  // window of the middle tower: eyes when somebody is inside
  const wy = mtop + mh * 0.28;
  rr(ctx, px - mw * 0.24, wy - mw * 0.16, mw * 0.48, mw * 0.32, mw * 0.16); paint(ctx, '#7A5634');
  if (occ.length && !peeking && (t + occ[0].id) % 2.6 > 0.15) {
    ctx.fillStyle = '#FFF3C4';
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(px + d * mw * 0.1, wy, 2.3 * u, 0, TAU); ctx.fill(); }
  }
  // grains and shells pressed into the sand
  ctx.fillStyle = dark;
  for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.arc(px + (rnd(i + px) - 0.5) * bw * 0.9, py - rnd(i + 40) * h * 0.85, 0.9 * u, 0, TAU); ctx.fill(); }
  disc(ctx, px - bw * 0.3, py - bh * 0.4, 2.6 * u, '#FBE6EA', ink, 0.8 * u);
  disc(ctx, px + bw * 0.32, py - bh * 0.55, 2.2 * u, '#F5E9D2', ink, 0.8 * u);
  ctx.restore();
});

// The shortcut: a hollow log of driftwood (works like a tube)
registerSkin('tube', 'log', (ctx, s, u, inside, outfit) => {
  const r = s.r, len = s.length, mrx = r * 0.42;
  ctx.save();
  ctx.translate(s.px1, s.py1);
  shadow(ctx, Math.cos(s.angle) * len / 2, Math.sin(s.angle) * len / 2 + r * 0.95, len / 2 + mrx, r * 0.32, 0.25);
  ctx.rotate(s.angle);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(len, -r); ctx.ellipse(len, 0, mrx, r, 0, -Math.PI / 2, Math.PI / 2); ctx.lineTo(0, r); ctx.ellipse(0, 0, mrx, r, 0, Math.PI / 2, Math.PI * 1.5); ctx.closePath();
  paint(ctx, vgrad(ctx, -r, r, '#B88B62', '#8A6040'), '#5E3F28', 2 * u);
  // bark grooves
  ctx.strokeStyle = 'rgba(80,50,30,0.45)'; ctx.lineWidth = 1.4 * u; ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const y = -r * 0.7 + i * r * 0.35;
    ctx.moveTo(mrx, y);
    for (let x = mrx; x < len - mrx * 0.3; x += 12 * u) ctx.lineTo(x + 6 * u, y + Math.sin(x * 0.2 + i) * 2 * u);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,210,0.35)'; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.moveTo(mrx, -r * 0.62); ctx.lineTo(len - mrx * 0.2, -r * 0.62); ctx.stroke();
  for (const ex of [0, len]) {
    oval(ctx, ex, 0, mrx, r, '#3E2A1C', '#E2C08F', 4 * u);
    ctx.beginPath(); ctx.ellipse(ex, 0, mrx + 2 * u, r + 2 * u, 0, 0, TAU); paint(ctx, null, '#5E3F28', 1.3 * u);
  }
  if (inside && inside.length) {
    ctx.save();
    const BIG = 4000;
    ctx.beginPath();
    ctx.rect(-BIG, -BIG, BIG, BIG * 2); ctx.ellipse(0, 0, mrx * 0.9, r * 0.94, 0, 0, TAU);
    ctx.rect(len, -BIG, BIG, BIG * 2); ctx.ellipse(len, 0, mrx * 0.9, r * 0.94, 0, 0, TAU);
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

// The crab: scuttles sideways along the beach; carry a hamster too close and it pinches it free
// (the danger ring shows while you carry somebody, it turns red and the claws go up first)
function drawCrabRing(ctx, cr, u, t) {
  const R = cr.reach * 1.6, k = cr.warn;
  ctx.save();
  ctx.beginPath(); ctx.ellipse(cr.x, cr.y, R, R / 1.2, 0, 0, TAU);
  ctx.fillStyle = `rgba(240,90,70,${0.07 + 0.16 * k})`; ctx.fill();
  ctx.setLineDash([8 * u, 6 * u]); ctx.lineDashOffset = -t * 24 * u;
  ctx.strokeStyle = k > 0 ? `rgba(225,60,45,${0.6 + 0.4 * Math.abs(Math.sin(t * 10))})` : 'rgba(225,90,70,0.5)'; ctx.lineWidth = (2.5 + k * 1.5) * u; ctx.stroke();
  ctx.restore();
}
function drawCrab(ctx, cr, u, t, look) {
  const { x, y, r } = cr;
  if (cr.hide > 0) {
    // buried: a heap of sand and two eyes
    oval(ctx, x, y + r * 0.2, r * 1.2, r * 0.42, '#C9A26E', '#A57A45', 1.4 * u);
    for (const d of [-1, 1]) { disc(ctx, x + d * r * 0.3, y - r * 0.2, r * 0.16, '#FFFFFF', '#5A2A1A', 1 * u); disc(ctx, x + d * r * 0.3, y - r * 0.18, r * 0.07, '#2A1410'); }
    return;
  }
  shadow(ctx, x, y + r * 0.55, r * 1.3, r * 0.3, 0.25);
  const walk = cr.state === 'walk' ? Math.sin(t * 14) : 0, up = cr.warn > 0 || cr.state === 'pinch';
  const col = '#E8664A', ink = '#9C3A26';
  // legs
  ctx.strokeStyle = ink; ctx.lineWidth = 2.2 * u; ctx.lineCap = 'round';
  for (const d of [-1, 1]) for (let i = 0; i < 3; i++) {
    const bx = x + d * r * 0.7, by = y + r * (0.05 + i * 0.16), ph = walk * (i % 2 ? 1 : -1);
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + d * r * 0.45, by - r * 0.1 + ph * 2 * u); ctx.lineTo(bx + d * r * 0.62, by + r * 0.38 + ph * 2 * u); ctx.stroke();
  }
  // claws
  const snap = cr.state === 'pinch' || cr.warn > 0.5 ? Math.abs(Math.sin(t * 16)) : 0.4;
  for (const d of [-1, 1]) {
    const ax = x + d * r * 0.8, ay = y - r * 0.1, cx = x + d * r * (up ? 1.15 : 1.35), cy = y - r * (up ? 1.05 : 0.35);
    ctx.strokeStyle = ink; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(x + d * r * 1.3, y - r * 0.2, cx, cy); ctx.stroke();
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(d * (up ? -0.3 : 0.4));
    ctx.beginPath(); ctx.ellipse(0, -r * 0.2, r * 0.34, r * 0.28, 0, 0, TAU); paint(ctx, col, ink, 1.6 * u);
    ctx.beginPath(); ctx.moveTo(-r * 0.05, -r * 0.4); ctx.lineTo(d * r * 0.05 + (snap * r * 0.25) * d, -r * 0.78); ctx.lineTo(r * 0.15 * d, -r * 0.42); ctx.closePath(); paint(ctx, col, ink, 1.4 * u);
    ctx.restore();
  }
  // body
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.66, 0, 0, TAU); paint(ctx, col, ink, 2 * u);
  ctx.beginPath(); ctx.ellipse(x, y - r * 0.18, r * 0.7, r * 0.3, 0, Math.PI, TAU); paint(ctx, null, 'rgba(255,220,200,0.55)', 2 * u);
  for (const d of [-1, 1]) oval(ctx, x + d * r * 0.5, y + r * 0.12, r * 0.14, r * 0.08, 'rgba(255,170,170,0.7)');
  ctx.beginPath(); ctx.arc(x, y + r * 0.12, r * 0.22, 0.2, Math.PI - 0.2); paint(ctx, null, ink, 1.6 * u);
  // eyes on stalks, looking at what you carry
  for (const d of [-1, 1]) {
    const ex = x + d * r * 0.32, ey = y - r * 0.95;
    ctx.strokeStyle = ink; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.moveTo(x + d * r * 0.22, y - r * 0.5); ctx.lineTo(ex, ey); ctx.stroke();
    disc(ctx, ex, ey, r * 0.2, '#FFFFFF', ink, 1.2 * u);
    const lx = look ? clamp((look.x - ex) / 80, -1, 1) : 0, ly = look ? clamp((look.y - ey) / 80, -1, 1) : 0;
    disc(ctx, ex + lx * r * 0.08, ey + ly * r * 0.08, r * 0.09, '#2A1410');
  }
}

// The surfer: runs to meet a wave and rides it further, standing on a little board
PERSONALITIES.surfar = (h) => {
  const w = h.g.w3, wv = w && w.wave;
  if (!wv) return false;
  // he senses the next wave a second before it shows on the sea
  const next = wv.phase === 'calm' ? wv.n + 1 : wv.n;
  if (wv.phase === 'calm' && wv.t > 1.1) return false;
  if (wv.phase === 'surge' || h._toWave === next || !(h.state === 'wander' || h.state === 'sniff')) return false;
  h._toWave = next;
  const p = h._fit(h.x + (wv.dir > 0 ? -1 : 1) * 40 * h.g.u, h.g.floorY + wv.reachMax * 0.4 - h.radius * 0.68);
  h._go('run', 2.4); h.burst = true;
  h.targetX = p.x; h.targetY = p.y; h.nextTarget = null;
  h.g.say(h, 'surf');
  return true;
};
function drawBoard(ctx, h, u) {
  const x = h.x, y = h.y + h.radius * 0.66, L = h.radius * 1.5;
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(h.t * 6) * 0.05);
  oval(ctx, 0, 0, L, L * 0.2, '#FFC857', '#B07A12', 1.6 * u);
  ctx.fillStyle = '#F2786C'; ctx.fillRect(-L * 0.6, -L * 0.04, L * 1.2, L * 0.08);
  ctx.restore();
}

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

const BEAT = 0.6;        // seconds per beat at tempo 1; every 8th beat is the big one
const RISER_H = 20;

export class World3 {
  constructor(g, cfg) {
    this.g = g; this.cfg = cfg;
    this.darkMul = 1;
    this.lanterns = [];
    this.drag = null;
    this.crowd = g.level.room.id === 'podium';
    this.cheer = 0;
    // (the first big beat comes three seconds after the start)
    this.beat = cfg.beat ? { P: BEAT / cfg.beat, t: 0, n: 3, pulse: 0, big: 0 } : null;
    this.concert = null;
    this.bigText = null; this.bigTextBox = null;
    g.statue = 0;
    // (the first wave rises 1.2 s after the start and comes ashore 1.5 s later)
    this.wave = cfg.wave ? { P: cfg.wave, phase: 'calm', t: 1.2, n: 0, dir: 1, k: 0, reach: 0, reachMax: 0 } : null;
    this.crab = null;
    this.stats = { sneezes: 0, firstSneeze: null, scattered: 0, rolled: 0, lit: 0, warned: null,
      bigBeats: 0, firstBig: null, statueGrabs: 0, starOrder: [], released: [],
      waves: 0, firstWave: null, firstSurge: null, carried: 0, rides: 0, crabWarned: null, pinches: 0 };
    this._skinCubes();
    this._fitArea();
    this._waveGeom();
  }

  // how far up the beach the waves reach (the high tide twice as far)
  _waveGeom() {
    const g = this.g, wv = this.wave;
    if (!wv) return;
    wv.reachMax = Math.max(g.hamR * 2.4, (this.cfg.tide ? 0.52 : 0.34) * (g.H - g.floorY));
  }

  // How much room the crab has at p: the distance to the nearest hamster out on the floor or to the
  // home (glass, frame and lid)
  _crabRoom(p) {
    let d = this._crabHome(p);
    for (const h of this.g.hamsters) if (h.state !== 'home' && h.isVisible()) d = Math.min(d, Math.hypot(p.x - h.x, p.y - h.y + h.lift));
    return d;
  }
  // where the crab may walk along x: off the edges, out from under the home
  _crabX(x, y, r) {
    const a = this.g.area;
    x = clamp(x, a.minX + r * 1.4, a.maxX - r * 1.4);
    return y < a.block.y1 + r ? Math.min(x, a.block.x0 - r * 1.5) : x;
  }
  _crabHome(p) {
    const g = this.g, u = g.u, hb = homeBounds(g.home);
    const H = g.ctx ? g._homeRects(g.ctx)[0] : { x: hb.x - 8 * u, y: hb.y - 24 * u, w: hb.w + 16 * u, h: hb.h + 27 * u };
    return Math.hypot(Math.max(H.x - p.x, 0, p.x - H.x - H.w), Math.max(H.y - p.y, 0, p.y - H.y - H.h));
  }
  // The crab comes out at least 80 px from every hamster and the home (12 px more when it picks the
  // spot: they move on, the lid swings); no such spot: the roomiest one
  _placeCrab() {
    const g = this.g, u = g.u, a = g.area, zone = Math.max(80, 80 * u) + 12 * u;
    // (checked where it really stands: its walk keeps it off the edges and out from under the home)
    // (with room to spare if there is any: 80 px between the centres still lets the claws come close)
    const at = q => ({ x: this._crabX(q.x, q.y, 24 * u), y: q.y }), clear = q => this._crabRoom(at(q)) >= zone;
    let p = at(this._spots(1, 46 * u, false, q => this._crabRoom(at(q)) >= zone + 40 * u)[0]);
    if (!clear(p)) p = at(this._spots(1, 46 * u, false, clear)[0]);
    if (!clear(p)) for (const q of this._spots(24, 46 * u)) if (q.x < a.maxX && q.y < a.maxY && this._crabRoom(at(q)) > this._crabRoom(p)) p = at(q);
    const old = this.crab, ph = old ? old.ph : 0, amp = Math.min(110 * u, (a.maxX - a.minX) / 3);
    // (it walks along x = cx + sin(ph)·amp: it goes on with its step, right at p)
    this.crab = { x: p.x, y: p.y, cx: p.x - Math.sin(ph) * amp, amp, ph, r: 24 * u, reach: 62 * u,
      warn: 0, hide: old ? old.hide : 0, cd: 0, pinchT: 0, state: 'walk', dir: old ? old.dir : 1 };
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

  // the audience stands along the bottom edge: the hamsters stay above it
  _fitArea() {
    const g = this.g, a = g.area;
    if (!this.crowd) return;
    a.maxY = Math.min(a.maxY, g.H - CROWD_H * g.u - g.hamR * 0.7);
    a.block.y1 = Math.min(a.block.y1, a.maxY - g.hamR * 1.2);
  }

  start() {
    const g = this.g, u = g.u;
    if (this.cfg.lanterns) this.lanterns = this._spots(this.cfg.lanterns, 30 * u).map(p => ({ x: p.x, y: p.y, on: false, k: 0 }));
    if (this.cfg.concert) {
      const stars = g.hamsters.slice(0, this.cfg.concert);
      stars.forEach((h, i) => { h.star = i + 1; });
      const spots = this._spots(stars.length - 1, 44 * u, true);
      this.concert = { stars, next: 1, wait: 0, risers: stars.slice(1).map((h, i) => ({ h, n: i + 2, x: spots[i].x, y: spots[i].y, on: true })) };
      for (const r of this.concert.risers) this._seat(r);
    }
    if (this.cfg.crab) this._placeCrab();
  }

  // the structures were laid out anew: Kýchal goes on where he was, lanterns and risers keep their state
  relayout() {
    const g = this.g, u = g.u, jk = this._jk || [];
    this._skinCubes();
    this._fitArea();
    this.jacks.forEach((j, i) => {
      const old = jk[i];
      if (!old) return;
      j.state = old.state; j.t = old.t; j.cd = old.cd; j.prevOut = old.prevOut; j.bub = old.bub; j.next = old.next;
      if (j.bub) { j.bub.x = j.px; j.bub.y = this._jackTop(j) - 4 * u; j.bub.pick = 0; }
    });
    if (this.lanterns.length) {
      const sp = this._spots(this.lanterns.length, 30 * u);
      this.lanterns.forEach((l, i) => { l.x = sp[i].x; l.y = sp[i].y; l.k = l.on ? 1 : 0; });
    }
    if (this.concert) {
      const rs = this.concert.risers, sp = this._spots(rs.length, 44 * u, true);
      rs.forEach((r, i) => { r.x = sp[i].x; r.y = sp[i].y; if (r.on) this._seat(r); });
    }
    this._waveGeom();
    if (this.crab) this._placeCrab();
    this.drag = null;
  }

  // n free spots on the floor, spread out, clear of the structures and of the home corner
  _spots(n, pad, back = false, prefer = null) {
    const g = this.g, u = g.u, a = g.area, b = a.block;
    const blocked = (x, y) => (x > b.x0 - pad && y < b.y1 + pad) ||
      g.structures.some(s => { const q = s.bbox; return x > q.x - pad && x < q.x + q.w + pad && y > q.y - pad * 0.5 && y < q.y + q.h + pad * 1.6; });
    let cands = [];
    for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) {
      const x = a.minX + 16 * u + (i + 0.5) * (a.maxX - a.minX - 32 * u) / 9;
      const y = a.minY + 60 * u + (j + 0.5) * (a.maxY - a.minY - 64 * u) / 7;
      if (!blocked(x, y)) cands.push({ x, y });
    }
    if (prefer) {
      const clear = cands.filter(prefer);
      if (clear.length >= n) cands = clear;
    }
    const out = [];
    const seed = (p) => back ? -(p.y - a.minY) * 2 - Math.abs(p.x - (a.minX + a.maxX) * 0.4) * 0.3 : Math.hypot(p.x - (a.minX + a.maxX) / 2, p.y - a.maxY) + Math.random() * 40 * u;
    while (out.length < n && cands.length) {
      let best = 0, bd = -Infinity;
      cands.forEach((p, i) => {
        const d = out.length ? Math.min(...out.map(q => Math.hypot(q.x - p.x, (q.y - p.y) * 1.4))) + (back ? -(p.y - a.minY) * 0.6 : 0) : seed(p);
        if (d > bd) { bd = d; best = i; }
      });
      out.push(cands.splice(best, 1)[0]);
    }
    while (out.length < n) out.push({ x: a.minX + 40 * u + out.length * 70 * u, y: a.minY + 50 * u });
    return out;
  }

  _seat(r) {
    const h = r.h, u = this.g.u;
    h.state = 'carried'; h.inHouse = h.inWheel = h.tunnelData = h.fly = h.food = null; h.lift = 0; h.rot = 0;
    h.x = r.x; h.y = r.y - RISER_H * u - h.radius * 0.68 + 3 * u;
    h.facingRight = r.x < this.g.W / 2;
  }

  // the beat meter on the wall (left of the home)
  _meter() {
    const g = this.g, u = g.u, x1 = Math.min(g.home.x - 14 * u, g.W * 0.62), x0 = Math.max(14 * u, x1 - 230 * u), y = g.floorY - 15 * u;
    return { x0, x1, y, x: x0 - 6 * u, top: y - 13 * u, w: x1 - x0 + 6 * u, h: 26 * u };
  }
  _setlistRect() {
    const sl = this._sl, c = this.concert, u = this.g.u;
    return sl && c ? { x: sl.x, y: sl.y, w: c.stars.length * 50 * u + 10 * u, h: 40 * u } : null;
  }
  // the top of Kýchal: the box, the "!" badge while he wobbles, his head while he is out
  _jackTop(j) {
    const s = j.s;
    return j.py - s * (j.state === 'pop' ? 2.75 : j.state === 'hello' ? 2.4 : j.state === 'warn' ? 1.55 : 1.15) - (j.state === 'warn' ? 18 * this.g.u : 0);
  }

  // What the speech bubbles keep clear of besides the hamsters and the home: the crab (the player
  // must always see it; 100 px around it while its hint is up or it warns), Kýchal, the lanterns, the beat meter, the set list and the wave arrow.
  // skip: the thing that is talking (a Kýchal box or 'crab'), its own bubble may point at it
  keepOut(skip = null) {
    const g = this.g, u = g.u, out = [], cr = this.crab;
    if (cr && skip !== 'crab') {
      out.push(this._crabRect());
      // while the hint about it is up or it warns, the crab has 100 px of room around it
      if (cr.hide <= 0 && (g.hintBox || cr.warn > 0)) { const R = Math.max(100, 100 * u); out.push({ x: cr.x - R, y: cr.y - cr.r * 0.5 - R, w: 2 * R, h: 2 * R }); }
    }
    for (const j of this.jacks) if (j !== skip) out.push(this._jackRect(j));
    for (const l of this.lanterns) out.push({ x: l.x - 16 * u, y: l.y - 62 * u, w: 32 * u, h: 64 * u });
    if (this.beat) { const m = this._meter(); out.push({ x: m.x, y: m.top, w: m.w, h: m.h }); }
    const sl = this._setlistRect();
    if (sl) out.push(sl);
    if (this.wave && this.wave.phase === 'warn') out.push({ x: 17 * u, y: g.floorY - 53 * u, w: 34 * u, h: 34 * u });
    return out;
  }
  _crabRect() {
    const cr = this.crab;
    return cr.hide > 0 ? { x: cr.x - cr.r * 1.3, y: cr.y - cr.r * 0.5, w: cr.r * 2.6, h: cr.r * 1.1 }
      : { x: cr.x - cr.r * 1.8, y: cr.y - cr.r * 1.9, w: cr.r * 3.6, h: cr.r * 2.75 };
  }
  _jackRect(j) {
    const top = this._jackTop(j);
    return { x: j.px - j.s * 0.72, y: top, w: j.s * 1.44, h: j.py - top + 4 * this.g.u };
  }

  // Where a speech bubble stands: 32 px clear of every other hamster (its tail 20 px), 20 px clear of the home and its
  // "Domov" label, clear of the world's things (keepOut) and of `avoid` (banner, hint, other bubbles).
  // Over the speaker first, then right of, left of, higher above and below it, then over and under it
  // leaning to one side; no clean spot → not drawn.
  // b.src (Kýchal's box or 'crab') is the speaker of a bubble without a hamster.
  placeBubble(b, box, ax, ay, homeRects, avoid, minY, maxY) {
    const g = this.g, u = g.u, W = g.W, h = b.h, w = box.bw, bh = box.bh;
    const M = Math.max(32, 32 * u), P = Math.max(20, 20 * u), gap = 6 * u;
    const grow = (r, d) => ({ x: r.x - d, y: r.y - d, w: r.w + 2 * d, h: r.h + 2 * d });
    const hit = (a, r) => a.x < r.x + r.w && r.x < a.x + a.w && a.y < r.y + r.h && r.y < a.y + a.h;
    const own = h ? hamsterRect(h, u) : b.src === 'crab' ? this.crab && this._crabRect() : b.src ? this._jackRect(b.src) : null;
    const things = [...avoid, ...this.keepOut(b.src)];
    const keep = [...homeRects.map(r => grow(r, P)), ...things.map(r => grow(r, gap))];
    // the tail keeps 20 px from every other hamster too (it may only reach its own speaker)
    const tailKeep = [];
    for (const q of g.hamsters) {
      const r = q !== h && hamsterRect(q, u);
      if (r) { keep.push(grow(r, M)); tailKeep.push(grow(r, P)); }
    }
    if (own) keep.push(grow(own, gap));
    const s = own || { x: ax, y: ay, w: 0, h: 0 };
    const head = s.y + Math.min(s.h * 0.35, 18 * u), side = box.tail + gap;
    const cands = [
      [box.bx, box.by, ax, ay],
      [s.x + s.w + side, head - bh / 2, s.x + s.w - 2 * u, head],
      [s.x - side - w, head - bh / 2, s.x + 2 * u, head],
      [box.bx, box.by - bh - gap, ax, ay],
      [clamp(s.x + s.w / 2 - w / 2, 6, W - w - 6), s.y + s.h + side, s.x + s.w / 2, s.y + s.h + 2 * u],
    ];
    // a crowd around the speaker: over it or under it, but leaning to one side
    const lean = Math.max(w * 0.45, s.w / 2 + 10 * u);
    for (const d of [-1, 1]) cands.push([box.bx + d * lean, box.by, ax, ay], [box.bx + d * lean, box.by - bh - gap, ax, ay]);
    for (const d of [-1, 1]) cands.push([s.x + s.w / 2 - w / 2 + d * lean, s.y + s.h + side, s.x + s.w / 2, s.y + s.h + 2 * u]);
    // the side it took last stays while it is clean (no hopping back and forth)
    const all = cands.map((c, k) => k), order = b.pick > 0 ? [b.pick, ...all.filter(k => k !== b.pick)] : all;
    for (const k of order) {
      const [x, y, tx, ty] = cands[k], r = { x, y, w, h: bh };
      if (x < 6 || x + w > W - 6 || y < minY + 4 || y + bh > maxY - 4) continue;
      if (keep.some(q => hit(r, q))) continue;
      const spot = bubbleRect(x, y, w, bh, g.hamsters, homeRects, { u, W, minY, maxY, speaker: h, ax: tx, ay: ty, avoid: things, fixed: true });
      if (!spot || spot.tail && tailKeep.some(q => hit(spot.tail, q))) continue;
      b.pick = k;
      return spot;
    }
    return null;
  }

  // Kýchal talks in one bubble: a new line replaces the old one in place. after: the old line goes
  // away first (a short fade) and the new one pops up only then ("Hep… hep…", then "Hepčí!")
  _jackSay(j, text, after = false) {
    const g = this.g, y = this._jackTop(j) - 4 * g.u, b = j.bub;
    if (b && g.bubbles.includes(b)) {
      if (after) { b.dur = Math.min(b.dur, b.age + JACK_GAP * 0.6); j.next = { text, t: JACK_GAP }; return; }
      b.text = text; b.x = j.px; b.y = y; b.age = 0; b.dur = 1.6 + text.length * 0.05; b.pick = 0;
    } else if ((j.bub = g.sayAt(j.px, y, text))) j.bub.src = j;
  }
  _crabSay(lift, lines) {
    const cr = this.crab, b = this.g.sayAt(cr.x, cr.y - cr.r * lift, pick(lines));
    if (b) b.src = 'crab';
  }

  get jacks() { return this.g.structures.filter(s => s.type === 'jack'); }
  get cubes() { return this.g.structures.filter(s => s.type === 'house' && s.skin === 'cube'); }
  get speakers() { return this.g.structures.filter(s => s.type === 'house' && s.skin === 'speaker'); }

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
    if (this.lanterns.length) for (const s of g.structures) if (s.type === 'house') s.peekUp = true;
    for (const l of this.lanterns) l.k = clamp(l.k + (l.on ? dt * 3 : -dt * 3), 0, 1);
    if (this.lanterns.length) {
      if (!this._saidDark && g.levelTime > 1.4) {
        // the lights have just gone out: somebody wonders who did it
        this._saidDark = true;
        const h = g.hamsters.find(h => h.free);
        if (h) g.say(h, 'dark', true);
      }
      const all = this.lanterns.every(l => l.on);
      this.darkMul += ((all ? 0.45 : 1) - this.darkMul) * Math.min(1, dt * 2.5);
    }
    // the beat
    const b = this.beat;
    if (b) {
      if (!frozen) { b.t += dt; while (b.t >= b.P) { b.t -= b.P; b.n++; this._onBeat(b.n % 8 === 0); } }
      b.pulse = Math.max(0, b.pulse - dt * 3); b.big = Math.max(0, b.big - dt * 1.1);
      for (const s of this.speakers) s.pulse = Math.max(0, (s.pulse || 0) - dt * 4);
    }
    // "Velký úder!" with no room yet waits up to half a second for one (its clock stands still meanwhile)
    const bt = this.bigText;
    if (bt && bt.blocked && !bt.shown && bt.wait < 0.5) bt.wait += dt;
    else if (bt && (bt.t += dt) > BIG_LIFE) this.bigText = null;
    if (g.statue > 0) g.statue = Math.max(0, g.statue - dt);
    if (this.cheer > 0) this.cheer = Math.max(0, this.cheer - dt);
    // the concert: the stars wait on their risers until it is their turn
    const c = this.concert;
    if (c) {
      for (const r of c.risers) if (r.on) this._seat(r);
      if (c.wait > 0 && (c.wait -= dt) <= 0) this._release(c.next);
    }
    if (this.wave) this._updateWave(dt, frozen);
    if (this.crab) this._updateCrab(dt, frozen);
  }

  _updateWave(dt, frozen) {
    const g = this.g, u = g.u, wv = this.wave, SURGE = 2.1;
    if (!frozen) {
      wv.t -= dt;
      if (wv.phase === 'calm' && wv.t <= 0) {
        wv.phase = 'warn'; wv.t = 1.5; wv.n++; wv.dir = -wv.dir; this.stats.waves++;
        if (this.stats.firstWave === null) this.stats.firstWave = g.levelTime;
        g.sfx('waveWarn');
        if (this.stats.waves <= 2) g.fx.text(g.W * 0.3, g.floorY - 26 * u, W3_TEXT.waveSoon, { placement: 'world', col: '#1C7C9A', size: 20 * u, life: 1.3 });
      } else if (wv.phase === 'warn' && wv.t <= 0) {
        wv.phase = 'surge'; wv.t = SURGE; g.sfx('waveSurge');
        if (this.stats.firstSurge === null) this.stats.firstSurge = g.levelTime;
      } else if (wv.phase === 'surge' && wv.t <= 0) {
        wv.phase = 'calm'; wv.t = Math.max(1.5, wv.P - 3.6);
      }
    }
    const p = wv.phase === 'surge' ? 1 - wv.t / SURGE : 0;
    // (how long the water has been coming in: over the first 0.35 s the crest sinks into it)
    wv.fade = wv.phase === 'surge' ? clamp(p * SURGE / 0.35, 0, 1) : 0;
    wv.k = p <= 0 ? 0 : p < 0.3 ? ease(p / 0.3) : p < 0.6 ? 1 : 1 - ease((p - 0.6) / 0.4);
    wv.reach = wv.reachMax * wv.k;
    // the water carries whoever stands in it along the shore
    const edge = g.floorY + wv.reach + 4 * u, speed = (this.cfg.tide ? 150 : 120) * u;
    for (const h of g.hamsters) {
      if (h._ride > 0) h._ride -= dt;
      const ok = h !== g.grabbedHamster && h.lift < 4 && (h.free || h.state === 'sleep' || h.state === 'eat' || h.state === 'pant' || h.state === 'dizzy');
      if (!ok || wv.k < 0.05 || h.y + h.radius * 0.68 > edge) { if (wv.k < 0.05) h._waveT = 0; continue; }
      const surf = h.type === 'surfar';
      h.x = h._fit(h.x + wv.dir * speed * wv.k * dt * (surf ? 1.6 : 1), h.y).x;
      h._ride = 0.3; h._waveT = (h._waveT || 0) + dt;
      if (h._waveN !== wv.n) { h._waveN = wv.n; this.stats.carried++; g.say(h, surf ? 'surf' : 'wave'); }
      if (h._waveT > 1 && h._rideN !== wv.n) { h._rideN = wv.n; this.stats.rides++; g.discover('m_vlna'); }
      if (Math.random() < dt * 6) g.fx.drops(h.x - wv.dir * h.radius, h.y + h.radius * 0.5, 1, u);
    }
  }

  _updateCrab(dt, frozen) {
    const g = this.g, u = g.u, cr = this.crab, a = g.area;
    if (cr.pinchT > 0) cr.pinchT -= dt;
    if (cr.cd > 0) cr.cd -= dt;
    if (cr.hide > 0) {
      cr.hide -= dt; cr.warn = 0; cr.state = 'hidden';
      // back out of the sand: somewhere else if a hamster (or the home) is too close now
      if (cr.hide <= 0 && this._crabRoom(cr) < Math.max(80, 80 * u) + 12 * u) this._placeCrab();
      return;
    }
    const xAt = (ph) => this._crabX(cr.cx + Math.sin(ph) * cr.amp, cr.y, cr.r);
    const zone = Math.max(80, 80 * u);
    if (!frozen && cr.warn <= 0) {
      const dir = cr.dir || 1, step = dt * 0.55;
      // (it does not walk up to the home either)
      const homeNow = this._crabHome(cr), toHome = nx => { const d = this._crabHome({ x: nx, y: cr.y }); return d < zone && d < homeNow; };
      const blocked = nx => toHome(nx) || g.hamsters.some(h => {
        if (h === g.grabbedHamster || h.state === 'home' || !h.isVisible()) return false;
        const y = h.y - h.lift - cr.y;
        const next = Math.hypot(h.x - nx, y);
        return next < zone && next < Math.hypot(h.x - cr.x, y);
      });
      if (!blocked(xAt(cr.ph + step * dir))) cr.ph += step * dir;
      else if (!blocked(xAt(cr.ph - step * dir))) { cr.dir = -dir; cr.ph -= step * dir; }
    }
    cr.x = xAt(cr.ph);
    cr.state = cr.pinchT > 0 ? 'pinch' : cr.warn > 0 ? 'warn' : 'walk';
    const h = g.grabbedHamster;
    const near = h && cr.cd <= 0 && Math.hypot(h.x - cr.x, (h.y - cr.y) * 1.2) < cr.reach * 1.6;
    if (near && !frozen) {
      if (cr.warn <= 0) {
        g.sfx('crab');
        g.fx.text(h.x, h.y - h.radius * 1.6, W3_TEXT.crabWarn, { placement: 'world', col: '#E0442B', size: 19 * u, life: 1.1 });
        if (this.stats.crabWarned === null) this.stats.crabWarned = g.levelTime;
      }
      cr.warn += dt / 1.15;
      if (cr.warn >= 1) {
        cr.warn = 0; cr.cd = 2.2; cr.pinchT = 0.5; this.stats.pinches++;
        g.grabbedHamster = null; g.hold = null; g.drops++; g.combo = 0; g.comboT = 0;
        const dx = h.x - cr.x || 1, dy = h.y - cr.y, d = Math.hypot(dx, dy) || 1;
        h.y = clamp(h.y, a.minY, a.maxY);
        h.launch(h.x + dx / d * 110 * u, h.y + dy / d * 80 * u, { T: 0.6, H: 52, next: 'dizzy', nextT: 0.8 });
        g.say(h, 'crab', true);
        this._crabSay(2, LINES.crabSays);
        g.sfx('crabPinch');
      }
    } else if (cr.warn > 0) cr.warn = Math.max(0, cr.warn - dt * 2.2);
  }

  clearCrabZone(dt) {
    const g = this.g, cr = this.crab;
    if (!cr || cr.hide > 0) return;
    const zone = Math.max(80, 80 * g.u), buffer = zone * 1.15;
    const distance = (x, y) => Math.hypot(x - cr.x, y - cr.y);
    for (const h of g.hamsters) {
      // Only floor movement yields to the crab. The player can still carry a hamster past it.
      if (h === g.grabbedHamster || OFF_FLOOR.has(h.state) || !h.isVisible() || h.lift > 2) continue;
      const d = distance(h.x, h.y);
      if (d >= buffer) continue;
      const dx = d ? (h.x - cr.x) / d : 1, dy = d ? (h.y - cr.y) / d : 0;
      const push = Math.max(zone - d, Math.min(buffer - d, 480 * g.u * dt));
      const roomFor = p => g.hamsters.every(other => {
        if (other === h || other === g.grabbedHamster || other.state === 'home' || !other.isVisible()) return true;
        const gap = Math.hypot(h.x - other.x, h.y - other.y);
        const next = Math.hypot(p.x - other.x, p.y - other.y);
        return next + 0.01 >= Math.min(g.hamR * 1.5, gap);
      });
      let p = h._fit(h.x + dx * push, h.y + dy * push);
      if (distance(p.x, p.y) < zone || !roomFor(p)) {
        // At the wall, the shortest available exit may run along the edge.
        const side = Math.sqrt(Math.max(0, zone ** 2 - (h.y - cr.y) ** 2));
        const forward = Math.sqrt(Math.max(0, zone ** 2 - (h.x - cr.x) ** 2));
        const exits = [h._fit(cr.x - side, h.y), h._fit(cr.x + side, h.y),
          h._fit(h.x, cr.y - forward), h._fit(h.x, cr.y + forward)]
          .filter(q => distance(q.x, q.y) >= zone - 0.01 && roomFor(q))
          .sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y));
        if (exits.length) p = exits[0];
      }
      if (roomFor(p)) { h.x = p.x; h.y = p.y; }
      if (distance(h.targetX, h.targetY) < buffer) {
        const k = buffer / (distance(h.x, h.y) || 1);
        const t = h._fit(cr.x + (h.x - cr.x) * k, cr.y + (h.y - cr.y) * k);
        h.targetX = t.x; h.targetY = t.y;
      }
    }
  }

  _onBeat(big) {
    const g = this.g, b = this.beat;
    b.pulse = 1; bassStep = b.n;
    for (const s of this.speakers) s.pulse = big ? 1 : 0.6;
    if (!big) { g.sfx(b.n % 2 ? 'beatKick' : 'beatHat'); return; }
    b.big = 1;
    g.statue = this.cfg.statue || 1.3;
    this.stats.bigBeats++;
    if (this.stats.firstBig === null) this.stats.firstBig = g.levelTime;
    g.sfx('beatBig');
    // (it waits 300 ms until the lamps on the meter have flashed and settled)
    if (this.stats.bigBeats <= 2) this.bigText = { t: -0.3, pos: null, wait: 0, shown: false, blocked: false };
    // the boom shakes whoever hides in a speaker up to its top
    for (const h of g.hamsters) if (h.state === 'hiding' && h.inHouse && h.inHouse.skin === 'speaker') h.tapHouse();
  }

  // "Velký úder!" stands on the curtain right above the beat meter, left of the home (right edge at
  // least 20 px from the screen edge), clear of the set list, the hint, the banner and the card.
  // It is placed anew every frame at its largest (pop-in) size, so it never touches the meter's
  // lamps or the set list, not even while they move; no clean spot this frame: it stays unseen.
  _drawBigText(ctx) {
    const g = this.g, u = g.u, bt = this.bigText, str = W3_TEXT.bigBeat;
    this.bigTextBox = null;
    if (!bt || bt.t < 0) return;
    const m = this._meter(), sl = this._setlistRect();
    const xMin = 10 * u, xMax = Math.min(g.home.x - 12 * u, g.W - 20);
    // the star lamp swells by a third on the big beat: the meter reaches 2 px higher then
    const keep = [{ x: m.x, y: m.top - 2 * u, w: m.w, h: m.h + 2 * u }, sl, g.hintBox, g.bannerBox, g.cardBox].filter(Boolean);
    for (const h of g.hamsters) { const r = hamsterRect(h, u); if (r) keep.push(r); }
    const free = r => r.x >= xMin && r.x + r.w <= xMax && r.y >= HUD_TOP(g) &&
      !keep.some(q => r.x < q.x + q.w + 4 * u && q.x < r.x + r.w + 4 * u && r.y < q.y + q.h + 4 * u && q.y < r.y + r.h + 4 * u);
    const box = (size, cx, cy) => {
      // the largest it gets (the pop-in overshoots by a quarter), with the outline and the star
      const fs = size * 1.25, stroke = Math.max(4, fs * 0.28);
      ctx.save(); ctx.font = `900 ${Math.round(fs)}px ${FONT}`;
      const w = ctx.measureText(str).width + fs * 1.15 + stroke + 4, h = fs * 1.1 + stroke;
      ctx.restore();
      return { x: clamp(cx, xMin + w / 2, xMax - w / 2) - w / 2, y: cy - h / 2, w, h };
    };
    let pos = bt.pos && box(bt.pos.size, bt.pos.cx, bt.pos.cy);
    if (!pos || !free(pos)) {
      pos = null;
      for (const k of [1, 0.85, 0.72, 0.6]) {
        const size = 20 * u * k, b0 = box(size, 0, 0), ys = [m.top - 6 * u - b0.h / 2];
        if (sl) ys.push(sl.y - 4 * u - b0.h / 2, sl.y + sl.h + (m.top - 2 * u - sl.y - sl.h) / 2);
        // (the hint still up above a low meter: on the stage right under the lamps, if no hamster is there)
        ys.push(m.top + m.h + 6 * u + b0.h / 2);
        for (const cy of ys) {
          const r = box(size, (m.x0 + m.x1) / 2, cy);
          if (free(r)) { pos = r; bt.pos = { size, cx: r.x + r.w / 2, cy }; break; }
        }
        if (pos) break;
      }
      bt.blocked = !pos;
      if (!pos) { bt.pos = null; return; }
    }
    this.bigTextBox = pos; bt.shown = true;
    // pop in with an overshoot, fade out at the end (like the other pop-up texts)
    const k = bt.t / BIG_LIFE, s = k < 0.18 ? 0.4 + (k / 0.18) * 0.85 : k < 0.3 ? 1.25 - ((k - 0.18) / 0.12) * 0.25 : 1;
    const fs = Math.round(bt.pos.size * s), stroke = Math.max(4, fs * 0.28);
    ctx.save();
    ctx.globalAlpha = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1;
    ctx.font = `900 ${fs}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const tw = ctx.measureText(str).width + fs * 1.15, x = pos.x + pos.w / 2, y = pos.y + pos.h / 2;
    // (a dark plum outline: between white and yellow the letters melted together)
    ctx.lineJoin = 'round'; ctx.strokeStyle = '#4A1238'; ctx.lineWidth = stroke;
    ctx.strokeText(str, x + fs * 0.55, y);
    ctx.fillStyle = '#FFD34D'; ctx.fillText(str, x + fs * 0.55, y);
    drawIcon(ctx, 'star', x - tw / 2 + fs * 0.5, y, fs * 1.05);
    ctx.restore();
  }

  _release(n) {
    const g = this.g, u = g.u, c = this.concert;
    const r = c.risers.find(q => q.n === n && q.on);
    if (!r) return;
    r.on = false;
    const h = r.h;
    h.state = 'wander';
    const dir = r.x < g.W / 2 ? 1 : -1;
    h.launch(r.x + dir * 46 * u, r.y + 34 * u, { T: 0.55, H: 56, next: 'wander' });
    this.stats.released.push(n);
    g.sfx('whee'); g.fx.sparkle(r.x, r.y - 30 * u, 12, u, '#FFD34D');
    g.fx.text(g.W * 0.36, g.floorY - 16 * u, W3_TEXT.starTurn(n), { placement: 'world', col: '#FFD34D', size: 19 * u, life: 1.8, icon: 'star' });
    g.say(h, 'star', true);
  }

  _updateJack(j, dt) {
    const g = this.g;
    j.t += dt;
    if (j.next && (j.next.t -= dt) <= 0) {
      const text = j.next.text;
      j.next = null;
      g.bubbles = g.bubbles.filter(b => b !== j.bub);
      this._jackSay(j, text);
    }
    if (j.wob > 0) j.wob -= dt;
    if (j.state === 'idle') {
      j.cd -= dt;
      if (j.cd <= 0) {
        j.state = 'warn'; j.t = 0; g.sfx('jackWarn');
        if (this.stats.warned === null) this.stats.warned = g.levelTime;
        this._jackSay(j, pick(LINES.kychalWarn));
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
    this._jackSay(j, pick(LINES.kychalSneeze), true);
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
        if (this.lanterns.every(q => q.on)) { g.fx.text(g.W / 2, g.floorY + 60 * u, W3_TEXT.allLit, { placement: 'world', col: '#B5741A', size: 22 * u, life: 1.8, icon: 'sun' }); g.sfx('fanfare'); }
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
    // a star waiting on its riser waves
    if (this.concert) for (const r of this.concert.risers) {
      const h = r.h;
      if (r.on && Math.hypot(x - h.x, y - h.y) < h.radius + 16 * u) {
        h.sqv = -7; g.sfx('toy'); g.say(h, 'star', true);
        return true;
      }
    }
    // the crab burrows into the sand for a while
    const cr = this.crab;
    if (cr && Math.hypot(x - cr.x, y - cr.y) < cr.r * 1.8) {
      if (cr.hide <= 0) { cr.hide = 4; cr.warn = 0; g.sfx('dig'); g.fx.dust(cr.x, cr.y, 8, u, 'rgba(210,180,130,0.7)'); this._crabSay(2, LINES.crabCalm); }
      else { g.sfx('tap'); this._crabSay(1.6, LINES.crabSays); }
      return true;
    }
    // the audience cheers
    if (this.crowd && y > g.H - CROWD_H * u) {
      this.cheer = 1.4; g.sfx('cheer');
      g.sayAt(clamp(x, 60 * u, g.W - 60 * u), g.H - CROWD_H * u - 26 * u, pick(LINES.crowd));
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
    if (d.moved) { g.fx.dust(j.px, j.py, 5, u); g.sfx('land'); if (Math.random() < 0.6) this._jackSay(j, pick(LINES.kychalMove)); return; }
    j.wob = 0.4;
    if (j.state === 'warn') {
      j.state = 'idle'; j.t = 0; j.cd = 5 + Math.random() * 2;
      g.sfx('magic'); g.fx.sparkle(j.px, j.py - j.s, 8, u);
      this._jackSay(j, pick(LINES.kychalStop));
    } else if (j.state === 'idle') {
      j.state = 'hello'; j.t = 0; j.cd = Math.max(j.cd, 2.5);
      g.sfx('toy'); this._jackSay(j, pick(LINES.kychalHello));
    } else g.sfx('bonk');
  }

  onGrab(h) {
    if (this.g.statue > 0 && h.dance) { this.stats.statueGrabs++; this.g.discover('m_socha'); }
  }

  onArrive(h) {
    const c = this.concert;
    if (!c || !h.star) return;
    this.stats.starOrder.push(h.star);
    if (h.star === c.next) {
      c.next++;
      if (c.next <= c.stars.length) c.wait = 0.7;
    }
  }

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
    if (this.beat) this._drawBeat(ctx, t);
    if (this.concert) this._drawSetlist(ctx, t);
    if (this.wave) this._drawWave(ctx, t);
    if (this.crab && g.grabbedHamster && this.crab.hide <= 0) drawCrabRing(ctx, this.crab, u, t);
  }

  // the wet band shows how far the waves reach; a crest rises on the sea before each wave
  _drawWave(ctx, t) {
    const g = this.g, u = g.u, wv = this.wave, W = g.W, fy = g.floorY;
    ctx.save();
    // the wet band never moves: painted once per size into a layer of device pixels
    const transform = ctx.getTransform(), sc = Math.abs(transform.a);
    const y0 = Math.floor(fy - 2 * u), y1 = Math.ceil(fy + wv.reachMax + 8 * u);
    let band = this._band;
    if (!band || band.sc !== sc || band.reach !== wv.reachMax || band.W !== W || band.y0 !== y0) {
      const art = document.createElement('canvas');
      art.width = Math.round(W * sc); art.height = Math.round((y1 - y0) * sc);
      const c = art.getContext('2d');
      c.setTransform(sc, 0, 0, sc, 0, -y0 * sc);
      c.fillStyle = 'rgba(110,75,40,0.16)';
      c.beginPath(); c.moveTo(0, fy);
      for (let x = 0; x <= W + 10 * u; x += 10 * u) c.lineTo(x, fy + wv.reachMax + Math.sin(x * 0.03) * 4 * u);
      c.lineTo(W, fy); c.closePath(); c.fill();
      c.setLineDash([7 * u, 6 * u]); c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 2 * u;
      c.beginPath();
      for (let x = 0; x <= W + 10 * u; x += 10 * u) c.lineTo(x, fy + wv.reachMax + Math.sin(x * 0.03) * 4 * u);
      c.stroke();
      art.addEventListener('contextlost', () => { this._band = null; });
      band = this._band = { art, sc, reach: wv.reachMax, W, y0 };
    }
    const unshifted = !transform.b && !transform.c && !transform.e && !transform.f &&
      transform.a > 0 && transform.d === sc;
    const strip = 9 * Math.min((fy - HUD_H) / 120, (W * 0.5) / 135, u * 1.6);
    const back = wv.fade < 1 ? 0 : strip * (1 - clamp(wv.k * 6, 0, 1));
    const front = fy + wv.reach - back - (2 + 3 * wv.k) * u;
    // The advancing water is opaque. Leave a margin for antialiasing and
    // the rounding used by stamp(), and skip the wet sand it covers.
    const covered = wv.reach > 1 && unshifted && ctx.globalAlpha === 1 && ctx.globalCompositeOperation === 'source-over'
      ? clamp(Math.floor((front - y0) * sc) - 2, 0, band.art.height) : 0;
    if (covered) {
      const { width, height } = band.art, rows = height - covered;
      if (rows) {
        ctx.resetTransform();
        ctx.drawImage(band.art, 0, covered, width, rows, 0, Math.round(y0 * sc) + covered, width, rows);
        ctx.setTransform(transform);
      }
    } else stamp(ctx, band.art, 0, y0, band.art.width / sc, band.art.height / sc);
    if (wv.phase === 'warn') {
      const k = 1 - wv.t / 1.5, hgt = (6 + k * 20) * u;
      // the crest swells out of the sea over 0.3 s, always in the full colour of the water
      const up = clamp(k * 1.5 / 0.3, 0, 1);
      const crest = (x) => fy - hgt * up * (0.75 + 0.25 * Math.sin(x * 0.04 + t * 4));
      ctx.beginPath();
      for (let x = 0; x <= W + 8 * u; x += 8 * u) ctx.lineTo(x, crest(x));
      for (let x = W + 8 * u; x >= -8 * u; x -= 8 * u) ctx.lineTo(x, fy + Math.sin(x * 0.035 + t * 3) * 2 * u);
      ctx.closePath(); ctx.fillStyle = WATER.sea; ctx.fill();
      ctx.beginPath();
      for (let x = 0; x <= W + 8 * u; x += 8 * u) ctx.lineTo(x, crest(x));
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3 * u; ctx.stroke();
      ctx.beginPath();
      for (let x = 0; x <= W + 8 * u; x += 8 * u) ctx.lineTo(x, fy + Math.sin(x * 0.035 + t * 3) * 2 * u);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.2 * u; ctx.stroke();
      // which way the water will carry
      const bx = 34 * u, by = fy - 36 * u, r = 15 * u;
      disc(ctx, bx, by, r, '#2E9DB8', '#FFFFFF', 2.4 * u);
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3.4 * u; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const d = wv.dir;
      ctx.beginPath(); ctx.moveTo(bx - d * r * 0.5, by); ctx.lineTo(bx + d * r * 0.5, by); ctx.moveTo(bx + d * r * 0.1, by - r * 0.4); ctx.lineTo(bx + d * r * 0.5, by); ctx.lineTo(bx + d * r * 0.1, by + r * 0.4); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (wv.reach > 1) this._drawWater(ctx, t, strip, back);
    ctx.restore();
  }

  // The water runs out of the sea: the same turquoise, opaque (a see-through blue turns grey over the
  // orange sand), so while it comes in it grows, it does not fade. It covers the dry strip under the
  // sea too; the crest that announced it sinks into it, and at the end it all runs back to the sea.
  _drawWater(ctx, t, strip, back) {
    const g = this.g, u = g.u, wv = this.wave, W = g.W, fy = g.floorY, st = 8 * u;
    const sink = 26 * u * (1 - ease(wv.fade));                                    // what is left of the crest
    const top = (x) => fy - Math.max(strip, sink * (0.75 + 0.25 * Math.sin(x * 0.04 + t * 4)));
    const edge = (x, k = 1) => fy - back + wv.reach * k + Math.sin(x * 0.035 + t * 3 + (1 - k) * 5) * (2 + 3 * wv.k) * u;
    const line = (f) => { ctx.beginPath(); for (let x = 0; x <= W + st; x += st) ctx.lineTo(x, f(x)); };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // one depth from the sea to the front: the shallows by the shore deepen as the water comes over
    // them (over the sea it may be see-through, turquoise on turquoise), then it only gets lighter
    const deep = mixHex(WATER.sea, WATER.deep, ease(clamp(wv.k * 1.5, 0, 1))), over = strip * 3.2;
    this._fillWater(ctx, top, edge, fy - strip, fy + wv.reach, deep, (fy - back + wv.reach) - (2 + 3 * wv.k) * u);
    const g2 = ctx.createLinearGradient(0, fy - over, 0, fy - strip * 1.35);
    g2.addColorStop(0, deep + '00'); g2.addColorStop(1, deep);
    ctx.fillStyle = g2; ctx.fillRect(0, fy - over, W, over - strip + 1);
    line(top); for (let x = W + st; x >= -st; x -= st) ctx.lineTo(x, edge(x));
    ctx.closePath();
    ctx.save(); ctx.clip();
    // lines of foam and glints inside
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2.4 * u;
    for (const k of [0.36, 0.7]) { ctx.setLineDash([(46 + 30 * k) * u, 26 * u, 18 * u, 34 * u]); ctx.lineDashOffset = -wv.dir * t * 26 * u + k * 90 * u; line(x => edge(x, k)); ctx.stroke(); }
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.8 * u; ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const x = ((rnd(i + 40) * W + wv.dir * t * 14 * u) % W + W) % W, y = fy + wv.reach * (0.08 + rnd(i + 60) * 0.76), w = (5 + rnd(i) * 7) * u;
      ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x, y - 3 * u, x + w, y);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 18 * u; line(x => edge(x)); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5 * u; line(x => edge(x)); ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    for (let i = 0; i < 22; i++) {
      const x = rnd(i + wv.n * 7) * W, y = edge(x) - (6 + rnd(i + 3) * 9) * u, r = (1.4 + rnd(i) * 1.8) * u;
      ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU);
    }
    ctx.fill();
    // rings on the water around whoever stands in it
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2 * u;
    for (const h of g.hamsters) {
      if (!(h._ride > 0) || h === g.grabbedHamster) continue;
      if (h.y + h.radius * 0.68 > edge(h.x) - 3 * u) continue;   // (the water has already left it)
      const y = h.y + h.radius * 0.68, q = 1.02 + 0.06 * Math.sin(t * 5 + h.x * 0.05);
      ctx.beginPath(); ctx.ellipse(h.x, y, h.radius * q, h.radius * 0.3 * q, 0, 0, TAU); ctx.stroke();
    }
  }

  // The shape between top(x) and edge(x) in a gradient from `deep` (down to 35 % of y0…y1) to the
  // rim colour at y1. A software rasterizer pays for a gradient in every pixel of the big shape, so
  // only the wavy bottom (below `low`, the highest the edge gets) is a gradient fill: above the 35 %
  // the water is one plain colour, and the rows between are a column of the gradient painted once a
  // frame and stretched across the screen on whole device pixels (a plain copy).
  _fillWater(ctx, top, edge, y0, y1, deep, low) {
    const g = this.g, W = g.W, st = 8 * g.u, m = ctx.getTransform();
    const gradient = (c) => {
      const gr = c.createLinearGradient(0, y0, 0, y1);
      gr.addColorStop(0, deep); gr.addColorStop(0.35, deep); gr.addColorStop(1, WATER.rim);
      return gr;
    };
    const line = (f) => { ctx.beginPath(); for (let x = 0; x <= W + st; x += st) ctx.lineTo(x, f(x)); };
    const dA = Math.ceil((y0 + (y1 - y0) * 0.35) * m.d + m.f), dB = Math.floor(low * m.d + m.f), rows = dB - dA;
    if (m.b || m.c || !(m.a > 0) || !(m.d > 0) || rows < 8) {
      line(top); for (let x = W + st; x >= -st; x -= st) ctx.lineTo(x, edge(x));
      ctx.closePath(); ctx.fillStyle = gradient(ctx); ctx.fill();
      return;
    }
    const yA = (dA - m.f) / m.d, yB = (dB - m.f) / m.d;   // (whole device rows: no antialiased seams)
    line(top); ctx.lineTo(W + st, yA); ctx.lineTo(-st, yA); ctx.closePath();
    ctx.fillStyle = deep; ctx.fill();
    const cv = this._shadeCv ||= document.createElement('canvas');
    if (cv.width !== 1 || cv.height < rows) { cv.width = 1; cv.height = rows; }
    const c = cv.getContext('2d');
    c.setTransform(1, 0, 0, m.d, 0, m.f - dA);
    c.fillStyle = gradient(c);
    c.fillRect(0, yA, 1, yB - yA);
    const xl = Math.max(0, Math.floor(m.e - st * m.a)), xr = Math.min(ctx.canvas.width, Math.ceil(m.e + (W + st) * m.a));
    ctx.save();
    ctx.resetTransform();
    ctx.imageSmoothingEnabled = false;
    if (xr > xl) ctx.drawImage(cv, 0, 0, 1, rows, xl, dA, xr - xl, rows);
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(-st, yB); ctx.lineTo(W + st, yB);
    for (let x = W + st; x >= -st; x -= st) ctx.lineTo(x, edge(x));
    ctx.closePath(); ctx.fillStyle = gradient(ctx); ctx.fill();
  }

  // the visible beat: coloured light pools, a ring on the stage and a row of lamps on the wall
  _drawBeat(ctx, t) {
    const g = this.g, u = g.u, b = this.beat, W = g.W, H = g.H, fy = g.floorY, fh = H - fy;
    const cols = ['255,111,174', '95,216,234', '255,211,77'];
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    [[0.22, 0.38], [0.62, 0.62], [0.3, 0.82]].forEach(([fx, fyk], i) => {
      const x = W * fx, y = fy + fh * fyk, r = 78 * u, col = cols[(i + b.n) % 3];
      const gr = ctx.createRadialGradient(x, y, 4 * u, x, y, r);
      gr.addColorStop(0, `rgba(${col},${0.10 + 0.10 * b.pulse})`); gr.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.5, 0, 0, TAU); ctx.fill();
    });
    ctx.restore();
    // the ring in the middle of the stage: it flashes on every beat, a wave runs out of it
    const cx = W * 0.46, cy = fy + fh * 0.52, R0 = 54 * u, k = 1 - b.pulse;
    ctx.save();
    ctx.beginPath(); ctx.ellipse(cx, cy, R0, R0 * 0.45, 0, 0, TAU);
    ctx.strokeStyle = b.big > 0 ? `rgba(255,211,77,${0.5 + 0.5 * b.big})` : `rgba(255,255,255,${0.22 + 0.4 * b.pulse})`; ctx.lineWidth = 4 * u; ctx.stroke();
    if (b.pulse > 0) {
      const big = b.big > 0.5, R = R0 + k * (big ? 190 : 110) * u;
      ctx.beginPath(); ctx.ellipse(cx, cy, R, R * 0.45, 0, 0, TAU);
      ctx.strokeStyle = big ? `rgba(255,211,77,${b.pulse * 0.85})` : `rgba(140,230,255,${b.pulse * 0.6})`; ctx.lineWidth = (big ? 6 : 3.5) * u; ctx.stroke();
    }
    ctx.restore();
    // the lamps: one more lights up with every beat, the eighth (the star) is the big beat
    const { x0, x1, y } = this._meter(), step = (x1 - x0) / 8;
    const pos = b.n % 8;
    rr(ctx, x0 - 6 * u, y - 13 * u, x1 - x0 + 6 * u, 26 * u, 13 * u); paint(ctx, 'rgba(20,14,40,0.75)', 'rgba(255,255,255,0.25)', 1.4 * u);
    for (let i = 1; i <= 8; i++) {
      const x = x0 + (i - 0.5) * step;
      const lit = b.big > 0 ? true : i <= pos;
      if (i < 8) disc(ctx, x, y, Math.min(6.5 * u, step * 0.32), lit ? `rgb(${cols[i % 3]})` : 'rgba(255,255,255,0.16)');
      else {
        const r = Math.min(11 * u, step * 0.55) * (b.big > 0 ? 1 + b.big * 0.3 : pos === 7 ? 1 + Math.abs(Math.sin(t * 10)) * 0.15 : 1);
        ctx.beginPath();
        for (let q = 0; q < 10; q++) { const a = -Math.PI / 2 + q * Math.PI / 5, rq = q % 2 ? r * 0.5 : r; ctx.lineTo(x + Math.cos(a) * rq, y + Math.sin(a) * rq); }
        ctx.closePath(); paint(ctx, lit || pos === 7 ? '#FFD34D' : 'rgba(255,255,255,0.2)', '#B07A12', 1.2 * u);
      }
    }
  }

  // the setlist on the wall: who goes home first, second and third
  _drawSetlist(ctx, t) {
    const g = this.g, u = g.u, c = this.concert, n = c.stars.length;
    const w = n * 50 * u + 10 * u, h = 40 * u;
    // the opening hint must not hide the order: step aside (to its right if there is room, else below it)
    // Leave room between the set list and the meter for the big-beat announcement.
    let x0 = 12 * u, y0 = this._meter().top - h - 46 * u;
    const hb = g.hintBox;
    if (hb && x0 < hb.x + hb.w && hb.x < x0 + w && y0 < hb.y + hb.h && hb.y < y0 + h) {
      if (hb.x + hb.w + 10 * u + w < g.home.x - 8 * u) x0 = hb.x + hb.w + 10 * u; else y0 = hb.y + hb.h + 6 * u;
    }
    const sl = this._sl || (this._sl = { x: x0, y: y0 });
    sl.x += (x0 - sl.x) * 0.2; sl.y += (y0 - sl.y) * 0.2;
    x0 = sl.x; y0 = sl.y;
    rr(ctx, x0, y0, w, h, 10 * u); paint(ctx, 'rgba(20,14,40,0.85)', '#FFD34D', 2 * u);
    c.stars.forEach((h2, i) => {
      const x = x0 + 10 * u + i * 50 * u, cy = y0 + h / 2, done = h2.state === 'home';
      starBadge(ctx, x + 9 * u, cy, 9 * u, i + 1, u, c.next === i + 1);
      ctx.save(); ctx.translate(x + 30 * u, cy + 9 * u);
      ctx.beginPath(); ctx.rect(-14 * u, -26 * u, 28 * u, 26 * u); ctx.clip();
      h2.drawPeek(ctx, null, 11 * u, t);
      ctx.restore();
      if (done) {
        ctx.strokeStyle = '#7CF2B0'; ctx.lineWidth = 3.4 * u; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x + 20 * u, cy); ctx.lineTo(x + 27 * u, cy + 7 * u); ctx.lineTo(x + 40 * u, cy - 8 * u); ctx.stroke();
      }
    });
  }

  items(items, ctx, t, grabbed, outfit) {
    const g = this.g, u = g.u;
    for (const l of this.lanterns) items.push({ y: l.y, draw: () => drawLantern(ctx, l, u, t) });
    if (this.concert) for (const r of this.concert.risers) {
      items.push({ y: r.y, draw: () => { drawRiser(ctx, r.x, r.y, u, r.n, false); if (r.on) drawStanding(ctx, r.h, outfit, t); } });
    }
    if (this.crowd) items.push({ y: g.H + 999, draw: () => drawCrowd(ctx, g, t, this.beat, this.cheer) });
    const cr = this.crab;
    if (cr) items.push({ y: cr.y + cr.r * 0.5, draw: () => drawCrab(ctx, cr, u, t, g.grabbedHamster) });
    if (this.wave) for (const h of g.hamsters) {
      if (h.type === 'surfar' && h._ride > 0 && h.state !== 'grabbed' && h.state !== 'home' && h.isVisible()) items.push({ y: h.y + h.radius * 0.68 - 0.01, draw: () => drawBoard(ctx, h, u) });
    }
  }

  // Lights out: the lost hamsters stay easy to find. The light follows the whole body, so the
  // ears of a standing one are not left in the dark.
  hamsterHole(holes, h, veil) {
    const r = h.radius, top = h.topY, bottom = h.y - h.lift + r * 0.75, half = (bottom - top) / 2;
    holes.push({ x: h.x, y: top + half, rx: r * 1.6, ry: half * 1.5, k: Math.max(veil, 0.68), flat: 0.8 });
  }

  lightHoles(holes) {
    const u = this.g.u;
    // whoever hides behind a cube: light on the ears and eyes above it, not only on its front
    if (this.lanterns.length) for (const h of this.g.hamsters) {
      const s = h.state === 'hiding' && h.inHouse;
      if (!s || s.skin !== 'cube' || (s.rollK || 0) >= 0.05) continue;
      const side = cubeSide(s);
      holes.push({ x: s.px + side * 0.05, y: s.py - side * 1.28, rx: side * 0.76, ry: side * 0.6, k: 0.88, flat: 0.74 });
    }
    for (const l of this.lanterns) {
      if (l.k > 0) holes.push({ x: l.x, y: l.y - 30 * u, rx: 130 * u * l.k, ry: 104 * u * l.k, k: 0.95 * l.k });
      else holes.push({ x: l.x, y: l.y - 40 * u, rx: 24 * u, ry: 26 * u, k: 0.45 });
    }
    for (const j of this.jacks) if (j.state === 'warn') holes.push({ x: j.px, y: j.py - j.s * 0.2, rx: j.R, ry: j.R * 0.62, k: 0.5, flat: 0.7 });
  }

  drawOver(ctx, t) {
    const g = this.g, u = g.u;
    this._drawBigText(ctx);
    for (const j of this.jacks) {
      if (j.state !== 'warn') continue;
      // the warning badge above the box
      const x = j.px, y = j.py - j.s * 1.55 - Math.abs(Math.sin(t * 7)) * 4 * u, r = 13 * u;
      disc(ctx, x, y, r, '#FF8A3D', '#FFFFFF', 2.4 * u);
      ctx.fillStyle = '#FFFFFF';
      rr(ctx, x - 2.2 * u, y - 8 * u, 4.4 * u, 10 * u, 2 * u); ctx.fill();
      disc(ctx, x, y + 6 * u, 2.4 * u, '#FFFFFF');
    }
    const c = this.concert;
    if (c) for (const h of c.stars) {
      if (h.state === 'home' || h.state === 'carried' || h === g.grabbedHamster || !h.isVisible()) continue;
      const next = c.next === h.star;
      starBadge(ctx, h.x, h.y - h.lift - h.radius * 1.55 - (next ? Math.abs(Math.sin(t * 5)) * 4 * u : 0), 10 * u, h.star, u, next);
    }
  }

  state() {
    const g = this.g, c = this.concert;
    return {
      jacks: this.jacks.map(j => ({ state: j.state, x: j.px, y: j.py, R: j.R })),
      cubes: this.cubes.map(s => ({ away: !!s.away, x: s.px, y: s.py })),
      lanterns: this.lanterns.map(l => ({ x: l.x, y: l.y - 34 * g.u, on: l.on })),
      darkMul: this.darkMul,
      beat: this.beat ? { n: this.beat.n, P: this.beat.P } : null,
      statue: g.statue,
      concert: c ? { next: c.next, stars: c.stars.map(h => h.id), seated: c.risers.filter(r => r.on).map(r => r.n) } : null,
      crowdTop: this.crowd ? g.H - CROWD_H * g.u : null,
      wave: this.wave ? { phase: this.wave.phase, n: this.wave.n, dir: this.wave.dir, reach: this.wave.reach, reachMax: this.wave.reachMax } : null,
      crab: this.crab ? { x: this.crab.x, y: this.crab.y, r: this.crab.r, reach: this.crab.reach, warn: this.crab.warn, hide: this.crab.hide, state: this.crab.state } : null,
      stats: { ...this.stats, starOrder: [...this.stats.starOrder], released: [...this.stats.released] },
    };
  }
}

// ═════════════════════════ Sounds ═════════════════════════
// (our own little groove: a kick, a hi-hat and a bass line, played only while a level runs)
let bassStep = 0;
const BASS = [110, 110, 146.8, 130.8, 110, 164.8, 146.8, 130.8];
addSfx('beatKick', (ac, tone) => { tone({ f0: 150, f1: 48, dur: 0.16, vol: 0.2 }); tone({ f0: BASS[bassStep % 8], dur: 0.26, vol: 0.06, type: 'triangle' }); });
addSfx('beatHat', (ac, tone, noise) => { noise({ dur: 0.05, vol: 0.07, freq: 7200 }); tone({ f0: BASS[bassStep % 8], dur: 0.22, vol: 0.05, type: 'triangle' }); });
addSfx('beatBig', (ac, tone, noise) => {
  tone({ f0: 160, f1: 45, dur: 0.22, vol: 0.24 }); noise({ dur: 0.35, vol: 0.1, freq: 5200 });
  [440, 554.4, 659.3].forEach((f, i) => tone({ f0: f, dur: 0.3, vol: 0.06, type: 'triangle', at: i * 0.015 }));
});
addSfx('waveWarn', (ac, tone, noise) => { noise({ dur: 0.9, vol: 0.06, freq: 500 }); noise({ dur: 0.6, vol: 0.05, freq: 900, at: 0.5 }); });
addSfx('waveSurge', (ac, tone, noise) => { noise({ dur: 1.0, vol: 0.12, freq: 1300 }); noise({ dur: 0.7, vol: 0.07, freq: 2600, at: 0.2 }); });
addSfx('crab', (ac, tone) => { for (let i = 0; i < 3; i++) tone({ f0: 1500, f1: 1100, dur: 0.035, vol: 0.09, type: 'square', at: i * 0.11 }); });
addSfx('crabPinch', (ac, tone) => { tone({ f0: 1700, f1: 900, dur: 0.06, vol: 0.12, type: 'square' }); tone({ f0: 420, f1: 260, dur: 0.18, vol: 0.12, type: 'triangle', at: 0.06 }); });
addSfx('cheer', (ac, tone, noise) => { for (let i = 0; i < 4; i++) noise({ dur: 0.18, vol: 0.06, freq: 1400 + i * 500, at: i * 0.07 }); tone({ f0: 900, f1: 1500, dur: 0.25, vol: 0.05, at: 0.1 }); });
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
  t_tanecnik: { pose: 'stand', eyes: 'happy', mouth: 'grin', extra(c, w, h, layer) {
    if (layer === 'under') {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(255,111,174,0.45)'); g.addColorStop(1, 'rgba(255,111,174,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(w / 2 - 8, 0); c.lineTo(w / 2 + 8, 0); c.lineTo(w / 2 + 40, h); c.lineTo(w / 2 - 40, h); c.closePath(); c.fill();
      return;
    }
    c.strokeStyle = '#FF6FAE'; c.lineWidth = 2.5; c.lineCap = 'round';
    for (const d of [-1, 1]) { c.beginPath(); c.arc(w / 2 + d * 30, h * 0.42, 10, d > 0 ? -1.2 : Math.PI - 0.6, d > 0 ? 0.6 : Math.PI + 1.2); c.stroke(); }
  } },
  m_socha: { pose: 'stand', eyes: 'happy', mouth: 'grin', extra(c, w, h, layer) {
    if (layer !== 'under') return;
    c.strokeStyle = 'rgba(255,211,77,0.9)'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(w / 2, h * 0.86, 38, 9, 0, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(255,211,77,0.45)'; c.beginPath(); c.ellipse(w / 2, h * 0.86, 48, 12, 0, 0, TAU); c.stroke();
  } },
  t_surfar: { side: true, mouth: 'grin', extra(c, w, h, layer) {
    if (layer !== 'under') return;
    c.fillStyle = 'rgba(95,200,215,0.55)'; c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= w; x += 4) c.lineTo(x, h * 0.84 + Math.sin(x * 0.12) * 3);
    c.lineTo(w, h); c.closePath(); c.fill();
    c.save(); c.translate(w / 2 - 2, h * 0.79); c.rotate(-0.06);
    c.beginPath(); c.ellipse(0, 0, 40, 7, 0, 0, TAU); c.fillStyle = '#FFC857'; c.fill(); c.strokeStyle = '#B07A12'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = '#F2786C'; c.fillRect(-26, -1.5, 52, 3); c.restore();
  } },
  m_vlna: { side: true, mouth: 'tongue', extra(c, w, h, layer) {
    if (layer !== 'over') return;
    c.fillStyle = 'rgba(95,200,215,0.7)'; c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= w; x += 4) c.lineTo(x, h * 0.8 + Math.sin(x * 0.1) * 4);
    c.lineTo(w, h); c.closePath(); c.fill();
    c.strokeStyle = '#FFFFFF'; c.lineWidth = 2.5; c.beginPath();
    for (let x = 0; x <= w; x += 4) c.lineTo(x, h * 0.8 + Math.sin(x * 0.1) * 4);
    c.stroke();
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
