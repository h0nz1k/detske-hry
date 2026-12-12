import { drawHamster, drawHamsterFront, VARIANTS } from './hamster.js';
import { drawIcon } from './icons.js';
import { GREY_VARIANT } from './texts.js';

const variant = VARIANTS.find(coat => coat.id === GREY_VARIANT);

function block(ctx, x, y, w, h, radius, fill, border) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function oval(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function windowView(ctx, w, floor, day) {
  const size = Math.min(w * 0.41, floor * 0.61, 190);
  const x = (w - size) / 2;
  const y = Math.max(10, (floor - size * 0.8) * 0.25);
  block(ctx, x - 5, y - 5, size + 10, size * 0.8 + 10, 14, day ? '#E1B891' : '#8880A3');
  block(ctx, x, y, size, size * 0.8, 10, day ? '#D8F1F1' : '#55527D');
  ctx.save();
  ctx.clip();
  const horizon = y + size * 0.83;
  oval(ctx, x + size * 0.22, horizon, size * 0.57, size * 0.37, day ? '#B4D7B5' : '#696B8D');
  oval(ctx, x + size * 0.84, horizon, size * 0.61, size * 0.27, day ? '#96C1A9' : '#79789A');
  drawIcon(ctx, day ? 'sun' : 'moon', x + size * 0.68, y + size * 0.25, size * 0.30);
  ctx.restore();
  block(ctx, x - 11, y + size * 0.8, size + 22, 7, 3, day ? '#BA8B68' : '#A49BBC');
}

function house(ctx, x, y, s, upgraded) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  oval(ctx, 0, 2, 55, 9, '#A8774B34');
  block(ctx, -47, -58, 94, 58, 9, upgraded ? '#D49C68' : '#E5B28D', '#9E674F');
  block(ctx, -17, -34, 34, 33, [17, 17, 3, 3], '#75505A');
  block(ctx, -55, -65, 110, 14, 7, upgraded ? '#996149' : '#AF7478');
  if (upgraded) {
    block(ctx, -43, -48, 24, 2, 1, '#B77954');
    block(ctx, 22, -18, 19, 2, 1, '#B77954');
  }
  ctx.restore();
}

function wheel(ctx, x, y, s, upgraded, spin) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  oval(ctx, 0, 1, 47, 8, '#A8774B34');
  const rim = upgraded ? '#4C917A' : '#7C77A8';
  block(ctx, -5, -53, 10, 52, 4, rim);
  block(ctx, -33, -8, 66, 8, 4, rim);
  oval(ctx, 0, -51, 45, 45, rim);
  oval(ctx, 0, -51, 38, 38, upgraded ? '#BCE2CC' : '#D9D3EE');
  ctx.translate(0, -51);
  ctx.rotate(spin);
  for (let i = 0; i < 8; i++) {
    block(ctx, -2, -36, 4, 9, 2, rim);
    ctx.rotate(Math.PI / 4);
  }
  oval(ctx, 0, 0, 5, 5, rim);
  ctx.restore();
}

function bottle(ctx, x, y, s, full) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  block(ctx, -19, 13, 38, 6, 3, '#9E8990');
  block(ctx, -4, 43, 9, 16, 3, '#748591');
  block(ctx, -11, 0, 22, 47, 7, '#E8F7FA', '#688396');
  const water = 34 * full;
  block(ctx, -8, 42 - water, 16, water, 3, '#8ECADB');
  block(ctx, -12, -3, 24, 10, 4, '#67849F');
  ctx.restore();
}

function bowl(ctx, x, y, s, upgraded) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  oval(ctx, 0, 3, 28, 8, '#A8774B34');
  block(ctx, -27, -16, 54, 18, [4, 4, 9, 9], upgraded ? '#8397C7' : '#C58563');
  if (upgraded) block(ctx, -25, -5, 50, 3, 1, '#EAE5F5');
  oval(ctx, 0, -15, 27, 8, '#F7DBB2');
  for (let i = 0; i < 3; i++) drawIcon(ctx, 'seed', -12 + i * 12, -15, 12);
  ctx.restore();
}

function litter(ctx, w, h, floor, cleanliness, day) {
  block(ctx, 0, floor, w, h - floor, 0, day ? '#EACEA8' : '#D3BBAA');
  block(ctx, 0, floor, w, 3, 0, day ? '#FAE1BD' : '#E3CABA');
  for (let i = 0; i < 44; i++) {
    const x = (i * 73 + 23) % 457 / 457 * w;
    const y = floor + (0.12 + ((i * 61) % 119) / 146) * (h - floor);
    oval(ctx, x, y, 2 + i % 4, 1.4, i % 3 ? '#F9E4C8' : '#BE946F70');
  }
  const cornerX = w * 0.87;
  oval(ctx, cornerX, h - 15, Math.min(37, w * 0.1), 9, '#B6978B');
  oval(ctx, cornerX, h - 17, Math.min(34, w * 0.09), 7, '#E9DAB9');
  for (let i = 0; i < Math.floor((100 - cleanliness) / 12); i++) {
    oval(ctx, cornerX - 18 + i * 6, h - 18 + i % 2 * 4, 2.4, 1.7, '#8E6951');
  }
}

function playpen(ctx, w, h, base, s) {
  const centerY = base + (h - base) * 0.48;
  const depth = Math.max(12, (h - base) * 0.34);
  oval(ctx, w * 0.5, centerY, w * 0.37, depth, '#BB9570');
  oval(ctx, w * 0.5, centerY - 3, w * 0.37, depth, '#CDE5D2');
  oval(ctx, w * 0.5, centerY - 3, w * 0.31, depth * 0.66, '#DEEEDF');
  block(ctx, w * 0.14, base - 20 * s, w * 0.72, 4 * s, 2, '#A8704E');
  for (let i = 0; i < 9; i++) {
    block(ctx, w * (0.14 + i * 0.09) - 2 * s, base - 27 * s, 4 * s, 27 * s, 2, '#B27B59');
  }
}

function drawSeminko(ctx, r, activity, sad, t) {
  if (activity === 'running' || activity === 'roaming' || activity === 'drinking') {
    ctx.scale(activity === 'drinking' || (activity === 'roaming' && Math.cos(t * 2.4) < 0) ? -1 : 1, 1);
    drawHamster(ctx, variant, r * 0.68, { pose: activity === 'drinking' ? 'sniff' : 'run', k: t * 3, t, arcs: true });
  } else {
    const look = activity === 'awake' && !sad && t % 17 > 14;
    const pose = {
      sleeping: 'sleep', eating: 'nibble', tidying: 'wash', trick: 'stand',
    }[activity] ?? (look ? 'stand' : 'sit');
    const cheeks = pose === 'nibble' ? 0.70 + (1 + Math.sin(t * 3)) * 0.12 : 0;
    const eyes = pose === 'sleep' ? 'closed' : activity === 'petting' ? 'happy'
      : (sad || activity === 'drowsy') && t % 3 < 1.9 ? 'closed' : undefined;
    drawHamsterFront(ctx, variant, r, t, { pose, cheeks, eyes, seed: pose === 'nibble', shadow: true, arcs: true });
  }
}

// Keep the moonlight local to Semínko, including the fine hairs and
// whiskers. Shared sprites and the room behind them retain their colours.
let eveningLayer;

export function paintCare(canvas, hit, state, view, equipment, t) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;
  const dpr = window.devicePixelRatio || 1;
  const pw = Math.round(w * dpr);
  const ph = Math.round(h * dpr);
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx || ctx.isContextLost?.()) return;
  ctx.setTransform(pw / w, 0, 0, ph / h, 0, 0);
  const { activity, phase, sad } = view;
  const floor = Math.round(h * 0.72);
  const s = Math.min(w / 360, h / 185, 1.55);
  const wall = ctx.createLinearGradient(0, 0, 0, floor);
  wall.addColorStop(0, phase.day ? '#F8E7D7' : '#A5A6CD');
  wall.addColorStop(1, phase.day ? '#F3D0B8' : '#C8B3CB');
  block(ctx, 0, 0, w, h, 0, wall);
  windowView(ctx, w, floor, phase.day);
  litter(ctx, w, h, floor, state.needs.cleanliness, phase.day);
  const base = floor + Math.min(10, h * 0.04);
  house(ctx, w * 0.19, base, s, equipment.includes('woodHouse'));
  wheel(ctx, w * 0.82, base, s, equipment.includes('mintWheel'), activity === 'running' ? t * 5 : 0);
  bottle(ctx, w * 0.075, base - 127 * s, s, state.needs.thirst / 100);
  bowl(ctx, w * 0.22, h - 18, s, equipment.includes('paintedBowl'));
  if (activity === 'roaming') playpen(ctx, w, h, base, s);
  if (!phase.day) {
    // The same moonlight over the floor and the things on it; the wall and
    // window are already painted in evening colours, so it fades out upwards.
    const dusk = ctx.createLinearGradient(0, floor * 0.35, 0, floor + 4);
    dusk.addColorStop(0, 'rgba(156,150,236,0)');
    dusk.addColorStop(1, 'rgba(156,150,236,0.5)');
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    block(ctx, 0, 0, w, floor + 4, 0, dusk);
    ctx.fillStyle = 'rgba(156,150,236,0.5)';
    ctx.fillRect(0, floor + 4, w, h - floor - 4);
    ctx.restore();
  }

  const r = Math.min(w * 0.167, h * 0.28, 94);
  let x = w * 0.50;
  if (activity === 'running') x = w * 0.82;
  else if (activity === 'roaming') x += Math.sin(t * 2.4) * w * 0.22;
  else if (activity === 'drinking') x = w * 0.075 + r * 0.70;
  let y = base + Math.min(h * 0.10, 37) - r * 0.86;
  if (activity === 'running') y = base - 40 * s;
  if (activity === 'drinking') y = base - 65 * s;
  if (activity === 'trick') y -= Math.abs(Math.sin(t * 4)) * r * 0.27;
  hit.style.left = `${x}px`;
  hit.style.top = `${y}px`;
  hit.style.width = `${r * 2.12}px`;
  hit.style.height = `${r * 1.88}px`;

  if (!phase.day && !eveningLayer) eveningLayer = document.createElement('canvas');
  const g = phase.day ? null : eveningLayer.getContext('2d');
  if (!g || g.isContextLost?.()) {
    ctx.save();
    ctx.translate(x, y);
    drawSeminko(ctx, r, activity, sad, t);
    ctx.restore();
    return;
  }

  // Align the temporary layer with device pixels to avoid resampling
  // the fur twice. Leave space above the ears when standing upright.
  const size = Math.ceil(3.4 * r * dpr) + 2;
  if (eveningLayer.width !== size || eveningLayer.height !== size) {
    eveningLayer.width = size;
    eveningLayer.height = size;
  }
  const px = x * pw / w, py = y * ph / h;
  const left = Math.floor(px - size / 2), top = Math.floor(py - size / 2);
  g.clearRect(0, 0, size, size);
  g.save();
  g.setTransform(pw / w, 0, 0, ph / h, px - left, py - top);
  drawSeminko(g, r, activity, sad, t);
  g.restore();

  g.save();
  g.globalCompositeOperation = 'source-atop';
  const light = g.createLinearGradient(0.6 * size, 0.2 * size, 0.4 * size, 0.8 * size);
  light.addColorStop(0, 'rgba(22,20,196,0.2)');
  light.addColorStop(1, 'rgba(9,8,143,0.27)');
  g.fillStyle = light;
  g.fillRect(0, 0, size, size);
  g.restore();

  ctx.save();
  ctx.resetTransform();
  ctx.drawImage(eveningLayer, left, top);
  ctx.restore();
}
