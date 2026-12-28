import { bloom, contactShadow, furBloom, grain, layer, light, materialRandom, oval, settle, softStamp, stamp } from './material.js';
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
    hint: 'Posbírej křečky na mýtině a dones je domů!', tip: 'Ťukni do listí, chvilku počkej a chyť křečka, až vykoukne.', times: [65, 13, 27] },
  { ham: ['lianar', 'obyc', 'zvedavec', 'sprinter'], speed: 1.01, structs: ['hide'], w4: { scene: 1, vine: true },
    hint: 'Ťukni na liánu. Křečka chyť dole v oblouku!', tip: 'Počkej, až bude Lianář uprostřed oblouku. Tam se nejlépe chytá.', times: [70, 18, 38] },
  { ham: ['obyc', 'jedlik', 'zvedavec', 'spac'], speed: 1.02, structs: ['hide'], w4: { scene: 2, parrot: true },
    hint: 'Papoušek opakuje po křečcích. Ťukni na něj a odletí!', tip: 'Když papoušek roztáhne křídla, ťukni na něj dřív, než zakřičí.', times: [70, 18, 32] },
  { ham: ['lianar', 'zvedavec', 'sprinter', 'spac', 'obyc'], speed: 1.06, structs: ['hide'], w4: { scene: 3, vine: true, parrot: true },
    hint: 'Liána houpe, papoušek brebentí. Koho chytíš první?', tip: 'Odežeň papouška a počkej uprostřed dráhy liány.', times: [80, 21, 37] },
  { ham: ['obyc', 'zvedavec', 'sprinter', 'lianar', 'spac', 'jedlik'], speed: 1.05, structs: ['hide'], w4: { scene: 4, rain: true },
    event: 'jungleRain', title: 'Tropický liják!', hint: 'V loužích křečci zpomalí. Pod listy je sucho!', tip: 'V louži mají pomalé tlapky. Zkus je chytit právě tam.', times: [95, 25, 45] },
  { ham: ['kral', 'lianar', 'sprinter', 'spac', 'obyc', 'jedlik', 'zvedavec'], speed: 1.1, structs: ['hide', 'wheel'],
    w4: { scene: 5, vine: true, parrot: true }, event: 'jungleKing', title: 'Král mýtiny!',
    hint: 'Nejdřív dones domů krále s korunkou!', tip: 'Král musí domů první. Potom zkus liánu a kolečko.', times: [105, 29, 52] },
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
  { falls: .31, left: -.05, right: 1.01, bush: [.23, 116], tint: ['#f6dda0', '#dbd99c', '#9dac78', '#718b68'], ground: ['#b6ad74', '#ddc69a', '#c4aa7e', '#a28c67'] },
  { falls: .76, left: .015, right: 1.13, bush: [.22, 296], mirror: true, tint: ['#eddfa7', '#d2d49a', '#92ad87', '#638a78'], ground: ['#b1aa77', '#d6c9a0', '#b9b08a', '#99916a'] },
  { falls: .50, shaft: true, left: -.09, right: 1.02, bush: [.24, 132], tint: ['#f6e1aa', '#d7d79a', '#a9b382', '#71997a'], ground: ['#bfb379', '#dfc99e', '#c4a982', '#a48c6a'] },
  { falls: .20, shaft: true, left: -.03, right: 1.11, bush: [.75, 182], tint: ['#f1d5a5', '#d9d59c', '#91ad86', '#73998e'], ground: ['#b5b083', '#d5c6a5', '#b8a98b', '#928c72'] },
  { falls: .70, left: .01, right: 1.04, bush: [.78, 123], mirror: true, tint: ['#dcdcb0', '#bdcda3', '#89aa90', '#66877c'], ground: ['#a4a582', '#c7bc9a', '#b3a68a', '#8e8d75'] },
  { falls: .41, shaft: true, left: -.04, right: 1.02, bush: [.76, 222], tint: ['#f8deb0', '#e3d59b', '#a6b27f', '#7a946e'], ground: ['#bcb17a', '#e1c89d', '#c8aa82', '#9f8c64'] },
];

function* waterfall(c, x, y, u) {
  // A far rock wall with an overhang: the water tips over its lip, falls in
  // uneven strands and ends in foam and a pool with a broken shore.
  c.save();
  c.translate(x, y);
  c.scale(u, u);
  const rand = materialRandom(976);
  const rock = ['#adb596', '#889b81', '#708b79', '#5f7b70'];
  // Haze that settles the wall into the far foliage.
  for (const [px, py, w, h] of [[0, -22, 78, 62], [-36, -34, 34, 46], [34, -40, 33, 52]]) {
    bloom(c, px, py, w, h, [[0, '#8a9b8080'], [.66, '#7991806a'], [1, '#84a08a00']]);
  }
  c.beginPath();
  c.moveTo(-64, 78);
  c.bezierCurveTo(-66, 12, -52, -24, -45, -46);
  c.bezierCurveTo(-41, -62, -33, -78, -20, -84);
  c.bezierCurveTo(-8, -92, 10, -88, 21, -82);
  c.bezierCurveTo(36, -76, 42, -58, 47, -40);
  c.bezierCurveTo(54, -16, 66, 14, 65, 78);
  c.closePath();
  c.fillStyle = light(c, -42, -84, 44, 40, rock);
  c.fill();
  c.save();
  c.clip();
  grain(c, -64, -92, 128, 140, 'felt', 431, 1.2);
  yield;
  // Ledges and cracks of the wall.
  for (let i = 0; i < 9; i++) {
    const py = -74 + i * 12 + rand() * 6, px = -46 + rand() * 20, len = 50 + rand() * 40;
    c.beginPath();
    c.moveTo(px, py);
    c.bezierCurveTo(px + len * .3, py - 5 + rand() * 6, px + len * .7, py + rand() * 7, px + len, py - 3 + rand() * 8);
    c.strokeStyle = i % 2 ? '#dfe0b632' : '#4d665c38';
    c.lineWidth = 1 + rand() * 1.8;
    c.stroke();
  }
  // The hollow under the overhang, behind the falling water.
  bloom(c, 1, -30, 27, 30, [[0, '#4f6a6190'], [.6, '#5a766a58'], [1, '#5a766a00']]);
  bloom(c, 1, -45, 38, 7, [[0, '#3f5a54a0'], [.6, '#4a665c60'], [1, '#4a665c00']]);
  // Moss creeping down from the top.
  bloom(c, -22, -82, 30, 16, [[0, '#8fa262c0'], [.6, '#8fa26270'], [1, '#8fa26200']]);
  bloom(c, 26, -74, 24, 14, [[0, '#9aa966b0'], [.6, '#9aa96660'], [1, '#9aa96600']]);
  grain(c, -50, -92, 100, 26, 'moss', 433, 1.6);
  c.restore();
  yield;
  // The overhanging ledge, and the stream arriving along its top.
  c.beginPath();
  for (const [i, [px, py]] of [[-40, -55], [-34, -60], [-22, -61], [-13, -59], [14, -59], [24, -61], [35, -59], [41, -54],
    [36, -49], [22, -47], [6, -45], [-12, -45.5], [-26, -47.5], [-37, -50]].entries()) i ? c.lineTo(px, py) : c.moveTo(px, py);
  c.closePath();
  c.fillStyle = light(c, 0, -62, 0, -45, ['#d6d7b0', '#a9b491', '#748a7b', '#526c66']);
  c.fill();
  c.beginPath();
  c.moveTo(-7, -63);
  c.lineTo(7, -63);
  c.lineTo(14, -55);
  c.lineTo(-13, -55);
  c.closePath();
  c.fillStyle = light(c, 0, -63, 0, -55, ['#cfe3cf00', '#e2eed8a0', '#f8f3dad8']);
  c.fill();
  // A soft sheet first, wider at the bottom, then strands of unequal width
  // and length over it.
  c.beginPath();
  c.moveTo(-14, -57);
  c.bezierCurveTo(-13, -50, -15, -20, -19, 25);
  c.lineTo(22, 25);
  c.bezierCurveTo(16, -18, 15, -50, 15, -57);
  c.quadraticCurveTo(0, -61, -14, -57);
  c.fillStyle = light(c, 0, -58, 3, 26, ['#f4eed0a8', '#cfe6d288', '#bddac678', '#eef0d2a0']);
  c.fill();
  for (let i = 0; i < 26; i++) {
    const px = rand() * 26 - 13, from = -57 + rand() * 3, to = i % 3 ? 24 : -20 + rand() * 40;
    const spread = 1.1 + (to + 57) / 80 * .35, wide = i % 6 === 0;
    c.strokeStyle = i % 5 ? light(c, 0, from, 2, to, ['#fbf6dc00', wide ? '#e4f0dc70' : '#f4f4dcb0', wide ? '#d3e9d660' : '#d3e9d690', '#f0ecc800'])
      : light(c, 0, from, 2, to, ['#8fb5a400', '#8fb5a450', '#8fb5a400']);
    c.lineWidth = wide ? 2.6 + rand() * 2.4 : .5 + rand() * 1.4;
    c.beginPath();
    c.moveTo(px, from);
    c.bezierCurveTo(px - .8 + rand() * 1.6, from + (to - from) * .35, px * 1.05 + rand() * 2 - 1, from + (to - from) * .7, px * spread + 1.5, to);
    c.stroke();
  }
  // The lip: a bright fold where the water bends over the edge.
  bloom(c, 1, -55, 17, 4.5, [[0, '#fffbe6c8'], [.6, '#f3f1d660'], [1, '#f3f1d600']]);
  // The pool with an uneven shore.
  const blob = (x, y, rx, ry, k, rough = 1) => {
    c.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = i / 40 * TAU;
      const r = 1 + rough * (.13 * Math.sin(a * 3 + 1.1 + k) + .08 * Math.sin(a * 5 + .4 + k * 3) + .05 * Math.sin(a * 9 + k * 2));
      const px = x + Math.cos(a) * rx * r, py = y + Math.sin(a) * ry * r;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.closePath();
  };
  const shore = (rx, ry, k) => blob(3, 31, rx, ry, k);
  shore(57, 11.5, .7);
  c.fillStyle = '#e4dcb470';
  c.fill();
  shore(52, 9.5, 0);
  c.fillStyle = light(c, -27, 22, 30, 40, ['#b7c9ac', '#93b7a4', '#7b9c89']);
  c.fill();
  c.save();
  c.clip();
  bloom(c, -8, 27, 34, 5, [[0, '#f1f0d280'], [.6, '#e3ecd030'], [1, '#e3ecd000']]);
  c.strokeStyle = '#f3f0d468';
  c.lineWidth = .9;
  for (const [rx, ry] of [[24, 4.4], [35, 6.6]]) {
    c.beginPath();
    c.ellipse(2, 28, rx, ry, 0, .08 * Math.PI, .92 * Math.PI);
    c.stroke();
  }
  c.restore();
  // Mossy rocks at both sides, standing in the shore.
  for (const [i, [px, py, rx, ry]] of [[-39, 10, 20, 19], [-54, 26, 15, 10], [-27, 29, 12, 7], [37, 5, 16, 22], [52, 24, 16, 12], [31, 30, 9, 6.5]].entries()) {
    oval(c, px + 1, py + ry * .82, rx * 1.05, ry * .3, '#55695a48');
    c.save();
    blob(px, py, rx, ry, i * 1.7, .8);
    c.fillStyle = light(c, px - rx * .7, py - ry, px + rx * .6, py + ry, ['#c9caa6', '#a0aa8c', '#7d8f7c', '#62786d']);
    c.fill();
    c.clip();
    bloom(c, px - rx * .15, py - ry * .8, rx * 1.05, ry * .75, [[0, '#93a763e0'], [.6, '#8a9f5e90'], [1, '#8a9f5e00']]);
    grain(c, px - rx, py - ry, rx * 2, ry * 1.1, 'moss', 440 + i, 1.8);
    bloom(c, px + rx * .4, py + ry * .6, rx * .8, ry * .6, [[0, '#4c635a60'], [1, '#4c635a00']]);
    c.restore();
  }
  // Foam where the fall lands, and mist above it.
  for (let i = 0; i < 16; i++) {
    const px = 2 + (rand() - .5) * 46, py = 23 + rand() * 6 - Math.abs(px - 2) * .05, r = 2.4 + rand() * 4.2;
    bloom(c, px, py, r * 1.5, r, [[0, '#fffbe8e0'], [.55, '#f6f3d890'], [1, '#f1f0d200']]);
  }
  bloom(c, 2, 17, 40, 16, [[0, '#f4f1d670'], [.57, '#e0e8c830'], [1, '#d6e3bc00']]);
  c.restore();
}

export function drawJungle(c, W, H, top, floor, u, scene = 0) {
  for (const step of jungleSteps(c, W, H, top, floor, u, scene, false)) { /* paint the preview */ }
}

// `stepped`: the steps are spread over frames, so each one rasterizes what it drew (see settle);
// a synchronous run skips that and pays for the raster once.
export function* jungleSteps(c, W, H, top, floor, u, scene = 0, stepped = true) {
  const v = VIEWS[scene], rand = materialRandom(3301 + scene * 712), wall = floor - top;
  const scale = clamp(wall / 169, .36, 1.5);
  const ax = W * v.falls;
  c.fillStyle = light(c, W * .28, top - 40 * scale, W * .72, floor + 60 * scale, v.tint);
  c.fillRect(0, 0, W, floor + 20 * scale);
  // The distant shapes share a single blur pass. Blurring each fill and
  // stroke makes the renderer allocate and composite hundreds of surfaces.
  const transform = c.getTransform(), dpr = Math.hypot(transform.a, transform.b);
  const flush = () => { if (stepped && c.canvas.width * c.canvas.height >= 5e5) settle(c.canvas); };
  const depthH = Math.min(H, floor + 50 * scale);
  const far = layer(W, depthH, dpr, () => {});
  const back = far.getContext('2d');
  for (let i = 0; i < 23; i++) {
    const x = rand() * W, s = (7 + rand() * 32) * scale;
    trunk(back, x, top - 15, top + wall * (.51 + rand() * .4), s, (rand() - .5) * 65 * scale, true, i);
    if (i % 3 === 2) { settle(far); yield; }
  }
  for (let i = 0; i < 47; i++) {
    const x = rand() * W, y = top + rand() * wall * .92;
    leaf(back, x, y, (18 + rand() * 105) * scale, (10 + rand() * 30) * scale, rand() * TAU,
      ['#e0db9d', '#bdc493', '#9aaf89', '#809a7d'], i, false);
    if (i % 6 === 5) { settle(far); yield; }
  }
  settle(far);
  yield;
  c.save();
  c.beginPath();
  c.rect(0, top, W, floor - top + 36 * scale);
  c.clip();
  c.filter = `blur(${Math.max(1.4, 3.4 * scale)}px)`;
  stamp(c, far, 0, 0, W, depthH);
  c.restore();
  flush();
  yield;

  // Where the parrot perches the falls would read as a hard light block.
  const lightArt = layer(W, depthH, dpr, () => {});
  const lightCtx = lightArt.getContext('2d');
  if (v.shaft) lightShaft(lightCtx, ax, top, floor, scale);
  else for (const step of waterfall(lightCtx, ax, floor - 39 * scale, scale)) {
    if (stepped) settle(lightArt);
    yield;
  }
  settle(lightArt);
  yield;
  c.save();
  c.beginPath();
  c.rect(0, top, W, floor - top + 36 * scale);
  c.clip();
  c.filter = `blur(${Math.max(.7, 1.2 * scale)}px)`;
  stamp(c, lightArt, 0, 0, W, depthH);
  c.restore();
  flush();
  yield;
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
    if (i && i % 36 === 0) { flush(); yield; }
    const x = rand() * W, t = rand(), y = floor + (H - floor) * t;
    const size = (2 + rand() * 14) * (.48 + t) * scale;
    if (i % 3 || x < W * .19 || x > W * .78) {
      bloom(c, x, y, size * 3, Math.max(1, size * .64),
        [[0, i % 2 ? '#f6e1ab35' : '#78835428'], [.52, i % 2 ? '#f6e1ab16' : '#777a541b'], [1, '#89694d00']]);
    }
  }
  yield;
  grain(c, 0, floor, W, H - floor, 'felt', 5619 + scene, .56);
  flush();
  yield;
  for (const step of groundTexture(c, W, H, floor, u, scene)) { flush(); yield; }
  c.restore();
  flush();
  yield;

  const edges = [Math.max(W * v.left, -22 * scale), Math.min(W * v.right, W + 22 * scale)];
  for (const [i, x] of edges.entries()) {
    const dir = i ? -1 : 1;
    const base = floor + (i ? 36 : 58) * scale;
    trunk(c, x, top - 15, base, 67 * scale, -dir * 25 * scale, false, 83 + i);
    flush();
    yield;
    for (let j = 0; j < 17; j++) {
      const y = top + (j < 11 ? rand() * wall * .54 : wall + rand() * 43 * scale);
      leaf(c, x - dir * rand() * 17 * scale, y, (33 + rand() * (j < 11 ? 116 : 57)) * scale,
        (18 + rand() * 28) * scale, i ? Math.PI + (rand() - .5) * 1.7 : (rand() - .5) * 1.7, LEAVES[j % 4], i * 31 + j);
      if (j % 4 === 3) { flush(); yield; }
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
  yield;
  for (const step of undergrowth(c, W, H, top, u, scene)) { flush(); yield; }
  yield;
  // Low foreground leaves are cropped by the lower corners of the lens.
  for (let i = 0; i < 11; i++) {
    const side = i % 2, width = W * .045, x = side ? W + width * .13 : -width * .13;
    const y = H - rand() * 22 * u;
    leaf(c, x, y, (13 + rand() * 16) * u, (5 + rand() * 8) * u, side ? 3.35 + rand() * .75 : -.2 - rand() * .8, LEAVES[i % 4], i + 291);
  }
}

function lightShaft(c, x, top, floor, scale) {
  // A soft sun cone with no hard edge: only radial falloff.
  c.save();
  c.globalCompositeOperation = 'screen';
  c.translate(x, top + (floor - top) * .45);
  c.rotate(-.18);
  bloom(c, 0, 0, 34 * scale, (floor - top) * .62, [[0, '#fff1c64a'], [.45, '#fbe7b524'], [1, '#fbe7b500']]);
  bloom(c, 0, (floor - top) * .36, 58 * scale, 19 * scale, [[0, '#fff2cc38'], [.6, '#f6e6bb17'], [1, '#f6e6bb00']]);
  c.restore();
}

function pebbles(c, x, y, size, seed) {
  const rand = materialRandom(seed);
  contactShadow(c, x, y + size * .2, size * 1.25, size * .3);
  for (let i = 0; i < 4; i++) {
    const px = x + (rand() - .5) * size * 1.9, py = y + (rand() - .5) * size * .45, r = size * (.32 + rand() * .3);
    oval(c, px + r * .12, py + r * .32, r * 1.05, r * .55, 'rgba(83,63,52,.22)');
    oval(c, px, py, r, r * .72, light(c, px - r, py - r, px + r * .6, py + r * .7, ['#f1e5c8', '#c8b795', '#94836b', '#6e6253']));
    oval(c, px - r * .32, py - r * .3, r * .3, r * .16, '#fff8e380');
  }
}

function mushrooms(c, x, y, size, seed) {
  const rand = materialRandom(seed);
  contactShadow(c, x, y, size * 1.3, size * .28);
  for (const [dx, k] of [[-.62, .72], [.18, 1], [.85, .58]]) {
    const s = size * k, px = x + dx * size, lean = (rand() - .5) * .3;
    c.save();
    c.translate(px, y);
    c.rotate(lean);
    c.beginPath();
    c.moveTo(-s * .17, 0);
    c.quadraticCurveTo(-s * .2, -s * .55, -s * .12, -s * .95);
    c.lineTo(s * .12, -s * .95);
    c.quadraticCurveTo(s * .21, -s * .5, s * .17, 0);
    c.closePath();
    c.fillStyle = light(c, -s * .2, 0, s * .2, 0, ['#fbf0d6', '#e6d3b0', '#bca684']);
    c.fill();
    c.beginPath();
    c.moveTo(-s * .62, -s * .86);
    c.bezierCurveTo(-s * .6, -s * 1.55, s * .6, -s * 1.55, s * .62, -s * .86);
    c.quadraticCurveTo(0, -s * .74, -s * .62, -s * .86);
    c.fillStyle = light(c, -s * .4, -s * 1.4, s * .5, -s * .8, ['#f5bf86', '#d77d4c', '#a8533a', '#7d3f33']);
    c.fill();
    for (const [ox, oy, r] of [[-.26, -1.16, .09], [.13, -1.3, .07], [.34, -1.04, .06]]) oval(c, ox * s, oy * s, r * s, r * s * .8, '#fff3dccc');
    c.restore();
  }
}

function tuft(c, x, y, size, seed, palette = LEAVES[1]) {
  const rand = materialRandom(seed), n = 7;
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) - .5) * 1.5 + (rand() - .5) * .25, len = size * (.6 + rand() * .55);
    const tx = x + Math.sin(a) * len, ty = y - Math.cos(a) * len;
    c.beginPath();
    c.moveTo(x - size * .07 + i * size * .02, y);
    c.quadraticCurveTo(x + Math.sin(a) * len * .35, y - len * .55, tx, ty);
    c.quadraticCurveTo(x + Math.sin(a) * len * .45, y - len * .4, x + size * .05 + i * size * .02, y);
    c.fillStyle = light(c, x, y, tx, ty, [palette[3], palette[2], palette[1], palette[0]]);
    c.fill();
  }
}

function twig(c, x, y, len, angle, size, seed) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  oval(c, 0, size * .5, len * .55, size * .32, 'rgba(83,58,50,.2)');
  c.lineCap = 'round';
  c.strokeStyle = light(c, 0, -size, 0, size, ['#c8a575', '#8c6845', '#5d4535']);
  c.lineWidth = size * .55;
  c.beginPath();
  c.moveTo(-len * .5, 0);
  c.quadraticCurveTo(0, -size * .5, len * .5, size * .15);
  c.moveTo(len * .05, -size * .2);
  c.quadraticCurveTo(len * .2, -size * 1.1, len * .32, -size * 1.6);
  c.stroke();
  c.lineWidth = size * .14;
  c.strokeStyle = '#f2d8a666';
  c.beginPath();
  c.moveTo(-len * .45, -size * .12);
  c.quadraticCurveTo(0, -size * .6, len * .4, 0);
  c.stroke();
  leaf(c, len * .32, -size * 1.6, size * 3.4, size * 1.6, -.6, LEAVES[seed % 4], seed);
  c.restore();
}

function* groundTexture(c, W, H, floor, u, scene) {
  // Small stones and dry blades give the sand a surface instead of a flat band.
  const rand = materialRandom(8807 + scene * 37);
  // Low ripples: a shaded hollow under a lit crest.
  for (let i = 0; i < 9; i++) {
    const t = .12 + i / 10, x = W * (.1 + rand() * .8), y = floor + (H - floor) * t, rx = (60 + rand() * 70) * u, ry = (7 + t * 9) * u;
    bloom(c, x, y + ry * .55, rx, ry, [[0, '#8a6f5244'], [.6, '#8a6f5220'], [1, '#8a6f5200']]);
    bloom(c, x - rx * .08, y - ry * .35, rx * .85, ry * .7, [[0, '#fff3d044'], [.6, '#fff3d01c'], [1, '#fff3d000']]);
  }
  yield;
  // Moss patches, so the hamsters stand on ground rather than paper.
  for (let i = 0; i < 5; i++) {
    const t = .18 + i * .15, x = W * (i % 2 ? .18 + rand() * .2 : .62 + rand() * .2), y = floor + (H - floor) * t;
    const rx = (36 + rand() * 20) * u, ry = rx * .3;
    bloom(c, x, y, rx, ry, [[0, '#6f8547d8'], [.5, '#7e9451b0'], [.8, '#8b9c5a50'], [1, '#93a05e00']]);
    bloom(c, x - rx * .2, y - ry * .3, rx * .55, ry * .45, [[0, '#d4d68f70'], [1, '#d4d68f00']]);
    grain(c, x - rx * .7, y - ry * .6, rx * 1.4, ry * 1.2, 'moss', 950 + i + scene, 2.4);
    for (let j = 0; j < 5; j++) tuft(c, x + (j - 2) * rx * .3, y + (j % 2 - .3) * ry * .5, (9 + rand() * 6) * u, 970 + i * 5 + j, LEAVES[(i + j) % 4]);
  }
  yield;
  for (let i = 0; i < 150; i++) {
    const t = rand(), x = rand() * W, y = floor + 14 * u + (H - floor) * t;
    const r = (.9 + rand() * 1.7) * (.6 + t) * u;
    oval(c, x + r * .3, y + r * .35, r, r * .55, 'rgba(96,72,52,.2)');
    oval(c, x, y, r, r * .68, i % 3 ? '#dccba4c0' : '#a8977cb0');
  }
  yield;
  for (let i = 0; i < 34; i++) {
    const t = rand(), x = rand() * W, y = floor + 24 * u + (H - floor) * t * .9;
    tuft(c, x, y, (4 + rand() * 4) * (.7 + t) * u, 40 + i, ['#d6d39a', '#aab06e', '#7d8a56', '#5f6c48']);
  }
  yield;
  // Stones and twigs where the bank turns into the clearing.
  // The last stones lie at the side, never under a hamster's head in the middle.
  const back = [[.08, 118], [.47, 132], [.36, 172], [.90, 150], [.95, 236]];
  for (const [i, [fx, dy]] of back.entries()) {
    const x = W * (scene % 2 ? 1 - fx : fx), y = floor + dy * u;
    if (i % 2) twig(c, x, y, 50 * u, (rand() - .5) * .5, 5.5 * u, 70 + i + scene);
    else {
      dropShadow(c, x, y + 6 * u, 30 * u);
      pebbles(c, x, y, 14 * u, 90 + i + scene);
    }
  }
  clearingMiddle(c, W, H, floor, u, scene);
}

function flatStone(c, x, y, rx, ry) {
  contactShadow(c, x + rx * .1, y + ry * .45, rx * 1.1, ry * .5);
  oval(c, x, y, rx, ry, light(c, x - rx, y - ry, x + rx * .7, y + ry, ['#efe2c2', '#cdbb94', '#a08a6a', '#776650']));
  oval(c, x - rx * .25, y - ry * .35, rx * .5, ry * .3, '#fff7df70');
  grain(c, x - rx, y - ry, rx * 2, ry * 2, 'felt', 512, 1.5);
}

function pawPrints(c, x, y, angle, n, u) {
  // A little trail of hamster steps across the sand.
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  for (let i = 0; i < n; i++) {
    const px = i * 19 * u, py = (i % 2 ? 6 : -6) * u;
    oval(c, px + .6 * u, py + .8 * u, 5.6 * u, 4.2 * u, '#fff1cf70');
    oval(c, px, py, 5.4 * u, 4 * u, '#a1814c90');
    for (const d of [-1, 0, 1]) oval(c, px + 6 * u, py + d * 3.6 * u, 1.7 * u, 1.4 * u, '#97784599');
  }
  c.restore();
}

function dropShadow(c, x, y, r) {
  // A darker drop under a prop so it sits on the sand instead of floating.
  bloom(c, x, y, r * .8, r * .3, [[0, 'rgba(60,30,0,.22)'], [.6, 'rgba(60,30,0,.15)'], [1, 'rgba(60,30,0,0)']]);
}

function clearingMiddle(c, W, H, floor, u, scene) {
  // The middle of the clearing gets small things to look at: moss with grass,
  // flat stones, fallen leaves, a few mushrooms and a trail of paw prints.
  const rand = materialRandom(4409 + scene * 53), m = (fx) => W * (scene % 2 ? 1 - fx : fx);
  const y = (fy) => floor + (H - floor) * fy;
  for (const [i, [fx, fy]] of [[.30, .30], [.70, .46], [.40, .60], [.82, .66]].entries()) {
    const x = m(fx), py = y(fy), rx = (30 + rand() * 8) * u;
    bloom(c, x, py, rx, rx * .36, [[0, '#6f8547d8'], [.6, '#7e9451b0'], [1, '#93a05e00']]);
    bloom(c, x - rx * .2, py - rx * .1, rx * .5, rx * .16, [[0, '#d4d68f70'], [1, '#d4d68f00']]);
    for (let j = 0; j < 4; j++) tuft(c, x + (j - 1.5) * rx * .36, py + (j % 2) * 3 * u, (12 + rand() * 6) * u, 1300 + scene * 9 + i * 4 + j, LEAVES[(i + j) % 4]);
  }
  dropShadow(c, m(.60), y(.22) + 11 * u * .5, 19 * u);
  flatStone(c, m(.60), y(.22), 19 * u, 11 * u);
  dropShadow(c, m(.20), y(.53) + 9 * u * .5, 15 * u);
  flatStone(c, m(.20), y(.53), 15 * u, 9 * u);
  dropShadow(c, m(.52), y(.40) + 5 * u, 28 * u);
  leaf(c, m(.52), y(.40), 30 * u, 13 * u, scene % 2 ? 2.6 : .5, LEAVES[2], 1400 + scene);
  dropShadow(c, m(.62), y(.62) + 5 * u, 22 * u);
  leaf(c, m(.62), y(.62), 24 * u, 11 * u, scene % 2 ? .4 : 2.7, LEAVES[0], 1410 + scene);
  dropShadow(c, m(.86), y(.30) + 4 * u, 30 * u);
  mushrooms(c, m(.86), y(.30), 9 * u, 1420 + scene);
  pawPrints(c, m(.12), y(.40), scene % 2 ? 2.75 : .4, 4, u);
}

function fern(c, x, y, len, angle, seed, palette = LEAVES[seed % 4]) {
  // A curled frond: a bending stem with leaflets that shrink towards the tip.
  const rand = materialRandom(seed), n = 9, bend = (rand() - .5) * .5 + (angle < 0 ? -.35 : .35);
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  const at = k => [Math.sin(bend * k * k) * len * .5 * k, -len * k];
  c.beginPath();
  c.moveTo(0, 0);
  for (let i = 1; i <= 12; i++) c.lineTo(...at(i / 12));
  c.strokeStyle = palette[3];
  c.lineWidth = len * .03;
  c.lineCap = 'round';
  c.stroke();
  for (let i = 1; i <= n; i++) {
    const k = i / (n + 1), [px, py] = at(k), size = len * .3 * (1 - k * .75);
    for (const side of [-1, 1]) {
      leaf(c, px, py, size, size * .5, -Math.PI / 2 + side * (1.05 - k * .3) + bend * k, palette, seed * 7 + i * 2 + side, false);
    }
  }
  c.restore();
}

function* undergrowth(c, W, H, top, u, scene) {
  // A deep mossy bank along the lower edge: an uneven top with mounds,
  // ferns leaning up out of it and small props sitting in the moss.
  const rand = materialRandom(4120 + scene);
  const band = 70 * u, mounds = [];
  for (let x = -20 * u; x <= W + 40 * u; x += (34 + rand() * 26) * u) {
    mounds.push([x, H - band * (.55 + rand() * .45), (8 + rand() * 9) * u, (6 + rand() * 8) * u]);
  }
  // The same outline for the fill and the clip.
  const bank = () => {
    c.beginPath();
    c.moveTo(-20 * u, H);
    c.lineTo(mounds[0][0], mounds[0][1]);
    for (let i = 1; i < mounds.length; i++) {
      const [x0, y0] = mounds[i - 1], [x1, y1, rise0, rise1] = mounds[i];
      c.bezierCurveTo(x0 + (x1 - x0) * .3, Math.min(y0, y1) - rise0, x0 + (x1 - x0) * .7, Math.min(y0, y1) - rise1, x1, y1);
    }
    c.lineTo(W + 40 * u, H);
    c.closePath();
  };
  // Soft shade where the bank meets the sand, so it sits in the ground.
  bloom(c, W / 2, H - band * .78, W * .75, 26 * u, [[0, '#5d553a40'], [.6, '#5d553a1c'], [1, '#5d553a00']]);
  for (let i = 0; i < 4; i++) {
    const fx = i % 2 ? .82 - i * .1 : .1 + i * .12, x = W * (scene % 2 ? 1 - fx : fx);
    fern(c, x, H - band * .55, (70 + rand() * 24) * u, (i % 2 ? .5 : -.5) + (rand() - .5) * .3, 600 + i + scene * 5, LEAVES[i % 2 ? 1 : 3]);
    yield;
  }
  bank();
  c.fillStyle = light(c, 0, H - band * 1.15, 0, H, ['#a9b06e', '#7f914f', '#5b6d40', '#3f5136']);
  c.fill();
  c.save();
  bank();
  c.clip();
  grain(c, 0, H - band * 1.2, W, band * 1.2, 'moss', 4170 + scene, 2.4);
  // Lit crowns on the mounds and dark hollows between them.
  for (const [i, [x, y]] of mounds.entries()) {
    bloom(c, x, y + 10 * u, 30 * u, 14 * u, [[0, '#d9dc9a5c'], [1, '#d9dc9a00']]);
    if (i) bloom(c, (x + mounds[i - 1][0]) / 2, H - band * .25, 26 * u, 18 * u, [[0, '#2f3d2a48'], [1, '#2f3d2a00']]);
  }
  c.restore();
  yield;
  // Broad leaves fan out of the bank between the props.
  for (const [i, fx] of [.2, .5, .78].entries()) {
    const x = W * (scene % 2 ? 1 - fx : fx) + (rand() - .5) * 20 * u, y = H - band * .3;
    for (const a of [-2.05, -1.1]) {
      leaf(c, x, y, (46 + rand() * 18) * u, (20 + rand() * 8) * u, a + (rand() - .5) * .3, LEAVES[(i + scene + (a < -1.5 ? 0 : 2)) % 4], 640 + i * 3 + scene);
    }
  }
  const items = scene === 4
    ? [['mush', .09, .88], ['stones', .42, .96], ['twig', .27, .79], ['tuft', .93, .83], ['mush', .86, .95]]
    : [['mush', .09, .88], ['stones', .43, .955], ['twig', .30, .80], ['tuft', .57, .84], ['tuft', .94, .91]];
  const at = (fx, fy) => [W * (scene % 2 ? 1 - fx : fx), top + (H - top) * fy];
  for (const [i, [kind, fx, fy]] of items.entries()) {
    const [x, y] = at(fx, fy);
    if (kind === 'mush') mushrooms(c, x, y, 25 * u, 300 + i);
    else if (kind === 'stones') pebbles(c, x, y, 22 * u, 310 + i);
    else if (kind === 'twig') twig(c, x, y, 84 * u, scene % 2 ? .25 : -.25, 8 * u, 320 + i + scene);
    else tuft(c, x, y, 34 * u, 330 + i, LEAVES[(scene + i) % 4]);
  }
  yield;
  // Tufts on the crowns break the outline against the sand.
  for (const [i, [x, y]] of mounds.entries()) {
    tuft(c, x + (rand() - .5) * 12 * u, y + 7 * u, (16 + rand() * 14) * u, 360 + i + scene * 17, LEAVES[i % 4]);
  }
  for (let x = 10 * u; x < W; x += 26 * u) tuft(c, x + rand() * 10 * u, H - (4 + rand() * 14) * u, (12 + rand() * 10) * u, 420 + x, LEAVES[(x / 26 | 0) % 4]);
}

function seedPlate(c, n, u) {
  // Jedlík's seed pile: a leaf plate with whole, readable sunflower seeds.
  contactShadow(c, 0, 5 * u, 19 * u, 4 * u);
  leaf(c, -29 * u, 3 * u, 58 * u, 34 * u, -.06, LEAVES[2], 512);
  for (const [i, [x, y, a]] of [[-7, -1, -.5], [6, 1, .45], [-1, -7, .05]].entries()) {
    if (i >= n) break;
    c.save();
    c.translate(x * u, y * u);
    c.rotate(a);
    c.scale(.5 * u, .5 * u);
    c.beginPath();
    c.moveTo(0, -14);
    c.bezierCurveTo(-16, -6, -12, 12, 0, 13);
    c.bezierCurveTo(13, 12, 15, -4, 0, -14);
    c.fillStyle = light(c, -9, -11, 10, 12, ['#b27843', '#73432d', '#533329', '#3e2826']);
    c.fill();
    c.beginPath();
    c.moveTo(0, -10);
    c.quadraticCurveTo(-6, 0, -2, 9);
    c.strokeStyle = '#fadd95';
    c.lineWidth = 2.4;
    c.stroke();
    c.restore();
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

function homePlaque(c, { w, h, fs }) {
  c.beginPath();
  c.roundRect(0, 0, w, h, h / 2);
  c.fillStyle = light(c, 0, 0, w, h, ['#ffedbc', '#efcea1', '#dab68d']);
  c.fill();
  c.fillStyle = '#533b2d';
  c.font = `800 ${fs}px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('Domov', w / 2, h / 2 + 1);
}

function bush(c, w, h, front, seed) {
  const rand = materialRandom(seed);
  if (!front) {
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

function wheelBack(c, r, u) {
  c.beginPath();
  c.moveTo(-r * .94, r + 7 * u);
  c.quadraticCurveTo(-r * .64, r * .78, -r * .64, r * .14);
  c.lineTo(-r * .42, r * .14);
  c.quadraticCurveTo(-r * .40, r * .86, r * .87, r + 7 * u);
  c.quadraticCurveTo(0, r + 14 * u, -r * .94, r + 7 * u);
  c.fillStyle = light(c, -r, 0, r, r, ['#c5aa72', '#967450', '#66503e']);
  c.fill();
  oval(c, 0, 0, r, r, light(c, -r, -r, r, r, ['#cbb382', '#9c794e', '#805938', '#664735']));
  oval(c, 0, 0, r * .85, r * .85, light(c, -r * .6, -r * .65, r * .7, r * .65, ['#624332', '#88664b', '#a5815c', '#76533d']));
  c.save();
  c.beginPath();
  c.arc(0, 0, r * .97, 0, TAU);
  c.clip();
  grain(c, -r, -r, r * 2, r * 2, 'bark', 622, 2.4);
  c.restore();
}

function wheelRim(c, r, x, y) {
  c.beginPath();
  c.arc(x, y, r * .94, 0, TAU);
  c.arc(x, y, r * .79, 0, TAU, true);
  c.fillStyle = light(c, x - r * .77, y - r * .86, x + r * .83, y + r * .83, ['#e1c98a', '#b7aa65', '#8e8558', '#696949']);
  c.fill();
}

function wheelRotor(c, r) {
  for (let i = 0; i < 13; i++) {
    c.save();
    c.translate(r, r);
    c.rotate(i * TAU / 13);
    c.beginPath();
    c.roundRect(r * .74, -r * .045, r * .18, r * .09, r * .03);
    c.fillStyle = light(c, 0, -r * .045, 0, r * .045, ['#e5c992', '#a48358', '#85704c']);
    c.fill();
    c.restore();
  }
}

function birdPerch(c) {
  c.beginPath();
  c.moveTo(20, 45);
  c.bezierCurveTo(32, 34, 30, 20, 27, 9);
  c.bezierCurveTo(36, 0, 45, 0, 54, 7);
  c.bezierCurveTo(49, 18, 45, 35, 57, 45);
  c.quadraticCurveTo(42, 48, 20, 45);
  c.fillStyle = light(c, 27, 7, 52, 45, ['#c8af76', '#a18054', '#756045', '#64523e']);
  c.fill();
  c.save();
  c.clip();
  grain(c, 15, 0, 48, 49, 'bark', 383, 3.8);
  c.restore();
  oval(c, 40, 8, 15, 6, light(c, 26, 5, 54, 13, ['#d3bf85', '#b19b69', '#91764f']));
  leaf(c, 35, 33, 24, 11, -2.72, LEAVES[2], 12);
  leaf(c, 46, 37, 19, 10, -.23, LEAVES[3], 61);
}

// Direction in which the vine passes through the rider's paw.
const GRIP_DIR = [-14 / 38.6, 36 / 38.6];
const PARROT = 1.2;
// Room around the 90-unit parrot drawing: the crest and the open wings reach past it.
const PARROT_PAD = 16;
const HOLLOW_TOP = 26;

// Small scalloped feather tips in two layers: a dark edge and a pale gleam above it.
function plumage(c, x, y, w, h, stepX, stepY, r, dark, pale, seed, weight) {
  const rand = materialRandom(seed);
  c.save();
  c.lineCap = 'round';
  for (const [colour, width, lift, alpha] of [[dark, .45, 0, .46], [pale, .32, -.55, .5]]) {
    c.strokeStyle = colour;
    c.lineWidth = width;
    for (let row = 0, py = y; py < y + h; row++, py += stepY) {
      for (let px = x + (row % 2) * stepX / 2; px < x + w; px += stepX) {
        const jx = (rand() - .5) * stepX * .3, jy = (rand() - .5) * stepY * .3;
        c.globalAlpha = alpha * weight(px) * (.7 + rand() * .3);
        c.beginPath();
        c.ellipse(px + jx, py + jy + lift, r, r * .8, 0, Math.PI * .12, Math.PI * .88);
        c.stroke();
      }
    }
  }
  c.restore();
}

// Short curved barbs along a quill, on both sides of its shaft.
function barbs(c, x, y, length, width, angle, seed) {
  const rand = materialRandom(seed);
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  // Kept inside the quill's own outline (the shape drawn by leaf()).
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(length * .10, -width * .71, length * .31, -width * .66, length * .48, -width * .49);
  c.bezierCurveTo(length * .72, -width * .55, length * .82, -width * .06, length, 0);
  c.bezierCurveTo(length * .78, width * .12, length * .63, width * .49, length * .46, width * .40);
  c.bezierCurveTo(length * .31, width * .60, length * .09, width * .35, 0, 0);
  c.clip();
  c.lineCap = 'round';
  for (const [colour, lineWidth, shift] of [['#24344a70', .6, 0], ['#f6efc858', .42, .55]]) {
    c.strokeStyle = colour;
    c.lineWidth = lineWidth;
    c.beginPath();
    for (let at = .2; at < .93; at += .075) {
      const px = length * (at + (rand() - .5) * .02) + shift, edge = Math.sin(at * Math.PI) * width * .5, run = length * .075;
      for (const side of [-1, 1]) {
        c.moveTo(px, side * edge * .12);
        c.quadraticCurveTo(px + run * .45, side * edge * .5, px + run, side * edge * (.72 + rand() * .14));
      }
    }
    c.stroke();
  }
  c.restore();
}

// Fine short arcs combed along flow(x, y), like the strokes of the hamsters' fur.
function featherStrokes(c, x, y, w, h, count, length, flow, colours, seed, weight = () => 1) {
  const rand = materialRandom(seed);
  c.save();
  c.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const px = x + rand() * w, py = y + rand() * h, angle = flow(px, py) + (rand() - .5) * .5;
    const len = length * (.6 + rand() * .7), bend = angle + (rand() - .5) * .7;
    c.globalAlpha = clamp(weight(px, py), 0, 1) * (.35 + rand() * .35);
    c.strokeStyle = colours[Math.floor(rand() * colours.length)];
    c.lineWidth = .22 + rand() * .16;
    c.beginPath();
    c.moveTo(px, py);
    c.quadraticCurveTo(px + Math.cos(bend) * len * .5, py + Math.sin(bend) * len * .5, px + Math.cos(angle) * len, py + Math.sin(angle) * len);
    c.stroke();
  }
  c.restore();
}

// Soft tufts across an oval's edge between two angles, combed towards (combX, combY):
// a feathered rim in place of a hard outline. The palette runs from the lit to the shaded side.
function fluff(c, cx, cy, rx, ry, from, to, count, length, combX, combY, palette, seed) {
  const rand = materialRandom(seed);
  c.save();
  c.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const angle = from + (to - from) * (i + rand()) / count, ca = Math.cos(angle), sa = Math.sin(angle);
    const inset = .84 + rand() * .13, px = cx + ca * rx * inset, py = cy + sa * ry * inset;
    const dx = ca * .55 + combX, dy = sa * .55 + combY, d = Math.hypot(dx, dy) || 1;
    const len = length * (.55 + rand() * .75), bow = (rand() - .5) * len * .35;
    const shade = clamp((ca + sa) * .3 + .45 + (rand() - .5) * .3, 0, .999);
    c.globalAlpha = .45 + rand() * .35;
    c.strokeStyle = palette[Math.floor(shade * palette.length)];
    c.lineWidth = .3 + rand() * .22;
    c.beginPath();
    c.moveTo(px, py);
    c.quadraticCurveTo(px + dx / d * len * .5 - dy / d * bow, py + dy / d * len * .5 + dx / d * bow, px + dx / d * len, py + dy / d * len);
    c.stroke();
  }
  c.restore();
}

// One rounded teardrop feather: pale at the root, dark at the tip, with a shaft and a thin dark edge.
function teardrop(c, x, y, length, width, angle, colours, seed) {
  const rand = materialRandom(seed);
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(length * .25, -width * .5, length, -width * .62, length, 0);
  c.bezierCurveTo(length, width * .62, length * .25, width * .5, 0, 0);
  c.fillStyle = light(c, 0, 0, length, 0, colours);
  c.fill();
  c.strokeStyle = '#1f2c4a66';
  c.lineWidth = .4;
  c.stroke();
  c.save();
  c.clip();
  c.lineCap = 'round';
  // The lit upper half and a few barbs running off the shaft.
  c.fillStyle = light(c, 0, -width * .5, 0, width * .1, ['#fff6cf3a', '#fff6cf00']);
  c.fillRect(0, -width, length, width * 2);
  c.beginPath();
  for (let at = .3; at < .95; at += .13) {
    const px = length * (at + (rand() - .5) * .04);
    for (const side of [-1, 1]) {
      c.moveTo(px, 0);
      c.quadraticCurveTo(px + length * .06, side * width * .2, px + length * .13, side * width * (.36 + rand() * .1));
    }
  }
  c.strokeStyle = '#1f2c4a55';
  c.lineWidth = .32;
  c.stroke();
  c.restore();
  c.beginPath();
  c.moveTo(length * .08, 0);
  c.lineTo(length * .86, 0);
  c.strokeStyle = '#f3f2cf70';
  c.lineWidth = .34;
  c.stroke();
  c.restore();
}

// Layers between the wing's root and its quills: long teardrops along the fan, then
// two rows of short slanted coverts that overlap like roof tiles.
function coverts(c, x, y, from, to, length, seed) {
  const rand = materialRandom(seed);
  const long = ['#a9cf9c', '#5d9c8a', '#377076', '#2d4670', '#26365e'];
  const far = ['#b9d6a2', '#6aa88e', '#3c7a7b', '#2f4a72'], near = ['#d3e2ac', '#93bf8d', '#4f8f80', '#345a74'];
  for (let i = 0; i < 4; i++) teardrop(c, x, y, length * (.6 + i * .035), 6.4, from + (to - from) * (i + .5) / 4, long, seed + i);
  for (const [count, start, len, width, colours] of [[5, .2, .3, 4.6, far], [4, .05, .28, 4.4, near]]) {
    for (let i = 0; i < count; i++) {
      const angle = from + (to - from) * (i + .5) / count, slant = .16 + (rand() - .5) * .1;
      teardrop(c, x + Math.cos(angle) * length * start, y + Math.sin(angle) * length * start,
        length * len * (.9 + rand() * .2), width, angle + slant, colours, seed + 10 + i + count * 7);
    }
  }
}

function drawParrot(c, x, y, open) {
  c.save();
  c.translate(x, y);
  // Overlapping quills use the same material shading as the leaves.
  const teal = ['#b2cba0', '#6fa591', '#3d7879', '#36506a'];
  const plum = ['#d3a9a5', '#a87180', '#815872', '#634660'];
  for (let i = 0; i < 4; i++) leaf(c, 7 + i, 8, 33 + i * 2, 8, .83 + i * .12, i % 2 ? plum : teal, 618 + i);
  const BODY = ['#ffe2a5', '#eda971', '#ce795d', '#a85855'];
  oval(c, 0, 4, 19, 24, light(c, -13, -17, 15, 21, BODY));
  c.save();
  c.beginPath();
  c.ellipse(0, 4, 19, 24, 0, 0, TAU);
  c.clip();
  grain(c, -19, -20, 38, 48, 'felt', 334, 4.5);
  // A glowing middle and a darker olive-orange rim, as on the hamsters' coats.
  bloom(c, -4, 2, 13, 18, [[0, '#fff0c29c'], [.55, '#ffdda230'], [1, '#ffdda200']]);
  bloom(c, 0, 4, 19.5, 24.5, [[0, '#6b573400'], [.66, '#6b573400'], [.88, '#6b573440'], [1, '#5a4a2e8c']]);
  // Rows of small overlapping body feathers, denser towards the back.
  plumage(c, -17, -14, 36, 40, 3.05, 3.7, 1.8, '#8a3f47', '#fff0c4', 411, x => .25 + .75 * clamp((x + 10) / 22, 0, 1));
  // Fine chest down in three layers, combed along the body's curve.
  const chest = (px, py) => Math.PI / 2 + clamp((py - 4) / 24, -1, 1) * .7 * px / 19;
  const front = px => clamp((3 - px) / 10, 0, 1);
  featherStrokes(c, -19, -6, 22, 30, 280, 1.7, chest, ['#be875a', '#c58f62'], 431, front);
  featherStrokes(c, -19, -6, 20, 14, 130, 1.4, chest, ['#a9684f', '#b5775a'], 432, front);
  featherStrokes(c, -18, -4, 18, 26, 70, 1.4, chest, ['#ffe9c0'], 433, px => front(px) * .7);
  c.restore();
  fluff(c, 0, 4, 19, 24, Math.PI * .05, Math.PI * 1.15, 120, 1.9, .12, .8, BODY, 441);
  if (open) for (let i = 0; i < 5; i++) {
    leaf(c, -1, 3, 37 + i * 1.6, 9, -2.64 + i * .19, i % 2 ? LEAVES[0] : teal, 701 + i);
    barbs(c, -1, 3, 37 + i * 1.6, 9, -2.64 + i * .19, 801 + i);
  }
  if (open) coverts(c, -1, 3, -2.64, -1.88, 40, 840);
  for (let i = 0; i < 6; i++) {
    const angle = (open ? -.62 : .62) + i * .14;
    leaf(c, 2, 6, 27 + i * 1.8, 8, angle, i < 2 ? plum : teal, 110 + i);
    barbs(c, 2, 6, 27 + i * 1.8, 8, angle, 210 + i);
  }
  coverts(c, 2, 6, (open ? -.62 : .62) - .04, (open ? -.62 : .62) + .74, 31, 240);
  oval(c, -7, -13, 17.5, 17, light(c, -19, -26, 8, -1, ['#ffe6ad', '#eab073', '#d48566', '#a95b61']));
  c.save();
  c.beginPath();
  c.ellipse(-7, -13, 17.5, 17, 0, 0, TAU);
  c.clip();
  plumage(c, -9, -30, 21, 30, 2.55, 3.1, 1.5, '#8a3f47', '#fff0c4', 523, x => .2 + .8 * clamp((x + 6) / 12, 0, 1));
  // Fine crown feathers sweep from the beak back to the crest.
  const crown = (px, py) => Math.atan2((py + 13) / 17, (px + 7) / 17.5) + Math.PI / 2;
  const top = (px, py) => clamp((-12 - py) / 6, 0, 1);
  featherStrokes(c, -25, -31, 26, 20, 240, 1.7, crown, ['#be875a', '#c58f62', '#b5775a'], 531, top);
  featherStrokes(c, -25, -31, 26, 20, 60, 1.4, crown, ['#ffe9c0'], 532, (px, py) => top(px, py) * .7);
  c.restore();
  fluff(c, -7, -13, 17.5, 17, Math.PI * 1.1, Math.PI * 2.2, 100, 1.7, .7, .1, BODY, 541);
  // A ruff of neck feathers softens the join of head and body.
  fluff(c, -7, -13, 17.5, 17, Math.PI * .25, Math.PI * .72, 70, 2.2, .05, .9, ['#d48566', '#be875a', '#b5775a', '#a9684f'], 542);
  for (let i = 0; i < 3; i++) leaf(c, -3, -23, 18 + i * 3, 5, -1.27 + i * .19, i % 2 ? teal : plum, 57 + i);
  // Loose thin plumes around the crest, stroked like the hamsters' fur.
  const rand = materialRandom(937);
  c.lineCap = 'round';
  for (let i = 0; i < 11; i++) {
    const angle = -1.52 + i * .085 + (rand() - .5) * .05, len = 11 + rand() * 9 + (i > 3 && i < 9 ? 3 : 0);
    const bend = (rand() - .4) * .34, ca = Math.cos(angle), sa = Math.sin(angle);
    c.beginPath();
    c.moveTo(-3 + ca * 4, -23 + sa * 4);
    c.quadraticCurveTo(-3 + Math.cos(angle + bend) * len * .6, -23 + Math.sin(angle + bend) * len * .6, -3 + ca * len, -23 + sa * len);
    c.strokeStyle = i % 3 === 0 ? '#fff0c4a8' : i % 3 === 1 ? '#3d5670b8' : '#6e4a68b0';
    c.lineWidth = i % 3 === 0 ? .45 : .6;
    c.stroke();
  }
  oval(c, -16, -12, 8, 8.5, light(c, -20, -17, -11, -7, ['#fbe7ba', '#eac598', '#c99883']));
  oval(c, -16.9, -14, 3.8, 4.3, '#4b3442');
  oval(c, -16.9, -14, 3.8, 4.3, light(c, -19, -17, -14.5, -10.5, ['#2c1d2a', '#2c1d2a00', '#7a556255']));
  oval(c, -18.2, -15.7, 1.25, 1.45, '#ffffff');
  oval(c, -15.5, -12, .6, .65, '#ffffffb0');
  c.beginPath();
  c.moveTo(-22, -9);
  c.bezierCurveTo(-35, -11, -36, 1, -28, 4);
  c.quadraticCurveTo(-28, -1, -21, -1);
  c.fillStyle = light(c, -33, -9, -23, 5, ['#f4d293', '#d89c61', '#af7049']);
  c.fill();
  // Reflected light along the beak's upper edge.
  c.beginPath();
  c.moveTo(-24.2, -8.1);
  c.bezierCurveTo(-29.6, -9.3, -32.8, -6, -32.5, -1.8);
  c.strokeStyle = '#fff7dcc0';
  c.lineWidth = .7;
  c.lineCap = 'round';
  c.stroke();
  for (const px of [-6, 6]) oval(c, px, 26, 5, 2.4, light(c, px - 2, 24, px + 2, 28, ['#cf9d80', '#906f60']));
  c.restore();
}

function drawPuddle(c, p) {
  const { x, y, rx, ry } = p;
  // Wet sand darkens a little wider than the water and fades into the ground.
  bloom(c, x + rx * .04, y + ry * .2, rx * 1.2, ry * 1.12, [[0, 'rgba(60,30,0,.2)'], [.75, 'rgba(60,30,0,.14)'], [1, 'rgba(60,30,0,0)']]);
  bloom(c, x + 3, y + 3, rx * 1.3, ry * 1.32, [[0, '#756b6166'], [.72, '#657d7055'], [1, '#647b6900']]);
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  // Seven unevenly placed points joined by smooth curves: a spilled outline, not a pill.
  const rand = materialRandom(Math.round(x * 7 + y * 3)), n = 7;
  const rim = Array.from({ length: n }, (_, i) => {
    const angle = (i + (rand() - .5) * .55) / n * TAU, reach = i % 2 ? .76 + rand() * .12 : .98 + rand() * .14;
    return [Math.cos(angle) * reach, Math.sin(angle) * reach];
  });
  const at = i => rim[(i + n) % n];
  c.beginPath();
  c.moveTo(...rim[0]);
  for (let i = 0; i < n; i++) {
    const [ax, ay] = at(i - 1), [bx, by] = at(i), [ex, ey] = at(i + 1), [fx, fy] = at(i + 2);
    c.bezierCurveTo(bx + (ex - ax) / 6, by + (ey - ay) / 6, ex - (fx - bx) / 6, ey - (fy - by) / 6, ex, ey);
  }
  c.fillStyle = light(c, -.54, -.68, .47, .77, ['#cfe2d6', '#9fc8cc', '#80b2bf', '#5e94a6']);
  c.fill();
  c.clip();
  bloom(c, -.29, -.25, .71, .61, [[0, '#e8e0b776'], [.5, '#d6d8b744'], [1, '#b8c2ac00']]);
  for (let i = 0; i < 8; i++) {
    c.beginPath();
    c.ellipse(Math.sin(i * 5.12) * .63, Math.cos(i * 2.65) * .57, .08 + i * .027, .045 + i * .015, 0, 0, TAU);
    c.fillStyle = i % 2 ? '#f5efc94e' : '#f5efc92c';
    c.fill();
  }
  // No hard rim: the water thins out to nothing at the edge (alpha .55 in the
  // middle), so the sand shows through like a real shallow puddle.
  const thin = c.createRadialGradient(0, 0, 0, 0, 0, 1.08);
  thin.addColorStop(0, 'rgba(0,0,0,.45)');
  thin.addColorStop(.55, 'rgba(0,0,0,.5)');
  thin.addColorStop(1, 'rgba(0,0,0,1)');
  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = thin;
  c.fillRect(-1.2, -1.2, 2.4, 2.4);
  c.globalCompositeOperation = 'source-over';
  // A bright reflection near the top; the rings move in drawFloor.
  c.scale(1 / rx, 1 / ry);
  oval(c, -rx * .3, -ry * .45, 10, 3, 'rgba(255,255,255,.35)');
  oval(c, -rx * .3 + 14, -ry * .5, 4, 1.6, 'rgba(255,255,255,.35)');
  bloom(c, rx * .1, ry * .08, rx * .3, ry * .26, [[0, 'rgba(255,255,246,.42)'], [.5, 'rgba(255,255,246,.2)'], [1, 'rgba(255,255,246,0)']]);
  c.restore();
}

function umbrella(c, x, y, u, dir) {
  c.save();
  c.translate(x, y);
  c.scale(u * dir, u);
  contactShadow(c, -12, 22, 38, 6);
  c.beginPath();
  c.moveTo(-8, 23);
  c.quadraticCurveTo(-2, -3, 14, -34);
  c.lineWidth = 5;
  c.strokeStyle = light(c, -6, -10, 10, -5, ['#b6b27a', '#657954', '#526650']);
  c.stroke();
  leaf(c, 20, -27, 87, 42, -3.09, LEAVES[2], 344);
  leaf(c, -10, -31, 56, 27, -.12, LEAVES[1], 904);
  c.restore();
}

function clearingFlowers(c, x, y, u, scene) {
  c.save();
  c.translate(x, y);
  c.scale(u * (scene % 2 ? -1 : 1), u);
  contactShadow(c, 0, 0, 23, 3.5);
  for (const [px, py, size] of [[-23, -18, 5], [-8, -31, 7], [10, -23, 6], [22, -13, 4.5]]) {
    c.beginPath();
    c.moveTo(px * .38, 0);
    c.quadraticCurveTo(px * .79, py * .46, px, py);
    c.lineWidth = 1.8;
    c.strokeStyle = '#68794c';
    c.stroke();
    leaf(c, px * .66, py * .52, 16, 8, px < 0 ? -2.85 : -.43, LEAVES[scene % 4], px + 40);
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5;
      oval(c, px + Math.cos(a) * size * .72, py + Math.sin(a) * size * .63, size * .67, size * .55,
        i < 2 ? '#f5cb92' : '#ffe5ae');
    }
    oval(c, px, py, size * .42, size * .37, '#9d6243');
  }
  c.restore();
}

function jungleHud(rain) {
  // A marker in the level badge switches on the jungle HUD; the HUD
  // replaces the level text (and the marker) when the next game starts.
  const level = document.getElementById('hud-level');
  if (!level) return;
  let marker = level.querySelector('.jungle-level');
  if (!marker) {
    marker = document.createElement('span');
    marker.className = 'jungle-level';
    marker.textContent = level.textContent;
    level.replaceChildren(marker);
  }
  marker.classList.toggle('jungle-rain-level', rain);
  compactTimer();
  if (document.getElementById('jungle-hud-style')) return;
  // The countdown under the stars says what it counts down: a star in front.
  const style = document.createElement('style');
  style.id = 'jungle-hud-style';
  style.textContent = `
    #hud:has(.jungle-level) .timer-next:not(:empty) {
      display: block;
      font-size: 16px;
      line-height: 1;
      text-align: center;
    }
    #hud:has(.jungle-level) .timer-next::before {
      content: "";
      display: inline-block;
      width: 16px; height: 16px; margin-right: 4px;
      vertical-align: -2px;
      background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 2l3 6.6 7.1.8-5.300 4.800 1.500 7L12 17.600 5.700 21.200l1.500-7L1.900 9.400 9 8.600z' fill='%23f0b000' stroke='%235b3a29' stroke-width='1.500' stroke-linejoin='round'/%3E%3C/svg%3E") center/contain no-repeat;
    }
  `;
  document.head.append(style);
}

function compactTimer() {
  // Time and stars on one row, the countdown under them, on every jungle level.
  if (document.getElementById('jungle-rain-timer')) return;
  const style = document.createElement('style');
  style.id = 'jungle-rain-timer';
  style.textContent = `
    #hud:has(.jungle-level) .stat-timer {
      display: inline-grid; grid-template-columns: 1fr auto 1fr; align-items: center;
      column-gap: 3px; row-gap: 1px; padding: 1px 7px; border-radius: 16px;
    }
    #hud:has(.jungle-level) .stat-timer > .ic-wrap { display: flex; grid-area: 1 / 1; justify-self: end; }
    #hud:has(.jungle-level) .stat-timer > .ic-wrap .ic { width: 15px; height: 15px; }
    #hud:has(.jungle-level) .stat-timer > b { grid-area: 1 / 2; font-size: 18px; line-height: 1; }
    #hud:has(.jungle-level) .timer-stars { grid-area: 1 / 3; justify-self: start; margin: 0 0 0 2px; gap: 0; }
    #hud:has(.jungle-level) .timer-stars .ic { width: 15px; height: 15px; margin: 0; }
    #hud:has(.jungle-level) .timer-next {
      grid-area: 2 / 1 / 3 / -1; margin: 0; font-size: 18px; line-height: 1; text-align: center;
    }
    @media (max-width: 430px) {
      #hud:has(.jungle-level) .hud-stats {
        display: grid; grid-template-columns: auto auto; grid-template-rows: auto auto;
        gap: 2px 6px; align-content: center;
      }
      #hud:has(.jungle-level) .stat-timer { grid-area: 1 / 2 / 3 / 3; }
      #hud:has(.jungle-level) .stat-hamsters,
      #hud:has(.jungle-level) .stat-coins {
        grid-column: 1; padding: 1px 5px; line-height: 1; justify-content: center;
      }
      #hud:has(.jungle-level) .stat-hamsters .ic,
      #hud:has(.jungle-level) .stat-coins .ic { width: 18px; height: 18px; }
    }
    @media (max-width: 360px) {
      #hud:has(.jungle-level) .hud-buttons .icon-btn { width: 42px; height: 42px; }
      #hud:has(.jungle-level) .hud-level { min-width: 0; }
      #hud:has(.jungle-level) .stat-timer { column-gap: 1px; padding: 1px 3px; }
      #hud:has(.jungle-level) .timer-stars { margin-left: 1px; }
      #hud:has(.jungle-level) .timer-stars .ic { width: 12px; height: 12px; }
    }
  `;
  document.head.append(style);
}

function* drawRain(c, w, h, u) {
  const rnd = materialRandom(450);
  c.lineWidth = 1;
  for (let i = 0; i < w * h / 1600; i++) {
    if (i && i % 24 === 0) yield;
    const x = rnd() * w, y = rnd() * h, len = (5 + rnd() * 15) * u;
    c.strokeStyle = light(c, x, y, x - len * .24, y + len, ['#edf7e500', '#edf7e567', '#eef8e7ae']);
    c.beginPath(); c.moveTo(x, y); c.lineTo(x - len * .24, y + len); c.stroke();
  }
}

export const JUNGLE_ALBUM = {
  pose: 'held', eyes: 'happy', mouth: 'grin',
  extra(c, w, h, pass) {
    if (pass !== 'under') return;
    c.beginPath();
    c.moveTo(w * .77, 0);
    c.quadraticCurveTo(w * .71, h * .21, w * .53, h * .39);
    c.strokeStyle = light(c, w * .53, 0, w * .78, h * .4, ['#c5ba7b', '#849456', '#595e46']);
    c.lineWidth = 5;
    c.stroke();
    leaf(c, w * .70, h * .21, 28, 16, -2.52, LEAVES[1], 128);
  },
};

export function jungleLayout(g, hud) {
  const { W, H, u, level } = g;
  const v = VIEWS[level.w4.scene], low = H < 500;
  g.floorY = hud + (low ? 88 : clamp((H - hud) * .25, 112, 220));
  g.hamR = (low ? 31 : 39) * u;
  const r = g.hamR, w = Math.min(W * .44, 178 * u), h = w * .7;
  const right = W - w - 24 * u;
  // In scenes 2 and 5 the stump sits lower, so the canopy never hides its rim.
  const drop = (level.w4.scene === 2 || level.w4.scene === 5) && !low ? 18 * u : 0;
  g.home = { x: v.mirror && !low ? 24 * u : right, y: Math.max(hud + 37 * u, g.floorY - h + 79 * u) + drop, w, h };
  // A wider side margin leaves room for whiskers at the screen edge.
  const side = r * 1.22 + 30 * u;
  g.area = { minX: side, maxX: W - side, minY: Math.max(g.floorY + r * .8, hud + 68 * u + r * 1.69 + 3 * u), maxY: H - r * 1.14 };
  const bW = 116 * u, bH = 76 * u;
  const px = W * (low ? (v.bush[0] > .5 ? .66 : .18) : v.bush[0]);
  const py = g.floorY + (low ? 79 : v.bush[1]) * u;
  g.structures = [{
    type: 'house', px, py, w: bW, h: bH, doorX: px, doorY: py - bH * .36,
    sortY: py, wob: 0, bbox: { x: px - bW / 2, y: py - bH, w: bW, h: bH },
  }];
  if (level.structures.includes('wheel')) {
    const R = 54 * u, px = W * (low ? .17 : .22), py = g.floorY + (low ? 90 : 144) * u;
    g.structures.push({ type: 'wheel', px, py, R, cy: py - R - 6 * u, sortY: py,
      spin: 0, spinVel: 0, occupied: false, bbox: { x: px - R, y: py - 2 * R - 6 * u, w: R * 2, h: R * 2 + 6 * u } });
  }
}

export function createJungle(g, hud) {
  return g.level.w4 ? new Jungle(g, hud) : null;
}

const GROUNDED = new Set(['wander', 'run', 'sniff', 'eat', 'sleep', 'pant', 'sneeze', 'liana', 'free', 'dizzy', 'idle']);
let groundShadowMask;

function groundShadow(c, x, y, rx, ry, lift) {
  // A flattened dark contact shadow so the hamsters sit on the sand.
  groundShadowMask ??= layer(128, 128, 1, ctx => bloom(ctx, 64, 64, 64, 64,
    [[0, 'rgba(58,36,30,.36)'], [.5, 'rgba(62,40,32,.26)'], [1, 'rgba(70,46,36,0)']]));
  const k = clamp(1 - lift * .35, .45, 1);
  softStamp(c, groundShadowMask, x - rx * k, y - ry * k, 2 * rx * k, 2 * ry * k);
}

// The king's crown in the painted look of the clearing: a warm gradient, a
// brown outline and round beads instead of sharp points. The shared hat
// drawer paints it; here its flat yellow fill is swapped for this shape.
const CROWN_STOPS = ['#f5c842', '#d4972a', '#a86820'];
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

class Jungle {
  constructor(g, hud) {
    this.g = g;
    this.hud = hud;
    this.spreadOpening = [1, 2, 3, 4, 5].includes(g.level.w4.scene);
    this.lastLine = '';
    this.swings = 0;
    this.warnings = 0;
    this.echoes = 0;
    this.distracted = 0;
    this.wetSteps = 0;
    this.relayout(hud, g.deferArt);
  }

  relayout(hud, defer = false) {
    this.hud = hud;
    const g = this.g, { W, H, floorY, area, home, u, level } = g;
    const config = level.w4, low = H < 500, scene = config.scene;
    this.homeBounds = { x: home.x - 6, y: home.y - 5, w: home.w + 12, h: home.h + 27 * u };
    if (this.vine?.rider) this.releaseVine(this.vine.rider);
    const vx = W * (low ? .41 : scene === 1 ? .70 : .45);
    const bottom = Math.min(area.maxY - 5 * u, floorY + (low ? 163 : scene === 5 ? 342 : 268) * u);
    const vy = bottom - (low ? 153 : 221) * u;
    this.vine = config.vine ? { x: vx, y: vy, bottom, length: bottom - vy - (g.hamR || 39 * u) * .69, phase: 0, t: 0,
      amp: low ? .69 : Math.min(.60, (W * (scene === 1 ? .23 : .29)) / (bottom - vy)), next: g.time + 1.3, rider: null } : null;
    const bx = W * (low ? (scene === 2 ? .44 : .56) : scene === 2 ? .40 : scene === 5 ? .36 : .23);
    // Low enough that the crest stays clear of the hint card and the HUD.
    const by = floorY + (low ? 41 : 14) * u;
    this.bird = config.parrot ? { x: bx, y: by, phase: 'perched', since: g.time, next: g.time + 2.9,
      box: { x: bx - 28 * u, y: by - 49 * u, w: 56 * u, h: 72 * u } } : null;
    this.puddles = config.rain ? [
      { x: W * (low ? .35 : .38), y: floorY + (low ? 120 : 227) * u, rx: 66 * u, ry: 23 * u },
      { x: W * (low ? .65 : .69), y: hud + (H - hud) * .85, rx: 58 * u, ry: 22 * u },
    ] : [];
    this.shelters = config.rain ? [
      { x: W * (low ? .54 : .86), y: floorY + (low ? 102 : 330) * u, dir: 1 },
      { x: W * (low ? .25 : .21), y: floorY + (low ? 155 : 367) * u, dir: -1 },
    ] : [];
    this.blocks = [this.homeBounds, ...this.keepOut()];
    if (g.sim) return;
    jungleHud(!!config.rain);
    this.artSteps = this.buildArt(!!defer);
    if (!defer) {
      for (const step of this.artSteps) { /* finish a synchronous relayout */ }
      this.artSteps = null;
    }
  }

  *buildArt(stepped) {
    const g = this.g, { W, H, floorY, home, u, dpr } = g;
    const { w4: config } = g.level, { scene } = config, hud = this.hud;
    this.notices = new Map();
    const background = layer(W, H, dpr, () => {});
    const c = background.getContext('2d');
    yield* jungleSteps(c, W, H, hud, floorY, u, scene, stepped);
    if (!config.rain) clearingFlowers(c, W * (scene % 2 ? .22 : .76), hud + (H - hud) * .92, u, scene);
    contactShadow(c, home.x + home.w * .51, home.y + home.h * .96, home.w * .49, home.h * .069);
    for (const s of g.structures) {
      if (s.type === 'wheel') contactShadow(c, s.px, s.cy + s.R + 5 * u, s.R, 7 * u);
      else contactShadow(c, s.px, s.bbox.y + s.h * .89, s.w * .43, s.h * .078);
    }
    if (this.bird) contactShadow(c, this.bird.x, this.bird.y + 34 * u, 26 * u, 4 * u);
    if (this.vine) this.vineAnchor(c);
    this.background = background;
    yield;
    // Room above the stump: its top leaves stick out and must not be cut flat.
    this.hollow = layer(home.w + 38 * u, home.h + (20 + HOLLOW_TOP) * u, dpr, c => {
      c.translate(19 * u, HOLLOW_TOP * u);
      hollow(c, home.w, home.h);
    });
    yield;
    this.seedPlates = [1, 2, 3].map(n => layer(64 * u, 44 * u, dpr, c => {
      c.translate(32 * u, 22 * u);
      seedPlate(c, n, u);
    }));
    this.sill = layer(home.w, home.h * 1.05, dpr, c => sill(c, home.w, home.h));
    const label = homeLabelBox(g.ctx, home, u);
    this.label = { ...label, art: layer(label.w, label.h, dpr, c => homePlaque(c, label)) };
    yield;
    if (this.bird) {
      this.perchArt = layer(78 * u, 55 * u, dpr, c => { c.scale(u, u); birdPerch(c); });
      const parrot = [];
      // (one feathered parrot a step: each is a long paint)
      for (const open of [false, true]) {
        yield;
        parrot.push(layer(PARROT * (90 + 2 * PARROT_PAD) * u, PARROT * (90 + 2 * PARROT_PAD) * u, dpr, c => {
          c.scale(PARROT * u, PARROT * u);
          drawParrot(c, 45 + PARROT_PAD, 37 + PARROT_PAD, open);
        }));
      }
      this.parrotArt = parrot;
    }
    yield;
    if (this.vine) this.vineTip = layer(53 * u, 45 * u, dpr, c => {
      c.scale(u, u);
      leaf(c, 46, 26, 42, 30, -2.91, LEAVES[1], 840);
      leaf(c, 32, 27, 24, 15, -.88, LEAVES[3], 998);
    });
    if (this.vine) this.vineLeaf = layer(16 * u, 16 * u, dpr, c => {
      c.scale(u, u);
      leaf(c, 4, 3, 11, 6, .95, LEAVES[1], 846);
    });
    if (this.puddles.length) {
      const xs = this.puddles.flatMap(p => [p.x - p.rx * 1.4 - 4, p.x + p.rx * 1.4 + 4]);
      const ys = this.puddles.flatMap(p => [p.y - p.ry * 1.4 - 4, p.y + p.ry * 1.4 + 4]);
      for (const s of this.shelters) {
        xs.push(s.x - 78 * u, s.x + 78 * u);
        ys.push(s.y - 62 * u, s.y + 32 * u);
      }
      const x = Math.max(0, Math.floor(Math.min(...xs))), y = Math.max(0, Math.floor(Math.min(...ys)));
      const w = Math.min(W, Math.ceil(Math.max(...xs))) - x;
      const h = Math.min(H, Math.ceil(Math.max(...ys))) - y;
      const art = layer(w, h, dpr, c => {
        c.translate(-x, -y);
        for (const p of this.puddles) drawPuddle(c, p);
        for (const s of this.shelters) umbrella(c, s.x, s.y, u, s.dir);
      });
      this.rainFloor = { art, x, y, w, h };
      const clip = new Path2D();
      clip.rect(0, hud, W, H - hud);
      for (const s of this.shelters) {
        const cx = s.x - s.dir * 8 * u, cy = s.y - 7 * u;
        clip.moveTo(cx + 47 * u, cy);
        clip.ellipse(cx, cy, 47 * u, 42 * u, 0, 0, TAU);
      }
      this.rainClip = clip;
      yield;
      this.rainFilm = layer(W, H - hud, dpr, () => {});
      yield* drawRain(this.rainFilm.getContext('2d'), W, H - hud, u);
    }
    yield;
    for (const s of g.structures) {
      if (s.type === 'wheel') {
        s.visual = { x: s.px - s.R - 22 * u, y: s.cy - s.R - 6 * u, w: s.R * 2 + 44 * u, h: s.R * 2 + 28 * u };
        s.back = layer(s.visual.w, s.visual.h, dpr, c => {
          c.translate(s.px - s.visual.x, s.cy - s.visual.y);
          wheelBack(c, s.R, u);
          wheelRim(c, s.R, 0, 0);
        });
        s.rotor = layer(s.R * 2, s.R * 2, dpr, c => wheelRotor(c, s.R));
        yield;
        continue;
      }
      s.visual = { x: s.bbox.x - 12 * u, y: s.bbox.y, w: s.w + 24 * u, h: s.h + 12 * u };
      for (const front of [false, true]) {
        s[front ? 'front' : 'back'] = layer(s.visual.w, s.visual.h, dpr, c => {
          c.translate(12 * u, 0);
          bush(c, s.w, s.h, front, scene + 20);
        });
        yield;
      }
    }
  }

  start() {
    const { W, H, area, hamR, hamsters } = this.g;
    let lead;
    if (this.g.level.w4.scene === 0) for (const [i, h] of hamsters.slice(0, 2).entries()) {
      const p = this.fit(W * (i ? .30 : .72), area.minY + (H - area.minY) * (i ? .67 : .43), hamR);
      Object.assign(h, p);
      if (i === 0) h._idle(4.4, 'sniff');
      else h._pick(false);
    }
    if (this.vine) {
      const rider = hamsters.find(h => h.type === 'lianar');
      lead = rider;
      const p = this.vinePoint(-this.vine.amp);
      if (rider) {
        Object.assign(rider, this.fit(p.x, p.y + hamR * .69, hamR));
        rider._idle(1.6, 'stand');
      }
    }
    if (this.puddles.length) {
      const p = this.puddles[0];
      lead = hamsters[0];
      Object.assign(hamsters[0], this.fit(p.x, p.y - hamR * .15, hamR));
      hamsters[0]._idle(1.1, 'sniff');
    }
    const wheel = this.g.structures.find(s => s.type === 'wheel');
    const sleeper = wheel && hamsters.find(h => h.type === 'spac');
    if (sleeper) {
      Object.assign(sleeper, { x: wheel.px, y: wheel.cy + wheel.R * .84 - hamR * .7,
        inWheel: wheel, state: 'in_wheel', wheelMode: 'sleep', stateTimer: 4.7 });
      wheel.occupied = true;
    }
    const h = this.g.hamsters.at(-1), s = this.g.structures.find(s => s.type === 'house');
    if (h && s) {
      Object.assign(h, { state: 'hiding', inHouse: s, x: s.doorX, y: s.doorY, stateTimer: 8.5, bushPeekAt: this.g.time + 3.7 });
    }
    if (this.vine) {
      // Seed piles lie outside the swing, so nothing dark hangs beside the paw.
      const { x, y, bottom, amp, length } = this.vine, u = this.g.u, reach = Math.sin(amp) * length + 50 * u;
      const swing = { x: x - reach, y, w: reach * 2, h: bottom - y + 30 * u };
      for (const f of this.g.foods) for (let i = 0; i < 24; i++) {
        if (!overlaps(swing, { x: f.x - 32 * u, y: f.y - 22 * u, w: 64 * u, h: 44 * u })) break;
        Object.assign(f, this.g._freeSpot(30 * u));
      }
    }
    if (this.spreadOpening) this.spreadStarts(lead);
    else this.spaceStarts(lead);
    if (!this.g.sim) for (const h of hamsters) {
      const draw = h.draw;
      h.draw = (c, outfit, scale = 1) => {
        const r = h.radius * scale;
        const riding = this.vine?.rider === h;
        if (GROUNDED.has(h.state)) groundShadow(c, h.x, h.y + r * .7, r * .82, r * .2, riding ? h.lift / r : 0);
        furBloom(c, h.x, h.y - h.lift - r * (riding ? .06 : .25), r * .98, r * (riding || h.type === 'kral' ? 1.28 : 1.13));
        if (h.type === 'kral') softCrown(c, this.g, () => draw.call(h, c, outfit, scale));
        else draw.call(h, c, outfit, scale);
        if (riding) this.drawGrip(c, h);
      };
    }
  }

  spreadStarts(lead) {
    const { hamsters, area, u } = this.g;
    const free = hamsters.filter(h => h.free && h !== lead);
    const bodies = hamsters.filter(h => !h.free || h === lead).map(h => hamsterRect(h, u)).filter(Boolean);
    // The giant leaves stay readable as props, not as a third ear between two hamsters.
    for (const s of this.shelters) bodies.push({ x: s.x - 70 * u, y: s.y - 52 * u, w: 96 * u, h: 76 * u });
    const { minX, maxX } = area;
    const grid = [];
    for (let row = 0; row <= 12; row++) for (let col = 0; col <= 12; col++) {
      grid.push({ x: area.minX + (area.maxX - area.minX) * col / 12,
        y: area.minY + (area.maxY - area.minY) * row / 12 });
    }
    const options = free.map(h => {
      const body = hamsterRect(h, u), seen = new Set();
      const candidates = [h, ...grid.map(p => this.fit(clamp(p.x, minX, maxX), p.y, h.radius))]
        .filter(p => p.x >= minX - .5 && p.x <= maxX + .5);
      return candidates.filter(({ x, y }) => {
        const key = x + ',' + y;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      }).map(({ x, y }) => ({
        x, y, body: { ...body, x: body.x + x - h.x, y: body.y + y - h.y },
        distance: (x - h.x) ** 2 + ((y - h.y) * 1.25) ** 2,
      })).sort((a, b) => a.distance - b.distance);
    });
    const positions = [];
    // Keep a body-width of air within each row. Try staggered rows before
    // relaxing that margin on the smallest playfields.
    const place = (i, margin, budget) => {
      if (i === free.length) return true;
      if (--budget.left <= 0) return false;
      for (const p of options[i]) {
        const b = p.body;
        if (bodies.some(a => {
          const dx = Math.max(a.x - b.x - b.w, b.x - a.x - a.w);
          const dy = Math.max(a.y - b.y - b.h, b.y - a.y - a.h);
          return dx < b.w * margin && dy < 10 * u * margin;
        })) continue;
        positions.push(p);
        bodies.push(b);
        if (place(i + 1, margin, budget)) return true;
        bodies.pop();
        positions.pop();
        if (budget.left <= 0) break;
      }
      return false;
    };
    if (!place(0, 1, { left: 700 }) && !place(0, .04, { left: 700 })) {
      this.spaceStarts(lead);
      return;
    }
    for (const [i, h] of free.entries()) {
      const { x, y } = positions[i];
      if (x === h.x && y === h.y) continue;
      Object.assign(h, { x, y });
      h._pick(false);
    }
  }

  spaceStarts(lead) {
    const { hamsters, area, hamR: r, level } = this.g;
    const settled = lead ? [lead] : [];
    const rand = materialRandom(level.num * 841);
    const gap = p => Math.min(Infinity, ...settled.map(s => Math.hypot(s.x - p.x, s.y - p.y)));
    for (const h of hamsters) {
      if (!h.free || h === lead) continue;
      if (gap(h) < r * 1.9) {
        let best = h, score = gap(h);
        for (let i = 0; i < 64; i++) {
          const p = this.fit(area.minX + rand() * (area.maxX - area.minX),
            area.minY + rand() * (area.maxY - area.minY), r);
          const d = gap(p);
          if (d <= score) continue;
          best = p;
          score = d;
          if (d > r * 2.45) break;
        }
        if (best !== h) {
          Object.assign(h, best);
          h._pick(false);
        }
      }
      settled.push(h);
    }
  }

  seedSpot() {
    const g = this.g, margin = 34 * g.u;
    const foreground = g.level.w4.scene === 3 && g.levelTime < g.level.coinInterval;
    const { minY, maxY } = g.area;
    const lower = clamp(this.hud + (g.H - this.hud) * .78, minY, maxY);
    let best, far = -Infinity;
    for (let i = 0; i < 12; i++) {
      let p = g._freeSpot(margin);
      if (foreground) {
        const depth = (p.y - minY) / (maxY - minY || 1);
        p = this.fit(p.x, lower + (maxY - lower) * depth, margin);
      }
      const gap = Math.min(...g.hamsters.filter(h => h.isVisible()).map(h => Math.hypot(p.x - h.x, p.y - h.y + h.lift)));
      if (gap > far) { best = p; far = gap; }
      if (gap > g.hamR * 1.8) break;
    }
    return best;
  }

  update(dt, frozen) {
    const g = this.g;
    for (const h of g.hamsters) {
      if (h.state !== 'hiding') { h.bushPeekAt = null; continue; }
      if (!h.bushPeekAt) continue;
      const t = h.bushPeekAt - g.time;
      if (t <= .4) h.inHouse.wob = Math.max(h.inHouse.wob, .28);
      if (t <= 0) { h.bushPeekAt = null; h.tapHouse(); }
    }
    if (frozen) return;
    if (this.vine) this.updateVine(dt);
    if (this.bird) this.updateBird();
  }

  get raining() {
    return this.puddles.length > 0 && this.g.levelTime >= .9;
  }

  pace(h) {
    if (!this.raining) return 1;
    const wet = this.puddles.some(p => ((h.x - p.x) / p.rx) ** 2 + ((h.y + h.radius * .33 - p.y) / (p.ry * 1.35)) ** 2 < 1);
    if (wet) this.wetSteps++;
    return wet ? .53 : 1;
  }

  vinePoint(angle) {
    const v = this.vine;
    return { x: v.x + Math.sin(angle) * v.length, y: v.y + Math.cos(angle) * v.length };
  }

  sway() {
    const v = this.vine;
    return v.t > 0 ? -v.amp * Math.cos(v.phase * TAU / 2.7) * Math.min(1, v.t * 2.4) : Math.sin(this.g.time * 2) * .032;
  }

  startVine(rider) {
    const v = this.vine;
    v.phase = 0;
    v.t = rider ? 4.1 : 2.7;
    if (!rider) return;
    const p = this.vinePoint(-v.amp);
    v.rider = rider;
    v.mount = { x: rider.x, y: rider.y - rider.lift, lift: rider.lift };
    rider.state = 'liana';
    rider.fist = true;
    rider.vx = rider.vy = 0;
    rider.lift = 0;
    rider.facingRight = p.x >= rider.x;
    this.swings++;
    this.g.say(rider, 'liana', true);
  }

  constrainFlight(h) {
    if (h.state !== 'fly') return;
    const a = this.g.area, y = h.y - h.lift;
    const p = this.fit(clamp(h.x, a.minX, a.maxX), clamp(y, a.minY, a.maxY), h.radius);
    h.x = p.x;
    h.y = p.y + h.lift;
  }

  onGrab(h) {
    if (this.vine?.rider === h) this.releaseVine(h, true);
  }

  releaseVine(h, grabbed = false) {
    const v = this.vine;
    if (v.rider !== h) return;
    v.rider = null;
    v.mount = null;
    v.mountT = 0;
    v.next = this.g.time + 4.7;
    if (grabbed) return;
    h.fist = false;
    h.lift = 0;
    h.rot = 0;
    h._clamp();
    h._wander(1.4);
  }

  updateVine(dt) {
    const v = this.vine, g = this.g;
    if (!v.rider && g.time >= v.next) {
      const end = this.vinePoint(-v.amp), limit = g.W * .56;
      const candidates = g.hamsters.filter(h => h.free && (h.type === 'lianar' || Math.hypot(h.x - end.x, h.y - end.y) < limit));
      const h = candidates.find(o => o.type === 'lianar') || candidates.sort((a, b) => Math.hypot(a.x - end.x, a.y - end.y) - Math.hypot(b.x - end.x, b.y - end.y))[0];
      if (h) this.startVine(h);
    }
    if (v.t <= 0) return;
    const h = v.rider, mounting = h && v.mount;
    if (mounting) {
      v.mountT = (v.mountT || 0) + dt;
      const k = Math.min(1, v.mountT / .48), p = this.vinePoint(-v.amp);
      h.x = mounting.x + (p.x - mounting.x) * k;
      h.y = mounting.y + (p.y + h.radius * .69 - mounting.y) * k;
      h.lift = Math.sin(k * Math.PI) * h.radius * .24;
      h.rot = -v.amp * .6 * k;
      if (k >= 1) { v.mount = null; v.mountT = 0; }
      return;
    }
    v.t -= dt;
    v.phase += dt;
    if (!h) return;
    const angle = this.sway(), p = this.vinePoint(angle);
    const lift = Math.max(0, v.bottom - p.y - h.radius * .69);
    // The body leans with the rope and trails a little behind the swing.
    Object.assign(h, { x: p.x, y: v.bottom, lift, rot: angle * .6 + .14 * Math.sin(v.phase * TAU / 2.7) });
    h.footPhase += dt * 13;
    if (v.t <= 0) this.releaseVine(h);
  }

  clearSwingLane(dt) {
    this.makeSwingRoom(dt);
    if (this.spreadOpening && this.g.W <= 430 && this.g.levelTime < 4.7) {
      this.keepOpeningSpace();
      this.spreadOpeningApart(dt);
    }
  }

  spreadOpeningApart(dt) {
    // Wandering towards food pulls hamsters into a clump; during the opening
    // they drift apart until their centres are a good step from each other.
    const { hamsters, u, area } = this.g, min = 118 * u;
    const rider = this.vine?.rider;
    const group = hamsters.filter(h => h === rider || h.free || ['sleep', 'pant', 'eat'].includes(h.state));
    for (let i = 0; i < group.length; i++) for (let j = i + 1; j < group.length; j++) {
      const a = group[i], b = group[j];
      const dx = b.x - a.x || .01, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d >= min) continue;
      const step = Math.min(min - d, 120 * u * dt);
      const fixed = [a === rider || a.state === 'eat', b === rider || b.state === 'eat'];
      if (fixed[0] && fixed[1]) continue;
      for (const [h, sign, share] of [[a, -1, fixed[1] ? 1 : fixed[0] ? 0 : .5], [b, 1, fixed[0] ? 1 : fixed[1] ? 0 : .5]]) {
        if (!share) continue;
        const p = h._fit(clamp(h.x + sign * dx / d * step * share, area.minX, area.maxX), h.y + sign * dy / d * step * share);
        h.x = p.x;
        h.y = p.y;
      }
    }
  }

  makeSwingRoom(dt) {
    const rider = this.vine?.rider;
    if (!rider || this.vine.mount) return;
    const r = rider.radius, min = r * 3.25, y = rider.y - rider.lift + r * .24;
    const { minX, maxX } = this.g.area;
    for (const h of this.g.hamsters) {
      if (!h.free && !['sleep', 'pant', 'eat'].includes(h.state)) continue;
      const dx = h.x - rider.x - r * .10 || .01, dy = h.y - y, d = Math.hypot(dx, dy);
      if (d >= min) continue;
      const k = Math.min(r * 11, (min - d) * 19) * dt / d;
      const stepX = dx * k, stepY = dy * k;
      const nextX = clamp(h.x + stepX, minX, maxX);
      const blocked = Math.abs(h.x + stepX - nextX);
      const p = h._fit(nextX, h.y + stepY + Math.sign(dy || 1) * blocked);
      h.x = p.x;
      h.y = p.y;
    }
  }

  keepOpeningSpace() {
    const { hamsters, u } = this.g, gap = 6 * u;
    const rider = this.vine?.rider;
    const group = hamsters.filter(h => h === rider || h.free || ['sleep', 'pant', 'eat'].includes(h.state));
    const roomBetween = (a, b) => ({
      x: a.x < b.x ? b.x - a.x - a.w : a.x - b.x - b.w,
      y: a.y < b.y ? b.y - a.y - a.h : a.y - b.y - b.h,
    });
    const boxes = group.map(h => hamsterRect(h, u));
    for (let i = 0; i < group.length; i++) for (let j = i + 1; j < group.length; j++) {
      const a = boxes[i], b = boxes[j];
      if (!a || !b) continue;
      const between = roomBetween(a, b);
      if (between.x >= gap || between.y >= gap) continue;
      let move;
      // Try both sides of the pair. At the edge the inner hamster can
      // step sideways, or one can yield along the depth of the clearing.
      for (const [k, other] of [[i, j], [j, i]]) {
        const h = group[k], from = boxes[k], to = boxes[other];
        if (h === rider || h.state === 'eat') continue;
        for (const [axis, size] of [['x', 'w'], ['y', 'h']]) for (const side of [-1, 1]) {
          // Either side of the other body, so an edge never pins the pair.
          const d = side < 0 ? to[axis] - gap - .1 - from[axis] - from[size] : to[axis] + to[size] + gap + .1 - from[axis];
          const p = h._fit(h.x + (axis === 'x' ? d : 0), h.y + (axis === 'y' ? d : 0));
          const rect = { ...from, x: from.x + p.x - h.x, y: from.y + p.y - h.y };
          const clearance = roomBetween(rect, to);
          const distance = Math.hypot(p.x - h.x, p.y - h.y);
          if ((clearance.x < gap && clearance.y < gap) || (move && distance >= move.distance)) continue;
          move = { k, p, rect, distance };
        }
      }
      if (move) {
        Object.assign(group[move.k], move.p);
        boxes[move.k] = move.rect;
      }
    }
  }

  canPluck() {
    return !!this.vine && !this.vine.mount && Math.abs(this.sway()) < this.vine.amp * .63;
  }

  remember(text) {
    this.lastLine = text;
  }

  updateBird() {
    const b = this.bird, g = this.g;
    const at = b.since;
    if (b.phase === 'flight') {
      if (g.time - at > 3.6) Object.assign(b, { phase: 'perched', since: g.time, next: g.time + 2.3 });
      return;
    }
    if (b.phase === 'perched' && !this.lastLine && g.time >= 1.25) {
      const h = g.hamsters.find(o => o.free);
      if (h) g.say(h, 'idle', true);
    }
    if (b.phase === 'perched' && g.time >= b.next) {
      Object.assign(b, { phase: 'warning', since: g.time });
      this.warnings++;
      return;
    }
    if (b.phase !== 'warning' || g.time - at < 1.15) return;
    Object.assign(b, { phase: 'perched', since: g.time, next: g.time + 6.1 });
    const text = this.lastLine || 'Kde je semínko?';
    b.echo = `Krr-krr! ${text}`;
    b.echoBubble = g.sayAt(b.x, b.y - 43 * g.u, b.echo);
    this.echoes++;
    for (const h of g.hamsters) {
      if ((h.free || ['sleep', 'pant', 'eat'].includes(h.state)) &&
          Math.hypot(h.x - b.x, h.y - b.y) < Math.max(g.W * .42, g.H * .56, 278 * g.u)) {
        h.facingRight = b.x > h.x;
        h.vx = h.vy = 0;
        h.food = null;
        h._idle(1.0, 'stand');
        this.distracted++;
      }
    }
    g.sfx('whee');
  }

  pointerDown(x, y) {
    const b = this.bird, v = this.vine, u = this.g.u;
    if (b && b.phase !== 'flight' && Math.hypot(x - b.x, y - (b.y - 24 * u)) <= Math.max(24, 29 * u)) {
      Object.assign(b, { phase: 'flight', since: this.g.time });
      if (b.echoBubble) b.echoBubble.age = b.echoBubble.dur;
      this.g.sfx('tap');
      return true;
    }
    if (v && !v.rider) {
      const tip = this.vinePoint(this.sway()), anchor = { x: v.x, y: v.y + 26 * u };
      const target = Math.max(24, 27 * u);
      if (Math.hypot(x - tip.x, y - tip.y) <= target || Math.hypot(x - anchor.x, y - anchor.y) <= target) {
        this.startVine(null);
        this.g.sfx('whee');
        return true;
      }
    }
    return false;
  }

  tapVineLine(x, y) {
    const v = this.vine;
    if (!v || v.rider) return false;
    const tip = this.vinePoint(this.sway());
    const f = clamp((y - v.y) / (tip.y - v.y), 0, 1);
    const target = Math.max(24, 25 * this.g.u);
    if (Math.hypot(x - v.x - (tip.x - v.x) * f, y - v.y - (tip.y - v.y) * f) > target) return false;
    this.startVine(null);
    this.g.sfx('whee');
    return true;
  }

  tapBush(h) {
    if (h.peekTimer > 0) return;
    h.bushPeekAt = this.g.time + .23;
    h.stateTimer = Math.max(h.stateTimer, 2.7);
  }

  keepOut() {
    const boxes = this.g.structures.map(s => s.bbox);
    if (this.bird) boxes.push(this.bird.box);
    if (this.vine) {
      const { x, y } = this.vine, u = this.g.u;
      boxes.push({ x: x - 24, y: y + 26 * u - 24, w: 48, h: 48 });
    }
    return boxes;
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

  drawBackground(c) {
    const { W, H } = this.g;
    stamp(c, this.background, 0, 0, W, H);
  }

  drawFloor(c, t) {
    const { W, H, u } = this.g;
    if (this.raining) {
      const { art, x, y, w, h: groundHeight } = this.rainFloor;
      stamp(c, art, x, y, w, groundHeight);
      const h = H - this.hud, shift = t * 238 % h;
      c.save();
      c.clip(this.rainClip, 'evenodd');
      stamp(c, this.rainFilm, 0, this.hud + shift, W, h);
      stamp(c, this.rainFilm, 0, this.hud + shift - h, W, h);
      c.restore();
      for (const [i, p] of this.puddles.entries()) {
        // Four soft rings spread slowly from the middle, each in its own phase.
        for (let j = 0; j < 4; j++) {
          const q = (t * .32 + j / 4 + i * .13) % 1, a = Math.sin(q * Math.PI) * .32;
          c.beginPath();
          c.ellipse(p.x + p.rx * .08, p.y + p.ry * .1, p.rx * (.12 + q * .66), p.ry * (.12 + q * .62), 0, 0, TAU);
          c.strokeStyle = `rgba(70,140,165,${a})`;
          c.lineWidth = 1.3 * u;
          c.stroke();
          c.beginPath();
          c.ellipse(p.x + p.rx * .08, p.y + p.ry * .1 - 1.2 * u, p.rx * (.12 + q * .66), p.ry * (.12 + q * .62), 0, Math.PI * 1.1, Math.PI * 1.9);
          c.strokeStyle = `rgba(255,255,250,${a * .8})`;
          c.lineWidth = 1 * u;
          c.stroke();
        }
        const k = (t * 1.7 + i * .31) % 1;
        c.strokeStyle = `rgba(239,246,209,${(1 - k) * .7})`;
        c.lineWidth = .85;
        c.beginPath();
        c.ellipse(p.x + Math.sin(Math.floor(t * 1.7 + i)) * p.rx * .53, p.y, 3 + k * 13, 1 + k * 5, 0, 0, TAU);
        c.stroke();
      }
    }
    for (const f of this.g.foods) {
      if (f.amount <= 0 || f.kind !== 'seed') continue;
      stamp(c, this.seedPlates[Math.min(3, f.amount) - 1], f.x - 32 * u, f.y - 22 * u, 64 * u, 44 * u);
    }
    if (this.vine) this.drawVine(c, t);
    if (this.bird) this.drawBird(c, t);
  }

  vineAnchor(c) {
    const { x, y } = this.vine, u = this.g.u;
    c.beginPath();
    c.moveTo(x + 33 * u, this.hud - 3);
    // It arrives straight down, as the hanging part leaves: no kink at the leaf.
    c.bezierCurveTo(x + 36 * u, this.hud + (y - this.hud) * .45, x, y - 53 * u, x, y);
    this.vineStroke(c);
  }

  vineStroke(c) {
    // One rope from the canopy to the paw: the same colour, width and
    // highlight along the whole path, so the parts above and below the leaf match.
    // One gradient fixed to the screen from the canopy to the lowest swing,
    // so the anchored top and the hanging part meet in the same shade.
    const u = this.g.u, top = this.hud, bottom = this.vine.bottom + 40 * u;
    const rope = c.createLinearGradient(0, top, 0, bottom);
    rope.addColorStop(0, '#76864c');
    rope.addColorStop(1, '#66763f');
    c.lineCap = 'round';
    c.strokeStyle = rope;
    c.lineWidth = 5 * u;
    c.stroke();
    c.strokeStyle = '#a9ad72b0';
    c.lineWidth = 1.6 * u;
    c.stroke();
  }

  drawVine(c, t) {
    const v = this.vine, u = this.g.u;
    const tip = v.rider ? this.gripPoint(v.rider) : this.vinePoint(this.sway());
    // Motion strokes go first, so the rope, the paw and the fur stay on top.
    if (v.rider) this.drawSwingLines(c, v.rider);
    const bendX = (v.x + tip.x) / 2 + Math.sin(t * 2) * 4 * u;
    c.beginPath();
    c.moveTo(v.x, v.y);
    const drop = tip.y - v.y;
    if (v.rider) {
      // The vine runs on through the paw and ends in a loose, lightly bent tail.
      const [dx, dy] = GRIP_DIR, end = this.vineEnd(tip, t);
      c.bezierCurveTo(v.x, v.y + drop * .3, tip.x - dx * 38.6 * u, tip.y - dy * 38.6 * u, tip.x, tip.y);
      c.bezierCurveTo(tip.x + dx * 8 * u, tip.y + dy * 8 * u, end.x + 3 * u, end.y - 16 * u, end.x, end.y);
      this.vineStroke(c);
      c.save();
      c.translate(end.x, end.y);
      c.rotate(end.sway * .5);
      stamp(c, this.vineLeaf, -4 * u, -3 * u, 16 * u, 16 * u);
      c.restore();
    } else {
      c.bezierCurveTo(v.x, v.y + drop * .3, bendX, v.y + drop * .65, tip.x, tip.y);
      this.vineStroke(c);
    }
    stamp(c, this.vineTip, v.x - 25 * u, v.y + 3 * u, 53 * u, 45 * u);
    if (!v.rider) stamp(c, this.vineTip, tip.x - 41 * u, tip.y - 26 * u, 46 * u, 39 * u);
  }

  vineEnd(tip, t) {
    // The loose end hangs under the paw and trails a little behind the swing.
    const u = this.g.u, sway = Math.sin(t * 2.3) * .5 - this.sway() * 1.6;
    return { x: tip.x + (9 + sway * 5) * u, y: tip.y + 35 * u, sway };
  }

  gripPoint(h) {
    // The raised right paw in the held pose, with the same pivot, squeeze
    // and catchable breathing as the hamster sprite.
    const r = h.radius;
    const pulse = h.catchable ? 1.04 + .04 * Math.sin((h.t + h.id * 1.9) * 3.4) : 1;
    const phase = Math.floor(h.footPhase * 6 / TAU) * TAU / 6;
    const cheeks = h.cheeks > .6 ? 1 : h.cheeks > .1 ? .5 : 0;
    const x = r * .98 * (1.048 + cheeks * .135) * (1 - h.sq * .5);
    const y = r * (.9 + .98 * (-.384 + Math.sin(phase * 2) * .105) * (1 + h.sq * .5));
    const sin = Math.sin(h.rot), cos = Math.cos(h.rot);
    return { x: h.x + pulse * (x * cos - y * sin),
      y: h.y - h.lift + r * .68 + pulse * (x * sin + y * cos - r * 1.58) };
  }

  drawGrip(c, h) {
    // Over the hamster's paw: the palm lies behind the vine, three short
    // fingers and a thumb close around a piece of the same rope.
    const u = this.g.u, { x, y } = this.gripPoint(h), [dx, dy] = GRIP_DIR;
    const paw = draw => {
      c.save();
      c.translate(x, y);
      c.rotate(h.rot);
      c.scale(u, u);
      // The sprite's own toes sit a little above the grip point; the hand covers them.
      c.translate(-.3, -2.1);
      draw();
      c.restore();
    };
    const finger = (bx, by, angle, len, w) => {
      c.save();
      c.translate(bx, by);
      c.rotate(angle);
      c.beginPath();
      c.moveTo(0, -w);
      c.quadraticCurveTo(len * .55, -w * 1.08, len - w, -w * .82);
      c.arc(len - w, 0, w * .82, -Math.PI / 2, Math.PI / 2);
      c.quadraticCurveTo(len * .55, w * 1.08, 0, w);
      // Open at the base: the finger grows out of the palm without a seam.
      c.fillStyle = light(c, 0, 0, len, 0, ['#eaa59d', '#ffd9cf', '#f7bdb3', '#e69a94']);
      c.fill();
      c.lineWidth = .55;
      c.strokeStyle = light(c, 0, 0, len, 0, ['#b8756f00', '#b8756f', '#b8756f']);
      c.stroke();
      c.restore();
    };
    paw(() => {
      bloom(c, -1.6, .8, 6.2, 7.4, [[0, 'rgba(70,45,40,.2)'], [.6, 'rgba(70,45,40,.1)'], [1, 'rgba(70,45,40,0)']]);
      // The pad fades into the wrist fur on the arm side.
      const wrist = ['#e39a9300', '#e39a93', '#eaa59d'];
      c.beginPath();
      c.ellipse(-2, -.3, 3.6, 6, -.22, 0, TAU);
      c.fillStyle = light(c, -6, 5.6, -1.2, -.6, wrist);
      c.fill();
      c.lineWidth = .55;
      c.strokeStyle = light(c, -6, 5.6, -1.2, -.6, ['#b8756f00', '#b8756f66', '#b8756f']);
      c.stroke();
    });
    c.beginPath();
    c.moveTo(x - dx * 4.5 * u, y - dy * 4.5 * u);
    c.lineTo(x + dx * 3 * u, y + dy * 3 * u);
    this.vineStroke(c);
    paw(() => {
      bloom(c, .5, .8, 4.6, 5.2, [[0, 'rgba(45,55,25,.3)'], [.6, 'rgba(45,55,25,.16)'], [1, 'rgba(45,55,25,0)']]);
      finger(-3.5, 3.5, .98, 4.3, 1.1);
      for (const [by, angle, len] of [[-2.6, -.22, 6], [-.2, -.05, 6.5], [2.2, .13, 5.9]]) finger(-3.4, by, angle, len, 1.15);
    });
  }

  drawSwingLines(c, h) {
    // Short airy strokes on the side the hamster is swinging away from.
    const v = this.vine, u = this.g.u, r = h.radius;
    if (v.mount) return;
    const vel = Math.sin(v.phase * TAU / 2.7), d = vel >= 0 ? -1 : 1, a = Math.min(1, Math.abs(vel) * 1.6 + .35);
    // On the right they start past the hanging end of the vine.
    const cx = h.x + d * r * (d > 0 ? 1.62 : 1.3), cy = h.y - h.lift - r * .05;
    c.save();
    c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const y = cy + (i - 1) * r * .38, len = r * (.55 - Math.abs(i - 1) * .15);
      c.beginPath();
      c.moveTo(cx, y);
      c.quadraticCurveTo(cx + d * len * .5, y - 4 * u, cx + d * len, y + 2 * u);
      c.strokeStyle = `rgba(255,252,236,${.55 * a})`;
      c.lineWidth = 1.6 * u;
      c.stroke();
    }
    c.restore();
  }

  drawBird(c, t) {
    const b = this.bird, { W, u } = this.g;
    const k = b.phase === 'flight' ? Math.min(1, (t - b.since) * .82) : 0;
    stamp(c, this.perchArt, b.x - 39 * u, b.y - 9 * u, 78 * u, 55 * u);
    if (k >= 1) return;
    // The bigger parrot keeps its feet on the perch.
    const x = b.x + (b.x > W * .5 ? 1 : -1) * W * k, y = b.y - (25 + 26 * (PARROT - 1)) * u - 103 * u * k;
    const warning = b.phase === 'warning';
    if (warning) {
      const r = (36 + Math.sin(t * 14) * 4) * PARROT * u;
      bloom(c, x, y, r * 1.35, r * 1.12, [[0, '#ffdda268'], [.57, '#ffcf8066'], [1, '#ffdc9b00']]);
    } else if (!k) {
      // A slow warm pulse says the parrot can be tapped.
      const a = .16 + .14 * (.5 + .5 * Math.sin(t * 3.2)), r = 30 * PARROT * 1.3 * u;
      bloom(c, x, y + 2 * u, r, r * 1.05, [[0, `rgba(255,160,0,${a})`], [.65, `rgba(255,170,30,${a * .7})`], [1, 'rgba(255,160,0,0)']]);
    }
    const s = (90 + 2 * PARROT_PAD) * PARROT * u;
    stamp(c, this.parrotArt[warning || k && Math.sin(t * 29) > 0 ? 1 : 0],
      x - (45 + PARROT_PAD) * PARROT * u, y - (37 + PARROT_PAD) * PARROT * u, s, s);
    if (warning) {
      const tx = x + 28 * u, ty = y - 25 * u, q = 1.2 * u;
      // A long tail from the lower left of the bubble points at the parrot's
      // head; it goes first, so the bubble's outline stays whole on top.
      c.beginPath();
      c.moveTo(tx - 4.4 * q, ty + 10.4 * q);
      c.lineTo(tx - 17 * q, ty + 16 * q);
      c.lineTo(tx - 10.3 * q, ty + 2 * q);
      c.closePath();
      c.lineJoin = 'round';
      c.fillStyle = '#fff8dc';
      c.fill();
      c.strokeStyle = '#b08040';
      c.lineWidth = 1.5 * u;
      c.stroke();
      c.beginPath();
      c.ellipse(tx, ty, 10.5 * q, 11.5 * q, 0, 0, TAU);
      c.fillStyle = '#fff8dc';
      c.fill();
      c.stroke();
      c.fillStyle = '#643e35';
      c.beginPath();
      c.roundRect(tx - 1.4 * q, ty - 6.6 * q, 2.8 * q, 7.6 * q, 1.4 * q);
      c.fill();
      oval(c, tx, ty + 4.4 * q, 1.5 * q, 1.5 * q, '#643e35');
    }
  }

  drawWheel(c, s, runner, outfit) {
    const b = s.visual, r = s.R;
    stamp(c, s.back, b.x, b.y, b.w, b.h);
    c.save();
    c.translate(s.px, s.cy);
    c.rotate(s.spin);
    stamp(c, s.rotor, -r, -r, r * 2, r * 2);
    c.restore();
    if (runner) runner.draw(c, outfit, .90);
  }

  drawHomeBack(c) {
    const { home: h, u } = this.g;
    stamp(c, this.hollow, h.x - 19 * u, h.y - HOLLOW_TOP * u, h.w + 38 * u, h.h + (20 + HOLLOW_TOP) * u);
  }

  drawHomeFront(c, glow) {
    const { home: h } = this.g;
    if (glow) {
      c.save();
      c.globalAlpha = glow * .32;
      bloom(c, h.x + h.w * .49, h.y + h.h * .57, h.w * .48, h.h * .44,
        [[0, '#ffdf8a15'], [.78, '#ffdf8a60'], [1, '#ffdf8a00']]);
      c.restore();
    }
    stamp(c, this.sill, h.x, h.y, h.w, h.h * 1.05);
    const b = this.label;
    stamp(c, b.art, b.x, b.y, b.w, b.h);
  }

  drawHouse(c, s, occupants, t, outfit) {
    const b = s.visual;
    const sway = Math.sin(t * 40) * Math.max(0, s.wob) * 9;
    stamp(c, s.back, b.x - sway, b.y, b.w, b.h);
    for (const h of occupants) if (h.peekTimer > 0) {
      c.save();
      c.translate(s.px, s.py - s.h * .55);
      furBloom(c, 0, -h.radius * .15, h.radius * .62, h.radius * .56);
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
    const { u, dpr } = this.g;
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
    const h = lines.length * size * 1.2 + 16 * u;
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
    return { art, aw, ah, box: { x: cx - w / 2, y: cy - h / 2, w, h } };
  }

  bannerRegion() {
    const { W, home, u, H } = this.g;
    const beside = H < 500;
    const maxW = beside ? home.x - 40 * u : W - 30 * u;
    const maxH = beside ? 64 * u : Math.min(home.y - this.hud - 12 * u, 73 * u);
    return { cx: beside ? 20 * u + maxW / 2 : W / 2, cy: this.hud + 6 * u + maxH / 2, maxW, maxH };
  }

  vineBubbleRects() {
    const v = this.vine;
    if (!v) return [];
    const u = this.g.u, tip = v.rider ? this.gripPoint(v.rider) : this.vinePoint(this.sway());
    return [
      { x: v.x - 42 * u, y: this.hud, w: 84 * u, h: v.y - this.hud + 4 * u },
      { x: Math.min(v.x, tip.x) - 7 * u, y: v.y, w: Math.abs(v.x - tip.x) + 28 * u, h: tip.y - v.y + 4 * u },
      v.rider ? { x: tip.x - 8 * u, y: tip.y - 8 * u, w: 34 * u, h: 58 * u }
        : { x: tip.x - 40 * u, y: tip.y - 22 * u, w: 44 * u, h: 33 * u },
    ];
  }

  placeBubble(b, box, ax, ay, home, avoid, minY, maxY) {
    const u = this.g.u, d = 14 * u;
    if (b.h && b.h.state === 'liana') {
      // The rider's bubble hangs left of the vine and its tail points at
      // the side of the head the vine does not cross.
      ax = b.h.x - b.h.radius * .45;
      box = { ...box, bx: Math.max(6, ax + 18 * u - box.bw) };
    }
    const seeds = this.g.coins.map(({ x, y }) => ({ x: x - d, y: y - d, w: 2 * d, h: 2 * d }));
    const spot = bubbleRect(box.bx, box.by, box.bw, box.bh, this.g.hamsters, [...home, this.homeBounds], {
      ax, ay, u, W: this.g.W, minY, maxY, speaker: b.h,
      avoid: [...avoid, ...this.keepOut(), ...this.vineBubbleRects(), ...seeds], withTail: !!b.h,
    });
    return spot;
  }

  state() {
    return { home: this.homeBounds, props: this.keepOut(), bodies: this.g.hamsters.map(h => hamsterRect(h, this.g.u)),
      bubbles: this.g.bubbleBoxes || [], seeds: this.g.coins.map(({ x, y }) => ({ x, y })),
      vine: this.vine && { x: this.vine.x, y: this.vine.y, angle: this.sway(), rider: this.vine.rider?.id ?? null,
        low: this.canPluck(), swings: this.swings, tip: this.vinePoint(this.sway()) },
      parrot: this.bird && { x: this.bird.x, y: this.bird.y - 24 * this.g.u, phase: this.bird.phase, echo: this.bird.echo,
        warnings: this.warnings, echoes: this.echoes, distracted: this.distracted },
      rain: this.raining, puddles: this.puddles, shelters: this.shelters, wetSteps: this.wetSteps };
  }
}
