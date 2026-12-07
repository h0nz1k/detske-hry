// Main entry — screen management, HUD, test hook
import { loadProgress, saveProgress } from './storage.js';
import { getLevel, MAX_LEVELS } from './levels.js';
import { Game } from './game.js';
import { Shop } from './shop.js';
import { toggleMute, unlockAudio } from './audio.js';
import { icon, hydrateIcons } from './icons.js';
import { mountMascot } from './hamster.js';

// ── DOM refs ──────────────────────────────────────────────────────────────────
const $ = (id) => document.getElementById(id);
const canvas        = $('gameCanvas');
const hud           = $('hud');
const hudLevel      = $('hud-level');
const hudHamsters   = $('hud-hamsters');
const hudTimerWrap  = $('hud-timer-wrap');
const hudTimer      = $('hud-timer');
const hudCoins      = $('hud-coins');
const btnPause      = $('btn-pause');
const btnMute       = $('btn-mute');

const scrTitle      = $('screen-title');
const scrLevels     = $('screen-levels');
const scrShop       = $('screen-shop');
const scrPause      = $('screen-pause');
const scrComplete   = $('screen-complete');

const previewCanvas = $('shop-preview-canvas');

// ── State ─────────────────────────────────────────────────────────────────────
let progress      = loadProgress();
let currentGame   = null;
let currentScreen = 'title';
let currentLevel  = 1;
let shop          = null;

hydrateIcons();
mountMascot($('title-mascot'));
mountMascot($('complete-mascot'));

// ── Utility ───────────────────────────────────────────────────────────────────
function showScreen(name) {
  for (const s of [scrTitle, scrLevels, scrShop, scrPause, scrComplete]) s.classList.remove('active');
  hud.classList.add('hidden');
  canvas.classList.remove('game-active');
  if (shop && name !== 'shop') shop.close();

  currentScreen = name;
  if (name === 'title')    { scrTitle.classList.add('active'); $('title-coins').textContent = progress.coins; }
  if (name === 'levels')   { scrLevels.classList.add('active'); buildLevelSelect(); }
  if (name === 'shop')     { scrShop.classList.add('active'); openShop(); }
  if (name === 'game')     { hud.classList.remove('hidden'); canvas.classList.add('game-active'); }
  // complete: popup over the finished level
  if (name === 'complete') { scrComplete.classList.add('active'); hud.classList.remove('hidden'); canvas.classList.add('game-active'); }
}

function stopGame() {
  if (currentGame) { currentGame.stop(); currentGame = null; }
}

// ── Title screen ──────────────────────────────────────────────────────────────
$('btn-play').addEventListener('click', () => {
  unlockAudio();
  startLevel(progress.unlockedLevel || 1);
});
$('btn-levels').addEventListener('click', () => { unlockAudio(); showScreen('levels'); });
$('btn-shop-title').addEventListener('click', () => { unlockAudio(); showScreen('shop'); });

// ── Level select ──────────────────────────────────────────────────────────────
$('btn-back-levels').addEventListener('click', () => showScreen('title'));

function starsHtml(n, size) {
  let out = '';
  for (let i = 0; i < 3; i++) out += icon(i < n ? 'star' : 'starEmpty', size);
  return out;
}

function buildLevelSelect() {
  const grid = $('level-grid');
  grid.innerHTML = '';
  for (let n = 1; n <= MAX_LEVELS; n++) {
    const btn = document.createElement('button');
    btn.className = 'level-btn';
    const stars = progress.levelStars[n] || 0;
    const locked = n > (progress.unlockedLevel || 1);
    if (locked) {
      btn.classList.add('locked');
      btn.innerHTML = `<span class="lvl-num">${n}</span><span class="lvl-lock">${icon('lock', 20)}</span>`;
      btn.disabled = true;
      btn.setAttribute('aria-label', `Úroveň ${n}, zamčeno`);
    } else {
      btn.innerHTML = `<span class="lvl-num">${n}</span><span class="lvl-stars">${starsHtml(stars, 15)}</span>`;
      btn.setAttribute('aria-label', `Úroveň ${n}, hvězdičky: ${stars}`);
      btn.addEventListener('click', () => { unlockAudio(); startLevel(n); });
    }
    grid.appendChild(btn);
  }
}

// ── Game ──────────────────────────────────────────────────────────────────────
function updateHud() {
  if (!currentGame) return;
  const st = currentGame.getState();
  hudHamsters.textContent = `${st.hamstersHome}/${st.totalHamsters}`;
  if (st.timeLimit) {
    const remaining = Math.max(0, st.timeLimit - Math.floor(st.levelTime));
    hudTimer.textContent = remaining;
    // calm colours until the last 10 seconds
    hudTimerWrap.classList.toggle('low', remaining <= 10);
  }
  _state.game = st;
}

function setPauseIcon(paused) {
  btnPause.innerHTML = icon(paused ? 'play' : 'pause', 26);
  btnPause.setAttribute('aria-label', paused ? 'Pokračovat' : 'Pauza');
}

function startLevel(n) {
  stopGame();

  currentLevel = n;
  showScreen('game');
  setPauseIcon(false);

  // HUD initial state
  const lvl = getLevel(n);
  hudLevel.textContent = n;
  hudTimerWrap.style.display = lvl.timeLimit ? '' : 'none';
  hudTimerWrap.classList.remove('low');
  hudCoins.textContent = progress.coins;

  const game = currentGame = new Game(canvas, n, progress, {
    onComplete(result) { if (currentGame === game) onLevelComplete(result); },
    onCoinsChange(total) {
      progress.coins = total;
      hudCoins.textContent = total;
      saveProgress(progress);
    },
  });
  game.start();
  updateHud();

  // HUD tick for hamsters + timer
  const hudInterval = setInterval(() => {
    if (currentGame !== game) { clearInterval(hudInterval); return; }
    updateHud();
  }, 200);
}

function onLevelComplete(result) {
  // The finished level keeps rendering behind the popup, input is blocked by the overlay
  updateHud();

  // Update progress
  const prev = progress.levelStars[result.levelNum] || 0;
  if (result.stars > prev) progress.levelStars[result.levelNum] = result.stars;
  progress.coins += result.coinsEarned;
  if (result.levelNum >= (progress.unlockedLevel || 1)) {
    progress.unlockedLevel = Math.min(MAX_LEVELS, result.levelNum + 1);
  }
  saveProgress(progress);
  hudCoins.textContent = progress.coins;

  // Build complete screen
  $('complete-stars').innerHTML = starsHtml(result.stars, 52);
  $('complete-coins').innerHTML = `${icon('coin', 26)}<b>+${result.coinsEarned}</b>`;
  const nextBtn = $('btn-next-level');
  nextBtn.style.display = result.levelNum < MAX_LEVELS ? '' : 'none';
  nextBtn.onclick = () => startLevel(result.levelNum + 1);

  $('btn-retry').onclick = () => startLevel(result.levelNum);
  $('btn-to-levels').onclick = () => { stopGame(); showScreen('levels'); };

  showScreen('complete');
}

// ── Shop ──────────────────────────────────────────────────────────────────────
function openShop() {
  if (!shop) {
    shop = new Shop(scrShop, previewCanvas, progress, () => {
      progress = loadProgress();
      showScreen('title');
    });
  } else {
    shop.progress = progress;
  }
  shop.open();
}

// ── HUD controls + pause menu ─────────────────────────────────────────────────
function setPaused(paused) {
  if (!currentGame || currentScreen !== 'game') return;
  if (paused) currentGame.pause(); else currentGame.resume();
  scrPause.classList.toggle('active', paused);
  setPauseIcon(paused);
}

btnPause.addEventListener('click', () => { if (currentGame) setPaused(!currentGame.paused); });
$('btn-resume').addEventListener('click', () => setPaused(false));
$('btn-pause-retry').addEventListener('click', () => startLevel(currentLevel));
$('btn-pause-levels').addEventListener('click', () => { stopGame(); showScreen('levels'); });
$('btn-pause-home').addEventListener('click', () => { stopGame(); showScreen('title'); });

btnMute.addEventListener('click', () => {
  const m = toggleMute();
  btnMute.innerHTML = icon(m ? 'soundOff' : 'soundOn', 26);
  btnMute.setAttribute('aria-label', m ? 'Zapnout zvuk' : 'Vypnout zvuk');
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && currentGame && !currentGame.paused && !currentGame.won) setPaused(true);
});

// ── Resize ────────────────────────────────────────────────────────────────────
window.addEventListener('resize', () => {
  if (currentGame) currentGame.relayout();
});

// ── Test hook ─────────────────────────────────────────────────────────────────
const _state = { screen: 'title', game: null };
window.__krecek = {
  get state() {
    _state.screen = currentScreen;
    if (currentGame) _state.game = currentGame.getState();
    return _state;
  },
  get game() { return currentGame; },
  startLevel(n) { startLevel(n); },
  forceWin()    { if (currentGame) currentGame.forceWin(); },
  getProgress() { return progress; },
};

// ── Boot ──────────────────────────────────────────────────────────────────────
showScreen('title');
