import { jungleSteps, JUNGLE_ALBUM } from './worlds4.js';
import { castleSteps, CASTLE_ALBUM } from './worlds5.js';
import { bakerySteps, BAKERY_ALBUM } from './worlds6.js';
// Main entry — screen management, HUD, level select, album, test hook
import { loadProgress, saveProgress } from './storage.js';
import { getLevel, MAX_LEVELS, ROOMS, LEVELS_PER_ROOM, SECRET_LEVELS, PLANNED_ROOMS, FINALE_LEVEL, roomIndexOf, totalStars, isUnlocked, isSecretUnlocked, roomGate, nextLevel } from './levels.js';
import { createCourseBuilder } from './draha.js';
import { createCareMode } from './pece.js';
import { Game } from './game.js';
import { ALBUM_LOOK3 } from './worlds3.js';
import { Shop } from './shop.js';
import { toggleMute, isMuted, unlockAudio, playSqueek, sfx } from './audio.js';
import { icon, hydrateIcons, drainStar } from './icons.js';
import { mountMascot, mountTitleScene, drawHamster, drawHamsterFront, VARIANTS } from './hamster.js';
import { drawRoomPicture, flushRooms } from './rooms.js';
import { MenuArt, NEXT_FRAME, clearMenuArt, spritePicture, paintAhead, dropAhead, aheadWhile } from './menu-art.js';
import { canvasScale } from './quality.js';
import { flushSprites, dropUrgent } from './fur.js';
import { SHOP_ITEMS, outfitFrom } from './items.js';
import {
  TYPES, MOMENTS, COAT_FACTS, ALBUM_HINTS, FACTS, WIN_TITLES, WIN_LINES, FAIL_TITLE, FAIL_LINES,
  HINT_NEED_STARS, LEVELS_HELLO, LEVELS_HELLO_FIRST, LEVELS_NEXT, LEVELS_WAIT, LEVELS_GO, LEVELS_FIRST, LEVELS_SOON, hamsterOfTheDay, pick,
} from './texts.js';
import { SECRET_UI } from './texts-secrets.js';

// ── DOM refs ──────────────────────────────────────────────────────────────────
const $ = (id) => document.getElementById(id);
const canvas        = $('gameCanvas');
const backgroundCanvas = $('game-background');
// GPU reset (the screen blinks): every cached canvas comes back empty, so the
// hamsters would be drawn as eyes only. Throw the caches away and render anew.
const flushArt = () => {
  flushSprites(); flushRooms(); clearMenuArt();
  shop?.invalidate();
  for (const name of Object.keys(kept)) { kept[name].art.close(); delete kept[name]; }   // (their canvases are blank now)
};
for (const c of document.querySelectorAll('canvas')) {
  c.addEventListener('contextlost', flushArt);
  c.addEventListener('contextrestored', flushArt);
}
const hud           = $('hud');
const hudLevel      = $('hud-level');
const hudHamsters   = $('hud-hamsters');
const hudTimerWrap  = $('hud-timer-wrap');
const hudTimer      = $('hud-timer');
const hudTimerStars = [...$('hud-timer-stars').children];
const hudTimerNext  = $('hud-timer-next');
hudTimerStars.forEach((el, i) => { el.innerHTML = drainStar(24, 'hud-star-clip-' + i); });
const hudStarClips  = hudTimerStars.map(el => el.querySelector('rect'));
const hudCoins      = $('hud-coins');
const btnPause      = $('btn-pause');
const btnMute       = $('btn-mute');

const screens = {
  title: $('screen-title'), levels: $('screen-levels'), shop: $('screen-shop'), album: $('screen-album'),
  draha: $('screen-draha'), pece: $('screen-pece'), pause: $('screen-pause'), complete: $('screen-complete'), fail: $('screen-fail'),
};
const previewCanvas = $('shop-preview-canvas');

// ── State ─────────────────────────────────────────────────────────────────────
let progress      = loadProgress();
let currentGame   = null;
let currentScreen = 'title';
let currentLevel  = 1;
let shop          = null;
let menuArt       = null;
let hudInterval   = 0;
let draha         = null;
const pece        = createCareMode(screens.pece, () => {
  showScreen('title');
  $('btn-pece').focus();
});
let mood          = {};          // face of the mascot on the popups
const daily       = hamsterOfTheDay();

function courseBuilder() {
  return draha ??= createCourseBuilder(screens.draha, () => showScreen('title'));
}

hydrateIcons();
const mascots = {
  title: [mountTitleScene($('title-mascot'),
    () => ({ variant: VARIANTS[daily.variantIndex], outfit: outfitFrom(progress.equipped) }),
    () => { unlockAudio(); playSqueek(); $('daily-fact').textContent = pick(FACTS); })],
  complete: [mountMascot($('complete-mascot'), VARIANTS[0], () => mood)],
  fail: [mountMascot($('fail-mascot'), VARIANTS[1], () => mood)],
  levels: [
    mountMascot($('levels-mascot'), VARIANTS[1], () => ({ eyes: 'happy', mouth: 'grin', seed: false, shadow: false, outfit: outfitFrom(progress.equipped) })),
    mountMascot($('levels-head-mascot'), VARIANTS[0], () => ({ seed: false, shadow: false })),
  ],
};
mascots.title[0].setActive(true);
aheadWhile(() => currentScreen === 'title' && !currentGame);
$('daily-name').textContent = `${daily.name} (${TYPES[daily.type].name})`;
$('daily-fact').textContent = daily.fact;
setMuteIcon(isMuted());

// ── Utility ───────────────────────────────────────────────────────────────────
function showScreen(name) {
  if (currentScreen === 'draha' && name !== 'draha') draha.hide();
  if (currentScreen === 'pece' && name !== 'pece') {
    pece.hide();
    progress = loadProgress();
    setMuteIcon(isMuted());
  }
  if (currentScreen === 'levels' && name !== 'levels' && kept.levels) {
    kept.levels.lastTop = screens.levels.scrollTop;
  }
  for (const s of Object.values(screens)) s.classList.remove('active');
  hud.classList.add('hidden');
  canvas.classList.remove('game-active');
  backgroundCanvas.classList.remove('game-active');
  if (shop && name !== 'shop') shop.close(name === 'title');

  // the level select and the album stay built with their pictures: a later visit with the same
  // progress shows them at once (see keptScreen)
  menuArt?.pause();
  menuArt = null;
  if (name !== currentScreen) {
    dropUrgent();
    for (const stop of mascots[currentScreen] || []) stop();
    for (const stop of mascots[name] || []) stop.setActive(true);
  }
  currentScreen = name;
  if (name !== 'title') dropAhead();
  if (screens[name]) screens[name].classList.add('active');
  if (name === 'title')  $('title-coins').textContent = progress.coins;
  if (name === 'levels') return buildLevelSelect();
  if (name === 'shop') return openShop();
  if (name === 'album') return buildAlbum();
  if (name === 'draha')  courseBuilder().show();
  if (name === 'pece')   pece.show();
  // popups lie over the level, which keeps rendering behind them
  if (name === 'game' || name === 'complete' || name === 'fail') {
    hud.classList.remove('hidden');
    canvas.classList.add('game-active');
    if (currentGame?.backgroundCanvas) backgroundCanvas.classList.add('game-active');
  }
}

function stopGame() {
  clearInterval(hudInterval);
  if (currentGame) { currentGame.stop(); currentGame = null; }
  $('level-loading').hidden = true;
}

// Compact numbers so the HUD pill never grows under the buttons
function fmtCoins(n) {
  if (n < 1000) return String(n);
  return n < 10000 ? (Math.floor(n / 100) / 10).toString().replace('.', ',') + 'k' : Math.floor(n / 1000) + 'k';
}

function plural(n, one, few, many) { return n === 1 ? one : n >= 2 && n <= 4 ? few : many; }

// New album card? (returns true only the first time)
function discover(id) {
  if (progress.album.includes(id)) return false;
  progress.album.push(id);
  saveProgress(progress);
  return true;
}
function syncCostumes() {
  for (const id of progress.owned) {
    const it = SHOP_ITEMS.find(i => i.id === id);
    if (it && it.slot === 'costume') discover('k_' + id);
  }
}

// ── Title screen ──────────────────────────────────────────────────────────────
// "Hrát!" continues with the first open level that has no stars yet
const nextLevelToPlay = () => nextLevel(progress);
$('btn-play').addEventListener('click', () => { unlockAudio(); startLevel(nextLevelToPlay()); });
$('btn-draha').addEventListener('click', () => showScreen('draha'));
$('btn-pece').addEventListener('click', () => showScreen('pece'));
$('btn-levels').addEventListener('click', () => showScreen('levels'));
$('btn-album').addEventListener('click', () => showScreen('album'));
$('btn-shop-title').addEventListener('click', () => showScreen('shop'));

// ── Level select: one block per room ──────────────────────────────────────────
$('btn-back-levels').addEventListener('click', () => showScreen('title'));

function starsHtml(n, size) {
  let out = '';
  for (let i = 0; i < 3; i++) out += icon(i < n ? 'star' : 'starEmpty', size);
  return out;
}

function sizeCanvas(c, w, h) {
  const dpr = canvasScale();
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

// keepScroll: stay where the list was (window resized); otherwise the current world is shown
const kept = {};
function keptScreen(name, sig) {
  const k = kept[name];
  if (k && k.sig === sig) {
    menuArt = k.art; menuArt.resume();
    // (painted on an earlier visit: nothing is drawn again)
    for (const c of screens[name].querySelectorAll('canvas[data-art-ready]:not([data-art-cached])')) c.dataset.artCached = '';
    return k;
  }
  k?.art.close();
  menuArt = new MenuArt(screens[name]);
  kept[name] = { sig, art: menuArt, fresh: true };
  return null;
}
// (the window counts its resizes: reading innerWidth here would lay the whole hidden page out
// again inside the click, see the resize listener)
let viewEpoch = 0;
const menuSig = (...parts) => JSON.stringify([canvasScale(), viewEpoch, ...parts]);

function buildLevelSelect(keepScroll = null) {
  const sig = menuSig(progress.levelStars, progress.unlockedLevel, progress.secrets, progress.equipped);
  const cached = keepScroll === null && keptScreen('levels', sig);
  if (cached) {
    const total = totalStars(progress);
    $('levels-bubble').innerHTML = (total ? pick(LEVELS_HELLO) : LEVELS_HELLO_FIRST) + ` <b>${LEVELS_NEXT(nextLevelToPlay())}</b>`;
    // the same progress and window: the current world is where it was (set before the first paint)
    const { top, lastTop } = cached;
    if (top !== undefined && top !== lastTop) requestAnimationFrame(() => {
      if (currentScreen === 'levels') screens.levels.scrollTop = top;
    });
    return Promise.resolve();
  }
  if (keepScroll !== null) { kept.levels?.art.close(); menuArt = new MenuArt(screens.levels); kept.levels = { sig, art: menuArt }; }
  const grid = $('level-grid');
  grid.innerHTML = '';
  $('world-jump').innerHTML = '';
  return menuArt.build(levelSelectSteps(keepScroll));
}


// The cards are built off the document and go in as a few blocks, each in a frame of its own
// (yield NEXT_FRAME): every insertion lays out and paints the whole list again, so inserting card by
// card made one long frame per slice, and all fourteen worlds at once one very long frame. The
// current world is scrolled to as soon as it is in, and again with each later block (below it the
// list grows) and with the jump strip (it makes the header taller).
const ROOMS_PER_BLOCK = 5;
function* levelSelectSteps(keepScroll) {
  const grid = $('level-grid'), targets = [];
  grid.innerHTML = '';
  const total = totalStars(progress);
  $('levels-stars').textContent = total;
  const nextN = nextLevelToPlay();
  $('levels-bubble').innerHTML = (total ? pick(LEVELS_HELLO) : LEVELS_HELLO_FIRST) + ` <b>${LEVELS_NEXT(nextN)}</b>`;
  const here = ROOMS.findIndex((_, ri) => nextN >= ri * LEVELS_PER_ROOM + 1 && nextN < (ri + 1) * LEVELS_PER_ROOM + 1);

  // the world with the level to play next is the one on the screen (unless the list has been
  // scrolled by hand meanwhile: the scroll position itself can't tell, the browser moves it too
  // when the list above grows)
  const scr = screens.levels, HAND = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  let current = null, block = null, byHand = false;
  const hand = () => { byHand = true; };
  for (const e of HAND) scr.addEventListener(e, hand, { passive: true });
  const scroll = () => {
    if (byHand) return;
    if (keepScroll !== null) scr.scrollTop = keepScroll;
    else if (current?.isConnected) {
      const head = scr.querySelector('.screen-header').offsetHeight;
      const top = current.offsetTop - head - 10;
      scr.scrollTop = top + current.offsetHeight > scr.clientHeight - head ? top : 0;
    }
  };
  for (const [ri, room] of ROOMS.entries()) {
    const first = ri * LEVELS_PER_ROOM + 1;
    const gate = roomGate(ri, progress), open = !gate;
    const got = Array.from({ length: LEVELS_PER_ROOM }, (_, i) => progress.levelStars[first + i] || 0).reduce((a, b) => a + b, 0);
    const sec = document.createElement('section');
    sec.className = 'room' + (open ? '' : ' room-locked');
    sec.dataset.room = room.id;
    const badge = open
      ? `<span class="room-badge">${icon('star', 18)}${got}/${LEVELS_PER_ROOM * 3}</span>`
      : gate.stars ? `<span class="room-badge room-need">${icon('lock', 18)}${HINT_NEED_STARS(gate.stars)}</span>`
        : `<span class="room-badge room-wait">${icon('star', 18)}${got}/${LEVELS_PER_ROOM * 3}</span>`;
    // a locked room is a promise, not a dead end: a padlock, what waits inside and how far it is
    // (and no rows of grey buttons: with ten worlds the list stays short)
    const how = open ? '' : gate.stars
      ? `<span class="room-gate-bar"><i style="width:${Math.round(Math.min(1, total / room.stars) * 100)}%"></i></span><small>${icon('star', 15)}${total}/${room.stars}</small>`
      : `<small class="room-gate-first">${LEVELS_FIRST(gate.level)}</small>`;
    const lock = open ? '' : `<div class="room-gate"><span class="room-gate-lock">${icon('lock', 30)}</span>` +
      `<span class="room-gate-text"><b>${LEVELS_WAIT}</b>${how}</span></div>`;
    sec.innerHTML = `<div class="room-head"><canvas class="room-thumb" width="1" height="1" aria-hidden="true"></canvas><h3>${room.name}</h3>${badge}${lock}</div>` +
      (open ? '<div class="room-levels"></div>' : '');
    const row = sec.querySelector('.room-levels');
    if (ri === here) current = sec;
    for (let n = first; row && n < first + LEVELS_PER_ROOM; n++) {
      const btn = document.createElement('button');
      const lv = getLevel(n);
      btn.className = 'level-btn' + (lv.event ? ' event' : '');
      const stars = progress.levelStars[n] || 0;
      if (!isUnlocked(n, progress)) {
        btn.classList.add('locked');
        // three empty star slots wait here too: every level is worth up to three stars
        btn.innerHTML = `<span class="lvl-lock">${icon('lock', 14)}</span><span class="lvl-num">${n}</span><span class="lvl-stars">${starsHtml(0, 15)}</span>`;
        btn.disabled = true;
        btn.setAttribute('aria-label', `Úroveň ${n}, zamčeno`);
      } else {
        btn.innerHTML = `<span class="lvl-num">${n}</span><span class="lvl-stars">${starsHtml(stars, 15)}</span>`;
        if (n === nextN) { btn.classList.add('next'); btn.insertAdjacentHTML('beforeend', `<span class="lvl-go">${LEVELS_GO}</span>`); }
        btn.setAttribute('aria-label', `Úroveň ${n}${lv.title ? ', ' + lv.title : ''}, hvězdičky: ${stars}`);
        btn.addEventListener('click', () => { unlockAudio(); startLevel(n); });
      }
      row.appendChild(btn);
    }
    targets.push(sec);
    // a little picture of the room
    const c = sec.querySelector('canvas');
    menuArt.add(c, target => roomKey(room, target.clientWidth, target.clientHeight),
      (art, target) => roomPicture(art, room, target.clientWidth || 340, target.clientHeight || 84));
    (block ??= document.createDocumentFragment()).appendChild(sec);
    if (ri % ROOMS_PER_BLOCK === ROOMS_PER_BLOCK - 1 || ri === ROOMS.length - 1) {
      grid.appendChild(block);
      block = null;
      scroll();
      yield NEXT_FRAME;
    } else yield;
  }

  // The sparkly secret bonus levels at the bottom of the list (compact cards: twelve fit a phone)
  const secBox = document.createElement('div');
  secBox.className = 'secrets-box';
  const found = SECRET_LEVELS.filter(s => isSecretUnlocked(s.id, progress)).length;
  secBox.innerHTML = `<div class="secrets-head">${icon('star', 20)}<h3>Tajné úrovně</h3><span class="secrets-count">${SECRET_UI.count(found, SECRET_LEVELS.length)}</span></div><div class="secrets-list"></div>`;
  const sList = secBox.querySelector('.secrets-list');
  for (const [idx, s] of SECRET_LEVELS.entries()) {
    const open = isSecretUnlocked(s.id, progress);
    const stars = progress.levelStars[s.id] || 0;
    const card = document.createElement(open ? 'button' : 'div');
    card.className = 'secret-card ' + (open ? 'unlocked' : 'locked');
    card.dataset.secret = s.id;
    if (open) {
      card.innerHTML =
        `<span class="secret-sparkle s-a">${icon('star', 14)}</span><span class="secret-sparkle s-b">${icon('star', 12)}</span>` +
        `<span class="secret-badge">${s.badge}</span>` +
        `<span class="secret-info"><b>${s.name}</b></span>` +
        `<span class="secret-stars">${starsHtml(stars, 17)}</span>`;
      card.setAttribute('aria-label', `Tajná úroveň ${s.name}, hvězdičky: ${stars}`);
      card.addEventListener('click', () => { unlockAudio(); startLevel(s.id); });
    } else {
      card.innerHTML =
        `<span class="secret-sparkle s-a">${icon('star', 14)}</span><span class="secret-sparkle s-b">${icon('star', 12)}</span>` +
        `<span class="secret-lock">${icon('lock', 22)}<i>${idx + 1}</i></span>` +
        `<span class="secret-info"><small>${s.riddle}</small></span>`;
      card.setAttribute('aria-label', `${SECRET_UI.locked(idx + 1)}, zamčeno. ${s.riddle}`);
    }
    sList.appendChild(card);
  }
  targets.push(secBox);
  grid.appendChild(secBox);
  grid.insertAdjacentHTML('beforeend', `<p class="rooms-soon">${LEVELS_SOON(ROOMS.length, PLANNED_ROOMS.length > 0)}</p>`);
  scroll();
  yield NEXT_FRAME;
  $('world-jump').appendChild(yield* buildWorldJump(targets, here));
  scroll();
  for (const e of HAND) scr.removeEventListener(e, hand);
  if (kept.levels) kept.levels.top = scr.scrollTop;
  markWorldInView();
}

// A strip of little world pictures under the title: one tap jumps to that world,
// so even twenty worlds never mean a long scroll. The world in view is marked.
function* buildWorldJump(targets, here) {
  const bar = document.createDocumentFragment();
  $('world-jump').innerHTML = '';
  for (let i = 0; i <= ROOMS.length; i++) {
    const secret = i === ROOMS.length, room = ROOMS[i];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'wj-chip' + (secret ? ' wj-secret' : '') + (i === here ? ' wj-here' : '');
    btn.dataset.target = i;
    if (secret) {
      btn.innerHTML = `<span class="wj-pic wj-star">${icon('star', 26)}</span><b>T</b>`;
      btn.setAttribute('aria-label', 'Tajné úrovně');
    } else {
      const first = i * LEVELS_PER_ROOM + 1, gate = roomGate(i, progress);
      const got = Array.from({ length: LEVELS_PER_ROOM }, (_, k) => progress.levelStars[first + k] || 0).reduce((a, b) => a + b, 0);
      const full = got === LEVELS_PER_ROOM * 3;
      if (gate) btn.classList.add('wj-locked');
      btn.innerHTML = `<canvas class="wj-pic" width="1" height="1" aria-hidden="true"></canvas><b>${i + 1}</b>` +
        (gate ? `<span class="wj-badge">${icon('lock', 13)}</span>` : full ? `<span class="wj-badge wj-full">${icon('star', 13)}</span>` : '');
      btn.setAttribute('aria-label', `Svět ${i + 1}: ${room.name}${gate ? ', zamčeno' : `, hvězdičky ${got} z ${LEVELS_PER_ROOM * 3}`}`);
    }
    btn.addEventListener('click', () => {
      const sec = targets[i];
      if (!sec?.isConnected) return;
      const scr = screens.levels, head = scr.querySelector('.screen-header').offsetHeight;
      scr.scrollTo({ top: Math.max(0, sec.offsetTop - head - 10), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
    bar.appendChild(btn);
    if (!secret) {
      const pic = jumpPicture(room);
      menuArt.add(btn.querySelector('canvas'), pic.key, pic.paint);
    }
    yield;
  }
  return bar;
}

// The picture at the top of a world's card (w × h CSS px)
const roomKey = (room, w, h) => `room|${room.id}|${w}|${h}`;
function* roomPicture(art, room, w, h) {
  const ctx = sizeCanvas(art, w, h);
  if (room.id === 'dzungle') yield* jungleSteps(ctx, w, h, 0, h * .66, .55);
  else if (room.id === 'hrad') yield* castleSteps(ctx, w, h, 0, h * .66, .55);
  else if (room.id === 'cukrarna') yield* bakerySteps(ctx, w, h, 0, h * .66, .55);
  else drawRoomPicture(ctx, room.id, w, h, 0, h * .66, .55, 3);
}

// The size a world's picture will have, before the level select is built: one card laid out in
// the empty list for a moment (the same task, so it is never painted). null once the list is built.
const thumbSizes = new Map();
function thumbSize(locked) {
  const grid = $('level-grid'), sig = menuSig(locked);
  if (!thumbSizes.has(sig)) {
    if (grid.children.length || currentScreen !== 'title') return null;
    const sec = document.createElement('section');
    sec.className = 'room' + (locked ? ' room-locked' : '');
    sec.innerHTML = '<div class="room-head"><canvas class="room-thumb" width="1" height="1"></canvas></div>';
    screens.levels.classList.add('measure');
    grid.appendChild(sec);
    const c = sec.querySelector('canvas');
    thumbSizes.set(sig, [c.clientWidth, c.clientHeight]);
    sec.remove();
    screens.levels.classList.remove('measure');
  }
  return thumbSizes.get(sig);
}

// The little world picture of the jump strip (also painted ahead on the title screen, see paintAhead)
function jumpPicture(room) {
  return {
    key: 'jump|' + room.id,
    *paint(art) {
      const s = 40, ctx = sizeCanvas(art, s, s);
      if (room.id === 'dzungle') yield* jungleSteps(ctx, s, s, 0, s * .62, .42);
      else if (room.id === 'hrad') yield* castleSteps(ctx, s, s, 0, s * .62, .42);
      else if (room.id === 'cukrarna') yield* bakerySteps(ctx, s, s, 0, s * .62, .42);
      else drawRoomPicture(ctx, room.id, s * 2.2, s, 0, s * .62, .42, 3);
    },
    size: () => [Math.round(40 * canvasScale()), Math.round(40 * canvasScale())],
  };
}

function markWorldInView() {
  if (currentScreen !== 'levels') return;
  const scr = screens.levels, bar = $('world-jump');
  if (!bar || !bar.children.length) return;
  const head = scr.querySelector('.screen-header').offsetHeight;
  const line = scr.scrollTop + head + Math.min(140, (scr.clientHeight - head) * 0.35);
  const targets = [...$('level-grid').querySelectorAll('.room'), $('level-grid').querySelector('.secrets-box')];
  let on = 0;
  targets.forEach((sec, i) => { if (sec && sec.offsetTop <= line) on = i; });
  // (at the very bottom the last card counts, even when it is too short to reach the line)
  if (scr.scrollTop + scr.clientHeight >= scr.scrollHeight - 4) on = targets.length - 1;
  [...bar.children].forEach((b, i) => b.classList.toggle('wj-on', i === on));
  const chip = bar.children[on];
  if (chip) {
    const l = chip.offsetLeft - bar.offsetLeft, r = l + chip.offsetWidth;
    if (l < bar.scrollLeft + 8) bar.scrollLeft = l - 8;
    else if (r > bar.scrollLeft + bar.clientWidth - 8) bar.scrollLeft = r - bar.clientWidth + 8;
  }
}
screens.levels.addEventListener('scroll', () => {
  if (markWorldInView._raf) return;
  markWorldInView._raf = requestAnimationFrame(() => { markWorldInView._raf = 0; markWorldInView(); });
}, { passive: true });

// ── Album ─────────────────────────────────────────────────────────────────────
$('btn-back-album').addEventListener('click', () => showScreen('title'));

const MOMENT_LOOK = {
  m_serie:    { eyes: 'happy', mouth: 'grin' },
  m_tvare:    { cheeks: 1 },
  m_kychnuti: { eyes: 'squint', mouth: 'o' },
  m_jezdec:   { eyes: 'happy', mouth: 'grin', pose: 'held' },
  m_spackolo: { pose: 'sleep' },
  m_vylet:    { eyes: 'dizzy', pose: 'held' },
  m_koule:    { eyes: 'dizzy' },
  m_kocka:    { eyes: 'wide', mouth: 'o', pose: 'held' },
  m_pena:     { foam: true },
  m_sova:     { eyes: 'wide', mouth: 'o', pose: 'held' },
  m_ridic:    { eyes: 'happy', mouth: 'grin', miner: true },
  m_pas:      { side: true, mouth: 'tongue' },
  m_straka:   { eyes: 'wide', mouth: 'o', pose: 'held' },
  m_bobik:    { eyes: 'happy', mouth: 'grin' },
  m_mesicni:  { eyes: 'wide', pose: 'held' },
  m_dvojcata: { twins: true, eyes: 'happy', mouth: 'grin' },
};
const TYPE_LOOK = {
  spac: { pose: 'sleep' }, jedlik: { cheeks: 1 }, zvedavec: { eyes: 'wide' }, utekar: { eyes: 'happy', mouth: 'grin' },
  prevlek: { disguise: true }, kral: { crown: true }, kouzelnik: { wizard: true, eyes: 'happy', mouth: 'grin' }, kopac: { miner: true }, sprinter: { side: true, mouth: 'tongue' },
  maminka: { mum: true, eyes: 'happy', mouth: 'smile' }, dvojce: { twins: true }, zlaty: { gold: true, eyes: 'happy', mouth: 'grin' },
};

// the album card pictures (CSS 104 × 92) and the title's prepaint budget
const albumSize = () => [Math.round(104 * canvasScale()), Math.round(92 * canvasScale())];
const ALBUM_AHEAD = 10;
// (as after syncCostumes: a costume that is owned counts as found)
const albumFound = (card) => progress.album.includes(card.id) || card.id.startsWith('k_') && progress.owned.includes(card.id.slice(2));

function albumCards() {
  const cards = [];
  Object.keys(TYPES).filter(id => id !== 'lianar' && id !== 'straspytel' && id !== 'mlsoun').concat('lianar', 'straspytel', 'mlsoun').forEach((id, i) => cards.push({
    id: 't_' + id, group: 'Povahy', name: TYPES[id].name, fact: TYPES[id].fact, hint: ALBUM_HINTS.type,
    variant: id === 'zlaty' ? VARIANTS[3] : VARIANTS[i % 4], look: id === 'lianar' ? JUNGLE_ALBUM : id === 'straspytel' ? CASTLE_ALBUM : id === 'mlsoun' ? BAKERY_ALBUM : TYPE_LOOK[id] || ALBUM_LOOK3['t_' + id] || {}, tall: id === 'kouzelnik',
  }));
  VARIANTS.forEach(v => cards.push({
    id: 'c_' + v.id, group: 'Barvy kožíšku', name: v.name, fact: COAT_FACTS[v.id], hint: ALBUM_HINTS.coat, variant: v, look: { side: true },
  }));
  SHOP_ITEMS.filter(i => i.slot === 'costume').forEach((it, i) => cards.push({
    id: 'k_' + it.id, group: 'Kostýmy', name: it.name, fact: it.perk, hint: ALBUM_HINTS.costume,
    variant: VARIANTS[i % 4], look: { outfit: { costume: it } }, tall: true,
  }));
  Object.keys(MOMENTS).forEach((id, i) => cards.push({
    id, group: 'Legrační chvilky', name: MOMENTS[id].name, fact: MOMENTS[id].fact, hint: MOMENTS[id].hint,
    variant: VARIANTS[(i + 1) % 4], look: MOMENT_LOOK[id] || ALBUM_LOOK3[id] || {},
  }));
  return cards;
}
function prepaintMenus() {
  for (const room of ROOMS) {
    const pic = jumpPicture(room);
    paintAhead(pic.key, pic.size, pic.paint);
  }
  // Share the title's paint window between the top of the album and the
  // level select. Read the current world and locks when each picture starts.
  const cards = albumCards().slice(0, ALBUM_AHEAD);
  const worlds = new Set(ROOMS.keys());
  for (const order of ROOMS.keys()) {
    const card = cards[order];
    if (card) {
      let found = false;
      paintAhead(() => `album|${card.id}|${found = albumFound(card)}`, albumSize,
        art => spritePicture(c => drawCardArt(c, card, found), art));
    }
    let room, size;
    paintAhead(() => {
      const current = roomIndexOf(nextLevelToPlay());
      const i = [...worlds].reduce((best, index) =>
        Math.abs(index - current) < Math.abs(best - current) ? index : best);
      worlds.delete(i);
      room = ROOMS[i];
      size = thumbSize(!!roomGate(i, progress));
      return size?.[0] && roomKey(room, size[0], size[1]);
    }, () => [Math.round(size[0] * canvasScale()), Math.round(size[1] * canvasScale())],
    art => roomPicture(art, room, size[0], size[1]));
  }
}

function drawCardArt(c, card, found) {
  const w = 104, h = 92;
  c.style.width = w + 'px'; c.style.height = h + 'px';
  const ctx = sizeCanvas(c, w, h);
  const { side, mum, twins, gold, extra, ...o } = card.look;
  ctx.save();
  if (extra) { ctx.save(); extra(ctx, w, h, 'under'); ctx.restore(); }
  if (gold) {
    const gr = ctx.createRadialGradient(w / 2, h * 0.56, 6, w / 2, h * 0.56, 40);
    gr.addColorStop(0, 'rgba(255,220,90,0.55)'); gr.addColorStop(1, 'rgba(255,220,90,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(w / 2, h * 0.56, 40, 0, Math.PI * 2); ctx.fill();
  }
  if (twins) {
    ctx.save(); ctx.translate(w * 0.34, h * 0.60);
    drawHamsterFront(ctx, card.variant, 22, 1, { seed: false, shadow: false, t: 1, ...o });
    ctx.restore();
    ctx.save(); ctx.translate(w * 0.68, h * 0.60);
    drawHamsterFront(ctx, card.variant, 22, 1.5, { seed: false, shadow: false, t: 1, ...o });
    ctx.restore();
  } else if (mum) {
    ctx.save(); ctx.translate(w * 0.42, h * 0.58);
    drawHamsterFront(ctx, card.variant, 28, 1, { seed: false, shadow: false, t: 1, ...o });
    ctx.restore();
    ctx.save(); ctx.translate(w * 0.76, h * 0.72);
    drawHamsterFront(ctx, card.variant, 13, 1.3, { seed: false, shadow: false, t: 1 });
    ctx.restore();
  } else if (side) {
    ctx.translate(w / 2 - 2, h * 0.56);
    drawHamster(ctx, card.variant, 32, { ...o, footPhase: 1, t: 1 });
  } else {
    const r = card.tall ? 27 : 31;
    ctx.translate(w / 2, card.tall ? h * 0.62 : h * 0.56);
    drawHamsterFront(ctx, card.variant, r, 1, { seed: false, shadow: false, t: 1, ...o });
  }
  ctx.restore();
  if (extra) { ctx.save(); extra(ctx, w, h, 'over'); ctx.restore(); }
  if (!found) {
    // not discovered yet: only a silhouette with a question mark
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#D9CBD2'; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    ctx.font = `900 34px ${getComputedStyle(document.body).fontFamily}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF'; ctx.fillText('?', w / 2, h * 0.56);
  }
}

function buildAlbum() {
  syncCostumes();
  if (keptScreen('album', menuSig(progress.album))) return Promise.resolve();
  $('album-body').innerHTML = '';
  return menuArt.build(albumSteps());
}

function* albumSteps() {
  syncCostumes();
  const body = $('album-body');
  body.innerHTML = '';
  const cards = albumCards();
  const have = cards.filter(c => progress.album.includes(c.id)).length;
  $('album-count').textContent = `${have}/${cards.length}`;
  let group = null, grid = null;
  for (const card of cards) {
    if (card.group !== group) {
      group = card.group;
      const h = document.createElement('h3');
      h.className = 'album-group'; h.textContent = group;
      body.appendChild(h);
      grid = document.createElement('div');
      grid.className = 'album-grid';
      body.appendChild(grid);
    }
    const found = albumFound(card);
    const el = document.createElement('div');
    el.className = 'album-card' + (found ? ' found' : '');
    el.dataset.id = card.id;
    el.innerHTML = `<canvas width="1" height="1" aria-hidden="true"></canvas><b>${found ? card.name : '???'}</b><span>${found ? card.fact : card.hint}</span>`;
    grid.appendChild(el);
    menuArt.add(el.querySelector('canvas'), `album|${card.id}|${found}`, art => spritePicture(c => drawCardArt(c, card, found), art));
    yield;
  }
}

// ── Game ──────────────────────────────────────────────────────────────────────
function setText(el, value) { if (el.textContent !== value) el.textContent = value; }

function updateHud() {
  if (!currentGame) return;
  const st = currentGame.getState();
  setText(hudHamsters, `${st.hamstersHome}/${st.totalHamsters}`);
  const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  if (st.timeLimit) {
    const remaining = Math.max(0, st.timeLimit - Math.floor(st.levelTime));
    setText(hudTimer, mmss(remaining));   // always m:ss, counting down here and up in the stopwatch levels
    // calm colours until the last 10 seconds
    hudTimerWrap.classList.toggle('low', remaining <= 10);
    // …but it warms up before that, so a hard level feels like a race
    hudTimerWrap.classList.toggle('warn', remaining > 10 && remaining <= Math.max(20, st.timeLimit * 0.3));
    const tip = `Zbývající čas · 3 hvězdy za méně než ${mmss(st.s3)}, 2 hvězdy za méně než ${mmss(st.s2)}`;
    if (hudTimerWrap.title !== tip) hudTimerWrap.title = tip;
  } else {
    // no limit: a calm stopwatch counting up (the stars still depend on the time)
    setText(hudTimer, mmss(Math.max(0, Math.floor(st.levelTime))));
    const tip = `Čas · 3 hvězdy za méně než ${mmss(st.s3)}, 2 hvězdy za méně než ${mmss(st.s2)}`;
    if (hudTimerWrap.title !== tip) hudTimerWrap.title = tip;
  }
  // the stars still to be won: the last one empties as its target time comes
  // closer, a missed one turns grey; next to them the time it lasts until
  const from = st.starsNow === 3 ? 0 : st.s3, to = st.starsNow === 3 ? st.s3 : st.s2;
  const drain = st.starsNow > 1 ? Math.min(1, Math.max(0, (st.levelTime - from) / (to - from))) : 0;
  hudTimerStars.forEach((el, i) => {
    el.classList.toggle('gone', i >= st.starsNow);
    const y = i === st.starsNow - 1 && i > 0 ? (2.5 + drain * 19.5).toFixed(1) : '0';
    if (hudStarClips[i].getAttribute('y') !== y) hudStarClips[i].setAttribute('y', y);
    el.classList.toggle('hurry', i === st.starsNow - 1 && i > 0 && to - st.levelTime <= 5 && !st.won);   // about to be lost: it wobbles
  });
  // in plain words: how long this many stars can still be won
  const secs = Math.max(1, Math.ceil(to - st.levelTime));
  const next = st.starsNow > 1 && !st.won ? `<span class="tn-long">${st.starsNow} hvězdy: </span>ještě ${secs} s` : '';
  if (hudTimerNext.innerHTML !== next) hudTimerNext.innerHTML = next;
  _state.game = st;
}

function setPauseIcon(paused) {
  btnPause.innerHTML = icon(paused ? 'play' : 'pause', 26);
  btnPause.setAttribute('aria-label', paused ? 'Pokračovat' : 'Pauza');
}
function setMuteIcon(m) {
  btnMute.innerHTML = icon(m ? 'soundOff' : 'soundOn', 26);
  btnMute.setAttribute('aria-label', m ? 'Zapnout zvuk' : 'Vypnout zvuk');
}

function startLevel(n) {
  stopGame();

  currentLevel = n;
  showScreen('game');
  setPauseIcon(false);

  // HUD initial state
  const lvl = getLevel(n);
  hudLevel.textContent = lvl.badge || n;
  hudTimerWrap.classList.toggle('stopwatch', !lvl.timeLimit);
  hudTimerWrap.classList.remove('low');
  hudCoins.textContent = fmtCoins(progress.coins);

  $('level-loading').hidden = false;
  const game = currentGame = new Game(canvas, n, progress, {
    onReady() {
      $('level-loading').hidden = true;
      if (game.backgroundCanvas) backgroundCanvas.classList.add('game-active');
    },
    onComplete(result) { if (currentGame === game) onLevelComplete(result); },
    onFail(info) { if (currentGame === game) onLevelFail(info); },
    onCoinsChange(total) {
      progress.coins = total;
      hudCoins.textContent = fmtCoins(total);
      saveProgress(progress);
    },
    onDiscover: discover,
    onSecret(id) {
      saveProgress(progress);
      game.foundSecrets = [...(game.foundSecrets || []), id];
      if (secretHunter()) game.newCards.push('m_tajemstvi');
    },
  }, { deferArt: true, backgroundCanvas });
  game.start();
  updateHud();

  // HUD tick for hamsters + timer
  hudInterval = setInterval(() => {
    if (currentGame !== game) { clearInterval(hudInterval); return; }
    updateHud();
  }, 200);
}

function onLevelComplete(result) {
  // The finished level keeps rendering behind the popup, input is blocked by the overlay
  updateHud();
  const n = result.levelNum, isSecret = typeof n === 'string', next = isSecret ? MAX_LEVELS + 1 : n + 1;
  const nextWasOpen = !isSecret && next <= MAX_LEVELS && isUnlocked(next, progress);
  const wasOpen = SECRET_LEVELS.filter(s => isSecretUnlocked(s.id, progress)).map(s => s.id);

  // Update progress
  const prev = progress.levelStars[n] || 0;
  if (result.stars > prev) progress.levelStars[n] = result.stars;
  progress.coins += result.coinsEarned;
  if (!isSecret && n >= (progress.unlockedLevel || 1)) progress.unlockedLevel = Math.min(MAX_LEVELS, next);
  // secret levels this win has opened (all three stars of a world, every other secret finished…)
  const justOpened = SECRET_LEVELS.filter(s => !wasOpen.includes(s.id) && isSecretUnlocked(s.id, progress)).map(s => s.id);
  for (const id of justOpened) {
    if (!progress.secrets) progress.secrets = [];
    if (!progress.secrets.includes(id)) progress.secrets.push(id);
  }
  saveProgress(progress);
  // …and the ones found by tapping while the level ran
  const newSecrets = [...new Set([...(currentGame && currentGame.foundSecrets || []), ...justOpened])];
  if (secretHunter()) result.newCards.push('m_tajemstvi');
  hudCoins.textContent = fmtCoins(progress.coins);

  // Build complete screen
  const finale = n === FINALE_LEVEL;
  mood = result.stars === 3 || n === 60 || finale || isSecret ? { eyes: 'happy', mouth: 'grin', seed: false } : {};
  $('complete-title').textContent = finale ? 'Velké finále!' : n === 60 ? 'Mistr vesmíru!' : isSecret ? 'Tajný úspěch!' : pick(WIN_TITLES[result.stars] || WIN_TITLES[1]);
  $('complete-line').textContent = finale
    ? `Všech ${FINALE_LEVEL} úrovní je za tebou! Křečci tančí na duze a děkují za to největší dobrodružství.`
    : n === 60
    ? 'Všech šedesát úrovní je za tebou! Křečci mávají z rakety a děkují za nejlepší dobrodružství.'
    : isSecret ? 'Zvládla jsi tajnou bonusovou úroveň! Křečci tleskají tlapkami.'
    : pick(WIN_LINES);
  $('complete-stars').innerHTML = starsHtml(result.stars, 52);
  $('complete-coins').innerHTML = `${icon('coin', 26)}<b>+${result.coinsTotal}</b>`;
  const combo = $('complete-combo');
  combo.style.display = result.bestCombo >= 2 ? '' : 'none';
  combo.innerHTML = `<b>${result.bestCombo}× série</b>`;

  const news = [];
  const cards = result.newCards.length;
  if (cards) news.push(`${icon('album', 22)}<span>${cards} ${plural(cards, 'nová kartička', 'nové kartičky', 'nových kartiček')} v albu!</span>`);
  for (const id of newSecrets) news.push(`${icon('star', 22)}<span>${SECRET_UI.opened(SECRET_LEVELS.find(s => s.id === id).name)}</span>`);
  offerSecret($('btn-play-secret'), newSecrets);
  const nextBtn = $('btn-next-level');
  if (isSecret) {
    nextBtn.style.display = 'none';
    news.push(`${icon('star', 22)}<span>Tajná úroveň splněna! Zkus ji zlepšit na všechny tři hvězdičky.</span>`);
  } else if (next > MAX_LEVELS) {
    nextBtn.style.display = 'none';
    news.push(`${icon('heart', 22)}<span>${finale ? 'Všech dvacet světů je uklizených. Jsi nejlepší lapač křečků na světě!'
      : `Všech ${ROOMS.length} světů je uklizených! Křečci už pro tebe staví další svět.`}</span>`);
  } else if (isUnlocked(next, progress)) {
    nextBtn.style.display = '';
    // after the space finale the rocket lands in the next world: the adventure goes on
    if (n === 60) news.push(`${icon('home', 22)}<span>Raketa přistála v novém světě: ${ROOMS[roomIndexOf(next)].name}! Pokračuj dál.</span>`);
    else if (!nextWasOpen && roomIndexOf(next) !== roomIndexOf(n)) news.push(`${icon('home', 22)}<span>Nový pokoj: ${ROOMS[roomIndexOf(next)].name}!</span>`);
  } else {
    nextBtn.style.display = 'none';
    const room = ROOMS[roomIndexOf(next)];
    news.push(`${icon('lock', 22)}<span>${room.name}: ${HINT_NEED_STARS(room.stars - totalStars(progress)).toLowerCase()}. Zkus vylepšit starší úrovně!</span>`);
  }
  $('complete-news').innerHTML = news.map(t => `<div class="news">${t}</div>`).join('');
  nextBtn.onclick = () => startLevel(next);

  $('btn-retry').onclick = () => startLevel(n);
  $('btn-to-levels').onclick = () => { stopGame(); showScreen('levels'); };

  showScreen('complete');
}

// "Hrát tajnou úroveň": offered on the result screen when this level has opened one
function offerSecret(btn, ids) {
  btn.style.display = ids.length ? '' : 'none';
  if (ids.length) btn.onclick = () => startLevel(ids[ids.length - 1]);
}
// All the secret levels found: the album card Lovec tajemství (true the first time)
function secretHunter() {
  return SECRET_LEVELS.every(s => isSecretUnlocked(s.id, progress)) && discover('m_tajemstvi');
}

function onLevelFail(info) {
  updateHud();
  mood = { eyes: 'happy', mouth: 'tongue', seed: false };
  $('fail-title').textContent = FAIL_TITLE;
  // the newer levels know what usually goes wrong and say how to do it
  const tip = getLevel(info.levelNum).tip;
  $('fail-line').textContent = tip ? `Tip: ${tip}` : pick(FAIL_LINES);
  $('fail-home').innerHTML = `${icon('hamster', 26)}<b>Doma ${info.home} z ${info.total}</b>`;
  const ext = $('btn-fail-extend');
  ext.style.display = info.canExtend ? '' : 'none';
  ext.onclick = () => { if (currentGame) { currentGame.addTime(20); showScreen('game'); } };
  offerSecret($('btn-fail-secret'), currentGame && currentGame.foundSecrets || []);
  $('btn-fail-retry').onclick = () => startLevel(info.levelNum);
  $('btn-fail-levels').onclick = () => { stopGame(); showScreen('levels'); };
  showScreen('fail');
}

// ── Shop ──────────────────────────────────────────────────────────────────────
function openShop() {
  if (!shop) {
    shop = new Shop(screens.shop, previewCanvas, progress, () => {
      progress = loadProgress();
      syncCostumes();
      showScreen('title');
    });
  } else {
    shop.progress = progress;
  }
  return shop.open(viewEpoch);
}

// ── HUD controls + pause menu ─────────────────────────────────────────────────
function setPaused(paused) {
  if (!currentGame || currentScreen !== 'game') return;
  if (paused) currentGame.pause(); else currentGame.resume();
  screens.pause.classList.toggle('active', paused);
  setPauseIcon(paused);
}

btnPause.addEventListener('click', () => { if (currentGame) setPaused(!currentGame.paused); });
$('btn-resume').addEventListener('click', () => setPaused(false));
$('btn-pause-retry').addEventListener('click', () => startLevel(currentLevel));
$('btn-pause-levels').addEventListener('click', () => { stopGame(); showScreen('levels'); });
$('btn-pause-home').addEventListener('click', () => { stopGame(); showScreen('title'); });

btnMute.addEventListener('click', () => { setMuteIcon(toggleMute()); sfx('tap'); });

document.addEventListener('visibilitychange', () => {
  if (document.hidden && currentGame && !currentGame.paused && !currentGame.won) setPaused(true);
});

// ── Resize ────────────────────────────────────────────────────────────────────
let resizeT = 0;
window.addEventListener('resize', () => {
  viewEpoch++;
  if (currentGame) currentGame.relayout();
  clearTimeout(resizeT);
  resizeT = setTimeout(() => { if (currentScreen === 'levels') buildLevelSelect(screens.levels.scrollTop); }, 150);
});

// ── Test hook ─────────────────────────────────────────────────────────────────
const _state = { screen: 'title', game: null };
window.__krecek = {
  get draha() { return courseBuilder().hook; },
  get state() {
    _state.screen = currentScreen;
    if (currentGame) _state.game = currentGame.getState();
    return _state;
  },
  get game() { return currentGame; },
  startLevel(n) { startLevel(n); return currentGame.ready; },
  forceWin()    { if (currentGame) currentGame.forceWin(); },
  getProgress() { return progress; },
  show(name)    { stopGame(); return showScreen(name); },
  isUnlocked(n) { return isUnlocked(n, progress); },
};

// ── Boot ──────────────────────────────────────────────────────────────────────
syncCostumes();
showScreen('title');
prepaintMenus();
