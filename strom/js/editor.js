// The drawing editor: canvas, tools, selection handles, undo/redo, options panel
import { TAU, clamp, rr, pathLength } from './util.js';
import { ORN, ORN_LIST, CATS, COLORS, PAINT_COLORS, TEXT_COLORS, FONTS, STICKERS, GARLANDS, PALETTES } from './catalog.js';
import { SCENE_W, SCENE_H, TREES, drawTree, drawBgStatic, inTree, treeTip } from './trees.js';
import { newScene, renderScene, renderPaint, drawStroke, bbox, hitObj, ornPreview, garlandPreview, lightsPreview } from './render.js';
import { h, ic, toast, textDlg } from './ui.js';
import { icon } from './icons.js';
import { sfx, unlockAudio } from './audio.js';

export const TOOLS = [
  { id: 'select', name: 'Vybrat', icon: 'select' },
  { id: 'orn', name: 'Ozdoby', icon: 'orn' },
  { id: 'gar', name: 'Řetěz', icon: 'gar' },
  { id: 'lit', name: 'Světla', icon: 'lit' },
  { id: 'brush', name: 'Štětec', icon: 'brush' },
  { id: 'snow', name: 'Sníh', icon: 'flake' },
  { id: 'eraser', name: 'Guma', icon: 'eraser' },
  { id: 'text', name: 'Text', icon: 'text' },
];
const SELECT_TOOLS = new Set(['select', 'orn', 'text']);
const BRUSH_SIZES = [7, 16, 30, 54];
const ERASER_SIZES = [18, 36, 70];
const SNOW_SIZES = [28, 46, 72];

export const E = {
  scene: newScene(), mode: 'free', level: null, tool: 'orn', sel: null, active: false,
  view: { s: 1, ox: 0, oy: 0 }, dpr: 1, undo: [], redo: [], last: '', act: null, ptrs: new Map(),
  opts: {
    cat: 'ball', color: 'red', gar: 'gold', pal: 'warm', brushColor: '#2f9e63', brushSize: 16,
    snowSize: 46, eraserSize: 36, font: 0, textColor: '#e5484d', textStyle: 1, textArc: 0,
  },
};

let cv, ctx, stage, optsEl, toolsEl, rect = null, hooks = {};
const layers = { bg: null, tree: null, paint: null };
let pctx = null, layerKey = '', paintDirty = true, lastFrame = 0, wheelTimer = 0;

const owned = id => !hooks.owned || hooks.owned(id);
const isLandscape = () => window.matchMedia('(orientation: landscape)').matches;

/* ───────────── coordinates ───────────── */

const toScene = p => ({ x: (p.x - E.view.ox) / E.view.s, y: (p.y - E.view.oy) / E.view.s });
const toScreen = (x, y) => ({ x: x * E.view.s + E.view.ox, y: y * E.view.s + E.view.oy });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Scene point -> page (client) coordinates, for the tutorial hand and tests
export function toPage(x, y) {
  const r = cv.getBoundingClientRect(), p = toScreen(x, y);
  return { x: r.left + p.x, y: r.top + p.y };
}

function resize() {
  const w = stage.clientWidth, hgt = stage.clientHeight;
  if (!w || !hgt) return;
  E.dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(w * E.dpr); cv.height = Math.round(hgt * E.dpr);
  cv.style.width = w + 'px'; cv.style.height = hgt + 'px';
  const m = 8, s = Math.min((w - 2 * m) / SCENE_W, (hgt - 2 * m) / SCENE_H);
  E.view = { s, ox: (w - SCENE_W * s) / 2, oy: (hgt - SCENE_H * s) / 2 };
  layerKey = '';
}

function sceneTransform(c) {
  const k = E.dpr * E.view.s;
  c.setTransform(k, 0, 0, k, E.dpr * E.view.ox, E.dpr * E.view.oy);
}

function ensureLayers() {
  const key = `${cv.width}x${cv.height}|${E.scene.bg}|${E.scene.tree}`;
  if (key !== layerKey) {
    layerKey = key;
    for (const name of ['bg', 'tree', 'paint']) {
      const l = layers[name] || (layers[name] = document.createElement('canvas'));
      l.width = cv.width; l.height = cv.height;
    }
    let c = layers.bg.getContext('2d'); sceneTransform(c); drawBgStatic(c, E.scene.bg);
    c = layers.tree.getContext('2d'); sceneTransform(c); drawTree(c, E.scene.tree);
    pctx = layers.paint.getContext('2d');
    paintDirty = true;
  }
  if (paintDirty) {
    paintDirty = false;
    pctx.setTransform(1, 0, 0, 1, 0, 0);
    pctx.clearRect(0, 0, cv.width, cv.height);
    sceneTransform(pctx);
    renderPaint(pctx, E.scene.paint);
  }
}

/* ───────────── history ───────────── */

function changed() {
  document.getElementById('btn-undo').disabled = !E.undo.length;
  document.getElementById('btn-redo').disabled = !E.redo.length;
  if (hooks.changed) hooks.changed();
}

export function commit() {
  const j = JSON.stringify(E.scene);
  if (j === E.last) return;
  E.undo.push(E.last);
  if (E.undo.length > 50) E.undo.shift();
  E.redo.length = 0;
  E.last = j;
  changed();
}
// Remember the current state without creating an undo step (light switch, snowfall)
function syncLast() { E.last = JSON.stringify(E.scene); changed(); }

function restore(json) {
  const keep = { dark: E.scene.dark, snow: E.scene.snow };
  E.scene = Object.assign(JSON.parse(json), keep);
  E.last = JSON.stringify(E.scene);
  E.sel = null; E.act = null;
  paintDirty = true;
  build(); changed();
}
export function undo() {
  if (!E.undo.length) return;
  E.redo.push(E.last);
  restore(E.undo.pop());
  sfx.swish();
}
export function redo() {
  if (!E.redo.length) return;
  E.undo.push(E.last);
  restore(E.redo.pop());
  sfx.swish();
}

/* ───────────── scene edits ───────────── */

function budgetLeft(t) {
  const b = E.level && E.level.budget;
  if (!b || b[t] == null) return Infinity;
  return b[t] - E.scene.objs.filter(o => o.t === t).length;
}
function budgetOk(t) {
  if (budgetLeft(t) > 0) return true;
  toast(t === 'o' ? 'Ozdoby došly. Můžeš některou smazat a dát místo ní jinou.'
    : 'Řetěz už máš. Můžeš ho smazat a nakreslit jiný.');
  sfx.hint();
  return false;
}

function setSel(o) {
  if (E.sel === o) return;
  E.sel = o;
  if (o && o.t === 't') Object.assign(E.opts, { font: o.f, textColor: o.c, textStyle: o.st, textArc: o.arc });
  if (E.tool === 'select' || E.tool === 'text') build();
}

function addObj(o, select = true) {
  if (!budgetOk(o.t)) return false;
  o.x = clamp(Math.round(o.x), 0, SCENE_W); o.y = clamp(Math.round(o.y), 0, SCENE_H);
  E.scene.objs.push(o);
  if (select) setSel(o);
  commit();
  sfx.place();
  return true;
}

function removeObj(o) {
  const i = E.scene.objs.indexOf(o);
  if (i < 0) return;
  E.scene.objs.splice(i, 1);
  if (E.sel === o) setSel(null);
  commit();
  sfx.pop();
}

function reorder(o, dir) {
  const list = E.scene.objs, i = list.indexOf(o);
  if (i < 0) return;
  list.splice(i, 1);
  if (dir > 0) list.push(o); else list.unshift(o);
  commit(); sfx.tap();
}

function duplicate(o) {
  const copy = JSON.parse(JSON.stringify(o));
  copy.x += 46; copy.y += 30;
  addObj(copy);
}

// Toppers jump onto the tip of the tree when dropped close to it
function snapTopper(o) {
  if (o.t !== 'o' || !ORN[o.k] || ORN[o.k].cat !== 'top' || TREES[E.scene.tree].own) return;
  const tip = treeTip(E.scene.tree);
  if (Math.hypot(o.x - tip.x, o.y - (tip.y - 20)) < 85) { o.x = tip.x; o.y = tip.y - 22; }
}

function autoPos(def) {
  const tree = E.scene.tree;
  if (def.cat === 'top') { const tip = treeTip(tree); return { x: tip.x, y: tip.y - 22 }; }
  if (def.cat === 'gift') return { x: 180 + Math.random() * 640, y: 1085 + Math.random() * 50 };
  let best = { x: 500, y: 620 }, bestD = -1;
  for (let i = 0; i < 40; i++) {
    const p = { x: 150 + Math.random() * 700, y: 200 + Math.random() * 800 };
    if (!inTree(tree, p.x, p.y, -45)) continue;
    const d = Math.min(400, ...E.scene.objs.map(o => Math.hypot(o.x - p.x, o.y - p.y)));
    if (d > bestD) { bestD = d; best = p; }
  }
  return best;
}

function placeOrn(def, pos) {
  const o = { t: 'o', k: def.id, x: pos.x, y: pos.y, s: def.s0, r: 0 };
  if (def.tint) o.c = E.opts.color;
  snapTopper(o);
  return addObj(o);
}

function addText(txt, pos, style) {
  const o = {
    t: 't', txt, f: E.opts.font, c: E.opts.textColor, st: E.opts.textStyle, arc: E.opts.textArc,
    x: pos.x, y: pos.y, s: 1, r: 0, ...(style || {}),
  };
  const b = bbox(o);
  o.s = Math.round(clamp(430 / b.hw, 0.45, 1) * 100) / 100;
  o.x = clamp(o.x, b.hw * o.s + 10, SCENE_W - b.hw * o.s - 10);
  if (addObj(o) && E.tool !== 'text') setTool('text');
}

async function newText(pos) {
  const txt = await textDlg('', 'Napiš svůj text');
  if (txt) addText(txt, pos || { x: 500, y: 110 });
}

async function editText(o) {
  const txt = await textDlg(o.txt, 'Uprav text');
  if (txt == null) return;
  if (!txt) { removeObj(o); return; }
  o.txt = txt;
  commit(); build();
}

export function setTree(id) { E.scene.tree = id; commit(); }
export function setBg(id) { E.scene.bg = id; commit(); }
export function toggleDark() { E.scene.dark = E.scene.dark ? 0 : 1; syncLast(); sfx.sparkle(); return E.scene.dark; }
export function toggleSnow() { E.scene.snow = E.scene.snow ? 0 : 1; syncLast(); return E.scene.snow; }
export function clearAll() {
  E.scene.objs = []; E.scene.paint = [];
  E.sel = null; paintDirty = true;
  commit(); build();
}

/* ───────────── selection handles ───────────── */

function selGeom() {
  const o = E.sel, b = bbox(o), k = o.s * E.view.s;
  const hw = Math.max(b.hw * k, 24), hh = Math.max(b.hh * k, 24);
  const c = toScreen(o.x, o.y), cos = Math.cos(o.r || 0), sin = Math.sin(o.r || 0);
  const P = (lx, ly) => ({ x: c.x + lx * cos - ly * sin, y: c.y + lx * sin + ly * cos });
  const m = 15;
  return {
    c, hw, hh, cos, sin, P,
    handles: { del: P(-hw - m, -hh - m), rot: P(hw + m, -hh - m), front: P(-hw - m, hh + m), dup: P(hw + m, hh + m) },
  };
}

const HANDLE_COL = { del: '#e5484d', rot: '#9b6bdf', front: '#4a90e2', dup: '#3fae5a' };

function drawHandle(c, name, p) {
  c.save();
  c.translate(p.x, p.y);
  c.shadowColor = 'rgba(60,30,70,.35)'; c.shadowBlur = 6; c.shadowOffsetY = 2;
  c.fillStyle = HANDLE_COL[name]; c.beginPath(); c.arc(0, 0, 16, 0, TAU); c.fill();
  c.shadowColor = 'transparent';
  c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke();
  c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 2.6;
  c.beginPath();
  if (name === 'del') { c.moveTo(-5.5, -5.5); c.lineTo(5.5, 5.5); c.moveTo(5.5, -5.5); c.lineTo(-5.5, 5.5); }
  else if (name === 'dup') { c.moveTo(0, -7); c.lineTo(0, 7); c.moveTo(-7, 0); c.lineTo(7, 0); }
  else if (name === 'rot') { c.arc(0, 0, 7, -Math.PI * 0.1, Math.PI * 1.35); c.moveTo(7.5, -6.5); c.lineTo(7, -1.5); c.lineTo(2.5, -3); }
  else { c.rect(-2, -2, 9, 9); c.moveTo(-7, 3); c.lineTo(-7, -7); c.lineTo(3, -7); }
  c.stroke();
  c.restore();
}

function drawSelection(c) {
  if (!E.sel || !SELECT_TOOLS.has(E.tool)) return;
  const g = selGeom();
  c.save();
  c.translate(g.c.x, g.c.y); c.rotate(E.sel.r || 0);
  c.setLineDash([7, 6]); c.lineWidth = 2.5;
  c.strokeStyle = 'rgba(255,255,255,.95)'; rr(c, -g.hw - 6, -g.hh - 6, g.hw * 2 + 12, g.hh * 2 + 12, 10); c.stroke();
  c.lineDashOffset = 6.5; c.strokeStyle = '#9b6bdf'; c.stroke();
  c.restore();
  for (const [name, p] of Object.entries(g.handles)) drawHandle(c, name, p);
}

/* ───────────── frame ───────────── */

function draw(t) {
  ensureLayers();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cv.width, cv.height);
  sceneTransform(ctx);
  ctx.save();
  ctx.shadowColor = 'rgba(90,60,100,.28)'; ctx.shadowBlur = 16 * E.dpr; ctx.shadowOffsetY = 4 * E.dpr;
  ctx.fillStyle = '#fff'; rr(ctx, 0, 0, SCENE_W, SCENE_H, 28); ctx.fill();
  ctx.restore();
  ctx.save();
  rr(ctx, 0, 0, SCENE_W, SCENE_H, 28); ctx.clip();
  renderScene(ctx, E.scene, { t, layers, temp: E.act && E.act.temp });
  ctx.restore();
  ctx.setTransform(E.dpr, 0, 0, E.dpr, 0, 0);
  drawSelection(ctx);
}

function frame(ts) {
  requestAnimationFrame(frame);
  if (!E.active || !cv.width) return;
  if (!E.act && ts - lastFrame < 30) return;
  lastFrame = ts;
  draw(ts / 1000);
}

/* ───────────── pointer input ───────────── */

const evPt = e => ({ x: e.clientX - rect.left, y: e.clientY - rect.top });

function hitTop(sp, pad) {
  if (E.sel && hitObj(E.sel, sp.x, sp.y, pad)) return E.sel;
  for (let i = E.scene.objs.length - 1; i >= 0; i--) {
    if (hitObj(E.scene.objs[i], sp.x, sp.y, pad)) return E.scene.objs[i];
  }
  return null;
}

function makePathObj(kind, pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < pts.length; i += 2) {
    x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); y0 = Math.min(y0, pts[i + 1]); y1 = Math.max(y1, pts[i + 1]);
  }
  const cx = Math.round((x0 + x1) / 2), cy = Math.round((y0 + y1) / 2);
  const p = pts.map((v, i) => Math.round(v - (i % 2 ? cy : cx)));
  return kind === 'g' ? { t: 'g', st: E.opts.gar, x: cx, y: cy, s: 1, r: 0, p }
    : { t: 'l', pal: E.opts.pal, x: cx, y: cy, s: 1, r: 0, p };
}

function spray(act, sp) {
  const st = act.st, from = st.p.length / 3, R = E.opts.snowSize;
  if (from > 1600) return;
  for (let i = 0; i < 7; i++) {
    const a = Math.random() * TAU, d = R * Math.sqrt(Math.random());
    st.p.push(Math.round(sp.x + Math.cos(a) * d), Math.round(sp.y + Math.sin(a) * d), Math.round((2.5 + Math.random() * 4.5) * 10) / 10);
  }
  drawStroke(pctx, st, from);
}

function startPinch() {
  const [a, b] = [...E.ptrs.values()];
  if (E.act && (E.act.type === 'paint' || E.act.type === 'snow')) commit();
  E.act = null;
  if (!SELECT_TOOLS.has(E.tool)) return;
  if (!E.sel) {
    const o = hitTop(toScene({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }), 30 / E.view.s);
    if (!o) return;
    setSel(o);
  }
  E.act = { type: 'pinch', o: E.sel, d0: Math.max(10, dist(a, b)), a0: Math.atan2(b.y - a.y, b.x - a.x), s0: E.sel.s, r0: E.sel.r || 0 };
}

function onDown(e) {
  if (e.button > 0) return;
  unlockAudio();
  e.preventDefault();
  try { cv.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointers */ }
  rect = cv.getBoundingClientRect();
  const p = evPt(e);
  E.ptrs.set(e.pointerId, p);
  if (E.ptrs.size === 2) { startPinch(); return; }
  if (E.ptrs.size > 2) return;
  const sp = toScene(p), pad = (e.pointerType === 'mouse' ? 3 : 14) / E.view.s, id = e.pointerId;

  if (SELECT_TOOLS.has(E.tool)) {
    if (E.sel) {
      const g = selGeom();
      for (const [name, hp] of Object.entries(g.handles)) {
        if (dist(p, hp) > 25) continue;
        const o = E.sel;
        if (name === 'del') removeObj(o);
        else if (name === 'front') reorder(o, 1);
        else if (name === 'dup') duplicate(o);
        else E.act = { type: 'rot', id, o, a0: Math.atan2(p.y - g.c.y, p.x - g.c.x), d0: Math.max(8, dist(p, g.c)), s0: o.s, r0: o.r || 0 };
        return;
      }
    }
    const prev = E.sel, o = hitTop(sp, pad);
    if (o) {
      setSel(o);
      E.act = { type: 'move', id, o, dx: o.x - sp.x, dy: o.y - sp.y, start: p, moved: false, wasSel: prev === o };
    } else {
      setSel(null);
      if (E.tool === 'text' && !prev) E.act = { type: 'tap', id, start: p, moved: false };
    }
    return;
  }
  if (E.tool === 'gar' || E.tool === 'lit') {
    const t = E.tool === 'gar' ? 'g' : 'l';
    if (!budgetOk(t)) return;
    E.act = { type: 'path', id, kind: t, pts: [sp.x, sp.y], temp: null };
    return;
  }
  if (E.tool === 'eraser') {
    const o = hitTop(sp, pad * 0.5);
    if (o) { removeObj(o); return; }
  }
  ensureLayers();
  if (E.tool === 'snow') {
    const st = { k: 's', p: [] };
    E.scene.paint.push(st);
    E.act = { type: 'snow', id, st };
    spray(E.act, sp);
    return;
  }
  const st = E.tool === 'eraser'
    ? { k: 'e', w: E.opts.eraserSize, p: [Math.round(sp.x), Math.round(sp.y)] }
    : { k: 'b', c: E.opts.brushColor, w: E.opts.brushSize, p: [Math.round(sp.x), Math.round(sp.y)] };
  E.scene.paint.push(st);
  E.act = { type: 'paint', id, st };
  drawStroke(pctx, st);
}

function onMove(e) {
  if (!E.ptrs.has(e.pointerId) || !rect) return;
  const p = evPt(e);
  E.ptrs.set(e.pointerId, p);
  const a = E.act;
  if (!a) return;
  if (a.type === 'pinch') {
    if (E.ptrs.size < 2) return;
    const [p1, p2] = [...E.ptrs.values()];
    a.o.s = clamp(a.s0 * dist(p1, p2) / a.d0, 0.25, 5);
    a.o.r = a.r0 + Math.atan2(p2.y - p1.y, p2.x - p1.x) - a.a0;
    return;
  }
  if (a.id !== e.pointerId) return;
  const sp = toScene(p);
  if (a.type === 'move') {
    if (!a.moved && dist(p, a.start) < 5) return;
    a.moved = true;
    a.o.x = clamp(sp.x + a.dx, 0, SCENE_W); a.o.y = clamp(sp.y + a.dy, 0, SCENE_H);
  } else if (a.type === 'rot') {
    const c = toScreen(a.o.x, a.o.y);
    a.o.s = clamp(a.s0 * dist(p, c) / a.d0, 0.25, 5);
    a.o.r = a.r0 + Math.atan2(p.y - c.y, p.x - c.x) - a.a0;
  } else if (a.type === 'tap') {
    if (dist(p, a.start) > 8) a.moved = true;
  } else if (a.type === 'path') {
    const n = a.pts.length;
    if (Math.hypot(sp.x - a.pts[n - 2], sp.y - a.pts[n - 1]) >= 10) {
      a.pts.push(sp.x, sp.y);
      a.temp = makePathObj(a.kind, a.pts);
    }
  } else if (a.type === 'paint') {
    const q = a.st.p, n = q.length;
    if (Math.hypot(sp.x - q[n - 2], sp.y - q[n - 1]) >= 3) {
      q.push(Math.round(sp.x), Math.round(sp.y));
      drawStroke(pctx, a.st);
    }
  } else if (a.type === 'snow') spray(a, sp);
}

function onUp(e) {
  if (!E.ptrs.has(e.pointerId)) return;
  const p = E.ptrs.get(e.pointerId);
  E.ptrs.delete(e.pointerId);
  const a = E.act;
  if (!a) return;
  if (a.type === 'pinch') { E.act = null; a.o.s = Math.round(a.o.s * 100) / 100; commit(); return; }
  if (a.id !== e.pointerId) return;
  E.act = null;
  if (a.type === 'move') {
    if (a.moved) {
      a.o.x = Math.round(a.o.x); a.o.y = Math.round(a.o.y);
      snapTopper(a.o); commit();
    } else if (a.wasSel && a.o.t === 't' && e.type === 'pointerup') editText(a.o);
  } else if (a.type === 'rot') {
    a.o.s = Math.round(a.o.s * 100) / 100; a.o.r = Math.round(a.o.r * 100) / 100;
    commit();
  } else if (a.type === 'tap') {
    if (!a.moved && e.type === 'pointerup') newText(toScene(p));
  } else if (a.type === 'path') {
    const len = pathLength(a.pts);
    if (a.kind === 'l' && len < 18) {
      addObj({ t: 'l', pal: E.opts.pal, x: a.pts[0], y: a.pts[1] - 10, s: 1, r: 0, p: [0, 0] }, false);
    } else if (len < 30) {
      toast('Táhni prstem přes stromek a nakresli delší řetěz.');
    } else addObj(makePathObj(a.kind, a.pts), false);
  } else if (a.type === 'paint' || a.type === 'snow') {
    commit();
  }
}

function onWheel(e) {
  if (!E.sel || !SELECT_TOOLS.has(E.tool)) return;
  e.preventDefault();
  const k = e.deltaY < 0 ? 1 : -1;
  if (e.shiftKey) E.sel.r = (E.sel.r || 0) + k * 0.12;
  else E.sel.s = clamp(Math.round(E.sel.s * (1 + k * 0.08) * 100) / 100, 0.25, 5);
  clearTimeout(wheelTimer);
  wheelTimer = setTimeout(commit, 350);
}

function onKey(e) {
  if (!E.active || document.querySelector('.modal-back')) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
  else if ((e.key === 'Delete' || e.key === 'Backspace') && E.sel) { e.preventDefault(); removeObj(E.sel); }
}

/* ───────────── tray drag & drop ───────────── */

function trayItem(def) {
  const btn = h('button', { class: 'item', data: { kind: def.id }, 'aria-label': def.name, title: def.name },
    ornPreview(def, E.opts.color, 50));
  btn.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    unlockAudio();
    const st = { x: e.clientX, y: e.clientY, id: e.pointerId, drag: false, ghost: null, lift: e.pointerType === 'mouse' ? 0 : 46 };
    const cleanup = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (st.ghost) st.ghost.remove();
      btn.classList.remove('dragging');
    };
    const move = ev => {
      if (ev.pointerId !== st.id) return;
      const dx = ev.clientX - st.x, dy = ev.clientY - st.y;
      if (st.scroll) {
        // finger slides along the tray: scroll it by hand (items themselves use touch-action: none)
        if (isLandscape()) optsEl.scrollTop -= ev.clientY - st.py; else btn.parentElement.scrollLeft -= ev.clientX - st.px0;
        st.px0 = ev.clientX; st.py = ev.clientY;
        return;
      }
      if (!st.drag) {
        if (Math.hypot(dx, dy) < 8) return;
        const across = isLandscape() ? Math.abs(dx) >= Math.abs(dy) * 0.5 : Math.abs(dy) >= Math.abs(dx) * 0.5;
        if (ev.pointerType !== 'mouse' && !across) { st.scroll = true; st.px0 = ev.clientX; st.py = ev.clientY; return; }
        st.drag = true;
        const px = Math.max(44, Math.max(def.w, def.h) * 2 * def.s0 * E.view.s);
        st.ghost = ornPreview(def, E.opts.color, px);
        st.ghost.className = 'ghost';
        st.px = px;
        document.body.append(st.ghost);
        btn.classList.add('dragging');
        try { btn.setPointerCapture(st.id); } catch (err) { /* ignore */ }
      }
      st.ghost.style.transform = `translate(${ev.clientX - st.px / 2}px, ${ev.clientY - st.lift - st.px / 2}px)`;
      ev.preventDefault();
    };
    const up = ev => {
      if (ev.pointerId !== st.id) return;
      cleanup();
      if (ev.type !== 'pointerup') return;
      if (st.scroll) return;
      if (!st.drag) { placeOrn(def, autoPos(def)); return; }
      const r = cv.getBoundingClientRect(), x = ev.clientX, y = ev.clientY - st.lift;
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) return;
      rect = r;
      const sp = toScene({ x: x - r.left, y: y - r.top });
      placeOrn(def, { x: clamp(sp.x, 0, SCENE_W), y: clamp(sp.y, 0, SCENE_H) });
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  });
  return btn;
}

/* ───────────── options panel ───────────── */

const row = (cls, ...kids) => h('div', { class: 'row ' + cls }, kids);
const chip = (label, on, fn, data) => h('button', { class: 'chip' + (on ? ' on' : ''), data, onclick: () => { sfx.tap(); fn(); } }, label);
const swatch = (hex, on, fn, label) => h('button', {
  class: 'sw' + (on ? ' on' : ''), 'aria-label': label, title: label, style: `--c:${hex}`, data: { color: hex }, onclick: () => { sfx.tap(); fn(); },
});
const hintP = text => h('p', { class: 'opt-hint' }, text);
const sizeRow = (sizes, cur, set, labels) => row('sizes', sizes.map((sz, i) => h('button', {
  class: 'size' + (sz === cur ? ' on' : ''), 'aria-label': labels[i], title: labels[i], data: { size: sz },
  onclick: () => { sfx.tap(); set(sz); build(); },
}, h('span', { class: 'dot', style: `--d:${10 + i * 8}px` }))));
const lockedMsg = () => { toast('Tohle si odemkneš za vločky v Truhle s ozdobami.'); sfx.hint(); };

function optsSelect() {
  const o = E.sel;
  if (!o) return [hintP('Ťukni na ozdobu, řetěz nebo text a posuň je prstem. Fialovým kolečkem v rohu je zvětšíš a otočíš, dvěma prsty to jde taky.')];
  const act = (name, label, fn, cls = '') => h('button', { class: 'act ' + cls, data: { act: name }, onclick: fn }, ic(name), h('span', null, label));
  const tint = o.t === 'o' && ORN[o.k] && ORN[o.k].tint;
  return [tint && row('colors', COLORS.map(c => swatch(c.hex, c.id === o.c, () => { o.c = c.id; E.opts.color = c.id; commit(); build(); }, c.name))),
    row('acts',
    act('front', 'Dopředu', () => reorder(o, 1)),
    act('behind', 'Dozadu', () => reorder(o, -1)),
    act('copy', 'Kopie', () => duplicate(o)),
    o.t === 't' && act('pencil', 'Upravit', () => editText(o)),
    act('trash', 'Smazat', () => removeObj(o), 'danger'))];
}

function optsOrn() {
  const defs = ORN_LIST.filter(d => d.cat === E.opts.cat);
  const tint = defs.some(d => d.tint);
  const setColor = id => { E.opts.color = id; build(); };
  return [
    row('cats', CATS.map(c => chip(c.name, c.id === E.opts.cat, () => { E.opts.cat = c.id; build(); }, { cat: c.id }))),
    tint && row('colors', COLORS.map(c => swatch(c.hex, c.id === E.opts.color, () => setColor(c.id), c.name))),
    row('items', defs.map(d => owned(d.id) ? trayItem(d)
      : h('button', { class: 'item locked', 'aria-label': d.name + ' (zamčeno)', onclick: lockedMsg }, ornPreview(d, E.opts.color, 50), h('span', { class: 'lock', html: icon('lock') })))),
  ];
}

function optsPick(list, cur, prefix, set, makePreview, hint) {
  return [
    row('items', list.map(g => {
      const ok = !g.cost || owned(prefix + g.id);
      return h('button', {
        class: 'item wide' + (g.id === cur ? ' on' : '') + (ok ? '' : ' locked'), data: { pick: g.id },
        'aria-label': g.name, onclick: () => { if (!ok) { lockedMsg(); return; } sfx.tap(); set(g.id); build(); },
      }, makePreview(g.id, 54), h('span', { class: 'cap' }, g.name), !ok && h('span', { class: 'lock', html: icon('lock') }));
    })),
    hintP(hint),
  ];
}

function optsText() {
  const set = (key, field, val) => {
    E.opts[key] = val;
    const o = E.sel;
    if (o && o.t === 't') { o[field] = val; commit(); }
    build();
  };
  return [
    row('stickers',
      h('button', { class: 'chip strong', id: 'btn-add-text', onclick: () => newText(null) }, ic('plus'), 'Napsat text'),
      E.sel && E.sel.t === 't' && h('button', { class: 'chip strong', id: 'btn-edit-text', onclick: () => editText(E.sel) }, ic('pencil'), 'Upravit'),
      STICKERS.map(s => h('button', {
        class: 'chip sticker', onclick: () => addText(s.txt, { x: 500, y: 90 + Math.random() * 60 }, { f: s.f, c: s.c, st: s.st, arc: 0 }),
      }, s.txt))),
    row('fonts',
      FONTS.map((f, i) => h('button', {
        class: 'chip font' + (i === E.opts.font ? ' on' : ''), data: { font: i }, style: `font-family:${f.css.replace(/"/g, "'")};font-weight:${f.weight};font-style:${f.style || 'normal'}`,
        onclick: () => set('font', 'f', i),
      }, f.name)),
      h('span', { class: 'sep' }),
      ['Obyčejný', 'Obrys', 'Stín'].map((n, i) => chip(n, i === E.opts.textStyle, () => set('textStyle', 'st', i), { style: i })),
      h('span', { class: 'sep' }),
      [['Rovně', 0], ['Oblouk nahoru', 1], ['Oblouk dolů', -1]].map(([n, v]) => chip(n, v === E.opts.textArc, () => set('textArc', 'arc', v), { arc: v }))),
    row('colors', TEXT_COLORS.map(c => swatch(c, c === E.opts.textColor, () => set('textColor', 'c', c), 'barva textu'))),
  ];
}

function build() {
  if (!optsEl) return;
  let kids;
  switch (E.tool) {
    case 'select': kids = optsSelect(); break;
    case 'orn': kids = optsOrn(); break;
    case 'gar': kids = optsPick(GARLANDS, E.opts.gar, 'gar:', v => { E.opts.gar = v; }, garlandPreview, 'Vyber řetěz a táhni prstem přes stromek.'); break;
    case 'lit': kids = optsPick(PALETTES, E.opts.pal, 'pal:', v => { E.opts.pal = v; }, lightsPreview, 'Táhni prstem = řetěz světýlek. Ťukni = jedno světýlko.'); break;
    case 'brush': kids = [
      row('colors', PAINT_COLORS.map(c => swatch(c, c === E.opts.brushColor, () => { E.opts.brushColor = c; build(); }, 'barva štětce'))),
      sizeRow(BRUSH_SIZES, E.opts.brushSize, v => { E.opts.brushSize = v; }, ['tenký', 'střední', 'silný', 'obří']),
    ]; break;
    case 'snow': kids = [
      sizeRow(SNOW_SIZES, E.opts.snowSize, v => { E.opts.snowSize = v; }, ['jemný sníh', 'střední sníh', 'sněhová vánice']),
      hintP('Táhni prstem a nasněž, kam chceš.'),
    ]; break;
    case 'eraser': kids = [
      sizeRow(ERASER_SIZES, E.opts.eraserSize, v => { E.opts.eraserSize = v; }, ['malá guma', 'střední guma', 'velká guma']),
      hintP('Guma maže kresbu a sníh. Když ťukneš na ozdobu, smaže i tu.'),
    ]; break;
    default: kids = optsText();
  }
  optsEl.replaceChildren(...kids.filter(Boolean));
  optsEl.dataset.tool = E.tool;
}

export function setTool(id) {
  E.tool = id;
  if (!SELECT_TOOLS.has(id)) E.sel = null;
  toolsEl.querySelectorAll('.tool').forEach(b => b.classList.toggle('on', b.dataset.tool === id));
  build();
}

export function refreshOptions() { build(); }

/* ───────────── lifecycle ───────────── */

export function initEditor(h0) {
  hooks = h0 || {};
  cv = document.getElementById('cv');
  ctx = cv.getContext('2d');
  stage = document.getElementById('stage');
  optsEl = document.getElementById('options');
  toolsEl = document.getElementById('tools');
  toolsEl.replaceChildren(...TOOLS.map(t => h('button', {
    class: 'tool', data: { tool: t.id }, 'aria-label': t.name, onclick: () => { sfx.tap(); setTool(t.id); },
  }, ic(t.icon), h('span', null, t.name))));
  cv.addEventListener('pointerdown', onDown);
  cv.addEventListener('pointermove', onMove);
  cv.addEventListener('pointerup', onUp);
  cv.addEventListener('pointercancel', onUp);
  cv.addEventListener('wheel', onWheel, { passive: false });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('keydown', onKey);
  new ResizeObserver(resize).observe(stage);
  window.addEventListener('resize', resize);
  requestAnimationFrame(frame);
}

export function openEditor({ mode, level = null, scene }) {
  Object.assign(E, { mode, level, scene, sel: null, act: null, undo: [], redo: [], active: true });
  E.ptrs.clear();
  E.last = JSON.stringify(scene);
  E.opts.brushColor = TREES[scene.tree] && TREES[scene.tree].own ? '#2f9e63' : E.opts.brushColor;
  layerKey = '';
  setTool(TREES[scene.tree] && TREES[scene.tree].own && !scene.paint.length ? 'brush' : 'orn');
  resize();
  changed();
}

export function closeEditor() { E.active = false; E.act = null; E.ptrs.clear(); }

// Used after the tree changes to "draw my own": start with a big green brush
export function useOwnTreeBrush() {
  E.opts.brushColor = '#2f9e63'; E.opts.brushSize = 30;
  setTool('brush');
}
