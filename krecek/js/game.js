// Game loop — manages one level from start to completion
import { getLevel } from './levels.js';
import { Hamster, VARIANTS, HAMSTER_NAMES } from './hamster.js';
import { getItemById } from './items.js';
import {
  drawBackground, drawHome, drawStructure,
  drawCoin, drawBonus, drawTutorialArrow, drawPowerUpGlow,
} from './render.js';
import { playSqueek, playCoin, playHome, playRelease, playWin, unlockAudio } from './audio.js';

const HUD_H = 60;

export class Game {
  constructor(canvas, levelNum, progress, callbacks) {
    this.canvas   = canvas;
    this.ctx      = canvas.getContext('2d');
    this.levelNum = levelNum;
    this.progress = progress;
    this.callbacks = callbacks; // { onComplete(result), onCoinsChange(total), onPause() }
    this.level    = getLevel(levelNum);

    this.dpr = window.devicePixelRatio || 1;
    this._resize();

    this.home       = this._computeHome();
    this.structures = this._initStructures();
    this.hamsters   = this._initHamsters();

    this.coins      = [];
    this.bonuses    = [];
    this.activePowerUp = null;
    this.coinTimer  = this.level.coinInterval * 0.5;
    this.bonusTimer = 25 + Math.random() * 20;

    this.levelTime  = 0;
    this.won        = false;
    this.paused     = false;

    // Lid
    this.hasLid  = this.level.hasLid;
    this.lidOpen = false;
    this.lidTimer = 0;

    // Grab state
    this.grabbedHamster = null;
    this._boundDown   = this._onDown.bind(this);
    this._boundMove   = this._onMove.bind(this);
    this._boundUp     = this._onUp.bind(this);

    this.rafId   = null;
    this.lastTime = 0;
  }

  _resize() {
    const dpr = this.dpr;
    const W = window.innerWidth, H = window.innerHeight;
    this.canvas.style.width  = W + 'px';
    this.canvas.style.height = H + 'px';
    this.canvas.width  = W * dpr;
    this.canvas.height = H * dpr;
    this.W = W; this.H = H;
  }

  _computeHome() {
    const W = this.W, H = this.H;
    const hw = Math.max(100, Math.min(160, W * 0.22));
    const hh = Math.max(80,  Math.min(130, H * 0.18));
    return { x: W - hw - 14, y: HUD_H + 14, w: hw, h: hh };
  }

  _initStructures() {
    const W = this.W, H = this.H;
    const playH = H - HUD_H;
    return this.level.structures.map(s => {
      if (s.type === 'tube') {
        const px1 = s.fx1 * W, py1 = HUD_H + s.fy1 * playH;
        const px2 = s.fx2 * W, py2 = HUD_H + s.fy2 * playH;
        const dx = px2-px1, dy = py2-py1;
        return { type:'tube', px1, py1, px2, py2, length: Math.sqrt(dx*dx+dy*dy), r: 22 };
      }
      if (s.type === 'house') {
        return { type:'house', px: s.fx*W, py: HUD_H + s.fy*playH, r: 38 };
      }
      if (s.type === 'wheel') {
        return { type:'wheel', px: s.fx*W, py: HUD_H + s.fy*playH, r: 36 };
      }
      if (s.type === 'bridge') {
        return { type:'bridge', px: s.fx*W, py: HUD_H + s.fy*playH, pw: s.fw*W };
      }
      return s;
    });
  }

  _initHamsters() {
    const hamsters = [];
    const hm = this.home;
    for (let i = 0; i < this.level.hamsterCount; i++) {
      let x, y, tries = 0;
      do {
        x = 50 + Math.random() * (this.W - 100);
        y = HUD_H + 50 + Math.random() * (this.H - HUD_H - 100);
        tries++;
      } while (tries < 40 && (x > hm.x - 60 && x < hm.x + hm.w + 60 && y > hm.y - 40 && y < hm.y + hm.h + 40));
      const v = VARIANTS[i % VARIANTS.length];
      const n = HAMSTER_NAMES[i % HAMSTER_NAMES.length];
      hamsters.push(new Hamster(i, x, y, this.W, this.H, this.level.hamsterSpeed, v, n));
    }
    return hamsters;
  }

  get hamstersHome() {
    return this.hamsters.filter(h => h.state === 'home').length;
  }

  start() {
    this.lastTime = performance.now();
    this.canvas.addEventListener('pointerdown',  this._boundDown,   { passive: false });
    this.canvas.addEventListener('pointermove',  this._boundMove,   { passive: false });
    this.canvas.addEventListener('pointerup',    this._boundUp,     { passive: false });
    this.canvas.addEventListener('pointercancel',this._boundUp,     { passive: false });
    this.rafId = requestAnimationFrame(this._loop.bind(this));
  }

  stop() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = null;
    this.canvas.removeEventListener('pointerdown',  this._boundDown);
    this.canvas.removeEventListener('pointermove',  this._boundMove);
    this.canvas.removeEventListener('pointerup',    this._boundUp);
    this.canvas.removeEventListener('pointercancel',this._boundUp);
  }

  pause()  { this.paused = true; }
  resume() { this.paused = false; this.lastTime = performance.now(); }

  forceWin() {
    for (const h of this.hamsters) {
      if (h.state !== 'home') {
        const hm = this.home;
        h.state = 'home';
        h.x = hm.x + hm.w * 0.5; h.y = hm.y + hm.h * 0.65;
      }
    }
  }

  _loop(now) {
    if (!this.rafId) return;
    if (!this.paused) {
      const dt = Math.min((now - this.lastTime) / 1000, 0.1);
      this.lastTime = now;
      this.update(dt);
    } else {
      this.lastTime = now;
    }
    this.render();
    this.rafId = requestAnimationFrame(this._loop.bind(this));
  }

  update(dt) {
    if (this.won) return;
    this.levelTime += dt;

    // ---- Coins ----
    this.coinTimer -= dt;
    if (this.coinTimer <= 0) {
      this.coinTimer = this.level.coinInterval;
      this._spawnCoin();
    }
    this.coins = this.coins.filter(c => { c.lifetime -= dt; return c.lifetime > 0; });

    // ---- Bonuses ----
    if (this.level.bonusChance > 0) {
      this.bonusTimer -= dt;
      if (this.bonusTimer <= 0) {
        this.bonusTimer = 22 + Math.random() * 20;
        if (Math.random() < this.level.bonusChance) this._spawnBonus();
      }
    }
    this.bonuses = this.bonuses.filter(b => { b.lifetime -= dt; return b.lifetime > 0; });

    // ---- Active power-up ----
    if (this.activePowerUp) {
      this.activePowerUp.timeLeft -= dt;
      if (this.activePowerUp.timeLeft <= 0) this.activePowerUp = null;
    }

    // ---- Lid ----
    if (this.hasLid) {
      this.lidTimer += dt;
      const cycle = 8, openDur = 2.5;
      this.lidOpen = (this.lidTimer % cycle) < openDur;
    }

    // ---- Hamsters ----
    for (const h of this.hamsters) {
      if (h === this.grabbedHamster) continue;
      h.cW = this.W; h.cH = this.H;
      h.update(dt, this.structures, this.home, this.activePowerUp, this.hasLid, this.lidOpen);
    }

    // ---- Win check ----
    if (this.hamstersHome >= this.hamsters.length && !this.won) {
      this._onWin();
    }

    // ---- Time limit ----
    if (this.level.timeLimit && this.levelTime > this.level.timeLimit && !this.won) {
      this.level.timeLimit = null; // extend timer (kid-friendly)
    }
  }

  _spawnCoin() {
    const x = 40 + Math.random() * (this.W - 80);
    const y = HUD_H + 40 + Math.random() * (this.H - HUD_H - 80);
    this.coins.push({ id: Math.random(), x, y, lifetime: 9 });
  }

  _spawnBonus() {
    const types = ['bait','slowmo','magnet','freeze'];
    const type = types[Math.floor(Math.random() * types.length)];
    const x = 50 + Math.random() * (this.W - 100);
    const y = HUD_H + 50 + Math.random() * (this.H - HUD_H - 100);
    this.bonuses.push({ id: Math.random(), type, x, y, lifetime: 11 });
  }

  _onWin() {
    this.won = true;
    let stars = 1;
    if (this.level.timeLimit) {
      const frac = this.levelTime / this.level.timeLimit;
      stars = frac < 0.5 ? 3 : frac < 0.75 ? 2 : 1;
    } else {
      stars = this.levelTime < 25 ? 3 : this.levelTime < 60 ? 2 : 1;
    }
    const coinsEarned = this.level.hamsterCount * 3 + stars * 5;
    playWin();
    setTimeout(() => {
      this.callbacks.onComplete && this.callbacks.onComplete({ levelNum: this.levelNum, stars, coinsEarned });
    }, 500);
  }

  // ------------------------------------------------------------------ input

  _canvasPos(e) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  _onDown(e) {
    e.preventDefault();
    unlockAudio();
    const { x, y } = this._canvasPos(e);

    // Check coins
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      if ((x-c.x)**2 + (y-c.y)**2 < 20*20) {
        this.coins.splice(i, 1);
        this.progress.coins++;
        playCoin();
        this.callbacks.onCoinsChange && this.callbacks.onCoinsChange(this.progress.coins);
        return;
      }
    }

    // Check bonuses
    for (let i = this.bonuses.length - 1; i >= 0; i--) {
      const b = this.bonuses[i];
      if ((x-b.x)**2 + (y-b.y)**2 < 26*26) {
        this.bonuses.splice(i, 1);
        this.activePowerUp = { type: b.type, timeLeft: 8, cursorX: x, cursorY: y, nearestId: null };
        // For magnet: find nearest hamster
        if (b.type === 'magnet') {
          let near = null, nearD = Infinity;
          for (const h of this.hamsters) {
            if (h.state !== 'home') {
              const d = (h.x-x)**2 + (h.y-y)**2;
              if (d < nearD) { nearD = d; near = h; }
            }
          }
          if (near) this.activePowerUp.nearestId = near.id;
        }
        if (b.type === 'bait') this.activePowerUp.target = { x, y };
        playCoin();
        return;
      }
    }

    // Tap house to peek
    for (const s of this.structures) {
      if (s.type === 'house') {
        if ((x-s.px)**2 + (y-s.py)**2 < (s.r+20)**2) {
          for (const h of this.hamsters) { if (h.inHouse === s) h.tapHouse(); }
        }
      }
    }

    // Grab hamster
    let best = null, bestD = Infinity;
    for (const h of this.hamsters) {
      if (h.containsPoint(x, y)) {
        const d = (x-h.x)**2 + (y-h.y)**2;
        if (d < bestD) { bestD = d; best = h; }
      }
    }
    if (best) {
      this.grabbedHamster = best;
      best.grab(x, y);
      playSqueek();
      try { this.canvas.setPointerCapture(e.pointerId); } catch {}
    }
  }

  _onMove(e) {
    e.preventDefault();
    const { x, y } = this._canvasPos(e);
    if (this.grabbedHamster) this.grabbedHamster.drag(x, y);
    if (this.activePowerUp) {
      this.activePowerUp.cursorX = x;
      this.activePowerUp.cursorY = y;
      if (this.activePowerUp.type === 'bait') this.activePowerUp.target = { x, y };
    }
  }

  _onUp(e) {
    e.preventDefault();
    if (!this.grabbedHamster) return;
    const { x, y } = this._canvasPos(e);
    const placed = this.grabbedHamster.release(x, y, this.home);
    if (placed) {
      playHome();
      this.callbacks.onCoinsChange && this.callbacks.onCoinsChange(this.progress.coins);
    } else {
      playRelease();
    }
    this.grabbedHamster = null;
  }

  // ------------------------------------------------------------------ render

  render() {
    const ctx = this.ctx;
    const dpr = this.dpr;
    const W = this.W, H = this.H;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, W, H);

    drawBackground(ctx, W, H, HUD_H);

    // Power-up overlay tint
    if (this.activePowerUp) drawPowerUpGlow(ctx, this.activePowerUp.type, W, H);

    // Structures
    const t = performance.now() / 1000;
    for (const s of this.structures) drawStructure(ctx, s, t);

    // Home
    drawHome(ctx, this.home, this.level.homeType, this.hasLid ? this.lidOpen : undefined);

    // Coins
    for (const c of this.coins) drawCoin(ctx, c);

    // Bonuses
    for (const b of this.bonuses) drawBonus(ctx, b);

    // Hamsters (y-sorted)
    const sorted = [...this.hamsters].sort((a, b) => a.y - b.y);
    for (const h of sorted) {
      const outfit = this._getOutfit();
      h.draw(ctx, outfit);
    }

    // Tutorial arrow (level 1, first 10s)
    if (this.level.tutorial && this.levelTime < 10) {
      const h = this.hamsters[0];
      if (h && h.state !== 'home') {
        drawTutorialArrow(ctx, h.x, h.y - 55, this.home.x + this.home.w/2, this.home.y + this.home.h/2);
      }
    }

    ctx.restore();
  }

  _getOutfit() {
    const eq = this.progress.equipped;
    if (!eq) return null;
    const outfit = {};
    for (const [slot, id] of Object.entries(eq)) {
      if (id) { const item = getItemById(id); if (item) outfit[slot] = item; }
    }
    return Object.keys(outfit).length ? outfit : null;
  }

  // ---- Public state for test hook ----
  getState() {
    return {
      levelNum: this.levelNum,
      hamsters: this.hamsters.map(h => ({ id: h.id, x: h.x, y: h.y, state: h.state, name: h.name })),
      home: { ...this.home },
      hamstersHome: this.hamstersHome,
      totalHamsters: this.hamsters.length,
      levelTime: this.levelTime,
      coins: this.progress.coins,
    };
  }
}
