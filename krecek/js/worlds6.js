// World 16: Cukrárna (levels 91-96). An old patisserie in the morning: warm light
// from the oven and the window, a glass counter, copper pans and tall jars. A little
// cake house for a home, a biscuit tin to hide in, a turning cake stand, the wobbly
// pudding Blupík and the bell of the oven.
import { bloom, contactShadow, grain, layer, light, materialRandom, oval, settle, stamp } from './material.js';
import { hamsterRect, bubbleRect } from './scene.js';
import { FONT, homeLabelBox } from './render.js';
import { PERSONALITIES, VARIANTS } from './hamster.js';
import { GREY_NAME, GREY_VARIANT } from './texts.js';
import { getSprite, spriteSteps, SIDE_POSES, FRONT_POSES } from './fur.js';
import { isEyeArt } from './hamsterart.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const TAU = Math.PI * 2;

export const BAKERY_ROOM = { id: 'cukrarna', name: 'Cukrárna', stars: 40, home: 'cakehouse', hide: 'tin', hideName: 'dózu' };
export const BAKERY_LEVELS = [
  { ham: ['obyc', 'zvedavec', 'spac'], speed: 1.14, structs: ['hide'], w6: { scene: 0, hintTill: 'lid' },
    hint: 'Ťukni na dózu. Víčko se nadzvedne a křeček vykoukne!', tip: 'Ťukni na dózu, počkej na víčko a chyť křečka, až vykoukne.', times: [40, 11, 18] },
  { ham: ['mlsoun', 'obyc', 'zvedavec', 'spac'], speed: 1.18, structs: [], w6: { scene: 1, carousel: true },
    hint: 'Dortový kolotoč vozí křečky dokola. Ťukni na něj a zastaví!', tip: 'Zastav kolotoč ťuknutím, když je křeček vpředu. Než se znovu rozjede, zakývá se.', times: [45, 15, 24] },
  { ham: ['mlsoun', 'obyc', 'sprinter', 'spac'], speed: 1.22, structs: ['hide'], w6: { scene: 2, pudding: true },
    hint: 'Pudink Blupík se roztřese a skočí. Ťukni na něj a uklidní se.', tip: 'Když se pudink třese a dělá „blup“, ťukni na něj. Křečci pak neodskočí.', times: [45, 15, 24] },
  { ham: ['mlsoun', 'zvedavec', 'sprinter', 'spac', 'obyc'], speed: 1.25, structs: [], w6: { scene: 3, carousel: true, pudding: true },
    hint: 'Kolotoč se točí a Blupík se chystá skočit. Co zastavíš dřív?', tip: 'Mlsoun jde po drobečkách. Když si sedne a mlsá, neuteče ti.', times: [55, 17, 28] },
  { ham: ['obyc', 'zvedavec', 'sprinter', 'mlsoun', 'spac', 'obyc'], speed: 1.27, structs: [], w6: { scene: 4, bell: true },
    event: 'bakeryBaking', title: 'Velké pečení!', hint: 'Když trouba zazvoní, křečci se zastaví a čichají. Chytej!', tip: 'Počkej na zvonek trouby. Křečci na vteřinu zastaví a čichají k dobrotám.', times: [60, 18, 29] },
  { ham: ['kral', 'mlsoun', 'sprinter', 'spac', 'obyc', 'zvedavec'], speed: 1.3, structs: [], w6: { scene: 5, carousel: true, pudding: true },
    event: 'bakeryKing', title: 'Král v cukrárně!', hint: 'Nejdřív dones do dortového domečku krále s korunkou!', tip: 'Král musí domů první. Kolotoč zastav ťuknutím a Blupíka uklidni.', times: [65, 19, 31] },
];

// Where things stand in each room. Places are fractions of the free width (mirrored
// with the home) and of the floor's depth (or units from the wall when above 2).
// A hamster needs a lane a body wide past every prop: `low` and `wide` screens
// have their own places where the upright ones would wall a corner off.
const SCENES = [
  { kind: 'shop', floor: 'checker', seed: 6101, rug: [.37, .5, .72, .155], wideRug: [.4, .56, .7, .24], lowRug: [.25, .5, .5, .3], tin: [.37, .535], wideTin: [.4, .6], lowTin: [.25, .52], tinK: 1.25 },
  { kind: 'salon', floor: 'plank', seed: 6202, mirror: true, rug: null,
    carousel: [.31, .65, 1.12], wideCarousel: [.3, .5], lowCarousel: [.14, .5] },
  { kind: 'store', floor: 'terra', seed: 6303, rug: [.5, .56, 1, .155], wideRug: [.5, .56, .8, .22], lowRug: [.5, .6, .44, .3],
    pudding: [.5, .593], widePudding: [.5, .6], lowPudding: [.5, .64], tin: [.77, .882], wideTin: [.84, .86], lowTin: [.2, .52] },
  { kind: 'choco', floor: 'slab', seed: 6404, mirror: true, rug: null,
    carousel: [.25, .61, 1.02], wideCarousel: [.27, .5], lowCarousel: [.14, .5], pudding: [.23, .162], widePudding: [.2, .9], lowPudding: [.84, .6] },
  { kind: 'kitchen', floor: 'terra', seed: 6505, rug: [.5, .56, 1, .155], wideRug: [.5, .58, .9, .24], lowRug: [.5, .6, .5, .3], bell: [.2, 0, 113] },
  { kind: 'hall', floor: 'marble', seed: 6606, rug: [.5, .815, .9, .12], wideRug: [.72, .68, .7, .2], lowRug: [.5, .6, .44, .3],
    carousel: [.744, .446], wideCarousel: [.24, .6], lowCarousel: [.14, .5], pudding: [.5, .85], widePudding: [.72, .72], lowPudding: [.5, .64] },
];

// Morning light comes from the upper left: every wall runs from a lit tone to a shaded one.
const WALLS = {
  shop: ['#9cc6b4', '#82b0a0', '#699a8e', '#56847e'],
  salon: ['#e2aeb0', '#cf969c', '#b77f8c', '#9a6a7c'],
  store: ['#d6c2a2', '#c0aa8c', '#a69078', '#8a7868'],
  choco: ['#86a4b8', '#6c8ca4', '#58768e', '#48627a'],
  kitchen: ['#e6d0a6', '#d2b98e', '#b89e7a', '#9c8468'],
  hall: ['#e9cbc2', '#d6b2ae', '#bd989c', '#a28088'],
};
const CREAM = ['#fffaf0', '#f8ead2', '#e6cfb0', '#c8ac90'];
const PINK = ['#ffd9e0', '#f7a9bc', '#e37d9a', '#b95878'];
const BERRY = ['#f0788c', '#cc4264', '#9a2a4e', '#6a1c3a'];
const CHOC = ['#a87454', '#7a4c36', '#553226', '#3a221c'];
const DARK = ['#8a5a40', '#603a28', '#40241c', '#2c1814'];
const SPONGE = ['#fbe4ac', '#efc884', '#d8a660', '#b5844a'];
const COPPER = ['#ffdcae', '#e6a068', '#b06842', '#784432'];
const GOLD = ['#fff0b8', '#edc468', '#bd8a38', '#80592a'];
const WOOD = ['#d0a074', '#a47250', '#784e38', '#52342a'];
const TEAL = ['#7fbcae', '#55988e', '#3c7c78', '#2c6066'];
const TIN = ['#ec7a92', '#c64668', '#962a4e', '#661c3a'];
const SHADE = '84,50,56';   // the warm brown of every shadow in this world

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

const LAMP = [[0, '#ffe8b090'], [.25, '#ffca7848'], [.6, '#f0a05818'], [1, '#f0a05800']];

// ── Pastry ──────────────────────────────────────────────────────────────────

function sugar(c, x, y, rx, ry, seed, n = 40, k = 1) {
  // Powdered sugar: a scatter of fine white grains.
  const rand = materialRandom(seed);
  c.save();
  c.fillStyle = '#fffdf6';
  for (let i = 0; i < n; i++) {
    const a = rand() * TAU, d = Math.sqrt(rand());
    c.globalAlpha = .35 + rand() * .55;
    c.beginPath();
    c.arc(x + Math.cos(a) * d * rx, y + Math.sin(a) * d * ry, (.35 + rand() * .65) * k, 0, TAU);
    c.fill();
  }
  c.restore();
}

function cherry(c, x, y, r, tones = BERRY, stem = true) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  const g = c.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r);
  g.addColorStop(0, tones[0]);
  g.addColorStop(.5, tones[1]);
  g.addColorStop(1, tones[3]);
  c.fillStyle = g;
  c.fill();
  oval(c, x - r * .36, y - r * .42, r * .24, r * .15, '#ffffffd8');
  if (!stem) return;
  c.strokeStyle = '#70803c';
  c.lineWidth = Math.max(.6, r * .17);
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x, y - r * .8);
  c.quadraticCurveTo(x + r * .2, y - r * 1.7, x + r * .95, y - r * 2);
  c.stroke();
}

function dollop(c, x, y, r) {
  // Whipped cream: three rounds one on another, the last a little peak.
  for (const [k, dy] of [[1, 0], [.72, -.5], [.42, -.92]]) {
    oval(c, x, y + dy * r, r * k, r * k * .62, light(c, x - r, y + dy * r - r * .6, x + r * .7, y + dy * r + r * .6, ['#ffffff', CREAM[1], CREAM[2]]));
  }
  oval(c, x - r * .3, y - r * .16, r * .3, r * .13, '#ffffffd0');
}

// A round cake seen from the front and a little from above: sponge layers with cream
// between them and glaze on top that runs down in drips. (x: its middle, base: the
// lowest point of its foot, w × h: its side)
function layerCake(c, x, base, w, h, o = {}) {
  const { sponge = SPONGE, cream = CREAM, glaze = PINK, layers = 3, seed = 1, drip = .3, top = null } = o;
  const k = w / 80, rand = materialRandom(seed), l = x - w / 2, r = x + w / 2, ry = w * .14, y0 = base - ry - h, y1 = base - ry;
  c.beginPath();
  c.moveTo(l, y0);
  c.lineTo(l, y1);
  c.ellipse(x, y1, w / 2, ry, 0, Math.PI, 0, true);
  c.lineTo(r, y0);
  c.closePath();
  c.fillStyle = light(c, l, 0, r, 0, [sponge[1], sponge[0], sponge[1], sponge[2], sponge[3]]);
  c.fill();
  c.save();
  c.clip();
  if (!o.smooth) grain(c, l, y0, w, h + ry, 'felt', seed, 1.6);
  // The crumb: small pores, light and dark.
  for (let i = 0, n = o.smooth ? 0 : w * h / (70 * k * k); i < n; i++) {
    oval(c, l + rand() * w, y0 + rand() * (h + ry), (.5 + rand() * .9) * k, (.4 + rand() * .5) * k, rand() < .5 ? 'rgba(120,76,40,.2)' : 'rgba(255,244,214,.34)');
  }
  // Cream between the layers follows the round of the cake.
  const thick = clamp(h * .07, 2 * k, 5.5 * k);
  for (let i = 1; i < layers; i++) {
    const y = y0 + h * i / layers;
    c.beginPath();
    c.ellipse(x, y, w / 2, ry, 0, 0, Math.PI);
    c.strokeStyle = cream[0];
    c.lineWidth = thick;
    c.stroke();
    c.beginPath();
    c.ellipse(x, y + thick * .55, w / 2, ry, 0, 0, Math.PI);
    c.strokeStyle = 'rgba(120,70,40,.24)';
    c.lineWidth = .9 * k;
    c.stroke();
  }
  // The far side lies in shade.
  c.fillStyle = light(c, l, 0, r, 0, [`rgba(${SHADE},0)`, `rgba(${SHADE},0)`, `rgba(${SHADE},.3)`]);
  c.fillRect(l, y0 - ry, w, h + ry * 3);
  c.restore();
  // The top, and the glaze over its front edge.
  c.beginPath();
  c.ellipse(x, y0, w / 2, ry, 0, 0, TAU);
  c.fillStyle = light(c, l, y0 - ry, r, y0 + ry, [glaze[0], glaze[1], glaze[2]]);
  c.fill();
  if (drip) {
    const n = Math.max(4, Math.round(w / (11 * k))), px = (a) => x + Math.cos(a) * w / 2, py = (a) => y0 + Math.sin(a) * ry;
    c.beginPath();
    c.moveTo(l, y0);
    for (let i = 0; i < n; i++) {
      const a0 = Math.PI - Math.PI * i / n, a1 = Math.PI - Math.PI * (i + 1) / n;
      const len = h * drip * (.3 + rand() * .7) * (i % 2 ? 1 : .5) + 3 * k;
      c.bezierCurveTo(px(a0), py(a0) + len, px(a1), py(a1) + len, px(a1), py(a1) + (i === n - 1 ? 0 : 1.5 * k));
    }
    c.ellipse(x, y0, w / 2, ry, 0, 0, Math.PI);
    c.fillStyle = light(c, l, y0, r, y0 + h * drip + ry, [glaze[1], glaze[1], glaze[2], glaze[3]]);
    c.fill();
    // (a line of light where the glaze turns over the edge)
    c.beginPath();
    c.ellipse(x, y0 + .8 * k, w / 2 - 1.5 * k, ry, 0, Math.PI * .56, Math.PI * .94);
    c.strokeStyle = '#ffffffb0';
    c.lineWidth = 1.6 * k;
    c.lineCap = 'round';
    c.stroke();
  }
  bloom(c, x - w * .2, y0 - ry * .15, w * .24, ry * .5, [[0, '#ffffffc8'], [1, '#ffffff00']]);
  if (top === 'cherries' || top === 'cream') {
    const n = top === 'cream' ? 6 : 5, ring = [];
    for (let i = 0; i < n; i++) ring.push(i / n * TAU + .5);
    ring.sort((a, b) => Math.sin(a) - Math.sin(b));
    for (const a of ring) {
      const cx = x + Math.cos(a) * w * .33, cy = y0 + Math.sin(a) * ry * .62;
      if (top === 'cream') dollop(c, cx, cy, 5.4 * k);
      else { dollop(c, cx, cy + 1 * k, 5 * k); cherry(c, cx, cy - 5.6 * k, 3.6 * k); }
    }
  } else if (top === 'berries') {
    for (const [dx, dy, rr] of [[-7, -1, 4.4], [6, 0, 4.2], [0, 2, 4.6], [-2, -4, 4.2], [2, -6.5, 4]]) cherry(c, x + dx * k, y0 + dy * k - 2 * k, rr * k, BERRY, false);
    sugar(c, x, y0 - 3 * k, 12 * k, 6 * k, seed + 5, 26, k);
  } else if (top === 'sugar') sugar(c, x, y0, w * .42, ry * .8, seed + 5, 60, k);
}

function stand(c, x, base, w, k) {
  // A porcelain cake stand: a plate on a short foot.
  oval(c, x, base, w * .26, w * .06, light(c, x - w * .3, 0, x + w * .3, 0, ['#ffffff', '#ece2d8', '#b8a8a4']));
  c.beginPath();
  c.moveTo(x - w * .1, base);
  c.quadraticCurveTo(x - w * .03, base - 5 * k, x - w * .05, base - 9 * k);
  c.lineTo(x + w * .05, base - 9 * k);
  c.quadraticCurveTo(x + w * .03, base - 5 * k, x + w * .1, base);
  c.closePath();
  c.fillStyle = light(c, x - w * .1, 0, x + w * .1, 0, ['#ffffff', '#e6dcd4', '#b0a0a0']);
  c.fill();
  oval(c, x, base - 9 * k, w * .56, w * .1, light(c, x - w * .5, base - 14 * k, x + w * .5, base - 4 * k, ['#ffffff', '#f1e8de', '#c4b4ae']));
  c.beginPath();
  c.ellipse(x, base - 9.6 * k, w * .5, w * .082, 0, 0, TAU);
  c.strokeStyle = GOLD[1] + 'b0';
  c.lineWidth = .9 * k;
  c.stroke();
}

function jar(c, x, base, w, h, fill, seed) {
  // A tall glass jar with a glass stopper: we see what is in it through a sheen.
  const rand = materialRandom(seed), l = x - w / 2, body = () => { c.beginPath(); c.roundRect(l, base - h, w, h, [w * .2, w * .2, w * .1, w * .1]); };
  body();
  c.fillStyle = 'rgba(214,238,232,.34)';
  c.fill();
  c.save();
  c.clip();
  if (fill) {
    // (round things piled to three quarters: biscuits, candied fruit, sugared almonds)
    const n = Math.round(h / w * 26);
    for (let i = 0; i < n; i++) {
      const px = l + w * (.14 + rand() * .72), py = base - h * (.04 + rand() * .68), rr = w * (.11 + rand() * .05);
      oval(c, px, py, rr, rr * .8, light(c, px - rr, py - rr, px + rr, py + rr, [fill[0], fill[1], fill[2]]));
      oval(c, px - rr * .3, py - rr * .3, rr * .3, rr * .2, '#ffffff60');
    }
  }
  c.fillStyle = light(c, l, 0, l + w, 0, ['rgba(255,255,255,.5)', 'rgba(255,255,255,.04)', 'rgba(255,255,255,.14)', `rgba(${SHADE},.22)`]);
  c.fillRect(l, base - h, w, h);
  c.fillStyle = 'rgba(255,255,255,.5)';
  c.fillRect(l + w * .16, base - h * .9, w * .07, h * .74);
  c.restore();
  body();
  c.strokeStyle = 'rgba(70,100,104,.32)';
  c.lineWidth = Math.max(.6, w * .035);
  c.stroke();
  // The neck and the stopper.
  c.beginPath();
  c.roundRect(x - w * .34, base - h - w * .12, w * .68, w * .16, w * .05);
  c.fillStyle = light(c, x - w * .34, 0, x + w * .34, 0, ['#f2fbf8', '#c2dcd8', '#8fb0b0']);
  c.fill();
  oval(c, x, base - h - w * .26, w * .2, w * .17, light(c, x - w * .2, base - h - w * .4, x + w * .2, base - h - w * .1, ['#ffffff', '#cfe6e2', '#8fb0b0']));
  oval(c, x - w * .06, base - h - w * .31, w * .06, w * .04, '#ffffffd0');
}

function copperPan(c, x, y, r) {
  // A copper pan hung by its handle: hammered, with a tinned inside.
  c.strokeStyle = light(c, x - 3, 0, x + 3, 0, ['#8a7468', '#5a4640']);
  c.lineWidth = r * .2;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x, y - r * 1.75);
  c.lineTo(x, y - r * .8);
  c.stroke();
  oval(c, x, y, r, r, light(c, x - r, y - r, x + r, y + r, COPPER));
  oval(c, x, y, r * .76, r * .76, light(c, x - r, y - r, x + r, y + r, ['#c07c4e', '#e8aa74', '#fbd4a0']));
  c.save();
  c.beginPath();
  c.arc(x, y, r * .76, 0, TAU);
  c.clip();
  bloom(c, x + r * .3, y + r * .34, r * .5, r * .4, [[0, '#fff0d0a0'], [1, '#fff0d000']]);
  c.restore();
  oval(c, x - r * .34, y - r * .4, r * .22, r * .12, '#fff3d6b0');
}

function wallLamp(c, x, y, s) {
  // A brass arm with a milk-glass shade, and the pool of light it throws on the wall.
  glow(c, x, y + 4 * s, 50 * s, 46 * s, LAMP);
  c.strokeStyle = light(c, x - 8 * s, 0, x + 8 * s, 0, [GOLD[1], GOLD[3]]);
  c.lineWidth = 2.4 * s;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x - 10 * s, y - 14 * s);
  c.quadraticCurveTo(x - 10 * s, y - 24 * s, x, y - 24 * s);
  c.lineTo(x, y - 10 * s);
  c.stroke();
  oval(c, x - 10 * s, y - 13 * s, 3.2 * s, 4.4 * s, GOLD[2]);
  c.beginPath();
  c.moveTo(x - 4 * s, y - 11 * s);
  c.quadraticCurveTo(x - 13 * s, y - 2 * s, x - 13 * s, y + 6 * s);
  c.lineTo(x + 13 * s, y + 6 * s);
  c.quadraticCurveTo(x + 13 * s, y - 2 * s, x + 4 * s, y - 11 * s);
  c.closePath();
  c.fillStyle = light(c, x - 13 * s, y - 10 * s, x + 13 * s, y + 6 * s, ['#fffdf2', '#fff0c8', '#f2cf94']);
  c.fill();
  oval(c, x, y + 6 * s, 13 * s, 3 * s, light(c, x - 13 * s, 0, x + 13 * s, 0, ['#fff8dc', '#ffe6a8', '#e8bc78']));
  bloom(c, x, y + 7 * s, 9 * s, 6 * s, [[0, '#fffbe0f0'], [1, '#fff0b000']]);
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

// ── The wall ────────────────────────────────────────────────────────────────

function* paperWall(c, W, top, floor, s, v, flush) {
  // Plaster under a striped paper, a cream rail above the skirting.
  const wall = floor - top;
  c.fillStyle = light(c, 0, top, W * .5, floor, WALLS[v.kind]);
  c.fillRect(0, top - 4, W, wall + 8);
  c.save();
  c.beginPath();
  c.rect(0, top, W, wall);
  c.clip();
  const sw = 14 * s;
  for (let x = -(v.seed % 9) * s, i = 0; x < W; x += sw, i++) {
    if (i % 2) { c.fillStyle = 'rgba(255,248,230,.1)'; c.fillRect(x, top, sw, wall); }
    c.fillStyle = 'rgba(60,50,60,.05)';
    c.fillRect(x, top, .8 * s, wall);
  }
  flush();
  yield;
  grain(c, 0, top, W, wall, 'felt', v.seed + 3, .4);
  flush();
  yield;
  // The morning comes in from the upper left; the ceiling end lies in shade.
  bloom(c, W * .1, top + wall * .5, W * .6, wall * .9, [[0, '#fff0c038'], [.6, '#fff0c014'], [1, '#fff0c000']]);
  c.fillStyle = light(c, 0, top, 0, floor, ['rgba(52,40,60,.36)', 'rgba(52,40,60,.12)', 'rgba(52,40,60,.02)']);
  c.fillRect(0, top, W, wall);
  c.restore();
  flush();
  yield;
}

function* tileWall(c, W, top, floor, s, v, flush) {
  // Glazed tiles, laid like bricks: each a touch different, each with its own glint.
  const wall = floor - top, rand = materialRandom(v.seed), th = 17 * s, tw = 34 * s;
  c.fillStyle = light(c, 0, top, W * .5, floor, WALLS[v.kind]);
  c.fillRect(0, top - 4, W, wall + 8);
  c.save();
  c.beginPath();
  c.rect(0, top, W, wall);
  c.clip();
  let row = 0;
  for (let y = floor - th; y > top - th; y -= th, row++) {
    for (let x = -(row % 2 ? tw / 2 : 0) - rand() * 2; x < W; x += tw) {
      const k = rand();
      c.beginPath();
      c.roundRect(x + .7 * s, y + .7 * s, tw - 1.4 * s, th - 1.4 * s, 1.8 * s);
      c.fillStyle = k < .5 ? `rgba(255,250,236,${(.05 + k * .16).toFixed(3)})` : `rgba(50,40,60,${(.02 + (k - .5) * .12).toFixed(3)})`;
      c.fill();
      c.strokeStyle = 'rgba(60,48,60,.16)';
      c.lineWidth = .9 * s;
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,.16)';
      c.fillRect(x + 3 * s, y + 1.8 * s, tw - 6 * s, 1 * s);
    }
    if (row % 4 === 3) { flush(); yield; }
  }
  flush();
  yield;
  bloom(c, W * .1, top + wall * .5, W * .6, wall * .9, [[0, '#fff0c038'], [.6, '#fff0c014'], [1, '#fff0c000']]);
  c.fillStyle = light(c, 0, top, 0, floor, ['rgba(52,40,60,.38)', 'rgba(52,40,60,.12)', 'rgba(52,40,60,.02)']);
  c.fillRect(0, top, W, wall);
  c.restore();
  flush();
  yield;
}

function* boardWall(c, W, top, floor, s, v, flush) {
  // Whitewashed boards of a storeroom: upright, with soft seams.
  const wall = floor - top, rand = materialRandom(v.seed + 40);
  c.fillStyle = light(c, 0, top, W * .5, floor, WALLS[v.kind]);
  c.fillRect(0, top - 4, W, wall + 8);
  c.save();
  c.beginPath();
  c.rect(0, top, W, wall);
  c.clip();
  for (let x = -rand() * 20 * s; x < W; ) {
    const w = (26 + rand() * 12) * s;
    c.fillStyle = rand() < .5 ? `rgba(255,246,224,${(.03 + rand() * .08).toFixed(3)})` : `rgba(70,50,50,${(.02 + rand() * .07).toFixed(3)})`;
    c.fillRect(x, top, w, wall);
    c.fillStyle = 'rgba(70,50,48,.22)';
    c.fillRect(x, top, 1 * s, wall);
    c.fillStyle = 'rgba(255,246,226,.16)';
    c.fillRect(x + 1 * s, top, .9 * s, wall);
    x += w;
  }
  flush();
  yield;
  grain(c, 0, top, W, wall, 'bark', v.seed + 41, .6);
  bloom(c, W * .1, top + wall * .5, W * .6, wall * .9, [[0, '#fff0c038'], [.6, '#fff0c014'], [1, '#fff0c000']]);
  c.fillStyle = light(c, 0, top, 0, floor, ['rgba(52,40,60,.4)', 'rgba(52,40,60,.14)', 'rgba(52,40,60,.02)']);
  c.fillRect(0, top, W, wall);
  c.restore();
  flush();
  yield;
}

function counter(c, x0, x1, floor, s) {
  // The shop counter: a walnut cabinet under a marble top, and on it a glass case
  // with three cakes on their stands.
  const w = x1 - x0, base = floor + 5 * s, top = floor - 50 * s, glass = floor - 106 * s;
  const pane = () => { c.beginPath(); c.roundRect(x0, glass, w, top - glass + 2 * s, [13 * s, 13 * s, 0, 0]); };
  pane();
  c.fillStyle = light(c, x0, glass, x1, top, ['#86685a', '#6a5048', '#523e42']);
  c.fill();
  c.save();
  c.clip();
  bloom(c, x0 + w * .4, glass + 6 * s, w * .7, 50 * s, [[0, '#ffe9b8a0'], [.6, '#ffd08a34'], [1, '#ffd08a00']]);
  c.restore();
  const cakes = [
    [.2, 38, 21, { sponge: DARK, glaze: ['#a06c4c', '#6c4230', '#462820', '#301a16'], seed: 11, top: 'cherries', layers: 3 }],
    [.52, 44, 25, { glaze: PINK, seed: 12, top: 'cream', layers: 3 }],
    [.83, 36, 18, { glaze: ['#fffbe6', '#fbe9b4', '#ecd08a', '#cfae6a'], seed: 13, top: 'berries', layers: 2 }],
  ];
  for (const [fx, cw, ch, look] of cakes) {
    const x = x0 + w * fx;
    stand(c, x, top - 1 * s, cw * s * 1.24, s);
    layerCake(c, x, top - 8.4 * s, cw * s, ch * s, look);
  }
  // The glass: a cool sheen, slanting reflections, a brass frame.
  pane();
  c.fillStyle = light(c, x0, glass, x1, top, ['rgba(226,250,244,.3)', 'rgba(226,250,244,.05)', 'rgba(170,206,206,.16)']);
  c.fill();
  c.save();
  c.clip();
  for (const [fx, fw] of [[.06, .07], [.16, .022], [.62, .045]]) {
    poly(c, [[x0 + w * fx, top], [x0 + w * (fx + fw), top], [x0 + w * (fx + fw) + 34 * s, glass], [x0 + w * fx + 34 * s, glass]]);
    c.fillStyle = 'rgba(255,255,255,.2)';
    c.fill();
  }
  c.restore();
  const brass = light(c, 0, glass, 0, top, [GOLD[0], GOLD[1], GOLD[2]]);
  pane();
  c.strokeStyle = brass;
  c.lineWidth = 2.4 * s;
  c.stroke();
  c.fillStyle = brass;
  for (const fx of [.36, .68]) c.fillRect(x0 + w * fx - 1 * s, glass, 2 * s, top - glass);
  // The cabinet.
  c.beginPath();
  c.rect(x0, top + 5 * s, w, base - top - 5 * s);
  c.fillStyle = light(c, x0, top, x1, base, [WOOD[0], WOOD[1], WOOD[2], WOOD[3]]);
  c.fill();
  c.save();
  c.clip();
  grain(c, x0, top, w, base - top, 'bark', 601, 1.6);
  const n = Math.max(2, Math.round(w / (62 * s)));
  for (let i = 0; i < n; i++) {
    const px = x0 + w * i / n + 6 * s, pw = w / n - 12 * s, py = top + 12 * s, ph = base - top - 24 * s;
    c.beginPath();
    c.roundRect(px, py, pw, ph, 2.5 * s);
    c.fillStyle = `rgba(${SHADE},.16)`;
    c.fill();
    c.strokeStyle = 'rgba(58,32,30,.4)';
    c.lineWidth = 1.2 * s;
    c.stroke();
    c.beginPath();
    c.moveTo(px + 1.5 * s, py + ph);
    c.lineTo(px + pw, py + ph);
    c.lineTo(px + pw, py + 1.5 * s);
    c.strokeStyle = 'rgba(255,226,180,.3)';
    c.lineWidth = 1 * s;
    c.stroke();
    oval(c, px + pw / 2, py + ph * .5, 2.6 * s, 2.6 * s, light(c, px + pw / 2 - 3 * s, py + ph * .5 - 3 * s, px + pw / 2 + 3 * s, py + ph * .5 + 3 * s, [GOLD[0], GOLD[2]]));
  }
  bloom(c, x0 + w * .3, top + 8 * s, w * .5, 16 * s, [[0, '#ffe6b860'], [1, '#ffe6b800']]);
  c.fillStyle = light(c, 0, base - 9 * s, 0, base, [`rgba(${SHADE},0)`, `rgba(${SHADE},.5)`]);
  c.fillRect(x0, base - 9 * s, w, 9 * s);
  c.restore();
  // The marble top.
  c.beginPath();
  c.roundRect(x0 - 3 * s, top - 1 * s, w + 8 * s, 7.5 * s, 2.4 * s);
  c.fillStyle = light(c, 0, top - 1 * s, 0, top + 6.5 * s, ['#fffaf2', '#ecdfd2', '#c6b4aa']);
  c.fill();
  c.strokeStyle = 'rgba(150,130,130,.3)';
  c.lineWidth = .7 * s;
  c.beginPath();
  for (const fx of [.14, .4, .58, .86]) {
    c.moveTo(x0 + w * fx, top);
    c.quadraticCurveTo(x0 + w * fx + 6 * s, top + 3 * s, x0 + w * fx + 16 * s, top + 5.5 * s);
  }
  c.stroke();
}

function shelf(c, x0, x1, y, s) {
  c.beginPath();
  c.roundRect(x0, y, x1 - x0, 5 * s, 1.6 * s);
  c.fillStyle = light(c, 0, y, 0, y + 5 * s, [WOOD[0], WOOD[1], WOOD[3]]);
  c.fill();
  c.fillStyle = `rgba(${SHADE},.2)`;
  c.fillRect(x0 + 2 * s, y + 5 * s, x1 - x0 - 4 * s, 3 * s);
  for (const x of [x0 + 9 * s, x1 - 9 * s]) {
    c.beginPath();
    c.moveTo(x - 2 * s, y + 5 * s);
    c.lineTo(x + 2 * s, y + 5 * s);
    c.lineTo(x, y + 15 * s);
    c.closePath();
    c.fillStyle = GOLD[2];
    c.fill();
  }
}

const JAR_FILLS = [['#fbe3a8', '#e6b86c', '#b8844a'], ['#f8b4c0', '#e07e96', '#b25470'], ['#fff6e2', '#ecd6b4', '#c8a884'], ['#c8dc9a', '#9cb86a', '#6e8a48'], ['#a8684a', '#7a4632', '#4e2a20']];

// ── The floor ───────────────────────────────────────────────────────────────
// Mid tones throughout: a white belly, a cream coat and a grey back all stand clear of it.

const PAVING = {
  checker: { ground: ['#b8926c', '#aa8260', '#987256'], face: ['#dcb88e', '#d1aa80', '#c49c72', '#b68e66'], alt: ['#c89c76', '#bc8e6a', '#af805e', '#a07254'],
    row: [25, 74], wide: [1.16, 1.16], joint: 1.1, round: 2.5, grain: 'felt', grid: true, checker: true },
  marble: { ground: ['#b4927e', '#a68272', '#947266'], face: ['#c8a892', '#c3a28c', '#bd9c86', '#b89680'], alt: ['#bc9a86', '#b79480', '#b28e7a', '#ad8874'],
    row: [27, 80], wide: [1.16, 1.16], joint: .8, round: 1.5, grain: 'felt', grid: true, checker: true },
  terra: { ground: ['#b88a6a', '#aa7c60', '#986e58'], face: ['#dca882', '#d19a76', '#c48c6a', '#b57e60'],
    row: [22, 64], wide: [1.12, 1.12], joint: 1.7, round: 4, grain: 'felt', grid: true },
  plank: { ground: ['#b0845a', '#a27650', '#906848'], face: ['#be8c5c', '#b98758', '#b48254', '#af7d50'],
    row: [16, 44], wide: [2.4, 4.6], joint: .9, round: 1.5, grain: 'straw' },
  slab: { ground: ['#9ea088', '#90927c', '#828470'], face: ['#aeb094', '#a0a286', '#92947a', '#84866e'],
    row: [30, 92], wide: [.9, 1.6], joint: 1.7, round: 8, grain: 'felt' },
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
  // Rows of tiles (or boards, or slabs) laid in perspective: the rows grow and the
  // upright joints lean towards a point far behind the wall.
  const P = PAVING[v.floor], rand = materialRandom(v.seed + 7), depth = H - floor, cx = W / 2;
  c.fillStyle = light(c, W * .1, floor, W * .7, H, P.ground);
  c.fillRect(0, floor, W, depth);
  const face = light(c, W * .12, floor, W * .78, H, P.face), alt = P.alt && light(c, W * .12, floor, W * .78, H, P.alt);
  let y = floor, row = 0;
  while (y < H) {
    const t = (y - floor) / depth, s0 = nearness(y, floor, H);
    const rh = (P.row[0] + (P.row[1] - P.row[0]) * t) * u * (P.grid ? 1 : .86 + rand() * .28), s1 = nearness(y + rh, floor, H);
    const j = P.joint * u * (.7 + t * .5), unit = P.row[1] * u, half = W / 2 / s0 + unit * P.wide[1], step = unit * P.wide[0];
    let a = P.grid ? -Math.ceil(half / step) * step - (row % 2 && !P.checker ? step / 2 : 0) : -half - rand() * unit;
    while (a < half) {
      const w = unit * (P.wide[0] + rand() * (P.wide[1] - P.wide[0])), b = a + w, k = rand();
      roundPoly(c, [[cx + a * s0 + j, y + j], [cx + b * s0 - j, y + j], [cx + b * s1 - j, y + rh - j], [cx + a * s1 + j, y + rh - j]], P.round * u * (.6 + t * .5));
      c.fillStyle = P.checker && (Math.round(a / step) + row) & 1 ? alt : face;
      c.fill();
      c.fillStyle = k < .4 ? `rgba(255,244,216,${(k * .3).toFixed(3)})` : k < .75 ? `rgba(160,96,80,${((k - .4) * .22).toFixed(3)})` : `rgba(110,80,96,${((k - .75) * .32).toFixed(3)})`;
      c.fill();
      c.strokeStyle = 'rgba(255,250,232,.22)';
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
  // The morning lies warm over the middle of the floor; the far corners keep their shade.
  const depth = H - floor, rand = materialRandom(v.seed + 13);
  bloom(c, W * .4, floor + depth * .36, W * .8, depth * .6, [[0, '#fff0c048'], [.5, '#ffe6a824'], [1, '#ffe6a800']]);
  c.fillStyle = light(c, 0, H - 70 * u, 0, H, [`rgba(${SHADE},0)`, `rgba(${SHADE},.26)`]);
  c.fillRect(0, H - 70 * u, W, 70 * u);
  flush();
  yield;
  bloom(c, W * 1.04, H * 1.02, W * .72, depth * .62, [[0, `rgba(${SHADE},.42)`], [.55, `rgba(${SHADE},.17)`], [1, `rgba(${SHADE},0)`]]);
  bloom(c, -W * .06, H * 1.04, W * .6, depth * .46, [[0, `rgba(${SHADE},.34)`], [.55, `rgba(${SHADE},.14)`], [1, `rgba(${SHADE},0)`]]);
  bloom(c, W * 1.05, floor + depth * .3, W * .4, depth * .4, [[0, `rgba(${SHADE},.22)`], [1, `rgba(${SHADE},0)`]]);
  flush();
  yield;
  // Worn, paler patches where many feet have passed.
  for (let i = 0; i < 6; i++) {
    const x = W * (.12 + rand() * .76), y = floor + depth * (.12 + rand() * .8), r = (40 + rand() * 50) * u;
    bloom(c, x, y, r, r * .36, [[0, '#fff8e026'], [.6, '#fff8e010'], [1, '#fff8e000']]);
  }
  // The wall's own shade lies along its foot.
  c.fillStyle = light(c, 0, floor, 0, floor + 30 * u, [`rgba(${SHADE},.4)`, `rgba(${SHADE},.13)`, `rgba(${SHADE},0)`]);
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

function* sunPatch(c, quad, u, flush) {
  // The window lays its panes of light on the floor: four soft warm fields.
  const [a, b, d, e] = quad, at = (s, t) => [a[0] + (b[0] - a[0]) * s + (e[0] - a[0] + (d[0] - e[0] - b[0] + a[0]) * s) * t, a[1] + (b[1] - a[1]) * s + (e[1] - a[1] + (d[1] - e[1] - b[1] + a[1]) * s) * t];
  const xs = quad.map(p => p[0]), ys = quad.map(p => p[1]);
  c.save();
  blurReach(c, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), 4 * u);
  c.filter = `blur(${(4 * u).toFixed(1)}px)`;
  c.globalCompositeOperation = 'screen';
  c.fillStyle = 'rgba(255,232,176,.2)';
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    poly(c, [at(i * .5 + .03, j * .5 + .03), at(i * .5 + .47, j * .5 + .03), at(i * .5 + .47, j * .5 + .47), at(i * .5 + .03, j * .5 + .47)]);
    c.fill();
  }
  c.restore();
  flush();
  yield;
}

function* roundRug(c, x, y, rx, ry, u, seed, rings, flush, lace = 0) {
  // A round carpet: rings from the rim inwards, [size, colours]; `lace`: a scalloped edge.
  c.save();
  blurReach(c, x + 5 * u - rx * 1.03, y + 7 * u - ry * 1.04, x + 5 * u + rx * 1.03, y + 7 * u + ry * 1.04, 5 * u);
  c.filter = `blur(${(5 * u).toFixed(1)}px)`;
  oval(c, x + 5 * u, y + 7 * u, rx * 1.03, ry * 1.04, `rgba(${SHADE},.46)`);
  c.restore();
  flush();
  yield;
  if (lace) {
    const tone = light(c, x - rx, y - ry, x + rx, y + ry, rings[0][1]);
    for (let i = 0; i < lace; i++) {
      const a = i / lace * TAU;
      oval(c, x + Math.cos(a) * rx, y + Math.sin(a) * ry, rx * 3.6 / lace, ry * 3.6 / lace, tone);
    }
  }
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
    bloom(c, x + (rand() - .5) * rx * 1.3, y + (rand() - .5) * ry * 1.3, (34 + rand() * 30) * u, (14 + rand() * 12) * u, [[0, '#fff6e23a'], [.6, '#fff6e218'], [1, '#fff6e200']]);
  }
  bloom(c, x + rx * .5, y + ry * .6, rx * .7, ry * .6, [[0, `rgba(${SHADE},.2)`], [1, `rgba(${SHADE},0)`]]);
  grain(c, x - rx, y - ry, rx * 2, ry * 2, 'felt', seed, 1.6);
  c.restore();
}

function* runner(c, cx, y0, y1, w0, w1, u, seed, look, flush) {
  // A long carpet seen in the perspective of the floor: border, band, field and a row of rosettes.
  const rand = materialRandom(seed), h = y1 - y0;
  const X = (k, t) => cx + k * (w0 + (w1 - w0) * t) / 2, Y = (t) => y0 + h * t;
  const quad = (k, t0, t1) => poly(c, [[X(-k, t0), Y(t0)], [X(k, t0), Y(t0)], [X(k, t1), Y(t1)], [X(-k, t1), Y(t1)]]);
  c.save();
  const shade = [[X(-1, 0) + 2 * u, Y(0) + 3 * u], [X(1, 0) + 7 * u, Y(0) + 3 * u], [X(1, 1) + 9 * u, Y(1) + 9 * u], [X(-1, 1) + 1 * u, Y(1) + 9 * u]];
  blurReach(c, Math.min(...shade.map(p => p[0])), Y(0) + 3 * u, Math.max(...shade.map(p => p[0])), Y(1) + 9 * u, 5 * u);
  c.filter = `blur(${(5 * u).toFixed(1)}px)`;
  poly(c, shade);
  c.fillStyle = `rgba(${SHADE},.5)`;
  c.fill();
  c.restore();
  flush();
  yield;
  c.lineCap = 'round';
  for (const [t, len] of [[0, -6], [1, 9]]) {
    for (let k = -.985; k < 1; k += 5 * u / (t ? w1 : w0)) {
      const x = X(k, t), lean = (rand() - .5) * 2.4 * u;
      c.strokeStyle = rand() < .5 ? '#f6e6c4e0' : '#e0c8a0e0';
      c.lineWidth = 1.3 * u;
      c.beginPath();
      c.moveTo(x, Y(t));
      c.lineTo(x + lean + k * u, Y(t) + len * u * (.8 + rand() * .4));
      c.stroke();
    }
  }
  const tone = (t) => light(c, X(-1, 0), y0, X(1, 1), y1, t);
  quad(1, 0, 1);
  c.fillStyle = tone(look.border);
  c.fill();
  c.save();
  c.clip();
  quad(.93, .02, .98);
  c.fillStyle = tone(['#f8e4b4', '#eccf94', '#d8b47c']);
  c.fill();
  quad(.9, .028, .972);
  c.fillStyle = tone(look.band);
  c.fill();
  quad(.84, .045, .955);
  c.fillStyle = tone(look.field);
  c.fill();
  flush();
  yield;
  const n = look.rosettes || 3;
  for (let j = 0; j < n; j++) {
    const t = (j + .5) / n, wide = w0 + (w1 - w0) * t, mw = wide * .5, mh = Math.min(h * .5 / n, mw * .36) * (.8 + .2 * t), mx = X(0, t), my = Y(t);
    for (const [k, col] of [[1, look.border[1] + 'c0'], [.84, '#f8e4b4e0'], [.76, look.band[0] + 'd0'], [.62, look.field[0]]]) {
      c.beginPath();
      for (let i = 0; i <= 48; i++) {
        const a = i / 48 * TAU, lobe = 1 + .07 * Math.cos(a * 8);
        c.lineTo(mx + Math.cos(a) * mw / 2 * k * lobe, my + Math.sin(a) * mh * k * lobe);
      }
      c.closePath();
      c.fillStyle = col;
      c.fill();
    }
    oval(c, mx, my, mw * .08, mh * .16, '#f8e4b4');
  }
  for (let i = 0; i < 6; i++) {
    bloom(c, X((rand() - .5) * 1.3, rand()), Y(.1 + rand() * .8), (36 + rand() * 40) * u, (16 + rand() * 16) * u, [[0, '#fff6e23a'], [.6, '#fff6e218'], [1, '#fff6e200']]);
  }
  bloom(c, X(.7, .8), Y(.85), w1 * .4, h * .22, [[0, `rgba(${SHADE},.2)`], [1, `rgba(${SHADE},0)`]]);
  grain(c, X(-1, 1), y0, w1, h, 'felt', seed, 1.7);
  c.restore();
}

const SAGE = ['#a6c6b2', '#92b7a2', '#80a794', '#709786'];
const ROSE = ['#e4a8ac', '#d8969e', '#c98490', '#b87484'];
const HONEY = ['#ecc88c', '#e0b87c', '#d2a66e', '#c29662'];
const BLUE = ['#a4bece', '#90aec0', '#7e9eb2', '#6e8ea4'];
const MINT = ['#9cc8bc', '#88b8ac', '#76a89c', '#66988e'];
const LACE = ['#e8d4b2', '#d8c09a', '#c0a680'];
const BAND = ['#cc6a84', '#b85876', '#a04a6a'];
const RUGS = {
  shop: [[1, LACE], [.93, BAND], [.885, LACE], [.85, SAGE], [.47, ['#c6dccac0', '#b2cebac0']], [.43, SAGE]],
  store: [[1, LACE], [.93, ['#b07850', '#9c6842', '#865836']], [.885, LACE], [.85, SAGE], [.47, ['#c6dccac0', '#b2cebac0']], [.43, SAGE]],
  kitchen: [[1, LACE], [.93, ['#c8784c', '#b4683e', '#9c5834']], [.885, LACE], [.85, MINT], [.45, ['#b6dcd0c0', '#a2cec2c0']], [.41, MINT]],
  choco: [[1, LACE], [.93, ['#8a5a44', '#784a38', '#643c2e']], [.885, LACE], [.85, ROSE], [.47, ['#f0bcc0c0', '#e4aab0c0']], [.43, ROSE]],
  salon: [[1, LACE], [.93, ['#6fa4a0', '#5c9290', '#4c8080']], [.885, LACE], [.85, ROSE], [.47, ['#f0bcc0c0', '#e4aab0c0']], [.43, ROSE]],
  hall: [[1, LACE], [.93, ['#ecc468', '#d8a850', '#b88a40']], [.885, LACE], [.85, SAGE], [.47, ['#c6dccac0', '#b2cebac0']], [.43, SAGE]],
};
const RUNNERS_UNUSED = {
  salon: { border: ['#6fa4a0', '#5c9290', '#4c8080', '#3e6e70'], band: BAND, field: ROSE, rosettes: 2 },
  hall: { border: ['#cc6a84', '#b85876', '#a04a6a', '#8a3e5e'], band: ['#ecc468', '#d8a850', '#b88a40'], field: SAGE, rosettes: 3 },
};

function* crumbsOnFloor(c, W, H, floor, u, seed, flush) {
  // Small things that make a floor a floor: a few crumbs.
  const rand = materialRandom(seed), depth = H - floor;
  for (let i = 0; i < 26; i++) {
    const t = rand(), x = rand() * W, y = floor + 10 * u + depth * t, r = (.7 + rand() * 1.2) * (.6 + t) * u;
    oval(c, x + r * .3, y + r * .35, r, r * .55, `rgba(${SHADE},.2)`);
    oval(c, x, y, r, r * .68, i % 3 ? '#f6e2b4c0' : '#c09868b0');
  }
}

// The whole room: wall, its furniture and the floor. Also the little picture of
// the world in the level select (scene 0).
export function drawBakery(c, W, H, top, floor, u, scene = 0) {
  for (const step of bakerySteps(c, W, H, top, floor, u, scene, false)) { /* paint the preview */ }
}

// The room in short steps, in the same order as one paint (a level start spreads them over
// frames, see Bakery.buildArt). `stepped`: each step rasterizes what it drew (see settle).
export function* bakerySteps(c, W, H, top, floor, u, scene = 0, stepped = true) {
  const v = SCENES[scene], wall = floor - top, s = clamp(wall / 169, .14, 1.5);
  const m = (fx) => W * (v.mirror ? 1 - fx : fx);
  const flush = () => { if (stepped) settle(c.canvas); };
  const skirting = (tones = ['#fff6e0', '#ead8ba', '#bfa488']) => { c.fillStyle = light(c, 0, floor - 8 * s, 0, floor, tones); c.fillRect(0, floor - 8 * s, W, 8 * s); };
  if (v.kind === 'shop') {
    yield* paperWall(c, W, top, floor, s, v, flush);
    skirting();
    counter(c, 9 * s, m(.47), floor, s);
  } else if (v.kind === 'salon') {
    yield* paperWall(c, W, top, floor, s, v, flush);
    skirting();
    yield* salonWall(c, W, top, floor, s, m, flush);
  } else if (v.kind === 'store') {
    yield* boardWall(c, W, top, floor, s, v, flush);
    yield* storeWall(c, W, top, floor, s, m, flush);
  } else if (v.kind === 'choco') {
    yield* tileWall(c, W, top, floor, s, v, flush);
    skirting(['#e6d8c8', '#bfae9e', '#8e7e78']);
    yield* chocoWall(c, W, top, floor, s, m, flush);
  } else if (v.kind === 'kitchen') {
    yield* tileWall(c, W, top, floor, s, v, flush);
    skirting(['#d9b892', '#b08e6e', '#86684e']);
    yield* kitchenWall(c, W, top, floor, s, m, v, flush);
  } else {
    yield* paperWall(c, W, top, floor, s, v, flush);
    skirting();
    yield* hallWall(c, W, top, floor, s, m, flush);
  }
  flush();
  yield;

  yield* paving(c, W, H, floor, u, v, flush);
  flush();
  yield;
  const depth = H - floor;
  // On a wide screen the home stands beside the play floor: carpets keep to the free part.
  const beside = W > H, low = H < 500 && W > 500, free = beside ? W - Math.min(W * .44, 178 * u) - 44 * u : W;
  const [fx, fy, k, tall] = low && v.lowRug || beside && v.wideRug || v.rug || [0, 0, 0, 0];
  const rx = Math.min(free * .385, 240 * u) * k, ry = Math.min(depth * tall, rx * .62);
  if (k) yield* roundRug(c, v.mirror ? W - fx * free : fx * free, floor + depth * fy, rx, ry, u, 86, RUGS[v.kind], flush, Math.round(32 * Math.sqrt(k)));
  flush();
  yield;
  yield* floorLight(c, W, H, floor, u, v, flush);
  flush();
  yield;
  if (v.kind === 'shop' || v.kind === 'hall' || v.kind === 'salon') {
    const x = m(.3), d = v.mirror ? -1 : 1;
    yield* sunPatch(c, [[x - d * 60 * u, floor + 16 * u], [x + d * 30 * u, floor + 16 * u], [x + d * 96 * u, floor + depth * .2], [x - d * 22 * u, floor + depth * .2]], u, flush);
  }
  yield* crumbsOnFloor(c, W, H, floor, u, v.seed + 17, flush);
  flush();
  yield;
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

function morningWindow(c, x, base, w, h, seed) {
  // A tall window in a cream frame: the early sky, the sun still low, sheer curtains tied back.
  const rand = materialRandom(seed);
  glow(c, x, base - h * .5, w * 1.3, h * .8, [[0, '#fff6d040'], [.6, '#fff0c018'], [1, '#fff0c000']]);
  archPath(c, x, base, w, h, -w * .11);
  c.fillStyle = light(c, x - w, base - h, x + w * .6, base, ['#fffdf4', '#f4e8d2', '#d9c4a8', '#b89e86']);
  c.fill();
  archPath(c, x, base, w, h);
  c.fillStyle = light(c, 0, base - h, 0, base, ['#8cc4ea', '#b9def2', '#f6eccc', '#ffdca4']);
  c.fill();
  c.save();
  c.clip();
  bloom(c, x - w * .16, base - h * .24, w * .7, h * .4, [[0, '#fffbe0f0'], [.3, '#fff0b890'], [1, '#ffe6a000']]);
  for (let i = 0; i < 3; i++) {
    bloom(c, x + (rand() - .5) * w * .8, base - h * (.52 + rand() * .34), w * (.22 + rand() * .16), h * .05, [[0, '#ffffffd0'], [.6, '#ffffff60'], [1, '#ffffff00']]);
  }
  // The roofs across the street.
  c.beginPath();
  c.moveTo(x - w, base);
  c.lineTo(x - w, base - h * .12);
  for (let i = 0; i <= 6; i++) c.lineTo(x - w * .5 + w * i / 6, base - h * (.09 + (i % 2) * .09));
  c.lineTo(x + w, base);
  c.closePath();
  c.fillStyle = light(c, 0, base - h * .2, 0, base, ['#cdbacb', '#b8a0b8']);
  c.fill();
  c.strokeStyle = light(c, x - w * .04, 0, x + w * .04, 0, ['#fffdf4', '#e6d6bc', '#c4ac90']);
  c.lineWidth = w * .06;
  c.beginPath();
  c.moveTo(x, base);
  c.lineTo(x, base - h);
  c.moveTo(x - w * .5, base - h * .38);
  c.lineTo(x + w * .5, base - h * .38);
  c.moveTo(x - w * .5, base - h * .68);
  c.lineTo(x + w * .5, base - h * .68);
  c.stroke();
  for (const d of [-1, 1]) {
    c.beginPath();
    c.moveTo(x + d * w * .52, base - h);
    c.lineTo(x + d * w * .08, base - h);
    c.bezierCurveTo(x + d * w * .16, base - h * .62, x + d * w * .42, base - h * .52, x + d * w * .44, base - h * .36);
    c.bezierCurveTo(x + d * w * .36, base - h * .22, x + d * w * .34, base - h * .1, x + d * w * .36, base);
    c.lineTo(x + d * w * .52, base);
    c.closePath();
    c.fillStyle = light(c, x + d * w * .5, 0, x + d * w * .1, 0, ['rgba(255,255,255,.94)', 'rgba(255,250,240,.76)', 'rgba(255,246,230,.52)']);
    c.fill();
    c.strokeStyle = 'rgba(190,160,150,.3)';
    c.lineWidth = Math.max(.5, w * .012);
    for (const k of [.2, .3, .4]) {
      c.beginPath();
      c.moveTo(x + d * w * k, base - h);
      c.quadraticCurveTo(x + d * w * (k + .08), base - h * .62, x + d * w * .43, base - h * .37);
      c.stroke();
    }
    oval(c, x + d * w * .44, base - h * .36, w * .035, w * .05, PINK[2]);
  }
  archPath(c, x + w * .06, base + h * .05, w, h);
  c.strokeStyle = 'rgba(70,50,70,.2)';
  c.lineWidth = w * .1;
  c.stroke();
  c.restore();
  c.beginPath();
  c.roundRect(x - w * .68, base - h * .01, w * 1.36, h * .06, h * .014);
  c.fillStyle = light(c, 0, base, 0, base + h * .06, ['#fffdf4', '#e9dac0', '#bfa88e']);
  c.fill();
}

function* salonWall(c, W, top, floor, s, m, flush) {
  // The window the cake carousel stands in front of.
  morningWindow(c, m(.27), floor - 22 * s, 98 * s, 84 * s, 31);
  flush();
  yield;
}

function flourSack(c, x, base, w, h, seed) {
  // A plump linen sack tied at the neck, our seed stencilled on it.
  bloom(c, x + w * .1, base - 2, w * .64, h * .13, [[0, `rgba(${SHADE},.4)`], [1, `rgba(${SHADE},0)`]]);
  const linen = light(c, x - w * .5, base - h, x + w * .5, base, ['#fbf0d8', '#ecdcbc', '#d0b896', '#ae947a']);
  c.beginPath();
  c.moveTo(x - w * .24, base - h * .78);
  c.bezierCurveTo(x - w * .36, base - h * 1.04, x + w * .36, base - h * 1.04, x + w * .24, base - h * .78);
  c.closePath();
  c.fillStyle = linen;
  c.fill();
  c.beginPath();
  c.moveTo(x - w * .42, base);
  c.bezierCurveTo(x - w * .58, base - h * .3, x - w * .5, base - h * .72, x - w * .2, base - h * .8);
  c.lineTo(x + w * .2, base - h * .8);
  c.bezierCurveTo(x + w * .5, base - h * .72, x + w * .58, base - h * .3, x + w * .42, base);
  c.closePath();
  c.fillStyle = linen;
  c.fill();
  c.save();
  c.clip();
  grain(c, x - w, base - h, w * 2, h, 'straw', seed, 1.4);
  for (const k of [-.2, .08, .26]) {
    c.beginPath();
    c.moveTo(x + w * k, base - h * .78);
    c.quadraticCurveTo(x + w * k * 1.6, base - h * .4, x + w * k * 1.3, base);
    c.strokeStyle = 'rgba(130,100,80,.2)';
    c.lineWidth = w * .03;
    c.stroke();
  }
  seedShape(c, x, base - h * .38, w * .1, ['#8aa2c0', '#6c88aa', '#58749a', '#48648a']);
  bloom(c, x + w * .44, base - h * .2, w * .4, h * .6, [[0, `rgba(${SHADE},.34)`], [1, `rgba(${SHADE},0)`]]);
  c.restore();
  c.strokeStyle = '#a8804c';
  c.lineWidth = Math.max(1, w * .05);
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x - w * .2, base - h * .8);
  c.lineTo(x + w * .2, base - h * .8);
  c.stroke();
}

function* storeWall(c, W, top, floor, s, m, flush) {
  // One long shelf of tall jars, two sacks of flour under it.
  c.fillStyle = light(c, 0, floor - 9 * s, 0, floor, [WOOD[1], WOOD[2], WOOD[3]]);
  c.fillRect(0, floor - 9 * s, W, 9 * s);
  const a = Math.min(m(.04), m(.47)), b = Math.max(m(.04), m(.47)), y = floor - 58 * s;
  shelf(c, a, b, y, s);
  for (const [fx, w, h, k] of [[.17, 27, 40, 0], [.5, 31, 44, 1], [.83, 26, 38, 3]]) jar(c, a + (b - a) * fx, y, w * s, h * s, JAR_FILLS[k], 50 + k);
  flush();
  yield;
  flourSack(c, a + (b - a) * .27, floor + 5 * s, 54 * s, 44 * s, 61);
  flourSack(c, a + (b - a) * .7, floor + 6 * s, 46 * s, 37 * s, 62);
  flush();
  yield;
}

function chocoTable(c, x, floor, s) {
  // The work table: a marble top, on it a copper pot brimming with chocolate and a board of pralines.
  const w = 126 * s, top = floor - 46 * s;
  bloom(c, x + 6 * s, floor - 14 * s, w * .56, 40 * s, [[0, 'rgba(30,34,60,.34)'], [1, 'rgba(30,34,60,0)']]);
  for (const d of [-1, 1]) {
    c.beginPath();
    c.roundRect(x + d * w * .42 - 4 * s, top + 6 * s, 8 * s, floor - top - 2 * s, 2 * s);
    c.fillStyle = light(c, x + d * w * .42 - 4 * s, 0, x + d * w * .42 + 4 * s, 0, [WOOD[1], WOOD[2], WOOD[3]]);
    c.fill();
  }
  c.fillStyle = light(c, 0, top + 5 * s, 0, top + 17 * s, [WOOD[1], WOOD[3]]);
  c.fillRect(x - w * .44, top + 5 * s, w * .88, 12 * s);
  c.beginPath();
  c.roundRect(x - w / 2, top - 1 * s, w, 7 * s, 2.2 * s);
  c.fillStyle = light(c, 0, top - s, 0, top + 6 * s, ['#fffaf2', '#ecdfd2', '#c6b4aa']);
  c.fill();
  const px = x - w * .15, pw = 58 * s, ph = 35 * s, base = top - 1 * s;
  glow(c, px, base - ph * .6, pw * 1.1, ph * 1.3, [[0, '#ffd09a40'], [.6, '#f0a05c18'], [1, '#f0a05c00']]);
  c.strokeStyle = light(c, 0, base - ph, 0, base - ph * .4, [COPPER[1], COPPER[3]]);
  c.lineWidth = 3 * s;
  for (const d of [-1, 1]) {
    c.beginPath();
    c.arc(px + d * pw * .52, base - ph * .64, 5.4 * s, 0, TAU);
    c.stroke();
  }
  c.beginPath();
  c.moveTo(px - pw / 2, base - ph);
  c.lineTo(px - pw * .46, base - 4 * s);
  c.quadraticCurveTo(px - pw * .44, base, px - pw * .36, base);
  c.lineTo(px + pw * .36, base);
  c.quadraticCurveTo(px + pw * .44, base, px + pw * .46, base - 4 * s);
  c.lineTo(px + pw / 2, base - ph);
  c.closePath();
  c.fillStyle = light(c, px - pw / 2, 0, px + pw / 2, 0, [COPPER[1], COPPER[0], COPPER[1], COPPER[2], COPPER[3]]);
  c.fill();
  c.save();
  c.clip();
  const rand = materialRandom(71);
  for (let i = 0; i < 26; i++) oval(c, px - pw / 2 + rand() * pw, base - rand() * ph, 2.2 * s, 1.6 * s, rand() < .5 ? '#fff0d038' : '#7a403024');
  bloom(c, px - pw * .22, base - ph * .5, pw * .12, ph * .5, [[0, '#fff6dcb0'], [1, '#fff6dc00']]);
  c.restore();
  oval(c, px, base - ph, pw / 2, pw * .13, light(c, px - pw / 2, 0, px + pw / 2, 0, [COPPER[0], COPPER[1], COPPER[2]]));
  oval(c, px, base - ph, pw * .455, pw * .106, light(c, px - pw / 2, base - ph - 6 * s, px + pw / 2, base - ph + 6 * s, ['#8a5438', '#5a3224', '#3a1e18']));
  c.beginPath();
  c.ellipse(px - pw * .06, base - ph - .6 * s, pw * .24, pw * .05, 0, Math.PI * .9, Math.PI * 1.9);
  c.strokeStyle = '#c08c68b0';
  c.lineWidth = 1.6 * s;
  c.lineCap = 'round';
  c.stroke();
  // (a run of chocolate over the rim, a wooden spoon standing in the pot)
  c.beginPath();
  c.moveTo(px + pw * .2, base - ph + pw * .1);
  c.bezierCurveTo(px + pw * .2, base - ph * .5, px + pw * .29, base - ph * .5, px + pw * .29, base - ph + pw * .08);
  c.closePath();
  c.fillStyle = '#4a281e';
  c.fill();
  c.strokeStyle = light(c, px, base - ph - 34 * s, px + pw * .5, base - ph, ['#e6c08c', '#b08858']);
  c.lineWidth = 3.6 * s;
  c.beginPath();
  c.moveTo(px - pw * .1, base - ph);
  c.lineTo(px - pw * .36, base - ph - 30 * s);
  c.stroke();
  const bx = x + w * .27;
  c.beginPath();
  c.roundRect(bx - 24 * s, base - 4 * s, 48 * s, 4.4 * s, 1.6 * s);
  c.fillStyle = light(c, 0, base - 4 * s, 0, base, ['#e8c896', '#b48c5c']);
  c.fill();
  const tones = [DARK, ['#c89a70', '#a0704c', '#784e34', '#573624'], ['#fff6e2', '#f0dcb8', '#d0b48c', '#b0946c'], DARK, ['#c89a70', '#a0704c', '#784e34', '#573624']];
  for (const [i, [dx, dy]] of [[-15, 0], [0, 0], [15, 0], [-7.5, -9], [7.5, -9]].entries()) {
    const cx = bx + dx * s, cy = base - 4 * s + dy * s, t = tones[i];
    c.beginPath();
    c.ellipse(cx, cy, 7 * s, 9.5 * s, 0, Math.PI, 0);
    c.closePath();
    c.fillStyle = light(c, cx - 7 * s, cy - 9 * s, cx + 7 * s, cy, [t[0], t[1], t[2]]);
    c.fill();
    oval(c, cx - 2.4 * s, cy - 6 * s, 1.8 * s, 1.2 * s, '#ffffff90');
  }
}

function* chocoWall(c, W, top, floor, s, m, flush) {
  chocoTable(c, m(.24), floor + 4 * s, s);
  flush();
  yield;
}

function oven(c, x, floor, s) {
  // The baker's oven: cream enamel, an iron door with a window, the fire and three buns behind it.
  const w = 122 * s, h = 76 * s, l = x - w / 2, top = floor - h;
  glow(c, x, floor - h * .4, w * .95, h * .9, [[0, '#ffc97a48'], [.5, '#f0985a1c'], [1, '#f0985a00']]);
  // (the broad dark flue behind it: the brass bell hangs in front of this)
  c.fillStyle = light(c, x - 21 * s, 0, x + 21 * s, 0, ['#857478', '#5e4e56', '#463a42']);
  c.fillRect(x - 21 * s, top - 100 * s, 42 * s, 102 * s);
  c.beginPath();
  c.roundRect(l, top, w, h + 2 * s, [10 * s, 10 * s, 0, 0]);
  c.fillStyle = light(c, l, top, l + w, floor, ['#fff4dc', '#eedcbc', '#d0b898', '#aa9078']);
  c.fill();
  c.save();
  c.clip();
  bloom(c, l + w * .25, top + h * .15, w * .4, h * .3, [[0, '#ffffff70'], [1, '#ffffff00']]);
  bloom(c, l + w, floor, w * .5, h * .7, [[0, `rgba(${SHADE},.4)`], [1, `rgba(${SHADE},0)`]]);
  c.fillStyle = light(c, 0, floor - 6 * s, 0, floor + 2 * s, ['#6a5a5e', '#43363c']);
  c.fillRect(l, floor - 5 * s, w, 8 * s);
  c.restore();
  c.beginPath();
  c.roundRect(l - 4 * s, top - 4 * s, w + 8 * s, 8 * s, 3 * s);
  c.fillStyle = light(c, 0, top - 4 * s, 0, top + 4 * s, ['#9a8c90', '#5a4c52', '#3c3238']);
  c.fill();
  const dw = w * .62, dh = h * .7, db = floor - 13 * s;
  archPath(c, x, db, dw, dh);
  c.fillStyle = light(c, x - dw / 2, db - dh, x + dw / 2, db, ['#7c6c70', '#52444a', '#3a2e34']);
  c.fill();
  archPath(c, x, db - 7 * s, dw, dh - 7 * s, 7 * s);
  c.fillStyle = light(c, 0, db - dh, 0, db, ['#5a2c20', '#b85a26', '#f6a43c', '#ffdc7c']);
  c.fill();
  c.save();
  c.clip();
  bloom(c, x, db - 9 * s, dw * .5, dh * .5, [[0, '#fff2b0f0'], [.5, '#ffb84ea0'], [1, '#f0782e00']]);
  c.fillStyle = '#4a2a20';
  c.fillRect(x - dw / 2, db - 21 * s, dw, 1.8 * s);
  for (const k of [-1, 0, 1]) {
    const bx = x + k * dw * .23;
    c.beginPath();
    c.ellipse(bx, db - 21 * s, 9.6 * s, 9.4 * s, 0, Math.PI, 0);
    c.closePath();
    c.fillStyle = light(c, bx - 9 * s, db - 31 * s, bx + 9 * s, db - 21 * s, ['#ffe9a8', '#e8a850', '#a8642c']);
    c.fill();
    oval(c, bx - 3 * s, db - 27 * s, 3 * s, 1.6 * s, '#fff6d0a0');
  }
  poly(c, [[x - dw * .3, db], [x - dw * .18, db], [x + dw * .02, db - dh], [x - dw * .1, db - dh]]);
  c.fillStyle = 'rgba(255,255,255,.14)';
  c.fill();
  c.restore();
  c.beginPath();
  c.roundRect(x - 25 * s, db + 3 * s, 50 * s, 5 * s, 2.5 * s);
  c.fillStyle = light(c, 0, db + 3 * s, 0, db + 8 * s, [GOLD[0], GOLD[1], GOLD[3]]);
  c.fill();
  for (const d of [-1, 1]) oval(c, x + d * w * .4, top + 13 * s, 4 * s, 4 * s, light(c, x + d * w * .4 - 4 * s, top + 9 * s, x + d * w * .4 + 4 * s, top + 17 * s, [GOLD[0], GOLD[1], GOLD[3]]));
}

function* kitchenWall(c, W, top, floor, s, m, v, flush) {
  const [fx, dx, dy] = v.bell, x = W * fx, bx = x + dx * s, by = floor - dy * s;
  oven(c, x, floor + 3 * s, s);
  flush();
  yield;
  // The hook the bell hangs from (the bell itself swings: it is drawn live).
  c.strokeStyle = light(c, 0, by - 16 * s, 0, by, [GOLD[1], GOLD[3]]);
  c.lineWidth = 2.6 * s;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(bx, by - 8 * s);
  c.lineTo(bx, by + 1 * s);
  c.stroke();
  oval(c, bx, by - 8 * s, 3.4 * s, 3.4 * s, GOLD[1]);
  flush();
  yield;
}

function rose(c, x, y, r) {
  oval(c, x, y, r, r * .86, light(c, x - r, y - r, x + r, y + r, [PINK[0], PINK[1], PINK[3]]));
  c.strokeStyle = PINK[3] + 'b0';
  c.lineWidth = Math.max(.5, r * .16);
  c.beginPath();
  c.arc(x, y, r * .55, .4, 4.6);
  c.arc(x + r * .1, y, r * .25, 3.4, 7.4);
  c.stroke();
}

function weddingCake(c, x, floor, s) {
  // The wedding cake on its table: three tiers of white icing, pearls, roses.
  const tw = 126 * s, top = floor - 40 * s, n = 7, hem = top + 21 * s;
  bloom(c, x + 6 * s, floor - 2 * s, tw * .6, 10 * s, [[0, `rgba(${SHADE},.36)`], [1, `rgba(${SHADE},0)`]]);
  // (the cloth hangs half way: below it the table stands on four turned legs, the back pair in shade)
  const leg = (lx, foot, tones) => {
    c.beginPath();
    c.moveTo(lx - 3.4 * s, hem - 2 * s);
    c.lineTo(lx + 3.4 * s, hem - 2 * s);
    c.bezierCurveTo(lx + 3.6 * s, hem + 5 * s, lx + 1.6 * s, hem + 7 * s, lx + 1.7 * s, (hem + foot) / 2);
    c.bezierCurveTo(lx + 1.8 * s, foot - 7 * s, lx + 3.2 * s, foot - 4 * s, lx + 3 * s, foot);
    c.lineTo(lx - 3 * s, foot);
    c.bezierCurveTo(lx - 3.2 * s, foot - 4 * s, lx - 1.8 * s, foot - 7 * s, lx - 1.7 * s, (hem + foot) / 2);
    c.bezierCurveTo(lx - 1.6 * s, hem + 7 * s, lx - 3.6 * s, hem + 5 * s, lx - 3.4 * s, hem - 2 * s);
    c.closePath();
    c.fillStyle = light(c, lx - 3.4 * s, 0, lx + 3.4 * s, 0, tones);
    c.fill();
  };
  for (const d of [-1, 1]) leg(x + d * tw * .31, floor - 2 * s, ['#c9b2a4', '#ad9488', '#8a7268']);
  for (const d of [-1, 1]) {
    oval(c, x + d * tw * .42 + 1.5 * s, floor + 3.2 * s, 6.5 * s, 2 * s, `rgba(${SHADE},.42)`);
    leg(x + d * tw * .42, floor + 3 * s, ['#fffaf4', '#eadbd2', '#b89ca8']);
    oval(c, x + d * tw * .42, hem + 1.5 * s, 4.4 * s, 1.6 * s, GOLD[1]);
  }
  c.beginPath();
  c.moveTo(x - tw / 2, top);
  c.lineTo(x + tw / 2, top);
  c.lineTo(x + tw * .51, hem);
  for (let i = n; i > 0; i--) {
    const a = x - tw * .51 + tw * 1.02 * i / n, b = x - tw * .51 + tw * 1.02 * (i - 1) / n;
    c.quadraticCurveTo((a + b) / 2, hem + 7 * s, b, hem);
  }
  c.closePath();
  c.fillStyle = light(c, x - tw / 2, top, x + tw / 2, hem, ['#fffaf4', '#f6e6e0', '#dcc4c6', '#b89ca8']);
  c.fill();
  c.save();
  c.clip();
  for (let i = 0; i <= n; i++) {
    const px = x - tw * .51 + tw * 1.02 * i / n;
    c.fillStyle = light(c, px - 6 * s, 0, px + 6 * s, 0, ['rgba(150,110,130,0)', 'rgba(150,110,130,.2)', 'rgba(150,110,130,0)']);
    c.fillRect(px - 6 * s, top, 12 * s, hem - top + 10 * s);
  }
  for (let px = x - tw * .5; px < x + tw * .51; px += 5 * s) oval(c, px, hem - 3 * s, 1.5 * s, 1.5 * s, '#ffffffc0');
  c.restore();
  c.fillStyle = '#ffffffd0';
  c.fillRect(x - tw / 2, top, tw, 1.6 * s);
  oval(c, x, top + 1 * s, 50 * s, 6.4 * s, light(c, x - 50 * s, 0, x + 50 * s, 0, [GOLD[1], GOLD[0], GOLD[1], GOLD[2]]));
  const fondant = ['#fffdf8', '#ffffff', '#ecdcd8', '#c6aeb4'], tiers = [[82, 20], [60, 18], [40, 16]];
  let base = top + 3 * s;
  for (const [i, [w, h]] of tiers.entries()) {
    const ry = w * s * .14, y1 = base - ry, y0 = y1 - h * s;
    layerCake(c, x, base, w * s, h * s, { sponge: fondant, glaze: ['#ffffff', '#fbf2ea', '#e6d6d2'], layers: 1, drip: 0, smooth: true, seed: 30 + i });
    // (swags of pink piping, pearls round the foot)
    c.strokeStyle = PINK[2];
    c.lineWidth = 1.3 * s;
    c.beginPath();
    for (let k = 0; k < 4; k++) {
      const a0 = Math.PI * (.94 - .22 * k), a1 = Math.PI * (.94 - .22 * (k + 1));
      const xa = x + Math.cos(a0) * w * s / 2, xb = x + Math.cos(a1) * w * s / 2, ya = y0 + Math.sin(a0) * ry + 3 * s, yb = y0 + Math.sin(a1) * ry + 3 * s;
      c.moveTo(xa, ya);
      c.quadraticCurveTo((xa + xb) / 2, Math.max(ya, yb) + h * s * .42, xb, yb);
    }
    c.stroke();
    for (let k = 0; k <= 10; k++) {
      const a = Math.PI * (.05 + .9 * k / 10);
      oval(c, x + Math.cos(a) * w * s / 2, y1 + Math.sin(a) * ry, 1.9 * s, 1.9 * s, k % 2 ? '#ffffff' : PINK[1]);
    }
    if (i < 2) {
      const next = tiers[i + 1][0] * s;
      for (const d of [-1, 1]) rose(c, x + d * next * .46, y0 + ry * .3, 5 * s);
      base = y0 + next * .14;
    } else {
      for (const d of [-1, 1]) oval(c, x + d * 7 * s, y0 - 3 * s, 5 * s, 2.6 * s, '#8fb07a');
      rose(c, x, y0 - 5 * s, 7.4 * s);
    }
  }
}

function* hallWall(c, W, top, floor, s, m, flush) {
  weddingCake(c, m(.25), floor + 4 * s, s);
  flush();
  yield;
}

// ── The home: a little cake house ───────────────────────────────────────────
// A cake of two tiers with the middle left open: the hamsters sit on the bottom tier,
// under a roof of sponge and pink icing held up by two wafer rolls.

const HOUSE_TOP = 40, HOUSE_SIDE = 14, HOUSE_H = 1.36;

function waferRoll(c, x, y0, y1, w) {
  c.beginPath();
  c.roundRect(x - w / 2, y0, w, y1 - y0, w * .3);
  c.fillStyle = light(c, x - w / 2, 0, x + w / 2, 0, ['#fbe2aa', '#f0c884', '#d6a460', '#b07e48']);
  c.fill();
  c.save();
  c.clip();
  c.strokeStyle = 'rgba(150,92,44,.4)';
  c.lineWidth = w * .12;
  c.beginPath();
  for (let y = y0 - w; y < y1; y += w * .62) {
    c.moveTo(x - w / 2, y + w * .5);
    c.lineTo(x + w / 2, y);
  }
  c.stroke();
  c.fillStyle = 'rgba(255,250,230,.3)';
  c.fillRect(x - w * .28, y0, w * .16, y1 - y0);
  c.restore();
}

function houseBack(c, w, h) {
  // The cake board.
  oval(c, w * .5, h * 1.2, w * .56, h * .13, light(c, 0, h * 1.07, w, h * 1.33, ['#fffaf0', '#f1e2ca', '#cdb69c']));
  c.beginPath();
  c.ellipse(w * .5, h * 1.195, w * .535, h * .112, 0, 0, TAU);
  c.strokeStyle = GOLD[1] + 'a0';
  c.lineWidth = 1.2;
  c.stroke();
  // Inside: dark chocolate sponge and a warm lamp.
  c.beginPath();
  c.roundRect(w * .05, h * .08, w * .9, h * .94, w * .03);
  c.fillStyle = light(c, w * .1, h * .1, w * .9, h, ['#a06c4a', '#84563c', '#684030', '#523028']);
  c.fill();
  c.save();
  c.clip();
  // (the walls are wafer: a waffle of fine squares)
  const cell = w * .075;
  for (const d of [1, -1]) {
    c.beginPath();
    for (let x = -w; x < w * 2; x += cell) { c.moveTo(x, h * .08); c.lineTo(x + d * h, h * 1.08); }
    c.strokeStyle = 'rgba(52,26,20,.3)';
    c.lineWidth = w * .012;
    c.stroke();
    c.translate(w * .008, w * .006);
    c.strokeStyle = 'rgba(255,214,160,.2)';
    c.lineWidth = w * .007;
    c.stroke();
    c.translate(-w * .008, -w * .006);
  }
  grain(c, 0, 0, w, h, 'felt', 401, 1.4);
  bloom(c, w * .46, h * .5, w * .4, h * .36, [[0, '#ffe2a890'], [.6, '#f6b46830'], [1, '#f6b46800']]);
  c.fillStyle = light(c, 0, h * .08, 0, h * .4, ['rgba(40,18,16,.55)', 'rgba(40,18,16,0)']);
  c.fillRect(0, h * .08, w, h * .32);
  c.restore();
  // A little heart of a window in the back wall, the morning behind it.
  const hx = w * .5, hy = h * .44, hr = h * .1;
  c.beginPath();
  c.moveTo(hx, hy + hr * 1.1);
  c.bezierCurveTo(hx - hr * 2.1, hy - hr * .3, hx - hr * .9, hy - hr * 1.7, hx, hy - hr * .5);
  c.bezierCurveTo(hx + hr * .9, hy - hr * 1.7, hx + hr * 2.1, hy - hr * .3, hx, hy + hr * 1.1);
  c.fillStyle = light(c, hx - hr, hy - hr, hx + hr, hy + hr, ['#fffbe0', '#ffe6a8', '#f6c27a']);
  c.fill();
  c.strokeStyle = '#4a2a20';
  c.lineWidth = Math.max(1, w * .012);
  c.stroke();
  // The floor inside: a layer of cream to sit on.
  c.beginPath();
  c.roundRect(w * .05, h * .79, w * .9, h * .25, h * .07);
  c.fillStyle = light(c, w * .1, h * .79, w * .8, h * 1.04, ['#fff8e6', '#f6e4c6', '#dcc2a6']);
  c.fill();
  c.save();
  c.clip();
  for (const fx of [.26, .5, .76]) bloom(c, w * fx, h * .91, w * .1, h * .05, [[0, '#b99c8440'], [1, '#b99c8400']]);
  c.restore();
}

function houseFront(c, w, h, u) {
  const rand = materialRandom(403);
  // The bottom tier: chocolate sponge with a line of cream, shells of cream along its top.
  c.beginPath();
  c.roundRect(w * .02, h * .955, w * .96, h * .31, [h * .03, h * .03, h * .08, h * .08]);
  c.fillStyle = light(c, w * .1, h * .96, w * .8, h * 1.27, [CHOC[0], CHOC[1], CHOC[2], CHOC[3]]);
  c.fill();
  c.save();
  c.clip();
  grain(c, 0, h * .95, w, h * .33, 'felt', 402, 2.2);
  for (let i = 0; i < 90; i++) oval(c, w * rand(), h * (.96 + rand() * .3), (.5 + rand()) * u, (.4 + rand() * .5) * u, rand() < .5 ? 'rgba(40,20,16,.3)' : 'rgba(255,224,190,.2)');
  c.fillStyle = light(c, 0, h * 1.085, 0, h * 1.125, [CREAM[0], CREAM[2]]);
  c.fillRect(0, h * 1.085, w, h * .04);
  c.fillStyle = 'rgba(40,20,16,.26)';
  c.fillRect(0, h * 1.125, w, 1.2 * u);
  bloom(c, w * .28, h * 1.0, w * .32, h * .09, [[0, '#ffd8b060'], [1, '#ffd8b000']]);
  bloom(c, w * .92, h * 1.24, w * .34, h * .2, [[0, 'rgba(30,14,14,.5)'], [1, 'rgba(30,14,14,0)']]);
  c.restore();
  const n = 11;
  for (let i = 0; i < n; i++) {
    const x = w * (.06 + .88 * (i + .5) / n), rr = w * .88 / n * .58;
    oval(c, x, h * .972, rr, h * .04, light(c, x - rr, h * .93, x + rr, h * 1.01, ['#ffffff', CREAM[1], CREAM[2]]));
    oval(c, x - rr * .3, h * .96, rr * .3, h * .012, '#ffffffd0');
  }
  waferRoll(c, w * .04, h * .1, h * 1.0, w * .06);
  waferRoll(c, w * .96, h * .1, h * 1.0, w * .06);
  // The roof: a slab of sponge with a line of cream ...
  const x0 = -w * .025, x1 = w * 1.025, eave = h * .01, low = h * .2, crown = -h * .2;
  c.beginPath();
  c.roundRect(x0 + w * .012, eave, x1 - x0 - w * .024, low - eave, [0, 0, h * .035, h * .035]);
  c.fillStyle = light(c, x0, 0, x1, 0, [SPONGE[1], SPONGE[0], SPONGE[1], SPONGE[2], SPONGE[3]]);
  c.fill();
  c.save();
  c.clip();
  grain(c, x0, eave, x1 - x0, low - eave, 'felt', 404, 1.8);
  for (let i = 0; i < 80; i++) oval(c, x0 + (x1 - x0) * rand(), eave + (low - eave) * rand(), (.5 + rand()) * u, (.4 + rand() * .5) * u, rand() < .5 ? 'rgba(120,76,40,.22)' : 'rgba(255,244,214,.34)');
  c.fillStyle = light(c, 0, h * .125, 0, h * .16, [CREAM[0], CREAM[2]]);
  c.fillRect(x0, h * .125, x1 - x0, h * .035);
  c.fillStyle = light(c, 0, low - h * .05, 0, low, [`rgba(${SHADE},0)`, `rgba(${SHADE},.3)`]);
  c.fillRect(x0, low - h * .05, x1 - x0, h * .05);
  c.restore();
  // ... under a dome of pink icing that runs down over it.
  const drips = 9, edge = eave + h * .035;
  const icing = () => {
    c.beginPath();
    c.moveTo(x0, edge);
    c.bezierCurveTo(x0 + w * .01, crown + h * .05, w * .24, crown, w * .5, crown);
    c.bezierCurveTo(w * .76, crown, x1 - w * .01, crown + h * .05, x1, edge);
    const lens = materialRandom(405);
    for (let i = drips; i > 0; i--) {
      const a = x0 + (x1 - x0) * i / drips, b = x0 + (x1 - x0) * (i - 1) / drips, len = h * (.05 + .1 * lens()) * (i % 2 ? 1.2 : .5);
      c.bezierCurveTo(a, edge + len, b, edge + len, b, edge);
    }
    c.closePath();
  };
  icing();
  c.fillStyle = light(c, w * .2, crown, w * .7, low, [PINK[0], PINK[1], PINK[2], PINK[3]]);
  c.fill();
  c.save();
  c.clip();
  bloom(c, w * .3, crown + h * .06, w * .34, h * .07, [[0, '#ffffffb0'], [1, '#ffffff00']]);
  bloom(c, w * .98, h * .0, w * .3, h * .2, [[0, 'rgba(150,60,96,.4)'], [1, 'rgba(150,60,96,0)']]);
  c.restore();
  // Sugar pearls over the dome, a cherry in cream on its top.
  for (let i = 0; i < 9; i++) {
    const k = (i + .5) / 9, x = x0 + (x1 - x0) * (.08 + k * .84), y = crown + h * .1 + Math.abs(k - .5) ** 2 * h * .34 + (i % 2) * h * .03;
    if (Math.abs(k - .5) < .1) continue;
    oval(c, x + .5 * u, y + .7 * u, 2.4 * u, 2.4 * u, 'rgba(150,60,96,.3)');
    oval(c, x, y, 2.4 * u, 2.4 * u, light(c, x - 2 * u, y - 2 * u, x + 2 * u, y + 2 * u, i % 3 ? ['#ffffff', '#f6e8dc', '#cdb8b0'] : [GOLD[0], GOLD[1], GOLD[2]]));
  }
  dollop(c, w * .5, crown + 1 * u, 9 * u);
  cherry(c, w * .5, crown - 12 * u, 6.2 * u);
}

function homePlaque(c, { w, h, fs }) {
  // A label of cream fondant on the bottom tier, the name written on it in chocolate.
  c.beginPath();
  c.roundRect(0, 0, w, h, h * .28);
  c.fillStyle = '#6a3e2a';
  c.fill();
  c.beginPath();
  c.roundRect(1, 1, w - 2, h - 2.6, h * .26);
  c.fillStyle = light(c, 0, 0, w * .3, h, ['#fffaf0', '#f8e6c4', '#e8cc9e']);
  c.fill();
  c.beginPath();
  c.roundRect(3.2, 3, w - 6.4, h - 6.6, h * .2);
  c.strokeStyle = '#c8965890';
  c.lineWidth = 1;
  c.stroke();
  c.fillStyle = '#4c2a1e';
  c.font = `800 ${fs}px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('Domov', w / 2, h / 2 + .6);
}

// ── The biscuit tin (units: 116 wide, 76 tall, plus a margin above for the lifted lid) ─

const TIN_TOP = 60, LID_LIFT = 50;

function tinBack(c) {
  // The mouth of the tin: we look a little way into it, at a frill of baking paper.
  c.beginPath();
  c.ellipse(58, 28, 48, 9.5, 0, 0, TAU);
  c.fillStyle = light(c, 10, 18, 106, 38, ['#5c2438', '#3e1828', '#2a1020']);
  c.fill();
  c.beginPath();
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI + Math.PI * i / 14, x = 58 + Math.cos(a) * 45, y = 28 + Math.sin(a) * 8.4;
    c.lineTo(x, y - (i % 2 ? 6 : 1.5));
  }
  c.ellipse(58, 28, 45, 8.4, 0, 0, Math.PI, true);
  c.closePath();
  c.fillStyle = light(c, 14, 16, 100, 32, ['#fff8e8', '#f0dfc4', '#cdb498']);
  c.fill();
}

function tinFront(c) {
  const body = () => {
    c.beginPath();
    c.moveTo(10, 28);
    c.ellipse(58, 28, 48, 9.5, 0, Math.PI, 0, true);
    c.lineTo(106, 65);
    c.ellipse(58, 65, 48, 9.5, 0, 0, Math.PI);
    c.closePath();
  };
  body();
  c.fillStyle = light(c, 10, 0, 106, 0, [TIN[1], TIN[0], TIN[1], TIN[2], TIN[3]]);
  c.fill();
  c.save();
  c.clip();
  // A cream band round the middle with our seed on it, gold lines above and below.
  const band = (y, t, col) => {
    c.beginPath();
    c.ellipse(58, y, 48, 9.5, 0, 0, Math.PI);
    c.strokeStyle = col;
    c.lineWidth = t;
    c.stroke();
  };
  band(48, 17, light(c, 10, 0, 106, 0, ['#f6e6c8', '#fffaf0', '#f2e2c4', '#d9c2a2', '#b89c84']));
  band(38.8, 1.5, GOLD[1]);
  band(57.2, 1.5, GOLD[1]);
  seedShape(c, 58, 57, 5.6, ['#d98aa0', TIN[1], TIN[2], TIN[3]]);
  for (const d of [-1, 1]) for (const k of [1, 2]) oval(c, 58 + d * k * 13, 57.5 - k * k * .7, 1.8, 1.8, TIN[1]);
  bloom(c, 30, 48, 9, 32, [[0, '#ffffff90'], [1, '#ffffff00']]);
  bloom(c, 104, 58, 22, 36, [[0, 'rgba(60,14,36,.5)'], [1, 'rgba(60,14,36,0)']]);
  c.restore();
  // The rolled rim, front half.
  c.beginPath();
  c.ellipse(58, 28.6, 48, 9.5, 0, 0, Math.PI);
  c.strokeStyle = light(c, 10, 0, 106, 0, [GOLD[1], GOLD[0], GOLD[1], GOLD[2], GOLD[3]]);
  c.lineWidth = 2.6;
  c.stroke();
  c.beginPath();
  c.ellipse(58, 64.4, 48, 9.5, 0, .04, Math.PI - .04);
  c.lineWidth = 2;
  c.stroke();
}

function tinLid(c) {
  // The lid: a low drum with a domed top and a gold knob.
  c.beginPath();
  c.moveTo(7, 19);
  c.ellipse(58, 19, 51, 10.2, 0, Math.PI, 0, true);
  c.lineTo(109, 28);
  c.ellipse(58, 28, 51, 10.2, 0, 0, Math.PI);
  c.closePath();
  c.fillStyle = light(c, 7, 0, 109, 0, [TIN[1], TIN[0], TIN[1], TIN[2], TIN[3]]);
  c.fill();
  c.beginPath();
  c.ellipse(58, 28.2, 51, 10.2, 0, .03, Math.PI - .03);
  c.strokeStyle = light(c, 7, 0, 109, 0, [GOLD[1], GOLD[0], GOLD[1], GOLD[2], GOLD[3]]);
  c.lineWidth = 2;
  c.stroke();
  c.beginPath();
  c.ellipse(58, 19, 51, 10.2, 0, 0, TAU);
  c.fillStyle = light(c, 10, 7, 106, 31, [TIN[0], TIN[1], TIN[2]]);
  c.fill();
  c.strokeStyle = GOLD[1];
  c.lineWidth = 1.4;
  c.stroke();
  c.beginPath();
  c.ellipse(58, 19, 38, 7.4, 0, 0, TAU);
  c.strokeStyle = '#fff3d8c0';
  c.lineWidth = 1.3;
  c.stroke();
  bloom(c, 36, 15, 22, 5, [[0, '#ffffffa0'], [1, '#ffffff00']]);
  oval(c, 58, 16.4, 7.6, 3.6, light(c, 50, 0, 66, 0, [GOLD[1], GOLD[2], GOLD[3]]));
  oval(c, 58, 13.2, 5.8, 4.4, light(c, 52, 9, 64, 18, [GOLD[0], GOLD[1], GOLD[2]]));
  oval(c, 56.4, 11.8, 2, 1.3, '#fffbe8d8');
}

// ── The cake carousel (units; the turntable's middle is 0, 0) ───────────────

const TURN_RX = 84, TURN_RY = 32, ORBIT_RX = 50, ORBIT_RY = 17, CAKE_W = 70, CAKE_H = 92, CAKE_FOOT = 10, TURN_TOP = 108;

function turntable(c) {
  // A broad enamelled plate on a low foot: it turns, the floor does not.
  oval(c, 0, 9, TURN_RX * .97, TURN_RY * .96, light(c, -TURN_RX, 0, TURN_RX, 0, [TEAL[2], TEAL[1], TEAL[2], TEAL[3], '#1e4850']));
  oval(c, 0, 0, TURN_RX, TURN_RY, light(c, -TURN_RX, -TURN_RY, TURN_RX * .7, TURN_RY, [TEAL[0], TEAL[1], TEAL[2], TEAL[3]]));
  c.beginPath();
  c.ellipse(0, 0, TURN_RX - 2.2, TURN_RY - 1.2, 0, 0, TAU);
  c.strokeStyle = light(c, -TURN_RX, 0, TURN_RX, 0, [GOLD[1], GOLD[0], GOLD[1], GOLD[2]]);
  c.lineWidth = 2.2;
  c.stroke();
  c.beginPath();
  c.ellipse(0, 0, TURN_RX * .84, TURN_RY * .82, 0, 0, TAU);
  c.strokeStyle = '#d8f0e650';
  c.lineWidth = 1.2;
  c.stroke();
  bloom(c, -TURN_RX * .4, -TURN_RY * .4, TURN_RX * .5, TURN_RY * .4, [[0, '#e8fff650'], [1, '#e8fff600']]);
  // (the cake's own shade on the plate)
  bloom(c, 8, 6, CAKE_W * .72, TURN_RY * .5, [[0, 'rgba(16,48,56,.6)'], [.6, 'rgba(16,48,56,.34)'], [1, 'rgba(16,48,56,0)']]);
}

function carouselCake(c) {
  // The tall cake in the middle (its foot stands at (0, CAKE_FOOT)) under the striped
  // roof of a merry-go-round: nobody takes this for a cake that just stands there.
  layerCake(c, 0, CAKE_FOOT, CAKE_W, CAKE_H, { layers: 4, seed: 21, drip: .2, glaze: PINK, sponge: ['#c2dc9c', '#a6c680', '#86a866', '#688a50'] });
  const y0 = CAKE_FOOT - CAKE_W * .14 - CAKE_H, rim = y0 - 15, peak = y0 - 46, rx = 47, ry = 9;
  c.fillStyle = light(c, -2, 0, 2, 0, [GOLD[0], GOLD[1], GOLD[3]]);
  c.fillRect(-1.8, rim, 3.6, y0 - rim + 1);
  oval(c, 0, rim + 1, rx - 3, ry - 2, light(c, -rx, 0, rx, 0, ['#c0607c', '#a84868', '#7c3050']));
  const roof = () => {
    c.beginPath();
    c.moveTo(-rx, rim);
    c.quadraticCurveTo(-rx * .5, peak + 10, 0, peak);
    c.quadraticCurveTo(rx * .5, peak + 10, rx, rim);
    for (let i = 0; i < 6; i++) {
      const a0 = Math.PI * i / 6, a1 = Math.PI * (i + 1) / 6, am = (a0 + a1) / 2;
      c.quadraticCurveTo(Math.cos(am) * rx, rim + Math.sin(am) * ry + 7, Math.cos(a1) * rx, rim + Math.sin(a1) * ry);
    }
    c.closePath();
  };
  roof();
  c.fillStyle = light(c, -rx, 0, rx, 0, ['#fffaf0', '#fff4e2', '#ecd8c4']);
  c.fill();
  c.save();
  c.clip();
  for (let i = 0; i < 6; i += 2) {
    const a0 = Math.PI * i / 6, a1 = Math.PI * (i + 1) / 6;
    poly(c, [[0, peak], [Math.cos(a0) * rx * 1.1, rim + Math.sin(a0) * ry + 10], [Math.cos(a1) * rx * 1.1, rim + Math.sin(a1) * ry + 10]]);
    c.fillStyle = light(c, -rx, 0, rx, 0, [PINK[1], PINK[2], PINK[3]]);
    c.fill();
  }
  bloom(c, -rx * .4, peak + 16, rx * .4, 14, [[0, '#ffffff90'], [1, '#ffffff00']]);
  bloom(c, rx * .8, rim, rx * .5, 30, [[0, 'rgba(110,40,80,.4)'], [1, 'rgba(110,40,80,0)']]);
  c.restore();
  roof();
  c.strokeStyle = '#a8486890';
  c.lineWidth = 1;
  c.stroke();
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI * i / 6, x = Math.cos(a) * rx, y = rim + Math.sin(a) * ry;
    oval(c, x, y + 1.6, 2.6, 2.6, light(c, x - 2.6, y - 1, x + 2.6, y + 4, [GOLD[0], GOLD[1], GOLD[3]]));
  }
  oval(c, 0, peak - 3, 4.4, 4.4, light(c, -4, peak - 7, 4, peak + 1, [GOLD[0], GOLD[1], GOLD[3]]));
  oval(c, -1.4, peak - 4.4, 1.4, 1, '#fffbe8e0');
}

// ── Blupík the pudding (units: 100 x 100, the plate's middle at 50, 84) ──────

function puddingPlate(c) {
  // White porcelain with a blue line: the calm ground he stands out from.
  oval(c, 50, 86, 45, 12.5, light(c, 5, 74, 95, 98, ['#ffffff', '#f1ebe6', '#c2b4b4']));
  c.beginPath();
  c.ellipse(50, 85.4, 40, 10.4, 0, 0, TAU);
  c.strokeStyle = '#6c98c0b0';
  c.lineWidth = 1.2;
  c.stroke();
  oval(c, 52, 85, 34, 8.4, `rgba(${SHADE},.3)`);
}

function puddingArt(c, pose) {
  // The body: a fluted mould turned out, wider at the foot.
  const body = () => {
    c.beginPath();
    c.moveTo(19, 80);
    c.bezierCurveTo(21, 60, 27, 38, 33, 30);
    c.bezierCurveTo(38, 24, 62, 24, 67, 30);
    c.bezierCurveTo(73, 38, 79, 60, 81, 80);
    for (let i = 5; i > 0; i--) {
      const a = 19 + 62 * i / 5, b = 19 + 62 * (i - 1) / 5;
      c.bezierCurveTo(a - 1, 89, b + 1, 89, b, 80);
    }
    c.closePath();
  };
  body();
  const g = c.createRadialGradient(38, 42, 3, 50, 58, 46);
  g.addColorStop(0, '#ffe2ea');
  g.addColorStop(.4, '#ff9fb8');
  g.addColorStop(.78, '#ec6c92');
  g.addColorStop(1, '#c2466e');
  c.fillStyle = g;
  c.fill();
  c.save();
  c.clip();
  // (the flutes: soft upright valleys that close towards the top)
  for (let i = 1; i < 5; i++) {
    const x1 = 19 + 62 * i / 5, x0 = 50 + (x1 - 50) * .5;
    c.beginPath();
    c.moveTo(x0, 30);
    c.quadraticCurveTo(x0 + (x1 - x0) * .7, 56, x1, 84);
    c.strokeStyle = 'rgba(176,52,96,.3)';
    c.lineWidth = 3.4;
    c.stroke();
    c.translate(-2.4, 0);
    c.strokeStyle = 'rgba(255,236,242,.4)';
    c.lineWidth = 1.5;
    c.stroke();
    c.translate(2.4, 0);
  }
  bloom(c, 66, 76, 26, 22, [[0, 'rgba(150,36,84,.42)'], [1, 'rgba(150,36,84,0)']]);
  c.restore();
  // Raspberry sauce over the top, running a little way down.
  c.beginPath();
  c.moveTo(32, 31);
  c.bezierCurveTo(37, 23.5, 63, 23.5, 68, 31);
  c.bezierCurveTo(69, 39, 63, 40, 62, 34);
  c.bezierCurveTo(58, 46, 52, 46, 50, 35);
  c.bezierCurveTo(47, 41, 41, 42, 40, 34.5);
  c.bezierCurveTo(38, 43, 31, 41, 32, 31);
  c.closePath();
  c.fillStyle = light(c, 34, 24, 66, 44, ['#e8566e', '#b82a4c', '#8a1c3c']);
  c.fill();
  oval(c, 43, 28.4, 6, 1.8, '#ffffffa0');
  // Gloss: he is smooth and wet.
  c.save();
  body();
  c.clip();
  bloom(c, 34, 52, 7, 17, [[0, '#ffffffd0'], [.6, '#ffffff40'], [1, '#ffffff00']]);
  bloom(c, 72, 58, 3, 12, [[0, '#ffffff70'], [1, '#ffffff00']]);
  c.restore();
  // The face: two beads and a small mouth.
  const ink = '#4a1430';
  bloom(c, 36.5, 66, 6, 4, [[0, '#d83c7090'], [1, '#d83c7000']]);
  bloom(c, 63.5, 66, 6, 4, [[0, '#d83c7090'], [1, '#d83c7000']]);
  if (pose === 'giggle') {
    c.strokeStyle = ink;
    c.lineWidth = 2.2;
    c.lineCap = 'round';
    c.beginPath();
    for (const x of [41, 59]) { c.moveTo(x - 4.2, 60.5); c.quadraticCurveTo(x, 55.5, x + 4.2, 60.5); }
    c.stroke();
    c.beginPath();
    c.moveTo(44.5, 66);
    c.quadraticCurveTo(50, 74, 55.5, 66);
    c.closePath();
    c.fillStyle = ink;
    c.fill();
  } else {
    const big = pose === 'blup' ? 1.22 : 1;
    for (const x of [41, 59]) {
      oval(c, x, 59, 3.5 * big, 4.3 * big, ink);
      oval(c, x - 1.1, 57.3, 1.3 * big, 1.6 * big, '#ffffff');
    }
    if (pose === 'blup') oval(c, 50, 68, 3.4, 4, ink);
    else {
      c.strokeStyle = ink;
      c.lineWidth = 1.9;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(45.5, 66.5);
      c.quadraticCurveTo(50, 70.6, 54.5, 66.5);
      c.stroke();
    }
  }
}

// ── Seeds, crumbs and sweets ────────────────────────────────────────────────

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

function twinkle(c, x, y, r) {
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8, k = i % 2 ? .3 : 1;
    c.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k);
  }
  c.closePath();
  c.fillStyle = '#ffffff';
  c.strokeStyle = '#e88a2c';
  c.lineWidth = r * .16;
  c.fill();
  c.stroke();
}

function seedCoin(c, u) {
  // A seed to collect is a gold coin with a seed on it, like the one in the top bar.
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
}

function seedPlate(c, n, u) {
  // Jedlík's breakfast on a saucer with a blue line.
  contactShadow(c, 0, 6 * u, 24 * u, 5 * u);
  oval(c, 0, 2 * u, 27 * u, 13 * u, light(c, -26 * u, -10 * u, 24 * u, 14 * u, ['#ffffff', '#f1ebe6', '#d0c2c0', '#a89a9c']));
  oval(c, 0, 1.4 * u, 20 * u, 8.6 * u, light(c, -20 * u, -8 * u, 20 * u, 10 * u, ['#cfc2c0', '#ece4de', '#ffffff']));
  c.beginPath();
  c.ellipse(0, 1.8 * u, 24 * u, 11 * u, 0, 0, TAU);
  c.strokeStyle = '#6c98c0a0';
  c.lineWidth = 1 * u;
  c.stroke();
  for (const [i, [x, y, a]] of [[-7, -1, -.5], [6, 1, .45], [-1, -7, .05]].entries()) {
    if (i >= n) break;
    c.save();
    c.translate(x * u, y * u);
    c.rotate(a);
    sunflowerSeed(c, u * .5);
    c.restore();
  }
}

function crumbArt(c, u, seed) {
  // Biscuit crumbs: three or four golden pieces, a shade under each.
  const rand = materialRandom(seed);
  for (const [x, y, r] of [[-8, 1, 7.4], [7, -2, 6], [1, 7, 5], [-1, -8, 3.6]]) {
    const px = (x + rand() * 2) * u, py = (y + rand() * 2) * u * .7, rr = r * u;
    oval(c, px + rr * .25, py + rr * .5, rr * 1.08, rr * .62, `rgba(${SHADE},.44)`);
    roundPoly(c, [[px - rr, py - rr * .3], [px - rr * .2, py - rr * .8], [px + rr, py - rr * .4], [px + rr * .7, py + rr * .6], [px - rr * .5, py + rr * .7]], rr * .3);
    c.fillStyle = light(c, px - rr, py - rr, px + rr, py + rr, ['#fff0c0', '#f0bc68', '#b87e38']);
    c.fill();
    c.strokeStyle = '#7a4a2090';
    c.lineWidth = .9 * u;
    c.stroke();
    oval(c, px - rr * .25, py - rr * .3, rr * .26, rr * .16, '#fffbe6c0');
  }
}

function puffArt(c, u) {
  // The sweet at the end of the trail: a small cream puff under a snow of sugar.
  // (on a paper doily, so it shows on any floor)
  oval(c, 2 * u, 9.5 * u, 18.5 * u, 6.6 * u, `rgba(${SHADE},.4)`);
  for (let i = 0; i < 12; i++) oval(c, Math.cos(i * TAU / 12) * 16.6 * u, 7 * u + Math.sin(i * TAU / 12) * 5.6 * u, 3 * u, 1.6 * u, '#fffdf6');
  oval(c, 0, 7 * u, 16.6 * u, 5.6 * u, '#fffdf6');
  oval(c, 2 * u, 8 * u, 13 * u, 4 * u, `rgba(${SHADE},.3)`);
  oval(c, 0, 5 * u, 13 * u, 6.4 * u, light(c, -13 * u, 0, 13 * u, 10 * u, ['#f6d490', '#dca85c', '#ae7a3c']));
  for (const dx of [-8, -3, 3, 8]) oval(c, dx * u, 1.4 * u, 4 * u, 3.4 * u, light(c, (dx - 4) * u, -2 * u, (dx + 4) * u, 5 * u, ['#ffffff', CREAM[1], CREAM[2]]));
  c.beginPath();
  c.moveTo(-12.5 * u, 0);
  c.bezierCurveTo(-13 * u, -13 * u, 13 * u, -13 * u, 12.5 * u, 0);
  c.bezierCurveTo(8 * u, 2.4 * u, -8 * u, 2.4 * u, -12.5 * u, 0);
  c.fillStyle = light(c, -10 * u, -11 * u, 10 * u, 2 * u, ['#ffe6a8', '#eeba6c', '#c08a44']);
  c.fill();
  c.strokeStyle = '#8a5a2870';
  c.lineWidth = .7 * u;
  c.stroke();
  sugar(c, -1 * u, -5 * u, 9 * u, 4 * u, 77, 34, u);
}

// ── HUD: one countdown; the stars beside it drain without a second number ────

function bakeryHud() {
  const level = document.getElementById('hud-level');
  if (!level) return;
  if (!level.querySelector('.bakery-level')) {
    const marker = document.createElement('span');
    marker.className = 'bakery-level';
    marker.textContent = level.textContent;
    level.replaceChildren(marker);
  }
  if (document.getElementById('bakery-hud-style')) return;
  const style = document.createElement('style');
  style.id = 'bakery-hud-style';
  const hud = '#hud:has(.bakery-level)';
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

// Mlsoun in the album: full cheeks, blissful eyes, his cream puff beside him.
export const BAKERY_ALBUM = {
  cheeks: 1, eyes: 'happy', mouth: 'smile',
  extra(c, w, h, pass) {
    if (pass !== 'over') return;
    c.translate(w * .8, h * .8);
    puffArt(c, w * .0075);
    c.translate(-w * .62, h * .06);
    crumbArt(c, w * .007, 5);
  },
};

// ── Layout ──────────────────────────────────────────────────────────────────

export function bakeryLayout(g, hud) {
  const { W, H, u, level } = g;
  const config = level.w6, v = SCENES[config.scene], low = H < 500;
  g.floorY = hud + (low ? 88 : clamp((H - hud) * .25, 112, 220));
  g.hamR = (low ? 31 : 39) * u;
  const r = g.hamR, w = Math.min(W * .44, 178 * u), h = w * .7, depth = H - g.floorY;
  // (on a wide screen the home stands beside the play floor: things keep to the free part)
  const mirror = !!v.mirror && !low, free = W > H ? W - w - 44 * u : W, m = (fx) => mirror ? W - fx * free : fx * free;
  g.home = { x: mirror ? 30 * u : W - w - 30 * u, y: Math.max(hud + 37 * u, g.floorY - h + 79 * u), w, h };
  const side = r * 1.22 + 16 * u;
  g.area = { minX: side, maxX: W - side, minY: Math.max(g.floorY + r * .8, hud + 68 * u + r * 1.69 + 3 * u), maxY: H - r * 1.55 };
  g.structures = [];
  const at = ([fx, fy]) => [m(fx), g.floorY + (fy > 2 ? fy * u : depth * fy)];
  const place = (name) => v[(low ? 'low' : W > H ? 'wide' : '') + name[0].toUpperCase() + name.slice(1)] || (low ? null : v[name]) || v[name];
  if (level.structures.includes('house')) {
    // (where the tin is the whole point of the level it is drawn a size up)
    const k = u * (v.tinK || 1), bW = 116 * k, bH = 76 * k, [px, py] = at(place('tin'));
    g.structures.push({ type: 'house', tin: true, k, px, py, w: bW, h: bH, doorX: px, doorY: py - bH * .36,
      sortY: py, wob: 0, open: 0, bbox: { x: px - bW / 2, y: py - bH, w: bW, h: bH } });
  }
  if (config.carousel) {
    const spot = place('carousel'), k = low ? .8 : W < 500 ? spot[2] || .92 : 1, [cx, cy] = at(spot), rx = TURN_RX * u * k, top = TURN_TOP * u * k, foot = (TURN_RY + 9) * u * k;
    g.structures.push({ type: 'carousel', px: cx, py: cy + foot, cx, cy, k: u * k, w: rx * 2, h: top + foot, sortY: cy - 4 * u * k, wob: 0,
      bbox: { x: cx - rx, y: cy - top, w: rx * 2, h: top + foot } });
  }
  if (config.pudding) {
    const [px, py] = at(place('pudding')), pw = 74 * u, ph = 64 * u;
    g.structures.push({ type: 'pudding', px, py, w: pw, h: ph, sortY: py, wob: 0, bbox: { x: px - pw / 2, y: py - ph, w: pw, h: ph } });
  }
}

export function createBakery(g, hud) {
  return g.level.w6 ? new Bakery(g, hud) : null;
}

// (states in which a hamster stands on the floor and can be told to stand still)
const STANDING = new Set(['wander', 'run', 'sniff', 'sleep', 'pant', 'dizzy', 'eat', 'conjure', 'dig', 'tumble']);
const GROUNDED = new Set(['wander', 'run', 'sniff', 'eat', 'sleep', 'pant', 'sneeze', 'free', 'dizzy', 'idle']);
let groundShadowMask;

function groundShadow(c, x, y, rx, ry, lift) {
  groundShadowMask ??= layer(128, 128, 1, ctx => bloom(ctx, 64, 64, 64, 64,
    [[0, `rgba(${SHADE},.6)`], [.5, `rgba(${SHADE},.4)`], [1, `rgba(${SHADE},0)`]]));
  const k = clamp(1 - lift * .35, .45, 1);
  stamp(c, groundShadowMask, x - rx * k, y - ry * k, 2 * rx * k, 2 * ry * k);
}

// ── Fur in the painted light of the patisserie ──────────────────────────────
// The hamsters are the same sprites as everywhere else, but here each sprite gets
// the treatment the pastry has: morning light from above, a warm shade below, a
// slightly softened coat and a thin painted contour. A sprite is treated once and
// kept beside the original. The work is rationed: a little each frame, the walking
// and running frames ahead of time while everybody still stands about, and a
// sprite that turns up untreated is drawn plain for that one frame.

const paintedSprites = new Map(), pendingSprites = new Set();
const { drawImage } = globalThis.CanvasRenderingContext2D?.prototype || {};
const FUR_SOFT = .2, FUR_LINE = .86, FUR_EDGE = 1.05, PAINT_KEEP = 8e6, FAR_SMALLER = .16;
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
  // The contour first: the silhouette six times round, turned cocoa brown.
  for (let i = 0; i < 6; i++) c.drawImage(img, pad + Math.cos(i * TAU / 6) * o, pad + Math.sin(i * TAU / 6) * o);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = '#5c3838';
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
  c.fillStyle = light(c, 0, 0, 0, H, ['rgba(255,230,176,.3)', 'rgba(255,218,160,.12)', 'rgba(160,110,110,.1)', 'rgba(104,58,70,.32)']);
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
  const list = [['side', 'idle'], ['front', 'sit'], ['side', 'walk'], ['side', 'run'], ['side', 'sniff'], ['side', 'freeze']];
  for (const [view, pose] of list) {
    const n = (view === 'side' ? SIDE_POSES : FRONT_POSES)[pose].n;
    for (let f = 0; f < n; f++) for (const v of variants) yield [view, v, pose, (f + .5) / n, view === 'side' ? R : R * .86];
  }
}

// The king's crown in the painted look of this world (the shared hat drawer
// paints it; its flat yellow fill is swapped for a gradient and round beads).
const CROWN_STOPS = ['#ffd84a', '#e9a62c', '#b06c1c'], CROWN_K = 1.42;
const GEMS = { '#f2679b': '#d1506e', '#7cc4f0': '#fbe9b8' };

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

// Mlsoun follows a trail of crumbs to the sweet at its end (see Bakery.sweetTooth).
PERSONALITIES.mlsoun = (h, dt) => !!h.g.w4?.sweetTooth && h.g.w4.sweetTooth(h, dt);

const TURN_SPEED = 1, TURN_STOP = 2.0, TURN_WOBBLE = 1.15, RIDE_FRONT = .75;
const PUD_WARN = 1.3, PUD_AIR = .5, PUD_CALM = 5.5, BELL_TELL = 1.15, NIBBLE_TIME = 2.6;

class Bakery {
  constructor(g, hud) {
    this.g = g;
    this.hud = hud;
    this.lastLine = '';
    this.warnings = 0;
    this.sweet = { trail: [], wait: 1.4, nibbles: 0, eaten: 0, last: null, stuck: 0 };
    this.relayout(hud, g.deferArt);
  }

  relayout(hud, defer = false) {
    this.hud = hud;
    const g = this.g, { W, floorY, home, u, level } = g;
    const config = level.w6, scene = config.scene, v = SCENES[scene], low = g.H < 500;
    const mirror = !!v.mirror && !low;
    this.homeBounds = { x: home.x - 6, y: home.y - 5, w: home.w + 12, h: home.h * 1.3 + 5 };
    this.tin = g.structures.find(s => s.tin) || null;
    const turn = g.structures.find(s => s.type === 'carousel');
    this.carousel = turn ? { ...(this.carousel || { phase: 'turn', since: g.time, angle: 0, speed: 1, stops: 0, starts: 0, rides: 0, hidden: 0, lure: 3.5 }),
      spot: turn, x: turn.cx, y: turn.cy, k: turn.k, box: turn.bbox } : null;
    const pud = g.structures.find(s => s.type === 'pudding');
    this.pudding = pud ? { ...(this.pudding || { phase: 'idle', since: g.time, next: g.time + 2.9, jumps: 0, bounced: 0, giggles: 0 }),
      spot: pud, x: pud.px, y: pud.py - 36 * u, box: pud.bbox } : null;
    if (config.bell) {
      const s = clamp((floorY - hud) / 169, .14, 1.5), [fx, dx, dy] = v.bell, ox = W * fx;
      this.bell = { ...(this.bell || { phase: 'tick', since: g.time, next: g.time + 2.5, rings: 0, puffs: 0 }), x: ox + dx * s, y: floorY - dy * s, ox, s, foot: floorY };
    } else this.bell = null;
    for (const h of g.hamsters || []) { h.ride = null; h.rooted = null; }
    {
      // (where the carpet lies: the same sum as in bakerySteps)
      const beside = W > g.H, free = beside ? W - Math.min(W * .44, 178 * u) - 44 * u : W, depth = g.H - floorY;
      const [fx, fy, k, tall] = low && v.lowRug || beside && v.wideRug || v.rug || [0, -9, 0, 0], rx = Math.min(free * .385, 240 * u) * k;
      this.rug = { x: mirror ? W - fx * free : fx * free, y: floorY + depth * fy, rx, ry: Math.min(depth * tall, rx * .62) };
    }
    this.sweet.trail = [];
    this.ahead = null;
    this.blocks = [this.homeBounds, ...this.keepOut()];
    this.probe = null;
    if (this.tin) {
      const s = this.tin;
      s.visual = { x: s.bbox.x, y: s.bbox.y - TIN_TOP * s.k, w: s.w, h: s.h + TIN_TOP * s.k };
    }
    if (g.sim) return;
    bakeryHud();
    this.notices = new Map();
    this.artSteps = this.buildArt(!!defer, mirror);
    if (!defer) {
      for (const step of this.artSteps) { /* finish a synchronous relayout */ }
      this.artSteps = null;
    }
  }

  // The pictures of the room and its things, one at a time (a level start paints them between
  // frames: see Game._loop); `stepped` rasterizes the room after each of its steps.
  *buildArt(stepped, mirror) {
    const g = this.g, { W, H, floorY, home, u, dpr, level } = g, scene = level.w6.scene;
    const background = layer(W, H, dpr, () => {}), c = background.getContext('2d');
    yield* sceneSteps(c, W, H, this.hud, floorY, u, scene, mirror, stepped);
    // Long soft shadows fall away from the window, down and to the right.
    const cast = (x, y, rx, ry) => bloom(c, x + rx * .3, y + ry * .5, rx * 1.25, ry, [[0, `rgba(${SHADE},.34)`], [.6, `rgba(${SHADE},.2)`], [1, `rgba(${SHADE},0)`]]);
    cast(home.x + home.w * .5, home.y + home.h * 1.27, home.w * .58, 20 * u);
    for (const s of g.structures) {
      if (s.tin) {
        // (a big tin stands in a warm pool of light, so the eye finds it first)
        if (s.k > u) bloom(c, s.px, s.py - 10 * u, s.w * 1.05, s.h * .62, [[0, 'rgba(255,226,160,.5)'], [.55, 'rgba(255,220,150,.24)'], [1, 'rgba(255,220,150,0)']]);
        cast(s.px, s.py - 4 * u, s.w * .5, 13 * u); contactShadow(c, s.px, s.py - 6 * u, s.w * .45, s.h * .1);
      }
      else if (s.type === 'carousel') { cast(s.cx, s.cy + 12 * s.k, TURN_RX * s.k * .96, 30 * s.k); contactShadow(c, s.cx, s.cy + 12 * s.k, TURN_RX * s.k * .9, TURN_RY * s.k * .8); }
      else if (s.type === 'pudding') { cast(s.px, s.py - 10 * u, 44 * u, 11 * u); contactShadow(c, s.px, s.py - 9 * u, 40 * u, 9 * u); }
    }
    contactShadow(c, home.x + home.w * .5, home.y + home.h * 1.27, home.w * .54, home.h * .075);
    this.background = background;
    yield;
    // (room above the walls for the dome and the cherry with its stem: the dome grows with the home)
    const top = this.houseTop = Math.max(HOUSE_TOP * u, home.h * .2 + 36 * u);
    const hw = home.w + 2 * HOUSE_SIDE * u, hh = home.h * HOUSE_H + top;
    this.houseBack = layer(hw, hh, dpr, c => {
      c.translate(HOUSE_SIDE * u, top);
      houseBack(c, home.w, home.h);
    });
    yield;
    this.houseFront = layer(hw, hh, dpr, c => {
      c.translate(HOUSE_SIDE * u, top);
      houseFront(c, home.w, home.h, u);
    });
    yield;
    const label = homeLabelBox(g.ctx, home, u);
    this.label = { ...label, y: home.y + home.h * 1.045, art: layer(label.w, label.h, dpr, c => homePlaque(c, label)) };
    this.seedPlates = [1, 2, 3].map(n => layer(64 * u, 44 * u, dpr, c => {
      c.translate(32 * u, 22 * u);
      seedPlate(c, n, u);
    }));
    this.seedArt = layer(56 * u, 56 * u, dpr, c => {
      c.translate(28 * u, 28 * u);
      seedCoin(c, u);
    });
    this.crumbArt = [3, 8, 14].map(seed => layer(48 * u, 36 * u, dpr, c => { c.translate(24 * u, 18 * u); crumbArt(c, u, seed); }));
    this.puffArt = layer(40 * u, 36 * u, dpr, c => { c.translate(20 * u, 20 * u); puffArt(c, u); });
    this.glintArt = layer(24 * u, 24 * u, dpr, c => twinkle(c, 12 * u, 12 * u, 10 * u));
    yield;
    if (this.tin) {
      const s = this.tin;
      for (const [name, draw] of [['back', tinBack], ['front', tinFront], ['lid', tinLid]]) {
        s[name] = layer(s.visual.w, s.visual.h, dpr, c => {
          c.translate(0, TIN_TOP * s.k);
          c.scale(s.k, s.k);
          draw(c);
        });
        yield;
      }
    }
    if (this.carousel) {
      const k = this.carousel.k, art = {};
      art.plate = layer((TURN_RX * 2 + 12) * k, (TURN_RY * 2 + 24) * k, dpr, c => { c.translate((TURN_RX + 6) * k, (TURN_RY + 6) * k); c.scale(k, k); turntable(c); });
      yield;
      art.cake = layer((CAKE_W + 40) * k, (CAKE_H + 100) * k, dpr, c => { c.translate((CAKE_W / 2 + 20) * k, (CAKE_H + 84) * k); c.scale(k, k); carouselCake(c); });
      yield;
      this.carouselArt = art;
      yield;
    }
    if (this.pudding) {
      const art = {};
      art.plate = layer(100 * u, 100 * u, dpr, c => { c.scale(u, u); puddingPlate(c); });
      for (const pose of ['calm', 'giggle', 'blup']) {
        art[pose] = layer(100 * u, 100 * u, dpr, c => { c.scale(u, u); puddingArt(c, pose); });
        yield;
      }
      this.puddingArt = art;
    }
    if (this.bell) {
      const s = this.bell.s;
      this.bellArt = layer(40 * s, 44 * s, dpr, c => { c.translate(20 * s, 6 * s); c.scale(s, s); brassBell(c); });
      this.ovenGlow = layer(120 * s, 90 * s, dpr, c => bloom(c, 60 * s, 45 * s, 60 * s, 45 * s, [[0, '#fff0b0f0'], [.4, '#ffc870a0'], [1, '#ffa85000']]));
      yield;
    }
    // The sprites the first frames show, with their painted look: the game makes the same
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
    const scene = g.level.w6.scene, depth = H - area.minY;
    this.coats();
    // Whoever rides round behind the cake is out of sight and out of reach for that moment.
    for (const h of hamsters) {
      const seen = h.isVisible;
      h.isVisible = () => !(h.ride && h.ride.behind) && seen.call(h);
    }
    let lead;
    if (scene === 0) for (const [i, h] of hamsters.slice(0, 2).entries()) {
      const p = h._fit(W * (i ? .3 : .7), area.minY + depth * (i ? .86 : .46));
      Object.assign(h, p);
      // A gentle start: both look about for a while before they wander off.
      // (the near one stands side on, the far one sits up: the bigger shape is in front)
      h._idle(i ? 4.8 : 4.4, i ? 'sniff' : 'wash');
      lead ??= h;
      if (i) this.witness = h;
    }
    if (this.carousel) {
      // Two are already riding when the level opens, so the trick shows from the start: the
      // second is in front at the first frame and hops down at once, while the first comes
      // round from behind the cake and is in front by the fourth second. (two riders for long
      // would leave one of them half hidden behind the cake in every picture)
      const k = this.carousel, riders = hamsters.filter(o => o.type !== 'kral' && o.type !== 'mlsoun' && o.type !== 'spac').slice(0, 2);
      k.angle = RIDE_FRONT - 4 * TURN_SPEED + TAU;
      riders.forEach((h, i) => {
        const a = i * Math.PI, p = this.orbit(k.angle + a);
        Object.assign(h, { x: p.x, y: p.y - h.radius * .68, vx: 0, vy: 0, burst: false, food: null });
        h.ride = { a, t: 1, from: { x: h.x, y: h.y }, until: g.time + (i ? .5 : 7.5 + Math.random() * 2), behind: false };
        k.rides++;
      });
      this.guide = null;
      lead = riders[0] || lead;
    }
    if (this.pudding) {
      const b = this.pudding, near = hamsters.find(o => o !== lead && !o.ride && o.type !== 'kral' && o.type !== 'mlsoun' && o !== hamsters.at(-1));
      if (near) {
        Object.assign(near, near._fit(b.x + (b.x <= W / 2 ? 1 : -1) * hamR * 2.7, b.spot.py + hamR * .3));
        near.facingRight = b.x > near.x;
        near._idle(4.9, 'sniff');
        near.rideWait = 9;
        lead ??= near;
        this.witness = near;
      }
    }
    const last = hamsters.at(-1);
    if (last && this.tin && last !== lead) {
      const s = this.tin;
      // (where the hint is about the tin, the lid waits until the hint has been up long enough to read)
      const wait = g.level.w6.hintTill === 'lid' && g.banner ? 6.2 : 3.3;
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
        const r = h.radius * scale;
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
        if (GROUNDED.has(h.state)) groundShadow(c, h.x + r * .2, h.y + r * .74, r * 1.14, r * .28, 0);
        if (h.type === 'kral' && scale === 1 && GROUNDED.has(h.state)) {
          // His Majesty walks in a ring of gold: nobody has to look for him.
          const k = .5 + .5 * Math.sin(g.time * 3.2);
          bloom(c, h.x, h.y + r * .7, r * (1.5 + .06 * k), r * (.44 + .02 * k), [[0, '#ffc83040'], [.52, '#ffc83058'], [.74, `rgba(255,186,20,${(.85 + .15 * k).toFixed(3)})`], [.88, '#fff6b0f0'], [.94, '#d8900c90'], [1, '#d8900c00']]);
        }
        this.painted(c, () => {
          if (h.type === 'kral') softCrown(c, g, () => draw.call(h, c, outfit, scale));
          else draw.call(h, c, outfit, scale);
        });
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

  // Nobody is taken for somebody else: Mlsoun is the only white one (powdered with
  // sugar), the king the only golden one, the rest share the other coats in turn.
  coats() {
    const hs = this.g.hamsters, coat = (id) => VARIANTS.find(v => v.id === id);
    const special = { mlsoun: 'pearl', kral: 'mandarin' };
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

  spreadStarts(lead) {
    // Everybody starts well apart, all over the floor (the near third too), and looks
    // about for a moment: the first picture of a level is calm and easy to read.
    const g = this.g, { hamsters, area, hamR: r } = g;
    const fixed = (h) => h === lead || h === this.witness || h === this.guide?.h || h.ride;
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
    // (nobody starts astride the edge of the carpet: on it or off it)
    const R = this.rug, astride = (p) => Math.hypot((p.x - R.x) / (R.rx + r * 1.2), (p.y + r * .68 - R.y) / (R.ry + r * .55)) < 1
      && Math.hypot((p.x - R.x) / Math.max(1, R.rx - r * .95), (p.y + r * .68 - R.y) / Math.max(1, R.ry - r * .3)) > 1;
    const tidy = spots.filter(p => !astride(p));
    if (tidy.length >= free.length * 3) spots.splice(0, spots.length, ...tidy);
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
      // (nobody turns round in the first moments: the opening picture stays calm)
      h._idle(4.5 + i * .45, acts[(i + h.id) % acts.length]);
    }
    // Whoever sits up facing us is a smaller shape than one standing side on: those
    // poses go to the back of the room, so nobody in front looks smaller than one behind.
    const side = (act) => ['wash', 'stand', 'nibble'].includes(act) ? 0 : 1;
    const poses = free.map(h => [h.stateTimer, h.act]).sort((p, q) => side(p[1]) - side(q[1]));
    for (const [i, h] of [...free].sort((p, q) => p.y - q.y).entries()) h._idle(...poses[i]);
    // (Mlsoun is off along his crumbs before the others stir)
    for (const h of free) if (h.type === 'mlsoun') h._idle(1.5, 'sniff');
  }

  seedSpot() {
    const g = this.g, u = g.u, margin = 34 * u;
    let best, far = -Infinity, second, dim, dimmest = -1, last;
    const apart = (p, d) => ![...g.coins, ...g.foods, ...this.sweet.trail].some(c => Math.hypot(c.x - p.x, c.y - p.y) < d * u);
    // (out of the pudding's leap and not behind the lifted lid of the tin)
    const hb = this.homeBounds, lit = (p) => p.x > hb.x - 58 * u && p.x < hb.x + hb.w + 58 * u && p.y < hb.y + hb.h + 64 * u || g.structures.some(s => { const d = (s.type === 'pudding' ? 44 : s.tin ? (s.k > u ? 84 : 30) : s.type === 'carousel' ? 62 : 0) * u, q = s.visual || s.bbox; return d && p.x > q.x - d && p.x < q.x + q.w + d && p.y > q.y - d && p.y < q.y + q.h + d; });
    for (let i = 0; i < 40; i++) {
      const p = last = g._freeSpot(margin);
      // Only where the floor is pale enough to show a seed; never on another seed, a plate or a crumb.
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
  // (the carpets have deep bands and the corners lie in shade)
  pale(p, graded = false) {
    const g = this.g;
    if (g.sim) return true;
    // (the shade along the near edge is too deep for a dark seed)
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
      if (h.rideWait > 0) h.rideWait -= dt;
      if (h.state !== 'hiding') { h.bushPeekAt = null; continue; }
      if (!h.bushPeekAt) continue;
      if (h.bushPeekAt - g.time <= 0) { h.bushPeekAt = null; h.tapHouse(); }
    }
    if (this.tin) {
      // The lid lifts first: before a knock is answered and before somebody climbs out.
      const s = this.tin, inside = g.hamsters.filter(h => h.state === 'hiding' && h.inHouse === s);
      const up = inside.some(h => h.peekTimer > 0 || h.bushPeekAt && h.bushPeekAt - g.time < .4 || h.stateTimer < .45);
      if (up && s.open < .02) g.sfx('lid');
      s.open = clamp(s.open + (up ? dt * 5 : -dt * 4), 0, 1);
      this.lidSeen = Math.max(this.lidSeen || 0, s.open);
    }
    for (const q of this.sweet.trail) q.age += dt;
    if (this.carousel) this.updateCarousel(dt, frozen);
    if (frozen) return;
    if (this.pudding) this.updatePudding();
    if (this.bell) this.updateBell();
  }

  // ── The cake carousel ──

  orbit(a) {
    const k = this.carousel;
    return { x: k.x + Math.cos(a) * ORBIT_RX * k.k, y: k.y + Math.sin(a) * ORBIT_RY * k.k };
  }

  riders() {
    return this.g.hamsters.filter(h => h.ride);
  }

  // Does a hop from one place to another pass clear of the home and of the other props?
  clearHop(from, to, r) {
    const u = this.g.u, others = this.blocks.filter(b => b !== this.carousel.box);
    for (let i = 0; i <= 8; i++) {
      const x = from.x + (to.x - from.x) * i / 8, y = from.y + (to.y - from.y) * i / 8, up = Math.sin(Math.PI * i / 8) * 40 * u;
      const body = { x: x - r * 1.35, y: y - r * 1.85 - 3 * u - up, w: r * 2.7, h: r * 2.85 + 3 * u + up };
      if (others.some(b => overlaps(body, b))) return false;
    }
    return true;
  }

  board(h, only = null) {
    const k = this.carousel, g = this.g, taken = this.riders().map(o => o.ride.a);
    // (the free place nearest to where he stands)
    let best = null, bd = Infinity;
    for (const a of only === null ? [0, Math.PI] : [only]) {
      if (taken.includes(a)) continue;
      const p = this.orbit(k.angle + a), d = Math.hypot(p.x - h.x, p.y - (h.y + h.radius * .68));
      if (d < bd && this.clearHop(h, { x: p.x, y: p.y - h.radius * .68 }, h.radius)) { bd = d; best = a; }
    }
    if (best === null) return false;
    h.ride = { a: best, t: 0, from: { x: h.x, y: h.y }, until: g.time + 7.5 + Math.random() * 3, behind: false };
    h.vx = h.vy = 0;
    h.burst = false;
    h.food = null;
    k.rides++;
    g.sfx('swoop');
    return true;
  }

  updateCarousel(dt, frozen) {
    const k = this.carousel, g = this.g, u = g.u, r = g.hamR, at = g.time - k.since;
    if (k.phase === 'stop' && at >= TURN_STOP) {
      Object.assign(k, { phase: 'wobble', since: g.time });
      this.warnings++;
      g.sfx('tick');
      k.bubble = g.sayAt(k.x, k.y - (CAKE_H + 34) * k.k, 'Pozor, jedeme!');
    } else if (k.phase === 'wobble' && at >= TURN_WOBBLE) {
      Object.assign(k, { phase: 'turn', since: g.time, wobbled: at });
      k.starts++;
      g.sfx('click');
    }
    const want = k.phase === 'turn' && !frozen ? 1 : 0;
    k.speed += clamp(want - k.speed, -dt * 6, dt * 1.8);
    k.angle = (k.angle + TURN_SPEED * k.speed * dt) % TAU;
    if (frozen) return;
    if (this.guide) {
      const { h, at: when } = this.guide;
      if (h.state === 'grabbed' || h.state === 'home' || h.ride) this.guide = null;
      else if (g.time >= when) {
        // (the empty plate is turned so that his place comes by in front: he rides a good way round in sight first)
        if (!this.riders().length) k.angle = 3.2;
        if (this.board(h, this.riders().length ? null : 0) || this.board(h) || g.time > when + 2) this.guide = null;
      }
    }
    const box = k.box;
    for (const h of g.hamsters) {
      const ride = h.ride;
      if (ride) {
        // (while the plate stands, nobody's ride runs out)
        if (k.phase !== 'turn') ride.until += dt;
        const a = k.angle + ride.a;
        if (g.time >= ride.until && ride.t >= 1 && Math.sin(a) > .45 && k.phase === 'turn') {
          // (down to the floor in front of the plate, where the way is free)
          const d = Math.cos(a) >= 0 ? 1 : -1;
          const to = [1.3, 0, -1.3, 2.6, -2.6, 4, -4].map(m => h._fit(h.x + d * m * r, box.y + box.h + r * 2.3)).find(q => this.clearHop(h, q, r));
          if (!to) continue;
          h.ride = null;
          h.rideWait = 6;
          h.offPlate = true;
          h.launch(to.x, to.y, { T: .42, H: 30, next: 'wander', nextT: 1.2 });
        }
        continue;
      }
      // Whoever wanders up to the plate may hop on.
      if (!h.free || h.escapedCooldown > 0 || h.rideWait > 0 || h.held || h.type === 'kral' || h.type === 'mlsoun' || this.guide || this.riders().length >= 2) continue;
      const near = h.x > box.x - r * 1.6 && h.x < box.x + box.w + r * 1.6 && h.y > box.y - r && h.y < box.y + box.h + r * 2.4;
      if (near && Math.random() < dt * .9) this.board(h);
    }
    // Now and then somebody curious heads for the carousel.
    k.lure -= dt;
    if (k.lure <= 0) {
      k.lure = 4.5 + Math.random() * 3;
      const pool = g.hamsters.filter(h => h.state === 'wander' && !h.ride && !(h.rideWait > 0) && h.type !== 'kral' && h.type !== 'mlsoun');
      if (pool.length && !this.riders().length) {
        const h = pool[(Math.random() * pool.length) | 0], d = h.x >= k.x ? 1 : -1;
        const p = h._fit(k.x + d * (TURN_RX * k.k + r * 1.25), k.y + r * .1);
        Object.assign(h, { targetX: p.x, targetY: p.y, nextTarget: null, stateTimer: Math.max(h.stateTimer, 3) });
      }
    }
  }

  stopCarousel(x, y) {
    const k = this.carousel, g = this.g;
    if (k.bubble) k.bubble.age = k.bubble.dur;
    Object.assign(k, { phase: 'stop', since: g.time });
    k.stops++;
    k.spot.wob = .3;
    g.sfx('click');
    g.fx.ring(x, y, g.u, 'rgba(255,244,214,.9)');
  }

  // Riders are carried round: on the plate nothing else moves them.
  carry(dt) {
    const k = this.carousel, g = this.g;
    for (const h of g.hamsters) {
      const ride = h.ride;
      if (!ride) continue;
      if (!k || !STANDING.has(h.state)) { h.ride = null; continue; }
      const a = k.angle + ride.a, p = this.orbit(a), r = h.radius;
      let x = p.x, y = p.y - r * .68, lift = 0;
      if (ride.t < 1) {
        // (the hop onto the plate)
        ride.t = Math.min(1, ride.t + dt / .38);
        const e = ride.t * ride.t * (3 - 2 * ride.t);
        x = ride.from.x + (x - ride.from.x) * e;
        y = ride.from.y + (y - ride.from.y) * e;
        lift = Math.sin(Math.PI * ride.t) * 22 * g.u;
      }
      if (h.state !== 'sniff' || h.act !== 'sniff') Object.assign(h, { state: 'sniff', act: 'sniff', yawnT: 0 });
      Object.assign(h, { x, y, vx: 0, vy: 0, lift, actT: 9, stateTimer: 9, facingRight: ride.t < 1 ? x > ride.from.x : Math.sin(a) < 0 });
      const behind = ride.t >= 1 && Math.sin(a) < -.3 && Math.abs(Math.cos(a)) * ORBIT_RX < CAKE_W / 2 + 6;
      if (behind && !ride.behind) { k.hidden++; k.lastHidden = g.levelTime; }
      ride.behind = behind;
    }
  }

  tapBush(h) {
    if (h.peekTimer > 0 || h.bushPeekAt) return;
    h.bushPeekAt = this.g.time + .32;
    h.stateTimer = Math.max(h.stateTimer, 2.7);
  }

  // ── Blupík ──

  updatePudding() {
    const p = this.pudding, g = this.g, at = g.time - p.since, u = g.u;
    const say = (text) => {
      if (p.bubble) p.bubble.age = p.bubble.dur;
      p.bubble = g.sayAt(p.x, p.y - 44 * u, text);
    };
    if (p.phase === 'calm') {
      if (at > PUD_CALM) Object.assign(p, { phase: 'idle', since: g.time, next: g.time + 3.2 });
      return;
    }
    if (p.phase === 'jump') {
      if (!p.landed && at >= PUD_AIR) { p.landed = true; this.land(); }
      if (at > PUD_AIR + .6) Object.assign(p, { phase: 'idle', since: g.time, next: g.time + 6.4 });
      return;
    }
    if (p.phase === 'idle' && g.time >= p.next) {
      Object.assign(p, { phase: 'warning', since: g.time });
      this.warnings++;
      say('Blup… blup…');
      g.sfx('toy');
      return;
    }
    if (p.phase !== 'warning' || at < PUD_WARN) return;
    Object.assign(p, { phase: 'jump', since: g.time, warned: at, landed: false });
    p.jumps++;
    say('Hop!');
    g.sfx('boing');
  }

  land() {
    // He comes down with a smack: whoever stands near hops a short way off.
    const p = this.pudding, g = this.g, u = g.u;
    g.sfx('land');
    g.fx.ring(p.x, p.spot.py - 10 * u, u, 'rgba(255,214,226,.9)');
    g.fx.shake(1.6 * u, .12);
    const reach = Math.max(200 * u, g.W * .3);
    for (const h of g.hamsters) {
      const calm = h.free || ['sleep', 'pant', 'dizzy'].includes(h.state);
      if (!calm || h.ride || h.rooted || h.held) continue;
      const dx = h.x - p.x, dy = h.y - p.y, d = Math.hypot(dx, dy) || 1;
      if (d > reach) continue;
      h.food = null;
      h.launch(h.x + dx / d * 50 * u, h.y + dy / d * 38 * u, { T: .4, H: 36, next: 'run', nextT: .7 });
      p.bounced++;
    }
  }

  pointerDown(x, y) {
    const g = this.g, u = g.u, p = this.pudding, k = this.carousel;
    if (p && p.phase !== 'jump' && Math.hypot(x - p.x, y - p.y) <= Math.max(27, 37 * u)) {
      if (p.bubble) p.bubble.age = p.bubble.dur;
      Object.assign(p, { phase: 'calm', since: g.time });
      p.bubble = g.sayAt(p.x, p.y - 44 * u, 'Hihihi, to šimrá!');
      p.giggles++;
      g.sfx('toy');
      g.fx.sparkle(p.x, p.y, 10, u, '#ffc4d4');
      return true;
    }
    if (k) {
      const s = k.k, onPlate = ((x - k.x) / (TURN_RX * s)) ** 2 + ((y - k.y - 4 * s) / ((TURN_RY + 6) * s)) ** 2 <= 1;
      const onCake = Math.abs(x - k.x) <= (CAKE_W / 2 + 4) * s && y <= k.y + CAKE_FOOT * s && y >= k.y - (CAKE_H + 56) * s;
      if (onPlate || onCake) {
        // (a rider in reach is caught: the finger takes him, not the plate under him)
        // (on the cake itself only somebody standing in front of it)
        if (g.hamsters.some(h => h.isGrabbable() && h.containsPoint(x, y, 14 * u) && (!onCake || h.y + h.radius * .68 > k.y))) return false;
        this.stopCarousel(x, y);
        return true;
      }
    }
    return false;
  }

  // ── The bell of the oven ──

  updateBell() {
    const b = this.bell, g = this.g, at = g.time - b.since, u = g.u;
    if (b.phase === 'tick') {
      if (g.time >= b.next) { Object.assign(b, { phase: 'tell', since: g.time }); this.warnings++; g.sfx('tick'); }
    } else if (b.phase === 'tell') {
      if (at < BELL_TELL) return;
      Object.assign(b, { phase: 'ring', since: g.time, told: at });
      b.rings++;
      g.sfx('beep');
      // (the bell says it itself, in a bubble at the foot of the oven)
      g.sayAt(b.x + 52 * b.s, b.y + 26 * b.s, b.rings % 2 ? 'Cink!' : 'Cililink!');
      let n = 0;
      for (const h of g.hamsters) {
        if (!h.free && !['sleep', 'pant'].includes(h.state)) continue;
        if (h.ride || h.rooted) continue;
        // Everybody stops and sniffs: something good is coming out of the oven.
        this.hold(h, 1.05, 'sniff');
        h.listenAt = g.time;
        n++;
      }
      b.listeners = n;
    } else if (b.phase === 'ring') {
      if (at < 1.0) return;
      Object.assign(b, { phase: 'puff', since: g.time });
      b.puffs++;
      g.sfx('pop');
    } else if (at >= .9) {
      Object.assign(b, { phase: 'tick', since: g.time, next: g.time + 4.2 });
      // Every other batch a seed rolls off the tray.
      if (b.puffs % 2 === 0 && g.coins.length < 3) {
        const p = this.fit(b.ox + 40 * u, b.foot + 70 * u, 34 * u);
        g.coins.push({ id: Math.random(), x: p.x, y: p.y, lifetime: 9 });
      }
    }
  }

  // ── Mlsoun ──
  // He does not hunt for plates like Jedlík: he follows a trail of crumbs, one after
  // another, picking them up as he walks. At the sweet at its end he sits down with
  // full cheeks and nibbles: nothing moves him then, the best moment to catch him.
  // Left alone, the sugar goes to his paws and he dashes off.

  sweetTooth(h, dt) {
    const g = this.g, r = h.radius, u = g.u, m = this.sweet;
    if (h.held) return false;
    if (h.sugar && !h.rooted && h.state !== 'eat') {
      // The nibble is over: a dash on sugar, then a new trail.
      h.sugar = false;
      h.cheeks = 0;
      h._go('run', 1.4);
      h._pick(true);
      h.rushT = 1.4;
      m.wait = 2.6;
      g.fx.sparkle(h.x, h.y, 6, u, '#fff6dc');
      return false;
    }
    if (h.rushT > 0) { h.rushT -= dt; return false; }
    if (h.rooted || h.state === 'eat') return false;
    if (!m.trail.length) {
      m.wait -= dt;
      if (m.wait <= 0) { this.layTrail(h); m.wait = .8; m.stuck = 0; }
      return false;
    }
    const next = m.trail[0], foot = h.y + r * .45;
    if (Math.abs(next.x - h.x) < 12 * u && Math.abs(next.y - foot) < 12 * u) {
      m.trail.shift();
      m.stuck = 0;
      if (next.sweet) {
        h.vx = h.vy = 0;
        h.burst = false;
        h.food = null;
        h._go('eat', NIBBLE_TIME);
        h.cheeks = 1;
        h.sugar = true;
        h.rooted = { until: g.time + NIBBLE_TIME, x: h.x, y: h.y };
        m.nibbles++;
        m.last = { id: h.id, at: g.levelTime, x: h.x, y: h.y };
        g.say(h, 'mlsoun');
      } else {
        m.eaten++;
        h.cheeks = Math.min(.66, h.cheeks + .33);
        h.sqv = 3;
        g.sfx('nibble');
        g.fx.crumbs(next.x, next.y - 4 * u, 3, u);
      }
      return false;
    }
    // (a pause on the way is his own business; then on along the crumbs)
    if (h.state === 'sniff') return false;
    const p = h._fit(next.x, next.y - r * .45);
    m.stuck += dt;
    if (Math.hypot(p.x - next.x, p.y - (next.y - r * .45)) > 8 * u || m.stuck > 7) {
      // (something stands on it now: that crumb is lost)
      m.trail.shift();
      m.stuck = 0;
      return false;
    }
    Object.assign(h, { targetX: p.x, targetY: p.y, nextTarget: null });
    if (h.state !== 'wander') h._go('wander', 1);
    h.stateTimer = Math.max(h.stateTimer, .5);
    return false;
  }

  layTrail(h) {
    // Three crumbs and a sweet in a gentle bend, over open floor, clear of everything else.
    const g = this.g, u = g.u, r = h.radius, a = g.area, m = this.sweet;
    // (the top edge stays clear of the HUD and the hint; only the room left to the neighbours shrinks when it is crowded)
    const free = (x, y, keep) => {
      if (x < a.minX || x > a.maxX || y < a.minY + r * 1.5 || y > Math.min(a.maxY + r * .3, g.H - 30 * u)) return false;
      const p = this.fit(x, y - r * .45, r);
      if (Math.hypot(p.x - x, p.y - (y - r * .45)) > 1) return false;
      if ([...g.coins, ...g.foods].some(c => Math.hypot(c.x - x, c.y - y) < 44 * u)) return false;
      return !g.hamsters.some(o => o !== h && o.isVisible() && o.state !== 'home' && Math.hypot(o.x - x, o.y - r * .3 - y) < r * keep);
    };
    const need = m.nibbles || m.fails > 1 ? 2 : 3;
    let best = [];
    // (wide and roomy first, then tighter steps and closer neighbours, so a crowded room still gets a short trail)
    for (const [gap0, keep, tries] of [[66, 2.3, 30], [54, 2.3, 30], [44, 1.9, 40], [36, 1.6, 50]]) {
      if (best.length >= need) break;
      for (let i = 0; i < tries && best.length < 4; i++) {
        const gap = gap0 * u, dir = Math.random() * TAU, bend = (Math.random() - .5) * .7, pts = [];
        let x = h.x, y = h.y + r * .45, d = dir;
        for (let n = 0; n < 4; n++) {
          x += Math.cos(d) * gap * (n ? 1 : 1.35);
          y += Math.sin(d) * gap * (n ? .8 : 1.1);
          d += bend;
          if (!free(x, y, keep)) break;
          pts.push({ x, y, age: -n * .12, kind: n % 3 });
        }
        if (pts.length > best.length) best = pts;
      }
    }
    if (best.length < need) {
      // (no room for a trail just now: try again a little later; a lone sweet only if even two crumbs never fit)
      m.fails = (m.fails || 0) + 1;
      if (best.length >= 2 && m.fails >= 2) {
        // (two crumbs are a trail too)
      } else if (m.fails < 6) return;
      else {
        best = [];
        for (let i = 0; i < 24 && !best.length; i++) {
          const dir = Math.random() * TAU, d = r * (1.7 + Math.random() * 1.6), x = h.x + Math.cos(dir) * d, y = h.y + r * .45 + Math.sin(dir) * d * .8;
          if (free(x, y, 2)) best.push({ x, y, age: 0, kind: 0 });
        }
        if (!best.length) return;
      }
    }
    m.fails = 0;
    best.at(-1).sweet = true;
    m.trail = best;
  }

  // ── What the game asks of a world ──

  pace() { return 1; }
  canPluck() { return false; }
  remember(text) { this.lastLine = text; }
  onGrab(h) { h.ride = null; h.rooted = null; h.held = null; }

  // A hamster that listens really stands still: nothing (a nap, a sprint, a
  // neighbour's elbow) moves it until the moment is over.
  hold(h, seconds, act = 'freeze') {
    h.vx = h.vy = 0;
    h.burst = false;
    h.food = null;
    h._idle(seconds, act);
    h.held = { until: this.g.time + seconds, x: h.x, y: h.y, act };
  }

  clearSwingLane(dt = 0) {
    const g = this.g;
    // Two bodies never lie across each other, not even in passing: silhouettes that
    // merge get the wrong hamster caught. A body is as tall as it is wide, so the room
    // it needs is squarish. (Somebody held, riding or eating stays; the other one gives way.)
    const hs = g.hamsters.filter(h => !h.ride && (h.free || ['sleep', 'eat', 'pant', 'dizzy'].includes(h.state)));
    for (let i = 0; i < hs.length; i++) for (let j = i + 1; j < hs.length; j++) {
      const a = hs[i], b = hs[j], min = a.radius * 2.4;
      let dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.sqrt(Math.hypot(dx * dx, dy * dy));
      if (d >= min) continue;
      if (d < .01) { dx = a.id < b.id ? 1 : -1; dy = 0; }
      // (Mlsoun on his trail is not to be elbowed off it: the others step aside)
      const keen = (h) => h.type === 'mlsoun' && this.sweet.trail.length > 0 && h.state === 'wander';
      const fa = a.held || a.state === 'eat' || keen(a), fb = b.held || b.state === 'eat' || keen(b);
      if (fa && fb) continue;
      const k = (min - d) * .5 / (Math.hypot(dx, dy) || 1), ka = fa ? 0 : fb ? k : k / 2, kb = fb ? 0 : fa ? k : k / 2;
      if (ka) Object.assign(a, a._fit(a.x - dx * ka, a.y - dy * ka));
      if (kb) Object.assign(b, b._fit(b.x + dx * kb, b.y + dy * kb));
    }
    for (const h of g.hamsters) {
      const root = h.rooted;
      if (root) {
        if (h.state !== 'eat') h.rooted = null;
        else Object.assign(h, { x: root.x, y: root.y, vx: 0, vy: 0, lift: 0 });
      }
      const k = h.held;
      if (!k) continue;
      if (g.time >= k.until || !STANDING.has(h.state)) { h.held = null; continue; }
      if (h.state !== 'sniff' || h.act !== k.act) {
        Object.assign(h, { state: 'sniff', act: k.act, actT: k.until - g.time, stateTimer: k.until - g.time, yawnT: 0 });
      }
      Object.assign(h, { x: k.x, y: k.y, vx: 0, vy: 0, lift: 0 });
    }
    this.carry(dt);
  }
  tapVineLine() { return false; }

  constrainFlight(h) {
    if (h.state !== 'fly') { h.offPlate = false; return; }
    // (the hop down from the plate starts on it)
    if (h.offPlate) return;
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
    for (const q of this.sweet.trail) {
      if (q.age <= 0) continue;
      const k = Math.min(1, q.age * 5), w = (q.sweet ? 40 : 48) * u * k, hgt = 36 * u * k;
      if (k < 1) c.drawImage(q.sweet ? this.puffArt : this.crumbArt[q.kind], q.x - w / 2, q.y - hgt * .55, w, hgt);
      else stamp(c, q.sweet ? this.puffArt : this.crumbArt[q.kind], q.x - w / 2, q.y - hgt * .55, w, hgt);
    }
    if (this.bell) this.drawBell(c, t);
    if (this.carousel) this.drawPlate(c, t);
    if (this.pudding) {
      const s = this.pudding.spot;
      stamp(c, this.puddingArt.plate, s.px - 50 * u, s.py - 97 * u, 100 * u, 100 * u);
    }
    this.paintAhead();
    for (const s of g.structures) {
      if (s.type === 'carousel' && !s.draw) s.draw = (ctx, game, time) => this.drawCake(ctx, time);
      if (s.type === 'pudding' && !s.draw) s.draw = (ctx, game, time) => this.drawPudding(ctx, time);
    }
  }

  drawPlate(c, t) {
    const k = this.carousel, s = k.k, art = this.carouselArt;
    const shake = k.phase === 'wobble' ? Math.sin((t - k.since) * 34) * 1.4 * s : 0;
    stamp(c, art.plate, k.x - (TURN_RX + 6) * s + shake, k.y - (TURN_RY + 6) * s, (TURN_RX * 2 + 12) * s, (TURN_RY * 2 + 24) * s);
    // The plate is painted like a pinwheel: its light fields go round with it.
    c.fillStyle = 'rgba(232,250,240,.3)';
    for (let i = 0; i < 4; i++) {
      const a = k.angle + i * TAU / 4;
      c.beginPath();
      c.moveTo(k.x + shake, k.y);
      c.ellipse(k.x + shake, k.y, (TURN_RX - 5) * s, (TURN_RY - 2.6) * s, 0, a, a + TAU / 8);
      c.closePath();
      c.fill();
    }
    // Two cushions mark the places to ride on.
    for (const a of [k.angle, k.angle + Math.PI]) {
      const x = k.x + shake + Math.cos(a) * ORBIT_RX * s, y = k.y + Math.sin(a) * ORBIT_RY * s;
      oval(c, x + 1 * s, y + 2 * s, 19 * s, 8 * s, '#1e4850a0');
      oval(c, x, y, 19 * s, 8 * s, '#c64668');
      oval(c, x, y - 1 * s, 16 * s, 6 * s, '#ec7a92');
      oval(c, x - 4 * s, y - 2.4 * s, 6 * s, 1.8 * s, '#ffd0dc');
    }
    // Gold beads round the rim show that it turns.
    for (let i = 0; i < 10; i++) {
      const a = k.angle + i * TAU / 10, x = k.x + shake + Math.cos(a) * (TURN_RX - 9) * s, y = k.y + Math.sin(a) * (TURN_RY - 4.4) * s;
      if (k.speed > .5) for (let j = 1; j <= 3; j++) {
        const b = a - j * .075;
        oval(c, k.x + Math.cos(b) * (TURN_RX - 9) * s, k.y + Math.sin(b) * (TURN_RY - 4.4) * s, (2.4 - j * .5) * s, (1.7 - j * .35) * s, `rgba(255,240,190,${.5 - j * .13})`);
      }
      oval(c, x + .6 * s, y + .9 * s, 2.7 * s, 1.9 * s, '#1e4850');
      oval(c, x, y, 2.7 * s, 1.9 * s, i % 5 ? '#f0d488' : '#fff6d0');
    }
  }

  drawCake(c, t) {
    const k = this.carousel, s = k.k, art = this.carouselArt, at = t - k.since;
    // Before it starts again the cake rocks on its plate: a clear second of warning.
    const rock = k.phase === 'wobble' ? Math.sin(at * 21) * (.045 + .04 * at / TURN_WOBBLE) : k.spot.wob > 0 ? Math.sin(t * 40) * k.spot.wob * .08 : 0;
    c.save();
    c.translate(k.x, k.y + CAKE_FOOT * s);
    c.rotate(rock);
    stamp(c, art.cake, -(CAKE_W / 2 + 20) * s, -(CAKE_H + 84 + CAKE_FOOT) * s, (CAKE_W + 40) * s, (CAKE_H + 100) * s);
    c.restore();
    if (k.phase === 'wobble') {
      // (little strokes of movement at both sides)
      c.save();
      c.lineCap = 'round';
      c.lineWidth = 2.2 * s;
      for (const d of [-1, 1]) for (let i = 0; i < 2; i++) {
        const a = .4 + .4 * Math.sin(at * 12 + i * 2 + d), x = k.x + d * (CAKE_W * .5 + 9 + i * 6) * s, y = k.y - (CAKE_H * (.7 - i * .34)) * s;
        c.strokeStyle = `rgba(255,250,236,${a.toFixed(3)})`;
        c.beginPath();
        c.moveTo(x, y - 7 * s);
        c.quadraticCurveTo(x + d * 4 * s, y, x, y + 7 * s);
        c.stroke();
      }
      c.restore();
    }
  }

  drawPudding(c, t) {
    const p = this.pudding, u = this.g.u, at = t - p.since, s = p.spot;
    let pose = 'calm', lean = Math.sin(t * 2.6) * .045, tall = 1 + Math.sin(t * 5.2) * .014, lift = 0;
    if (p.phase === 'warning') {
      const k = Math.min(1, at / PUD_WARN);
      pose = 'blup';
      lean = Math.sin(at * 27) * (.06 + .07 * k);
      tall = 1 - .07 * k + Math.sin(at * 41) * .022;
    } else if (p.phase === 'jump') {
      const k = Math.min(1, at / PUD_AIR), down = at - PUD_AIR;
      pose = 'blup';
      lift = Math.sin(Math.PI * k) * 48 * u;
      tall = down < 0 ? 1 + .2 * Math.sin(Math.PI * k) : 1 - .3 * Math.exp(-down * 8) * Math.cos(down * 30);
      lean = down < 0 ? 0 : Math.sin(down * 24) * .08 * Math.exp(-down * 5);
    } else if (p.phase === 'calm') {
      pose = at < 1.4 ? 'giggle' : 'calm';
      tall = at < 1.4 ? 1 + Math.abs(Math.sin(at * 13)) * .05 : .95 + Math.sin(t * 2.2) * .008;
      lean = at < 1.4 ? Math.sin(at * 18) * .04 : Math.sin(t * 1.4) * .015;
    } else {
      // (a slow pulse of light on the plate says he can be tapped)
    }
    c.save();
    c.translate(s.px, s.py - 13 * u - lift);
    c.transform(1 / Math.sqrt(tall), 0, lean, tall, 0, 0);
    stamp(c, this.puddingArt[pose], -50 * u, -84 * u, 100 * u, 100 * u);
    c.restore();
  }

  drawBell(c, t) {
    const b = this.bell, s = b.s, at = t - b.since;
    const tell = b.phase === 'tell', ring = b.phase === 'ring';
    // The oven window glows while the bell gathers breath.
    if (tell || ring || b.phase === 'puff') {
      c.save();
      c.globalAlpha = tell ? .3 + .5 * at / BELL_TELL + .12 * Math.sin(at * 14) : ring ? Math.max(.2, 1 - at * .6) : Math.max(0, .4 - at * .5);
      c.globalCompositeOperation = 'screen';
      stamp(c, this.ovenGlow, b.ox - 60 * s, b.foot - 74 * s, 120 * s, 90 * s);
      c.restore();
    }
    const swing = tell ? Math.sin(at * 19) * .5 * Math.min(1, .3 + at / BELL_TELL) : ring ? Math.sin(at * 30) * .6 * Math.max(0, 1 - at * 1.1) : 0;
    c.save();
    c.translate(b.x, b.y);
    c.rotate(swing);
    stamp(c, this.bellArt, -20 * s, -6 * s, 40 * s, 44 * s);
    c.restore();
    if (ring && at < .8) {
      // Rings of sound leave the bell.
      c.save();
      c.lineCap = 'round';
      c.lineWidth = 2.4 * s;
      for (let i = 0; i < 3; i++) {
        const r = (24 + i * 9 + at * 22) * s;
        c.strokeStyle = `rgba(255,236,170,${((1 - at / .8) * (.9 - i * .22)).toFixed(3)})`;
        for (const a of [0, Math.PI]) {
          c.beginPath();
          c.arc(b.x, b.y + 18 * s, r, a - .5, a + .5);
          c.stroke();
        }
      }
      c.restore();
    }
    if (ring || b.phase === 'puff') {
      // The smell of the baking drifts up from the oven door.
      const k = ring ? at : 1 + at;
      c.save();
      c.lineCap = 'round';
      c.lineWidth = 3 * s;
      for (let i = 0; i < 3; i++) {
        const x = b.ox + (i - 1) * 20 * s, y = b.foot - 20 * s - k * 22 * s - i * 6 * s, a = Math.max(0, .5 - Math.abs(k - .9) * .5);
        c.strokeStyle = `rgba(255,248,230,${a.toFixed(3)})`;
        c.beginPath();
        c.moveTo(x, y);
        c.bezierCurveTo(x + 8 * s, y - 8 * s, x - 8 * s, y - 16 * s, x + 2 * s, y - 25 * s);
        c.stroke();
      }
      c.restore();
    }
  }

  drawWheel() {}

  drawHomeBack(c) {
    const { home: h, u } = this.g;
    stamp(c, this.houseBack, h.x - HOUSE_SIDE * u, h.y - this.houseTop, h.w + 2 * HOUSE_SIDE * u, h.h * HOUSE_H + this.houseTop);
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
    stamp(c, this.houseFront, h.x - HOUSE_SIDE * u, h.y - this.houseTop, h.w + 2 * HOUSE_SIDE * u, h.h * HOUSE_H + this.houseTop);
    const b = this.label;
    stamp(c, b.art, b.x, b.y, b.w, b.h);
  }

  drawHouse(c, s, occupants, t, outfit) {
    const b = s.visual, u = this.g.u, k = s.open, ease = k * k * (3 - 2 * k);
    const sway = Math.sin(t * 40) * Math.max(0, s.wob) * 5;
    stamp(c, s.back, b.x, b.y, b.w, b.h);
    for (const h of occupants) if (h.peekTimer > 0) {
      c.save();
      c.translate(s.px, s.py - s.h * .86 + (1 - k) * 32 * s.k);
      this.painted(c, () => h.drawPeek(c, outfit, h.radius * .78, t));
      c.restore();
    }
    stamp(c, s.front, b.x, b.y, b.w, b.h);
    // The lid: on the tin, or lifted on the head of whoever looks out.
    c.save();
    c.translate(b.x + b.w / 2 + sway, b.y + (TIN_TOP + 24) * s.k - ease * LID_LIFT * u);
    c.rotate(sway * .01 - ease * .2);
    stamp(c, s.lid, -b.w / 2, -(TIN_TOP + 24) * s.k, b.w, b.h);
    c.restore();
    if (k > .05 || !this.g.hamsters.some(h => h.state === 'hiding' && h.inHouse === s)) return;
    // Somebody is inside: the shut tin twinkles to say "tap me".
    for (const [i, [dx, dy]] of [[-43, -68], [38, -79], [50, -40]].entries()) {
      const size = 24 * u * Math.max(0, Math.sin(t * 3.4 + i * 2.1)) ** 2;
      if (size > 3) c.drawImage(this.glintArt, s.px + dx * s.k - size / 2, s.py + dy * s.k - size / 2, size, size);
    }
  }

  seed(c, seed, t) {
    const { u } = this.g, y = seed.y - 2 * u * Math.sin(t * 3 + seed.x);
    contactShadow(c, seed.x, seed.y + 12 * u, 12 * u, 3.6 * u);
    stamp(c, this.seedArt, seed.x - 28 * u, y - 28 * u, 56 * u, 56 * u);
  }

  notice(c, text, opacity, display = false) {
    // (a hint that says "tap the tin" is over once the lid has been up: it goes with the lid)
    if (!display && this.g.level.w6.hintTill === 'lid') opacity *= 1 - (this.lidSeen || 0);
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
      ctx.fillStyle = light(ctx, x, 0, x + w * .4, h, ['#fffaf0', '#fdeed4', '#f2dcbc']);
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
    const maxH = beside ? 64 * u : Math.min(home.y - HOUSE_TOP * u - this.hud - 10 * u, 73 * u);
    return { cx: beside ? 20 * u + maxW / 2 : W / 2, cy: this.hud + 6 * u + maxH / 2, maxW, maxH };
  }

  placeBubble(b, box, ax, ay, home, avoid, minY, maxY) {
    const u = this.g.u, d = 14 * u;
    const seeds = this.g.coins.map(({ x, y }) => ({ x: x - d, y: y - d, w: 2 * d, h: 2 * d }));
    return bubbleRect(box.bx, box.by, box.bw, box.bh, this.g.hamsters, [...home, this.homeBounds], {
      ax, ay, u, W: this.g.W, minY, maxY, speaker: b.h,
      avoid: [...avoid, ...this.keepOut(), ...seeds, ...(this.bell ? [{ x: this.bell.x - 24 * this.bell.s, y: this.bell.y - 15 * this.bell.s, w: 48 * this.bell.s, h: 60 * this.bell.s }] : [])], withTail: !!b.h,
    });
  }

  state() {
    const g = this.g, k = this.carousel, p = this.pudding, b = this.bell, m = this.sweet;
    return { home: this.homeBounds, props: this.keepOut(), bodies: g.hamsters.map(h => hamsterRect(h, g.u)),
      bubbles: g.bubbleBoxes || [], seeds: g.coins.map(({ x, y }) => ({ x, y })),
      tin: this.tin && { ...this.tin.bbox, open: this.tin.open },
      carousel: k && { ...k.box, cx: k.x, cy: k.y, phase: k.phase, angle: k.angle, speed: k.speed, stops: k.stops, starts: k.starts, wobbled: k.wobbled ?? null,
        rides: k.rides, hidden: k.hidden, lastHidden: k.lastHidden ?? null, riders: this.riders().map(h => h.id), behind: this.riders().filter(h => h.ride.behind).map(h => h.id) },
      pudding: p && { ...p.box, cx: p.x, cy: p.y, phase: p.phase, jumps: p.jumps, warned: p.warned ?? null, bounced: p.bounced, giggles: p.giggles },
      bell: b && { x: b.x, y: b.y, phase: b.phase, rings: b.rings, told: b.told ?? null, listeners: b.listeners ?? 0, puffs: b.puffs },
      mlsoun: { nibbles: m.nibbles, eaten: m.eaten, last: m.last, trail: m.trail.map(({ x, y, sweet }) => ({ x, y, sweet: !!sweet })) },
      warnings: this.warnings };
  }
}

function brassBell(c) {
  // Units: hung at (0, 0), about 34 tall.
  c.strokeStyle = GOLD[3];
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 2, 3, 0, TAU);
  c.stroke();
  c.beginPath();
  c.moveTo(-3.5, 6);
  c.bezierCurveTo(-11, 9, -9, 22, -15, 28);
  c.lineTo(15, 28);
  c.bezierCurveTo(9, 22, 11, 9, 3.5, 6);
  c.closePath();
  c.fillStyle = light(c, -15, 6, 15, 28, [GOLD[0], GOLD[1], GOLD[2], GOLD[3]]);
  c.fill();
  oval(c, 0, 28, 15, 3.4, light(c, -15, 0, 15, 0, [GOLD[1], GOLD[2], GOLD[3]]));
  oval(c, 0, 31.5, 3.6, 3.6, light(c, -3, 28, 3, 35, [GOLD[1], GOLD[3]]));
  bloom(c, -5, 16, 4, 8, [[0, '#fffbe6d0'], [1, '#fffbe600']]);
}

function* sceneSteps(c, W, H, top, floor, u, scene, mirror, stepped) {
  // (a low screen keeps the home on the right: the room is then drawn unmirrored)
  const v = SCENES[scene];
  if (!!v.mirror === mirror) { yield* bakerySteps(c, W, H, top, floor, u, scene, stepped); return; }
  c.save();
  c.translate(W, 0);
  c.scale(-1, 1);
  yield* bakerySteps(c, W, H, top, floor, u, scene, stepped);
  c.restore();
}
