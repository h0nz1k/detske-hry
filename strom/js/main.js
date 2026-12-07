// Nakresli si vánoční strom: screens, levels flow, gallery, chest, dialogs
import { hydrateIcons, icon } from './icons.js';
import { h, ic, toast, hideToast, modal, confirmDlg } from './ui.js';
import { sfx, setMuted, isMuted, unlockAudio } from './audio.js';
import { loadProgress, saveProgress, resetProgress, loadGallery, saveGallery, loadWip, saveWip, clearWip, GALLERY_MAX } from './storage.js';
import { ORN, BGS, shopItems } from './catalog.js';
import { TREES, SCENE_W, SCENE_H, drawTree, drawBgStatic, treeTip } from './trees.js';
import { newScene, sceneToCanvas, thumbnail, ornPreview, garlandPreview, lightsPreview } from './render.js';
import { LEVELS, levelTargetScene } from './levels.js';
import { E, initEditor, openEditor, closeEditor, undo, redo, setTree, setBg, toggleDark, toggleSnow, clearAll, refreshOptions, useOwnTreeBrush, toPage, setTool } from './editor.js';
import { startHand, stopHand } from './hint.js';

const $ = id => document.getElementById(id);
let progress = loadProgress();
let gallery = loadGallery();
const run = { screen: 'title', fails: 0, late: false, timeLeft: 0, timer: 0, galId: null, wipTimer: 0 };

const owned = id => (ORN[id] && !ORN[id].cost) || progress.owned.includes(id);

/* ───────────── screens ───────────── */

function show(name) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === 'scr-' + name));
  run.screen = name;
  if (name !== 'editor') { closeEditor(); stopTimer(); stopHand(); }
  if (name === 'levels') renderLevels();
  if (name === 'gallery') renderGallery();
  if (name === 'shop') renderShop();
  if (name === 'title') renderTitle();
  document.querySelectorAll('[data-flakes]').forEach(el => { el.textContent = progress.flakes; });
}

function renderTitle() {
  $('btn-mute').replaceChildren(ic(isMuted() ? 'mute' : 'sound'), h('span', null, isMuted() ? 'Zvuk je vypnutý' : 'Zvuk je zapnutý'));
}

function starsRow(n, cls = '') {
  return h('span', { class: 'stars ' + cls }, [1, 2, 3].map(i => h('span', { class: 'star' + (i <= n ? ' on' : ''), html: icon('star') })));
}

function renderLevels() {
  const cols = ['#e5484d', '#f2b632', '#4a90e2', '#3fae5a', '#f58fb8', '#9b6bdf', '#35c2c1', '#f5893b'];
  $('level-grid').replaceChildren(...LEVELS.map(l => {
    const open = l.n <= progress.unlocked;
    return h('button', {
      class: 'lv' + (open ? '' : ' locked'), data: { level: l.n }, style: `--c:${cols[(l.n - 1) % cols.length]}`,
      'aria-label': `Úroveň ${l.n}: ${l.name}` + (open ? '' : ' (zamčeno)'),
      onclick: () => {
        if (open) { sfx.tap(); startLevel(l.n); } else { sfx.hint(); toast('Nejdřív dokonči úroveň ' + progress.unlocked + '.'); }
      },
    },
    h('span', { class: 'ball' }, open ? String(l.n) : h('span', { class: 'ico', html: icon('lock') })),
    h('span', { class: 'lv-name' }, l.name),
    starsRow(progress.stars[l.n] || 0));
  }));
}

/* ───────────── editor: shared ───────────── */

function validScene(s) {
  return s && Array.isArray(s.objs) && Array.isArray(s.paint) && TREES[s.tree] ? s : null;
}

function updateDarkBtn() {
  $('btn-dark').classList.toggle('on', !!E.scene.dark);
}

function onChanged() {
  updateTask();
  if (E.mode === 'free') {
    clearTimeout(run.wipTimer);
    run.wipTimer = setTimeout(() => saveWip(E.scene), 600);
  }
}

function startFree(scene, galId = null) {
  run.galId = galId;
  const wip = validScene(scene) || validScene(loadWip());
  $('ed-title').textContent = 'Volné kreslení';
  $('task').hidden = true;
  show('editor');
  openEditor({ mode: 'free', scene: wip || newScene('smrk', 'room') });
  updateDarkBtn();
  if (!wip) treeSheet(true);
}

/* ───────────── levels flow ───────────── */

function stopTimer() { clearInterval(run.timer); run.timer = 0; }

function fmtTime(s) { return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

function startLevel(n) {
  const L = LEVELS[n - 1];
  if (!L) return;
  Object.assign(run, { fails: 0, late: false, galId: null });
  hideToast();
  $('ed-title').textContent = `${n}. ${L.name}`;
  show('editor');
  openEditor({ mode: 'level', level: L, scene: newScene(L.tree, 'room') });
  updateDarkBtn();
  $('task').hidden = false;
  $('task-text').textContent = L.task;
  $('task-bonus').replaceChildren(h('span', { class: 'ico', html: icon('star') }), 'Navíc: ' + L.bonus[0]);
  const tb = $('task-target');
  tb.hidden = !L.target;
  if (L.target) {
    const cv = sceneToCanvas(levelTargetScene(L), 0.12);
    tb.replaceChildren(cv, h('span', { class: 'zoom' }, 'vzor'));
  }
  stopTimer();
  $('task-timer').hidden = !L.time;
  if (L.time) {
    run.timeLeft = L.time;
    $('task-timer').textContent = fmtTime(run.timeLeft);
    run.timer = setInterval(() => {
      if (document.querySelector('.modal-back')) return;
      run.timeLeft = Math.max(0, run.timeLeft - 1);
      $('task-timer').textContent = fmtTime(run.timeLeft);
      if (!run.timeLeft) {
        stopTimer(); run.late = true;
        $('task-timer').textContent = 'v klidu';
        toast('Čas doběhl, ale nic se neděje. Dokonči stromek v klidu.', 4200);
      }
    }, 1000);
  }
  updateTask();
  if (L.tut) startHand(tutStep); else stopHand();
}

function updateTask() {
  const L = E.level;
  if (E.mode !== 'level' || !L) return;
  const res = L.check(E.scene);
  $('task-prog').textContent = `${Math.min(res.done, res.total)} / ${res.total}`;
  $('task-prog').classList.toggle('done', res.done >= res.total);
  $('btn-check').classList.toggle('ready', res.done >= res.total);
  const b = $('task-budget');
  b.hidden = !L.budget;
  if (L.budget) {
    const used = t => E.scene.objs.filter(o => o.t === t).length;
    b.textContent = `ozdoby ${used('o')}/${L.budget.o}` + (L.budget.g ? `, řetěz ${used('g')}/${L.budget.g}` : '');
  }
}

function showTarget() {
  const L = E.level;
  if (!L || !L.target) return;
  let close = null;
  close = modal(h('div', { class: 'dlg' },
    h('h3', { class: 'dlg-title' }, 'Vzor'),
    h('div', { class: 'target-big' }, sceneToCanvas(levelTargetScene(L), 0.5)),
    h('div', { class: 'dlg-btns' }, h('button', { class: 'btn btn-green', onclick: () => close() }, 'Rozumím'))));
}

const NEAR = ['Skoro to máš!', 'Ještě kousek!', 'Už to bude!'];

function checkLevel() {
  const L = E.level;
  if (!L) return;
  const res = L.check(E.scene);
  if (res.done >= res.total) { completeLevel(false); return; }
  run.fails++;
  sfx.hint();
  let close = null;
  close = modal(h('div', { class: 'dlg hint-dlg' },
    h('h3', { class: 'dlg-title' }, NEAR[(run.fails - 1) % NEAR.length]),
    h('p', { class: 'dlg-text' }, res.hint || 'Zkus ještě něco přidat.'),
    h('div', { class: 'dlg-btns' }, h('button', { class: 'btn btn-green', id: 'hint-ok', onclick: () => close() }, 'Zkusím to'))));
}

function completeLevel(forced) {
  const L = E.level;
  if (!L) return;
  stopTimer(); stopHand();
  const bonusOk = forced || (L.bonus[1] ? !!L.bonus[1](E.scene) : !run.late);
  const first = forced || run.fails === 0;
  const stars = 1 + (bonusOk ? 1 : 0) + (first ? 1 : 0);
  const prev = progress.stars[L.n] || 0;
  const gain = prev ? Math.max(0, stars - prev) * 5 + (stars <= prev ? 1 : 0) : 5 + stars * 5;
  progress.flakes += gain;
  progress.stars[L.n] = Math.max(prev, stars);
  progress.unlocked = Math.max(progress.unlocked, Math.min(LEVELS.length, L.n + 1));
  saveProgress(progress);
  sfx.chime();
  const line = (ok, text) => h('li', { class: ok ? 'ok' : '' }, h('span', { class: 'ico', html: icon(ok ? 'check' : 'star') }), text);
  const last = L.n >= LEVELS.length;
  let close = null;
  const go = fn => () => { close(); fn(); };
  close = modal(h('div', { class: 'dlg complete' },
    h('h3', { class: 'dlg-title' }, last ? 'Všechno hotovo. Jsi šikulka!' : 'Hotovo. To je krása!'),
    starsRow(stars, 'big'),
    h('div', { class: 'gain' }, h('span', { class: 'ico', html: icon('flake') }), `+${gain} ${gain === 1 ? 'vločka' : gain < 5 ? 'vločky' : 'vloček'}`),
    h('ul', { class: 'checks' },
      line(true, 'Úkol splněn'),
      line(bonusOk, (bonusOk ? 'Navíc: ' : 'Příště zkus navíc: ') + L.bonus[0]),
      line(first, first ? 'Bez nápovědy na první pokus' : 'Příště to zkus bez nápovědy')),
    h('div', { class: 'dlg-btns col' },
      last ? h('button', { class: 'btn btn-green', id: 'btn-next', onclick: go(() => startFree()) }, ic('brush'), 'Volné kreslení')
        : h('button', { class: 'btn btn-green', id: 'btn-next', onclick: go(() => startLevel(L.n + 1)) }, 'Další úroveň', ic('next')),
      h('div', { class: 'dlg-btns' },
        h('button', { class: 'btn btn-soft', id: 'btn-save-level', onclick: e => { if (saveToGallery()) e.currentTarget.disabled = true; } }, ic('image'), 'Do galerie'),
        h('button', { class: 'btn btn-soft', id: 'btn-retry', onclick: go(() => startLevel(L.n)) }, ic('retry'), 'Znovu'),
        h('button', { class: 'btn btn-soft', id: 'btn-to-levels', onclick: go(() => show('levels')) }, ic('levels'), 'Úrovně')))),
  { dismiss: false, cls: 'festive' });
}

// Tutorial hand for the first three levels
function tutStep() {
  const L = E.level;
  if (!L || !L.tut || run.screen !== 'editor' || document.querySelector('.modal-back')) return null;
  const center = sel => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
  };
  const tap = sel => { const p = center(sel); return p ? { from: p } : null; };
  const res = L.check(E.scene);
  if (res.done >= res.total) return tap('#btn-check');
  if (L.tut === 3) {
    if (E.tool !== 'gar') return tap('#tools [data-tool="gar"]');
    return { from: toPage(300, 600), to: toPage(700, 730) };
  }
  const cat = L.tut === 1 ? 'ball' : 'top', kind = L.tut === 1 ? 'ball-plain' : 'star';
  if (E.tool !== 'orn') return tap('#tools [data-tool="orn"]');
  if (E.opts.cat !== cat) return tap(`#options [data-cat="${cat}"]`);
  const from = center(`#options [data-kind="${kind}"]`);
  if (!from) return null;
  const tip = treeTip(E.scene.tree);
  const spot = L.tut === 1 ? [[500, 540], [400, 760], [600, 860]][res.done % 3] : [tip.x, tip.y - 20];
  return { from, to: toPage(spot[0], spot[1]) };
}

/* ───────────── save, export, print ───────────── */

function saveToGallery() {
  const scene = JSON.parse(JSON.stringify(E.scene));
  const id = E.mode === 'free' && run.galId ? run.galId : Date.now().toString(36);
  const entry = { id, d: Date.now(), scene, thumb: thumbnail(scene) };
  const next = gallery.slice(), i = next.findIndex(g => g.id === id);
  if (i >= 0) next[i] = entry;
  else {
    if (next.length >= GALLERY_MAX) {
      toast(`Galerie je plná (${GALLERY_MAX} obrázků). Nejdřív v galerii nějaký starší obrázek smaž.`, 4200);
      sfx.hint();
      return false;
    }
    next.unshift(entry);
  }
  if (!saveGallery(next)) { toast('Obrázek se nepodařilo uložit, v zařízení není dost místa.'); return false; }
  gallery = next;
  if (E.mode === 'free') run.galId = id;
  sfx.sparkle();
  toast('Uloženo do galerie.');
  return true;
}

function exportPNG(scene) {
  sceneToCanvas(scene, 1.5).toBlob(blob => {
    if (!blob) { toast('Obrázek se nepodařilo vytvořit.'); return; }
    const url = URL.createObjectURL(blob);
    const a = h('a', { href: url, download: 'vanocni-stromek.png' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast('Obrázek se stahuje.');
  }, 'image/png');
}

function printScene(scene) {
  const img = $('print-img');
  img.onload = () => { img.onload = null; window.print(); };
  img.src = sceneToCanvas(scene, 1.5).toDataURL('image/png');
}

/* ───────────── sheets ───────────── */

function menuSheet() {
  let close = null;
  const item = (name, label, fn, id) => h('button', { class: 'sheet-item', id, onclick: () => { close(); fn(); } }, ic(name), h('span', null, label));
  close = modal(h('div', { class: 'sheet' },
    h('h3', { class: 'dlg-title' }, 'Co dál?'),
    E.mode === 'free' && item('tree', 'Stromek a pozadí', () => treeSheet(false), 'mi-tree'),
    item('flake', E.scene.snow ? 'Vypnout sněžení' : 'Zapnout sněžení', () => { toggleSnow(); }, 'mi-snow'),
    item('image', 'Uložit do galerie', saveToGallery, 'mi-save'),
    item('download', 'Stáhnout jako obrázek', () => exportPNG(E.scene), 'mi-png'),
    item('print', 'Vytisknout', () => printScene(E.scene), 'mi-print'),
    item(isMuted() ? 'mute' : 'sound', isMuted() ? 'Zapnout zvuk' : 'Vypnout zvuk', toggleMute, 'mi-mute'),
    item('trash', E.mode === 'free' ? 'Nový prázdný obrázek' : 'Začít úroveň znovu', async () => {
      if (!await confirmDlg('Opravdu smazat všechno, co je na obrázku?', 'Smazat', 'Nechat')) return;
      if (E.mode === 'free') { clearAll(); run.galId = null; treeSheet(true); } else startLevel(E.level.n);
    }, 'mi-clear'),
    h('button', { class: 'btn btn-soft', id: 'mi-close', onclick: () => close() }, 'Zavřít')));
}

function scenePreview(w, draw) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * dpr); cv.height = Math.round(w * 1.2 * dpr);
  cv.style.width = w + 'px'; cv.style.height = w * 1.2 + 'px';
  const c = cv.getContext('2d'), k = w * dpr / SCENE_W;
  c.setTransform(k, 0, 0, k, 0, 0);
  draw(c);
  return cv;
}

function treeSheet(first) {
  let close = null;
  const body = h('div', { class: 'sheet tree-sheet' });
  const render = () => {
    body.replaceChildren(
      h('h3', { class: 'dlg-title' }, first ? 'Vyber si stromek' : 'Stromek a pozadí'),
      h('div', { class: 'pick-grid' }, Object.entries(TREES).map(([id, t]) => h('button', {
        class: 'pick' + (E.scene.tree === id ? ' on' : ''), data: { tree: id },
        onclick: () => { sfx.tap(); setTree(id); if (t.own) useOwnTreeBrush(); else if (E.tool === 'brush') setTool('orn'); render(); },
      },
      t.own ? h('span', { class: 'own', html: icon('brush') }) : scenePreview(74, c => { c.fillStyle = '#eef6fc'; c.fillRect(0, 0, SCENE_W, SCENE_H); drawTree(c, id); }),
      h('span', { class: 'cap' }, t.name)))),
      h('h3', { class: 'dlg-title sub' }, 'Pozadí'),
      h('div', { class: 'pick-grid' }, BGS.map(b => {
        const ok = !b.cost || owned('bg:' + b.id);
        return h('button', {
          class: 'pick' + (E.scene.bg === b.id ? ' on' : '') + (ok ? '' : ' locked'), data: { bg: b.id },
          onclick: () => {
            if (!ok) { sfx.hint(); toast('Tohle pozadí si odemkneš za vločky v Truhle s ozdobami.'); return; }
            sfx.tap(); setBg(b.id); render();
          },
        }, scenePreview(74, c => drawBgStatic(c, b.id)), h('span', { class: 'cap' }, b.name), !ok && h('span', { class: 'lock', html: icon('lock') }));
      })),
      h('div', { class: 'dlg-btns' }, h('button', { class: 'btn btn-green', id: 'tree-ok', onclick: () => close() }, first ? 'Jdeme kreslit' : 'Hotovo')));
  };
  render();
  close = modal(body);
}

/* ───────────── gallery ───────────── */

function renderGallery() {
  $('gallery-count').textContent = `${gallery.length} / ${GALLERY_MAX}`;
  const grid = $('gallery-grid');
  if (!gallery.length) {
    grid.replaceChildren(h('div', { class: 'empty' },
      h('span', { class: 'ico big', html: icon('image') }),
      h('p', null, 'Zatím tu nic není. Nakresli svůj první stromek a ulož si ho sem.'),
      h('button', { class: 'btn btn-green', onclick: () => startFree() }, ic('brush'), 'Kreslit')));
    return;
  }
  grid.replaceChildren(...gallery.map(g => h('button', {
    class: 'gal', data: { gal: g.id }, 'aria-label': 'Obrázek z ' + new Date(g.d).toLocaleDateString('cs-CZ'),
    onclick: () => galleryItem(g),
  }, h('img', { src: g.thumb, alt: '' }), h('span', { class: 'cap' }, new Date(g.d).toLocaleDateString('cs-CZ')))));
}

function galleryItem(g) {
  sfx.tap();
  let close = null;
  const act = fn => () => { close(); fn(); };
  close = modal(h('div', { class: 'dlg' },
    h('div', { class: 'target-big' }, h('img', { src: g.thumb, alt: '' })),
    h('div', { class: 'dlg-btns col' },
      h('button', { class: 'btn btn-green', id: 'gal-open', onclick: act(() => startFree(JSON.parse(JSON.stringify(g.scene)), g.id)) }, ic('brush'), 'Otevřít a kreslit dál'),
      h('div', { class: 'dlg-btns' },
        h('button', { class: 'btn btn-soft', id: 'gal-png', onclick: act(() => exportPNG(g.scene)) }, ic('download'), 'Stáhnout'),
        h('button', { class: 'btn btn-soft', id: 'gal-print', onclick: act(() => printScene(g.scene)) }, ic('print'), 'Tisk'),
        h('button', { class: 'btn btn-soft danger', id: 'gal-del', onclick: act(async () => {
          if (!await confirmDlg('Opravdu smazat tenhle obrázek z galerie?', 'Smazat', 'Nechat')) return;
          gallery = gallery.filter(x => x.id !== g.id);
          saveGallery(gallery); sfx.pop(); renderGallery();
        }) }, ic('trash'), 'Smazat')),
      h('button', { class: 'btn btn-soft', onclick: () => close() }, 'Zavřít'))));
}

/* ───────────── chest ───────────── */

function renderShop() {
  const items = shopItems();
  const groups = [['Ozdoby', i => i.kind === 'orn'], ['Špičky', i => i.kind === 'top'], ['Řetězy a světýlka', i => i.kind === 'gar' || i.kind === 'pal'], ['Pozadí', i => i.kind === 'bg']];
  const pv = i => i.kind === 'gar' ? garlandPreview(i.def.id, 64) : i.kind === 'pal' ? lightsPreview(i.def.id, 64)
    : i.kind === 'bg' ? scenePreview(60, c => drawBgStatic(c, i.def.id)) : ornPreview(i.def, i.def.id === 'spire' ? 'purple' : 'red', 64);
  $('shop-list').replaceChildren(
    h('p', { class: 'shop-intro' }, 'Za vločky z úrovní si tu odemkneš nové ozdoby, špičky i pozadí.'),
    ...groups.flatMap(([title, test]) => [
      h('h3', { class: 'shop-h' }, title),
      h('div', { class: 'shop-grid' }, items.filter(test).map(i => {
        const have = progress.owned.includes(i.id);
        return h('div', { class: 'shop-card' + (have ? ' have' : ''), data: { shop: i.id } },
          h('div', { class: 'shop-pv' }, pv(i)),
          h('span', { class: 'cap' }, i.name),
          have ? h('span', { class: 'have-tag' }, ic('check'), 'Máš')
            : h('button', { class: 'btn btn-gold buy', onclick: () => buy(i) }, ic('flake'), String(i.cost)));
      })),
    ]));
}

function buy(i) {
  if (progress.flakes < i.cost) {
    const n = i.cost - progress.flakes;
    sfx.hint();
    toast(`Ještě ti chybí ${n} ${n === 1 ? 'vločka' : n < 5 ? 'vločky' : 'vloček'}. Získáš je v úrovních.`);
    return;
  }
  progress.flakes -= i.cost;
  progress.owned.push(i.id);
  saveProgress(progress);
  sfx.unlock();
  toast('Odemčeno: ' + i.name + '.');
  show('shop');
}

/* ───────────── misc ───────────── */

function toggleMute() {
  progress.muted = !progress.muted;
  setMuted(progress.muted);
  saveProgress(progress);
  if (!progress.muted) sfx.place();
  renderTitle();
}

async function leaveEditor() {
  sfx.tap();
  if (E.mode === 'free') { saveWip(E.scene); show('title'); return; }
  if (E.scene.objs.length + E.scene.paint.length > 0 &&
      !await confirmDlg('Odejít z úrovně? Rozdělaný stromek se neuloží.', 'Odejít', 'Zůstat')) return;
  show('levels');
}

function init() {
  hydrateIcons();
  setMuted(progress.muted);
  initEditor({ owned, changed: onChanged });
  window.addEventListener('pointerdown', unlockAudio, { capture: true });
  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { sfx.tap(); show(b.dataset.go); }));
  $('btn-free').onclick = () => { sfx.tap(); startFree(); };
  $('btn-levels').onclick = () => { sfx.tap(); show('levels'); };
  $('btn-gallery').onclick = () => { sfx.tap(); show('gallery'); };
  $('btn-shop').onclick = () => { sfx.tap(); show('shop'); };
  $('btn-mute').onclick = toggleMute;
  $('btn-reset').onclick = async () => {
    if (!await confirmDlg('Opravdu smazat všechny hvězdičky, vločky a odemčené ozdoby? Obrázky v galerii zůstanou.', 'Smazat postup', 'Nechat')) return;
    progress = resetProgress();
    setMuted(false);
    clearWip();
    toast('Postup je smazaný. Můžeš začít znovu.');
    show('title');
  };
  $('btn-home').onclick = leaveEditor;
  $('btn-undo').onclick = undo;
  $('btn-redo').onclick = redo;
  $('btn-dark').onclick = () => { toggleDark(); updateDarkBtn(); };
  $('btn-menu').onclick = () => { sfx.tap(); menuSheet(); };
  $('btn-check').onclick = checkLevel;
  $('task-target').onclick = showTarget;
  // keep the page from scrolling or zooming under the game
  document.addEventListener('gesturestart', e => e.preventDefault());
  show('title');

  // Small hook for automated tests
  window.__strom = {
    get state() {
      return { screen: run.screen, mode: E.mode, level: E.level ? E.level.n : 0, tool: E.tool, scene: E.scene, progress, gallery, fails: run.fails, view: E.view };
    },
    startLevel,
    startFree: () => startFree(),
    forceComplete: () => completeLevel(true),
    check: () => (E.level ? E.level.check(E.scene) : null),
    bonus: () => (E.level && E.level.bonus[1] ? !!E.level.bonus[1](E.scene) : null),
    target: n => (LEVELS[n - 1] && LEVELS[n - 1].target ? JSON.parse(JSON.stringify(LEVELS[n - 1].target)) : null),
    toPage,
    levels: LEVELS.length,
    refresh: refreshOptions,
  };
}

init();
