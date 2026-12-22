// Secret levels T3–T12.
//  • The finder: in the ordinary levels of a world it watches the thing the riddle names
//    (the wall clock, the rubber duck, Bobík…), answers every tap and unlocks the secret level.
//  • The modes: what each secret level changes (one rule each); they plug into the game through
//    the same hooks as the worlds of worlds3.js (see wrapSecret).
// Every hamster here is drawn by the shared functions of hamster.js, only moved, scaled, rotated
// or turned into a silhouette.
import { HUD_H } from './game.js';   // (a cycle: only read while a level runs)
import { SECRET_LEVELS } from './levels.js';
import { FONT, homeBounds } from './render.js';
import { bubbleBox, drawBubble } from './scene.js';
import { addSfx } from './audio.js';
import { LINES, MOMENTS, pick } from './texts.js';
import { ALBUM_LOOK3 } from './worlds3.js';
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
function glow(c, x, y, r, rgb, a) {
  const g = c.createRadialGradient(x, y, r * 0.1, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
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
  // the pegboard: hammer, saw, wrench (to be tapped in this order)
  dilna(g, L) {
    const bw = Math.min(124, L.avail - 16), bh = Math.min(74, -L.T - 44), bx = 14, by = L.T + (-L.T - 8 - bh) * 0.36;
    const parts = [
      { key: 'hammer', cx: bx + 20, cy: by + bh * 0.5, r: 13, x0: -1e3, x1: bx + 35, draw(c) {
        c.lineCap = 'round';
        line(c, bx + 20, by + 22, bx + 20, by + bh - 12, '#C98A4E', 4); box(c, bx + 9, by + 12, 22, 10, 2.5, '#9AA6B8', '#6E7B90');
      } },
      { key: 'saw', cx: bx + 64, cy: by + 27, r: 16, x0: bx + 35, x1: bx + 95, draw(c) {
        c.beginPath(); c.moveTo(bx + 42, by + 18); c.lineTo(bx + 92, by + 26); c.lineTo(bx + 92, by + 32); c.lineTo(bx + 42, by + 36); c.closePath(); paint(c, '#DCE3EC', '#8A96A8');
        c.beginPath(); for (let x = bx + 46; x < bx + 92; x += 5) { c.moveTo(x, by + 35.6 - (x - bx - 42) * 0.076); c.lineTo(x + 2.5, by + 39 - (x - bx - 42) * 0.076); c.lineTo(x + 5, by + 35.2 - (x - bx - 42) * 0.076); } paint(c, null, '#8A96A8', 0.9);
        box(c, bx + 32, by + 14, 14, 26, 5, '#E8743B', '#B5521F'); box(c, bx + 36, by + 20, 6, 13, 3, '#E7CFA2', '#B5521F', 0.9);
      } },
    ];
    if (bw > 110) parts.push({ key: 'wrench', cx: bx + 104, cy: by + bh * 0.5, r: 13, x0: bx + 95, x1: 1e3, draw(c) {
      c.lineCap = 'round';
      line(c, bx + 104, by + 20, bx + 104, by + bh - 14, '#9AA6B8', 4.2); disc(c, bx + 104, by + 17, 6, '#9AA6B8', '#6E7B90'); disc(c, bx + 104, by + 14.5, 2.6, '#E7CFA2');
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
    this.pops = []; this.bub = null; this.wrongT = 0;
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

  _hit(x, y) {
    const th = this.things();
    if (!th) return null;
    if (th.board) {
      const d = th.L.d, fy = this.g.floorY, pad = Math.max(0, (52 - (th.board.y1 - th.board.y0) * d) / 2);
      if (y < fy + th.board.y0 * d - pad || y > fy + th.board.y1 * d + pad) return null;
      const first = th.parts[0], last = th.parts[th.parts.length - 1];
      if (x < first.x - Math.max(30, 24 * d) || x > last.x + Math.max(30, 24 * d)) return null;
      return th.parts.find(p => x >= p.x0 * d && x < p.x1 * d) || null;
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
        if (!this.seqAt) { g.sfx('no'); this.wrongT = 0.5; }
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
    this.pops.push({ key: p.key, t: 0, T: big ? 1.1 : 0.55, big });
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
    const u = g.u, T = FIND_TEXT[spec.watch];
    g.fx.text(clamp(x, 110 * u, g.W - 110 * u), Math.max(HUD_H + 30 * u, y), T(this.n, spec.count), { col: '#7A4FC0', size: 18 * u, life: 1.9, icon: 'star', rise: 22 });
    if (this.n === 2) this._soon = 1.1;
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
    if (this.wrongT > 0) this.wrongT -= dt;
    if (this._soon > 0 && (this._soon -= dt) <= 0 && !this.known) {
      const u = g.u, soon = FIND_TEXT[this.spec.watch + 'Soon'];
      g.fx.text(g.W / 2, HUD_H + 34 * u, soon, { col: '#7A4FC0', size: 17 * u, life: 2.2, rise: 0 });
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
      bubble: this.bub ? this.bub.text : null, pops: this.pops.length,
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
    this.mode = new MODES[cfg.mode](g, cfg, inner);
  }
  get darkMul() { return this.inner ? this.inner.darkMul : 1; }
  get beat() { return this.inner ? this.inner.beat : null; }
  get wave() { return this.inner ? this.inner.wave : null; }
  _both(name, ...a) {
    if (this.inner) this.inner[name](...a);
    if (this.mode[name]) this.mode[name](...a);
  }
  start() { this._both('start'); }
  relayout() { this._both('relayout'); }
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
  keepOut() { return [...(this.inner ? this.inner.keepOut() : []), ...(this.mode.keepOut ? this.mode.keepOut() : [])]; }
  state() { return { ...(this.inner ? this.inner.state() : {}), sx: { mode: this.cfg.mode, ...(this.mode.state ? this.mode.state() : {}) } }; }
}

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
