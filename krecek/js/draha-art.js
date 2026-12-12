// Art of the course builder: a hamster cage painted in the same hand as the
// furry hamster — wood with grain, cardboard, clear plastic, steel and rope,
// lit from the top left, every part casting a soft shadow on the back wall.
// Parts are drawn in cell units (x right, y down, walking surface on y = 0),
// rendered once into sprites and blitted; moving parts are redrawn per frame.
import { drawHamster, drawHamsterFront, VARIANTS } from './hamster.js';
import { sunSeed } from './fur.js';
import { FLOOR, bedding, rightRow, sampleRun, tileId } from './draha-physics.js';

export const boardHeight = ({ rows }) => rows + 0.53;
// The runner is always Semínko, the blue-grey dwarf hamster. Next to all the
// warm wood its sapphire coat read as plain grey-brown, so the cage has its own
// cooler slate coat; the hamsters of the main game keep theirs.
export const SEMINKO = { ...VARIANTS.find(variant => variant.id === 'sapphire'), id: 'slate',
  fur: '#748EB1', mantle: '#8194B3', furTop: '#637593', band: '#B5C8DF', stripe: '#2D3C56', line: '#526887', belly: '#F3F8FF' };
const HAMSTER_RADIUS = 0.40;
const HOUSE_EXIT_OFFSET = 1.16;
const TAU = Math.PI * 2;
const INK = 'rgba(92,58,34,.62)';
const WOOD = { hi: '#fbe3b4', light: '#efc98e', mid: '#dcab6c', dark: '#bd884e', grain: '143,95,54' };
const DARKWOOD = { hi: '#e3b98a', light: '#cf9c68', mid: '#b47d4c', dark: '#96623a', grain: '110,68,38' };
const PALEWOOD = { hi: '#fff1cf', light: '#f8ddb0', mid: '#ebc890', dark: '#d2a56c', grain: '170,122,74' };

const rng = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function grad(ctx, x0, y0, x1, y1, stops) {
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([at, color]) => gradient.addColorStop(at, color));
  return gradient;
}

function line(ctx, points, color, width, close = false) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  if (close) ctx.closePath();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.stroke();
}

function fill(ctx, points, color) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function oval(ctx, x, y, rx, ry, color, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
}

function box(ctx, x, y, w, h, radius, color, stroke = INK, width = 0.014) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = color;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}

// Fine grain lines inside the current clip; the wood runs along x from 0 to len.
function grain(ctx, len, th, rand, tone, count = Math.max(2, Math.round(th / 0.034))) {
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const y = th * (0.24 + 0.7 * i / count + (rand() - 0.5) * 0.08);
    const a = rand() * len * 0.35;
    const b = Math.min(len, a + len * (0.35 + rand() * 0.6));
    ctx.beginPath();
    ctx.moveTo(a, y);
    ctx.bezierCurveTo(a + (b - a) * 0.3, y + (rand() - 0.5) * th * 0.22, a + (b - a) * 0.7, y + (rand() - 0.5) * th * 0.22, b, y + (rand() - 0.5) * th * 0.1);
    ctx.strokeStyle = `rgba(${tone.grain},${0.22 + rand() * 0.3})`;
    ctx.lineWidth = 0.007 + rand() * 0.008;
    ctx.stroke();
  }
}

// A wooden board whose top face runs from (x1, y1) to (x2, y2).
function board(ctx, x1, y1, x2, y2, th = 0.15, { seed = 7, tone = WOOD, knot = true } = {}) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const rand = rng(seed);
  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(Math.atan2(y2 - y1, x2 - x1));
  const radius = Math.min(0.03, th * 0.28);
  ctx.beginPath();
  ctx.roundRect(0, 0, len, th, radius);
  ctx.fillStyle = grad(ctx, 0, 0, 0, th, [[0, tone.hi], [0.2, tone.light], [0.68, tone.mid], [1, tone.dark]]);
  ctx.fill();
  ctx.save();
  ctx.clip();
  grain(ctx, len, th, rand, tone);
  if (knot && len > 0.6 && th > 0.1 && rand() < 0.7) {
    const kx = len * (0.22 + rand() * 0.56);
    const ky = th * (0.5 + rand() * 0.15);
    oval(ctx, kx, ky, 0.035, th * 0.17, `rgba(${tone.grain},.42)`);
    oval(ctx, kx, ky, 0.016, th * 0.08, `rgba(${tone.grain},.7)`);
  }
  ctx.fillStyle = `rgba(${tone.grain},.3)`;
  ctx.fillRect(0, 0, Math.min(0.022, len * 0.1), th);
  ctx.fillRect(len - Math.min(0.022, len * 0.1), 0, 0.03, th);
  ctx.fillStyle = 'rgba(255,250,230,.5)';
  ctx.fillRect(0, 0.006, len, th * 0.1);
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(0, 0, len, th, radius);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.014;
  ctx.stroke();
  ctx.restore();
}

function nail(ctx, x, y, r = 0.016) {
  oval(ctx, x, y, r, r, '#8d7763');
  oval(ctx, x - r * 0.3, y - r * 0.3, r * 0.42, r * 0.42, 'rgba(255,255,255,.6)');
}

// A round pole or dowel from (x, y0) down to (x, y1), lit from the left.
function pole(ctx, x, y0, y1, w, tone = WOOD, seed = 3) {
  const rand = rng(seed);
  ctx.save();
  ctx.translate(x - w / 2, y0);
  const h = y1 - y0;
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, w * 0.3);
  ctx.fillStyle = grad(ctx, 0, 0, w, 0, [[0, tone.mid], [0.28, tone.hi], [0.62, tone.mid], [1, tone.dark]]);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.rotate(Math.PI / 2);
  ctx.translate(0, -w);
  grain(ctx, h, w, rand, tone, 2);
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.013;
  ctx.stroke();
  ctx.restore();
}

function rope(ctx, points, width, color = '#d2ad77') {
  line(ctx, points, 'rgba(92,58,34,.55)', width + 0.016);
  line(ctx, points, color, width);
  ctx.setLineDash([width * 0.55, width * 0.9]);
  line(ctx, points, 'rgba(126,86,48,.6)', width * 0.8);
  ctx.setLineDash([]);
}

function steel(ctx, points, width) {
  line(ctx, points, '#4f5961', width + 0.012);
  line(ctx, points, '#9ba5ad', width);
  line(ctx, points.map(([x, y]) => [x - width * 0.12, y - width * 0.22]), '#eef2f4', width * 0.32);
}

function cog(ctx, x, y, radius, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8;
    for (const [da, r] of [[-0.2, 0.8], [-0.13, 1.16], [0.13, 1.16], [0.2, 0.8]]) {
      ctx.lineTo(Math.cos(a + da) * radius * r, Math.sin(a + da) * radius * r);
    }
  }
  ctx.closePath();
  ctx.fillStyle = grad(ctx, -radius, -radius, radius, radius, [[0, DARKWOOD.hi], [1, DARKWOOD.dark]]);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.013;
  ctx.stroke();
  oval(ctx, 0, 0, radius * 0.42, radius * 0.42, WOOD.light);
  ctx.stroke();
  ctx.restore();
  nail(ctx, x, y, radius * 0.16);
}

function seedOnPlank(ctx) {
  const glow = ctx.createRadialGradient(0.5, -0.24, 0.04, 0.5, -0.24, 0.46);
  glow.addColorStop(0, 'rgba(255,224,120,.62)');
  glow.addColorStop(0.55, 'rgba(255,214,110,.22)');
  glow.addColorStop(1, 'rgba(255,214,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, -0.72, 1, 0.74);
  oval(ctx, 0.5, -0.012, 0.2, 0.028, 'rgba(92,58,34,.3)');
  ctx.save();
  ctx.translate(0.5, -0.245);
  ctx.rotate(0.42);
  sunSeed(ctx, 0.56);
  ctx.restore();
  for (const [x, y, r] of [[0.21, -0.5, 0.022], [0.8, -0.42, 0.017], [0.74, -0.6, 0.012]]) {
    line(ctx, [[x - r * 2, y], [x + r * 2, y]], 'rgba(255,250,225,.95)', r * 0.7);
    line(ctx, [[x, y - r * 2], [x, y + r * 2]], 'rgba(255,250,225,.95)', r * 0.7);
  }
}

function house(ctx, flip) {
  // walls of upright boards
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.translate(0.13 + i * 0.148, -0.5);
    ctx.rotate(Math.PI / 2);
    board(ctx, 0, -0.148, 0.5, -0.148, 0.148, { seed: 21 + i * 7, tone: PALEWOOD, knot: i === 3 });
    ctx.restore();
  }
  ctx.fillStyle = grad(ctx, 0, -0.5, 0, 0, [[0, 'rgba(92,58,34,.3)'], [0.22, 'rgba(92,58,34,0)'], [0.8, 'rgba(92,58,34,0)'], [1, 'rgba(92,58,34,.16)']]);
  ctx.fillRect(0.13, -0.5, 0.74, 0.5);
  // arched door with a dark, warm inside
  const doorX = flip ? 0.52 : 0.48;
  ctx.beginPath();
  ctx.moveTo(doorX - 0.17, 0);
  ctx.lineTo(doorX - 0.17, -0.2);
  ctx.arc(doorX, -0.2, 0.17, Math.PI, 0);
  ctx.lineTo(doorX + 0.17, 0);
  ctx.closePath();
  ctx.fillStyle = grad(ctx, doorX - 0.17, 0, doorX + 0.17, 0, [[0, '#3d2a22'], [0.6, '#5d4031'], [1, '#77533c']]);
  ctx.fill();
  ctx.strokeStyle = '#c99862';
  ctx.lineWidth = 0.03;
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.011;
  ctx.stroke();
  oval(ctx, doorX, -0.03, 0.13, 0.03, 'rgba(240,214,160,.5)');
  // roof: two red boards with a pale ridge
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(0.5, -0.725);
    ctx.scale(side, 1);
    ctx.rotate(0.50);
    const roof = { hi: '#f0a39a', light: '#dd7f78', mid: '#c9605f', dark: '#a8484c', grain: '120,40,46' };
    board(ctx, -0.03, 0, 0.54, 0, 0.095, { seed: 33 + side, tone: roof, knot: false });
    for (const x of [0.13, 0.27, 0.41]) line(ctx, [[x, 0.012], [x, 0.085]], 'rgba(120,40,46,.4)', 0.01);
    ctx.restore();
  }
  oval(ctx, 0.5, -0.705, 0.04, 0.04, '#f6d9a4');
  line(ctx, [[0.46, -0.705], [0.54, -0.705]], INK, 0.008);
  // painted arrow: the way the hamster sets off
  ctx.save();
  if (flip) { ctx.translate(1, 0); ctx.scale(-1, 1); }
  const arrow = [[0.70, -0.325], [0.79, -0.325], [0.79, -0.37], [0.87, -0.29], [0.79, -0.21], [0.79, -0.255], [0.70, -0.255]];
  fill(ctx, arrow, '#fff6dc');
  line(ctx, arrow, 'rgba(150,64,70,.9)', 0.016, true);
  ctx.restore();
  board(ctx, 0.004, 0, 0.996, 0, 0.15, { seed: 5 });
}

function progress(effect, tick) {
  return effect ? clamp((tick - effect.start) / effect.duration, 0, 1) : 0;
}

function ladder(ctx, dy) {
  const top = Math.min(0, dy);
  const bottom = Math.max(0, dy);
  board(ctx, dy < 0 ? 0.004 : 0.35, bottom, dy < 0 ? 0.65 : 0.996, bottom, 0.15, { seed: 41, knot: false });
  board(ctx, dy < 0 ? 0.35 : 0.004, top, dy < 0 ? 0.996 : 0.65, top, 0.15, { seed: 43, knot: false });
  for (let y = top + 0.1; y < bottom + 0.05; y += 0.2) {
    ctx.fillStyle = grad(ctx, 0, y - 0.03, 0, y + 0.035, [[0, WOOD.hi], [0.5, WOOD.mid], [1, WOOD.dark]]);
    ctx.beginPath();
    ctx.roundRect(0.3, y - 0.03, 0.4, 0.062, 0.03);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.012;
    ctx.stroke();
    ctx.fillStyle = 'rgba(92,58,34,.22)';
    ctx.fillRect(0.335, y - 0.02, 0.03, 0.05);
  }
  for (const x of [0.29, 0.71]) pole(ctx, x, top - 0.14, bottom + 0.16, 0.085, WOOD, x * 100);
}

const WHEEL = { x: 0.5, y: -0.435, r: 0.415 };

function wheel(ctx, turn, leftGear, layer) {
  const { x, y, r } = WHEEL;
  if (layer === 'front') {   // the near edge of the running track
    ctx.beginPath();
    ctx.arc(x, y, r - 0.012, 0, TAU);
    ctx.strokeStyle = WOOD.hi;
    ctx.lineWidth = 0.026;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.013;
    ctx.stroke();
    return;
  }
  board(ctx, 0.004, 0, 0.996, 0, 0.15, { seed: 61 });
  for (const side of [-1, 1]) {   // the stand behind the wheel
    board(ctx, x + side * 0.035, y - 0.02, x + side * 0.31, 0.02, 0.07, { seed: 63 + side, tone: DARKWOOD, knot: false });
  }
  cog(ctx, leftGear ? 0.13 : 0.87, -0.135, 0.076, -turn * 2);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  // inside of the track, with little treads
  ctx.beginPath();
  ctx.arc(0, 0, r - 0.034, 0, TAU);
  ctx.strokeStyle = grad(ctx, -r, -r, r, r, [[0, WOOD.mid], [1, DARKWOOD.mid]]);
  ctx.lineWidth = 0.068;
  ctx.stroke();
  for (let i = 0; i < 18; i++) {
    const a = i * TAU / 18;
    line(ctx, [[Math.cos(a) * (r - 0.062), Math.sin(a) * (r - 0.062)], [Math.cos(a) * (r - 0.012), Math.sin(a) * (r - 0.012)]], 'rgba(110,68,38,.5)', 0.012);
  }
  ctx.beginPath();
  ctx.arc(0, 0, r - 0.068, 0, TAU);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.012;
  ctx.stroke();
  for (let i = 0; i < 6; i++) {   // spokes
    ctx.save();
    ctx.rotate(i * TAU / 6);
    board(ctx, 0.03, -0.024, r - 0.066, -0.024, 0.048, { seed: 71 + i, tone: PALEWOOD, knot: false });
    ctx.restore();
  }
  oval(ctx, 0, 0, 0.068, 0.068, DARKWOOD.light);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.013;
  ctx.stroke();
  ctx.restore();
  nail(ctx, x, y, 0.024);
}

function pulley(ctx, x, y, r, angle) {
  oval(ctx, x, y, r, r, DARKWOOD.dark);
  oval(ctx, x, y, r * 0.8, r * 0.8, grad(ctx, x - r, y - r, x + r, y + r, [[0, PALEWOOD.hi], [1, WOOD.mid]]));
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.013;
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = angle + i * TAU / 4;
    line(ctx, [[x + Math.cos(a) * r * 0.25, y + Math.sin(a) * r * 0.25], [x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7]], 'rgba(110,68,38,.6)', r * 0.2);
  }
  nail(ctx, x, y, r * 0.2);
}

const CABIN = { left: 0.15, right: 0.85, wall: 0.28 };
const CABIN_PAINT = { hi: '#a9cbe2', mid: '#7fa9c9', dark: '#5682a6', ink: 'rgba(44,72,104,.8)' };

function arrowMark(ctx, x, y, size, up) {
  const k = up ? -1 : 1;
  const shape = [[x, y + k * size * 0.55], [x - size * 0.5, y - k * size * 0.3], [x + size * 0.5, y - k * size * 0.3]];
  fill(ctx, shape, '#fff8e4');
  line(ctx, shape, 'rgba(44,72,104,.7)', 0.01, true);
}

// A little cabin on ropes between two rails; a wheel next door winds it up.
// Drawn for a lift rising to the right and mirrored for the other one.
function elevator(ctx, dy, f, connected, layer) {
  const top = Math.min(0, dy);
  const bottom = Math.max(0, dy);
  const height = bottom + (top - bottom) * f;
  const { left, right, wall } = CABIN;
  ctx.save();
  if (dy > 0) { ctx.translate(1, 0); ctx.scale(-1, 1); }
  if (layer === 'front') {   // the near wall of the cabin: the hamster sits behind it
    box(ctx, left, height - wall, right - left, wall + 0.05, 0.035,
      grad(ctx, 0, height - wall, 0, height + 0.05, [[0, CABIN_PAINT.hi], [0.3, CABIN_PAINT.mid], [1, CABIN_PAINT.dark]]), CABIN_PAINT.ink, 0.016);
    line(ctx, [[left + 0.04, height - wall + 0.035], [right - 0.04, height - wall + 0.035]], 'rgba(255,255,255,.55)', 0.016);
    for (const x of [left + 0.05, right - 0.05]) nail(ctx, x, height - 0.02, 0.014);
    arrowMark(ctx, 0.38, height - wall / 2 + 0.035, 0.17, true);
    arrowMark(ctx, 0.62, height - wall / 2 + 0.035, 0.17, false);
    ctx.restore();
    return;
  }
  const beam = top - 0.72;
  const hub = [0.5, top - 0.6];
  board(ctx, 0.004, bottom, 0.996, bottom, 0.15, { seed: 85, knot: false });
  board(ctx, 0.872, top, 0.996, top, 0.1, { seed: 83, knot: false });   // doorstep at the top
  for (const x of [0.11, 0.89]) steel(ctx, [[x, beam + 0.06], [x, bottom]], 0.032);
  // the winch: a belt from the wheel next door, a rope up the rail and over the pulley
  if (connected) {
    for (const y of [-0.048, 0.048]) rope(ctx, [[-0.13, bottom - 0.135 + y], [0.08, bottom - 0.135 + y * 0.8]], 0.02, '#b9a48c');
  }
  rope(ctx, [[0.06, bottom - 0.135], [0.06, beam + 0.1], [hub[0], hub[1] - 0.075]], 0.016, '#c09a66');
  pulley(ctx, 0.08, bottom - 0.135, 0.058, f * 26);
  board(ctx, 0.03, beam, 0.97, beam, 0.065, { seed: 81, tone: DARKWOOD, knot: false });
  // back of the cabin and the two ropes it hangs on
  for (const side of [-1, 1]) {
    rope(ctx, [[0.5 + side * (right - left - 0.08) / 2, height - wall - 0.02], [hub[0] + side * 0.075, hub[1]]], 0.018);
  }
  box(ctx, left + 0.02, height - wall - 0.04, right - left - 0.04, wall + 0.04, 0.03,
    grad(ctx, 0, height - wall, 0, height, [[0, '#6c93b4'], [1, '#476e92']]), CABIN_PAINT.ink, 0.012);
  board(ctx, left, height, right, height, 0.06, { seed: 87, tone: PALEWOOD, knot: false });
  pulley(ctx, hub[0], hub[1], 0.085, f * 13);
  ctx.restore();
}

const TUBE = { left: 0.1, right: 0.9, top: -0.62, bottom: 0.02, rx: 0.07 };

function tubePath(ctx, inset = 0) {
  const { left, right, top, bottom, rx } = TUBE;
  const cy = (top + bottom) / 2;
  const ry = (bottom - top) / 2;
  ctx.beginPath();
  ctx.ellipse(left, cy, rx - inset, ry, 0, -Math.PI / 2, Math.PI / 2);
  ctx.ellipse(right, cy, rx - inset, ry, 0, Math.PI / 2, -Math.PI / 2, true);
  ctx.closePath();
}

// A clear plastic pipe lying along the course: the mouths and the inside go
// behind the hamster, the wall and its yellow connector rings in front of it.
function pipe(ctx, layer) {
  const { left, right, top, bottom, rx } = TUBE;
  const cy = (top + bottom) / 2;
  const ry = (bottom - top) / 2;
  if (layer === 'back') {
    for (const x of [left, right]) {
      ctx.beginPath();
      ctx.ellipse(x, cy, rx, ry, 0, 0, TAU);
      ctx.fillStyle = 'rgba(70,150,150,.55)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(46,112,118,.8)';
      ctx.lineWidth = 0.014;
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(126,200,196,.32)';
    ctx.fillRect(left, top + 0.02, right - left, bottom - top - 0.04);
    return;
  }
  tubePath(ctx);
  ctx.fillStyle = grad(ctx, 0, top, 0, bottom, [[0, 'rgba(150,226,220,.62)'], [0.22, 'rgba(200,244,238,.30)'],
    [0.6, 'rgba(90,186,184,.26)'], [1, 'rgba(40,128,134,.62)']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(38,108,116,.85)';
  ctx.lineWidth = 0.016;
  ctx.stroke();
  line(ctx, [[0.32, top + 0.06], [0.68, top + 0.058]], 'rgba(255,255,255,.85)', 0.03);
  line(ctx, [[0.34, bottom - 0.07], [0.66, bottom - 0.07]], 'rgba(255,255,255,.3)', 0.02);
  for (const x of [left, right]) {   // near half of the rims
    ctx.beginPath();
    ctx.ellipse(x, cy, rx, ry, 0, x === left ? -Math.PI / 2 : Math.PI / 2, x === left ? Math.PI / 2 : -Math.PI / 2, x !== left);
    ctx.strokeStyle = 'rgba(214,248,244,.9)';
    ctx.lineWidth = 0.02;
    ctx.stroke();
  }
  for (const x of [0.25, 0.75]) {   // chunky rings where the pieces click together
    ctx.beginPath();
    ctx.roundRect(x - 0.06, top - 0.05, 0.12, bottom - top + 0.085, 0.035);
    ctx.fillStyle = grad(ctx, 0, top - 0.05, 0, bottom + 0.035, [[0, '#ffe9a6'], [0.25, '#f7c655'], [0.7, '#e6a436'], [1, '#bf7f24']]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(128,80,22,.85)';
    ctx.lineWidth = 0.014;
    ctx.stroke();
    line(ctx, [[x - 0.03, top - 0.02], [x - 0.03, bottom]], 'rgba(255,255,255,.5)', 0.016);
    for (const y of [top + 0.14, cy, bottom - 0.14]) line(ctx, [[x + 0.015, y - 0.03], [x + 0.015, y + 0.03]], 'rgba(128,80,22,.5)', 0.014);
  }
}

const TUNNEL = { left: 0.2, right: 0.83, top: -0.66, bottom: 0.02, rx: 0.165 };

// A tunnel of corrugated cardboard seen a little from its mouth: the big dark
// opening and the inside go behind the hamster, the ribbed wall in front.
function tunnel(ctx, layer) {
  const { left, right, top, bottom, rx } = TUNNEL;
  const cy = (top + bottom) / 2;
  const ry = (bottom - top) / 2;
  if (layer === 'back') {
    ctx.fillStyle = grad(ctx, 0, top, 0, bottom, [[0, '#33221b'], [1, '#5f4331']]);
    ctx.fillRect(left, top + 0.02, right - left, bottom - top - 0.04);
    ctx.beginPath();
    ctx.ellipse(left, cy, rx, ry, 0, 0, TAU);
    ctx.fillStyle = grad(ctx, left - rx, 0, left + rx, 0, [[0, '#4a3226'], [1, '#2c1d18']]);
    ctx.fill();
    ctx.strokeStyle = '#f3deb8';   // the cut edge of the board
    ctx.lineWidth = 0.036;
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.01;
    ctx.stroke();
    return;
  }
  const wall = () => {
    ctx.beginPath();
    ctx.ellipse(left, cy, rx, ry, 0, -Math.PI / 2, Math.PI / 2);
    ctx.ellipse(right, cy, rx * 0.5, ry, 0, Math.PI / 2, -Math.PI / 2, true);
    ctx.closePath();
  };
  wall();
  ctx.fillStyle = grad(ctx, 0, top, 0, bottom, [[0, '#d9b98a'], [0.14, '#ecd2a6'], [0.5, '#cfa876'], [1, '#a47c50']]);
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (let x = left + 0.03; x < right + 0.1; x += 0.058) {   // the flutes of the corrugated board
    for (const [dx, color, width] of [[0, 'rgba(112,76,42,.36)', 0.016], [0.02, 'rgba(255,246,220,.5)', 0.012]]) {
      ctx.beginPath();
      ctx.ellipse(x + dx, cy, rx, ry, 0, -Math.PI / 2, Math.PI / 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
  ctx.restore();
  const rand = rng(97);
  const hole = [];
  for (let i = 0; i < 12; i++) {   // a nibbled peephole
    const a = i * TAU / 12;
    const k = 0.8 + rand() * 0.4;
    hole.push([0.7 + Math.cos(a) * 0.085 * k, cy - 0.02 + Math.sin(a) * 0.11 * k]);
  }
  ctx.globalCompositeOperation = 'destination-out';
  fill(ctx, hole, '#000');
  ctx.globalCompositeOperation = 'source-over';
  line(ctx, hole, '#f6e3c2', 0.02, true);
  line(ctx, hole, INK, 0.008, true);
  wall();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.014;
  ctx.stroke();
  ctx.beginPath();   // the near half of the cut edge, with its little waves
  ctx.ellipse(left, cy, rx, ry, 0, -Math.PI / 2, Math.PI / 2);
  ctx.strokeStyle = '#f3deb8';
  ctx.lineWidth = 0.036;
  ctx.stroke();
  ctx.setLineDash([0.012, 0.02]);
  ctx.strokeStyle = 'rgba(132,92,52,.75)';
  ctx.lineWidth = 0.02;
  ctx.stroke();
  ctx.setLineDash([]);
}

const archY = x => -0.23 * 4 * x * (1 - x);

// Humpback bridge woven of willow, standing on two wooden feet
function arch(ctx) {
  const n = 24;
  const under = u => 0.15 - 0.27 * 4 * u * (1 - u);
  const shape = [];
  for (let i = 0; i <= n; i++) { const x = 0.02 + 0.96 * i / n; shape.push([x, archY(x)]); }
  shape.push([0.98, 0.15], [0.83, 0.15]);
  for (let i = n; i >= 0; i--) shape.push([0.17 + 0.66 * i / n, under(i / n)]);
  shape.push([0.02, 0.15]);
  fill(ctx, shape, grad(ctx, 0, -0.23, 0, 0.15, [[0, '#f1d6a2'], [0.5, '#d9b077'], [1, '#b88a55']]));
  ctx.save();
  ctx.clip();
  for (let x = 0.03, i = 0; x < 0.98; x += 0.034, i++) {   // upright willow rods
    line(ctx, [[x, archY(x) - 0.01], [x, 0.16]], i % 2 ? 'rgba(126,84,44,.5)' : 'rgba(255,244,214,.55)', 0.012);
  }
  for (const [offset, width] of [[0.035, 0.03], [0.1, 0.026]]) {   // the plaits that hold them
    const plait = shape.slice(0, n + 1).map(([x, y]) => [x, y + offset + 0.05 * Math.abs(x - 0.5)]);
    line(ctx, plait, 'rgba(120,78,40,.8)', width + 0.01);
    line(ctx, plait, '#e9c68d', width);
    ctx.setLineDash([0.018, 0.03]);
    line(ctx, plait, 'rgba(120,78,40,.7)', width * 0.8);
    ctx.setLineDash([]);
  }
  ctx.restore();
  line(ctx, shape, INK, 0.014, true);
  line(ctx, shape.slice(1, n).map(([x, y]) => [x, y + 0.012]), 'rgba(255,250,230,.6)', 0.012);
  for (const x of [0.004, 0.83]) {   // feet
    box(ctx, x, 0.06, 0.166, 0.09, 0.02, grad(ctx, 0, 0.06, 0, 0.15, [[0, DARKWOOD.hi], [1, DARKWOOD.dark]]));
    nail(ctx, x + 0.083, 0.105, 0.014);
  }
}

function ropeBridge(ctx, f, layer) {
  const sag = 0.12 + Math.sin(f * Math.PI) * 0.16;
  const at = i => [0.05 + i * 0.9 / 8, Math.sin(Math.PI * i / 8) * sag];
  const points = Array.from({ length: 9 }, (_, i) => at(i));
  const rail = points.map(([x, y]) => [x, y * 0.8 - 0.27]);
  if (layer === 'front') {   // the near hand rope
    rope(ctx, rail, 0.022);
    for (const i of [2, 4, 6]) line(ctx, [rail[i], [points[i][0], points[i][1] + 0.01]], 'rgba(160,120,74,.9)', 0.012);
    return;
  }
  for (const x of [0.045, 0.955]) pole(ctx, x, -0.36, 0.15, 0.075, DARKWOOD, x * 77);
  rope(ctx, rail.map(([x, y]) => [x, y - 0.035]), 0.018, '#c09a66');
  rope(ctx, points.map(([x, y]) => [x, y + 0.045]), 0.024);
  for (let i = 0; i < 8; i++) {
    const [x1, y1] = at(i + 0.1);
    const [x2, y2] = at(i + 0.9);
    board(ctx, x1, y1, x2, y2, 0.05, { seed: 151 + i * 3, tone: i % 2 ? WOOD : PALEWOOD, knot: false });
  }
}

// The plank of the seesaw rests a little tipped and swings down to the lower row.
const SEESAW = { rest: 0.27, tipped: Math.PI / 4, half: 0.53 };
const seesawAngle = f => SEESAW.rest + (SEESAW.tipped - SEESAW.rest) * f;

// A real seesaw: the plank turns on a stand under its middle. Drawn for the
// upper row on the left and mirrored for the other one.
function seesaw(ctx, dy, f) {
  const high = Math.min(0, dy);
  const low = high + Math.abs(dy);
  const pivot = [0.5, high + 0.5];
  const angle = seesawAngle(f);
  ctx.save();
  if (dy < 0) { ctx.translate(1, 0); ctx.scale(-1, 1); }
  board(ctx, 0.2, low, 0.996, low, 0.15, { seed: 175, knot: false });
  box(ctx, 0.8, low - 0.04, 0.17, 0.05, 0.02, '#9fb37d', 'rgba(70,90,50,.6)');   // soft pad where the plank lands
  const stand = [[pivot[0], pivot[1] + 0.03], [0.69, low + 0.005], [0.31, low + 0.005]];
  fill(ctx, stand, grad(ctx, 0.3, 0, 0.7, 0, [[0, DARKWOOD.hi], [0.45, DARKWOOD.light], [1, DARKWOOD.dark]]));
  ctx.save();
  ctx.clip();
  ctx.translate(0.3, pivot[1]);
  grain(ctx, 0.4, low - pivot[1], rng(173), DARKWOOD, 7);
  ctx.restore();
  line(ctx, stand, INK, 0.014, true);
  const dx = Math.cos(angle) * SEESAW.half;
  const dz = Math.sin(angle) * SEESAW.half;
  board(ctx, pivot[0] - dx, pivot[1] - dz, pivot[0] + dx, pivot[1] + dz, 0.1, { seed: 171 });
  for (const k of [-0.86, 0.86]) {   // grips at both ends
    ctx.save();
    ctx.translate(pivot[0] + dx * k, pivot[1] + dz * k);
    ctx.rotate(angle);
    box(ctx, -0.025, -0.03, 0.05, 0.04, 0.012, PALEWOOD.mid, INK, 0.01);
    ctx.restore();
  }
  oval(ctx, pivot[0], pivot[1] + 0.05, 0.05, 0.05, '#6f7a82');
  nail(ctx, pivot[0], pivot[1] + 0.05, 0.026);
  ctx.restore();
}

function slide(ctx, dy, layer) {
  const curve = offset => Array.from({ length: 21 }, (_, i) => {
    const t = i / 20;
    return [0.012 + 0.976 * t, dy * t * t * (3 - 2 * t) + offset];
  });
  // square ends: the chute must not poke into the neighbouring cells
  const flat = (offset, color, width) => {
    ctx.beginPath();
    curve(offset).forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'butt';
    ctx.stroke();
  };
  if (layer === 'front') {   // near lip of the chute
    flat(-0.03, '#b44a4d', 0.05);
    flat(-0.042, '#f2a79c', 0.018);
    return;
  }
  pole(ctx, dy > 0 ? 0.075 : 0.925, Math.min(0, dy) + 0.12, Math.max(0, dy) + 0.15, 0.07, DARKWOOD, 9);
  flat(0.07, 'rgba(92,40,44,.75)', 0.19);
  flat(0.07, '#a8404a', 0.17);
  flat(0.052, '#cf6260', 0.125);
  flat(0.035, '#e88a80', 0.06);
  flat(0.02, 'rgba(255,255,255,.5)', 0.016);
  flat(-0.045, '#933a44', 0.05);
}

function spring(ctx, f) {
  const press = Math.sin(f * Math.PI) * 0.1;
  const top = 0.07 + press;
  const base = 0.34;
  board(ctx, 0.2, base, 0.8, base, 0.085, { seed: 191, tone: DARKWOOD, knot: false });
  const turns = 4;
  const pitch = (base - top) / turns;
  for (let i = 0; i < turns; i++) {   // far side of the coil
    line(ctx, [[0.66, top + i * pitch], [0.34, top + (i + 0.5) * pitch]], '#5a646c', 0.034);
  }
  for (let i = 0; i < turns; i++) {
    steel(ctx, [[0.34, top + (i + 0.5) * pitch], [0.66, top + (i + 1) * pitch]], 0.04);
  }
  steel(ctx, [[0.34, top], [0.66, top]], 0.036);
  // rubber pad
  ctx.beginPath();
  ctx.roundRect(0.03, press, 0.94, 0.085, 0.04);
  ctx.fillStyle = grad(ctx, 0, press, 0, press + 0.085, [[0, '#cfe0a8'], [0.3, '#a9c283'], [1, '#75925a']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(62,84,46,.7)';
  ctx.lineWidth = 0.014;
  ctx.stroke();
  line(ctx, [[0.1, press + 0.02], [0.9, press + 0.02]], 'rgba(255,255,255,.55)', 0.014);
}

function crate(ctx) {
  box(ctx, 0.11, -0.6, 0.78, 0.75, 0.03, DARKWOOD.mid);
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.translate(0.19 + i * 0.155, -0.52);
    ctx.rotate(Math.PI / 2);
    board(ctx, 0, -0.155, 0.59, -0.155, 0.155, { seed: 211 + i * 5, tone: i % 2 ? WOOD : PALEWOOD, knot: i === 1 });
    ctx.restore();
  }
  ctx.save();
  ctx.translate(0.2, -0.5);
  ctx.rotate(Math.atan2(0.5, 0.56));
  board(ctx, 0, -0.045, 0.75, -0.045, 0.09, { seed: 233, tone: DARKWOOD, knot: false });
  ctx.restore();
  board(ctx, 0.1, -0.61, 0.9, -0.61, 0.095, { seed: 235, tone: DARKWOOD, knot: false });
  board(ctx, 0.1, 0.06, 0.9, 0.06, 0.095, { seed: 237, tone: DARKWOOD, knot: false });
  for (const x of [0.1, 0.81]) {
    ctx.save();
    ctx.translate(x, -0.52);
    ctx.rotate(Math.PI / 2);
    board(ctx, 0, -0.09, 0.58, -0.09, 0.09, { seed: 239 + x * 10, tone: DARKWOOD, knot: false });
    ctx.restore();
  }
  for (const [x, y] of [[0.145, -0.565], [0.855, -0.565], [0.145, 0.105], [0.855, 0.105]]) nail(ctx, x, y);
}

function brokenEnd(ctx, mirror) {
  ctx.save();
  if (mirror) { ctx.translate(1, 0); ctx.scale(-1, 1); }
  const shape = [[0.004, 0], [0.22, 0], [0.265, 0.035], [0.21, 0.07], [0.25, 0.105], [0.2, 0.15], [0.004, 0.15]];
  fill(ctx, shape, grad(ctx, 0, 0, 0, 0.15, [[0, WOOD.hi], [0.2, WOOD.light], [0.68, WOOD.mid], [1, WOOD.dark]]));
  ctx.save();
  ctx.clip();
  grain(ctx, 0.25, 0.15, rng(mirror ? 251 : 257), WOOD);
  ctx.restore();
  line(ctx, shape, INK, 0.014, true);
  line(ctx, [[0.22, 0.005], [0.265, 0.035], [0.21, 0.07], [0.25, 0.105], [0.2, 0.145]], 'rgba(255,246,220,.7)', 0.01);
  ctx.restore();
}

// Two broken ends of the path and the dark pit between them
function gap(ctx) {
  const pit = [[0.17, 0.012], [0.83, 0.012], [0.74, 0.4], [0.26, 0.4]];
  fill(ctx, pit, grad(ctx, 0, 0, 0, 0.4, [[0, 'rgba(52,33,26,.92)'], [0.45, 'rgba(60,38,30,.6)'], [1, 'rgba(60,38,30,0)']]));
  fill(ctx, [[0.3, 0.012], [0.7, 0.012], [0.64, 0.3], [0.36, 0.3]],
    grad(ctx, 0, 0, 0, 0.3, [[0, 'rgba(28,16,14,.7)'], [1, 'rgba(28,16,14,0)']]));
  brokenEnd(ctx, false);
  brokenEnd(ctx, true);
  for (const [x, y, a] of [[0.33, 0.1, 0.5], [0.38, 0.2, -0.6], [0.66, 0.13, 2.1]]) {   // splinters falling in
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    box(ctx, -0.022, -0.008, 0.044, 0.016, 0.004, WOOD.light, INK, 0.006);
    ctx.restore();
  }
}

const FRONT = new Set(['tunnel', 'pipe', 'wheel', 'bridge', 'slide', 'lift']);

// o: { dy, f (progress of the moving part), turn, claimed, connected, leftGear, bold }
function drawPart(ctx, tile, o, layer) {
  const dy = o.dy ?? rightRow(tile) - tile.y;
  const f = o.f || 0;
  const th = 0.15 * (o.bold || 1);
  switch (tile.type) {
    case 'plank':
      board(ctx, 0.004, 0, 0.996, 0, th, { seed: 11 + (tile.x * 7 + tile.y * 13) % 5 });
      for (const x of [0.07, 0.93]) nail(ctx, x, th * 0.5);
      break;
    case 'ramp':
    case 'steep': {
      const len = Math.hypot(1, dy);
      board(ctx, 0, 0, 1, dy, th, { seed: tile.type === 'steep' ? 23 : 19 });
      ctx.save();
      ctx.rotate(Math.atan2(dy, 1));
      const n = tile.type === 'steep' ? 8 : 5;
      for (let i = 1; i < n; i++) {
        box(ctx, len * i / n - 0.03, -0.036 * (o.bold || 1), 0.06, 0.05 * (o.bold || 1), 0.016,
          grad(ctx, 0, -0.04, 0, 0.012, [[0, PALEWOOD.hi], [1, WOOD.dark]]), INK, 0.011);
      }
      const marks = tile.type === 'steep' ? [-0.045, 0.045] : [0];
      const at = len * (tile.type === 'steep' ? 0.5625 : 0.5);
      const up = dy < 0 ? 1 : -1;
      for (const offset of marks) {
        const x = at + offset;
        const tip = [[x - up * 0.03, th * 0.2], [x + up * 0.03, th * 0.52], [x - up * 0.03, th * 0.84]];
        line(ctx, tip, 'rgba(255,246,220,.75)', 0.036);
        line(ctx, tip, '#a53d52', 0.022);
      }
      ctx.restore();
      break;
    }
    case 'stairs': {
      const corners = [[0, 0]];
      for (let i = 1; i <= 4; i++) corners.push([i / 4, (i - 1) * dy / 4], [i / 4, i * dy / 4]);
      // a solid block of steps, like a toy brick
      const base = Math.max(0, dy) + 0.15;
      const shape = [...corners, [1, base], [0, base]];
      fill(ctx, shape, grad(ctx, 0, Math.min(0, dy), 0, base, [[0, WOOD.light], [1, WOOD.dark]]));
      ctx.save();
      ctx.clip();
      ctx.translate(0, Math.min(0, dy));
      grain(ctx, 1, base - Math.min(0, dy), rng(29), WOOD, 12);
      ctx.fillStyle = grad(ctx, 0, 0, 1, 0, [[0, 'rgba(255,248,224,.18)'], [1, 'rgba(92,58,34,.14)']]);
      ctx.fillRect(0, 0, 1, 2);
      ctx.restore();
      line(ctx, shape, INK, 0.014, true);
      for (let i = 1; i <= 4; i++) {
        const y = (i - 1) * dy / 4;
        board(ctx, (i - 1) / 4 - (dy < 0 ? 0 : 0.012), y, i / 4 + (dy < 0 ? 0.012 : 0), y, 0.05, { seed: 31 + i, tone: PALEWOOD, knot: false });
      }
      break;
    }
    case 'block':
      crate(ctx);
      break;
    case 'gap':
      ctx.save();
      ctx.scale(1, o.bold || 1);
      gap(ctx);
      ctx.restore();
      break;
    case 'ladder':
      ladder(ctx, dy);
      break;
    case 'tunnel':
      tunnel(ctx, layer);
      break;
    case 'pipe':
      pipe(ctx, layer);
      break;
    case 'bend':
      arch(ctx);
      break;
    case 'bridge':
      ropeBridge(ctx, f, layer);
      break;
    case 'seesaw':
      seesaw(ctx, dy, f);
      break;
    case 'wheel':
      wheel(ctx, o.turn || 0, o.leftGear, layer);
      break;
    case 'lift':
      elevator(ctx, dy, f, o.connected, layer);
      break;
    case 'slide':
      slide(ctx, dy, layer);
      break;
    case 'spring':
      spring(ctx, f);
      break;
    case 'start':
      house(ctx, tile.flip);
      break;
    case 'goal':
      board(ctx, 0.004, 0, 0.996, 0, 0.15, { seed: 13 });
      for (const x of [0.07, 0.93]) nail(ctx, x, 0.075);
      if (!o.claimed) seedOnPlank(ctx);
      break;
  }
}

// ───────────────────────────────────────────────────────────── part sprites

const sprites = new Map();
let scratch = null;
let stage = null;

// Renders one layer of a part at px device pixels per cell, with its shadow
// on the back wall. area: [left, top, right, bottom] around the tile origin.
function renderPart(tile, o, layer, px, area, target) {
  const [left, top, right, bottom] = area;
  const w = Math.ceil((right - left) * px);
  const h = Math.ceil((bottom - top) * px);
  scratch ||= document.createElement('canvas');
  scratch.width = w;
  scratch.height = h;
  const art = scratch.getContext('2d');
  art.setTransform(px, 0, 0, px, -left * px, -top * px);
  drawPart(art, tile, o, layer);
  const canvas = target || document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (layer === 'back') {
    ctx.shadowColor = 'rgba(96,60,34,.34)';
    ctx.shadowBlur = px * 0.07;
    ctx.shadowOffsetX = px * 0.03;
    ctx.shadowOffsetY = px * 0.05;
  }
  ctx.drawImage(scratch, 0, 0, w, h, 0, 0, w, h);
  return canvas;
}

function partArea(tile) {
  const dy = rightRow(tile) - tile.y;
  return [-0.3, Math.min(0, dy) - 1.0, 1.3, Math.max(0, dy) + 0.62];
}

function blitPart(ctx, tile, o, layer, px, moving) {
  const area = partArea(tile);
  let canvas;
  if (moving) {
    canvas = renderPart(tile, o, layer, px, area, stage ||= document.createElement('canvas'));
  } else {
    const key = [tile.type, tile.flip ? 1 : 0, layer, o.claimed ? 1 : 0, o.connected ? 1 : 0, o.leftGear ? 1 : 0,
      tile.type === 'plank' ? (tile.x * 7 + tile.y * 13) % 5 : 0, px].join('|');
    canvas = sprites.get(key);
    if (!canvas) {
      if (sprites.size > 400) sprites.clear();
      sprites.set(key, canvas = renderPart(tile, o, layer, px, area));
    }
  }
  // The nine-argument form keeps device pixels sharp.
  ctx.drawImage(canvas, 0, 0, canvas.width, canvas.height,
    Math.round((tile.x + area[0]) * px) / px, Math.round((tile.y + FLOOR + area[1]) * px) / px, canvas.width / px, canvas.height / px);
}

function canvasContext(canvas, rect, units) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(rect.width * dpr);
  const h = Math.round(rect.height * dpr);
  if (!w || !h) return null;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(w / units, 0, 0, w / units, 0, 0);
  ctx.clearRect(0, 0, units, h * units / w);
  return ctx;
}

// [left, top, right, bottom] shown in the palette, and how the part is posed there
const ICONS = {
  plank: { area: [0, -0.3, 1, 0.5], bold: 1.7 },
  ramp: { area: [0, -0.86, 1, 0.24], dy: -0.72, bold: 1.2 },
  steep: { area: [-0.08, -1.5, 1.08, 0.3], dy: -1.36, bold: 1.8 },
  stairs: { area: [0, -0.79, 1, 0.17] },
  block: { area: [0.08, -0.63, 0.92, 0.17] },
  gap: { area: [0, -0.1, 1, 0.56], bold: 1.6 },
  ladder: { area: [0, -1.36, 1, 0.2], dy: -1.2 },
  tunnel: { area: [0.03, -0.68, 1, 0.04] },
  bend: { area: [0, -0.3, 1, 0.2] },
  bridge: { area: [0, -0.42, 1, 0.34] },
  seesaw: { area: [0, 0.2, 1, 1.18], dy: 1, f: 0.3 },
  wheel: { area: [0, -0.88, 1, 0.18] },
  lift: { area: [0, -1.08, 1, 0.17], dy: -0.32, f: 0.5 },
  slide: { area: [0, -0.12, 1, 1.18] },
  pipe: { area: [0, -0.72, 1, 0.1] },
  spring: { area: [0, -0.06, 1, 0.47] },
  start: { area: [0, -0.8, 1, 0.18] },
  goal: { area: [0.04, -0.66, 0.96, 0.18] },
};
// how steep a ramp is, told without words: one chevron or two
const BADGES = { ramp: 1, steep: 2 };

function badge(ctx, size, count) {
  const r = size * 0.15;
  const x = r + size * 0.02;
  const y = r + size * 0.02;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = '#fff8e4';
  ctx.fill();
  ctx.strokeStyle = '#a53d52';
  ctx.lineWidth = size * 0.016;
  ctx.stroke();
  for (let i = 0; i < count; i++) {
    const top = y + (i - (count - 1) / 2) * r * 0.62 - r * 0.2;
    line(ctx, [[x - r * 0.48, top + r * 0.42], [x, top], [x + r * 0.48, top + r * 0.42]], '#a53d52', size * 0.028);
  }
}

export function paintIcon(canvas, type, size = 128) {
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const { area, ...pose } = ICONS[type];
  const [left, top, right, bottom] = area;
  const px = Math.min(size / (right - left + 0.09), size / (bottom - top + 0.09));
  const margin = 0.12;
  const wide = [left - margin, top - margin, right + margin, bottom + margin];
  const tile = { type, x: 0, y: 0, flip: false };
  ctx.translate(Math.round((size - (wide[2] - wide[0]) * px) / 2), Math.round((size - (wide[3] - wide[1]) * px) / 2));
  for (const layer of FRONT.has(type) ? ['back', 'front'] : ['back']) {
    const sprite = renderPart(tile, pose, layer, px, wide, stage ||= document.createElement('canvas'));
    ctx.drawImage(sprite, 0, 0, sprite.width, sprite.height, 0, 0, sprite.width, sprite.height);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (BADGES[type]) badge(ctx, size, BADGES[type]);
}

// ───────────────────────────────────────────────────────────────── the cage

// One wood shaving: a thin ribbon curled into a C or a little spiral
function shaving(ctx, x, y, size, angle, rand) {
  const tones = [['#fdf0d2', '#dcb783'], ['#f6dfb6', '#cfa26c'], ['#ecca98', '#bf8e5a'], ['#fff7e2', '#e3c290'], ['#f1d3a2', '#c59760']];
  const [light, dark] = tones[Math.floor(rand() * tones.length)];
  const radius = size * (0.3 + rand() * 0.16);
  const sweep = 2.4 + rand() * 3.6;
  const width = size * (0.15 + rand() * 0.07);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(1, 0.6 + rand() * 0.3);
  const curl = shift => {
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const r = radius * (1 - 0.6 * t);
      ctx.lineTo(Math.cos(t * sweep) * r + shift, Math.sin(t * sweep) * r + shift * 2);
    }
  };
  ctx.lineCap = ctx.lineJoin = 'round';
  curl(0.007);
  ctx.strokeStyle = 'rgba(110,72,40,.3)';
  ctx.lineWidth = width + 0.012;
  ctx.stroke();
  curl(0);
  ctx.strokeStyle = dark;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.strokeStyle = light;
  ctx.lineWidth = width * 0.5;
  ctx.stroke();
  ctx.restore();
}

// A string of small paper flags on the narrow band of wall above the course.
const FLAGS = [['#e58d8a', '#c96a6c'], ['#f6d58a', '#dcae55'], ['#a9cbe2', '#7fa9c9'], ['#fbf0dc', '#e3cba6'], ['#b5d0a4', '#8cb07c']];
function bunting(ctx, y, cols) {
  const pins = [-0.1, ...Array.from({ length: Math.floor((cols - 1) / 2.7) }, (_, index) => 0.1 + index * 2.65 + 2.65), cols + 0.1];
  const sag = (x, a, b) => y + 0.11 * 4 * ((x - a) / (b - a)) * (1 - (x - a) / (b - a));
  let n = 0;
  for (let i = 0; i < pins.length - 1; i++) {
    const [a, b] = [pins[i], pins[i + 1]];
    const count = Math.round((b - a) / 0.4);
    const at = k => { const x = a + (b - a) * k / count; return [x, sag(x, a, b)]; };
    for (let k = 0; k < count; k++, n++) {
      const [l, r] = [at(k + 0.12), at(k + 0.88)];
      const tip = [(l[0] + r[0]) / 2 + (r[1] - l[1]) * -0.3, (l[1] + r[1]) / 2 + 0.3];
      const [light, dark] = FLAGS[n % FLAGS.length];
      ctx.save();
      ctx.shadowColor = 'rgba(96,60,34,.22)';
      ctx.shadowBlur = 0.05 * ctx.getTransform().a;
      ctx.shadowOffsetX = 0.02 * ctx.getTransform().a;
      ctx.shadowOffsetY = 0.04 * ctx.getTransform().a;
      fill(ctx, [l, r, tip], grad(ctx, l[0], 0, r[0], 0, [[0, light], [1, dark]]));
      ctx.restore();
      line(ctx, [l, r, tip], 'rgba(92,58,34,.4)', 0.012, true);
    }
    rope(ctx, Array.from({ length: 25 }, (_, k) => { const x = a + (b - a) * k / 24; return [x, sag(x, a, b)]; }), 0.026);
    if (i) nail(ctx, a, y, 0.03);
  }
}

// head: free wall above the building grid (the upright phone), in cells
function cage(ctx, course, head) {
  const { cols, rows } = course;
  const height = boardHeight(course);
  // back wall: warm paper-pale wood, lit from the top left
  ctx.fillStyle = grad(ctx, 0, 0, 0, height, [[0, '#fbf0dc'], [0.7, '#f4e0c2'], [1, '#e9cfa8']]);
  ctx.fillRect(0, -head, cols, height + head);
  if (head) {
    const more = rng(977);
    for (let i = 0; i < 12 * head; i++) {
      const y = -more() * head;
      const x = more() * cols;
      line(ctx, [[x, y], [x + 0.5 + more() * 1.4, y + (more() - 0.5) * 0.03]], `rgba(190,150,104,${0.05 + more() * 0.07})`, 0.012);
    }
  }
  const rand = rng(401);
  for (let i = 0; i < 70; i++) {   // faint grain of the wall panel
    const y = rand() * rows;
    const x = rand() * cols;
    line(ctx, [[x, y], [x + 0.5 + rand() * 1.4, y + (rand() - 0.5) * 0.03]], `rgba(190,150,104,${0.05 + rand() * 0.07})`, 0.012);
  }
  const light = ctx.createRadialGradient(1.4, 0.4, 0.2, 1.4, 0.4, 6.4);
  light.addColorStop(0, 'rgba(255,253,240,.6)');
  light.addColorStop(1, 'rgba(255,253,240,0)');
  ctx.fillStyle = light;
  ctx.fillRect(0, -head, cols, height + head);
  if (head >= 1.3) bunting(ctx, -0.57, cols);
  // building grid: fine pencil lines with a clear dot on every corner
  for (let x = 1; x < cols; x++) line(ctx, [[x, 0], [x, rows]], 'rgba(170,126,84,.36)', 0.013);
  for (let y = 1; y < rows; y++) line(ctx, [[0, y], [cols, y]], 'rgba(170,126,84,.36)', 0.013);
  for (let x = 1; x < cols; x++) for (let y = head ? 0 : 1; y < rows; y++) oval(ctx, x, y, 0.034, 0.034, 'rgba(142,98,60,.62)');
  if (head) line(ctx, [[0, 0], [cols, 0]], 'rgba(170,126,84,.36)', 0.013);
  // shadow the walls cast into the cage
  ctx.fillStyle = grad(ctx, 0, -head, 0, 0.5 - head, [[0, 'rgba(120,80,44,.16)'], [1, 'rgba(120,80,44,0)']]);
  ctx.fillRect(0, -head, cols, 0.5);
  ctx.fillStyle = grad(ctx, cols - 0.4, 0, cols, 0, [[0, 'rgba(120,80,44,0)'], [1, 'rgba(120,80,44,.14)']]);
  ctx.fillRect(cols - 0.4, -head, 0.4, height + head);
  // … the same from the left wall, so no side looks cut off
  ctx.fillStyle = grad(ctx, 0, 0, 0.4, 0, [[0, 'rgba(120,80,44,.14)'], [1, 'rgba(120,80,44,0)']]);
  ctx.fillRect(0, -head, 0.4, height + head);
  // bedding: a deep layer of wood shavings
  ctx.fillStyle = grad(ctx, 0, rows - 0.12, 0, rows + 0.14, [[0, 'rgba(120,80,44,0)'], [1, 'rgba(120,80,44,.2)']]);
  ctx.fillRect(0, rows - 0.12, cols, 0.26);
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, rows + 0.1);
  for (let x = 0; x <= cols; x += 0.25) ctx.lineTo(x, rows + 0.07 + Math.sin(x * 2.1) * 0.025 + Math.sin(x * 5.3 + 1) * 0.015);
  ctx.lineTo(cols, height);
  ctx.closePath();
  ctx.fillStyle = grad(ctx, 0, rows, 0, height, [[0, '#e3bf8e'], [1, '#c2935f']]);
  ctx.fill();
  for (let i = 0; i < 760; i++) {
    const depth = i / 760;   // back rows first, the front ones bigger
    const x = rand() * (cols + 0.2) - 0.1;
    const y = rows + 0.03 + depth * 0.48 + (rand() - 0.5) * 0.09;
    shaving(ctx, x, y, 0.11 + depth * 0.08 + rand() * 0.1, rand() * TAU, rand);
  }
  ctx.fillStyle = grad(ctx, 0, height - 0.2, 0, height, [[0, 'rgba(110,70,40,0)'], [1, 'rgba(110,70,40,.3)']]);
  ctx.fillRect(0, height - 0.2, cols, 0.2);
}

let cageTextures = new WeakMap();
// After a GPU reset the cached canvases are blank (see flushSprites in fur.js).
export function flushCourseArt() {
  sprites.clear();
  cageTextures = new WeakMap();
}
// A canvas taller than the board shows more wall above the course.
function headRoom(canvas, course) {
  const { cols } = course;
  const head = Math.round(canvas.height - canvas.width * boardHeight(course) / cols) * cols / canvas.width;
  return head > 0.05 ? head : 0;
}

function paintCage(canvas, ctx, course) {
  const { cols, rows } = course;
  let cached = cageTextures.get(canvas);
  if (!cached || cached.cols !== cols || cached.rows !== rows
    || cached.texture.width !== canvas.width || cached.texture.height !== canvas.height) {
    const texture = document.createElement('canvas');
    texture.width = canvas.width;
    texture.height = canvas.height;
    const backdrop = texture.getContext('2d');
    backdrop.scale(texture.width / cols, texture.width / cols);
    const head = headRoom(canvas, course);
    backdrop.translate(0, head);
    cage(backdrop, course, head);
    cached = { cols, rows, texture };
    cageTextures.set(canvas, cached);
  }
  const { texture } = cached;
  ctx.drawImage(texture, 0, 0, cols, texture.height * cols / texture.width);
}

// ───────────────────────────────────────────────────────────── the hamster

const segmentAt = (run, tick) => run.segments.find(part => tick < part.tick + part.ticks) || run.segments.at(-1);
const activeWheel = (run, tick, tiles) => tiles.find(tile => {
  const effect = tile.type === 'wheel' && run.effects[tileId(tile)];
  return effect && tick >= effect.start && tick < effect.start + effect.duration;
});

// What Semínko is doing, as the picture shows it:
// idle, walk, run, hop, climb, fall, slide, wheel, ride, look, eat, sit, shake, sniff
// Where Semínko waits in front of its door. A house facing out of the cage
// still has a visible hamster on its inner side.
function doorstep({ cols, tiles }, run) {
  const start = tiles.find(tile => tile.type === 'start');
  const dir = run?.dir || (start.flip ? -1 : 1);
  const exitDir = start.x + dir < 0 || start.x + dir >= cols ? -dir : dir;
  return { x: start.x + 0.5 + exitDir * HOUSE_EXIT_OFFSET, y: start.y + FLOOR, dir, exitDir };
}

export function hamsterPose(run, tick, course) {
  const { tiles } = course;
  if (!run || !tiles.some(tile => tile.type === 'start')) return 'idle';
  const segment = segmentAt(run, tick);
  const door = doorstep(course, run);
  // it stays on the doorstep until the run has caught up with it
  if (segment.pose === 'walk' && (sampleRun(run, tick).x - door.x) * door.exitDir < 0) return 'idle';
  switch (segment.pose) {
    case 'run': return activeWheel(run, tick, tiles) ? 'wheel' : 'run';
    case 'stairs': return 'climb';
    case 'stand': return 'look';
    case 'nibble': return 'eat';
    case 'bridge': case 'tunnel': return 'walk';
    default: return segment.pose;
  }
}

// Semínko is painted on a layer of its own first. Then it gets what the wooden
// parts have: the lamp from the top left, a shade on the far side and a soft
// shadow on the back wall, so the fur and the props sit in one light. The shade
// is a cool slate, not the brown of the wood, to keep the coat blue-grey.
let furLayer = null;
let furCut = null;
function litHamster(ctx, radius, o, flip, cols) {
  const m = ctx.getTransform();
  const dpr = Math.hypot(m.a, m.b);
  const size = Math.ceil(radius * 4.6 * dpr);
  if (!furLayer) {
    furLayer = document.createElement('canvas');
    furCut = document.createElement('canvas');
    const art = furLayer.getContext('2d');
    art.drawImage = function (image, ...args) {   // remember where the fur sprite landed
      if (args.length === 4) {
        const t = this.getTransform();
        const xs = [args[0], args[0] + args[2]].map(x => t.a * x + t.e);
        const ys = [args[1], args[1] + args[3]].map(y => t.d * y + t.f);
        this.furBox = t.b || t.c ? null : [Math.min(...xs), Math.min(...ys), Math.abs(xs[1] - xs[0]), Math.abs(ys[1] - ys[0])];
      }
      return CanvasRenderingContext2D.prototype.drawImage.call(this, image, ...args);
    };
  }
  if (furLayer.width !== size) furLayer.width = furLayer.height = size;
  const art = furLayer.getContext('2d');
  const cx = Math.round(size / 2);
  const cy = Math.round(size * 0.6);
  art.setTransform(1, 0, 0, 1, 0, 0);
  art.clearRect(0, 0, size, size);
  art.setTransform(dpr, 0, 0, dpr, cx, cy);
  art.furBox = null;
  drawHamster(art, SEMINKO, radius, o);
  const box = art.furBox;
  if (!box) { drawHamster(ctx, SEMINKO, radius, o); return; }
  const x = Math.max(0, Math.floor(box[0]));
  const y = Math.max(0, Math.floor(box[1]));
  const w = Math.min(size, Math.ceil(box[0] + box[2])) - x;
  const h = Math.min(size, Math.ceil(box[1] + box[3])) - y;
  if (furCut.width !== w || furCut.height !== h) { furCut.width = w; furCut.height = h; }
  const cut = furCut.getContext('2d');
  cut.globalCompositeOperation = 'copy';
  cut.drawImage(furLayer, x, y, w, h, 0, 0, w, h);
  cut.globalCompositeOperation = 'source-atop';
  const lamp = flip > 0 ? 0 : w;   // the lamp stays on the left of the cage when it turns round
  cut.fillStyle = grad(cut, lamp, h * 0.18, w - lamp, h * 0.92,
    [[0, 'rgba(255,244,222,.24)'], [0.42, 'rgba(255,244,222,.04)'], [0.6, 'rgba(48,62,92,.04)'], [1, 'rgba(48,62,92,.30)']]);
  cut.fillRect(0, 0, w, h);
  cut.fillStyle = grad(cut, 0, h * 0.72, 0, h, [[0, 'rgba(96,78,74,0)'], [1, 'rgba(96,78,74,.10)']]);   // a little light bounced off the wood
  cut.fillRect(0, 0, w, h);
  const px = ctx.canvas.width / cols;
  ctx.shadowColor = 'rgba(96,60,34,.3)';
  ctx.shadowBlur = px * 0.07;
  ctx.shadowOffsetX = px * 0.03;
  ctx.shadowOffsetY = px * 0.05;
  // The four-argument form marks the hamster for the tests.
  ctx.drawImage(furCut, (x - cx) / dpr, (y - cy) / dpr, w / dpr, h / dpr);
}

function paintHamster(ctx, course, run, tick, time, cellSize) {
  const { tiles } = course;
  const door = doorstep(course, run);
  const { dir, exitDir } = door;
  const frame = run ? sampleRun(run, tick) : { x: door.x, y: door.y, pose: 'idle', tilt: 0, phase: 0 };
  const segment = run ? segmentAt(run, tick) : null;
  let x = exitDir > 0 ? Math.max(door.x, frame.x) : Math.min(door.x, frame.x);
  let { y } = frame;
  if (run && x !== frame.x) {   // waiting on the doorstep: stand where the path will pass
    let ahead = tick;
    while (ahead < run.ticks && (sampleRun(run, ahead).x - door.x) * exitDir < 0) ahead++;
    y = sampleRun(run, ahead).y;
  }
  const { tilt, phase } = frame;
  const pose = hamsterPose(run, tick, course);
  const radius = cellSize * HAMSTER_RADIUS;
  const t = tick / 60;
  // heading of the path, nose down positive
  let heading = 0;
  if (run && tick > 0 && tick < run.ticks) {
    const a = sampleRun(run, tick - 1);
    const b = sampleRun(run, tick + 1);
    if (Math.abs(b.x - a.x) > 1e-4) heading = Math.atan2(b.y - a.y, Math.abs(b.x - a.x));
  }
  // On the seesaw it steps down onto the plank and tips with it.
  const saw = run && tiles.find(tile => {
    const effect = tile.type === 'seesaw' && run.effects[tileId(tile)];
    return effect && frame.x >= tile.x && frame.x <= tile.x + 1 && tick >= effect.start - 23 && tick < effect.start + effect.duration;
  });
  let sawTilt = 0;
  if (saw) {
    const fromLeft = rightRow(saw) > saw.y;
    const u = clamp(fromLeft ? x - saw.x : saw.x + 1 - x, 0, 1);
    const angle = seesawAngle(progress(run.effects[tileId(saw)], tick));
    const on = clamp(u / 0.24, 0, 1);
    const ease = on * on * (3 - 2 * on);
    y = Math.min(saw.y, rightRow(saw)) + FLOOR + (0.5 + Math.tan(angle) * (u - 0.5)) * ease;
    sawTilt = angle * ease;
  }
  const o = { pose: 'idle', k: 0, t, eyes: 'open' };
  let turn = 0;
  let feet = 0.68;
  let flip = dir;
  let shadow = !saw;
  switch (pose) {
    case 'idle': {
      const beat = time % 9.4;
      if (time % 3.7 < 0.13) o.eyes = 'blink';
      if (beat > 1.2 && beat < 2.1) { o.pose = 'twitch'; o.k = time * 5; }
      else if (beat > 5.6 && beat < 7.2) { o.pose = 'sniff'; o.k = (beat - 5.6) * 1.9; }
      break;
    }
    case 'walk': {
      o.pose = 'trot';
      o.k = t * 3.2;
      const onPath = segment.pose !== 'walk';
      turn = (saw ? sawTilt : onPath ? heading * 0.8 : tilt) + Math.sin(o.k * TAU * 2) * 0.022;
      if (t % 3.1 < 0.12) o.eyes = 'blink';
      break;
    }
    case 'run':
      o.pose = 'run';
      o.k = t * 3.6;
      turn = tilt;
      break;
    case 'wheel':
      o.pose = 'run';
      o.k = t * 4.4;
      turn = -0.1;
      x += dir * 0.03;
      y -= 0.062;
      shadow = false;
      break;
    case 'hop':
      o.pose = 'run';
      o.k = 0.5 + phase * 0.999;
      turn = heading * 0.6;
      shadow = false;
      break;
    case 'climb':
      if (segment.pose === 'stairs') {   // hopping up the steps
        o.pose = 'run';
        o.k = 0.5 + (phase * 4 % 1) * 0.999;
        turn = Math.atan2(segment.toY - segment.y, 1) * 0.55;
      } else {   // seen from behind on the ladder
        o.pose = 'climb';
        o.k = phase * 5;
        o.squeeze = clamp(Math.min(phase, 1 - phase) * segment.ticks / 6, 0.3, 1);
        turn = Math.sin(phase * 5 * TAU) * 0.05;
        feet = 0.95;
        flip = 1;
        shadow = false;
      }
      break;
    case 'fall':
      o.pose = 'fall';
      o.k = t * 3;
      o.eyes = 'wide';
      turn = -0.25 + phase * 0.6 + Math.sin(t * 17) * 0.07;
      feet = 0.5;
      shadow = false;
      break;
    case 'slide':
      o.pose = 'slide';
      o.k = t * 5;
      o.eyes = 'happy';
      turn = heading * 0.94 - 0.08;   // sits on the chute, leaning back a little
      feet = 0.6;
      shadow = false;
      break;
    case 'ride':   // the plank tips under its paws, or the cabin carries it up
      o.pose = saw ? 'idle' : 'freeze';   // all four paws on the plank
      turn = sawTilt;
      o.eyes = saw ? 'wide' : 'open';
      shadow = false;
      break;
    case 'look':
      // spots the seed, sits up and takes it
      o.pose = phase < 0.3 ? 'freeze' : phase < 0.62 ? 'reach' : 'eat';
      break;
    case 'eat':
      o.pose = 'eat';
      o.k = t * 1.1;
      o.cheeks = phase < 0.3 ? 0 : phase < 0.65 ? 0.5 : 1;
      if (t % 2.3 < 0.12) o.eyes = 'blink';
      break;
    case 'sit':
      o.pose = 'sitUp';
      o.cheeks = 1;
      o.eyes = 'happy';
      break;
    case 'shake':
      o.pose = 'sitUp';
      o.eyes = phase < 0.62 ? 'squint' : time % 3.7 < 0.13 ? 'blink' : 'open';
      turn = Math.sin(phase * 33) * (1 - phase) * 0.16;
      y += 0.05;
      shadow = false;
      break;
    case 'sniff':
      o.pose = 'sniff';
      o.k = t * 1.5;
      break;
  }
  if (shadow) {   // where it touches the plank
    oval(ctx, x, y + 0.014, HAMSTER_RADIUS * 0.9, HAMSTER_RADIUS * 0.11, 'rgba(92,58,34,.2)');
    oval(ctx, x, y + 0.008, HAMSTER_RADIUS * 0.62, HAMSTER_RADIUS * 0.07, 'rgba(92,58,34,.3)');
  }
  ctx.save();
  ctx.translate(x, y);
  // The hamster API measures strokes in CSS pixels.
  ctx.scale(flip / cellSize, 1 / cellSize);
  ctx.rotate(turn);
  if (o.squeeze) ctx.scale(o.squeeze, 1);
  ctx.translate(0, -radius * feet);
  litHamster(ctx, radius, o, flip, course.cols);
  ctx.restore();
  if (pose === 'eat' && phase > 0.12) {   // husks fall as it nibbles
    for (let i = 0; i < 5; i++) {
      const f = (phase * 5 + i / 5) % 1;
      if (f < 0.6) oval(ctx, x + dir * (0.3 + (i - 2) * 0.03 + f * 0.06), y - 0.42 + f * f * 1.15, 0.016, 0.009, i % 2 ? '#4a3b36' : '#e8d9bd', i + f * 6);
    }
  }
  if (pose === 'sit' || (pose === 'eat' && phase > 0.5)) {
    for (const [dx, a] of [[0.40, 0.4], [0.46, -0.7], [-0.32, 1.9]]) oval(ctx, x + dir * dx, y - 0.012, 0.02, 0.01, '#4a3b36', a);
  }
  if (run?.outcome === 'fell' && pose === 'shake') {   // shavings fly up where it lands
    const rand = rng(77);
    for (let i = 0; i < 9; i++) {
      const side = i % 2 ? 1 : -1;
      const reach = phase * side * (0.2 + 0.05 * i);
      shaving(ctx, x + reach, bedding(course) - Math.sin(Math.min(1, phase * 1.4) * Math.PI) * (0.12 + i * 0.04) + phase * 0.05,
        0.09 + (i % 3) * 0.02, phase * 5 * side + i, rand);
    }
  }
}

// The close-up for the „Hotovo!“ card: Semínko from the front, cheeks full,
// still nibbling. time in seconds.
export function paintCheer(canvas, time = 0) {
  const style = getComputedStyle(canvas);
  const width = parseFloat(style.width) || 0;
  const height = parseFloat(style.height) || 0;
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  if (!width || !height) return;
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  // Leave room on both sides for the wider cheek as Semínko chews.
  const radius = Math.min(width / 3.64, height / 2.3);
  ctx.translate(width / 2, height * 0.52);
  drawHamsterFront(ctx, SEMINKO, radius, time, { pose: 'nibble', cheeks: 1, eyes: time % 2.9 < 0.16 ? 'blink' : 'happy', shadow: true });
}

function bracket(ctx, x, y, w, h) {
  const c = 0.17;
  const corners = [[[x, y + c], [x, y], [x + c, y]], [[x + w - c, y], [x + w, y], [x + w, y + c]],
    [[x + w, y + h - c], [x + w, y + h], [x + w - c, y + h]], [[x + c, y + h], [x, y + h], [x, y + h - c]]];
  for (const [color, width] of [['rgba(255,250,236,.95)', 0.075], ['#a53d52', 0.04]]) {
    for (const corner of corners) line(ctx, corner, color, width);
  }
}

// options: { run, tick, time (seconds, for the idle hamster), selected, mini }
export function paintBoard(canvas, course, options = {}) {
  const { cols, tiles } = course;
  const style = getComputedStyle(canvas);
  const rect = { width: parseFloat(style.width) || 0, height: parseFloat(style.height) || 0 };
  const ctx = canvasContext(canvas, rect, cols);
  if (!ctx) return;
  const { run, tick = 0, time = 0, selected, mini = false } = options;
  const px = canvas.width / cols;
  paintCage(canvas, ctx, course);
  ctx.translate(0, headRoom(canvas, course));
  const seedEvent = run?.events.find(event => event.type === 'seed');
  const layers = tiles.map(tile => {
    const liftDirection = tile.flip ? -1 : 1;
    const effect = run?.effects[tileId(tile)];
    const f = progress(effect, tick);
    const o = { f, claimed: tile.type === 'goal' && Boolean(seedEvent) && tick >= seedEvent.tick + 14 };
    if (tile.type === 'lift') {
      o.connected = tiles.some(other => other.type === 'wheel'
        && other.x === tile.x - liftDirection && other.y === Math.max(tile.y, rightRow(tile)));
    }
    if (tile.type === 'wheel') {
      o.leftGear = tiles.some(other => other.type === 'lift' && other.flip
        && other.x === tile.x - 1 && rightRow(other) === tile.y);
      o.turn = (f * 8 - progress(effect?.release, tick) * 4) * Math.PI * (run?.dir || 1);
    }
    return { tile, o, moving: f > 0 && (f < 1 || tile.type === 'wheel' || tile.type === 'lift' || tile.type === 'seesaw') };
  });
  for (const { tile, o, moving } of layers) blitPart(ctx, tile, o, 'back', px, moving);
  for (const { tile } of layers) {
    if (!tile.fixed) continue;   // a small brass padlock on the parts of a challenge
    const top = Math.min(tile.y, rightRow(tile));
    ctx.beginPath();
    ctx.arc(tile.x + 0.15, top + 0.115, 0.05, Math.PI, 0);
    ctx.strokeStyle = '#8d7763';
    ctx.lineWidth = 0.03;
    ctx.stroke();
    box(ctx, tile.x + 0.07, top + 0.11, 0.16, 0.125, 0.03, grad(ctx, 0, top + 0.11, 0, top + 0.235, [[0, '#f1cd75'], [1, '#c2913f']]), 'rgba(110,76,30,.75)');
    oval(ctx, tile.x + 0.15, top + 0.165, 0.018, 0.022, 'rgba(92,58,34,.8)');
  }
  const start = tiles.find(tile => tile.type === 'start');
  if (!mini && start) {
    if (run?.marker && tick >= run.ticks - 46) {   // where the run went wrong
      const marker = run.marker;
      ctx.setLineDash([0.07, 0.07]);
      ctx.beginPath();
      ctx.ellipse(marker.x, marker.y - 0.2, 0.36, 0.3, 0, 0, TAU);
      ctx.fillStyle = 'rgba(255,236,190,.3)';
      ctx.fill();
      ctx.strokeStyle = '#a53d52';
      ctx.lineWidth = 0.03;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    paintHamster(ctx, course, run, tick, time, rect.width / cols);
  }
  for (const { tile, o, moving } of layers) if (FRONT.has(tile.type)) blitPart(ctx, tile, o, 'front', px, moving);
  if (selected) {   // corner marks just inside the cell, clearly not a part
    const y = Math.min(selected.y, rightRow(selected));
    bracket(ctx, selected.x + 0.07, y + 0.07, 0.86, Math.abs(rightRow(selected) - selected.y) + 0.86);
  }
}
