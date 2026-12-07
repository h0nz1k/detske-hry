// Game loop — manages one level from start to completion
import { getLevel } from './levels.js';
import { Hamster, VARIANTS, HAMSTER_NAMES } from './hamster.js';
import { outfitFrom } from './items.js';
import {
  drawBackground, drawRug, drawHomeBack, drawHomeFront, homeSlotPos,
  drawTube, drawHouse, drawWheel, drawBridge,
  drawCoin, drawBonus, drawTutorialArrow, drawHint, drawPowerUpGlow, drawPowerUpBadge,
} from './render.js';
import { playSqueek, playCoin, playHome, playRelease, playWin, unlockAudio } from './audio.js';

export const HUD_H = 64;
const HOME_SCALE = 0.58;   // hamsters inside the home are drawn smaller (further away)
const POWERUP_TIME = 8;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function seededRng(seed) {
  let s = (seed * 1664525 + 1013904223) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

export class Game {
  constructor(canvas, levelNum, progress, callbacks) {
    this.canvas   = canvas;
    this.ctx      = canvas.getContext('2d');
    this.levelNum = levelNum;
    this.progress = progress;
    this.callbacks = callbacks; // { onComplete(result), onCoinsChange(total) }
    this.level    = getLevel(levelNum);
    this.timeLimit = this.level.timeLimit;

    this.dpr = window.devicePixelRatio || 1;
    this._resize();
    this._layout();
    this.hamsters = this._initHamsters();

    this.coins      = [];
    this.bonuses    = [];
    this.activePowerUp = null;
    this.coinTimer  = this.level.coinInterval * 0.5;
    this.bonusTimer = 25 + Math.random() * 20;

    this.levelTime  = 0;
    this.won        = false;
    this.paused     = false;

    // Lid
    this.hasLid   = this.level.hasLid;
    this.lidOpen  = false;
    this.lidTimer = 0;
    this.lidAngle = 0;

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

  // Scene geometry: wall strip on top, floor below; the home stands on the
  // floor in the top-right corner, structures are spread over the floor.
  _layout() {
    const W = this.W, H = this.H;
    const u = this.u = clamp(Math.min(W, H) / 400, 0.9, 1.5);
    const playH = H - HUD_H;
    const wallH = clamp(playH * 0.26, 96, 215);
    const floorY = this.floorY = HUD_H + wallH;
    this.hamR = 26 * u;

    // Home
    // (on low screens it stands further into the room so it can stay big)
    const baseOff = (wallH < 130 ? 62 : 40) * u;
    let hw = Math.min(W * 0.44, 170 * u), hh = hw * 0.72;
    // head-room for the lid: closed (13u) and swung open (≈ 0.3·w)
    const maxW = (wallH + baseOff - 20 * u) / (0.72 + 0.30);
    if (hw > maxW) { hw = maxW; hh = hw * 0.72; }
    this.home = { x: W - hw - 20 * u, y: floorY + baseOff - hh, w: hw, h: hh };

    const r = this.hamR;
    this.area = {
      minX: r + 8 * u, maxX: W - r - 8 * u,
      minY: floorY + r * 0.1, maxY: H - r * 0.68 - 12 * u,
      block: { x0: this.home.x - r - 10 * u, y1: this.home.y + hh + 44 * u },
    };
    this.structures = this._layoutStructures();
  }

  _layoutStructures() {
    let types = this.level.structures;
    if (!types.length) return [];
    const W = this.W, H = this.H, u = this.u, block = this.area.block;
    const rng = seededRng(this.levelNum * 7919);
    const cellsFor = (list) => list.reduce((n, t) => n + (t === 'tube' ? 2 : 1), 0);

    // Grid of cells over the floor; columns under the home start lower
    const x0 = 10 * u, x1 = W - 10 * u;
    const yTop = this.floorY + 30 * u, yBot = H - 16 * u;
    const cols = clamp(Math.floor((x1 - x0) / (165 * u)), 2, 6);
    const rowsFor = (top) => Math.max(1, Math.floor((yBot - top) / (128 * u)));
    const colW = (x1 - x0) / cols;
    const grid = [];
    for (let c = 0; c < cols; c++) {
      const cx0 = x0 + c * colW;
      const top = cx0 + colW > block.x0 ? Math.max(yTop, block.y1 - 14 * u) : yTop;
      const rows = rowsFor(top), rowH = (yBot - top) / rows;
      const col = [];
      for (let r = 0; r < rows; r++) {
        col.push({ c, x: cx0, y: top + r * rowH, w: colW, h: rowH, used: false });
      }
      grid.push(col);
    }
    // Small screens: rather fewer structures than a crowded floor
    const capacity = grid.flat().length;
    if (cellsFor(types) > capacity) types = types.filter((t, i) => types.indexOf(t) === i);
    while (cellsFor(types) > capacity) types = types.slice(0, -1);
    const free = () => grid.flat().filter(c => !c.used);
    const jit = (amp) => (rng() - 0.5) * 2 * amp;
    // Spread things out: always take the spot farthest from what is already placed
    const taken = [{ x: this.home.x + this.home.w / 2, y: this.home.y + this.home.h }];
    const mid = (c) => ({ x: c.x + c.w / 2, y: c.y + c.h / 2 });
    const gap = (p) => Math.min(...taken.map(q => Math.hypot(p.x - q.x, p.y - q.y)));
    const pick = (list, score) => {
      let best = null, bestS = -1;
      for (const it of list) {
        const sc = score(it) + rng() * 50 * u;
        if (sc > bestS) { bestS = sc; best = it; }
      }
      return best;
    };

    const out = [];
    // Tubes first: they span two neighbouring cells
    const ordered = [...types].sort((a, b) => (b === 'tube') - (a === 'tube'));
    for (const type of ordered) {
      if (type === 'tube') {
        const pairs = [];
        for (let c = 0; c + 1 < cols; c++) for (const a of grid[c]) {
          if (a.used) continue;
          const ay = a.y + a.h / 2;
          const b = grid[c + 1].filter(q => !q.used)
            .sort((p, q) => Math.abs(p.y + p.h / 2 - ay) - Math.abs(q.y + q.h / 2 - ay))[0];
          if (b && Math.abs(b.y + b.h / 2 - ay) < 70 * u) pairs.push([a, b]);
        }
        if (!pairs.length) continue;
        const [a, b] = pick(pairs, ([p, q]) => Math.min(gap(mid(p)), gap(mid(q))));
        a.used = b.used = true;
        taken.push(mid(a), mid(b));
        const tr = 25 * u, pad = 56 * u;
        const px1 = a.x + pad, px2 = b.x + b.w - pad;
        const py1 = a.y + a.h / 2 + jit(14 * u), py2 = b.y + b.h / 2 + jit(14 * u);
        const dx = px2 - px1, dy = py2 - py1;
        out.push({
          type, px1, py1, px2, py2, r: tr,
          length: Math.hypot(dx, dy), angle: Math.atan2(dy, dx),
          sortY: Math.max(py1, py2) + tr * 0.9,
          bbox: { x: px1 - tr * 0.5, y: Math.min(py1, py2) - tr, w: dx + tr, h: Math.abs(dy) + tr * 2 },
        });
        continue;
      }
      const cells = free();
      if (!cells.length) break;
      const cell = pick(cells, (c) => gap(mid(c)));
      cell.used = true;
      taken.push(mid(cell));
      const cx = cell.x + cell.w / 2, cy = cell.y + cell.h / 2;
      if (type === 'house') {
        const k = Math.min(1, (cell.w - 14 * u) / (104 * u), (cell.h - 8 * u) / (92 * u));
        const w = 104 * u * k, h = 92 * u * k;
        const px = cx + jit((cell.w - w) / 2 - 6 * u), py = cy + h / 2;
        out.push({
          type, px, py, w, h, sortY: py,
          doorX: px, doorW: w * 0.40, doorH: h * 0.45, doorY: py - h * 0.22,
          bbox: { x: px - w / 2, y: py - h, w, h },
        });
      } else if (type === 'wheel') {
        const R = Math.min(44 * u, (cell.h - 14 * u) / 2, (cell.w - 16 * u) / 2);
        const px = cx + jit(Math.max(0, cell.w / 2 - R - 10 * u)), py = cy + R + 3 * u;
        out.push({
          type, px, py, R, cy: py - R - 6 * u, sortY: py, spin: 0, spinVel: 0, occupied: false,
          bbox: { x: px - R, y: py - 2 * R - 6 * u, w: 2 * R, h: 2 * R + 6 * u },
        });
      } else if (type === 'bridge') {
        const pw = Math.min(150 * u, cell.w - 28 * u), arch = 20 * u;
        const px = cx - pw / 2 + jit(Math.max(0, (cell.w - pw) / 2 - 12 * u)), py = cy + 14 * u;
        out.push({
          type, px, py, pw, arch, sortY: py - 3 * u,
          bbox: { x: px, y: py - arch - 28 * u, w: pw, h: arch + 44 * u },
        });
      }
    }
    return out;
  }

  _initHamsters() {
    const hamsters = [];
    const a = this.area;
    for (let i = 0; i < this.level.hamsterCount; i++) {
      const x = a.minX + Math.random() * (a.maxX - a.minX);
      const y = a.minY + 20 * this.u + Math.random() * (a.maxY - a.minY - 20 * this.u);
      const h = new Hamster(i, x, y, {
        speedMult: this.level.hamsterSpeed,
        variant: VARIANTS[i % VARIANTS.length],
        name: HAMSTER_NAMES[i % HAMSTER_NAMES.length],
        radius: this.hamR, area: a,
      });
      h._clamp();
      hamsters.push(h);
    }
    return hamsters;
  }

  // Called after the window size changes
  relayout() {
    this._resize();
    this._layout();
    for (const h of this.hamsters) {
      h.area = this.area;
      h.speed *= this.hamR / h.radius;
      h.radius = this.hamR;
      if (h.state === 'home') { this._seatAtHome(h, h.homeSlot); continue; }
      if (h.state === 'hiding' || h.state === 'in_tube' || h.state === 'in_wheel') {
        h.state = 'wander'; h.inHouse = h.inWheel = h.tunnelData = null;
      }
      if (h.state !== 'grabbed') { h._clamp(); h._pick(false); }
    }
  }

  get hamstersHome() {
    return this.hamsters.filter(h => h.state === 'home').length;
  }

  _seatAtHome(h, slot) {
    if (slot === null || slot === undefined) {
      const taken = new Set(this.hamsters.filter(o => o !== h && o.state === 'home').map(o => o.homeSlot));
      slot = 0;
      while (taken.has(slot)) slot++;
    }
    const p = homeSlotPos(this.home, slot);
    h.state = 'home'; h.homeSlot = slot; h.lift = 0;
    h.x = p.x; h.y = p.y - h.radius * HOME_SCALE * 0.68;
    h.facingRight = slot % 2 === 0;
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
        if (h === this.grabbedHamster) this.grabbedHamster = null;
        h.inHouse = h.inWheel = h.tunnelData = null;
        this._seatAtHome(h);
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
      this.lidAngle += ((this.lidOpen ? 1 : 0) - this.lidAngle) * Math.min(1, dt * 9);
    }

    // ---- Wheels spin while somebody runs in them ----
    for (const s of this.structures) {
      if (s.type !== 'wheel') continue;
      const runner = this.hamsters.find(h => h.state === 'in_wheel' && h.inWheel === s);
      s.occupied = !!runner;
      const frozen = this.activePowerUp && this.activePowerUp.type === 'freeze';
      const target = runner && !frozen ? (runner.facingRight ? -8 : 8) : 0;
      s.spinVel += (target - s.spinVel) * Math.min(1, dt * 3);
      s.spin += s.spinVel * dt;
    }

    // ---- Hamsters ----
    for (const h of this.hamsters) {
      if (h === this.grabbedHamster) { h.update(dt, this.structures, null, false, false); continue; }
      h.update(dt, this.structures, this.activePowerUp, this.hasLid, this.lidOpen);
    }

    // ---- Win check ----
    if (this.hamstersHome >= this.hamsters.length && !this.won) {
      this._onWin();
    }
  }

  _freeSpot(margin) {
    const a = this.area, b = a.block;
    const x = margin + Math.random() * (this.W - margin * 2);
    let y = this.floorY + margin + Math.random() * (this.H - this.floorY - margin * 2);
    if (x > b.x0 && y < b.y1) y = b.y1 + Math.random() * (this.H - margin - b.y1);
    return { x, y };
  }

  _spawnCoin() {
    const p = this._freeSpot(34 * this.u);
    this.coins.push({ id: Math.random(), x: p.x, y: p.y, lifetime: 9 });
  }

  _spawnBonus() {
    const types = ['bait','slowmo','magnet','freeze'];
    const type = types[Math.floor(Math.random() * types.length)];
    const p = this._freeSpot(44 * this.u);
    this.bonuses.push({ id: Math.random(), type, x: p.x, y: p.y, lifetime: 11 });
  }

  _onWin() {
    this.won = true;
    let stars = 1;
    if (this.timeLimit) {
      const frac = this.levelTime / this.timeLimit;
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
    if (this.paused || this.won) return;
    const { x, y } = this._canvasPos(e);
    const u = this.u;

    // Check coins
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      if ((x-c.x)**2 + (y-c.y)**2 < (26*u)**2) {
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
      if ((x-b.x)**2 + (y-b.y)**2 < (30*u)**2) {
        this.bonuses.splice(i, 1);
        this.activePowerUp = { type: b.type, timeLeft: POWERUP_TIME, cursorX: x, cursorY: y, nearestId: null };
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
      return;
    }

    // Tap house to make the hamsters inside peek out
    for (const s of this.structures) {
      if (s.type !== 'house') continue;
      const b = s.bbox;
      if (x > b.x - 8 && x < b.x + b.w + 8 && y > b.y - 8 && y < b.y + b.h + 8) {
        for (const h of this.hamsters) { if (h.inHouse === s) h.tapHouse(); }
      }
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
    const h = this.grabbedHamster;
    if (!h) return;
    const { x, y } = this._canvasPos(e);
    this.grabbedHamster = null;
    if (h.state !== 'grabbed') return;
    if (h.release(x, y, this.home)) {
      this._seatAtHome(h);
      playHome();
    } else {
      playRelease();
    }
  }

  // ------------------------------------------------------------------ render

  render() {
    const ctx = this.ctx;
    const dpr = this.dpr;
    const W = this.W, H = this.H, u = this.u;
    const t = performance.now() / 1000;
    const outfit = outfitFrom(this.progress.equipped);
    const grabbed = this.grabbedHamster;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, W, H);

    drawBackground(ctx, W, H, HUD_H, this.floorY, u);

    // A rug under the first little house
    const rugHouse = this.structures.find(s => s.type === 'house');
    if (rugHouse) {
      const rw = rugHouse.w * 1.5;
      drawRug(ctx, clamp(rugHouse.px, rw / 2 + 12 * u, W - rw / 2 - 12 * u), rugHouse.py + 2 * u, rw, 34 * u, u);
    }

    // Home with the hamsters living inside
    drawHomeBack(ctx, this.home, this.level.homeType, u);
    const atHome = this.hamsters.filter(h => h.state === 'home').sort((a, b) => a.y - b.y);
    for (const h of atHome) h.draw(ctx, outfit, HOME_SCALE);
    const glow = grabbed ? 0.5 + 0.5 * Math.sin(t * 6)
      : (this.level.tutorial && this.levelTime < 10 ? 0.15 : 0);
    drawHomeFront(ctx, this.home, this.level.homeType, this.hasLid ? this.lidAngle : null, u, glow);

    // Everything standing on the floor, sorted back to front
    const items = [];
    for (const s of this.structures) {
      if (s.type === 'tube') {
        const inside = this.hamsters.filter(h => h.state === 'in_tube' && h.tunnelData && h.tunnelData.tube === s);
        items.push({ y: s.sortY, draw: () => drawTube(ctx, s, u, inside, outfit) });
      } else if (s.type === 'house') {
        const occ = this.hamsters.filter(h => h.state === 'hiding' && h.inHouse === s);
        items.push({ y: s.sortY, draw: () => drawHouse(ctx, s, u, occ, t) });
      } else if (s.type === 'wheel') {
        const runner = this.hamsters.find(h => h.state === 'in_wheel' && h.inWheel === s && h !== grabbed);
        items.push({ y: s.sortY, draw: () => drawWheel(ctx, s, u, runner, outfit) });
      } else if (s.type === 'bridge') {
        items.push({ y: s.sortY, draw: () => drawBridge(ctx, s, u) });
      }
    }
    for (const h of this.hamsters) {
      if (h === grabbed) continue;
      if (h.state === 'wander' || h.state === 'run' || h.state === 'sniff') {
        items.push({ y: h.y + h.radius * 0.68, draw: () => h.draw(ctx, outfit) });
      }
    }
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.draw();

    for (const c of this.coins) drawCoin(ctx, c, u);
    for (const b of this.bonuses) drawBonus(ctx, b, u);

    // Power-up tint + badge
    if (this.activePowerUp) {
      drawPowerUpGlow(ctx, this.activePowerUp.type, W, H);
      drawPowerUpBadge(ctx, this.activePowerUp.type, this.activePowerUp.timeLeft / POWERUP_TIME, 12 * u, HUD_H + 10 * u, u);
    }

    // Tutorial arrow (level 1, first 10s)
    if (this.level.tutorial && this.levelTime < 10 && !grabbed) {
      const h = this.hamsters[0];
      if (h && h.state !== 'home') {
        drawTutorialArrow(ctx, h.x, h.y - h.radius * 1.5, this.home.x + this.home.w / 2, this.home.y + this.home.h * 0.6, u);
      }
    }

    if (this.level.hint) {
      drawHint(ctx, this.level.hint, W, H, u, clamp(Math.min(this.levelTime * 3, 7 - this.levelTime), 0, 1));
    }

    // The hamster being carried is always on top
    if (grabbed) grabbed.draw(ctx, outfit);

    ctx.restore();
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
      timeLimit: this.timeLimit,
      coins: this.progress.coins,
      floorY: this.floorY,
      structures: this.structures.map(s => ({ type: s.type, ...s.bbox })),
    };
  }
}
