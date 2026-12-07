// Main entry — screen management, HUD, test hook
import { loadProgress, saveProgress, resetProgress } from './storage.js';
import { getLevel, MAX_LEVELS } from './levels.js';
import { Game } from './game.js';
import { Shop } from './shop.js';
import { isMuted, toggleMute, unlockAudio } from './audio.js';

const HUD_H = 60;

// ── DOM refs ──────────────────────────────────────────────────────────────────
const canvas        = document.getElementById('gameCanvas');
const hud           = document.getElementById('hud');
const hudLevel      = document.getElementById('hud-level');
const hudHamsters   = document.getElementById('hud-hamsters');
const hudTimer      = document.getElementById('hud-timer');
const hudCoins      = document.getElementById('hud-coins');
const btnPause      = document.getElementById('btn-pause');
const btnMute       = document.getElementById('btn-mute');

const scrTitle      = document.getElementById('screen-title');
const scrLevels     = document.getElementById('screen-levels');
const scrShop       = document.getElementById('screen-shop');
const scrComplete   = document.getElementById('screen-complete');

const previewCanvas = document.getElementById('shop-preview-canvas');

// ── State ─────────────────────────────────────────────────────────────────────
let progress      = loadProgress();
let currentGame   = null;
let currentScreen = 'title';
let currentLevel  = 1;
let shop          = null;

// ── Utility ───────────────────────────────────────────────────────────────────
function showScreen(name) {
  for (const s of [scrTitle, scrLevels, scrShop, scrComplete]) s.classList.remove('active');
  hud.classList.add('hidden');
  canvas.classList.remove('game-active');

  currentScreen = name;
  if (name === 'title')    { scrTitle.classList.add('active'); }
  if (name === 'levels')   { scrLevels.classList.add('active'); buildLevelSelect(); }
  if (name === 'shop')     { scrShop.classList.add('active'); openShop(); }
  if (name === 'complete') { scrComplete.classList.add('active'); }
  if (name === 'game')     { hud.classList.remove('hidden'); canvas.classList.add('game-active'); }
}

// ── Title screen ──────────────────────────────────────────────────────────────
document.getElementById('btn-play').addEventListener('click', () => {
  unlockAudio();
  startLevel(progress.unlockedLevel || 1);
});
document.getElementById('btn-levels').addEventListener('click', () => { unlockAudio(); showScreen('levels'); });
document.getElementById('btn-shop-title').addEventListener('click', () => { unlockAudio(); showScreen('shop'); });

// ── Level select ──────────────────────────────────────────────────────────────
document.getElementById('btn-back-levels').addEventListener('click', () => showScreen('title'));

function buildLevelSelect() {
  const grid = document.getElementById('level-grid');
  grid.innerHTML = '';
  for (let n = 1; n <= MAX_LEVELS; n++) {
    const btn = document.createElement('button');
    btn.className = 'level-btn';
    const stars = progress.levelStars[n] || 0;
    const locked = n > (progress.unlockedLevel || 1);
    if (locked) {
      btn.classList.add('locked');
      btn.innerHTML = `<span class="lvl-num">${n}</span><span>🔒</span>`;
      btn.disabled = true;
    } else {
      btn.innerHTML = `<span class="lvl-num">${n}</span><span class="lvl-stars">${'★'.repeat(stars)}${'☆'.repeat(3-stars)}</span>`;
      btn.addEventListener('click', () => { unlockAudio(); startLevel(n); });
    }
    grid.appendChild(btn);
  }
}

// ── Game ──────────────────────────────────────────────────────────────────────
function startLevel(n) {
  if (currentGame) { currentGame.stop(); currentGame = null; }

  currentLevel = n;
  showScreen('game');

  // HUD initial state
  const lvl = getLevel(n);
  hudLevel.textContent    = `Úroveň ${n}`;
  hudHamsters.textContent = `🐹 0/${lvl.hamsterCount}`;
  hudTimer.textContent    = '';
  hudTimer.style.display  = lvl.timeLimit ? 'inline' : 'none';
  hudCoins.textContent    = `🌻 ${progress.coins}`;

  currentGame = new Game(canvas, n, progress, {
    onComplete(result) { onLevelComplete(result); },
    onCoinsChange(total) {
      progress.coins = total;
      hudCoins.textContent = `🌻 ${total}`;
      saveProgress(progress);
    },
  });
  currentGame.start();

  // HUD tick for hamsters + timer
  const hudInterval = setInterval(() => {
    if (!currentGame || currentScreen !== 'game') { clearInterval(hudInterval); return; }
    const st = currentGame.getState();
    hudHamsters.textContent = `🐹 ${st.hamstersHome}/${st.totalHamsters}`;
    if (lvl.timeLimit) {
      const remaining = Math.max(0, lvl.timeLimit - Math.floor(st.levelTime));
      hudTimer.textContent = `⏱ ${remaining}`;
    }
    // Update test hook state
    _state.game = st;
  }, 200);
}

function onLevelComplete(result) {
  if (currentGame) { currentGame.stop(); }

  // Update progress
  const prev = progress.levelStars[result.levelNum] || 0;
  if (result.stars > prev) progress.levelStars[result.levelNum] = result.stars;
  progress.coins += result.coinsEarned;
  if (result.levelNum >= (progress.unlockedLevel || 1)) {
    progress.unlockedLevel = Math.min(MAX_LEVELS, result.levelNum + 1);
  }
  saveProgress(progress);

  // Build complete screen
  const starsEl    = document.getElementById('complete-stars');
  const coinsEl    = document.getElementById('complete-coins');
  const nextBtn    = document.getElementById('btn-next-level');
  starsEl.textContent = '★'.repeat(result.stars) + '☆'.repeat(3 - result.stars);
  coinsEl.textContent = `+${result.coinsEarned} 🌻`;

  nextBtn.style.display = result.levelNum < MAX_LEVELS ? '' : 'none';
  nextBtn.onclick = () => startLevel(result.levelNum + 1);

  document.getElementById('btn-retry').onclick = () => startLevel(result.levelNum);
  document.getElementById('btn-to-levels').onclick = () => showScreen('levels');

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

// ── HUD controls ──────────────────────────────────────────────────────────────
btnPause.addEventListener('click', () => {
  if (!currentGame) return;
  if (currentGame.paused) {
    currentGame.resume();
    btnPause.textContent = '⏸';
  } else {
    currentGame.pause();
    btnPause.textContent = '▶';
  }
});

btnMute.addEventListener('click', () => {
  const m = toggleMute();
  btnMute.textContent = m ? '🔇' : '🔊';
});

// ── Resize ────────────────────────────────────────────────────────────────────
window.addEventListener('resize', () => {
  if (currentGame && currentScreen === 'game') {
    currentGame._resize();
    currentGame.home       = currentGame._computeHome();
    currentGame.structures = currentGame._initStructures();
    // Reposition hamsters that are out-of-bounds
    for (const h of currentGame.hamsters) {
      h.cW = currentGame.W; h.cH = currentGame.H;
      h._clamp();
    }
  }
});

// ── Test hook ─────────────────────────────────────────────────────────────────
const _state = { screen: 'title', game: null };
window.__krecek = {
  get state() {
    _state.screen = currentScreen;
    if (currentGame) _state.game = currentGame.getState();
    return _state;
  },
  startLevel(n) { startLevel(n); },
  forceWin()    { if (currentGame) currentGame.forceWin(); },
  getProgress() { return progress; },
};

// ── Boot ──────────────────────────────────────────────────────────────────────
showScreen('title');
