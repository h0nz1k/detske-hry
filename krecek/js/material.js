// Canvas materials for worlds 14 onward. Coordinates use CSS pixels.
const TAU = Math.PI * 2;

export function materialRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function light(c, x0, y0, x1, y1, colors) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

export function oval(c, x, y, rx, ry, fill) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fillStyle = fill;
  c.fill();
}

export function bloom(c, x, y, rx, ry, stops) {
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  stops.forEach(([at, col]) => g.addColorStop(at, col));
  oval(c, 0, 0, 1, 1, g);
  c.restore();
}

const SHADOW_SIZE = 96;
let shadowMasks;

function shadowMask(stops) {
  const size = SHADOW_SIZE;
  return layer(size, size, 1, c => bloom(c, size / 2, size / 2, size / 2, size / 2, stops));
}

export function contactShadow(c, x, y, rx, ry, lift = 0) {
  shadowMasks ??= [
    shadowMask([[0, 'rgba(63,34,59,.29)'], [.48, 'rgba(75,41,61,.19)'], [1, 'rgba(91,51,65,0)']]),
    shadowMask([[0, 'rgba(53,29,44,.53)'], [.48, 'rgba(56,30,44,.42)'], [1, 'rgba(65,36,49,0)']]),
  ];
  softStamp(c, shadowMasks[0], x - rx * 1.30 + lift * .25, y - ry * 1.75, rx * 3.30, ry * 4.9);
  if (lift > rx * .6) return;
  c.save();
  c.globalAlpha *= Math.max(0, 1 - lift / (rx * .6));
  softStamp(c, shadowMasks[1], x - rx, y - ry, rx * 2, ry * 2);
  c.restore();
}

let furBloomMask;

export function furBloom(c, x, y, rx, ry) {
  const falloff = 14;
  furBloomMask ??= layer(128, 128, 1, ctx => bloom(ctx, 64, 64, 64, 64,
    [[0, '#fff3ce40'], [.57, '#fff3ce40'], [.8, '#fff3ce24'], [1, '#fff3ce00']]));
  softStamp(c, furBloomMask, x - rx - falloff, y - ry - falloff, 2 * (rx + falloff), 2 * (ry + falloff));
}

const GRAIN = {
  bark: [1.4, 17, .14],
  moss: [2.4, 1.8, .15],
  leaf: [.85, 3.8, .12],
  felt: [1.1, 1.3, .11],
  straw: [10, 1.1, .17],
};

const TILE = 96;
const TILE_SCALE = 2;
const GRAIN_DENSITY = 3;
const grainTiles = new Map();

function grainTile(kind) {
  let tile = grainTiles.get(kind);
  if (tile) return tile;
  const [dx, dy, opacity] = GRAIN[kind];
  const rand = materialRandom(7919 + kind.charCodeAt(0));
  tile = layer(TILE, TILE, TILE_SCALE, c => {
    c.lineWidth = .65;
    for (let i = 0, count = TILE * TILE * GRAIN_DENSITY / 35; i < count; i++) {
      const px = TILE * rand(), py = TILE * rand(), k = .25 + rand();
      c.strokeStyle = i % 2 ? `rgba(255,235,174,${opacity * k})` : `rgba(52,36,44,${opacity * k})`;
      c.beginPath();
      for (let ox = px; ox > -dx * 2; ox -= TILE) {
        for (let oy = py; oy > -dy * 2; oy -= TILE) {
          c.moveTo(ox, oy);
          c.quadraticCurveTo(ox + dx * .8, oy + dy * .4, ox + dx * k, oy + dy * k);
        }
      }
      c.stroke();
    }
  });
  tile.addEventListener('contextlost', () => grainTiles.delete(kind));
  grainTiles.set(kind, tile);
  return tile;
}

export function grain(c, x, y, w, h, kind, seed, density = 1) {
  const tile = grainTile(kind);
  const pattern = c.createPattern(tile, 'repeat');
  if (!pattern) return;
  const rand = materialRandom(seed);
  c.save();
  // Phase the tile by seed without changing the material's direction.
  const ox = x + (rand() - .5) * TILE, oy = y + (rand() - .5) * TILE;
  c.globalAlpha *= Math.min(1, density / GRAIN_DENSITY);
  c.fillStyle = pattern;
  if (pattern.setTransform && typeof DOMMatrix !== 'undefined') {
    pattern.setTransform(new DOMMatrix([1 / TILE_SCALE, 0, 0, 1 / TILE_SCALE, ox, oy]));
    c.fillRect(x, y, w, h);
  } else {
    c.translate(ox, oy);
    c.scale(1 / TILE_SCALE, 1 / TILE_SCALE);
    c.fillRect((x - ox) * TILE_SCALE, (y - oy) * TILE_SCALE, w * TILE_SCALE, h * TILE_SCALE);
  }
  c.restore();
}

export function layer(w, h, dpr, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w * dpr);
  canvas.height = Math.ceil(h * dpr);
  const c = canvas.getContext('2d');
  c.scale(canvas.width / w, canvas.height / h);
  draw(c);
  return canvas;
}

// Paint what has been drawn into a layer so far, now: a canvas only rasterises its recorded
// drawing when it is first used as a picture, so a layer built over several steps would
// otherwise pay for all of them in the one step that stamps it.
let settleCv = null;
export function settle(canvas) {
  if (typeof document === 'undefined') return;
  settleCv ||= document.createElement('canvas');
  const c = settleCv.getContext('2d');
  c.clearRect(0, 0, 1, 1);
  c.drawImage(canvas, 0, 0, 1, 1);
}

// A layer drawn at its own pixel size lands on whole device pixels: the copy is
// then a plain blit instead of a filtered resample (several times cheaper).
export function stamp(c, canvas, x, y, w, h) {
  const m = c.getTransform();
  if (!m.b && !m.c && m.a > 0 && m.d > 0 && Math.abs(w * m.a - canvas.width) < 1 && Math.abs(h * m.d - canvas.height) < 1) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(canvas, Math.round(x * m.a + m.e), Math.round(y * m.d + m.f));
    c.setTransform(m);
    return;
  }
  c.drawImage(canvas, x, y, w, h);
}

// Soft, mirror-symmetric masks (glows, shadows) are kept at the device size they are
// drawn at, in sizes about 1.5 % apart, and laid on whole pixels.
const exact = new Map(), maskIds = new WeakMap();
const EXACT_PIXELS = 6e6;
let exactPixels = 0, exactAt = -Infinity, nextMask = 1, exactWarm = false;

// while a level loads, every new size is made at once
export function warmSoftStamps(on) { exactWarm = on; }

export function softStamp(c, mask, x, y, w, h) {
  const m = c.getTransform();
  if (m.b || m.c) { c.drawImage(mask, x, y, w, h); return; }
  const dw = Math.abs(w * m.a), dh = Math.abs(h * m.d);
  const sw = Math.max(1, Math.round(dw * .015)), sh = Math.max(1, Math.round(dh * .015));
  const iw = Math.round(dw / sw) * sw, ih = Math.round(dh / sh) * sh;
  if (iw < 2 || ih < 2 || iw * ih > 1.2e6) { c.drawImage(mask, x, y, w, h); return; }
  let id = maskIds.get(mask);
  if (!id) {
    maskIds.set(mask, id = nextMask++);
    mask.addEventListener?.('contextlost', () => { for (const k of [...exact.keys()]) if (k.startsWith(id + '|')) forget(k); });
  }
  const key = id + '|' + iw + '|' + ih;
  let art = exact.get(key);
  if (art) { exact.delete(key); exact.set(key, art); }
  else {
    // at most one new size every few ms; meanwhile the mask is resampled as before
    const now = performance.now();
    if (!exactWarm && now - exactAt < 4) { c.drawImage(mask, x, y, w, h); return; }
    exactAt = now;
    art = document.createElement('canvas');
    art.width = iw; art.height = ih;
    art.getContext('2d').drawImage(mask, 0, 0, iw, ih);
    art.addEventListener('contextlost', () => { if (exact.get(key) === art) forget(key); });
    exact.set(key, art);
    exactPixels += iw * ih;
    while (exactPixels > EXACT_PIXELS) forget(exact.keys().next().value);
  }
  const cx = (x + w / 2) * m.a + m.e, cy = (y + h / 2) * m.d + m.f;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(art, Math.round(cx - iw / 2), Math.round(cy - ih / 2));
  c.setTransform(m);
}

function forget(key) {
  const art = exact.get(key);
  exactPixels -= art.width * art.height;
  exact.delete(key);
}
