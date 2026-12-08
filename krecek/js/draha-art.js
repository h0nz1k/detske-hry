import { drawHamster, drawHamsterFront, VARIANTS } from './hamster.js';
import { COLS, ROWS, FLOOR, BEDDING, rightRow, sampleRun, tileId } from './draha-physics.js';

export const BOARD_HEIGHT = ROWS + 0.53;
const wood = '#a86e40';
const darkWood = '#6e4632';
const honey = '#efc687';

function round(ctx, x, y, w, h, radius, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 0.024;
    ctx.stroke();
  }
}

function line(ctx, points, color, width) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.stroke();
}

function oval(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function shade(ctx, y, height, top, bottom) {
  const gradient = ctx.createLinearGradient(0, y, 0, y + height);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  return gradient;
}

function plank(ctx, x1, y1, x2, y2, thickness = 0.15) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(Math.atan2(y2 - y1, x2 - x1));
  round(ctx, 0, 0, length, thickness, 0.035, shade(ctx, 0, thickness, honey, '#c58a53'), wood);
  line(ctx, [[0.08, 0.042], [length * 0.55, 0.051], [length - 0.06, 0.041]], '#ffe4ae', 0.018);
  for (const x of [0.09, length - 0.09]) oval(ctx, x, thickness * 0.65, 0.022, 0.019, wood);
  ctx.restore();
}

function seed(ctx, x, y, size, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size, size);
  ctx.beginPath();
  ctx.moveTo(0, -0.5);
  ctx.bezierCurveTo(0.58, -0.12, 0.37, 0.52, 0, 0.5);
  ctx.bezierCurveTo(-0.37, 0.52, -0.58, -0.12, 0, -0.5);
  ctx.fillStyle = shade(ctx, -0.5, 1, '#795b49', '#382a26');
  ctx.fill();
  line(ctx, [[-0.09, -0.27], [-0.16, 0], [-0.09, 0.31]], '#f7dfb3', 0.045);
  line(ctx, [[0.06, -0.31], [0.15, -0.03], [0.07, 0.34]], '#f7dfb3', 0.055);
  ctx.restore();
}

function house(ctx, flip) {
  round(ctx, 0.12, -0.50, 0.76, 0.50, 0.06, shade(ctx, -0.5, 0.5, '#f4cc91', '#cc8f5b'), wood);
  for (const y of [-0.35, -0.17]) line(ctx, [[0.14, y], [0.86, y]], '#ad7447', 0.015);
  round(ctx, 0.31, -0.39, 0.38, 0.39, 0.17, '#704631', '#a16c47');
  line(ctx, [[0.06, -0.47], [0.50, -0.72], [0.94, -0.47]], '#b45152', 0.12);
  line(ctx, [[0.08, -0.51], [0.50, -0.75], [0.91, -0.51]], '#df8580', 0.045);
  ctx.save();
  if (flip) { ctx.translate(1, 0); ctx.scale(-1, 1); }
  line(ctx, [[0.76, -0.2], [0.92, -0.2], [0.86, -0.25]], '#fff1c8', 0.032);
  ctx.restore();
  plank(ctx, 0, 0, 1, 0);
}

function drawPart(ctx, tile, options = {}) {
  const dy = rightRow(tile) - tile.y;
  ctx.save();
  ctx.translate(tile.x, tile.y + FLOOR);
  switch (tile.type) {
    case 'plank':
      plank(ctx, 0, 0, 1, 0);
      break;
    case 'ramp':
    case 'steep': {
      plank(ctx, 0, 0, 1, dy);
      const n = tile.type === 'steep' ? 8 : 4;
      for (let i = 1; i < n; i++) {
        const f = i / n;
        line(ctx, [[f - 0.035, f * dy], [f + 0.035, f * dy]], '#98613d', 0.026);
      }
      break;
    }
    case 'stairs': {
      const corners = [[0, 0]];
      for (let i = 1; i <= 4; i++) corners.push([i / 4, (i - 1) * dy / 4], [i / 4, i * dy / 4]);
      line(ctx, corners, wood, 0.16);
      line(ctx, corners, honey, 0.09);
      break;
    }
    case 'block':
      round(ctx, 0.10, -0.62, 0.8, 0.72, 0.10, shade(ctx, -0.62, 0.72, '#c98e65', '#a66447'), darkWood);
      round(ctx, 0.19, -0.53, 0.62, 0.54, 0.05, '#e1ae80', '#a46947');
      line(ctx, [[0.23, -0.48], [0.75, -0.04]], '#ac7151', 0.10);
      line(ctx, [[0.75, -0.48], [0.23, -0.04]], '#b47b55', 0.09);
      break;
    case 'gap':
      ctx.setLineDash([0.09, 0.095]);
      line(ctx, [[0.15, 0.025], [0.85, 0.025]], '#aa8264', 0.045);
      ctx.setLineDash([]);
      line(ctx, [[0.16, -0.1], [0.16, 0.12]], '#aa8264', 0.036);
      line(ctx, [[0.84, -0.1], [0.84, 0.12]], '#aa8264', 0.036);
      break;
    case 'start':
      house(ctx, tile.flip);
      break;
    case 'goal':
      plank(ctx, 0, 0, 1, 0);
      if (!options.claimed) {
        oval(ctx, 0.5, -0.33, 0.34, 0.32, 'rgba(255,215,101,.44)');
        seed(ctx, 0.49, -0.33, 0.49, 0.29);
      }
      break;
  }
  ctx.restore();
}

function canvasContext(canvas, rect, units) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(rect.width * dpr);
  const h = Math.round(rect.height * dpr);
  if (!w || !h) return null;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(w / units, 0, 0, w / units, 0, 0);
  ctx.clearRect(0, 0, units, h * units / w);
  return ctx;
}

export function paintIcon(canvas, type) {
  const ctx = canvas.getContext('2d');
  const tile = { type, x: 0, y: 0 };
  const extent = Math.max(1, Math.abs(rightRow(tile)) + 0.29);
  ctx.setTransform(48, 0, 0, 48, 8, 8);
  ctx.scale(1, 1 / extent);
  ctx.translate(0, Math.max(0, -rightRow(tile) - 0.54));
  drawPart(ctx, tile);
}

function cage(ctx) {
  ctx.fillStyle = shade(ctx, 0, BOARD_HEIGHT, '#f8ead2', '#f0d7b4');
  ctx.fillRect(0, 0, COLS, BOARD_HEIGHT);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if ((x + y) % 2 === 0) {
        ctx.fillStyle = 'rgba(255,252,239,.34)';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  for (let x = 1; x < COLS; x++) line(ctx, [[x, 0], [x, ROWS]], '#d9bc99', 0.017);
  for (let y = 1; y <= ROWS; y++) line(ctx, [[0, y], [COLS, y]], '#d9bc99', 0.017);
  ctx.fillStyle = shade(ctx, ROWS, 0.53, '#e6bf90', '#d2a475');
  ctx.fillRect(0, ROWS, COLS, 0.53);
  for (let i = 0; i < 181; i++) {
    const x = ((i * 1.618034) % 1) * COLS;
    const y = ROWS + ((i * 0.389345) % 1) * 0.56;
    line(ctx, [[x, y], [x + 0.09 + i % 4 * 0.023, y + (i % 5 - 2) * 0.022]],
      ['#f3d9ae', '#eac89c', '#ce9e71', '#f9e3be'][i % 4], 0.05);
  }
  ctx.fillStyle = '#b88455';
  ctx.fillRect(0, BOARD_HEIGHT - 0.06, COLS, 0.065);
}

export function paintBoard(canvas, tiles, options = {}) {
  const rect = canvas.getBoundingClientRect();
  const ctx = canvasContext(canvas, rect, COLS);
  if (!ctx) return;
  const { run, tick = 0, selected, mini = false } = options;
  cage(ctx);
  if (selected) {
    const y = Math.min(selected.y, rightRow(selected));
    round(ctx, selected.x + 0.025, y + 0.025, 0.95, Math.abs(rightRow(selected) - selected.y) + 0.95,
      0.08, 'rgba(243,192,87,.34)', '#a95b2f');
  }
  for (const tile of tiles) {
    drawPart(ctx, tile, { claimed: run?.events.some(event => event.type === 'seed' && tick >= event.tick),
      effect: run?.effects[tileId(tile)], tick });
  }
  const start = tiles.find(tile => tile.type === 'start');
  if (mini || !start) return;
  const frame = run ? sampleRun(run, tick) : { x: start.x + 0.49, y: start.y + FLOOR, pose: 'idle', tilt: 0 };
  const dir = run?.dir || (start.flip ? -1 : 1);
  const t = tick / 60;
  const r = 0.32;
  const { x, y, pose, tilt, phase } = frame;
  if (run?.marker && tick >= run.ticks - 46) {
    const marker = run.marker;
    ctx.setLineDash([0.085, 0.07]);
    round(ctx, marker.x - 0.31, marker.y - 0.44, 0.62, 0.49, 0.12, 'rgba(249,194,84,.18)', '#a95b2f');
    ctx.setLineDash([]);
  }
  oval(ctx, x, y + 0.013, r * 0.66, r * 0.12, 'rgba(102,63,38,.22)');
  ctx.save();
  ctx.translate(x, y);
  if (pose === 'nibble' || pose === 'stand' || pose === 'shake') {
    if (pose === 'shake') ctx.rotate(Math.sin(phase * 33) * (1 - phase) * 0.16);
    ctx.translate(0, -r * 0.92);
    drawHamsterFront(ctx, VARIANTS[0], r, t, { pose: pose === 'shake' ? 'wash' : pose, k: pose === 'nibble' ? t * 1.65 : phase,
      seed: pose === 'nibble', shadow: false });
    if (pose === 'nibble' && phase > 0.18) {
      for (let i = 0; i < 4; i++) {
        const f = (phase * 3 + i / 4) % 1;
        if (f < 0.55) oval(ctx, (i - 1.6) * (0.025 + f * 0.24), 0.11 + f * 0.35, 0.015, 0.009, '#b67840');
      }
    }
  } else {
    ctx.scale(dir, 1);
    ctx.rotate(tilt || (pose === 'fall' ? phase * 0.55 : 0));
    ctx.translate(0, -r * 0.68);
    drawHamster(ctx, VARIANTS[0], r, { t, k: t * (pose === 'run' ? 3.6 : 2.45),
      pose: ['sniff', 'run', 'idle'].includes(pose) ? pose : 'walk' });
  }
  ctx.restore();
  if (run?.outcome === 'fell' && pose === 'shake') {
    for (let i = 0; i < 6; i++) {
      const d = phase * (i % 2 ? 1 : -1);
      oval(ctx, x + d * (0.22 + 0.06 * i), BEDDING - Math.sin(phase * Math.PI) * (0.13 + i * 0.045),
        0.035, 0.019, i % 2 ? '#f8e1ae' : '#c69062');
    }
  }
}
