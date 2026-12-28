import { icon } from './icons.js';
import { PARTS, FREE_BUDGET, inside, emptyCourse, placementProblem,
  tileAt, tileId, partsUsed, rightRow, normalizeCourse, planCourse, sampleRun, outcomeText, TICK_MS } from './draha-physics.js';
import { boardHeight, paintBoard, paintIcon, paintCheer, hamsterPose, flushCourseArt } from './draha-art.js';
import { flushSprites } from './fur.js';
import { CHALLENGES, challengeCourse, starsFor } from './draha-challenges.js';
import { createCourseLibrary, challengeBest, saveChallengeBest } from './draha-library.js';
import { createCamera } from './draha-camera.js';
import { fillHelp, PART_HINTS } from './draha-help.js';

const sameTile = (a, b) => a && b && a.x === b.x && a.y === b.y;
const coord = cell => ({ x: Number(cell.dataset.x), y: Number(cell.dataset.y) });
const arrow = () => icon('back', 22);
const stars = n => Array.from({ length: 3 }, (_, i) => icon(i < n ? 'star' : 'starEmpty', 18)).join('');
const DRAG_SLOP = 10;
const glyph = paths => `<svg class="ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const GLYPHS = {
  undo: glyph('<path d="M9.5 5.5L4.5 10.5L9.5 15.5"/><path d="M5 10.5h9a5 5 0 0 1 0 10h-3.5"/>'),
  trash: glyph('<path d="M4.5 7h15M9.5 3.8h5M6.6 7l1 13h8.8l1-13M10.2 10.8v5.6M13.8 10.8v5.6"/>'),
  clear: glyph('<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><path d="M8.6 8.6l6.8 6.8M15.4 8.6l-6.8 6.8"/>'),
  stop: glyph('<rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor"/>'),
};
// the narrow upright phone: the status is a slim strip on the cage wall,
// the part preview unfolds from it with the „i“ button
const PHONE = '(max-width: 699px) and (orientation: portrait)';
// parts with a feminine name, for the hints
const NOTE_KEY = 'krecek_draha_note';
const FEMININE = new Set(['plank', 'block', 'gap', 'bridge', 'pipe', 'spring']);
const PLURAL = new Set(['stairs']);

export function createCourseBuilder(root, back) {
  root.innerHTML = `
    <div class="draha-shell">
      <main class="draha-workspace">
        <header class="draha-header">
          <button data-action="back" class="draha-back" aria-label="Hlavní menu">${arrow()}</button>
          <h2>Postav dráhu</h2>
          <button data-action="challenges">Výzvy</button>
          <button data-action="library" aria-label="Moje dráhy" title="Moje dráhy">${icon('album', 22)}</button>
          <button data-action="help" aria-label="Jak to funguje" title="Jak to funguje">?</button>
        </header>
        <div class="draha-board">
          <div class="draha-cage">
            <div class="draha-stage">
              <canvas class="draha-scene" aria-hidden="true"></canvas>
              <div class="draha-cells" role="group" aria-label="Stavba dráhy"></div>
              <div class="draha-sparks draha-goal-sparks" hidden aria-hidden="true"></div>
            </div>
          </div>
          <div class="draha-camera-controls" role="group" aria-label="Pohled na dráhu" hidden>
            <button type="button" data-action="zoom-out" aria-label="Oddálit">−</button>
            <button type="button" data-action="zoom-in" aria-label="Přiblížit">+</button>
            <button type="button" data-action="overview" aria-label="Ukaž celou dráhu">Celá dráha</button>
            <button type="button" data-action="follow" aria-pressed="false" hidden>Sleduj křečka</button>
            <button type="button" class="draha-map" aria-label="Přehled dráhy – klepnutím se přesuň" title="Přehled dráhy – klepnutím se přesuň" data-tooltip="Přehled dráhy – klepnutím se přesuň">
              <canvas aria-hidden="true"></canvas><span aria-hidden="true"></span>
            </button>
          </div>
          <div class="draha-cheer" hidden aria-hidden="true">
            <div class="draha-sparks"></div>
            <canvas></canvas>
            <p><b>Hotovo!</b><span>Dráha funguje!</span><span class="draha-cheer-stars"></span></p>
          </div>
        </div>
        <div class="draha-actions">
          <div class="draha-run">
            <button data-action="run" class="draha-primary" data-state="go">${icon('play', 20)}<span>Zkusit</span></button>
            <button data-action="speed" aria-label="Rychlost ×1">×1</button>
          </div>
          <div class="draha-edit" role="group" aria-label="Úpravy dráhy">
            <button data-action="undo" title="Vrátit poslední změnu">${GLYPHS.undo}<span>Zpět</span></button>
            <button data-action="trash" aria-pressed="false" title="Ťukni sem a pak na díl, nebo sem díl přetáhni">${GLYPHS.trash}<span>Smazat díl</span></button>
            <button data-action="clear" class="draha-danger" title="Smazat celou dráhu">${GLYPHS.clear}<span>Smazat vše</span></button>
          </div>
        </div>
        <div class="draha-feedback">
          <p class="draha-status" role="status"></p>
          <button data-action="note" class="draha-note-toggle" aria-expanded="false" aria-label="Co umí vybraný díl" title="Co umí vybraný díl">i</button>
        </div>
        <aside class="draha-tools" aria-label="Stavění">
          <div class="draha-challenge" hidden>
            <h3></h3>
            <p></p>
            <div class="draha-rating"></div>
          </div>
          <div class="draha-palette-head"><h3>Díly</h3><span class="draha-count"></span></div>
          <div class="draha-palette"></div>
          <div class="draha-preview" aria-hidden="true">
            <div class="draha-preview-card"><canvas width="64" height="64"></canvas><p><b></b><span></span></p></div>
          </div>
        </aside>
      </main>
    </div>
    <dialog class="draha-dialog draha-challenges" aria-labelledby="draha-challenges-title">
      <form method="dialog">
        <h3 id="draha-challenges-title">Výzvy</h3>
        <div class="draha-challenge-list"></div>
        <div class="draha-dialog-actions"><button value="close">Zavřít</button></div>
      </form>
    </dialog>
    <dialog class="draha-dialog draha-library"></dialog>
    <dialog class="draha-dialog draha-help"></dialog>
    <dialog class="draha-dialog draha-clear" aria-labelledby="draha-clear-title">
      <form method="dialog">
        <h3 id="draha-clear-title">Opravdu smazat celou dráhu?</h3>
        <div class="draha-dialog-actions">
          <button value="cancel" autofocus>Ne</button>
          <button value="clear" class="draha-danger">Ano</button>
        </div>
      </form>
    </dialog>`;

  const find = selector => root.querySelector(selector);
  const action = name => find(`[data-action="${name}"]`);
  const scene = find('.draha-scene');
  const shell = find('.draha-shell');
  const grid = find('.draha-cells');
  const status = find('.draha-status');
  const palette = find('.draha-palette');
  const preview = find('.draha-preview');
  const feedback = find('.draha-feedback');
  const count = find('.draha-count');
  const dialog = find('.draha-clear');
  const challengeDialog = find('.draha-challenges');
  const libraryDialog = find('.draha-library');
  const helpDialog = find('.draha-help');
  const challengePanel = find('.draha-challenge');
  const cheerBox = find('.draha-cheer');
  const goalSparks = find('.draha-goal-sparks');
  const viewport = find('.draha-cage');
  const camera = createCamera(viewport, find('.draha-stage'), find('.draha-camera-controls'), {
    canPan(event) {
      const cell = targetCell(event);
      if (playing || !cell) return true;
      const { x, y } = coord(cell);
      return !tileAt(course.tiles, x, y);
    },
    onGesture() {
      touchTap = null;
      clearDrag();
    },
    onZoomTap: () => say('Přibliž si to, ať se trefíš'),
  });
  const paletteButtons = new Map();
  const cells = [];
  const history = [];
  const best = CHALLENGES.map((_, index) => challengeBest(index));
  let course = emptyCourse();
  let freeDraft = null;
  let challenge = null;
  let challengeIndex = -1;
  let earned = 0;
  let selected = null;
  let highlighted = null;
  let drag = null;
  let ignoreClick = false;
  let touchTap = null;
  let handledTouch = null;
  let active = false;
  let run = null;
  let tick = 0;
  let speed = 1;
  let playing = false;
  let raf = 0;
  let lastTime = 0;
  let elapsed = 0;
  let registeringOffline = false;
  let idleTimer = 0;
  let cheerFrame = 0;
  let mappedCourse = null;
  const library = createCourseLibrary(libraryDialog, () => course, (course, name) => setCourse(course, `Otevřená dráha „${name}“.`));
  fillHelp(helpDialog);

  for (const [type, part] of Object.entries(PARTS)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.part = type;
    button.innerHTML = `<canvas width="64" height="64" aria-hidden="true"></canvas><span>${part.name}</span><b hidden></b>`;
    button.setAttribute('aria-pressed', 'false');
    if (part.name.includes(' ')) button.dataset.long = '';
    paintIcon(button.firstElementChild, type);
    palette.append(button);
    paletteButtons.set(type, button);
  }

  function buildGrid() {
    const { cols, rows } = course;
    if (grid.dataset.cols === String(cols) && grid.dataset.rows === String(rows)) return;
    grid.dataset.cols = cols;
    grid.dataset.rows = rows;
    shell.style.setProperty('--cols', cols);
    shell.style.setProperty('--rows', rows);
    shell.style.setProperty('--course-height', boardHeight(course));
    const fragment = document.createDocumentFragment();
    cells.length = 0;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.x = x;
        button.dataset.y = y;
        button.tabIndex = x === 0 && y === 0 ? 0 : -1;
        fragment.append(button);
        cells.push(button);
      }
    }
    grid.replaceChildren(fragment);
  }

  // On the upright phone the status and the part counter are one slim strip on
  // the cage wall above the course, so the palette keeps the whole bottom.
  // The preview of the chosen part stays folded until the „i“ is tapped.
  const phone = window.matchMedia(PHONE);
  function arrange() {
    if (phone.matches) {
      find('.draha-board').prepend(feedback);
      action('note').before(count);
      feedback.append(preview);
    } else {
      find('.draha-actions').after(feedback);
      find('.draha-palette-head').append(count);
      find('.draha-tools').append(preview);
    }
  }
  phone.addEventListener('change', () => { arrange(); draw(); });
  arrange();
  // folded or open: remembered until the tab is closed
  let noteOpen = false;
  try { noteOpen = sessionStorage.getItem(NOTE_KEY) === '1'; } catch { /* private mode */ }
  function foldNote(open) {
    noteOpen = open;
    feedback.classList.toggle('draha-note-open', open);
    shell.classList.toggle('draha-noted', open);
    action('note').setAttribute('aria-expanded', String(open));
    try { sessionStorage.setItem(NOTE_KEY, open ? '1' : '0'); } catch { /* private mode */ }
  }
  foldNote(noteOpen);

  function say(message, tone = '') {
    if (status.dataset.tone === tone && status.textContent === message) return;
    status.dataset.tone = tone;
    status.textContent = message;
  }

  function draw() {
    if (active) paintBoard(scene, course, { run, tick, time: performance.now() / 1000, selected: highlighted });
  }

  // The big picture of the chosen part and what it does.
  function showPreview() {
    const type = selected && selected !== 'trash' ? selected : highlighted?.type || '';
    if (preview.dataset.shows === type) return;
    preview.dataset.shows = type;
    paintIcon(preview.querySelector('canvas'), type || 'goal', 224);
    preview.querySelector('b').textContent = type ? PARTS[type].name : 'Vyber díl';
    preview.querySelector('span').textContent = type ? PART_HINTS[type] : 'Tady uvidíš, co který díl umí.';
  }

  // how many pieces of a part the challenge still offers; null when it does not count
  function remaining(type) {
    const stock = challenge?.stock[type];
    return stock ? stock - course.tiles.filter(tile => tile.type === type && !tile.fixed).length : null;
  }

  function refresh() {
    const newSize = grid.dataset.cols !== String(course.cols) || grid.dataset.rows !== String(course.rows);
    if (remaining(selected) === 0) selected = null;   // the last one has just been laid
    buildGrid();
    if (active) camera.setField(course, newSize);
    if (mappedCourse !== course) {
      camera.showTiles(course);
      mappedCourse = course;
    }
    showPreview();
    const budget = challenge?.limit || FREE_BUDGET;
    count.textContent = `${budget - partsUsed(course.tiles)} / ${budget} zbývá`;
    for (const [type, button] of paletteButtons) {
      button.hidden = Boolean(challenge && !challenge.stock[type]);
      button.setAttribute('aria-pressed', String(selected === type));
      button.disabled = playing;
      const count = button.querySelector('b');
      const left = remaining(type);
      count.hidden = !challenge;
      if (left !== null) {
        count.textContent = left;
        count.setAttribute('aria-label', `Zbývá ${left}`);
      }
      // used up: dimmed, and a tap only says so
      button.classList.toggle('draha-spent', left === 0);
      // (a shown-again button would replay a shake left on it)
      if (left !== 0 || button.hidden) button.classList.remove('draha-shake');
      button.setAttribute('aria-disabled', String(left === 0));
    }
    for (const cell of cells) {
      const { x, y } = coord(cell);
      const tile = tileAt(course.tiles, x, y);
      cell.setAttribute('aria-label', `${y + 1}. řada, ${x + 1}. pole${tile ? ', ' + PARTS[tile.type].name : ''}${tile?.fixed ? ', pevný díl' : ''}`);
      cell.disabled = playing;
    }
    action('undo').disabled = playing || history.length === 0;
    action('clear').disabled = playing;
    action('challenges').disabled = playing;
    action('library').disabled = playing || Boolean(challenge);
    action('help').disabled = playing;
    action('trash').disabled = playing;
    action('trash').setAttribute('aria-pressed', String(selected === 'trash'));
    action('run').innerHTML = playing ? `${GLYPHS.stop}<span>Stop</span>` : `${icon('play', 20)}<span>Zkusit</span>`;
    action('run').dataset.state = playing ? 'stop' : 'go';
    action('speed').textContent = `×${speed}`;
    action('speed').setAttribute('aria-label', `Rychlost ×${speed}`);
    challengePanel.hidden = !challenge;
    if (challenge) {
      challengePanel.querySelector('h3').textContent = challenge.name;
      challengePanel.querySelector('p').textContent = challenge.hint;
      const rating = challengePanel.querySelector('.draha-rating');
      rating.innerHTML = earned ? `<div aria-label="${earned} ze 3 hvězd">${stars(earned)}</div>` : '';
      rating.insertAdjacentHTML('beforeend', `<small>3 hvězdy do ${challenge.gold} ${challenge.gold === 1 ? 'dílu' : 'dílů'} · 2 do ${challenge.silver} dílů · 1 za dokončení</small>`);
    }
    draw();
  }

  // The „Hotovo!“ moment: a close-up of the munching hamster on a card and a
  // burst of sparkles, around the card and where the seed was. It stays until
  // the next touch.
  const sparkle = (count, reach) => Array.from({ length: count }, (_, i) => {
    const angle = (i + (i % 2) * 0.35) / count * Math.PI * 2;
    const far = reach * (0.62 + (i * 7 % 5) * 0.11);
    return `<i style="--x:${(Math.cos(angle) * far).toFixed(1)}px;--y:${(Math.sin(angle) * far * 0.8).toFixed(1)}px;--late:${(i % 4) * 70}ms;--size:${10 + (i * 5 % 4) * 4}px"></i>`;
  }).join('');
  function celebrate(on, goalPosition = null) {
    cancelAnimationFrame(cheerFrame);
    if (cheerBox.hidden === !on) return;
    cheerBox.hidden = goalSparks.hidden = !on;
    if (!on) return;
    const goal = course.tiles.find(tile => tile.type === 'goal');
    const cell = grid.offsetWidth / course.cols;
    // beside the course the card keeps clear of the hamster at the seed
    const goalInUpperHalf = goalPosition === null ? goal.y < course.rows / 2 : goalPosition <= 0.5;
    cheerBox.dataset.side = goalInUpperHalf ? 'low' : 'high';
    // on the upright phone it hangs clear of the status strip above it
    if (phone.matches) cheerBox.style.setProperty('--strip', `${feedback.offsetTop + feedback.offsetHeight}px`);
    cheerBox.querySelector('.draha-cheer-stars').innerHTML = challenge ? stars(earned) : '';
    cheerBox.querySelector('.draha-sparks').innerHTML = sparkle(12, Math.max(90, cheerBox.offsetWidth * 0.62));
    goalSparks.style.left = `${(goal.x + 0.5) * cell}px`;
    goalSparks.style.top = `${grid.offsetTop + (goal.y + 0.3) * cell}px`;
    goalSparks.innerHTML = sparkle(10, cell * 0.95);
    const canvas = cheerBox.querySelector('canvas');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let last = -1000;
    const frame = now => {
      if (now - last >= 90) { last = now; paintCheer(canvas, now / 1000); }
      if (!still) cheerFrame = requestAnimationFrame(frame);
    };
    frame(performance.now());
  }

  cheerBox.addEventListener('animationend', event => { if (event.animationName === 'draha-cheer-out') celebrate(false); });

  function stop() {
    cancelAnimationFrame(raf);
    if (run) camera.stop();
    celebrate(false);
    playing = false;
    run = null;
    tick = 0;
  }

  function update(next, message, tile = null) {
    history.push(course);
    if (history.length > 64) history.shift();
    course = next;
    stop();
    earned = 0;
    highlighted = tile;
    say(message);
    refresh();
  }

  function add(tile, previous) {
    if (previous?.fixed) { say('Tenhle díl je pevný.', 'warn'); return false; }
    const base = course.tiles.filter(other => other !== previous);
    const issue = placementProblem({ ...course, tiles: base }, tile, challenge?.limit, challenge?.stock);
    if (issue) { say(issue, 'warn'); return false; }
    update({ ...course, tiles: [...base, tile] }, `${PARTS[tile.type].name} ${PLURAL.has(tile.type) ? 'jsou' : 'je'} na místě.`, tile);
    return true;
  }

  function place(type, x, y, flip) {
    if (!Object.hasOwn(PARTS, type) || !inside(course, x, y) || playing) return false;
    const existing = tileAt(course.tiles, x, y);
    const previous = PARTS[type].end ? course.tiles.find(tile => tile.type === type) : null;
    if (existing && existing !== previous) { say('Tady už je jiný díl.', 'warn'); return false; }
    const tile = { type, x, y, flip: Boolean(flip && PARTS[type].flip) };
    if (flip === undefined && PARTS[type].flip && !inside(course, x, rightRow(tile))) tile.flip = true;
    return add(tile, previous);
  }

  function tap(x, y) {
    const tile = tileAt(course.tiles, x, y);
    if (tile?.fixed) { say('Tenhle díl je pevný.', 'warn'); return; }
    if (selected === 'trash') {
      if (tile) update({ ...course, tiles: course.tiles.filter(other => other !== tile) }, 'Díl je pryč. Ťukni na další, nebo vyber nový díl.');
      else say('Ťukni na díl, který chceš smazat.');
      return;
    }
    if (tile) {
      const part = PARTS[tile.type];
      if (!part.flip) {
        highlighted = tile;
        say(`${part.name} se neotáčí. Můžeš ${FEMININE.has(tile.type) ? 'ji' : 'ho'} přesunout.`);
        showPreview();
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
    if (selected) say(selected === 'trash' ? 'Ťukni na díl, který chceš smazat.'
      : `${PARTS[selected].name}. Ťukni na volné pole.`);
    else say('Vyber díl nebo ho přesuň tahem.');
    refresh();
  }

  function advance(target) {
    if (!playing) return;
    tick = Math.min(run.ticks, target);
    if (tick >= run.ticks) {
      playing = false;
      if (challenge && run.outcome === 'success') {
        earned = starsFor(challenge, partsUsed(course.tiles));
        if (earned > best[challengeIndex]) {
          best[challengeIndex] = earned;
          saveChallengeBest(challengeIndex, earned);
        }
      }
      const finalPosition = camera.finish(run.marker || sampleRun(run, tick));
      say(outcomeText(run), run.outcome === 'success' ? 'good' : 'warn');
      refresh();
      if (run.outcome === 'success') celebrate(true, finalPosition);
    } else {
      camera.follow(sampleRun(run, tick), run.dir, tick);
      if (run.events.some(event => event.type === 'seed' && tick >= event.tick)) say('Křeček si pochutnává na semínku.', 'good');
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
    const planned = planCourse(course);
    if (planned.error) { say(planned.error, 'warn'); draw(); return false; }
    run = planned;
    playing = true;
    earned = 0;
    highlighted = null;
    elapsed = 0;
    lastTime = 0;
    camera.start(sampleRun(run, 0), run.dir);
    say('Křeček zkouší dráhu.');
    refresh();
    raf = requestAnimationFrame(animate);
    return true;
  }

  function targetCell(event) {
    return event.target.closest('.draha-cells button');
  }

  // Chromium can suppress the click immediately after a touch drag. A fresh
  // touch on the board or toolbar still counts if it ends on the same button.
  root.addEventListener('pointerdown', () => { handledTouch = null; celebrate(false); }, { capture: true });
  shell.addEventListener('pointerdown', event => {
    const button = event.target.closest('button');
    if (event.pointerType === 'touch' && event.isPrimary && button && !button.disabled && !button.matches('.draha-map')) {
      touchTap = { button, id: event.pointerId, x: event.clientX, y: event.clientY };
    }
  });
  shell.addEventListener('pointermove', event => {
    if (touchTap?.id === event.pointerId
      && Math.hypot(event.clientX - touchTap.x, event.clientY - touchTap.y) >= DRAG_SLOP) touchTap = null;
  });
  shell.addEventListener('pointercancel', event => {
    if (touchTap?.id === event.pointerId) touchTap = null;
  });
  shell.addEventListener('pointerup', event => {
    if (touchTap?.id !== event.pointerId) return;
    const { button, x, y } = touchTap;
    touchTap = null;
    if (Math.hypot(event.clientX - x, event.clientY - y) >= DRAG_SLOP) return;
    if (document.elementFromPoint(event.clientX, event.clientY)?.closest('button') !== button) return;
    handledTouch = { id: event.pointerId, button };
    button.click();
  });
  root.addEventListener('click', event => {
    if (!handledTouch || !event.isTrusted || !event.detail) return;
    const sameTouch = event.pointerType
      ? event.pointerType === 'touch' && event.pointerId === handledTouch.id
      : event.target.closest('button') === handledTouch.button;
    if (sameTouch) {
      handledTouch = null;
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, { capture: true });

  grid.addEventListener('pointerdown', event => {
    const cell = targetCell(event);
    if (!cell || playing || !event.isPrimary || event.button !== 0 || drag) return;
    ignoreClick = false;
    if (selected === 'trash') return;
    const { x, y } = coord(cell);
    const tile = tileAt(course.tiles, x, y);
    if (!tile || tile.fixed) return;
    drag = { cell, tile, x: event.clientX, y: event.clientY, id: event.pointerId, moved: false };
    cell.setPointerCapture(event.pointerId);
  });

  function dropTarget(event) {
    return document.elementFromPoint(event.clientX, event.clientY)?.closest('.draha-cells button');
  }

  grid.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < DRAG_SLOP) return;
    drag.moved = true;
    shell.classList.add('draha-dragging');
    drag.over?.classList.remove('draha-drop');
    drag.over = dropTarget(event);
    drag.over?.classList.add('draha-drop');
  });

  function clearDrag() {
    drag?.over?.classList.remove('draha-drop');
    shell.classList.remove('draha-dragging');
    drag = null;
  }

  function endDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const { cell, tile, moved } = drag;
    const target = dropTarget(event);
    clearDrag();
    if (!moved || event.type === 'pointercancel') return;
    ignoreClick = true;
    if (target && target !== cell) {
      const origin = coord(cell);
      const end = coord(target);
      add({ ...tile, x: end.x, y: tile.y + end.y - origin.y }, tile);
    } else if (!target && document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-action="trash"]')) {
      update({ ...course, tiles: course.tiles.filter(other => other !== tile) }, 'Díl je pryč.');
    } else if (!target) {
      say('Přesuň díl na jiné pole nebo na tlačítko Smazat díl.', 'warn');
    }
  }

  grid.addEventListener('pointerup', endDrag);
  grid.addEventListener('pointercancel', endDrag);
  grid.addEventListener('click', event => {
    const cell = targetCell(event);
    if (ignoreClick && event.detail) { ignoreClick = false; return; }
    if (!cell || playing) return;
    const { x, y } = coord(cell);
    const keyboard = event.isTrusted && !event.detail;
    if (keyboard || !camera.zoomForTap(x, y)) tap(x, y);
  });

  grid.addEventListener('focusin', event => {
    const cell = targetCell(event);
    if (!cell) return;
    for (const button of cells) button.tabIndex = button === cell ? 0 : -1;
    if (cell.matches(':focus-visible')) {
      const { x, y } = coord(cell);
      camera.reveal(x, y);
    }
  });

  grid.addEventListener('keydown', event => {
    const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const delta = directions[event.key];
    const cell = targetCell(event);
    if (!cell || !delta) return;
    event.preventDefault();
    const { x, y } = coord(cell);
    const [dx, dy] = delta;
    const nextX = x + dx;
    const nextY = y + dy;
    if (!inside(course, nextX, nextY)) return;
    camera.reveal(nextX, nextY);
    cells[nextY * course.cols + nextX].focus({ preventScroll: true });
  });

  document.addEventListener('keydown', event => {
    if (!active || root.querySelector('dialog[open]')) return;
    if (event.ctrlKey || event.metaKey || event.altKey || !['+', '-', '−'].includes(event.key)) return;
    event.preventDefault();
    camera.zoomBy(event.key === '+' ? 1.28 : 1 / 1.28);
  });

  palette.addEventListener('click', event => {
    const button = event.target.closest('[data-part]');
    if (!button || playing) return;
    if (remaining(button.dataset.part) === 0) {
      // (the class stays after the shake until the button changes: a slow device still sees it)
      button.classList.remove('draha-shake');
      void button.offsetWidth;   // lets the shake start again on a second tap
      button.classList.add('draha-shake');
      say('Tohle jsi všechno použil.');
      return;
    }
    choose(button.dataset.part);
  });

  action('back').addEventListener('click', back);
  action('library').addEventListener('click', library.show);
  action('help').addEventListener('click', () => helpDialog.showModal());
  action('run').addEventListener('click', () => {
    if (!playing) { tryCourse(); return; }
    stop();
    say('Zastaveno. Uprav dráhu a zkus to znovu.');
    refresh();
  });
  action('note').addEventListener('click', () => foldNote(!noteOpen));
  action('speed').addEventListener('click', () => { speed = speed === 1 ? 2 : 1; refresh(); });
  action('trash').addEventListener('click', () => choose('trash'));
  action('undo').addEventListener('click', () => {
    if (!history.length || playing) return;
    stop();
    course = history.pop();
    earned = 0;
    highlighted = null;
    say('Poslední změna je zpět.');
    refresh();
  });
  action('clear').addEventListener('click', () => {
    dialog.returnValue = '';
    dialog.showModal();
  });
  dialog.addEventListener('close', () => {
    if (dialog.returnValue === 'clear') update(challenge ? challengeCourse(challenge) : emptyCourse(course), 'Dráha je prázdná. Tlačítkem Zpět ji vrátíš.');
  });

  function selectChallenge(index) {
    const next = CHALLENGES[index];
    if (!next && !challenge) return;
    if (!challenge) freeDraft = { course, history: [...history] };
    challenge = next || null;
    challengeIndex = next ? index : -1;
    course = next ? challengeCourse(next) : freeDraft.course;
    history.splice(0, history.length, ...(next ? [] : freeDraft.history));
    if (!next) freeDraft = null;
    stop();
    earned = 0;
    highlighted = null;
    selected = null;
    if (active) camera.setField(course, true);
    say(next ? 'Postav cestu od domečku k semínku.' : 'Vyber díl a ťukni na volné pole.');
    refresh();
  }

  action('challenges').addEventListener('click', () => {
    const list = challengeDialog.querySelector('.draha-challenge-list');
    list.innerHTML = `<button data-challenge="-1" type="button" aria-pressed="${!challenge}">Volná stavba</button>`
      + CHALLENGES.map((item, index) => {
        const locked = index >= 7 && !best[index - 1] && !best[index];
        return `<button type="button" data-challenge="${index}" aria-pressed="${index === challengeIndex}" ${locked ? 'disabled' : ''}>
          <span><b>${index + 1}. ${item.name}</b><small>Nejvýš ${item.limit} ${item.limit === 1 ? 'díl' : item.limit < 5 ? 'díly' : 'dílů'}</small></span>
          ${locked ? `<span class="draha-best" aria-label="Dokonči předchozí výzvu">${icon('lock', 18)}</span>`
            : `<span class="draha-best" aria-label="${best[index] || 0} ze 3 hvězd">${stars(best[index] || 0)}</span>`}
        </button>`;
      }).join('');
    challengeDialog.showModal();
    list.querySelector('[aria-pressed="true"]')?.focus();
  });
  challengeDialog.addEventListener('click', event => {
    const button = event.target.closest('[data-challenge]');
    if (!button || button.disabled) return;
    const index = Number(button.dataset.challenge);
    if (index !== challengeIndex) selectChallenge(index);
    challengeDialog.close();
  });

  new ResizeObserver(() => {
    if (active) camera.setField(course);
  }).observe(viewport);
  new ResizeObserver(draw).observe(scene);
  // GPU reset: every canvas and every cached part or fur sprite comes back blank.
  // The event does not bubble, so it is caught on the way down; paint all anew, once.
  let repaint = 0;
  for (const type of ['contextlost', 'contextrestored']) {
    root.addEventListener(type, () => {
      cancelAnimationFrame(repaint);
      repaint = requestAnimationFrame(() => {
        flushSprites();
        flushCourseArt();
        for (const [part, button] of paletteButtons) paintIcon(button.firstElementChild, part);
        fillHelp(helpDialog);
        preview.dataset.shows = '?';
        mappedCourse = null;
        refresh();
      });
    }, true);
  }
  say('Vyber díl a ťukni na volné pole.');
  refresh();

  function setCourse(course, message = 'Dráha je připravená.') {
    if (challenge || playing) return false;
    const next = normalizeCourse(course);
    if (!next) return false;
    update(next, message);
    if (active) camera.setField(course, true);
    return true;
  }

  return {
    show() {
      active = true;
      camera.setField(course, true);
      refresh();
      // The hamster blinks and twitches its whiskers while it waits.
      clearInterval(idleTimer);
      idleTimer = setInterval(() => { if (!playing) draw(); }, 110);
      if (!registeringOffline && 'serviceWorker' in navigator) {
        registeringOffline = true;
        navigator.serviceWorker.register(new URL('../draha-offline.js', import.meta.url))
          .catch(() => { registeringOffline = false; });
      }
    },
    hide() {
      active = false;
      camera.stop();
      clearInterval(idleTimer);
      stop();
      for (const button of paletteButtons.values()) button.classList.remove('draha-shake');
      for (const modal of [dialog, challengeDialog, libraryDialog, helpDialog]) if (modal.open) modal.close();
    },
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
          cols: course.cols, rows: course.rows, tiles: course.tiles.map(tile => ({ ...tile })), playing, tick, speed, challenge: challengeIndex, stars: earned,
          phase: run ? sampleRun(run, tick).pose : 'edit',
          pose: hamsterPose(run, tick, course),
          outcome: !playing ? run?.outcome : null,
          reason: !playing ? run?.reason : null,
          trace: run ? run.events.filter(event => event.tick <= tick).map(event => ({ ...event })) : [],
          activePart: highlighted ? tileId(highlighted) : null,
          cheer: !cheerBox.hidden,
        };
      },
    },
  };
}
