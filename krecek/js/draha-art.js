import { drawHamster, drawHamsterFront, VARIANTS } from './hamster.js';
import { COLS, ROWS, FLOOR, BEDDING, rightRow, sampleRun, tileId } from './draha-physics.js';

export const BOARD_HEIGHT = ROWS + 0.53;
const wood = '#a86e40';
const darkWood = '#6e4632';
const honey = '#efc687';
const cageTextures = new WeakMap();
const HAMSTER_RADIUS = 0.32;
const HOUSE_EXIT_OFFSET = 1.06;
const tubeEnds = [0.1, 0.9];
const tubeOpening = { y: -0.21, rx: 0.068, ry: 0.218 };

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
  line(ctx, [[0.92, -0.2], [0.86, -0.15]], '#fff1c8', 0.032);
  ctx.restore();
  plank(ctx, 0, 0, 1, 0);
}

function progress(effect, tick) {
  return effect ? Math.max(0, Math.min(1, (tick - effect.start) / effect.duration)) : 0;
}

function ladder(ctx, dy) {
  const top = Math.min(0, dy);
  const bottom = Math.max(0, dy);
  plank(ctx, dy < 0 ? 0 : 0.35, bottom, dy < 0 ? 0.65 : 1, bottom);
  plank(ctx, dy < 0 ? 0.35 : 0, top, dy < 0 ? 1 : 0.65, top);
  for (let y = top + 0.09; y < bottom; y += 0.21) plank(ctx, 0.30, y, 0.70, y, 0.074);
  for (const x of [0.29, 0.71]) {
    round(ctx, x - 0.05, top - 0.13, 0.10, bottom - top + 0.28, 0.035,
      shade(ctx, top, bottom - top + 0.28, '#e8b978', '#b37a48'), wood);
  }
}

function gear(ctx, x, y, radius, angle) {
  oval(ctx, x, y, radius, radius, '#8a6552');
  for (let i = 0; i < 8; i++) {
    const theta = angle + i * Math.PI / 4;
    line(ctx, [[x + Math.cos(theta) * radius * 0.85, y + Math.sin(theta) * radius * 0.85],
      [x + Math.cos(theta) * radius * 1.15, y + Math.sin(theta) * radius * 1.15]], '#785445', radius * 0.39);
  }
  oval(ctx, x, y, radius * 0.36, radius * 0.36, '#f1cc8b');
}

function wheel(ctx, turn, leftGear) {
  plank(ctx, 0, 0, 1, 0);
  oval(ctx, 0.50, -0.36, 0.41, 0.37, '#a76f51');
  oval(ctx, 0.50, -0.36, 0.353, 0.315, shade(ctx, -0.69, 0.65, '#ffe8b7', '#d2a16f'));
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6 + turn;
    line(ctx, [[0.50 + Math.cos(a) * 0.313, -0.36 + Math.sin(a) * 0.28],
      [0.50 + Math.cos(a) * 0.365, -0.36 + Math.sin(a) * 0.327]], '#906248', 0.027);
  }
  gear(ctx, leftGear ? 0.12 : 0.88, -0.14, 0.10, -turn * 2);
}

function elevator(ctx, dy, f, connected) {
  const top = Math.min(0, dy);
  const bottom = Math.max(0, dy);
  const height = bottom + (top - bottom) * f;
  for (const x of [0.24, 0.76]) {
    line(ctx, [[x, bottom + 0.12], [x, top - 0.35]], '#ad7951', 0.055);
  }
  plank(ctx, dy < 0 ? 0.5 : 0.02, top, dy < 0 ? 0.98 : 0.5, top, 0.12);
  plank(ctx, dy < 0 ? 0 : 0.5, bottom, dy < 0 ? 0.5 : 1, bottom, 0.12);
  for (const x of [0.31, 0.69]) {
    line(ctx, [[x, height], [x, height - 0.28], [0.50, height - 0.45]], '#81604e', 0.027);
  }
  line(ctx, [[0.5, height - 0.45], [0.5, top - 0.42]], '#81604e', 0.034);
  if (connected) {
    const from = dy < 0 ? -0.12 : 1.12;
    line(ctx, [[from, bottom - 0.14], [0.50, bottom - 0.14], [0.50, top - 0.42]], '#9a7152', 0.035);
  }
  gear(ctx, 0.5, top - 0.30, 0.14, f * 13);
  plank(ctx, 0.22, height, 0.78, height, 0.17);
}

function tunnelShape(ctx, bend, pipe) {
  const base = bend ? -0.18 : -0.035;
  ctx.beginPath();
  ctx.moveTo(0.06, 0.07);
  ctx.lineTo(0.06, -0.46);
  ctx.quadraticCurveTo(0.50, -0.76 + base, 0.94, -0.46);
  ctx.lineTo(0.94, 0.07);
  ctx.quadraticCurveTo(0.50, 0.04 + base, 0.06, 0.07);
  ctx.fillStyle = shade(ctx, -0.65, 0.73, pipe ? '#daaea1' : '#f5cb91', pipe ? '#a86d65' : '#b78551');
  ctx.fill();
  ctx.strokeStyle = pipe ? '#a47263' : '#b18459';
  ctx.lineWidth = 0.026;
  ctx.stroke();
}

function tube(ctx, bend = false, pipe = false) {
  tunnelShape(ctx, bend, pipe);
  for (const x of tubeEnds) {
    oval(ctx, x, tubeOpening.y, 0.105, 0.28, pipe ? '#9a625b' : '#92643e');
    oval(ctx, x, tubeOpening.y, tubeOpening.rx, tubeOpening.ry, pipe ? '#684d46' : '#694b38');
  }
  if (pipe) {
    for (const x of [0.27, 0.73]) round(ctx, x - 0.044, -0.49, 0.088, 0.54, 0.04, '#bd8074');
  } else {
    line(ctx, [[0.27, -0.43], [0.50, bend ? -0.56 : -0.45], [0.73, -0.43]], '#ffe4ba', 0.024);
  }
}

function drawPart(ctx, tile, options = {}) {
  const dy = rightRow(tile) - tile.y;
  const f = progress(options.effect, options.tick);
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
    case 'ladder':
      ladder(ctx, dy);
      break;
    case 'tunnel':
    case 'bend':
    case 'pipe':
      tube(ctx, tile.type === 'bend', tile.type === 'pipe');
      break;
    case 'bridge': {
      const sag = 0.12 + Math.sin(f * Math.PI) * 0.16;
      const points = Array.from({ length: 9 }, (_, i) => [i / 8, Math.sin(Math.PI * i / 8) * sag]);
      line(ctx, points, '#987352', 0.06);
      for (const [x, y] of points.slice(1, -1)) plank(ctx, x - 0.055, y - 0.035, x + 0.055, y - 0.035, 0.10);
      for (const x of [0.04, 0.96]) round(ctx, x - 0.035, -0.23, 0.07, 0.34, 0.022, '#be8851');
      break;
    }
    case 'seesaw': {
      const high = Math.min(0, dy);
      const center = high + f * 0.50;
      const low = Math.max(0, dy);
      line(ctx, [[0.30, low + 0.14], [0.50, center + 0.08], [0.70, low + 0.14]], '#92715a', 0.10);
      if (f < 1) {
        ctx.setLineDash([0.06, 0.06]);
        line(ctx, [[0, 0.035], [1, dy + 0.035]], '#b78c60', 0.04);
        ctx.setLineDash([]);
      }
      plank(ctx, 0, dy < 0 ? high + f : high, 1, dy > 0 ? high + f : high);
      oval(ctx, 0.5, center + 0.08, 0.06, 0.06, '#725443');
      break;
    }
    case 'wheel':
      wheel(ctx, (f * 8 - progress(options.effect?.release, options.tick) * 4) * Math.PI, options.leftGear);
      break;
    case 'lift':
      elevator(ctx, dy, f, options.connected);
      break;
    case 'slide': {
      const points = [[0, 0], [0.27, dy * 0.17], [0.5, dy * 0.5], [0.73, dy * 0.83], [1, dy]];
      line(ctx, points, '#a55e55', 0.19);
      line(ctx, points.map(([x, y]) => [x, y - 0.037]), '#e4a494', 0.10);
      break;
    }
    case 'spring': {
      const compress = Math.sin(f * Math.PI) * 0.12;
      const coil = Array.from({ length: 8 }, (_, i) => [0.50 + (i % 2 ? 0.18 : -0.18), 0.30 - i * (0.037 - compress / 8)]);
      line(ctx, coil, '#7b7662', 0.057);
      plank(ctx, 0.22, 0.32, 0.78, 0.32, 0.08);
      round(ctx, 0, -0.06 + compress, 1, 0.13, 0.05, '#aabd8b', '#758457');
      line(ctx, [[0.19, -0.025 + compress], [0.81, -0.025 + compress]], '#dee5ac', 0.027);
      break;
    }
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
  const dy = rightRow(tile);
  const top = FLOOR + Math.min(0, dy) - (dy && type !== 'lift' && type !== 'ladder' ? 0.2 : 0.79);
  const bottom = FLOOR + Math.max(0, dy) + (type === 'spring' ? 0.42 : 0.2);
  ctx.setTransform(type === 'steep' ? 30 : 48, 0, 0, 48 / (bottom - top), type === 'steep' ? 17 : 8, 8);
  ctx.translate(0, -top);
  drawPart(ctx, tile, { tick: 1, effect: type === 'seesaw' ? { start: 0, duration: 1 } : null });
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

function paintCage(canvas, ctx) {
  let texture = cageTextures.get(canvas);
  if (!texture || texture.width !== canvas.width || texture.height !== canvas.height) {
    texture = document.createElement('canvas');
    texture.width = canvas.width;
    texture.height = canvas.height;
    const backdrop = texture.getContext('2d');
    backdrop.scale(texture.width / COLS, texture.width / COLS);
    cage(backdrop);
    cageTextures.set(canvas, texture);
  }
  ctx.drawImage(texture, 0, 0, COLS, texture.height * COLS / texture.width);
}

function clipToTubeOpenings(ctx, tiles, row) {
  ctx.beginPath();
  ctx.rect(0, 0, COLS, BOARD_HEIGHT);
  for (const tile of tiles) {
    if (tile.y !== row || !['tunnel', 'bend', 'pipe'].includes(tile.type)) continue;
    // The hamster can be seen outside the tube and through its two openings.
    ctx.rect(tile.x, 0, 1, BOARD_HEIGHT);
    const y = tile.y + FLOOR + tubeOpening.y;
    for (const end of tubeEnds) {
      const x = tile.x + end;
      ctx.moveTo(x + tubeOpening.rx, y);
      ctx.ellipse(x, y, tubeOpening.rx, tubeOpening.ry, 0, 0, Math.PI * 2);
    }
  }
  ctx.clip('evenodd');
}

export function paintBoard(canvas, tiles, options = {}) {
  // Use the canvas layout size before the portrait board is rotated.
  const style = getComputedStyle(canvas);
  const rect = { width: parseFloat(style.width) || 0, height: parseFloat(style.height) || 0 };
  const ctx = canvasContext(canvas, rect, COLS);
  if (!ctx) return;
  const { run, tick = 0, selected, mini = false } = options;
  paintCage(canvas, ctx);
  if (selected) {
    const y = Math.min(selected.y, rightRow(selected));
    round(ctx, selected.x + 0.025, y + 0.025, 0.95, Math.abs(rightRow(selected) - selected.y) + 0.95,
      0.08, 'rgba(243,192,87,.34)', '#a95b2f');
  }
  for (const tile of tiles) {
    const liftDirection = tile.flip ? -1 : 1;
    const connected = tile.type === 'lift' && tiles.some(other => other.type === 'wheel'
      && other.x === tile.x - liftDirection && other.y === Math.max(tile.y, rightRow(tile)));
    const leftGear = tile.type === 'wheel' && tiles.some(other => other.type === 'lift' && other.flip
      && other.x === tile.x - 1 && rightRow(other) === tile.y);
    drawPart(ctx, tile, { claimed: run?.events.some(event => event.type === 'seed' && tick >= event.tick),
      effect: run?.effects[tileId(tile)], tick, connected, leftGear });
    if (tile.fixed) {
      const top = Math.min(tile.y, rightRow(tile));
      round(ctx, tile.x + 0.045, top + 0.06, 0.20, 0.13, 0.035, '#a26545');
      ctx.beginPath();
      ctx.arc(tile.x + 0.145, top + 0.07, 0.054, Math.PI, 0);
      ctx.strokeStyle = '#a26545';
      ctx.lineWidth = 0.028;
      ctx.stroke();
    }
  }
  const start = tiles.find(tile => tile.type === 'start');
  if (mini || !start) return;
  const frame = run ? sampleRun(run, tick) : { x: start.x + 0.5, y: start.y + FLOOR, pose: 'idle', tilt: 0 };
  const dir = run?.dir || (start.flip ? -1 : 1);
  // A house facing out of the cage still has a visible hamster on its inner side.
  const exitDir = start.x + dir < 0 || start.x + dir >= COLS ? -dir : dir;
  const frontOfDoor = start.x + 0.5 + exitDir * HOUSE_EXIT_OFFSET;
  const x = exitDir > 0 ? Math.max(frontOfDoor, frame.x) : Math.min(frontOfDoor, frame.x);
  const { y, tilt, phase } = frame;
  const pose = frame.pose === 'walk' && x !== frame.x ? 'idle' : frame.pose;
  const cellSize = rect.width / COLS;
  const radius = cellSize * HAMSTER_RADIUS;
  const t = tick / 60;
  if (run?.marker && tick >= run.ticks - 46) {
    const marker = run.marker;
    ctx.setLineDash([0.085, 0.07]);
    round(ctx, marker.x - 0.31, marker.y - 0.44, 0.62, 0.49, 0.12, 'rgba(249,194,84,.18)', '#a95b2f');
    ctx.setLineDash([]);
  }
  ctx.save();
  if (pose === 'tunnel') clipToTubeOpenings(ctx, tiles, Math.floor(y));
  oval(ctx, x, y + 0.013, HAMSTER_RADIUS * 0.66, HAMSTER_RADIUS * 0.12, 'rgba(102,63,38,.22)');
  ctx.translate(x, y);
  // The hamster API measures strokes in CSS pixels. Both views use the same
  // radius and transform, then place the feet at the course surface.
  ctx.scale(1 / cellSize, 1 / cellSize);
  if (['nibble', 'stand', 'shake', 'ride', 'sit'].includes(pose)) {
    if (pose === 'shake') ctx.rotate(Math.sin(phase * 33) * (1 - phase) * 0.16);
    ctx.translate(0, -radius * 0.92);
    const frontPose = { shake: 'wash', ride: 'sit' }[pose] || pose;
    drawHamsterFront(ctx, VARIANTS[0], radius, t, { pose: frontPose, k: pose === 'nibble' ? t * 1.65 : phase,
      seed: pose === 'nibble', shadow: false });
    if (pose === 'nibble' && phase > 0.18) {
      ctx.scale(cellSize, cellSize);
      for (let i = 0; i < 4; i++) {
        const f = (phase * 3 + i / 4) % 1;
        if (f < 0.55) oval(ctx, (i - 1.6) * (0.025 + f * 0.24), 0.11 + f * 0.35, 0.015, 0.009, '#b67840');
      }
    }
  } else {
    ctx.scale(dir, 1);
    ctx.rotate(pose === 'climb' ? -Math.PI * 0.48 : tilt || (pose === 'fall' ? phase * 0.55 : 0));
    if (pose === 'tunnel') ctx.globalAlpha = 1 - 0.56 * Math.sin(phase * Math.PI);
    ctx.translate(0, -radius * 0.68);
    drawHamster(ctx, VARIANTS[0], radius, { t, k: t * (pose === 'run' ? 3.6 : 2.45),
      pose: pose === 'slide' ? 'idle' : ['sniff', 'run', 'idle'].includes(pose) ? pose : 'walk' });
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
