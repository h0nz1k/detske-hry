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

const SKIN = [243, 190, 186], SKIN_D = [220, 160, 160], NOSE = [226, 132, 146], INK = [84, 58, 52];

const _pal = {};
function pal(v) {
  return _pal[v.id] || (_pal[v.id] = {
    fur: hex(v.fur), top: hex(v.furTop), band: hex(v.band), belly: hex(v.belly), stripe: hex(v.stripe),
    line: hex(v.line), ear: mixc(hex(v.ear), hex(v.furTop), 0.35),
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

// ───────────────────────────────────────────────────────────── fur engine

let _scratch = null;

function hairSizes(R) {
  // about 4–11 device px long whatever the sprite size, so big hamsters get finer fur
  const len = clamp(0.14 * R, 4.2, 11) / R;
  return { len, w: Math.max(len * 0.21, 1.05 / R) };
}

// One furry body. L: { outline, coat(g), flow(x,y), len(x,y), shade(g), contour, felt }
function furLayer(ctx, L, R, box, rand) {
  const [x0, y0, x1, y1] = box, pl = L.outline;
  // low-res copy of the coat, clipped to the silhouette: colour + inside test for the hairs
  const Rm = clamp(R * 0.5, 12, 40);
  const mw = Math.ceil((x1 - x0) * Rm), mh = Math.ceil((y1 - y0) * Rm);
  const m = _scratch || (_scratch = document.createElement('canvas'));
  m.width = mw; m.height = mh;
  const mc = m.getContext('2d', { willReadFrequently: true });
  mc.setTransform(Rm, 0, 0, Rm, -x0 * Rm, -y0 * Rm);
  mc.save(); trace(mc, pl); mc.clip(); L.coat(mc); mc.restore();
  const img = mc.getImageData(0, 0, mw, mh).data;
  const at = (x, y) => {
    const ix = ((x - x0) * Rm) | 0, iy = ((y - y0) * Rm) | 0;
    if (ix < 0 || iy < 0 || ix >= mw || iy >= mh) return -1;
    const i = (iy * mw + ix) * 4;
    return img[i + 3] > 140 ? i : -1;
  };

  // very soft darker contour (mostly hidden under the tufts), then the base coat
  ctx.lineJoin = 'round';
  if (L.contour) { trace(ctx, pl); ctx.strokeStyle = L.contour; ctx.lineWidth = clamp(2.6 / R, 0.022, 0.075); ctx.stroke(); }
  ctx.save(); trace(ctx, pl); ctx.clip(); L.coat(ctx); ctx.restore();

  if (!L.felt) {
    const { len: len0, w: w0 } = hairSizes(R);
    let A = 0, bx0 = 9, by0 = 9, bx1 = -9, by1 = -9;
    for (let i = 0; i < pl.length; i++) {
      const p = pl[i], q = pl[(i + 1) % pl.length];
      A += p[0] * q[1] - q[0] * p[1];
      bx0 = Math.min(bx0, p[0]); bx1 = Math.max(bx1, p[0]); by0 = Math.min(by0, p[1]); by1 = Math.max(by1, p[1]);
    }
    const sign = A > 0 ? 1 : -1; A = Math.abs(A) / 2;
    const N = Math.round(clamp(1.4 * A / (len0 * w0 * 0.5), 40, 15000) * (L.density || 1));
    const groups = new Map();
    const hair = (x, y, a, l, w, i, u) => {
      let r = img[i], g = img[i + 1], b = img[i + 2];
      const lum = (r + g + b) / 3;
      // agouti ticking on the back, quiet grey shadows in the white fur
      const k = lum > 222 ? (u < 0.26 ? -0.09 : u < 0.36 ? -0.17 : 0.03)
                          : (u < 0.26 ? -0.20 : u < 0.36 ? -0.36 : u < 0.66 ? 0.15 : u < 0.76 ? 0.30 : 0);
      if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
      const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      let arr = groups.get(key);
      if (!arr) groups.set(key, arr = []);
      const ca = Math.cos(a), sa = Math.sin(a), hw = w / 2;
      arr.push(x - sa * hw, y + ca * hw, x + sa * hw, y - ca * hw, x + ca * l, y + sa * l);
    };
    for (let n = 0, tries = 0; n < N && tries < N * 4; tries++) {
      const x = bx0 + rand() * (bx1 - bx0), y = by0 + rand() * (by1 - by0);
      const i = at(x, y);
      if (i < 0) continue;
      n++;
      hair(x, y, L.flow(x, y) + (rand() - 0.5) * (L.jitter || 0.55), len0 * (0.65 + 0.7 * rand()) * L.len(x, y), w0, i, rand());
    }
    // tufts breaking the silhouette
    const step = w0 * 1.25;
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
        if (d < -0.45) continue;                       // the fur lies flat here
        const a = Math.atan2(fy * 0.9 + ny * 0.32, fx * 0.9 + nx * 0.32) + (rand() - 0.5) * 0.4;
        const ll = len0 * (0.5 + 0.6 * rand()) * L.len(x, y) * (1 - 0.6 * Math.max(0, d)) * (L.tuft ? L.tuft(x, y) : 1);
        hair(x - nx * 0.03, y - ny * 0.03, a, ll, w0 * 1.5, ci, rand());
      }
    }
    for (const [key, arr] of groups) {
      ctx.fillStyle = `rgb(${((key >> 10) << 3) | 4},${(((key >> 5) & 31) << 3) | 4},${((key & 31) << 3) | 4})`;
      ctx.beginPath();
      for (let i = 0; i < arr.length; i += 6) {
        ctx.moveTo(arr[i], arr[i + 1]); ctx.lineTo(arr[i + 2], arr[i + 3]); ctx.lineTo(arr[i + 4], arr[i + 5]); ctx.closePath();
      }
      ctx.fill();
    }
  }
  // form shading on top of the fur
  ctx.save(); trace(ctx, pl); ctx.clip();
  if (L.shade) L.shade(ctx);
  ctx.restore();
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
// True profile, nose at +x, feet on y = 0.68, about 2 units long.
// p: leg (phase), gallop (-1 gathered … 1 stretched), headUp, cheeks, mouth,
//    tongue, nose (twitch), whisk, paw (front paw lifted), yawn, scratch

function sideSpec(v, p) {
  const P = pal(v);
  const c = p.cheeks || 0, hu = p.headUp || 0, yawn = p.yawn || 0, mouth = Math.max(p.mouth || 0, yawn);
  const gal = p.gallop === undefined ? null : p.gallop, s = gal === null ? (p.stretch || 0) : gal;
  const scr = p.scratch === undefined ? null : p.scratch;
  const lift = (gal === null ? 0 : 0.06 + 0.06 * Math.max(0, s)) + (p.bob || 0);
  const ha = -0.46 * hu + 0.20 * yawn + (scr !== null ? 0.26 : 0) - 0.10 * s;
  const hdx = 0.10 * yawn + 0.05 * s, hdy = 0.16 * yawn - 0.03 * hu - lift + (scr !== null ? 0.05 : 0);
  const px = 0.25, py = -0.25, ca = Math.cos(ha), sa = Math.sin(ha);
  const hk = 1 + 0.10 * c;   // stuffed pouches make the whole head wider
  const hp = (x, y) => { x = px + (x - px) * hk; return [px + (x - px) * ca - (y - py) * sa + hdx, py + (x - px) * sa + (y - py) * ca + hdy]; };
  // the back of the head turns only half as much, so the nape never folds
  const hpn = (x, y) => { const a = ha * 0.5, c2 = Math.cos(a), s2 = Math.sin(a); x = px + (x - px) * hk; return [px + (x - px) * c2 - (y - py) * s2 + hdx, py + (x - px) * s2 + (y - py) * c2 + hdy]; };
  const H = (g) => { g.translate(px + hdx, py + hdy); g.rotate(ha); g.scale(hk, 1); g.translate(-px, -py); };
  const sx = 1 + 0.09 * s, top = 0.08 * s, ry = -0.24 * yawn;
  const B = (x, y) => [x * sx, y - lift];

  const pts = [
    hp(1.01, 0.01), hp(0.91, -0.22), hp(0.67, -0.49), hpn(0.36, -0.67),
    B(0.00, -0.78 + top), B(-0.38, -0.80 + top + ry * 0.4), B(-0.72, -0.62 + top * 0.6 + ry), B(-0.95, -0.22 + ry), B(-0.94, 0.28 + ry * 0.5),
    B(-0.70, 0.62), B(-0.15, 0.655), B(0.34, 0.63 - 0.12 * hu),
    hp(0.64 - 0.10 * c, 0.50 + 0.17 * c), hp(0.89, 0.38 + 0.09 * c + 0.05 * mouth), hp(1.00, 0.21 + 0.03 * mouth),
  ];
  const outline = loop(pts, 7);
  const nose = hp(1.02, 0.10);

  const coat = (g) => {
    g.fillStyle = rgba(P.fur); g.fillRect(-2, -2, 4, 4);
    const lg = g.createLinearGradient(0, -0.88 - lift, 0, -0.08 - lift);
    lg.addColorStop(0, rgba(P.top, 1)); lg.addColorStop(1, rgba(P.top, 0));
    g.fillStyle = lg; g.fillRect(-2, -2, 4, 2.3);
    // darker bars that run down between the arches
    for (const [x, y, rx, ry2, rot] of [[0.33, 0.08, 0.10, 0.28, 0.25], [-0.12, 0.10, 0.10, 0.20, 0], [-0.57, 0.12, 0.10, 0.20, -0.1]]) {
      blob(g, x * sx, y - lift, rx, ry2, rot, P.stripe, 0.9, 0.34);
    }
    for (const [grow, col] of [[0.085, P.band], [0, P.belly]]) {
      blob(g, -0.25, 0.84 - lift, 1.2, 0.48 + grow, 0, col, 0.3);
      blob(g, 0.10 * sx, 0.40 - lift, 0.20 + grow, 0.30 + grow, 0.12, col, 0.6);       // the three arches on the flank
      blob(g, -0.35 * sx, 0.42 - lift, 0.22 + grow, 0.30 + grow, 0, col, 0.6);
      blob(g, -0.78 * sx, 0.44 - lift, 0.20 + grow, 0.30 + grow, -0.12, col, 0.6);
      g.save(); H(g);
      blob(g, 0.71 - 0.08 * c, 0.37 + 0.07 * c, 0.37 + grow + 0.10 * c, 0.27 + grow + 0.12 * c, -0.12, col, 0.45);   // cheek + chin
      blob(g, 0.93, 0.20, 0.16 + grow * 0.5, 0.17 + grow * 0.5, 0, col, 0.55);         // muzzle
      g.restore();
    }
    // diffuse dark crown, thin dorsal stripe from the forehead to the rump
    const fh = hp(0.52, -0.43);
    blob(g, fh[0], fh[1], 0.24, 0.13, ha + 0.55, P.stripe, 0.9, 0.5);
    const sp = [hp(0.74, -0.29), hpn(0.42, -0.53), B(0.0, -0.655 + top), B(-0.38, -0.675 + top + ry * 0.4), B(-0.70, -0.505 + top * 0.6 + ry), B(-0.85, -0.17 + ry)];
    g.lineCap = 'round'; g.lineJoin = 'round';
    curve(g, sp); g.strokeStyle = rgba(P.stripe, 0.22); g.lineWidth = 0.17; g.stroke();
    curve(g, sp); g.strokeStyle = rgba(P.stripe, 0.95); g.lineWidth = 0.068; g.stroke();
  };

  const flow = (x, y) => {
    const w = sstep(0.18, 0.55, x);
    let hx = x - nose[0], hy = y - nose[1]; const hl = Math.hypot(hx, hy) || 1; hx /= hl; hy /= hl;
    const d = 0.8 * clamp(y + lift + 0.15, 0, 0.8) + (x < -0.6 ? (y + lift > 0 ? 0.5 : -0.5) * sstep(-0.6, -1.0, x) : 0);
    const bx = -Math.cos(d), by = Math.sin(d);
    return Math.atan2(hy * w + by * (1 - w), hx * w + bx * (1 - w));
  };
  const len = (x, y) => {
    const dn = Math.hypot(x - nose[0], y - nose[1]);
    return dn < 0.30 ? 0.5 : dn < 0.5 ? 0.75 : (x < -0.7 || (y + lift > 0.2 && x > 0.3)) ? 1.3 : 1;
  };
  const shade = (g) => {
    const sh = g.createLinearGradient(0, 0.05 - lift, 0, 0.72 - lift);
    sh.addColorStop(0, 'rgba(70,46,36,0)'); sh.addColorStop(1, 'rgba(70,46,36,0.24)');
    g.fillStyle = sh; g.fillRect(-2, -2, 4, 4);
    blob(g, -0.2, -0.68 - lift, 0.8, 0.22, 0, [255, 255, 255], 1, 0.13);
    // the haunch and the cheek pouch stand out a little
    blob(g, -0.30 * sx, 0.30 - lift, 0.10, 0.36, 0.15, [70, 46, 36], 1, 0.10);
    g.save(); H(g);
    blob(g, 0.36 - 0.14 * c, 0.36, 0.10, 0.30 + 0.06 * c, 0.1, [70, 46, 36], 1, 0.10 + 0.16 * c);
    blob(g, 0.70, -0.10, 0.17, 0.17, 0, [255, 255, 255], 1, 0.16);       // pale ring around the eye
    if (c > 0.2) { blob(g, 0.66 - 0.08 * c, 0.30 + 0.06 * c, 0.24, 0.20, 0, [255, 255, 255], 1, 0.35 * c); blob(g, 0.62 - 0.08 * c, 0.66 + 0.06 * c, 0.34, 0.10, 0, [70, 46, 36], 1, 0.16 * c); }
    g.restore();
  };

  // feet: [x, y, length, far]
  const feet = [];
  if (gal !== null) {
    const f = 0.48 + 0.36 * s, h = -0.50 - 0.34 * s, y = 0.66 - 0.05 * Math.max(0, s);
    feet.push([f + 0.10, y - 0.02, 0.085, true], [h + 0.12, y - 0.02, 0.12, true], [f, y, 0.085, false], [h, y, 0.12, false]);
  } else if (p.splay !== undefined) {
    // legs flung out in a fall, drawn in under()
  } else if (p.leg !== undefined && p.leg !== null) {
    const a = p.leg, st = (ph) => [Math.cos(ph) * (p.stride || 0.20), -Math.max(0, Math.sin(ph)) * (p.step || 0.10)];
    const A1 = st(a), A2 = st(a + Math.PI);
    feet.push([0.62 + A2[0], 0.65 + A2[1], 0.09, true], [-0.36 + A1[0], 0.65 + A1[1], 0.125, true],
              [0.46 + A1[0], 0.668 + A1[1], 0.09, false], [-0.54 + A2[0], 0.668 + A2[1], 0.125, false]);
  } else {
    const pw = p.paw || 0, fwd = 0.22 * yawn;   // front paws slide forward in a stretch
    feet.push([0.64 + fwd, 0.64, 0.085, true], [-0.36, 0.64, 0.12, true], [0.50 + 0.10 * pw + fwd, 0.658 - 0.22 * pw, 0.085, false]);
    if (scr === null) feet.push([-0.52, 0.658, 0.12, false]);
  }

  return {
    box: [-1.5, -1.35, 1.8, 0.95],
    under(g, R, rand) {
      if (p.splay !== undefined) {
        const w = Math.sin(p.splay * TAU) * 0.06;
        for (const [hx, hy, tx, ty, far] of [[0.52, 0.36, 1.00 + w, 0.70, true], [-0.48, 0.40, -1.00 - w, 0.70, true],
          [0.40, 0.44, 0.80 - w, 0.84, false], [-0.60, 0.44, -0.84 + w, 0.84, false]]) {
          const a = Math.atan2(ty - hy, tx - hx);
          furLimb(g, R, rand, hx * sx, hy - lift, 0.14, tx, ty, 0.062, far ? mixc(P.band, P.fur, 0.45) : P.belly, far ? null : rgba(INK, 0.2));
          paw(g, R, tx + Math.cos(a) * 0.09, ty + Math.sin(a) * 0.09, 0.11, 0.05, a, far);
        }
      }
      for (const [x, y, l, far] of feet) {
        if (gal !== null || p.leg !== undefined || p.paw) {   // short furry legs show while it moves
          const hx = x > 0 ? 0.44 : -0.52;
          furLimb(g, R, rand, hx * sx, 0.46 - lift, 0.13, x + l * 0.1, y - 0.035, 0.055, far ? mixc(P.band, P.fur, 0.45) : P.belly, far ? null : rgba(INK, 0.2));
        }
        paw(g, R, x + l * 0.3, y, l, 0.044, 0, far);
      }
    },
    layers: [{ outline, coat, flow, len, shade, contour: rgba(mixc(P.line, INK, 0.35), 0.55)}],
    over(g, R, rand) {
      g.save(); H(g);
      // near ear, its base sunk in the fur
      earFlap(g, P, 0.255, -0.565, 0.125, 0.175, -0.5, false);
      furPatch(g, R, rand, 0.33, -0.43, 0.13, 0.09, mixc(P.fur, P.top, 0.5), Math.PI + 0.9, Math.round(clamp(R * 0.3, 8, 40)), 0.9);
      // pink nose at the tip, small split lip
      oval(g, 1.012, 0.085, 0.048, 0.058, 0.1); g.fillStyle = rgba(NOSE); g.fill();
      oval(g, 1.022, 0.062, 0.016, 0.016); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fill();
      if (mouth > 0.05) {
        g.beginPath(); g.moveTo(0.995, 0.16); g.lineTo(0.84, 0.28); g.quadraticCurveTo(0.90, 0.33 + 0.16 * mouth, 0.965, 0.27 + 0.10 * mouth); g.closePath();
        g.fillStyle = '#6E3340'; g.fill();
        if (mouth > 0.4) { oval(g, 0.92, 0.30 + 0.07 * mouth, 0.045, 0.03 + 0.03 * mouth, 0.3); g.fillStyle = '#EE8C9C'; g.fill(); }
        g.fillStyle = '#FFFDF4'; g.fillRect(0.955, 0.18, 0.028, 0.05);
      } else {
        g.beginPath(); g.moveTo(1.0, 0.145); g.quadraticCurveTo(0.965, 0.21, 0.94, 0.27); g.quadraticCurveTo(0.90, 0.31, 0.85, 0.30);
        g.strokeStyle = rgba(INK, 0.7); g.lineWidth = Math.max(0.02, 0.9 / R); g.lineCap = 'round'; g.stroke();
      }
      if (p.tongue) { oval(g, 0.915, 0.34, 0.04, 0.07, 0.35); g.fillStyle = '#EE8C9C'; g.fill(); }
      const wq = p.whisk || 0;
      for (const [a, l, b] of [[-0.95, 0.40, 0.05], [-0.55, 0.50, 0.04], [-0.18, 0.54, 0.02], [0.22, 0.48, -0.03], [1.15, 0.34, -0.05], [1.85, 0.38, -0.06], [2.45, 0.42, -0.06]]) {
        if (R < 64 && (a === -0.55 || a === 0.22 || a === 1.85)) continue;   // small hamster: fewer, shorter whiskers
        whisker(g, R, 0.92, 0.18, a + wq * (a < 1 ? 1 : -0.6), l * (R < 64 ? 0.85 : 1), b);
      }
      g.restore();
      if (scr !== null) {   // hind foot scratching behind the ear
        const j = Math.sin(scr * TAU) * 0.05, e = hp(0.20, -0.30);
        furLimb(g, R, rand, e[0] - 0.30, e[1] + 0.52, 0.17, e[0] - 0.12 + j, e[1] + 0.27 - j, 0.075, mixc(P.fur, P.band, 0.25), null);
        paw(g, R, e[0] - 0.07 + j, e[1] + 0.15 - j, 0.13, 0.05, -1.1);
        if (R > 30) { g.strokeStyle = rgba(INK, 0.35); g.lineWidth = Math.max(0.015, 0.8 / R); g.lineCap = 'round';   // it itches!
          for (const q of [0, 1]) { g.beginPath(); g.arc(e[0] - 0.02, e[1] - 0.02, 0.20 + q * 0.07, -2.5 + j * 4, -1.9 + j * 4); g.stroke(); } }
      }
    },
    meta: { view: 'side', H: { px, py, a: ha, dx: hdx, dy: hdy }, eyes: [[...hp(0.70, -0.115), 0.092, 1]], outline, lift, sx },
  };
}

// ───────────────────────────────────────────────────────────── front view
// Sitting / standing / dangling, centred on x = 0, sitting on y = 1.
// p: rise 0..1 (standing tall), look -1..1 (head turned), cheeks, mouth, tongue,
//    arms 'tuck'|'seed'|'wash'|'out'|'fist', armK, legs 'sit'|'dangle', legK,
//    seedRot, toy

function frontSpec(v, p) {
  const P = pal(v);
  const c = p.cheeks || 0, rs = p.rise || 0, look = p.look || 0, mouth = p.mouth || 0;
  const arms = p.arms || 'tuck', legs = p.legs || 'sit', armK = p.armK || 0, legK = p.legK || 0;
  const up = -0.58 * rs + (arms === 'wash' ? 0.03 * armK : 0), nar = 1 - 0.10 * rs, dx = look * 0.19, bup = up * 0.5;
  const half = [[0, -1.0 + up], [0.40, -0.95 + up], [0.70, -0.72 + up], [0.85, -0.38 + up],
    [0.90 + 0.30 * c - 0.04 * rs, -0.03 + up + 0.04 * c], [0.89 + 0.12 * c - 0.22 * rs, 0.30 + up * 0.62 + 0.03 * c],
    [0.95 * nar - 0.06 * rs, 0.50 + up * 0.10], [0.80 * nar, 0.92], [0.32 * nar, 1.0]];
  const outline = loop([...half, ...half.slice(1).reverse().map(([x, y]) => [-x, y])], 7);
  const fcx = dx, fcy = -0.15 + up;

  const coat = (g) => {
    g.fillStyle = rgba(P.fur); g.fillRect(-2, -3, 4, 6);
    const lg = g.createLinearGradient(0, -1.0 + up, 0, -0.30 + up);
    lg.addColorStop(0, rgba(P.top, 1)); lg.addColorStop(1, rgba(P.top, 0));
    g.fillStyle = lg; g.fillRect(-2, -3, 4, 3 - 0.3 + up);
    for (const [grow, col] of [[0.075, P.band], [0, P.belly]]) {
      blob(g, 0, 0.58 + up * 0.38, (0.64 + grow) * nar, 0.62 + grow - up * 0.42, 0, col, 0.4);
      for (const d of [-1, 1]) {
        blob(g, d * 0.74 * nar, 0.46 + up * 0.25, 0.17 + grow, 0.17 + grow, 0, col, 0.6);
        blob(g, d * 0.72 * nar, 0.86, 0.20 + grow, 0.20 + grow, 0, col, 0.6);
        blob(g, d * (0.50 + 0.14 * c) + dx * 0.8, 0.05 + up, 0.38 + 0.28 * c + grow, 0.25 + 0.09 * c + grow, d * 0.18, col, 0.5);
      }
      blob(g, dx, -0.09 + up, 0.24 + grow, 0.23 + grow, 0, col, 0.5);
      blob(g, dx * 0.6, 0.17 + up, 0.34 + grow, 0.20 + grow, 0, col, 0.5);
    }
    blob(g, dx * 0.5, -0.84 + up, 0.34, 0.20, 0, P.stripe, 0.9, 0.42);
    const sg = g.createLinearGradient(0, -1.0 + up, 0, -0.46 + up);
    sg.addColorStop(0, rgba(P.stripe, 0.95)); sg.addColorStop(0.6, rgba(P.stripe, 0.8)); sg.addColorStop(1, rgba(P.stripe, 0));
    g.beginPath(); g.moveTo(dx * 0.3, -1.03 + up); g.quadraticCurveTo(dx * 0.7, -0.75 + up, dx * 0.95, -0.46 + up);
    g.strokeStyle = sg; g.lineWidth = 0.07; g.lineCap = 'round'; g.stroke();
  };
  const flow = (x, y) => {
    const w = sstep(0.42 + up, 0.08 + up, y);
    let hx = x - fcx, hy = y - fcy; const hl = Math.hypot(hx, hy) || 1; hx /= hl; hy /= hl;
    let bx = x * 0.6, by = 1; const bl = Math.hypot(bx, by); bx /= bl; by /= bl;
    return Math.atan2(hy * w + by * (1 - w), hx * w + bx * (1 - w));
  };
  const len = (x, y) => {
    const dn = Math.hypot(x - fcx, y - fcy);
    if (dn < 0.26) return 0.5;
    if (dn < 0.44) return 0.75;
    if (Math.abs(x) > 0.5 && y > -0.3 + up && y < 0.3 + up) return 1.0;
    return y > 0.2 + up && Math.abs(x) < 0.5 ? 1.15 : 0.9;
  };
  const shade = (g) => {
    const sh = g.createLinearGradient(0, 0.45, 0, 1.02);
    sh.addColorStop(0, 'rgba(70,46,36,0)'); sh.addColorStop(1, 'rgba(70,46,36,0.20)');
    g.fillStyle = sh; g.fillRect(-2, -3, 4, 6);
    blob(g, dx * 0.5, 0.31 + up * 0.9, 0.60, 0.10, 0, [70, 46, 36], 1, 0.10);       // under the chin
    blob(g, -0.2, -0.70 + up, 0.5, 0.25, 0, [255, 255, 255], 1, 0.10);
  };

  const ay = 0.22 + up * 0.62;   // paws at the chest
  return {
    box: [-1.55, -1.42 + up, 1.55, 1.36],
    under(g, R, rand) {
      for (const d of [-1, 1]) {
        earFlap(g, P, d * 0.60 - look * 0.09, -0.775 + up, 0.155 * (1 - 0.25 * Math.max(0, -d * look)), 0.195, d * 0.55, false);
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
    layers: [{ outline, coat, flow, len, shade, jitter: 1.1, felt: !!p.toy, contour: rgba(mixc(P.line, INK, 0.35), 0.55)}],
    over(g, R, rand) {
      // ear bases sunk in the fur
      for (const d of [-1, 1]) furPatch(g, R, rand, d * 0.53 - look * 0.09, -0.665 + up, 0.14, 0.08, mixc(P.fur, P.top, 0.7), -Math.PI / 2 + d * 0.5, Math.round(clamp(R * 0.25, 6, 36)), 0.9);
      if (p.toy) {   // plush decoy: stitches, a patch, button eyes
        g.strokeStyle = 'rgba(90,60,50,0.55)'; g.lineWidth = 0.035; g.setLineDash([0.06, 0.07]);
        g.beginPath(); g.moveTo(0, 0.22); g.lineTo(0, 1.0); g.stroke();
        g.fillStyle = '#F6A9B9'; g.fillRect(0.22, 0.50, 0.30, 0.26); g.setLineDash([0.05, 0.05]); g.strokeRect(0.22, 0.50, 0.30, 0.26); g.setLineDash([]);
        for (const d of [-1, 1]) {
          oval(g, d * 0.40, -0.37, 0.12, 0.12); g.fillStyle = '#4A3B33'; g.fill();
          g.fillStyle = '#C9B8A8'; oval(g, d * 0.40 - 0.04, -0.37, 0.024, 0.024); g.fill(); oval(g, d * 0.40 + 0.04, -0.37, 0.024, 0.024); g.fill();
        }
      }
      // nose, split lip
      const nx = dx * 1.15, ny = -0.205 + up;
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
      for (const d of [-1, 1]) for (const [a, l, b] of [[-0.42, 0.50, 0.04], [-0.16, 0.62, 0.03], [0.10, 0.64, 0.0], [0.36, 0.52, -0.04]]) {
        if (R < 64 && (a === -0.16 || a === 0.36)) continue;
        whisker(g, R, dx + d * 0.17, -0.085 + up, d > 0 ? a : Math.PI - a, l * (R < 64 ? 0.85 : 1), d * b);
      }
      // feet peeking out
      if (legs === 'sit') for (const d of [-1, 1]) paw(g, R, d * (0.44 * nar + 0.02), 0.98, 0.125, 0.048, d > 0 ? 0.12 : Math.PI - 0.12);
      // little hands
      if (arms === 'tuck') {
        for (const d of [-1, 1]) {
          furPatch(g, R, rand, d * 0.22, ay - 0.05, 0.11, 0.07, P.belly, Math.PI / 2 - d * 0.9, Math.round(clamp(R * 0.12, 4, 16)), 0.8);
          paw(g, R, d * 0.13, ay + 0.03, 0.075, 0.055, d > 0 ? 2.3 : 0.84);
        }
      } else if (arms === 'seed') {
        const sy = 0.07 + up, sxx = dx * 0.6;
        g.save(); g.translate(sxx, sy); g.rotate(p.seedRot || 0); drawIcon(g, 'seed', 0, 0, 0.50); g.restore();
        for (const d of [-1, 1]) {
          furPatch(g, R, rand, sxx + d * 0.27, sy + 0.16, 0.12, 0.08, P.belly, -Math.PI / 2 - d * 0.7, Math.round(clamp(R * 0.12, 4, 16)), 0.8);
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
      view: 'front', up, dx, bup, nar, outline,
      eyes: [[-0.42 + dx, -0.36 + up, 0.095, 1 - 0.28 * Math.max(0, -look)], [0.42 + dx, -0.36 + up, 0.095, 1 - 0.28 * Math.max(0, look)]],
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
  const c = (p.cheeks || 0) + (p.chew || 0), nod = p.nod || 0, mouth = p.mouth || 0, ft = p.feet || 0;
  // low: leaning back on the slide; otherwise standing tall on the hind legs
  const tall = !p.low;
  const tx = tall ? -0.35 : -0.25, ty = tall ? -0.80 : -0.55, px = tall ? 0.02 : 0.10, py = tall ? -0.66 : -0.42;
  const ca = Math.cos(nod), sa = Math.sin(nod);
  const hk = 1 + 0.10 * c;
  // head points are given in the frame of the side view's head
  const hp = (x, y) => { x = 0.25 + (x - 0.25) * hk + tx; y += ty; return [px + (x - px) * ca - (y - py) * sa, py + (x - px) * sa + (y - py) * ca]; };
  const H = (g) => { g.translate(px, py); g.rotate(nod); g.translate(tx - px, ty - py); g.translate(0.25, 0); g.scale(hk, 1); g.translate(-0.25, 0); };
  const body = tall
    ? [[-0.50, -1.02], [-0.60, -0.56], [-0.66, -0.08], [-0.76, 0.30], [-0.62, 0.59], [-0.22, 0.672], [0.28, 0.664],
      [0.53, 0.50], [0.50, 0.22], [0.40, -0.04], [0.34, -0.22]]
    : [[-0.49, -0.72], [-0.74, -0.30], [-0.86, 0.20], [-0.70, 0.57], [-0.26, 0.665], [0.26 + 0.10 * ft, 0.655], [0.54, 0.42], [0.52, 0.12]];
  const pts = [
    hp(1.01, 0.01), hp(0.91, -0.22), hp(0.67, -0.49), hp(0.36, -0.635), hp(0.03, -0.52),
    ...body,
    hp(0.64 - 0.10 * c, 0.50 + 0.17 * c), hp(0.89, 0.38 + 0.09 * c + 0.05 * mouth), hp(1.00, 0.21 + 0.03 * mouth),
  ];
  const outline = loop(pts, 7);
  const nose = hp(1.02, 0.10);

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
      blob(g, 0.71 - 0.08 * c, 0.37 + 0.07 * c, 0.37 + grow + 0.10 * c, 0.27 + grow + 0.12 * c, -0.12, col, 0.45);
      blob(g, 0.93, 0.20, 0.16 + grow * 0.5, 0.17 + grow * 0.5, 0, col, 0.55);
      g.restore();
    }
    const fh = hp(0.52, -0.43);
    blob(g, fh[0], fh[1], 0.24, 0.13, nod + 0.55, P.stripe, 0.9, 0.5);
    const sp = [hp(0.74, -0.29), hp(0.40, -0.53), hp(0.06, -0.46),
      ...(tall ? [[-0.42, -0.98], [-0.51, -0.52], [-0.57, -0.06], [-0.65, 0.30], [-0.58, 0.50]] : [[-0.40, -0.62], [-0.60, -0.22], [-0.69, 0.20], [-0.60, 0.46]])];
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
    blob(g, 0.36 - 0.14 * c, 0.36, 0.10, 0.30 + 0.06 * c, 0.1, [70, 46, 36], 1, 0.08 + 0.16 * c);
    blob(g, 0.70, -0.10, 0.17, 0.17, 0, [255, 255, 255], 1, 0.16);
    if (c > 0.2) { blob(g, 0.66 - 0.08 * c, 0.30 + 0.06 * c, 0.24, 0.20, 0, [255, 255, 255], 1, 0.35 * c); blob(g, 0.62 - 0.08 * c, 0.66 + 0.06 * c, 0.34, 0.10, 0, [70, 46, 36], 1, 0.16 * c); }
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
      earFlap(g, P, 0.255, -0.565, 0.125, 0.175, -0.5, false);
      furPatch(g, R, rand, 0.33, -0.43, 0.13, 0.09, mixc(P.fur, P.top, 0.5), Math.PI + 0.9, Math.round(clamp(R * 0.3, 8, 40)), 0.9);
      oval(g, 1.012, 0.085, 0.048, 0.058, 0.1); g.fillStyle = rgba(NOSE); g.fill();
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
    meta: { view: 'side', H: { px: 0.25, py: -0.25, a: nod, dx: tx, dy: ty }, eyes: [[...hp(0.70, -0.115), 0.092, 1]], outline, lift: 0, sx: 1 },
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
  walk:    { n: 8, loop: true, p: (k) => ({ leg: k * TAU, bob: Math.abs(S(k * TAU)) * 0.03 }) },
  run:     { n: 6, loop: true, p: (k) => ({ gallop: Math.cos(k * TAU) }) },
  freeze:  { n: 1, p: () => ({ headUp: 0.35, paw: 1 }) },
  sniff:   { n: 6, loop: true, p: (k, f) => ({ headUp: 0.72 + 0.28 * S(k * TAU), nose: f % 2, whisk: (f % 2 ? 0.12 : -0.10), paw: 0.5 }) },
  scratch: { n: 4, loop: true, p: (k) => ({ scratch: k }) },
  yawn:    { n: 7, p: (k) => ({ yawn: S(Math.PI * k) ** 0.8 }) },
  pant:    { n: 2, loop: true, p: (k, f) => ({ mouth: 0.4, tongue: true, headUp: f ? 0.1 : 0 }) },
  sneeze:  { n: 4, p: (k) => ({ headUp: k, mouth: 0.4 * k }) },
  // the course builder ("Postav dráhu")
  trot:    { n: 8, loop: true, p: (k) => ({ leg: k * TAU, stride: 0.27, step: 0.15, bob: 0.085 + Math.abs(S(k * TAU)) * 0.04, headUp: 0.08 + 0.06 * S(k * TAU * 2) }) },
  twitch:  { n: 4, loop: true, p: (k, f) => ({ whisk: [0.14, -0.10, 0.10, 0][f], headUp: 0.12 }) },
  fall:    { n: 4, loop: true, p: (k) => ({ splay: k, stretch: 0.5, headUp: 0.35, mouth: 0.5 }) },
  climb:   { n: 8, loop: true, back: true, p: (k) => ({ climb: k }) },
  sitUp:   { n: 1, up: true, p: () => ({}) },
  reach:   { n: 1, up: true, p: () => ({ arm: [0.74, 0.20], nod: 0.16 }) },
  eat:     { n: 8, loop: true, up: true, p: (k, f) => ({ arm: [0.60, -0.04 + (f % 2) * 0.015], seed: true, seedRot: (f >> 1) * 0.16 - 0.5, mouth: f % 2 ? 0.3 : 0, chew: f % 2 ? 0.3 : 0, nod: 0.07 + (f % 2) * 0.03 }) },
  slide:   { n: 2, loop: true, up: true, p: (k, f) => ({ low: true, arm: [0.74, -0.06 - f * 0.05], feet: 1, mouth: 0.4, nod: -0.12 }) },
  look:    { n: 2, loop: true, up: true, p: (k, f) => ({ nod: -0.22, whisk: f ? 0.1 : -0.08 }) },
};
const lookAt = (k) => (k < 0.22 || k > 0.84 ? 0 : S((k - 0.22) / 0.62 * TAU));
export const FRONT_POSES = {
  sit:    { n: 1, p: () => ({}) },
  stand:  { n: 14, p: (k) => ({ rise: sstep(0, 0.2, k) * (1 - sstep(0.86, 1, k)), look: lookAt(k) }) },
  nibble: { n: 8, loop: true, p: (k, f) => ({ arms: 'seed', seedRot: 0.25 + (f >> 1) * 0.5, mouth: f % 2 ? 0.3 : 0 }) },
  wash:   { n: 6, loop: true, p: (k) => ({ arms: 'wash', armK: 0.5 - 0.5 * Math.cos(k * TAU) }) },
  held:   { n: 6, loop: true, p: (k) => ({ rise: 0.32, arms: 'out', armK: k, legs: 'dangle', legK: k }) },
  fist:   { n: 6, loop: true, p: (k) => ({ rise: 0.32, arms: 'fist', armK: k, legs: 'dangle', legK: k }) },
  toy:    { n: 1, p: () => ({ toy: true, arms: 'none' }) },
  curl:   { n: 1, curl: true, p: () => ({}) },
};

// ───────────────────────────────────────────────────────────── sprite cache

const cache = new Map();
const MAX_PIXELS = 14e6;   // about 56 MB of sprites; the oldest go first
let pixels = 0;
const SEEDS = {};
const seedOf = (s) => { if (!(s in SEEDS)) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; SEEDS[s] = h; } return SEEDS[s]; };

// Sprite resolution in device px per unit, bucketed so a few sizes serve all
const STEP = Math.log(1.16);
const bucketIndex = (Rdev) => clamp(Math.round(Math.log(Math.max(8, Rdev)) / STEP), 17, 34);   // 12 … 155 px per unit
const bucketR = (b) => Math.round(Math.exp(b * STEP));

function render(spec, R, seed) {
  const [x0, y0, x1, y1] = spec.box;
  const c = document.createElement('canvas');
  c.width = Math.ceil((x1 - x0) * R); c.height = Math.ceil((y1 - y0) * R);
  const g = c.getContext('2d');
  g.setTransform(R, 0, 0, R, -x0 * R, -y0 * R);
  g.lineJoin = 'round'; g.lineCap = 'round';
  const rand = mulberry(seed);
  if (spec.under) spec.under(g, R, rand);
  for (const L of spec.layers) furLayer(g, L, R, spec.box, rand);
  if (spec.over) spec.over(g, R, rand);
  return { c, R, box: spec.box, meta: spec.meta };
}

// Inside the game loop at most a couple of new sprites are rendered per
// frame (frameBudget(n) at the start of a frame, frameBudget(Infinity) after
// it). When that runs out, a neighbouring frame of the same pose — or the
// resting pose — stands in for one frame, so a crowd of hamsters starting new
// tricks at the same moment never causes a hitch.
let budget = Infinity;
export function frameBudget(n) { budget = n; }

const hit = (key, b) => cache.get(key + b) || cache.get(key + (b + 1)) || cache.get(key + (b - 1));

// view 'side'|'front'; k: 0..1 along the pose; o: { cheeks, mouth, tongue }
export function getSprite(view, v, pose, k, o, Rdev) {
  const def = (view === 'side' ? SIDE_POSES : FRONT_POSES)[pose] || (view === 'side' ? SIDE_POSES.idle : FRONT_POSES.sit);
  const f = def.n === 1 ? 0 : def.loop ? ((Math.floor(k * def.n) % def.n) + def.n) % def.n : clamp(Math.floor(k * def.n), 0, def.n - 1);
  const ch = o.cheeks > 0.6 ? 1 : o.cheeks > 0.1 ? 0.5 : 0;
  const mo = o.mouth || 0, b = bucketIndex(Rdev);
  const tail = `|${ch}|${mo}|${o.tongue ? 1 : 0}|`, head = `${view}|${v.id}|${pose}|`;
  const key = head + f + tail;
  // a sprite one size step away is good enough (it is scaled by at most 16 %)
  let s = hit(key, b);
  if (s) return s;
  if (budget <= 0) {
    for (let i = 1; i < def.n && !s; i++) s = hit(head + ((f - i + def.n) % def.n) + tail, b);
    s = s || hit(`${view}|${v.id}|${view === 'side' ? 'idle' : 'sit'}|0|${ch}|0|0|`, b) || hit(`${view}|${v.id}|${view === 'side' ? 'idle' : 'sit'}|0|0|0|0|`, b);
    if (s) return s;
  }
  budget--;
  const p = def.p(def.n === 1 ? 0 : f / def.n, f);
  p.cheeks = ch;
  if (mo) p.mouth = Math.max(p.mouth || 0, mo);
  if (o.tongue) p.tongue = true;
  const spec = def.curl ? curlSpec(v) : def.up ? upSpec(v, p) : def.back ? backSpec(v, p) : view === 'side' ? sideSpec(v, p) : frontSpec(v, p);
  s = render(spec, bucketR(b), seedOf(view + (def.curl ? 'curl' : def.up ? 'up' : def.back ? 'back' : '')) + seedOf(v.id));
  pixels += s.c.width * s.c.height;
  if (pixels > MAX_PIXELS) for (const [k2, old] of cache) { cache.delete(k2); pixels -= old.c.width * old.c.height; if (pixels < MAX_PIXELS * 0.7) break; }
  cache.set(key + b, s);
  return s;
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

// Pre-render the sprites a level will need. Returns lists of jobs (functions)
// so the caller can run the urgent ones now and spread the rest over frames.
// R: device px per unit for { side, front, home }.
const WARM = [['side', 'idle'], ['side', 'walk'], ['front', 'sit', 'home'], ['front', 'held'], ['side', 'run'],
  ['front', 'sit'], ['side', 'sniff'], ['side', 'freeze'], ['front', 'stand'], ['front', 'nibble'], ['front', 'wash'], ['front', 'fist'],
  ['side', 'scratch'], ['side', 'yawn'], ['front', 'curl'], ['side', 'pant'], ['side', 'sneeze'], ['front', 'wash', 'home'], ['front', 'stand', 'home']];
export function warmJobs(variants, R, cheeks = [0]) {
  const now = [], later = [];
  WARM.forEach(([view, pose, where], i) => {
    const def = (view === 'side' ? SIDE_POSES : FRONT_POSES)[pose], Rdev = where ? R[where] : R[view];
    for (const ch of where ? [0] : cheeks) {
      if (ch && i > 5 && pose !== 'nibble') continue;
      for (let f = 0; f < def.n; f++) for (const v of variants) {
        const o = { cheeks: ch, mouth: pose === 'held' || pose === 'fist' ? 0.5 : 0 };
        (i < 3 && !ch ? now : later).push(() => getSprite(view, v, pose, (f + 0.5) / def.n, o, Rdev));
      }
    }
  });
  return { now, later };
}

export const spriteCount = () => cache.size;
export const spriteKeys = () => [...cache.keys()];
