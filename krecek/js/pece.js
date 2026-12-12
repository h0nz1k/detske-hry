import { isMuted, sfx, toggleMute, unlockAudio } from './audio.js';
import { icon } from './icons.js';
import { loadProgress, saveProgress } from './storage.js';
import { GREY_VARIANT } from './texts.js';
import { CARE_KEY, advanceCare, careAction, describeCare, newCare, recordEquipment, restoreCare } from './pece-model.js';
import { ACTIONS, ACTIVITY_LABELS, EQUIPMENT, NEEDS } from './pece-texts.js';
import { paintCare } from './pece-scene.js';

const PANELS = {
  food: { label: 'Krmení', title: 'Co si dá Semínko?', icon: 'seed', actions: ['seeds', 'veggies', 'treat'] },
  water: { label: 'Voda', icon: 'drop' },
  clean: { label: 'Úklid', title: 'Co uklidíme?', icon: 'bedding', actions: ['bedding', 'toilet'] },
  play: { label: 'Hraní', title: 'Co podnikneme?', icon: 'heart', actions: ['pet', 'wheel', 'roam', 'trick', 'rest', 'wake'] },
  shop: { label: 'Vybavení', title: 'Vybavení klece', icon: 'bag' },
  journal: { label: 'Deníček', title: 'Semínkův deníček', icon: 'album' },
  reset: { title: 'Začít péči od začátku?' },
};
const timeFormat = new Intl.DateTimeFormat('cs', { hour: '2-digit', minute: '2-digit' });
const dateFormat = new Intl.DateTimeFormat('cs', { day: 'numeric', month: 'numeric' });
const button = (key, value, label, art = '') => `<button type="button" class="pece-btn" data-${key}="${value}">${art}${label}</button>`;

function readCare(now) {
  try {
    return restoreCare(JSON.parse(localStorage.getItem(CARE_KEY)), now);
  } catch {
    return newCare(now);
  }
}

function saveCare(state) {
  try {
    localStorage.setItem(CARE_KEY, JSON.stringify(state));
  } catch { /* Continue the visit in memory when storage is unavailable. */ }
}

function equipmentOf(progress) {
  return Array.isArray(progress.peceEquipment)
    ? progress.peceEquipment.filter(id => Object.hasOwn(EQUIPMENT, id))
    : [];
}

function when(at, now) {
  if (at === null) return 'Zatím žádná';
  const date = new Date(at);
  const day = date.toDateString() === new Date(now).toDateString() ? 'Dnes' : dateFormat.format(date);
  return `${day} ${timeFormat.format(date)}`;
}

export function createCareMode(root, onBack) {
  root.innerHTML = `
    <div class="pece-layout">
      <header class="pece-header" data-probe>
        <button type="button" class="pece-btn pece-square" data-back aria-label="Zpět na titul">${icon('back')}</button>
        <h1>Semínko</h1>
        <div class="pece-last">
          <span>Poslední péče</span>
          <time data-last>Zatím žádná</time>
        </div>
        <button type="button" class="pece-btn pece-square" data-mute></button>
      </header>
      <section class="pece-needs" aria-label="Potřeby" data-probe>
        ${Object.entries(NEEDS).map(([id, need]) => `
          <div class="pece-need" data-need="${id}" title="${need.help}">
            <span class="pece-need-name">${icon(need.icon, 21)}${need.label}</span>
            <meter min="0" max="100" low="30" high="60" optimum="100" aria-label="${need.help}"></meter>
            <span class="pece-value"></span>
          </div>`).join('')}
      </section>
      <section class="pece-home" aria-label="Semínkova klec" data-probe>
        <div class="pece-status">
          <div class="pece-period" data-period data-scene-probe></div>
          <div class="pece-current" data-scene-probe>
            <b data-activity></b><span data-mood></span>
          </div>
        </div>
        <div class="pece-playfield" data-scene-probe>
          <canvas aria-hidden="true"></canvas>
          <button type="button" class="pece-hamster" aria-label="Semínko, pohladit"></button>
        </div>
        <div class="pece-speech" data-scene-probe>
          <p class="pece-bubble" role="status"></p>
        </div>
      </section>
      <nav class="pece-actions" aria-label="Činnosti" data-probe>
        ${Object.entries(PANELS).filter(([, panel]) => panel.label).map(([id, panel]) =>
          button(id === 'water' ? 'action' : 'panel', id, panel.label, icon(panel.icon, 24))).join('')}
      </nav>
    </div>
    <dialog class="pece-dialog" aria-labelledby="pece-dialog-title">
      <div class="pece-dialog-head">
        <h2 id="pece-dialog-title"></h2>
        <button type="button" class="pece-btn pece-square" data-close aria-label="Zavřít">${icon('back')}</button>
      </div>
      <div class="pece-dialog-body"></div>
    </dialog>`;

  const find = selector => root.querySelector(selector);
  const canvas = find('canvas');
  const hit = find('.pece-hamster');
  const last = find('[data-last]');
  const period = find('[data-period]');
  const activity = find('[data-activity]');
  const mood = find('[data-mood]');
  const bubble = find('.pece-bubble');
  const back = find('[data-back]');
  const mute = find('[data-mute]');
  const dialog = find('dialog');
  const body = find('.pece-dialog-body');
  const close = find('[data-close]');
  const meters = [...root.querySelectorAll('[data-need]')].map(element => ({
    element, meter: element.querySelector('meter'), value: element.querySelector('.pece-value'),
  }));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let fixedNow = null;
  let state;
  let view;
  let lastRefresh = 0;
  let equipment = [];
  let page = '';
  let timer = 0;
  let showing = false;
  let speech = null;
  let gesture = null;
  let dragged = false;
  const now = () => fixedNow ?? Date.now();

  function refresh(at = now()) {
    state = advanceCare(state, at);
    const view = describeCare(state, at);
    if (period.dataset.phase !== view.phase.label) {
      period.dataset.phase = view.phase.label;
      period.innerHTML = `${icon(view.phase.icon, 24)}<span><b>${view.phase.label}</b><time></time></span>`;
    }
    const clock = period.querySelector('time');
    const localTime = timeFormat.format(at);
    if (clock.textContent !== localTime) clock.textContent = clock.dateTime = localTime;
    activity.textContent = ACTIVITY_LABELS[view.activity];
    activity.dataset.activity = view.activity;
    mood.textContent = view.mood;
    mood.classList.toggle('pece-sad', view.sad);
    last.textContent = when(state.lastCareAt, at);
    if (state.lastCareAt === null) last.removeAttribute('datetime');
    else last.dateTime = new Date(state.lastCareAt).toISOString();
    const asleep = view.activity === 'sleeping';
    hit.setAttribute('aria-label', asleep ? 'Semínko, jemně probudit' : 'Semínko, pohladit');
    const hint = view.sad ? 'Péče mi udělá dobře.' : asleep
      ? 'Tahem pohladíš. Ťuknutím probudíš.' : 'Pohlaď mě tahem po kožíšku.';
    const line = speech && performance.now() < speech.until ? speech.line : hint;
    if (bubble.textContent !== line) bubble.textContent = line;
    for (const { element, meter, value } of meters) {
      const amount = Math.round(state.needs[element.dataset.need]);
      if (Number(value.dataset.amount) === amount) continue;
      value.dataset.amount = amount;
      value.textContent = `${amount} %`;
      meter.value = amount;
      element.dataset.low = String(amount < 30);
    }
    return view;
  }

  function draw(force = true) {
    const time = performance.now();
    if (force || time - lastRefresh >= 500) {
      view = refresh();
      lastRefresh = time;
    }
    paintCare(canvas, hit, state, view, equipment, reducedMotion.matches ? 1 : time / 1000);
  }

  function say(line) {
    const time = performance.now();
    // A series of fast taps keeps its first line long enough to finish reading.
    if (!speech || time - speech.start >= 2200) speech = { line, start: time, until: time + 6500 };
  }

  function doAction(name) {
    state ??= readCare(now());
    const result = careAction(state, name, now());
    state = result.state;
    if (!result.line) return false;
    saveCare(state);
    say(result.line);
    sfx(ACTIONS[name].sound);
    if (showing) draw();
    return true;
  }

  function syncMute() {
    mute.innerHTML = icon(isMuted() ? 'soundOff' : 'soundOn', 24);
    mute.setAttribute('aria-label', isMuted() ? 'Zapnout zvuk' : 'Vypnout zvuk');
  }

  function shopContent() {
    const progress = loadProgress();
    equipment = equipmentOf(progress);
    body.innerHTML = `
      <p class="pece-balance">${icon('coin')} Mince z hlavní hry <b data-balance>${Number(progress.coins) || 0}</b></p>
      <ul class="pece-shop-list">${Object.entries(EQUIPMENT).map(([id, item]) => `
        <li>
          <div class="pece-item">${icon(item.icon, 28)}<div><b>${item.label}</b><p>${item.detail}</p></div></div>
          ${equipment.includes(id) ? '<span class="pece-owned">V kleci</span>'
            : button('buy', id, `Koupit za ${item.price}`, icon('coin', 18))}
        </li>`).join('')}</ul>
      <p class="pece-feedback" role="status"></p>`;
  }

  function journalContent() {
    body.innerHTML = `
      <p class="pece-friendship">${icon('heart', 24)} Přátelství <b>Úroveň ${describeCare(state, now()).friendshipLevel}</b></p>
      <ol class="pece-journal-list" tabindex="0" aria-label="Zápisky"></ol>
      ${button('panel', 'reset', 'Začít znovu', icon('retry', 20))}`;
    const list = body.querySelector('ol');
    if (!state.journal.length) {
      const empty = document.createElement('li');
      empty.textContent = 'První příhoda se tu objeví po péči.';
      list.append(empty);
    }
    for (const entry of state.journal) {
      const row = document.createElement('li');
      const time = document.createElement('time');
      const line = document.createElement('p');
      time.dateTime = new Date(entry.at).toISOString();
      time.textContent = when(entry.at, now());
      line.textContent = entry.line;
      row.append(time, line);
      list.append(row);
    }
  }

  function openPanel(name) {
    const panel = PANELS[name];
    page = name;
    dialog.dataset.panel = name;
    find('#pece-dialog-title').textContent = panel.title;
    if (panel.actions) {
      const asleep = describeCare(state, now()).activity === 'sleeping';
      body.innerHTML = `<div class="pece-options">${panel.actions.filter(id => id !== 'wake' || asleep).map(id => {
        const action = ACTIONS[id];
        return button('action', id, action.label, icon(action.icon));
      }).join('')}</div>`;
    } else if (name === 'shop') shopContent();
    else if (name === 'journal') journalContent();
    else {
      body.innerHTML = `
        <p>Potřeby, přátelství, deníček a vybavení se vrátí na začátek. Mince a postup v hlavní hře ti zůstanou.</p>
        <div class="pece-options">
          ${button('panel', 'journal', 'Zrušit')}
          ${button('confirm', 'reset', 'Ano, začít znovu')}
        </div>
        <p class="pece-feedback" role="status"></p>`;
    }
    body.scrollTop = 0;
    if (!dialog.open) dialog.showModal();
    close.focus();
  }

  function buy(id) {
    const progress = loadProgress();
    const owned = equipmentOf(progress);
    const item = EQUIPMENT[id];
    if (owned.includes(id)) return;
    const coins = Number(progress.coins) || 0;
    if (coins < item.price) {
      find('.pece-feedback').textContent = `Potřebuješ ještě ${item.price - coins} mincí.`;
      return;
    }
    progress.coins = coins - item.price;
    progress.peceEquipment = [...owned, id];
    // Balance and ownership share one storage write, so they cannot get out of step.
    if (!saveProgress(progress)) {
      find('.pece-feedback').textContent = 'Nákup se nepodařilo uložit.';
      return;
    }
    const result = recordEquipment(state, id, now());
    state = result.state;
    saveCare(state);
    shopContent();
    close.focus();
    say(result.line);
    sfx('toy');
    draw();
  }

  function reset() {
    const progress = loadProgress();
    if (Object.hasOwn(progress, 'peceEquipment')) {
      delete progress.peceEquipment;
      if (!saveProgress(progress)) return false;
    }
    state = newCare(now());
    saveCare(state);
    equipment = [];
    speech = null;
    if (dialog.open) dialog.close();
    if (showing) draw();
    return true;
  }

  root.addEventListener('click', event => {
    const target = event.target.closest('button');
    if (!target || target === hit) return;
    unlockAudio();
    const { action, panel, buy: item, confirm } = target.dataset;
    if (target === mute) {
      toggleMute();
      syncMute();
    } else if (target === close) dialog.close();
    else if (target.hasAttribute('data-back')) onBack();
    else if (action) {
      if (dialog.open) dialog.close();
      doAction(action);
    } else if (panel) openPanel(panel);
    else if (item) buy(item);
    else if (confirm && !reset()) find('.pece-feedback').textContent = 'Péči se nepodařilo obnovit.';
  });

  hit.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    dragged = false;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
    hit.setPointerCapture(event.pointerId);
  });
  hit.addEventListener('pointermove', event => {
    if (gesture?.id !== event.pointerId || dragged) return;
    if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) < 14) return;
    dragged = true;
    unlockAudio();
    doAction('pet');
  });
  const endGesture = event => {
    if (gesture?.id === event.pointerId) gesture = null;
  };
  hit.addEventListener('pointerup', endGesture);
  hit.addEventListener('pointercancel', endGesture);
  hit.addEventListener('lostpointercapture', endGesture);
  hit.addEventListener('click', event => {
    if (dragged && event.detail) return;
    unlockAudio();
    doAction(describeCare(state, now()).activity === 'sleeping' ? 'wake' : 'pet');
  });

  const resize = new ResizeObserver(() => { if (showing) draw(); });
  resize.observe(canvas);
  document.addEventListener('visibilitychange', () => {
    if (showing && !document.hidden) draw();
  });
  window.addEventListener('storage', event => {
    if (!showing) return;
    if (event.key === CARE_KEY || event.key === null) {
      state = readCare(now());
      if (dialog.open && page === 'journal') journalContent();
    }
    const progress = loadProgress();
    equipment = equipmentOf(progress);
    if (dialog.open && page === 'shop') shopContent();
    draw();
  });

  window.__pece = {
    key: CARE_KEY,
    get state() {
      const at = now();
      const current = advanceCare(state ?? readCare(at), at);
      const progress = loadProgress();
      return structuredClone({
        ...current, ...describeCare(current, at), name: 'Semínko', variant: GREY_VARIANT,
        equipment: equipmentOf(progress), coins: progress.coins,
      });
    },
    setNow(at) {
      fixedNow = at === null ? null : Number(at);
      if (showing) draw();
      return this.state;
    },
    advance(ms) { return this.setNow(now() + ms); },
    action: doAction,
    reset,
  };

  return {
    show() {
      clearInterval(timer);
      state = readCare(now());
      saveCare(state);
      equipment = equipmentOf(loadProgress());
      showing = true;
      speech = null;
      syncMute();
      draw();
      back.focus();
      timer = setInterval(() => { if (!document.hidden) draw(false); }, 70);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register(new URL('../draha-offline.js', import.meta.url)).catch(() => {});
      }
    },
    hide() {
      showing = false;
      clearInterval(timer);
      if (dialog.open) dialog.close();
    },
  };
}
