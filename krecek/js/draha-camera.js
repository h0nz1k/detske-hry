import { boardHeight } from './draha-art.js';
import { rightRow, SMALL_FIELD } from './draha-physics.js';

const CELL = 64;
const BUILD_CELL = 40;
const GESTURE_SLOP = 10;
// while it runs the hamster keeps to 40 % of the view, the rest is the way ahead
const LOOK_AHEAD = 0.1;
// the overview map in CSS px (see .draha-map); the course keeps its shape inside
const MAP = { width: 100, height: 64 };
// air between the course and the frame of the view, so the house and the seed
// in the outer columns never stick to the edge
const PAD = 8;
const clamp = (n, low, high) => Math.max(low, Math.min(n, high));
const mix = (from, to, amount) => from + (to - from) * amount;

export function createCamera(viewport, stage, controls, { canPan, onGesture, onZoomTap }) {
  stage.style.setProperty('--stage-cell', `${CELL}px`);
  const overview = controls.querySelector('[data-action="overview"]');
  const closer = controls.querySelector('[data-action="zoom-in"]');
  const farther = controls.querySelector('[data-action="zoom-out"]');
  const followButton = controls.querySelector('[data-action="follow"]');
  const map = controls.querySelector('.draha-map');
  const mapArt = map.querySelector('canvas');
  const outline = map.querySelector('span');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointers = new Map();
  let field = null;
  let enabled = false;
  let width = 0;
  let height = 0;
  let fit = 0;
  let max = 0;
  let view = { x: 0, y: 0, cell: CELL };
  let paintFrame = 0;
  let animation = 0;
  let following = false;
  let lastHamster = null;
  let lead = 0;
  let gesture = false;
  let suppressClick = false;

  function limit(x, y, cell) {
    const axis = (position, window, span) => span <= window - PAD * 2 ? (window - span) / 2
      : clamp(position, window - span - PAD, PAD);
    return { x: axis(x, width, field.cols * cell), y: axis(y, height, boardHeight(field) * cell), cell };
  }

  function paint() {
    paintFrame = 0;
    if (!enabled) return;
    const { x, y, cell } = view;
    stage.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${cell / CELL})`;
    const whole = cell <= fit + 0.05;
    closer.disabled = cell >= max - 0.05;
    farther.disabled = overview.disabled = whole;
    // a button that is off says why
    closer.title = closer.disabled ? 'Blíž už to nejde' : 'Přiblížit';
    farther.title = whole ? 'Celá dráha se vejde do okna' : 'Oddálit';
    overview.title = whole ? 'Celá dráha se vejde do okna' : 'Ukaž celou dráhu';
    map.hidden = whole;
    if (whole) return;
    const frame = (offset, size, span) => {
      const start = clamp(-offset / span, 0, 1);
      const end = clamp((size - offset) / span, 0, 1);
      return [start, end - start];
    };
    const [left, across] = frame(x, width, field.cols * cell);
    const [top, down] = frame(y, height, boardHeight(field) * cell);
    const area = mapArea(field);
    Object.assign(outline.style, {
      left: `${area.x + left * area.width}px`, top: `${area.y + top * area.height}px`,
      width: `${across * area.width}px`, height: `${down * area.height}px`,
    });
  }

  // where the course lies on the map: whole, centred, one scale both ways
  function mapArea(course) {
    const unit = Math.min(MAP.width / course.cols, MAP.height / boardHeight(course));
    const across = course.cols * unit;
    const down = boardHeight(course) * unit;
    return { x: (MAP.width - across) / 2, y: (MAP.height - down) / 2, width: across, height: down, unit };
  }

  function setView(next) {
    view = next;
    if (!paintFrame) paintFrame = requestAnimationFrame(paint);
  }

  function animateTo(next) {
    cancelAnimationFrame(animation);
    if (reducedMotion.matches) { setView(next); return; }
    const from = view;
    const start = performance.now();
    function frame(now) {
      const fraction = Math.min(1, (now - start) / 200);
      const t = 1 - (1 - fraction) ** 3;
      setView(limit(mix(from.x, next.x, t), mix(from.y, next.y, t), mix(from.cell, next.cell, t)));
      if (fraction < 1) animation = requestAnimationFrame(frame);
    }
    animation = requestAnimationFrame(frame);
  }

  function centered(x, y, cell = view.cell) {
    return limit(width / 2 - x * cell, height / 2 - y * cell, cell);
  }

  function setField(course, reset = false) {
    field = course;
    const wasEnabled = enabled;
    enabled = course.cols > SMALL_FIELD.cols || course.rows > SMALL_FIELD.rows
      || viewport.clientWidth / course.cols < 44;
    controls.hidden = !enabled;
    viewport.parentElement.classList.toggle('draha-camera-on', enabled);
    if (!enabled) {
      cancelAnimationFrame(animation);
      stage.style.removeProperty('transform');
      pointers.clear();
      gesture = suppressClick = false;
      return;
    }
    reset ||= !wasEnabled;
    const nextWidth = viewport.clientWidth;
    const nextHeight = viewport.clientHeight;
    if (!nextWidth || !nextHeight || (!reset && nextWidth === width && nextHeight === height)) return;
    cancelAnimationFrame(animation);
    const before = { x: (width / 2 - view.x) / view.cell, y: (height / 2 - view.y) / view.cell };
    const fitted = view.cell <= fit + 0.05;
    width = nextWidth;
    height = nextHeight;
    fit = Math.min((width - PAD * 2) / course.cols, (height - PAD * 2) / boardHeight(course));
    max = Math.max(CELL, fit * 1.65);
    const start = course.tiles.find(tile => tile.type === 'start');
    setView(reset
      ? centered((start?.x ?? 0) + 0.5, (start?.y ?? 0) + 0.5, max)
      : centered(before.x, before.y, fitted ? fit : clamp(view.cell, fit, max)));
  }

  // Every part is one flat colour a child can name: brown planks, the green
  // house, the orange seed. Nothing is smaller than 4 px on the screen.
  function showTiles(course) {
    const sharp = 3;
    mapArt.width = MAP.width * sharp;
    mapArt.height = MAP.height * sharp;
    const ctx = mapArt.getContext('2d');
    const area = mapArea(course);
    ctx.scale(sharp, sharp);
    ctx.fillStyle = '#dccba0';
    ctx.fillRect(0, 0, MAP.width, MAP.height);
    ctx.translate(area.x, area.y);
    ctx.fillStyle = '#f5e9c8';
    ctx.fillRect(0, 0, area.width, area.height);
    const { unit } = area;
    ctx.fillStyle = '#cfa672';
    ctx.fillRect(0, course.rows * unit, area.width, area.height - course.rows * unit);
    const gap = unit >= 6 ? 0.5 : 0.25;
    const ends = [];
    for (const tile of course.tiles) {
      if (tile.type === 'start' || tile.type === 'goal') { ends.push(tile); continue; }
      ctx.fillStyle = tile.type === 'block' ? '#a8323f' : tile.fixed ? '#5f5048' : tile.type === 'plank' ? '#8a5a2b' : '#b9722d';
      const top = Math.min(tile.y, rightRow(tile));
      ctx.fillRect(tile.x * unit + gap, top * unit + gap, unit - gap * 2, (Math.abs(tile.y - rightRow(tile)) + 1) * unit - gap * 2);
    }
    // the two ends stand out over everything: at least 7 px of colour inside the line
    const size = Math.max(8, unit + 1.5);
    for (const tile of ends) {
      const x = clamp((tile.x + 0.5) * unit, size / 2, area.width - size / 2);
      const y = (tile.y + 0.5) * unit;
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#3a2418';
      ctx.beginPath();
      if (tile.type === 'start') {
        ctx.fillStyle = '#2f9b62';
        ctx.rect(x - size / 2, y - size / 2, size, size);
      } else {
        ctx.fillStyle = '#f5821f';
        ctx.arc(x, y, size / 2, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();
    }
  }

  // Shown for the whole run: pressed while the view follows the hamster.
  function showFollow() {
    followButton.hidden = !lastHamster || !enabled;
    followButton.setAttribute('aria-pressed', String(following));
    followButton.title = following ? 'Pohled jede s křečkem. Klepnutím ho pustíš.' : 'Vrať pohled ke křečkovi';
  }

  function manual() {
    cancelAnimationFrame(animation);
    if (!following) return;
    following = false;
    showFollow();
  }

  function zoomAt(cell, x, y, animate) {
    manual();
    cell = clamp(cell, fit, max);
    const ratio = cell / view.cell;
    const next = limit(x - (x - view.x) * ratio, y - (y - view.y) * ratio, cell);
    if (animate) animateTo(next);
    else setView(next);
  }

  function zoomBy(factor) {
    if (enabled) zoomAt(view.cell * factor, width / 2, height / 2, true);
  }

  closer.addEventListener('click', () => zoomBy(1.28));
  farther.addEventListener('click', () => zoomBy(1 / 1.28));
  overview.addEventListener('click', () => {
    manual();
    animateTo(centered(field.cols / 2, boardHeight(field) / 2, fit));
  });

  function follow(frame, dir, tick = 0, snap = false) {
    const ticks = Math.max(1, tick - (lastHamster?.tick ?? tick));
    lastHamster = { frame, dir, tick };
    if (!enabled || !following) return;
    const { cell } = view;
    const still = snap || reducedMotion.matches;
    // the same glide at ×1, at ×2 and over a dropped frame
    const t = still ? 1 : 1 - 0.78 ** ticks;
    lead = mix(lead, dir * LOOK_AHEAD, still ? 1 : 1 - 0.94 ** ticks);
    const target = centered(frame.x + lead * width / cell, frame.y - 0.45);
    const marginX = Math.min(width / 2, cell * 0.85);
    const marginY = Math.min(height / 2, cell * 0.85);
    const x = clamp(mix(view.x, target.x, t), marginX - frame.x * cell, width - marginX - frame.x * cell);
    const y = clamp(mix(view.y, target.y, t), marginY - frame.y * cell, height - marginY - frame.y * cell);
    setView(limit(x, y, cell));
  }

  followButton.addEventListener('click', () => {
    if (!lastHamster) return;
    if (following) { manual(); return; }
    cancelAnimationFrame(animation);
    following = true;
    showFollow();
    follow(lastHamster.frame, lastHamster.dir, lastHamster.tick, true);
  });

  function stop() {
    cancelAnimationFrame(animation);
    lastHamster = null;
    following = false;
    showFollow();
  }

  function finish(point) {
    stop();
    if (!enabled) return null;
    const target = centered(point.x, point.y - 0.45);
    animateTo(target);
    return (target.y + (point.y - 0.45) * target.cell) / height;
  }

  function local(event, element = viewport) {
    const rect = element.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  viewport.addEventListener('wheel', event => {
    if (!enabled || !event.deltaY) return;
    event.preventDefault();
    const { x, y } = local(event);
    const delta = event.deltaMode ? Math.sign(event.deltaY) * 80 : clamp(event.deltaY, -160, 160);
    zoomAt(view.cell * Math.exp(-delta * 0.0035), x, y, false);
  }, { passive: false });

  function beginGesture() {
    gesture = suppressClick = true;
    manual();
    onGesture();
    for (const id of pointers.keys()) viewport.setPointerCapture(id);
  }

  viewport.addEventListener('pointerdown', event => {
    if (!enabled || event.button !== 0 || pointers.size >= 2) return;
    if (!pointers.size) gesture = suppressClick = false;
    const point = local(event);
    pointers.set(event.pointerId, { ...point, origin: point, pan: canPan(event) });
    if (pointers.size === 2) beginGesture();
  }, true);

  viewport.addEventListener('pointermove', event => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const point = local(event);
    if (pointers.size === 2) {
      const other = [...pointers.entries()].find(([id]) => id !== event.pointerId)[1];
      const distance = Math.hypot(previous.x - other.x, previous.y - other.y);
      const nextDistance = Math.hypot(point.x - other.x, point.y - other.y);
      const cell = clamp(view.cell * nextDistance / Math.max(1, distance), fit, max);
      const ratio = cell / view.cell;
      const x = (point.x + other.x) / 2 - ((previous.x + other.x) / 2 - view.x) * ratio;
      const y = (point.y + other.y) / 2 - ((previous.y + other.y) / 2 - view.y) * ratio;
      setView(limit(x, y, cell));
    } else {
      const { origin, pan } = previous;
      const wasGesture = gesture;
      if (!gesture && pan && Math.hypot(point.x - origin.x, point.y - origin.y) >= GESTURE_SLOP) beginGesture();
      if (gesture) {
        const from = wasGesture ? previous : origin;
        setView(limit(view.x + point.x - from.x, view.y + point.y - from.y, view.cell));
      }
    }
    Object.assign(previous, point);
  }, true);

  function release(event) {
    pointers.delete(event.pointerId);
    if (enabled && gesture) event.stopPropagation();
  }
  viewport.addEventListener('pointerup', release, true);
  viewport.addEventListener('pointercancel', release, true);
  viewport.addEventListener('pointerleave', event => {
    if (event.target === viewport && !viewport.hasPointerCapture(event.pointerId)) pointers.delete(event.pointerId);
  });

  viewport.addEventListener('click', event => {
    if (enabled && suppressClick && event.detail) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  function moveOnMap(event) {
    manual();
    const point = local(event, map);
    const area = mapArea(field);
    // the map has a border: measure from the canvas inside it
    const x = (point.x - map.clientLeft - area.x) / area.unit;
    const y = (point.y - map.clientTop - area.y) / area.unit;
    setView(centered(clamp(x, 0, field.cols), clamp(y, 0, boardHeight(field))));
  }

  map.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    map.setPointerCapture(event.pointerId);
    moveOnMap(event);
  });
  map.addEventListener('pointermove', event => {
    if (map.hasPointerCapture(event.pointerId)) moveOnMap(event);
  });
  map.addEventListener('click', event => {
    if (event.detail) return;
    manual();
    setView(centered(field.cols / 2, boardHeight(field) / 2));
  });

  return {
    setField, showTiles, zoomBy, follow, stop, finish,
    start(frame, dir) {
      cancelAnimationFrame(animation);
      following = true;
      follow(frame, dir, 0, true);
      showFollow();
    },
    zoomForTap(x, y) {
      if (!enabled || view.cell >= BUILD_CELL) return false;
      const { cell } = view;
      zoomAt(Math.min(max, 56), view.x + (x + 0.5) * cell, view.y + (y + 0.5) * cell, true);
      onZoomTap();
      return true;
    },
    reveal(x, y) {
      if (!enabled) return;
      const { cell } = view;
      const left = clamp(view.x, -(x * cell), width - (x + 1) * cell);
      const top = clamp(view.y, -(y * cell), height - (y + 1) * cell);
      if (left !== view.x || top !== view.y) setView(limit(left, top, cell));
    },
  };
}
