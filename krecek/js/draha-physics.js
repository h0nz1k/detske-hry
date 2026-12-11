// Tiles are anchored at their left edge. Heights count down from the top of the cage.
export const SMALL_FIELD = Object.freeze({ cols: 8, rows: 6 });
export const FREE_FIELD = Object.freeze({ cols: 16, rows: 10 });
export const FLOOR = 0.76;
export const bedding = ({ rows }) => rows + 0.34;
export const TICK_MS = 1000 / 60;
export const FREE_BUDGET = 96;

export const PARTS = {
  plank: { name: 'Podlážka' },
  ramp: { name: 'Mírná rampa', rise: 1, flip: true },
  steep: { name: 'Strmá rampa', rise: 2, flip: true },
  stairs: { name: 'Schody', rise: 1, flip: true },
  block: { name: 'Překážka' },
  gap: { name: 'Mezera' },
  ladder: { name: 'Žebřík', rise: 2, flip: true, upOnly: true },
  tunnel: { name: 'Tunel' },
  bend: { name: 'Oblouk' },
  bridge: { name: 'Lávka' },
  seesaw: { name: 'Houpačka', rise: -1, flip: true, downOnly: true },
  wheel: { name: 'Kolečko' },
  lift: { name: 'Výtah', rise: 2, flip: true, upOnly: true },
  slide: { name: 'Skluzavka', rise: -1, flip: true, downOnly: true },
  pipe: { name: 'Trubka' },
  spring: { name: 'Pružina' },
  start: { name: 'Domeček', flip: true, end: true },
  goal: { name: 'Semínko', end: true },
};

export const inside = ({ cols, rows }, x, y) => Number.isInteger(x) && Number.isInteger(y)
  && x >= 0 && x < cols && y >= 0 && y < rows;
export const rightRow = tile => tile.y - (PARTS[tile.type].rise || 0) * (tile.flip ? -1 : 1);
export const tileAt = (tiles, x, y) => tiles.find(tile => tile.x === x
  && y >= Math.min(tile.y, rightRow(tile)) && y <= Math.max(tile.y, rightRow(tile)));
export const tileId = tile => `${tile.x},${tile.y}`;
export const partsUsed = tiles => tiles.filter(tile => !tile.fixed && !PARTS[tile.type].end).length;

export function emptyCourse({ cols, rows } = FREE_FIELD) {
  const y = Math.max(0, rows - 4);
  return { cols, rows, tiles: [
    { type: 'start', x: 0, y, flip: false },
    { type: 'goal', x: cols - 1, y, flip: false },
  ] };
}

export function placementProblem(course, tile, budget = FREE_BUDGET, limits = null) {
  const { tiles } = course;
  const part = PARTS[tile.type];
  if (!part || !inside(course, tile.x, tile.y) || !inside(course, tile.x, rightRow(tile))) return 'Díl by vyčníval z dráhy.';
  for (let y = Math.min(tile.y, rightRow(tile)); y <= Math.max(tile.y, rightRow(tile)); y++) {
    if (tileAt(tiles, tile.x, y)) return 'Tady už je jiný díl.';
  }
  if (part.end && tiles.some(other => other.type === tile.type)) return 'Tenhle díl už na dráze je.';
  if (!part.end && partsUsed(tiles) >= budget) return 'Došly díly.';
  if (limits && tiles.filter(other => !other.fixed && other.type === tile.type).length >= (limits[tile.type] || 0)) {
    return `Došel díl ${part.name}.`;
  }
  return '';
}

export function normalizeCourse(source) {
  if (!source) return null;
  const { cols, rows, tiles } = source;
  if (!Number.isInteger(cols) || !Number.isInteger(rows) || !inside(FREE_FIELD, cols - 1, rows - 1)
    || !Array.isArray(tiles) || tiles.length > cols * rows) return null;
  const course = { cols, rows, tiles: [] };
  for (const tile of tiles) {
    if (!tile || !Object.hasOwn(PARTS, tile.type)) return null;
    const clean = { x: tile.x, y: tile.y, type: tile.type, flip: Boolean(tile.flip && PARTS[tile.type].flip) };
    if (placementProblem(course, clean)) return null;
    course.tiles.push(clean);
  }
  return course;
}

const entry = (tile, dir) => dir > 0 ? tile.y : rightRow(tile);
const exit = (tile, dir) => dir > 0 ? rightRow(tile) : tile.y;
const solid = tile => tile.type !== 'gap' && tile.type !== 'block';

const REASONS = {
  gap: 'Mezera je moc široká.',
  drop: 'Schůdek dolů je moc vysoký.',
  steep: 'Před strmou rampou chybí rozjezd.',
  block: 'V cestě stojí překážka.',
  step: 'Tady je díl moc vysoko.',
  edge: 'Dráha končí před semínkem.',
  ladder: 'Po žebříku leze křeček jen nahoru.',
  liftDown: 'Výtah vozí křečka jen nahoru.',
  liftPower: 'Výtah potřebuje kolečko hned před sebou.',
  seesaw: 'Na houpačku se nastupuje shora.',
  slide: 'Po skluzavce to jde jen dolů.',
};

// A course is a sequence of transitions at tile edges. Each transition plays
// for an integer number of ticks so the display speed cannot change the run.
export function planCourse(course) {
  const { cols, tiles } = course;
  const floor = bedding(course);
  const start = tiles.find(tile => tile.type === 'start');
  const goal = tiles.find(tile => tile.type === 'goal');
  if (!start || !goal) return { error: 'Přidej domeček i semínko.' };

  const dir = start.flip ? -1 : 1;
  const leftEdge = tile => tile.x + (dir < 0 ? 1 : 0);
  const rightEdge = tile => leftEdge(tile) + dir;
  let x = start.x + 0.5;
  let y = start.y + FLOOR;
  let tick = 0;
  let current = start;
  let momentum = 0;
  let reach = 1;
  let spring = false;
  const segments = [];
  const events = [];
  const effects = {};
  const move = (toX, toY, ticks, pose = 'walk', extra = {}) => {
    segments.push({ x, y, toX, toY, tick, ticks, pose, ...extra });
    x = toX;
    y = toY;
    tick += ticks;
  };
  const event = (type, tile) => events.push({ type, tick, x: tile.x, y: tile.y });
  const fail = (reason, falling = false, at = x) => {
    const marker = { x, y };
    if (falling) {
      const landX = Math.max(0.35, Math.min(cols - 0.35, at));
      move(landX, floor, Math.max(19, Math.round(23 * Math.sqrt(floor - y))), 'fall');
      event('fell', { x: landX, y: floor });
      move(landX, floor, 46, 'shake');
    } else {
      const stepBack = Math.max(0.32, Math.min(cols - 0.32, x - dir * 0.16));
      move(stepBack, y, 10, 'walk');
      move(x, y, 50, 'sniff');
    }
    return { dir, segments, effects, events, ticks: tick, outcome: falling ? 'fell' : 'stuck', reason, marker };
  };

  move(rightEdge(start), y, 19);
  while (current !== goal) {
    const nextX = current.x + dir;
    const row = exit(current, dir);
    if (nextX < 0 || nextX >= cols) return fail('edge');

    const column = tiles.filter(tile => tile.x === nextX);
    const beside = column.find(tile => entry(tile, dir) === row && tile.type !== 'gap');
    let next = beside;
    if (next?.type === 'block') return fail('block');

    if (!next) {
      const above = column.filter(tile => solid(tile) && entry(tile, dir) < row);
      const higher = above.find(tile => entry(tile, dir) === row - 1);
      const below = column.filter(tile => solid(tile) && entry(tile, dir) > row)
        .sort((a, b) => entry(a, dir) - entry(b, dir))[0];
      if (spring && higher) {
        next = higher;
        move(leftEdge(next), entry(next, dir) + FLOOR, 24, 'hop', { arc: 0.55 });
      } else {
        for (let skipped = 1; skipped <= reach; skipped++) {
          const landingColumn = current.x + dir * (skipped + 1);
          const landings = tiles.filter(tile => tile.x === landingColumn);
          if (landings.some(tile => tile.type === 'block' && entry(tile, dir) === row)) break;
          next = landings.find(tile => solid(tile) && (entry(tile, dir) === row
            || (spring && entry(tile, dir) === row - 1)));
          if (next) {
            move(leftEdge(next), entry(next, dir) + FLOOR, 24 + skipped * 6, 'hop', { arc: 0.4 + skipped * 0.14 });
            event('jumped', next);
            break;
          }
        }
        if (!next && below && entry(below, dir) - row <= 2) {
          next = below;
          // Fall just inside the next tile and then join its walking surface.
          move(leftEdge(next) + dir * 0.12, entry(next, dir) + FLOOR, 26, 'fall');
        }
        if (!next && below) return fail('drop', true, x + dir * 0.48);
        if (!next && above.length && !column.some(tile => tile.type === 'gap')) return fail('step');
        if (!next) return fail('gap', true, x + dir * 0.64);
      }
    }

    const dy = exit(next, dir) - entry(next, dir);
    if (PARTS[next.type].upOnly && dy > 0) return fail(next.type === 'lift' ? 'liftDown' : 'ladder');
    if (PARTS[next.type].downOnly && dy < 0) return fail(next.type);
    if (next.type === 'steep' && dy < 0 && momentum < 1) return fail('steep');
    if (next.type === 'lift' && (current.type !== 'wheel' || nextX !== next.x || entry(next, dir) !== row)) {
      return fail('liftPower');
    }
    if (next === goal) {
      move(next.x + 0.5, next.y + FLOOR, 19);
      event('seed', next);
      move(x, y, 23, 'stand');
      move(x, y, 104, 'nibble');
      event('ate', next);
      move(x, y, 25, 'sit');
      return { dir, segments, effects, events, ticks: tick, outcome: 'success' };
    }

    const center = next.x + 0.5;
    const toY = exit(next, dir) + FLOOR;
    const id = tileId(next);
    switch (next.type) {
      case 'ladder':
      case 'lift': {
        move(center, y, 15);
        const lift = next.type === 'lift';
        const ticks = lift ? 85 : 79;
        if (lift) {
          effects[id] = { start: tick, duration: ticks };
          effects[tileId(current)].release = effects[id];
        }
        move(center, toY, ticks, lift ? 'ride' : 'climb');
        if (lift) event('lifted', next);
        move(rightEdge(next), toY, 17);
        break;
      }
      case 'seesaw':
        move(center, y, 23);
        effects[id] = { start: tick, duration: 30 };
        move(center, y + 0.5, 30, 'ride');
        event('tipped', next);
        move(rightEdge(next), toY, 24, 'run');
        break;
      case 'wheel': {
        move(center, y, 16);
        const ticks = 76;
        effects[id] = { start: tick, duration: ticks };
        event('spin', next);
        move(center, y, ticks, 'run');
        move(rightEdge(next), toY, 16);
        break;
      }
      case 'bridge':
        effects[id] = { start: tick, duration: 46 };
        move(rightEdge(next), toY, 46, 'bridge');
        break;
      case 'tunnel':
      case 'bend':
      case 'pipe':
        move(rightEdge(next), toY, next.type === 'pipe' ? 18 : 33, 'tunnel', { arc: next.type === 'bend' ? 0.23 : 0 });
        event('through', next);
        break;
      case 'spring':
        effects[id] = { start: tick, duration: 30 };
        move(rightEdge(next), toY, 30, 'hop', { arc: 0.20 });
        event('bounced', next);
        break;
      case 'slide':
        move(rightEdge(next), toY, 25, 'slide');
        break;
      default: {
        const duration = next.type === 'stairs' ? 45 : dy < 0 ? 46 : dy > 0 ? 27 : 32;
        move(rightEdge(next), toY, duration,
          next.type === 'stairs' ? 'stairs' : dy > 0 ? 'run' : 'walk');
      }
    }
    momentum = dy > 0 ? 1 : 0;
    spring = next.type === 'spring';
    reach = spring || next.type === 'slide' ? 2 : 1;
    current = next;
  }
}

export function sampleRun(run, tick) {
  const segment = run.segments.find(part => tick < part.tick + part.ticks) || run.segments.at(-1);
  const f = Math.max(0, Math.min(1, (tick - segment.tick) / segment.ticks));
  let vertical = f;
  if (segment.pose === 'fall') vertical = f * f;
  if (segment.pose === 'stairs') vertical = (Math.floor(f * 4) + (f * 4 % 1) ** 3) / 4;
  if (segment.pose === 'slide') vertical = f * f * (3 - 2 * f);
  const sag = Math.sin(Math.PI * f);
  return {
    x: segment.x + (segment.toX - segment.x) * f,
    y: Math.max(0.58, segment.y + (segment.toY - segment.y) * vertical - (segment.arc || 0) * 4 * f * (1 - f)
      + (segment.pose === 'bridge' ? sag * (0.09 + sag * 0.16) : 0)),
    pose: segment.pose,
    tilt: ['walk', 'run', 'slide'].includes(segment.pose)
      ? Math.atan2(segment.toY - segment.y, Math.abs(segment.toX - segment.x)) : 0,
    phase: f,
  };
}

export const outcomeText = run => run.outcome === 'success' ? 'Mňam! Křeček došel k semínku.'
  : `${run.outcome === 'fell' ? 'Křeček spadl do hoblin. ' : ''}${REASONS[run.reason]} Tudy to nejde, zkus to jinak.`;
