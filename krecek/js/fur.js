// Furry Dzungarian hamsters. Every pose is described by a smooth silhouette,
// a coat (the colour map: back, dorsal stripe, flank arches, white belly),
// a fur flow field and a few skin details. From that a sprite is rendered
// once — soft base, hundreds of short tapered hairs in the coat colours,
// fluffy tufts along the edge — and cached per variant × pose × frame × size.
// The game then only blits sprites.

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

const _pal = {};
function pal(v) {
  return _pal[v.id] || (_pal[v.id] = {
    fur: hex(v.fur), mantle: hex(v.mantle || v.fur), top: hex(v.furTop),
    band: hex(v.band), belly: hex(v.belly), stripe: hex(v.stripe),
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

// One coat per cached sprite. Draw the pigment and light in a single pass,
// then comb that colour out from the roots. A lock of fur shares a direction
// and tone, but has a fine, longer guard hair catching light at its tip.
// No filters, per-hair canvas calls or work in the animation loop.
let swatch;

// Deposit a tapered strand between adjacent pixels along its major axis.
// On the silhouette the same stroke blends into transparent air.
function strand(data, width, x, y, dx, dy, r, g, b, strength) {
  const horizontal = Math.abs(dx) >= Math.abs(dy);
  const length = Math.max(1, Math.abs(dx), Math.abs(dy));
  const across = horizontal ? width * 4 : 4;
  dx /= length; dy /= length;
  for (let i = 0; i < length; i++, x += dx, y += dy) {
    const ix = Math.floor(x), iy = Math.floor(y);
    let at = (iy * width + ix) * 4;
    if (ix < 0 || ix >= width - 1 || at < 0 || at + across >= data.length) continue;
    const t = i / length, opacity = strength * (1 - t * t) * Math.min(1, 0.46 + 2.8 * t);
    const f = horizontal ? y - iy : x - ix;
    for (let j = 0; j < 2; j++, at += across) {
      let a = opacity * (j ? f : 1 - f);
      if (a < 0.015) continue;
      if (data[at + 3] < 255) {
        const alpha = a + (1 - a) * data[at + 3] / 255;
        data[at + 3] = 255 * alpha;
        a /= alpha;
      }
      data[at] += (r - data[at]) * a;
      data[at + 1] += (g - data[at + 1]) * a;
      data[at + 2] += (b - data[at + 2]) * a;
    }
  }
}

function* furLayer(ctx, L, R, box, rand) {
  // Read once. After a yield another sprite can use this same canvas.
  const w = ctx.canvas.width, h = ctx.canvas.height;
  const canvas = swatch || (swatch = document.createElement('canvas'));
  canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  const [x0, y0] = box, path = L.outline;
  g.setTransform(R, 0, 0, R, -x0 * R, -y0 * R);
  g.lineJoin = g.lineCap = 'round';
  g.beginPath();
  let area = 0;
  for (let i = 0; i < path.length; i++) {
    const [x, y] = path[i], q = path[(i + 1) % path.length];
    g.lineTo(x, y); area += x * q[1] - y * q[0];
  }
  g.closePath();
  g.save(); g.clip(); L.coat(g); L.shade(g); g.restore();
  // A trace of reflected colour at the very edge, especially on white fur.
  if (L.contour) {
    g.strokeStyle = L.contour; g.lineWidth = Math.max(0.008, 0.95 / R); g.stroke();
  }
  const image = g.getImageData(0, 0, w, h);
  const data = image.data;
  yield;
  if (!L.felt) {
    const source = data.slice();
    const [left, top, right, bottom] = L.rest || box;
    const length = clamp(R * 0.085, 2.8, 17);
    // Keep roots in body space as shoulders, cheeks and hips move.
    const count = Math.ceil((right - left) * (bottom - top) * R * R * 1.22 / length);
    const index = (x, y) => {
      const col = Math.floor((x - x0) * R), row = Math.floor((y - y0) * R);
      return col < 0 || row < 0 || col >= w || row >= h ? -1 : (row * w + col) * 4;
    };
    for (let i = 0; i < count; i++) {
      if (i && i % 256 === 0) yield;
      let x = left + rand() * (right - left), y = top + rand() * (bottom - top);
      const turn = rand(), tone = rand(), size = rand(), glint = rand();
      if (L.warp) [x, y] = L.warp(x, y);
      const root = index(x, y);
      if (root < 0 || source[root + 3] < 230) continue;
      const a = L.flow(x, y) + (turn - 0.5) * 0.46;
      const l = length * L.len(x, y) * (0.55 + size * 0.75);
      const co = Math.cos(a), si = Math.sin(a);
      const px = (x - x0) * R, py = (y - y0) * R;
      const r = source[root], green = source[root + 1], b = source[root + 2];
      const v = (tone - 0.51) * (green > 222 ? 60 : 90);
      strand(data, w, px, py, l * co, l * si, r + v, green + v, b + v, 0.66);
      if (R >= 55) {
        // The soft undercoat: neighbouring strokes fan out ever so slightly.
        const d = 0.6 + size * 1.15;
        strand(data, w, px - si * d, py + co * d, l * co * 0.85 + si, l * si * 0.85 - co,
          r + v, green + v, b + v, 0.43);
      }
      if (glint < 0.28) {
        const light = glint < 0.13 ? -42 : 53;
        strand(data, w, px + si, py - co, l * co * 1.3, l * si * 1.3,
          r + light, green + light, b + light, 0.54);
      }
    }

    // Work along the outline at even arc lengths. Tufts lean with the coat
    // and only the ends reach past the body. Keep the nose and soles tidy.
    const sign = Math.sign(area);
    let offset = 0;
    for (let i = 0; i < path.length; i++) {
      if (i && i % 48 === 0) yield;
      const [x, y] = path[i], q = path[(i + 1) % path.length];
      const dx = q[0] - x, dy = q[1] - y, dist = Math.hypot(dx, dy);
      if (!dist) continue;
      const nx = sign * dy / dist, ny = -sign * dx / dist;
      for (; offset < dist; offset += 0.72 / R) {
        const u = x + dx * offset / dist, v = y + dy * offset / dist;
        const root = index(u - nx * 0.04, v - ny * 0.04);
        const a = L.flow(u, v), k = L.len(u, v);
        const cx = Math.cos(a), cy = Math.sin(a);
        const dot = cx * nx + cy * ny;
        const t = (rand() - 0.5) * 0.55, z = rand(), c = (rand() - 0.5) * 76;
        if (root < 0 || source[root + 3] < 170 || k < 0.35) continue;
        const sweep = (cx * ny - cy * nx + t) * (0.45 + z * 0.62);
        const reach = 0.10 + z * z * 0.24 + 0.16 * dot;
        const l = length * k;
        strand(data, w, (u - x0) * R - nx * 1.5, (v - y0) * R - ny * 1.5,
          nx * (1.5 + l * reach) + ny * l * sweep, ny * (1.5 + l * reach) - nx * l * sweep,
          source[root] + c, source[root + 1] + c, source[root + 2] + c, 0.85);
      }
      offset -= dist;
    }
    yield;
  }
  // The sprite can already contain the far ear and legs. Composite the
  // finished pelt over them, leaving room for the near limbs and the face.
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  g.putImageData(image, 0, 0);
  ctx.save(); ctx.resetTransform(); ctx.drawImage(canvas, 0, 0); ctx.restore();
}

// Short fur overlaps at the joints and where the ear folds into the coat.
function wisps(g, R, rand, x, y, rx, ry, angle, length, col) {
  const count = clamp(Math.ceil(rx * R * 1.46), 4, 48);
  for (const light of [false, true]) {
    g.beginPath();
    for (let i = 0; i < count; i++) {
      const px = x + (rand() * 2 - 1) * rx, py = y + (rand() * 2 - 1) * ry;
      const a = angle + (rand() - 0.5) * 0.86, l = length * (0.32 + rand() * 0.8);
      const w = Math.max(0.0025, 0.54 / R);
      g.moveTo(px - Math.sin(a) * w, py + Math.cos(a) * w);
      g.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l);
      g.lineTo(px + Math.sin(a) * w, py - Math.cos(a) * w); g.closePath();
    }
    g.fillStyle = rgba(mixc(col, light ? LIGHT : SHADE, light ? 0.45 : 0.32), 0.66); g.fill();
  }
}

const SHADE = [52, 39, 43], LIGHT = [255, 249, 232];
function gradient(g, x, y, x1, y1, ...stops) {
  const c = g.createLinearGradient(x, y, x1, y1);
  stops.forEach(([at, col]) => c.addColorStop(at, col));
  return c;
}
function wash(g, paint) {
  g.fillStyle = paint; g.fillRect(-3, -3, 6, 6);
}
function contact(g, x, y, rx, opacity = 0.44) {
  blob(g, x + rx * 0.09, y, rx, 0.055 + rx * 0.042, 0, SHADE, 0.95, opacity);
}

// Rounded shoulder flowing into a tapered wrist. Shade the underside and
// soften the root with a fringe of the same colour as the chest.
function furLimb(g, R, rand, ax, ay, ar, bx, by, br, col, shadow) {
  const a = Math.atan2(by - ay, bx - ax), len = Math.hypot(by - ay, bx - ax);
  g.save(); g.translate(ax, ay); g.rotate(a);
  if (shadow) blob(g, len * 0.39, ar * 0.6, len * 0.46 + ar * 0.8, ar * 1.34, 0, SHADE, 0.91, 0.37);
  g.beginPath(); g.moveTo(0, -ar);
  g.bezierCurveTo(len * 0.37, -ar * 1.01, len * 0.71, -br * 0.76, len, -br);
  g.arc(len, 0, br, -Math.PI / 2, Math.PI / 2);
  g.bezierCurveTo(len * 0.61, br * 1.1, len * 0.45, ar * 1.19, 0, ar);
  g.arc(0, 0, ar, Math.PI / 2, 1.5 * Math.PI);
  const k = Math.cos(a) - Math.sin(a) > 0 ? 1 : -1;
  // Where a limb lies on the chest, feather the shoulder into the coat
  // instead of leaving a circular join. Keep the exposed wrist opaque.
  g.fillStyle = shadow
    ? gradient(g, -ar * 0.9, 0, len, 0, [0, rgba(col, 0)], [0.42, rgba(col, 0.85)],
      [0.73, rgba(mixc(col, LIGHT, 0.32))], [1, rgba(mixc(col, SHADE, 0.085))])
    : gradient(g, 0, -ar * k, 0, ar * k, [0, rgba(mixc(col, SHADE, 0.10))],
      [0.26, rgba(mixc(col, LIGHT, 0.38))], [0.6, rgba(col)], [1, rgba(mixc(col, SHADE, 0.32))]);
  g.fill();
  if (shadow) {
    g.fillStyle = gradient(g, 0, 0, 0, ar * k, [0, rgba(SHADE, 0)], [1, rgba(SHADE, 0.16)]);
    g.fill();
  }
  if (R > 36) {
    wisps(g, R, rand, len * 0.335, 0, len * 0.52, ar * 0.86, 0, 0.112, col);
    wisps(g, R, rand, -ar * 0.39, 0, ar * 0.69, ar * 0.96, Math.PI, 0.084, col);
    for (const d of [-1, 1]) {
      wisps(g, R, rand, len * 0.36, d * ar * 0.80, len * 0.39, ar * 0.16, d * 0.21, 0.055, col);
    }
    wisps(g, R, rand, len * 0.69, 0, len * 0.272, br, 0.022, 0.084, col);
  }
  g.restore();
}

// A little palm with overlapping toes. The wrist lies at the -x end.
function paw(g, R, x, y, rx, ry, rot, far = false) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(rx, ry);
  const hi = far ? '#e5b7a8' : '#ffe3d4', mid = far ? '#ca928b' : '#efb3a5';
  const low = far ? '#945e58' : '#b46464';
  g.fillStyle = gradient(g, 0, -1, 0, 1, [0, mid], [0.32, hi], [0.72, mid], [1, low]);
  oval(g, -0.33, 0, 0.76, 0.83); g.fill();
  const toes = R * rx > 4 ? 4 : 3;
  // Narrow, splayed tips, with tiny translucent claws. In small sprites
  // only the gaps between the toes need to survive downsampling.
  const skin = g.fillStyle;
  for (let i = 0; i < toes; i++) {
    const t = i / (toes - 1) * 2 - 1;
    const tx = 0.98 - t * t * 0.31 - 0.052 * t, ty = t * 0.77;
    g.beginPath(); g.moveTo(-0.31, t * 0.52 - 0.25);
    g.bezierCurveTo(0.07, t * 0.52 - 0.29, tx - 0.15, ty - 0.35, tx, ty - 0.09);
    g.quadraticCurveTo(tx + 0.076, ty + 0.21, tx - 0.21, ty + 0.20);
    g.quadraticCurveTo(0.14, t * 0.58 + 0.32, -0.22, t * 0.49 + 0.23);
    g.strokeStyle = 'rgba(116,57,51,0.46)'; g.lineWidth = Math.max(0.074, 0.38 / (R * ry));
    g.stroke(); g.fillStyle = skin; g.fill();
    if (R * rx > 5) {
      g.beginPath(); g.moveTo(tx - 0.105, ty - 0.135);
      g.quadraticCurveTo(tx + 0.05, ty - 0.16, tx + 0.148, ty + 0.076 + t * 0.09);
      g.quadraticCurveTo(tx, ty + 0.008, tx - 0.12, ty + 0.03);
      g.fillStyle = 'rgba(255,248,224,0.86)'; g.fill();
    }
  }
  blob(g, -0.356, -0.094, 0.76, 0.79, 0, far ? [223,181,163] : [255,227,207], 0.88, 0.94);
  g.restore();
}

// A folded, thin pinna. Leave the lower rim open and bury it in the fur.
function ear(g, R, rand, P, x, y, rx, ry, rot, dir, far = false) {
  const rim = mixc(P.top, SHADE, 0.46);
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(dir * rx, ry);
  g.beginPath(); g.moveTo(-0.74, 0.81);
  g.bezierCurveTo(-0.97, 0.18, -1.08, -0.74, -0.47, -0.957);
  g.bezierCurveTo(0.102, -1.155, 0.855, -0.862, 0.865, -0.236);
  g.bezierCurveTo(0.869, 0.216, 0.623, 0.733, 0.214, 0.92);
  g.fillStyle = gradient(g, -0.9, -1, 0.4, 0.94, [0, rgba(P.band)], [0.43, rgba(rim)], [1, rgba(P.top)]);
  g.fill();
  if (!far) {
    g.beginPath(); g.moveTo(-0.611, 0.451);
    g.bezierCurveTo(-0.693, -0.074, -0.837, -0.644, -0.314, -0.793);
    g.bezierCurveTo(0.167, -0.939, 0.818, -0.53, 0.707, -0.161);
    g.quadraticCurveTo(0.473, 0.18, 0.499, 0.466);
    g.quadraticCurveTo(-0.02, 0.904, -0.611, 0.451);
    g.fillStyle = gradient(g, -0.44, -0.894, 0.16, 0.522, [0, '#ffdcc8'],
      [0.36, rgba(P.ear)], [0.78, rgba(mixc(P.ear, SHADE, 0.74))], [1, rgba(rim)]); g.fill();
    blob(g, 0.087, 0.105, 0.58, 0.59, -0.34, SHADE, 0.74, 0.88);
    // The thin inner fold catches the light along the far wall of the cup.
    g.beginPath(); g.moveTo(-0.48, -0.365);
    g.bezierCurveTo(-0.34, -0.626, 0.317, -0.544, 0.407, -0.133);
    g.bezierCurveTo(0.047, -0.428, -0.123, -0.261, -0.218, -0.047);
    g.quadraticCurveTo(-0.243, -0.29, -0.48, -0.365);
    g.fillStyle = gradient(g, -0.22, -0.56, 0.022, -0.02,
      [0, rgba(LIGHT, 0.41)], [0.61, rgba(P.ear, 0.47)], [1, rgba(P.ear, 0)]); g.fill();
    blob(g, 0.04, 0.056, 0.371, 0.176, -0.45, [37, 22, 27], 0.94, 0.71);
    g.beginPath(); g.moveTo(-0.505, -0.677);
    g.bezierCurveTo(-0.784, -0.12, -0.292, 0.064, 0.024, 0.457);
    g.quadraticCurveTo(-0.353, 0.358, -0.53, 0.279);
    g.fillStyle = rgba(P.ear, 0.68); g.fill();
    g.beginPath(); g.moveTo(-0.703, -0.68); g.quadraticCurveTo(-0.264, -1.085, 0.255, -0.816);
    g.lineWidth = 0.052; g.strokeStyle = rgba(LIGHT, 0.68); g.stroke();
  }
  g.restore();
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(dir, 1);
  if (!far) {
    blob(g, 0, ry * 0.691, rx * 1.27, ry * 0.73, 0, P.fur, 0.86, 0.99);
    wisps(g, R, rand, 0, ry * 0.688, rx * 0.87, ry * 0.24, -2.251, ry * 0.74, P.fur);
    wisps(g, R, rand, -rx * 0.657, ry * 0.088, rx * 0.252, ry * 0.546, -1.771, ry * 0.598, P.fur);
    wisps(g, R, rand, rx * 0.725, ry * 0.136, rx * 0.177, ry * 0.366, -1.21, ry * 0.429, P.band);
  }
  if (R > 42) wisps(g, R, rand, -rx * 0.38, -ry * 0.775, rx * 0.377, ry * 0.179, -0.533, ry * 0.405, P.band);
  g.restore();
}

// Inset the lids in the colour map so short hair softens their outer edges.
// The moving, reflective part of the eye is painted live in hamsterart.js.
function socket(g, P, x, y, r, d) {
  blob(g, x - d * r * 0.44, y - r * 0.94, r * 2.12, r * 1.15, d * 0.22, P.band, 0.93, 0.86);
  blob(g, x - d * r * 0.54, y, r * 2.66, r * 1.3, d * 0.15, P.stripe, 0.86, 0.64);
  blob(g, x, y - r * 0.13, r * 1.55, r * 1.38, 0, SHADE, 0.74, 0.72);
  blob(g, x, y + r * 0.82, r * 1.29, r * 0.60, d * -0.13, P.band, 0.84, 0.77);
}

// Comb short hairs around each lid. Use the same roots in every frame,
// regardless of how many strokes were needed for the moving ears and paws.
function eyeTufts(g, R, P, x, y, r, d) {
  if (R < 64) return;
  const rand = mulberry(317 + d);
  g.save(); g.translate(x, y); g.scale(d, 1);
  wisps(g, R, rand, 0.39 * r, -1.14 * r, 0.88 * r, 0.24 * r, -3.08, 0.95 * r, mixc(P.fur, P.stripe, 0.38));
  wisps(g, R, rand, 0.48 * r, 0.92 * r, 0.81 * r, 0.21 * r, 2.73, 1.13 * r, P.band);
  g.restore();
}

// Taper the whiskers in pairs from separate pores. Near and far pads are
// foreshortened differently in profile.
function fan(g, R, d, length, twitch, far = false) {
  g.save(); g.scale(d, 1);
  const n = R < 48 ? 3 : far ? 4 : 7;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const x = 0.088 + (i % 3) * 0.035, y = 0.015 + 0.076 * t;
    const dx = length * (0.73 + 0.27 * Math.sin(t * Math.PI) - (i % 2) * 0.13);
    const dy = length * ((t - 0.5) * 0.82 + twitch);
    const mx = x + dx * 0.52, my = y + dy * 0.28 - length * (0.06 + 0.055 * t);
    const w = Math.max(0.0039, 0.46 / R);
    g.beginPath(); g.moveTo(x, y - w);
    g.quadraticCurveTo(mx, my - w * 0.65, x + dx, y + dy);
    g.quadraticCurveTo(mx, my + w * 0.65, x, y + w);
    g.fillStyle = i % 3 === 1 ? 'rgba(255,251,238,0.66)' : rgba(SHADE, far ? 0.31 : 0.44); g.fill();
    if (R > 58) {
      oval(g, x, y, 0.007, 0.005);
      g.fillStyle = rgba(SHADE, 0.53); g.fill();
    }
  }
  g.restore();
}

// Local origin on the upper edge of the split lip. In profile the far half
// of the muzzle is compressed into the last few hairs at the tip.
function muzzle(g, R, p, side, mouth) {
  const jaw = 0.11 * mouth;
  const x = side ? -0.053 : 0;
  const y = p.nose ? -0.013 : 0;
  g.save(); g.translate(0, y);
  blob(g, x * 1.31, 0.138 + jaw, side ? 0.083 : 0.147, 0.033, 0, SHADE, 1, 0.35);
  if (mouth > 0.04) {
    oval(g, x, 0.112 + jaw * 0.39, 0.060 + 0.027 * mouth, 0.019 + jaw * 0.57, side ? 0.15 : 0);
    g.fillStyle = '#532b32'; g.fill();
    oval(g, x, 0.118 + jaw * 0.76, 0.053 * mouth, 0.029 * mouth);
    g.fillStyle = '#e58084'; g.fill();
    g.fillStyle = '#fff6da'; g.fillRect(x - 0.025, 0.092, 0.047, 0.016 + 0.019 * mouth);
  }
  if (p.tongue) {
    oval(g, x, 0.16, 0.047, 0.062, 0.24); g.fillStyle = '#eb8d92'; g.fill();
  }
  g.beginPath(); g.moveTo(0, 0.024); g.quadraticCurveTo(0.002, 0.068, x * 0.52, 0.083);
  g.bezierCurveTo(-0.034, 0.118, -0.083, 0.125, -0.123, 0.089);
  g.moveTo(x * 0.52, 0.083);
  if (side) g.quadraticCurveTo(0.004, 0.10, 0.018, 0.084);
  else g.bezierCurveTo(0.034, 0.118, 0.083, 0.125, 0.123, 0.089);
  g.strokeStyle = 'rgba(72,42,38,0.88)'; g.lineWidth = Math.max(0.011, 0.68 / R); g.stroke();
  g.save(); g.scale(side ? 0.78 : 1, 1);
  g.beginPath(); g.moveTo(0, 0.051);
  g.bezierCurveTo(-0.028, 0.048, -0.094, -0.004, -0.060, -0.038);
  g.quadraticCurveTo(-0.038, -0.056, 0, -0.046);
  g.quadraticCurveTo(0.038, -0.056, 0.060, -0.038);
  g.bezierCurveTo(0.094, -0.004, 0.028, 0.048, 0, 0.051);
  g.fillStyle = gradient(g, -0.02, -0.047, 0.008, 0.05, [0, '#ffb9ab'], [0.46, '#e78c88'], [1, '#a35157']); g.fill();
  for (const d of [-1, 1]) {
    oval(g, d * 0.041, 0.007, 0.018, 0.009, -d * 0.48);
    g.fillStyle = 'rgba(103,46,54,0.74)'; g.fill();
  }
  oval(g, -0.014, -0.023, 0.016, 0.009, -0.25); g.fillStyle = 'rgba(255,241,222,0.8)'; g.fill();
  g.restore();
  fan(g, R, -1, side ? 0.56 : 0.91, p.whisk || 0);
  if (side) g.translate(-0.159, 0);
  fan(g, R, 1, side ? 0.48 : 0.91, p.whisk || 0, side);
  g.restore();
}

// The same skull, fold of the ear, eye socket and short muzzle are used on
// all fours, sitting up and curled up. Keep hats in this coordinate system.
const EX = 0.561, EY = -0.278, ER = 0.063, NX = 0.905, NY = -0.042;
function profileHead(a, dx, dy, scale = 1, fold = 0) {
  const px = 0.31, py = -0.21, ca = Math.cos(a) * scale, sa = Math.sin(a) * scale;
  const point = (x, y) => [px + dx + (x - px) * ca - (y - py) * sa, py + dy + (x - px) * sa + (y - py) * ca];
  const apply = g => { g.translate(px + dx, py + dy); g.rotate(a); g.scale(scale, scale); g.translate(-px, -py); };
  const ears = [[0.412, -0.824, 0.119, 0.194, 0.10],
    [0.059 - 0.027 * fold, -0.637 + 0.036 * fold, 0.179, 0.206 - 0.027 * fold, -0.46 - 0.12 * fold]];
  const meta = {
    H: { px, py, a, dx, dy, qx: px, qy: py, kx: scale, ky: scale },
    eyes: [[...point(EX, EY), ER * scale, 1.055]],
    ears: ears.map(([x, y, rx, ry, rot]) => [...point(x, y), rx * scale, ry * scale, rot + a]),
  };
  return {
    point, apply, meta, nose: point(NX, NY),
    brow: [point(0.965, -0.032), point(0.924, -0.164), point(0.868, -0.293),
      point(0.783, -0.501), point(0.622, -0.715), point(0.399, -0.862)],
    chin: mouth => [point(0.756, 0.252 + mouth * 0.067), point(0.884, 0.168 + mouth * 0.107),
      point(0.949, 0.075 + mouth * 0.094), point(0.964, 0.021)],
    farEar(g, R, rand, P) {
      g.save(); apply(g); ear(g, R, rand, P, ...ears[0], 1, true); g.restore();
    },
    finish(g, R, rand, P, p, mouth) {
      g.save(); apply(g);
      ear(g, R, rand, P, ...ears[1], 1);
      eyeTufts(g, R, P, EX, EY, ER, 1);
      g.translate(NX, NY); muzzle(g, R, p, true, mouth); g.restore();
    },
  };
}

function stripe(g, P, spine) {
  const [[x, y]] = spine, [x1, y1] = spine[spine.length - 1];
  curve(g, spine);
  for (const [width, alpha] of [[0.197, 0.31], [0.116, 0.67], [0.068, 0.99]]) {
    g.strokeStyle = gradient(g, x, y, x1, y1, [0, rgba(P.stripe, 0)], [0.12, rgba(P.stripe, alpha)],
      [0.82, rgba(P.stripe, alpha)], [1, rgba(P.stripe, 0.18 * alpha)]);
    g.lineWidth = width; g.stroke();
  }
}

// Follow the moving silhouette inwards, leaving a thin rim of lighter guard
// hairs. The stripe passes close to the crest above the ear and fans out
// over the shoulders. Both ends taper into the coat.
function profileStripe(g, P, outline, start, end) {
  const spine = [];
  for (let i = start; i <= end; i++) {
    const [x, y] = outline[i], a = outline[i - 1], b = outline[i + 1];
    const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
    const nx = dy / length, ny = -dx / length, t = (i - start) / (end - start);
    const inset = 0.116 - 0.043 * sstep(0.19, 0.36, t) * sstep(0.54, 0.40, t);
    const width = (0.046 + 0.013 * Math.sin(t * Math.PI)) * sstep(0, 0.15, t) * sstep(1, 0.84, t);
    spine.push([x + nx * inset, y + ny * inset, nx * width, ny * width]);
  }
  for (const [k, opacity] of [[1.68, 0.24], [1.23, 0.55], [0.87, 0.82]]) {
    const path = new Path2D();
    for (const [x, y, dx, dy] of spine) path.lineTo(x + dx * k, y + dy * k);
    for (let i = spine.length - 1; i >= 0; i--) {
      const [x, y, dx, dy] = spine[i];
      path.lineTo(x - dx * k, y - dy * k);
    }
    g.fillStyle = rgba(P.stripe, opacity); g.fill(path);
  }
}

// Each successive layer of pale fur starts a little lower. The same three
// arches run through the flank band and the white belly without gaps.
// arcs: more contrast on the same arches (Semínko, seen up close)
function flankArches(g, P, arcs = 0) {
  g.save();
  blob(g, -0.664, 0.01, 0.152, 0.268, -0.13, P.stripe, 0.93, 0.34 + 0.2 * arcs);
  blob(g, -0.248, 0.01, 0.157, 0.267, 0.14, P.stripe, 0.93, 0.32 + 0.2 * arcs);
  const path = new Path2D();
  path.moveTo(-1.06, 0.23);
  path.bezierCurveTo(-0.91, 0.19, -0.91, -0.13, -0.792, -0.13);
  path.bezierCurveTo(-0.723, -0.13, -0.722, 0.028, -0.658, 0.028);
  path.bezierCurveTo(-0.571, 0.028, -0.61, -0.201, -0.457, -0.201);
  path.bezierCurveTo(-0.327, -0.201, -0.349, 0.056, -0.252, 0.056);
  path.bezierCurveTo(-0.16, 0.056, -0.212, -0.162, -0.063, -0.162);
  path.bezierCurveTo(0.039, -0.162, 0.027, 0.031, 0.143, 0.055);
  path.lineTo(1, 0.135); path.lineTo(1, 1); path.lineTo(-1.06, 1); path.closePath();
  for (const col of [P.band, P.belly]) {
    for (const alpha of [0.24, 0.52, 1]) {
      g.fillStyle = rgba(col, alpha); g.fill(path);
      g.translate(0, 0.031);
    }
  }
  g.restore();
}

// The pouch sits behind the whisker pad. Shade its contact with the head
// first, leaving a crescent under the lit volume. Fur will cross both edges.
function cheekPouch(g, P, full, x, y, rx, ry, angle, d) {
  if (full <= 0.3) return;
  g.save(); g.translate(x, y); g.rotate(angle); g.scale(rx * d, ry);
  g.globalAlpha *= sstep(0.3, 1, full);
  blob(g, -0.07, 0.135, 1.095, 1.08, 0, SHADE, 0.28, 0.72);
  const volume = g.createRadialGradient(-0.2, -0.18, 0.09, 0, 0, 1.045);
  volume.addColorStop(0, rgba(mixc(P.band, P.belly, 0.46)));
  volume.addColorStop(0.52, rgba(P.band));
  volume.addColorStop(0.84, rgba(mixc(P.band, P.fur, 0.66)));
  volume.addColorStop(0.94, rgba(P.fur, 0.89));
  volume.addColorStop(1, rgba(P.fur, 0));
  g.fillStyle = volume; g.fillRect(-1.05, -1.05, 2.1, 2.1);
  // The mantle laps over the top, the white bib fans towards the muzzle.
  blob(g, 0.08, -0.76, 0.92, 0.61, 0.17, P.mantle, 0.83, 0.77);
  blob(g, -0.46, 0.18, 0.86, 0.66, 0.13, P.belly, 0.82, 0.69);
  g.restore();
}

// A stuffed pouch as a fur layer of its own over the head: a round balloon
// behind the whisker pad, its own edge and tufts, lit from above, shaded
// underneath. b: { x, y, r, k (0..1 stuffed), d (side the cheek faces),
// rot, nose: [x, y] }. The body layer stays as it was.
function pouchShape(b) {
  const pts = [];
  for (let i = 0; i < 48; i++) {
    const t = i / 48 * TAU, s = Math.sin(t);
    // a touch fuller at the bottom, where the seeds sink
    const q = b.r * (1 + 0.07 * s) * (1 - 0.03 * Math.cos(2 * t));
    const x = Math.cos(t) * q * (b.sx || 1), y = s * q;
    const cr = Math.cos(b.rot || 0), sr = Math.sin(b.rot || 0);
    pts.push([b.x + x * cr - y * sr, b.y + x * sr + y * cr]);
  }
  return pts;
}
// Occlusion on the face around the balloon and its shadow on the chest.
function pouchShadow(g, b) {
  const a = sstep(0, 1, b.k);
  blob(g, b.x, b.y + 0.02, b.r * 1.22 * (b.sx || 1), b.r * 1.2, 0, SHADE, 0.36, 0.42 * a);
  blob(g, b.x - b.d * b.r * 0.12, b.y + b.r * 0.86, b.r * 0.98, b.r * 0.42, 0, SHADE, 0.85, 0.42 * a);
  // crease: a tight dark fold where the balloon presses into the cheek
  if (b.crease) blob(g, b.x, b.y + b.r * 0.03, b.r * 1.13 * b.sx, b.r * 1.12, b.rot, SHADE, 0.2, 0.5 * a);
}
function pouchLayer(P, b) {
  const outline = pouchShape(b), r = b.r, sx = b.sx || 1;
  const xs = outline.map(p => p[0]), ys = outline.map(p => p[1]);
  const face = mixc(P.fur, P.band, 0.25);
  const coat = g => {
    wash(g, gradient(g, b.x, b.y - r, b.x, b.y + r,
      [0, rgba(mixc(P.fur, P.mantle, 0.5))], [0.38, rgba(P.fur)], [0.62, rgba(face)], [0.86, rgba(mixc(P.band, P.belly, 0.4))], [1, rgba(P.belly)]));
    // the bib reaches up the side towards the mouth
    blob(g, b.x - b.d * r * 0.55, b.y + r * 0.55, r * 0.75, r * 0.55, 0, P.belly, 0.7, 0.65);
  };
  const shade = g => {
    // a lit dome on the upper outer side, a crescent of shade underneath
    blob(g, b.x + b.d * r * 0.18, b.y - r * 0.38, r * 0.62 * sx, r * 0.42, b.d * 0.4, LIGHT, 0.9, 0.5);
    wash(g, gradient(g, b.x, b.y - r * 0.1, b.x, b.y + r,
      [0, rgba(SHADE, 0)], [0.55, rgba(SHADE, 0.06)], [0.85, rgba(SHADE, 0.24)], [1, rgba(SHADE, 0.42)]));
    blob(g, b.x - b.d * r * 0.95, b.y + r * 0.1, r * 0.4, r * 0.9, 0, SHADE, 0.9, 0.16);
    if (b.crease) {
      blob(g, b.x + r * 0.05, b.y - r * 0.5, r * 0.7 * sx, r * 0.36, b.rot - 0.3, LIGHT, 0.85, 0.42);
      wash(g, gradient(g, b.x, b.y + r * 0.2, b.x, b.y + r * 1.1, [0, rgba(SHADE, 0)], [1, rgba(SHADE, 0.34)]));
    }
    // the far pouch turns away from the light
    if (b.far) wash(g, gradient(g, b.x - b.d * r, b.y, b.x + b.d * r, b.y, [0, rgba(SHADE, 0.34)], [1, rgba(SHADE, 0.12)]));
  };
  const [nx, ny] = b.nose;
  return {
    outline, coat, shade,
    flow: (x, y) => Math.atan2(y - ny + 0.25, x - nx),
    len: () => 0.62,
    rest: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
    contour: rgba(P.line, 0.34),
  };
}

// The near pouch starts behind the whisker pad and rounds out the jaw.
// The far pouch sits under the coat, with only its rim exposed.
function pouchBalls(head, cheeks, scale) {
  const k = clamp(((cheeks || 0) - 0.2) / 0.8, 0, 1);
  if (!k) return { far: [], near: [] };
  const a = head.meta.H.a, nose = head.nose;
  const r = scale * (0.32 + 0.11 * k);
  const [x, y] = head.point(0.38 + 0.075 * k, 0.12 - 0.035 * k);
  const [fx, fy] = head.point(0.52 + 0.03 * k, 0.2 + 0.05 * k);
  return {
    far: [{ d: 1, k, x: fx, y: fy, r: scale * (0.27 + 0.10 * k) * 0.9, sx: 1.12, rot: a + 0.45, nose, far: true }],
    near: [{ d: -1, k, x, y, r, sx: 1.38, rot: a + 0.6, nose, crease: true }],
  };
}

function profileCoat(g, P, head, full, mouth) {
  g.save(); head.apply(g);
  // A dark eye-mask and a pale brow above it. The cheek sweeps all the way
  // back under the ear. Filling it displaces this seam towards the shoulder.
  const back = 0.031 - 0.221 * full;
  blob(g, 0.54, -0.375, 0.495, 0.399, 0.24, P.fur, 0.64);
  blob(g, 0.402, -0.396, 0.326, 0.135, 0.45, P.stripe, 0.87, 0.69);
  blob(g, 0.63, -0.535, 0.243, 0.136, 0.07, P.band, 0.94, 0.54);
  blob(g, 0.802, -0.268, 0.079, 0.28, -0.61, P.band, 0.97, 0.68);
  blob(g, 0.842, -0.168, 0.09, 0.179, -0.6, P.top, 0.95, 0.58);
  blob(g, back - 0.015, -0.043, 0.106, 0.471, -0.141, P.stripe, 0.86, 0.46 + full * 0.22);
  blob(g, 0.404 - 0.097 * full, 0.014, 0.453 + 0.116 * full, 0.309 + 0.04 * full, -0.20, P.band, 0.65);
  blob(g, 0.527 - 0.13 * full, 0.234, 0.469 + 0.169 * full, 0.234 + 0.085 * full, -0.17, P.belly, 0.52);
  blob(g, 0.387 - 0.11 * full, 0.059, 0.321 + 0.115 * full, 0.181, -0.33, P.fur, 0.95, 0.64);
  blob(g, 0.266 - 0.145 * full, -0.126, 0.238, 0.124, -0.52, P.band, 0.8, 0.79);
  blob(g, 0.314 - 0.098 * full, 0.298 + 0.129 * full, 0.36 + 0.067 * full, 0.116, 0.065, SHADE, 0.96, 0.20 + full * 0.36);
  blob(g, 0.27 - 0.092 * full, -0.004, 0.36, 0.242, 0.25, LIGHT, 0.93, 0.25 + 0.36 * full);
  blob(g, 0.096 - full * 0.18, 0.133 + full * 0.112, 0.118, 0.284, -0.68, SHADE, 0.98, 0.19 + full * 0.29);
  blob(g, 0.549, 0.256 + full * 0.083, 0.269, 0.072, -0.32, SHADE, 0.94, 0.27);
  blob(g, 0.358 - full * 0.084, 0.077, 0.395, 0.272, -0.07, P.band, 0.92, 0.34 + 0.26 * full);
  cheekPouch(g, P, full, 0.325 - 0.103 * full, 0.079, 0.391 + 0.045 * full, 0.308 + 0.072 * full, 0.09, -1);
  // The white chin and whisker pad overlap the lower lip.
  blob(g, 0.794, 0.169 + mouth * 0.086, 0.248, 0.144, -0.17, P.belly, 0.30);
  blob(g, 0.853, 0.018, 0.261, 0.159, 0.12, P.belly, 0.67);
  blob(g, 0.804, -0.012, 0.158, 0.092, -0.32, LIGHT, 0.76, 0.81);
  blob(g, 0.911, -0.040, 0.12, 0.092, 0, P.ear, 0.94, 0.53);
  socket(g, P, EX, EY, 0.078, 1);
  blob(g, 0.113, -0.506, 0.249, 0.193, -0.17, P.stripe, 0.86, 0.84);
  g.restore();
}

function shadeFloor(g, y, depth) {
  wash(g, gradient(g, 0, y - depth, 0, y,
    [0, rgba(SHADE, 0)], [0.53, rgba(SHADE, 0.066)], [0.84, rgba(SHADE, 0.24)], [1, rgba(SHADE, 0.51)]));
}

function sideSpec(v, p) {
  const P = pal(v), full = p.cheeks || 0, hu = p.headUp || 0, yawn = p.yawn || 0;
  const mouth = Math.max(yawn, p.mouth || 0);
  const gal = p.gallop, walk = p.leg, scr = p.scratch;
  const stretch = gal === undefined ? p.stretch || 0 : Math.cos(gal);
  const air = Math.max(0, stretch);
  const lift = gal !== undefined ? 0.058 + 0.132 * air : walk !== undefined ? 0.055 + Math.abs(Math.sin(walk)) * 0.037 : 0;
  const turn = -0.49 * hu - 0.24 * yawn + (scr !== undefined ? 0.23 : 0) - 0.04 * stretch;
  const head = profileHead(turn, 0.104 * stretch + 0.03 * yawn, -lift - 0.077 * hu - 0.028 * yawn + 0.035 * air, 1, air);
  const { point: hp, nose } = head;
  const sx = 1 + 0.14 * stretch, sy = 1 - 0.11 * stretch;
  const B = (x, y) => [x * sx, 0.56 + (y - 0.56) * sy - lift];
  // One continuous dome from brow to rump. The underside is a shallow arc
  // between the legs. Even with full pouches the nose stays put.
  const crown = hp(0.399, -0.862);
  const shoulder = B(-0.122, -0.965 - 0.042 * hu);
  const nape = [(crown[0] + shoulder[0]) / 2, (crown[1] + shoulder[1]) / 2 - 0.031 - 0.079 * air];
  const throat = hp(0.609 + 0.061 * full, 0.349 + 0.061 * full);
  const chest = B(0.376 + 0.054 * full, 0.471 + 0.071 * full - 0.086 * hu);
  const segments = 7;
  const balls = pouchBalls(head, p.cheeks, 1);
  const dome = [...head.brow, nape, shoulder, B(-0.415, -0.902), B(-0.662, -0.748),
    B(-0.858, -0.499), B(-0.944, -0.191), B(-0.893, 0.131)];
  const outline = loop([...dome, B(-0.722, 0.398), B(-0.463, 0.534), B(-0.156, 0.606),
    B(0.153, 0.56 + 0.044 * full), chest, throat, ...head.chin(mouth)], segments);
  const coat = g => {
    wash(g, gradient(g, ...B(-0.28, -0.87), ...B(-0.18, 0.34),
      [0, rgba(P.top)], [0.51, rgba(P.mantle)], [0.79, rgba(mixc(P.mantle, P.stripe, 0.27))], [1, rgba(P.band)]));
    g.save(); g.translate(0, 0.56 - lift); g.scale(sx, sy); g.translate(0, -0.56);
    flankArches(g, P, p.arcs ? 1 : 0);
    // Haunch tucked into the flank with a soft occlusion on the front edge.
    blob(g, -0.285, 0.264, 0.111, 0.255, 0.275, SHADE, 0.95, 0.21);
    blob(g, -0.499, -0.08, 0.316, 0.44, 0.07, LIGHT, 0.98, 0.19);
    g.restore();
    profileCoat(g, P, head, full, mouth);
  };
  const shade = g => {
    blob(g, ...B(-0.491, -0.542), 0.592, 0.379, -0.25, LIGHT, 0.89, 0.38);
    blob(g, ...B(-0.913, -0.305), 0.092, 0.37, 0.2, LIGHT, 0.96, 0.34);
    // A ridge of lighter hair just below the ear, above the white chest.
    blob(g, ...B(-0.03, -0.32), 0.316, 0.288, -0.15, P.band, 0.86, 0.44);
    blob(g, ...B(-0.53, 0.321), 0.242, 0.23, -0.23, LIGHT, 0.94, 0.37);
    blob(g, ...B(0.308, 0.413), 0.245, 0.123, -0.19, SHADE, 0.92, 0.31);
    wash(g, gradient(g, -0.53, -0.69 - lift, 0.47, 0.64 - lift,
      [0, rgba(LIGHT, 0.11)], [0.39, rgba(LIGHT, 0)], [1, rgba(SHADE, 0.28)]));
    blob(g, ...hp(0.534, -0.577), 0.318, 0.266, turn, LIGHT, 0.92, 0.21);
    shadeFloor(g, 0.647 - lift, 0.63);
    profileStripe(g, P, outline, (head.brow.length - 3) * segments, (dome.length - 1) * segments);
    for (const b of balls.near) pouchShadow(g, b);
  };
  const flow = (x, y) => {
    const w = sstep(-0.075 - full * 0.17, 0.43 - full * 0.17, x);
    const a = 1.89 + 1.25 * sstep(0.294, -0.748, y + lift) + 0.22 * Math.sin((x + 0.2) * 5);
    return Math.atan2((y - nose[1]) * w + Math.sin(a) * (1 - w), (x - nose[0]) * w + Math.cos(a) * (1 - w));
  };
  const len = (x, y) => (0.28 + 0.63 * sstep(0.16, 0.72, Math.hypot(x - nose[0], y - nose[1]))) *
    (1 - 0.5 * sstep(0.36, 0.59, y + lift));
  const warp = (x, y) => {
    const w = sstep(-0.16, 0.49, x), b = B(x, y), h = hp(x, y);
    return [b[0] + (h[0] - b[0]) * w, b[1] + (h[1] - b[1]) * w];
  };
  // Diagonal pairs alternate at a walk. At a gallop the hind feet push off
  // together and tuck under the belly as the front feet land.
  const legs = [];
  for (const far of [true, false]) for (const hind of [true, false]) {
    if (scr !== undefined && hind && !far) continue;
    const ax = (hind ? -0.612 : 0.473) * sx + (far ? 0.137 : 0);
    const ay = (hind ? 0.386 : 0.39) - lift;
    let x = ax + (hind ? 0.013 : 0.066 + yawn * 0.14);
    let y = far ? 0.577 : 0.621, angle = 0.04;
    if (gal !== undefined) {
      const q = Math.cos(gal - (far ? 0.62 : 0));
      x += (hind ? -0.52 : 0.47) * q;
      y -= 0.18 * Math.max(0, q);
      angle = hind ? (q + 1) * 1.64 : 0.36 - 0.56 * q;
    } else if (walk !== undefined) {
      const ph = walk + (hind === far ? 0 : Math.PI);
      const up = Math.max(0, -Math.sin(ph));
      x += Math.cos(ph) * (p.stride || 0.235);
      y -= up * (p.step || 0.14);
      angle = up * 0.55;
    } else if (p.splay !== undefined) {
      x = (hind ? -1 : 1) * ((far ? 1 : 0.78) + Math.sin(p.splay * TAU) * 0.064);
      y = far ? 0.684 : 0.802;
      angle = Math.atan2(y - ay, x - ax);
    } else if (!far && !hind && p.paw) {
      x += 0.102 * p.paw; y -= 0.214 * p.paw; angle = 0.54 * p.paw;
    }
    legs.push({ ax, ay, x, y, angle, far, hind });
  }
  function foot(g, R, rand, { ax, ay, x, y, angle, far, hind }) {
    const col = far ? mixc(P.band, SHADE, 0.25) : mixc(P.belly, P.band, hind ? 0.33 : 0.10);
    const l = hind ? 0.115 : 0.097;
    furLimb(g, R, rand, ax, ay, hind ? 0.138 : 0.112, x, y - 0.039, 0.067, col, !far && !hind);
    paw(g, R, x + Math.cos(angle) * l * 0.73, y + Math.sin(angle) * l * 0.73, l, 0.053, angle, far);
    if (!far) wisps(g, R, rand, x, y - 0.045, 0.069, 0.027, 1.08, 0.042, col);
  }
  return {
    box: p.splay !== undefined ? [-1.5, -1.35, 1.8, 1.05] : [gal !== undefined ? -1.68 : -1.34, -1.24, gal !== undefined ? 1.86 : 1.72, 0.84],
    under(g, R, rand) {
      if (p.splay === undefined && air < 0.6) {
        contact(g, -0.12, 0.647, 0.89, 0.36 - lift * 1.25);
        for (const { x, y, far } of legs) if (y > 0.55) contact(g, x + 0.08, far ? 0.631 : 0.673, 0.235);
      }
      head.farEar(g, R, rand, P);
      for (const leg of legs) if (leg.far || leg.hind) foot(g, R, rand, leg);
    },
    layers: [...balls.far.map(b => pouchLayer(P, b)),
      { outline, coat, flow, len, shade, warp, rest: [-1.05, -0.98, 1.08, 0.62], contour: rgba(P.line, 0.48) },
      ...balls.near.map(b => pouchLayer(P, b))],
    over(g, R, rand) {
      // The wrist emerges from under the cheek. Drawing it on the near
      // side keeps the lifted paw visible when sniffing or stepping.
      for (const leg of legs) if (!leg.far && !leg.hind) foot(g, R, rand, leg);
      head.finish(g, R, rand, P, p, mouth);
      if (scr !== undefined) {
        const j = Math.sin(scr * TAU) * 0.078, [x, y] = hp(0.098, -0.414);
        const col = mixc(P.band, P.fur, 0.39);
        furLimb(g, R, rand, -0.53, 0.164, 0.239, -0.244, 0.282, 0.145, col, true);
        furLimb(g, R, rand, -0.246, 0.272, 0.128, x - 0.084 + j, y + 0.201 - j, 0.068, P.band, true);
        paw(g, R, x - 0.029 + j, y + 0.114 - j, 0.136, 0.069, -1.19);
      }
    },
    meta: { view: 'side', ...head.meta, outline, lift, sx, full, feet: legs.map(l => [l.x, l.y, l.angle, l.hind, l.far]) },
  };
}

// Facing us. The skull turns on the shoulders. The nose travels further
// than the eyes and the far side of the face recedes as the head turns.
function frontSpec(v, p) {
  const P = pal(v), rise = p.rise || 0, look = p.look || 0, chew = p.chew || 0;
  const full = Math.max(p.cheeks || 0, p.puff || 0), mouth = p.mouth || 0;
  const arms = p.arms || 'tuck', held = p.legs === 'dangle', washK = p.armK || 0;
  const bow = (p.bow || 0) * 0.077 + (arms === 'wash' ? 0.095 * washK : 0);
  const up = -0.417 * rise, bup = up * 0.48, crown = up + bow * 0.56;
  const hx = look * 0.123 + (p.sway || 0), dx = hx + look * 0.15;
  const fy = up + bow - 0.025 * rise, nx = dx + look * 0.096;
  const ny = fy - 0.061 - rise * 0.036 + (p.bow ? 0.017 * chew : 0);
  const width = 0.905 - 0.084 * rise - (held ? 0.062 : 0);
  // Chewing alternately stretches one side. Lift the bulge away from the
  // shoulder and tuck its lower edge back in, even on a turned head.
  const cheeks = [-1, 1].map(d => {
    const c = full + Math.max(0, d * chew) * 0.159;
    const w = 1 - 0.104 * d * look, side = hx + d * w * (0.906 + 0.256 * c - 0.058 * rise);
    const y = crown - 0.021 + 0.073 * c;
    const rx = w * (0.381 + 0.069 * c), ry = 0.32 + 0.082 * c;
    return { d, c, w, side, y, rx, ry };
  });
  const half = ({ d, c, w, side, y }) => {
    const swell = sstep(0.3, 1, c);
    return [[hx, -0.952 + crown], [hx + d * 0.303 * w, -0.903 + crown],
      [hx + d * 0.568 * w, -0.76 + crown], [hx + d * (0.775 + 0.018 * c) * w, -0.507 + crown],
      [side - d * w * (0.038 + 0.224 * c), -0.264 + crown - 0.109 * c],
      [side - d * w * (0.012 + 0.069 * c), -0.152 + crown - 0.072 * c], [side, y],
      [side - d * w * (0.02 + 0.041 * c), 0.161 + crown + 0.113 * c],
      [hx * 0.78 + d * w * (0.876 + 0.09 * c - 0.09 * rise), 0.303 + crown + 0.101 * c],
      [hx * 0.62 + d * (0.845 - 0.074 * swell - 0.12 * rise), 0.411 + up * 0.85 + 0.067 * swell],
      [hx * 0.26 + d * (width - 0.092 + rise * 0.04), 0.573 + bup],
      [d * (width - 0.222 + rise * 0.07), 0.774 + 0.3 * bup],
      [d * (0.447 + 0.05 * rise), 0.909], [d * 0.161, 0.975]];
  };
  const outline = loop([...half(cheeks[1]), ...half(cheeks[0]).slice(1).reverse()]);
  const kb = p.toy ? 0 : clamp(((p.cheeks || 0) - 0.2) / 0.8, 0, 1);
  // Turned well away (3/4), the near pouch swells out past the cheek and the
  // far one narrows to a rim on the edge of the face.
  const turn = sstep(0.3, 0.9, Math.abs(look));
  const balls = kb ? [-1, 1].map(d => {
    const w = 1 - 0.104 * d * look;
    const n = 1 - 0.12 * rise;
    const b = { d, k: kb, sx: w, rot: 0, nose: [nx, ny], x: hx + d * w * n * (0.62 + 0.2 * kb), y: crown + 0.04 + 0.03 * kb - 0.05 * rise,
      r: n * (0.3 + 0.12 * kb) + Math.max(0, d * chew) * 0.025 };
    if (!turn) return b;
    if (d * look > 0) {
      const sx = w * (1 - 0.58 * turn);
      return { ...b, sx, x: b.x + d * b.r * (w - sx), far: true };
    }
    return { ...b, r: b.r * (1 + 0.1 * turn), x: b.x + d * 0.08 * turn, y: b.y + 0.03 * turn };
  }) : [];
  const ears = [-1, 1].map(d => [hx + d * 0.563 - look * 0.097, -0.732 + crown + 0.053 * d * look,
    0.168 * (1 - 0.24 * d * look), 0.189 - 0.028 * Math.abs(look), d * 0.51]);
  const eyes = [-1, 1].map(d => [dx + d * (0.369 - 0.039 * look * look), -0.361 + fy + 0.019 * d * look,
    0.076, 0.975 - 0.252 * Math.max(0, d * look)]);
  const coat = g => {
    wash(g, gradient(g, hx, crown - 1, hx - 0.09, crown + 0.48,
      [0, rgba(P.top)], [0.50, rgba(P.mantle)], [1, rgba(P.band)]));
    // arcs: the same edge of the white front, sharper (the 50 % line stays put)
    const soft = p.arcs ? 0.14 : 0.34, ek = (1 - 0.17) / (1 - soft / 2);
    for (const [grow, col] of [[p.arcs ? 0.04 : 0.106, P.band], [0, P.belly]]) {
      blob(g, hx * 0.39, 0.65 + bup, (0.705 + grow) * ek, (0.792 + grow - bup) * ek, 0, col, soft);
      for (const d of [-1, 1]) {
        blob(g, d * 0.63, 0.81 + bup, 0.179 + grow, 0.25 + grow, d * 0.46, col, 0.65);
      }
    }
    for (const { d, c, side, y: cy, rx, ry } of cheeks) {
      const edge = hx + d * (0.56 + 0.129 * c);
      // Soft shadow under each cheek, then grow the pale bib up into it.
      blob(g, edge, 0.244 + crown + 0.096 * c, 0.446 + 0.093 * c, 0.144, -0.26 * d, SHADE, 0.93, 0.40);
      blob(g, edge - d * 0.045, -0.042 + crown, 0.485 + c * 0.141, 0.323 + c * 0.08, d * -0.37, P.fur, 0.60);
      blob(g, edge - d * 0.128, 0.078 + fy, 0.447 + 0.158 * c, 0.179 + 0.071 * c, -0.17 * d, P.band, 0.62);
      blob(g, edge - d * 0.248, 0.095 + fy, 0.431 + 0.078 * c, 0.192 + 0.036 * c, -d * 0.19, P.belly, 0.79);
      blob(g, edge, -0.119 + crown, 0.29 + 0.138 * c, 0.226 + 0.043 * c, d * -0.37, LIGHT, 0.84, 0.27 + c * 0.18);
      blob(g, edge + d * 0.123, 0.123 + crown + 0.087 * c, 0.298, 0.09, d * -0.35, P.fur, 0.99, 0.52);
      cheekPouch(g, P, c, side - d * rx, cy, rx, ry, -d * 0.12, d);
      const [x, y, r] = eyes[d < 0 ? 0 : 1];
      blob(g, x + d * 0.093, y - 0.085, 0.295, 0.102, -d * 0.57, P.stripe, 0.87, 0.53);
      blob(g, x - d * 0.096, y - 0.18, 0.136, 0.316, d * 0.614, P.band, 0.82, 0.62);
      socket(g, P, x, y, r * 1.14, -d);
    }
    const root = hx - look * 0.029;
    stripe(g, P, [[dx, fy - 0.437], [hx + look * 0.063, crown - 0.768], [root, crown - 1.063]]);
    blob(g, nx, ny + 0.251, 0.331, 0.114, 0, SHADE, 0.96, 0.56);
    blob(g, nx, ny + 0.134 + mouth * 0.06, 0.231, 0.131, 0, P.belly, 0.4);
    // Short, slightly darker bridge between the two whisker pads.
    for (const d of [-1, 1]) {
      blob(g, nx + d * 0.108, ny - 0.087, 0.090, 0.272, 0.31 * d, P.top, 0.95, 0.47);
      blob(g, nx + d * 0.175, ny + 0.004, 0.214, 0.122, -0.56 * d, P.fur, 0.94, 0.64);
      blob(g, nx + d * 0.112, ny + 0.046, 0.143, 0.108, -0.32 * d, P.belly, 0.57);
    }
    blob(g, nx - 0.028, ny - 0.171, 0.117, 0.246, look * 0.36, P.band, 0.91, 0.77);
    blob(g, nx, ny, 0.124, 0.10, 0, P.ear, 0.93, 0.63);
  };
  const flow = (x, y) => {
    const w = sstep(0.35 + crown + full * 0.052, 0.07 + crown, y);
    const ax = x - nx, ay = y - ny;
    return Math.atan2(ay * w + (1 - w) * 0.65, (ax * 1.32 + look * ay * 0.27) * w + x * 0.32 * (1 - w));
  };
  const len = (x, y) => (0.32 + 0.63 * sstep(0.131, 0.593, Math.hypot(x - nx, y - ny))) *
    (0.65 + 0.35 * sstep(-0.787, -0.258, y - crown)) * (1 - 0.44 * sstep(0.734, 0.975, y));
  const warp = (x, y) => {
    const w = sstep(0.92, 0.09, y);
    const bulge = 0.253 * full * sstep(0.47, 0.10, Math.abs(y - full * 0.052));
    return [x * (1 + bulge) + w * (hx + look * 0.124 * (1 - x * x)), y + crown * w];
  };
  const shade = g => {
    blob(g, hx - 0.31, crown - 0.684, 0.517, 0.306, -0.36, LIGHT, 0.89, 0.31);
    blob(g, hx + 0.91 + full * 0.26, crown - 0.086, 0.358, 0.76, -0.15, SHADE, 0.93, 0.42);
    blob(g, -0.22, 0.507 + bup, 0.39, 0.475, 0, LIGHT, 0.93, 0.24);
    for (const d of [-1, 1]) {
      blob(g, d * 0.437, 0.686 + bup * 0.45, 0.085, 0.209, d * -0.63, SHADE, 0.97, p.arcs ? 0.42 : 0.26);
      blob(g, d * 0.61, 0.566 + bup, 0.162, 0.214, d * 0.31, LIGHT, 0.89, 0.23);
    }
    wash(g, gradient(g, -0.42, up - 0.59, 0.76, 0.638,
      [0, rgba(LIGHT, 0.063)], [0.49, rgba(LIGHT, 0)], [1, rgba(SHADE, 0.21)]));
    shadeFloor(g, 1.011, 0.614);
    for (const b of balls) pouchShadow(g, b);
  };
  function hands(g, R, rand) {
    const seed = arms === 'seed', washing = arms === 'wash';
    const sx = nx - 0.012, sy = ny + 0.313;
    if (seed) {
      blob(g, sx, sy + 0.119, 0.216, 0.245, 0, SHADE, 0.83, 0.48);
      g.save(); g.translate(sx, sy); g.rotate(0.10 + Math.sin(p.seedRot * 2.65) * 0.27);
      sunSeed(g, 0.452); g.restore();
    }
    for (const d of [-1, 1]) {
      const col = d < 0 ? P.belly : mixc(P.belly, P.band, 0.28);
      const ax = d * 0.309 + hx * 0.53, ay = 0.519 + up * 0.77;
      let x = nx * 0.51 + d * 0.102, y = 0.356 + up * 0.64 + d * 0.013, a = 0.40;
      if (washing) {
        x = nx + d * (0.151 + 0.015 * (1 - washK));
        y = ny - 0.315 + 0.463 * washK;
        a = -1.30 + 0.42 * washK;
      } else if (seed) {
        x = sx + d * 0.145; y = sy + 0.043 + d * 0.016 * chew; a = -0.75;
      } else if (held) {
        x = d * (0.988 + full * 0.125); y = 0.318 + 0.074 * Math.sin(washK * TAU + d); a = 2.76;
        if (d === 1 && arms === 'fist') {
          x = 1.048 + full * 0.135; y = -0.384 + Math.sin(washK * TAU * 2) * 0.105; a = -1.96;
        }
      }
      const rot = d > 0 ? Math.PI - a : a;
      const bx = x - 0.075 * Math.cos(rot), by = y - 0.075 * Math.sin(rot);
      furLimb(g, R, rand, held ? d * 0.661 : ax, held ? 0.228 : ay - (washing ? 0.164 : 0),
        0.114, bx, by, 0.072, col, true);
      paw(g, R, x, y, 0.092, 0.061, rot);
      wisps(g, R, rand, bx, by, 0.043, 0.045, rot, 0.038, col);
    }
  }
  return {
    box: [-1.5, -1.302 + up, 1.5, held ? 1.39 : 1.17],
    under(g, R, rand) {
      if (!held) contact(g, 0, 0.97, 0.947, 0.4);
      for (const d of [-1, 1]) {
        if (held) {
          const k = d * Math.sin(p.legK * TAU);
          const x = d * (0.383 + 0.058 * k), y = 1.092 + 0.067 * k;
          furLimb(g, R, rand, d * 0.312, 0.799, 0.156, x, y - 0.064, 0.096, P.band, true);
          paw(g, R, x + d * 0.041, y + 0.058, 0.134, 0.086, 1.57 - d * (0.34 + 0.29 * k));
        } else {
          const x = d * (0.511 + rise * 0.072);
          contact(g, x, 0.996, 0.257);
          blob(g, x, 0.873, 0.158, 0.125, -0.16 * d, P.band, 0.37);
          paw(g, R, x, 0.929, 0.129, 0.085, d > 0 ? 0.405 : Math.PI - 0.405);
        }
      }
    },
    layers: [{ outline, coat, flow, len, shade, warp, rest: [-1.149, -1.074, 1.149, 1.014], felt: p.toy, contour: rgba(P.line, 0.49) },
      ...balls.map(b => pouchLayer(P, b))],
    over(g, R, rand) {
      for (const [i, flap] of ears.entries()) ear(g, R, rand, P, ...flap, i === 0 ? 1 : -1);
      if (!p.toy) for (const [i, [x, y, r]] of eyes.entries()) eyeTufts(g, R, P, x, y, r, i === 0 ? 1 : -1);
      g.save(); g.translate(nx, ny); muzzle(g, R, p, false, mouth); g.restore();
      if (p.toy) {
        g.strokeStyle = 'rgba(90,60,50,0.55)'; g.lineWidth = 0.025; g.setLineDash([0.049, 0.051]);
        g.beginPath(); g.moveTo(0, 0.22); g.lineTo(0, 0.967); g.stroke();
        g.fillStyle = '#F6A9B9'; g.fillRect(0.18, 0.41, 0.28, 0.24); g.strokeRect(0.18, 0.41, 0.28, 0.24); g.setLineDash([]);
        for (const [x, y] of eyes) {
          oval(g, x, y, 0.116, 0.116); g.fillStyle = '#4A3B33'; g.fill();
          for (const d of [-1, 1]) { oval(g, x + d * 0.04, y, 0.024, 0.024); g.fillStyle = '#C9B8A8'; g.fill(); }
        }
      } else hands(g, R, rand);
    },
    // (where the hind paws are: boots and socks of the costumes go there)
    meta: { view: 'front', up: fy, dx, bup, nar: 1 - 0.10 * rise, outline, ears, eyes, full,
      feet: [-1, 1].map(d => held ? [d * (0.424 + 0.058 * d * Math.sin(p.legK * TAU)), 1.15 + 0.067 * d * Math.sin(p.legK * TAU), 1] : [d * (0.511 + rise * 0.072), 0.929, 0]) },
  };
}

// Sleeping on the haunch, chin tucked against the forepaws.
function curlSpec(v) {
  const P = pal(v), head = profileHead(0.594, 0.059, 0.434, 0.919);
  const { point: hp, nose } = head;
  const outline = loop([...head.brow, [0.492, -0.395], [0.19, -0.521], [-0.163, -0.538],
    [-0.514, -0.431], [-0.784, -0.208], [-0.936, 0.106], [-0.932, 0.424], [-0.798, 0.694],
    [-0.546, 0.878], [-0.209, 0.959], [0.13, 0.934], [0.375, 0.858], ...head.chin(0)]);
  const coat = g => {
    wash(g, gradient(g, -0.13, -0.49, 0.02, 0.82, [0, rgba(P.top)], [0.68, rgba(P.mantle)], [1, rgba(P.band)]));
    for (const [grow, col] of [[0.071, P.band], [0, P.belly]]) {
      blob(g, 0.10, 0.973, 0.708, 0.324 + grow, 0, col, 0.42);
      blob(g, -0.214, 0.919, 0.208 + grow, 0.345 + grow, 0.49, col, 0.54);
      blob(g, -0.586, 0.794, 0.164 + grow, 0.281 + grow, 0.80, col, 0.6);
    }
    profileCoat(g, P, head, 0, 0);
    stripe(g, P, [hp(0.766, -0.408), hp(0.529, -0.683), [0.356, -0.363], [-0.087, -0.476],
      [-0.486, -0.336], [-0.825, -0.036], [-0.893, 0.405]]);
    // The arc of the haunch in front of the sleeping muzzle.
    blob(g, -0.225, 0.426, 0.369, 0.526, -0.637, P.fur, 0.61, 0.99);
    blob(g, 0.052, 0.542, 0.144, 0.38, -0.497, SHADE, 0.91, 0.53);
    blob(g, -0.336, 0.384, 0.442, 0.327, 0.572, LIGHT, 0.94, 0.32);
  };
  const flow = (x, y) => {
    const w = sstep(-0.2, 0.38, x);
    const a = 1.94 + 0.708 * sstep(0.01, -0.41, y) - 0.821 * sstep(0.09, 0.912, y);
    return Math.atan2((y - nose[1]) * w + Math.sin(a) * (1 - w), (x - nose[0]) * w + Math.cos(a) * (1 - w));
  };
  const shade = g => {
    // The curled back faces the light. Leave the thin dorsal stripe in
    // silhouette and let the lighter guard hairs show even in the attic.
    blob(g, -0.135, -0.096, 0.721, 0.338, -0.24, LIGHT, 0.82, 0.48);
    shadeFloor(g, 1, 0.768);
  };
  const len = (x, y) => 0.31 + 0.694 * sstep(0.087, 0.51, Math.hypot(x - nose[0], y - nose[1]));
  return {
    box: [-1.34, -0.86, 1.35, 1.23],
    under(g, R, rand) {
      contact(g, -0.074, 0.964, 0.97);
      head.farEar(g, R, rand, P);
      furLimb(g, R, rand, 0.161, 0.786, 0.148, 0.49, 0.873, 0.072, P.belly, true);
      paw(g, R, 0.619, 0.844, 0.113, 0.063, -0.07, true);
      paw(g, R, 0.547, 0.905, 0.118, 0.067, 0.096);
    },
    layers: [{ outline, coat, flow, len, shade, rest: [-0.97, -0.57, 0.89, 0.98], contour: rgba(P.line, 0.44) }],
    over(g, R, rand) {
      head.finish(g, R, rand, P, {}, 0);
      g.save(); head.apply(g);
      g.beginPath(); g.moveTo(EX - 0.114, EY - 0.026);
      g.quadraticCurveTo(EX - 0.004, EY + 0.082, EX + 0.096, EY - 0.018);
      g.strokeStyle = '#2c1d20'; g.lineWidth = Math.max(0.026, 1.06 / R); g.stroke();
      g.restore();
    },
    meta: { view: 'curl', up: 0, dx: 0, bup: 0, nar: 1, outline, eyes: [] },
  };
}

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

// Sitting up in profile in the course builder, including reaching, sliding
// and eating. Anchor the kernel to the moving lip, and the hands to the seed.
function upSpec(v, p) {
  const P = pal(v), nod = p.nod || 0, mouth = p.mouth || 0;
  const full = Math.min(1, (p.cheeks || 0) * (p.pouch ? 0.45 : 1) + (p.chew || 0) + (p.pouch || 0));
  const low = !!p.low;
  const head = profileHead(nod, low ? -0.214 : -0.256, low ? -0.28 : -0.562, 0.975);
  const { point: hp, nose } = head;
  const body = low
    ? [[-0.174, -1.065], [-0.501, -0.799], [-0.753, -0.382], [-0.855, 0.068],
      [-0.766, 0.413], [-0.521, 0.607], [-0.136, 0.651], [0.276, 0.593], [0.51, 0.381], [0.535, 0.116]]
    : [[-0.209, -1.326], [-0.583, -1.064], [-0.837, -0.575], [-0.921, -0.105],
      [-0.882, 0.268], [-0.683, 0.528], [-0.34, 0.639], [0.079, 0.632], [0.413, 0.506],
      [0.55, 0.254], [0.526, -0.012], [0.425, -0.245]];
  const outline = loop([...head.brow, ...body, ...head.chin(mouth)]);
  const balls = pouchBalls(head, p.cheeks, 0.975);
  const coat = g => {
    wash(g, gradient(g, -0.834, -0.427, 0.283, -0.106, [0, rgba(P.top)], [0.56, rgba(P.mantle)], [1, rgba(P.band)]));
    for (const [grow, col] of [[0.088, P.band], [0, P.belly]]) {
      blob(g, 0.615, 0.123, 0.484 + grow, 0.805 + grow, 0.054, col, 0.23);
      blob(g, 0.168, -0.286, 0.166 + grow, 0.247 + grow, -0.253, col, 0.562);
      blob(g, 0.092, 0.092, 0.171 + grow, 0.225 + grow, 0.128, col, 0.471);
      blob(g, 0.012, 0.589, 0.524 + grow, 0.201 + grow, 0, col, 0.514);
    }
    blob(g, -0.298, 0.301, 0.405, 0.316, 0, P.band, 0.92, 0.50);
    blob(g, -0.087, 0.151, 0.275, 0.271, 0, LIGHT, 0.905, 0.377);
    blob(g, 0.162, 0.338, 0.119, 0.309, -0.27, SHADE, 0.921, 0.306);
    profileCoat(g, P, head, full, mouth);
    stripe(g, P, [hp(0.764, -0.383), hp(0.543, -0.719), hp(0.202, -0.829),
      ...body.slice(0, 6).map(([x, y]) => [x + 0.089, y + 0.045])]);
  };
  const shade = g => {
    blob(g, -0.411, -0.606, 0.299, 0.592, 0.329, LIGHT, 0.97, 0.231);
    shadeFloor(g, 0.68, 0.687);
    for (const b of balls.near) pouchShadow(g, b);
  };
  const flow = (x, y) => {
    const w = sstep(nose[1] + 0.534, nose[1] + 0.086, y) * sstep(-0.689, -0.196, x);
    return Math.atan2((y - nose[1]) * w + 0.74 * (1 - w), (x - nose[0]) * w + (x * 0.55 - 0.068) * (1 - w));
  };
  const len = (x, y) => (0.32 + 0.654 * sstep(0.131, 0.504, Math.hypot(x - nose[0], y - nose[1]))) * (1 - 0.64 * sstep(0.41, 0.644, y));
  const [sx, sy] = hp(0.979, 0.229);
  const raw = p.arm || [0.488, 0.18];
  const [x, y] = p.seed ? [sx - 0.105, sy + 0.07] : [raw[0], raw[1] - (low ? 0 : 0.287)];
  const foot = low ? 0.56 : 0.277;
  return {
    box: [-1.5, low ? -1.35 : -1.69, 1.8, 0.95],
    under(g, R, rand) {
      contact(g, -0.115, 0.665, 0.86, 0.47);
      head.farEar(g, R, rand, P);
      furLimb(g, R, rand, 0.294, low ? 0.135 : -0.077, 0.106, x + 0.108, y - 0.038, 0.066, P.band, false);
      if (!p.seed) paw(g, R, x + 0.147, y - 0.066, 0.084, 0.052, -0.42, true);
      paw(g, R, foot + 0.224, low ? 0.502 : 0.594, 0.139, 0.057, low ? -0.56 : -0.047, true);
      furLimb(g, R, rand, 0.133, 0.478, 0.128, foot - 0.049, 0.564, 0.075, P.belly, true);
      contact(g, foot, 0.663, 0.218);
      paw(g, R, foot + 0.048, low ? 0.573 : 0.614, 0.137, 0.067, low ? -0.48 : 0.033);
    },
    layers: [...balls.far.map(b => pouchLayer(P, b)),
      { outline, coat, flow, len, shade, rest: [-0.93, -1.55, 0.87, 0.69], contour: rgba(P.line, 0.47) },
      ...balls.near.map(b => pouchLayer(P, b))],
    over(g, R, rand) {
      head.finish(g, R, rand, P, p, mouth);
      if (p.seed) {
        g.save(); g.translate(sx, sy); g.rotate(-0.563 + p.seedRot * 0.59); sunSeed(g, 0.395); g.restore();
        paw(g, R, sx + 0.102, sy + 0.006, 0.081, 0.052, 2.45, true);
      }
      furLimb(g, R, rand, low ? 0.243 : 0.077, low ? 0.155 : -0.037,
        0.124, x - 0.045, y + 0.024, 0.074, mixc(P.band, P.belly, 0.62), true);
      paw(g, R, x + 0.035, y, 0.094, 0.067, p.seed ? -0.636 : 0.342);
    },
    meta: { view: 'side', ...head.meta, outline, lift: 0, sx: 1, full },
  };
}

// ───────────────────────────────────────────────── seen from behind, climbing
// Back view for ladders: nose up at y = -1, rump at y = 1; p: climb (phase)

function backSpec(v, p) {
  const P = pal(v);
  const k = (p.climb || 0) * TAU, sw = Math.sin(k) * 0.035;
  const half = [[0, -1.0], [0.24, -0.927], [0.445, -0.724], [0.555, -0.443], [0.648, -0.042], [0.705, 0.364], [0.606, 0.734], [0.336, 0.946]];
  const outline = loop([...half, [0, 1.0], ...half.slice(1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x + sw * (1 - y) * 0.5, y]), 7);
  const coat = (g) => {
    g.fillStyle = rgba(P.mantle); g.fillRect(-2, -2, 4, 4);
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
        furLimb(g, R, rand, ax, ay, 0.15, bx, by, 0.07, mixc(P.fur, P.band, 0.45), false);
        paw(g, R, bx + (bx > 0 ? 0.05 : -0.05), by - 0.05, l, 0.055, bx > 0 ? -1.0 : -2.14);
      }
      furLimb(g, R, rand, 0, 0.94, 0.085, 0.022, 1.038, 0.04, P.band, false);
      for (const d of [-1, 1]) {
        g.save(); g.translate(sw, -0.937); g.rotate(d * -0.45); fan(g, R, d, 0.428, 0, true); g.restore();
      }
    },
    layers: [{ outline, coat, flow, len, shade, rest: [-0.74, -1.035, 0.74, 1.025], contour: rgba(P.line, 0.53) }],
    over(g, R, rand) {
      for (const d of [-1, 1]) {
        const x = sw + d * 0.368;
        ear(g, R, rand, P, x, -0.622, 0.128, 0.179, d * 0.54, -d, true);
        blob(g, x, -0.51, 0.16, 0.155, d * 0.34, P.fur, 0.92, 0.89);
        wisps(g, R, rand, x, -0.537, 0.096, 0.054, 1.57, 0.084, P.top);
      }
    },
    meta: { view: 'side', H: { px: 0, py: 0, a: 0, dx: 0, dy: 0, qx: 0, qy: 0, kx: 1, ky: 1 }, eyes: [], outline, lift: 0, sx: 1 },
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
const pinned = new Map();

export function pinRestingSprite(view, variant, sprite) {
  pinned.set(view + variant.id, sprite);
}

export function clearPinnedSprites() { pinned.clear(); }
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
  if (spec.under) { spec.under(g, R, rand); yield; }
  // Keep the roots stable even if a different stride changes the number
  // of strokes on the paws underneath the coat.
  const coatRand = mulberry(seed ^ 0x92c51ab);
  for (const L of spec.layers) yield* furLayer(g, L, R, spec.box, coatRand);
  if (spec.over) spec.over(g, R, rand);
  yield;
  return trim({ c, R, box: spec.box, meta: spec.meta, born });
}

// The finished sprite is copied into a canvas just around its pixels: a third of
// the box is empty, and every frame filters the whole canvas. The copy is never
// read back, so it can stay on the GPU.
function trim(s) {
  const { c, R, box } = s, w = c.width, h = c.height;
  const scan = swatch || (swatch = document.createElement('canvas'));
  if (scan.width !== w || scan.height !== h) { scan.width = w; scan.height = h; }
  const g = scan.getContext('2d', { willReadFrequently: true });
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, w, h);
  g.drawImage(c, 0, 0);
  const d = g.getImageData(0, 0, w, h).data;
  const row = (y) => { for (let i = y * w * 4 + 3, end = i + w * 4; i < end; i += 4) if (d[i]) return true; return false; };
  const col = (x, top, bottom) => { for (let y = top; y <= bottom; y++) if (d[(y * w + x) * 4 + 3]) return true; return false; };
  let top = 0, bottom = h - 1, left = 0, right = w - 1;
  while (top < h && !row(top)) top++;
  if (top === h) return s;
  while (!row(bottom)) bottom--;
  while (!col(left, top, bottom)) left++;
  while (!col(right, top, bottom)) right--;
  left = Math.max(0, left - 1); top = Math.max(0, top - 1);
  right = Math.min(w - 1, right + 1); bottom = Math.min(h - 1, bottom + 1);
  const tw = right - left + 1, th = bottom - top + 1;
  if (tw * th > w * h * .9) return s;
  const t = document.createElement('canvas');
  t.addEventListener('contextlost', flushSprites);
  t.width = tw; t.height = th;
  t.getContext('2d').drawImage(c, -left, -top);
  c.width = c.height = 0;
  return { ...s, c: t, box: [box[0] + left / R, box[1] + top / R, box[0] + (right + 1) / R, box[1] + (bottom + 1) / R] };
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
export function dropUrgent() { urgent.length = 0; pumpQ.length = 0; asked.clear(); }
// For screens without a queue of their own: render what was asked for, a few ms at a time
const pumpQ = [];
export function pumpSprites(ms = 7) {
  pumpQ.push(...takeUrgent());
  const t0 = performance.now();
  while (pumpQ.length && performance.now() - t0 < ms) if (pumpQ[0].next().done) pumpQ.shift();
}

function hit(key, b) {
  const exact = key + b, above = key + (b + 1), below = key + (b - 1);
  const found = cache.has(exact) ? exact : cache.has(above) ? above : below;
  const sprite = cache.get(found);
  if (sprite) { cache.delete(found); cache.set(found, sprite); }
  return sprite;
}

function resting(view, v, b) {
  const key = `${view}|${v.id}|${view === 'side' ? 'idle' : 'sit'}|0|0|0|0|`;
  for (let d = 0; d <= 19; d++) {
    const s = hit(key, b + d) || hit(key, b - d);
    if (s) return s;
  }
  return pinned.get(view + v.id) || null;
}

// What to draw for a request: cache key, size bucket and the steps that render it
function plan(view, v, pose, k, o, Rdev) {
  const def = (view === 'side' ? SIDE_POSES : FRONT_POSES)[pose] || (view === 'side' ? SIDE_POSES.idle : FRONT_POSES.sit);
  const f = def.n === 1 ? 0 : def.loop ? ((Math.floor(k * def.n) % def.n) + def.n) % def.n : clamp(Math.floor(k * def.n), 0, def.n - 1);
  const ch = o.cheeks > 0.6 ? 1 : o.cheeks > 0.1 ? 0.5 : 0;
  const mo = o.mouth || 0, b = bucketIndex(Rdev);
  const tail = `|${ch}|${mo}|${o.tongue ? 1 : 0}|${o.arcs ? 'a' : ''}`, head = `${view}|${v.id}|${pose}|`;
  const steps = () => {
    const p = def.p(def.n === 1 ? 0 : f / def.n, f);
    p.cheeks = ch;
    if (mo) p.mouth = Math.max(p.mouth || 0, mo);
    if (o.tongue) p.tongue = true;
    if (o.arcs) p.arcs = true;
    const spec = def.curl ? curlSpec(v) : def.up ? upSpec(v, p) : def.back ? backSpec(v, p) : view === 'side' ? sideSpec(v, p) : frontSpec(v, p);
    return renderSteps(spec, bucketR(b), seedOf(view + (def.curl ? 'curl' : def.up ? 'up' : def.back ? 'back' : '')) + seedOf(v.id));
  };
  return { def, f, ch, b, head, tail, key: head + f + tail, steps };
}
function store(key, s) {
  if (s.born !== gen) return s;   // begun before a GPU reset: may be blank, do not keep
  pixels += s.c.width * s.c.height;
  if (pixels > MAX_PIXELS) for (const [k2, old] of cache) { cache.delete(k2); pixels -= old.c.width * old.c.height; if (pixels <= MAX_PIXELS) break; }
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
    if (asked.size < 24 && !asked.has(q.key + b)) {
      asked.add(q.key + b);
      urgent.push(spriteSteps(view, v, pose, k, o, Rdev));
    }
    return s || resting(view, v, b);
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
  cache.clear(); clearPinnedSprites(); pixels = 0; gen++;
  dropUrgent();
}

export const spriteCount = () => cache.size;
export const spriteKeys = () => [...cache.keys()];
