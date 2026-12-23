import { bloom, contactShadow, grain, layer, light, materialRandom, oval, stamp } from './material.js';
import { hamsterRect, bubbleRect } from './scene.js';
import { FONT, homeLabelBox } from './render.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const TAU = Math.PI * 2;
const LEAVES = [
  ['#ccd484', '#829353', '#435d42', '#254a38'],
  ['#c5ce79', '#8ca459', '#53794b', '#2a513c'],
  ['#c6da9d', '#79a273', '#497b5b', '#315545'],
  ['#dbc58d', '#9d9a59', '#647447', '#394f3f'],
];

export const JUNGLE_ROOM = { id: 'dzungle', name: 'Džungle', stars: 40, home: 'hollow', hide: 'leaves', hideName: 'listí' };
export const JUNGLE_LEVELS = [
  { ham: ['obyc', 'zvedavec', 'spac'], speed: .94, structs: ['hide'], w4: { scene: 0 },
    hint: 'Rozhrň listí. Kdo se tam schoval?', tip: 'Ťukni do listí, chvilku počkej a chyť křečka, až vykoukne.', times: [65, 16, 29] },
];

function leaf(c, x, y, length, width, angle, palette, seed, detail = true) {
  const [pale, mid, deep, dark] = palette;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(length * .10, -width * .71, length * .31, -width * .66, length * .48, -width * .49);
  c.bezierCurveTo(length * .72, -width * .55, length * .82, -width * .06, length, 0);
  c.bezierCurveTo(length * .78, width * .12, length * .63, width * .49, length * .46, width * .40);
  c.bezierCurveTo(length * .31, width * .60, length * .09, width * .35, 0, 0);
  c.fillStyle = light(c, length * .16, -width * .73, length * .62, width * .59, [mid, pale, mid, deep, dark]);
  c.fill();
  c.save();
  c.clip();
  bloom(c, length * .40, -width * .30, length * .49, width * .60,
    [[0, '#f2dda549'], [.58, '#eadc9221'], [1, '#eadea600']]);
  bloom(c, length * .62, width * .35, length * .57, width * .51,
    [[0, '#3c3b4a57'], [.6, '#51495824'], [1, '#51495800']]);
  if (detail) {
    grain(c, 0, -width, length, width * 2, 'leaf', seed, 2.4);
    grain(c, 0, -width, length, width * 2, 'moss', seed + 91, .8);
  }
  c.strokeStyle = light(c, 0, 0, length, 0, ['#efdfad05', '#ecd8a268', '#eed9a02f', '#ede1ac06']);
  c.lineWidth = .72;
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(length * .27, -width * .19, length * .75, .02 * width, length, 0);
  for (let i = 1; i < 8; i++) {
    const at = i / 9, px = length * at, py = -Math.sin(at * Math.PI) * width * .075;
    const edge = Math.sin(at * Math.PI) * width;
    c.moveTo(px, py);
    c.bezierCurveTo(px + length * .03, py - edge * .13, px + length * .06, py - edge * .33, px + length * .13, py - edge * .35);
    c.moveTo(px, py);
    c.bezierCurveTo(px + length * .046, py + edge * .12, px + length * .10, py + edge * .31, px + length * .16, py + edge * .26);
  }
  c.stroke();
  c.restore();
  c.restore();
}

function trunk(c, x, top, base, size, bend, far, seed) {
  c.save();
  c.translate(x, base);
  const height = base - top;
  c.beginPath();
  c.moveTo(-size, 0);
  c.bezierCurveTo(-size * .14, -height * .14, bend - size * .29, -height * .72, bend - size * .32, -height);
  c.lineTo(bend + size * .51, -height);
  c.bezierCurveTo(bend + size * .16, -height * .54, size * .42, -height * .16, size * 1.16, -size * .01);
  c.quadraticCurveTo(size * .29, -size * .29, .01, size * .20);
  c.quadraticCurveTo(-size * .36, -size * .04, -size, 0);
  c.fillStyle = light(c, -size * .4, -height * .42, size * .64, -height * .24,
    far ? ['#bbc19a', '#99a787', '#788f78'] : ['#b2a068', '#897e51', '#655c44', '#495041']);
  c.fill();
  c.clip();
  if (!far) {
    const rand = materialRandom(seed);
    for (let i = 0; i < 46; i++) {
      const px = (rand() - .5) * size * 1.8;
      c.strokeStyle = i % 2 ? 'rgba(239,208,142,.15)' : 'rgba(53,42,45,.15)';
      c.lineWidth = .35 + rand() * .65;
      c.beginPath();
      c.moveTo(px + bend, -height);
      c.bezierCurveTo(px + bend * .62, -height * .67, px * .41, -height * .12, px * 1.8, size * .09);
      c.stroke();
    }
    grain(c, -size, -height, size * 2, height + size * .2, 'bark', seed, 1.4);
    bloom(c, -size * .25, -size * .18, size, size * .9, [[0, '#9ba165'], [.58, '#78845199'], [1, '#75804e00']]);
    grain(c, -size, -size * .6, size * 2, size, 'moss', seed + 52);
  }
  c.restore();
}

const VIEWS = [
  { falls: .31, left: -.05, right: 1.01, tint: ['#f6dda0', '#dbd99c', '#9dac78', '#718b68'], ground: ['#b6ad74', '#ddc69a', '#c4aa7e', '#a28c67'] },
];

function waterfall(c, x, y, u) {
  c.save();
  c.translate(x, y);
  c.scale(u, u);
  for (const [px, py, w, h] of [[0, -18, 68, 51], [-32, -30, 30, 42], [30, -37, 29, 49]]) {
    bloom(c, px, py, w, h, [[0, '#8a9b8099'], [.66, '#7991808c'], [1, '#84a08a00']]);
  }
  oval(c, 3, 25, 55, 10, light(c, -27, 16, 30, 38, ['#a9b79b', '#90b4a1', '#779783']));
  const rand = materialRandom(976);
  for (let i = 0; i < 32; i++) {
    const px = rand() * 29 - 14, dy = rand() * 13;
    c.strokeStyle = light(c, 0, -54, 4, 28, ['#f4eed0c0', '#c8e3cc', '#bddac6', '#e8e4bc70']);
    c.lineWidth = .55 + rand() * 2.3;
    c.beginPath();
    c.moveTo(px, -51 + dy);
    c.bezierCurveTo(px - 1, -28, px * .74, 12, px * 1.39 + 5, 23 + Math.sin(i) * 4);
    c.stroke();
  }
  bloom(c, 4, 23, 54, 12, [[0, '#eeeac3b0'], [.57, '#d6e3bc45'], [1, '#d6e3bc00']]);
  c.restore();
}

export function drawJungle(c, W, H, top, floor, u, scene = 0) {
  const v = VIEWS[scene], rand = materialRandom(3301 + scene * 712), wall = floor - top;
  const scale = clamp(wall / 169, .36, 1.5);
  const ax = W * v.falls;
  c.fillStyle = light(c, W * .28, top - 40 * scale, W * .72, floor + 60 * scale, v.tint);
  c.fillRect(0, 0, W, floor + 20 * scale);
  c.save();
  c.beginPath();
  c.rect(0, top, W, floor - top + 36 * scale);
  c.clip();
  c.filter = `blur(${Math.max(1.4, 3.4 * scale)}px)`;
  for (let i = 0; i < 23; i++) {
    const x = rand() * W, s = (7 + rand() * 32) * scale;
    trunk(c, x, top - 15, top + wall * (.51 + rand() * .4), s, (rand() - .5) * 65 * scale, true, i);
  }
  for (let i = 0; i < 47; i++) {
    const x = rand() * W, y = top + rand() * wall * .92;
    leaf(c, x, y, (18 + rand() * 105) * scale, (10 + rand() * 30) * scale, rand() * TAU,
      ['#e0db9d', '#bdc493', '#9aaf89', '#809a7d'], i, false);
  }
  c.filter = `blur(${Math.max(.7, 1.2 * scale)}px)`;
  waterfall(c, ax, floor - 39 * scale, scale);
  c.restore();

  // The clearing is a continuous slope. Distant banks stay behind its contour.
  c.beginPath();
  c.moveTo(0, floor - 1 * scale);
  c.bezierCurveTo(W * .26, floor + 34 * scale, W * .72, floor - 25 * scale, W, floor + 4 * scale);
  c.lineTo(W, H);
  c.lineTo(0, H);
  c.closePath();
  c.fillStyle = light(c, W * .16, floor, W * .7, H, v.ground);
  c.fill();
  c.save();
  c.clip();
  bloom(c, W * .31, floor + (H - floor) * .34, W * .7, (H - floor) * .75,
    [[0, '#fff0bd70'], [.48, '#f3d9a945'], [1, '#f3d9a900']]);
  for (let i = 0; i < 270; i++) {
    const x = rand() * W, t = rand(), y = floor + (H - floor) * t;
    const size = (2 + rand() * 14) * (.48 + t) * scale;
    if (i % 3 || x < W * .19 || x > W * .78) {
      bloom(c, x, y, size * 3, Math.max(1, size * .64),
        [[0, i % 2 ? '#f6e1ab35' : '#78835428'], [.52, i % 2 ? '#f6e1ab16' : '#777a541b'], [1, '#89694d00']]);
    }
  }
  grain(c, 0, floor, W, H - floor, 'felt', 5619 + scene, .56);
  c.restore();

  for (const [i, x] of [W * v.left, W * v.right].entries()) {
    const dir = i ? -1 : 1;
    const base = floor + (i ? 36 : 58) * scale;
    trunk(c, x, top - 15, base, 67 * scale, -dir * 25 * scale, false, 83 + i);
    for (let j = 0; j < 17; j++) {
      const y = top + (j < 11 ? rand() * wall * .54 : wall + rand() * 43 * scale);
      leaf(c, x - dir * rand() * 17 * scale, y, (33 + rand() * (j < 11 ? 116 : 57)) * scale,
        (18 + rand() * 28) * scale, i ? Math.PI + (rand() - .5) * 1.7 : (rand() - .5) * 1.7, LEAVES[j % 4], i * 31 + j);
    }
  }
  c.save();
  c.globalCompositeOperation = 'screen';
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(W * (.24 + i * .12), top + wall * .57);
    c.rotate(-.43);
    bloom(c, 0, 0, (12 + i * 6) * scale, wall * 1.06,
      [[0, '#ffdc7f60'], [.41, '#f6d18b3b'], [.77, '#e7bf7719'], [1, '#ffde9000']]);
    c.restore();
  }
  c.restore();
  // Low foreground leaves are cropped by the lower corners of the lens.
  for (let i = 0; i < 11; i++) {
    const side = i % 2, width = W * .045, x = side ? W + width * .13 : -width * .13;
    const y = H - rand() * 22 * u;
    leaf(c, x, y, (13 + rand() * 16) * u, (5 + rand() * 8) * u, side ? 3.35 + rand() * .75 : -.2 - rand() * .8, LEAVES[i % 4], i + 291);
  }
}

function opening(c, w, h) {
  c.beginPath();
  c.moveTo(w * .12, h * .88);
  c.bezierCurveTo(w * .03, h * .35, w * .23, h * .12, w * .49, h * .13);
  c.bezierCurveTo(w * .77, h * .12, w * .91, h * .41, w * .88, h * .88);
  c.quadraticCurveTo(w * .47, h * 1.01, w * .12, h * .88);
  c.closePath();
}

function hollow(c, w, h) {
  contactShadow(c, w * .51, h * .96, w * .49, h * .069);
  c.save();
  c.beginPath();
  c.moveTo(0, h * .93);
  c.bezierCurveTo(w * .11, h * .74, -w * .035, h * .19, w * .22, h * .09);
  c.bezierCurveTo(w * .46, -h * .07, w * .82, -h * .035, w * .92, h * .23);
  c.bezierCurveTo(w * 1.02, h * .45, w * .86, h * .76, w, h * .94);
  c.quadraticCurveTo(w * .58, h * 1.055, 0, h * .93);
  c.fillStyle = light(c, w * .19, h * .07, w * .8, h, ['#d4b481', '#a57c57', '#835638', '#634a39']);
  c.fill();
  c.clip();
  grain(c, 0, 0, w, h, 'bark', 149, 2.6);
  const rand = materialRandom(713);
  for (let i = 0; i < 52; i++) {
    const x = rand() * w;
    c.strokeStyle = i % 2 ? '#f9d59c38' : '#593a3b30';
    c.lineWidth = .4 + rand() * .58;
    c.beginPath();
    c.moveTo(x + w * .06, -4);
    c.bezierCurveTo(x + w * .15, h * .26, x - w * .13, h * .59, x, h * 1.06);
    c.stroke();
  }
  opening(c, w, h);
  c.fillStyle = light(c, w * .24, h * .26, w * .63, h * .9, ['#846149', '#694633', '#84583e', '#ba8b5f']);
  c.fill();
  c.save();
  c.clip();
  bloom(c, w * .36, h * .55, w * .35, h * .6, [[0, '#e8b47779'], [.7, '#c4894d32'], [1, '#ce974c00']]);
  grain(c, 0, 0, w, h, 'bark', 181, 1.6);
  oval(c, w * .5, h * .86, w * .38, h * .085, light(c, w * .28, h * .78, w * .7, h * .95, ['#f0ca83', '#cfa26a', '#a9794b']));
  grain(c, w * .14, h * .80, w * .72, h * .11, 'straw', 83, 3);
  c.restore();
  bloom(c, w * .22, h * .12, w * .26, h * .26, [[0, '#a7ad6eaf'], [.52, '#82945365'], [1, '#7b8b5000']]);
  c.restore();
  leaf(c, w * .23, h * .14, w * .31, h * .16, -2.94, LEAVES[1], 179);
  leaf(c, w * .27, h * .12, w * .4, h * .17, -.31, LEAVES[0], 193);
  leaf(c, w * .62, h * .125, w * .32, h * .15, .20, LEAVES[2], 237);
}

function sill(c, w, h) {
  c.beginPath();
  c.moveTo(w * .06, h * .87);
  c.quadraticCurveTo(w * .51, h * .99, w * .94, h * .86);
  c.lineTo(w * .95, h * .94);
  c.quadraticCurveTo(w * .49, h * 1.085, w * .05, h * .95);
  c.closePath();
  c.fillStyle = light(c, w * .41, h * .88, w * .55, h, ['#dcad72', '#a87550', '#79533d']);
  c.fill();
  c.save();
  c.clip();
  grain(c, 0, h * .87, w, h * .16, 'straw', 265, 3);
  c.restore();
}

function bush(c, w, h, front, seed) {
  const rand = materialRandom(seed);
  if (!front) {
    contactShadow(c, w * .5, h * .89, w * .43, h * .078);
    oval(c, w * .5, h * .66, w * .36, h * .22, light(c, w * .2, h * .45, w * .78, h * .86, ['#82915b', '#526d47', '#425943']));
  }
  const ends = front ? [[.03,.56],[.19,.47],[.35,.61],[.64,.52],[.81,.49],[.99,.64],[.25,.78],[.80,.73],[.54,.59]]
    : [[.045,.37],[.15,.22],[.30,.11],[.50,.09],[.65,.18],[.79,.16],[.955,.32]];
  for (const [i, [ex, ey]] of ends.entries()) {
    const x = w * (.43 + rand() * .17), y = h * (.80 + rand() * .07);
    const dx = ex * w - x, dy = ey * h - y;
    leaf(c, x, y, Math.hypot(dx, dy), h * (.21 + rand() * .20), Math.atan2(dy, dx), LEAVES[(i + seed) % 4], seed + i);
  }
}

export function jungleLayout(g, hud) {
  const { W, H, u, level } = g;
  const low = H < 500;
  g.floorY = hud + (low ? 88 : clamp((H - hud) * .25, 112, 220));
  g.hamR = (low ? 31 : 39) * u;
  const r = g.hamR, w = Math.min(W * .44, 178 * u), h = w * .7;
  g.home = { x: W - w - 24 * u, y: Math.max(hud + 37 * u, g.floorY - h + 79 * u), w, h };
  g.area = { minX: r * 1.22, maxX: W - r * 1.22, minY: g.floorY + r * .8, maxY: H - r * 1.14 };
  const bW = 116 * u, bH = 76 * u;
  const px = W * (low ? .18 : .23), py = g.floorY + (low ? 79 : 116) * u;
  g.structures = level.structures.includes('house') ? [{
    type: 'house', px, py, w: bW, h: bH, doorX: px, doorY: py - bH * .36,
    sortY: py, wob: 0, bbox: { x: px - bW / 2, y: py - bH, w: bW, h: bH },
  }] : [];
}

export function createJungle(g, hud) {
  return g.level.w4 ? new Jungle(g, hud) : null;
}

function overlaps(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

class Jungle {
  constructor(g, hud) {
    this.g = g;
    this.hud = hud;
    this.relayout();
  }

  relayout() {
    const { W, H, floorY, home, u, dpr, level } = this.g;
    this.homeBounds = { x: home.x - 6, y: home.y - 5, w: home.w + 12, h: home.h + 27 * u };
    if (this.g.sim) return;
    this.background = layer(W, H, dpr, c => drawJungle(c, W, H, this.hud, floorY, u, level.w4.scene));
    this.hollow = layer(home.w + 38 * u, home.h + 23 * u, dpr, c => {
      c.translate(19 * u, 3 * u);
      hollow(c, home.w, home.h);
    });
    this.sill = layer(home.w, home.h * 1.05, dpr, c => sill(c, home.w, home.h));
    for (const s of this.g.structures) {
      s.visual = { x: s.bbox.x - 12 * u, y: s.bbox.y, w: s.w + 24 * u, h: s.h + 12 * u };
      for (const front of [false, true]) {
        s[front ? 'front' : 'back'] = layer(s.visual.w, s.visual.h, dpr, c => {
          c.translate(12 * u, 0);
          bush(c, s.w, s.h, front, level.w4.scene + 20);
        });
      }
    }
  }

  start() {
    const { W, H, area, hamR, hamsters } = this.g;
    if (this.g.level.w4.scene === 0) for (const [i, h] of hamsters.slice(0, 2).entries()) {
      const p = this.fit(W * (i ? .30 : .72), area.minY + (H - area.minY) * (i ? .67 : .43), hamR);
      Object.assign(h, p);
      h._pick(false);
    }
    const h = this.g.hamsters.at(-1), s = this.g.structures.find(s => s.type === 'house');
    if (h && s) {
      Object.assign(h, { state: 'hiding', inHouse: s, x: s.doorX, y: s.doorY, stateTimer: 8.5, bushPeekAt: this.g.time + 3.7 });
    }
  }

  update(dt) {
    for (const h of this.g.hamsters) {
      if (h.state !== 'hiding') { h.bushPeekAt = null; continue; }
      if (!h.bushPeekAt) continue;
      const t = h.bushPeekAt - this.g.time;
      if (t <= .4) h.inHouse.wob = Math.max(h.inHouse.wob, .28);
      if (t <= 0) { h.bushPeekAt = null; h.tapHouse(); }
    }
  }

  tapBush(h) {
    if (h.peekTimer > 0) return;
    h.bushPeekAt = this.g.time + .23;
    h.stateTimer = Math.max(h.stateTimer, 2.7);
  }

  keepOut() {
    return this.g.structures.map(s => s.bbox);
  }

  fit(x, y, r) {
    const a = this.g.area, u = this.g.u;
    const blocks = [this.homeBounds, ...this.keepOut()];
    const clear = (px, py) => {
      const body = { x: px - r * 1.12, y: py - r * 1.19 - 3 * u, w: r * 2.24, h: r * 1.98 + 3 * u };
      return !blocks.some(b => overlaps(body, b));
    };
    if (clear(x, y)) return { x, y };
    const xs = [x, a.minX, a.maxX], ys = [y, a.minY, a.maxY];
    for (const b of blocks) {
      xs.push(b.x - r * 1.12 - 1, b.x + b.w + r * 1.12 + 1);
      ys.push(b.y - r * .79 - 1, b.y + b.h + r * 1.19 + 3 * u + 1);
    }
    let best = Infinity, found = { x, y: a.maxY };
    for (const px of xs) for (const py of ys) {
      if (px < a.minX || px > a.maxX || py < a.minY || py > a.maxY) continue;
      const d = (x - px) ** 2 + (y - py) ** 2;
      if (d < best && clear(px, py)) { best = d; found = { x: px, y: py }; }
    }
    return found;
  }

  drawBackground(c) {
    const { W, H } = this.g;
    stamp(c, this.background, 0, 0, W, H);
  }

  drawHomeBack(c) {
    const { home: h, u } = this.g;
    stamp(c, this.hollow, h.x - 19 * u, h.y - 3 * u, h.w + 38 * u, h.h + 23 * u);
  }

  drawHomeFront(c, glow) {
    const { home: h, u } = this.g;
    if (glow) {
      c.save();
      c.globalAlpha = glow * .32;
      bloom(c, h.x + h.w * .49, h.y + h.h * .57, h.w * .48, h.h * .44,
        [[0, '#ffdf8a15'], [.78, '#ffdf8a60'], [1, '#ffdf8a00']]);
      c.restore();
    }
    stamp(c, this.sill, h.x, h.y, h.w, h.h * 1.05);
    const b = homeLabelBox(c, h, u);
    c.beginPath();
    c.roundRect(b.x, b.y, b.w, b.h, b.h / 2);
    c.fillStyle = light(c, b.x, b.y, b.x + b.w, b.y + b.h, ['#ffedbc', '#efcea1', '#dab68d']);
    c.fill();
    c.fillStyle = '#533b2d';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('Domov', b.x + b.w / 2, b.y + b.h / 2 + 1);
  }

  drawHouse(c, s, occupants, t, outfit) {
    const b = s.visual;
    const sway = Math.sin(t * 40) * Math.max(0, s.wob) * 9;
    stamp(c, s.back, b.x - sway, b.y, b.w, b.h);
    for (const h of occupants) if (h.peekTimer > 0) {
      c.save();
      c.translate(s.px, s.py - s.h * .55);
      h.drawPeek(c, outfit, h.radius * .68, t);
      c.restore();
    }
    stamp(c, s.front, b.x + sway, b.y, b.w, b.h);
  }

  seed(c, seed, t) {
    const { u } = this.g, x = seed.x, y = seed.y - 2 * u * Math.sin(t * 3 + seed.x);
    contactShadow(c, x, seed.y + 10 * u, 11 * u, 3.5 * u);
    c.save();
    c.translate(x, y);
    c.rotate(.28);
    c.beginPath();
    c.moveTo(0, -14 * u);
    c.bezierCurveTo(-16 * u, -6 * u, -12 * u, 12 * u, 0, 13 * u);
    c.bezierCurveTo(13 * u, 12 * u, 15 * u, -4 * u, 0, -14 * u);
    c.fillStyle = light(c, -9 * u, -11 * u, 10 * u, 12 * u, ['#b27843', '#73432d', '#533329', '#3e2826']);
    c.fill();
    c.beginPath();
    c.moveTo(0, -10 * u);
    c.quadraticCurveTo(-6 * u, 0, -2 * u, 9 * u);
    c.strokeStyle = '#fadd95';
    c.lineWidth = 2 * u;
    c.stroke();
    c.restore();
  }

  notice(c, text, opacity, display = false) {
    if (opacity <= 0) return null;
    const { cx, cy, maxW, maxH } = this.bannerRegion();
    const { u } = this.g;
    c.save();
    let size = Math.round((display ? 26 : 17) * u);
    let lines;
    for (; size >= 10; size--) {
      c.font = `800 ${size}px ${FONT}`;
      lines = [''];
      for (const word of text.split(' ')) {
        const joined = (lines.at(-1) + ' ' + word).trim();
        if (lines.at(-1) && c.measureText(joined).width > maxW - 34 * u) lines.push(word);
        else lines[lines.length - 1] = joined;
      }
      if (lines.length * size * 1.2 + 16 * u <= maxH) break;
    }
    const w = Math.max(...lines.map(line => c.measureText(line).width)) + 36 * u;
    const h = lines.length * size * 1.2 + 16 * u, x = cx - w / 2, y = cy - h / 2;
    c.globalAlpha = opacity;
    contactShadow(c, cx, y + h, w * .47, 2.6 * u);
    c.beginPath();
    c.roundRect(x, y, w, h, 14 * u);
    c.fillStyle = light(c, x, y, x + w * .4, y + h, ['#fff0c9', '#f8e3b2', '#e9ca9e']);
    c.fill();
    c.fillStyle = '#533b2d';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    lines.forEach((line, i) => c.fillText(line, cx, cy + (i - (lines.length - 1) / 2) * size * 1.2));
    c.restore();
    return { x, y, w, h };
  }

  bannerRegion() {
    const { W, home, u, H } = this.g;
    const beside = H < 500;
    const maxW = beside ? home.x - 40 * u : W - 30 * u;
    const maxH = beside ? 64 * u : Math.min(home.y - this.hud - 12 * u, 73 * u);
    return { cx: beside ? 20 * u + maxW / 2 : W / 2, cy: this.hud + 6 * u + maxH / 2, maxW, maxH };
  }

  placeBubble(b, box, ax, ay, home, avoid, minY, maxY) {
    const spot = bubbleRect(box.bx, box.by, box.bw, box.bh, this.g.hamsters, home, {
      ax, ay, u: this.g.u, W: this.g.W, minY, maxY, speaker: b.h,
      avoid: [...avoid, ...this.keepOut()], withTail: !!b.h,
    });
    if (spot) return spot;
    return null;
  }

  state() {
    return { home: this.homeBounds, props: this.keepOut(), bodies: this.g.hamsters.map(h => hamsterRect(h, this.g.u)),
      bubbles: this.g.bubbleBoxes || [], seeds: this.g.coins.map(({ x, y }) => ({ x, y })) };
  }
}
