import { icon } from './icons.js';
import { COLS, ROWS, PARTS, FREE_BUDGET, inside, emptyCourse, placementProblem,
  tileAt, tileId, partsUsed, rightRow, planCourse, sampleRun, outcomeText, TICK_MS } from './draha-physics.js';
import { paintBoard, paintIcon } from './draha-art.js';

const sameTile = (a, b) => a && b && a.x === b.x && a.y === b.y;
const coord = cell => ({ x: Number(cell.dataset.x), y: Number(cell.dataset.y) });
const arrow = () => icon('back', 22);

export function createCourseBuilder(root, back) {
  root.innerHTML = `
    <div class="draha-shell">
      <header class="draha-header">
        <button data-action="back" class="draha-back" aria-label="Hlavní menu">${arrow()}</button>
        <h2>Postav dráhu</h2>
      </header>
      <main class="draha-workspace">
        <div class="draha-board">
          <canvas class="draha-scene" aria-hidden="true"></canvas>
          <div class="draha-cells" role="group" aria-label="Stavba dráhy"></div>
        </div>
        <div class="draha-run">
          <button data-action="run" class="draha-primary">${icon('play', 18)}<span>Zkusit</span></button>
          <button data-action="speed" aria-label="Rychlost ×1">×1</button>
        </div>
        <p class="draha-status" role="status"></p>
        <aside class="draha-tools" aria-label="Stavění">
          <div class="draha-palette-head"><h3>Díly</h3><span class="draha-count"></span></div>
          <div class="draha-palette"></div>
          <div class="draha-edit">
            <button data-action="undo">${icon('retry', 17)} Zpět</button>
            <button data-action="trash" aria-pressed="false">Koš</button>
            <button data-action="clear">Vyčistit</button>
          </div>
        </aside>
      </main>
    </div>
    <dialog class="draha-dialog">
      <form method="dialog">
        <h3>Vyčistit dráhu?</h3>
        <p>Odstraníš všechny díly z mřížky.</p>
        <div class="draha-dialog-actions">
          <button value="cancel" autofocus>Ponechat</button>
          <button value="clear" class="draha-primary">Vyčistit</button>
        </div>
      </form>
    </dialog>`;

  const find = selector => root.querySelector(selector);
  const action = name => find(`[data-action="${name}"]`);
  const scene = find('.draha-scene');
  const grid = find('.draha-cells');
  const status = find('.draha-status');
  const palette = find('.draha-palette');
  const dialog = find('.draha-dialog');
  const paletteButtons = new Map();
  const cells = [];
  const history = [];
  let tiles = emptyCourse();
  let selected = null;
  let highlighted = null;
  let drag = null;
  let ignoreClick = false;
  let active = false;
  let run = null;
  let tick = 0;
  let speed = 1;
  let playing = false;
  let raf = 0;
  let lastTime = 0;
  let elapsed = 0;

  for (const [type, part] of Object.entries(PARTS)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.part = type;
    button.innerHTML = `<canvas width="64" height="64" aria-hidden="true"></canvas><span>${part.name}</span>`;
    button.setAttribute('aria-pressed', 'false');
    paintIcon(button.firstElementChild, type);
    palette.append(button);
    paletteButtons.set(type, button);
  }

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.x = x;
      button.dataset.y = y;
      button.tabIndex = x === 0 && y === 0 ? 0 : -1;
      grid.append(button);
      cells.push(button);
    }
  }

  function say(message, tone = '') {
    status.dataset.tone = tone;
    status.textContent = message;
  }

  function draw() {
    if (active) paintBoard(scene, tiles, { run, tick, selected: highlighted });
  }

  function refresh() {
    find('.draha-count').textContent = `${FREE_BUDGET - partsUsed(tiles)} / ${FREE_BUDGET} zbývá`;
    for (const [type, button] of paletteButtons) {
      button.setAttribute('aria-pressed', String(selected === type));
      button.disabled = playing;
    }
    for (const cell of cells) {
      const { x, y } = coord(cell);
      const tile = tileAt(tiles, x, y);
      cell.setAttribute('aria-label', `${y + 1}. řada, ${x + 1}. pole${tile ? ', ' + PARTS[tile.type].name : ''}`);
      cell.disabled = playing;
    }
    action('undo').disabled = playing || history.length === 0;
    action('clear').disabled = playing;
    action('trash').disabled = playing;
    action('trash').setAttribute('aria-pressed', String(selected === 'trash'));
    action('run').innerHTML = playing ? '<span>Stop</span>' : `${icon('play', 18)}<span>Zkusit</span>`;
    action('speed').textContent = `×${speed}`;
    action('speed').setAttribute('aria-label', `Rychlost ×${speed}`);
    draw();
  }

  function stop() {
    cancelAnimationFrame(raf);
    playing = false;
    run = null;
    tick = 0;
  }

  function update(next, message, tile = null) {
    history.push(tiles);
    if (history.length > 64) history.shift();
    tiles = next;
    stop();
    highlighted = tile;
    say(message);
    refresh();
  }

  function add(tile, previous) {
    const base = tiles.filter(other => other !== previous);
    const issue = placementProblem(base, tile);
    if (issue) { say(issue, 'warn'); return false; }
    update([...base, tile], PARTS[tile.type].name + ' je na místě.', tile);
    return true;
  }

  function place(type, x, y, flip) {
    if (!Object.hasOwn(PARTS, type) || !inside(x, y) || playing) return false;
    const existing = tileAt(tiles, x, y);
    const previous = PARTS[type].end ? tiles.find(tile => tile.type === type) : null;
    if (existing && existing !== previous) { say('Tady už je jiný díl.', 'warn'); return false; }
    const tile = { type, x, y, flip: Boolean(flip) };
    if (flip === undefined && PARTS[type].flip && !inside(x, rightRow(tile))) tile.flip = true;
    return add(tile, previous);
  }

  function tap(x, y) {
    const tile = tileAt(tiles, x, y);
    if (selected === 'trash') {
      if (tile) update(tiles.filter(other => other !== tile), 'Díl je v koši.');
      else say('Ťukni na díl, který chceš odstranit.');
      return;
    }
    if (tile) {
      const part = PARTS[tile.type];
      if (!part.flip) {
        highlighted = tile;
        say(`${part.name} se neotáčí. Můžeš jej přesunout.`);
        draw();
        return;
      }
      add({ ...tile, flip: !tile.flip }, tile);
    } else if (selected) {
      place(selected, x, y);
    } else {
      say('Vyber díl a ťukni na volné pole.');
    }
  }

  function choose(type) {
    selected = selected === type ? null : type;
    highlighted = null;
    if (selected) say(selected === 'trash' ? 'Ťukni na díl, který chceš odstranit.'
      : `${PARTS[selected].name}. Ťukni na volné pole.`);
    else say('Vyber díl nebo jej přesuň tahem.');
    refresh();
  }

  function advance(target) {
    if (!playing) return;
    tick = Math.min(run.ticks, target);
    if (tick >= run.ticks) {
      playing = false;
      say(outcomeText(run), run.outcome === 'success' ? 'good' : 'warn');
      refresh();
    } else {
      draw();
    }
  }

  function animate(now) {
    const dt = lastTime ? Math.min(120, now - lastTime) : 0;
    lastTime = now;
    elapsed += dt * speed;
    advance(Math.floor(elapsed / TICK_MS));
    if (playing) raf = requestAnimationFrame(animate);
  }

  function tryCourse() {
    stop();
    const planned = planCourse(tiles);
    if (planned.error) { say(planned.error, 'warn'); draw(); return false; }
    run = planned;
    playing = true;
    highlighted = null;
    elapsed = 0;
    lastTime = 0;
    say('Křeček zkouší dráhu.');
    refresh();
    raf = requestAnimationFrame(animate);
    return true;
  }

  function targetCell(event) {
    return event.target.closest('.draha-cells button');
  }

  grid.addEventListener('pointerdown', event => {
    const cell = targetCell(event);
    if (!cell || playing || selected === 'trash' || event.button !== 0 || drag) return;
    const { x, y } = coord(cell);
    const tile = tileAt(tiles, x, y);
    ignoreClick = false;
    if (!tile) return;
    drag = { cell, tile, x: event.clientX, y: event.clientY, id: event.pointerId, moved: false };
    cell.setPointerCapture(event.pointerId);
  });

  function dropTarget(event) {
    return document.elementFromPoint(event.clientX, event.clientY)?.closest('.draha-cells button');
  }

  grid.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 8) return;
    drag.moved = true;
    drag.over?.classList.remove('draha-drop');
    drag.over = dropTarget(event);
    drag.over?.classList.add('draha-drop');
  });

  function endDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const { cell, tile, moved, over } = drag;
    const target = dropTarget(event);
    over?.classList.remove('draha-drop');
    drag = null;
    if (!moved || event.type === 'pointercancel') return;
    ignoreClick = true;
    if (target && target !== cell) {
      const origin = coord(cell);
      const end = coord(target);
      add({ ...tile, x: end.x, y: tile.y + end.y - origin.y }, tile);
    } else if (!target && document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-action="trash"]')) {
      update(tiles.filter(other => other !== tile), 'Díl je v koši.');
    } else if (!target) {
      say('Přesuň díl na pole nebo do koše.', 'warn');
    }
  }

  grid.addEventListener('pointerup', endDrag);
  grid.addEventListener('pointercancel', endDrag);
  grid.addEventListener('click', event => {
    const cell = targetCell(event);
    if (ignoreClick && event.detail) { ignoreClick = false; return; }
    if (!cell || playing) return;
    const { x, y } = coord(cell);
    tap(x, y);
  });

  grid.addEventListener('focusin', event => {
    const cell = targetCell(event);
    if (!cell) return;
    for (const button of cells) button.tabIndex = button === cell ? 0 : -1;
  });

  grid.addEventListener('keydown', event => {
    const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const delta = directions[event.key];
    const cell = targetCell(event);
    if (!cell || !delta) return;
    event.preventDefault();
    const { x, y } = coord(cell);
    if (inside(x + delta[0], y + delta[1])) cells[(y + delta[1]) * COLS + x + delta[0]].focus();
  });

  palette.addEventListener('click', event => {
    const button = event.target.closest('[data-part]');
    if (button && !playing) choose(button.dataset.part);
  });

  action('back').addEventListener('click', back);
  action('run').addEventListener('click', () => {
    if (!playing) { tryCourse(); return; }
    stop();
    say('Zastaveno. Uprav dráhu a zkus to znovu.');
    refresh();
  });
  action('speed').addEventListener('click', () => { speed = speed === 1 ? 2 : 1; refresh(); });
  action('trash').addEventListener('click', () => choose('trash'));
  action('undo').addEventListener('click', () => {
    if (!history.length || playing) return;
    stop();
    tiles = history.pop();
    highlighted = null;
    say('Poslední změna je zpět.');
    refresh();
  });
  action('clear').addEventListener('click', () => {
    dialog.returnValue = '';
    dialog.showModal();
  });
  dialog.addEventListener('close', () => {
    if (dialog.returnValue === 'clear') update(emptyCourse(), 'Dráha je čistá.');
  });

  new ResizeObserver(draw).observe(scene);
  say('Vyber díl a ťukni na volné pole.');
  refresh();

  function setCourse(course) {
    if (!Array.isArray(course)) return false;
    const next = [];
    for (const tile of course) {
      if (!tile || !Object.hasOwn(PARTS, tile.type) || placementProblem(next, tile)) return false;
      next.push({ x: tile.x, y: tile.y, type: tile.type, flip: Boolean(tile.flip && PARTS[tile.type].flip) });
    }
    update(next, 'Dráha je připravená.');
    return true;
  }

  return {
    show() { active = true; refresh(); },
    hide() { active = false; stop(); if (dialog.open) dialog.close(); },
    hook: {
      place, setCourse, run: tryCourse,
      motionTrace() {
        return run ? Array.from({ length: tick + 1 }, (_, step) => sampleRun(run, step)) : [];
      },
      step(count = 1) {
        if (!playing || !Number.isInteger(count) || count < 0) return;
        cancelAnimationFrame(raf);
        advance(tick + count);
      },
      get state() {
        return {
          tiles: tiles.map(tile => ({ ...tile })), playing, tick, speed,
          phase: run ? sampleRun(run, tick).pose : 'edit',
          outcome: !playing ? run?.outcome : null,
          reason: !playing ? run?.reason : null,
          trace: run ? run.events.filter(event => event.tick <= tick).map(event => ({ ...event })) : [],
          activePart: highlighted ? tileId(highlighted) : null,
        };
      },
    },
  };
}
