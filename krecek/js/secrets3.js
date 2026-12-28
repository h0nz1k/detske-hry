// Secret levels T3–T12.
//  • The finder: in the ordinary levels of a world it watches the thing the riddle names
//    (the wall clock, the rubber duck, Bobík…), answers every tap and unlocks the secret level.
//  • The modes: what each secret level changes (one rule each); they plug into the game through
//    the same hooks as the worlds of worlds3.js (see wrapSecret).
// Every hamster here is drawn by the shared functions of hamster.js, only moved, scaled, rotated
// or turned into a silhouette.
import { HUD_H } from './game.js';   // (a cycle: only read while a level runs)
import { SECRET_LEVELS } from './levels.js';
import { FONT, drawHint, homeBounds } from './render.js';
import { settle } from './material.js';
import { pegboard } from './rooms.js';
import { bubbleBox, drawBubble } from './scene.js';
import { drawDarkness } from './worlds.js';
import { drawDog } from './worlds2.js';
import { addSfx, playSqueek } from './audio.js';
import { drawCatchGlow } from './hamster.js';
import { LINES, MOMENTS, pick } from './texts.js';
import { ALBUM_LOOK3, World3 } from './worlds3.js';
import { FIND_TEXT, LINES_S, MOMENTS_S, SX_TEXT } from './texts-secrets.js';

Object.assign(LINES, LINES_S);
Object.assign(MOMENTS, MOMENTS_S);

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const ease = (k) => k * k * (3 - 2 * k);
const lerp = (a, b, k) => a + (b - a) * k;

// ───── Drawing helpers (the same outline and shading habits as rooms.js / worlds3.js) ─────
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
function box(c, x, y, w, h, r, fill, stroke, lw) { rr(c, x, y, w, h, r); paint(c, fill, stroke, lw); }
function disc(c, x, y, r, fill, stroke, lw) { c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU); paint(c, fill, stroke, lw); }
function oval(c, x, y, rx, ry, fill, stroke, lw, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); paint(c, fill, stroke, lw); }
function line(c, x1, y1, x2, y2, stroke, lw) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
function vgrad(c, y0, y1, c0, c1) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, c0); g.addColorStop(1, c1); return g; }
function starPath(c, x, y, r, inner = 0.48) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * inner : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath();
}
// A sickle moon: the disc (x, y, r) with a bite of radius r2 taken out at (ox, oy) from its middle
function crescent(c, x, y, r, ox, oy, r2) {
  const d = Math.hypot(ox, oy), f = Math.atan2(oy, ox), a = (d * d + r * r - r2 * r2) / (2 * d);
  const al = Math.acos(clamp(a / r, -1, 1)), be = Math.acos(clamp((a - d) / r2, -1, 1));
  c.beginPath(); c.arc(x, y, r, f + al, f - al + TAU); c.arc(x + ox, y + oy, r2, f - be + TAU, f + be, true); c.closePath();
}
function glow(c, x, y, r, rgb, a) {
  const g = c.createRadialGradient(x, y, r * 0.1, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}

// A picture that stays the same from frame to frame (a sheet, a sky, a planet): drawn once into a
// spare canvas of its own and stamped from there. It is drawn anew when `key` changes (another
// screen size). (x, y, w, h): the part of the screen it covers, `res`: its pixels per screen pixel.
// While a level loads (warmStills), a large still is painted a band of rows at a time, one band
// per loading frame; only the finished picture is kept under its key.
let stillSteps = false, stillMore = false, stillSince = 0;
export function warmStills(on) {
  const more = stillMore;
  stillSteps = on; stillMore = false; stillSince = performance.now();
  return more;
}
function still(ctx, own, name, key, res, x, y, w, h, draw) {
  let s = own[name];
  if (!s || s.key !== key) {
    const part = s && s.part && s.part.key === key ? s.part : null;
    const cv = s ? s.cv : document.createElement('canvas');
    const cw = Math.max(1, Math.ceil(w * res)), ch = Math.max(1, Math.ceil(h * res));
    const bands = part ? part.bands : stillSteps && cw * ch > 2.5e5 ? Math.min(8, Math.ceil(cw * ch / 2.5e5)) : 1;
    const from = part ? part.band : 0;
    // (a loading frame that has already painted enough leaves the rest for the next one)
    const to = !stillSteps ? bands : performance.now() - stillSince > 16 ? from : from + 1;
    if (from === 0 && to > 0) { cv.width = cw; cv.height = ch; }
    const c = cv.getContext('2d');
    for (let i = from; i < to; i++) {
      c.save();
      if (bands > 1) {
        c.beginPath(); c.rect(0, Math.round(ch * i / bands), cw, Math.round(ch * (i + 1) / bands) - Math.round(ch * i / bands)); c.clip();
      }
      c.setTransform(res, 0, 0, res, -x * res, -y * res);
      draw(c);
      c.restore();
      // (each band is rasterized in its own loading frame, not all of them at the first stamp)
      if (bands > 1) settle(cv);
    }
    s = Object.assign(part ? s : { cv }, { key, x, y, w: cv.width / res, h: cv.height / res, part: null });
    if (to < bands) { s.key = null; s.part = { key, band: to, bands }; stillMore = true; }
    own[name] = s;
  }
  if (ctx && !s.part) ctx.drawImage(s.cv, s.x, s.y, s.w, s.h);
  return s;
}

// Faint pixels away: inside (x, y, w, h) (device pixels) of a spare canvas every pixel keeps its
// colour, its opacity goes to the 5th power: what is solid stays, a soft shade of 0.4 drops to 0.01.
// (A hamster's picture brings its own soft contact shade under the feet; where that shade does not
// belong, it is cut away like this.)
let faintCv = null;
function cutFaint(cv, x, y, w, h) {
  w = Math.ceil(w); h = Math.ceil(h);
  if (w <= 0 || h <= 0) return;
  if (!faintCv) faintCv = document.createElement('canvas');
  if (faintCv.width < w || faintCv.height < h) { faintCv.width = Math.max(faintCv.width, w); faintCv.height = Math.max(faintCv.height, h); }
  const fc = faintCv.getContext('2d'), oc = cv.getContext('2d');
  fc.setTransform(1, 0, 0, 1, 0, 0); fc.globalCompositeOperation = 'copy';
  fc.drawImage(cv, x, y, w, h, 0, 0, w, h);                                       // a
  oc.save(); oc.setTransform(1, 0, 0, 1, 0, 0); oc.beginPath(); oc.rect(x, y, w, h); oc.clip();
  oc.globalCompositeOperation = 'destination-in'; oc.drawImage(faintCv, 0, 0, w, h, x, y, w, h);   // a²
  fc.globalCompositeOperation = 'destination-in'; fc.drawImage(cv, x, y, w, h, 0, 0, w, h);       // a³
  oc.drawImage(faintCv, 0, 0, w, h, x, y, w, h);                                                  // a⁵
  oc.restore();
}

// A still that is a frame round the screen with a clear middle (the glass of the snow globe): only
// what lies left and right of the clear middle is stamped, band by band, so the clear part costs nothing.
function stampFrame(ctx, s, res) {
  const cv = s.cv, w = cv.width, h = cv.height;
  const step = Math.max(8, Math.round(16 * res)), mid = w >> 1;
  const from = s.scannedTo || 0;
  // Read each finished group of rows during loading. This also rasterizes
  // the glass a band at a time instead of flushing it all on the last pass.
  const paintedTo = s.part ? Math.round(h * s.part.band / s.part.bands) : h;
  const to = s.part ? Math.floor(paintedTo / step) * step : h;
  if (to > from) {
    const d = cv.getContext('2d').getImageData(0, from, w, to - from).data;
    s.bands ??= [];
    for (let y0 = from; y0 < to; y0 += step) {
      const y1 = Math.min(to, y0 + step);
      let xl = 0, xr = w;   // the clear run through the middle that all rows of the band share
      for (let y = y0; y < y1 && xr > xl; y++) {
        const row = (y - from) * w * 4 + 3;
        let a = mid, b = mid;
        if (d[row + mid * 4]) { xr = xl; break; }
        while (a > 0 && !d[row + (a - 1) * 4]) a--;
        while (b < w - 1 && !d[row + (b + 1) * 4]) b++;
        xl = Math.max(xl, a); xr = Math.min(xr, b + 1);
      }
      const band = xr - xl > step ? [y0, y1 - y0, xl, xr] : [y0, y1 - y0, w, w], last = s.bands[s.bands.length - 1];
      // (bands with nearly the same clear middle go as one: every stamp costs a little by itself)
      if (last && Math.abs(last[2] - band[2]) + Math.abs(last[3] - band[3]) <= step) { last[1] += band[1]; last[2] = Math.max(last[2], band[2]); last[3] = Math.min(last[3], band[3]); }
      else s.bands.push(band);
    }
    s.scannedTo = to;
  }
  if (s.part) return;
  const put = (sx, sy, sw, sh) => { if (sw > 0) ctx.drawImage(cv, sx, sy, sw, sh, s.x + sx / res, s.y + sy / res, sw / res, sh / res); };
  for (const [y, bh, xl, xr] of s.bands) { put(0, y, xl, bh); put(xr, y, w - xr, bh); }
}

// ═════════════════════════ The finder ═════════════════════════

// The wall of a room in its design units, exactly as rooms.js lays it out (setLayout):
// x from the left edge, y up from the floor line (negative), d = pixels per unit.
function wallLayout(g) {
  const wallH = Math.max(24, g.floorY - HUD_H);
  const d = Math.min(wallH / 120, (g.W * 0.5) / 135, g.u * 1.6);
  return { d, W: g.W / d, T: -wallH / d, avail: (g.W > 700 ? 0.6 : 0.52) * g.W / d };
}

// The riddle things on the walls, redrawn from the scenery (same shapes, same colours) so that a
// tapped one can jump out of the cached background. Each part: centre and radius in wall units.
const WALL_THINGS = {
  // the kitchen clock: part of the scenery on wide walls, hung by the finder where the wall is short
  kuchyn(g, L) {
    let cx = 236, cy = Math.min(-84, L.T * 0.70), own = false;
    if (L.avail < 270) {
      own = true;
      const hb = homeBounds(g.home), gap = hb.x / L.d - 136;
      if (gap >= 40) cx = 136 + gap / 2;                                        // between the counter and the home
      else { cx = (hb.x + hb.w / 2) / L.d; cy = L.T + 22 + 6 * g.u / L.d; }   // above the home
    }
    return { own, parts: [{ key: 'clock', cx, cy, r: 14.5, round: true, draw(c) {
      disc(c, cx, cy, 13, '#FFFDF8', '#F49A8C', 3);
      c.fillStyle = '#C9B8A8'; c.beginPath();
      for (let i = 0; i < 12; i += 3) { const q = i * TAU / 12; c.moveTo(cx + Math.cos(q) * 9.5 + 1, cy + Math.sin(q) * 9.5); c.arc(cx + Math.cos(q) * 9.5, cy + Math.sin(q) * 9.5, 1, 0, TAU); }
      c.fill();
    }, extra(c, k) {
      // the hands show up while it is being tickled
      c.lineCap = 'round';
      line(c, cx, cy, cx + Math.sin(k * 9) * 8, cy - Math.cos(k * 9) * 8, '#B0705F', 1.6);
      line(c, cx, cy, cx + Math.sin(k * 2) * 5.5, cy - Math.cos(k * 2) * 5.5, '#B0705F', 2);
      disc(c, cx, cy, 1.4, '#B0705F');
    } }] };
  },
  koupelna() {
    const dx = 86, dy = -76;
    return { parts: [{ key: 'duck', cx: dx - 2, cy: dy - 4, r: 17, draw(c) {
      c.lineJoin = 'round';
      c.beginPath(); c.moveTo(dx + 9, dy - 2); c.lineTo(dx + 14.5, dy - 6); c.lineTo(dx + 11, dy + 2); c.closePath(); paint(c, '#FFD23F', '#E0A62A', 0.9);
      oval(c, dx, dy, 11, 7.5, '#FFD93F', '#E0A62A'); disc(c, dx - 8, dy - 9, 6.6, '#FFD93F', '#E0A62A');
      oval(c, dx + 2, dy + 0.5, 5, 3.2, '#FFE680');
      c.beginPath(); c.moveTo(dx - 13.5, dy - 10); c.lineTo(dx - 19.5, dy - 8); c.lineTo(dx - 13.5, dy - 6); c.closePath(); paint(c, '#F78F3F', '#D9702A', 0.8);
      disc(c, dx - 9.5, dy - 10.5, 1.1, '#3F4A5A');
    } }] };
  },
  zahrada() {
    return { parts: [{ key: 'bird', cx: 115, cy: -105, r: 11, draw(c) {
      c.lineJoin = 'round';
      c.beginPath(); c.moveTo(121, -106); c.lineTo(127, -109); c.lineTo(121.5, -103); c.closePath(); paint(c, '#6FB6E8');
      oval(c, 116, -104, 6, 4.8, '#8CCBF2', '#5C9FD0', 0.9); disc(c, 111.5, -108, 3.6, '#8CCBF2', '#5C9FD0', 0.9);
      c.beginPath(); c.moveTo(108.3, -108.6); c.lineTo(105.3, -107.4); c.lineTo(108.5, -106.6); c.closePath(); paint(c, '#F7B03F');
      disc(c, 110.6, -108.8, 0.75, '#3F4A5A'); oval(c, 116.5, -103, 3, 2.2, '#FFFFFF');
    } }] };
  },
  vanoce() {
    return { parts: [{ key: 'star', cx: 48, cy: -102, r: 10, round: true, draw(c) {
      starPath(c, 48, -102, 8.5); c.lineJoin = 'round'; paint(c, '#FFD93F', '#E0A62A', 1);
    } }] };
  },
  puda(g, L) {
    const wr = Math.min(31, -L.T * 0.27), wx = 112, wy = L.T + 20 + wr, mx = wx + wr * 0.28, my = wy - wr * 0.2;
    return { parts: [{ key: 'moon', cx: mx, cy: my, r: wr * 0.4, round: true, bright: true, draw(c) {
      disc(c, mx, my, wr * 0.36, '#FFF2B8');
      disc(c, wx + wr * 0.16, wy - wr * 0.3, wr * 0.07, 'rgba(226,200,130,0.55)'); disc(c, wx + wr * 0.38, wy - wr * 0.08, wr * 0.05, 'rgba(226,200,130,0.55)');
    } }] };
  },
  // the pegboard: hammer, saw, wrench (to be tapped in this order); the numbers are the scenery's own
  dilna(g, L) {
    const { bx, by, bh, sx, wx, wrench, cut } = pegboard(L);
    const parts = [
      { key: 'hammer', cx: bx + 20, cy: by + bh * 0.5, r: 13, x0: -1e3, x1: cut[0], draw(c) {
        c.lineCap = 'round';
        line(c, bx + 20, by + 22, bx + 20, by + bh - 12, '#C98A4E', 4); box(c, bx + 9, by + 12, 22, 10, 2.5, '#9AA6B8', '#6E7B90');
      } },
      { key: 'saw', cx: sx + 64, cy: by + 27, r: 16, x0: cut[0], x1: cut[1], draw(c) {
        c.beginPath(); c.moveTo(sx + 42, by + 18); c.lineTo(sx + 92, by + 26); c.lineTo(sx + 92, by + 32); c.lineTo(sx + 42, by + 36); c.closePath(); paint(c, '#DCE3EC', '#8A96A8');
        c.beginPath(); for (let x = sx + 46; x < sx + 92; x += 5) { c.moveTo(x, by + 35.6 - (x - sx - 42) * 0.076); c.lineTo(x + 2.5, by + 39 - (x - sx - 42) * 0.076); c.lineTo(x + 5, by + 35.2 - (x - sx - 42) * 0.076); } paint(c, null, '#8A96A8', 0.9);
        box(c, sx + 32, by + 14, 14, 26, 5, '#E8743B', '#B5521F'); box(c, sx + 36, by + 20, 6, 13, 3, '#E7CFA2', '#B5521F', 0.9);
      } },
    ];
    if (wrench) parts.push({ key: 'wrench', cx: wx + 104, cy: by + bh * 0.5, r: 13, x0: cut[1], x1: 1e3, draw(c) {
      c.lineCap = 'round';
      line(c, wx + 104, by + 20, wx + 104, by + bh - 14, '#9AA6B8', 4.2); disc(c, wx + 104, by + 17, 6, '#9AA6B8', '#6E7B90'); disc(c, wx + 104, by + 14.5, 2.6, '#E7CFA2');
    } });
    // (the whole board is the tap area, split into three columns)
    return { board: { y0: by - 6, y1: by + bh + 6 }, parts };
  },
  vesmir(g, L) {
    const px = 64, py = L.T * 0.54, pr = 19;
    return { parts: [{ key: 'planet', cx: px, cy: py, r: 24, draw(c) {
      c.save(); c.translate(px, py); c.rotate(-0.26);
      c.strokeStyle = '#FFD97A'; c.lineWidth = 5;
      c.beginPath(); c.ellipse(0, 0, pr * 1.9, pr * 0.44, 0, Math.PI, TAU); c.stroke();
      disc(c, 0, 0, pr, '#E9B5D8', '#B87EA8', 1.4);
      c.save(); c.beginPath(); c.arc(0, 0, pr, 0, TAU); c.clip();
      c.fillStyle = 'rgba(255,235,205,0.45)'; c.fillRect(-pr, -pr * 0.35, pr * 2, pr * 0.24);
      c.fillStyle = 'rgba(184,126,168,0.35)'; c.fillRect(-pr, pr * 0.16, pr * 2, pr * 0.22);
      c.restore();
      c.strokeStyle = '#FFE499'; c.lineWidth = 5;
      c.beginPath(); c.ellipse(0, 0, pr * 1.9, pr * 0.44, 0, 0, Math.PI); c.stroke();
      c.restore();
    } }] };
  },
};
const FIND_SFX = { clock: 'sxTick', duck: 'sxQuack', bird: 'sxTweet', star: 'sxChime', moon: 'sxChime', planet: 'ufo', hammer: 'sxClang', saw: 'sxSaw', wrench: 'sxClang' };

// Which secret a room hides: `seq` = things to tap in this order, `taps` = how many taps,
// `count` = something to do that many times within one level (watched, not tapped)
const FIND = {
  kuchyn:   { id: 's3', taps: 3 },
  koupelna: { id: 's4', taps: 3 },
  zahrada:  { id: 's5', taps: 3 },
  vanoce:   { id: 's6', taps: 3 },
  puda:     { id: 's7', taps: 3 },
  dilna:    { id: 's8', seq: ['hammer', 'saw', 'wrench'] },
  obyvak:   { id: 's9', count: 5, watch: 'bobik' },
  vesmir:   { id: 's10', taps: 3 },
  kostky:   { id: 's11', count: 3, watch: 'kychal' },
};

// Only in the ordinary levels of the world (never in a simulation, never in a secret level),
// and only once the secret level it leads to exists.
export function createFinder(g) {
  const spec = FIND[g.level.room.id];
  if (g.sim || !spec || typeof g.levelNum !== 'number') return null;
  const def = SECRET_LEVELS.find(s => s.id === spec.id);
  return def ? new Finder(g, spec, def) : null;
}

class Finder {
  constructor(g, spec, def) {
    this.g = g; this.spec = spec; this.def = def;
    this.taps = 0; this.seqAt = 0; this.n = 0; this.again = 0;
    this.pops = []; this.popped = 0; this.bub = null;
    this.wall = WALL_THINGS[g.level.room.id] || null;
    if (spec.watch === 'bobik') {
      // a stroke = a plain tap on Bobík (a drag is a walk); the game's own reaction stays as it is
      const drop = g._dropDog.bind(g);
      g._dropDog = () => { const dh = g.dogHold; drop(); if (dh && !dh.moved && g.dog) this._counted(g.dog.x, g.dog.y - g.dog.r * 2.2); };
    }
  }

  get known() { return (this.g.progress.secrets || []).includes(this.def.id); }

  // where the things are right now, in screen pixels (the same numbers the drawing uses)
  things() {
    if (!this.wall) return null;
    const g = this.g, L = wallLayout(g), th = this.wall(g, L);
    for (const p of th.parts) {
      p.x = p.cx * L.d; p.y = g.floorY + p.cy * L.d;
      p.R = Math.max(26, p.r * L.d + 8 * g.u);   // a tap area of 52 px at least
    }
    th.L = L;
    return th;
  }

  // The pegboard is one tap area split into a column per tool (the tools hang too close together
  // for a circle each): where every column lies on the screen.
  _columns(th) {
    const g = this.g, d = th.L.d, pad = Math.max(0, (52 - (th.board.y1 - th.board.y0) * d) / 2);
    const first = th.parts[0], last = th.parts[th.parts.length - 1];
    // (the first column is 50 px at least: it starts at the screen edge where the hammer hangs close to it)
    const left = Math.max(0, Math.min(first.x - Math.max(30, 24 * d), first.x1 * d - 50)), right = Math.min(g.W, last.x + Math.max(46, 30 * d));
    const y0 = g.floorY + th.board.y0 * d - pad, y1 = g.floorY + th.board.y1 * d + pad;
    return th.parts.map(p => ({ p, x0: Math.max(left, p.x0 * d), x1: Math.min(right, p.x1 * d), y0, y1 }));
  }
  _hit(x, y) {
    const th = this.things();
    if (!th) return null;
    if (th.board) {
      const c = this._columns(th).find(q => x >= q.x0 && x < q.x1 && y >= q.y0 && y <= q.y1);
      return c ? c.p : null;
    }
    let best = null, bd = 1e9;
    for (const p of th.parts) { const dd = Math.hypot(x - p.x, y - p.y); if (dd < p.R && dd < bd) { bd = dd; best = p; } }
    return best;
  }

  // A tap that no hamster and no creature wanted. Returns true when it belonged to the riddle thing.
  tap(x, y) {
    const p = this._hit(x, y);
    if (!p) return false;
    const g = this.g, spec = this.spec, T = FIND_TEXT[p.key] || {};
    g.sfx(FIND_SFX[p.key] || 'tap');
    let big = false, text = null;
    if (spec.seq) {
      const want = spec.seq[this.seqAt];
      if (p.key === want) {
        this.seqAt++;
        if (this.seqAt === spec.seq.length) { this.seqAt = 0; big = true; if (!this._unlock(p)) text = pick(T.again); }
        else text = this.known ? pick(T.again) : T.ok;
      } else if (this.known) text = pick(T.again);
      else {
        // out of order: nothing is lost, it simply starts again from the hammer
        this.seqAt = p.key === spec.seq[0] ? 1 : 0;
        text = this.seqAt ? T.ok : pick(FIND_TEXT.wrong);
        if (!this.seqAt) g.sfx('no');
      }
    } else if (this.known) {
      this.taps++;
      text = T.again[this.again++ % T.again.length];
      big = this.taps % 3 === 0;
    } else {
      this.taps++;
      if (this.taps >= spec.taps) { big = true; this._unlock(p); }
      else text = this.taps === 1 ? T.one : T.two;
    }
    this.pops.push({ key: p.key, t: 0, T: big ? 1.1 : 0.55, big }); this.popped++;
    g.fx.sparkle(p.x, p.y, big ? 16 : 6, g.u, '#FFE27A');
    if (text) this.bub = { key: p.key, text, age: 0, dur: 1.9 + text.length * 0.05 };
    return true;
  }

  // Bobík stroked / Kýchal's sneeze stopped once more
  _counted(x, y) {
    const g = this.g, spec = this.spec;
    if (this.known) return;
    this.n++;
    if (this.n >= spec.count) { this._unlock({ x, y }); return; }
    // (at the top of the wall strip: never over a hamster or the home)
    const u = g.u, T = FIND_TEXT[spec.watch];
    g.fx.text(g.W / 2, HUD_H + 30 * u, T(this.n, spec.count), { col: '#7A4FC0', size: 18 * u, life: 1.9, icon: 'star', rise: 0 });
    if (this.n === 2) this._soon = 2.0;
  }

  _unlock(p) {
    const g = this.g, pr = g.progress, id = this.def.id;
    if (!pr.secrets) pr.secrets = [];
    if (pr.secrets.includes(id)) return false;
    pr.secrets.push(id);
    if (g.callbacks.onSecret) g.callbacks.onSecret(id);
    // the ribbon goes up on the wall strip, where banners never cover a hamster
    g.banner = FIND_TEXT.unlocked; g.bannerT = 0;
    g.sfx('secret');
    g.fx.confetti(p.x, p.y, 40, g.u); g.fx.ring(p.x, p.y, g.u, '#FFE27A');
    this.bub = null;
    this.unlockedAt = g.time;
    return true;
  }

  update(dt) {
    const g = this.g;
    for (const p of this.pops) p.t += dt;
    this.pops = this.pops.filter(p => p.t < p.T);
    if (this.bub && (this.bub.age += dt) > this.bub.dur) this.bub = null;
    if (this._soon > 0 && (this._soon -= dt) <= 0 && !this.known) {
      const u = g.u, soon = FIND_TEXT[this.spec.watch + 'Soon'];
      g.fx.text(g.W / 2, HUD_H + 30 * u, soon, { col: '#7A4FC0', size: 17 * u, life: 2.2, rise: 0 });
    }
    if (this.spec.watch === 'kychal') {
      // a sneeze that was coming and did not come (warn → idle) was stopped by a tap
      const jacks = g.structures.filter(s => s.type === 'jack');
      const was = this._jk || [];
      jacks.forEach((j, i) => { if (was[i] === 'warn' && j.state === 'idle') this._counted(j.px, j.py - j.s * 2.2); });
      this._jk = jacks.map(j => j.state);
    }
  }

  // under everything: the clock the finder hangs up itself where the scenery has none
  drawBack(ctx) {
    const th = this.things();
    if (!th || !th.own) return;
    const g = this.g, d = th.L.d;
    ctx.save(); ctx.translate(0, g.floorY); ctx.scale(d, d);
    for (const p of th.parts) if (!this.pops.some(q => q.key === p.key)) p.draw(ctx);
    ctx.restore();
  }

  // over everything: the tapped thing jumps out, glows and says its line
  draw(ctx, t) {
    if (!this.pops.length && !this.bub) return;
    const th = this.things();
    if (!th) return;
    const g = this.g, u = g.u, d = th.L.d;
    for (const pop of this.pops) {
      const p = th.parts.find(q => q.key === pop.key);
      if (!p) continue;
      const k = pop.t / pop.T, up = Math.sin(Math.PI * k);
      const s = 1 + (pop.big ? 0.55 : 0.3) * up;
      const rot = p.round && pop.big ? ease(k) * TAU : Math.sin(k * Math.PI * 5) * 0.16 * (1 - k);
      glow(ctx, p.x, p.y, p.R * (1.5 + up), '255,232,140', 0.75 * up);
      ctx.save(); ctx.translate(0, g.floorY); ctx.scale(d, d);
      ctx.translate(p.cx, p.cy); ctx.scale(s, s); ctx.rotate(rot); ctx.translate(-p.cx, -p.cy);
      p.draw(ctx);
      if (p.extra) p.extra(ctx, t);
      ctx.restore();
    }
    const b = this.bub, p = b && th.parts.find(q => q.key === b.key);
    if (p) {
      // above the thing where there is room under the HUD, below it otherwise
      const top = p.y - p.r * d - 4 * u, bot = p.y + p.r * d + 4 * u;
      const bb = bubbleBox(ctx, p.x, top, b.text, u, g.W, HUD_H);
      const above = top - bb.bh - bb.tail >= HUD_H + 4;
      const at = { x: bb.bx, y: above ? top - bb.bh - bb.tail : bot + bb.tail };
      drawBubble(ctx, p.x, above ? top : bot, b.text, u, Math.min(1, b.age * 6, (b.dur - b.age) * 4), g.W, HUD_H, 0, at);
    }
  }

  state() {
    const th = this.things();
    return {
      id: this.def.id, known: this.known, taps: this.taps, seqAt: this.seqAt, n: this.n, own: !!(th && th.own),
      parts: th ? th.parts.map(p => ({ key: p.key, x: p.x, y: p.y, R: p.R })) : [],
      columns: th && th.board ? this._columns(th).map(c => ({ key: c.p.key, x0: c.x0, x1: c.x1, y0: c.y0, y1: c.y1 })) : null,
      bubble: this.bub ? this.bub.text : null, pops: this.pops.length, popped: this.popped,
    };
  }
}

addSfx('sxTick', (ac, tone) => { tone({ f0: 1500, dur: 0.04, vol: 0.1, type: 'square' }); tone({ f0: 1100, dur: 0.05, vol: 0.1, type: 'square', at: 0.16 }); });
addSfx('sxQuack', (ac, tone) => { tone({ f0: 520, f1: 380, dur: 0.1, vol: 0.14, type: 'sawtooth' }); tone({ f0: 480, f1: 330, dur: 0.14, vol: 0.13, type: 'sawtooth', at: 0.13 }); });
addSfx('sxTweet', (ac, tone) => { tone({ f0: 2100, f1: 2900, dur: 0.07, vol: 0.09 }); tone({ f0: 2500, f1: 3300, dur: 0.07, vol: 0.09, at: 0.1 }); tone({ f0: 2900, f1: 2300, dur: 0.1, vol: 0.08, at: 0.2 }); });
addSfx('sxChime', (ac, tone) => { tone({ f0: 1318.5, dur: 0.3, vol: 0.1, type: 'triangle' }); tone({ f0: 1975.5, dur: 0.4, vol: 0.07, type: 'triangle', at: 0.07 }); });
addSfx('sxClang', (ac, tone, noise) => { tone({ f0: 880, f1: 820, dur: 0.16, vol: 0.1, type: 'square' }); noise({ dur: 0.05, vol: 0.14, freq: 3200 }); });
addSfx('sxSaw', (ac, tone, noise) => { noise({ dur: 0.12, vol: 0.12, freq: 1900 }); noise({ dur: 0.12, vol: 0.1, freq: 1500, at: 0.15 }); });

// ═════════════════════════ The secret levels ═════════════════════════

// A hamster the level looks after itself (on a duck, on the planet, in the parade…): the game
// leaves a 'carried' hamster alone, the mode moves it, draws it and lets the finger pick it up.
function take(h) {
  const g = h.g;
  if (g.vacuum && g.vacuum.rider === h) g.vacuum.rider = null;
  h.state = 'carried'; h.inHouse = h.inWheel = h.tunnelData = h.fly = h.food = h.burrow = null;
  h.lift = 0; h.rot = 0; h.vx = h.vy = 0; h.sx = h.sx || {};
  return h.sx;
}
// Drawn by the hamster's own draw() in the pose of another state ('wander' walks, 'riding' sits and grins…)
function drawAs(h, ctx, outfit, st, scale = 1) {
  const s0 = h.state;
  h.state = st;
  try { h.draw(ctx, outfit, scale); } finally { h.state = s0; }
}
// Picked up exactly as the game does it for a hamster on the floor
function pickUp(g, h, x, y, kind, playSqueek) {
  const hx = h.x, hy = h.y - h.lift;
  h.state = 'wander';
  g.grabbedHamster = h;
  h.grab(hx, hy);
  const tyOff = kind === 'touch' ? h.radius * 1.7 : h.radius * 0.2;
  g.hold = { ox: hx - x, oy: hy - y, ty: -tyOff, vx: 0, vy: 0, t0: g.time, x0: x, y0: y, moved: false };
  g.card = { h, t: 0, dur: 3.2 };
  g.banner = null;
  if (playSqueek) playSqueek();
  return 'drag';
}

const MODES = {};

// Joins a secret level's mode to the world's own controller (worlds 11+ keep theirs: the cubes
// need their colours, the stage its audience). Ordinary levels and s1, s2 pass through untouched.
export function wrapSecret(g, inner) {
  const cfg = g.level.sx;
  if (!cfg || !MODES[cfg.mode]) return inner;
  return new Secret3(g, inner, cfg);
}

class Secret3 {
  constructor(g, inner, cfg) {
    this.g = g; this.inner = inner; this.cfg = cfg;
    this._headRoom();
    this.mode = new MODES[cfg.mode](g, cfg, inner);
  }
  // Nobody stands right at the wall: even a hamster up on its hind legs keeps its ears clear of
  // the hint card and the banner on a low screen.
  _headRoom() { const g = this.g, a = g.area; a.minY = Math.max(a.minY, Math.min(g.floorY + g.hamR * 0.62, a.maxY - g.hamR)); }
  get darkMul() { return this.inner ? this.inner.darkMul : 1; }
  get beat() { return this.inner ? this.inner.beat : null; }
  get wave() { return this.inner ? this.inner.wave : null; }
  _both(name, ...a) {
    if (this.inner) this.inner[name](...a);
    if (this.mode[name]) this.mode[name](...a);
  }
  start() { this._both('start'); }
  relayout() { this._headRoom(); this._both('relayout'); }
  update(dt, frozen) { this._both('update', dt, frozen); }
  pointerDown(x, y, kind) {
    return (this.mode.pointerDown && this.mode.pointerDown(x, y, kind)) || (this.inner ? this.inner.pointerDown(x, y, kind) : false);
  }
  pointerMove(x, y) { this._both('pointerMove', x, y); }
  pointerUp(x, y) { this._both('pointerUp', x, y); }
  onGrab(h) { this._both('onGrab', h); }
  onArrive(h) { this._both('onArrive', h); }
  drawFloor(ctx, t) { this._both('drawFloor', ctx, t); }
  items(items, ctx, t, grabbed, outfit) { this._both('items', items, ctx, t, grabbed, outfit); }
  lightHoles(holes) { this._both('lightHoles', holes); }
  drawOver(ctx, t) { this._both('drawOver', ctx, t); }
  _modeKeepOut() { return this.mode.keepOut ? this.mode.keepOut() : []; }
  keepOut(skip = null) { return [...(this.inner ? this.inner.keepOut(skip) : []), ...this._modeKeepOut()]; }
  clearCrabZone(dt) { if (this.inner) this.inner.clearCrabZone(dt); }
  // Bubbles are placed like in worlds 11+, only clear of the things of the secret as well
  placeBubble(b, box, ax, ay, homeRects, avoid, minY, maxY) {
    if (this.inner) return this.inner.placeBubble(b, box, ax, ay, homeRects, [...avoid, ...this._modeKeepOut()], minY, maxY);
    return World3.prototype.placeBubble.call(this, b, box, ax, ay, homeRects, avoid, minY, maxY);
  }
  // A secret in worlds 1-10 lights its hamsters in the dark like those worlds do
  hamsterHole(holes, h, veil) {
    if (this.inner) this.inner.hamsterHole(holes, h, veil);
    else holes.push({ x: h.x, y: h.y - h.lift, rx: h.radius * 1.5, ry: h.radius * 1.32, k: veil, flat: 0.8 });
  }
  state() { return { ...(this.inner ? this.inner.state() : {}), sx: { mode: this.cfg.mode, ...(this.mode.state ? this.mode.state() : {}) } }; }
}

// ═════════════════════════ T3: Malinkatí křečci ═════════════════════════
// Everybody is tiny among giant kitchen things; a magnifying glass follows the finger.
// The hamsters keep their real size for the game (so a grab is as easy as ever) and are only
// drawn small, standing on the same feet.
const TINY = 0.44;

function bigBiscuit(c, x, y, r, u) {
  const ry = r * 0.6, th = 9 * u;
  oval(c, x + 3 * u, y + th + 4 * u, r * 1.04, ry * 1.04, 'rgba(90,60,30,0.18)');
  const edge = (cy) => {
    c.beginPath();
    for (let i = 0; i <= 48; i++) { const a = i * TAU / 48, q = 1 + 0.035 * Math.cos(a * 12); c.lineTo(x + Math.cos(a) * r * q, cy + Math.sin(a) * ry * q); }
    c.closePath();
  };
  c.lineJoin = 'round';
  edge(y + th); paint(c, '#C9944F', '#9A6A2E', 1.6 * u);
  edge(y); paint(c, vgrad(c, y - ry, y + ry, '#F2CB8A', '#E3B26A'), '#9A6A2E', 1.6 * u);
  c.beginPath(); c.ellipse(x, y, r * 0.8, ry * 0.8, 0, 0, TAU); paint(c, null, 'rgba(154,106,46,0.35)', 1.2 * u);
  for (let i = 0; i < 7; i++) { const a = i * TAU / 6, q = i === 6 ? 0 : 0.5; oval(c, x + Math.cos(a) * r * q, y + Math.sin(a) * ry * q, 3.2 * u, 2.2 * u, '#B98343'); }
  c.strokeStyle = 'rgba(255,246,220,0.75)'; c.lineWidth = 2.4 * u; c.lineCap = 'round';
  c.beginPath(); c.ellipse(x, y, r * 0.9, ry * 0.9, 0, Math.PI * 1.1, Math.PI * 1.45); c.stroke();
  // a few crumbs that fell off
  for (let i = 0; i < 5; i++) oval(c, x - r * 1.05 + rnd(i + 40) * r * 0.5, y + ry * 0.7 + rnd(i + 44) * 14 * u, (2 + rnd(i) * 2.4) * u, (1.4 + rnd(i + 3) * 1.4) * u, i % 2 ? '#E3B26A' : '#C9944F');
}
function bigSpoon(c, x0, y0, x1, y1, u) {
  const len = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0), bw = Math.min(46 * u, len * 0.2);
  c.save(); c.translate(x0, y0); c.rotate(a);
  c.lineJoin = 'round'; c.lineCap = 'round';
  // shadow, handle, bowl
  c.save(); c.translate(3 * u, 6 * u);
  c.fillStyle = 'rgba(90,60,30,0.16)'; rr(c, bw * 1.2, -6 * u, len - bw * 1.2, 12 * u, 6 * u); c.fill(); oval(c, bw * 0.75, 0, bw * 0.95, bw * 0.62, 'rgba(90,60,30,0.16)');
  c.restore();
  c.beginPath(); c.moveTo(bw * 1.3, -5 * u); c.lineTo(len - 12 * u, -9 * u); c.quadraticCurveTo(len, -9 * u, len, 0); c.quadraticCurveTo(len, 9 * u, len - 12 * u, 9 * u); c.lineTo(bw * 1.3, 5 * u); c.closePath();
  paint(c, vgrad(c, -9 * u, 9 * u, '#EEF2F6', '#BFC9D4'), '#8A96A8', 1.6 * u);
  disc(c, len - 13 * u, 0, 3 * u, '#DDE4EC', '#8A96A8', 1.2 * u);
  oval(c, bw * 0.75, 0, bw * 0.9, bw * 0.6, vgrad(c, -bw * 0.6, bw * 0.6, '#F4F7FA', '#C3CDD8'), '#8A96A8', 1.6 * u);
  oval(c, bw * 0.78, bw * 0.04, bw * 0.66, bw * 0.4, vgrad(c, -bw * 0.4, bw * 0.4, '#B4BFCB', '#E4EAF0'));
  c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2.2 * u;
  c.beginPath(); c.ellipse(bw * 0.75, 0, bw * 0.74, bw * 0.46, 0, Math.PI * 1.05, Math.PI * 1.5); c.stroke();
  line(c, bw * 1.7, -2.5 * u, len - 30 * u, -4.5 * u, 'rgba(255,255,255,0.85)', 1.8 * u);
  c.restore();
}
function bigCup(c, x, y, w, h, u, t) {
  const ink = '#6FA08C', mint = '#BFE5D0';
  c.lineJoin = 'round'; c.lineCap = 'round';
  // saucer
  oval(c, x, y + 2 * u, w * 0.74, w * 0.15, 'rgba(90,60,30,0.16)');
  oval(c, x, y - 3 * u, w * 0.7, w * 0.13, '#FFF8EC', ink, 1.6 * u);
  oval(c, x, y - 5 * u, w * 0.5, w * 0.08, '#EFE6D6');
  // handle
  c.beginPath(); c.ellipse(x + w * 0.5, y - h * 0.52, w * 0.2, h * 0.24, 0, -Math.PI * 0.55, Math.PI * 0.55);
  paint(c, null, ink, 13 * u); paint(c, null, mint, 9.5 * u);
  // body
  c.beginPath(); c.moveTo(x - w * 0.5, y - h); c.lineTo(x + w * 0.5, y - h);
  c.bezierCurveTo(x + w * 0.5, y - h * 0.3, x + w * 0.36, y - 6 * u, x + w * 0.24, y - 6 * u);
  c.lineTo(x - w * 0.24, y - 6 * u); c.bezierCurveTo(x - w * 0.36, y - 6 * u, x - w * 0.5, y - h * 0.3, x - w * 0.5, y - h); c.closePath();
  paint(c, vgrad(c, y - h, y, '#CFEEDD', '#A9D8C0'), ink, 1.8 * u);
  c.save(); c.clip();
  for (let i = 0; i < 9; i++) disc(c, x - w * 0.42 + (i % 3) * w * 0.33 + (i > 5 ? 0 : (i > 2 ? w * 0.16 : 0)), y - h * 0.78 + Math.floor(i / 3) * h * 0.27, 4.2 * u, 'rgba(255,255,255,0.8)');
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x - w * 0.42, y - h, w * 0.1, h);
  c.restore();
  // rim and the tea inside
  oval(c, x, y - h, w * 0.5, w * 0.1, '#FFF8EC', ink, 1.8 * u);
  oval(c, x, y - h + 1.5 * u, w * 0.42, w * 0.07, '#D9A066');
  // steam
  c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 3 * u;
  for (let i = 0; i < 2; i++) {
    const sx = x + (i ? 1 : -1) * w * 0.14, ph = t * 1.4 + i * 2;
    c.beginPath(); c.moveTo(sx, y - h - 6 * u);
    c.bezierCurveTo(sx + Math.sin(ph) * 8 * u, y - h - 16 * u, sx - Math.sin(ph) * 8 * u, y - h - 26 * u, sx + Math.sin(ph + 1) * 5 * u, y - h - 36 * u);
    c.stroke();
  }
}

MODES.tiny = class {
  constructor(g) {
    this.g = g;
    this.lens = { x: g.W * 0.4, y: (g.floorY + g.H) / 2, used: false };
    this.stats = { lensMoved: 0, seen: 0 };
    this._place();
  }

  // the cup stands (hamsters walk round it), the spoon and the biscuit lie flat on the floor
  _place() {
    const g = this.g, u = g.u, a = g.area, W = g.W, H = g.H, fh = H - g.floorY, wide = W > H;
    const cw = Math.min(104 * u, W * 0.27), ch = cw * 0.92;
    const cx = clamp(wide ? W * 0.16 : W * 0.24, cw * 0.74 + 8 * u, Math.max(cw * 0.74 + 8 * u, a.block.x0 - cw)), cy = g.floorY + Math.max(ch + 24 * u, fh * (wide ? 0.62 : 0.36));
    this.cup = { type: 'sxprop', x: cx, y: cy, w: cw, h: ch, sortY: cy, bbox: { x: cx - cw * 0.52, y: cy - ch, w: cw * 1.3, h: ch },
      draw: (ctx, game, t) => bigCup(ctx, cx, cy, cw, ch, u, t) };
    g.structures.push(this.cup);
    const br = Math.min(64 * u, W * 0.17, fh * 0.2);
    this.biscuit = wide ? { x: W * 0.52, y: H - br * 0.75 - 14 * u, r: br } : { x: W * 0.7, y: g.floorY + fh * 0.66, r: br };
    this.spoon = wide
      ? { x0: W * 0.3, y0: g.floorY + fh * 0.3, x1: W * 0.62, y1: g.floorY + fh * 0.2 }
      : { x0: W * 0.14, y0: H - 54 * u, x1: W * 0.62, y1: H - 120 * u };
    this.R = Math.min(88 * u, (H - HUD_H) * 0.3);
  }

  start() {
    const g = this.g, mode = this;
    for (const h of g.hamsters) {
      const draw = h.draw.bind(h), top = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(h), 'topY').get;
      const feet = () => ({ x: h.x, y: h.state === 'home' ? h.y + h.radius * 0.46 * 0.68 : h.y - h.lift + h.radius * 0.68 });
      h.draw = (ctx, outfit, scale = 1) => {
        if (h.state === 'grabbed' || mode.big) return draw(ctx, outfit, scale);
        const f = feet(), k = h.state === 'home' ? 0.62 : TINY;
        ctx.save(); ctx.translate(f.x, f.y); ctx.scale(k, k); ctx.translate(-f.x, -f.y);
        draw(ctx, outfit, scale);
        ctx.restore();
      };
      const glowFn = h.drawGlow.bind(h);
      h.drawGlow = (ctx) => {
        const f = feet();
        ctx.save(); ctx.translate(f.x, f.y); ctx.scale(TINY * 1.15, TINY * 1.15); ctx.translate(-f.x, -f.y);
        glowFn(ctx);
        ctx.restore();
      };
      // the speech bubble starts at the little head, not where the big one would be
      Object.defineProperty(h, 'topY', { get() { const y = top.call(h); if (h.state === 'grabbed') return y; const f = feet(); return f.y - (f.y - y) * TINY; } });
    }
    const h0 = g.hamsters[0];
    if (h0) { this.lens.x = h0.x; this.lens.y = h0.y; }
  }
  relayout() { this._place(); }

  update(dt) {
    const g = this.g, L = this.lens, p = g.pointer, gr = g.grabbedHamster;
    let tx = L.x, ty = L.y;
    if (gr) { tx = gr.x; ty = gr.y - gr.radius * 0.1; }
    else if (p.x > -900) {
      L.used = true;
      // on a touch screen the glass sits above the finger, so the finger never covers it
      tx = p.x; ty = p.y - (p.kind === 'touch' ? this.R * 0.95 : 0);
    } else if (!L.used) {
      // nobody has touched the screen yet: the glass shows the rule by following the first hamster
      const h = g.hamsters.find(q => q.state !== 'home') || null;
      if (h) { tx = h.x; ty = h.y + h.radius * 0.3; }
    }
    tx = clamp(tx, this.R * 0.5, g.W - this.R * 0.5); ty = clamp(ty, HUD_H + this.R * 0.6, g.H - this.R * (gr ? 0.4 : 0.8));
    const k = gr ? 1 : Math.min(1, dt * 12), d = Math.hypot(tx - L.x, ty - L.y);
    if (L.used && d > 1) this.stats.lensMoved += d * k;
    L.x += (tx - L.x) * k; L.y += (ty - L.y) * k;
    // now and then a tiny remark
    if (!g.sim && (this._chat = (this._chat ?? 4) - dt) <= 0) {
      this._chat = 6 + Math.random() * 5;
      const free = g.hamsters.filter(h => h.free);
      if (free.length) g.say(pick(free), 'tiny');
    }
  }
  onGrab(h) { if (Math.random() < 0.6) this.g.say(h, 'tinyGrab', true); }

  drawFloor(ctx) {
    const u = this.g.u, s = this.spoon, b = this.biscuit;
    bigSpoon(ctx, s.x0, s.y0, s.x1, s.y1, u);
    bigBiscuit(ctx, b.x, b.y, b.r, u);
  }

  // The magnifying glass: what is under it is shown as big as a hamster usually is
  drawOver(ctx, t) {
    const g = this.g, u = g.u, L = this.lens, R = this.R, M = 1 / TINY, dpr = g.dpr;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // handle (behind the rim)
    const ha = Math.PI * 0.28, hx = Math.cos(ha), hy = Math.sin(ha);
    line(ctx, L.x + hx * R * 0.98, L.y + hy * R * 0.98, L.x + hx * R * 1.62, L.y + hy * R * 1.62, '#7A4A2A', 15 * u);
    line(ctx, L.x + hx * R * 0.98, L.y + hy * R * 0.98, L.x + hx * R * 1.62, L.y + hy * R * 1.62, '#C98A4E', 11 * u);
    line(ctx, L.x + hx * R * 1.08 - hy * 3 * u, L.y + hy * R * 1.08 + hx * 3 * u, L.x + hx * R * 1.5 - hy * 3 * u, L.y + hy * R * 1.5 + hx * 3 * u, 'rgba(255,236,200,0.55)', 2.4 * u);
    ctx.save();
    ctx.beginPath(); ctx.arc(L.x, L.y, R, 0, TAU); ctx.clip();
    // the picture under the glass, enlarged (the canvas copied onto itself)
    const sr = R / M;
    ctx.drawImage(ctx.canvas, (L.x - sr) * dpr, (L.y - sr) * dpr, sr * 2 * dpr, sr * 2 * dpr, L.x - R, L.y - R, R * 2, R * 2);
    // …and the hamsters in it once more, crisp, at their real size
    this.big = true; this.stats.seen = 0;
    for (const h of g.hamsters) {
      const st = h.state;
      if (h === g.grabbedHamster || st === 'home' || st === 'in_ball' || !h.isVisible()) continue;
      const fx = h.x, fy = h.y - h.lift + h.radius * 0.68;
      if (Math.hypot(fx - L.x, fy - h.radius * TINY * 0.6 - L.y) > sr + h.radius * TINY) continue;
      this.stats.seen++;
      ctx.save(); ctx.translate(L.x + (fx - L.x) * M - fx, L.y + (fy - L.y) * M - fy);
      h.draw(ctx, g.outfit);
      ctx.restore();
    }
    this.big = false;
    // glass: a cool tint and two streaks of light
    const gl = ctx.createRadialGradient(L.x - R * 0.3, L.y - R * 0.35, R * 0.1, L.x, L.y, R);
    gl.addColorStop(0, 'rgba(255,255,255,0.16)'); gl.addColorStop(0.7, 'rgba(190,230,250,0.05)'); gl.addColorStop(1, 'rgba(120,180,220,0.22)');
    ctx.fillStyle = gl; ctx.fillRect(L.x - R, L.y - R, R * 2, R * 2);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 4 * u;
    ctx.beginPath(); ctx.arc(L.x, L.y, R * 0.82, Math.PI * 1.08, Math.PI * 1.42); ctx.stroke();
    ctx.lineWidth = 2.4 * u; ctx.beginPath(); ctx.arc(L.x, L.y, R * 0.82, Math.PI * 1.47, Math.PI * 1.54); ctx.stroke();
    // rim
    ctx.beginPath(); ctx.arc(L.x, L.y, R, 0, TAU); paint(ctx, null, '#7A4A2A', 10 * u); paint(ctx, null, '#F2B63D', 6.5 * u);
    ctx.beginPath(); ctx.arc(L.x, L.y, R + 1.2 * u, Math.PI * 1.1, Math.PI * 1.6); paint(ctx, null, 'rgba(255,246,210,0.8)', 1.8 * u);
    ctx.restore();
  }

  keepOut() {
    const L = this.lens, R = this.R, c = this.cup.bbox;
    return [{ x: L.x - R, y: L.y - R, w: R * 2, h: R * 2 }, { x: c.x, y: c.y - 30 * this.g.u, w: c.w, h: c.h + 30 * this.g.u }];
  }
  state() {
    const L = this.lens;
    return { lens: { x: L.x, y: L.y, R: this.R }, tiny: TINY, stats: { ...this.stats }, cup: { ...this.cup.bbox }, biscuit: { ...this.biscuit }, spoon: { ...this.spoon } };
  }
};

// ═════════════════════════ T4: Kachní plavba ═════════════════════════
// The floor is water. Every hamster rides a rubber duck that drifts about and gently bumps into
// the others; the finger lifts the hamster off its duck.

// The rubber duck of the bathroom wall, big enough to carry a hamster. (x, y): middle of the
// waterline, r: the rider's radius, dir: 1 = swims to the right. part: 'back' (behind the rider) or 'front'.
function rubberDuck(c, x, y, r, dir, t, part) {
  const ink = '#E0A62A';
  c.save(); c.translate(x, y); c.scale(dir, 1);
  c.lineJoin = 'round'; c.lineCap = 'round';
  if (part === 'back') {
    // tail, body, head
    c.beginPath(); c.moveTo(-r * 1.02, -r * 0.42); c.lineTo(-r * 1.5, -r * 0.86); c.lineTo(-r * 0.86, -r * 0.7); c.closePath(); paint(c, '#FFD23F', ink, 1.6);
    oval(c, 0, -r * 0.34, r * 1.22, r * 0.62, vgrad(c, -r, r * 0.3, '#FFE25A', '#FFC933'), ink, 1.8);
    disc(c, r * 0.98, -r * 1.02, r * 0.52, '#FFDD4A', ink, 1.8);
    c.beginPath(); c.moveTo(r * 1.42, -r * 1.14); c.lineTo(r * 1.92, -r * 0.98); c.lineTo(r * 1.42, -r * 0.8); c.closePath(); paint(c, '#F78F3F', '#D9702A', 1.4);
    disc(c, r * 1.14, -r * 1.14, r * 0.075, '#3F4A5A'); disc(c, r * 1.16, -r * 1.17, r * 0.028, '#FFFFFF');
    oval(c, r * 0.86, -r * 1.28, r * 0.2, r * 0.1, 'rgba(255,255,255,0.55)', null, 0, -0.5);
  } else {
    // the wing and the breast lie over the rider's feet; the water laps at the hull
    c.beginPath(); c.ellipse(0, -r * 0.34, r * 1.22, r * 0.62, 0, 0.12, Math.PI - 0.12); c.closePath(); paint(c, '#FFCB36');
    c.beginPath(); c.ellipse(0, -r * 0.34, r * 1.22, r * 0.62, 0, 0.12, Math.PI - 0.12); paint(c, null, ink, 1.8);
    oval(c, -r * 0.12, -r * 0.3, r * 0.56, r * 0.3, '#FFE680', ink, 1.4, -0.12);
    const w = Math.sin(t * 2.6) * r * 0.03;
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2.2;
    c.beginPath(); c.ellipse(0, r * 0.1 + w, r * 1.1, r * 0.2, 0, Math.PI * 0.08, Math.PI * 0.92); c.stroke();
    c.fillStyle = 'rgba(120,200,225,0.75)';
    c.beginPath(); c.ellipse(0, r * 0.14 + w, r * 1.12, r * 0.2, 0, 0, Math.PI); c.fill();
  }
  c.restore();
}

MODES.ducks = class {
  constructor(g) {
    this.g = g; this.ducks = []; this.rip = [];
    this.stats = { bumps: 0, lifted: 0, splashes: 0, drift: 0 };
    this.chat = 3.5;
  }

  // the tiled ledge the home stands on (the only dry spot)
  _ledge() {
    const g = this.g, u = g.u, hb = homeBounds(g.home);
    return { x0: hb.x - 16 * u, y0: g.floorY, x1: g.W + 4, y1: hb.y + hb.h + 30 * u };
  }
  _bounds() {
    const g = this.g, R = g.hamR, a = g.area;
    return { x0: a.minX + R * 0.8, x1: a.maxX - R * 0.8, y0: g.floorY + R * 2.05, y1: g.H - R * 0.5 };
  }
  _seat(d) { const h = d.h, R = h.radius; h.x = d.x - d.face * R * 0.2; h.y = d.y - R * 1.42 + Math.sin(d.ph) * 1.5 * this.g.u; h.facingRight = d.dir > 0; }

  start() {
    const g = this.g, u = g.u, R = g.hamR, b = this._bounds();
    g.foodMax = 0; g.foods = [];
    this.ducks = g.hamsters.map((h, i) => {
      const a = rnd(i * 3 + g.level.num) * TAU, sp = (30 + rnd(i + 9) * 12) * u;
      const d = { h, rider: true, x: clamp(h.x, b.x0, b.x1), y: clamp(h.y + R * 1.4, b.y0, b.y1), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7,
        sp, dir: Math.cos(a) >= 0 ? 1 : -1, face: Math.cos(a) >= 0 ? 1 : -1, ph: i * 1.7, quack: 0, turn: 2 + rnd(i) * 3 };
      take(h).duck = d;
      return d;
    });
    for (let k = 0; k < 30; k++) this._collide(0);
    for (const d of this.ducks) this._seat(d);
  }
  relayout() {
    const b = this._bounds();
    for (const d of this.ducks) {
      d.x = clamp(d.x, b.x0, b.x1); d.y = clamp(d.y, b.y0, b.y1);
      if (d.h.state !== 'home' && d.h.state !== 'grabbed') { take(d.h); d.rider = true; }
    }
    for (let k = 0; k < 30; k++) this._collide(0);
    for (const d of this.ducks) if (d.rider) this._seat(d);
  }

  // walls, the ledge under the home and the other ducks: a soft bump, never a pile
  _collide(dt) {
    const g = this.g, R = g.hamR, b = this._bounds(), L = this._ledge(), min = R * 3.2, VY = 1.02;
    for (const d of this.ducks) {
      if (d.x < b.x0) { d.x = b.x0; d.vx = Math.abs(d.vx); }
      if (d.x > b.x1) { d.x = b.x1; d.vx = -Math.abs(d.vx); }
      if (d.y < b.y0) { d.y = b.y0; d.vy = Math.abs(d.vy); }
      if (d.y > b.y1) { d.y = b.y1; d.vy = -Math.abs(d.vy); }
      const lx = L.x0 - R * 1.7, ly = L.y1 + R * 1.6;
      if (d.x > lx && d.y < ly) {
        if (d.x - lx < ly - d.y || ly > b.y1) { d.x = lx; d.vx = -Math.abs(d.vx); } else { d.y = ly; d.vy = Math.abs(d.vy); }
      }
    }
    for (let i = 0; i < this.ducks.length; i++) for (let j = i + 1; j < this.ducks.length; j++) {
      const a = this.ducks[i], c = this.ducks[j];
      let dx = c.x - a.x, dy = (c.y - a.y) * VY;
      const dist = Math.hypot(dx, dy);
      if (dist >= min) continue;
      if (dist < 0.01) { dx = 1; dy = 0; }
      const nx = dx / (dist || 1), ny = dy / (dist || 1), push = (min - dist) / 2;
      a.x -= nx * push; a.y -= ny * push / VY; c.x += nx * push; c.y += ny * push / VY;
      // they swap the speed along the line between them (a gentle, bouncy bump)
      const va = a.vx * nx + a.vy * ny, vc = c.vx * nx + c.vy * ny;
      if (va - vc > 0) {
        a.vx += (vc - va) * nx; a.vy += (vc - va) * ny; c.vx += (va - vc) * nx; c.vy += (va - vc) * ny;
        if (dt > 0 && (a.bumpCd || 0) <= 0) {
          a.bumpCd = c.bumpCd = 1.2; this.stats.bumps++;
          g.sfx('bonk'); this.rip.push({ x: (a.x + c.x) / 2, y: (a.y + c.y) / 2, t: 0 });
          const who = a.rider ? a : c.rider ? c : null;
          if (who && Math.random() < 0.5) g.say(who.h, 'duckBump');
        }
      }
    }
  }

  update(dt, frozen) {
    const g = this.g, u = g.u, R = g.hamR;
    const pu = g.activePowerUp, k = frozen ? 0 : pu && pu.type === 'slowmo' ? 0.3 : 1;
    for (const r of this.rip) r.t += dt;
    this.rip = this.rip.filter(r => r.t < 0.9);
    for (const d of this.ducks) {
      d.ph += dt * 2.1; if (d.quack > 0) d.quack -= dt; if (d.bumpCd > 0) d.bumpCd -= dt;
      // a lazy course: now and then it turns a little, and it always keeps its cruising speed
      if ((d.turn -= dt) <= 0) { d.turn = 2.5 + Math.random() * 3; const a = Math.atan2(d.vy, d.vx) + (Math.random() - 0.5) * 1.4; const s = Math.hypot(d.vx, d.vy); d.vx = Math.cos(a) * s; d.vy = Math.sin(a) * s; }
      if (Math.hypot(d.vx, d.vy) < 3 * u) { const a = Math.random() * TAU; d.vx = Math.cos(a) * 8 * u; d.vy = Math.sin(a) * 8 * u; }   // (becalmed after a bump: off again)
      const s = Math.hypot(d.vx, d.vy) || 1, want = d.sp * (d.rider ? 1 : 0.7);
      d.vx *= 1 + (want / s - 1) * Math.min(1, dt * 2); d.vy *= 1 + (want / s - 1) * Math.min(1, dt * 2);
      d.x += d.vx * dt * k; d.y += d.vy * 0.75 * dt * k;
      this.stats.drift += Math.hypot(d.vx, d.vy * 0.75) * dt * k;
      if (Math.abs(d.vx) > 6 * u) d.dir = d.vx > 0 ? 1 : -1;
      d.face += (d.dir - d.face) * Math.min(1, dt * 12);
    }
    this._collide(dt);
    for (const d of this.ducks) {
      const h = d.h, st = h.state;
      if (st === 'home') { d.rider = false; continue; }
      if (st === 'grabbed') continue;
      if (st === 'fly') { if (h.fly && h.sx.back) { h.fly.x1 = d.x - d.face * R * 0.2; h.fly.y1 = d.y - R * 1.42; } continue; }
      if (st !== 'carried') {
        // put down on the water: a splash, and a hop back onto its own duck
        if (!h.sx.back) {
          h.sx.back = true; this.stats.splashes++;
          g.sfx('sxSplash'); g.fx.drops(h.x, h.y + R * 0.5, 8, u, '#BFE9F5'); this.rip.push({ x: h.x, y: h.y + R * 0.6, t: 0 });
          g.say(h, 'splash', true);
          h.launch(d.x, d.y - R * 1.42, { T: 0.5, H: 54, next: 'wander' });
        } else { h.sx.back = false; take(h); d.rider = true; d.ph = 0; g.sfx('land'); this.rip.push({ x: d.x, y: d.y, t: 0 }); }
      }
      if (h.state === 'carried') this._seat(d);
    }
    if (!g.sim && (this.chat -= dt) <= 0) {
      this.chat = 5 + Math.random() * 4;
      const on = this.ducks.filter(d => d.rider && d.h.state === 'carried');
      if (on.length) g.say(pick(on).h, 'duck');
    }
  }

  pointerDown(x, y, kind) {
    const g = this.g, u = g.u, R = g.hamR;
    // a rider under the finger is lifted off its duck
    let best = null, bd = 1e9;
    for (const d of this.ducks) {
      const h = d.h;
      if (!d.rider || h.state !== 'carried' || !h.containsPoint(x, y, (kind === 'touch' ? 18 : 12) * u)) continue;
      const dd = Math.hypot(x - h.x, y - h.y);
      if (dd < bd) { bd = dd; best = d; }
    }
    if (best) {
      best.rider = false; best.quack = 0.6; this.stats.lifted++;
      g.sfx('sxQuack'); this.rip.push({ x: best.x, y: best.y, t: 0 });
      return pickUp(g, best.h, x, y, kind, g.sim ? null : playSqueek);
    }
    // an empty duck quacks
    for (const d of this.ducks) {
      if (d.rider || Math.hypot(x - d.x, y - (d.y - R * 0.6)) > R * 1.5) continue;
      if (d.quack <= 0) { d.quack = 0.7; g.sfx('sxQuack'); g.sayAt(d.x + d.dir * R * 1.1, d.y - R * 1.9, pick(LINES.quack)); }
      return true;
    }
    // the water itself: a little splash
    const L = this._ledge();
    if (y > g.floorY + 6 * u && !(x > L.x0 && y < L.y1)) {
      this.rip.push({ x, y, t: 0 }); g.fx.drops(x, y, 3, u, '#DDF4FA'); g.sfx('sxPlip');
      return true;
    }
    return false;
  }

  drawFloor(ctx, t) {
    const g = this.g, u = g.u, W = g.W, H = g.H, fy = g.floorY;
    // water from the wall down
    ctx.fillStyle = vgrad(ctx, fy, H, '#9ADCEB', '#58B3D3'); ctx.fillRect(0, fy, W, H - fy);
    // slow light ripples
    ctx.save(); ctx.beginPath(); ctx.rect(0, fy, W, H - fy); ctx.clip();
    ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const y = fy + 18 * u + rnd(i + 3) * (H - fy - 24 * u), len = (26 + rnd(i + 7) * 46) * u;
      const x = ((rnd(i + 5) * (W + 200 * u) + t * (7 + rnd(i) * 9) * u) % (W + 200 * u)) - 100 * u;
      ctx.strokeStyle = `rgba(255,255,255,${0.2 + 0.2 * Math.sin(t * 1.3 + i)})`; ctx.lineWidth = (2 + rnd(i + 2) * 1.6) * u;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + len / 2, y - 4 * u, x + len, y); ctx.stroke();
    }
    // foam islands (decor only)
    for (let i = 0; i < 5; i++) {
      const x = rnd(i + 70) * W, y = fy + (0.15 + rnd(i + 80) * 0.8) * (H - fy), s = (9 + rnd(i + 90) * 7) * u;
      // (little heaps of bath foam, like the ones spilling out of the tub)
      const bub = [[0, 0, 1], [1.1, 0.25, 0.7], [-0.95, 0.3, 0.62], [0.3, -0.75, 0.55], [1.9, 0.5, 0.36], [-1.7, 0.55, 0.3]];
      ctx.strokeStyle = 'rgba(140,200,215,0.75)'; ctx.lineWidth = 2 * u;
      for (const [bx, by, br] of bub) { ctx.beginPath(); ctx.arc(x + bx * s, y + by * s * 0.7, br * s, 0, TAU); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath();
      for (const [bx, by, br] of bub) { ctx.moveTo(x + bx * s + br * s, y + by * s * 0.7); ctx.arc(x + bx * s, y + by * s * 0.7, br * s, 0, TAU); }
      ctx.fill();
    }
    for (const r of this.rip) {
      const k = r.t / 0.9;
      ctx.strokeStyle = `rgba(255,255,255,${0.8 * (1 - k)})`; ctx.lineWidth = 2.4 * u;
      ctx.beginPath(); ctx.ellipse(r.x, r.y, (12 + 46 * k) * u, (5 + 17 * k) * u, 0, 0, TAU); ctx.stroke();
    }
    ctx.restore();
    // the shadow of the wall and the white rim of the pool
    const sh = ctx.createLinearGradient(0, fy, 0, fy + 26 * u);
    sh.addColorStop(0, 'rgba(40,110,140,0.28)'); sh.addColorStop(1, 'rgba(40,110,140,0)');
    ctx.fillStyle = sh; ctx.fillRect(0, fy, W, 26 * u);
    // the tiled ledge under the home
    const L = this._ledge(), rad = 16 * u;
    ctx.fillStyle = 'rgba(40,110,140,0.25)'; rr(ctx, L.x0 - 3 * u, L.y0, L.x1 - L.x0 + 3 * u, L.y1 - L.y0 + 7 * u, rad); ctx.fill();
    rr(ctx, L.x0, L.y0 - rad, L.x1 - L.x0 + rad, L.y1 - L.y0 + rad, rad); paint(ctx, '#FFFFFF', '#8CC3CB', 1.8 * u);
    ctx.save(); ctx.clip();
    ctx.strokeStyle = 'rgba(140,195,203,0.55)'; ctx.lineWidth = 1.2 * u; ctx.beginPath();
    for (let x = L.x0 + 22 * u; x < L.x1; x += 30 * u) { ctx.moveTo(x, L.y0); ctx.lineTo(x, L.y1); }
    for (let y = L.y0 + 24 * u; y < L.y1; y += 30 * u) { ctx.moveTo(L.x0, y); ctx.lineTo(L.x1, y); }
    ctx.stroke();
    ctx.fillStyle = 'rgba(87,195,204,0.16)';
    for (let x = L.x0 - 8 * u, i = 0; x < L.x1; x += 30 * u, i++) for (let y = L.y0 - 6 * u, j = 0; y < L.y1; y += 30 * u, j++) if ((i + j) % 2) ctx.fillRect(x, y, 30 * u, 30 * u);
    ctx.restore();
  }

  items(items, ctx, t, grabbed, outfit) {
    const g = this.g, R = g.hamR;
    for (const d of this.ducks) {
      const h = d.h, on = d.rider && h.state === 'carried';
      const bob = Math.sin(d.ph) * 1.5 * g.u + (d.quack > 0 ? -Math.sin(d.quack / 0.7 * Math.PI) * 5 * g.u : 0);
      items.push({ y: d.y, draw: () => {
        if (on && !g.won && !g.failed) { ctx.save(); ctx.translate(h.x, h.y); drawCatchGlow(ctx, R, h.t + h.id * 1.9); ctx.restore(); }
        const sx = Math.abs(d.face) < 0.2 ? 0.2 * (d.face < 0 ? -1 : 1) : d.face;
        rubberDuck(ctx, d.x, d.y + bob, R * 1.22, sx, t + d.ph, 'back');
        if (on) drawAs(h, ctx, outfit, 'riding');
        rubberDuck(ctx, d.x, d.y + bob, R * 1.22, sx, t + d.ph, 'front');
      } });
    }
  }

  keepOut() {
    const R = this.g.hamR;
    return this.ducks.map(d => (d.rider && d.h.state === 'carried' ? { x: d.x + (d.dir > 0 ? R * 0.6 : -R * 2.3), y: d.y - R * 1.9, w: R * 1.7, h: R * 1.2 } : { x: d.x - R * 1.9, y: d.y - R * 2, w: R * 3.9, h: R * 2.2 }));
  }
  state() {
    return { ducks: this.ducks.map(d => ({ x: d.x, y: d.y, rider: d.rider && d.h.state === 'carried', id: d.h.id, vx: d.vx, vy: d.vy })), ledge: this._ledge(), stats: { ...this.stats } };
  }
};
addSfx('sxSplash', (ac, tone, noise) => { noise({ dur: 0.22, vol: 0.16, freq: 1500 }); tone({ f0: 500, f1: 180, dur: 0.18, vol: 0.08 }); });
addSfx('sxPlip', (ac, tone) => { tone({ f0: 900, f1: 1500, dur: 0.06, vol: 0.08 }); });

// ═════════════════════════ T5: Noc světlušek ═════════════════════════
// The garden at night. A tapped firefly shines for a while and lights up everything around it.

// n spots on the floor, spread out, clear of the structures and the home corner (the same every time)
function floorSpots(g, n, pad, seed = 1) {
  const u = g.u, a = g.area, b = a.block;
  const blocked = (x, y) => (x > b.x0 - pad && y < b.y1 + pad) ||
    g.structures.some(s => { const q = s.bbox; return x > q.x - pad && x < q.x + q.w + pad && y > q.y - pad * 0.5 && y < q.y + q.h + pad * 1.4; });
  const cands = [];
  for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) {
    const x = a.minX + 14 * u + (i + 0.5) * (a.maxX - a.minX - 28 * u) / 9;
    const y = a.minY + 50 * u + (j + 0.5) * (a.maxY - a.minY - 56 * u) / 7;
    if (!blocked(x, y)) cands.push({ x, y });
  }
  const out = [];
  while (out.length < n && cands.length) {
    let best = 0, bd = -Infinity;
    cands.forEach((p, i) => {
      const d = out.length ? Math.min(...out.map(q => Math.hypot(q.x - p.x, (q.y - p.y) * 1.3))) : rnd(seed * 13 + i) * 100;
      if (d > bd) { bd = d; best = i; }
    });
    out.push(cands.splice(best, 1)[0]);
  }
  while (out.length < n) out.push({ x: a.minX + 40 * u + out.length * 60 * u, y: a.maxY - 40 * u });
  return out;
}

function drawFirefly(c, f, u, t) {
  const k = f.k, x = f.x, y = f.y, flap = Math.sin(t * 34 + f.ph) * 0.5;
  // the light it gives (over the darkness)
  glow(c, x, y + 3 * u, (16 + 30 * k) * u * (1 + 0.08 * Math.sin(t * 5 + f.ph)), '236,255,140', 0.35 + 0.5 * k);
  c.save(); c.translate(x, y); c.rotate(Math.sin(t * 1.3 + f.ph) * 0.25);
  c.lineJoin = 'round';
  for (const s of [-1, 1]) oval(c, s * 5.5 * u, -5 * u, 7 * u, 3.6 * u, 'rgba(225,240,255,0.55)', 'rgba(150,180,215,0.8)', 0.9, s * (0.6 + flap));
  oval(c, 0, 4 * u, 5.4 * u, 7 * u, k > 0.05 ? '#F4FF9A' : '#C9DB6A', '#7C8B2E', 1.2);
  if (k > 0.05) oval(c, 0, 5 * u, 3.2 * u, 4.4 * u, `rgba(255,255,255,${0.75 * k})`);
  disc(c, 0, -3.6 * u, 4.2 * u, '#5A4A3A', '#3F3228', 1);
  disc(c, -1.6 * u, -4.4 * u, 0.9 * u, '#FFFFFF'); disc(c, 1.6 * u, -4.4 * u, 0.9 * u, '#FFFFFF');
  c.restore();
}

MODES.fireflies = class {
  constructor(g, cfg) {
    this.g = g; this.n = cfg.n || 6; this.flies = []; this.dark = 0; this.chat = 2.2;
    this.stats = { lit: 0, firstLit: null, maxLit: 0, demo: false };
    this.LIT = 13;   // seconds a firefly shines
  }
  start() { this._place(); }
  relayout() { this._place(); }
  _place() {
    const g = this.g, u = g.u, sp = floorSpots(g, this.n, 46 * u, g.level.num);
    const old = this.flies;
    this.flies = sp.map((p, i) => ({ ax: p.x, ay: p.y, x: p.x, y: p.y - 30 * u, ph: i * 2.1, on: old[i] ? old[i].on : 0, k: old[i] ? old[i].k : 0, said: 0 }));
  }
  get R() { return 150 * this.g.u; }

  _light(f, demo) {
    const g = this.g, u = g.u;
    f.on = this.LIT; this.stats.lit++;
    if (this.stats.firstLit === null) this.stats.firstLit = g.levelTime;
    g.sfx('lantern'); g.fx.sparkle(f.x, f.y, 10, u, '#F4FF9A'); g.fx.ring(f.x, f.y, u, 'rgba(244,255,154,0.9)');
    if (demo || Math.random() < 0.5) g.sayAt(f.x, f.y - 16 * u, pick(LINES.firefly));
    const near = g.hamsters.find(h => h.free && Math.hypot(h.x - f.x, h.y - f.y) < this.R * 0.8);
    if (near && Math.random() < 0.6) g.say(near, 'lit');
  }

  update(dt, frozen) {
    const g = this.g, u = g.u;
    // night falls a moment after the start and lifts when the level is over
    this.dark = clamp(this.dark + (g.levelTime > 0.5 ? 1 : -1) * dt * 1.6, 0, 1);
    const t = g.time;
    for (const f of this.flies) {
      if (!frozen) { f.x = f.ax + Math.sin(t * 0.55 + f.ph) * 30 * u; f.y = f.ay - 32 * u + Math.sin(t * 0.83 + f.ph * 1.7) * 14 * u; }
      if (f.on > 0) f.on -= dt;
      // (the last two seconds it flickers: time to tap it again)
      const want = f.on > 2 ? 1 : f.on > 0 ? 0.55 + 0.45 * Math.sin(f.on * 12) * (f.on / 2) + 0.2 * (f.on / 2) : 0;
      f.k += (clamp(want, 0, 1) - f.k) * Math.min(1, dt * 7);
    }
    this.stats.maxLit = Math.max(this.stats.maxLit, this.flies.filter(f => f.on > 0).length);
    // the first one lights up by itself: this is how the night works
    if (!this.stats.demo && g.levelTime > 1.3) {
      this.stats.demo = true;
      const h = g.hamsters.find(q => q.free) || g.hamsters[0];
      let best = this.flies[0], bd = 1e9;
      for (const f of this.flies) { const d = Math.hypot(f.x - h.x, f.y - h.y); if (d < bd) { bd = d; best = f; } }
      if (best) { this._light(best, true); best.on = 7; }
    }
    if (!g.sim && (this.chat -= dt) <= 0) {
      this.chat = 6 + Math.random() * 5;
      const out = g.hamsters.filter(h => h.free && !this.lit(h.x, h.y));
      if (out.length) g.say(pick(out), 'night');
    }
  }
  // how brightly a spot is lit by the fireflies (0…1)
  lit(x, y) {
    let m = 0;
    for (const f of this.flies) if (f.k > 0.05) m = Math.max(m, f.k * clamp(1.25 - Math.hypot(x - f.x, (y - f.y) * 1.15) / this.R, 0, 1));
    return m;
  }

  pointerDown(x, y) {
    const g = this.g, u = g.u;
    let best = null, bd = 34 * u;
    for (const f of this.flies) { const d = Math.hypot(x - f.x, y - f.y); if (d < bd) { bd = d; best = f; } }
    if (!best) return false;
    this._light(best, false);
    return true;
  }

  // The garden's sun goes down with the light: the sky is painted over it and its turning rays
  // (the wall's own two colours), so that only the moon stands there at night.
  drawFloor(ctx) {
    const g = this.g, k = Math.min(1, this.dark * 3);
    if (g.sim || k <= 0) return;
    const L = wallLayout(g);
    ctx.save(); ctx.globalAlpha = k;
    ctx.beginPath(); ctx.arc(30 * L.d, g.floorY + (L.T + 28) * L.d, 25.5 * L.d, 0, TAU);
    ctx.fillStyle = vgrad(ctx, HUD_H, g.floorY, '#A9DDF9', '#E6F7FF'); ctx.fill();
    ctx.restore();
  }

  drawOver(ctx, t) {
    const g = this.g, u = g.u, hm = g.home, R = this.R;
    const k = this.dark * (g.won || g.failed ? 0.35 : 1);
    if (!g.sim && k > 0.01) {
      const holes = [{ x: hm.x + hm.w / 2, y: hm.y + hm.h * 0.5, rx: hm.w * 0.86, ry: hm.h * 1.0, k: 0.7 }];
      for (const f of this.flies) {
        if (f.k > 0.02) holes.push({ x: f.x, y: f.y + 26 * u, rx: R * (0.5 + 0.5 * f.k), ry: R * 0.86 * (0.5 + 0.5 * f.k), k: 0.97 * f.k });
        else holes.push({ x: f.x, y: f.y, rx: 22 * u, ry: 22 * u, k: 0.5 });
      }
      // whoever is out in the dark can just about be made out (one even veil over the whole body)
      // (a tight veil: the body is clearly lighter than the lawn right around it)
      for (const h of g.hamsters) if (h !== g.grabbedHamster && h.state !== 'home' && h.isVisible()) holes.push({ x: h.x, y: h.y - h.lift, rx: h.radius * 1.2, ry: h.radius * 1.08, k: 0.6, flat: 0.72 });
      for (const s of g.structures) if (s.type === 'house') holes.push({ x: s.px, y: s.py - s.h * 0.36, rx: s.w * 0.74, ry: s.h * 0.62, k: 0.55, flat: 0.62 });
      for (const c of g.coins) holes.push({ x: c.x, y: c.y, rx: 26 * u, ry: 26 * u, k: 0.6 });
      for (const b of g.bonuses) holes.push({ x: b.x, y: b.y, rx: 34 * u, ry: 34 * u, k: 0.7 });
      drawDarkness(ctx, g.W, g.H, HUD_H - 8, 0.8 * k, holes);
      // a sickle moon where the sun was (see drawFloor), and a few stars over the hedge
      const L = wallLayout(g), mx = 30 * L.d, my = g.floorY + (L.T + 28) * L.d, mr = 13 * L.d;
      ctx.save(); ctx.globalAlpha = k;
      glow(ctx, mx, my, mr * 2.1, '205,222,255', 0.22);
      ctx.lineJoin = 'round';
      crescent(ctx, mx, my, mr, mr * 0.46, -mr * 0.16, mr * 0.84); paint(ctx, '#FFF7DA', '#D9CFA4', 1.2);
      const top = HUD_H + 8 * u, span = Math.max(10, g.floorY - 62 * L.d - top);
      for (let i = 0; i < 16; i++) {
        const x = (0.1 + rnd(i + 31) * 0.9) * g.W, y = top + rnd(i + 47) * span, tw = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.9);
        if (Math.hypot(x - mx, y - my) < mr * 2) continue;
        ctx.globalAlpha = k * (0.35 + 0.65 * tw);
        starPath(ctx, x, y, (1.6 + rnd(i) * 1.8) * u, 0.42); paint(ctx, '#FFFBE0');
      }
      ctx.restore();
    }
    for (const f of this.flies) drawFirefly(ctx, f, u, t);
  }

  keepOut() { const u = this.g.u; return this.flies.map(f => ({ x: f.x - 18 * u, y: f.y - 18 * u, w: 36 * u, h: 36 * u })); }
  state() {
    return { dark: this.dark, R: this.R, flies: this.flies.map(f => ({ x: f.x, y: f.y, on: f.on > 0, k: f.k })), stats: { ...this.stats },
      hamLit: this.g.hamsters.map(h => +this.lit(h.x, h.y).toFixed(2)) };
  }
};

// ═════════════════════════ T6: Ve sněžítku ═════════════════════════
// The room sits inside a snow globe. Every now and then it is announced and then shaken:
// the snow whirls and everybody slides to one side (and sits there dizzy for a moment).
MODES.globe = class {
  constructor(g, cfg) {
    this.g = g; this.every = cfg.every || 11;
    this.phase = 'calm'; this.t = 1.1; this.dir = g.level.num % 2 ? 1 : -1; this.k = 0;
    this.stats = { shakes: 0, warned: null, firstShake: null, slid: 0, meanDx: 0, whirl: 0, most: 0 };
    this.snow = []; this.burst = []; this.big = [];
    this._fit();
  }
  // The glass is a ball (a little flattened on a wide screen, an egg on an upright phone) that is
  // widest about half way up and tucks in to a neck at the bottom; the neck sits in a brass collar
  // on a wooden stand that is narrower than the glass and stands on snow. Everything the game
  // needs (the home, the floor, the hiding place, coins and seeds) is moved inside the glass.
  _fit() {
    const g = this.g, a = g.area, u = g.u, W = g.W, H = g.H, top = HUD_H, R = g.hamR;
    const tall = H - top > W * 1.3, p = 2.15, nk = 0.6;
    const kN = Math.pow(1 - Math.pow(nk, p), 1 / p);   // how far below the middle the neck lies (in ry)
    const stand = (tall ? 96 : 76) * u;
    const yNeck = H - stand;
    let yTop = top + 6 * u, ry = (yNeck - yTop) / (1 + kN), rx = Math.min(W / 2 - 6 * u, ry * (tall ? 1 : 1.1));
    if (ry > rx * 1.9) { ry = rx * 1.9; yTop = yNeck - ry * (1 + kN); }
    this.gl = { cx: W / 2, cy: yTop + ry, rx, ry, p, yTop, yNeck, ins: 7 * u };
    let r = this._rect();
    // a low screen: the ball is flattened further until five hamsters have a floor to run on
    while (!tall && r.w < R * 7.5 && rx < Math.min(W / 2 - 6 * u, ry * 2)) {
      rx = this.gl.rx = Math.min(W / 2 - 6 * u, ry * 2, rx + 4 * u);
      r = this._rect();
    }
    this.gl.nw = this._hw(yNeck, 0);
    this.base = H - yNeck;
    a.minX = r.x0; a.maxX = r.x1; a.maxY = r.y1;
    // the home: in the glass on the right, as high as the hint card above it allows
    const hm = g.home, lidUp = Math.max(22 * u, hm.w * 0.18), below = 24 * u;
    const bTop = top + 8 * u, maxH0 = Math.min(Math.max(44 * u, g.floorY - R * 1.35 - bTop), 84 * u);
    const cardOk = (y) => { const over = y - 6 * u - bTop, mh = Math.min(maxH0, over); return over >= 60 * u && bTop + mh / 2 + Math.min(mh, 64 * u) / 2 <= y - 22 * u; };
    let y = Math.max(g.floorY + 18 * u - hm.h, yTop + lidUp + 4 * u), x = 0;
    for (; y < r.y1; y += 2 * u) {
      if (!cardOk(y)) continue;
      const xr = this.gl.cx + Math.min(this._hw(y - lidUp, this.gl.ins), this._hw(y + hm.h + below, this.gl.ins)) - 4 * u;
      x = xr - hm.w;
      if (x >= this.gl.cx - rx * 0.2) break;
    }
    hm.x = x; hm.y = y;
    const hb = homeBounds(hm);
    a.block.x0 = hb.x - R - 10 * u; a.block.y1 = Math.min(hb.y + hb.h + 44 * u, a.maxY - R * 1.2);
    // the hiding place (a gift box): inside the glass, away from the home
    for (const s of g.structures) if (s.type === 'house') this._placeHide(s);
  }
  // half the width of the glass at height y, `e` further in (0 above and below it)
  _hw(y, e = 0) {
    const G = this.gl, rx = G.rx - e, ry = G.ry - e, d = Math.abs(y - G.cy) / ry;
    if (d >= 1 || y > G.yNeck) return 0;
    return rx * Math.pow(1 - Math.pow(d, G.p), 1 / G.p);
  }
  _in(x, y, e = 0) { return Math.abs(x - this.gl.cx) <= this._hw(y, e); }
  // the top of the snow drift lying on the bottom of the glass (higher towards the walls)
  _drift(x) {
    const G = this.gl, u = this.g.u, k = clamp((Math.abs(x - G.cx) / G.rx - 0.3) / 0.7, 0, 1);
    return G.yNeck - (21 + 5 * Math.sin(x * 0.029 / u + 1) + 2.6 * Math.sin(x * 0.077 / u + 2) + 50 * k * k) * u;
  }
  // the biggest floor (centres of the hamsters) whose every hamster, head to feet, is inside the glass and above the snow
  _rect() {
    const g = this.g, R = g.hamR, G = this.gl, minY = g.area.minY, e = G.ins + 2 * g.u;
    let best = { x0: G.cx, x1: G.cx, y1: minY, w: 0, s: -1 };
    for (let y1 = G.yNeck; y1 > minY + R; y1 -= 2 * g.u) {
      const half = Math.min(this._hw(minY - R * 1.05, e), this._hw(y1 + R * 0.75, e)) - R;
      if (half <= R) continue;
      const fx = G.cx + half + R * 0.8;
      if (y1 + R * 0.72 > this._drift(fx) - 2 * g.u) continue;
      const s = half * 2 * (y1 - minY);
      if (s > best.s) best = { x0: G.cx - half, x1: G.cx + half, y1, w: half * 2, s };
    }
    return best;
  }
  _placeHide(s) {
    const g = this.g, a = g.area, u = g.u, b = a.block, hm = homeBounds(g.home), e = this.gl.ins + 3 * u;
    let best = null, bs = -1e9;
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 8; j++) {
      const px = lerp(a.minX - g.hamR * 0.4, a.maxX + g.hamR * 0.4, i / 12), py = lerp(Math.max(a.minY + s.h * 0.6, b.y1 - s.h * 0.2), a.maxY + g.hamR * 0.5, j / 8);
      const x0 = px - s.w / 2, x1 = px + s.w / 2, y0 = py - s.h;
      if (![[x0, y0], [x1, y0], [x0, py], [x1, py]].every(([x, y]) => this._in(x, y, e)) || py > this._drift(x0) - 3 * u || py > this._drift(x1) - 3 * u) continue;
      if (x1 > hm.x - 12 * u && y0 < hm.y + hm.h + 30 * u) continue;
      const sc = Math.hypot(px - (hm.x + hm.w / 2), py - (hm.y + hm.h)) + (a.maxY - py) * -0.3;
      if (sc > bs) { bs = sc; best = { px, py }; }
    }
    if (!best) return;
    const dx = best.px - s.px, dy = best.py - s.py;
    s.px += dx; s.py += dy; s.doorX += dx; s.doorY += dy; s.sortY += dy; s.bbox.x += dx; s.bbox.y += dy;
  }
  // a coin, a seed or a power-up dropped outside the glass is moved onto the floor inside it
  _keepIn(o) {
    const a = this.g.area, b = a.block;
    if (o.x >= a.minX && o.x <= a.maxX && o.y >= a.minY && o.y <= a.maxY && !(o.x > b.x0 && o.y < b.y1)) return;
    o.x = clamp(o.x, a.minX, a.maxX); o.y = clamp(o.y, a.minY, a.maxY);
    if (o.x > b.x0 && o.y < b.y1) o.y = b.y1;
  }
  _flake(i, big) {
    const g = this.g, u = g.u, G = this.gl, k = rnd(i + 400);
    // three sizes: many small ones, some middling ones and (in `big`) a few large ones near the eye
    const r = big ? (4.6 + k * 1.6) * u : rnd(i + 700) < 0.68 ? (1.1 + k * 0.9) * u : (2.3 + k * 1.1) * u;
    return { x: G.cx + (rnd(i + 1) * 2 - 1) * G.rx, y: G.yTop + rnd(i + 200) * (G.yNeck - G.yTop), vx: 0, vy: 0, sw: 0, r, ph: rnd(i + 600) * 6 };
  }
  start() {
    const g = this.g;
    this._spread();
    if (g.sim) return;
    const G = this.gl, n = Math.round(clamp(G.rx * 2 * (G.yNeck - G.yTop) / 4600, 50, 110));
    this.snow = Array.from({ length: n }, (_, i) => this._flake(i));
    this.big = [0, 1, 2].map(i => this._flake(i * 37 + 900, true));
  }
  // everybody starts somewhere on the floor inside the glass, with elbow room
  _spread() {
    const g = this.g, a = g.area, b = a.block, R = g.hamR, placed = [];
    const hides = g.structures.filter(s => s.type === 'house');
    let s = g.level.num * 31 + 7;
    const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (const h of g.hamsters) {
      if (h.state !== 'wander' && h.state !== 'sleep' && h.state !== 'sniff' && h.state !== 'idle') { placed.push(h); continue; }
      let best = null, bd = -1;
      for (let k = 0; k < 60; k++) {
        const x = lerp(a.minX, a.maxX, rand()), y = lerp(a.minY, a.maxY, rand());
        if (x > b.x0 && y < b.y1) continue;
        if (hides.some(q => Math.abs(x - q.px) < q.w / 2 + R * 0.9 && y > q.py - q.h - R * 0.6 && y < q.py + R)) continue;
        const d = Math.min(9999, ...placed.map(o => Math.hypot(o.x - x, (o.y - y) * 1.4)));
        if (d > bd) { bd = d; best = { x, y }; }
      }
      if (best) { h.x = best.x; h.y = best.y; h._clamp(); }
      placed.push(h);
    }
  }
  relayout() {
    this._fit(); this.burst = [];
    const G = this.gl;
    for (const f of [...this.snow, ...this.big]) { f.x = G.cx + (Math.random() * 2 - 1) * G.rx; f.y = G.yTop + Math.random() * (G.yNeck - G.yTop); }
  }

  _shake() {
    const g = this.g, u = g.u, a = g.area, R = g.hamR, dir = this.dir, G = this.gl;
    this.stats.shakes++;
    if (this.stats.firstShake === null) this.stats.firstShake = g.levelTime;
    g.sfx('sxShake'); g.fx.shake(10 * u, 0.9);
    // the snow on the ground flies up as well: twice as many flakes for a while, and all of them
    // whirl round the middle of the globe before they settle
    const n = this.snow.length;
    this.burst = Array.from({ length: n }, (_, i) => ({ ...this._flake(i + 1300 + this.stats.shakes * 7), x: G.cx + (Math.random() * 2 - 1) * G.nw * 1.3, y: G.yNeck - Math.random() * Math.random() * (G.yNeck - G.yTop) * 0.7, life: 4.6 + Math.random() * 1.6 }));
    for (const f of [...this.snow, ...this.burst, ...this.big]) {
      const k = f.r > 4 * u ? 0.5 : 1;
      f.vx += dir * (260 + Math.random() * 380) * u * k; f.vy += (Math.random() - 0.65) * 520 * u * k;
      f.sw = dir * (2 + Math.random() * 2.4) * k;
    }
    let n2 = 0, sum = 0, said = false;
    for (const h of g.hamsters) {
      const st = h.state;
      if (h === g.grabbedHamster || st === 'home' || st === 'fly' || st === 'in_ball') continue;
      if (st === 'hiding' && h.inHouse) { const s = h.inHouse; h.inHouse = null; h.peekTimer = 0; h.x = s.px; h.y = clamp(s.py + R * 0.3, a.minY, a.maxY); h.escapedCooldown = 4; }
      else if (!(h.free || st === 'sleep' || st === 'eat' || st === 'pant' || st === 'dizzy')) continue;
      // to the wall on that side, a few abreast
      const col = n2 % 2, tx = dir > 0 ? a.maxX - R * 0.4 - col * R * 2.1 - Math.random() * R * 0.6 : a.minX + R * 0.4 + col * R * 2.1 + Math.random() * R * 0.6;
      const ty = clamp(h.y + (Math.random() - 0.5) * 50 * u, a.minY, a.maxY);
      const x0 = h.x;
      h.food = null; h.state = 'wander';
      h.launch(tx, ty, { T: 0.7 + Math.random() * 0.15, H: 22, next: 'dizzy', nextT: 1.5, spin: dir });
      sum += h.fly.x1 - x0; n2++; this.stats.slid++;
      if (!said && Math.random() < 0.6) { g.say(h, 'globe', true); said = true; }
    }
    this.stats.meanDx = n2 ? sum / n2 : 0;
    for (const s of g.structures) if (s.type === 'house') s.wob = 0.5;
  }

  update(dt, frozen) {
    const g = this.g, u = g.u, G = this.gl;
    for (const list of [g.coins, g.foods, g.bonuses]) if (list) for (const o of list) this._keepIn(o);
    if (!frozen) this.t -= dt;
    if (this.phase === 'calm' && this.t <= 0) {
      this.phase = 'warn'; this.t = 1.6;
      if (this.stats.warned === null) this.stats.warned = g.levelTime;
      g.sfx('sxRattle'); g.fx.shake(2.5 * u, 1.5);
    } else if (this.phase === 'warn' && this.t <= 0) {
      this.phase = 'shake'; this.t = 0.9; this._shake();
    } else if (this.phase === 'shake' && this.t <= 0) {
      this.phase = 'calm'; this.t = this.every; this.dir = -this.dir;
    }
    this.k += ((this.phase === 'shake' ? 1 : 0) - this.k) * Math.min(1, dt * 5);
    // snow: drifts down; after a shake it is thrown aside and spirals round the middle of the glass
    const cx = G.cx, cy = G.cy, rx = G.rx, ry = G.ry, x0 = cx - rx, x1 = cx + rx;
    const damp = Math.pow(0.12, dt), calm = Math.pow(0.4, dt);
    let sp = 0;
    for (const f of this.burst) f.life -= dt;
    if (this.burst.length && this.burst.every(f => f.life <= 0)) this.burst = [];
    for (const list of [this.snow, this.burst, this.big]) for (const f of list) {
      f.ph += dt;
      f.vx *= damp; f.vy *= damp;
      f.x += (f.vx + Math.sin(f.ph * 1.3) * 12 * u) * dt; f.y += (f.vy + (16 + Math.min(f.r, 4 * u) * 7) * u) * dt;
      if (Math.abs(f.sw) > 0.03) {
        const q = f.sw * dt, c = Math.cos(q), s = Math.sin(q), pull = 1 - 0.1 * Math.abs(q);
        const nx = (f.x - cx) / rx, ny = (f.y - cy) / ry;
        f.x = cx + (nx * c - ny * s) * rx * pull; f.y = cy + (nx * s + ny * c) * ry * pull;
        f.sw *= calm;
      }
      if (list === this.snow) sp += Math.hypot(f.vx, f.vy);
      if (f.y > G.yNeck + f.r) { f.y = G.yTop - f.r; f.x = x0 + Math.random() * rx * 2; }
      if (f.y < G.yTop - f.r - 6) f.y = G.yNeck + f.r;
      if (f.x < x0 - f.r) f.x += rx * 2 + f.r * 2; if (f.x > x1 + f.r) f.x -= rx * 2 + f.r * 2;
    }
    if (this.snow.length) this.stats.whirl = Math.max(this.stats.whirl, sp / this.snow.length / u);
    this.stats.most = Math.max(this.stats.most, this.snow.length + this.burst.filter(f => f.life > 0).length);
  }

  drawOver(ctx, t) {
    const g = this.g, u = g.u, W = g.W, H = g.H, top = HUD_H;
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // snow (the flakes thrown up by a shake melt away one by one)
    // (Eight-sided: at this size that is a round flake. Each one is filled by itself: one path of
    // many small shapes all over the screen fills several times slower, measured.)
    const flake = (x, y, r) => { const q = r * 0.414; ctx.beginPath(); ctx.moveTo(x + r, y - q); ctx.lineTo(x + r, y + q); ctx.lineTo(x + q, y + r); ctx.lineTo(x - q, y + r); ctx.lineTo(x - r, y + q); ctx.lineTo(x - r, y - q); ctx.lineTo(x - q, y - r); ctx.lineTo(x + q, y - r); ctx.fill(); };
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    for (const f of this.snow) flake(f.x, f.y, f.r);
    for (const f of this.burst) if (f.life > 0) flake(f.x, f.y, f.r * Math.min(1, f.life));
    // the large flakes close to the eye: crisp, with a pale blue edge so they show on the light floor too
    ctx.strokeStyle = 'rgba(140,175,220,0.75)'; ctx.lineWidth = 1 * u; ctx.fillStyle = '#FFFFFF';
    for (const f of this.big) { flake(f.x, f.y, f.r); ctx.stroke(); }
    // (the glass, the night round it, the snow on the ground and the stand never change: painted once, see still)
    // (A margin all round: a shake moves the whole picture a few pixels. Only its frame is
    // stamped: the middle is clear glass, see stampFrame.)
    const mg = Math.ceil(14 * u), res = g.dpr, G = this.gl;
    stampFrame(ctx, still(null, this, 'globe', `${W}|${H}|${top}|${u}|${res}|${G.rx}|${G.ry}|${G.yNeck}`, res, -mg, top - mg, W + mg * 2, H - top + mg * 2, (c) => this._globe(c)), res);
    // the plate: while a shake is announced and under way it glows and the arrow of that side blinks
    if (this.phase !== 'calm' && this.plate) {
      const P = this.plate, pulse = 0.5 + 0.5 * Math.sin(t * 12), strong = this.phase === 'shake' ? 1 : 0.7;
      ctx.save();
      ctx.shadowColor = `rgba(255,214,90,${0.9 * strong})`; ctx.shadowBlur = (8 + 8 * pulse) * u;
      box(ctx, P.x, P.y, P.w, P.h, P.h * 0.3, `rgba(255,${Math.round(226 - 40 * pulse)},${Math.round(120 - 50 * pulse)},${0.55 * strong})`);
      ctx.restore();
      const side = this.dir, ax = side > 0 ? P.ar : P.al;
      ctx.globalAlpha = 0.4 + 0.6 * pulse;
      this._arrow(ctx, ax + side * pulse * 2 * u, P.y + P.h / 2, side, P.as, '#C4420C');
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  _arrow(c, x, y, dir, s, col) {
    c.beginPath();
    c.moveTo(x - dir * s, y); c.lineTo(x + dir * s * 0.1, y);
    c.moveTo(x - dir * s * 0.35, y - s * 0.5); c.lineTo(x + dir * s * 0.15, y); c.lineTo(x - dir * s * 0.35, y + s * 0.5);
    c.strokeStyle = col; c.lineWidth = s * 0.3; c.stroke();
  }
  // the outline of the glass, `e` further in (sub: added to the path that is being drawn)
  _glass(c, e = 0, sub = false) {
    const G = this.gl, rx = G.rx - e, ry = G.ry - e, n = 160, pts = [];
    const se = (v) => Math.sign(v) * Math.pow(Math.abs(v), 2 / G.p);
    for (let i = 0; i <= n; i++) {
      const th = Math.PI / 2 + (i / n) * TAU;
      pts.push([G.cx + rx * se(Math.cos(th)), G.cy + ry * se(Math.sin(th))]);
    }
    // (a short smooth neck: over its last `T` the glass tucks in and runs straight down into the
    // collar, it is not cut off by it; it ends inside the collar's opening, see _stand)
    const T = this._neckT(), y0 = G.yNeck - T, neck = (k) => this._neckW(k, e);
    const out = [];
    for (let k = 1; k >= 0; k -= 0.125) out.push([G.cx - neck(k), y0 + k * T]);
    for (const [x, y] of pts) if (y < y0) out.push([x, y]);
    for (let k = 0; k <= 1; k += 0.125) out.push([G.cx + neck(k), y0 + k * T]);
    // (its bottom is no straight cut: it sinks along the front half of the collar's opening, so the
    // glass goes on down into the collar and its end hides under the front lip)
    const { cy0, nn, en } = this._hole(), a = neck(1), b = en * a / nn;
    for (let i = 1; i < 24; i++) { const t = Math.PI * i / 24; out.push([G.cx + a * Math.cos(t), Math.max(G.yNeck, cy0 + b * Math.sin(t))]); }
    if (!sub) c.beginPath();
    c.moveTo(out[0][0], out[0][1]);
    for (let i = 1; i < out.length; i++) c.lineTo(out[i][0], out[i][1]);
    c.closePath();
  }
  // the collar's ring and its opening: cw × ev the ring, nn × en the opening, both centred on cy0
  _hole() {
    const u = this.g.u, { yNeck, nw } = this.gl;
    const cw = nw * 1.12, ev = cw * 0.13, nn = nw * 0.95, en = ev * nn / cw;
    // (the back edge of the opening lies where the neck has become narrower than the opening: the
    // glass goes down into the hole, it does not rest on the ring)
    let kb = 0;
    while (kb < 1 && this._neckW(kb) > nn - 1.5 * u) kb += 0.02;
    return { cw, ev, nn, en, cy0: Math.max(yNeck - 4 * u, yNeck - this._neckT() * (1 - kb) + en) };
  }
  // the half width of the neck `k` of the way down it (0: where it starts, 1: its end), `e` further in
  _neckW(k, e = 0) {
    const G = this.gl, T = this._neckT(), y0 = G.yNeck - T, w0 = this._hw(y0, e), m0 = (this._hw(y0 + 0.5, e) - this._hw(y0 - 0.5, e)), w1 = G.nw * 0.93 - e;
    const k2 = k * k, k3 = k2 * k;
    return (2 * k3 - 3 * k2 + 1) * w0 + (k3 - 2 * k2 + k) * T * m0 + (-2 * k3 + 3 * k2) * w1;
  }
  // how long the neck of the glass is: about 18 u (shorter on a small glass, never under 14 u)
  _neckT() { return Math.max(14 * this.g.u, Math.min(18 * this.g.u, this.gl.ry * 0.1)); }
  // a point on the glass at angle `th` (0 = right, -π/2 = top), `e` further in
  _at(th, e) {
    const G = this.gl, se = (v) => Math.sign(v) * Math.pow(Math.abs(v), 2 / G.p);
    return [G.cx + (G.rx - e) * se(Math.cos(th)), G.cy + (G.ry - e) * se(Math.sin(th))];
  }
  // A soft crescent of light along the glass from th0 to th1, its middle line `ec` in from the rim,
  // `half` its half width: thin layers one over the other, each a little narrower and shorter, so
  // it is brightest (`top`) along its middle and fades out to every side, with no edge
  _glow(c, th0, th1, ec, half, top) {
    const N = 10, a = 1 - Math.pow(1 - top, 1 / N), tc = (th0 + th1) / 2, hs = (th1 - th0) / 2, n = 30;
    c.fillStyle = `rgba(255,255,255,${a.toFixed(4)})`;
    for (let i = 0; i < N; i++) {
      const k = 1 - i / N, ta = tc - hs * (0.4 + 0.6 * k), tb = tc + hs * (0.4 + 0.6 * k), hw = half * k;
      c.beginPath();
      for (let j = 0; j <= n; j++) { const q = Math.pow(Math.sin(Math.PI * j / n), 0.7), [x, y] = this._at(lerp(ta, tb, j / n), ec - hw * q); j ? c.lineTo(x, y) : c.moveTo(x, y); }
      for (let j = n; j >= 0; j--) { const q = Math.pow(Math.sin(Math.PI * j / n), 0.7), [x, y] = this._at(lerp(ta, tb, j / n), ec + hw * q); c.lineTo(x, y); }
      c.closePath(); c.fill();
    }
  }
  // a sickle of light along the glass from th0 to th1, `e` in from the rim, `w` wide in its middle
  _sickle(c, th0, th1, e, w) {
    const n = 28;
    c.beginPath();
    for (let i = 0; i <= n; i++) { const [x, y] = this._at(lerp(th0, th1, i / n), e); i ? c.lineTo(x, y) : c.moveTo(x, y); }
    for (let i = n; i >= 0; i--) { const k = i / n, [x, y] = this._at(lerp(th0, th1, k), e + w * Math.pow(Math.sin(Math.PI * k), 0.8)); c.lineTo(x, y); }
    c.closePath();
  }

  // The globe itself, over the room: the night outside, the snow inside along the bottom, the light
  // on the glass, its rim, and the stand with its plate
  _globe(ctx) {
    const g = this.g, u = g.u, W = g.W, H = g.H, top = HUD_H, G = this.gl, R = g.hamR;
    const { cx, rx, yNeck, nw } = G;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // the glass is thick: a soft darker band just inside its rim (the snow below is painted over it)
    ctx.save(); this._glass(ctx); ctx.clip();
    ctx.shadowColor = 'rgba(16,24,70,0.5)'; ctx.shadowBlur = 10 * u;
    this._glass(ctx); paint(ctx, null, 'rgba(40,62,130,0.2)', 44 * u);
    this._glass(ctx); paint(ctx, null, 'rgba(24,36,96,0.22)', 18 * u);
    ctx.restore();
    // inside the glass: a deep wavy drift of snow on the bottom, higher along the walls
    ctx.save(); this._glass(ctx); ctx.clip();
    const x0 = cx - rx - 4 * u, x1 = cx + rx + 4 * u;
    const drift = (x) => this._drift(x);
    const hl = this._hole(), yB = hl.cy0 + hl.en + 4 * u;
    ctx.beginPath(); ctx.moveTo(x0, yB);
    for (let x = x0; x <= x1; x += 4 * u) ctx.lineTo(x, drift(x));
    ctx.lineTo(x1, drift(x1)); ctx.lineTo(x1, yB); ctx.closePath();
    paint(ctx, vgrad(ctx, yNeck - 60 * u, yNeck, '#FFFFFF', '#D6E4F6'), 'rgba(140,175,220,0.8)', 1.4 * u);
    // a shadowed hollow and a bright lip along the top of the drift (light from the upper left)
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 4 * u) ctx.lineTo(x, drift(x) + 5 * u);
    paint(ctx, null, 'rgba(160,190,232,0.45)', 3 * u);
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 4 * u) ctx.lineTo(x - 1 * u, drift(x) + 1.6 * u);
    paint(ctx, null, 'rgba(255,255,255,0.9)', 1.6 * u);
    ctx.fillStyle = 'rgba(170,200,238,0.7)';
    for (let i = 0; i < 18; i++) { const x = lerp(cx - nw * 1.2, cx + nw * 1.2, rnd(i + 80)); ctx.beginPath(); ctx.arc(x, drift(x) + (5 + rnd(i + 90) * 7) * u, 0.9 * u, 0, TAU); ctx.fill(); }
    ctx.restore();
    // everything outside the glass: the night around the globe, with stars and snow on the ground
    const gy = H - 14 * u;
    ctx.save();
    ctx.beginPath(); ctx.rect(-30, top - 30, W + 60, H - top + 60); this._glass(ctx, 0, true);
    ctx.fillStyle = vgrad(ctx, top, H, '#2A356C', '#1B234C'); ctx.fill('evenodd'); ctx.clip('evenodd');
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 40; i++) { const x = rnd(i + 3) * W, y = top + rnd(i + 9) * (gy - top - 20 * u); if (!this._in(x, y, -10 * u)) { ctx.beginPath(); ctx.arc(x, y, (0.7 + rnd(i + 5) * 1) * u, 0, TAU); ctx.fill(); } }
    ctx.beginPath(); ctx.moveTo(-30, H + 30); ctx.lineTo(-30, gy);
    for (let x = -30; x <= W + 30; x += 10 * u) ctx.lineTo(x, gy - (2 + 2 * Math.sin(x * 0.02 / u)) * u);
    ctx.lineTo(W + 30, H + 30); ctx.closePath();
    paint(ctx, vgrad(ctx, gy - 6 * u, H, '#E8F0FB', '#B7C8E6'), null);
    ctx.restore();
    // the rim of the glass: a fine dark line outside, a bright edge, a fine blue line inside
    this._glass(ctx, -2 * u); paint(ctx, null, 'rgba(14,20,56,0.7)', 2.4 * u);
    this._glass(ctx, 1 * u); paint(ctx, null, 'rgba(235,245,255,0.95)', 4 * u);
    this._glass(ctx, 5 * u); paint(ctx, null, 'rgba(150,198,238,0.7)', 1.4 * u);
    // reflections: one soft crescent of light along the glass on the upper left (it stops below the
    // hint card) and a faint counter-light low on the right
    const bTop = top + 8 * u, card = bTop + Math.min(Math.max(44 * u, g.floorY - R * 1.35 - bTop), 84 * u) + 6 * u;
    let th1 = -2.25;
    while (th1 > -2.9 && this._at(th1, 4 * u)[1] < card) th1 -= 0.02;
    const sw = clamp(rx * 0.09, 12 * u, 18 * u), si = 12 * u;
    this._glow(ctx, -3.12, th1, si + sw * 0.5, sw * 0.5, 0.6);
    this._glow(ctx, 0.1, 0.66, 9 * u, Math.max(2.5 * u, rx * 0.02), 0.4);
    this._stand(ctx, gy);
  }
  // the brass collar, the wooden stand (narrower than the glass, wider at the foot), its shadow on the snow and the plate
  _stand(ctx, gy) {
    const g = this.g, u = g.u, G = this.gl, { cx, yNeck, nw, rx } = G;
    const { cw, ev, nn, en, cy0 } = this._hole(), cy1 = cy0 + (g.H - HUD_H > g.W * 1.3 ? 13 : 8) * u;   // (a lower band on the low stand of a wide screen)
    const y0 = cy1 - 1 * u, y1 = gy + 2 * u, tw = nw * 1.06, bw = Math.min(rx * 0.9, nw * 1.42), rr0 = 7 * u;
    // the soft shadow on the snow
    ctx.save(); ctx.filter = `blur(${Math.round(5 * u)}px)`;
    oval(ctx, cx + 4 * u, y1 + 1 * u, bw * 1.08, 7 * u, 'rgba(20,26,60,0.45)');
    ctx.restore();
    // the wooden body: sides that flare out towards the foot, rounded corners
    const body = () => {
      ctx.beginPath();
      ctx.moveTo(cx - tw + rr0, y0); ctx.lineTo(cx + tw - rr0, y0); ctx.quadraticCurveTo(cx + tw, y0, cx + tw + 1 * u, y0 + rr0);
      ctx.bezierCurveTo(cx + tw + 2 * u, lerp(y0, y1, 0.55), cx + bw - 6 * u, y1 - 10 * u, cx + bw, y1 - rr0);
      ctx.quadraticCurveTo(cx + bw + 1 * u, y1, cx + bw - rr0, y1); ctx.lineTo(cx - bw + rr0, y1);
      ctx.quadraticCurveTo(cx - bw - 1 * u, y1, cx - bw, y1 - rr0);
      ctx.bezierCurveTo(cx - bw + 6 * u, y1 - 10 * u, cx - tw - 2 * u, lerp(y0, y1, 0.55), cx - tw - 1 * u, y0 + rr0);
      ctx.quadraticCurveTo(cx - tw, y0, cx - tw + rr0, y0); ctx.closePath();
    };
    const hg = ctx.createLinearGradient(cx - bw, 0, cx + bw, 0);
    hg.addColorStop(0, '#B9845A'); hg.addColorStop(0.35, '#A06D45'); hg.addColorStop(1, '#6E4528');
    body(); paint(ctx, hg, '#4E2F18', 1.8 * u);
    ctx.save(); body(); ctx.clip();
    // a lighter moulding along the foot and fine grain
    oval(ctx, cx, y1 - 2 * u, bw * 1.02, 9 * u, null, 'rgba(255,220,170,0.35)', 2 * u);
    ctx.strokeStyle = 'rgba(70,40,20,0.22)'; ctx.lineWidth = 1 * u;
    for (let i = 0; i < 5; i++) { const x = cx - bw * 0.8 + i * bw * 0.4; ctx.beginPath(); ctx.moveTo(x, y0 + 4 * u); ctx.quadraticCurveTo(x + 8 * u, lerp(y0, y1, 0.5), x - 2 * u, y1 - 4 * u); ctx.stroke(); }
    ctx.restore();
    // the brass collar round the neck of the glass: a ring seen from above, so its edges are arcs
    // (the front lower in the middle) and its opening is a real hole. The glass goes down into it:
    // the ring's top face is hidden behind the glass, the neck runs on below its own end into the
    // hole and disappears under the front lip; dark gaps of the hole on both sides of it, and a
    // fine soft shade on the glass just above the lip
    const w1 = nw * 0.93, arc = (y, sag, from, to) => { for (let i = 0; i <= 24; i++) { const k = lerp(from, to, i / 24); ctx.lineTo(cx + cw * k, y + sag * Math.sqrt(Math.max(0, 1 - k * k))); } };
    const hole = () => { ctx.beginPath(); ctx.ellipse(cx, cy0, nn, en, 0, 0, TAU); };
    const stub = (c) => c.rect(cx - w1, yNeck - 3 * u, w1 * 2, cy0 + en + 5 * u - yNeck);
    ctx.save();
    ctx.beginPath(); ctx.rect(cx - cw - 4 * u, cy0 - ev - 4 * u, (cw + 4 * u) * 2, ev * 2 + 8 * u); this._glass(ctx, 0, true); ctx.clip('evenodd');
    ctx.beginPath(); ctx.ellipse(cx, cy0, cw, ev, 0, 0, TAU); ctx.moveTo(cx + nn, cy0); ctx.ellipse(cx, cy0, nn, en, 0, 0, TAU);
    ctx.fillStyle = vgrad(ctx, cy0 - ev, cy0 + ev, '#9C7128', '#E6C373'); ctx.fill('evenodd');
    ctx.beginPath(); ctx.ellipse(cx, cy0, cw, ev, 0, Math.PI, TAU); paint(ctx, null, '#7A5418', 1.2 * u);
    ctx.restore();
    // the glass's own dark outline where it stands in front of the ring
    ctx.save(); ctx.beginPath(); ctx.rect(cx - cw, cy0 - ev - 4 * u, cw * 2, yNeck - cy0 + ev + 4 * u); ctx.clip();
    this._glass(ctx, -2 * u); paint(ctx, null, 'rgba(14,20,56,0.7)', 2.4 * u);
    ctx.restore();
    // the hole: dark wherever the glass is not; the neck going on down into it, darker deeper in
    // (from a little above its end: the glass's straight bottom edge never shows)
    ctx.save(); hole(); ctx.clip();
    ctx.beginPath(); ctx.rect(cx - cw, cy0 - ev, cw * 2, ev * 2); this._glass(ctx, 0, true); stub(ctx);
    ctx.fillStyle = vgrad(ctx, cy0 - en, cy0 + en, '#2E1E08', '#5A3C12'); ctx.fill('evenodd');
    // (the stub: ice glass in the same colour as the snow glass above it, not a blue pool of water; a soft light band down its
    // middle where the round neck catches the light; no gold glints on it: on pale ice they read as stray marks)
    ctx.beginPath(); stub(ctx); ctx.fillStyle = vgrad(ctx, yNeck - 3 * u, cy0 + en, '#DCE7F6', '#D2DEEE'); ctx.fill();
    const gxS = ctx.createLinearGradient(cx - w1, 0, cx + w1, 0);
    // (two glints off-centre, one each side: a curved glass cylinder, not a water surface)
    gxS.addColorStop(0, 'rgba(230,243,255,0)');
    gxS.addColorStop(0.18, 'rgba(238,247,255,0.16)');
    gxS.addColorStop(0.26, 'rgba(245,252,255,0.28)');
    gxS.addColorStop(0.34, 'rgba(238,247,255,0.10)');
    gxS.addColorStop(0.5, 'rgba(240,250,255,0.04)');
    gxS.addColorStop(0.66, 'rgba(238,247,255,0.10)');
    gxS.addColorStop(0.74, 'rgba(245,252,255,0.28)');
    gxS.addColorStop(0.82, 'rgba(238,247,255,0.16)');
    gxS.addColorStop(1, 'rgba(230,243,255,0)');
    ctx.beginPath(); stub(ctx); ctx.fillStyle = gxS; ctx.fill();
    // (a rim of light where the glass globe goes on down into the neck: no hard edge of snow over the stub)
    {
      const rimG = ctx.createLinearGradient(cx, cy0 - en, cx, cy0 - en + 6 * u);
      rimG.addColorStop(0, 'rgba(220,240,255,0.85)');
      rimG.addColorStop(0.5, 'rgba(200,230,255,0.40)');
      rimG.addColorStop(1, 'rgba(200,230,255,0)');
      ctx.save();
      ctx.beginPath(); stub(ctx); ctx.clip();
      ctx.fillStyle = rimG;
      ctx.fillRect(cx - w1, cy0 - en, 2 * w1, 6 * u);
      ctx.restore();
    }
    // (and light along the stub's two sides, where the round glass turns away: it wraps round)
    {
      const rrG = ctx.createRadialGradient(cx, cy0, nn * 0.75, cx, cy0, nn * 1.05);
      rrG.addColorStop(0, 'rgba(200,230,255,0)');
      rrG.addColorStop(1, 'rgba(220,240,255,0.45)');
      ctx.save();
      ctx.beginPath(); stub(ctx); ctx.clip();
      ctx.fillStyle = rrG;
      ctx.fillRect(cx - w1 - 4 * u, cy0 - en, 2 * (w1 + 4 * u), 2 * en + 4 * u);
      ctx.restore();
    }
    // (the ice-blue neck glow painted directly into the hole ellipse — no stub clip —
    // so its top edge follows the ellipse curve and softens the hard snow-to-stub boundary)
    {
      const necG = ctx.createLinearGradient(cx, cy0 - en, cx, cy0 - en + 10 * u);
      necG.addColorStop(0, 'rgba(220,240,255,0.70)');
      necG.addColorStop(1, 'rgba(220,240,255,0)');
      ctx.fillStyle = necG;
      ctx.fillRect(cx - nn, cy0 - en, nn * 2, 10 * u);
    }
    // (last: its top fades into the snow-lit glass colour above it, so the hole's back edge
    // does not read as a water line)
    {
      const fadeH = en * 0.60;
      const fadeG = ctx.createLinearGradient(cx, cy0 - en, cx, cy0 - en + fadeH);
      fadeG.addColorStop(0, 'rgba(220,235,250,0.95)');
      fadeG.addColorStop(0.4, 'rgba(218,232,248,0.55)');
      fadeG.addColorStop(1, 'rgba(217,230,247,0)');
      ctx.save();
      ctx.beginPath(); stub(ctx); ctx.clip();
      ctx.fillStyle = fadeG;
      ctx.fillRect(cx - nn, cy0 - en, nn * 2, fadeH);
      ctx.restore();
    }
    // (and very last, the top of the stub in the snow glass colour itself, solid at the hole's back
    // edge and gone a fifth of the way down: no arc or step in tone where the stub begins)
    {
      const yT = Math.max(yNeck - 3 * u, cy0 - en), topH = 0.22 * (cy0 + en - yT);
      const topG = ctx.createLinearGradient(cx, yT, cx, yT + topH);
      topG.addColorStop(0, 'rgba(217,230,246,1)');
      topG.addColorStop(1, 'rgba(217,230,246,0)');
      ctx.save();
      ctx.beginPath(); stub(ctx); ctx.clip();
      ctx.fillStyle = topG;
      ctx.fillRect(cx - nn, yT, nn * 2, topH);
      ctx.restore();
    }
    ctx.restore();
    // (and over the hole's back edge itself, in the same glass colour: the clip's soft edge
    // otherwise lets a hair of the dark hole through)
    ctx.beginPath(); ctx.ellipse(cx, cy0, nn, en, 0, Math.PI + 0.12, TAU - 0.12); paint(ctx, null, 'rgba(217,230,247,0.95)', 1.4 * u);
    // the soft shade on the glass just above the front lip
    ctx.save(); hole(); ctx.clip();
    for (const [dy, lw, al] of [[-4.4, 5, 0.05], [-3.2, 3, 0.09], [-2, 1.4, 0.14]]) { ctx.beginPath(); ctx.ellipse(cx, cy0 + dy * u, nn, en, 0, 0.05, Math.PI - 0.05); paint(ctx, null, `rgba(14,20,56,${al})`, lw * u); }
    // (and over them, the bottom of the stub in the snow glass colour, solid at the front lip and gone
    // a fifth of the way up, following the lip's curve: the front wall's curved edges no longer read
    // as the rings of a shallow dish of water)
    {
      const yT = Math.max(yNeck - 3 * u, cy0 - en), botH = Math.max(0.22 * (cy0 + en - yT), 9 * u), N = 12;
      ctx.fillStyle = 'rgba(217,230,246,0.35)';
      for (let k = 1; k <= N; k++) {
        ctx.beginPath(); ctx.rect(cx - nn, cy0 - en, nn * 2, en * 2 + u); ctx.ellipse(cx, cy0 - botH * k / N, nn, en, 0, 0, TAU); ctx.fill('evenodd');
      }
    }
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(cx, cy0, nn, en, 0, 0, Math.PI); paint(ctx, null, 'rgba(90,60,16,0.8)', 1.2 * u);
    ctx.beginPath(); ctx.moveTo(cx - cw, cy0); arc(cy0, ev, -1, 1); ctx.lineTo(cx + cw, cy1); arc(cy1, ev, 1, -1); ctx.closePath();
    paint(ctx, vgrad(ctx, cy0, cy1 + ev, '#F6D98A', '#B98A2E'), '#7A5418', 1.6 * u);
    ctx.beginPath(); arc(cy0 + 3.5 * u, ev, -1 + 5 * u / cw, 0.25); paint(ctx, null, 'rgba(255,250,220,0.8)', 1.6 * u);
    // the brass plate: "Třes, třes!" with an arrow to each side
    // (on the wood under the front of the collar)
    const fsz = Math.round(13 * u), label = SX_TEXT.shakeNow;
    ctx.font = `900 ${fsz}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const as = 9 * u, ph = 22 * u, py = Math.min(lerp(cy1 + ev, y1, 0.5) - ph / 2 + 1 * u, y1 - ph - 3 * u), mid = py + ph / 2, tw0 = ctx.measureText(label).width;
    const pw = Math.min(tw0 + as * 2 * 2 + 30 * u, (tw + (bw - tw) * 0.5) * 2 - 14 * u), px = cx - pw / 2;
    box(ctx, px, py, pw, ph, ph * 0.3, vgrad(ctx, py, py + ph, '#FBE3A0', '#D8A94A'), '#8A5E16', 1.4 * u);
    box(ctx, px + 2.5 * u, py + 2.5 * u, pw - 5 * u, ph - 5 * u, ph * 0.22, null, 'rgba(138,94,22,0.45)', 0.9 * u);
    ctx.fillStyle = '#5A3608'; ctx.fillText(label, cx, mid + 0.5 * u);
    const al = px + 9 * u + as, ar = px + pw - 9 * u - as;
    this._arrow(ctx, al - as * 0.2, mid, -1, as, '#7A4E12');
    this._arrow(ctx, ar + as * 0.2, mid, 1, as, '#7A4E12');
    this.plate = { x: px, y: py, w: pw, h: ph, al: al - as * 0.2, ar: ar + as * 0.2, as };
  }

  // (the stand with its plate: no bubble over it)
  keepOut() { const g = this.g; return [{ x: 0, y: g.H - this.base, w: g.W, h: this.base }]; }
  state() { const G = this.gl; return { phase: this.phase, t: this.t, dir: this.dir, glass: { cx: G.cx, cy: G.cy, rx: G.rx, ry: G.ry, p: G.p, yTop: G.yTop, yNeck: G.yNeck, nw: G.nw }, base: this.base, flakes: this.snow.length, burst: this.burst.filter(f => f.life > 0).length, big: this.big.length, stats: { ...this.stats } }; }
};
addSfx('sxRattle', (ac, tone, noise) => { for (let i = 0; i < 6; i++) noise({ dur: 0.05, vol: 0.07, freq: 2400 + (i % 2) * 900, at: i * 0.22 }); });
addSfx('sxShake', (ac, tone, noise) => { for (let i = 0; i < 5; i++) { noise({ dur: 0.1, vol: 0.14, freq: 1100 + i * 300, at: i * 0.14 }); tone({ f0: 240 - i * 20, f1: 150, dur: 0.1, vol: 0.08, type: 'triangle', at: i * 0.14 }); } tone({ f0: 1568, f1: 2093, dur: 0.5, vol: 0.05, type: 'triangle', at: 0.2 }); });

// ═════════════════════════ T7: Stínové divadlo ═════════════════════════
// A lit sheet hangs in the attic and everybody behind it is only a shadow. Some shadows are no
// hamsters at all: a teapot, a slipper, a cactus and a ball of wool, each with a joke of its own.
const SHADE = '#3E2F58';

// Flat shapes in one colour; (x, y) = middle of the base, s = about a hamster's radius, k: 0…1 the joke being played
const SHADOW_PROPS = {
  teapot(c, x, y, s, k) {
    const hop = Math.sin(k * Math.PI) * s * 0.3;
    oval(c, x, y - s * 0.62, s * 0.86, s * 0.62, SHADE);
    c.beginPath(); c.moveTo(x + s * 0.6, y - s * 0.5); c.quadraticCurveTo(x + s * 1.15, y - s * 0.6, x + s * 1.3, y - s * 1.25); c.lineTo(x + s * 1.02, y - s * 1.22); c.quadraticCurveTo(x + s * 0.95, y - s * 0.9, x + s * 0.6, y - s * 0.86); c.closePath(); c.fillStyle = SHADE; c.fill();
    c.beginPath(); c.ellipse(x - s * 0.9, y - s * 0.66, s * 0.34, s * 0.4, 0, 0, TAU); paint(c, null, SHADE, s * 0.16);
    box(c, x - s * 0.5, y - s * 0.1, s, s * 0.1, s * 0.04, SHADE);
    oval(c, x, y - s * 1.22 - hop, s * 0.5, s * 0.13, SHADE); disc(c, x, y - s * 1.4 - hop, s * 0.13, SHADE);
    if (k > 0) for (let i = 0; i < 3; i++) disc(c, x + s * 1.3 + i * s * 0.16, y - s * 1.4 - k * s * (0.5 + i * 0.25), s * (0.1 + i * 0.05) * (1 - k), 'rgba(62,47,88,0.42)');   // (steam: a paler shadow)
  },
  slipper(c, x, y, s, k) {
    c.save(); c.translate(x, y); c.rotate(-Math.sin(k * Math.PI) * 0.5); c.translate(0, -Math.sin(k * Math.PI) * s * 0.4);
    c.fillStyle = SHADE;
    // a thick sole, an open heel and a round toe cap with a pompom
    c.beginPath(); c.moveTo(-s * 0.95, -s * 0.14); c.quadraticCurveTo(-s * 1.02, -s * 0.46, -s * 0.72, -s * 0.44); c.lineTo(-s * 0.2, -s * 0.4);
    c.quadraticCurveTo(-s * 0.12, -s * 1.22, s * 0.52, -s * 1.12); c.quadraticCurveTo(s * 1.24, -s * 0.98, s * 1.14, -s * 0.2); c.quadraticCurveTo(s * 1.1, 0, s * 0.88, 0); c.lineTo(-s * 0.8, 0); c.quadraticCurveTo(-s * 0.94, 0, -s * 0.95, -s * 0.14); c.closePath(); c.fill();
    disc(c, s * 0.3, -s * 1.3, s * 0.27, SHADE);
    c.restore();
  },
  cactus(c, x, y, s, k) {
    const w = Math.sin(k * Math.PI * 4) * 0.08 * (1 - k);
    c.save(); c.translate(x, y); c.rotate(w); c.fillStyle = SHADE;
    c.beginPath(); c.moveTo(-s * 0.55, -s * 0.5); c.lineTo(s * 0.55, -s * 0.5); c.lineTo(s * 0.42, 0); c.lineTo(-s * 0.42, 0); c.closePath(); c.fill();
    box(c, -s * 0.64, -s * 0.6, s * 1.28, s * 0.16, s * 0.05, SHADE);
    box(c, -s * 0.3, -s * 1.75, s * 0.6, s * 1.25, s * 0.3, SHADE);
    c.lineCap = 'round'; c.strokeStyle = SHADE; c.lineWidth = s * 0.3;
    c.beginPath(); c.moveTo(-s * 0.3, -s * 0.95); c.lineTo(-s * 0.72, -s * 0.95); c.lineTo(-s * 0.72, -s * 1.3); c.stroke();
    c.beginPath(); c.moveTo(s * 0.3, -s * 1.1); c.lineTo(s * 0.7, -s * 1.1); c.lineTo(s * 0.7, -s * 1.5); c.stroke();
    c.lineWidth = s * 0.045;
    for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.1 + i * 0.133), px = Math.cos(a) * s * 0.3, py = -s * 1.45 + Math.sin(a) * s * 0.3; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(a) * s * (0.16 + k * 0.12), py + Math.sin(a) * s * (0.16 + k * 0.12)); c.stroke(); }
    c.restore();
  },
  wool(c, x, y, s, k) {
    const roll = Math.sin(k * Math.PI) * s * 0.5;
    c.save(); c.translate(x + roll, y - s * 0.72); c.rotate(roll / (s * 0.7));
    disc(c, 0, 0, s * 0.72, SHADE);
    c.lineCap = 'round'; c.strokeStyle = SHADE; c.lineWidth = s * 0.07;
    c.beginPath(); c.moveTo(-s * 0.95, s * 0.5); c.lineTo(s * 0.5, -s * 1.15); c.moveTo(s * 0.95, s * 0.5); c.lineTo(-s * 0.5, -s * 1.15); c.stroke();
    disc(c, s * 0.5, -s * 1.15, s * 0.08, SHADE); disc(c, -s * 0.5, -s * 1.15, s * 0.08, SHADE);
    c.restore();
    c.strokeStyle = SHADE; c.lineWidth = s * 0.06; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x + roll - s * 0.5, y - s * 0.12); c.bezierCurveTo(x - s * 1.0, y + s * 0.1, x - s * 1.1, y - s * 0.3, x - s * 1.45, y - s * 0.02); c.stroke();
  },
};
const PROP_SFX = { teapot: 'sxWhistle', slipper: 'boing', cactus: 'sxPrick', wool: 'bonk' };

// A shadow (a hamster or a thing): drawn as ever into a spare canvas, filled there with the colour
// of a shadow and put on the screen. Hamsters and things go the same way, so their edges are alike.
let shadeCv = null;
const shadeRes = (g) => (g.dpr > 1.5 ? g.dpr / 2 : g.dpr);
function shadeBox(ctx, g, x0, y0, w, hh, draw, feet) {
  // (The spare canvas is just big enough: filling it is what a shadow costs. On a dense screen it
  // has half the screen's pixels each way, a shadow on a sheet is soft.)
  const res = shadeRes(g), pw = Math.ceil(w * res), ph = Math.ceil(hh * res);
  if (!shadeCv) shadeCv = document.createElement('canvas');
  if (shadeCv.width < pw || shadeCv.height < ph) { shadeCv.width = Math.max(shadeCv.width, pw); shadeCv.height = Math.max(shadeCv.height, ph); }   // (a new canvas is 300 × 150: both sides count)
  const oc = shadeCv.getContext('2d');
  oc.setTransform(1, 0, 0, 1, 0, 0); oc.globalCompositeOperation = 'source-over'; oc.globalAlpha = 1; oc.clearRect(0, 0, pw, ph);
  oc.setTransform(res, 0, 0, res, -x0 * res, -y0 * res);
  draw(oc);
  // (below `feet` the picture's own soft contact shade is cut away: a shadow on the sheet throws none)
  if (feet !== undefined) { const fy = Math.max(0, Math.floor((feet - y0) * res)); cutFaint(shadeCv, 0, fy, pw, ph - fy); }
  oc.setTransform(1, 0, 0, 1, 0, 0); oc.globalCompositeOperation = 'source-in'; oc.fillStyle = SHADE; oc.fillRect(0, 0, pw, ph);
  ctx.drawImage(shadeCv, 0, 0, pw, ph, x0, y0, pw / res, ph / res);
}
function asShadow(ctx, g, h, draw) {
  const pad = h.radius * 1.6;
  shadeBox(ctx, g, h.x - pad, h.y - h.lift - pad, pad * 2, pad * 2, draw, h.y - h.lift + h.radius * 0.5);
}

// How far a hamster's shadow reaches from the middle of its body (h.y − 0.2 R) every 10°, in R,
// measured over every pose of the level (r4.s7measure.js) and made the same both ways round
const REACH = [1.18, 1.24, 1.59, 1.55, 1.44, 1.27, 1.13, 1.05, 1.02, 0.97, 1.02, 1.05, 1.13, 1.27, 1.44, 1.55, 1.59, 1.24, 1.18, 1.24, 1.24, 1.24, 1.25, 1.27, 1.39, 1.42, 1.28, 1.24, 1.28, 1.42, 1.39, 1.27, 1.25, 1.24, 1.24, 1.24];

// The ground under a thing's shadow, as a table of distances: how far every spot round the thing
// is from its outline (the spout, the handle, the needles and the yarn included), in pixels,
// less than 0 inside it. One cell is two pixels.
let fieldCv = null;
function distField(p, R) {
  const s = p.s, M = R * 2.6, c = 2;
  const x0 = p.x - s * 1.7 - M, y0 = p.y - s * 2.1 - M, w = s * 3.4 + M * 2, h = s * 2.4 + M * 2;
  const nx = Math.ceil(w / c), ny = Math.ceil(h / c);
  // (one canvas for every table: a new one would set up its readable pixels each time)
  fieldCv ||= document.createElement('canvas');
  if (fieldCv.width < nx || fieldCv.height < ny) { fieldCv.width = Math.max(fieldCv.width, nx); fieldCv.height = Math.max(fieldCv.height, ny); }
  const cx = fieldCv.getContext('2d', { willReadFrequently: true });
  cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.clearRect(0, 0, nx, ny);
  cx.save();
  cx.setTransform(1 / c, 0, 0, 1 / c, -x0 / c, -y0 / c);
  SHADOW_PROPS[p.kind](cx, p.x, p.y, s, 0);
  cx.restore();
  const a = cx.getImageData(0, 0, nx, ny).data, inS = new Uint8Array(nx * ny);
  // (and the box of the cells inside the thing, one cell of light round it)
  let i0 = nx, j0 = ny, i1 = 0, j1 = 0;
  for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) {
    if (a[k * 4 + 3] <= 40) continue;
    inS[k] = 1;
    if (i < i0) i0 = i; if (i >= i1) i1 = i + 1; if (j < j0) j0 = j; if (j >= j1) j1 = j + 1;
  }
  // (squared Euclidean distances, Felzenszwalb & Huttenlocher, once to the thing and once to the
  // light, each over the box [bi, bi + bw) × [bj, bj + bh) of the table: inside the thing the
  // nearest light is never further than the ring round its box)
  const n = Math.max(nx, ny), v = new Int32Array(n), z = new Float64Array(n + 1), d = new Float64Array(n), q = new Float64Array(n);
  const edt = (on, bi, bj, bw, bh) => {
    const INF = 1e9, f = new Float64Array(bw * bh);
    for (let j = 0; j < bh; j++) for (let i = 0, k = (j + bj) * nx + bi; i < bw; i++, k++) f[j * bw + i] = inS[k] === on ? 0 : INF;
    // (one row or column: cells at0, at0 + step, …)
    const pass = (len, at0, step) => {
      for (let i = 0; i < len; i++) q[i] = f[at0 + i * step];
      let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
      for (let i = 1; i < len; i++) {
        let s2 = ((q[i] + i * i) - (q[v[k]] + v[k] * v[k])) / (2 * i - 2 * v[k]);
        while (s2 <= z[k]) { k--; s2 = ((q[i] + i * i) - (q[v[k]] + v[k] * v[k])) / (2 * i - 2 * v[k]); }
        k++; v[k] = i; z[k] = s2; z[k + 1] = INF;
      }
      k = 0;
      for (let i = 0; i < len; i++) { while (z[k + 1] < i) k++; d[i] = (i - v[k]) * (i - v[k]) + q[v[k]]; }
      for (let i = 0; i < len; i++) f[at0 + i * step] = d[i];
    };
    // (a column with nothing to measure to stays at INF: only the thing's columns, to the thing)
    for (let x = 0; x < bw; x++) if (on === 0 || (x + bi >= i0 && x + bi < i1)) pass(bh, x, bw);
    for (let y = 0; y < bh; y++) pass(bw, y * bw, 1);
    return f;
  };
  const D = new Float32Array(nx * ny);
  if (i1 <= i0) return { at: () => M, x0, y0, x1: x0 + w, y1: y0 + h, M };
  const out = edt(1, 0, 0, nx, ny);
  const ci = Math.max(0, i0 - 1), cj = Math.max(0, j0 - 1), cw = Math.min(nx, i1 + 1) - ci, ch = Math.min(ny, j1 + 1) - cj, inn = edt(0, ci, cj, cw, ch);
  for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) {
    D[k] = inS[k] ? -(Math.sqrt(inn[(j - cj) * cw + i - ci]) - 0.5) * c : (Math.sqrt(out[k]) - 0.5) * c;
  }
  const at = (x, y) => {
    const i = Math.floor((x - x0) / c), j = Math.floor((y - y0) / c);
    if (i < 0 || j < 0 || i >= nx || j >= ny) return M;
    return D[j * nx + i];
  };
  return { at, x0, y0, x1: x0 + w, y1: y0 + h, M };
}

MODES.shadow = class {
  constructor(g) {
    this.g = g; this.props = []; this.chat = 4; this.fields = null; this.was = new Map();
    this.stats = { propTaps: 0, revealed: 0, silhouettes: 0, nudged: 0, hops: 0, detours: 0 };
    this._place();
  }
  _place() {
    const g = this.g, u = g.u, s = g.hamR * 0.9;
    const kinds = ['teapot', 'slipper', 'cactus', 'wool'].slice(0, g.W * (g.H - g.floorY) < 190000 ? 3 : 4);
    g.structures = g.structures.filter(q => q.type !== 'sxprop');
    const sp = floorSpots(g, kinds.length, s * 1.6, g.level.num);
    const old = this.props;
    this.props = kinds.map((kind, i) => {
      const x = sp[i].x, y = sp[i].y + s * 0.6, top = kind === 'cactus' ? 1.85 : kind === 'wool' ? 1.5 : 1.5;
      const p = { type: 'sxprop', kind, x, y, s, k: 0, said: old[i] ? old[i].said : 0, sortY: y, bbox: { x: x - s * 1.3, y: y - s * top, w: s * 2.6, h: s * top },
        draw: (ctx) => this._drawProp(ctx, p) };
      g.structures.push(p);
      return p;
    });
    this.fields = null; this.pics = {};
  }
  relayout() { this._place(); }
  // a thing is a shadow made exactly as a hamster's is (the same soft edge): still, it is stamped from a picture of its own
  _drawProp(ctx, p) {
    const g = this.g, s = p.s, x0 = Math.floor(p.x - s * 1.8), y0 = Math.floor(p.y - s * 2.6), w = Math.ceil(s * 3.6) + 2, h = Math.ceil(s * 2.9) + 2;
    const k = p.k > 0 ? 1 - p.k : 0;
    if (k > 0 || g.sim) { if (!g.sim) shadeBox(ctx, g, x0, y0, w, h, (c) => SHADOW_PROPS[p.kind](c, p.x, p.y, s, k)); return; }
    // (at rest it is one colour already: its picture is made at the hamsters' resolution and stamped)
    const res = shadeRes(g);
    still(ctx, this.pics, p.kind, `${x0}|${y0}|${res}`, res, x0, y0, w, h, (c) => SHADOW_PROPS[p.kind](c, p.x, p.y, s, 0));
  }

  // How close a hamster standing at (x, y) comes to the nearest thing, outline to outline (px),
  // and which way is out: the slope of the ground table at its closest point
  get GAP() { return Math.max(11, 11 * this.g.u); }
  _clear(h, x, y) {
    const R = h.radius, cy = y - h.lift - R * 0.2;
    if (!this.fields) this.fields = this.props.map(p => distField(p, this.g.hamR));
    let best = 1e9, bx = 0, by = 0, bf = null;
    for (const f of this.fields) {
      if (x + R * 1.6 < f.x0 || x - R * 1.6 > f.x1 || cy + R * 1.4 < f.y0 || cy - R * 1.6 > f.y1) continue;
      for (let i = 0; i < 36; i++) {
        const a = i * Math.PI / 18, px = x + Math.cos(a) * REACH[i] * R, py = cy + Math.sin(a) * REACH[i] * R, d = f.at(px, py);
        if (d < best) { best = d; bx = px; by = py; bf = f; }
      }
      // (the middle too: a hamster put down right on a thing has its outline round the thing)
      const d = f.at(x, cy) - R * 0.6;
      if (d < best) { best = d; bx = x; by = cy; bf = f; }
    }
    if (!bf) return { d: 1e9, nx: 0, ny: 0 };
    const e = 3, gx = bf.at(bx + e, by) - bf.at(bx - e, by), gy = bf.at(bx, by + e) - bf.at(bx, by - e), l = Math.hypot(gx, gy);
    return l > 1e-6 ? { d: best, nx: gx / l, ny: gy / l } : { d: best, nx: Math.sign(x - (bf.x0 + bf.x1) / 2) || 1, ny: 0 };
  }
  // the nearest spot from (x, y) where a hamster stands clear of every thing (rings of 16 tries, 4 units apart)
  _free(h, x, y, want) {
    const u = this.g.u, c0 = this._clear(h, x, y);
    if (c0.d >= want) return { x, y, d: c0.d };
    for (let r = 4 * u; r < 200 * u; r += 4 * u) {
      let best = null;
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8, p = h._fit(x + Math.cos(a) * r, y + Math.sin(a) * r);
        if (Math.hypot(p.x - x, p.y - y) < r * 0.8) continue;   // (against the edge of the floor)
        const c = this._clear(h, p.x, p.y);
        if (c.d >= want && (!best || Math.hypot(p.x - x, p.y - y) < best.r)) best = { x: p.x, y: p.y, d: c.d, r: Math.hypot(p.x - x, p.y - y) };
      }
      if (best) return best;
    }
    return { x, y, d: c0.d };
  }
  // Nobody starts in another one's shadow (two silhouettes run into one dark blot, on a phone
  // most often): whoever stands closer than 1.8 R to another is moved 1.9 R away from where he
  // stands, the one with the higher id, the way that is clear of everybody and of every thing.
  // (Only when the game begins: once they walk, they meet and part as they like.)
  _spread() {
    const g = this.g, hs = g.hamsters.filter(h => this._moving(h)), near = (a, x, y) => hs.some(o => o !== a && Math.hypot(o.x - x, o.y - y) < o.radius * 1.8);
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (const h of hs.slice().sort((a, b) => b.id - a.id)) {
        if (!hs.some(o => o.id < h.id && Math.hypot(o.x - h.x, o.y - h.y) < h.radius * 1.8)) continue;
        const R = h.radius, a0 = rnd(h.id * 41 + pass * 7 + (g.level.num || 0)) * TAU;
        // (1.9 R first; on a crowded phone floor, where that ring is taken, a little further out)
        ring: for (let d = 1.9; d < 6; d += 0.6) for (let i = 0; i < 24; i++) {
          const a = a0 + i * TAU / 24, p = h._fit(h.x + Math.cos(a) * R * d, h.y + Math.sin(a) * R * d);
          if (near(h, p.x, p.y) || this._clear(h, p.x, p.y).d < this.GAP) continue;
          h.x = h.targetX = p.x; h.y = h.targetY = p.y; moved = true;
          break ring;
        }
      }
      if (!moved) break;
    }
  }
  _moving(h) { const st = h.state; return !(h === this.g.grabbedHamster || st === 'grabbed' || st === 'home' || st === 'fly' || st === 'hiding' || st === 'carried' || !h.isVisible()); }

  start() {
    const g = this.g, mode = this;
    // nobody starts touching a thing: everybody is put where the light shows round him
    for (const h of g.hamsters) if (this._moving(h)) { const p = this._free(h, h.x, h.y, this.GAP + 6 * g.u); h.x = p.x; h.y = p.y; }
    this._spread();
    for (const h of g.hamsters) {
      const drag = h.drag.bind(h);
      h.drag = (x, y) => { h._nat = { x, y }; const o = h._aside; drag(x + (o ? o.dx : 0), y + (o ? o.dy : 0)); };
    }
    if (g.sim) return;
    for (const h of g.hamsters) {
      const draw = h.draw.bind(h);
      // behind the sheet only the outline shows
      h.draw = (ctx, outfit, scale = 1) => {
        if (h.state === 'grabbed' || h.state === 'home') return draw(ctx, outfit, scale);
        asShadow(ctx, g, h, (oc) => draw(oc, outfit, scale));
        mode.stats.silhouettes++;
      };
      h.drawGlow = () => {};   // no golden halo: it would give the shadow away
      h.noShadow = true;       // and no shadow on the floor: a shadow on the sheet throws none
    }
  }

  update(dt) {
    const g = this.g;
    for (const p of this.props) if (p.k > 0) p.k = Math.max(0, p.k - dt / 0.7);
    this._steer(dt);
    if (!g.sim && (this.chat -= dt) <= 0) {
      this.chat = 6 + Math.random() * 5;
      const free = g.hamsters.filter(h => h.free);
      if (free.length) g.say(pick(free), 'shadow');
    }
  }
  // Two shadows in one blob cannot be told apart, and a shadow cut in two is no hamster: so every
  // hamster keeps the lit sheet between itself and every thing. A walker heading into a thing goes
  // round it, a hamster nudged against one slides along it, and one put down on a thing hops off.
  _steer(dt) {
    const g = this.g, u = g.u, gap = this.GAP, held = g.grabbedHamster;
    // the hamster in the hand hangs a little aside while it is over a thing, so it is never put down on one
    // (see the drag set up in start: the offset is added where the hand puts it)
    if (held && held.state === 'grabbed' && held._nat) {
      const o = held._aside || (held._aside = { dx: 0, dy: 0, x: -1e9, y: -1e9, tx: 0, ty: 0 }), nx = held._nat.x, ny = held._nat.y;
      if (Math.abs(nx - o.x) + Math.abs(ny - o.y) > 3 * u) {
        o.x = nx; o.y = ny;
        // (the side it hangs to stays the same while that is still clear)
        const kp = held._fit(nx + o.tx, ny + o.ty), keep = (o.tx || o.ty) && Math.abs(kp.x - nx - o.tx) + Math.abs(kp.y - ny - o.ty) < 1 && this._clear(held, kp.x, kp.y).d >= gap + 2 * u && Math.hypot(o.tx, o.ty) < 160 * u;
        if (this._clear(held, nx, ny).d >= gap + 6 * u || this._overHome(nx, ny)) o.tx = o.ty = 0;
        else if (!keep) { const q = this._free(held, nx, ny, gap + 6 * u); o.tx = q.x - nx; o.ty = q.y - ny; }
      }
      const k = Math.min(1, dt * 12);
      o.dx += (o.tx - o.dx) * k; o.dy += (o.ty - o.dy) * k;
    } else for (const h of g.hamsters) if (h._aside) h._aside = null;
    for (const h of g.hamsters) {
      const was = this.was.get(h);
      this.was.set(h, h.state);
      if (!this._moving(h)) continue;
      // where it is going: never into a thing
      if (h.targetX !== undefined && (h._tx !== h.targetX || h._ty !== h.targetY)) {
        const c = this._clear(h, h.targetX, h.targetY);
        if (c.d < gap + 4 * u) { const p = this._free(h, h.targetX, h.targetY, gap + 8 * u); h.targetX = p.x; h.targetY = p.y; }
        h._tx = h.targetX; h._ty = h.targetY;
      }
      let c = this._clear(h, h.x, h.y);
      if (c.d >= gap) continue;
      const pen = gap - c.d;
      if (was === 'grabbed' && pen > 6 * u) {
        // just put down on a thing: a hop off it, to the nearest clear spot
        const p = this._free(h, h.x, h.y, gap + 8 * u);
        h.state = 'wander'; h.launch(p.x, p.y, { T: 0.28, H: 14, next: 'wander' });
        this.stats.hops++;
        continue;
      }
      let f = null;
      if (pen <= 12 * u) {
        // out along the slope: a nudge of a few pixels (unless the edge of the floor is in the way)
        f = h._fit(h.x + c.nx * pen, h.y + c.ny * pen);
        if (this._clear(h, f.x, f.y).d < gap - 2 * u) f = null;
      }
      if (!f) {
        // deep in (pushed there by somebody): a quick slide to the nearest clear spot
        const q = this._free(h, h.x, h.y, gap + 4 * u), dx = q.x - h.x, dy = q.y - h.y, l = Math.hypot(dx, dy), st = Math.min(l, 360 * u * dt);
        f = l > 0 ? h._fit(h.x + dx / l * st, h.y + dy / l * st) : { x: h.x, y: h.y };
      }
      h.x = f.x; h.y = f.y; this.stats.nudged++;
      // head-on into it: round it, on the side of the goal
      const tx = h.targetX - h.x, ty = h.targetY - h.y, tl = Math.hypot(tx, ty);
      if (tl > 8 && pen <= 6 * u && (tx * c.nx + ty * c.ny) / tl < -0.35) {
        let sx = -c.ny, sy = c.nx;
        if (sx * tx + sy * ty < 0) { sx = -sx; sy = -sy; }
        const sp = Math.max(h.speed || 0, 60 * u) * dt;
        f = h._fit(h.x + sx * sp, h.y + sy * sp);
        c = this._clear(h, f.x, f.y);
        if (c.d >= gap - 1) { h.x = f.x; h.y = f.y; this.stats.detours++; }
      }
    }
  }
  onGrab(h) { this._out(h); }
  // (over the home a hamster is let go into it: it never hangs aside there)
  _overHome(x, y) {
    const g = this.g, hm = g.home, m = 14 * g.u;
    return x >= hm.x - m && x <= hm.x + hm.w + m && y >= hm.y - m - (g.hasLid ? 16 * g.u : 0) && y <= hm.y + hm.h + m;
  }
  // Let go over a thing: it is put down where it hangs aside (still in the hand, before the game drops it)
  pointerUp() {
    const g = this.g, h = g.grabbedHamster;
    if (!h || h.state !== 'grabbed' || !h._nat || this._overHome(h.x, h.y)) return;
    // (where it will stand: the game puts it on the floor first)
    const want = this.GAP + 2 * g.u, p = h._fit(h.x, h.y);
    if (this._clear(h, p.x, p.y).d >= want) return;
    const q = this._free(h, p.x, p.y, want + 4 * g.u);
    h.x = q.x; h.y = q.y; this.stats.settled = (this.stats.settled || 0) + 1;
  }
  _out(h) {
    const g = this.g;
    this.stats.revealed++;
    g.fx.sparkle(h.x, h.y, 10, g.u, '#FFE9A8');
    if (Math.random() < 0.5) g.say(h, 'shadowOut', true);
  }

  pointerDown(x, y) {
    const g = this.g;
    for (const p of this.props) {
      const q = p.bbox;
      if (x < q.x - 6 || x > q.x + q.w + 6 || y < q.y - 8 || y > q.y + q.h + 10) continue;
      p.k = 1; this.stats.propTaps++;
      g.sfx(PROP_SFX[p.kind]);
      const lines = SX_TEXT.props[p.kind];
      g.sayAt(p.x, q.y - 4 * g.u, lines[p.said++ % lines.length]);
      return true;
    }
    return false;
  }

  // The sheet: over the whole floor, hung on a line along the wall, lit from behind
  drawFloor(ctx, t) {
    const g = this.g, u = g.u, W = g.W, H = g.H, top = g.floorY - 16 * u, y0 = Math.floor(top - 12 * u);
    // (the drops of a hamster out of breath are shadows too, not blue dots on the sheet)
    for (const q of g.fx.parts) if (q.kind === 'drop') q.col = SHADE;
    // (nothing on it moves: painted once, see still)
    still(ctx, this, 'sheet', `${W}|${H}|${g.floorY}|${u}|${g.dpr}`, g.dpr, -4, y0, W + 8, H - y0 + 4, (c) => this._sheet(c));
  }
  _sheet(ctx) {
    const g = this.g, u = g.u, W = g.W, H = g.H, top = g.floorY - 16 * u;
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const n = Math.max(4, Math.round(W / (120 * u))), seg = W / n;
    // the sheet with its sagging top edge
    ctx.beginPath(); ctx.moveTo(-4, H + 4); ctx.lineTo(-4, top);
    for (let i = 0; i < n; i++) ctx.quadraticCurveTo((i + 0.5) * seg, top + 15 * u, (i + 1) * seg + (i === n - 1 ? 4 : 0), top);
    ctx.lineTo(W + 4, H + 4); ctx.closePath();
    const cx = W * 0.44, cy = g.floorY + (H - g.floorY) * 0.45, rad = Math.hypot(W, H - g.floorY) * 0.62;
    const lit = ctx.createRadialGradient(cx, cy, rad * 0.08, cx, cy, rad);
    lit.addColorStop(0, '#FFFBEA'); lit.addColorStop(0.55, '#FBEFCB'); lit.addColorStop(1, '#E9D3A2');
    ctx.fillStyle = lit; ctx.fill();
    ctx.save(); ctx.clip();
    // soft folds (faint: a darker one read as a shadow under somebody's feet)
    for (let i = 0; i < n * 2; i++) {
      const x = (i + 0.5) * seg / 2 + Math.sin(i * 2.3) * 8 * u, w = (10 + rnd(i + 20) * 12) * u;
      const fg = ctx.createLinearGradient(x - w, 0, x + w, 0);
      fg.addColorStop(0, 'rgba(190,150,90,0)'); fg.addColorStop(0.5, `rgba(190,150,90,${0.05 + rnd(i + 4) * 0.04})`); fg.addColorStop(1, 'rgba(190,150,90,0)');
      ctx.fillStyle = fg; ctx.fillRect(x - w, top, w * 2, H - top);
    }
    // the hem
    ctx.strokeStyle = 'rgba(190,150,90,0.55)'; ctx.lineWidth = 1.6 * u; ctx.setLineDash([7 * u, 5 * u]);
    ctx.beginPath(); ctx.moveTo(0, H - 9 * u); ctx.lineTo(W, H - 9 * u); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
    // the line and the pegs
    ctx.beginPath(); ctx.moveTo(-4, top - 3 * u);
    for (let i = 0; i < n; i++) ctx.quadraticCurveTo((i + 0.5) * seg, top + 2 * u, (i + 1) * seg, top - 3 * u);
    paint(ctx, null, '#C9B48E', 2.4 * u);
    for (let i = 0; i <= n; i++) {
      const x = clamp(i * seg, 9 * u, W - 9 * u);
      box(ctx, x - 4 * u, top - 11 * u, 8 * u, 20 * u, 2.5 * u, i % 2 ? '#E0A77A' : '#D98D86', '#8F5A4A', 1.3 * u);
      line(ctx, x, top - 4 * u, x, top + 7 * u, 'rgba(143,90,74,0.6)', 1.2 * u);
    }
    ctx.restore();
  }

  keepOut() { return this.props.map(p => ({ ...p.bbox })); }
  state() {
    return { props: this.props.map(p => ({ kind: p.kind, s: p.s, k: p.k, ...p.bbox, x: p.x, y: p.y - p.s * 0.7 })), stats: { ...this.stats }, shade: SHADE };
  }
};
addSfx('sxWhistle', (ac, tone) => { tone({ f0: 1700, f1: 2300, dur: 0.45, vol: 0.07 }); tone({ f0: 2300, f1: 2100, dur: 0.2, vol: 0.05, at: 0.45 }); });
addSfx('sxPrick', (ac, tone) => { tone({ f0: 1900, f1: 900, dur: 0.07, vol: 0.12, type: 'square' }); tone({ f0: 500, f1: 700, dur: 0.12, vol: 0.09, type: 'triangle', at: 0.08 }); });

// ═════════════════════════ T8: Stroj na čas ═════════════════════════
// The hamsters are very fast. A big lever on the time machine switches slow motion on for a few
// seconds; then the machine recharges (the lamps fill up) before it can be pulled again.

// (x, y): middle of the base; w × h the cabinet. m: { mode, k: 0…1 how far the phase has run, t }
function timeMachine(c, x, y, w, h, u, m) {
  const ink = '#8E6238', l = x - w / 2, top = y - h, slow = m.mode === 'slow', ready = m.mode === 'ready';
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  oval(c, x, y + 2 * u, w * 0.62, 9 * u, 'rgba(90,60,30,0.2)');
  // two gears peeking over the top (they crawl while the time is slow)
  const ga = m.spin;
  for (const [gx, gr, dir, col] of [[l + w * 0.24, w * 0.15, 1, '#9AA6B8'], [l + w * 0.5, w * 0.11, -1.4, '#C3CBD8']]) {
    c.save(); c.translate(gx, top + 2 * u); c.rotate(ga * dir);
    c.beginPath();
    for (let i = 0; i < 16; i++) { const a = i * TAU / 16, q = i % 2 ? gr : gr * 0.78; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
    c.closePath(); paint(c, col, '#6E7B90', 1.3 * u); disc(c, 0, 0, gr * 0.3, '#E7CFA2', '#6E7B90', 1.1 * u);
    c.restore();
  }
  // cabinet
  box(c, l, top + 6 * u, w, h - 6 * u, 9 * u, vgrad(c, top, y, '#D9A873', '#BD8A55'), ink, 1.8 * u);
  box(c, l + 5 * u, top + 11 * u, w - 10 * u, h - 16 * u, 6 * u, null, 'rgba(255,240,210,0.35)', 1.4 * u);
  box(c, l + 3 * u, y - 9 * u, w - 6 * u, 9 * u, 3 * u, '#A9774A', ink, 1.4 * u);
  // the dial: the hand runs down while the time is slow and back up while the machine recharges
  const dx = l + w * 0.36, dy = top + h * 0.38, dr = w * 0.26;
  disc(c, dx, dy, dr, '#FFFDF8', '#E8743B', 3.4 * u);
  const left = slow ? 1 - m.k : ready ? 1 : m.k;
  c.beginPath(); c.moveTo(dx, dy); c.arc(dx, dy, dr - 3 * u, -Math.PI / 2, -Math.PI / 2 + TAU * left); c.closePath();
  c.fillStyle = slow ? 'rgba(155,107,232,0.5)' : ready ? 'rgba(124,203,143,0.55)' : 'rgba(255,200,61,0.5)'; c.fill();
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; line(c, dx + Math.cos(a) * dr * 0.74, dy + Math.sin(a) * dr * 0.74, dx + Math.cos(a) * dr * 0.86, dy + Math.sin(a) * dr * 0.86, '#B8A590', (i % 3 ? 1.1 : 2) * u); }
  const ha = -Math.PI / 2 + TAU * left;
  line(c, dx, dy, dx + Math.cos(ha) * dr * 0.68, dy + Math.sin(ha) * dr * 0.68, '#7A5A3C', 2.6 * u); disc(c, dx, dy, 2.6 * u, '#7A5A3C');
  // the lamps: all green = charged
  const n = 5, lit = ready ? n : slow ? 0 : Math.floor(m.k * n + 0.001);
  for (let i = 0; i < n; i++) {
    const lx = l + 13 * u + i * (w * 0.62 - 13 * u) / (n - 1), ly = y - h * 0.2;
    if (i < lit) glow(c, lx, ly, 9 * u, '124,203,143', 0.6);
    disc(c, lx, ly, 4.6 * u, i < lit ? '#7CCB8F' : '#E8E0D0', i < lit ? '#3F8C5C' : '#A99A84', 1.2 * u);
  }
  // the lever: a slot, a shaft and a red knob (up = ready, down = pulled)
  const sx = l + w * 0.82, sy0 = top + h * 0.2, sy1 = top + h * 0.66;
  box(c, sx - 5 * u, sy0, 10 * u, sy1 - sy0, 5 * u, '#5A4636', ink, 1.3 * u);
  const down = slow ? 1 : ready ? 0 : 1 - m.k, ky = lerp(sy0 + 5 * u, sy1 - 5 * u, ease(down)) + (ready ? Math.sin(m.t * 5) * 1.5 * u : 0);
  line(c, sx, (sy0 + sy1) / 2, sx + 15 * u, ky, '#6E7B90', 6.5 * u); line(c, sx, (sy0 + sy1) / 2, sx + 15 * u, ky, '#C3CBD8', 3.6 * u);
  if (ready) glow(c, sx + 17 * u, ky, 22 * u * (1 + 0.15 * Math.sin(m.t * 5)), '255,214,94', 0.7);
  disc(c, sx + 17 * u, ky, 10.5 * u, ready ? '#F0605A' : '#C9837F', '#A8322E', 1.6 * u);
  disc(c, sx + 14 * u, ky - 3.5 * u, 3 * u, 'rgba(255,255,255,0.7)');
  c.restore();
  return { kx: sx + 17 * u, ky };
}

MODES.lever = class {
  constructor(g, cfg) {
    this.g = g; this.SLOW = cfg.slow || 5.5; this.CHARGE = cfg.charge || 5.5;
    this.mode = 'ready'; this.t = 0; this.spin = 0; this.wob = 0; this.chat = 2.5;
    this.stats = { pulls: 0, refused: 0, slowTime: 0, recharged: 0 };
    // how fast everybody really is, with and without the machine, running and strolling (for the tests)
    this.vs = { fast: { run: [], wander: [] }, slow: { run: [], wander: [] } };
    this._place();
  }
  _place() {
    const g = this.g, u = g.u, a = g.area;
    // It stands in the front right corner (under the thumb on a phone): nothing can stand in front
    // of it there, the hint card and the banner are far away. (The front left corner belongs to
    // the game's own "Zpomalení" badge.) On a low screen there is no room under the home for it
    // and its label: it stands right beside the home's column then.
    const hb = homeBounds(g.home), room = g.H - 8 * u - (hb.y + hb.h + 34 * u);
    const h = Math.min(132 * u, (g.H - g.floorY) * 0.56), w = Math.min(124 * u, g.W * 0.34, h * 0.95);
    const x = room >= h + 44 * u ? g.W - 8 * u - w * 0.5 - 14 * u : hb.x - 34 * u - w * 0.5, y = g.H - 8 * u;
    g.structures = g.structures.filter(q => q.type !== 'sxprop');
    this.m = { type: 'sxprop', x, y, w, h, sortY: y, bbox: { x: x - w / 2 - 4 * u, y: y - h - 6 * u, w: w + 26 * u, h: h + 6 * u },
      draw: (ctx, game, t) => { this.knob = timeMachine(ctx, x + (this.wob > 0 ? Math.sin(this.wob * 40) * 2.5 * u : 0), y, w, h, u, { mode: this.mode, k: this.k, t, spin: this.spin }); } };
    g.structures.push(this.m);
  }
  relayout() { this._place(); }
  start() {
    const g = this.g;
    g.bonusTimer = 1e9;   // the lever is the only slow motion here
    // nobody walks behind the machine: a finger on the lever must never find a hamster instead
    for (const h of g.hamsters) {
      const fit = h._fit.bind(h);
      h._fit = (x, y) => {
        // (a whole hamster and the finger's reach away: its body never lies under a tap on the machine)
        const p = fit(x, y), q = this.m.bbox, far = h.radius + 20 * g.u, x0 = q.x - far, x1 = q.x + q.w + far, y0 = q.y - far;
        if (p.x > x0 && p.x < x1 && p.y > y0) {
          const out = [[p.x - x0, x0, p.y], [p.y - y0, p.x, y0], ...(x1 < g.area.maxX ? [[x1 - p.x, x1, p.y]] : [])].sort((a, b) => a[0] - b[0])[0];
          p.x = out[1]; p.y = out[2];
        }
        return p;
      };
      h._clamp();
    }
  }
  // one remark of the machine at a time, as a bubble (the game puts it where it covers nobody)
  _tell(text) {
    const g = this.g, m = this.m;
    if (this.note) g.bubbles = g.bubbles.filter(b => b !== this.note);
    this.note = g.sayAt(m.x - m.w * 0.1, m.y - m.h - 2 * g.u, text);
  }
  get k() { return this.mode === 'ready' ? 1 : clamp(this.t / (this.mode === 'slow' ? this.SLOW : this.CHARGE), 0, 1); }

  update(dt) {
    const g = this.g, u = g.u, m = this.m;
    this.t += dt; if (this.wob > 0) this.wob -= dt;
    this.spin += dt * (this.mode === 'slow' ? 0.5 : 3.2);
    if (this.mode === 'slow') {
      this.stats.slowTime += dt;
      // the game's own slow motion does the work (see Hamster.update): kept alive exactly as long as the dial runs
      g.activePowerUp = { type: 'slowmo', timeLeft: Math.max(0.05, this.SLOW - this.t), cursorX: m.x, cursorY: m.y, nearestId: null };
      if (this.t >= this.SLOW) { this.mode = 'charge'; this.t = 0; g.activePowerUp = null; g.sfx('sxWind'); }
    } else if (this.mode === 'charge' && this.t >= this.CHARGE) {
      this.mode = 'ready'; this.t = 0; this.stats.recharged++;
      g.sfx('lantern'); g.fx.sparkle(m.x + m.w * 0.3, m.y - m.h * 0.6, 8, u, '#7CCB8F');
      this._tell(SX_TEXT.leverReady);
    }
    // how fast everybody really runs, with and without the machine (for the tests)
    for (const h of g.hamsters) {
      if (h.state !== 'run' && h.state !== 'wander') { h.sx = null; continue; }
      const p = h.sx;
      if (p && dt > 0) {
        const v = Math.hypot(h.x - p.x, h.y - p.y) / dt / u, a = (this.mode === 'slow' ? this.vs.slow : this.vs.fast)[h.state];
        // (only while it is really on the move: standing about does not count; in slow motion "on the move" is slower too)
        if (v > (this.mode === 'slow' ? 6 : 20) && p.st === h.state) { a.push(v); if (a.length > 1000) a.shift(); }
        // a streak of dust behind whoever races at full speed
        if (!g.sim && this.mode !== 'slow' && v > 150 && Math.random() < dt * 9) g.fx.dust(h.x - (h.facingRight ? 1 : -1) * h.radius * 0.7, h.y + h.radius * 0.6, 1, u, 'rgba(226,190,128,0.55)');
      }
      h.sx = { x: h.x, y: h.y, st: h.state };
    }
    if (!g.sim && (this.chat -= dt) <= 0) {
      this.chat = 3.5 + Math.random() * 3;
      const free = g.hamsters.filter(h => h.free);
      if (free.length) g.say(pick(free), this.mode === 'slow' ? 'slowSay' : 'fastSay');
    }
  }

  pointerDown(x, y) {
    const g = this.g, u = g.u, q = this.m.bbox, m = this.m;
    if (x < q.x - 8 * u || x > q.x + q.w + 10 * u || y < q.y - 8 * u || y > q.y + q.h + 8 * u) return false;
    if (this.mode === 'ready') {
      this.mode = 'slow'; this.t = 0; this.stats.pulls++;
      g.sfx('sxLever'); g.fx.ring(m.x, m.y - m.h * 0.5, u, 'rgba(183,154,224,0.9)'); g.fx.shake(3 * u, 0.2);
      this._tell(SX_TEXT.leverPull);
    } else {
      this.wob = 0.35; this.stats.refused++;
      g.sfx('bonk');
      if (this.mode === 'charge') this._tell(SX_TEXT.leverWait);
    }
    return true;
  }

  // "Páka" with an arrow, until the lever has been pulled for the first time
  drawOver(ctx, t) {
    const g = this.g, u = g.u, kn = this.knob;
    if (this.stats.pulls || this.mode !== 'ready' || !kn || g.won || g.failed) return;
    const y = kn.ky - 30 * u - Math.abs(Math.sin(t * 4)) * 6 * u, fs = Math.round(15 * u);
    ctx.save();
    ctx.font = `900 ${fs}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const tw = ctx.measureText(SX_TEXT.leverLabel).width + fs * 1.2, x = Math.min(kn.kx, g.W - tw / 2 - 6), ax = Math.min(kn.kx, x + tw / 2 - 12 * u);
    box(ctx, x - tw / 2, y - fs * 0.85, tw, fs * 1.7, fs * 0.85, '#FFFFFF', '#C2255C', 2.4 * u);
    ctx.beginPath(); ctx.moveTo(ax - 7 * u, y + fs * 0.8); ctx.lineTo(ax, y + fs * 0.8 + 9 * u); ctx.lineTo(ax + 7 * u, y + fs * 0.8); ctx.closePath(); paint(ctx, '#C2255C');
    ctx.fillStyle = '#3F2214'; ctx.fillText(SX_TEXT.leverLabel, x, y + 1);
    ctx.restore();
  }

  keepOut() { const q = this.m.bbox; return [{ ...q }]; }
  state() {
    // top speeds (the fastest tenth) of everybody on the move, slow against fast: whoever is squeezed
    // past the machine or just setting off does not blur the picture
    const top = (a) => (a.length ? [...a].sort((p, q) => p - q)[Math.floor(a.length * 0.9)] : 0);
    const F = [...this.vs.fast.run, ...this.vs.fast.wander], S = [...this.vs.slow.run, ...this.vs.slow.wander];
    return { phase: this.mode, k: this.k, slow: this.SLOW, charge: this.CHARGE, machine: { ...this.m.bbox },
      stats: { ...this.stats, vFast: top(F), vSlow: top(S), ratio: F.length >= 20 && S.length >= 20 ? top(S) / top(F) : null } };
  }
};
addSfx('sxLever', (ac, tone, noise) => { noise({ dur: 0.06, vol: 0.2, freq: 900 }); tone({ f0: 900, f1: 180, dur: 0.6, vol: 0.12, type: 'sawtooth', at: 0.05 }); });
addSfx('sxWind', (ac, tone) => { tone({ f0: 200, f1: 700, dur: 0.5, vol: 0.09, type: 'sawtooth' }); });

// ═════════════════════════ T9: Bobíkův sen ═════════════════════════
// Bobík is dreaming: everybody walks on clouds and the home floats high up. Bobík (in a nightcap)
// trots to the hamster in the hand; put on his back, it is carried home.

function fluff(c, x, y, s, fill, shade) {
  const b = [[-1.5, 0.1, 0.6], [-0.8, -0.3, 0.8], [0, -0.5, 0.95], [0.9, -0.25, 0.8], [1.6, 0.1, 0.55]];
  if (shade) { c.fillStyle = shade; c.beginPath(); for (const [bx, by, br] of b) { c.moveTo(x + bx * s + br * s, y + by * s + s * 0.16); c.arc(x + bx * s, y + by * s + s * 0.16, br * s, 0, TAU); } c.rect(x - s * 1.6, y, s * 3.3, s * 0.72); c.fill(); }
  c.fillStyle = fill; c.beginPath();
  for (const [bx, by, br] of b) { c.moveTo(x + bx * s + br * s, y + by * s); c.arc(x + bx * s, y + by * s, br * s, 0, TAU); }
  c.rect(x - s * 1.55, y, s * 3.2, s * 0.55); c.fill();
}
// A tuft of cloud, about 3 s wide: three soft balls and nothing else
function tuft(c, x, y, s, a) {
  c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath();
  for (const [bx, by, br] of [[-0.9, 0.06, 0.6], [0, -0.24, 0.8], [0.9, 0.1, 0.55]]) { c.moveTo(x + (bx + br) * s, y + by * s); c.arc(x + bx * s, y + by * s, br * s, 0, TAU); }
  c.fill();
}
// Bobík's nightcap; (x, y): middle of his head, hr: its radius, dir: where he looks
function nightcap(c, x, y, hr, dir, t, u) {
  c.save(); c.translate(x, y); c.scale(dir, 1); c.lineJoin = 'round'; c.lineCap = 'round';
  const sway = Math.sin(t * 2.4) * hr * 0.12;
  c.beginPath(); c.moveTo(-hr * 0.78, -hr * 0.52); c.quadraticCurveTo(-hr * 0.5, -hr * 1.9, -hr * 1.5 + sway, -hr * 1.55);
  c.quadraticCurveTo(-hr * 1.95 + sway, -hr * 1.35, -hr * 2.05 + sway, -hr * 0.7); c.quadraticCurveTo(-hr * 1.3, -hr * 1.3, -hr * 0.2, -hr * 1.3);
  c.quadraticCurveTo(hr * 0.5, -hr * 1.2, hr * 0.72, -hr * 0.62); c.closePath();
  paint(c, '#7F9AD0', '#4E5F95', 1.8 * u);
  c.save(); c.clip();
  for (const [sx, sy, sr] of [[-0.1, -0.95, 0.13], [-0.75, -1.25, 0.11], [0.35, -0.82, 0.09], [-1.45, -1.25, 0.1]]) { starPath(c, sx * hr + (sx < -1 ? sway : 0), sy * hr, sr * hr * 1.6); paint(c, '#FFE9A8'); }
  c.restore();
  // the brim and the pompom
  c.beginPath(); c.moveTo(-hr * 0.86, -hr * 0.5); c.quadraticCurveTo(0, -hr * 1.02, hr * 0.8, -hr * 0.58); paint(c, null, '#4E5F95', hr * 0.36); paint(c, null, '#FFF6E6', hr * 0.26);
  disc(c, -hr * 2.05 + sway, -hr * 0.6, hr * 0.26, '#FFF6E6', '#C9B8A8', 1.4 * u);
  c.restore();
}

MODES.dream = class {
  constructor(g) {
    this.g = g; this.chat = 4; this.zz = 1; this.puffs = []; this.last = new Map();
    this.stats = { rides: 0, delivered: 0, refused: 0, busy: 0, petted: 0, came: 0 };
    const u = g.u, a = g.area;
    this.dog = { x: a.minX + 90 * u, y: (a.minY + a.maxY) / 2 + 40 * u, r: 66 * u, dir: 1, state: 'happy', pet: 0, ball: false, hat: false, rider: null, job: 'idle', sayCd: 0 };
  }
  start() {
    const g = this.g;
    g.foodMax = 0; g.foods = [];
    // a fainter golden halo: on the lavender cloud every coat stands out better without it
    for (const h of g.hamsters) h.drawGlow = (ctx) => { ctx.save(); ctx.translate(h.x, h.y - h.lift); drawCatchGlow(ctx, h.radius, h.t + h.id * 1.9, 0.45); ctx.restore(); };
    // nobody throws a shadow on a cloud (each stands in a puff of it, see _puff)
    for (const h of g.hamsters) h.noShadow = true;
    this._clearDog();
    // and no walk ends behind him either: such a goal moves in front of his paws
    // (only where a walk is chosen: the game's own clamp of a position must never move anybody)
    for (const h of g.hamsters) {
      const pickGoal = h._pick.bind(h);
      h._pick = (fast) => {
        pickGoal(fast);
        if (h.nextTarget || !this._hidden(h, h.targetX, h.targetY)) return;
        const p = h._fit(h.targetX, this.dog.y + this.dog.r * 0.2 + h.radius * 0.1);
        h.targetX = p.x; h.targetY = p.y;
      };
    }
    if (g.sim) return;
    // and the picture's own soft shade under the feet is cut away: on the puff it read as a tray
    // (the cut runs along a row of device pixels: no seam between the two parts)
    const mode = this;
    for (const h of g.hamsters) {
      const draw = h.draw.bind(h);
      h.draw = (ctx, outfit, scale = 1) => {
        if (scale !== 1 || !mode._wades(h)) return draw(ctx, outfit, scale);
        const R = h.radius, dp = g.dpr, x0 = Math.floor((h.x - R * 2) * dp) / dp, w = Math.ceil(R * 4 * dp) / dp, top = h.y - h.lift - R * 3, yb = Math.round((h.y - h.lift + R * 0.5) * dp) / dp, hb = Math.ceil(R * 0.75 * dp) / dp;
        ctx.save(); ctx.beginPath(); ctx.rect(x0, top, w, yb - top); ctx.clip(); draw(ctx, outfit, scale); ctx.restore();
        mode._feet(ctx, x0, yb, w, hb, (oc) => draw(oc, outfit, scale));
      };
    }
  }
  // the feet of a hamster: drawn into a spare canvas, the faint shade cut away (see cutFaint), stamped
  _feet(ctx, x0, y0, w, hh, draw) {
    const res = this.g.dpr, pw = Math.ceil(w * res), ph = Math.ceil(hh * res);
    const cv = this.feetCv || (this.feetCv = document.createElement('canvas'));
    if (cv.width < pw || cv.height < ph) { cv.width = Math.max(cv.width, pw); cv.height = Math.max(cv.height, ph); }
    const oc = cv.getContext('2d');
    oc.setTransform(1, 0, 0, 1, 0, 0); oc.globalCompositeOperation = 'source-over'; oc.globalAlpha = 1; oc.clearRect(0, 0, pw, ph);
    oc.setTransform(res, 0, 0, res, -x0 * res, -y0 * res);
    draw(oc);
    cutFaint(cv, 0, 0, pw, ph);
    ctx.drawImage(cv, 0, 0, pw, ph, x0, y0, pw / res, ph / res);
  }
  // Nobody starts hidden behind Bobík: whoever would stand behind him (or in him) is put beside him
  // or in front of him, wherever there is room
  // would a hamster at (x, y) stand behind Bobík (or in him)?
  _hidden(h, x, y) {
    const d = this.dog, R = h.radius, fy = d.y + d.r * 0.2;
    return x + R * 1.2 > d.x - d.r * 1.45 && x - R * 1.2 < d.x + d.r * 1.35 && y - R * 1.0 < fy && y + R * 0.68 > d.y - d.r * 1.75 && y + R * 0.68 < fy + R * 0.5;
  }
  _clearDog() {
    const g = this.g, d = this.dog, a = g.area, fy = d.y + d.r * 0.2, hits = (h, x, y) => this._hidden(h, x, y);
    for (const h of g.hamsters) {
      if (h.state === 'home' || !hits(h, h.x, h.y)) continue;
      const R = h.radius, gy = fy - R * 0.68, others = g.hamsters.filter(o => o !== h && o.state !== 'home');
      const spots = [[d.x + d.r * 1.35 + R * 1.3, gy], [d.x - d.r * 1.45 - R * 1.3, gy], [d.x + d.r * 0.4, gy + R * 1.5], [d.x - d.r * 0.5, gy + R * 1.5], [d.x + d.r * 1.35 + R * 1.3, gy + R * 1.6], [d.x, gy + R * 2.6]];
      for (const [sx, sy] of spots) {
        const x = clamp(sx, a.minX, a.maxX), y = clamp(sy, a.minY, a.maxY);
        if (hits(h, x, y) || (x > a.block.x0 - R && y < a.block.y1 + R)) continue;
        if (others.some(o => Math.hypot(o.x - x, (o.y - y) * 1.4) < R * 2.2)) continue;
        h.x = x; h.y = y; h.targetX = x; h.targetY = y;
        break;
      }
    }
  }
  relayout() { const g = this.g, d = this.dog, a = g.area; this.puffs = []; this.last.clear(); d.r = 66 * g.u; d.x = clamp(d.x, a.minX, a.maxX); d.y = clamp(d.y, a.minY + d.r, a.maxY); if (d.rider && d.rider.state !== 'home') take(d.rider); }

  _back() { const d = this.dog; return { x: d.x - d.dir * d.r * 0.12, y: d.y - d.r * 0.96 }; }
  // who stands in the cloud with his own feet
  _wades(h) { const st = h.state; return h !== this.g.grabbedHamster && !(h.lift > 2) && h.isVisible() && !['home', 'hiding', 'carried', 'grabbed', 'fly', 'in_ball', 'in_tube', 'in_wheel', 'riding', 'burrow'].includes(st); }
  // Whoever walks kicks up little puffs of cloud: one every few steps, left behind at the feet
  _kick(dt) {
    const g = this.g, u = g.u, d = this.dog, seen = this.last;
    for (const p of this.puffs) p.life -= dt;
    if (this.puffs.length && this.puffs[0].life <= 0) this.puffs = this.puffs.filter(p => p.life > 0);
    const step = (id, x, y, s, far) => {
      const l = seen.get(id);
      if (!l) { seen.set(id, { x, y }); return; }
      const dd = Math.hypot(x - l.x, y - l.y);
      if (dd < far) return;
      // (a jump of the whole body, say back out of the home, kicks up nothing)
      if (dd < far * 4 && this.puffs.length < 40) this.puffs.push({ x: l.x + (Math.random() - 0.5) * s, y: l.y, s: s * (0.8 + Math.random() * 0.4), life: 1 });
      l.x = x; l.y = y;
    };
    for (const h of g.hamsters) { if (this._wades(h)) step(h.id, h.x, h.y + h.radius * 0.68, h.radius * 0.26, 24 * u); else seen.delete(h.id); }
    step('dog', d.x, d.y, d.r * 0.2, 30 * u);
  }
  _bounce(t) { const d = this.dog; return d.state === 'run' ? Math.abs(Math.sin(t * 14)) * d.r * 0.16 : d.state === 'happy' || d.pet > 0 ? Math.abs(Math.sin(t * 10)) * d.r * 0.08 : 0; }
  // where Bobík hands his passenger over: on the floor right under the home
  // (far enough down for his passenger's head to stay clear of the home's label)
  _stop() { const g = this.g, hb = homeBounds(g.home), a = g.area; return { x: clamp(hb.x + hb.w * 0.3, a.minX, a.maxX), y: clamp(hb.y + hb.h + this.dog.r * 2.3, a.minY + this.dog.r, a.maxY) }; }
  _inHome(h) {
    const g = this.g, hm = g.home, m = 14 * g.u;
    return h.x >= hm.x - m && h.x <= hm.x + hm.w + m && h.y >= hm.y - m && h.y <= hm.y + hm.h + m;
  }
  _go(tx, ty, dt, sp) {
    const g = this.g, d = this.dog, a = g.area;
    const dx = tx - d.x, dy = ty - d.y, dist = Math.hypot(dx, dy);
    if (dist < 5 * g.u) { d.state = 'happy'; return true; }
    const step = Math.min(dist, sp * g.u * dt);
    d.x = clamp(d.x + dx / dist * step, a.minX, a.maxX); d.y = clamp(d.y + dy / dist * step, a.minY + d.r * 0.5, a.maxY);
    // (never under the floating home: he waits just below it)
    if (d.x > a.block.x0 - d.r * 0.5 && d.y < a.block.y1 + d.r * 0.5) d.y = Math.min(a.maxY, a.block.y1 + d.r * 0.5);
    if (Math.abs(dx) > 4 * g.u) d.dir = dx > 0 ? 1 : -1;
    d.state = 'run';
    return false;
  }

  update(dt, frozen) {
    const g = this.g, u = g.u, d = this.dog, a = g.area, R = g.hamR, gr = g.grabbedHamster;
    if (d.pet > 0) d.pet -= dt; if (d.sayCd > 0) d.sayCd -= dt;
    if (!g.sim) this._kick(dt);
    const rd = d.rider;
    if (rd && rd.state !== 'carried') { d.rider = null; d.job = 'idle'; }   // taken off his back again
    if (frozen) return;
    if (d.rider) {
      const p = this._stop();
      if (this._go(p.x, p.y, dt, 200)) {
        // there: up goes the passenger, into the home
        const h = d.rider; d.rider = null; d.job = 'idle'; d.pet = 1.2; d.state = 'happy';
        this.stats.delivered++;
        g.sfx('happyBark'); g.fx.icons('heart', d.x, d.y - d.r * 1.3, 3, u, 60);
        g._arrive(h);
      }
    } else if (gr) {
      // somebody is in the hand: Bobík trots under it and waits
      const tx = clamp(gr.x, a.minX + d.r * 0.5, a.maxX - d.r * 0.5);
      let ty = clamp(gr.y + R * 2.1, a.minY + d.r, a.maxY);
      if (tx > a.block.x0 - d.r * 0.5) ty = Math.max(ty, Math.min(a.maxY, a.block.y1 + d.r * 0.5));
      if (d.job !== 'come') { d.job = 'come'; this.stats.came++; }
      this._go(tx, ty, dt, 235);
    } else {
      d.job = 'idle';
      d.state = 'happy';
      // (asleep on his feet: a slow wag and a few z)
      if (!g.sim && (this.zz -= dt) <= 0) { this.zz = 1.6; g.fx.zzz(d.x + d.dir * d.r * 0.2, d.y - d.r * 1.9, u); }
    }
    if (d.rider) { const b = this._back(), h = d.rider; h.x = b.x; h.y = b.y - h.radius * 0.5 - this._bounce(g.time); h.facingRight = d.dir > 0; }
    if (!g.sim && (this.chat -= dt) <= 0) {
      this.chat = 6 + Math.random() * 5;
      const free = g.hamsters.filter(h => h.free);
      if (free.length) g.say(pick(free), 'dream');
    }
  }

  pointerDown(x, y, kind) {
    const g = this.g, u = g.u, d = this.dog;
    // the passenger can be lifted off again
    const h = d.rider;
    if (h && h.containsPoint(x, y, (kind === 'touch' ? 14 : 8) * u)) { d.rider = null; d.job = 'idle'; return pickUp(g, h, x, y, kind, g.sim ? null : playSqueek); }
    if (Math.hypot(x - d.x, y - (d.y - d.r * 0.5)) < d.r * 1.3) {
      d.pet = 1.6; d.state = 'happy'; this.stats.petted++;
      g.sfx('happyBark'); g.fx.icons('heart', d.x, d.y - d.r * 1.3, 4, u, 60);
      if (d.sayCd <= 0) { d.sayCd = 2; g.sayAt(d.x, d.y - d.r * 2.2, pick(SX_TEXT.dogPet)); }
      return true;
    }
    return false;
  }

  // Before the game decides where the hamster in the hand goes
  pointerUp() {
    const g = this.g, u = g.u, d = this.dog, h = g.grabbedHamster, hold = g.hold;
    if (!h || h.state !== 'grabbed' || !hold) return;
    const tap = !hold.moved && g.time - hold.t0 < 0.35;
    if (tap) return;
    const b = this._back(), near = Math.hypot(h.x - b.x, (h.y - (b.y - h.radius * 0.4)) * 0.9) < d.r * 1.25 + h.radius * 0.5;
    if (near && !d.rider) {
      g.grabbedHamster = null; g.hold = null;
      take(h); d.rider = h; d.job = 'carry'; this.stats.rides++;
      h.x = b.x; h.y = b.y - h.radius * 0.5; h.sqv = -6;
      g.sfx('happyBark'); g.fx.sparkle(b.x, b.y, 10, u, '#FFE9A8');
      g.say(h, 'dreamRide', true);
      if (d.sayCd <= 0 && Math.random() < 0.5) { d.sayCd = 3; g.sayAt(d.x + d.dir * d.r, d.y - d.r * 2.1, pick(SX_TEXT.dogSays)); }
      return;
    }
    if (near && d.rider) {
      this.stats.busy++;
      this._tell(d.x + d.dir * d.r * 0.8, d.y - d.r * 1.7, SX_TEXT.dogBusy);
      return;
    }
    if (this._inHome(h)) {
      // the home floats too high for a hand: the hamster drifts back down
      g.grabbedHamster = null; g.hold = null; this.stats.refused++;
      const a = g.area, hb = homeBounds(g.home);
      h.state = 'wander';
      h.launch(clamp(hb.x - 30 * u - Math.random() * 60 * u, a.minX, a.maxX), a.block.y1 + 26 * u + Math.random() * 40 * u, { T: 0.7, H: 30, next: 'wander' });
      g.sfx('no');
      this._tell(hb.x + hb.w * 0.3, hb.y + hb.h + 22 * u, SX_TEXT.dogOnly);
    }
  }
  // one remark at a time, as a bubble (the game puts it where it covers nobody)
  _tell(x, y, text) {
    const g = this.g;
    if (this.note) g.bubbles = g.bubbles.filter(b => b !== this.note);
    this.note = g.sayAt(x, y, text);
  }

  // The cloud floor: six banks of cloud one in front of the other, the far ones small and pale, the
  // near ones big; each with a bumpy top, a light top, a middle tone and a shaded underside (the moon
  // lights them from the upper left). Worked out once per screen size, see _bank.
  _banks() {
    const g = this.g, u = g.u, W = g.W, H = g.H, fy = g.floorY, key = `${W}|${H}|${fy}|${u}`;
    if (this.cloud && this.cloud.key === key) return this.cloud;
    // (the last, biggest bank reaches down to the bottom edge: no empty gradient under the front one)
    const F = [0, 0.12, 0.27, 0.44, 0.63, 0.83, 0.97], n = F.length, banks = [];
    const mix = (a, b, k) => '#' + [0, 2, 4].map(i => Math.round(lerp(parseInt(a.substr(1 + i, 2), 16), parseInt(b.substr(1 + i, 2), 16), k)).toString(16).padStart(2, '0')).join('');
    for (let i = 0; i < n; i++) {
      const r = (13 + i * 6.5) * u, pale = (1 - Math.min(i, 5) / 5) * 0.3;
      // (the front bank a little higher: more of it rises round the feet of the hamsters at the bottom)
      const base = fy - 10 * u + (H - fy + 10 * u) * F[i] - (i === n - 1 ? r * 0.08 : 0);
      const bumps = [];
      let x = -r * (0.4 + rnd(i * 31) * 0.8), j = 0;
      while (x < W + r) {
        const rr = r * (0.75 + rnd(i * 53 + j * 7) * 0.5), s0 = i * 131 + j * 29;
        // every bump is a cluster of 4 or 5 round lobes, each its own size and height (the middle
        // ones higher, each lifted or lowered by up to 0.15 of the bank's size): a cumulus, not a scallop
        const nl = 4 + (rnd(s0 + 1) < 0.4 ? 1 : 0), span = rr * (0.75 + rnd(s0 + 2) * 0.45), y = base - rr * (0.18 + rnd(i * 11 + j * 3) * 0.22) + (rnd(s0 + 3) - 0.5) * 0.3 * r, lobes = [];
        for (let l = 0; l < nl; l++) {
          const f = l / (nl - 1), mid = 1 - Math.abs(f - 0.5) * 2, lr = rr * (0.4 + 0.32 * mid) * (0.85 + 0.3 * rnd(s0 + 5 + l));
          lobes.push({ x: x + (f - 0.5) * span * 2 + (rnd(s0 + 11 + l) - 0.5) * lr * 0.3, y: y + rr * 0.38 * (1 - mid) + (rnd(s0 + 17 + l) - 0.5) * 0.3 * r, rx: lr * (1.05 + 0.15 * rnd(s0 + 23 + l)), ry: lr, pink: rnd(s0 + 29 + l) < 0.2 });
        }
        bumps.push({ x, y, r: rr, lobes });
        x += rr * (1.25 + rnd(i * 17 + j * 5) * 0.55); j++;
      }
      // a low round saddle between every two bumps: the body of the bank never shows a flat top
      // (between two bumps its straight edge read as a notch cut into the cloud)
      for (let m = bumps.length - 1; m > 0; m--) {
        const a = bumps[m - 1], b = bumps[m];
        bumps.push({ x: (a.x + b.x) / 2, y: base + r * 0.06, saddle: true, lobes: [{ x: (a.x + b.x) / 2, y: base + r * 0.06, rx: (b.x - a.x) * 0.62, ry: r * 0.44 }] });
      }
      banks.push({ base, r, bumps, top: mix('#FFF8FF', '#F4ECFF', pale), mid: mix('#CEBFF1', '#DDD2F6', pale), bot: mix('#AE9BDA', '#C8BAEC', pale) });
    }
    for (let i = 0; i < n; i++) banks[i].next = i + 1 < n ? banks[i + 1].base : H + banks[i].r;
    return (this.cloud = { key, banks });
  }
  // the outline of one bump: its lobes
  _bump(c, b) { for (const l of b.lobes) { c.moveTo(l.x + l.rx, l.y); c.ellipse(l.x, l.y, l.rx, l.ry, 0, 0, TAU); } }
  _bankPath(c, k) {
    const g = this.g;
    c.beginPath();
    for (const b of k.bumps) this._bump(c, b);
    c.moveTo(-10, k.base); c.rect(-10, k.base, g.W + 20, g.H - k.base + 10);
  }
  _bank(c, k) {
    const u = this.g.u, R = k.r;
    // a soft shade it throws on the bank behind it
    c.save(); c.translate(3 * u, 5 * u); this._bankPath(c, k); c.fillStyle = 'rgba(120,96,184,0.16)'; c.fill(); c.restore();
    this._bankPath(c, k);
    const gr = c.createLinearGradient(0, k.base - R * 1.2, 0, Math.min(this.g.H, k.next + R * 0.3));
    gr.addColorStop(0, k.top); gr.addColorStop(0.3, k.mid); gr.addColorStop(0.72, k.mid); gr.addColorStop(1, k.bot);
    c.fillStyle = gr; c.fill();
    c.save(); this._bankPath(c, k); c.clip();
    // the light rim: only along the bank's own outline (the light top colour, then the body again
    // over it moved a little down and to the right), so it follows every lobe and never hangs inside
    // the cloud as a loose arc
    const lw = Math.max(2 * u, R * 0.15), body = (f, al) => { c.save(); c.translate(lw * 0.22 * f, lw * 0.5 * f); this._bankPath(c, k); c.globalAlpha = al; c.fillStyle = gr; c.fill(); c.restore(); };
    c.globalAlpha = 0.95; c.fillStyle = k.top; c.fillRect(-10, k.base - R * 3, this.g.W + 20, this.g.H - k.base + R * 3 + 10);
    body(0.5, 0.55); body(1, 1);
    // a soft glow on the upper left of every lobe (volume, no lines of its own), a pink blush on some
    c.globalAlpha = 1;
    for (const b of k.bumps) {
      if (b.saddle) continue;
      for (const l of b.lobes) {
        const gx = l.x - l.rx * 0.3, gy = l.y - l.ry * 0.35, gl = c.createRadialGradient(gx, gy, 0, gx, gy, l.ry * 0.95);
        const tint = l.pink ? '255,214,232' : '255,250,255', al = l.pink ? 0.38 : 0.32;
        gl.addColorStop(0, `rgba(${tint},${al})`); gl.addColorStop(1, `rgba(${tint},0)`);
        c.fillStyle = gl; c.fillRect(gx - l.ry, gy - l.ry, l.ry * 2, l.ry * 2);
      }
    }
    c.restore();
  }
  // the bank whose cloud is under the point (x, y): the front one that reaches up to there
  _bankAt(y) {
    const bs = this._banks().banks;
    let k = bs[0];
    for (const b of bs) if (b.base - b.r * 0.4 <= y) k = b;
    return k;
  }
  // A puff of cloud under the feet: whoever stands on the cloud stands in a little mound of it.
  // (x, y): the feet, w: how wide at the base, up: how high it rises behind the feet (about a third
  // of the body), seed: its own bumps (3 to 5 of them, each its own size and height, the middle ones
  // highest: a mound, not a tray). The back part is drawn BEHIND the body, the small front bump
  // (_puffFront) in front of it: it rises a little over the feet, so he stands in the cloud. Both in
  // the tone of the bank under the feet, melting into that bank downwards (no shadow, no edge of
  // their own). Painted once per bank and size, see still: it moves with its owner and only changes
  // when he steps onto another bank.
  _puffTone(k) {
    // the lit top of a bump must stand out from the bank around it (ΔE ≥ 10), else it is lightened
    const rgb = (hex) => [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16));
    const lab = ([R, G, B]) => {
      const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      const r = f(R), gg = f(G), b = f(B), X = (r * 0.4124 + gg * 0.3576 + b * 0.1805) / 0.95047, Y = r * 0.2126 + gg * 0.7152 + b * 0.0722, Z = (r * 0.0193 + gg * 0.1192 + b * 0.9505) / 1.08883;
      const q = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
      return [116 * q(Y) - 16, 500 * (q(X) - q(Y)), 200 * (q(Y) - q(Z))];
    };
    const m = lab(rgb(k.mid));
    let top = rgb('#F8F2FF');
    for (let i = 0; i < 6; i++) {
      const t = lab(top);
      if (Math.hypot(t[0] - m[0], t[1] - m[1], t[2] - m[2]) >= 10) break;
      top = top.map(v => Math.round(v + (255 - v) * 0.5));
    }
    return `rgb(${top.join(',')})`;
  }
  _puffBumps(w, up, seed) {
    const n = 3 + Math.floor(rnd(seed * 5 + 1) * 3), hw = w / 2, bumps = [];
    for (let i = 0; i < n; i++) {
      const f = n === 1 ? 0.5 : i / (n - 1), mid = 1 - Math.abs(f - 0.5) * 2;
      const r = hw * (0.34 + 0.16 * mid) * (0.8 + 0.4 * rnd(seed * 7 + i)) * (4 / (n + 1));
      const x = lerp(-hw + r * 0.95, hw - r * 0.95, f) + (rnd(seed * 13 + i) - 0.5) * r * 0.3;
      const ry = r * 0.82, top = -up * (0.72 + 0.28 * mid) * (0.86 + 0.14 * rnd(seed * 3 + i));
      bumps.push({ x, y: top + ry, r, ry, mid });
    }
    return bumps;
  }
  _puffPaint(q, k, bumps, fade0, fade1, dim = 0) {
    const A = (hex, al) => `rgba(${parseInt(hex.substr(1, 2), 16)},${parseInt(hex.substr(3, 2), 16)},${parseInt(hex.substr(5, 2), 16)},${al})`;
    // (`dim` takes the lit top part of the way back to the bank's own tone)
    const lit = this._puffTone(k).match(/\d+/g).map(Number), mid = [1, 3, 5].map(i => parseInt(k.mid.substr(i, 2), 16));
    const top = `rgb(${lit.map((v, i) => Math.round(lerp(v, mid[i], dim))).join(',')})`;
    // the outer bumps first, the middle ones over them; each light on top with a soft crease of the
    // bank's shade under its round edge
    q.lineCap = 'round';
    for (const b of bumps.slice().sort((p0, p1) => p0.mid - p1.mid)) {
      const gr = q.createLinearGradient(0, b.y - b.ry, 0, b.y + b.ry);
      gr.addColorStop(0, top); gr.addColorStop(0.5, top); gr.addColorStop(1, k.mid);
      oval(q, b.x, b.y, b.r, b.ry, gr);
      q.strokeStyle = A(k.bot, 0.45); q.lineWidth = Math.max(1.2, b.r * 0.08);
      q.beginPath(); q.ellipse(b.x, b.y, b.r - q.lineWidth * 0.5, b.ry - q.lineWidth * 0.5, 0, Math.PI * 0.1, Math.PI * 0.9); q.stroke();
      const lw = Math.max(1.5, b.r * 0.12); q.strokeStyle = 'rgba(255,255,255,0.8)'; q.lineWidth = lw;
      q.beginPath(); q.ellipse(b.x - lw * 0.1, b.y + lw * 0.3, b.r - lw * 0.7, b.ry - lw * 0.7, 0, Math.PI * 1.12, Math.PI * 1.6); q.stroke();
    }
    // melting into the bank downwards: no edge, no shadow
    q.globalCompositeOperation = 'destination-out';
    const fade = q.createLinearGradient(0, fade0, 0, fade1);
    fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(0.55, 'rgba(0,0,0,0.6)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
    q.fillStyle = fade; q.fillRect(-1e4, fade0, 2e4, 1e4);
    q.globalCompositeOperation = 'source-over';
  }
  _puff(c, own, x, y, w, up, seed) {
    const g = this.g, k = this._bankAt(y), down = up * 0.9, pad = 2;
    const key = `${this._banks().key}|${k.base}|${Math.round(w)}|${Math.round(up)}|${seed}|${g.dpr}`;
    const s = still(null, own, 'puff', key, g.dpr, -w / 2 - pad, -up - pad, w + pad * 2, up + down + pad * 2, (q) => {
      const bumps = this._puffBumps(w, up, seed);
      // the body of the mound: narrower than its bumps, so its sides are round, not a straight slab
      oval(q, 0, down * 0.2, w * 0.4, down * 0.8, k.mid);
      this._puffPaint(q, k, bumps, -up * 0.1, down);
    });
    c.drawImage(s.cv, x + s.x, y + s.y, s.w, s.h);
  }
  // the little bump of the same puff in front of the feet: it rises over them by `over`
  _puffFront(c, own, x, y, R, over, seed, dim = 0) {
    const g = this.g, k = this._bankAt(y), pad = 2, rx = R * 0.55, ry = R * 0.33, hw = R * 1.30;
    const key = `${this._banks().key}|${k.base}|${Math.round(R)}|${Math.round(over)}|${seed}|${dim}|${g.dpr}`;
    const s = still(null, own, 'puffF', key, g.dpr, -hw - pad, -over - pad, hw * 2 + pad * 2, over + ry * 2.2 + pad * 2, (q) => {
      // a cluster of four, each its own size and height; the two outer ones stand in front of the
      // paws (front and back paw are some 0.4 R apart from the middle; the bumps sit a little further out,
      // 0.52–0.6 R, so the outer paws do not peek past them), big enough to hide the paws' lower
      // half, one of them reaches the highest
      const dx = (rnd(seed * 19) - 0.5) * R * 0.16, side = rnd(seed * 17) < 0.5 ? -1 : 1, bumps = [];
      for (const sd of [-1, 1]) {
        const m = 0.88 + 0.12 * rnd(seed * 23 + sd), top = -over * (sd === side ? 1 : 0.62 + 0.2 * rnd(seed * 29 + sd));
        bumps.push({ x: dx + sd * R * (0.52 + 0.08 * rnd(seed * 31 + sd)), y: top + ry * m, r: rx * m, ry: ry * m, mid: 1 });
      }
      const m = 0.85 + 0.2 * rnd(seed * 37);
      bumps.push({ x: dx, y: -over * 0.45 + ry * m, r: rx * m, ry: ry * m, mid: 0 });
      // extra central mound between the two side bumps, its crown uneven
      const mc = 0.70 + 0.20 * rnd(seed * 41), tmc = -over * 0.55 + ry * mc;
      bumps.push({ x: dx + (rnd(seed * 43) - 0.5) * R * 0.10, y: tmc, r: rx * mc * 0.70, ry: ry * mc * 0.80, mid: 1 });
      this._puffPaint(q, k, bumps, ry * 0.3, ry * 2.1, dim);
    });
    c.drawImage(s.cv, x + s.x, y + s.y, s.w, s.h);
  }

  // The dream: an evening sky over everything and a floor of clouds
  drawFloor(ctx, t) {
    const g = this.g, u = g.u, W = g.W, H = g.H, fy = g.floorY, top = HUD_H, hb = homeBounds(g.home);
    const key = `${W}|${H}|${fy}|${u}|${g.dpr}|${hb.x}|${hb.y}|${hb.w}`;
    const mn = this._moon(), mx = mn.x, my = mn.y, mr = mn.r;
    ctx.save();
    // (the sky, the sleepy moon and the cloud floor never change: each is painted once, see still;
    // only the stars and the drifting clouds between them are drawn frame by frame)
    still(ctx, this, 'sky', key, g.dpr, 0, top, W, fy - top + 2, (c) => { c.fillStyle = vgrad(c, top, fy, '#B9A6EC', '#F6C6DC'); c.fillRect(0, top, W, fy - top + 2); });
    for (let i = 0; i < 22; i++) {
      const x = rnd(i + 11) * W, y = top + 8 * u + rnd(i + 23) * (fy - top - 40 * u), tw = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7);
      ctx.globalAlpha = 0.4 + 0.6 * tw; starPath(ctx, x, y, (2 + rnd(i) * 2.6) * u, 0.42); paint(ctx, '#FFFBE0');
    }
    ctx.globalAlpha = 1;
    const m0 = Math.ceil(mr * 2.4) + 1;
    still(ctx, this, 'moon', `${key}|${mx}|${my}`, g.dpr, Math.floor(mx) - m0, Math.floor(my) - m0, m0 * 2 + 1, m0 * 2 + 1, (c) => {
      glow(c, mx, my, mr * 2.4, '255,244,190', 0.5);
      disc(c, mx, my, mr, '#FFF2B8', '#E5CF86', 1.4 * u);
      c.save(); c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.clip(); disc(c, mx + mr * 0.55, my - mr * 0.3, mr * 0.95, '#C9B5F0'); c.restore();
    });
    // clouds drifting behind the cloud floor
    for (let i = 0; i < 4; i++) {
      const s = (16 + rnd(i + 3) * 12) * u, x = ((rnd(i + 5) * (W + 240 * u) + t * (5 + i * 2) * u) % (W + 240 * u)) - 120 * u;
      fluff(ctx, x, top + (0.3 + rnd(i + 8) * 0.45) * (fy - top), s, 'rgba(255,255,255,0.6)');
    }
    const banks = this._banks().banks, y0 = Math.floor(Math.min(banks[0].base - banks[0].r * 1.9, hb.y + hb.h - hb.w * 0.45));
    still(ctx, this, 'floor', key, g.dpr, 0, y0, W, H - y0, (c) => {
      for (const k of banks) this._bank(c, k);
      // the little cloud the home floats on
      fluff(c, hb.x + hb.w * 0.5, hb.y + hb.h + 2 * u, hb.w * 0.3, '#FFF8FF', 'rgba(150,130,200,0.35)');
    });
    // the puffs kicked up on the way: they swell, rise a little and melt
    for (const p of this.puffs) if (p.life > 0) { const k = 1 - p.life; tuft(ctx, p.x, p.y - k * 7 * u, p.s * (1 + k * 0.7), 0.42 * p.life); }
    ctx.restore();
  }
  // where the moon hangs: high on the left, clear of the hint card and the home
  _moon() {
    const g = this.g, u = g.u, W = g.W, fy = g.floorY, top = HUD_H, hb = homeBounds(g.home);
    const key = `${W}|${g.H}|${fy}|${u}|${hb.x}|${hb.y}`;
    if (this.moonAt && this.moonAt.key === key) return this.moonAt;
    const r = Math.max(13 * u, Math.min(24 * u, (fy - top) * 0.2));
    let card = null;
    if (g.level.hint && typeof document !== 'undefined' && g._bannerRegion) {
      const cv = document.createElement('canvas'), c = cv.getContext('2d');
      card = drawHint(c, g.level.hint, u, 1, g._bannerRegion(false));
    }
    const hit = (x, y, q, m) => q && x + m > q.x && x - m < q.x + q.w && y + m > q.y && y - m < q.y + q.h;
    let best = null;
    for (let y = top + r * 1.5; y <= fy - r * 1.2; y += 4 * u) for (let x = r * 1.6 + 6 * u; x <= W * 0.6; x += 6 * u) {
      if (hit(x, y, card, r * 1.25) || hit(x, y, hb, r * 1.4)) continue;
      const sc = -y - x * 0.7;
      if (!best || sc > best.sc) best = { x, y, sc };
    }
    if (!best) best = { x: W * 0.14 + 20 * u, y: top + Math.min(64 * u, (fy - top) * 0.42) };
    return (this.moonAt = { key, x: best.x, y: best.y, r });
  }

  items(items, ctx, t, grabbed, outfit) {
    const g = this.g, u = g.u, d = this.dog;
    // A puff of cloud under everybody's feet, just behind them: they stand in the cloud, not on a
    // picture of the sky (a hamster is about 1.6 R tall: the puff rises 0.22 R behind its feet)
    const pf = this.mounds || (this.mounds = new Map());
    for (const h of g.hamsters) {
      if (!this._wades(h)) continue;
      const R = h.radius, y = h.y + R * 0.68, py = y + R * 0.05;
      if (!pf.has(h.id)) pf.set(h.id, {});
      items.push({ y: y - 0.01, draw: () => this._puff(ctx, pf.get(h.id), h.x, py, R * 2.0, R * 0.39, h.id + 1) });
      // (the paws end about 0.62 R under the centre: the front bump rises some 0.26 R over them; in
      // front of a nearly white coat its lit top is dimmed halfway to the bank, white on white melts)
      const fur = h.variant.fur, light = [1, 3, 5].reduce((sum, i) => sum + parseInt(fur.substr(i, 2), 16), 0) / 765;
      const dim = light > 0.85 ? 0.5 : 0;
      items.push({ y: y + 0.01, draw: () => this._puffFront(ctx, pf.get(h.id), h.x, y, R, R * 0.36, h.id + 1, dim) });
    }
    // (his puff is cut the same way: mounds behind him, a cluster in front of his paws; they end
    // about 0.2 r under his centre, some 0.6 r to each side of it: the cluster is spread wider)
    const dogPuff = pf.has('dog') ? pf.get('dog') : (pf.set('dog', {}), pf.get('dog'));
    items.push({ y: d.y + 1.01, draw: () => this._puffFront(ctx, dogPuff, d.x - d.dir * d.r * 0.06, d.y + d.r * 0.28, d.r * 1.4, d.r * 0.36, 9) });
    items.push({ y: d.y + 1, draw: () => {
      const free = !d.rider && grabbed && !g.won;
      // his puff of cloud, wider (he is long) and behind his paws; no shadow of any kind under him
      this._puff(ctx, dogPuff, d.x - d.dir * d.r * 0.06, d.y + d.r * 0.3, d.r * 2.5, d.r * 0.38, 9);
      if (free) {
        // "Sem!": the spot on his back lights up while somebody is in the hand
        const b = this._back(), k = 0.5 + 0.5 * Math.sin(t * 7);
        ctx.strokeStyle = `rgba(255,205,70,${0.6 + 0.4 * k})`; ctx.lineWidth = 4 * u;
        ctx.beginPath(); ctx.ellipse(b.x, b.y, d.r * (0.62 + 0.08 * k), d.r * (0.3 + 0.04 * k), 0, 0, TAU); ctx.stroke();
      }
      // (lightly asleep: whenever he stands, his eyes are happy little arcs; his own grey floor shadow is left out)
      const fill = ctx.fill; let first = true;
      ctx.fill = function (...a) { if (first) { first = false; return; } return fill.apply(this, a); };
      try { drawDog(ctx, d, u, t); } finally { delete ctx.fill; if (ctx.fill !== fill) ctx.fill = fill; }
      const bounce = this._bounce(t);
      nightcap(ctx, d.x + d.dir * d.r * 0.78, d.y - d.r * 0.86 - bounce, d.r * 0.48, d.dir, t, u);
      const h = d.rider;
      if (h && h.state === 'carried') drawAs(h, ctx, outfit, 'riding');
    } });
  }

  drawOver(ctx, t) {
    const g = this.g, u = g.u, d = this.dog;
    if (d.rider || !g.grabbedHamster || g.won) return;
    // the label rides above his back, clear of the hamster in the hand
    const b = this._back(), fs = Math.round(15 * u), x = b.x - d.dir * d.r * 0.9, y = b.y - 4 * u;
    ctx.save(); ctx.font = `900 ${fs}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const tw = ctx.measureText(SX_TEXT.dogHere).width + fs * 1.2;
    box(ctx, x - tw / 2, y - fs * 0.85, tw, fs * 1.7, fs * 0.85, '#FFFFFF', '#E0A21A', 2.4 * u);
    ctx.fillStyle = '#3F2214'; ctx.fillText(SX_TEXT.dogHere, x, y + 1);
    ctx.restore();
  }

  keepOut() { const d = this.dog; return [{ x: d.x - d.r * 1.3, y: d.y - d.r * 2.3, w: d.r * 2.6, h: d.r * 2.5 }]; }
  state() {
    const d = this.dog, b = this._back();
    return { dog: { x: d.x, y: d.y, r: d.r, job: d.job, state: d.state, rider: d.rider ? d.rider.id : null, back: b }, stop: this._stop(), stats: { ...this.stats } };
  }
};

// ═════════════════════════ T10: Malá planeta ═════════════════════════
// The hamsters run round a small round planet (feet to its middle), the home stands on top.
// Picked up anywhere, a hamster is dragged straight to the home; put down, it falls back to the ground.
MODES.planet = class {
  constructor(g) {
    this.g = g; this.chat = 3;
    this.stats = { travel: 0, turns: 0, grabs: 0, falls: 0, sides: {} };
    this._fit();
  }

  _fit() {
    const g = this.g, u = g.u, W = g.W, H = g.H, R = g.hamR, wide = W > H * 1.15, n = g.level.ham.length;
    const avail = H - HUD_H;
    let hw = Math.min(W * 0.4, (wide ? 118 : 150) * u), hh = hw * 0.72;
    const topGap = wide ? 12 * u : 76 * u;   // (upright: the hint card fits above the home)
    let ks = 0.86, Rp = 0;
    for (let i = 0; i < 3; i++) {
      const r = R * ks;
      Rp = Math.min((avail - topGap - hh - r * 2.1 - 10 * u) / 2, (wide ? W * 0.5 : W) / 2 - r * 2 - 6 * u, 150 * u);
      const th0 = Math.asin(Math.min(0.96, (hw / 2 + r * 0.95) / (Rp + r * 0.62)));
      const arc = (TAU - 2 * th0) * (Rp + r * 0.62);
      ks = clamp(arc / (n * R * 2.9), 0.6, 0.88);
    }
    const r = R * ks;
    this.ks = ks; this.Rp = Rp; this.r = r;
    this.cx = wide ? W - Rp - r * 2 - 14 * u : W / 2;
    const block = hh + Rp * 2 + r * 2.1, y0 = HUD_H + topGap + Math.max(0, (avail - topGap - block - 10 * u) * 0.4);
    this.cy = y0 + hh - 5 * u + Rp;
    this.th0 = Math.asin(Math.min(0.96, (hw / 2 + r * 0.95) / (Rp + r * 0.62)));
    g.home = { x: this.cx - hw / 2, y: y0, w: hw, h: hh };
    // no floor, no walls: a hamster may be carried anywhere on the screen
    g.area = { minX: R * 0.7, maxX: W - R * 0.7, minY: HUD_H + R, maxY: H - R * 0.8, block: { x0: 1e9, y1: -1e9 } };
  }
  _pos(th, out = 0) { const q = this.Rp + this.r * 0.62 + out; return { x: this.cx + Math.sin(th) * q, y: this.cy - Math.cos(th) * q }; }
  _side(th) { return th < Math.PI * 0.75 ? 'right' : th < Math.PI * 1.25 ? 'bottom' : 'left'; }

  start() {
    const g = this.g, hs = g.hamsters, n = hs.length, span = TAU - 2 * this.th0;
    hs.forEach((h, i) => {
      const p = take(h);
      p.th = this.th0 + (i + 0.5) * span / n; p.dir = i % 2 ? 1 : -1; p.mode = 'walk'; p.t = 1.5 + rnd(i + 5) * 2.5; p.fall = null; p.nap = 4 + rnd(i) * 4;
      this._put(h);
    });
  }
  relayout() {
    this._fit();
    for (const h of this.g.hamsters) if (h.state !== 'home' && h.sx && h.sx.th !== undefined) { take(h); h.sx.th = clamp(h.sx.th, this.th0, TAU - this.th0); h.sx.fall = null; this._put(h); }
  }
  _put(h) { const p = h.sx, q = this._pos(p.th); h.x = q.x; h.y = q.y; h.radius = this.g.hamR; h.facingRight = p.dir > 0; }

  // lands on the ground nearest to where it was let go
  _land(h) {
    const g = this.g, p = take(h);
    let th = Math.atan2(h.x - this.cx, -(h.y - this.cy)); if (th < 0) th += TAU;
    th = clamp(th, this.th0, TAU - this.th0);
    // not on top of somebody: step aside to the nearest gap
    const min = this.r * 2.15 / (this.Rp + this.r * 0.62), others = g.hamsters.filter(o => o !== h && o.state === 'carried' && o.sx && o.sx.th !== undefined);
    for (let k = 0; k < 40 && others.some(o => Math.abs(o.sx.th - th) < min); k++) {
      const cand = clamp(th + (k % 2 ? 1 : -1) * Math.ceil((k + 1) / 2) * min * 0.5, this.th0, TAU - this.th0);
      if (!others.some(o => Math.abs(o.sx.th - cand) < min)) { th = cand; break; }
    }
    p.fall = { x: h.x, y: h.y, k: 0 }; p.th = th; p.mode = 'pause'; p.t = 0.9; p.dir = p.dir || 1;
    this.stats.falls++;
    this._put(h);
  }

  update(dt, frozen) {
    const g = this.g, u = g.u, pu = g.activePowerUp, slow = frozen ? 0 : pu && pu.type === 'slowmo' ? 0.3 : 1;
    const ring = this.Rp + this.r * 0.62, min = this.r * 2.15 / ring;
    const on = [];
    for (const h of g.hamsters) {
      const st = h.state;
      if (st === 'home' || st === 'grabbed' || st === 'fly') continue;
      if (st !== 'carried') this._land(h);
      on.push(h);
    }
    for (const h of on) {
      const p = h.sx;
      if (p.fall) { p.fall.k += dt / 0.38; if (p.fall.k >= 1) { p.fall = null; if (!g.sim) { g.fx.dust(h.x, h.y + this.r * 0.5, 5, u, 'rgba(200,240,225,0.7)'); g.sfx('land'); } } continue; }
      p.t -= dt * slow;
      if (p.mode === 'walk') {
        const fast = h.type === 'sprinter' ? 1.7 : 1, w = h.speed * 0.8 * fast / ring * slow;
        let th = p.th + p.dir * w * dt, turn = false;
        if (th < this.th0) { th = this.th0; turn = true; }
        if (th > TAU - this.th0) { th = TAU - this.th0; turn = true; }
        // nobody walks through anybody: both turn round
        for (const o of on) {
          if (o === h || o.sx.fall) continue;
          const d = o.sx.th - th;
          if (Math.abs(d) < min && Math.sign(d) === p.dir) { th = o.sx.th - p.dir * min; turn = true; if (o.sx.mode === 'walk' && o.sx.dir === -p.dir) o.sx.dir = p.dir; if (!g.sim && Math.random() < 0.15) g.say(h, 'planetBump'); }
        }
        this.stats.travel += Math.abs(th - p.th);
        p.th = th;
        if (turn) { p.dir = -p.dir; this.stats.turns++; }
        if (p.t <= 0) { p.mode = 'pause'; p.t = 0.7 + Math.random() * 1.4; }
      } else if (p.t <= 0) {
        if (h.type === 'spac' && p.mode !== 'nap' && Math.random() < 0.5) { p.mode = 'nap'; p.t = 3; }
        else { p.mode = 'walk'; p.t = 1.6 + Math.random() * 3; if (Math.random() < 0.35) p.dir = -p.dir; }
      }
      if (p.mode === 'nap' && !g.sim && Math.random() < dt * 1.3) g.fx.zzz(h.x, h.y - this.r, u);
      this.stats.sides[this._side(p.th)] = true;
      this._put(h);
    }
    if (!g.sim && (this.chat -= dt) <= 0) {
      this.chat = 5 + Math.random() * 4;
      const walk = on.filter(h => !h.sx.fall);
      if (walk.length) g.say(pick(walk), 'planet');
    }
  }

  pointerDown(x, y, kind) {
    const g = this.g, pad = (kind === 'touch' ? 18 : 12) * g.u;
    let best = null, bd = 1e9;
    for (const h of g.hamsters) {
      if (h.state !== 'carried' || !h.sx || h.sx.th === undefined) continue;
      const d = Math.hypot(x - h.x, y - h.y);
      if (d < this.r + pad && d < bd) { bd = d; best = h; }
    }
    if (!best) return false;
    this.stats.grabs++;
    return pickUp(g, best, x, y, kind, g.sim ? null : playSqueek);
  }

  // Space all the way down, and the planet
  drawFloor(ctx, t) {
    const g = this.g, u = g.u, W = g.W, H = g.H, fy = g.floorY, cx = this.cx, cy = this.cy, Rp = this.Rp;
    const star = (i) => ({ x: rnd(i * 7 + 3) * W, y: fy - 40 * u + rnd(i * 7 + 4) * (H - fy + 36 * u) });
    const clear = (p) => Math.hypot(p.x - cx, p.y - cy) >= Rp + this.r * 2.2;
    ctx.save();
    // (the sky, its still stars and the planet are painted once, see still; what twinkles, floats
    // or flies is drawn over them frame by frame)
    const y0 = Math.floor(Math.min(fy - 70 * u, cy - Rp * 1.5));
    still(ctx, this, 'space', `${W}|${H}|${fy}|${u}|${g.dpr}|${cx}|${cy}|${Rp}|${this.th0}`, g.dpr, 0, y0, W, H - y0, (c) => {
      c.fillStyle = vgrad(c, fy - 30 * u, H, '#393275', '#23265C'); c.fillRect(0, fy - 30 * u, W, H - fy + 30 * u);
      const fade = c.createLinearGradient(0, fy - 70 * u, 0, fy - 30 * u);
      fade.addColorStop(0, 'rgba(57,50,117,0)'); fade.addColorStop(1, '#393275');
      c.fillStyle = fade; c.fillRect(0, fy - 70 * u, W, 40 * u);
      c.globalAlpha = 0.75;
      for (let i = 0; i < 46; i++) { const p = star(i); if (i % 5 && clear(p)) disc(c, p.x, p.y, (0.8 + rnd(i + 5) * 1.4) * u, i % 3 ? '#FFFFFF' : '#CFE2FF'); }
      c.globalAlpha = 1;
      this._planet(c);
    });
    for (let i = 0; i < 46; i += 5) {
      const p = star(i), tw = 0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.3);
      if (!clear(p)) continue;
      ctx.globalAlpha = 0.35 + 0.65 * tw;
      starPath(ctx, p.x, p.y, (2.4 + tw * 1.6) * u, 0.42); paint(ctx, '#FFF5C2');
    }
    ctx.globalAlpha = 1;
    // a comet crossing the empty sky now and then, two little moons hanging in it
    const far = (x, y) => Math.hypot(x - cx, y - cy) > Rp + this.r * 2.6;
    for (const [mxk, myk, mr, col, edge] of [[0.16, 0.82, 13, '#F6E7C0', '#C9B27A'], [0.86, 0.9, 9, '#E9B5D8', '#B87EA8'], [0.3, 0.55, 7, '#A9CBEA', '#5B8CB6']]) {
      const mx = (cx > W * 0.6 ? mxk * 0.6 : mxk) * W, my = fy + (H - fy) * myk + Math.sin(t * 0.6 + mr) * 4 * u;
      if (!far(mx, my)) continue;
      disc(ctx, mx, my, mr * u, col, edge, 1.3 * u); disc(ctx, mx - mr * 0.3 * u, my - mr * 0.2 * u, mr * 0.22 * u, 'rgba(120,100,60,0.3)'); disc(ctx, mx + mr * 0.35 * u, my + mr * 0.3 * u, mr * 0.16 * u, 'rgba(120,100,60,0.3)');
    }
    const ck = (t * 0.07) % 1, kx = lerp(-0.1, 1.1, ck) * W, ky = fy + (H - fy) * (0.25 + 0.2 * ck);
    if (far(kx, ky)) {
      const tail = ctx.createLinearGradient(kx, ky, kx - 70 * u, ky - 24 * u);
      tail.addColorStop(0, 'rgba(255,248,204,0.85)'); tail.addColorStop(1, 'rgba(255,248,204,0)');
      ctx.strokeStyle = tail; ctx.lineWidth = 5 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(kx - 70 * u, ky - 24 * u); ctx.stroke();
      starPath(ctx, kx, ky, 6 * u, 0.45); paint(ctx, '#FFF5C2');
    }
    ctx.restore();
  }
  // the planet: a soft halo, the ball, craters, a few tufts of grass on its rim
  _planet(ctx) {
    const u = this.g.u, cx = this.cx, cy = this.cy, Rp = this.Rp;
    glow(ctx, cx, cy, Rp * 1.5, '170,235,215', 0.3);
    const body = ctx.createRadialGradient(cx - Rp * 0.35, cy - Rp * 0.4, Rp * 0.1, cx, cy, Rp);
    body.addColorStop(0, '#C9F2DF'); body.addColorStop(0.6, '#9BDCC2'); body.addColorStop(1, '#6FBDA6');
    disc(ctx, cx, cy, Rp, body, '#4F9C86', 2.2 * u);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, Rp - 1, 0, TAU); ctx.clip();
    for (const [ax, ay, ar] of [[-0.42, -0.1, 0.2], [0.3, 0.32, 0.26], [0.42, -0.42, 0.13], [-0.2, 0.55, 0.12], [-0.62, 0.42, 0.09], [0.05, -0.05, 0.08]]) {
      oval(ctx, cx + ax * Rp, cy + ay * Rp, ar * Rp, ar * Rp * 0.8, '#7FCBB0', '#5DAE96', 1.4 * u, -0.3);
      ctx.strokeStyle = 'rgba(230,255,244,0.6)'; ctx.lineWidth = 1.6 * u;
      ctx.beginPath(); ctx.ellipse(cx + ax * Rp, cy + ay * Rp + ar * Rp * 0.1, ar * Rp * 0.8, ar * Rp * 0.6, -0.3, 0.2, Math.PI - 0.2); ctx.stroke();
    }
    const sh = ctx.createRadialGradient(cx - Rp * 0.4, cy - Rp * 0.45, Rp * 0.5, cx, cy, Rp * 1.05);
    sh.addColorStop(0, 'rgba(40,70,90,0)'); sh.addColorStop(1, 'rgba(40,70,90,0.3)');
    ctx.fillStyle = sh; ctx.fillRect(cx - Rp, cy - Rp, Rp * 2, Rp * 2);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 4 * u; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, Rp * 0.86, Math.PI * 1.1, Math.PI * 1.36); ctx.stroke();
    ctx.strokeStyle = '#4F9C86'; ctx.lineWidth = 2 * u;
    for (let i = 0; i < 9; i++) {
      const a = this.th0 + 0.2 + i * (TAU - 2 * this.th0 - 0.4) / 8 + rnd(i + 2) * 0.2, bx = cx + Math.sin(a) * Rp, by = cy - Math.cos(a) * Rp;
      for (const d of [-0.35, 0, 0.35]) { ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.sin(a + d) * 7 * u, by - Math.cos(a + d) * 7 * u); ctx.stroke(); }
    }
  }

  items(items, ctx, t, grabbed, outfit) {
    const g = this.g;
    for (const h of g.hamsters) {
      const p = h.sx;
      if (h.state !== 'carried' || !p || p.th === undefined) continue;
      items.push({ y: h.y, draw: () => {
        let x = h.x, y = h.y, rot = p.th;
        if (p.fall) { const k = ease(clamp(p.fall.k, 0, 1)); x = lerp(p.fall.x, h.x, k); y = lerp(p.fall.y, h.y, k); rot = p.th * k; }
        ctx.save();
        if (!p.fall && !g.won && !g.failed) { ctx.save(); ctx.translate(x, y); drawCatchGlow(ctx, this.r, h.t + h.id * 1.9, 0.55); ctx.restore(); }
        ctx.translate(x, y); ctx.rotate(rot > Math.PI ? rot - TAU : rot); ctx.scale(this.ks, this.ks); ctx.translate(-h.x, -h.y);
        h.act = 'sniff';
        drawAs(h, ctx, outfit, p.fall ? 'fly' : p.mode === 'walk' ? (h.type === 'sprinter' ? 'run' : 'wander') : p.mode === 'nap' ? 'sleep' : 'sniff', 0.999);
        ctx.restore();
      } });
    }
  }

  state() {
    return { cx: this.cx, cy: this.cy, Rp: this.Rp, r: this.r, ks: this.ks, th0: this.th0,
      hams: this.g.hamsters.filter(h => h.state === 'carried' && h.sx).map(h => ({ id: h.id, th: h.sx.th, x: h.x, y: h.y, mode: h.sx.mode, falling: !!h.sx.fall })),
      stats: { ...this.stats, sides: Object.keys(this.stats.sides) } };
  }
};

// ═════════════════════════ T11: Dominová dráha ═════════════════════════
// A track of dominoes winds across the mat, with a toy cube here and there and a hamster hiding
// behind each. A tap on the first domino (the one with the star) starts the chain: it knocks the
// cubes aside and uncovers everybody. A second tap sets the track up again (and whoever still
// runs about hides once more).
const DOMINO = [
  { face: '#E98A63', side: '#C96A45', ink: '#8E4A2E' }, { face: '#E9B94E', side: '#C4952E', ink: '#83601E' },
  { face: '#86BB84', side: '#659A63', ink: '#406A40' }, { face: '#7DAFD8', side: '#5B8CB6', ink: '#3C6287' },
  { face: '#D889AE', side: '#B6688E', ink: '#854468' },
];
// One domino standing at (x, y) (middle of its base) and falling along (dx, dy); k: 0 upright … 1 down
function dominoTile(c, x, y, s, pal, dx, dy, k, u, star, t) {
  const w = s * 0.34, h = s, e = ease(clamp(k, 0, 1));
  c.save(); c.translate(x, y); c.lineJoin = 'round';
  if (Math.abs(dx) >= Math.abs(dy)) {
    // along the row: it tips over sideways and leans on the next one
    const dir = dx >= 0 ? 1 : -1;
    oval(c, dir * e * h * 0.4, 1.5 * u, w * 0.9 + e * h * 0.4, 4 * u, 'rgba(90,60,40,0.2)');
    c.translate(dir * w * 0.5, 0); c.rotate(dir * e * 1.2); c.translate(-dir * w * 0.5, 0);
    c.beginPath(); c.moveTo(w * 0.5, -h + 2 * u); c.lineTo(w * 0.5 + 5 * u, -h - 3 * u); c.lineTo(w * 0.5 + 5 * u, -5 * u); c.lineTo(w * 0.5, -1 * u); c.closePath(); paint(c, pal.side, pal.ink, 1.3 * u);
    c.beginPath(); c.moveTo(-w * 0.5 + 1.5 * u, -h); c.lineTo(-w * 0.5 + 6 * u, -h - 4.5 * u); c.lineTo(w * 0.5 + 5 * u, -h - 4.5 * u); c.lineTo(w * 0.5, -h); c.closePath(); paint(c, '#FFF3E0', pal.ink, 1.3 * u);
    box(c, -w * 0.5, -h, w, h, 3 * u, pal.face, pal.ink, 1.5 * u);
    line(c, -w * 0.3, -h * 0.5, w * 0.3, -h * 0.5, 'rgba(255,255,255,0.7)', 1.6 * u);
    disc(c, 0, -h * 0.74, 2.6 * u, '#FFF8EC'); disc(c, 0, -h * 0.26, 2.6 * u, '#FFF8EC');
    if (star) { starPath(c, 0, -h * 0.74, 6.5 * u); paint(c, '#FFD34D', '#B07A12', 1 * u); }
  } else {
    // towards us (or away): the face shows, it drops flat on the mat
    const dir = dy >= 0 ? 1 : -1, fw = s * 0.62, fh = h * 0.74 * (1 - 0.66 * e), oy = dir * e * h * 0.36;
    oval(c, 0, 2 * u + oy, fw * 0.6, 4 * u + e * 6 * u, 'rgba(90,60,40,0.2)');
    c.translate(0, oy);
    box(c, -fw * 0.5, -fh - 4 * u, fw, fh + 4 * u, 3.5 * u, pal.side, pal.ink, 1.4 * u);
    box(c, -fw * 0.5, -fh, fw, fh, 3.5 * u, pal.face, pal.ink, 1.5 * u);
    line(c, -fw * 0.32, -fh * 0.5, fw * 0.32, -fh * 0.5, 'rgba(255,255,255,0.7)', 1.6 * u);
    disc(c, 0, -fh * 0.74, 2.6 * u, '#FFF8EC'); disc(c, -fw * 0.2, -fh * 0.26, 2.4 * u, '#FFF8EC'); disc(c, fw * 0.2, -fh * 0.26, 2.4 * u, '#FFF8EC');
  }
  c.restore();
}

MODES.domino = class {
  constructor(g, cfg, inner) {
    this.g = g; this.inner = inner;
    this.phase = 'ready'; this.t = 0; this.at = 0; this.chain = []; this.said = 0; this.line = Math.floor(Math.random() * 5);
    this.stats = { runs: 0, rebuilt: 0, fell: 0, knocked: 0, uncovered: 0, cubeTaps: 0, firstRun: null };
    this._build();
  }

  // The track: rows across the floor joined by short turns; dominoes along it, a cube every few steps
  _build() {
    const g = this.g, u = g.u, a = g.area, b = a.block, n = g.level.ham.length;
    const step = 40 * u, cubeGap = 60 * u, side = 60 * u;
    const need = 3 * step + n * (cubeGap * 2 + 2 * step) + step;
    const x0 = a.minX + 6 * u, xr = a.maxX - 6 * u;
    // (upright screens: all the rows below the home, at full width; low ones: the first row beside it)
    const yBot = a.maxY + g.hamR * 0.3, yFree = b.y1 + side * 1.3 + 10 * u, yTop = Math.max(g.floorY + 92 * u, Math.min(yFree, yBot - 110 * u));
    const rowLen = (y) => (y - side * 1.3 < b.y1 ? Math.max(120 * u, b.x0 - 24 * u - x0) : xr - x0);
    // as many rows as the track needs, with short turns between them
    let rows = 1, gap = 0, ys = [];
    for (; rows <= 5; rows++) {
      gap = rows > 1 ? (yBot - yTop) / (rows - 1) : 0;
      ys = Array.from({ length: rows }, (_, i) => (rows > 1 ? yTop + i * gap : (yTop + yBot) / 2));
      const len = ys.reduce((s, y) => s + rowLen(y), 0) + gap * (rows - 1);
      if ((len >= need * 1.04 && (rows === 1 || gap <= 200 * u)) || (rows > 1 && gap < 112 * u)) break;
    }
    const pts = [];
    ys.forEach((y, i) => {
      const xe = x0 + rowLen(y), l2r = i % 2 === 0;
      // (the turn down to the next row happens where both rows have room)
      const xn = i + 1 < ys.length ? x0 + rowLen(ys[i + 1]) : xe, xp = i > 0 ? x0 + rowLen(ys[i - 1]) : xe;
      const from = l2r ? x0 : Math.min(xe, xp), to = l2r ? Math.min(xe, xn) : x0;
      pts.push({ x: from, y }, { x: to, y });
    });
    // walk along the polyline and drop the pieces
    const total = pts.reduce((s, p, i) => (i ? s + Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) : 0), 0);
    const at = (d) => {
      for (let i = 1; i < pts.length; i++) {
        const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
        if (d <= l || i === pts.length - 1) { const k = clamp(d / (l || 1), 0, 1); return { x: lerp(pts[i - 1].x, pts[i].x, k), y: lerp(pts[i - 1].y, pts[i].y, k), dx: (pts[i].x - pts[i - 1].x) / (l || 1), dy: (pts[i].y - pts[i - 1].y) / (l || 1), turn: Math.abs(pts[i].y - pts[i - 1].y) > 1 }; }
        d -= l;
      }
      return { ...pts[0], dx: 1, dy: 0 };
    };
    const k = Math.min(1.45, Math.max(0.8, total / need));   // spread a short track out, squeeze a long one a little
    const old = this.chain, chain = [];
    g.structures = g.structures.filter(s => !s.sxCube);
    let d = step * 0.5 * k, cubes = 0, sinceCube = 0;
    const tile = () => { const p = at(d); chain.push({ kind: 'tile', ...p, k: 0, pal: chain.length % 5 }); d += step * k; sinceCube++; };
    tile(); tile(); tile();
    while (cubes < n && d < total - cubeGap * k) {
      const p0 = at(d + (cubeGap - step * 0.5) * k);
      if (p0.turn) { tile(); continue; }   // no cube in a turn
      d += (cubeGap - step * 0.5) * k;
      const p = at(d), w = 78 * u, h = 70 * u;
      const s = { type: 'house', sxCube: true, px: p.x, py: p.y, w, h, sortY: p.y, skin: 'cube', wob: 0, doorX: p.x, doorW: w * 0.4, doorH: h * 0.45, doorY: p.y - h * 0.22,
        bbox: { x: p.x - w / 2, y: p.y - h, w, h } };
      g.structures.push(s);
      chain.push({ kind: 'cube', ...p, s, k: 0 });
      cubes++; sinceCube = 0;
      d += (cubeGap + step * 0.5) * k;
      for (let i = 0; i < 2 && d < total - step * 0.4; i++) tile();
    }
    while (d < total - step * 0.4 && sinceCube < 3) tile();
    chain.forEach((c, i) => { if (old[i] && old[i].kind === c.kind) c.k = old[i].k; });
    this.chain = chain;
    if (this.inner) this.inner._skinCubes();
    // (every cube rolls on the way the track runs: that is how it knocks the next domino over)
    for (const c of chain) if (c.kind === 'cube') c.s.rollDir = c.dx >= 0 ? 1 : -1;
  }
  get cubes() { return this.chain.filter(c => c.kind === 'cube'); }

  start() {
    // everybody starts behind a cube and waits there for the dominoes
    const g = this.g, cubes = this.cubes;
    g.hamsters.forEach((h, i) => { if (cubes.length) this._hide(h, cubes[i % cubes.length].s, 600); });
  }
  _hide(h, s, time) {
    h.state = 'hiding'; h.inHouse = s; h.x = s.doorX; h.y = s.doorY; h.lift = 0; h.vx = h.vy = 0; h.fly = null; h.food = null;
    h.peekTimer = 0; h.stateTimer = time; h.facingRight = true;
  }
  relayout() {
    this._build();
    if (this.phase === 'run' || this.phase === 'rise') { this.phase = this.chain[0].k > 0.5 ? 'down' : 'ready'; for (const c of this.chain) c.k = this.phase === 'down' ? 1 : 0; }
    if (this.phase === 'down') for (const c of this.cubes) { c.s.away = true; c.s.rollK = 1; c.s.backT = 1e9; }
  }

  _first() { return this.chain[0]; }

  update(dt, frozen) {
    const g = this.g, u = g.u, ch = this.chain;
    if (this.phase === 'run') {
      this.t += dt * (frozen ? 0 : 1);
      while (this.at < ch.length && this.t >= this.at * 0.11) {
        const c = ch[this.at];
        c.fall = true; this.stats.fell++;
        if (c.kind === 'cube') this._knock(c);
        else g.sfx('sxClack', this.at);
        this.at++;
      }
      for (const c of ch) if (c.fall) c.k = Math.min(1, c.k + dt / 0.2);
      if (this.at >= ch.length && ch[ch.length - 1].k >= 1) {
        this.phase = 'down'; this.stats.runs++;
        const l = ch[ch.length - 1];
        g.sfx('fanfare'); g.fx.confetti(l.x, l.y - 30 * u, 26, u);
        g.sayAt(l.x, l.y - 30 * u, SX_TEXT.dominoDone);
      }
    } else if (this.phase === 'rise') {
      this.t += dt;
      ch.forEach((c, i) => { if (this.t >= (ch.length - 1 - i) * 0.035) { c.fall = false; c.k = Math.max(0, c.k - dt / 0.16); } });
      if (ch.every(c => c.k <= 0)) {
        this.phase = 'ready'; this.stats.rebuilt++;
        const f = this._first();
        g.sfx('lantern');
        g.sayAt(f.x, f.y - 100 * u, SX_TEXT.dominoUp);
      }
    }
    // whoever jumps back towards a cube during the rebuild slips behind it on landing
    for (const h of g.hamsters) {
      const p = h.sx;
      if (!p || !p.hide) continue;
      if (h.state === 'fly') continue;
      if (h.state === 'wander' && !p.hide.away) this._hide(h, p.hide, 600);
      h.sx = null;
    }
  }

  // the chain has reached a cube: it rolls aside and whoever hid behind it stands there surprised
  _knock(c) {
    const g = this.g, s = c.s;
    this.stats.knocked++;
    const hid = g.hamsters.filter(h => h.state === 'hiding' && h.inHouse === s);
    const n0 = g.fx.parts.length;
    if (this.inner) this.inner._knock(s); else { s.away = true; s.backT = 5.5; for (const h of hid) { h.inHouse = null; h._idle(1.6, 'stand'); } }
    s.backT = 1e9;   // (it stays aside until the track is set up again)
    this.stats.uncovered += hid.length;
    // The dust of the rolling cube stays low, at the feet of whoever stood behind it (it used to
    // drift over the face), and is gone sooner
    for (const q of g.fx.parts.slice(n0)) if (q.kind === 'puff') { q.y = Math.max(q.y, s.py + g.hamR * 0.8); q.vy = Math.max(q.vy, -8 * g.u); q.life = Math.min(q.life, 0.4); q.grow *= 0.6; }
    // one line each, and never the same line in two bubbles at once
    for (const h of hid) g.bubbles = g.bubbles.filter(b => b.h !== h);
    if (hid.length && !g.sim) {
      const lines = LINES.dominoOut, shown = g.bubbles.map(b => b.text);
      let text = lines[this.line++ % lines.length];
      for (let i = 0; i < lines.length && shown.includes(text); i++) text = lines[this.line++ % lines.length];
      if (g.bubbles.length >= 3) g.bubbles.shift();
      g.bubbles.push({ h: hid[0], text, age: 0, dur: 1.5 + text.length * 0.05 });
      hid[0].sayCd = 5; g.sayGap = 1.3;
    }
    g.fx.shake(2.5 * g.u, 0.15);
  }

  pointerDown(x, y) {
    const g = this.g, u = g.u, f = this._first();
    if (Math.hypot(x - f.x, y - (f.y - 28 * u)) < 40 * u) {
      if (this.phase === 'ready') {
        this.phase = 'run'; this.t = 0; this.at = 0;
        if (this.stats.firstRun === null) this.stats.firstRun = g.levelTime;
        g.sfx('tap'); g.fx.ring(f.x, f.y - 28 * u, u, '#FFD34D');
      } else if (this.phase === 'down') {
        this.phase = 'rise'; this.t = 0;
        g.sfx('sxRise');
        // the cubes roll back and everybody still loose runs to hide again
        const cubes = this.cubes.map(c => c.s);
        for (const s of cubes) { s.away = false; s.backT = 0; }
        let said = false;
        for (const h of g.hamsters) {
          if (h === g.grabbedHamster || !(h.free || h.state === 'sleep' || h.state === 'eat' || h.state === 'pant' || h.state === 'dizzy')) continue;
          const free = cubes.filter(s => !g.hamsters.some(o => o !== h && ((o.state === 'hiding' && o.inHouse === s) || (o.sx && o.sx.hide === s))));
          if (!free.length) continue;
          const s = free.sort((p, q) => Math.hypot(p.px - h.x, p.py - h.y) - Math.hypot(q.px - h.x, q.py - h.y))[0];
          h.food = null; h.state = 'wander'; h.sx = { hide: s };
          h.launch(s.doorX, s.py - 4 * u, { T: 0.5, H: 46, next: 'wander' });
          if (!said) { g.say(h, 'dominoHide', true); said = true; }
        }
      }
      return true;
    }
    // a cube cannot be pushed over by hand here
    for (const c of this.cubes) {
      const q = c.s.bbox;
      if (c.s.away || x < q.x - 6 * u || x > q.x + q.w + 6 * u || y < q.y - 10 * u || y > q.y + q.h + 6 * u) continue;
      c.s.wob = 0.4; this.stats.cubeTaps++;
      g.sfx('bonk');
      g.sayAt(c.s.px, q.y - 26 * u, SX_TEXT.dominoCube[this.said++ % SX_TEXT.dominoCube.length]);
      return true;
    }
    return false;
  }

  items(items, ctx, t) {
    const g = this.g, u = g.u, s = 52 * u;
    this.chain.forEach((c, i) => {
      if (c.kind !== 'tile') return;
      items.push({ y: c.y + (c.k > 0.5 ? -g.hamR : 0), draw: () => dominoTile(ctx, c.x, c.y, s, DOMINO[c.pal], c.dx, c.dy, c.k, u, i === 0, t) });
    });
  }
  drawFloor(ctx, t) {
    // the first domino calls for a tap: a ring on the mat under it
    const g = this.g, u = g.u, f = this._first();
    // The mat is a shade deeper and warmer here than in the ordinary levels of this room: its blue
    // and lilac patches are as light and as grey as the grey-brown coat, which got lost on them
    // (measured over many games: every lighter or cooler tint made the pale coats worse)
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#EBC8A0';
    ctx.fillRect(-40, g.floorY, g.W + 80, g.H - g.floorY + 40); ctx.restore();
    if (this.phase !== 'ready' && this.phase !== 'down') return;
    const k = 0.5 + 0.5 * Math.sin(t * 5);
    ctx.save();
    ctx.strokeStyle = `rgba(255,211,77,${0.55 + 0.45 * k})`; ctx.lineWidth = 4 * u;
    ctx.beginPath(); ctx.ellipse(f.x, f.y, (26 + 5 * k) * u, (10 + 2 * k) * u, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  drawOver(ctx, t) {
    const g = this.g, u = g.u, f = this._first();
    if ((this.phase !== 'ready' && this.phase !== 'down') || g.won || g.failed) return;
    if (this.phase === 'ready' && this.stats.runs > 0 && this.stats.rebuilt === 0) return;
    const label = this.phase === 'ready' ? SX_TEXT.dominoGo : SX_TEXT.dominoAgain;
    const fs = Math.round(15 * u), y = f.y - (this.phase === 'ready' ? 84 : 44) * u - Math.abs(Math.sin(t * 4)) * 5 * u;
    ctx.save();
    ctx.font = `900 ${fs}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const tw = ctx.measureText(label).width + fs * 1.2, x = clamp(f.x, tw / 2 + 6, g.W - tw / 2 - 6);
    box(ctx, x - tw / 2, y - fs * 0.85, tw, fs * 1.7, fs * 0.85, '#FFFFFF', '#C2255C', 2.4 * u);
    ctx.beginPath(); ctx.moveTo(f.x - 7 * u, y + fs * 0.8); ctx.lineTo(f.x, y + fs * 0.8 + 9 * u); ctx.lineTo(f.x + 7 * u, y + fs * 0.8); ctx.closePath(); paint(ctx, '#C2255C');
    ctx.fillStyle = '#3F2214'; ctx.fillText(label, x, y + 1);
    ctx.restore();
  }

  keepOut() { const u = this.g.u, f = this._first(); return [{ x: f.x - 60 * u, y: f.y - 104 * u, w: 120 * u, h: 110 * u }]; }
  state() {
    const f = this._first();
    return { phase: this.phase, first: { x: f.x, y: f.y - 28 * this.g.u }, n: this.chain.length, down: this.chain.filter(c => c.k >= 1).length,
      cubes: this.cubes.map(c => ({ x: c.s.px, y: c.s.py - c.s.h * 0.5, away: !!c.s.away })), tiles: this.chain.filter(c => c.kind === 'tile').map(c => ({ x: c.x, y: c.y, k: c.k })),
      stats: { ...this.stats } };
  }
};
addSfx('sxClack', (ac, tone, noise) => { tone({ f0: 900 + Math.random() * 300, f1: 500, dur: 0.05, vol: 0.11, type: 'triangle' }); noise({ dur: 0.03, vol: 0.1, freq: 2600 }); });
addSfx('sxRise', (ac, tone) => { for (let i = 0; i < 6; i++) tone({ f0: 500 + i * 110, dur: 0.05, vol: 0.07, type: 'triangle', at: i * 0.05 }); });

// ═════════════════════════ T12: Velká tajná oslava ═════════════════════════
// The grand party on the stage: the hamster personalities march round in a parade (and stop for
// a pose on every big beat), confetti falls, and every few seconds a surprise from one of the
// other secret levels drops in. Hamsters are picked straight out of the parade.
const CAMEOS = ['s4', 's2', 's7', 's10', 's6', 's1', 's8', 's5', 's11', 's3', 's9'];
const CONF = ['#F2679B', '#FFC83D', '#6FC3EE', '#7CCB6B', '#B79AE0', '#FFFFFF'];

MODES.party = class {
  constructor(g, cfg, inner) {
    this.g = g; this.inner = inner;
    this.conf = []; this.cameo = null; this.next = 10.4; this.ci = 0; this.chat = 4; this.beatN = -1;   // (the first surprise comes when the hint card is gone)
    this.stats = { cameos: [], laps: 0, grabs: 0, rejoined: 0, poses: 0, marched: 0 };
  }
  // the loop the parade walks: an ellipse on the free part of the stage
  _path() {
    const g = this.g, a = g.area, b = a.block, R = g.hamR, wide = g.W > g.H;
    const x0 = a.minX + R * 0.9, x1 = wide ? b.x0 - R * 0.9 : a.maxX - R * 0.9;
    const y0 = wide ? a.minY + R * 0.9 : Math.max(a.minY + R, b.y1 + R * 0.7), y1 = a.maxY - R * 0.15;
    return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, ax: Math.max(40, (x1 - x0) / 2), ay: Math.max(24, (y1 - y0) / 2) };
  }
  _at(phi) { const p = this.p; return { x: p.cx + Math.cos(phi) * p.ax, y: p.cy + Math.sin(phi) * p.ay }; }
  get marchers() { return this.g.hamsters.filter(h => h.state === 'carried' && h.sx && h.sx.phi !== undefined); }

  start() {
    const g = this.g, hs = g.hamsters;
    this.p = this._path();
    g.foodMax = 0; g.foods = [];
    hs.forEach((h, i) => { const s = take(h); s.phi = i * TAU / hs.length; s.join = null; if (h.type === 'jedlik') h.cheeks = 1; this._put(h); });
    if (!g.sim) this.conf = Array.from({ length: 46 }, (_, i) => ({ x: rnd(i + 1) * g.W, y: HUD_H + rnd(i + 90) * (g.H - HUD_H), r: rnd(i + 30) * 6, vr: (rnd(i + 60) - 0.5) * 5, c: i % CONF.length, s: 0.6 + rnd(i + 7) * 0.7 }));
  }
  relayout() { this.p = this._path(); for (const h of this.g.hamsters) if (h.state !== 'home' && h.sx && h.sx.phi !== undefined) { take(h); h.sx.join = null; this._put(h); } }
  _put(h) {
    const q = this._at(h.sx.phi);
    h.x = q.x; h.y = q.y; h.facingRight = -Math.sin(h.sx.phi) * this.p.ax > 0;
  }
  // back into the parade at the nearest spot of the loop
  _join(h) {
    const p = this.p, s = take(h);
    s.join = { x: h.x, y: h.y, k: 0 };
    s.phi = Math.atan2((h.y - p.cy) / p.ay, (h.x - p.cx) / p.ax);
    this.stats.rejoined++;
    this._put(h);
  }

  update(dt, frozen) {
    const g = this.g, u = g.u, p = this.p, pu = g.activePowerUp;
    for (const h of g.hamsters) { const st = h.state; if (st !== 'home' && st !== 'grabbed' && st !== 'fly' && st !== 'carried') this._join(h); }
    const ms = this.marchers, n = ms.length, b = this.inner && this.inner.beat;
    const pose = g.statue > 0;
    if (pose && !this._posed) this.stats.poses++;
    this._posed = pose;
    const hop = b && b.n !== this.beatN;
    if (b) this.beatN = b.n;
    const slow = frozen || pose ? 0 : pu && pu.type === 'slowmo' ? 0.3 : 1;
    // everybody keeps the same pace; the gaps even out when somebody leaves the line
    const v = 58 * u * slow;
    for (const h of ms) {
      const s = h.sx, sp = Math.hypot(Math.sin(s.phi) * p.ax, Math.cos(s.phi) * p.ay) || 1;
      const d = v / sp * dt;
      s.phi += d; this.stats.marched += d;
      if (s.phi > Math.PI) { s.phi -= TAU; this.stats.laps++; }
      h.dance = pose;
      if (hop && !pose) h.sqv = -3.5;
      if (s.join && (s.join.k += dt / 0.4) >= 1) s.join = null;
    }
    // spacing: each one drifts away from the neighbour that is too close (nobody moves during the pose)
    if (!pose) for (const h of ms) for (const o of ms) {
      if (o === h) continue;
      let d = o.sx.phi - h.sx.phi; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
      const min = TAU / Math.max(n, 8) * 0.92;
      if (Math.abs(d) < min) h.sx.phi -= Math.sign(d || 1) * (min - Math.abs(d)) * Math.min(1, dt * 3);
    }
    for (const h of ms) this._put(h);
    // confetti drifting down all the time
    for (const c of this.conf) {
      c.y += (26 + c.s * 30) * u * dt; c.x += Math.sin(g.time * 1.3 + c.r) * 14 * u * dt; c.r += c.vr * dt;
      if (c.y > g.H + 8) { c.y = HUD_H - 8; c.x = Math.random() * g.W; }
    }
    // the surprises, one after another
    if (this.cameo) {
      const c = this.cameo;
      c.t += dt;
      if (c.id === 's8' && c.t < c.T) g.activePowerUp = { type: 'slowmo', timeLeft: Math.max(0.05, c.T - c.t), cursorX: 0, cursorY: 0, nearestId: null };
      if (c.t >= c.T) { if (c.id === 's8') g.activePowerUp = null; this.cameo = null; this.next = 1.2; }
    } else if (!frozen && (this.next -= dt) <= 0) {
      const id = CAMEOS[this.ci++ % CAMEOS.length], def = SECRET_LEVELS.find(q => q.id === id);
      this.cameo = { id, t: 0, T: 3.6 };
      if (!this.stats.cameos.includes(id)) this.stats.cameos.push(id);
      g.sfx(id === 's4' ? 'sxQuack' : id === 's9' ? 'happyBark' : id === 's6' ? 'sxShake' : id === 's11' ? 'sxRise' : 'magic');
      if (id === 's6') g.fx.shake(5 * u, 0.6);
      // (at the top of the curtain, where the hint card was: clear of the home, the beat meter and the stage)
      if (def) g.fx.text(g.W / 2, HUD_H + 32 * u, SX_TEXT.surprise(def.name), { col: '#C2255C', size: 19 * u, life: 2.4, icon: 'star', rise: 0 });
    }
    if (!g.sim && (this.chat -= dt) <= 0) {
      this.chat = 4.5 + Math.random() * 3.5;
      if (ms.length) g.say(pick(ms), 'parade');
    }
  }
  onArrive(h) {
    const g = this.g;
    if (this.inner) this.inner.cheer = 1.4;
    g.sfx('cheer'); g.fx.confetti(g.home.x + g.home.w / 2, g.home.y, 18, g.u);
  }

  pointerDown(x, y, kind) {
    const g = this.g, pad = (kind === 'touch' ? 18 : 12) * g.u;
    let best = null, bd = 1e9;
    for (const h of this.marchers) {
      if (!h.containsPoint(x, y, pad)) continue;
      const d = Math.hypot(x - h.x, y - h.y);
      if (d < bd) { bd = d; best = h; }
    }
    if (!best) return false;
    this.stats.grabs++;
    best.dance = false;
    return pickUp(g, best, x, y, kind, g.sim ? null : playSqueek);
  }

  // The party on the wall and on the floor: pennants, balloons and whatever the surprise brings
  drawFloor(ctx, t) {
    const g = this.g, u = g.u, W = g.W, p = this.p, c = this.cameo, top = HUD_H + 6 * u;
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // pennants across the top of the curtain
    const n = Math.max(3, Math.round(W / (150 * u))), seg = W / n;
    ctx.beginPath(); ctx.moveTo(0, top);
    for (let i = 0; i < n; i++) ctx.quadraticCurveTo((i + 0.5) * seg, top + 26 * u, (i + 1) * seg, top);
    paint(ctx, null, 'rgba(255,255,255,0.6)', 1.6 * u);
    for (let i = 0; i < n * 5; i++) {
      const q = ((i % 5) + 0.5) / 5, x = (Math.floor(i / 5) + q) * seg, y = top + 26 * u * 2 * q * (1 - q) + 1 * u, sw = Math.sin(t * 2 + i) * 1.5 * u;
      ctx.beginPath(); ctx.moveTo(x - 8 * u, y); ctx.lineTo(x + 8 * u, y); ctx.lineTo(x + sw, y + 17 * u); ctx.closePath(); paint(ctx, CONF[i % 5], 'rgba(40,20,60,0.35)', 1 * u);
    }
    // the ring the parade walks on
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 16 * u; ctx.setLineDash([3 * u, 20 * u]);
    ctx.beginPath(); ctx.ellipse(p.cx, p.cy + g.hamR * 0.68, p.ax, p.ay, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    if (c) {
      const k = clamp(Math.min(c.t / 0.5, (c.T - c.t) / 0.5), 0, 1);
      if (c.id === 's10') {
        // the little planet in the middle of the ring
        const r = Math.min(p.ax, p.ay) * 0.52 * ease(k), cy = p.cy + g.hamR * 0.3;
        glow(ctx, p.cx, cy, r * 1.5, '170,235,215', 0.3 * k);
        disc(ctx, p.cx, cy, r, '#9BDCC2', '#4F9C86', 2 * u);
        for (const [ax, ay, ar] of [[-0.4, -0.1, 0.22], [0.3, 0.3, 0.26], [0.35, -0.45, 0.14]]) oval(ctx, p.cx + ax * r, cy + ay * r, ar * r, ar * r * 0.8, '#7FCBB0', '#5DAE96', 1.2 * u);
      } else if (c.id === 's11') {
        // dominoes along the back of the stage fall one after another
        const m = Math.max(6, Math.floor((p.ax * 2) / (34 * u)));
        for (let i = 0; i < m; i++) dominoTile(ctx, p.cx - p.ax + (i + 0.5) * (p.ax * 2 / m), g.floorY + 30 * u, 40 * u, DOMINO[i % 5], 1, 0, clamp((c.t - 0.7 - i * 0.1) / 0.2, 0, 1) * k + (1 - k), u, false, t);
      } else if (c.id === 's9') {
        // Bobík in his nightcap trots across the back of the stage
        const d = { x: lerp(-70 * u, W + 70 * u, c.t / c.T), y: g.floorY + 44 * u, r: 40 * u, dir: 1, state: 'run', pet: 0, ball: false, hat: false };
        drawDog(ctx, d, u, t);
        nightcap(ctx, d.x + d.r * 0.78, d.y - d.r * 0.86 - Math.abs(Math.sin(t * 14)) * d.r * 0.16, d.r * 0.48, 1, t, u);
      }
    }
    ctx.restore();
  }

  items(items, ctx, t, grabbed, outfit) {
    const g = this.g, R = g.hamR, p = this.p, c = this.cameo;
    const k = c ? clamp(Math.min(c.t / 0.4, (c.T - c.t) / 0.4), 0, 1) : 0, id = c ? c.id : null;
    this.marchers.forEach((h, i) => {
      const s = h.sx;
      let x = h.x, y = h.y;
      if (s.join) { const e = ease(clamp(s.join.k, 0, 1)); x = lerp(s.join.x, h.x, e); y = lerp(s.join.y, h.y, e); }
      items.push({ y: y + R * 0.68, draw: () => {
        ctx.save();
        if (!g.won && !g.failed) { ctx.save(); ctx.translate(x, y); drawCatchGlow(ctx, R, h.t + h.id * 1.9); ctx.restore(); }
        ctx.translate(x - h.x, y - h.y);
        const fy = h.y + R * 0.68;
        // the surprise of the moment changes how the marchers look (never where they can be grabbed)
        let scale = 1;
        if (id === 's2' && i === 0) scale = 1 + 0.75 * ease(k);
        if (id === 's3') scale = 1 - 0.5 * ease(k);
        if (scale !== 1) { ctx.translate(h.x, fy); ctx.scale(scale, scale); ctx.translate(-h.x, -fy); }
        if (id === 's1') { ctx.translate(h.x, h.y); ctx.rotate(Math.PI * ease(k)); ctx.translate(-h.x, -h.y); }
        if (id === 's10') { const a = Math.atan2(h.y - p.cy, h.x - p.cx) + Math.PI / 2; ctx.translate(h.x, h.y); ctx.rotate(a * ease(k)); ctx.translate(-h.x, -h.y); }
        if (id === 's4' && k > 0.5) {
          rubberDuck(ctx, h.x, fy + 6 * g.u, R * 1.05, h.facingRight ? 1 : -1, t + i, 'back');
          ctx.save(); ctx.translate(-(h.facingRight ? 1 : -1) * R * 0.15, -R * 0.62); drawAs(h, ctx, outfit, 'riding'); ctx.restore();
          rubberDuck(ctx, h.x, fy + 6 * g.u, R * 1.05, h.facingRight ? 1 : -1, t + i, 'front');
        } else if (id === 's7' && k > 0.5) asShadow(ctx, g, h, (oc) => drawAs(h, oc, outfit, 'wander', 0.999));
        else drawAs(h, ctx, outfit, 'wander', 0.999);
        ctx.restore();
      } });
    });
  }

  drawOver(ctx, t) {
    const g = this.g, u = g.u, c = this.cameo;
    ctx.save();
    for (const f of this.conf) {
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.r); ctx.globalAlpha = 0.85;
      ctx.fillStyle = CONF[f.c]; ctx.fillRect(-4 * u * f.s, -2 * u * f.s, 8 * u * f.s, 4 * u * f.s); ctx.restore();
    }
    if (c) {
      const k = clamp(Math.min(c.t / 0.5, (c.T - c.t) / 0.5), 0, 1);
      if (c.id === 's5' && !g.sim) {
        // the lights go down and fireflies circle the parade
        const p = this.p, flies = Array.from({ length: 6 }, (_, i) => { const a = t * 0.9 + i * TAU / 6; return { x: p.cx + Math.cos(a) * p.ax * 0.7, y: p.cy + Math.sin(a) * p.ay * 0.7 - 30 * u, k: 1, ph: i * 2 }; });
        const hm = g.home, holes = [{ x: hm.x + hm.w / 2, y: hm.y + hm.h * 0.5, rx: hm.w * 0.86, ry: hm.h, k: 0.8 }];
        for (const f of flies) holes.push({ x: f.x, y: f.y + 26 * u, rx: 120 * u, ry: 100 * u, k: 0.95 });
        for (const h of this.marchers) holes.push({ x: h.x, y: h.y, rx: h.radius * 1.5, ry: h.radius * 1.3, k: 0.6, flat: 0.8 });
        drawDarkness(ctx, g.W, g.H, HUD_H - 8, 0.62 * k, holes);
        ctx.globalAlpha = k; for (const f of flies) drawFirefly(ctx, f, u, t); ctx.globalAlpha = 1;
      } else if (c.id === 's6') {
        ctx.fillStyle = `rgba(255,255,255,${0.9 * k})`; ctx.beginPath();
        for (let i = 0; i < 70; i++) {
          const x = (rnd(i + 3) * g.W + Math.sin(t * 2 + i) * 30 * u + c.t * 60 * u * (i % 2 ? 1 : -1) + g.W * 4) % g.W, y = HUD_H + ((rnd(i + 9) + c.t * (0.16 + rnd(i) * 0.12)) % 1) * (g.H - HUD_H);
          ctx.moveTo(x + 3 * u, y); ctx.arc(x, y, (1.4 + rnd(i + 5) * 2.2) * u, 0, TAU);
        }
        ctx.fill();
      }
    }
    ctx.restore();
  }

  state() {
    return { path: { ...this.p }, marchers: this.marchers.map(h => ({ id: h.id, phi: h.sx.phi, x: h.x, y: h.y, type: h.type })), cameo: this.cameo ? { id: this.cameo.id, t: this.cameo.t } : null,
      posing: this.g.statue > 0, confetti: this.conf.length, stats: { ...this.stats, cameos: [...this.stats.cameos] } };
  }
};

// ═════════════════════════ Album ═════════════════════════
ALBUM_LOOK3.m_tajemstvi = { eyes: 'happy', mouth: 'grin', extra(c, w, h, layer) {
  if (layer === 'under') {
    glow(c, w / 2, h * 0.5, 46, '211,180,245', 0.7);
    return;
  }
  // a medal on a ribbon and a few keyholes of light
  c.lineJoin = 'round';
  c.beginPath(); c.moveTo(w * 0.72, h * 0.5); c.lineTo(w * 0.80, h * 0.5); c.lineTo(w * 0.83, h * 0.68); c.lineTo(w * 0.69, h * 0.68); c.closePath(); paint(c, '#9B6BE8', '#7A4FC0', 1.2);
  disc(c, w * 0.76, h * 0.76, 11, '#FFD34D', '#C99018', 1.6);
  starPath(c, w * 0.76, h * 0.76, 6.5); paint(c, '#FFF6D0', '#C99018', 0.8);
  for (const [x, y, r] of [[0.14, 0.22, 5], [0.86, 0.2, 4], [0.2, 0.8, 3.5]]) { starPath(c, w * x, h * y, r); paint(c, '#B994E6'); }
} };
