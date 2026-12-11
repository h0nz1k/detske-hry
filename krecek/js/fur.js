// Furry Dzungarian hamsters. Every pose is described by a smooth silhouette,
// a coat (the colour map: back, dorsal stripe, flank arches, white belly),
// a fur flow field and a few skin details. From that a sprite is rendered
// once — soft base, hundreds of short tapered hairs in the coat colours,
// fluffy tufts along the edge — and cached per variant × pose × frame × size.
// The game then only blits sprites.
import { drawIcon } from './icons.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const mixc = (a, b, k) => [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * k));

const SKIN = [243, 190, 186], SKIN_D = [220, 160, 160], NOSE = [226, 132, 146], NOSE_S = [204, 122, 134], INK = [84, 58, 52];

const _pal = {};
function pal(v) {
  return _pal[v.id] || (_pal[v.id] = {
    fur: hex(v.fur), top: hex(v.furTop), band: hex(v.band), belly: hex(v.belly), stripe: hex(v.stripe),
    line: hex(v.line), ear: mixc(hex(v.ear), hex(v.furTop), 0.35),
    cheek: mixc(hex(v.fur), hex(v.belly), 0.20),   // the fur over a cheek pouch: the coat, a shade paler where it is stretched
  });
}

// Closed Catmull-Rom spline through pts → dense polyline
function loop(pts, seg = 7) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let j = 0; j < seg; j++) {
      const t = j / seg, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (p2[0] - p0[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (3 * p1[0] - p0[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (p2[1] - p0[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (3 * p1[1] - p0[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  return out;
}
export function trace(ctx, pl, k = 1) {
  ctx.beginPath();
  ctx.moveTo(pl[0][0] * k, pl[0][1] * k);
  for (let i = 1; i < pl.length; i++) ctx.lineTo(pl[i][0] * k, pl[i][1] * k);
  ctx.closePath();
}
// Smooth open curve through points
function curve(ctx, pts) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
  }
  ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
}
function oval(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.001, rx), Math.max(0.001, ry), rot, 0, TAU); }
// Soft-edged blob of colour (for the coat map)
function blob(g, x, y, rx, ry, rot, col, soft = 0.5, alpha = 1) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(Math.max(0.001, rx), Math.max(0.001, ry));
  const gr = g.createRadialGradient(0, 0, 1 - soft, 0, 0, 1);
  gr.addColorStop(0, rgba(col, alpha)); gr.addColorStop(1, rgba(col, 0));
  g.fillStyle = gr; g.fillRect(-1, -1, 2, 2);
  g.restore();
}

// A cheek pouch is part of the head and lies under the same fur: no colour of its own, no rim.
// Over the finished fur it only gets its form: a light where the lamp hits it (lx, ly: −1…1
// inside the ball), a soft core shadow inside its lower rim (angles a0…a1, 0 = +x, clockwise on
// the screen) and, when stuffed, a few bumps of the grain in it. Soft blobs only, so it never
// reads as a drawn line.
const SHADOW = [70, 46, 36], LIGHT = [255, 255, 255];
function pouchForm(g, x, y, rx, ry, a0, a1, k, lx, ly, light, bumps = 0) {
  const n = 12;
  for (let i = 0; i <= n; i++) {   // (blobs drawn out along the rim: one smooth crescent, no spots)
    const a = a0 + (a1 - a0) * i / n, e = Math.sin(Math.PI * i / n), ca = Math.cos(a), sa = Math.sin(a);
    blob(g, x + ca * rx * 0.82, y + sa * ry * 0.82, 0.42 * Math.hypot(sa * rx, ca * ry), 0.26 * Math.min(rx, ry), Math.atan2(ca * ry, -sa * rx), SHADOW, 1, (0.02 + 0.07 * e) * k);
  }
  blob(g, x + lx * rx, y + ly * ry, rx * 0.62, ry * 0.52, 0, LIGHT, 1, light);
  if (bumps > 0) for (const [bx, by, br] of [[-0.30, 0.38, 0.20], [0.22, 0.46, 0.17], [-0.02, 0.10, 0.19], [0.42, 0.02, 0.15], [-0.48, -0.04, 0.16]]) {
    blob(g, x + bx * rx - br * rx * 0.25, y + by * ry - br * ry * 0.3, br * rx, br * ry, 0, LIGHT, 1, 0.10 * bumps);
    blob(g, x + bx * rx + br * rx * 0.3, y + by * ry + br * ry * 0.45, br * rx, br * ry * 0.8, 0, SHADOW, 1, 0.06 * bumps * k);
  }
}

// ───────────────────────────────────────────────────────────── fur engine

let _map = null;    // low-res coat map (read back)
const _pool = [];   // scratch canvases the bodies are built on

function hairSizes(R) {
  // about 3–8 device px long whatever the sprite size: short, fine, dense — fluff, not spines
  const len = clamp(0.105 * R, 3.4, 8.5) / R;
  return { len, w: Math.max(len * 0.22, 0.95 / R) };
}

// One furry body. L: { outline, coat(g), flow(x,y), len(x,y), shade(g), contour, rim, felt,
// warp(x,y), rest }. The hairs are seeded in the resting body (rest: its bounds)
// and carried into the pose by warp, so the coat moves with the animal instead of
// shimmering in place. A generator: it yields between small chunks of work.
function* furLayer(ctx, L, R, box, rand) {
  const [x0, y0, x1, y1] = box, pl = L.outline;
  // low-res copy of the coat, clipped to the silhouette: colour + inside test for the hairs
  const Rm = clamp(R * 0.5, 12, 40);
  const mw = Math.ceil((x1 - x0) * Rm), mh = Math.ceil((y1 - y0) * Rm);
  const mm = _map || (_map = document.createElement('canvas'));
  mm.width = mw; mm.height = mh;
  const mc = mm.getContext('2d', { willReadFrequently: true });
  mc.setTransform(Rm, 0, 0, Rm, -x0 * Rm, -y0 * Rm);
  mc.save(); trace(mc, pl); mc.clip(); L.coat(mc); mc.restore();
  const img = mc.getImageData(0, 0, mw, mh).data;
  const at = (x, y) => {
    const ix = ((x - x0) * Rm) | 0, iy = ((y - y0) * Rm) | 0;
    if (ix < 0 || iy < 0 || ix >= mw || iy >= mh) return -1;
    const i = (iy * mw + ix) * 4;
    return img[i + 3] > 140 ? i : -1;
  };

  // the body is built on the scratch canvas: a silhouette whose edge fades out
  // over a few pixels, then everything is painted "atop" it, so the coat ends
  // in a soft fuzzy rim instead of a hard line
  const m = _pool.pop() || document.createElement('canvas');
  m.width = ctx.canvas.width; m.height = ctx.canvas.height;
  const g = m.getContext('2d');
  g.setTransform(R, 0, 0, R, -x0 * R, -y0 * R);
  g.lineJoin = 'round'; g.lineCap = 'round';
  const fe = clamp(2.4 / R, 0.018, 0.07);
  g.strokeStyle = g.fillStyle = '#888';
  for (const [w, a] of [[2.6, 0.22], [1.7, 0.3], [0.9, 0.45]]) { trace(g, pl); g.globalAlpha = a; g.lineWidth = fe * w; g.stroke(); }
  g.globalAlpha = 1; trace(g, pl); g.fill();
  g.globalCompositeOperation = 'source-atop';
  L.coat(g);
  yield;
  // the soft edge of the body is half-transparent coat: over a pale floor it would be a pale rim round the
  // animal. With `rim` the fading edge itself is tinted in a darker shade of the coat (under the wisps that
  // break the silhouette, so it stays fur and never becomes a drawn line)
  const rim = () => {
    if (!L.rim) return;
    g.strokeStyle = L.rim;
    for (const [w, a] of [[3.4, 0.26], [2.0, 0.38], [1.0, 0.5]]) { trace(g, pl); g.globalAlpha = a; g.lineWidth = fe * w; g.stroke(); }
    g.globalAlpha = 1;
  };
  if (L.felt) rim();

  if (!L.felt) {
    const { len: len0, w: w0 } = hairSizes(R);
    let A = 0, bx0 = 9, by0 = 9, bx1 = -9, by1 = -9;
    for (let i = 0; i < pl.length; i++) {
      const p = pl[i], q = pl[(i + 1) % pl.length];
      A += p[0] * q[1] - q[0] * p[1];
      bx0 = Math.min(bx0, p[0]); bx1 = Math.max(bx1, p[0]); by0 = Math.min(by0, p[1]); by1 = Math.max(by1, p[1]);
    }
    const sign = A > 0 ? 1 : -1; A = Math.abs(A) / 2;
    if (L.warp) [bx0, by0, bx1, by1] = L.rest;
    const N = Math.round(clamp(1.4 * A / (len0 * w0 * 0.5), 40, 16000) * (L.density || 1));
    let groups = new Map();
    const hair = (x, y, a, l, w, i, u) => {
      let r = img[i], gg = img[i + 1], b = img[i + 2];
      const lum = (r + gg + b) / 3;
      // gentle agouti ticking on the back, quiet grey shadows in the white fur
      const k = lum > 222 ? (u < 0.26 ? -0.06 : u < 0.36 ? -0.11 : 0.03)
                          : (u < 0.26 ? -0.11 : u < 0.36 ? -0.20 : u < 0.66 ? 0.09 : u < 0.76 ? 0.17 : 0);
      if (k < 0) { r *= 1 + k; gg *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; gg += (255 - gg) * k; b += (255 - b) * k; }
      const key = ((r >> 3) << 10) | ((gg >> 3) << 5) | (b >> 3);
      let arr = groups.get(key);
      if (!arr) groups.set(key, arr = []);
      const ca = Math.cos(a), sa = Math.sin(a), hw = w / 2;
      arr.push(x - sa * hw, y + ca * hw, x + sa * hw, y - ca * hw, x + ca * l, y + sa * l);
    };
    const paint = function* (alpha) {
      g.globalAlpha = alpha;
      let n = 0;
      for (const [key, arr] of groups) {
        g.fillStyle = `rgb(${((key >> 10) << 3) | 4},${(((key >> 5) & 31) << 3) | 4},${((key & 31) << 3) | 4})`;
        g.beginPath();
        for (let i = 0; i < arr.length; i += 6) {
          g.moveTo(arr[i], arr[i + 1]); g.lineTo(arr[i + 2], arr[i + 3]); g.lineTo(arr[i + 4], arr[i + 5]); g.closePath();
        }
        g.fill();
        if ((n += arr.length) > 6000) { n = 0; yield; }
      }
      g.globalAlpha = 1;
    };
    const jit = L.jitter || 0.55;
    for (let n = 0, tries = 0; n < N && tries < N * 5; tries++) {
      let x = bx0 + rand() * (bx1 - bx0), y = by0 + rand() * (by1 - by0);
      const u = rand(), ja = rand(), jl = rand();
      if (L.warp) [x, y] = L.warp(x, y);
      const i = at(x, y);
      if (i < 0) continue;
      n++;
      hair(x, y, L.flow(x, y) + (ja - 0.5) * jit, len0 * (0.65 + 0.7 * jl) * L.len(x, y), w0, i, u);
      if (n % 500 === 0) yield;
    }
    yield* paint(0.82);
    rim();
    // fine wisps breaking the silhouette
    groups = new Map();
    g.globalCompositeOperation = 'source-over';
    const step = w0 * 0.95;
    let acc = 0;
    for (let i = 0; i < pl.length; i++) {
      const p = pl[i], q = pl[(i + 1) % pl.length];
      const ex = q[0] - p[0], ey = q[1] - p[1], el = Math.hypot(ex, ey) || 1e-6;
      const nx = sign * ey / el, ny = -sign * ex / el;   // outward normal
      for (acc += el; acc > 0; acc -= step) {
        const t = rand(), x = p[0] + ex * t, y = p[1] + ey * t;
        const ci = at(x - nx * 0.07, y - ny * 0.07);
        if (ci < 0) continue;
        const f = L.flow(x - nx * 0.05, y - ny * 0.05), fx = Math.cos(f), fy = Math.sin(f);
        const d = fx * nx + fy * ny;
        if (d < -0.5) continue;                       // the fur lies flat here
        const a = Math.atan2(fy * 0.8 + ny * 0.45, fx * 0.8 + nx * 0.45) + (rand() - 0.5) * 0.5;
        const ll = len0 * (0.35 + 0.5 * rand()) * L.len(x, y) * (1 - 0.5 * Math.max(0, d)) * (L.wisp || 1);
        hair(x - nx * 0.035, y - ny * 0.035, a, ll, w0 * 1.15, ci, rand());
      }
    }
    yield* paint(0.62);
    g.globalCompositeOperation = 'source-atop';
  }
  // form shading on top of the fur
  if (L.shade) L.shade(g);
  g.globalCompositeOperation = 'source-over';
  // a faint darker halo keeps a pale hamster readable on a pale floor
  if (L.contour) {
    ctx.lineJoin = 'round';
    for (const [w, a] of [[2.2, 0.35], [1, 0.8]]) { trace(ctx, pl); ctx.globalAlpha = a; ctx.strokeStyle = L.contour; ctx.lineWidth = clamp(2.6 / R, 0.022, 0.075) * w; ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(m, 0, 0); ctx.restore();
  m.width = m.height = 1;
  _pool.push(m);
}

// A few loose hairs over an ellipse (ear base, paws sunk in fur…)
function furPatch(ctx, R, rand, cx, cy, rx, ry, col, ang, n, lenK = 1, rot = 0) {
  const { len, w } = hairSizes(R), cr = Math.cos(rot), sr = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const a = rand() * TAU, d = Math.sqrt(rand());
    const ex = Math.cos(a) * rx * d, ey = Math.sin(a) * ry * d;
    const x = cx + ex * cr - ey * sr, y = cy + ex * sr + ey * cr;
    const u = rand(), k = u < 0.3 ? -0.14 : u < 0.6 ? 0.12 : 0;
    const c = k < 0 ? col.map(v => v * (1 + k)) : col.map(v => v + (255 - v) * k);
    const an = ang + (rand() - 0.5) * 0.6, l = len * lenK * (0.6 + 0.7 * rand());
    const ca = Math.cos(an), sa = Math.sin(an), hw = w * 0.6;
    ctx.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
    ctx.beginPath(); ctx.moveTo(x - sa * hw, y + ca * hw); ctx.lineTo(x + sa * hw, y - ca * hw); ctx.lineTo(x + ca * l, y + sa * l); ctx.closePath(); ctx.fill();
  }
}

// Short furry limb (tapered capsule) from a to b
function furLimb(ctx, R, rand, ax, ay, ar, bx, by, br, col, line) {
  const a = Math.atan2(by - ay, bx - ax), nx = -Math.sin(a), ny = Math.cos(a);
  const shape = () => {
    ctx.beginPath();
    ctx.moveTo(ax + nx * ar, ay + ny * ar); ctx.lineTo(bx + nx * br, by + ny * br);
    ctx.arc(bx, by, br, a + Math.PI / 2, a - Math.PI / 2, true);
    ctx.lineTo(ax - nx * ar, ay - ny * ar);
    ctx.arc(ax, ay, ar, a - Math.PI / 2, a + Math.PI / 2, true);
    ctx.closePath();
  };
  if (line) { shape(); ctx.strokeStyle = line; ctx.lineWidth = 0.06; ctx.stroke(); }
  shape(); ctx.fillStyle = rgba(col); ctx.fill();
  const L = Math.hypot(bx - ax, by - ay), hs = hairSizes(R);
  const n = Math.round(clamp(1.6 * (L + br) * (ar + br) / (hs.len * hs.w * 0.5), 8, 500));
  furPatch(ctx, R, rand, (ax + bx) / 2, (ay + by) / 2, L / 2 + br * 0.6, (ar + br) / 2, col, a, n, 0.8, a);
}

// Tiny pink paw with fingers
function paw(ctx, R, x, y, rx, ry, rot, far = false) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  oval(ctx, 0, 0, rx, ry); ctx.fillStyle = rgba(far ? SKIN_D : SKIN); ctx.fill();
  ctx.strokeStyle = 'rgba(150,84,90,0.45)'; ctx.lineWidth = Math.max(0.012, 0.8 / R); ctx.stroke();
  if (R * rx > 3.2) {
    ctx.strokeStyle = 'rgba(160,90,96,0.6)'; ctx.lineWidth = Math.max(0.011, 0.7 / R); ctx.lineCap = 'round';
    for (const k of [-0.42, 0, 0.42]) { ctx.beginPath(); ctx.moveTo(rx * 0.25, ry * k * 1.3); ctx.lineTo(rx * 0.95, ry * k * 1.5); ctx.stroke(); }
  }
  ctx.restore();
}

// Long fine whisker: dark hairline with a light one beside it, so it reads on any room
function whisker(ctx, R, x, y, a, len, bend) {
  const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
  const mx = (x + ex) / 2 - Math.sin(a) * bend, my = (y + ey) / 2 + Math.cos(a) * bend;
  const lw = Math.max(0.008, 0.75 / R);
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(mx, my, ex, ey);
  ctx.strokeStyle = 'rgba(74,56,50,0.36)'; ctx.lineWidth = lw * 1.4; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.62)'; ctx.lineWidth = lw * 0.7; ctx.stroke();
}

function earFlap(ctx, P, x, y, rx, ry, rot, far) {
  // small rounded flap: darker furry rim, grey-pink inside with a soft shadow; no outline
  const rim = mixc(P.top, [84, 66, 62], 0.3);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  oval(ctx, 0, 0, rx, ry); ctx.fillStyle = rgba(rim); ctx.fill();
  if (!far) {
    const g = ctx.createLinearGradient(0, -ry, 0, ry);
    g.addColorStop(0, rgba(mixc(P.ear, [255, 240, 236], 0.25))); g.addColorStop(0.55, rgba(P.ear)); g.addColorStop(1, rgba(mixc(P.ear, [96, 66, 70], 0.45)));
    oval(ctx, rx * 0.04, ry * 0.10, rx * 0.70, ry * 0.76); ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.93, ry * 0.93, 0, Math.PI * 1.05, Math.PI * 1.75);     // light catching the rim
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = rx * 0.10; ctx.lineCap = 'round'; ctx.stroke();
  }
  ctx.restore();
}

// ───────────────────────────────────────────────────────────── side view
// True profile, nose at +x, feet on y = 0.68, about 2 units long. A Dzungarian
// is a pear lying on its side: a short wedge of a muzzle, the cheek pouch behind it under the eye,
// the ear close behind the eye, the back highest over the hips.
// p: leg (walk phase), gallop (phase; -1 gathered … 1 stretched), headUp, cheeks,
//    mouth, tongue, whisk, paw (front paw lifted), yawn, scratch

const BK = 0.70;   // side view: rump pulled in, back raised (a round body)
const FLANK = 0.55;   // side view, dark coats: how much paler the flank under the dark back is
function sideSpec(v, p) {
  const P = pal(v);
  // the pouches are always there (a hamster, not a mouse); stuffed ones bulge further
  const st = p.cheeks || 0, c = 1.0 + 0.45 * st, hu = p.headUp || 0, yawn = p.yawn || 0, mouth = Math.max(p.mouth || 0, yawn);
  // stretch: the long, low body of the gallop without its legs (the fall in the course builder)
  const gal = p.gallop === undefined ? null : p.gallop, s = gal === null ? (p.stretch || 0) : Math.cos(gal);
  const walk = p.leg === undefined || p.leg === null ? null : p.leg;
  const scr = p.scratch === undefined ? null : p.scratch;
  const air = Math.max(0, s);
  const lift = (gal !== null ? 0.11 + 0.11 * air : walk !== null ? 0.095 + Math.abs(Math.sin(walk)) * 0.03 : 0);
  const ha = -0.46 * hu + 0.20 * yawn + (scr !== null ? 0.28 : 0) - 0.07 * s;
  const hdx = 0.10 * yawn + 0.13 * s, hdy = 0.16 * yawn - 0.03 * hu - lift + (scr !== null ? 0.05 : 0) + 0.06 * air;
  const px = 0.25, py = -0.25, ca = Math.cos(ha), sa = Math.sin(ha);
  const hk = 1 + 0.10 * c;   // stuffed pouches make the whole head wider
  // a big head (a baby face, ~45 % of the length): scaled up around the throat, so the pouch stays on the floor
  const HS = 1.13, qx = 0.30, qy = 0.45;
  const hs = (x, y) => [qx + (x - qx) * hk * HS, qy + (y - qy) * HS];
  const hp = (x, y) => { [x, y] = hs(x, y); return [px + (x - px) * ca - (y - py) * sa + hdx, py + (x - px) * sa + (y - py) * ca + hdy]; };
  // the back of the head turns only half as much, so the nape never folds
  const hpn = (x, y) => { const a = ha * 0.5, c2 = Math.cos(a), s2 = Math.sin(a); [x, y] = hs(x, y); return [px + (x - px) * c2 - (y - py) * s2 + hdx, py + (x - px) * s2 + (y - py) * c2 + hdy]; };
  const H = (g) => { g.translate(px + hdx, py + hdy); g.rotate(ha); g.translate(qx - px, qy - py); g.scale(hk * HS, HS); g.translate(-qx, -qy); };
  // the cheek pouch lies BEHIND the muzzle: under the eye (fur between them) and back to the neck. It is
  // covered by the coat and has no outline; the short wedge of the muzzle with the nose, the whisker pad
  // and the whiskers sticks out in front of it. A stuffed one is a heavy drop: it grows back and down,
  // sags (most at its back) and is a little lumpy with the grain in it; its belly hangs out of the
  // outline in front of the chest, with a pinch where it meets the neck
  const pcx = 0.615 - 0.10 * st, pcy = -0.03 + 0.085 * st, prx = 0.215 + 0.105 * st, pry = 0.185 + 0.115 * st, sag = 0.10 * st;
  const pp = (t) => {
    const sn = Math.sin(t), cs = Math.cos(t);
    // (lumpy with grain; full and round at its lower back, where it lies on the shoulder: a drop that hangs behind the mouth)
    const L = 1 + 0.055 * st * (Math.sin(3 * t + 1) + Math.sin(5 * t + 2)) / 2 + 0.035 * st * Math.max(0, -2 * sn * cs) + 0.03 * st * Math.max(0, 2 * sn * cs);
    return [pcx + cs * prx * L, pcy + sn * pry * L + sag * Math.max(0, sn) * (1 - 0.5 * cs)];
  };
  const pbot = pcy + pry + sag;   // its lowest point
  // where its belly ends: the pinch under it. A stuffed pouch hangs free in front of the shoulder: its belly turns
  // back up into a notch between pouch and chest (the outline changes, it is not a thick neck)
  const tb = 1.62 + 0.24 * st, pin = [pp(tb)[0] - 0.05 + 0.03 * st, pp(tb)[1] + 0.04 - 0.02 * st];
  const pale = sstep(150, 215, (P.fur[0] + P.fur[1] + P.fur[2]) / 3);   // pearl, mandarin: little contrast between coat and pouch
  const EX = 0.62, EY = -0.385;   // the eye: clear above the pouch (fur between them), well behind the muzzle
  // squash & stretch around the belly line: long and low in full flight, bunched up when gathered
  const sx = 1 + 0.17 * s, sy = 1 - 0.11 * s, ry = -0.24 * yawn;
  const wig = walk !== null ? Math.sin(walk) * 0.02 : 0;   // shoulders and hips take turns
  // a ball, not a loaf: the rump is pulled in towards the shoulders and the back rises over it
  const bx = (x) => x * sx * (x < 0 ? BK : 1);
  const B = (x, y) => [bx(x), (y - 0.655) * sy + 0.655 - lift];

  // a dome from the nape over the round rump (a hamster is a ball, not a loaf)
  const back = [[0.10, -0.665 + wig], [-0.16, -0.875 + ry * 0.3], [-0.40, -0.89 + ry * 0.4], [-0.74, -0.73 + ry - wig], [-0.96, -0.45 + ry - wig], [-1.03, -0.10 + ry * 0.6]];
  // one unbroken line from the rump over the crown: the shoulder point lies on the arc
  // between the back and the top of the head (never below it: a dip there reads as a neck)
  const crown = hpn(0.42, -0.60), hump = B(back[1][0], back[1][1]);
  const nape = [(crown[0] + hump[0]) / 2, (crown[1] + hump[1]) / 2 - 0.035];
  const pts = [
    // the muzzle: a short wedge under the round forehead, the nose on its tip
    hp(1.046, -0.185), hp(1.018, -0.272), hp(0.945, -0.385), hp(0.86, -0.48), hp(0.66, -0.555), crown,
    nape, ...back.slice(1).map(([x, y]) => B(x, y)), B(-0.96, 0.24 + ry * 0.3),
    B(-0.74, 0.50), B(-0.42, 0.655), B(-0.15, 0.68), B(0.20, 0.675), B(0.42, 0.66), B(0.56, 0.635),
    // the chest, a pinch where the pouch hangs over it, then the belly and front of the pouch
    hp(0.575 - 0.025 * st, 0.53 + 0.025 * st - 0.03 * hu), hp(0.60 - 0.12 * st, 0.36 + 0.15 * st - 0.03 * hu), hp(...pin),
    ...[tb, 1.3 + 0.28 * st, 0.95 + 0.17 * st, 0.6 + 0.08 * st, 0.25 - 0.17 * st].map(t => hp(...pp(t))).map(([x, y]) => [x, Math.min(y, 0.69)]),   // never under the floor
    // the jaw in front of the pouch, the lip, the underside of the nose
    hp(0.85 - 0.02 * st, 0.005 - 0.025 * st + 0.02 * mouth), hp(0.96, -0.05 + 0.02 * mouth), hp(1.024, -0.106),   // (stuffed: a break between the jaw and the front of the pouch)
  ];
  const outline = loop(pts, 7);
  const nose = hp(0.95, -0.15), fan = hp(pcx + 0.7 * prx, pcy - 0.6 * pry), pc = hp(pcx, pcy + sag * 0.5);

  const coat = (g) => {
    g.fillStyle = rgba(P.fur); g.fillRect(-2, -2, 4, 4);
    const lg = g.createLinearGradient(0, -0.88 - lift, 0, -0.08 - lift);
    lg.addColorStop(0, rgba(P.top, 1)); lg.addColorStop(1, rgba(P.top, 0));
    g.fillStyle = lg; g.fillRect(-2, -2, 4, 2.3);
    // the dark coats: the flank under the dark back is a shade paler (the pale of the band reaching up),
    // so the body still stands out of the floor in the dark attic
    if (pale < 0.9) blob(g, bx(0.02), -0.20 - lift, 0.44, 0.27, 0, P.band, 1, FLANK * (1 - pale));
    // darker bars that run down between the arches
    for (const [x, y, rx, ry2, rot] of [[0.33, 0.08, 0.10, 0.28, 0.25], [-0.12, 0.10, 0.10, 0.20, 0], [-0.57, 0.12, 0.10, 0.20, -0.1]]) {
      blob(g, bx(x), y - lift, rx, ry2, rot, P.stripe, 0.9, 0.30);
    }
    // the neck behind the pouch stays in the darker side colour; the pouch itself wears the coat, a shade paler
    // where it is stretched (the white of the belly comes up over its lower half, below)
    g.save(); H(g);
    blob(g, pcx - prx - 0.02, pcy + 0.08, 0.09, pry + 0.10, 0.12, mixc(P.top, P.fur, 0.45), 0.9, 0.55);
    blob(g, pcx, pcy - 0.05 * pry, prx * 1.02, pry * 1.0, 0, P.cheek, 0.4, 0.95);
    blob(g, pcx + 0.12 * prx, pcy - 0.30 * pry, prx * 0.75, pry * 0.6, -0.2, mixc(P.fur, P.belly, 0.34), 1, 0.4 * st);   // stretched a shade paler on its upper front
    g.restore();
    for (const [grow, col] of [[0.085, P.band], [0, P.belly]]) {
      blob(g, bx(-0.25), 0.84 - lift, 1.3 * (1 + BK) / 2, 0.48 + grow, 0, col, 0.3);
      blob(g, 0.0 * sx, 0.46 - lift, 0.15 + grow, 0.24 + grow, 0.12, col, 0.6);       // the three arches on the flank
      blob(g, bx(-0.35), 0.42 - lift, 0.22 + grow, 0.30 + grow, 0, col, 0.6);
      blob(g, bx(-0.78), 0.44 - lift, 0.20 + grow, 0.30 + grow, -0.12, col, 0.6);
      g.save(); H(g);
      blob(g, pcx + 0.03, pcy + (0.62 + 0.06 * st) * pry + sag, prx * (0.92 - 0.06 * st) + grow, pry * (0.52 - 0.10 * st) + grow, -0.10, col, 0.6 + 0.35 * st, 1 - 0.15 * st);   // the lower half of the pouch
      blob(g, 0.50, 0.50, 0.17 + grow, 0.17 + grow, 0, col, 0.5);                              // chin and chest
      blob(g, 0.54 - 0.11 * st, 0.28 + 0.16 * st, 0.15 + grow, 0.20 + grow, 0, col, 0.5);      // the chest under the pouch
      blob(g, 0.95, -0.075, 0.095 + grow * 0.5, 0.07 + grow * 0.5, 0.35, col, 0.6);            // lip, chin and whisker pad
      g.restore();
    }
    if (st > 0) {   // a stuffed pouch stands out of the body: the fur behind and under it lies in its shade
      g.save(); H(g);
      // (the pale coats: a cooler, deeper and wider shade, or the pouch melts into the body; still fur in shade, no line)
      const shd = mixc(mixc(P.fur, P.top, 0.5), mixc([104, 92, 90], [92, 96, 112], pale), 0.30 + 0.20 * pale);
      for (let i = 0; i <= 12; i++) {
        const a = Math.PI * (0.50 + 0.82 * i / 12), e = Math.sin(Math.PI * (i + 0.7) / 13.4) ** 0.7, ca = Math.cos(a), sa = Math.sin(a), q = pp(a);
        blob(g, pcx + (q[0] - pcx) * 1.07, pcy + (q[1] - pcy) * 1.07, 0.36 * Math.hypot(sa * prx, ca * pry), 0.105 + 0.03 * pale, Math.atan2(ca * pry, -sa * prx), shd, 1, 0.52 * (1 - 0.08 * pale) * e * st);   // (wide and graded: fur in shade, not a crease)
      }
      g.restore();
    }
    // diffuse dark crown, thin dorsal stripe from the forehead to the rump
    const fh = hp(0.50, -0.43);
    blob(g, fh[0], fh[1], 0.24, 0.13, ha + 0.55, P.stripe, 0.9, 0.5);
    // (it runs straight along the spine and melts away over the hips: no hook down the rump)
    const sp = [hp(0.58, -0.48), hpn(0.44, -0.47), [nape[0], nape[1] + 0.125], ...back.slice(1, 3).map(([x, y]) => B(x, y + 0.125)), B(-0.82, -0.66 + ry - wig)];
    const fade = (al) => {
      const lg2 = g.createLinearGradient(sp[0][0], 0, sp[sp.length - 1][0], 0);
      lg2.addColorStop(0, rgba(P.stripe, 0)); lg2.addColorStop(0.12, rgba(P.stripe, al)); lg2.addColorStop(0.70, rgba(P.stripe, al)); lg2.addColorStop(1, rgba(P.stripe, 0));
      return lg2;
    };
    g.lineCap = 'round'; g.lineJoin = 'round';
    curve(g, sp); g.strokeStyle = fade(0.24); g.lineWidth = 0.19; g.stroke();
    curve(g, sp); g.strokeStyle = fade(0.95); g.lineWidth = 0.066; g.stroke();
  };

  const flow = (x, y) => {
    const w = sstep(0.18, 0.55, x);
    let hx = x - nose[0], hy = y - nose[1]; const hl = Math.hypot(hx, hy) || 1; hx /= hl; hy /= hl;
    const d = 0.8 * clamp(y + lift + 0.15, 0, 0.8) + (x < -0.6 ? (y + lift > 0 ? 0.5 : -0.5) * sstep(-0.6, -1.0, x) : 0);
    const bx = -Math.cos(d), by = Math.sin(d);
    let fx = hx * w + bx * (1 - w), fy = hy * w + by * (1 - w);
    // on the pouch the hairs fan out from the corner of the mouth and wrap round the ball
    const wp = 1 - sstep(0.75, 1.2, Math.hypot((x - pc[0]) / (prx * hk * HS), (y - pc[1]) / (pry * HS)));
    if (wp > 0) {
      let qx2 = x - fan[0], qy2 = y - fan[1]; const ql = Math.hypot(qx2, qy2) || 1; qx2 /= ql; qy2 /= ql;
      const rx2 = (x - pc[0]) / (prx * hk * HS), ry2 = (y - pc[1]) / (pry * HS);
      qx2 += -ry2 * 0.35; qy2 += rx2 * 0.35;   // a slight swirl: they follow the round of it
      fx += (qx2 - fx) * wp; fy += (qy2 - fy) * wp;
    }
    return Math.atan2(fy, fx);
  };
  const len = (x, y) => {
    const dn = Math.hypot(x - nose[0], y - nose[1]);
    return dn < 0.30 ? 0.5 : dn < 0.5 ? 0.75 : (x < -0.7 || (y + lift > 0.2 && x > 0.3)) ? 1.15 : 1;
  };
  const warp = (x, y) => {
    const w = sstep(0.18, 0.55, x), b = B(x, y), h = hp(x, y);
    return [b[0] + (h[0] - b[0]) * w, b[1] + (h[1] - b[1]) * w];
  };
  const shade = (g) => {
    const sh = g.createLinearGradient(0, 0.05 - lift, 0, 0.72 - lift);
    sh.addColorStop(0, 'rgba(70,46,36,0)'); sh.addColorStop(1, 'rgba(70,46,36,0.24)');
    g.fillStyle = sh; g.fillRect(-2, -2, 4, 4);
    blob(g, bx(-0.42), -0.72 - lift, 0.75 * BK, 0.22, 0, [255, 255, 255], 1, 0.13);
    // the round haunch
    blob(g, bx(-0.30), 0.30 - lift, 0.10, 0.36, 0.15, [70, 46, 36], 1, 0.10);
    g.save(); H(g);
    // the head is its own round shape: a soft shadow down the neck, behind the ear and the pouch
    // (soft blobs, no lines: a line here reads as a collar)
    for (const [x, y, ry2] of [[0.29, -0.26, 0.20], [0.25, 0.06, 0.22], [0.28 - 0.10 * c, 0.36, 0.20]]) blob(g, x, y, 0.10, ry2, 0, SHADOW, 1, 0.13);
    // the cheek pouch: a ball under the fur. Light on its upper front, a core shadow inside its belly and
    // back, the fur pinched in the shadow where it meets the neck, its own shadow on the chest under it
    const pk = (0.75 + 0.45 * st) * (1 + 0.6 * pale);
    for (let i = 0; i <= 10; i++) {   // the pinch behind and under it: one thin crescent that hugs its back and belly
      const a = Math.PI * (0.50 + 0.62 * i / 10), e = Math.sin(Math.PI * (i + 1) / 12), ca = Math.cos(a), sa = Math.sin(a);
      blob(g, pcx + ca * prx * 1.03, pcy + sa * pry * 1.03 + sag * Math.max(0, sa) * (1 - 0.5 * ca), 0.36 * Math.hypot(sa * prx, ca * pry), 0.045, Math.atan2(ca * pry, -sa * prx), SHADOW, 1, (0.03 + 0.13 * e) * (0.35 + 0.30 * st) * (1 - 0.5 * pale));
    }
    pouchForm(g, pcx, pcy + sag * 0.5, prx, pry + sag * 0.5, 0.30 * Math.PI, 1.05 * Math.PI, pk * 0.6 * (1 - 0.45 * pale), 0.05, -0.44, (0.18 + 0.16 * st) * (1 + 0.4 * pale), st * (1 - 0.6 * pale));
    blob(g, pcx + 0.80 * prx, pcy - 0.50 * pry, 0.05, 0.12, 0.45, SHADOW, 1, 0.07 + 0.06 * st);   // the crease behind the whisker pad
    blob(g, pin[0] + 0.10, pin[1] + 0.05, 0.22 - 0.10 * st, 0.065, -0.12, SHADOW, 1, 0.28 - 0.18 * st);   // the chest in the shadow of the pouch
    // the muzzle: a wedge of its own, lit on its bridge, the whisker pad puffed out, a shadow under the jaw
    blob(g, 0.945, -0.115, 0.06, 0.05, 0, LIGHT, 1, 0.34);
    blob(g, 0.90, 0.0 + 0.02 * mouth, 0.08, 0.03, 0.3, SHADOW, 1, 0.22);
    blob(g, EX, EY, 0.145, 0.145, 0, [255, 255, 255], 1, 0.16);       // pale ring around the eye
    g.restore();
  };

  // legs: [hip x, hip y, hip radius, ankle x, ankle y, foot length, foot angle, far, hind]
  const legs = [];
  const hipY = 0.42 - lift;
  if (gal !== null) {
    for (const far of [true, false]) {
      const q = far ? Math.cos(gal - 0.7) : s, u = (q + 1) / 2, o = far ? 0.09 : 0, up = Math.max(0, q);
      legs.push([0.42 * sx, hipY, 0.17, 0.68 + 0.46 * q + o, 0.645 - 0.20 * up - o * 0.3, 0.11, 0.5 - 0.8 * u, far, false]);
      legs.push([bx(-0.55), hipY, 0.22, BK * (-0.62 + o) - 0.76 * q, 0.64 - 0.15 * up - o * 0.3, 0.16, u * (Math.PI + 0.25), far, true]);
    }
  } else if (p.splay !== undefined) {
    // all four legs flung out in a fall (the course builder)
    const w = Math.sin(p.splay * TAU) * 0.06;
    for (const [hx, hy, tx, ty, far] of [[0.52, 0.36, 1.00 + w, 0.70, true], [-0.48, 0.40, -1.00 - w, 0.70, true],
      [0.40, 0.44, 0.80 - w, 0.84, false], [-0.60, 0.44, -0.84 + w, 0.84, false]]) {
      const a = Math.atan2(ty - hy, tx - hx);
      legs.push([hx * sx, hy - lift, 0.14, tx, ty + 0.03, 0.11, a, far, tx < 0]);
    }
  } else if (walk !== null) {
    const st = (ph) => [Math.cos(ph) * (p.stride || 0.27), -Math.max(0, Math.sin(ph)) * (p.step || 0.14)];
    const A1 = st(walk), A2 = st(walk + Math.PI);
    legs.push([0.50, hipY, 0.14, 0.58 + A2[0], 0.635 + A2[1], 0.095, -A2[1] * 3.5, true, false], [BK * -0.46, hipY, 0.17, BK * -0.42 + A1[0], 0.635 + A1[1], 0.135, -A1[1] * 3.5, true, true],
              [0.40, hipY, 0.14, 0.42 + A1[0], 0.65 + A1[1], 0.095, -A1[1] * 3.5, false, false], [BK * -0.58, hipY, 0.17, BK * -0.60 + A2[0], 0.65 + A2[1], 0.135, -A2[1] * 3.5, false, true]);
  } else {
    const pw = p.paw || 0, fwd = 0.22 * yawn;   // front paws slide forward in a stretch
    legs.push([0, 0, 0, 0.58 + fwd, 0.64, 0.085, 0, true, false], [0, 0, 0, BK * -0.40, 0.64, 0.12, 0, true, true]);
    if (pw) legs.push([0.38, 0.44, 0.14, 0.46 + 0.10 * pw + fwd, 0.655 - 0.22 * pw, 0.085, 0.5 * pw, false, false]);
    else legs.push([0, 0, 0, 0.44 + fwd, 0.658, 0.085, 0, false, false]);
    if (scr === null) legs.push([0, 0, 0, BK * -0.56, 0.658, 0.12, 0, false, true]);
  }

  return {
    box: p.splay !== undefined ? [-1.5, -1.35, 1.8, 0.98] : [gal !== null ? -1.68 : -1.34, -1.24, gal !== null ? 1.86 : 1.72, 0.84],
    under(g, R, rand) {
      for (const [hx, hy, hr, x, y, l, rot, far] of legs) {
        if (hr) furLimb(g, R, rand, hx, hy, hr, x, y - 0.03, gal !== null ? 0.07 : 0.058, far ? mixc(P.band, P.fur, 0.5) : P.belly, far ? null : rgba(INK, 0.22));
        paw(g, R, x + Math.cos(rot) * l * 0.75, y + Math.sin(rot) * l * 0.75, l, 0.046, rot, far);
      }
    },
    layers: [{ outline, coat, flow, len, shade, warp, rest: [-1.1, -0.9, 1.1, 0.75], contour: rgba(mixc(P.line, INK, 0.35), 0.5) }],
    over(g, R, rand) {
      g.save(); H(g);
      // near ear, close behind the eye, its base sunk in the fur
      earFlap(g, P, 0.35, -0.595, 0.105, 0.125, -0.30, false);
      furPatch(g, R, rand, 0.41, -0.48, 0.12, 0.075, mixc(P.fur, P.top, 0.5), Math.PI + 0.9, Math.round(clamp(R * 0.3, 8, 40)), 0.9);
      // a small round button of a nose on the tip of the muzzle; the mouth is shut: one fine line under it
      g.save(); g.translate(0.064, -0.060); const nt = p.nose ? -0.012 : 0;   // a twitch of the nose
      oval(g, 0.952, -0.118 + nt, 0.047, 0.052, 0.1); g.fillStyle = rgba(NOSE_S); g.fill();
      oval(g, 0.958, -0.138 + nt, 0.013, 0.013); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fill();
      if (mouth > 0.05) {
        g.beginPath(); g.moveTo(0.955, -0.045); g.lineTo(0.83, -0.005); g.quadraticCurveTo(0.86, 0.04 + 0.13 * mouth, 0.935, 0.02 + 0.08 * mouth); g.closePath();
        g.fillStyle = '#6E3340'; g.fill();
        if (mouth > 0.4) { oval(g, 0.885, 0.01 + 0.06 * mouth, 0.04, 0.02 + 0.03 * mouth, 0.2); g.fillStyle = '#EE8C9C'; g.fill(); }
        g.fillStyle = '#FFFDF4'; g.fillRect(0.918, -0.035, 0.024, 0.038);
      } else {
        g.beginPath(); g.moveTo(0.945, -0.045); g.quadraticCurveTo(0.915, -0.005, 0.845, 0.012);
        g.strokeStyle = rgba(INK, 0.5); g.lineWidth = Math.max(0.014, 0.7 / R); g.lineCap = 'round'; g.stroke();
      }
      if (p.tongue) { oval(g, 0.90, 0.05, 0.036, 0.062, 0.35); g.fillStyle = '#EE8C9C'; g.fill(); }
      g.restore();
      // the whiskers grow out of the whisker pad on the muzzle (dots where they root), in front of the pouch;
      // short ones: long ones stretch the muzzle into a mouse
      const wq = p.whisk || 0, wx = 0.945, wy = -0.118;
      if (R >= 64) { g.fillStyle = rgba(INK, 0.32); for (const [x, y] of [[-0.018, -0.02], [0.012, -0.004], [-0.022, 0.012], [0.006, 0.026]]) { oval(g, wx + x, wy + y, 0.0065, 0.0065); g.fill(); } }
      for (const [a, l, b] of [[-0.85, 0.17, 0.02], [-0.45, 0.21, 0.02], [-0.10, 0.22, 0.01], [0.28, 0.21, -0.015], [0.72, 0.18, -0.02], [1.2, 0.15, -0.02]]) {
        if (R < 64 && (a === -0.45 || a === 0.28 || a === 1.2)) continue;   // small hamster: fewer whiskers
        whisker(g, R, wx, wy, a + wq * (a < 0.5 ? 1 : -0.6), l, b);
      }
      g.restore();
      if (scr !== null) {   // hind leg folded up, the foot scratching behind the ear
        const j = Math.sin(scr * TAU) * 0.05, e = hp(0.34, -0.30);
        const kx = -0.03, ky = 0.10, ax = e[0] - 0.13 + j, ay = e[1] + 0.20 - j, col = mixc(P.fur, P.band, 0.45), ln = rgba(mixc(P.line, INK, 0.5), 0.45);
        // thigh: part of the flank, no outline — only a soft shadow under it and behind the knee
        blob(g, BK * -0.20, 0.40, 0.36, 0.13, -0.50, [70, 46, 36], 1, 0.22);
        furLimb(g, R, rand, BK * -0.46, 0.36, 0.24, kx, ky, 0.12, col, null);
        blob(g, BK * -0.30, 0.16, 0.22, 0.10, -0.52, [255, 255, 255], 1, 0.16);
        // shin and the long pink foot, toes at the ear
        const sa2 = Math.atan2(ay - ky, ax - kx);
        furLimb(g, R, rand, kx, ky, 0.105, ax, ay, 0.06, mixc(col, P.belly, 0.45), ln);
        paw(g, R, ax + Math.cos(sa2 - 0.25) * 0.13, ay + Math.sin(sa2 - 0.25) * 0.13, 0.17, 0.058, sa2 - 0.25);
        if (R > 30) { g.strokeStyle = rgba(INK, 0.35); g.lineWidth = Math.max(0.015, 0.8 / R); g.lineCap = 'round';   // it itches!
          for (const q of [0, 1]) { g.beginPath(); g.arc(e[0] - 0.02, e[1] - 0.02, 0.22 + q * 0.07, -2.5 + j * 4, -1.9 + j * 4); g.stroke(); } }
      }
    },
    meta: { view: 'side', H: { px, py, a: ha, dx: hdx, dy: hdy, qx, qy, kx: hk * HS, ky: HS }, eyes: [[...hp(EX, EY), 0.085 * HS, 1]], outline, lift, sx,
      ears: [[...hp(0.35, -0.595), 0.105 * HS, 0.125 * HS, -0.30 + ha]] },
  };
}

// ───────────────────────────────────────────────────────────── front view
// Sitting / standing / dangling, centred on x = 0, sitting on y = 1.
// p: rise 0..1 (standing tall: a pear on flat hind feet), look -1..1 (head turned),
//    sway (the upper body leans), bow 0..1 (head bent down to the paws), cheeks,
//    chew (-1|1: the cheek that is busy), mouth, tongue,
//    arms 'tuck'|'seed'|'wash'|'out'|'fist', armK, legs 'sit'|'dangle', legK, seedRot, toy

function frontSpec(v, p) {
  const P = pal(v);
  const rs = p.rise || 0, look = p.look || 0, mouth = p.mouth || 0, bow = p.bow || 0, chew = p.chew || 0;
  const st = Math.max(p.cheeks || 0, p.puff || 0), c = 0.85 + 0.45 * st;   // chubby pouches even when empty
  const arms = p.arms || 'tuck', legs = p.legs || 'sit', armK = p.armK || 0, legK = p.legK || 0;
  const up = -0.40 * rs + (arms === 'wash' ? 0.03 * armK : 0), bup = up * 0.5;
  const hup = up + 0.06 * bow;                       // head outline
  const hx = look * 0.12 + (p.sway || 0);            // the head (and with it the shoulders) moves…
  const dx = hx + look * 0.12;                       // …and the face turns further on it
  const fy = hup + 0.07 * bow - 0.04 * rs;           // face: down to the paws, or nose in the air
  // The outline is sampled from smooth profiles (no corner points, so no facets): the head is one round shape,
  // wider than tall, flat on top between the ears; the body is a squat round under it. The two widths are joined
  // by a smooth maximum, so the side runs from the cheeks into the shoulders and hips without a waist.
  // Stuffed, head and pouches are ONE pear: narrower at the skull, widest at the mouth, its round belly running
  // into the shoulders.
  const top = -0.98 + hup, yc = -0.12 + 0.07 * st + hup, bu = yc - top, bd = 0.78 + 0.04 * st, nd = 2 + 0.15 * st;
  const yb = 0.62 + 0.06 * rs, ab = 0.93 + 0.13 * rs - 0.05 * st, hb = 0.75 + 0.50 * rs, nb = 2.6 + 2.4 * rs;   // standing: a squat pear, the round belly widest
  const NY = 20;
  const half = (d) => {
    const a = (1.10 - 0.04 * rs + 0.19 * st + (chew * d > 0 ? 0.05 : 0)) * (1 - 0.13 * d * look);
    const out = [[hx, top]];
    for (let i = 1; i < NY; i++) {
      const y = top + (1 - top) * (1 - Math.cos(Math.PI * i / NY)) / 2;
      const u = y < yc ? (yc - y) / bu : (y - yc) / bd;
      // (the skull stays narrow over stuffed pouches; the crown is pulled in a little, so the ears stand clear of it)
      const wh = u >= 1 ? 0 : y < yc ? a * Math.sqrt(1 - u * u) * (1 - 0.20 * st * Math.pow(Math.sin(Math.PI * u), 2.4)) * (1 - (0.17 + 0.03 * st) * sstep(0.5, 1, u)) : a * Math.pow(1 - Math.pow(u, nd), 1 / nd);
      const ub = y < yb ? (yb - y) / hb : (y - yb) / (1 - yb);
      const wb = ub >= 1 ? 0 : ab * (y < yb ? Math.sqrt(1 - ub * ub) : Math.pow(1 - Math.pow(ub, nb), 1 / nb));
      const h6 = wh ** 4, b6 = wb ** 4, cb = hx * clamp((0.9 - y) / 0.75, 0, 1);
      out.push([(hx * h6 + cb * b6) / (h6 + b6 || 1) + d * Math.pow(h6 + b6, 1 / 4), y]);
    }
    // sitting, from its widest row down the side only ever turns inwards: the rows below it are smoothed and then
    // lifted onto their convex hull, so there is no waist and no corner between the cheeks, the flank and the
    // haunches (standing tall it is a pear with a head of its own again)
    const hw = 1 - sstep(0.05, 0.5, rs), raw = out.map(q => q[0]);
    if (hw <= 0) return out;
    let m = 1;
    for (let i = 2; i < NY; i++) if (d * out[i][0] > d * out[m][0]) m = i;
    const smooth = (n) => { for (let k = 0; k < n; k++) for (let i = m + 1, prev = out[m][0]; i < NY - 1; i++) { const x = out[i][0]; out[i][0] = (prev + 2 * x + out[i + 1][0]) / 4; prev = x; } };
    smooth(2);
    const hull = [];
    for (let i = m; i < NY; i++) {
      while (hull.length > 1) {
        const [ax, ay] = out[hull[hull.length - 2]], [bx, by] = out[hull[hull.length - 1]];
        if ((d * bx - d * ax) * (out[i][1] - ay) - (by - ay) * (d * out[i][0] - d * ax) > 0) break;   // b stays outside the chord a → i
        hull.pop();
      }
      hull.push(i);
    }
    for (let k = 0; k + 1 < hull.length; k++) {
      const a = out[hull[k]], b = out[hull[k + 1]], xa = a[0], xb = b[0];
      for (let i = hull[k] + 1; i < hull[k + 1]; i++) out[i][0] = xa + (xb - xa) * (out[i][1] - a[1]) / (b[1] - a[1]);
    }
    smooth(2);   // (a chord of the hull is a straight flank: rounded off again, it stays convex)
    for (let i = m; i < NY; i++) out[i][0] = raw[i] + (out[i][0] - raw[i]) * hw;
    return out;
  };
  const outline = loop([...half(1), ...half(-1).slice(1).reverse()], 4);
  const fcx = dx, fcy = -0.15 + fy;
  const hipW = 1 + 0.22 * rs;
  const mx = hx + (dx - hx) * 0.6;   // the middle of the face: between the head and the muzzle turned on it
  // the pouches, behind the muzzle and under the eyes: [x, y, rx, ry] for side d (a stuffed one is bigger and hangs lower)
  const pouch = (d) => { const a = 1.10 - 0.04 * rs + 0.19 * st + (chew * d > 0 ? 0.05 : 0); return [mx + d * 0.60 * a, yc + 0.10 + fy - hup, 0.40 * a, 0.36 + 0.10 * st]; };
  const paleFront = sstep(150, 215, (P.fur[0] + P.fur[1] + P.fur[2]) / 3);   // pearl, mandarin: little contrast between coat and pouch
  const MUZ = mixc(P.belly, [168, 144, 124], 0.6);   // white fur in the shade of the muzzle: a warm grey-beige
  const PAD = mixc(P.belly, [240, 228, 210], 0.55), NECK = mixc(P.belly, [160, 148, 140], 0.6);   // whisker pads, the bridge between them
  const WARM = [255, 247, 230], COOL = [104, 106, 118];   // the lamp on white fur, the shade of white fur

  const coat = (g) => {
    g.fillStyle = rgba(P.fur); g.fillRect(-2, -3, 4, 6);
    const lg = g.createLinearGradient(0, -1.0 + hup, 0, -0.30 + hup + 0.10 * bow);
    lg.addColorStop(0, rgba(P.top, 1)); lg.addColorStop(1, rgba(P.top, 0));
    g.fillStyle = lg; g.fillRect(-2, -3, 4, 3 - 0.3 + hup + 0.10 * bow);
    // the pouches wear the coat, a shade paler where it is stretched
    for (const d of [-1, 1]) { const [qx, qy, qrx, qry] = pouch(d); blob(g, qx + d * 0.04, qy - 0.25 * qry, qrx * 0.95, qry * 0.8, 0, P.cheek, 0.6, 0.85); }
    for (const [grow, col] of [[0.075, P.band], [0, P.belly]]) {
      blob(g, hx * 0.2, 0.58 + up * 0.38, (0.64 + grow) * hipW, 0.62 + grow - up * 0.42, 0, col, 0.5);
      for (const d of [-1, 1]) {
        // (the dark coats: the white of this patch over the waist is toned down, the band colour carries it)
        // empty: a white cheek on each side of the muzzle (the coat stays on the outer side of the face)
        blob(g, d * 0.48 + mx, 0.10 + fy, 0.46 + grow, 0.35 + grow, d * 0.30, col, 0.7, 1 - st);
      }
      // stuffed: chest and belly are ONE pale field that fades evenly into the coat on both sides (its edge runs
      // upright, down the inner half of each pouch): no patch of its own on a pouch, so no dark crescent under one
      if (st > 0) blob(g, mx * 0.6, 0.50 + 0.4 * fy, 0.74 + grow, 0.72 + grow, 0, col, 0.62, st);
      blob(g, dx, -0.09 + fy, 0.24 + grow, 0.23 + grow, 0, col, 0.5);
      blob(g, mx, 0.17 + fy, 0.34 + grow, 0.20 + grow, 0, col, 0.5);
    }
    // the muzzle is a round pad of its own in front of the pouches and the chest: the fur at its sides and under
    // it lies in its shade, the pad itself is the whitest thing on the face
    // (only at its sides, upright: a shade under it would be an arc under the mouth, a double chin)
    for (const d of [-1, 1]) blob(g, dx + d * 0.26, -0.03 + fy, 0.11, 0.24, -d * 0.12, MUZ, 0.9, 0.42 + 0.14 * st);
    // the flank grows paler towards the floor, evenly across (no patches of their own on the haunches, no dark corners)
    const fg = g.createLinearGradient(0, 0.30, 0, 1.0);
    fg.addColorStop(0, rgba(P.band, 0)); fg.addColorStop(1, rgba(P.band, 0.62));
    g.fillStyle = fg; g.fillRect(-2, 0.30, 4, 1);
    // the two whisker pads are small mounds of their own (a warm cream, never the plain white of the chest), the
    // bridge of the nose runs down between them as a darker neck
    blob(g, dx, -0.09 + fy, 0.105, 0.17, 0, NECK, 0.55);
    blob(g, dx, -0.02 + fy, 0.05, 0.13, 0, NECK, 0.8);
    for (const d of [-1, 1]) blob(g, dx + d * 0.128, -0.035 + fy, 0.142, 0.142, 0, PAD, 0.42);
    blob(g, hx + (dx - hx) * 0.4, -0.84 + hup + 0.05 * bow, 0.34, 0.20 + 0.06 * bow, 0, P.stripe, 0.9, 0.55);
    const sg = g.createLinearGradient(0, -1.0 + hup, 0, -0.46 + fy);
    sg.addColorStop(0, rgba(P.stripe, 1)); sg.addColorStop(0.6, rgba(P.stripe, 0.9)); sg.addColorStop(1, rgba(P.stripe, 0));
    g.beginPath(); g.moveTo(hx + (dx - hx) * 0.2, -1.03 + hup); g.quadraticCurveTo(hx + (dx - hx) * 0.6, -0.75 + hup, dx * 0.97, -0.46 + fy);
    g.strokeStyle = sg; g.lineWidth = 0.07; g.lineCap = 'round'; g.stroke();
  };
  const flow = (x, y) => {
    const w = sstep(0.42 + up, 0.08 + up, y);
    let ax = x - fcx, ay2 = y - fcy; const hl = Math.hypot(ax, ay2) || 1; ax /= hl; ay2 /= hl;
    let bx = x * 0.6, by = 1; const bl = Math.hypot(bx, by); bx /= bl; by /= bl;
    return Math.atan2(ay2 * w + by * (1 - w), ax * w + bx * (1 - w));
  };
  const len = (x, y) => {
    const dn = Math.hypot(x - fcx, y - fcy);
    if (dn < 0.26) return 0.5;
    if (dn < 0.44) return 0.75;
    if (Math.abs(x) > 0.5 && y > -0.3 + up && y < 0.3 + up) return 1.0;
    return y > 0.2 + up && Math.abs(x) < 0.5 ? 1.15 : 0.9;
  };
  const warp = (x, y) => { const w = sstep(0.85, 0.15, y); return [x * (1 + (hipW - 1) * (1 - w) * sstep(0.2, 0.7, y)) + hx * w, y + hup * w]; };
  const shade = (g) => {
    const sh = g.createLinearGradient(0, 0.45, 0, 1.02);
    sh.addColorStop(0, 'rgba(70,46,36,0)'); sh.addColorStop(1, 'rgba(70,46,36,0.20)');
    g.fillStyle = sh; g.fillRect(-2, -3, 4, 6);
    blob(g, hx - 0.2, -0.70 + hup, 0.5, 0.25, 0, [255, 255, 255], 1, 0.10);
    blob(g, dx, -0.01 + fy, 0.032, 0.12, 0, COOL, 1, 0.30);   // the cleft between the whisker pads
    if (bow) blob(g, dx * 0.8 + hx * 0.2, 0.30 + fy, 0.22, 0.17, 0, SHADOW, 1, 0.05 * bow);   // the chest under a bowed head
    // the cheek pouches are round under the fur: lit from above, and no shade across under them or under the mouth
    // (any arc there reads as a fold, a double chin). Only where a pouch runs into the shoulder the side under it
    // is a shade darker (soft and upright)
    g.lineCap = 'round';
    for (const d of [-1, 1]) {
      const [qx, qy, qrx, qry] = pouch(d);
      blob(g, qx - 0.05, qy - 0.45 * qry, qrx * 0.8, qry * 0.55, 0, LIGHT, 1, (0.05 + 0.10 * st) * (1 + 0.5 * paleFront));
      blob(g, hx * 0.5 + d * (0.80 + 0.10 * st), 0.52 + up * 0.5 + 0.03 * st, 0.15, 0.25, -d * 0.25, SHADOW, 1, (0.06 + 0.13 * st) * (1 - 0.35 * paleFront));
      // the muzzle stands out: a soft shadow down each of its sides (deeper away from the lamp), its whisker
      // pads two small lit mounds
      blob(g, dx + d * 0.30, -0.02 + fy, 0.07, 0.19, -d * 0.2, SHADOW, 1, d > 0 ? 0.17 : 0.12);
      // each pad: the lamp on its top towards the middle, a cool shade round its outer side and under it, and
      // its own small shadow on the chest (two short ones, one under each mound: together no arc under the mouth)
      const ux = dx + d * 0.128, uy = -0.035 + fy, ur = 0.135;
      blob(g, ux - d * 0.03, uy - 0.05, 0.095, 0.08, 0, WARM, 1, 0.7);
      for (let i = 0; i <= 8; i++) {
        const a = -0.45 + 2.75 * i / 8, e = Math.sin(Math.PI * (i + 0.6) / 9.2), ca = d * Math.cos(a), sa = Math.sin(a);
        blob(g, ux + ca * ur * 0.92, uy + sa * ur * 0.92, 0.42 * ur, 0.30 * ur, Math.atan2(ca, -sa), COOL, 1, 0.21 * e);
        if (i > 1 && i < 8) blob(g, ux + ca * ur * 1.05 + d * 0.015, uy + sa * ur * 1.05 + 0.055, 0.42 * ur, 0.27 * ur, Math.atan2(ca, -sa), COOL, 1, 0.055 * e);
      }
      if (st >= 1) continue;   // (the faint round of the haunch: only with empty pouches)
      g.beginPath(); g.ellipse(d * 0.58 * hipW, 0.84 - 0.08 * rs, 0.30 + 0.05 * rs, 0.26 + 0.10 * rs, 0, d > 0 ? Math.PI * 0.95 : Math.PI * 1.45, d > 0 ? Math.PI * 1.55 : Math.PI * 2.05);
      g.strokeStyle = `rgba(70,46,36,${(0.05 + 0.02 * rs) * (1 - 0.5 * paleFront) * (1 - st)})`; g.lineWidth = 0.13; g.stroke();
      g.lineWidth = 0.05; g.stroke();
    }
  };

  const ay = 0.22 + up * 0.62;   // paws at the chest
  const al = arms === 'tuck' ? sstep(0, 0.55, rs) : 1;   // 0: front paws on the ground, 1: lifted
  return {
    box: [-1.5, -1.36 + up, 1.5, 1.2],
    under(g, R, rand) {
      for (const d of [-1, 1]) {
        earFlap(g, P, hx + d * 0.56 - look * 0.06, -0.83 + hup + 0.05 * bow, 0.125 * (1 - 0.3 * Math.max(0, d * look)), 0.15 - 0.03 * bow, d * 0.45, false);
        if (legs === 'dangle') {   // short legs, pink feet paddling
          const k = Math.sin(legK * TAU + (d > 0 ? Math.PI : 0));
          furLimb(g, R, rand, d * 0.36, 0.86, 0.20, d * (0.36 + 0.03 * k), 1.02 + 0.05 * k, 0.12, P.belly, rgba(INK, 0.25));
          paw(g, R, d * (0.37 + 0.05 * k), 1.13 + 0.06 * k, 0.15, 0.065, Math.PI / 2 - d * (0.25 + 0.3 * k));
        }
        if (arms === 'out' || (arms === 'fist' && d < 0)) {
          const k = Math.sin(armK * TAU + d) * 0.05;
          furLimb(g, R, rand, d * 0.62, 0.16 + bup, 0.15, d * 0.93, 0.27 + bup + k, 0.085, mixc(P.fur, P.band, 0.5), rgba(INK, 0.25));
          paw(g, R, d * 1.00, 0.29 + bup + k, 0.085, 0.06, d > 0 ? 0.3 : Math.PI - 0.3);
        } else if (arms === 'fist') {   // shaking a tiny fist
          const k = Math.sin(armK * TAU * 2) * 0.10;
          furLimb(g, R, rand, 0.66, 0.14 + bup, 0.16, 1.10 + k * 0.3, -0.28 + bup + k, 0.095, mixc(P.fur, P.band, 0.5), rgba(INK, 0.3));
          oval(g, 1.15 + k * 0.3, -0.38 + bup + k, 0.105, 0.105); g.fillStyle = rgba(SKIN); g.fill();
          g.strokeStyle = 'rgba(150,84,90,0.5)'; g.lineWidth = Math.max(0.014, 0.8 / R); g.stroke();
          g.beginPath(); g.moveTo(1.10 + k * 0.3, -0.40 + bup + k); g.lineTo(1.20 + k * 0.3, -0.37 + bup + k); g.stroke();
        }
      }
    },
    layers: [{ outline, coat, flow, len, shade, warp, rest: [-1.45, -1.1, 1.45, 1.05], jitter: 1.1, felt: !!p.toy,
      // (the halo and the edge of the body are darker than the coat: no pale rim round it)
      contour: rgba(mixc(P.top, INK, 0.38), 0.8 - 0.22 * paleFront), rim: rgba(mixc(P.top, INK, 0.3), 1 - 0.45 * paleFront), wisp: 1.5 }],
    over(g, R, rand) {
      // ear bases sunk in the fur
      for (const d of [-1, 1]) furPatch(g, R, rand, hx + d * 0.50 - look * 0.06, -0.735 + hup + 0.05 * bow, 0.12, 0.07, mixc(P.fur, P.top, 0.7), -Math.PI / 2 + d * 0.5, Math.round(clamp(R * 0.25, 6, 36)), 0.9);
      if (p.toy) {   // plush decoy: stitches, a patch, button eyes
        g.strokeStyle = 'rgba(90,60,50,0.55)'; g.lineWidth = 0.035; g.setLineDash([0.06, 0.07]);
        g.beginPath(); g.moveTo(0, 0.22); g.lineTo(0, 1.0); g.stroke();
        g.fillStyle = '#F6A9B9'; g.fillRect(0.22, 0.50, 0.30, 0.26); g.setLineDash([0.05, 0.05]); g.strokeRect(0.22, 0.50, 0.30, 0.26); g.setLineDash([]);
        for (const d of [-1, 1]) {
          oval(g, d * 0.40, -0.37, 0.12, 0.12); g.fillStyle = '#4A3B33'; g.fill();
          g.fillStyle = '#C9B8A8'; oval(g, d * 0.40 - 0.04, -0.37, 0.024, 0.024); g.fill(); oval(g, d * 0.40 + 0.04, -0.37, 0.024, 0.024); g.fill();
        }
      }
      // nose, split lip (a muzzle of some size: it stands out between the pouches)
      const nx = dx + look * 0.03, ny = -0.205 + fy;
      g.save(); g.translate(nx, ny); g.scale(1.22, 1.22); g.translate(-nx, -ny);
      g.beginPath(); g.moveTo(nx - 0.058, ny - 0.02); g.quadraticCurveTo(nx, ny - 0.05, nx + 0.058, ny - 0.02);
      g.quadraticCurveTo(nx + 0.03, ny + 0.045, nx, ny + 0.05); g.quadraticCurveTo(nx - 0.03, ny + 0.045, nx - 0.058, ny - 0.02); g.closePath();
      g.fillStyle = rgba(NOSE); g.fill();
      oval(g, nx - 0.015, ny - 0.012, 0.016, 0.011); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fill();
      g.lineCap = 'round'; g.strokeStyle = rgba(INK, 0.7); g.lineWidth = Math.max(0.019, 0.9 / R);
      if (mouth > 0.05) {
        oval(g, nx, ny + 0.12 + 0.03 * mouth, 0.045 + 0.03 * mouth, 0.03 + 0.06 * mouth); g.fillStyle = '#6E3340'; g.fill();
        if (mouth > 0.5) { oval(g, nx, ny + 0.15 + 0.05 * mouth, 0.04, 0.03); g.fillStyle = '#EE8C9C'; g.fill(); }
        g.fillStyle = '#FFFDF4'; g.fillRect(nx - 0.022, ny + 0.085, 0.044, 0.035);
        g.beginPath(); g.moveTo(nx, ny + 0.05); g.lineTo(nx, ny + 0.085); g.stroke();
      } else {
        g.beginPath(); g.moveTo(nx, ny + 0.05); g.lineTo(nx, ny + 0.095);
        g.moveTo(nx - 0.065, ny + 0.125); g.quadraticCurveTo(nx - 0.02, ny + 0.135, nx, ny + 0.095); g.quadraticCurveTo(nx + 0.02, ny + 0.135, nx + 0.065, ny + 0.125);
        g.stroke();
      }
      if (p.tongue) { oval(g, nx, ny + 0.16, 0.04, 0.05); g.fillStyle = '#EE8C9C'; g.fill(); }
      g.restore();
      // the whiskers grow out of the whisker pads on the muzzle (dots where they root)
      const wq = p.whisk || 0;
      for (const d of [-1, 1]) {
        if (R >= 64) { g.fillStyle = rgba(INK, 0.3); for (const [x, y] of [[0.10, -0.03], [0.165, -0.008], [0.115, 0.02], [0.18, 0.04]]) { oval(g, dx + d * x, -0.085 + fy + y, 0.0075, 0.0075); g.fill(); } }
        for (const [a, l, b] of [[-0.42, 0.50, 0.04], [-0.16, 0.62, 0.03], [0.10, 0.64, 0.0], [0.36, 0.52, -0.04]]) {
          if (R < 64 && (a === -0.16 || a === 0.36)) continue;
          whisker(g, R, dx + d * 0.19, -0.075 + fy, d > 0 ? a + wq : Math.PI - a - wq, l * (R < 64 ? 0.85 : 1), d * b);
        }
      }
      // hind feet: flat on the floor, toes forward; long and splayed when it stands on them
      if (legs === 'sit') for (const d of [-1, 1]) {
        const fa = 0.12 + 0.22 * rs, fl = 0.125, fx = d * (0.47 + 0.12 * rs);   // tiny feet, even standing
        if (rs > 0.3) furPatch(g, R, rand, fx - d * 0.02, 0.95, 0.12, 0.04, P.belly, Math.PI / 2 + d * 0.5, Math.round(clamp(R * 0.14, 4, 18)), 0.7);
        paw(g, R, fx + d * Math.cos(fa) * fl * 0.5, 0.98 + Math.sin(fa) * fl * 0.5 + 0.01 * rs, fl, 0.05 + 0.006 * rs, d > 0 ? fa : Math.PI - fa);
      }
      // little hands
      if (arms === 'tuck') {
        // on the floor between the hind feet while it sits, hanging at the chest when it stands up
        for (const d of [-1, 1]) {
          const wx = d * (0.19 - 0.05 * al) + hx * 0.4 * al, wy = 0.93 + (ay + 0.01 - 0.93) * al;
          // (the arms wear the fur of the chest and have no outline: only a soft shade round each sets it off)
          const sx2 = d * (0.27 + 0.02 * al) + hx * 0.4 * al, sy2 = 0.56 + (ay - 0.13 - 0.56) * al;
          blob(g, (sx2 + wx) / 2 + d * 0.02, (sy2 + wy) / 2 + 0.02, 0.15, 0.27 - 0.07 * al, d * 0.18, SHADOW, 1, 0.13);
          furLimb(g, R, rand, sx2, sy2, 0.11, wx, wy - 0.05, 0.07, mixc(P.belly, P.band, 0.12), null);
          paw(g, R, wx - d * 0.02 * al, wy + 0.02, 0.078, 0.055, d > 0 ? 1.57 - 0.25 + 0.98 * al : 1.57 + 0.25 - 0.98 * al);
        }
      } else if (arms === 'seed') {
        const sy = 0.07 + fy + 0.03 * bow, sxx = dx * 0.8;
        g.save(); g.translate(sxx, sy); g.rotate(p.seedRot || 0); drawIcon(g, 'seed', 0, 0, 0.50); g.restore();
        for (const d of [-1, 1]) {
          blob(g, d * 0.36 + hx * 0.25 + sxx * 0.5, sy + 0.27, 0.24, 0.15, -d * 0.6, SHADOW, 1, 0.13);
          furLimb(g, R, rand, d * 0.46 + hx * 0.5, sy + 0.36, 0.11, sxx + d * 0.25, sy + 0.15, 0.075, mixc(P.belly, P.band, 0.12), null);
          paw(g, R, sxx + d * 0.17, sy + 0.08, 0.085, 0.058, d > 0 ? -2.2 : -0.94);
        }
      } else if (arms === 'wash') {
        const wy = -0.30 + up + 0.36 * armK;
        for (const d of [-1, 1]) {
          furPatch(g, R, rand, dx + d * 0.22, wy + 0.16, 0.10, 0.14, P.belly, -Math.PI / 2, Math.round(clamp(R * 0.14, 4, 18)), 0.8);
          paw(g, R, dx + d * 0.12, wy, 0.09, 0.06, d > 0 ? -1.9 : -1.24);
        }
      }
    },
    meta: {
      view: 'front', up: fy, dx, bup, nar: 1 - 0.10 * rs, outline,
      ears: [-1, 1].map(d => [hx + d * 0.56 - look * 0.06, -0.83 + hup + 0.05 * bow, 0.125 * (1 - 0.3 * Math.max(0, d * look)), 0.15 - 0.03 * bow, d * 0.45]),
      eyes: [[-0.46 + dx, -0.37 + fy, 0.118, 1 - 0.28 * Math.max(0, -look)], [0.46 + dx, -0.37 + fy, 0.118, 1 - 0.28 * Math.max(0, look)]],
    },
  };
}

// ─────────────────────────────────────────────────────────── sleeping ball
// Curled up, nose tucked in; same frame as the front view (sits on y = 1).

function curlSpec(v) {
  const P = pal(v);
  const pts = [];
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU, f = Math.sin(a) > 0.6 ? 0.93 : 1;
    pts.push([Math.cos(a) * 0.98, 0.26 + Math.sin(a) * 0.76 * f]);
  }
  const outline = loop(pts, 6);
  const coat = (g) => {
    g.fillStyle = rgba(P.fur); g.fillRect(-2, -2, 4, 4);
    const lg = g.createLinearGradient(0, -0.5, 0, 0.2);
    lg.addColorStop(0, rgba(P.top, 1)); lg.addColorStop(1, rgba(P.top, 0));
    g.fillStyle = lg; g.fillRect(-2, -2, 4, 2.4);
    for (const [grow, col] of [[0.08, P.band], [0, P.belly]]) {
      blob(g, 0.15, 1.02, 0.85 + grow, 0.30 + grow, 0, col, 0.4);
      blob(g, 0.62, 0.66, 0.30 + grow, 0.24 + grow, 0.3, col, 0.5);
      blob(g, -0.20, 0.80, 0.18 + grow, 0.22 + grow, 0, col, 0.55);
      blob(g, -0.62, 0.76, 0.17 + grow, 0.20 + grow, 0, col, 0.55);
    }
    blob(g, 0.52, 0.12, 0.22, 0.14, 0.7, P.stripe, 0.9, 0.5);
    const sp = [[0.72, 0.36], [0.50, 0.02], [0.10, -0.33], [-0.40, -0.33], [-0.78, 0.0], [-0.84, 0.40]];
    g.lineCap = 'round';
    curve(g, sp); g.strokeStyle = rgba(P.stripe, 0.22); g.lineWidth = 0.17; g.stroke();
    curve(g, sp); g.strokeStyle = rgba(P.stripe, 0.95); g.lineWidth = 0.068; g.stroke();
  };
  const flow = (x, y) => { const a = Math.atan2(y - 0.3, x); return Math.atan2(-Math.cos(a) + 0.25 * Math.sin(a), Math.sin(a) + 0.25 * Math.cos(a)); };
  const len = (x, y) => (Math.hypot(x - 0.8, y - 0.66) < 0.25 ? 0.55 : 1.15);
  const shade = (g) => {
    const sh = g.createLinearGradient(0, 0.4, 0, 1.02);
    sh.addColorStop(0, 'rgba(70,46,36,0)'); sh.addColorStop(1, 'rgba(70,46,36,0.22)');
    g.fillStyle = sh; g.fillRect(-2, -2, 4, 4);
    blob(g, -0.2, -0.25, 0.6, 0.2, 0, [255, 255, 255], 1, 0.12);
    g.beginPath(); g.moveTo(0.28, 0.30); g.quadraticCurveTo(0.20, 0.70, 0.50, 0.98);    // the head rests on the paws
    g.strokeStyle = 'rgba(70,46,36,0.12)'; g.lineWidth = 0.08; g.lineCap = 'round'; g.stroke();
  };
  return {
    box: [-1.45, -1.0, 1.55, 1.3],
    under(g, R) { paw(g, R, -0.22, 0.99, 0.15, 0.055, 0.1); },
    layers: [{ outline, coat, flow, len, shade, contour: rgba(mixc(P.line, INK, 0.35), 0.55)}],
    over(g, R, rand) {
      earFlap(g, P, 0.30, 0.10, 0.15, 0.19, -0.9, false);
      furPatch(g, R, rand, 0.40, 0.20, 0.12, 0.08, mixc(P.fur, P.top, 0.5), Math.PI + 0.6, Math.round(clamp(R * 0.25, 6, 30)), 0.9);
      oval(g, 0.935, 0.68, 0.045, 0.05); g.fillStyle = rgba(NOSE); g.fill();
      paw(g, R, 0.70, 0.90, 0.10, 0.05, 0.2);
      g.beginPath(); g.arc(0.66, 0.42, 0.085, 0.15 * Math.PI, 0.85 * Math.PI);
      g.strokeStyle = 'rgba(40,28,24,0.85)'; g.lineWidth = Math.max(0.03, 1.1 / R); g.lineCap = 'round'; g.stroke();
      for (const [a, l] of [[0.5, 0.40], [0.9, 0.42], [-0.1, 0.36]]) whisker(g, R, 0.86, 0.74, a, l, 0.03);
    },
    meta: { view: 'curl', up: 0, dx: 0, bup: 0, nar: 1, outline, eyes: [] },
  };
}


// ───────────────────────────────────────────────── side view, sitting up
// Profile on the haunches (the course builder): the head of the side view on
// a pear-shaped body, feet on y = 0.68, nose at +x.
// p: arm [x, y] (wrist), seed (held at the mouth), seedRot, nod, cheeks, mouth,
//    feet (0 tucked … 1 pushed forward), whisk

// Striped sunflower seed, pointed end up, about `size` long
export function sunSeed(g, size) {
  g.save(); g.scale(size, size);
  const shape = () => { g.beginPath(); g.moveTo(0, -0.5); g.bezierCurveTo(0.50, -0.16, 0.40, 0.48, 0, 0.5); g.bezierCurveTo(-0.40, 0.48, -0.50, -0.16, 0, -0.5); g.closePath(); };
  shape();
  const lg = g.createLinearGradient(-0.35, -0.3, 0.38, 0.35);
  lg.addColorStop(0, '#6f5a50'); lg.addColorStop(0.45, '#3f3230'); lg.addColorStop(1, '#221a1b');
  g.fillStyle = lg; g.fill();
  g.save(); shape(); g.clip();
  g.lineCap = 'round';
  for (const [x, w, a] of [[-0.20, 0.052, 0.85], [-0.03, 0.036, 0.65], [0.14, 0.056, 0.8], [0.29, 0.03, 0.55]]) {
    g.beginPath(); g.moveTo(x * 0.25, -0.46); g.quadraticCurveTo(x * 1.75, 0.02, x * 0.7, 0.47);
    g.strokeStyle = `rgba(236,228,212,${a})`; g.lineWidth = w; g.stroke();
  }
  const sh = g.createLinearGradient(-0.3, 0, 0.42, 0.1);
  sh.addColorStop(0.45, 'rgba(30,18,16,0)'); sh.addColorStop(1, 'rgba(30,18,16,0.5)');
  g.fillStyle = sh; g.fillRect(-1, -1, 2, 2);
  g.restore();
  g.beginPath(); g.ellipse(-0.14, -0.20, 0.05, 0.15, 0.35, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.32)'; g.fill();
  shape(); g.strokeStyle = 'rgba(34,22,20,0.55)'; g.lineWidth = 0.035; g.stroke();
  g.restore();
}

function upSpec(v, p) {
  const P = pal(v);
  // pouch: cheeks already stuffed (it eats); the head is the blunt, round head of the side view
  const c = Math.min(1.25, (p.cheeks || 0) * (p.pouch ? 0.45 : 1) + (p.chew || 0) + (p.pouch || 0)), nod = p.nod || 0, mouth = p.mouth || 0, ft = p.feet || 0;
  // low: leaning back on the slide; otherwise standing tall on the hind legs
  const tall = !p.low;
  const tx = tall ? -0.35 : -0.25, ty = tall ? -0.80 : -0.55, px = tall ? 0.02 : 0.10, py = tall ? -0.66 : -0.42;
  const ca = Math.cos(nod), sa = Math.sin(nod);
  const hk = 1 + 0.13 * c;
  // head points are given in the frame of the side view's head
  const hp = (x, y) => { x = 0.25 + (x - 0.25) * hk + tx; y += ty; return [px + (x - px) * ca - (y - py) * sa, py + (x - px) * sa + (y - py) * ca]; };
  const H = (g) => { g.translate(px, py); g.rotate(nod); g.translate(tx - px, ty - py); g.translate(0.25, 0); g.scale(hk, 1); g.translate(-0.25, 0); };
  const body = tall
    ? [[-0.56, -1.00], [-0.76, -0.60], [-0.88, -0.12], [-0.90, 0.28], [-0.70, 0.60], [-0.24, 0.672], [0.30, 0.664],
      [0.60, 0.48], [0.58, 0.18], [0.47, -0.08], [0.36, -0.22]]
    : [[-0.49, -0.72], [-0.74, -0.30], [-0.86, 0.20], [-0.70, 0.57], [-0.26, 0.665], [0.26 + 0.10 * ft, 0.655], [0.54, 0.42], [0.52, 0.12]];
  const pts = [
    hp(0.935, 0.0), hp(0.865, -0.22), hp(0.69, -0.46), hp(0.38, -0.63), hp(0.03, -0.52),
    ...body,
    hp(0.55 - 0.10 * c, 0.57 + 0.15 * c), hp(0.80, 0.47 + 0.10 * c + 0.05 * mouth), hp(0.925, 0.30 + 0.03 * mouth), hp(0.96, 0.14),
  ];
  const outline = loop(pts, 7);
  const nose = hp(0.96, 0.09);

  const coat = (g) => {
    g.fillStyle = rgba(P.fur); g.fillRect(-2, -2, 4, 4);
    const lg = tall ? g.createLinearGradient(-0.76, -0.1, -0.12, 0.06) : g.createLinearGradient(-0.86, -0.1, -0.06, 0.12);
    lg.addColorStop(0, rgba(P.top, 1)); lg.addColorStop(1, rgba(P.top, 0));
    g.fillStyle = lg; g.fillRect(-2, -2, 4, 4);
    const cr = hp(0.36, -0.52);
    blob(g, cr[0], cr[1], 0.52, 0.26, nod - 0.25, P.top, 0.9, 0.9);
    for (const [grow, col] of [[0.085, P.band], [0, P.belly]]) {
      if (tall) {
        blob(g, 0.52, 0.14, 0.54 + grow, 0.80 + grow, 0.06, col, 0.22);                // white chest and belly
        blob(g, 0.02, -0.22, 0.17 + grow, 0.19 + grow, 0, col, 0.6);                  // the arches on the flank
        blob(g, -0.04, 0.12, 0.17 + grow, 0.19 + grow, 0, col, 0.6);
        blob(g, 0.06, 0.64, 0.50 + grow, 0.15 + grow, 0, col, 0.55);
      } else {
        blob(g, 0.62, 0.34, 0.44 + grow, 0.62 + grow, 0.08, col, 0.35);               // chest and belly
        blob(g, 0.14, -0.02, 0.20 + grow, 0.20 + grow, 0, col, 0.6);                  // the arches on the flank
        blob(g, 0.06, 0.30, 0.20 + grow, 0.20 + grow, 0, col, 0.6);
        blob(g, 0.00, 0.62, 0.36 + grow, 0.18 + grow, 0, col, 0.6);
      }
      g.save(); H(g);
      blob(g, 0.65 - 0.08 * c, 0.38 + 0.07 * c, 0.36 + grow + 0.10 * c, 0.28 + grow + 0.12 * c, -0.12, col, 0.45);   // cheek pouch + chin
      blob(g, 0.88, 0.21, 0.15 + grow * 0.5, 0.18 + grow * 0.5, 0, col, 0.55);                                       // muzzle
      g.restore();
    }
    const fh = hp(0.52, -0.43);
    blob(g, fh[0], fh[1], 0.24, 0.13, nod + 0.55, P.stripe, 0.9, 0.5);
    const sp = [hp(0.72, -0.30), hp(0.42, -0.52), hp(0.06, -0.46),
      ...(tall ? [[-0.46, -0.98], [-0.63, -0.56], [-0.74, -0.10], [-0.76, 0.28], [-0.62, 0.50]] : [[-0.40, -0.62], [-0.60, -0.22], [-0.69, 0.20], [-0.60, 0.46]])];
    g.lineCap = 'round'; g.lineJoin = 'round';
    curve(g, sp); g.strokeStyle = rgba(P.stripe, 0.22); g.lineWidth = 0.17; g.stroke();
    curve(g, sp); g.strokeStyle = rgba(P.stripe, 0.95); g.lineWidth = 0.068; g.stroke();
  };
  const headY = tall ? -0.25 : 0;
  const flow = (x, y) => {
    const w = sstep(-0.22 + headY, -0.52 + headY, y) * sstep(-0.45, -0.1, x);
    let hx = x - nose[0], hy = y - nose[1]; const hl = Math.hypot(hx, hy) || 1; hx /= hl; hy /= hl;
    const d = 0.55 * clamp(x + 0.2, -0.6, 0.7);           // down the back, forward over the belly
    const bx = Math.sin(d) - 0.12, by = Math.cos(d);
    return Math.atan2(hy * w + by * (1 - w), hx * w + bx * (1 - w));
  };
  const len = (x, y) => {
    const dn = Math.hypot(x - nose[0], y - nose[1]);
    if (y > 0.56) return 0.4;                              // short and tidy where it sits
    return dn < 0.30 ? 0.5 : dn < 0.5 ? 0.75 : (y > 0.25 || x > 0.25) ? (tall ? 1.1 : 1.25) : 1;
  };
  const shade = (g) => {
    const sh = g.createLinearGradient(0, 0.10, 0, 0.72);
    sh.addColorStop(0, 'rgba(70,46,36,0)'); sh.addColorStop(1, 'rgba(70,46,36,0.24)');
    g.fillStyle = sh; g.fillRect(-2, -2, 4, 4);
    if (tall) {
      blob(g, -0.40, -0.62, 0.22, 0.50, 0.25, [255, 255, 255], 1, 0.12);
      // the round haunch: light on the thigh, a shadow tucked in front of and above it
      blob(g, -0.06, 0.36, 0.30, 0.27, 0, [255, 255, 255], 1, 0.16);
      for (const [w, a] of [[0.15, 0.07], [0.07, 0.09]]) {
        g.beginPath(); g.ellipse(-0.04, 0.42, 0.42, 0.36, 0, -1.5, 0.35);
        g.strokeStyle = `rgba(70,46,36,${a})`; g.lineWidth = w; g.lineCap = 'round'; g.stroke();
      }
      blob(g, 0.24, -0.30, 0.28, 0.08, 0.1, [70, 46, 36], 1, 0.18);       // under the chin
    } else {
      blob(g, -0.42, -0.50, 0.30, 0.42, 0.5, [255, 255, 255], 1, 0.12);
      blob(g, 0.20, 0.30, 0.09, 0.34, -0.25, [70, 46, 36], 1, 0.11);        // the thigh
      blob(g, 0.36, -0.03, 0.30, 0.08, 0.1, [70, 46, 36], 1, 0.16);         // under the chin
    }
    g.save(); H(g);
    // the cheek pouch of the side view: a little bag under the eye, lit from above, shadowed below
    blob(g, 0.56 - 0.07 * c, 0.52 + 0.10 * c, 0.27 + 0.08 * c, 0.085, 0.12, [70, 46, 36], 1, 0.20 + 0.10 * c);
    blob(g, 0.35 - 0.12 * c, 0.36 + 0.03 * c, 0.08, 0.19 + 0.05 * c, 0.1, [70, 46, 36], 1, 0.12 + 0.10 * c);
    blob(g, 0.62 - 0.06 * c, 0.22 + 0.04 * c, 0.20 + 0.08 * c, 0.15 + 0.07 * c, 0, [255, 255, 255], 1, 0.30 + 0.2 * c);
    blob(g, 0.66, -0.12, 0.17, 0.17, 0, [255, 255, 255], 1, 0.16);       // pale ring around the eye
    if (c > 0.3) {   // a stuffed pouch is a round ball on the side of the face
      for (const [w, a] of [[0.15, 0.08], [0.06, 0.15]]) {
        g.beginPath(); g.ellipse(0.50 - 0.07 * c, 0.22 + 0.03 * c, 0.28 + 0.07 * c, 0.26 + 0.07 * c, 0, 0.5, 3.3);
        g.strokeStyle = `rgba(70,46,36,${a * (0.5 + 0.6 * c)})`; g.lineWidth = w; g.lineCap = 'round'; g.stroke();
      }
      blob(g, 0.46 - 0.07 * c, 0.14, 0.15 + 0.05 * c, 0.12 + 0.04 * c, -0.3, [255, 255, 255], 1, 0.22 * c);
    }
    g.restore();
  };
  // wrists are given for the low pose; standing tall the shoulders sit higher
  const raw = p.arm || [0.56, 0.16], arm = tall ? [raw[0] - 0.05, raw[1] - 0.27] : raw;
  const sh = tall ? [0.10, -0.14] : [0.26, 0.20], shFar = tall ? [0.24, -0.20] : [0.36, 0.14];
  const seedSize = tall ? 0.43 : 0.54, seedAt = tall ? [arm[0] + 0.15, arm[1] - 0.10] : [arm[0] + 0.175, arm[1] - 0.135];
  const farPaw = p.seed && tall ? [seedAt[0] + 0.115, seedAt[1] + 0.0] : [arm[0] + 0.12, arm[1] - 0.06];
  const armCol = mixc(P.belly, P.band, 0.85);
  return {
    box: [-1.5, tall ? -1.6 : -1.35, 1.8, 0.95],
    under(g, R, rand) {
      if (tall) furLimb(g, R, rand, -0.62, 0.46, 0.08, -0.80, 0.52, 0.045, P.fur, null);
      else furLimb(g, R, rand, -0.70, 0.40, 0.085, -0.86, 0.47, 0.045, P.fur, null);   // stubby tail
      furLimb(g, R, rand, shFar[0], shFar[1], 0.12, farPaw[0] - 0.05, farPaw[1] + 0.015, 0.058, mixc(P.band, P.fur, 0.4), null);
      if (!(p.seed && tall)) paw(g, R, farPaw[0], farPaw[1], 0.08, 0.05, -0.5, true);
      if (tall) paw(g, R, 0.61, 0.648, 0.125, 0.042, -0.08, true);           // the far hind foot peeks out in front
      else paw(g, R, 0.42 + 0.26 * ft, 0.648 - 0.07 * ft, 0.16, 0.046, -0.5 * ft, true);
    },
    layers: [{ outline, coat, flow, len, shade, contour: rgba(mixc(P.line, INK, 0.35), 0.55),
      tuft: tall ? (x, y) => (y > 0.5 ? 0 : 1) : null }],
    over(g, R, rand) {
      if (tall) {   // nothing hangs below the feet
        g.save(); g.globalCompositeOperation = 'destination-out'; g.fillRect(-2, 0.692, 4, 1); g.restore();
      }
      g.save(); H(g);
      // near ear close behind the eye, as in the side view
      earFlap(g, P, 0.345, -0.535, 0.13, 0.18, -0.45, false);
      furPatch(g, R, rand, 0.415, -0.40, 0.13, 0.085, mixc(P.fur, P.top, 0.5), Math.PI + 0.9, Math.round(clamp(R * 0.3, 8, 40)), 0.9);
      g.translate(-0.062, 0.0);   // the blunt muzzle
      oval(g, 1.012, 0.085, 0.05, 0.06, 0.1); g.fillStyle = rgba(NOSE); g.fill();
      oval(g, 1.022, 0.062, 0.016, 0.016); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fill();
      if (mouth > 0.05) {
        g.beginPath(); g.moveTo(0.995, 0.16); g.lineTo(0.84, 0.28); g.quadraticCurveTo(0.90, 0.33 + 0.16 * mouth, 0.965, 0.27 + 0.10 * mouth); g.closePath();
        g.fillStyle = '#6E3340'; g.fill();
        g.fillStyle = '#FFFDF4'; g.fillRect(0.955, 0.18, 0.028, 0.05);
      } else {
        g.beginPath(); g.moveTo(1.0, 0.145); g.quadraticCurveTo(0.965, 0.21, 0.94, 0.27); g.quadraticCurveTo(0.90, 0.31, 0.85, 0.30);
        g.strokeStyle = rgba(INK, 0.7); g.lineWidth = Math.max(0.02, 0.9 / R); g.lineCap = 'round'; g.stroke();
      }
      const wq = p.whisk || 0;
      for (const [a, l, b] of [[-0.95, 0.40, 0.05], [-0.55, 0.50, 0.04], [-0.18, 0.54, 0.02], [0.22, 0.48, -0.03], [1.15, 0.34, -0.05], [1.85, 0.38, -0.06], [2.45, 0.42, -0.06]]) {
        if (R < 64 && (a === -0.55 || a === 0.22 || a === 1.85)) continue;
        whisker(g, R, 0.92, 0.18, a + wq * (a < 1 ? 1 : -0.6), l * (R < 64 ? 0.85 : 1), b);
      }
      g.restore();
      // big hind foot flat on the ground, then the near arm (and the seed in the paws)
      if (tall) paw(g, R, 0.36, 0.657, 0.17, 0.05, -0.02, false);
      else paw(g, R, 0.34 + 0.26 * ft, 0.66 - 0.06 * ft, 0.175, 0.05, -0.5 * ft, false);
      if (p.seed) { g.save(); g.translate(seedAt[0], seedAt[1]); g.rotate(0.42 + (p.seedRot || 0)); sunSeed(g, seedSize); g.restore(); }
      if (p.seed && tall) paw(g, R, farPaw[0], farPaw[1], 0.07, 0.046, 2.5, true);       // far paw hooked over the seed
      furLimb(g, R, rand, sh[0], sh[1], 0.115, arm[0], arm[1], 0.062, armCol, rgba(INK, 0.13));
      if (p.seed && tall) paw(g, R, seedAt[0] - 0.075, seedAt[1] + 0.075, 0.082, 0.05, -0.62, false);
      else paw(g, R, arm[0] + (p.seed ? 0.09 : 0.06), arm[1] - (p.seed ? 0.0 : 0.02), 0.085, 0.052, p.seed ? -0.75 : 0.5, false);
    },
    meta: { view: 'side', H: { px: 0.25, py: -0.25, a: nod, dx: tx, dy: ty }, eyes: [[...hp(0.665, -0.125), 0.092, 1]], outline, lift: 0, sx: 1 },
  };
}

// ───────────────────────────────────────────────── seen from behind, climbing
// Back view for ladders: nose up at y = -1, rump at y = 1; p: climb (phase)

function backSpec(v, p) {
  const P = pal(v);
  const k = (p.climb || 0) * TAU, sw = Math.sin(k) * 0.035;
  const half = [[0, -1.0], [0.20, -0.93], [0.36, -0.70], [0.50, -0.38], [0.62, 0.05], [0.68, 0.48], [0.58, 0.84], [0.28, 0.99]];
  const outline = loop([...half, [0, 1.0], ...half.slice(1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x + sw * (1 - y) * 0.5, y]), 7);
  const coat = (g) => {
    g.fillStyle = rgba(P.fur); g.fillRect(-2, -2, 4, 4);
    for (const d of [-1, 1]) {
      const lg = g.createLinearGradient(0, 0, d * 0.62, 0);
      lg.addColorStop(0, rgba(P.top, 0.95)); lg.addColorStop(1, rgba(P.top, 0));
      g.fillStyle = lg; g.fillRect(d < 0 ? -2 : 0, -2, 2, 4);
      for (const [grow, col] of [[0.07, P.band], [0, P.belly]]) {
        blob(g, d * 0.80, 0.10, 0.16 + grow, 0.22 + grow, 0, col, 0.6);
        blob(g, d * 0.84, 0.58, 0.18 + grow, 0.24 + grow, 0, col, 0.6);
        blob(g, d * 0.60, -0.46, 0.12 + grow, 0.16 + grow, 0, col, 0.6);
      }
    }
    blob(g, sw, -0.62, 0.22, 0.16, 0, P.stripe, 0.9, 0.45);
    const sp = [[sw, -0.74], [sw * 0.6, -0.2], [0, 0.4], [0, 0.90]];
    g.lineCap = 'round';
    curve(g, sp); g.strokeStyle = rgba(P.stripe, 0.22); g.lineWidth = 0.19; g.stroke();
    curve(g, sp); g.strokeStyle = rgba(P.stripe, 0.95); g.lineWidth = 0.075; g.stroke();
  };
  const flow = (x, y) => Math.atan2(1, x * 0.75);
  const len = (x, y) => (y < -0.6 ? 0.6 : y > 0.5 ? 1.25 : 1);
  const shade = (g) => {
    for (const d of [-1, 1]) blob(g, d * 0.78, 0.2, 0.22, 1.0, 0, [70, 46, 36], 1, d > 0 ? 0.22 : 0.12);
    blob(g, -0.16, -0.1, 0.22, 0.7, 0, [255, 255, 255], 1, 0.12);
    const sh = g.createLinearGradient(0, 0.5, 0, 1.02);
    sh.addColorStop(0, 'rgba(70,46,36,0)'); sh.addColorStop(1, 'rgba(70,46,36,0.2)');
    g.fillStyle = sh; g.fillRect(-2, -2, 4, 4);
  };
  // limbs: [shoulder x, y, paw x, y]; opposite corners reach together
  const r1 = Math.sin(k) * 0.16, r2 = -r1;
  const limbs = [[-0.40, -0.40, -0.64, -0.70 + r1, 0.10], [0.40, -0.40, 0.64, -0.70 + r2, 0.10],
    [-0.52, 0.62, -0.74, 0.84 + r2 * 0.8, 0.13], [0.52, 0.62, 0.74, 0.84 + r1 * 0.8, 0.13]];
  return {
    box: [-1.5, -1.35, 1.8, 1.35],
    under(g, R, rand) {
      for (const [ax, ay, bx, by, l] of limbs) {
        furLimb(g, R, rand, ax, ay, 0.15, bx, by, 0.07, mixc(P.fur, P.band, 0.45), rgba(INK, 0.22));
        paw(g, R, bx + (bx > 0 ? 0.05 : -0.05), by - 0.05, l, 0.055, bx > 0 ? -1.0 : -2.14);
      }
      furLimb(g, R, rand, 0, 0.94, 0.07, 0.02, 1.09, 0.04, P.fur, null);
      for (const d of [-1, 1]) for (const [a, l] of [[-0.5, 0.34], [-0.15, 0.40]]) whisker(g, R, sw + d * 0.12, -0.90, d > 0 ? a : Math.PI - a, l, d * 0.03);
    },
    layers: [{ outline, coat, flow, len, shade, contour: rgba(mixc(P.line, INK, 0.35), 0.55) }],
    over(g, R, rand) {
      for (const d of [-1, 1]) {
        const rim = mixc(P.top, [84, 66, 62], 0.3);
        g.save(); g.translate(sw + d * 0.33, -0.60); g.rotate(d * 0.45);
        oval(g, 0, 0, 0.13, 0.17); g.fillStyle = rgba(rim); g.fill();
        oval(g, 0, 0.02, 0.09, 0.12); g.fillStyle = rgba(mixc(rim, P.fur, 0.45)); g.fill();
        g.restore();
        furPatch(g, R, rand, sw + d * 0.30, -0.50, 0.13, 0.08, mixc(P.fur, P.top, 0.6), Math.PI / 2, Math.round(clamp(R * 0.25, 6, 30)), 0.9);
      }
    },
    meta: { view: 'side', H: { px: 0, py: 0, a: 0, dx: 0, dy: 0 }, eyes: [], outline, lift: 0, sx: 1 },
  };
}

// ───────────────────────────────────────────────────────────── poses
// name → { n: frames, loop, p(k, f): rig parameters }

const S = Math.sin;
export const SIDE_POSES = {
  idle:    { n: 1, p: () => ({}) },
  rest:    { n: 4, loop: true, p: (k, f) => ({ whisk: [0, 0.10, 0.02, -0.07][f], nose: f % 2 }) },   // quiet, whiskers and nose twitching
  walk:    { n: 8, loop: true, p: (k) => ({ leg: k * TAU }) },
  run:     { n: 6, loop: true, p: (k) => ({ gallop: k * TAU }) },
  freeze:  { n: 1, p: () => ({ headUp: 0.35, paw: 1 }) },
  sniff:   { n: 6, loop: true, p: (k, f) => ({ headUp: 0.72 + 0.28 * S(k * TAU), nose: f % 2, whisk: (f % 2 ? 0.12 : -0.10), paw: 0.5 }) },
  scratch: { n: 4, loop: true, p: (k) => ({ scratch: k }) },
  yawn:    { n: 7, p: (k) => ({ yawn: S(Math.PI * k) ** 0.8 }) },
  pant:    { n: 2, loop: true, p: (k, f) => ({ mouth: 0.4, tongue: true, headUp: f ? 0.1 : 0 }) },
  sneeze:  { n: 4, p: (k) => ({ headUp: k, mouth: 0.4 * k }) },
  // the course builder ("Postav dráhu")
  trot:    { n: 8, loop: true, p: (k) => ({ leg: k * TAU, stride: 0.30, step: 0.16, headUp: 0.08 + 0.06 * S(k * TAU * 2) }) },
  twitch:  { n: 4, loop: true, p: (k, f) => ({ whisk: [0.14, -0.10, 0.10, 0][f], headUp: 0.12 }) },
  fall:    { n: 4, loop: true, p: (k) => ({ splay: k, stretch: 0.5, headUp: 0.35, mouth: 0.5 }) },
  climb:   { n: 8, loop: true, back: true, p: (k) => ({ climb: k }) },
  sitUp:   { n: 1, up: true, p: () => ({}) },
  reach:   { n: 1, up: true, p: () => ({ arm: [0.74, 0.20], nod: 0.16 }) },
  eat:     { n: 8, loop: true, up: true, p: (k, f) => ({ pouch: 0.6, arm: [0.56, -0.02 + (f % 2) * 0.015], seed: true, seedRot: (f >> 1) * 0.16 - 0.5, mouth: f % 2 ? 0.3 : 0, chew: f % 2 ? 0.3 : 0, nod: 0.07 + (f % 2) * 0.03 }) },
  slide:   { n: 2, loop: true, up: true, p: (k, f) => ({ low: true, arm: [0.74, -0.06 - f * 0.05], feet: 1, mouth: 0.4, nod: -0.12 }) },
  look:    { n: 2, loop: true, up: true, p: (k, f) => ({ nod: -0.22, whisk: f ? 0.1 : -0.08 }) },
};
const lookAt = (k) => (k < 0.22 || k > 0.84 ? 0 : S((k - 0.22) / 0.62 * TAU));
export const FRONT_POSES = {
  sit:    { n: 1, p: () => ({}) },
  stand:  { n: 14, p: (k, f) => ({ whisk: f % 2 ? 0.07 : -0.03, rise: sstep(0, 0.2, k) * (1 - sstep(0.86, 1, k)), look: lookAt(k), sway: 0.05 * S(k * 9) * sstep(0.05, 0.25, k) }) },
  nibble: { n: 8, loop: true, p: (k, f) => ({ arms: 'seed', bow: 1, puff: 0.3, look: 0.22, chew: f % 2 ? 1 : -1, seedRot: 0.25 + (f >> 1) * 0.5, mouth: f % 2 ? 0.3 : 0 }) },
  wash:   { n: 6, loop: true, p: (k) => ({ arms: 'wash', armK: 0.5 - 0.5 * Math.cos(k * TAU) }) },
  held:   { n: 6, loop: true, p: (k) => ({ rise: 0.32, arms: 'out', armK: k, legs: 'dangle', legK: k }) },
  fist:   { n: 6, loop: true, p: (k) => ({ rise: 0.32, arms: 'fist', armK: k, legs: 'dangle', legK: k }) },
  toy:    { n: 1, p: () => ({ toy: true, arms: 'none' }) },
  curl:   { n: 1, curl: true, p: () => ({}) },
};

// ───────────────────────────────────────────────────────────── sprite cache

const cache = new Map();
let gen = 0;               // bumped by flushSprites
const MAX_PIXELS = 18e6;   // about 72 MB of sprites; the oldest go first
let pixels = 0;
const SEEDS = {};
const seedOf = (s) => { if (!(s in SEEDS)) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; SEEDS[s] = h; } return SEEDS[s]; };

// Sprite resolution in device px per unit, bucketed so a few sizes serve all
const STEP = Math.log(1.16);
const bucketIndex = (Rdev) => clamp(Math.round(Math.log(Math.max(8, Rdev)) / STEP), 17, 36);   // 12 … 209 px per unit
const bucketR = (b) => Math.round(Math.exp(b * STEP));

function* renderSteps(spec, R, seed) {
  const [x0, y0, x1, y1] = spec.box;
  const c = document.createElement('canvas');
  c.addEventListener('contextlost', flushSprites);
  c.width = Math.ceil((x1 - x0) * R); c.height = Math.ceil((y1 - y0) * R);
  const g = c.getContext('2d');
  g.setTransform(R, 0, 0, R, -x0 * R, -y0 * R);
  g.lineJoin = 'round'; g.lineCap = 'round';
  const rand = mulberry(seed), born = gen;
  if (spec.under) spec.under(g, R, rand);
  for (const L of spec.layers) yield* furLayer(g, L, R, spec.box, rand);
  if (spec.over) spec.over(g, R, rand);
  return { c, R, box: spec.box, meta: spec.meta, born };
}
const finish = (it) => { for (;;) { const r = it.next(); if (r.done) return r.value; } };

// Inside the game loop no new sprite is rendered while a frame is being drawn
// (frameBudget(0) at the start of a frame, frameBudget(Infinity) after it):
// a neighbouring frame of the same pose — or the resting pose — stands in, and
// the missing sprite is put on the urgent list, which the caller renders in
// small steps between frames (takeUrgent). So a crowd of hamsters starting new
// tricks at the same moment never causes a hitch.
let budget = Infinity;
export function frameBudget(n) { budget = n; }
const urgent = [], asked = new Set();   // asked: already handed out, still being rendered
export function takeUrgent() { return urgent.splice(0); }
export function dropUrgent() { urgent.length = 0; asked.clear(); }
// For screens without a queue of their own: render what was asked for, a few ms at a time
const pumpQ = [];
export function pumpSprites(ms = 7) {
  pumpQ.push(...takeUrgent());
  const t0 = performance.now();
  while (pumpQ.length && performance.now() - t0 < ms) if (pumpQ[0].next().done) pumpQ.shift();
}

const hit = (key, b) => cache.get(key + b) || cache.get(key + (b + 1)) || cache.get(key + (b - 1));

// What to draw for a request: cache key, size bucket and the steps that render it
function plan(view, v, pose, k, o, Rdev) {
  const def = (view === 'side' ? SIDE_POSES : FRONT_POSES)[pose] || (view === 'side' ? SIDE_POSES.idle : FRONT_POSES.sit);
  const f = def.n === 1 ? 0 : def.loop ? ((Math.floor(k * def.n) % def.n) + def.n) % def.n : clamp(Math.floor(k * def.n), 0, def.n - 1);
  const ch = o.cheeks > 0.6 ? 1 : o.cheeks > 0.1 ? 0.5 : 0;
  const mo = o.mouth || 0, b = bucketIndex(Rdev);
  const tail = `|${ch}|${mo}|${o.tongue ? 1 : 0}|`, head = `${view}|${v.id}|${pose}|`;
  const steps = () => {
    const p = def.p(def.n === 1 ? 0 : f / def.n, f);
    p.cheeks = ch;
    if (mo) p.mouth = Math.max(p.mouth || 0, mo);
    if (o.tongue) p.tongue = true;
    const spec = def.curl ? curlSpec(v) : def.up ? upSpec(v, p) : def.back ? backSpec(v, p) : view === 'side' ? sideSpec(v, p) : frontSpec(v, p);
    return renderSteps(spec, bucketR(b), seedOf(view + (def.curl ? 'curl' : def.up ? 'up' : def.back ? 'back' : '')) + seedOf(v.id));
  };
  return { def, f, ch, b, head, tail, key: head + f + tail, steps };
}
function store(key, s) {
  if (s.born !== gen) return s;   // begun before a GPU reset: may be blank, do not keep
  pixels += s.c.width * s.c.height;
  if (pixels > MAX_PIXELS) for (const [k2, old] of cache) { cache.delete(k2); pixels -= old.c.width * old.c.height; if (pixels < MAX_PIXELS * 0.7) break; }
  cache.set(key, s);
  return s;
}

// view 'side'|'front'; k: 0..1 along the pose; o: { cheeks, mouth, tongue }
export function getSprite(view, v, pose, k, o, Rdev) {
  const q = plan(view, v, pose, k, o, Rdev), { def, f, ch, b, head, tail } = q;
  // a sprite one size step away is good enough (it is scaled by at most 16 %)
  let s = hit(q.key, b);
  if (s) return s;
  if (budget <= 0) {
    for (let i = 1; i < def.n && !s; i++) s = hit(head + ((f - i + def.n) % def.n) + tail, b);
    s = s || hit(`${view}|${v.id}|${view === 'side' ? 'idle' : 'sit'}|0|${ch}|0|0|`, b) || hit(`${view}|${v.id}|${view === 'side' ? 'idle' : 'sit'}|0|0|0|0|`, b);
    if (s) { if (asked.size < 24 && !asked.has(q.key + b)) { asked.add(q.key + b); urgent.push(spriteSteps(view, v, pose, k, o, Rdev)); } return s; }
  }
  budget--;
  return store(q.key + b, finish(q.steps()));
}

// The same in small steps (a generator; its return value is the sprite), so a
// pre-render can be spread over several frames
export function* spriteSteps(view, v, pose, k, o, Rdev) {
  const q = plan(view, v, pose, k, o, Rdev);
  if (hit(q.key, q.b)) { asked.delete(q.key + q.b); return hit(q.key, q.b); }
  const s = yield* q.steps();
  asked.delete(q.key + q.b);
  return hit(q.key, q.b) || store(q.key + q.b, s);   // somebody may have needed it sooner
}

export function blit(ctx, s, r) {
  const k = r / s.R;
  ctx.drawImage(s.c, s.box[0] * r, s.box[1] * r, s.c.width * k, s.c.height * k);
}

// Device pixels per world unit under the current transform
export function devScale(ctx) {
  const m = ctx.getTransform();
  return Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
}

// Pre-render the sprites a level will need: `now` are functions to call right
// away, `later` are functions returning spriteSteps generators, to be advanced
// a few steps per frame.
// R: device px per unit for { side, front, home }.
const WARM = [['side', 'idle'], ['side', 'walk'], ['front', 'sit', 'home'], ['front', 'held'], ['side', 'run'],
  ['front', 'sit'], ['side', 'sniff'], ['side', 'freeze'], ['front', 'stand'], ['front', 'nibble'], ['front', 'wash'], ['front', 'fist'],
  ['side', 'scratch'], ['side', 'yawn'], ['front', 'curl'], ['side', 'pant'], ['side', 'sneeze'], ['front', 'wash', 'home'], ['front', 'stand', 'home']];
export function warmJobs(variants, R, cheeks = [0]) {
  const now = [], later = [];
  dropUrgent();   // a new level: whatever was in flight is dropped
  WARM.forEach(([view, pose, where], i) => {
    const def = (view === 'side' ? SIDE_POSES : FRONT_POSES)[pose], Rdev = where ? R[where] : R[view];
    for (const ch of where ? [0] : cheeks) {
      if (ch && i > 5 && pose !== 'nibble') continue;
      for (let f = 0; f < def.n; f++) for (const v of variants) {
        const o = { cheeks: ch, mouth: pose === 'held' || pose === 'fist' ? 0.5 : 0 };
        if (!ch && (i === 0 || i === 2)) now.push(() => getSprite(view, v, pose, (f + 0.5) / def.n, o, Rdev));
        else later.push(() => spriteSteps(view, v, pose, (f + 0.5) / def.n, o, Rdev));
      }
    }
  });
  return { now, later };
}

// A GPU reset (the screen blinks) wipes every cached canvas: the sprites stay in
// the cache but are empty, and only what is drawn straight onto the game canvas
// (eyes, shadows) is left. Forget them all; they are rendered again on demand.
export function flushSprites() {
  cache.clear(); pixels = 0; gen++;
  dropUrgent(); pumpQ.length = 0; _pool.length = 0;
}

export const spriteCount = () => cache.size;
export const spriteKeys = () => [...cache.keys()];
