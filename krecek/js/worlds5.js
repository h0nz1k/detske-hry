// World 15: Strašidelný hrad (levels 85-90). A friendly old castle at dusk:
// warm candlelight against a blue-violet night, a four-poster bed for a home,
// a chest to hide in, two portraits joined by a secret passage, the little
// ghost Mlžík and the big clock that strikes midnight.
import { bloom, contactShadow, grain, layer, light, materialRandom, oval, settle, stamp } from './material.js';
import { hamsterRect, bubbleRect } from './scene.js';
import { FONT, homeLabelBox } from './render.js';
import { PERSONALITIES, VARIANTS, drawHamsterFront } from './hamster.js';
import { GREY_NAME, GREY_VARIANT } from './texts.js';
import { getSprite, spriteSteps, SIDE_POSES, FRONT_POSES } from './fur.js';
import { isEyeArt } from './hamsterart.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const TAU = Math.PI * 2;

export const CASTLE_ROOM = { id: 'hrad', name: 'Strašidelný hrad', stars: 40, home: 'bed', hide: 'chest', hideName: 'truhlu' };
export const CASTLE_LEVELS = [
  { ham: ['obyc', 'zvedavec', 'spac'], speed: .94, structs: ['hide'], w5: { scene: 0, hintTill: 'lid' },
    hint: 'Ťukni na truhlu. Víko se zvedne a křeček vykoukne!', tip: 'Ťukni na truhlu, počkej na víko a chyť křečka, až vykoukne.', times: [65, 13, 27] },
  { ham: ['obyc', 'zvedavec', 'sprinter', 'spac'], speed: 1.0, structs: ['hide'], w5: { scene: 1, portraits: true },
    hint: 'Křeček zmizí za obrazem. Vyleze z toho, který se rozzáří!', tip: 'Když se obraz kývá a koulí očima, počkej u něj. Křeček vyleze právě tam.', times: [70, 17, 33] },
  { ham: ['straspytel', 'obyc', 'jedlik', 'spac'], speed: 1.02, structs: ['hide'], w5: { scene: 2, ghost: true },
    hint: 'Duch Mlžík dělá „Baf!“ Ťukni na něj a rozplyne se.', tip: 'Po „Baf!“ Strašpytel na chvilku ztuhne. To je nejlepší chvíle ho chytit.', times: [70, 17, 32] },
  { ham: ['straspytel', 'zvedavec', 'sprinter', 'spac', 'obyc'], speed: 1.05, structs: [], w5: { scene: 3, portraits: true, ghost: true },
    hint: 'Obrazy šeptají, Mlžík se hihňá. Koho chytíš první?', tip: 'Když se Mlžík rozzáří, ťukni na něj. Křečci se pak nerozutečou.', times: [80, 21, 38] },
  { ham: ['obyc', 'zvedavec', 'sprinter', 'straspytel', 'spac', 'jedlik'], speed: 1.05, structs: ['hide'], w5: { scene: 4, clock: true },
    event: 'castleMidnight', title: 'Půlnoc na hradě!', hint: 'Když hodiny odbijí, křečci ztuhnou a poslouchají. Chytej!', tip: 'Počkej na úder hodin. Křečci na vteřinu ztuhnou a dají se snadno chytit.', times: [95, 24, 44] },
  { ham: ['kral', 'straspytel', 'sprinter', 'spac', 'obyc', 'zvedavec'], speed: 1.1, structs: [],
    w5: { scene: 5, portraits: true, ghost: true }, event: 'castleKing', title: 'Král na hradě!',
    hint: 'Nejdřív dones do postýlky krále s korunkou!', tip: 'Král musí domů první. Mlžíka zažeň ťuknutím a hlídej obrazy.', times: [105, 27, 50] },
];

// Where things stand in each room. Places are fractions of the free width (mirrored
// with the home) and of the floor's depth (or units from the wall when above 2).
// A hamster needs a lane a body wide past every prop: `low` and `wide` screens
// have their own places where the upright ones would wall a corner off.
const SCENES = [
  { kind: 'hall', floor: 'flag', seed: 5101, chest: [.3, .54], lowChest: [.22, .52] },
  { kind: 'gallery', floor: 'plank', seed: 5202, mirror: true, chest: [.16, .72], lowChest: [.32, .52],
    portraits: [['easel', .24, 44], ['easel', .78, .5]], lowPortraits: [['easel', .08, 90], ['easel', .62, .56]] },
  { kind: 'kitchen', floor: 'tile', seed: 5303, chest: [.2, .87], lowChest: [.2, .52], ghost: [.5, .38], wideGhost: [.62, .38], lowGhost: [.5, .5] },
  { kind: 'library', floor: 'plank', seed: 5404, mirror: true, ghost: [.34, .36], lowGhost: [.36, .5],
    portraits: [['easel', .24, 44], ['easel', .8, .7]], widePortraits: [['easel', .24, 44], ['easel', .86, .515]],
    lowPortraits: [['easel', .08, 90], ['easel', .64, .56]] },
  { kind: 'tower', floor: 'plank', seed: 5505, chest: [.2, .87], lowChest: [.62, .52], clock: .17, armour: [.385, 30], lowArmour: [.5, 30] },
  { kind: 'throne', floor: 'flag', seed: 5606, chest: [.2, .72], lowChest: [.3, .52], ghost: [.5, .38], wideGhost: [.62, .38], lowGhost: [.52, .5],
    portraits: [['easel', .22, 44], ['easel', .86, .515]], widePortraits: [['easel', .22, 44], ['easel', .86, .47]],
    lowPortraits: [['easel', .08, 90], ['easel', .76, .56]] },
];

const WALLS = {
  hall: ['#77607e', '#5d4e7a', '#48406f', '#383360'],
  gallery: ['#7a5c70', '#614b70', '#4c3f6a', '#3a335c'],
  kitchen: ['#86646c', '#69506e', '#503f68', '#3d355b'],
  library: ['#705a76', '#584a74', '#453c6c', '#352f5e'],
  tower: ['#736480', '#594e7a', '#46406f', '#363260'],
  throne: ['#7c6078', '#5f4c76', '#49406e', '#39325f'],
};
const VELVET = ['#d0707a', '#a8405a', '#7a2748', '#521a3a'];
const GOLD = ['#fff0b8', '#edc468', '#bd8a38', '#80592a'];
const WOOD = ['#deb887', '#b08258', '#80593c', '#553b2e'];
const IRON = ['#f1ece4', '#c5c2d0', '#8d8ba5', '#5c5b7a'];

function poly(c, points) {
  c.beginPath();
  points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.closePath();
}

function glow(c, x, y, rx, ry, stops) {
  c.save();
  c.globalCompositeOperation = 'screen';
  bloom(c, x, y, rx, ry, stops);
  c.restore();
}

const CANDLE = [[0, '#ffe2a090'], [.25, '#ffbe6848'], [.6, '#e8905018'], [1, '#e8905000']];

// ── The wall ────────────────────────────────────────────────────────────────

function* stoneWall(c, W, top, floor, s, v, flush) {
  const wall = floor - top, rand = materialRandom(v.seed);
  c.fillStyle = light(c, 0, top, W * .4, floor, WALLS[v.kind]);
  c.fillRect(0, top - 4, W, wall + 8);
  c.save();
  c.beginPath();
  c.rect(0, top, W, wall);
  c.clip();
  const rowH = 27 * s;
  for (let y = floor - rowH; y > top - rowH; y -= rowH) {
    let x = -rand() * 50 * s;
    while (x < W) {
      const w = (42 + rand() * 40) * s, k = rand();
      c.beginPath();
      c.roundRect(x + .8 * s, y + .8 * s, w - 1.6 * s, rowH - 1.6 * s, 2.6 * s);
      c.fillStyle = k < .5 ? `rgba(255,232,205,${(.02 + k * .13).toFixed(3)})` : `rgba(38,30,78,${(.02 + (k - .5) * .15).toFixed(3)})`;
      c.fill();
      c.strokeStyle = 'rgba(46,38,84,.2)';
      c.lineWidth = 1.1 * s;
      c.stroke();
      c.strokeStyle = 'rgba(255,238,214,.14)';
      c.lineWidth = .8 * s;
      c.beginPath();
      c.moveTo(x + 3 * s, y + 1.7 * s);
      c.lineTo(x + w - 3 * s, y + 1.7 * s);
      c.stroke();
      x += w;
    }
  }
  flush();
  yield;
  grain(c, 0, top, W, wall, 'felt', v.seed + 3, .4);
  flush();
  yield;
  // Moss creeps up from the floor in a few places.
  for (let i = 0; i < 5; i++) {
    const x = W * (.08 + rand() * .84), r = (20 + rand() * 26) * s;
    bloom(c, x, floor - 2 * s, r, r * .42, [[0, '#8f9f5ca8'], [.55, '#86985660'], [1, '#86985600']]);
  }
  // The ceiling end lies in shadow.
  c.fillStyle = light(c, 0, top, 0, floor, ['rgba(26,20,66,.5)', 'rgba(26,20,66,.2)', 'rgba(26,20,66,.04)']);
  c.fillRect(0, top, W, wall);
  c.restore();
  flush();
  yield;
}

function woodWall(c, W, top, floor, s, v, from = 0) {
  // Panelling below a rail: tall boards with soft seams.
  const y0 = top + (floor - top) * from, rand = materialRandom(v.seed + 40);
  c.fillStyle = light(c, 0, y0, W * .3, floor, ['#a5785a', '#8b6250', '#6f4d48', '#5a4046']);
  c.fillRect(0, y0, W, floor - y0);
  c.save();
  c.beginPath();
  c.rect(0, y0, W, floor - y0);
  c.clip();
  for (let x = -rand() * 20 * s; x < W; ) {
    const w = (30 + rand() * 12) * s;
    c.fillStyle = rand() < .5 ? `rgba(255,224,170,${(.03 + rand() * .07).toFixed(3)})` : `rgba(50,28,48,${(.03 + rand() * .08).toFixed(3)})`;
    c.fillRect(x, y0, w, floor - y0);
    c.fillStyle = 'rgba(48,28,44,.26)';
    c.fillRect(x, y0, 1.1 * s, floor - y0);
    c.fillStyle = 'rgba(255,226,180,.13)';
    c.fillRect(x + 1.1 * s, y0, .9 * s, floor - y0);
    x += w;
  }
  grain(c, 0, y0, W, floor - y0, 'bark', v.seed + 41, .7);
  c.restore();
  c.fillStyle = light(c, 0, y0 - 5 * s, 0, y0 + 3 * s, ['#d6a877', '#9a6c4c', '#6b4a40']);
  c.fillRect(0, y0 - 5 * s, W, 8 * s);
}

function archPath(c, x, base, w, h, inset = 0) {
  const l = x - w / 2 + inset, r = x + w / 2 - inset, top = base - h + inset, sh = base - h * .58;
  c.beginPath();
  c.moveTo(l, base);
  c.lineTo(l, sh);
  c.bezierCurveTo(l, sh - h * .22, x - w * .2, top + h * .04, x, top);
  c.bezierCurveTo(x + w * .2, top + h * .04, r, sh - h * .22, r, sh);
  c.lineTo(r, base);
  c.closePath();
}

function duskWindow(c, x, base, w, h, seed, moon = true) {
  // A tall window: the blue-violet evening with a moon, soft leading and a stone reveal.
  const rand = materialRandom(seed);
  glow(c, x, base - h * .5, w * 1.2, h * .7, [[0, '#8f88ff24'], [.6, '#7f78f010'], [1, '#7f78f000']]);
  archPath(c, x, base, w, h, -w * .15);
  c.fillStyle = light(c, x - w, base - h, x + w * .6, base, ['#d6c8c4', '#b0a2b4', '#8b80a2', '#6d6590']);
  c.fill();
  archPath(c, x, base, w, h, -w * .045);
  c.fillStyle = light(c, x - w * .5, 0, x + w * .5, 0, ['#3f3a66', '#4d477a', '#6a6392']);
  c.fill();
  archPath(c, x, base, w, h);
  c.fillStyle = light(c, 0, base - h, 0, base, ['#272a66', '#3d3a86', '#6a52a6', '#b47fb4', '#f3b79a']);
  c.fill();
  c.save();
  c.clip();
  for (let i = 0; i < 16; i++) {
    const px = x + (rand() - .5) * w, py = base - h * (.42 + rand() * .56), r = (.5 + rand() * .8) * w / 60;
    bloom(c, px, py, r * 3, r * 3, [[0, '#fff8dcd0'], [.3, '#fff8dc50'], [1, '#fff8dc00']]);
  }
  if (moon) {
    const mx = x + w * .14, my = base - h * .66, mr = w * .17;
    bloom(c, mx, my, mr * 3.2, mr * 3.2, [[0, '#fff3c870'], [.4, '#f6dcc02c'], [1, '#f6dcc000']]);
    oval(c, mx, my, mr, mr, light(c, mx - mr, my - mr, mx + mr, my + mr, ['#fffbe6', '#fbedc4', '#e9cfa8']));
    oval(c, mx + mr * .3, my - mr * .2, mr * .2, mr * .16, '#e3c9a070');
    oval(c, mx - mr * .25, my + mr * .35, mr * .14, mr * .11, '#e3c9a060');
  }
  for (let i = 0; i < 3; i++) {
    bloom(c, x + (rand() - .5) * w, base - h * (.2 + rand() * .2), w * (.4 + rand() * .3), h * .05,
      [[0, '#f6b6b070'], [.6, '#d898b830'], [1, '#d898b800']]);
  }
  // Far hills and one tiny tower under the sky.
  c.beginPath();
  c.moveTo(x - w, base);
  c.lineTo(x - w, base - h * .1);
  c.bezierCurveTo(x - w * .3, base - h * .2, x - w * .1, base - h * .07, x + w * .1, base - h * .12);
  c.bezierCurveTo(x + w * .3, base - h * .17, x + w * .4, base - h * .09, x + w, base - h * .13);
  c.lineTo(x + w, base);
  c.closePath();
  c.fillStyle = light(c, 0, base - h * .2, 0, base, ['#57478c', '#473b78']);
  c.fill();
  // Leading: one mullion, two bars and a fine lattice.
  c.strokeStyle = 'rgba(44,38,84,.34)';
  c.lineWidth = Math.max(.4, w * .012);
  c.beginPath();
  for (let i = -6; i < 14; i++) {
    c.moveTo(x - w * .5 + i * w * .17, base);
    c.lineTo(x - w * .5 + i * w * .17 + h * .55, base - h);
    c.moveTo(x + w * .5 - i * w * .17, base);
    c.lineTo(x + w * .5 - i * w * .17 - h * .55, base - h);
  }
  c.stroke();
  c.strokeStyle = light(c, x - w * .04, 0, x + w * .04, 0, ['#8b82aa', '#5b5484', '#463f70']);
  c.lineWidth = w * .07;
  c.beginPath();
  c.moveTo(x, base);
  c.lineTo(x, base - h);
  c.moveTo(x - w * .5, base - h * .34);
  c.lineTo(x + w * .5, base - h * .34);
  c.moveTo(x - w * .5, base - h * .62);
  c.lineTo(x + w * .5, base - h * .62);
  c.stroke();
  // The reveal throws a shade along the left and the top.
  archPath(c, x + w * .07, base + h * .05, w, h);
  c.strokeStyle = 'rgba(26,22,66,.34)';
  c.lineWidth = w * .13;
  c.stroke();
  c.restore();
  // The sill.
  c.beginPath();
  c.roundRect(x - w * .72, base - h * .008, w * 1.44, h * .055, h * .012);
  c.fillStyle = light(c, 0, base, 0, base + h * .055, ['#e2d5cc', '#a99cb0', '#7c729a']);
  c.fill();
}

function sconce(c, x, y, s) {
  // A candle on an iron arm, with the pool of warm light it throws on the stone.
  glow(c, x, y - 16 * s, 46 * s, 44 * s, CANDLE);
  c.strokeStyle = light(c, x - 8 * s, 0, x + 8 * s, 0, ['#8d8ba5', '#4f4d6c']);
  c.lineWidth = 2.6 * s;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x - 9 * s, y + 13 * s);
  c.quadraticCurveTo(x - 9 * s, y + 3 * s, x, y + 3 * s);
  c.stroke();
  oval(c, x - 9 * s, y + 14 * s, 3.4 * s, 4.6 * s, '#5a5878');
  oval(c, x, y + 2.4 * s, 6.5 * s, 2.2 * s, light(c, x - 6 * s, 0, x + 6 * s, 0, ['#c5c2d0', '#6c6a88']));
  candle(c, x, y + 1 * s, 2.7 * s, 13 * s);
}

function candle(c, x, y, r, h) {
  c.beginPath();
  c.roundRect(x - r, y - h, r * 2, h, r * .5);
  c.fillStyle = light(c, x - r, 0, x + r, 0, ['#fffaf0', '#f5e6c8', '#cdb596']);
  c.fill();
  oval(c, x, y - h, r, r * .38, '#fff3d6');
  flame(c, x, y - h - r * .2, r * 1.15);
}

function flame(c, x, y, r) {
  bloom(c, x, y - r * 1.6, r * 4.2, r * 4.6, [[0, '#fff2c0d0'], [.35, '#ffd27c66'], [1, '#ffb85000']]);
  c.beginPath();
  c.moveTo(x, y);
  c.bezierCurveTo(x - r * 1.25, y - r * .7, x - r * .55, y - r * 2.2, x + r * .08, y - r * 3.5);
  c.bezierCurveTo(x + r * .75, y - r * 2.3, x + r * 1.2, y - r * .8, x, y);
  c.fillStyle = light(c, 0, y - r * 3.4, 0, y, ['#fff7d2', '#ffd978', '#f6983a']);
  c.fill();
  oval(c, x, y - r * .95, r * .4, r * .78, '#fffdf0');
}

function seedShape(c, x, y, r, tones) {
  c.save();
  c.translate(x, y);
  c.beginPath();
  c.moveTo(0, -r * 1.3);
  c.bezierCurveTo(-r * 1.3, -r * .5, -r, r * 1.1, 0, r * 1.2);
  c.bezierCurveTo(r * 1.05, r * 1.1, r * 1.25, -r * .4, 0, -r * 1.3);
  c.fillStyle = light(c, -r, -r, r, r, [tones[0], tones[1], tones[2]]);
  c.fill();
  c.strokeStyle = tones[3] + '90';
  c.lineWidth = Math.max(.4, r * .14);
  c.beginPath();
  c.moveTo(0, -r * .9);
  c.quadraticCurveTo(-r * .5, 0, -r * .15, r * .85);
  c.stroke();
  c.restore();
}

function curtain(c, x, top, bottom, w, dir, seed) {
  // Heavy velvet at the edge of the picture: gathered by a gold cord, pooling on the floor.
  const rand = materialRandom(seed), h = bottom - top, tie = top + h * .6;
  const edge = () => {
    c.beginPath();
    c.moveTo(x, top);
    c.lineTo(x + dir * w, top);
    c.bezierCurveTo(x + dir * w * 1.08, top + h * .3, x + dir * w * .9, tie - h * .12, x + dir * w * .42, tie);
    c.bezierCurveTo(x + dir * w * .62, tie + h * .1, x + dir * w * .86, bottom - h * .1, x + dir * w * .8, bottom);
    c.quadraticCurveTo(x + dir * w * .4, bottom + h * .025, x, bottom - h * .01);
    c.closePath();
  };
  edge();
  c.fillStyle = light(c, x, top, x + dir * w, bottom, dir > 0 ? [VELVET[1], VELVET[0], VELVET[1], VELVET[2]] : [VELVET[2], VELVET[1], VELVET[2], VELVET[3]]);
  c.fill();
  c.save();
  c.clip();
  for (let i = 0; i < 5; i++) {
    const k = (i + .4 + rand() * .3) / 5, fold = w * .1;
    for (const [from, to, squeeze] of [[top, tie, 1], [tie, bottom, 1]]) {
      const x0 = x + dir * w * k * (squeeze), x1 = x + dir * w * .42 * k, x2 = x + dir * w * .82 * k;
      c.beginPath();
      if (from === top) { c.moveTo(x0, from); c.bezierCurveTo(x0 + dir * w * .05, from + h * .3, x1 + dir * w * .1, to - h * .1, x1, to); }
      else { c.moveTo(x1, from); c.bezierCurveTo(x1 + dir * w * .1, from + h * .1, x2, to - h * .1, x2, to); }
      c.strokeStyle = '#3a12308c';
      c.lineWidth = fold;
      c.stroke();
      c.translate(dir * -fold * .7, 0);
      c.strokeStyle = '#ffc9b436';
      c.lineWidth = fold * .5;
      c.stroke();
      c.translate(dir * fold * .7, 0);
    }
  }
  grain(c, Math.min(x, x + dir * w * 1.1), top, w * 1.1, h, 'felt', seed, 1.1);
  c.fillStyle = light(c, 0, top, 0, top + h * .2, ['rgba(26,14,52,.55)', 'rgba(26,14,52,0)']);
  c.fillRect(Math.min(x, x + dir * w * 1.1), top, w * 1.1, h * .2);
  c.restore();
  // The cord and its tassel.
  c.strokeStyle = light(c, 0, tie - w * .1, 0, tie + w * .1, [GOLD[0], GOLD[1], GOLD[2]]);
  c.lineWidth = Math.max(1, w * .09);
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x, tie - w * .1);
  c.quadraticCurveTo(x + dir * w * .3, tie + w * .08, x + dir * w * .47, tie - w * .02);
  c.stroke();
  c.beginPath();
  c.moveTo(x + dir * w * .3, tie + w * .04);
  c.lineTo(x + dir * w * .27, tie + w * .42);
  c.lineWidth = Math.max(1, w * .11);
  c.stroke();
}

function cobweb(c, x, y, r, dir) {
  c.save();
  c.translate(x, y);
  c.scale(dir, 1);
  c.strokeStyle = 'rgba(255,250,240,.34)';
  c.lineWidth = Math.max(.5, r * .012);
  const rays = [0, .28, .58, .9, 1.22, Math.PI / 2];
  c.beginPath();
  for (const a of rays) {
    c.moveTo(0, 0);
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  for (let k = 1; k <= 4; k++) {
    const d = r * k / 4.4;
    for (let i = 0; i < rays.length - 1; i++) {
      const a = rays[i], b = rays[i + 1], m = (a + b) / 2;
      c.moveTo(Math.cos(a) * d, Math.sin(a) * d);
      c.quadraticCurveTo(Math.cos(m) * d * .86, Math.sin(m) * d * .86, Math.cos(b) * d, Math.sin(b) * d);
    }
  }
  c.stroke();
  c.restore();
}

// A suit of armour, feet at (0, 0), about 134 units tall. `parts` picks what to
// paint, so the dancing one in the clock tower can move its pieces.
function armour(c, parts = 'all') {
  const has = (p) => parts === 'all' || parts.includes(p);
  const metal = (x0, x1) => light(c, x0, 0, x1, 0, ['#fbf3e2', '#d5d0d8', '#9c99b2', '#666486']);
  const edge = () => { c.strokeStyle = 'rgba(52,48,92,.3)'; c.lineWidth = .7; c.stroke(); };
  const leg = (d) => {
    c.beginPath();
    c.moveTo(d * 3, -54);
    c.lineTo(d * 16, -54);
    c.lineTo(d * 15, -31);
    c.lineTo(d * 5, -31);
    c.closePath();
    c.fillStyle = metal(d < 0 ? -16 : 3, d < 0 ? -3 : 16);
    c.fill();
    edge();
    c.beginPath();
    c.moveTo(d * 5.5, -27);
    c.lineTo(d * 14.5, -27);
    c.lineTo(d * 13, -5);
    c.lineTo(d * 7, -5);
    c.closePath();
    c.fillStyle = metal(d < 0 ? -15 : 5, d < 0 ? -5 : 15);
    c.fill();
    edge();
    oval(c, d * 10, -29, 6.6, 5.6, metal(d * 10 - 6, d * 10 + 6));
    oval(c, d * 8.6, -30.6, 2, 1.5, '#fffdf2c0');
    c.beginPath();
    c.ellipse(d * 12.5, -3, 9.5, 4.6, d * -.08, 0, TAU);
    c.fillStyle = metal(d * 12.5 - 9, d * 12.5 + 9);
    c.fill();
    edge();
  };
  if (has('plinth')) {
    oval(c, 0, 3, 31, 7.5, light(c, -30, 0, 30, 8, ['#c49a6c', '#8d6444', '#5d4234']));
    oval(c, 0, 1, 27, 5.6, light(c, -26, 0, 26, 0, ['#e2bd8c', '#a97c56', '#7a5740']));
  }
  if (has('legR')) leg(1);
  if (has('legL')) leg(-1);
  if (has('upper')) {
    // The skirt of plates.
    poly(c, [[-15, -66], [15, -66], [19, -50], [-19, -50]]);
    c.fillStyle = metal(-19, 19);
    c.fill();
    edge();
    c.strokeStyle = 'rgba(52,48,92,.22)';
    c.lineWidth = .7;
    c.beginPath();
    for (const y of [-61, -56]) { c.moveTo(-17, y); c.quadraticCurveTo(0, y + 2.4, 17, y); }
    c.stroke();
    // Arms down to the sword.
    for (const d of [-1, 1]) {
      c.lineCap = 'round';
      c.strokeStyle = metal(d < 0 ? -30 : 16, d < 0 ? -16 : 30);
      c.lineWidth = 8.4;
      c.beginPath();
      c.moveTo(d * 21, -92);
      c.lineTo(d * 25, -76);
      c.stroke();
      c.lineWidth = 7.2;
      c.beginPath();
      c.moveTo(d * 25, -75);
      c.lineTo(d * 7, -63);
      c.stroke();
      oval(c, d * 25.4, -75.5, 5.4, 5.4, metal(d * 25 - 5, d * 25 + 5));
    }
    // The breastplate.
    c.beginPath();
    c.moveTo(-18, -98);
    c.quadraticCurveTo(0, -104, 18, -98);
    c.bezierCurveTo(21, -86, 17, -72, 13, -65);
    c.quadraticCurveTo(0, -61, -13, -65);
    c.bezierCurveTo(-17, -72, -21, -86, -18, -98);
    c.fillStyle = metal(-20, 20);
    c.fill();
    edge();
    c.save();
    c.clip();
    bloom(c, -7, -90, 9, 14, [[0, '#fffdf2d0'], [.6, '#fffdf240'], [1, '#fffdf200']]);
    bloom(c, 12, -72, 12, 14, [[0, '#3a366e60'], [1, '#3a366e00']]);
    c.restore();
    seedShape(c, 0, -84, 4.2, GOLD);
    for (const d of [-1, 1]) {
      c.beginPath();
      c.ellipse(d * 20, -96, 9.4, 7.4, d * .25, 0, TAU);
      c.fillStyle = metal(d * 20 - 9, d * 20 + 9);
      c.fill();
      edge();
      oval(c, d * 20 - 3, -98.5, 2.6, 1.8, '#fffdf2b0');
    }
    // The sword stands on its point between the feet.
    poly(c, [[-2.6, -58], [2.6, -58], [1.6, -8], [0, -3], [-1.6, -8]]);
    c.fillStyle = light(c, -2.6, 0, 2.6, 0, ['#ffffff', '#d9d8e4', '#8a88a6']);
    c.fill();
    c.beginPath();
    c.roundRect(-11, -61, 22, 4.2, 2);
    c.fillStyle = light(c, 0, -61, 0, -57, [GOLD[0], GOLD[1], GOLD[2]]);
    c.fill();
    c.beginPath();
    c.roundRect(-1.9, -70, 3.8, 9.5, 1.4);
    c.fillStyle = light(c, -2, 0, 2, 0, ['#a77a56', '#6d4a38']);
    c.fill();
    oval(c, 0, -71.5, 3.1, 3.1, light(c, -3, -74, 3, -69, [GOLD[0], GOLD[1], GOLD[2]]));
    // Gauntlets folded over the hilt.
    oval(c, -4.6, -63.5, 5.2, 4.3, metal(-10, 1));
    oval(c, 4.6, -63.5, 5.2, 4.3, metal(-1, 10));
  }
  if (has('head')) {
    // The plume first, so the helmet covers its root.
    c.beginPath();
    c.moveTo(-1, -123);
    c.bezierCurveTo(4, -140, 22, -139, 24, -121);
    c.bezierCurveTo(18, -128, 10, -128, 4, -119);
    c.closePath();
    c.fillStyle = light(c, 0, -138, 22, -120, [VELVET[0], VELVET[1], VELVET[2]]);
    c.fill();
    poly(c, [[-7, -104], [7, -104], [9, -97], [-9, -97]]);
    c.fillStyle = metal(-9, 9);
    c.fill();
    c.beginPath();
    c.moveTo(-12.5, -103);
    c.bezierCurveTo(-14.5, -118, -9, -126, 0, -126);
    c.bezierCurveTo(9, -126, 14.5, -118, 12.5, -103);
    c.quadraticCurveTo(0, -99.5, -12.5, -103);
    c.fillStyle = metal(-13, 13);
    c.fill();
    edge();
    c.save();
    c.clip();
    bloom(c, -5, -119, 6, 7, [[0, '#fffdf2e0'], [.6, '#fffdf240'], [1, '#fffdf200']]);
    c.restore();
    // A friendly visor: one long slit that curves like a smile, and breathing holes.
    c.strokeStyle = '#3a3660';
    c.lineWidth = 2.1;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-8, -112.5);
    c.quadraticCurveTo(0, -110.4, 8, -112.5);
    c.stroke();
    for (const [x, y] of [[-4, -106.4], [0, -105.6], [4, -106.4]]) oval(c, x, y, .9, .9, '#3a3660b0');
    c.strokeStyle = 'rgba(52,48,92,.3)';
    c.lineWidth = .8;
    c.beginPath();
    c.moveTo(0, -126);
    c.lineTo(0, -114);
    c.stroke();
  }
}

function books(c, x, y, w, h, seed) {
  // One shelf of books: leaning spines in faded colours, gold bands on a few.
  const rand = materialRandom(seed);
  const tones = [['#b9616a', '#7b2f48'], ['#6f8fa8', '#3f5578'], ['#8fa06a', '#56683f'], ['#c9a468', '#8a6638'], ['#8a6fa8', '#553f78'], ['#b98a6a', '#7a5540']];
  c.fillStyle = light(c, 0, y - h, 0, y, ['#3a2838', '#5a4046']);
  c.fillRect(x, y - h, w, h);
  for (let px = x + rand() * 2; px < x + w - 3; ) {
    const bw = Math.min(x + w - px, h * (.14 + rand() * .14)), bh = h * (.62 + rand() * .32), t = tones[(rand() * tones.length) | 0];
    const tilt = rand() < .12 ? .16 : 0;
    c.save();
    c.translate(px, y);
    c.rotate(-tilt);
    c.beginPath();
    c.roundRect(0, -bh, bw, bh, bw * .16);
    c.fillStyle = light(c, 0, 0, bw, 0, [t[0], t[0], t[1]]);
    c.fill();
    if (rand() < .55) {
      c.fillStyle = '#f1d79280';
      c.fillRect(bw * .12, -bh * .8, bw * .76, bh * .05);
      c.fillRect(bw * .12, -bh * .26, bw * .76, bh * .05);
    }
    c.restore();
    px += bw + (tilt ? bh * .16 : .6);
  }
  c.fillStyle = light(c, 0, y - h, 0, y - h * .72, ['rgba(26,16,46,.6)', 'rgba(26,16,46,0)']);
  c.fillRect(x, y - h, w, h * .28);
  c.fillStyle = light(c, 0, y, 0, y + h * .1, ['#d8ac7c', '#8d6444']);
  c.fillRect(x - 2, y, w + 4, Math.max(1.5, h * .1));
}

function contactShadowLite(c, x, y, w, h) {
  bloom(c, x, y, w * .62, h * .62, [[0, 'rgba(30,22,62,.38)'], [.7, 'rgba(30,22,62,.2)'], [1, 'rgba(30,22,62,0)']]);
}

function hearth(c, x, floor, s) {
  // The kitchen fireplace: a stone arch, a bed of embers and a kettle on its hook.
  const w = 128 * s, h = 104 * s;
  glow(c, x, floor - h * .4, w * 1.15, h * 1.0, [[0, '#ffc97a70'], [.5, '#f0985a2c'], [1, '#f0985a00']]);
  c.beginPath();
  c.roundRect(x - w / 2, floor - h, w, h + 2 * s, [14 * s, 14 * s, 0, 0]);
  c.fillStyle = light(c, x - w / 2, floor - h, x + w / 2, floor, ['#d9c5b6', '#b29c9e', '#8d7d92', '#6e6384']);
  c.fill();
  c.save();
  c.clip();
  const rand = materialRandom(91);
  for (let y = floor - h; y < floor; y += 21 * s) {
    for (let px = x - w / 2 - rand() * 20 * s; px < x + w / 2; ) {
      const bw = (30 + rand() * 18) * s;
      c.strokeStyle = 'rgba(60,44,84,.22)';
      c.lineWidth = 1 * s;
      c.strokeRect(px, y, bw, 21 * s);
      px += bw;
    }
  }
  grain(c, x - w / 2, floor - h, w, h, 'felt', 92, .9);
  c.restore();
  // The mantel shelf.
  c.beginPath();
  c.roundRect(x - w * .56, floor - h - 7 * s, w * 1.12, 10 * s, 3 * s);
  c.fillStyle = light(c, 0, floor - h - 7 * s, 0, floor - h + 3 * s, ['#f0dfcc', '#b9a4a4', '#84758f']);
  c.fill();
  // The mouth of the fire.
  const mouth = () => archPath(c, x, floor + 1, w * .66, h * .74);
  mouth();
  c.fillStyle = light(c, 0, floor - h * .74, 0, floor, ['#2c1c34', '#4a2632', '#7a3828']);
  c.fill();
  c.save();
  c.clip();
  bloom(c, x, floor - 4 * s, w * .36, h * .5, [[0, '#ffe9a0f0'], [.35, '#ffb04ec0'], [.75, '#e0582e50'], [1, '#e0582e00']]);
  for (const [dx, k] of [[-.14, .7], [.02, 1], [.15, .62], [-.04, .5]]) {
    const fx = x + dx * w, r = 9 * s * k;
    c.beginPath();
    c.moveTo(fx - r, floor - 4 * s);
    c.bezierCurveTo(fx - r * 1.5, floor - r * 2.4, fx - r * .2, floor - r * 3, fx + r * .1, floor - r * 5.2);
    c.bezierCurveTo(fx + r * .9, floor - r * 3.2, fx + r * 1.6, floor - r * 2, fx + r, floor - 4 * s);
    c.closePath();
    c.fillStyle = light(c, 0, floor - r * 5, 0, floor, ['#fff4c4', '#ffcf66', '#f58a34']);
    c.fill();
  }
  // Logs.
  for (const [dx, a] of [[-.1, .12], [.09, -.1]]) {
    c.save();
    c.translate(x + dx * w, floor - 5 * s);
    c.rotate(a);
    c.beginPath();
    c.roundRect(-17 * s, -4.5 * s, 34 * s, 9 * s, 4 * s);
    c.fillStyle = light(c, 0, -5 * s, 0, 5 * s, ['#8a5a3c', '#4c2c28']);
    c.fill();
    c.restore();
  }
  c.restore();
  // The kettle hangs over the flames.
  c.strokeStyle = '#3a3050';
  c.lineWidth = 1.6 * s;
  c.beginPath();
  c.moveTo(x + 8 * s, floor - h * .74);
  c.lineTo(x + 8 * s, floor - h * .47);
  c.stroke();
  c.beginPath();
  c.arc(x + 8 * s, floor - h * .37, 12 * s, Math.PI * 1.12, Math.PI * 1.88);
  c.stroke();
  oval(c, x + 8 * s, floor - h * .31, 14 * s, 11 * s, light(c, x - 6 * s, floor - h * .4, x + 22 * s, floor - h * .2, ['#8a86a8', '#4d4a6e', '#2f2c4c']));
  oval(c, x + 3 * s, floor - h * .35, 4 * s, 2.6 * s, '#d9d6e870');
  bloom(c, x + 8 * s, floor - h * .25, 13 * s, 6 * s, [[0, '#ffb45a90'], [1, '#ffb45a00']]);
}

function potRack(c, x, y, s) {
  // Copper pans on a rail.
  c.fillStyle = light(c, 0, y - 2 * s, 0, y + 2 * s, ['#8d8ba5', '#4f4d6c']);
  c.beginPath();
  c.roundRect(x - 44 * s, y - 2 * s, 88 * s, 4 * s, 2 * s);
  c.fill();
  for (const [dx, r] of [[-28, 13], [2, 16], [30, 11]]) {
    const px = x + dx * s, py = y + (r + 12) * s;
    c.strokeStyle = '#5a4a5c';
    c.lineWidth = 2.6 * s;
    c.beginPath();
    c.moveTo(px, y + 2 * s);
    c.lineTo(px, py - r * s * .8);
    c.stroke();
    oval(c, px, py, r * s, r * s, light(c, px - r * s, py - r * s, px + r * s, py + r * s, ['#ffd9a8', '#e09a62', '#a8603e', '#74402f']));
    oval(c, px, py, r * s * .74, r * s * .74, light(c, px - r * s, py - r * s, px + r * s, py + r * s, ['#c47c4c', '#e8a872', '#f8cf9a']));
    oval(c, px - r * s * .3, py - r * s * .34, r * s * .22, r * s * .13, '#fff3d6a0');
  }
}

function clockFace(c, x, y, r) {
  // The big dial: cream enamel, gilt rim, twelve soft marks (the hands are drawn live).
  contactShadowLite(c, x + r * .08, y + r * .1, r * 2.3, r * 2.3);
  oval(c, x, y, r * 1.14, r * 1.14, light(c, x - r, y - r, x + r, y + r, [GOLD[0], GOLD[1], GOLD[2], GOLD[3]]));
  oval(c, x, y, r * 1.02, r * 1.02, light(c, x - r, y - r, x + r, y + r, [GOLD[2], GOLD[3]]));
  oval(c, x, y, r * .96, r * .96, light(c, x - r, y - r, x + r * .6, y + r, ['#fffaf0', '#f6e8d0', '#dcc6ae']));
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU, big = i % 3 === 0;
    c.save();
    c.translate(x + Math.sin(a) * r * .78, y - Math.cos(a) * r * .78);
    c.rotate(a);
    c.beginPath();
    c.roundRect(-r * (big ? .035 : .02), -r * (big ? .1 : .06), r * (big ? .07 : .04), r * (big ? .2 : .12), r * .02);
    c.fillStyle = '#5a4a6c';
    c.fill();
    c.restore();
  }
  bloom(c, x - r * .3, y - r * .36, r * .5, r * .4, [[0, '#ffffffa0'], [1, '#ffffff00']]);
}

function clockCase(c, x, floor, s) {
  // A broad wooden tower clock on the floor: the dial on top, the pendulum behind glass.
  const w = 78 * s;
  contactShadowLite(c, x + 6 * s, floor - 60 * s, w * 1.3, 150 * s);
  c.beginPath();
  c.roundRect(x - w * .36, floor - 62 * s, w * .72, 66 * s, 3 * s);
  c.fillStyle = light(c, x - w * .4, 0, x + w * .4, 0, [WOOD[0], WOOD[1], WOOD[2], WOOD[3]]);
  c.fill();
  c.save();
  c.clip();
  grain(c, x - w / 2, floor - 62 * s, w, 70 * s, 'bark', 60, 1.5);
  c.restore();
  // The pendulum window.
  c.beginPath();
  c.roundRect(x - w * .24, floor - 54 * s, w * .48, 46 * s, 5 * s);
  c.fillStyle = light(c, 0, floor - 54 * s, 0, floor - 8 * s, ['#2f2440', '#4a3448', '#5c4046']);
  c.fill();
  c.strokeStyle = light(c, x - w * .24, 0, x + w * .24, 0, [GOLD[1], GOLD[2], GOLD[3]]);
  c.lineWidth = 1.8 * s;
  c.stroke();
  // The plinth and the head.
  c.beginPath();
  c.roundRect(x - w * .46, floor - 4 * s, w * .92, 9 * s, 2.5 * s);
  c.fillStyle = light(c, 0, floor - 4 * s, 0, floor + 5 * s, [WOOD[0], WOOD[2], WOOD[3]]);
  c.fill();
  c.beginPath();
  c.moveTo(x - w * .56, floor - 60 * s);
  c.lineTo(x - w * .56, floor - 118 * s);
  c.bezierCurveTo(x - w * .56, floor - 166 * s, x + w * .56, floor - 166 * s, x + w * .56, floor - 118 * s);
  c.lineTo(x + w * .56, floor - 60 * s);
  c.closePath();
  c.fillStyle = light(c, x - w * .56, floor - 160 * s, x + w * .56, floor - 60 * s, [WOOD[0], WOOD[1], WOOD[2], WOOD[3]]);
  c.fill();
  c.save();
  c.clip();
  grain(c, x - w * .6, floor - 166 * s, w * 1.2, 110 * s, 'bark', 61, 1.5);
  bloom(c, x - w * .3, floor - 140 * s, w * .5, 30 * s, [[0, '#ffe2b060'], [1, '#ffe2b000']]);
  c.restore();
  c.beginPath();
  c.roundRect(x - w * .62, floor - 64 * s, w * 1.24, 7 * s, 2.5 * s);
  c.fillStyle = light(c, 0, floor - 64 * s, 0, floor - 57 * s, [WOOD[0], WOOD[2]]);
  c.fill();
  clockFace(c, x, floor - 108 * s, 36 * s);
}

function throne(c, x, floor, s) {
  // A small velvet throne on two steps: gilt frame, a seed for a crest.
  glow(c, x, floor - 70 * s, 90 * s, 90 * s, [[0, '#ffd89a40'], [.6, '#ffc07018'], [1, '#ffc07000']]);
  for (const [w, y, h] of [[150, 0, 10], [118, -10, 10]]) {
    c.beginPath();
    c.roundRect(x - w * s / 2, floor + (y - h + 5) * s, w * s, h * s, 2.5 * s);
    c.fillStyle = light(c, 0, floor + (y - h + 5) * s, 0, floor + (y + 5) * s, ['#e6d6c4', '#b7a4a6', '#8a7b92']);
    c.fill();
  }
  const base = floor - 15 * s;
  // The back.
  c.beginPath();
  c.moveTo(x - 31 * s, base);
  c.lineTo(x - 31 * s, base - 84 * s);
  c.bezierCurveTo(x - 31 * s, base - 124 * s, x + 31 * s, base - 124 * s, x + 31 * s, base - 84 * s);
  c.lineTo(x + 31 * s, base);
  c.closePath();
  c.fillStyle = light(c, x - 31 * s, base - 110 * s, x + 31 * s, base, [GOLD[0], GOLD[1], GOLD[2], GOLD[3]]);
  c.fill();
  c.beginPath();
  c.moveTo(x - 24 * s, base - 30 * s);
  c.lineTo(x - 24 * s, base - 84 * s);
  c.bezierCurveTo(x - 24 * s, base - 114 * s, x + 24 * s, base - 114 * s, x + 24 * s, base - 84 * s);
  c.lineTo(x + 24 * s, base - 30 * s);
  c.closePath();
  c.fillStyle = light(c, x - 24 * s, base - 110 * s, x + 24 * s, base - 30 * s, [VELVET[0], VELVET[1], VELVET[2]]);
  c.fill();
  c.save();
  c.clip();
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
    bloom(c, x + (i - 1) * 15 * s + (j % 2 ? 7.5 * s : 0), base - (40 + j * 17) * s, 5 * s, 5 * s, [[0, '#3a123066'], [1, '#3a123000']]);
  }
  grain(c, x - 24 * s, base - 114 * s, 48 * s, 84 * s, 'felt', 71, 1.4);
  c.restore();
  seedShape(c, x, base - 110 * s, 6 * s, GOLD);
  // The seat and the arms.
  c.beginPath();
  c.roundRect(x - 30 * s, base - 34 * s, 60 * s, 16 * s, 6 * s);
  c.fillStyle = light(c, 0, base - 34 * s, 0, base - 18 * s, [VELVET[0], VELVET[1], VELVET[2]]);
  c.fill();
  c.beginPath();
  c.roundRect(x - 33 * s, base - 22 * s, 66 * s, 22 * s, 3 * s);
  c.fillStyle = light(c, x - 33 * s, base - 22 * s, x + 33 * s, base, [GOLD[0], GOLD[1], GOLD[2], GOLD[3]]);
  c.fill();
  for (const d of [-1, 1]) {
    c.beginPath();
    c.roundRect(x + d * 33 * s - 6 * s, base - 50 * s, 12 * s, 50 * s, 5 * s);
    c.fillStyle = light(c, x + d * 33 * s - 6 * s, 0, x + d * 33 * s + 6 * s, 0, [GOLD[0], GOLD[1], GOLD[2]]);
    c.fill();
    oval(c, x + d * 33 * s, base - 51 * s, 7.5 * s, 6 * s, light(c, x + d * 33 * s - 7 * s, base - 57 * s, x + d * 33 * s + 7 * s, base - 45 * s, [GOLD[0], GOLD[1], GOLD[2]]));
  }
}

// ── The floor ───────────────────────────────────────────────────────────────

const PAVING = {
  flag: { ground: ['#cfa873', '#c0986c', '#ab866a'], face: ['#f3d7a0', '#e9c890', '#dcb682', '#cba47c'], row: [30, 92], wide: [.9, 1.6], joint: 1.7, round: 8, grain: 'felt' },
  tile: { ground: ['#d2a482', '#c39478', '#ad8470'], face: ['#f6d0a8', '#eebf96', '#e0ac86', '#cf9c7c'], row: [22, 64], wide: [1.15, 1.15], joint: 1.4, round: 3, grain: 'felt', grid: true },
  plank: { ground: ['#c79c6c', '#b78c62', '#a27a5c'], face: ['#f1d09a', '#e6bf88', '#d8ac78', '#c79a70'], row: [16, 44], wide: [2.4, 4.6], joint: .9, round: 1.5, grain: 'straw' },
};

function roundPoly(c, points, r) {
  const n = points.length, mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  c.beginPath();
  c.moveTo(...mid(points[n - 1], points[0]));
  for (let i = 0; i < n; i++) c.arcTo(...points[i], ...mid(points[i], points[(i + 1) % n]), r);
  c.closePath();
}

// How much nearer things are bigger: the floor recedes towards the wall.
const nearness = (y, floor, H) => .64 + .36 * clamp((y - floor) / (H - floor), 0, 1);

function* paving(c, W, H, floor, u, v, flush) {
  // Rows of slabs (or tiles, or boards) laid in perspective: the rows grow and
  // the upright joints lean towards a point far behind the wall.
  const P = PAVING[v.floor], rand = materialRandom(v.seed + 7), depth = H - floor, cx = W / 2;
  c.fillStyle = light(c, W * .1, floor, W * .7, H, P.ground);
  c.fillRect(0, floor, W, depth);
  const face = light(c, W * .12, floor, W * .78, H, P.face);
  let y = floor, row = 0;
  while (y < H) {
    const t = (y - floor) / depth, s0 = nearness(y, floor, H);
    const rh = (P.row[0] + (P.row[1] - P.row[0]) * t) * u * (P.grid ? 1 : .86 + rand() * .28), s1 = nearness(y + rh, floor, H);
    const j = P.joint * u * (.7 + t * .5), unit = P.row[1] * u, half = W / 2 / s0 + unit * P.wide[1];
    let a = P.grid ? -Math.ceil(half / (unit * P.wide[0])) * unit * P.wide[0] - (row % 2 ? unit * P.wide[0] / 2 : 0) : -half - rand() * unit;
    while (a < half) {
      const w = unit * (P.wide[0] + rand() * (P.wide[1] - P.wide[0])), b = a + w, k = rand();
      roundPoly(c, [[cx + a * s0 + j, y + j], [cx + b * s0 - j, y + j], [cx + b * s1 - j, y + rh - j], [cx + a * s1 + j, y + rh - j]], P.round * u * (.6 + t * .5));
      c.fillStyle = face;
      c.fill();
      c.fillStyle = k < .4 ? `rgba(255,244,212,${(k * .5).toFixed(3)})` : k < .75 ? `rgba(168,104,84,${((k - .4) * .34).toFixed(3)})` : `rgba(120,92,120,${((k - .75) * .5).toFixed(3)})`;
      c.fill();
      c.strokeStyle = 'rgba(255,250,232,.24)';
      c.lineWidth = 1 * u;
      c.beginPath();
      c.moveTo(cx + a * s0 + j + P.round * u, y + j + .6 * u);
      c.lineTo(cx + b * s0 - j - P.round * u, y + j + .6 * u);
      c.stroke();
      c.strokeStyle = 'rgba(104,64,60,.12)';
      c.beginPath();
      c.moveTo(cx + a * s1 + j + P.round * u, y + rh - j - .5 * u);
      c.lineTo(cx + b * s1 - j - P.round * u, y + rh - j - .5 * u);
      c.stroke();
      a = b;
    }
    y += rh;
    row++;
    if (row % 2 === 0) { flush(); yield; }
  }
  flush();
  yield;
  yield* grainBands(c, 0, floor, W, depth, P.grain, v.seed + 9, v.floor === 'plank' ? .5 : .42, 3, flush);
}

function* floorLight(c, W, H, floor, u, v, flush) {
  // Warm candlelight pools from the upper left; the night gathers low on the right.
  const depth = H - floor, rand = materialRandom(v.seed + 13);
  bloom(c, W * .4, floor + depth * .36, W * .8, depth * .6, [[0, '#ffefb858'], [.5, '#ffe2a02c'], [1, '#ffe2a000']]);
  c.fillStyle = light(c, 0, H - 70 * u, 0, H, ['rgba(70,46,96,0)', 'rgba(70,46,96,.3)']);
  c.fillRect(0, H - 70 * u, W, 70 * u);
  flush();
  yield;
  bloom(c, W * 1.04, H * 1.02, W * .72, depth * .62, [[0, '#7a5a9478'], [.55, '#7a5a9430'], [1, '#7a5a9400']]);
  bloom(c, -W * .06, H * 1.04, W * .6, depth * .46, [[0, '#7a5a9460'], [.55, '#7a5a9428'], [1, '#7a5a9400']]);
  bloom(c, W * 1.05, floor + depth * .3, W * .4, depth * .4, [[0, '#7a5a9440'], [1, '#7a5a9400']]);
  flush();
  yield;
  // Worn, paler patches where many paws have passed.
  for (let i = 0; i < 7; i++) {
    const x = W * (.12 + rand() * .76), y = floor + depth * (.12 + rand() * .8), r = (40 + rand() * 50) * u;
    bloom(c, x, y, r, r * .36, [[0, '#fff8e030'], [.6, '#fff8e012'], [1, '#fff8e000']]);
  }
  // The wall's own shade lies along its foot.
  c.fillStyle = light(c, 0, floor, 0, floor + 30 * u, ['rgba(58,40,84,.42)', 'rgba(58,40,84,.14)', 'rgba(58,40,84,0)']);
  c.fillRect(0, floor, W, 30 * u);
}

// A blurred shape only reaches a few blur radii past its edge: the clip keeps the
// filter's work to that box instead of the whole canvas (the pixels are the same).
function blurReach(c, x0, y0, x1, y1, r) {
  const m = 4 * r + 2;
  c.beginPath();
  c.rect(x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m);
  c.clip();
}

// The grain of a large area a band at a time (every band clips the one fill, so the texture is
// the same; inner band edges fall on whole pixels, the outer ones lie beyond the area).
function* grainBands(c, x, y, w, h, kind, seed, density, bands, flush) {
  const cuts = [y - 4];
  for (let k = 1; k < bands; k++) cuts.push(Math.round((y + h * k / bands) / 4) * 4);
  cuts.push(y + h + 4);
  for (let k = 0; k < bands; k++) {
    c.save();
    c.beginPath();
    c.rect(x - 4, cuts[k], w + 8, cuts[k + 1] - cuts[k]);
    c.clip();
    grain(c, x, y, w, h, kind, seed, density);
    c.restore();
    flush();
    yield;
  }
}

function* roundRug(c, x, y, rx, ry, u, seed, rings, flush) {
  // A round carpet or a braided mat: rings from the rim inwards, [size, colours].
  c.save();
  blurReach(c, x + 5 * u - rx * 1.01, y + 7 * u - ry * 1.02, x + 5 * u + rx * 1.01, y + 7 * u + ry * 1.02, 5 * u);
  c.filter = `blur(${(5 * u).toFixed(1)}px)`;
  oval(c, x + 5 * u, y + 7 * u, rx * 1.01, ry * 1.02, 'rgba(76,44,80,.46)');
  c.restore();
  flush();
  yield;
  for (const [k, tones] of rings) {
    oval(c, x, y, rx * k, ry * k, light(c, x - rx, y - ry, x + rx, y + ry, tones));
  }
  flush();
  yield;
  c.save();
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.clip();
  const rand = materialRandom(seed);
  for (let i = 0; i < 5; i++) {
    bloom(c, x + (rand() - .5) * rx * 1.3, y + (rand() - .5) * ry * 1.3, (34 + rand() * 30) * u, (14 + rand() * 12) * u, [[0, '#fff6e24a'], [.6, '#fff6e220'], [1, '#fff6e200']]);
  }
  bloom(c, x + rx * .5, y + ry * .6, rx * .7, ry * .6, [[0, '#6a3c7030'], [1, '#6a3c7000']]);
  grain(c, x - rx, y - ry, rx * 2, ry * 2, 'felt', seed, 1.6);
  c.restore();
}

const RUGS = {
  hall: { border: ['#c9697c', '#b25670', '#994866', '#843f60'], band: ['#8d86b8', '#756ca4', '#625a92'], field: ['#f1c9a6', '#e6b596', '#d9a28a', '#c98f80'], accent: '#b9566f' },
  gallery: { border: ['#8398bc', '#6c80aa', '#596b98', '#4d5c88'], band: ['#c9697c', '#b25670', '#994866'], field: ['#efcfa8', '#e3bc96', '#d5a98a', '#c5967e'], accent: '#6c80aa' },
  throne: { border: ['#cc5a6c', '#b04660', '#943a58', '#7c3052'], band: ['#e9b95e', '#d19c46', '#b07e38'], field: ['#f0c4a8', '#e5b098', '#d89e8c', '#c88c82'], accent: '#b04660' },
};

// The pale fields a good tone deeper and a touch richer (lightness x .86, saturation
// + 5 points): pale coats and white bellies stand clear of them.
function deeper(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l0 = (max + min) / 2, d = max - min, s0 = d ? d / (1 - Math.abs(2 * l0 - 1)) : 0;
  const hue = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const l = l0 * .86, s = Math.min(1, s0 + .05), k = s * (1 - Math.abs(2 * l - 1)), x = k * (1 - Math.abs(hue % 2 - 1)), m = l - k / 2;
  const rgb = [[k, x, 0], [x, k, 0], [0, k, x], [0, x, k], [x, 0, k], [k, 0, x]][Math.floor(hue) % 6];
  return '#' + rgb.map(v => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('') + hex.slice(7);
}
for (const look of Object.values(RUGS)) look.field = look.field.map(deeper);

const ROUND = {
  library: [[1, RUGS.gallery.border], [.92, ['#f6dca0', '#e6c080', '#cfa26c']], [.88, RUGS.hall.border], [.8, RUGS.hall.field], [.42, ['#c9697c90', '#b2567090']], [.36, ['#f6dca0', '#e6c080']], [.31, RUGS.hall.field]],
  kitchen: [[1, ['#d9a070', '#c58a60', '#ad7654']], [.93, ['#f6e0aa', '#ecd094', '#dcbc84']], [.82, ['#e8c890', '#dcb67e', '#caa270']], [.71, ['#f6e0aa', '#ecd094', '#dcbc84']], [.6, ['#d9a070', '#c58a60', '#ad7654']], [.52, ['#f6e0aa', '#ecd094', '#dcbc84']], [.4, ['#e8c890', '#dcb67e', '#caa270']], [.28, ['#f6e0aa', '#ecd094', '#dcbc84']], [.15, ['#e8c890', '#dcb67e']]],
  tower: [[1, ['#8d86b8', '#756ca4', '#625a92']], [.93, ['#f6dca0', '#e6c080', '#cfa26c']], [.88, ['#f0cdb0', '#e4bc9e', '#d6a890'].map(deeper)], [.5, ['#f6dca0c0', '#e6c080c0']], [.46, ['#f0cdb0', '#e4bc9e'].map(deeper)]],
};

function* rug(c, cx, y0, y1, w0, w1, u, seed, look = RUGS.hall, cx1 = cx, medallions = 1, flush = () => {}) {
  // The great carpet of the room, seen in the same perspective as the slabs:
  // a faded border, a pale field and one medallion with our seed crest.
  const rand = materialRandom(seed), h = y1 - y0;
  const X = (k, t) => cx + (cx1 - cx) * t + k * (w0 + (w1 - w0) * t) / 2, Y = (t) => y0 + h * t;
  const quad = (k, t0, t1) => poly(c, [[X(-k, t0), Y(t0)], [X(k, t0), Y(t0)], [X(k, t1), Y(t1)], [X(-k, t1), Y(t1)]]);
  // It lies on the stone: a soft shade all round, deeper below and to the right.
  c.save();
  const shade = [[X(-1, 0) + 2 * u, Y(0) + 3 * u], [X(1, 0) + 7 * u, Y(0) + 3 * u], [X(1, 1) + 9 * u, Y(1) + 9 * u], [X(-1, 1) + 1 * u, Y(1) + 9 * u]];
  blurReach(c, Math.min(...shade.map(p => p[0])), Y(0) + 3 * u, Math.max(...shade.map(p => p[0])), Y(1) + 9 * u, 5 * u);
  c.filter = `blur(${(5 * u).toFixed(1)}px)`;
  poly(c, shade);
  c.fillStyle = 'rgba(76,44,80,.5)';
  c.fill();
  c.restore();
  flush();
  yield;
  // Fringe at both ends, each thread a little different.
  c.lineCap = 'round';
  for (const [t, len] of [[0, -7], [1, 10]]) {
    for (let k = -.985; k < 1; k += 5 * u / (t ? w1 : w0)) {
      const x = X(k, t), lean = (rand() - .5) * 2.4 * u;
      c.strokeStyle = rand() < .5 ? '#f4e3bee0' : '#dcc49ae0';
      c.lineWidth = 1.3 * u;
      c.beginPath();
      c.moveTo(x, Y(t));
      c.lineTo(x + lean + k * u, Y(t) + len * u * (.8 + rand() * .4));
      c.stroke();
    }
  }
  quad(1, 0, 1);
  c.fillStyle = light(c, X(-1, 0), y0, X(1, 1), y1, look.border);
  c.fill();
  c.save();
  c.clip();
  quad(.93, .022, .978);
  c.fillStyle = light(c, X(-1, 0), y0, X(1, 1), y1, ['#f6dca0', '#e6c080', '#cfa26c']);
  c.fill();
  quad(.905, .03, .97);
  c.fillStyle = light(c, X(-1, 0), y0, X(1, 1), y1, look.band);
  c.fill();
  quad(.85, .048, .952);
  c.fillStyle = light(c, X(-1, 0), y0, X(1, 1), y1, look.field);
  c.fill();
  flush();
  yield;
  // Small pale blossoms along the blue band.
  for (let i = 0; i < 9; i++) for (const k of [-.878, .878]) {
    const t = .08 + i * .105;
    oval(c, X(k, t), Y(t), 2.6 * u, 2 * u, '#fbe6c0d0');
  }
  for (let i = 0; i < 7; i++) for (const t of [.039, .961]) {
    oval(c, X(-.72 + i * .24, t), Y(t), 2.6 * u, 1.7 * u, '#fbe6c0d0');
  }
  // Medallions, flattened by the same perspective as everything else.
  const narrow = (w0 + w1) / 2 < h * .5;
  for (let j = 0; j < medallions; j++) {
    const t = (j + .5) / medallions, wide = w0 + (w1 - w0) * t;
    const mw = wide * (narrow ? .62 : .56), mh = Math.min(h * .2, mw * .36) * (.8 + .2 * t), mx = X(0, t), my = Y(t);
    for (const [k, col] of [[1, look.accent + 'b8'], [.86, '#f6dca0e0'], [.8, look.band[0] + 'c8'], [.7, '#fbe3c4f0']]) {
      c.beginPath();
      for (let i = 0; i <= 48; i++) {
        const a = i / 48 * TAU, lobe = 1 + .06 * Math.cos(a * 8);
        c.lineTo(mx + Math.cos(a) * mw / 2 * k * lobe, my + Math.sin(a) * mh * k * lobe);
      }
      c.closePath();
      c.fillStyle = col;
      c.fill();
    }
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU;
      c.beginPath();
      c.ellipse(mx + Math.cos(a) * mw * .13, my + Math.sin(a) * mh * .26, mw * .075, mh * .13, 0, 0, TAU);
      c.fillStyle = i % 2 ? look.band[0] + 'b0' : look.accent + 'a8';
      c.fill();
    }
    c.beginPath();
    c.ellipse(mx, my, mw * .07, mh * .14, 0, 0, TAU);
    c.fillStyle = '#f6dca0';
    c.fill();
  }
  const mw = (w0 + w1) / 2 * .56, mh = Math.min(h * .2, mw * .36);
  // Quarter ornaments in the corners of the field.
  for (const d of [-1, 1]) for (const t of [.048, .952]) {
    const x = X(d * .85, t), y = Y(t), far = t < .5;
    if (narrow) continue;
    c.save();
    c.beginPath();
    quad(.85, .048, .952);
    c.clip();
    for (const [k, col] of [[1, look.accent + 'a8'], [.8, '#f6dca0d0'], [.66, '#fbe3c4f0']]) {
      c.beginPath();
      c.ellipse(x, y, mw * .34 * k * (far ? .84 : 1), mh * .62 * k * (far ? .84 : 1), 0, 0, TAU);
      c.fillStyle = col;
      c.fill();
    }
    c.restore();
  }
  flush();
  yield;
  // Years of paws: worn, paler places and the weave itself.
  for (let i = 0; i < 6; i++) {
    bloom(c, X((rand() - .5) * 1.3, rand()), Y(.1 + rand() * .8), (36 + rand() * 40) * u, (16 + rand() * 16) * u, [[0, '#fff6e24a'], [.6, '#fff6e220'], [1, '#fff6e200']]);
  }
  bloom(c, X(.7, .8), Y(.85), w1 * .4, h * .22, [[0, '#6a3c7030'], [1, '#6a3c7000']]);
  grain(c, X(-1, 1), y0, w1, h, 'felt', seed, 1.7);
  c.restore();
}

function* debris(c, W, H, floor, u, seed, flush) {
  // Small things that make a floor a floor: hairline cracks, straw, grit.
  const rand = materialRandom(seed), depth = H - floor;
  c.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    let x = W * (.08 + rand() * .84), y = floor + depth * (.08 + rand() * .86);
    c.beginPath();
    c.moveTo(x, y);
    for (let k = 0; k < 4; k++) { x += (rand() - .4) * 16 * u; y += (rand() - .3) * 9 * u; c.lineTo(x, y); }
    c.strokeStyle = 'rgba(110,80,74,.26)';
    c.lineWidth = .8 * u;
    c.stroke();
    c.translate(.8 * u, .9 * u);
    c.strokeStyle = 'rgba(255,248,226,.3)';
    c.stroke();
    c.translate(-.8 * u, -.9 * u);
  }
  for (let i = 0; i < 16; i++) {
    const x = W * (.05 + rand() * .9), y = floor + depth * (.06 + rand() * .9), a = rand() * Math.PI, len = (7 + rand() * 9) * u;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + Math.cos(a) * len * .5, y + Math.sin(a) * len * .25 - 2 * u, x + Math.cos(a) * len, y + Math.sin(a) * len * .45);
    c.strokeStyle = i % 2 ? '#f6dc9cc0' : '#c9a66ab0';
    c.lineWidth = 1.2 * u;
    c.stroke();
  }
  for (let i = 0; i < 70; i++) {
    if (i % 24 === 0) { flush(); yield; }
    const t = rand(), x = rand() * W, y = floor + 10 * u + depth * t, r = (.7 + rand() * 1.3) * (.6 + t) * u;
    oval(c, x + r * .3, y + r * .35, r, r * .55, 'rgba(96,66,62,.2)');
    oval(c, x, y, r, r * .68, i % 3 ? '#f1dfbcc0' : '#b79c84b0');
  }
}

function fallenLeaf(c, x, y, size, angle, tones) {
  // A leaf the wind carried in through the window.
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  oval(c, size * .08, size * .14, size * .5, size * .16, 'rgba(84,50,60,.15)');
  c.beginPath();
  c.moveTo(-size * .55, 0);
  c.bezierCurveTo(-size * .3, -size * .42, size * .25, -size * .4, size * .6, 0);
  c.bezierCurveTo(size * .25, size * .34, -size * .3, size * .36, -size * .55, 0);
  c.fillStyle = light(c, -size * .4, -size * .3, size * .4, size * .3, tones);
  c.fill();
  c.strokeStyle = tones[0] + 'b0';
  c.lineWidth = Math.max(.5, size * .035);
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-size * .72, size * .02);
  c.quadraticCurveTo(0, -size * .06, size * .56, 0);
  for (const k of [-.2, .05, .3]) {
    c.moveTo(size * k, -size * .02);
    c.lineTo(size * (k + .14), -size * .2);
    c.moveTo(size * k, -size * .02);
    c.lineTo(size * (k + .14), size * .17);
  }
  c.stroke();
  c.restore();
}

const LEAF_TONES = [['#f6cf86', '#e0974c', '#b5603a'], ['#f1dc92', '#cfae54', '#98803e'], ['#eeb08a', '#cf6f54', '#9c4a44'], ['#d9d68e', '#a2aa5c', '#6f7c48']];

function scatter(c, W, H, floor, u, v, m) {
  // What lies about on an old floor indoors: one leaf the wind carried in, at the foot of the wall.
  const rand = materialRandom(v.seed + 21), depth = H - floor;
  fallenLeaf(c, m(.62) + (rand() - .5) * 20 * u, floor + depth * .07 + (rand() - .5) * 8 * u, (25 + rand() * 8) * u, rand() * TAU, LEAF_TONES[1]);
}

// The whole room: wall, its furniture and the floor. Also the
// little picture of the world in the level select (scene 0).
export function drawCastle(c, W, H, top, floor, u, scene = 0) {
  for (const step of castleSteps(c, W, H, top, floor, u, scene, false)) { /* paint the preview */ }
}

// The room in short steps, in the same order as one paint (a level start spreads them over
// frames, see Castle.buildArt). `stepped`: each step rasterizes what it drew (see settle).
export function* castleSteps(c, W, H, top, floor, u, scene = 0, stepped = true) {
  const v = SCENES[scene], wall = floor - top, s = clamp(wall / 169, .14, 1.5);
  const m = (fx) => W * (v.mirror ? 1 - fx : fx), dir = v.mirror ? -1 : 1;
  const flush = () => { if (stepped) settle(c.canvas); };
  yield* stoneWall(c, W, top, floor, s, v, flush);
  if (v.kind === 'hall') {
    duskWindow(c, m(.27), floor - 16 * s, 76 * s, 98 * s, 11);
    flush();
    yield;
    sconce(c, m(.46), floor - 52 * s, s * 1.1);
  } else if (v.kind === 'gallery') {
    woodWall(c, W, top, floor, s, v, .66);
    flush();
    yield;
    sconce(c, m(.43), floor - 64 * s, s);
    sconce(c, m(.8), floor - 64 * s, s);
  } else if (v.kind === 'kitchen') {
    hearth(c, m(.27), floor, s);
    flush();
    yield;
    potRack(c, m(.72), floor - 104 * s, s * .8);
  } else if (v.kind === 'library') {
    for (const [x0, x1] of [[-.02, .34], [.52, 1.02]]) {
      const xa = Math.min(m(x0), m(x1)), w = Math.abs(m(x1) - m(x0));
      c.fillStyle = light(c, xa, 0, xa + w, 0, [WOOD[1], WOOD[2], WOOD[3]]);
      c.fillRect(xa - 4 * s, top, w + 8 * s, wall);
      for (let k = 0; k < 5; k++) {
        books(c, xa, floor - (6 + k * 38) * s, w, 31 * s, 300 + k * 7 + x0 * 100);
        if (k % 2) { flush(); yield; }
      }
      flush();
      yield;
    }
    duskWindow(c, m(.43), floor - 20 * s, 58 * s, 96 * s, 14);
  } else if (v.kind === 'tower') {
    duskWindow(c, m(.86), floor - 40 * s, 50 * s, 96 * s, 15);
    flush();
    yield;
    clockCase(c, m(v.clock), floor + 14 * s, s * CLOCK_K);
    flush();
    yield;
    sconce(c, m(.56), floor - 96 * s, s);
  } else if (v.kind === 'throne') {
    duskWindow(c, m(.86), floor - 22 * s, 56 * s, 128 * s, 16);
    flush();
    yield;
    throne(c, m(.4), floor + 8 * s, s * .82);
    flush();
    yield;
    sconce(c, m(.56), floor - 104 * s, s * .9);
  }
  cobweb(c, v.mirror ? W : 0, top, 70 * s, v.mirror ? -1 : 1);
  // The foot of the wall: one pale course of stone.
  c.fillStyle = light(c, 0, floor - 7 * s, 0, floor, ['#cbbcb8', '#9c8fa6', '#7b7198']);
  if (v.kind !== 'library' && v.kind !== 'gallery') c.fillRect(0, floor - 7 * s, W, 7 * s);
  flush();
  yield;

  yield* paving(c, W, H, floor, u, v, flush);
  flush();
  yield;
  const depth = H - floor;
  // (a tone deeper than the palest fur, so white bellies and cream coats stand clear of the floor)
  c.fillStyle = 'rgba(146,88,66,.2)';
  c.fillRect(0, floor, W, depth);
  // On a wide screen the bed stands beside the play floor: carpets keep to the free part.
  const beside = W > H, free = beside ? W - Math.min(W * .44, 178 * u) - 44 * u : W, mid = v.mirror ? W - free / 2 : free / 2;
  if (v.kind === 'hall') {
    const wide = Math.min(free * .94, 560 * u), t0 = beside ? .16 : .2, t1 = .87;
    yield* rug(c, mid, floor + depth * t0, floor + depth * t1, wide * nearness(floor + depth * t0, floor, H), wide * nearness(floor + depth * t1, floor, H), u, 84, RUGS.hall, mid, 1, flush);
  } else if (v.kind === 'gallery' || v.kind === 'throne') {
    // A long runner, seen head-on like the bed; in the throne room it starts at the steps of the throne.
    const royal = v.kind === 'throne', t0 = royal ? .015 : beside ? .14 : .3, t1 = royal ? .93 : .9;
    const wide = royal ? Math.min(free * .5, 250 * u) : Math.min(free * .44, 330 * u);
    const x0 = royal ? m(.4) : mid, n0 = nearness(floor + depth * t0, floor, H), n1 = nearness(floor + depth * t1, floor, H);
    yield* rug(c, x0, floor + depth * t0, floor + depth * t1, wide * n0, wide * n1, u, 85, RUGS[v.kind], x0, royal ? 3 : 2, flush);
  } else {
    const rx = Math.min(free * .43, 250 * u), ry = Math.min(depth * (beside ? .3 : .21), rx * .62);
    yield* roundRug(c, mid, floor + depth * (beside ? .55 : .52), rx, ry, u, 86, ROUND[v.kind], flush);
  }
  flush();
  yield;
  yield* floorLight(c, W, H, floor, u, v, flush);
  flush();
  yield;
  yield* debris(c, W, H, floor, u, v.seed + 17, flush);
  flush();
  yield;
  scatter(c, W, H, floor, u, v, m);
  // The fire and the windows lay their light on the floor.
  if (v.kind === 'kitchen') glow(c, m(.27), floor + 22 * u, 120 * s, 60 * u, [[0, '#ffbe6c66'], [.6, '#ffa85c20'], [1, '#ffa85c00']]);
  flush();
  yield;

  if (v.kind !== 'tower' && v.kind !== 'kitchen') curtain(c, v.mirror ? W : 0, top, floor + 46 * u, 34 * s + 6 * u, dir, v.seed + 50);
}

// ── The home: a small four-poster bed ───────────────────────────────────────

const BED_TOP = 34, BED_SIDE = 14, BED_H = 1.36;

function post(c, x, y0, y1, w) {
  c.beginPath();
  c.roundRect(x - w / 2, y0, w, y1 - y0, w * .3);
  c.fillStyle = light(c, x - w / 2, 0, x + w / 2, 0, [WOOD[0], WOOD[1], WOOD[2], WOOD[3]]);
  c.fill();
  for (const k of [.16, .5, .84]) {
    const y = y0 + (y1 - y0) * k;
    oval(c, x, y, w * .72, w * .42, light(c, x - w, 0, x + w, 0, [WOOD[0], WOOD[1], WOOD[3]]));
  }
}

function bedBack(c, w, h) {
  for (const fx of [.13, .87]) post(c, w * fx, h * .02, h * .9, w * .034);
  // The headboard.
  c.beginPath();
  c.moveTo(w * .13, h * .9);
  c.lineTo(w * .13, h * .36);
  c.bezierCurveTo(w * .22, h * .15, w * .78, h * .15, w * .87, h * .36);
  c.lineTo(w * .87, h * .9);
  c.closePath();
  c.fillStyle = light(c, w * .2, h * .15, w * .8, h * .9, ['#c08f62', '#96684a', '#724a38', '#5a3a34']);
  c.fill();
  c.save();
  c.clip();
  grain(c, w * .1, h * .1, w * .8, h * .8, 'bark', 301, 2.2);
  c.beginPath();
  c.moveTo(w * .2, h * .9);
  c.lineTo(w * .2, h * .4);
  c.bezierCurveTo(w * .28, h * .24, w * .72, h * .24, w * .8, h * .4);
  c.lineTo(w * .8, h * .9);
  c.strokeStyle = '#f3cf9a50';
  c.lineWidth = w * .012;
  c.stroke();
  bloom(c, w * .45, h * .56, w * .42, h * .36, [[0, '#ffd89a80'], [.7, '#f0b06030'], [1, '#f0b06000']]);
  c.restore();
  seedShape(c, w * .5, h * .34, w * .032, GOLD);
  // Velvet falls behind the pillow at both sides.
  for (const d of [-1, 1]) {
    const x = w * (d < 0 ? .06 : .94);
    c.beginPath();
    c.moveTo(x, h * .06);
    c.lineTo(x + d * -w * .13, h * .06);
    c.bezierCurveTo(x + d * -w * .12, h * .4, x + d * -w * .05, h * .6, x + d * -w * .03, h * .86);
    c.lineTo(x, h * .86);
    c.closePath();
    c.fillStyle = light(c, x, 0, x + d * -w * .13, 0, [VELVET[3], VELVET[2], VELVET[1], VELVET[2]]);
    c.fill();
  }
  // Pillow and sheet.
  c.beginPath();
  c.ellipse(w * .5, h * .74, w * .33, h * .105, 0, 0, TAU);
  c.fillStyle = light(c, w * .2, h * .64, w * .8, h * .84, ['#fff3dc', '#f3dcc0', '#d6b8a4']);
  c.fill();
  c.beginPath();
  c.roundRect(w * .075, h * .78, w * .85, h * .24, h * .06);
  c.fillStyle = light(c, w * .1, h * .78, w * .8, h * 1.02, ['#ffeed4', '#f0d6ba', '#d2b4a2']);
  c.fill();
  c.save();
  c.clip();
  grain(c, w * .07, h * .78, w * .86, h * .24, 'felt', 302, 1.1);
  for (const fx of [.3, .55, .78]) bloom(c, w * fx, h * .9, w * .1, h * .05, [[0, '#b9a08c40'], [1, '#b9a08c00']]);
  c.restore();
}

function bedFront(c, w, h, u) {
  // The blanket folded over the foot end, then the footboard.
  c.beginPath();
  c.moveTo(w * .06, h * .93);
  c.quadraticCurveTo(w * .5, h * .9, w * .94, h * .93);
  c.lineTo(w * .94, h * 1.0);
  c.lineTo(w * .06, h * 1.0);
  c.closePath();
  c.fillStyle = light(c, w * .1, h * .93, w * .9, h * 1.06, [VELVET[0], VELVET[1], VELVET[2]]);
  c.fill();
  c.beginPath();
  c.moveTo(w * .07, h * .95);
  c.quadraticCurveTo(w * .5, h * .92, w * .93, h * .95);
  c.strokeStyle = light(c, 0, h * .95, 0, h, [GOLD[0], GOLD[1]]);
  c.lineWidth = 1.6 * u;
  c.stroke();
  c.beginPath();
  c.moveTo(w * .03, h * 1.26);
  c.lineTo(w * .03, h * .965);
  c.quadraticCurveTo(w * .5, h * .925, w * .97, h * .965);
  c.lineTo(w * .97, h * 1.26);
  c.closePath();
  c.fillStyle = light(c, w * .1, h * .98, w * .7, h * 1.26, [WOOD[0], WOOD[1], WOOD[2], WOOD[3]]);
  c.fill();
  c.save();
  c.clip();
  grain(c, 0, h * .92, w, h * .35, 'straw', 303, 2.4);
  c.beginPath();
  c.moveTo(w * .08, h * 1.26);
  c.lineTo(w * .08, h * 1.0);
  c.quadraticCurveTo(w * .5, h * .96, w * .92, h * 1.0);
  c.lineTo(w * .92, h * 1.26);
  c.strokeStyle = '#f6d7a460';
  c.lineWidth = w * .012;
  c.stroke();
  bloom(c, w * .3, h * 1.02, w * .3, h * .08, [[0, '#ffe6b860'], [1, '#ffe6b800']]);
  c.restore();
  post(c, w * .035, h * .02, h * 1.3, w * .05);
  post(c, w * .965, h * .02, h * 1.3, w * .05);
  // The canopy: a soft velvet roof with a scalloped edge and gold trim.
  const scallops = 5, x0 = -w * .035, x1 = w * 1.035, low = h * .1, dip = h * .19;
  const cloth = () => {
    c.beginPath();
    c.moveTo(x0, low);
    c.lineTo(x0, -h * .02);
    c.bezierCurveTo(w * .2, -h * .2, w * .8, -h * .2, x1, -h * .02);
    c.lineTo(x1, low);
    for (let i = scallops; i > 0; i--) {
      const a = x0 + (x1 - x0) * i / scallops, b = x0 + (x1 - x0) * (i - 1) / scallops;
      c.quadraticCurveTo((a + b) / 2, dip + (dip - low) * .6, b, low);
    }
    c.closePath();
  };
  cloth();
  c.fillStyle = light(c, w * .2, -h * .2, w * .7, dip, [VELVET[0], VELVET[1], VELVET[2], VELVET[3]]);
  c.fill();
  c.save();
  c.clip();
  for (let i = 0; i <= scallops; i++) {
    const x = x0 + (x1 - x0) * i / scallops;
    c.fillStyle = light(c, x - w * .05, 0, x + w * .05, 0, ['#32102e00', '#32102e60', '#32102e00']);
    c.fillRect(x - w * .05, -h * .2, w * .1, h * .45);
    c.fillStyle = light(c, x + w * .05, 0, x + w * .15, 0, ['#ffd0bc00', '#ffd0bc38', '#ffd0bc00']);
    c.fillRect(x + w * .05, -h * .2, w * .1, h * .45);
  }
  grain(c, x0, -h * .2, x1 - x0, h * .45, 'felt', 304, 1.5);
  bloom(c, w * .3, -h * .1, w * .34, h * .12, [[0, '#ffe0d060'], [1, '#ffe0d000']]);
  c.restore();
  c.beginPath();
  c.moveTo(x1, low);
  for (let i = scallops; i > 0; i--) {
    const a = x0 + (x1 - x0) * i / scallops, b = x0 + (x1 - x0) * (i - 1) / scallops;
    c.quadraticCurveTo((a + b) / 2, dip + (dip - low) * .6, b, low);
  }
  c.strokeStyle = light(c, 0, low, 0, dip + 6 * u, [GOLD[0], GOLD[1], GOLD[2]]);
  c.lineWidth = 2.2 * u;
  c.lineJoin = 'round';
  c.stroke();
  for (let i = 0; i <= scallops; i++) {
    const x = x0 + (x1 - x0) * i / scallops;
    oval(c, x, low + 3.4 * u, 2.6 * u, 3.6 * u, light(c, x - 3 * u, low, x + 3 * u, low + 7 * u, [GOLD[0], GOLD[1], GOLD[2]]));
  }
  oval(c, w * .5, -h * .165, 5 * u, 5 * u, light(c, w * .5 - 5 * u, -h * .2, w * .5 + 5 * u, -h * .13, [GOLD[0], GOLD[1], GOLD[2]]));
  oval(c, w * .5 - 1.6 * u, -h * .18, 1.5 * u, 1.2 * u, '#fffbe8d0');
}

function homePlaque(c, { w, h, fs }) {
  // A brass plate screwed to the footboard: part of the bed, not a label laid over it.
  c.beginPath();
  c.roundRect(0, 0, w, h, h * .28);
  c.fillStyle = '#7a5226';
  c.fill();
  c.beginPath();
  c.roundRect(1, 1, w - 2, h - 2.6, h * .26);
  c.fillStyle = light(c, 0, 0, w * .3, h, ['#fff3c0', '#f3d27e', '#dcae54']);
  c.fill();
  c.beginPath();
  c.roundRect(3.2, 3, w - 6.4, h - 6.6, h * .2);
  c.strokeStyle = '#b5863c90';
  c.lineWidth = 1;
  c.stroke();
  for (const x of [h * .34, w - h * .34]) {
    oval(c, x, h / 2 - .3, h * .09, h * .09, '#8a6026');
    oval(c, x - h * .02, h / 2 - .3 - h * .02, h * .04, h * .04, '#fff6d0');
  }
  c.fillStyle = '#4c3020';
  c.font = `800 ${fs}px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('Domov', w / 2, h / 2 + .6);
}

// ── The chest (units: 116 wide, 76 tall, plus a margin above for the lid) ────

const CHEST_TOP = 52;

function chestBack(c) {
  // The lid stands open on its two back hinges: we look into its velvet lining.
  const arch = (x, top, r) => {
    c.beginPath();
    c.moveTo(x, 38);
    c.lineTo(x, top + r);
    c.bezierCurveTo(x, top - r * .1, 58 - (58 - x) * .5, top, 58, top);
    c.bezierCurveTo(58 + (58 - x) * .5, top, 116 - x, top - r * .1, 116 - x, top + r);
    c.lineTo(116 - x, 38);
    c.closePath();
  };
  arch(7, -25, 26);
  c.fillStyle = light(c, 20, -25, 96, 38, ['#c9956c', '#9a6a4e', '#744c3c', '#553832']);
  c.fill();
  arch(13, -19, 22);
  c.fillStyle = light(c, 0, -19, 0, 38, ['#4f8f72', '#356e58', '#255244', '#183a32']);
  c.fill();
  c.save();
  c.clip();
  // (quilted bottle-green velvet: no coat is green, so every one stands out against it)
  c.strokeStyle = 'rgba(10,40,30,.32)';
  c.lineWidth = 1;
  c.beginPath();
  for (const x of [35, 58, 81]) { c.moveTo(x, -19); c.quadraticCurveTo(x + (x - 58) * .08, 10, x, 38); }
  c.stroke();
  for (const x of [35, 58, 81]) oval(c, x, -6, 1.6, 1.6, GOLD[1]);
  bloom(c, 30, -8, 30, 16, [[0, '#c8ffe030'], [1, '#c8ffe000']]);
  c.restore();
  // The hinges: a barrel at each end of the rim of the box.
  for (const x of [20, 87]) {
    c.beginPath();
    c.roundRect(x - 2.5, 29, 14, 7, 3.5);
    c.fillStyle = light(c, 0, 29, 0, 36, ['#e2dfee', '#8d8ba5', '#4c4a68']);
    c.fill();
    oval(c, x + 4.5, 32.5, 1.4, 1.4, '#3f3d5a');
  }
}

function ironBand(c, x, y, w, h) {
  c.beginPath();
  c.roundRect(x, y, w, h, 1.6);
  c.fillStyle = light(c, x, y, x + w, y + h, ['#b9b6ca', '#807e9c', '#55536f']);
  c.fill();
  for (let py = y + 4; py < y + h - 2; py += 9) {
    oval(c, x + w / 2, py, 1.5, 1.5, '#d9d6e6');
    oval(c, x + w / 2 + .4, py + .5, 1.5, 1.5, '#3f3d5a50');
  }
}

function chestFront(c) {
  c.beginPath();
  c.roundRect(8, 35, 100, 40, [2, 2, 7, 7]);
  c.fillStyle = light(c, 14, 35, 90, 75, ['#b98662', '#8c5f48', '#69453a', '#4c3230']);
  c.fill();
  c.save();
  c.clip();
  grain(c, 8, 35, 100, 40, 'straw', 311, 2.6);
  c.fillStyle = 'rgba(60,34,30,.3)';
  for (const y of [48, 61]) c.fillRect(8, y, 100, 1);
  c.fillStyle = 'rgba(255,226,170,.22)';
  for (const y of [49, 62]) c.fillRect(8, y, 100, .8);
  bloom(c, 30, 40, 40, 16, [[0, '#ffe6b050'], [1, '#ffe6b000']]);
  bloom(c, 96, 72, 36, 22, [[0, '#3a203860'], [1, '#3a203800']]);
  c.restore();
  ironBand(c, 20, 35, 9, 40);
  ironBand(c, 87, 35, 9, 40);
  // The lock.
  c.beginPath();
  c.roundRect(51, 50, 14, 15, [2, 2, 7, 7]);
  c.fillStyle = light(c, 51, 50, 65, 65, [GOLD[0], GOLD[1], GOLD[2], GOLD[3]]);
  c.fill();
  oval(c, 58, 55.5, 1.9, 1.9, '#4a2c30');
  c.fillStyle = '#4a2c30';
  c.fillRect(57.2, 56, 1.6, 4.4);
}

function chestLid(c) {
  c.beginPath();
  c.moveTo(6, 39);
  c.lineTo(6, 27);
  c.bezierCurveTo(6, 4, 30, 5, 58, 5);
  c.bezierCurveTo(86, 5, 110, 4, 110, 27);
  c.lineTo(110, 39);
  c.closePath();
  c.fillStyle = light(c, 20, 5, 90, 39, ['#c9956c', '#9a6a4e', '#744c3c', '#553832']);
  c.fill();
  c.save();
  c.clip();
  grain(c, 6, 5, 104, 34, 'straw', 312, 2.6);
  c.strokeStyle = 'rgba(60,34,30,.26)';
  c.lineWidth = .9;
  c.beginPath();
  for (const y of [14, 23]) { c.moveTo(6, y + 4); c.quadraticCurveTo(58, y - 3, 110, y + 4); }
  c.stroke();
  bloom(c, 36, 10, 40, 10, [[0, '#fff0c870'], [1, '#fff0c800']]);
  c.restore();
  ironBand(c, 20, 6.5, 9, 32);
  ironBand(c, 87, 6.5, 9, 32);
  c.beginPath();
  c.roundRect(5, 32, 106, 7.5, 2);
  c.fillStyle = light(c, 5, 32, 111, 39.5, ['#c5c2d4', '#8d8ba5', '#5c5b7a']);
  c.fill();
  c.beginPath();
  c.roundRect(53, 30, 10, 11, 2);
  c.fillStyle = light(c, 53, 30, 63, 41, [GOLD[0], GOLD[1], GOLD[2]]);
  c.fill();
}

// ── Portraits (units: frame 70 x 90) ────────────────────────────────────────

const FRAME_W = 70, FRAME_H = 90;
const EYES = [[27.8, 40.3], [40.6, 40.3]];

const PORTRAIT_R = 23, sitterOf = (who) => who ? 'sapphire' : 'mandarin';

function portrait(c, who, px) {
  // The gilt frame.
  c.beginPath();
  c.roundRect(0, 0, FRAME_W, FRAME_H, 4);
  c.fillStyle = light(c, 0, 0, FRAME_W, FRAME_H, [GOLD[0], GOLD[1], GOLD[2], GOLD[3]]);
  c.fill();
  c.beginPath();
  c.roundRect(3, 3, FRAME_W - 6, FRAME_H - 6, 3);
  c.strokeStyle = '#fff6cc90';
  c.lineWidth = 1;
  c.stroke();
  c.beginPath();
  c.roundRect(6.5, 6.5, FRAME_W - 13, FRAME_H - 13, 2);
  c.fillStyle = light(c, 0, 0, FRAME_W, FRAME_H, [GOLD[3], GOLD[2], GOLD[1]]);
  c.fill();
  for (let i = 0; i < 4; i++) {
    const x = i % 2 ? FRAME_W - 4.6 : 4.6, y = i < 2 ? 4.6 : FRAME_H - 4.6;
    oval(c, x, y, 2.6, 2.6, light(c, x - 3, y - 3, x + 3, y + 3, [GOLD[0], GOLD[2]]));
  }
  // The painting.
  c.save();
  c.beginPath();
  c.rect(9, 9, FRAME_W - 18, FRAME_H - 18);
  c.clip();
  c.fillStyle = who ? light(c, 9, 9, 61, 81, ['#8a7c62', '#6a5a50', '#4a3c44']) : light(c, 9, 9, 61, 81, ['#6f8a8c', '#52686e', '#3a4654']);
  c.fillRect(9, 9, 52, 72);
  bloom(c, 30, 36, 30, 30, [[0, '#ffe9c050'], [1, '#ffe9c000']]);
  // The sitter is one of our own: the same fur as the hamsters on the floor.
  c.save();
  c.translate(35, 51);
  paintFur(c, px, () => drawHamsterFront(c, VARIANTS.find(v => v.id === sitterOf(who)), PORTRAIT_R, 0, { shadow: false, seed: false }));
  c.restore();
  // Shoulders in velvet.
  const coat = who ? ['#7f9c6a', '#4f6e4c', '#34503c'] : [VELVET[0], VELVET[1], VELVET[2]];
  c.beginPath();
  c.ellipse(35, 80, 25, 18, 0, 0, TAU);
  c.fillStyle = light(c, 14, 62, 56, 86, coat);
  c.fill();
  // The ruff.
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (i / 8), x = 35 - Math.cos(a) * 15, y = 61 + Math.sin(a) * 4.5;
    oval(c, x, y, 4.4, 3.6, light(c, x - 4, y - 4, x + 4, y + 4, ['#ffffff', '#f1e9dc', '#cfc2b8']));
  }
  if (who) {
    // The knight: a soft cap with a feather and a curled moustache.
    c.beginPath();
    c.ellipse(35, 27, 15.5, 6.4, -.08, 0, TAU);
    c.fillStyle = light(c, 20, 20, 50, 34, ['#8f8fd0', '#5f5aa8', '#403a80']);
    c.fill();
    c.beginPath();
    c.moveTo(44, 25);
    c.bezierCurveTo(50, 12, 58, 12, 59, 21);
    c.bezierCurveTo(55, 18, 50, 21, 46, 27);
    c.closePath();
    c.fillStyle = light(c, 44, 12, 59, 26, ['#fff8ea', '#e6d6c4']);
    c.fill();
    c.strokeStyle = '#6a544c';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(34, 49.6);
    c.quadraticCurveTo(28, 53, 25.6, 49);
    c.moveTo(36, 49.6);
    c.quadraticCurveTo(42, 53, 44.4, 49);
    c.stroke();
  } else {
    // The lady: a string of pearls and a small coronet of leaves.
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (.15 + i * .7 / 6), x = 35 - Math.cos(a) * 12, y = 64 + Math.sin(a) * 5;
      oval(c, x, y, 1.5, 1.5, '#fffdf6');
    }
    for (const [dx, a] of [[-6, -.5], [0, 0], [6, .5]]) {
      c.save();
      c.translate(35 + dx, 27);
      c.rotate(a);
      c.beginPath();
      c.ellipse(0, -3.4, 2.3, 4.4, 0, 0, TAU);
      c.fillStyle = light(c, -2, -8, 2, 1, [GOLD[0], GOLD[1], GOLD[2]]);
      c.fill();
      c.restore();
    }
  }
  // Old varnish: a warm glaze and one soft reflection.
  c.fillStyle = light(c, 9, 9, 61, 81, ['#ffe9b02a', '#ffe9b000', '#3a203828']);
  c.fillRect(9, 9, 52, 72);
  poly(c, [[9, 30], [9, 20], [36, 9], [46, 9]]);
  c.fillStyle = '#ffffff12';
  c.fill();
  c.restore();
}

function twinkle(c, x, y, r) {
  // A four-pointed star of light with a blue rim.
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8, k = i % 2 ? .3 : 1;
    c.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k);
  }
  c.closePath();
  c.fillStyle = '#ffffff';
  c.strokeStyle = '#5a78f0';
  c.lineWidth = r * .16;
  c.fill();
  c.stroke();
}

function easel(c) {
  // Units: feet on y = 0, the ledge for the frame at y = -20, 84 wide.
  c.lineCap = 'round';
  const wood = light(c, -34, 0, 34, 0, [WOOD[0], WOOD[1], WOOD[2]]);
  c.strokeStyle = WOOD[3];
  c.lineWidth = 4.4;
  c.beginPath();
  c.moveTo(5, -112);
  c.lineTo(13, -9);
  c.stroke();
  c.strokeStyle = wood;
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(-4, -116);
  c.lineTo(-33, -1);
  c.moveTo(4, -116);
  c.lineTo(33, -1);
  c.stroke();
  c.beginPath();
  c.roundRect(-36, -21, 72, 5.4, 2);
  c.fillStyle = light(c, 0, -21, 0, -15, [WOOD[0], WOOD[2]]);
  c.fill();
}

// ── Mlžík the ghost (units: 100 x 108, body centre near 50, 50) ──────────────

function ghostArt(c, pose) {
  // A darker veil of night air first: it holds the pale body apart from a pale floor.
  bloom(c, 50, 52, 50, 54, [[0, 'rgba(50,42,138,.66)'], [.62, 'rgba(50,42,138,.56)'], [.84, 'rgba(70,66,176,.24)'], [1, 'rgba(70,66,176,0)']]);
  const body = () => {
    c.beginPath();
    c.moveTo(22, 52);
    c.bezierCurveTo(20, 26, 34, 12, 50, 12);
    c.bezierCurveTo(66, 12, 80, 26, 78, 52);
    c.bezierCurveTo(77, 66, 80, 76, 84, 86);
    c.bezierCurveTo(77, 87, 72, 83, 68, 78);
    c.bezierCurveTo(65, 86, 60, 91, 54, 92);
    c.bezierCurveTo(52, 86, 49, 82, 46, 79);
    c.bezierCurveTo(42, 87, 35, 91, 28, 90);
    c.bezierCurveTo(30, 80, 23, 68, 22, 52);
    c.closePath();
  };
  if (pose === 'baf') for (const d of [-1, 1]) {
    // Two little arms thrown up.
    c.beginPath();
    c.ellipse(50 + d * 33, 40, 8, 5.4, d * -.7, 0, TAU);
    c.fillStyle = '#f4f8ffe8';
    c.fill();
    c.strokeStyle = 'rgba(110,128,226,.6)';
    c.lineWidth = 1.1;
    c.stroke();
  }
  body();
  const g = c.createRadialGradient(42, 34, 2, 50, 50, 46);
  g.addColorStop(0, 'rgba(255,255,255,.98)');
  g.addColorStop(.45, 'rgba(232,242,255,.97)');
  g.addColorStop(.8, 'rgba(178,204,255,.95)');
  g.addColorStop(1, 'rgba(136,164,246,.92)');
  c.fillStyle = g;
  c.fill();
  c.save();
  c.clip();
  bloom(c, 56, 84, 34, 18, [[0, 'rgba(120,130,230,.46)'], [1, 'rgba(120,130,230,0)']]);
  bloom(c, 38, 26, 18, 13, [[0, 'rgba(255,255,255,.95)'], [1, 'rgba(255,255,255,0)']]);
  c.restore();
  body();
  c.strokeStyle = 'rgba(70,86,206,.9)';
  c.lineWidth = 1.9;
  c.lineJoin = 'round';
  c.stroke();
  // The face.
  const ink = '#2c2a62';
  bloom(c, 33, 55, 7, 5, [[0, '#ff9fb4b0'], [1, '#ff9fb400']]);
  bloom(c, 67, 55, 7, 5, [[0, '#ff9fb4b0'], [1, '#ff9fb400']]);
  if (pose === 'giggle') {
    c.strokeStyle = ink;
    c.lineWidth = 2.2;
    c.lineCap = 'round';
    c.beginPath();
    for (const x of [40, 60]) { c.moveTo(x - 4.6, 45); c.quadraticCurveTo(x, 39, x + 4.6, 45); }
    c.stroke();
    c.beginPath();
    c.ellipse(50, 56, 4.4, 3.6, 0, 0, TAU);
    c.fillStyle = ink;
    c.fill();
    oval(c, 50, 57.6, 2.6, 1.6, '#ff9fb4');
  } else {
    const big = pose === 'baf' ? 1.25 : 1;
    for (const x of [40, 60]) {
      oval(c, x, 43, 4.4 * big, 5.8 * big, ink);
      oval(c, x - 1.3, 40.6, 1.7 * big, 2.1 * big, '#ffffff');
    }
    if (pose === 'baf') {
      c.beginPath();
      c.ellipse(50, 60, 7.4, 8.4, 0, 0, TAU);
      c.fillStyle = ink;
      c.fill();
      oval(c, 50, 64, 4.4, 3.2, '#ff9fb4');
    } else {
      c.strokeStyle = ink;
      c.lineWidth = 2;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(44.5, 55);
      c.quadraticCurveTo(50, 60.5, 55.5, 55);
      c.stroke();
    }
  }
}

// ── Seeds ───────────────────────────────────────────────────────────────────

function sunflowerSeed(c, u) {
  c.beginPath();
  c.moveTo(0, -14 * u);
  c.bezierCurveTo(-16 * u, -6 * u, -12 * u, 12 * u, 0, 13 * u);
  c.bezierCurveTo(13 * u, 12 * u, 15 * u, -4 * u, 0, -14 * u);
  c.fillStyle = light(c, -9 * u, -11 * u, 10 * u, 12 * u, ['#925c38', '#633a28', '#492c25', '#372321']);
  c.fill();
  c.beginPath();
  c.moveTo(0, -10 * u);
  c.quadraticCurveTo(-6 * u, 0, -2 * u, 9 * u);
  c.strokeStyle = '#fadd95';
  c.lineWidth = 2 * u;
  c.stroke();
}

function seedPlate(c, n, u) {
  // Jedlík's supper on a pewter plate.
  contactShadow(c, 0, 6 * u, 24 * u, 5 * u);
  oval(c, 0, 2 * u, 27 * u, 13 * u, light(c, -26 * u, -10 * u, 24 * u, 14 * u, ['#fbf6ee', '#d5d0da', '#a29fb8', '#7a7896']));
  oval(c, 0, 1.4 * u, 20 * u, 8.6 * u, light(c, -20 * u, -8 * u, 20 * u, 10 * u, ['#b3b0c6', '#dcd8e2', '#f6f2ec']));
  for (const [i, [x, y, a]] of [[-7, -1, -.5], [6, 1, .45], [-1, -7, .05]].entries()) {
    if (i >= n) break;
    c.save();
    c.translate(x * u, y * u);
    c.rotate(a);
    sunflowerSeed(c, u * .5);
    c.restore();
  }
}

// ── HUD: one countdown; the stars beside it drain without a second number ────

function castleHud() {
  const level = document.getElementById('hud-level');
  if (!level) return;
  if (!level.querySelector('.castle-level')) {
    const marker = document.createElement('span');
    marker.className = 'castle-level';
    marker.textContent = level.textContent;
    level.replaceChildren(marker);
  }
  if (document.getElementById('castle-hud-style')) return;
  const style = document.createElement('style');
  style.id = 'castle-hud-style';
  const hud = '#hud:has(.castle-level)';
  style.textContent = `
    ${hud} .stat-timer {
      display: inline-grid; grid-template-columns: 1fr auto 1fr; align-items: center;
      column-gap: 3px; row-gap: 1px; padding: 1px 7px; border-radius: 16px;
    }
    ${hud} .stat-timer > .ic-wrap { display: flex; grid-area: 1 / 1; justify-self: end; }
    ${hud} .stat-timer > .ic-wrap .ic { width: 15px; height: 15px; }
    ${hud} .stat-timer > b { grid-area: 1 / 2; font-size: 20px; line-height: 1; }
    ${hud} .timer-stars { grid-area: 1 / 3; justify-self: start; margin: 0 0 0 3px; gap: 0; }
    ${hud} .timer-stars .ic { width: 19px; height: 19px; margin: 0; }
    ${hud} .timer-next { display: none; }
    ${hud} .hud-level { padding-left: 4px; margin-right: 2px; }
    ${hud} .hud-level small { font-size: 10px; letter-spacing: 0; }
    @media (max-width: 430px) {
      ${hud} .hud-stats {
        display: grid; grid-template-columns: auto auto; grid-template-rows: auto auto;
        gap: 2px 6px; align-content: center;
      }
      ${hud} .stat-timer { grid-area: 1 / 2 / 3 / 3; }
      ${hud} .stat-hamsters, ${hud} .stat-coins { grid-column: 1; padding: 1px 5px; line-height: 1; justify-content: center; }
      ${hud} .stat-hamsters .ic { width: 25px; height: 25px; margin: -2px 0; }
      ${hud} .stat-coins .ic { width: 21px; height: 21px; }
    }
    @media (max-width: 360px) {
      ${hud} .hud-buttons .icon-btn { width: 42px; height: 42px; }
      ${hud} .hud-level { min-width: 0; }
      ${hud} .stat-timer { column-gap: 1px; padding: 1px 3px; }
      ${hud} .timer-stars { margin-left: 1px; }
      ${hud} .timer-stars .ic { width: 14px; height: 14px; }
    }
  `;
  document.head.append(style);
}

// Strašpytel in the album: wide eyes, and Mlžík peeping over his shoulder.
export const CASTLE_ALBUM = {
  eyes: 'wide', mouth: 'o',
  extra(c, w, h, pass) {
    if (pass !== 'under') return;
    c.translate(w * .56, h * .04);
    c.scale(w * .0042, w * .0042);
    ghostArt(c, 'giggle');
  },
};

// ── Layout ──────────────────────────────────────────────────────────────────

export function castleLayout(g, hud) {
  const { W, H, u, level } = g;
  const config = level.w5, v = SCENES[config.scene], low = H < 500;
  g.floorY = hud + (low ? 88 : clamp((H - hud) * .25, 112, 220));
  g.hamR = (low ? 31 : 39) * u;
  const r = g.hamR, w = Math.min(W * .44, 178 * u), h = w * .7, depth = H - g.floorY;
  // (on a wide screen the bed stands beside the play floor: things keep to the free part)
  const mirror = !!v.mirror && !low, free = W > H ? W - w - 44 * u : W, m = (fx) => mirror ? W - fx * free : fx * free;
  g.home = { x: mirror ? 24 * u : W - w - 24 * u, y: Math.max(hud + 37 * u, g.floorY - h + 79 * u), w, h };
  const side = r * 1.22 + 30 * u;
  g.area = { minX: side, maxX: W - side, minY: Math.max(g.floorY + r * .8, hud + 68 * u + r * 1.69 + 3 * u), maxY: H - r * 1.55 };
  g.structures = [];
  const at = ([fx, fy]) => [m(fx), g.floorY + (fy > 2 ? fy * u : depth * fy)];
  const place = (name) => v[(low ? 'low' : W > H ? 'wide' : '') + name[0].toUpperCase() + name.slice(1)] || (low ? null : v[name]);
  if (level.structures.includes('house')) {
    const bW = 116 * u, bH = 76 * u, [px, py] = at(place('chest'));
    g.structures.push({ type: 'house', chest: true, px, py, w: bW, h: bH, doorX: px, doorY: py - bH * .36,
      sortY: py, wob: 0, open: 0, bbox: { x: px - bW / 2, y: py - bH, w: bW, h: bH } });
  }
  if (config.portraits) {
    const pair = place('portraits').map(([kind, fx, fy], i) => {
      const [px, py] = at([fx, fy]), pw = 84 * u, ph = 118 * u;
      return { type: 'house', portrait: true, kind, who: i, px, py, w: pw, h: ph, doorX: px, doorY: py - ph * .4,
        sortY: py, wob: 0, tapped: 0, warn: 0, bbox: { x: px - pw / 2, y: py - ph, w: pw, h: ph } };
    });
    pair[0].twin = pair[1];
    pair[1].twin = pair[0];
    g.structures.push(...pair);
  }
  if (config.ghost) {
    const [px, py] = at(place('ghost')), gw = 58 * u, gh = 78 * u;
    g.structures.push({ type: 'ghost', px, py, w: gw, h: gh, sortY: py, wob: 0, bbox: { x: px - gw / 2, y: py - gh, w: gw, h: gh } });
  }
  if (config.clock) {
    const s = clamp((g.floorY - hud) / 169, .14, 1.5);
    const [fx, dy] = place('armour'), px = m(fx), py = g.floorY + dy * s, aw = 60 * s, ah = 96 * s;
    g.structures.push({ type: 'armour', px, py, w: aw, h: ah, scale: s * .92, sortY: py, wob: 0, bbox: { x: px - aw / 2, y: py - ah, w: aw, h: ah } });
  }
}

export function createCastle(g, hud) {
  return g.level.w5 ? new Castle(g, hud) : null;
}

// (states in which a hamster stands on the floor and can be told to stand still)
const STANDING = new Set(['wander', 'run', 'sniff', 'sleep', 'pant', 'dizzy', 'eat', 'conjure', 'dig', 'tumble']);
const GROUNDED = new Set(['wander', 'run', 'sniff', 'eat', 'sleep', 'pant', 'sneeze', 'free', 'dizzy', 'idle']);
let groundShadowMask;

function groundShadow(c, x, y, rx, ry, lift) {
  groundShadowMask ??= layer(128, 128, 1, ctx => bloom(ctx, 64, 64, 64, 64,
    [[0, 'rgba(58,34,58,.44)'], [.5, 'rgba(62,38,60,.3)'], [1, 'rgba(70,44,66,0)']]));
  const k = clamp(1 - lift * .35, .45, 1);
  stamp(c, groundShadowMask, x - rx * k, y - ry * k, 2 * rx * k, 2 * ry * k);
}

// ── Fur in the painted light of the castle ──────────────────────────────────
// The hamsters are the same sprites as everywhere else, but here each sprite gets
// the treatment the furniture has: candlelight from above, plum shade below, a
// slightly softened coat and a thin painted contour. A sprite is treated once and
// kept beside the original. The work is rationed: a little each frame, the walking
// and running frames ahead of time while everybody still stands about, and a
// sprite that turns up untreated is drawn plain for that one frame.

const paintedSprites = new Map(), pendingSprites = new Set();
const { drawImage } = globalThis.CanvasRenderingContext2D?.prototype || {};
const FUR_SOFT = .45, FUR_LINE = .72, FUR_EDGE = .88, PAINT_KEEP = 8e6, FAR_SMALLER = .16;
let plainMasks, scratch, paintedPixels = 0, paintSpent = 0;

function paintedFur(img, px, limit = Infinity) {
  const done = paintedSprites.get(img);
  if (done) return done;
  if (paintSpent >= limit) { pendingSprites.add(img); return null; }
  const t0 = performance.now();
  const w = img.width, h = img.height, o = FUR_EDGE * px, pad = Math.ceil(o) + 1, W = w + 2 * pad, H = h + 2 * pad;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  // The contour first: the silhouette six times round, turned plum.
  for (let i = 0; i < 6; i++) c.drawImage(img, pad + Math.cos(i * TAU / 6) * o, pad + Math.sin(i * TAU / 6) * o);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = '#5a3450';
  c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'destination-in';
  c.fillStyle = `rgba(0,0,0,${FUR_LINE})`;
  c.fillRect(0, 0, W, H);
  // The coat over it, a little softer (its own half-size copy laid back over it) ...
  c.globalCompositeOperation = 'source-over';
  c.drawImage(img, pad, pad);
  const sw = Math.ceil(w / 2), sh = Math.ceil(h / 2);
  if (!scratch || scratch.width < sw || scratch.height < sh) {
    scratch = document.createElement('canvas');
    scratch.width = sw + 32;
    scratch.height = sh + 32;
  }
  const sc = scratch.getContext('2d');
  sc.clearRect(0, 0, sw, sh);
  sc.drawImage(img, 0, 0, sw, sh);
  c.globalCompositeOperation = 'source-atop';
  c.globalAlpha = FUR_SOFT;
  c.drawImage(scratch, 0, 0, sw, sh, pad, pad, w, h);
  c.globalAlpha = 1;
  // ... and lit like the room (the contour takes the light too).
  c.fillStyle = light(c, 0, 0, 0, H, ['rgba(255,226,166,.34)', 'rgba(255,214,150,.14)', 'rgba(150,110,140,.12)', 'rgba(88,50,116,.36)']);
  c.fillRect(0, 0, W, H);
  // (the oldest go when there are too many: they are made again if they come back)
  paintedPixels += W * H;
  for (const [old, art] of paintedSprites) {
    if (paintedPixels <= PAINT_KEEP) break;
    paintedSprites.delete(old);
    paintedPixels -= art.canvas.width * art.canvas.height;
  }
  const art = { canvas, pad };
  paintedSprites.set(img, art);
  pendingSprites.delete(img);
  paintSpent += performance.now() - t0;
  return art;
}

function paintFur(c, px, draw, limit) {
  if (!plainMasks) {
    // (the two shadow stamps of material.js pass through here too: they stay as they are;
    // a turned transform makes softStamp hand over the masks themselves)
    plainMasks = new Set();
    contactShadow({ drawImage: (img) => plainMasks.add(img), getTransform: () => ({ a: 1, b: 1, c: 0, d: 1, e: 0, f: 0 }),
      save() {}, restore() {}, globalAlpha: 1 }, 0, 0, 1, 1);
  }
  c.drawImage = (img, ...a) => {
    // (an eye bead is a small picture too, painted over the fur: it stays as it is)
    const art = a.length === 4 && !plainMasks.has(img) && img instanceof HTMLCanvasElement && !isEyeArt(img) && paintedFur(img, px, limit);
    if (!art) { drawImage.call(c, img, ...a); return; }
    const { canvas, pad } = art, kx = a[2] / img.width, ky = a[3] / img.height;
    drawImage.call(c, canvas, a[0] - pad * kx, a[1] - pad * ky, a[2] + 2 * pad * kx, a[3] + 2 * pad * ky);
  };
  try {
    draw();
  } finally {
    delete c.drawImage;
  }
}

// The sprites everybody will need first, in the order they will be needed.
function* furAhead(variants, R) {
  const list = [['side', 'idle'], ['front', 'sit'], ['side', 'walk'], ['side', 'run'], ['side', 'freeze'], ['side', 'sniff']];
  for (const [view, pose] of list) {
    const n = (view === 'side' ? SIDE_POSES : FRONT_POSES)[pose].n;
    for (let f = 0; f < n; f++) for (const v of variants) yield [view, v, pose, (f + .5) / n, view === 'side' ? R : R * .86];
  }
}

// The king's crown in the painted look of this world (the shared hat drawer
// paints it; its flat yellow fill is swapped for a gradient and round beads).
const CROWN_STOPS = ['#ffd84a', '#e9a62c', '#b06c1c'], CROWN_K = 1.42;
const GEMS = { '#f2679b': '#d17a63', '#7cc4f0': '#fbe9b8' };

function crownPath(c, r) {
  c.beginPath();
  c.moveTo(-.31 * r, .04 * r);
  c.lineTo(-.34 * r, -.2 * r);
  c.quadraticCurveTo(-.43 * r, -.33 * r, -.34 * r, -.39 * r);
  c.quadraticCurveTo(-.24 * r, -.43 * r, -.24 * r, -.29 * r);
  c.quadraticCurveTo(-.17 * r, -.19 * r, -.1 * r, -.3 * r);
  c.quadraticCurveTo(-.11 * r, -.5 * r, 0, -.51 * r);
  c.quadraticCurveTo(.11 * r, -.5 * r, .1 * r, -.3 * r);
  c.quadraticCurveTo(.17 * r, -.19 * r, .24 * r, -.29 * r);
  c.quadraticCurveTo(.24 * r, -.43 * r, .34 * r, -.39 * r);
  c.quadraticCurveTo(.43 * r, -.33 * r, .34 * r, -.2 * r);
  c.lineTo(.31 * r, .04 * r);
  c.closePath();
}

function softCrown(c, g, draw) {
  let move = null, crown = false;
  const { moveTo, fill, stroke } = CanvasRenderingContext2D.prototype;
  c.moveTo = (x, y) => { move = [x, y]; moveTo.call(c, x, y); };
  c.fill = (...a) => {
    const style = c.fillStyle;
    if (style === '#ffc83d' && move && move[0] < 0) {
      const r = -move[0] / .31;
      crown = true;
      // (a big crown pressed well down on the head; the hat drawer restores the canvas after it)
      c.translate(0, .13 * r);
      c.scale(CROWN_K, CROWN_K);
      crownPath(c, r);
      c.fillStyle = light(c, 0, -.5 * r, 0, .04 * r, CROWN_STOPS);
      fill.call(c);
      oval(c, -.08 * r, -.42 * r, .035 * r, .03 * r, '#fff4c8b0');
      crownPath(c, r);
      return;
    }
    if (crown && GEMS[style]) c.fillStyle = GEMS[style];
    fill.apply(c, a);
  };
  c.stroke = (...a) => {
    if (crown && c.strokeStyle === '#d48a0c') {
      const m = c.getTransform();
      c.strokeStyle = '#7a4a0a';
      c.lineWidth = 1.2 * g.u * (g.dpr || 1) / Math.hypot(m.a, m.b);
    }
    stroke.apply(c, a);
  };
  try {
    draw();
  } finally {
    delete c.moveTo;
    delete c.fill;
    delete c.stroke;
  }
}

function overlaps(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

// Strašpytel keeps close behind somebody braver (see Castle.shy).
PERSONALITIES.straspytel = (h, dt) => !!h.g.w4?.shy && h.g.w4.shy(h, dt);

const CLOCK_K = .8;
const PASSAGE_TIME = 3.0, PASSAGE_WARN = 1.3, GHOST_WARN = 1.3, CLOCK_TELL = 1.15, STROKES = 12;

class Castle {
  constructor(g, hud) {
    this.g = g;
    this.hud = hud;
    this.lastLine = '';
    this.passages = 0;
    this.warnings = 0;
    this.bafs = 0;
    this.scattered = 0;
    this.frozen = 0;
    this.hides = 0;
    this.dissolved = 0;
    this.relayout(hud, g.deferArt);
  }

  relayout(hud, defer = false) {
    this.hud = hud;
    const g = this.g, { W, H, floorY, home, u, level } = g;
    const config = level.w5, scene = config.scene, v = SCENES[scene], low = H < 500;
    const mirror = !!v.mirror && !low;
    this.homeBounds = { x: home.x - 6, y: home.y - 5, w: home.w + 12, h: home.h * 1.3 + 5 };
    this.chest = g.structures.find(s => s.chest) || null;
    this.portraits = g.structures.filter(s => s.portrait);
    const spot = g.structures.find(s => s.type === 'ghost');
    this.ghost = spot ? { ...(this.ghost || { phase: 'idle', since: g.time, next: g.time + 2.9 }), x: spot.px, y: spot.py - spot.h * .52, spot, box: spot.bbox } : null;
    const stand = g.structures.find(s => s.type === 'armour');
    this.armour = stand || null;
    if (config.clock) {
      const wall = clamp((floorY - hud) / 169, .14, 1.5), s = wall * CLOCK_K, x = W * (mirror ? 1 - v.clock : v.clock);
      this.clock = { ...(this.clock || { phase: 'tick', since: g.time, next: g.time + 2.5, strokes: 0, tells: 0, dances: 0 }),
        x, y: floorY + 14 * wall - 108 * s, r: 36 * s, s, px: x, py: floorY + 14 * wall };
    } else this.clock = null;
    for (const h of g.hamsters || []) h.passage = null;
    this.ahead = null;
    this.blocks = [this.homeBounds, ...this.keepOut()];
    this.probe = null;
    if (g.sim) return;
    castleHud();
    this.notices = new Map();
    if (this.chest) {
      const s = this.chest;
      s.visual = { x: s.bbox.x, y: s.bbox.y - CHEST_TOP * u, w: s.w, h: s.h + CHEST_TOP * u };
    }
    this.artSteps = this.buildArt(!!defer, mirror);
    if (!defer) {
      for (const step of this.artSteps) { /* finish a synchronous relayout */ }
      this.artSteps = null;
    }
  }

  // The pictures of the room and its things, one at a time (a level start paints them between
  // frames: see Game._loop); `stepped` rasterizes the room after each of its steps.
  *buildArt(stepped, mirror) {
    const g = this.g, { W, H, floorY, home, u, dpr, level } = g, scene = level.w5.scene;
    const background = layer(W, H, dpr, () => {}), c = background.getContext('2d');
    yield* sceneSteps(c, W, H, this.hud, floorY, u, scene, mirror, stepped);
    // Long soft shadows fall away from the candles, down and to the right.
    const cast = (x, y, rx, ry) => bloom(c, x + rx * .3, y + ry * .5, rx * 1.25, ry, [[0, 'rgba(74,44,84,.34)'], [.6, 'rgba(74,44,84,.2)'], [1, 'rgba(74,44,84,0)']]);
    cast(home.x + home.w * .5, home.y + home.h * 1.27, home.w * .56, 20 * u);
    for (const s of g.structures) if (s.type === 'house') cast(s.px, s.py, s.w * .5, 13 * u);
    contactShadow(c, home.x + home.w * .5, home.y + home.h * 1.27, home.w * .52, home.h * .075);
    for (const s of g.structures) {
      if (s.chest) contactShadow(c, s.px, s.py - 2 * u, s.w * .48, s.h * .09);
      else if (s.portrait) contactShadow(c, s.px, s.py - 1 * u, s.w * .46, 5 * u);
      else if (s.type === 'armour') contactShadow(c, s.px, s.py + 3 * s.scale, 30 * s.scale, 6 * s.scale);
    }
    this.background = background;
    yield;
    this.bedBack = layer(home.w + 2 * BED_SIDE * u, home.h * BED_H + BED_TOP * u, dpr, c => {
      c.translate(BED_SIDE * u, BED_TOP * u);
      bedBack(c, home.w, home.h);
    });
    yield;
    this.bedFront = layer(home.w + 2 * BED_SIDE * u, home.h * BED_H + BED_TOP * u, dpr, c => {
      c.translate(BED_SIDE * u, BED_TOP * u);
      bedFront(c, home.w, home.h, u);
    });
    yield;
    const label = homeLabelBox(g.ctx, home, u);
    this.label = { ...label, art: layer(label.w, label.h, dpr, c => homePlaque(c, label)) };
    this.seedPlates = [1, 2, 3].map(n => layer(64 * u, 44 * u, dpr, c => {
      c.translate(32 * u, 22 * u);
      seedPlate(c, n, u);
    }));
    this.seedArt = layer(56 * u, 56 * u, dpr, c => {
      c.translate(28 * u, 28 * u);
      // A seed to collect is a gold coin with a seed on it, like the one in the top bar:
      // gold says "take me" on any floor, the dark seed keeps it sharp.
      bloom(c, 0, 0, 27 * u, 27 * u, [[0, '#fff4b8c0'], [.6, '#ffdc8070'], [1, '#ffd06800']]);
      oval(c, 0, 1.2 * u, 17 * u, 17 * u, '#a8660e');
      oval(c, 0, 0, 17 * u, 17 * u, light(c, -12 * u, -14 * u, 12 * u, 15 * u, ['#fff0a0', '#ffcf3a', '#f2a40c']));
      c.beginPath();
      c.arc(0, 0, 14.2 * u, 0, TAU);
      c.strokeStyle = '#c8820e90';
      c.lineWidth = 1.2 * u;
      c.stroke();
      c.beginPath();
      c.arc(0, 0, 15.6 * u, Math.PI * 1.08, Math.PI * 1.55);
      c.strokeStyle = '#fffbe0e0';
      c.lineCap = 'round';
      c.lineWidth = 1.6 * u;
      c.stroke();
      c.rotate(.28);
      sunflowerSeed(c, u * .9);
      c.rotate(-.28);
      twinkle(c, 13 * u, -13 * u, 5 * u);
    });
    yield;
    if (this.chest) {
      const s = this.chest;
      for (const [name, draw] of [['back', chestBack], ['front', chestFront], ['lid', chestLid]]) {
        s[name] = layer(s.visual.w, s.visual.h, dpr, c => {
          c.translate(0, CHEST_TOP * u);
          c.scale(u, u);
          draw(c);
        });
        yield;
      }
    }
    for (const s of this.portraits) {
      // (the sitter's fur is made first, in steps: the portrait then only lays it in the frame)
      const sitter = VARIANTS.find(v => v.id === sitterOf(s.who));
      yield* spriteSteps('front', sitter, 'sit', 0, { cheeks: 0, mouth: 0, tongue: false, arcs: undefined }, PORTRAIT_R * u * dpr);
      s.art = layer(FRAME_W * u, FRAME_H * u, dpr, c => { c.scale(u, u); portrait(c, s.who, dpr); });
      yield;
      s.stand = layer(84 * u, 122 * u, dpr, c => { c.translate(42 * u, 120 * u); c.scale(u, u); easel(c); });
      yield;
    }
    if (this.ghost) {
      const art = {};
      for (const pose of ['calm', 'giggle', 'baf']) {
        art[pose] = layer(100 * u, 108 * u, dpr, c => { c.scale(u, u); ghostArt(c, pose); });
        yield;
      }
      this.ghostArt = art;
    }
    if (this.armour) {
      const k = this.armour.scale, size = [90 * k, 160 * k], art = {};
      for (const [name, parts] of [['base', ['plinth', 'legR']], ['leg', ['legL']], ['upper', ['upper', 'head']]]) {
        art[name] = layer(size[0], size[1], dpr, c => { c.translate(size[0] / 2, 148 * k); c.scale(k, k); armour(c, parts); });
        yield;
      }
      this.armourArt = art;
    }
    // The sprites the first frames show, with their castle look: the game makes the same
    // sprites next (Game._openingSprites finds them made), the look would come a frame late.
    const R = g.hamR * dpr;
    for (const v of new Set((g.hamsters || []).map(h => h.variant))) {
      for (const [view, pose, r] of [['side', 'idle', R], ['front', 'sit', R * .86]]) {
        const sprite = yield* spriteSteps(view, v, pose, 0, {}, r);
        if (sprite) paintedFur(sprite.c, dpr);
        yield;
      }
    }
  }

  start() {
    const g = this.g, { W, H, area, hamR, hamsters } = g;
    const scene = g.level.w5.scene, depth = H - area.minY;
    this.coats();
    let lead;
    if (scene === 0) for (const [i, h] of hamsters.slice(0, 2).entries()) {
      const p = this.fit(W * (i ? .32 : .70), area.minY + depth * (i ? .70 : .46), hamR);
      Object.assign(h, p);
      // A gentle start: both look about for a while before they wander off.
      // (the near one stands side on, the far one sits up: the bigger shape is in front)
      h._idle(i ? 4.8 : 4.4, i ? 'sniff' : 'wash');
      lead ??= h;
      if (i) this.witness = h;
    }
    if (this.portraits.length) {
      // Somebody goes straight for the secret passage, so the trick shows at once.
      const s = this.portraits[0], h = hamsters.find(o => o.type !== 'kral' && o.type !== 'straspytel' && o.type !== 'spac');
      if (h) {
        Object.assign(h, this.fit(s.doorX + (s.px < W / 2 ? 1 : -1) * hamR * 1.3, s.py + hamR * 2.2, hamR));
        h.facingRight = s.px > h.x;
        h._idle(1.5, 'sniff');
        this.guide = { h, s, at: g.time + 1.5 };
        lead = h;
      }
    }
    if (this.ghost) {
      const b = this.ghost, near = hamsters.find(o => o !== lead && o.type !== 'straspytel' && o.type !== 'kral' && o !== hamsters.at(-1));
      if (near) {
        Object.assign(near, this.fit(b.x + (b.x < W / 2 ? 1 : -1) * hamR * 2.6, b.y + hamR * 2.4, hamR));
        near.facingRight = b.x > near.x;
        near._idle(4.7, 'sniff');
        lead ??= near;
        this.witness = near;
      }
    }
    const last = hamsters.at(-1);
    if (last && this.chest && last !== lead) {
      const s = this.chest;
      // (where the hint is about the chest, the lid waits until the hint has been up long enough to read)
      const wait = g.level.w5.hintTill === 'lid' && g.banner ? 6.2 : 3.3;
      Object.assign(last, { state: 'hiding', inHouse: s, x: s.doorX, y: s.doorY, stateTimer: wait + 5.2, bushPeekAt: g.time + wait });
    }
    this.spreadStarts(lead);
    // Plates of seeds lie in the open, not under somebody's paws.
    for (const f of g.foods) {
      const near = (p) => Math.min(...hamsters.filter(h => h.isVisible()).map(h => Math.hypot(h.x - p.x, h.y - p.y)));
      for (let i = 0; i < 16 && near(f) < hamR * 2.4; i++) Object.assign(f, g._freeSpot(40 * g.u));
    }
    if (!g.sim) for (const h of hamsters) {
      const draw = h.draw;
      h.draw = (c, outfit, scale = 1) => {
        const r = h.radius * scale, shy = h.type === 'straspytel' && h.state === 'sniff' && scale === 1;
        // (the floor runs away from us: whoever stands further back is drawn a little smaller)
        const far = scale === 1 ? this.farScale(h.y) : 1;
        if (far < 1) {
          const fy = h.y + r * .68;
          c.save();
          c.translate(h.x, fy);
          c.scale(far, far);
          c.translate(-h.x, -fy);
        }
        // (its shadow falls the way the furniture's does: down and to the right)
        if (GROUNDED.has(h.state)) groundShadow(c, h.x + r * .2, h.y + r * .73, r * 1.0, r * .23, 0);
        if (h.type === 'kral' && scale === 1 && GROUNDED.has(h.state)) {
          // His Majesty walks in a ring of gold: nobody has to look for him.
          const k = .5 + .5 * Math.sin(g.time * 3.2);
          bloom(c, h.x, h.y + r * .7, r * (1.5 + .06 * k), r * (.44 + .02 * k), [[0, '#ffc83040'], [.52, '#ffc83058'], [.74, `rgba(255,186,20,${(.85 + .15 * k).toFixed(3)})`], [.88, '#fff6b0f0'], [.94, '#d8900c90'], [1, '#d8900c00']]);
        }
        if (shy) {
          // He trembles: quick, small, and harder right after a fright.
          const k = (g.time - (h.scaredAt ?? -9) < 2 ? 2.1 : 1.1) * g.u;
          c.save();
          c.translate(Math.sin(g.time * 47 + h.id) * k, 0);
        }
        this.painted(c, () => {
          if (h.type === 'kral') softCrown(c, g, () => draw.call(h, c, outfit, scale));
          else draw.call(h, c, outfit, scale);
        });
        if (shy) {
          c.restore();
          this.shiver(c, h);
        }
        if (far < 1) c.restore();
      };
    }
  }

  // How much smaller a hamster is drawn at this depth of the floor (1 at the near edge).
  farScale(y) {
    const a = this.g.area, span = a.maxY - a.minY;
    if (span <= 0) return 1;
    return 1 - Math.min(FAR_SMALLER, FAR_SMALLER * span / (480 * this.g.u)) * clamp((a.maxY - y) / span, 0, 1);
  }

  // Nobody is taken for somebody else: Strašpytel is the only pale one (white with
  // fright), the king the only golden one, the rest share the other coats in turn.
  coats() {
    const hs = this.g.hamsters, coat = (id) => VARIANTS.find(v => v.id === id);
    const special = { straspytel: 'pearl', kral: 'mandarin' };
    const rest = VARIANTS.filter(v => v.id !== 'pearl' && (v.id !== 'mandarin' || !hs.some(h => h.type === 'kral')));
    const grey = hs.find(h => h.name === GREY_NAME);
    let n = 0;
    for (const h of hs) h.variant = special[h.type] ? coat(special[h.type]) : rest[n++ % rest.length];
    // (the grey one is still the one called Semínko)
    const now = hs.find(h => h.variant.id === GREY_VARIANT);
    if (grey && now && grey.variant.id !== GREY_VARIANT) [grey.name, now.name] = [now.name, grey.name];
  }

  // Whatever fur `draw` puts on the canvas comes out in the painted look.
  painted(c, draw) {
    paintFur(c, this.g.dpr || 1, draw, 3);
  }

  // A little of the fur painting each frame: first whatever was drawn plain a moment
  // ago, then the frames that will be wanted soon (more of it while the level opens
  // and nobody runs yet).
  paintAhead() {
    const g = this.g, px = g.dpr || 1, budget = g.levelTime < 3 ? 3 : 1.2;
    paintSpent = 0;
    for (const img of pendingSprites) {
      if (paintSpent >= budget) return;
      paintedFur(img, px);
    }
    this.ahead ??= { todo: [...furAhead([...new Set(g.hamsters.map(h => h.variant))], g.hamR * px)].map(item => ({ item, tries: 0 })), seen: new Set() };
    const { todo, seen } = this.ahead;
    for (let i = 0; todo.length && i < 12 && paintSpent < budget; i++) {
      const job = todo.shift(), [view, v, pose, k, R] = job.item;
      const s = getSprite(view, v, pose, k, { cheeks: 0, mouth: 0 }, R);
      // (not rendered yet: the game hands out a stand-in we have met already; ask again later)
      if (!s || seen.has(s)) { if (++job.tries < 4) todo.push(job); continue; }
      seen.add(s);
      paintedFur(s.c, px);
    }
  }

  shiver(c, h) {
    const r = h.radius, t = this.g.time, u = this.g.u;
    c.save();
    c.lineCap = 'round';
    c.lineWidth = 1.6 * u;
    for (const d of [-1, 1]) for (let i = 0; i < 2; i++) {
      const a = .35 + .3 * Math.sin(t * 9 + i * 2 + d), x = h.x + d * r * (1.1 + i * .14), y = h.y - r * (.5 - i * .55);
      c.strokeStyle = `rgba(104,92,150,${a.toFixed(3)})`;
      c.beginPath();
      c.moveTo(x, y - r * .14);
      c.quadraticCurveTo(x + d * r * .1, y, x, y + r * .14);
      c.stroke();
    }
    c.restore();
  }

  spreadStarts(lead) {
    // Everybody starts well apart, all over the floor (the near third too), and looks
    // about for a moment: the first picture of a level is calm and easy to read.
    const g = this.g, { hamsters, area, hamR: r } = g;
    const fixed = (h) => h === lead || h === this.witness || h === this.guide?.h;
    const free = hamsters.filter(h => h.free && !fixed(h));
    const taken = hamsters.filter(h => !free.includes(h) && h.state !== 'hiding').map(h => ({ x: h.x, y: h.y }));
    for (const s of g.structures) taken.push({ x: s.px, y: s.py - s.h / 2 });
    taken.push({ x: g.home.x + g.home.w / 2, y: g.home.y + g.home.h });
    const spots = [];
    for (let j = 0; j <= 14; j++) for (let i = 0; i <= 10; i++) {
      const x = area.minX + (area.maxX - area.minX) * i / 10, y = area.minY + (area.maxY - area.minY) * j / 14, p = this.fit(x, y, r);
      // (not on the very edge of the floor: the opening picture keeps a margin all round)
      if (p.x === x && p.y === y && y <= area.maxY - r * .75 && y >= area.minY + r * .6 && x >= area.minX + r * .3 && x <= area.maxX - r * .3) spots.push(p);
    }
    const gap = (p) => Math.min(...taken.map(q => Math.hypot(q.x - p.x, (q.y - p.y) * 1.2)));
    const acts = ['sniff', 'wash', 'stand', 'sniff', 'nibble', 'scratch'];
    // (the king first: he gets the most open place)
    free.sort((a, b) => (b.type === 'kral') - (a.type === 'kral'));
    for (const [i, h] of free.entries()) {
      if (!spots.length) break;
      // (the king stands in the open middle of the floor, the others as far apart as they can)
      const mid = { x: g.W / 2, y: area.minY + (area.maxY - area.minY) * .6 }, far = spots.filter(q => gap(q) > r * 3.6), open = far.length ? far : spots.filter(q => gap(q) > r * 2.6);
      const p = h.type === 'kral' && open.length ? open.reduce((a, b) => Math.hypot(a.x - mid.x, a.y - mid.y) <= Math.hypot(b.x - mid.x, b.y - mid.y) ? a : b)
        : spots.reduce((a, b) => gap(a) >= gap(b) ? a : b);
      Object.assign(h, { x: p.x, y: p.y, vx: 0, vy: 0 });
      taken.push(p);
      if (h.type === 'straspytel') h.shyCd = 5.5;
      // (nobody turns round in the first moments: the opening picture stays calm)
      h._idle(4.5 + i * .45, acts[(i + h.id) % acts.length]);
    }
    // Whoever sits up facing us is a smaller shape than one standing side on: those
    // poses go to the back of the room, so nobody in front looks smaller than one behind.
    const side = (act) => ['wash', 'stand', 'nibble'].includes(act) ? 0 : 1;
    const poses = free.map(h => [h.stateTimer, h.act]).sort((p, q) => side(p[1]) - side(q[1]));
    for (const [i, h] of [...free].sort((p, q) => p.y - q.y).entries()) h._idle(...poses[i]);
  }

  seedSpot() {
    const g = this.g, u = g.u, margin = 34 * u;
    let best, far = -Infinity, second, dim, dimmest = -1, last;
    const apart = (p, d) => ![...g.coins, ...g.foods].some(c => Math.hypot(c.x - p.x, c.y - p.y) < d * u);
    // (out of the glow of the ghost and of a warning picture, and not behind the open lid of the chest)
    const lit = (p) => g.structures.some(s => { const d = (s.type === 'ghost' ? 84 : s.portrait ? 60 : s.chest ? 30 : 0) * u, q = s.visual || s.bbox; return d && p.x > q.x - d && p.x < q.x + q.w + d && p.y > q.y - d && p.y < q.y + q.h + d; });
    for (let i = 0; i < 40; i++) {
      const p = last = g._freeSpot(margin);
      // Only where the floor is pale enough to show a seed; never on another seed or a plate.
      // (never in the glow of the ghost or a picture, nor behind the lid: not even as a last resort)
      if (!apart(p, 40) || lit(p)) continue;
      const tone = this.pale(p, true);
      // (if nothing better turns up: the palest of the rest)
      if (tone < 1) { if (tone > dimmest) { dim = p; dimmest = tone; } continue; }
      if (!apart(p, 70)) { second ??= p; continue; }
      // (clear of the hamsters and of where they are heading)
      const gap = Math.min(...g.hamsters.filter(h => h.isVisible()).map(h => Math.min(Math.hypot(p.x - h.x, p.y - h.y + h.lift), h.free ? Math.hypot(p.x - h.targetX, p.y - h.targetY) : Infinity)));
      if (gap > far) { best = p; far = gap; }
      if (gap > g.hamR * 2.5 || i > 24 && best) break;
    }
    return best || second || dim || [0, 0, 0, 0, 0, 0, 0, 0].map(() => g._freeSpot(margin)).find(p => !lit(p)) || last;
  }

  // Is the floor here light enough for the dark seed on the coin to read against it?
  // (the carpets have deep borders and the corners lie in the evening shade)
  pale(p, graded = false) {
    const g = this.g;
    if (g.sim) return true;
    // (the evening shade along the near edge is too deep for a dark seed)
    if (p.y > g.H - 74 * g.u) return graded ? 0 : false;
    this.probe ??= this.background.getContext('2d', { willReadFrequently: true });
    const span = Math.round(30 * g.u * g.dpr), step = Math.max(1, Math.round(span / 12));
    const d = this.probe.getImageData(Math.round(p.x * g.dpr - span / 2), Math.round(p.y * g.dpr - span / 2), span, span).data;
    // (pale on the whole, with no more than a joint or a thread of something dark in it)
    let sum = 0, dark = 0, count = 0;
    for (let y = 0; y < span; y += step) for (let x = 0; x < span; x += step) {
      const i = (y * span + x) * 4;
      const lum = [.2126, .7152, .0722].reduce((a, w, j) => { const c = d[i + j] / 255; return a + w * (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); }, 0);
      sum += lum;
      count++;
      if (lum < .2) dark++;
      // (and nothing dark right under the seed itself)
      if (lum < .22 && Math.abs(x - span / 2) < span * .3 && Math.abs(y - span / 2) < span * .3) return graded ? lum * .5 : false;
    }
    const ok = sum / count >= .3 && dark <= count * .12;
    return graded ? (ok ? 1 : Math.min(.99, sum / count)) : ok;
  }

  update(dt, frozen) {
    const g = this.g;
    for (const h of g.hamsters) {
      if (h.state !== 'hiding') { h.bushPeekAt = null; h.passage = null; continue; }
      if (!h.bushPeekAt) continue;
      if (h.bushPeekAt - g.time <= 0) { h.bushPeekAt = null; h.tapHouse(); }
    }
    if (this.chest) {
      // The lid lifts first: before a knock is answered and before somebody climbs out.
      const s = this.chest, inside = g.hamsters.filter(h => h.state === 'hiding' && h.inHouse === s);
      const up = inside.some(h => h.peekTimer > 0 || h.bushPeekAt && h.bushPeekAt - g.time < .4 || h.stateTimer < .45);
      if (up && s.open < .02) g.sfx('lid');
      s.open = clamp(s.open + (up ? dt * 5 : -dt * 4), 0, 1);
      this.lidSeen = Math.max(this.lidSeen || 0, s.open);
    }
    if (this.portraits.length) this.updatePassage(dt, frozen);
    if (frozen) return;
    if (this.ghost) this.updateGhost();
    if (this.clock) this.updateClock();
  }

  // ── The secret passage ──

  enterPortrait(h, s) {
    const g = this.g;
    Object.assign(h, { state: 'hiding', inHouse: s, burst: false, lift: 0, vx: 0, vy: 0, peekTimer: 0, x: s.doorX, y: s.doorY, passage: null, held: null });
    s.tapped = .4;
    g.sfx('swoop');
  }

  updatePassage(dt, frozen) {
    const g = this.g, r = g.hamR;
    if (this.guide) {
      const { h, s, at } = this.guide;
      if (h.state === 'grabbed' || h.state === 'home' || h.state === 'hiding') this.guide = null;
      else if (g.time >= at && !frozen) { this.enterPortrait(h, s); this.guide = null; }
    }
    for (const s of this.portraits) {
      // A knock (the game marks it by `wob`) hurries whoever is on the way through this pair.
      if (s.wob > (s.lastWob || 0) + 1e-6) { s.tapped = .4; this.hurry(s); this.hurry(s.twin); }
      s.lastWob = s.wob;
      if (s.tapped > 0) s.tapped -= dt;
      s.warn = 0;
    }
    if (frozen) return;
    for (const h of g.hamsters) {
      if (h.free && h.escapedCooldown <= 0 && h.type !== 'kral' && !this.guide && !this.travellers().length) {
        // Whoever stops at the foot of a picture may slip behind it.
        for (const s of this.portraits) {
          if (Math.abs(h.x - s.doorX) < s.w * .5 + r * .5 && h.y > s.py && h.y - s.py < r * 2.4 && Math.random() < dt * .9) {
            this.enterPortrait(h, s);
            break;
          }
        }
      }
      if (h.state !== 'hiding' || !h.inHouse?.portrait) continue;
      if (!h.passage) {
        // Behind the first picture: off to the other one.
        const from = h.inHouse, to = from.twin;
        h.passage = { from, to, warnAt: null };
        Object.assign(h, { inHouse: to, x: to.doorX, y: to.doorY, stateTimer: PASSAGE_TIME, peekTimer: 0 });
      }
      const p = h.passage;
      if (p.warnAt === null && h.stateTimer <= PASSAGE_WARN) { p.warnAt = g.time; this.warnings++; g.sfx('click'); }
      if (p.warnAt !== null) {
        this.clearDoorstep(h, p.to, dt);
        p.to.warn = g.time - p.warnAt + .001;
        // Never out before the picture has given a full second of warning.
        h.stateTimer = Math.max(h.stateTimer, 1.02 - (g.time - p.warnAt));
        if (h.stateTimer <= dt * 1.5) { this.passages++; this.lastPassage = { id: h.id, warned: g.time - p.warnAt, to: p.to.who }; p.to.tapped = .3; }
      }
    }
    // Now and then somebody curious heads for a picture.
    this.lure = (this.lure ?? 5) - dt;
    if (this.lure <= 0) {
      this.lure = 4.5 + Math.random() * 3;
      const pool = g.hamsters.filter(h => h.state === 'wander' && h.type !== 'kral' && h.type !== 'straspytel');
      if (pool.length && !this.travellers().length) {
        const h = pool[(Math.random() * pool.length) | 0], s = this.portraits[(Math.random() * 2) | 0];
        const p = h._fit(s.doorX, s.py + r * 1.8);
        Object.assign(h, { targetX: p.x, targetY: p.y, nextTarget: null, stateTimer: Math.max(h.stateTimer, 3) });
      }
    }
  }

  clearDoorstep(h, s, dt) {
    // Whoever stands under the wobbling picture steps aside, so nobody is kept waiting behind it.
    const g = this.g, r = h.radius, door = h._fit(s.doorX, s.py + r * .5);
    for (const o of g.hamsters) {
      if (o === h || !(o.free || ['sleep', 'eat', 'pant', 'dizzy'].includes(o.state)) || o.held) continue;
      // (and whoever is on the way there turns off into the room, or the two would lean on each other for good)
      if (o.state === 'wander' && Math.hypot(o.targetX - door.x, (o.targetY - door.y) * 1.5) < r * 3.2) {
        const p = o._fit(door.x + (door.x < g.W / 2 ? 1 : -1) * r * 4.5, door.y + r * 3.2);
        Object.assign(o, { targetX: p.x, targetY: p.y, nextTarget: null });
      }
      const dx = o.x - door.x || 1, dy = (o.y - door.y) * 1.5, d = Math.hypot(dx, dy);
      if (d >= r * 2.5) continue;
      const k = 320 * g.u * dt / d, q = o._fit(o.x + dx * k, o.y + dy * k);
      o.x = q.x;
      o.y = q.y;
    }
  }

  travellers() {
    return this.g.hamsters.filter(h => h.state === 'hiding' && h.passage);
  }

  hurry(s) {
    for (const h of this.travellers()) {
      if (h.passage.to !== s && h.passage.from !== s) continue;
      if (h.passage.warnAt === null) h.stateTimer = Math.min(h.stateTimer, PASSAGE_WARN);
    }
  }

  tapBush(h) {
    if (h.inHouse?.portrait) { this.hurry(h.inHouse); return; }
    if (h.peekTimer > 0 || h.bushPeekAt) return;
    h.bushPeekAt = this.g.time + .32;
    h.stateTimer = Math.max(h.stateTimer, 2.7);
  }

  // ── Mlžík ──

  updateGhost() {
    const b = this.ghost, g = this.g, at = g.time - b.since, u = g.u;
    if (b.phase === 'gone') {
      if (at > 5.2) Object.assign(b, { phase: 'idle', since: g.time, next: g.time + 3.2 });
      return;
    }
    if (b.phase === 'baf') {
      if (at > .9) Object.assign(b, { phase: 'idle', since: g.time, next: g.time + 6.4 });
      return;
    }
    if (b.phase === 'idle' && g.time >= b.next) {
      Object.assign(b, { phase: 'warning', since: g.time });
      this.warnings++;
      b.bubble = g.sayAt(b.x, b.y - 44 * u, 'Hihihi!');
      g.sfx('toy');
      return;
    }
    if (b.phase !== 'warning' || at < GHOST_WARN) return;
    Object.assign(b, { phase: 'baf', since: g.time, warned: at });
    this.bafs++;
    if (b.bubble) b.bubble.age = b.bubble.dur;
    b.bubble = g.sayAt(b.x, b.y - 44 * u, 'Baf!');
    g.sfx('boing');
    g.fx.ring(b.x, b.y, u, 'rgba(214,228,255,.9)');
    const reach = Math.max(210 * u, g.W * .3);
    for (const h of g.hamsters) {
      const calm = h.free || ['sleep', 'pant', 'eat', 'dizzy'].includes(h.state);
      if (!calm) continue;
      if (h.type === 'straspytel') {
        // Too scared to run: he stands like a statue, the best moment to catch him.
        h.facingRight = b.x > h.x;
        this.hold(h, 2.1);
        h.scaredAt = g.time;
        h.shyCd = 3.5;
        this.frozen++;
        g.say(h, 'straspytel', true);
        continue;
      }
      const dx = h.x - b.x, dy = h.y - b.y, d = Math.hypot(dx, dy) || 1;
      if (d > reach) continue;
      h.food = null;
      h.launch(h.x + dx / d * 62 * u, h.y + dy / d * 46 * u, { T: .42, H: 42, next: 'run', nextT: .9 });
      this.scattered++;
    }
  }

  pointerDown(x, y) {
    const b = this.ghost, u = this.g.u;
    if (b && b.phase !== 'gone' && Math.hypot(x - b.x, y - b.y) <= Math.max(26, 34 * u)) {
      if (b.bubble) b.bubble.age = b.bubble.dur;
      Object.assign(b, { phase: 'gone', since: this.g.time });
      b.bubble = this.g.sayAt(b.x, b.y - 44 * u, 'Hihi, to lechtá!');
      this.dissolved++;
      this.g.sfx('magic');
      this.g.fx.sparkle(b.x, b.y, 10, u, '#dbe6ff');
      return true;
    }
    return false;
  }

  // ── The clock and the dancing armour ──

  updateClock() {
    const k = this.clock, g = this.g, at = g.time - k.since, u = g.u;
    if (k.phase === 'tick') {
      if (k.strokes < STROKES && g.time >= k.next) { Object.assign(k, { phase: 'tell', since: g.time }); k.tells++; this.warnings++; g.sfx('tick'); }
    } else if (k.phase === 'tell') {
      if (at < CLOCK_TELL) return;
      Object.assign(k, { phase: 'strike', since: g.time, told: at });
      k.strokes++;
      g.sfx('beep');
      // (the clock says it itself, in a bubble at its foot; rings of sound leave the dial)
      g.sayAt(k.x + 8 * u, k.py + 34 * u, k.strokes % 2 ? 'Bim!' : 'Bam!');
      g.fx.shake(1.5 * u, .12);
      let n = 0;
      for (const h of g.hamsters) {
        if (!h.free && !['sleep', 'pant', 'eat'].includes(h.state)) continue;
        this.hold(h, 1.05);
        h.listenAt = g.time;
        if (h.type === 'straspytel') h.scaredAt = g.time;
        n++;
      }
      k.listeners = n;
    } else if (k.phase === 'strike') {
      if (at < 1.0) return;
      Object.assign(k, { phase: 'dance', since: g.time });
      k.dances++;
      g.sfx('bonk');
    } else if (at >= .95) {
      Object.assign(k, { phase: 'tick', since: g.time, next: g.time + 4.1 });
      // The dance shakes a seed out of the armour now and then.
      const a = this.armour;
      if (a && k.dances % 2 === 0 && g.coins.length < 3) {
        const p = this.fit(a.px + (a.px < g.W / 2 ? 1 : -1) * 70 * u, a.py + 60 * u, 34 * u);
        g.coins.push({ id: Math.random(), x: p.x, y: p.y, lifetime: 9 });
      }
    }
  }

  // ── Strašpytel ──

  shy(h, dt) {
    const g = this.g, r = h.radius;
    h.shyCd = (h.shyCd ?? 1) - dt;
    if (h.held) return false;
    const others = g.hamsters.filter(o => o !== h && o.type !== 'straspytel' && o.isVisible() && (o.free || ['sleep', 'eat', 'pant'].includes(o.state)));
    if (!others.length) return false;
    let brave = h.shield && others.includes(h.shield) ? h.shield : null;
    if (!brave || h.shyCd <= 0 && h.state !== 'run') {
      // (not the one he just failed to reach, when there is anybody else)
      const pool = others.length > 1 ? others.filter(o => o !== h.shyAvoid) : others;
      brave = pool.reduce((a, b) => Math.hypot(a.x - h.x, a.y - h.y) < Math.hypot(b.x - h.x, b.y - h.y) ? a : b);
      h.shield = brave;
    }
    // Behind = on the far side from whatever is frightening: the ghost, else the hand.
    // (three body-widths off: hamsters keep that much elbow room anyway)
    const fear = this.ghost && this.ghost.phase !== 'gone' ? this.ghost : g.pointer.active ? g.pointer : { x: g.W / 2, y: g.H };
    const dx = brave.x - fear.x, dy = brave.y - fear.y, d = Math.hypot(dx, dy) || 1;
    // (straight behind, or a little to one side when a prop stands there)
    let p = null;
    for (const turn of [0, .7, -.7, 1.3, -1.3]) {
      const cos = Math.cos(turn), sin = Math.sin(turn), ax = (dx * cos - dy * sin) / d, ay = (dx * sin + dy * cos) / d;
      const want = { x: brave.x + ax * r * 3.0, y: brave.y + ay * r * 2.3 }, q = h._fit(want.x, want.y);
      // (a place that keeps a whole body between them, or the nearest thing to it)
      if (Math.hypot(q.x - want.x, q.y - want.y) < 2) { p = q; break; }
      if (!p && Math.hypot(q.x - brave.x, q.y - brave.y) > r * 2.5) p = q;
    }
    if (!p) return false;
    const gap = Math.hypot(p.x - h.x, p.y - h.y);
    // (after a long while without luck he simply ducks beside whoever is near)
    h.shyWait = (h.shyWait ?? 0) + dt;
    const near = h.shyWait > 10 && h.state !== 'run' && Math.hypot(brave.x - h.x, brave.y - h.y) < r * 5;
    // (close behind counts too when the exact spot is taken or walled off)
    const stuck = h.shyFrom && g.time - h.shyFrom.t > .8 && Math.hypot(h.x - h.shyFrom.x, h.y - h.shyFrom.y) < 8 * g.u;
    if (gap < r * .9 || near || stuck && Math.hypot(brave.x - h.x, brave.y - h.y) < r * 4.6 && (h.x - brave.x) * dx + (h.y - brave.y) * dy > 0) {
      h.shyFrom = null;
      if (h.shyCd > 0) return false;
      // There: he peeps out from behind and shivers.
      h.facingRight = brave.x > h.x;
      this.hold(h, 1.5 + Math.random());
      h.shyCd = 3 + Math.random() * 2;
      this.hides++;
      h.shyWait = 0;
      this.lastHide = { id: h.id, behind: brave.id };
      if (Math.random() < .5) g.say(h, 'straspytel');
      return false;
    }
    if (h.state === 'sniff' || h.shyCd > 0) { h.shyFrom = null; return false; }
    // (something in the way: he gives up for now and wanders off like anybody else)
    const from = h.shyFrom ??= { x: h.x, y: h.y, t: g.time };
    if (g.time - from.t > .8) {
      if (Math.hypot(h.x - from.x, h.y - from.y) < 8 * g.u) { h.shyCd = 1.6; h.shyFrom = null; h.shyAvoid = brave; h.shield = null; h._wander(); return false; }
      h.shyFrom = null;
    }
    // Off he scurries to his hiding place: round the brave one, never across him.
    const bx = brave.x - h.x, by = brave.y - h.y, tx = (p.x - h.x) / (gap || 1), ty = (p.y - h.y) / (gap || 1);
    const along = bx * tx + by * ty, off = bx * ty - by * tx;
    if (along > 0 && along < gap && Math.abs(off) < r * 2.3) {
      const side = off > 0 ? 1 : -1;
      p = h._fit(brave.x - ty * side * r * 2.7, brave.y + tx * side * r * 2.3);
    }
    Object.assign(h, { targetX: p.x, targetY: p.y, nextTarget: null });
    if (h.state === 'wander' && gap > r * 2) h._go('run', 1.1);
    else h.stateTimer = Math.max(h.stateTimer, .6);
    return false;
  }

  // ── What the game asks of a world ──

  pace() { return 1; }
  canPluck() { return false; }
  remember(text) { this.lastLine = text; }
  onGrab(h) { h.passage = null; }

  // A hamster that listens or is frightened stiff really stands still: nothing
  // (a nap, a sprint, a neighbour's elbow) moves it until the moment is over.
  hold(h, seconds) {
    h.vx = h.vy = 0;
    h.burst = false;
    h.food = null;
    h._idle(seconds, 'freeze');
    h.held = { until: this.g.time + seconds, x: h.x, y: h.y };
  }

  clearSwingLane() {
    const g = this.g;
    // Two bodies never lie across each other, not even in passing: silhouettes that
    // merge get the wrong hamster caught. A body is as tall as it is wide, so the room
    // it needs is squarish. (Somebody held or eating stays; the other one gives way.)
    const hs = g.hamsters.filter(h => h.free || ['sleep', 'eat', 'pant', 'dizzy'].includes(h.state));
    for (let i = 0; i < hs.length; i++) for (let j = i + 1; j < hs.length; j++) {
      const a = hs[i], b = hs[j], min = a.radius * 2.4;
      let dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.sqrt(Math.hypot(dx * dx, dy * dy));
      if (d >= min) continue;
      if (d < .01) { dx = a.id < b.id ? 1 : -1; dy = 0; }
      const fa = a.held || a.state === 'eat', fb = b.held || b.state === 'eat';
      if (fa && fb) continue;
      const k = (min - d) * .5 / (Math.hypot(dx, dy) || 1), ka = fa ? 0 : fb ? k : k / 2, kb = fb ? 0 : fa ? k : k / 2;
      if (ka) Object.assign(a, a._fit(a.x - dx * ka, a.y - dy * ka));
      if (kb) Object.assign(b, b._fit(b.x + dx * kb, b.y + dy * kb));
    }
    for (const h of g.hamsters) {
      const k = h.held;
      if (!k) continue;
      if (g.time >= k.until || !STANDING.has(h.state)) { h.held = null; continue; }
      if (h.state !== 'sniff' || h.act !== 'freeze') {
        Object.assign(h, { state: 'sniff', act: 'freeze', actT: k.until - g.time, stateTimer: k.until - g.time, yawnT: 0 });
      }
      Object.assign(h, { x: k.x, y: k.y, vx: 0, vy: 0, lift: 0 });
    }
  }
  tapVineLine() { return false; }

  constrainFlight(h) {
    if (h.state !== 'fly') return;
    const a = this.g.area, y = h.y - h.lift;
    const p = this.fit(clamp(h.x, a.minX, a.maxX), clamp(y, a.minY, a.maxY), h.radius);
    h.x = p.x;
    h.y = p.y + h.lift;
  }

  keepOut() {
    return this.g.structures.map(s => s.bbox);
  }

  fit(x, y, r) {
    const a = this.g.area, u = this.g.u;
    const blocks = this.blocks;
    const clear = (px, py) => {
      const body = { x: px - r * 1.12, y: py - r * 1.69 - 3 * u, w: r * 2.24, h: r * 2.48 + 3 * u };
      return !blocks.some(b => overlaps(body, b));
    };
    if (clear(x, y)) return { x, y };
    const xs = [x, a.minX, a.maxX], ys = [y, a.minY, a.maxY];
    for (const b of blocks) {
      xs.push(b.x - r * 1.12 - 1, b.x + b.w + r * 1.12 + 1);
      ys.push(b.y - r * .79 - 1, b.y + b.h + r * 1.69 + 3 * u + 1);
    }
    let best = Infinity, found = { x, y: a.maxY };
    for (const px of xs) for (const py of ys) {
      if (px < a.minX || px > a.maxX || py < a.minY || py > a.maxY) continue;
      const d = (x - px) ** 2 + (y - py) ** 2;
      if (d < best && clear(px, py)) { best = d; found = { x: px, y: py }; }
    }
    return found;
  }

  // ── Drawing ──

  drawBackground(c) {
    const { W, H } = this.g;
    stamp(c, this.background, 0, 0, W, H);
  }

  drawFloor(c, t) {
    const g = this.g, { u } = g;
    for (const f of g.foods) {
      if (f.amount <= 0 || f.kind !== 'seed') continue;
      stamp(c, this.seedPlates[Math.min(3, f.amount) - 1], f.x - 32 * u, f.y - 22 * u, 64 * u, 44 * u);
    }
    if (this.clock) this.drawClock(c, t);
    this.paintAhead();
    for (const s of this.portraits) if (s.warn > 0) this.portraitGlow(c, s);
    for (const s of g.structures) {
      if (s.type === 'ghost' && !s.draw) s.draw = (ctx, game, time) => this.drawGhost(ctx, time);
      if (s.type === 'armour' && !s.draw) s.draw = (ctx, game, time) => this.drawArmour(ctx, time);
    }
  }

  drawClock(c, t) {
    const k = this.clock, s = k.s, at = t - k.since;
    // The pendulum behind its glass; it swings wide and glows before a stroke.
    const tell = k.phase === 'tell', swing = Math.sin(t * (tell ? 7.5 : 3.1)) * (tell ? .52 : .3);
    const top = k.py - 54 * s, len = 34 * s;
    c.save();
    c.beginPath();
    c.roundRect(k.px - 17.5 * s, k.py - 53 * s, 35 * s, 44 * s, 4 * s);
    c.clip();
    const bx = k.px + Math.sin(swing) * len, by = top + Math.cos(swing) * len;
    c.strokeStyle = '#d9b877';
    c.lineWidth = 1.6 * s;
    c.beginPath();
    c.moveTo(k.px, top);
    c.lineTo(bx, by);
    c.stroke();
    if (tell) bloom(c, bx, by, 16 * s, 16 * s, [[0, '#ffe9a0c0'], [1, '#ffe9a000']]);
    oval(c, bx, by, 6.5 * s, 6.5 * s, light(c, bx - 6 * s, by - 6 * s, bx + 6 * s, by + 6 * s, [GOLD[0], GOLD[1], GOLD[2]]));
    c.restore();
    // The dial glows while the clock gathers breath; the hands close on twelve.
    if (tell || k.phase === 'strike') {
      const a = tell ? .35 + .3 * Math.sin(at * 12) : Math.max(0, .7 - at);
      c.save();
      c.globalAlpha = a;
      glow(c, k.x, k.y, k.r * 1.9, k.r * 1.9, [[0, '#fff0b8'], [.55, '#ffd27c80'], [1, '#ffd27c00']]);
      c.restore();
    }
    if (k.phase === 'strike' && at < .8) {
      c.save();
      c.lineCap = 'round';
      c.lineWidth = 2.6 * s;
      for (let i = 0; i < 3; i++) {
        const r = k.r * (1.2 + i * .3 + at * .6);
        c.strokeStyle = `rgba(255,233,160,${((1 - at / .8) * (.9 - i * .22)).toFixed(3)})`;
        for (const a of [0, Math.PI]) {
          c.beginPath();
          c.arc(k.x, k.y, r, a - .5, a + .5);
          c.stroke();
        }
      }
      c.restore();
    }
    const shake = k.phase === 'strike' ? Math.sin(at * 60) * Math.max(0, .5 - at) * 3 * s : 0;
    const minute = -(STROKES - k.strokes) / STROKES * .9;
    for (const [a, len2, w] of [[-.02, .5, 4.2], [minute, .74, 3]]) {
      c.save();
      c.translate(k.x + shake, k.y);
      c.rotate(a);
      c.beginPath();
      c.roundRect(-w * s * .5, -k.r * len2, w * s, k.r * (len2 + .12), w * s * .5);
      c.fillStyle = '#4a3a5c';
      c.fill();
      c.restore();
    }
    oval(c, k.x + shake, k.y, 3.4 * s, 3.4 * s, light(c, k.x - 3 * s, k.y - 3 * s, k.x + 3 * s, k.y + 3 * s, [GOLD[0], GOLD[2]]));
  }

  drawArmour(c, t) {
    const a = this.armour, k = a.scale, art = this.armourArt, w = 90 * k, h = 160 * k;
    const dance = this.clock && this.clock.phase === 'dance' ? clamp((t - this.clock.since) / .95, 0, 1) : 0;
    // One silly step: a hop, a tilt of the body and a kick of the left leg.
    const beat = Math.sin(dance * Math.PI), tilt = Math.sin(dance * TAU) * .13, kick = beat * .62, hop = beat * 7 * k;
    stamp(c, art.base, a.px - w / 2, a.py - 148 * k, w, h);
    c.save();
    c.translate(a.px - 10 * k, a.py - 54 * k - hop);
    c.rotate(kick);
    stamp(c, art.leg, -w / 2 + 10 * k, -94 * k, w, h);
    c.restore();
    c.save();
    c.translate(a.px, a.py - 56 * k - hop);
    c.rotate(tilt);
    stamp(c, art.upper, -w / 2, -92 * k, w, h);
    c.restore();
  }

  drawGhost(c, t) {
    const b = this.ghost, u = this.g.u, at = t - b.since;
    let alpha = 1, scale = 1, pose = 'calm', dx = 0;
    if (b.phase === 'gone') alpha = at < .45 ? 1 - at / .45 : at > 4.6 ? (at - 4.6) / .6 : 0;
    if (b.phase === 'warning') { pose = 'giggle'; scale = 1.06 + .05 * Math.sin(at * 15); dx = Math.sin(at * 31) * 1.6 * u; }
    if (b.phase === 'baf') { pose = 'baf'; scale = 1.1 + .22 * Math.sin(Math.min(1, at / .28) * Math.PI * .5) * Math.max(0, 1 - at * .7); }
    if (b.phase === 'gone' && at < .45) { pose = 'giggle'; scale = 1 + at * .6; }
    const bob = Math.sin(t * 2.1) * 3.4 * u, y = b.y + bob;
    // A pool of pale light on the floor under him.
    c.save();
    c.globalAlpha = .5 + .5 * alpha;
    bloom(c, b.x, b.spot.py - 3 * u, 36 * u, 9 * u, [[0, 'rgba(58,48,132,.4)'], [.6, 'rgba(58,48,132,.2)'], [1, 'rgba(58,48,132,0)']]);
    c.restore();
    if (alpha <= 0) return;
    c.save();
    c.globalAlpha = alpha;
    if (b.phase === 'warning') {
      const k = .5 + .5 * Math.sin(at * 13);
      bloom(c, b.x, y, (62 + k * 12) * u, (66 + k * 12) * u, [[0, 'rgba(96,120,255,.5)'], [.6, 'rgba(96,120,255,.34)'], [1, 'rgba(96,120,255,0)']]);
    } else if (b.phase === 'idle') {
      // A slow pulse says he can be tapped.
      const a = .1 + .12 * (.5 + .5 * Math.sin(t * 3.2));
      bloom(c, b.x, y, 60 * u, 64 * u, [[0, `rgba(60,52,150,${a})`], [.7, `rgba(60,52,150,${a * .8})`], [1, 'rgba(60,52,150,0)']]);
    }
    c.translate(b.x + dx, y);
    c.scale(scale, scale);
    stamp(c, this.ghostArt[pose], -50 * u, -50 * u, 100 * u, 108 * u);
    c.restore();
  }

  drawWheel() {}

  drawHomeBack(c) {
    const { home: h, u } = this.g;
    stamp(c, this.bedBack, h.x - BED_SIDE * u, h.y - BED_TOP * u, h.w + 2 * BED_SIDE * u, h.h * BED_H + BED_TOP * u);
  }

  drawHomeFront(c, glow) {
    const { home: h, u } = this.g;
    if (glow) {
      c.save();
      c.globalAlpha = glow * .34;
      bloom(c, h.x + h.w * .5, h.y + h.h * .58, h.w * .46, h.h * .42,
        [[0, '#ffdf8a15'], [.78, '#ffdf8a60'], [1, '#ffdf8a00']]);
      c.restore();
    }
    stamp(c, this.bedFront, h.x - BED_SIDE * u, h.y - BED_TOP * u, h.w + 2 * BED_SIDE * u, h.h * BED_H + BED_TOP * u);
    const b = this.label;
    stamp(c, b.art, b.x, b.y, b.w, b.h);
  }

  drawHouse(c, s, occupants, t, outfit) {
    if (s.portrait) { this.drawPortrait(c, s, t); return; }
    const b = s.visual, u = this.g.u, k = s.open, ease = k * k * (3 - 2 * k), rim = (CHEST_TOP + 38) * u;
    const sway = Math.sin(t * 40) * Math.max(0, s.wob) * 5;
    if (k > .01) {
      // The lid swings up on its back hinges and stands behind whoever looks out.
      c.save();
      c.translate(b.x, b.y + rim);
      c.scale(1, ease);
      stamp(c, s.back, 0, -rim, b.w, b.h);
      c.restore();
    }
    for (const h of occupants) if (h.peekTimer > 0) {
      c.save();
      c.translate(s.px, s.py - s.h * .85 + (1 - k) * 30 * u);
      this.painted(c, () => h.drawPeek(c, outfit, h.radius * .78, t));
      c.restore();
    }
    stamp(c, s.front, b.x, b.y, b.w, b.h);
    if (k > .99) return;
    // Shut, we see the lid from the front; on the way up it tips back out of sight.
    c.save();
    c.globalAlpha = Math.min(1, (1 - ease) * 2.5);
    c.translate(b.x + b.w / 2 + sway, b.y + rim - ease * 30 * u);
    c.rotate(sway * .01);
    c.scale(1, 1 - ease * .8);
    stamp(c, s.lid, -b.w / 2, -rim, b.w, b.h);
    c.restore();
  }

  portraitGlow(c, s) {
    // Cold light from the passage leaks round the frame: blue-white against the warm
    // room, breathing. It lies under everybody, so it hides nobody.
    const u = this.g.u, fw = FRAME_W * u, fh = FRAME_H * u, k = .5 + .5 * Math.sin(s.warn * 9);
    bloom(c, s.px, s.py - 20 * u - fh / 2, fw * (.98 + .1 * k), fh * (.86 + .08 * k), [[0, 'rgba(170,205,255,.9)'], [.5, 'rgba(104,140,255,.66)'], [.8, 'rgba(84,104,240,.26)'], [1, 'rgba(84,104,240,0)']]);
  }

  drawPortrait(c, s, t) {
    const u = this.g.u, warn = s.warn > 0;
    const fw = FRAME_W * u, fh = FRAME_H * u, base = s.py - 20 * u;
    stamp(c, s.stand, s.px - 42 * u, s.py - 120 * u, 84 * u, 122 * u);
    const wobble = warn ? Math.sin(s.warn * 19) * .1 : s.tapped > 0 ? Math.sin(t * 40) * s.tapped * .12 : 0;
    c.save();
    c.translate(s.px, base);
    c.rotate(wobble);
    if (warn) {
      const k = .5 + .5 * Math.sin(s.warn * 9);
      c.beginPath();
      c.roundRect(-fw / 2 - 2.5 * u, -fh - 2.5 * u, fw + 5 * u, fh + 5 * u, 6 * u);
      c.fillStyle = `rgba(255,255,255,${(.75 + .25 * k).toFixed(3)})`;
      c.fill();
    }
    stamp(c, s.art, -fw / 2, -fh, fw, fh);
    // The painted eyes come alive when somebody is coming: wide whites, rolling pupils.
    const look = Math.sin(s.warn * 7.5) * 2.2, up = -Math.abs(Math.cos(s.warn * 7.5)) * .8;
    if (warn) for (const [ex, ey] of EYES) {
      const x = (ex - FRAME_W / 2) * u, y = (ey - FRAME_H) * u;
      oval(c, x, y, 4.6 * u, 4.9 * u, '#5a403c');
      oval(c, x, y, 4 * u, 4.3 * u, '#fffaf0');
      oval(c, x + look * u, y + up * u, 2.3 * u, 2.6 * u, '#2a1e2c');
      oval(c, x + (look - .8) * u, y + (up - .9) * u, .8 * u, .8 * u, '#ffffff');
    }
    if (warn) for (const [i, [sx, sy]] of [[-.62, -.98], [.66, -.74], [-.68, -.3], [.6, -.12]].entries()) {
      // (stars twinkle round the frame, one after another)
      const k = Math.max(0, Math.sin(s.warn * 7 + i * 1.7));
      twinkle(c, sx * fw, sy * fh, (3 + 6 * k) * u);
    }
    c.restore();
  }

  seed(c, seed, t) {
    const { u } = this.g, y = seed.y - 2 * u * Math.sin(t * 3 + seed.x);
    contactShadow(c, seed.x, seed.y + 12 * u, 12 * u, 3.6 * u);
    stamp(c, this.seedArt, seed.x - 28 * u, y - 28 * u, 56 * u, 56 * u);
  }

  notice(c, text, opacity, display = false) {
    // (a hint that says "tap the chest" is over once the lid has been up: it goes with the lid)
    if (!display && this.g.level.w5.hintTill === 'lid') opacity *= 1 - (this.lidSeen || 0);
    if (opacity <= 0) return null;
    const key = (display ? 'banner:' : 'hint:') + text;
    if (!this.notices.has(key)) this.notices.set(key, this.buildNotice(c, text, display));
    const { art, aw, ah, box } = this.notices.get(key);
    c.save();
    c.globalAlpha = opacity;
    stamp(c, art, box.x - (aw - box.w) / 2, box.y, aw, ah);
    c.restore();
    return box;
  }

  buildNotice(c, text, display) {
    const { cx, cy, maxW, maxH } = this.bannerRegion();
    const { u, dpr } = this.g, pad = (display ? 16 : 11) * u;
    c.save();
    let size = Math.round((display ? 26 : 16) * u);
    let lines;
    for (; size >= 10; size--) {
      c.font = `800 ${size}px ${FONT}`;
      lines = [''];
      for (const word of text.split(' ')) {
        const joined = (lines.at(-1) + ' ' + word).trim();
        if (lines.at(-1) && c.measureText(joined).width > maxW - 34 * u) lines.push(word);
        else lines[lines.length - 1] = joined;
      }
      if (lines.length * size * 1.2 + pad <= maxH) break;
    }
    const w = Math.max(...lines.map(line => c.measureText(line).width)) + 36 * u;
    const h = lines.length * size * 1.2 + pad;
    c.restore();
    const aw = w * 2, ah = h + 11 * u, x = (aw - w) / 2;
    const art = layer(aw, ah, dpr, ctx => {
      contactShadow(ctx, aw / 2, h, w * .47, 2.6 * u);
      ctx.beginPath();
      ctx.roundRect(x, 0, w, h, 14 * u);
      ctx.fillStyle = light(ctx, x, 0, x + w * .4, h, ['#fff0c9', '#f8e3b2', '#e9ca9e']);
      ctx.fill();
      ctx.fillStyle = '#533b2d';
      ctx.font = `800 ${size}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      lines.forEach((line, i) => ctx.fillText(line, aw / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.2));
    });
    // (a hint keeps to the top of its room, so the wall under it stays in view)
    return { art, aw, ah, box: { x: cx - w / 2, y: display ? cy - h / 2 : this.hud + 5 * u, w, h } };
  }

  bannerRegion() {
    const { W, home, u, H } = this.g;
    const beside = H < 500;
    const maxW = beside ? home.x - 40 * u : W - 30 * u;
    const maxH = beside ? 64 * u : Math.min(home.y - BED_TOP * u - this.hud - 10 * u, 73 * u);
    return { cx: beside ? 20 * u + maxW / 2 : W / 2, cy: this.hud + 6 * u + maxH / 2, maxW, maxH };
  }

  placeBubble(b, box, ax, ay, home, avoid, minY, maxY) {
    const u = this.g.u, d = 14 * u;
    const seeds = this.g.coins.map(({ x, y }) => ({ x: x - d, y: y - d, w: 2 * d, h: 2 * d }));
    return bubbleRect(box.bx, box.by, box.bw, box.bh, this.g.hamsters, [...home, this.homeBounds], {
      ax, ay, u, W: this.g.W, minY, maxY, speaker: b.h,
      avoid: [...avoid, ...this.keepOut(), ...seeds], withTail: !!b.h,
    });
  }

  state() {
    const g = this.g, b = this.ghost, k = this.clock;
    return { home: this.homeBounds, props: this.keepOut(), bodies: g.hamsters.map(h => hamsterRect(h, g.u)),
      bubbles: g.bubbleBoxes || [], seeds: g.coins.map(({ x, y }) => ({ x, y })),
      chest: this.chest && { ...this.chest.bbox, open: this.chest.open },
      portraits: this.portraits.map(s => ({ ...s.bbox, who: s.who, kind: s.kind, warn: s.warn })),
      passage: { count: this.passages, last: this.lastPassage || null, inside: this.travellers().map(h => h.id) },
      ghost: b && { x: b.x, y: b.y, phase: b.phase, bafs: this.bafs, warned: b.warned ?? null, scattered: this.scattered, frozen: this.frozen, dissolved: this.dissolved },
      clock: k && { x: k.x, y: k.y, r: k.r, phase: k.phase, strokes: k.strokes, told: k.told ?? null, listeners: k.listeners ?? 0, dances: k.dances },
      shy: { hides: this.hides, last: this.lastHide || null }, warnings: this.warnings };
  }
}

function* sceneSteps(c, W, H, top, floor, u, scene, mirror, stepped) {
  // (a low screen keeps the home on the right: the room is then drawn unmirrored)
  const v = SCENES[scene];
  if (!!v.mirror === mirror) { yield* castleSteps(c, W, H, top, floor, u, scene, stepped); return; }
  c.save();
  c.translate(W, 0);
  c.scale(-1, 1);
  yield* castleSteps(c, W, H, top, floor, u, scene, stepped);
  c.restore();
}
