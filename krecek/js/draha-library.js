import { normalizeCourse } from './draha-physics.js';
import { paintBoard } from './draha-art.js';

const KEY = 'krecek_draha_v1';
const SLOTS = 6;
const MAX_NAME = 28;
const defaultName = index => `Dráha ${index + 1}`;

function read() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    if (data && typeof data === 'object') return data;
  } catch { /* use empty slots when storage is unavailable or invalid */ }
  return {};
}

function write(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

function readSlot(data, index) {
  if (!Array.isArray(data.courses)) return null;
  const entry = data.courses[index];
  const tiles = normalizeCourse(entry?.tiles);
  if (!tiles) return null;
  const name = typeof entry.name === 'string' ? entry.name.trim().slice(0, MAX_NAME) : '';
  return { name: name || defaultName(index), tiles };
}

function saveSlot(index, course) {
  const data = read();
  const courses = Array.from({ length: SLOTS }, (_, slot) => readSlot(data, slot));
  courses[index] = course;
  return write({ ...data, courses });
}

export function challengeBest(index) {
  const stars = read().best?.[index];
  return Number.isInteger(stars) && stars >= 0 && stars <= 3 ? stars : 0;
}

export function saveChallengeBest(index, stars) {
  const data = read();
  const best = { ...data.best, [index]: Math.max(challengeBest(index), stars) };
  write({ ...data, best });
}

export function createCourseLibrary(dialog, getCourse, loadCourse) {
  dialog.setAttribute('aria-labelledby', 'draha-library-title');
  dialog.innerHTML = `
    <form method="dialog">
      <h3 id="draha-library-title">Moje dráhy</h3>
      <p class="draha-library-note">Šest míst v tomto prohlížeči.</p>
      <div class="draha-library-grid"></div>
      <p class="draha-library-status" role="status"></p>
      <div class="draha-dialog-actions"><button value="close">Zavřít</button></div>
    </form>`;

  const grid = dialog.querySelector('.draha-library-grid');
  const status = dialog.querySelector('.draha-library-status');

  function render() {
    const data = read();
    grid.replaceChildren();
    for (let index = 0; index < SLOTS; index++) {
      const course = readSlot(data, index);
      const card = document.createElement('section');
      card.className = 'draha-slot';
      card.dataset.slot = index;
      if (course) {
        card.innerHTML = `
          <canvas aria-hidden="true"></canvas>
          <input type="text" maxlength="${MAX_NAME}" aria-label="Název dráhy ${index + 1}" autocomplete="off">
          <div class="draha-slot-actions">
            <button type="button" data-load-slot="${index}">Otevřít</button>
            <button type="button" data-save-slot="${index}">Přepsat</button>
          </div>`;
        const input = card.querySelector('input');
        input.value = course.name;
        input.addEventListener('change', () => {
          const latest = readSlot(read(), index);
          if (!latest) return;
          const name = input.value.trim() || defaultName(index);
          if (saveSlot(index, { ...latest, name })) {
            input.value = name;
            status.textContent = 'Název je uložený.';
          } else {
            input.value = latest.name;
            status.textContent = 'Název se nepodařilo uložit.';
          }
        });
        input.addEventListener('keydown', event => {
          if (event.key === 'Enter') { event.preventDefault(); input.blur(); }
        });
      } else {
        card.innerHTML = `
          <div class="draha-slot-empty">Volné místo</div>
          <button type="button" data-save-slot="${index}" aria-label="Uložit na místo ${index + 1}">Uložit sem</button>`;
      }
      grid.append(card);
      if (course) paintBoard(card.querySelector('canvas'), course.tiles, { mini: true });
    }
  }

  grid.addEventListener('click', event => {
    const load = event.target.closest('[data-load-slot]');
    const save = event.target.closest('[data-save-slot]');
    if (load) {
      const course = readSlot(read(), Number(load.dataset.loadSlot));
      if (course && loadCourse(course.tiles, course.name)) dialog.close();
      else status.textContent = 'Dráhu se nepodařilo otevřít.';
    }
    if (save) {
      const index = Number(save.dataset.saveSlot);
      const previous = readSlot(read(), index);
      const name = previous?.name || defaultName(index);
      if (!saveSlot(index, { name, tiles: normalizeCourse(getCourse()) })) {
        status.textContent = 'Dráhu se nepodařilo uložit.';
        return;
      }
      render();
      status.textContent = `${name} je uložená.`;
      grid.querySelector(`[data-slot="${index}"] input`).focus();
    }
  });

  return {
    show() {
      status.textContent = '';
      dialog.showModal();
      render();
      dialog.querySelector('button').focus();
    },
  };
}
