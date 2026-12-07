// Scene model + rendering (shared by the editor, thumbnails, PNG export and level previews)
import { TAU, rng, rr, hexA, luminance, tracePath, resample, distToPath, starPath, shade } from './util.js';
import { ORN, colorHex, FONTS, PALETTES } from './catalog.js';
import { SCENE_W, SCENE_H, drawTree, drawBgStatic, drawBgAnim, drawBgGlow } from './trees.js';

export { SCENE_W, SCENE_H };

/* Scene format (compact JSON):
   { v, tree, bg, dark, snow, paint:[stroke], objs:[obj] }
   stroke: { k:'b'|'e'|'s', c, w, p:[...] }   brush / eraser / snow dots (x,y,r triples)
   obj:    { t:'o', k, c?, x, y, s, r }        ornament
           { t:'t', txt, f, c, st, arc, x, y, s, r }  text
           { t:'g', st, p, x, y, s, r }        garland (p relative to x,y)
           { t:'l', pal, p, x, y, s, r }       light chain */
export function newScene(tree = 'smrk', bg = 'room') {
  return { v: 1, tree, bg, dark: 0, snow: 0, paint: [], objs: [] };
}

/* ───────────── text ───────────── */

const FONT_PX = 64, LINE_H = 76;
const mctx = document.createElement('canvas').getContext('2d');
const fontStr = f => `${f.style || ''} ${f.weight} ${FONT_PX}px ${f.css}`.trim();
const textCache = new WeakMap();

function textLayout(o) {
  const key = `${o.txt}|${o.f}|${o.arc}`;
  const hit = textCache.get(o);
  if (hit && hit.key === key) return hit;
  const f = FONTS[o.f] || FONTS[0];
  mctx.font = fontStr(f);
  const glyphs = [];
  let hw, hh;
  if (o.arc) {
    const chars = Array.from(String(o.txt).replace(/\n/g, ' '));
    const widths = chars.map(ch => mctx.measureText(ch).width);
    const total = widths.reduce((a, b) => a + b, 0) || 1;
    const R = Math.max(170, total / 2);
    const half = total / 2 / R, sag = R * (1 - Math.cos(half));
    let cum = 0;
    chars.forEach((ch, i) => {
      const a = (cum + widths[i] / 2 - total / 2) / R;
      cum += widths[i];
      if (o.arc > 0) glyphs.push({ s: ch, x: R * Math.sin(a), y: -R * Math.cos(a) + R - sag / 2, r: a });
      else glyphs.push({ s: ch, x: R * Math.sin(a), y: R * Math.cos(a) - R + sag / 2, r: -a });
    });
    hw = R * Math.sin(Math.min(half, Math.PI / 2)) + FONT_PX * 0.55;
    hh = sag / 2 + FONT_PX * 0.72;
  } else {
    const lines = String(o.txt).split('\n');
    let w = 0;
    lines.forEach((s, i) => {
      w = Math.max(w, mctx.measureText(s).width);
      glyphs.push({ s, x: 0, y: (i - (lines.length - 1) / 2) * LINE_H, r: 0 });
    });
    hw = w / 2 + 14;
    hh = lines.length * LINE_H / 2 + 4;
  }
  const res = { key, glyphs, hw: Math.max(hw, 30), hh };
  textCache.set(o, res);
  return res;
}

function drawText(c, o) {
  const f = FONTS[o.f] || FONTS[0], lay = textLayout(o);
  c.font = fontStr(f);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const each = fn => lay.glyphs.forEach(g => {
    if (g.r) { c.save(); c.translate(g.x, g.y); c.rotate(g.r); fn(g.s, 0, 0); c.restore(); } else fn(g.s, g.x, g.y);
  });
  if (o.st === 1) {
    c.strokeStyle = luminance(o.c) > 0.72 ? '#4a3350' : '#ffffff'; c.lineWidth = 12;
    each((s, x, y) => c.strokeText(s, x, y));
  } else if (o.st === 2) {
    c.fillStyle = 'rgba(40,20,50,.45)';
    each((s, x, y) => c.fillText(s, x + 4, y + 5));
  }
  c.fillStyle = o.c;
  each((s, x, y) => c.fillText(s, x, y));
}

/* ───────────── garlands ───────────── */

const TINSEL = {
  gold: ['#f7d774', '#d19a17', '#fff1b8'],
  silver: ['#dfe7ef', '#9fb0c2', '#ffffff'],
  red: ['#f0787c', '#c9343a', '#ffc9c9'],
};
const garCache = new WeakMap();

function garData(o) {
  let d = garCache.get(o);
  if (d) return d;
  d = {};
  d.core = new Path2D(); tracePath(d.core, o.p);
  if (TINSEL[o.st]) {
    const rnd = rng(o.p.length * 7 + 13);
    d.a = new Path2D(); d.b = new Path2D();
    resample(o.p, 4).forEach((q, i) => {
      const ang = q.a + Math.PI / 2 + (rnd() - 0.5) * 1.5, len = 9 + rnd() * 10;
      const dx = Math.cos(ang) * len, dy = Math.sin(ang) * len, path = i % 2 ? d.a : d.b;
      path.moveTo(q.x - dx, q.y - dy); path.lineTo(q.x + dx, q.y + dy);
    });
  } else if (o.st === 'beads') d.pts = resample(o.p, 21);
  else if (o.st === 'flags') d.pts = resample(o.p, 46);
  else if (o.st === 'stars') d.pts = resample(o.p, 48);
  garCache.set(o, d);
  return d;
}

function drawGarland(c, o) {
  const d = garData(o);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const tin = TINSEL[o.st];
  if (tin) {
    c.lineWidth = 3.4;
    c.strokeStyle = tin[1]; c.stroke(d.b);
    c.strokeStyle = tin[0]; c.stroke(d.a);
    c.lineWidth = 2.5; c.strokeStyle = tin[2]; c.stroke(d.core);
  } else if (o.st === 'beads') {
    c.strokeStyle = '#b98455'; c.lineWidth = 2; c.stroke(d.core);
    const cols = ['#e5484d', '#fff6e6', '#f2b632'];
    d.pts.forEach((q, i) => {
      c.fillStyle = cols[i % 3]; c.beginPath(); c.arc(q.x, q.y, 9, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(q.x - 3, q.y - 3, 2.6, 0, TAU); c.fill();
    });
  } else if (o.st === 'flags') {
    const cols = ['#f58fb8', '#f2b632', '#4a90e2', '#3fae5a', '#9b6bdf', '#e5484d'];
    d.pts.forEach((q, i) => {
      c.fillStyle = cols[i % cols.length];
      c.beginPath(); c.moveTo(q.x - 17, q.y); c.lineTo(q.x + 17, q.y); c.lineTo(q.x, q.y + 36); c.closePath(); c.fill();
    });
    c.strokeStyle = '#8a5a33'; c.lineWidth = 3.5; c.stroke(d.core);
  } else if (o.st === 'candy') {
    c.strokeStyle = '#d9a9a9'; c.lineWidth = 15; c.stroke(d.core);
    c.strokeStyle = '#ffffff'; c.lineWidth = 11; c.stroke(d.core);
    c.lineCap = 'butt'; c.setLineDash([10, 10]);
    c.strokeStyle = '#e5484d'; c.stroke(d.core);
    c.setLineDash([]);
  } else {
    c.strokeStyle = '#d19a17'; c.lineWidth = 2.5; c.stroke(d.core);
    (d.pts || []).forEach((q, i) => {
      starPath(c, q.x, q.y, 14, 6.5, 5, -Math.PI / 2 + (i % 2 ? 0.25 : -0.25));
      c.fillStyle = i % 2 ? '#ffd34e' : '#fff0a8'; c.fill();
      c.strokeStyle = '#e09a1a'; c.lineWidth = 2; c.stroke();
    });
  }
}

/* ───────────── lights ───────────── */

const sprites = new Map();
function glowSprite(col) {
  let s = sprites.get(col);
  if (s) return s;
  s = document.createElement('canvas'); s.width = s.height = 64;
  const g = s.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, hexA(col, 1)); grad.addColorStop(0.3, hexA(col, 0.5)); grad.addColorStop(1, hexA(col, 0));
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  sprites.set(col, s);
  return s;
}

const litCache = new WeakMap();
function litData(o) {
  let d = litCache.get(o);
  if (d) return d;
  d = { core: null, bulbs: [{ x: 0, y: 0 }] };
  if (o.p.length >= 4) {
    d.core = new Path2D(); tracePath(d.core, o.p);
    d.bulbs = resample(o.p, 52);
  }
  litCache.set(o, d);
  return d;
}
const paletteOf = id => PALETTES.find(p => p.id === id) || PALETTES[0];

function drawLights(c, o, t, dark) {
  const d = litData(o), cols = paletteOf(o.pal).cols;
  if (!dark && d.core) { c.strokeStyle = '#2c5a41'; c.lineWidth = 3; c.lineCap = 'round'; c.stroke(d.core); }
  d.bulbs.forEach((b, i) => {
    const col = cols[i % cols.length];
    const tw = 0.62 + 0.38 * Math.sin(t * 2.6 + i * 2.1 + o.x * 0.013);
    const gs = dark ? 62 : 36;
    c.globalAlpha = (dark ? 0.95 : 0.6) * tw;
    c.drawImage(glowSprite(col), b.x - gs, b.y + 10 - gs, gs * 2, gs * 2);
    c.globalAlpha = 1;
    if (!dark) { c.fillStyle = '#2c5a41'; c.fillRect(b.x - 4, b.y - 3, 8, 7); }
    c.fillStyle = col;
    c.beginPath(); c.ellipse(b.x, b.y + 11, 7, 9.5, 0, 0, TAU); c.fill();
    c.fillStyle = `rgba(255,255,255,${0.35 + 0.45 * tw})`;
    c.beginPath(); c.ellipse(b.x - 2, b.y + 8, 2.4, 3.6, 0, 0, TAU); c.fill();
  });
}

// Bulb positions in scene coordinates (used by level checks)
export function lightBulbs(o) {
  const cos = Math.cos(o.r || 0) * o.s, sin = Math.sin(o.r || 0) * o.s;
  return litData(o).bulbs.map(b => ({ x: o.x + b.x * cos - b.y * sin, y: o.y + b.x * sin + b.y * cos }));
}
// Path samples in scene coordinates
export function pathPoints(o, step = 24) {
  const cos = Math.cos(o.r || 0) * o.s, sin = Math.sin(o.r || 0) * o.s;
  return resample(o.p, step).map(b => ({ x: o.x + b.x * cos - b.y * sin, y: o.y + b.x * sin + b.y * cos }));
}

/* ───────────── objects ───────────── */

export function drawObj(c, o, t = 0) {
  c.save();
  c.translate(o.x, o.y);
  if (o.r) c.rotate(o.r);
  c.scale(o.s, o.s);
  if (o.t === 'o') {
    const def = ORN[o.k];
    if (def) def.draw(c, colorHex(o.c), t);
  } else if (o.t === 't') drawText(c, o);
  else if (o.t === 'g') drawGarland(c, o);
  else if (o.t === 'l') drawLights(c, o, t, false);
  c.restore();
}

// Local half extents of an object
export function bbox(o) {
  if (o.t === 'o') { const d = ORN[o.k]; return d ? { hw: d.w, hh: d.h } : { hw: 40, hh: 40 }; }
  if (o.t === 't') { const l = textLayout(o); return { hw: l.hw, hh: l.hh }; }
  let hw = 24, hh = 24;
  for (let i = 0; i < o.p.length; i += 2) { hw = Math.max(hw, Math.abs(o.p[i]) + 20); hh = Math.max(hh, Math.abs(o.p[i + 1]) + 24); }
  return { hw, hh };
}

export function toLocal(o, x, y) {
  const dx = x - o.x, dy = y - o.y, cos = Math.cos(-(o.r || 0)), sin = Math.sin(-(o.r || 0));
  return { x: (dx * cos - dy * sin) / o.s, y: (dx * sin + dy * cos) / o.s };
}

// pad is in scene units (finger tolerance)
export function hitObj(o, x, y, pad = 0) {
  const l = toLocal(o, x, y), lp = pad / o.s;
  if (o.t === 'g' || o.t === 'l') return distToPath(o.p, l.x, l.y - (o.t === 'l' ? 8 : 0)) <= 20 + lp;
  const b = bbox(o);
  return Math.abs(l.x) <= b.hw * 0.92 + lp && Math.abs(l.y) <= b.hh * 0.92 + lp;
}

/* ───────────── paint layer ───────────── */

export function drawStroke(c, st, fromDot = 0) {
  if (st.k === 's') {
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = 'rgba(255,255,255,.96)';
    for (let i = fromDot * 3; i < st.p.length; i += 3) { c.beginPath(); c.arc(st.p[i], st.p[i + 1], st.p[i + 2], 0, TAU); c.fill(); }
    return;
  }
  c.globalCompositeOperation = st.k === 'e' ? 'destination-out' : 'source-over';
  c.strokeStyle = st.k === 'e' ? '#000' : st.c;
  c.lineWidth = st.w; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); tracePath(c, st.p); c.stroke();
  c.globalCompositeOperation = 'source-over';
}

export function renderPaint(c, strokes) {
  for (const st of strokes) drawStroke(c, st);
}

/* ───────────── whole scene ───────────── */

function blit(c, layer) {
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(layer, 0, 0); c.restore();
}

function snowfall(c, t) {
  const rnd = rng(77);
  for (let i = 0; i < 70; i++) {
    const sx = rnd(), sy = rnd(), sp = 40 + rnd() * 70, r = 3 + rnd() * 5, ph = rnd() * TAU;
    const x = sx * SCENE_W + Math.sin(t * 0.8 + ph) * 26;
    const y = (sy * (SCENE_H + 40) + t * sp) % (SCENE_H + 40) - 20;
    c.fillStyle = `rgba(255,255,255,${0.65 + rnd() * 0.3})`;
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
}

// c must already be transformed to scene space (and clipped if wanted).
// layers: optional pre-rendered device-pixel canvases { bg, tree, paint }.
export function renderScene(c, scene, { t = 0, layers = null, temp = null } = {}) {
  if (layers) blit(c, layers.bg); else drawBgStatic(c, scene.bg);
  drawBgAnim(c, scene.bg, t);
  if (layers) blit(c, layers.tree); else drawTree(c, scene.tree);
  if (layers) blit(c, layers.paint);
  else if (scene.paint.length) {
    const pc = document.createElement('canvas');
    pc.width = c.canvas.width; pc.height = c.canvas.height;
    const pctx = pc.getContext('2d');
    pctx.setTransform(c.getTransform());
    renderPaint(pctx, scene.paint);
    blit(c, pc);
  }
  for (const o of scene.objs) drawObj(c, o, t);
  if (temp) drawObj(c, temp, t);
  if (scene.snow) snowfall(c, t);
  if (scene.dark) {
    c.fillStyle = 'rgba(14,18,54,.64)'; c.fillRect(0, 0, SCENE_W, SCENE_H);
    c.save();
    c.globalCompositeOperation = 'lighter';
    drawBgGlow(c, scene.bg, t);
    for (const o of scene.objs) {
      if (o.t === 'l') {
        c.save(); c.translate(o.x, o.y); if (o.r) c.rotate(o.r); c.scale(o.s, o.s);
        drawLights(c, o, t, true);
        c.restore();
      } else if (o.t === 'o' && ORN[o.k] && ORN[o.k].glow) {
        const R = 95 * o.s, flick = 0.8 + 0.2 * Math.sin(t * 3 + o.x);
        c.globalAlpha = 0.85 * flick;
        c.drawImage(glowSprite(ORN[o.k].glow), o.x - R, o.y - R, R * 2, R * 2);
        c.globalAlpha = 1;
      }
    }
    c.restore();
  }
}

// Renders the scene to a fresh canvas (PNG export, thumbnails, previews)
export function sceneToCanvas(scene, scale = 1, t = 1.3) {
  const cv = document.createElement('canvas');
  cv.width = Math.round(SCENE_W * scale); cv.height = Math.round(SCENE_H * scale);
  const c = cv.getContext('2d');
  c.setTransform(scale, 0, 0, scale, 0, 0);
  renderScene(c, scene, { t });
  return cv;
}

export function thumbnail(scene) {
  return sceneToCanvas(scene, 0.24).toDataURL('image/jpeg', 0.75);
}

// Small square preview canvas: draw(c) paints around the origin in a box of `extent` units
export function preview(px, extent, draw) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cv = document.createElement('canvas');
  cv.width = cv.height = Math.round(px * dpr);
  cv.style.width = cv.style.height = px + 'px';
  const c = cv.getContext('2d'), k = px * dpr / extent;
  c.setTransform(k, 0, 0, k, px * dpr / 2, px * dpr / 2);
  draw(c);
  return cv;
}

export function ornPreview(def, colorId, px) {
  return preview(px, Math.max(def.w, def.h) * 2 + 10, c => def.draw(c, colorHex(colorId), 0.4));
}

export function garlandPreview(style, px) {
  const p = [];
  for (let x = -44; x <= 44; x += 8) p.push(x, Math.sin(x / 14) * 14 - 4);
  return preview(px, 110, c => drawGarland(c, { t: 'g', st: style, p }));
}

export function lightsPreview(pal, px) {
  const p = [];
  for (let x = -52; x <= 52; x += 8) p.push(x, Math.cos(x / 22) * 10 - 16);
  return preview(px, 124, c => drawLights(c, { t: 'l', pal, p, x: 0 }, 1, false));
}

export { rr, shade };
