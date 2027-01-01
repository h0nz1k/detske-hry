// Game loop — manages one level from start to completion
import { getLevel } from './levels.js';
import { Hamster, VARIANTS, HAM_BASE, frameBudget, takeUrgent, catchGlowSteps } from './hamster.js';
import { outfitFrom } from './items.js';
import { C2, perkTick, drawPerkFloor, drawPerkAir } from './costumes2.js';
import {
  drawRug, drawHomeBack, drawHomeFront, homeSlotPos, rocketHome, homeBounds,
  drawTube, drawHouse, drawWheel, drawBridge,
  drawCoin, drawBonus, drawTutorialArrow, homeLabelBox, drawHomeLabel, drawHint, drawPowerUpGlow, drawPowerUpBadge, FONT,
} from './render.js';
import { drawCat, drawVacuum, drawBall, drawToy, drawPepper, drawFood, drawBubble, bubbleBox, bubbleRect, drawCard, drawBanner, drawCombo, drawMound } from './scene.js';
import { drawRoomBackground, drawRoomScenery, drawRoomAnimation, prepareRoomBackgroundSteps, roomSceneryBands } from './rooms.js';
import { drawDarkness, drawFlashlight, drawWarmGlow, drawMoonPatch, drawMoonBeam, drawOwl, drawOwlPerch, drawCar, drawBelt } from './worlds.js';
import { drawFootprints, drawPartyDecor, drawMagpiePerch, drawMagpie, drawMagpieTarget, drawSnowman, drawCeiling, drawUfoBeam, drawDogBed, drawDog, drawToyBall, drawMoonCat, drawUfo } from './worlds2.js';
import { createWorld3, W3_PROPS } from './worlds3.js';
import { createFinder, wrapSecret, warmStills } from './secrets3.js';
import { createJungle, jungleLayout } from './worlds4.js';
import { createCastle, castleLayout } from './worlds5.js';
import { createBakery, bakeryLayout } from './worlds6.js';
import { canvasScale, FrameQuality, diagnostics } from './quality.js';
import { spriteSteps, dropUrgent, pinRestingSprite, clearPinnedSprites } from './fur.js';
import { layer, stamp } from './material.js';
import { Fx } from './fx.js';
import { LINES, HAMSTER_NAMES, GREY_NAME, GREY_VARIANT, pick } from './texts.js';
import { playSqueek, playCoin, playHome, playRelease, playWin, unlockAudio, sfx } from './audio.js';

let warmCtx = null;   // the one-pixel canvas of the loading frames (see _warmPass)

// the HUD strip: 64 px, plus the notch on phones that have one (it grows by --sat, see style.css)
export let HUD_H = 64;
let _sat = null;
function safeTop() {
  if (!_sat) { _sat = document.createElement('div'); _sat.style.cssText = 'position:fixed;left:0;top:0;width:0;visibility:hidden;pointer-events:none;height:var(--sat)'; document.body.appendChild(_sat); }
  return _sat.offsetHeight || 0;
}
const HOME_SCALE = 0.46;   // hamsters inside the home are drawn smaller (further away)
const POWERUP_TIME = 8;
const COMBO_TIME = 7;      // seconds to bring the next one home and keep the streak

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function seededRng(seed) {
  let s = (seed * 1664525 + 1013904223) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

const drawOrder = (a, b) => a.y - b.y;

export class Game {
  // opts.sim: headless simulation { W, H } — no canvas, no sound, no effects
  constructor(canvas, levelNum, progress, callbacks, opts = {}) {
    this.canvas   = canvas;
    this.sim      = opts.sim || null;
    this.ctx      = this.sim ? null : canvas.getContext('2d');
    this._invalidateBackground = () => { this.backgroundDirty = true; };
    this.backgroundDirty = true;
    this.levelNum = levelNum;
    this.progress = progress;
    this.callbacks = callbacks || {}; // { onComplete, onFail, onCoinsChange, onDiscover }
    this.level    = getLevel(levelNum);
    // Stage lighting, the domino mat and the magnifier blend with or read
    // the scenery. Keep their source pixels on the same canvas.
    const blend = this.level.room.id === 'podium' || ['tiny', 'domino'].includes(this.level.sx?.mode);
    this.backgroundCanvas = blend ? null : opts.backgroundCanvas || null;
    this.timeLimit = this.level.timeLimit;
    this.extraTime = 0; this.usedExtra = false;
    this.outfit   = outfitFrom(progress.equipped);
    this.costume  = this.outfit && this.outfit.costume ? this.outfit.costume.id : null;
    this.costume2 = !!C2[this.costume]; this.perkFx = [];   // block and stage costumes: perks in costumes2.js
    this.fx = new Fx(); this.fx.quiet = !!this.sim;
    this.frameMs = [];
    this.warmQueue = [];
    this.homeHamsters = [];
    this.renderItems = [];

    this.dpr = this.sim ? 1 : canvasScale();
    this.artScale = this.dpr;
    this.deferArt = opts.deferArt;
    this.quality = new FrameQuality();
    this._boundLoop = this._loop.bind(this);
    this._resize();
    this.time = 0;
    this.pointer = { x: -999, y: -999, active: false, down: false, hover: 0 };
    this.foods = []; this.bubbles = []; this.newCards = [];
    this.cat = null; this.vacuum = null; this.pepper = null; this.toys = null;
    this.structures = [];
    this.moons = []; this.owl = null;          // the attic: moonlight on the floor, the owl Hu-Hu
    this.footprints = []; this.magpie = null; this.snowman = null;   // world 8: winter garden
    this.dog = null; this.toyBall = null; this.ballHold = null; this.dogHold = null;   // world 9: Bobík
    this.moonCat = null; this.ufo = null;      // world 10: space
    this.w3 = null;                            // worlds 11+: see worlds3.js
    this._layout();
    this.w3 = wrapSecret(this, createWorld3(this));   // (a secret level adds its own rule, see secrets3.js)
    this.sf = createFinder(this);                     // the thing a secret riddle names in this world
    this.w4 = createJungle(this, HUD_H) || createCastle(this, HUD_H) || createBakery(this, HUD_H);   // (the castle and the patisserie answer the same calls)
    // the attic at night: the flashlight shines where the finger (the mouse) is
    this.light = this.level.dark ? { x: this.W * 0.42, y: (this.floorY + this.H) / 2, R: 150 * this.u * this.level.dark } : null;
    this.darkK = 0;
    this.hamsters = this._initHamsters();

    this.coins      = [];
    this.bonuses    = [];
    this.activePowerUp = null;
    this.coinTimer  = this.level.coinInterval * 0.5;
    this.bonusTimer = 18 + Math.random() * 15;
    this.foodTimer  = 3;
    this.chatTimer  = 5 + Math.random() * 4;
    this.sayGap = 0;

    this.levelTime  = 0;
    this.won        = false;
    this.failed     = false;
    this.paused     = false;
    this.combo = 0; this.comboT = 0; this.bestCombo = 0;
    this.earned = 0; this.drops = 0;
    this.card = null;
    const num = this.level.num || this.levelNum;
    const firstInRoom = typeof this.levelNum === 'number' && (num - 1) % 6 === 0 && num > 1;
    this.banner = this.level.title || (firstInRoom ? this.level.room.name : null);
    this.bannerT = 0;

    // Lid (only the escape artists can open it)
    this.hasLid   = this.level.hasLid;
    this.lidAngle = 0; this.lidOpenT = 0;
    this.picker = null;

    // Grab state
    this.grabbedHamster = null;
    this.hold = null;
    this._boundDown   = this._onDown.bind(this);
    this._boundMove   = this._onMove.bind(this);
    this._boundUp     = this._onUp.bind(this);

    this.rafId   = null;
    this.lastTime = 0;
    this._startEvent();
  }

  _resize() {
    if (this.sim) { this.W = this.sim.W; this.H = this.sim.H; return; }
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
    HUD_H = 64 + safeTop();
    if (this.level.w4) { jungleLayout(this, HUD_H); return; }
    if (this.level.w5) { castleLayout(this, HUD_H); return; }
    if (this.level.w6) { bakeryLayout(this, HUD_H); return; }
    const playH = H - HUD_H;
    const wallH = clamp(playH * 0.26, 96, 215);
    const floorY = this.floorY = HUD_H + wallH;
    // big enough for the fur, the pouches and the paws to read at play size;
    // an upright phone has a long floor, so there they can be bigger still
    this.hamR = HAM_BASE * u * (H > W * 1.3 ? 1.16 : 1);

    // Home
    // (on low screens it stands further into the room so it can stay big)
    const baseOff = (wallH < 130 ? 62 : 40) * u;
    let hw = Math.min(W * 0.44, 170 * u), hh = hw * 0.72;
    // head-room for the lid: closed (13u) and swung open (≈ 0.3·w)
    const maxW = (wallH + baseOff - 20 * u) / (0.72 + 0.30);
    if (hw > maxW) { hw = maxW; hh = hw * 0.72; }
    this.home = { x: W - hw - 20 * u, y: floorY + baseOff - hh, w: hw, h: hh };
    if (this.level.homeType === 'rocket') this.home = rocketHome(W, H, HUD_H, floorY, u);
    const hb = homeBounds(this.home);

    const r = this.hamR, maxY = H - r - Math.max(8, 8 * u);
    this.area = {
      minX: r + 8 * u, maxX: W - r - 8 * u,
      // (the lowest spot leaves the whole hamster, feet and shadow, clear of the bottom edge)
      minY: floorY + r * 0.1, maxY,
      // (a home reaching nearly to the bottom, the rocket on a low screen, still leaves a
      // lane under it: the hamsters may walk in front of its base)
      block: { x0: hb.x - r - 10 * u, y1: Math.min(hb.y + hb.h + 44 * u, maxY - r * 1.2) },
    };
    this.structures = this._layoutStructures();
  }

  _layoutStructures() {
    const lv = this.level;
    // the cat and the toy corner take a floor cell each, like the structures
    let types = [...(lv.cat ? ['cat'] : []), ...(lv.moon > 0 ? Array(lv.moon).fill('moon') : []), ...(lv.toys ? ['toys'] : []), ...(lv.belt ? ['belt'] : []), ...lv.structures];
    this.cat = null; this.toys = null; this.pepper = null; this.moons = []; this.owl = null;
    this.magpie = null; this.snowman = null;
    this.dog = null; this.toyBall = null;
    this.moonCat = null; this.ufo = null;
    const W = this.W, H = this.H, u = this.u, block = this.area.block;
    const hb = homeBounds(this.home), homeBottom = hb.y + hb.h;
    const num = lv.num || this.levelNum;
    const rng = seededRng(num * 7919);
    const cellsFor = (list) => list.reduce((n, t) => n + (t === 'tube' || t === 'belt' ? 2 : 1), 0);

    // Grid of cells over the floor; columns under the home start lower
    const x0 = 10 * u, x1 = W - 10 * u;
    const yTop = this.floorY + 30 * u, yBot = H - 16 * u;
    const cols = clamp(Math.floor((x1 - x0) / (165 * u)), 2, 6);
    const rowsFor = (top) => Math.max(1, Math.floor((yBot - top) / (128 * u)));
    const colW = (x1 - x0) / cols;
    const grid = [];
    for (let c = 0; c < cols; c++) {
      const cx0 = x0 + c * colW;
      const top = cx0 + colW > block.x0 ? Math.max(yTop, block.y1 - 14 * u, homeBottom + 30 * u) : yTop;
      const rows = rowsFor(top), rowH = (yBot - top) / rows;
      const col = [];
      // (no cells under a home that reaches nearly down to the bottom, like the rocket)
      if (rowH >= 48 * u) for (let r = 0; r < rows; r++) {
        col.push({ c, x: cx0, y: top + r * rowH, w: colW, h: rowH, used: false });
      }
      grid.push(col);
    }
    // Small screens: rather fewer structures than a crowded floor
    const capacity = grid.flat().length - 1;   // always keep one cell free to run around
    if (cellsFor(types) > capacity) types = types.filter((t, i) => types.indexOf(t) === i || t === 'moon');
    while (cellsFor(types) > capacity) types = types.slice(0, -1);
    const free = () => grid.flat().filter(c => !c.used);
    const jit = (amp) => (rng() - 0.5) * 2 * amp;
    // Spread things out: always take the spot farthest from what is already placed
    const taken = [{ x: hb.x + hb.w / 2, y: homeBottom }];
    const mid = (c) => ({ x: c.x + c.w / 2, y: c.y + c.h / 2 });
    const gap = (p) => Math.min(...taken.map(q => Math.hypot(p.x - q.x, p.y - q.y)));
    const pickBest = (list, score) => {
      let best = null, bestS = -Infinity;
      for (const it of list) {
        const sc = score(it) + rng() * 50 * u;
        if (sc > bestS) { bestS = sc; best = it; }
      }
      return best;
    };
    const centre = { x: W / 2, y: (this.floorY + H) / 2 };

    const out = [];
    // The cat first (it wants the middle), then tubes: they span two neighbouring cells
    const rank = (t) => (t === 'cat' || t === 'moon' ? 3 : t === 'belt' ? 2.5 : t === 'tube' ? 2 : t === 'toys' ? 1 : 0);
    const ordered = [...types].sort((a, b) => rank(b) - rank(a));
    for (const type of ordered) {
      if (type === 'tube' || type === 'belt') {
        const pairs = [];
        for (let c = 0; c + 1 < cols; c++) for (const a of grid[c]) {
          if (a.used) continue;
          const ay = a.y + a.h / 2;
          const b = grid[c + 1].filter(q => !q.used)
            .sort((p, q) => Math.abs(p.y + p.h / 2 - ay) - Math.abs(q.y + q.h / 2 - ay))[0];
          if (b && Math.abs(b.y + b.h / 2 - ay) < 70 * u) pairs.push([a, b]);
        }
        if (!pairs.length) continue;
        const [a, b] = pickBest(pairs, ([p, q]) => Math.min(gap(mid(p)), gap(mid(q))));
        a.used = b.used = true;
        taken.push(mid(a), mid(b));
        if (type === 'belt') {
          // conveyor belt: a flat strip that carries whoever stands on it sideways
          const hgt = 58 * u, y = (a.y + a.h / 2 + b.y + b.h / 2) / 2, bx0 = a.x + 16 * u, bx1 = b.x + b.w - 16 * u;
          out.push({
            type, x0: bx0, x1: bx1, y, hgt, dir: num % 2 ? 1 : -1, speed: (lv.belt === 2 ? 84 : 56) * u, phase: 0,
            sortY: y - hgt * 2,
            bbox: { x: bx0 - 5 * u, y: y - hgt / 2 - 4 * u, w: bx1 - bx0 + 10 * u, h: hgt + 8 * u },
          });
          continue;
        }
        const tr = 31 * u, pad = 58 * u;
        const px1 = a.x + pad, px2 = b.x + b.w - pad;
        const py1 = a.y + a.h / 2 + jit(14 * u), py2 = b.y + b.h / 2 + jit(14 * u);
        const dx = px2 - px1, dy = py2 - py1;
        out.push({
          type, px1, py1, px2, py2, r: tr, ...(lv.room.tube ? { skin: lv.room.tube } : {}),
          length: Math.hypot(dx, dy), angle: Math.atan2(dy, dx),
          sortY: Math.max(py1, py2) + tr * 0.9,
          bbox: { x: px1 - tr * 0.5, y: Math.min(py1, py2) - tr, w: dx + tr, h: Math.abs(dy) + tr * 2 },
        });
        continue;
      }
      const cells = free();
      if (!cells.length) break;
      const cell = type === 'cat' || (type === 'moon' && !this.moons.length)
        ? pickBest(cells, (c) => -Math.hypot(mid(c).x - centre.x, mid(c).y - centre.y))
        : pickBest(cells, (c) => gap(mid(c)));
      cell.used = true;
      taken.push(mid(cell));
      const cx = cell.x + cell.w / 2, cy = cell.y + cell.h / 2;
      if (type === 'cat') {
        const r = Math.min(46 * u, cell.w * 0.26, cell.h * 0.36);
        this.cat = { x: cx, y: cy, r, zone: r * 2.25, mode: lv.cat, state: 'sleep', timer: 6 + rng() * 2, purr: 0,
          bbox: { x: cx - r * 1.2, y: cy - r * 0.9, w: r * 2.4, h: r * 1.7 } };
      } else if (type === 'moon') {
        // a patch of moonlight: hamsters walk through it, but nobody may be carried through
        const rx = Math.min(cell.w * 0.45, 104 * u), ry = Math.min(cell.h * 0.38, rx * 0.6);
        this.moons.push({ x: cx, y: cy, rx, ry });
      } else if (type === 'toys') {
        // the plush toys are as big as a hamster where the cell allows, smaller where it does not
        const n = lv.toys + 1, perRow = Math.min(n, 3), rows = Math.ceil(n / perRow);
        const r = Math.min(this.hamR, (cell.w - 10 * u) / (1.9 * (perRow - 1) + 2), (cell.h - 8 * u) / (1.75 * (rows - 1) + 1.8));
        const pts = [];
        for (let i = 0; i < n; i++) {
          const row = Math.floor(i / perRow), inRow = Math.min(perRow, n - row * perRow), k = i - row * perRow;
          pts.push({ x: cx + (k - (inRow - 1) / 2) * r * 1.9 + jit(3 * u), y: cy + (row - (rows - 1) / 2) * r * 1.75 + jit(3 * u) });
        }
        const spotI = Math.floor(rng() * n) % n;
        const items = pts.filter((_, i) => i !== spotI).map((p, i) => ({ ...p, kind: i === 1 ? 'bear' : 'plush', variant: i + 1 + Math.floor(rng() * 3), wob: 0 }));
        this.toys = { items, spot: pts[spotI], r,
          bbox: { x: Math.min(...pts.map(p => p.x)) - r, y: Math.min(...pts.map(p => p.y)) - r, w: (perRow - 1) * r * 1.9 + r * 2 + 6 * u, h: (rows - 1) * r * 1.75 + r * 1.8 } };
      } else if (type === 'house') {
        const k = Math.min(1, (cell.w - 14 * u) / (104 * u), (cell.h - 8 * u) / (92 * u));
        const w = 104 * u * k, h = 92 * u * k;
        const px = cx + jit((cell.w - w) / 2 - 6 * u), py = cy + h / 2;
        out.push({
          type, px, py, w, h, sortY: py, skin: lv.hideSkin || lv.room.hide, wob: 0,
          doorX: px, doorW: w * 0.40, doorH: h * 0.45, doorY: py - h * 0.22,
          bbox: { x: px - w / 2, y: py - h, w, h },
        });
      } else if (type === 'wheel') {
        const R = Math.min(52 * u, (cell.h - 14 * u) / 2, (cell.w - 16 * u) / 2);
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
      } else if (W3_PROPS[type]) {
        const o = W3_PROPS[type](this, cell, { cx, cy, jit, rng });
        if (o) out.push(o);
      }
    }
    // Flat things: spilled pepper in a free cell (or wherever there is room)
    if (lv.pepper) {
      const cells = free();
      const c = cells.length ? pickBest(cells, (c) => gap(mid(c))) : null;
      const p = c ? mid(c) : { x: W * 0.3, y: H - 80 * u };
      this.pepper = { x: p.x, y: p.y, r: Math.min(46 * u, c ? c.w * 0.3 : 46 * u) };
    }
    if (lv.moon) {
      if (lv.moon === 'move') {
        // the full moon: one beam wanders slowly from side to side across the floor
        const a = this.area, rx = Math.min(W * 0.2, 92 * u), amp = Math.max(0, (a.maxX - a.minX) / 2 - rx * 0.8);
        this.moons.push({ move: true, cx: (a.minX + a.maxX) / 2, amp, w: Math.min(0.42, 46 * u / (amp || 1)), ph: (this.moonPh || 0),
          x: (a.minX + a.maxX) / 2, y: (Math.max(block.y1, this.floorY) + H) / 2 + 10 * u, rx, ry: rx * 0.56 });
      }
      // Hu-Hu sits on her beam by the left wall, just above the floor
      const r = clamp((this.floorY - HUD_H) * 0.26, 25 * u, 35 * u), px = 16 * u + r * 1.7, py = this.floorY - 9 * u - r * 1.05;
      this.owl = { x: px, y: py, px, py, r, state: 'sit', t: 0, warn: 0, cd: 1.5, watch: false, look: null, hoot: 0 };
    }
    // Robot vacuum
    if (lv.vacuum && !this.vacuum) {
      this.vacuum = { x: this.area.minX + 30 * u, y: this.area.maxY - 30 * u, r: 33 * u, tx: 0, ty: 0, retarget: 0, off: 0, rider: null, mode: lv.vacuum, base: lv.vacuum, crazyIn: 25 + Math.random() * 15, crazyT: 0 };
    }
    // Remote-control car: drives around like Vilda, but nobody is afraid of it — everybody wants a ride
    if (lv.car && !this.vacuum) {
      this.vacuum = { car: lv.car, x: this.area.minX + 40 * u, y: this.area.maxY - 30 * u, r: 40 * u, tx: 0, ty: 0, retarget: 0, off: 0, rider: null, mode: 2, dir: 1 };
    }
    if (this.vacuum) this.vacuum.r = (this.vacuum.car ? 40 : 33) * u;
    // World 8: magpie on her left-wall branch perch + interactive snowman along the fence
    if (lv.magpie) {
      const r = clamp((this.floorY - HUD_H) * 0.22, 22 * u, 30 * u), px = 18 * u + r * 1.7, py = this.floorY - 8 * u - r * 0.92;
      this.magpie = { x: px, y: py, px, py, r, dir: 1, state: 'perch', t: 0, warn: 0, cd: lv.magpie === 2 ? 2.8 : 4.6,
        target: null, targetKind: null, coin: false, carried: null, hello: 0, swoops: 0, flap: null, hopK: 1, idleT: 0.8 };
    }
    if (lv.snow) {
      const sr = clamp((this.floorY - HUD_H) * 0.16, 17 * u, 22 * u);
      const sx = Math.min(this.home.x - sr * 1.8, lv.magpie ? 142 * u : 52 * u);
      this.snowman = { x: Math.max(sr * 1.3, sx), y: this.floorY + 3 * u, r: sr, wob: 0, taps: 0, flip: 0, flipTarget: 0 };
    }
    // World 9: friendly dog Bobík + his rug + his throwable ball (placed in a free cell clear of cushions!)
    if (lv.dog) {
      const dr = 38 * u, a = this.area;
      const fcells = free();
      const bedCell = fcells.length ? pickBest(fcells, (c) => gap(mid(c))) : null;
      const bp = bedCell ? mid(bedCell) : { x: a.minX + 52 * u, y: a.maxY - 22 * u };
      const bx = clamp(bp.x, a.minX + dr * 1.1, a.maxX - dr * 1.1);
      const by = clamp(bp.y, a.minY + dr, a.maxY - 12 * u);
      this.dog = { x: bx, y: by, bx, by, r: dr, dir: bx > W * 0.5 ? -1 : 1, state: 'lie', timer: lv.dog === 2 ? 1.5 : 2.2,
        ball: false, hat: lv.dog === 2, pet: 0, chases: 0, scatters: 0 };
      const br = 16 * u;
      const bdir = bx < W * 0.5 ? 1 : -1;
      this.toyBall = { x: clamp(bx + bdir * 108 * u, a.minX + br, a.maxX - br), y: clamp(by - 48 * u, a.minY + br * 2, a.maxY - br),
        r: br, vx: 0, vy: 0, lift: 0, vz: 0, spin: 0, held: false, thrown: false };
    }
    // World 10: Měsíční kočka (Moon cat) & friendly UFO saucer
    if (lv.moonCat) {
      const a = this.area, cr = 34 * u;
      const cx = clamp(W * 0.42, a.minX + cr * 1.4, Math.max(a.minX + cr * 1.4, a.block.x0 - cr * 1.2));
      const cy = (Math.max(a.minY + cr * 1.4, this.floorY + 60 * u) + a.maxY - cr) / 2;
      const ampX = clamp((a.block.x0 - a.minX) * 0.24, 18 * u, 74 * u);
      const ampY = clamp((a.maxY - a.minY) * 0.18, 16 * u, 48 * u);
      this.moonCat = { x: cx, y: cy, cx, cy, ampX, ampY, ph: 0, r: cr, reach: cr * 2.45, dir: 1,
        state: 'float', warn: 0, purr: 0, patT: 0, cd: 1.0, showReach: false, look: null, pats: 0 };
    }
    if (lv.ufo) {
      const a = this.area, ur = 36 * u;
      this.ufo = { x: (a.minX + a.block.x0) * 0.5, y: this.floorY + 34 * u, r: ur, ph: 0, beam: 0, beamH: Math.min(180 * u, (this.H - this.floorY) * 0.45),
        beamT: 1.5, beamOn: false, off: 0, lifts: 0 };
    }
    return out;
  }

  _initHamsters() {
    const hamsters = [];
    const a = this.area, lv = this.level;
    const num = lv.num || this.levelNum;
    const off = num * 3;
    // (the toy car is parked on the floor too: nobody starts on top of it, it is seen from the first moment)
    const park = this.vacuum && this.vacuum.car ? this.vacuum : null;
    const others = () => [
      ...hamsters,
      ...(park ? [{ x: park.x, y: park.y - park.r * 0.3 }] : []),
      ...(this.dog ? [{ x: this.dog.x, y: this.dog.y }] : []),
    ];
    let pendingTwin = null;
    const slots = lv.upsideDown ? this._upsideSlots(lv.ham.length) : null;
    lv.ham.forEach((type, i) => {
      // everybody gets some elbow room: the candidate farthest from the others wins
      let x = 0, y = 0, bestD = -1;
      const near = (px, py) => others().some(o => Math.hypot(o.x - px, o.y - py) < this.hamR * 1.5);
      if (slots) { x = slots[i].x; y = slots[i].y; }
      else {
      // (on a crowded floor a few more tries, so that nobody starts on top of somebody else)
      const minGap = lv.giantIndex >= 0 ? this.hamR * 3.4 : this.hamR * 2.7;
      for (let k = 0; k < 14 || (k < 160 && bestD < minGap); k++) {
        const p = this._freeSpot(this.hamR * 1.4);
        // (a hamster is wider than tall, and one standing just above another hides it: height counts for more)
        const d = Math.min(...others().map(o => Math.hypot(o.x - p.x, (o.y - p.y) * 1.4)), 9999);
        if (d > bestD) { bestD = d; x = p.x; y = p.y; }
        if (d > this.hamR * 4) break;
      }
      // still shoulder to shoulder with somebody (a tiny, crowded floor): a few more picks, then a step to the right
      for (let k = 0; k < 10 && near(x, y); k++) { const p = this._freeSpot(this.hamR * 1.4); x = p.x; y = p.y; }
      for (let k = 0; k < 12 && near(x, y); k++) { x += this.hamR * 0.8; if (x > a.maxX) { x = a.minX; y = clamp(y - this.hamR, a.minY, a.maxY); } }
      }
      let variant = type === 'zlaty' ? VARIANTS[3] : VARIANTS[(i + num) % VARIANTS.length];
      if (type === 'dvojce' && pendingTwin) variant = pendingTwin.variant;
      // the grey hamster is always Semínko (the first grey one in a level; extras keep a normal name)
      const isSeminko = variant.id === GREY_VARIANT && !hamsters.some(o => o.name === GREY_NAME);
      const isGiant = i === lv.giantIndex;
      const h = new Hamster(this, i, x, y, {
        type, speedMult: lv.hamsterSpeed,
        variant,
        name: isGiant ? 'Velikán' : isSeminko ? GREY_NAME : type === 'kral' ? 'Jeho Chlupatost' : HAMSTER_NAMES[(i + off) % HAMSTER_NAMES.length],
        radius: this.hamR,
        giant: isGiant,
      });
      h._clamp();
      // upside-down starts are already spaced and inset; a later shuffle would push one off the edge
      if (!slots) {
      // (fitting it between the toys may have pushed it onto a neighbour: look for a better spot)
      const gap = () => Math.min(...others().map(o => Math.hypot(o.x - h.x, (o.y - h.y) * 1.4)), 9999);
      let bx = h.x, by = h.y, bd = gap();
      for (let k = 0; k < 60 && bd < this.hamR * 2.6; k++) {
        const p = this._freeSpot(this.hamR * 1.4);
        h.x = p.x; h.y = p.y; h._clamp();
        const d = gap();
        if (d > bd) { bd = d; bx = h.x; by = h.y; }
      }
      h.x = bx; h.y = by;
      for (let k = 0; k < 12 && near(h.x, h.y); k++) { h.x += this.hamR * 0.8; if (h.x > a.maxX) h.x = a.minX; h._clamp(); }
      }
      if (type === 'dvojce') {
        if (!pendingTwin) pendingTwin = h;
        else { pendingTwin.twin = h; h.twin = pendingTwin; pendingTwin = null; }
      }
      hamsters.push(h);
    });
    return hamsters;
  }

  // Special starting situations
  _startEvent() {
    const lv = this.level, hs = this.hamsters;
    this.intro = null;
    // the master of disguise starts among the toys
    for (const h of hs) {
      if (h.type === 'prevlek' && this.toys) { h.x = this.toys.spot.x; h.y = this.toys.spot.y; h.state = 'disguise'; h.vx = h.vy = 0; }
    }
    // some roll around in hamster balls
    const ballers = hs.filter(h => h.type === 'obyc' || h.type === 'sprinter' || h.type === 'zvedavec').slice(0, lv.balls);
    for (const h of ballers) h.enterBall();
    if (lv.event === 'escape' || lv.event === 'finale') {
      // everybody sits at home… and then the whole gang breaks out at once
      const gang = hs.filter(h => h.state !== 'disguise' && h.state !== 'in_ball');
      gang.forEach((h, i) => this._seatAtHome(h, i, true));
      this.intro = { t: 0, queue: gang.slice(), next: 1.3 };
      this.hasLid = true;
    }
    if (lv.event === 'foam') {
      const piles = this.structures.filter(s => s.type === 'house');
      hs.forEach((h, i) => {
        if (i === 0 || !piles.length) return;
        const s = piles[i % piles.length];
        h.state = 'hiding'; h.inHouse = s; h.x = s.doorX; h.y = s.doorY; h.stateTimer = 5 + i * 1.6 + Math.random() * 3;
      });
    }
    const wantFood = lv.crumbs || (lv.ham.includes('jedlik') ? 2 : 0);
    this.foodMax = wantFood;
    for (let i = 0; i < wantFood; i++) this._spawnFood();
    if (this.w3) this.w3.start();
    this.w4?.start();
  }

  // Called after the window size changes
  relayout() {
    const u0 = this.u;
    this._resize();
    this._layout();
    this.homeArt = null;
    this.backgroundDirty = true;
    this.w4?.relayout(HUD_H, this.loading);
    if (this.loading && this.w4) this.loadingArt = this.w4.artSteps;
    for (const h of this.hamsters) {
      h.speed *= this.u / u0;
      h.radius = this.hamR;
      if (h.state === 'home') { this._seatAtHome(h, h.homeSlot, true); continue; }
      if (['hiding', 'in_tube', 'in_wheel', 'riding', 'disguise', 'fly', 'eat', 'burrow', 'dig', 'conjure', 'carried'].includes(h.state)) {
        if (this.vacuum && this.vacuum.rider === h) this.vacuum.rider = null;
        h.state = 'wander'; h.inHouse = h.inWheel = h.tunnelData = h.fly = h.food = h.burrow = null; h.lift = 0; h.rot = 0;
      }
      if (h.state !== 'grabbed') { h._clamp(); if (h.free) h._pick(false); }
      if (h.babies) { h.trail = []; for (const b of h.babies) { b.x = h.x; b.y = h.y; } }
    }
    this.footprints = [];
    for (const f of this.foods) { const p = this._freeSpot(30 * this.u); f.x = p.x; f.y = p.y; }
    if (this.light) this.light.R = 150 * this.u * this.level.dark;
    if (this.vacuum) { const v = this.vacuum; v.x = clamp(v.x, this.area.minX, this.area.maxX); v.y = clamp(v.y, this.area.minY, this.area.maxY); v.retarget = 0; }
    this.ballHold = null; this.dogHold = null;
    if (this.w3) this.w3.relayout();
  }

  get hamstersHome() {
    return this.hamsters.filter(h => h.state === 'home').length;
  }
  get timeLeft() {
    return this.timeLimit ? Math.max(0, this.timeLimit + this.extraTime - this.levelTime) : null;
  }

  _seatAtHome(h, slot, quiet = false) {
    if (slot === null || slot === undefined) {
      const taken = new Set(this.hamsters.filter(o => o !== h && o.state === 'home').map(o => o.homeSlot));
      slot = 0;
      while (taken.has(slot)) slot++;
    }
    const p = homeSlotPos(this.home, slot);
    if (this.vacuum && this.vacuum.rider === h) this.vacuum.rider = null;
    h.state = 'home'; h.homeSlot = slot; h.lift = 0; h.rot = 0; h.ball = null; h.fly = null;
    h.inHouse = h.inWheel = h.tunnelData = null;
    h.x = p.x; h.y = p.y - h.radius * HOME_SCALE * 0.68;
    h.facingRight = slot % 2 === 0;
    h.pickT = 6 + Math.random() * 5;
    if (!quiet) { h.cheer = 1.5; h.sqv = -7; }
  }

  // A hamster has just been carried home
  _arrive(h) {
    const u = this.u, hx = this.home.x + this.home.w / 2, hy = this.home.y + this.home.h * 0.5;
    const cheeks = h.cheeks, foamy = h.wasFoamy;
    this._seatAtHome(h);
    this.combo = this.comboT > 0 ? this.combo + 1 : 1;
    this.comboT = COMBO_TIME;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    let gain = 1 + (this.combo - 1);
    if (!this.sim) playHome();
    this.fx.sparkle(h.x, h.y, 12, u); this.fx.ring(h.x, h.y, u, 'rgba(255,215,94,0.9)');
    if (this.combo >= 2) {
      this.sfx('combo', this.combo);
      this.comboPop = this.time;
      this.fx.icons('star', hx, hy, Math.min(8, this.combo + 1), u);
      if (this.combo >= 3) { this.fx.shake(3 * u, 0.25); this.discover('m_serie'); }
    }
    if (h.type === 'jedlik' && cheeks > 0.5) {
      // empties the cheek pouches: a little heap of seeds
      const extra = Math.round(cheeks * 3);
      gain += extra;
      this.fx.icons('seed', h.x, h.y, 5 + extra, u, 70);
      this.say(h, 'homeJedlik', true);
    } else if (h.type === 'kral') {
      this.say(h, 'kralHome', true); this.fx.confetti(hx, hy, 24, u); gain += 2;
    } else if (h.type === 'maminka') {
      this.say(h, 'homeMaminka', true); this.fx.icons('heart', hx, hy, 4, u, 65); gain += 2;
    } else if (h.type === 'zlaty') {
      this.say(h, 'homeZlaty', true); this.fx.confetti(hx, hy, 22, u); gain += 5;
    } else if (h.type === 'dvojce' && h.twin && h.twin.state === 'home') {
      this.say(h, 'homeDvojce', true); this.fx.icons('heart', hx, hy, 4, u, 60); gain += 2;
      this.discover('m_dvojcata');
    } else if (h.giant) {
      this.say(h, 'giant', true); this.fx.confetti(hx, hy, 26, u); gain += 5;
    } else if (this.costume === 'santa_k' && Math.random() < 0.5) {
      gain += 1; this.say(h, 'santa', true);
    } else if (Math.random() < 0.45) this.say(h, 'home');
    this._addCoins(gain, hx, this.home.y + this.home.h * 0.2);
    this.discover('t_' + h.type); this.discover('c_' + h.variant.id);
    if (foamy) this.discover('m_pena');
    if (this.w3) this.w3.onArrive(h);
  }

  _addCoins(n, x, y) {
    this.progress.coins += n; this.earned += n;
    this.fx.text(x, y, `+${n}`, { col: '#B5741A', size: 22 * this.u, icon: 'coin' });
    if (this.callbacks.onCoinsChange) this.callbacks.onCoinsChange(this.progress.coins);
  }

  discover(id) {
    if (this.sim || !this.callbacks.onDiscover) return;
    if (this.callbacks.onDiscover(id)) {
      this.newCards.push(id);
      // several cards at once share one announcement
      if (this.time - (this._noteT || -9) < 2.2) return;
      this._noteT = this.time;
      // worlds 11+: it waits for a free spot in the slot under the HUD (see _placeToast)
      if (this.w3) { this._toast = { t0: this.time }; return; }
      this.fx.text(this.W / 2, this.H - 96 * this.u, 'Nová kartička do alba!', { col: '#7A4FC0', size: 19 * this.u, life: 2.2, icon: 'star' });
      sfx('fanfare');
    }
  }

  sfx(name, k) { if (!this.sim) sfx(name, k); }

  // Speech bubble over a hamster. Rare by default; prio = always.
  say(h, key, prio = false) {
    if (this.sim && !this.w4) return;
    const arr = LINES[key];
    if (!arr) return;
    if (!prio && (this.sayGap > 0 || h.sayCd > 0 || this.bubbles.length >= 2)) return;
    // worlds 11+: no idle chatter in a crowd or right under the home (the bubble would land on them)
    if (!prio && this.w3) {
      const R = this.hamR, hb = homeBounds(this.home);
      if (h.x > hb.x - R && h.x < hb.x + hb.w + R && h.topY < hb.y + hb.h + R * 2.2) return;
      if (this.hamsters.some(q => q !== h && q.state !== 'home' && q.isVisible() && Math.abs(q.x - h.x) < R * 2.2 && q.y < h.y + R * 0.6 && q.y > h.y - R * 2.8)) return;
    }
    this.bubbles = this.bubbles.filter(b => b.h !== h);
    if (this.bubbles.length >= 3) this.bubbles.shift();
    const text = pick(arr);
    this.w4?.remember(text);
    if (this.sim) return;
    this.bubbles.push({ h, text, age: 0, dur: 1.5 + text.length * 0.05 });
    h.sayCd = 5; this.sayGap = 1.3;
  }
  sayAt(x, y, text) {
    if (this.sim) return null;
    const b = { h: null, x, y, text, age: 0, dur: 1.6 + text.length * 0.05 };
    this.bubbles.push(b);
    return b;
  }

  // The home on screen, for whatever must keep clear of it: glass, frame, the lid with its handle, the label
  _homeRects(ctx) {
    const u = this.u, hb = homeBounds(this.home);
    const lb = this._homeLabel(ctx);
    const lid = this.hasLid ? Math.max(24 * u, 18 * u + (hb.w + 12 * u) * Math.sin((this.lidAngle + 0.12) * 0.30)) : 24 * u;
    return [{ x: hb.x - 8 * u, y: hb.y - lid, w: hb.w + 16 * u, h: hb.h + lid + 3 * u }, lb];
  }

  _homeLabel(ctx) {
    if (this.labelHome !== this.home) {
      this.labelHome = this.home;
      ctx.save();
      this.labelBox = homeLabelBox(ctx, this.home, this.u);
      ctx.restore();
    }
    return this.labelBox;
  }

  // Worlds 11+: "Nová kartička do alba!" goes into the slot under the HUD (or just below the card,
  // hint or banner up there) once that spot is clear of hamsters, the home and the world's things;
  // it waits until then. Every frame it checks again (see placeText): a hamster that comes there
  // sends it on to the next free slot down the wall and the floor, none free → unseen meanwhile.
  _placeToast(ctx) {
    const T = this._toast, u = this.u, str = 'Nová kartička do alba!', size = 19 * u;
    if (this.time - T.t0 > 12) { this._toast = null; return; }
    if (this.fx.texts.some(t => t.placement === 'toast')) return;
    ctx.save(); ctx.font = `900 ${Math.round(size)}px ${FONT}`;
    // its size at the largest (pop-in included): every slot is checked at that size
    const full = { w: (ctx.measureText(str).width + size * 1.15) * 1.25 + 12 * u, h: size * 1.8 };
    ctx.restore();
    const at = this._toastSpot(full, null, true, this._homeRects(ctx), this._toastAvoid());
    if (!at) return;
    this.fx.text(at.cx, at.cy, str, { col: '#7A4FC0', size, life: 2.2, icon: 'star', rise: 0, placement: 'toast' });
    Object.assign(this.fx.texts[this.fx.texts.length - 1], { full, at });
    sfx('fanfare');
    this._toast = null;
  }
  _toastAvoid() {
    return [this.bannerBox, this.hintBox, this.cardBox, ...this.w3.keepOut(), ...this.structures.map(s => s.bbox),
      ...(this.bubbleBoxes || []).flatMap(b => [b, b.tail])].filter(Boolean);
  }
  // The first free slot for the toast: where it stands now (cur), else under the HUD, under the
  // card/hint/banner, then (unless wall) lower down the wall and over the floor.
  _toastSpot(full, cur, wall, homeRects, avoid) {
    const u = this.u, W = this.W, { w, h } = full, hb = homeBounds(this.home);
    const below = Math.max(HUD_H, ...[this.hintBox, this.bannerBox, this.cardBox].filter(Boolean).map(r => r.y + r.h));
    const ys = [HUD_H + 6 * u + h / 2, below + 6 * u + h / 2];
    if (!wall) for (let cy = ys[1] + h + 6 * u; cy + h / 2 <= this.H - 6 * u; cy += h + 6 * u) ys.push(cy);
    const slots = cur ? [cur] : [];
    for (const [i, cy] of ys.entries()) {
      if (cy + h / 2 > (i < 2 ? this.floorY : this.H - 6 * u)) continue;
      for (const cx of [W / 2, (hb.x - 8 * u) / 2, 6 + w / 2, W - 6 - w / 2]) {
        if (cx - w / 2 >= 6 && cx + w / 2 <= W - 6) slots.push({ cx, cy });
      }
    }
    return slots.find(c => bubbleRect(c.cx - w / 2, c.cy - h / 2, w, h, this.hamsters, homeRects, {
      u, W, minY: HUD_H, maxY: this.H, avoid, withTail: false, fixed: true })) || null;
  }

  start() {
    this.lastTime = performance.now();
    this.canvas.addEventListener('pointerdown',  this._boundDown,   { passive: false });
    this.canvas.addEventListener('pointermove',  this._boundMove,   { passive: false });
    this.canvas.addEventListener('pointerup',    this._boundUp,     { passive: false });
    this.canvas.addEventListener('pointercancel',this._boundUp,     { passive: false });
    this.backgroundCanvas?.addEventListener('contextrestored', this._invalidateBackground);
    this.panel = diagnostics(this.canvas);
    this.loading = true;
    const variants = new Set(this.hamsters.map(h => h.variant));
    this.loadingArt = this.w4?.artSteps;
    this.loadingSprites = this._openingSprites(variants);
    this.loadingBackground = null;
    this.warmPasses = 0;
    this.ready = new Promise(resolve => { this._resolveReady = resolve; });
    this.rafId = requestAnimationFrame(this._boundLoop);
  }

  // A frame drawn while the level is still loading, onto a canvas of one pixel: it builds the
  // pictures the first real frame would otherwise paint all at once (a large still is painted
  // band by band, see warmStills). True while there is more to build.
  _warmPass() {
    const real = this.ctx;
    warmCtx ||= document.createElement('canvas').getContext('2d');
    this.ctx = warmCtx;
    warmStills(true);
    frameBudget(0);
    try { this.render(!this.backgroundCanvas); } finally {
      frameBudget(Infinity);
      this.ctx = real;
    }
    return warmStills(false);
  }

  *_openingSprites(variants) {
    dropUrgent();
    if (!this.w4 && !this.backgroundCanvas) {
      yield* prepareRoomBackgroundSteps(this.level.room.id, this.W, this.H, HUD_H, this.floorY, this.u, this.artScale, !!this.level.upsideDown);
    }
    const R = this.hamR * this.dpr;
    for (const variant of variants) {
      const side = yield* spriteSteps('side', variant, 'idle', 0, {}, R);
      pinRestingSprite('side', variant, side);
      const front = yield* spriteSteps('front', variant, 'sit', 0, {}, R * .86);
      pinRestingSprite('front', variant, front);
    }
    if (!this.w4) for (const r of new Set(this.hamsters.map(h => h.radius))) yield* catchGlowSteps(r, this.dpr);
  }

  stop() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = null;
    this.loading = false;
    this._resolveReady?.();
    this.loadingArt = this.loadingSprites = this.loadingBackground = this._resolveReady = null;
    this.panel?.remove();
    this.backgroundCanvas?.removeEventListener('contextrestored', this._invalidateBackground);
    this.warmQueue.length = 0;
    clearPinnedSprites();
    dropUrgent();
    this.canvas.removeEventListener('pointerdown',  this._boundDown);
    this.canvas.removeEventListener('pointermove',  this._boundMove);
    this.canvas.removeEventListener('pointerup',    this._boundUp);
    this.canvas.removeEventListener('pointercancel',this._boundUp);
  }

  pause()  { this.paused = true; this.quality.reset(); }
  resume() { this.paused = false; this.lastTime = performance.now(); this.quality.reset(); }

  // "Ještě 20 vteřin!" after the time ran out
  addTime(sec) {
    this.extraTime += sec; this.usedExtra = true; this.failed = false;
    this.lastTime = performance.now();
  }

  forceWin() {
    this.intro = null;
    if (this.grabbedHamster) { this.grabbedHamster = null; this.hold = null; }
    if (this.vacHold) { this.vacHold = null; if (this.vacuum) this.vacuum.held = false; }
    if (this.ballHold) { this.ballHold = null; if (this.toyBall) this.toyBall.held = false; }
    if (this.dogHold) { this.dogHold = null; if (this.dog) this.dog.state = 'lie'; }
    if (this.magpie && this.magpie.carried) this._releaseMagpieHamster();
    for (const h of this.hamsters) {
      if (h.state !== 'home') this._seatAtHome(h);
    }
  }

  unlockSecret(id) {
    if (!this.progress.secrets) this.progress.secrets = [];
    if (this.progress.secrets.includes(id)) return false;
    this.progress.secrets.push(id);
    if (this.callbacks.onSecret) this.callbacks.onSecret(id);
    this.fx.text(this.W / 2, this.H * 0.38, 'Odemkla se tajná úroveň!', { col: '#7A4FC0', size: 22 * this.u, life: 2.6, icon: 'star' });
    this.fx.confetti(this.W / 2, this.H * 0.42, 36, this.u);
    return true;
  }

  _loop(now) {
    if (!this.rafId) return;
    const t0 = performance.now();
    if (this.loading) {
      while (performance.now() - t0 < 5) {
        if (this.loadingArt) {
          if (this.loadingArt.next().done) this.loadingArt = this.w4.artSteps = null;
        } else if (this.backgroundCanvas && this.backgroundDirty) {
          this.loadingBackground ||= this._backgroundSteps();
          if (this.loadingBackground.next().done) this.loadingBackground = null;
          break;
        } else if (this.loadingSprites) {
          if (this.loadingSprites.next().done) this.loadingSprites = null;
        } else {
          if (this.warmPasses < 40) {
            if (this._warmPass()) {
              this.warmPasses++;
              break;
            }
            // Separate the first visible paint from the last large art step.
            if ((this.w4 || this.level.sx?.mode === 'globe') && performance.now() - t0 >= 5) {
              this.warmPasses = 40;
              break;
            }
          }
          this.loading = false;
          this.lastTime = now;
          this._resolveReady();
          this._resolveReady = null;
          this.callbacks.onReady?.();
          break;
        }
      }
      if (this.loading) {
        this.rafId = requestAnimationFrame(this._boundLoop);
        return;
      }
    }
    const interval = this.paused ? 0 : this.quality.sample(now);
    const scale = canvasScale();
    if (scale !== this.dpr) {
      this.dpr = scale;
      this.canvas.width = Math.round(this.W * scale);
      this.canvas.height = Math.round(this.H * scale);
      // the glows at the new size are made between the frames
      if (!this.w4) for (const r of new Set(this.hamsters.map(h => h.radius))) this.warmQueue.unshift(catchGlowSteps(r, scale));
    }
    if (!this.paused && interval !== 0) {
      const dt = Math.max(0, Math.min((now - this.lastTime) / 1000, 0.1));
      this.lastTime = now;
      this.update(dt);
    } else {
      this.lastTime = now;
    }
    frameBudget(0);
    try { this.renderFrame(); } finally { frameBudget(Infinity); }
    const q = this.warmQueue;
    if (q.length < 24) q.push(...takeUrgent());
    const until = performance.now() + (interval <= 24 ? 4 : 1);
    while (q.length && performance.now() < until) {
      if (q[0].next().done) q.shift();
    }
    this.panel?.frame(now, interval, this.dpr, this.levelNum);
    this.frameMs.push(performance.now() - t0);
    if (this.frameMs.length > 600) this.frameMs.shift();
    this.rafId = requestAnimationFrame(this._boundLoop);
  }

  update(dt) {
    this.fx.update(dt);
    this.time += dt;
    for (const b of this.bubbles) if (!b.wait) b.age += dt;
    // the attic: the light goes out a moment after the start and comes back on when the level is over
    if (this.light) this.darkK = clamp(this.darkK + (this.won || this.failed || this.time < 0.7 ? -1 : 1) * dt * 1.3, 0, 1);
    this.bubbles = this.bubbles.filter(b => b.age < b.dur && (!b.h || b.h.state !== 'home' || b.age < b.dur));
    if (this.won || this.failed) {
      for (const h of this.hamsters) if (h.state === 'home') h.update(dt);
      return;
    }
    const u = this.u;
    this.sayGap -= dt;
    if (this.banner) this.bannerT += dt;
    if (this.card) {
      // the card stays while the hamster is carried and slides away soon after
      const c = this.card, held = this.grabbedHamster === c.h;
      c.t += dt;
      if (!held && c.t > 1.2) c.t = Math.max(c.t, c.dur - 0.33);
      if (c.t > c.dur && !held) this.card = null;
    }
    if (this.pointer.hover > 0) this.pointer.hover -= dt;
    this.pointer.active = this.pointer.down || this.pointer.hover > 0;
    if (this.light && this.pointer.x > -900) {
      // the flashlight follows the finger and stays where it was lifted
      const L = this.light, k = Math.min(1, dt * 16);
      L.x += (this.pointer.x - L.x) * k; L.y += (this.pointer.y + (this.hold ? this.hold.oy * 0.5 : 0) - L.y) * k;
    }

    // ---- Opening scene: the great escape ----
    if (this.intro) {
      const it = this.intro;
      it.t += dt;
      this.lidOpenT = it.t > 1.0 ? 1 : 0;
      if (it.t > 0.4 && it.t < 1.0) this.picker = this.picker || { h: null, t: 9 };   // the lid rattles
      if (it.t >= it.next && it.queue.length) {
        it.next += 0.16;
        if (this.picker && !this.picker.h) { this.picker = null; this.sfx('lid'); this.fx.shake(5 * u, 0.3); }
        const h = it.queue.shift();
        this._jumpOut(h, true);
      }
      if (!it.queue.length && it.t > it.next + 0.5) { this.intro = null; this.lidOpenT = 0.3; }
      this._updateLid(dt);
      for (const h of this.hamsters) h.update(dt);
      return;
    }

    this.levelTime += dt;
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }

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
        this.bonusTimer = 20 + Math.random() * 16;
        if (Math.random() < this.level.bonusChance) this._spawnBonus();
      }
    }
    this.bonuses = this.bonuses.filter(b => { b.lifetime -= dt; return b.lifetime > 0; });

    // ---- Food ----
    if (this.foodMax) {
      this.foods = this.foods.filter(f => f.amount > 0);
      this.foodTimer -= dt;
      if (this.foodTimer <= 0) { this.foodTimer = 5; if (this.foods.length < this.foodMax) this._spawnFood(); }
    }

    // ---- Active power-up ----
    if (this.activePowerUp) {
      this.activePowerUp.timeLeft -= dt;
      if (this.activePowerUp.timeLeft <= 0) this.activePowerUp = null;
    }
    const frozen = this.activePowerUp && this.activePowerUp.type === 'freeze';

    this._updateHomeLife(dt);
    this._updateLid(dt);
    if (!frozen) { this._updateCat(dt); this._updateVacuum(dt); this._updateOwl(dt); this._updateMagpie(dt); this._updateDog(dt); this._updateSpace(dt); }
    if (this.w3) this.w3.update(dt, frozen);
    if (this.sf) this.sf.update(dt);
    this.w4?.update(dt, frozen);
    if (this.snowman) {
      const s = this.snowman;
      if (s.wob > 0) s.wob = Math.max(0, s.wob - dt);
      s.flip += (s.flipTarget - s.flip) * Math.min(1, dt * 8);
    }
    if (this.footprints.length) {
      for (const p of this.footprints) p.life -= dt;
      this.footprints = this.footprints.filter(p => p.life > 0);
    }
    if (this.toys) for (const it of this.toys.items) if (it.wob > 0) it.wob -= dt;

    // ---- Wheels spin while somebody runs in them ----
    for (const s of this.structures) {
      if (s.wob > 0) s.wob -= dt;
      if (s.type !== 'wheel') continue;
      const runner = this.hamsters.find(h => h.state === 'in_wheel' && h.inWheel === s);
      s.occupied = !!runner;
      const rate = runner && !frozen && runner.wheelMode !== 'sleep' ? (runner.wheelMode === 'turbo' ? 22 : 8) : 0;
      const target = runner ? (runner.facingRight ? -rate : rate) : 0;
      s.spinVel += (target - s.spinVel) * Math.min(1, dt * 3);
      s.spin += s.spinVel * dt;
    }

    // ---- Hamsters ----
    const g = this.grabbedHamster;
    if (g && this.hold) {
      // the hamster settles into the hand (above the finger on touch screens)
      const k = Math.min(1, dt * 14);
      this.hold.ox += (0 - this.hold.ox) * k; this.hold.oy += (this.hold.ty - this.hold.oy) * k;
      g.drag(this.pointer.x + this.hold.ox, this.pointer.y + this.hold.oy);
      this.hold.vx *= 1 - Math.min(1, dt * 6); this.hold.vy *= 1 - Math.min(1, dt * 6);
    }
    for (const h of this.hamsters) {
      h.update(dt);
      this.w4?.constrainFlight(h);
    }
    if (this.costume2) perkTick(this, dt);
    if (!frozen) this._updateBelts(dt);
    this._spread(dt);
    this.w4?.clearSwingLane(dt);
    if (this.w3 && !frozen) this.w3.clearCrabZone(dt);

    // ---- Idle chatter: now and then somebody says something silly ----
    this.chatTimer -= dt;
    if (this.chatTimer <= 0) {
      this.chatTimer = 7 + Math.random() * 6;
      const free = this.hamsters.filter(h => h.free);
      if (free.length) {
        const h = pick(free);
        const ckey = { super: 'superhop', dino: 'dino', banan: 'banan', astronaut: 'astronaut', santa_k: 'santa', cmelak: 'bee', kuchar: 'chef', vily: 'fairy' }[this.costume] || (this.costume2 && 'c2_' + this.costume);
        this.say(h, ckey && Math.random() < 0.6 ? ckey : 'idle');
        if (this.costume === 'dino') { this.fx.dust(h.x, h.y + h.radius * 0.6, 6, u); h.sqv = -6; }
      }
    }

    // ---- Time ----
    if (this.timeLimit) {
      const left = this.timeLeft;
      if (left <= 10 && Math.ceil(left) !== this._lastTick) { this._lastTick = Math.ceil(left); if (left > 0) this.sfx('tick'); }
      if (left <= 0) { this._onFail(); return; }
    }

    // ---- Win check ----
    if (this.hamstersHome >= this.hamsters.length) this._onWin();
  }

  // Hamsters on the floor keep a little distance from each other, and the
  // ones sitting still do not stay hidden behind a structure
  _spread(dt) {
    const floor = (h) => h.free || h.state === 'sleep' || h.state === 'eat' || h.state === 'pant' || h.state === 'dizzy';
    const hs = this.hamsters.filter(floor);
    // (firmer in the newer worlds: in the dark two overlapping hamsters read as one blob)
    const far = (this.level.num || this.levelNum) > 30, push = (far ? 240 : 46) * this.u * dt;
    // (there, whoever peeks out of a hiding place keeps his doorway clear as well)
    if (far) for (const o of this.hamsters) {
      if (o.state !== 'hiding' || o.peekTimer <= 0) continue;
      for (const b of hs) {
        if (b.state === 'eat') continue;
        const dx = b.x - o.x || 1, dy = (b.y - o.y) * 1.5, d = Math.hypot(dx, dy), min = b.radius * 2.2;
        if (d >= min) continue;
        const k = push * 1.5 * (1 - d / min) / d, p = b._fit(b.x + dx * k, b.y + dy * k);
        b.x = p.x; b.y = p.y;
      }
    }
    for (let i = 0; i < hs.length; i++) {
      const a = hs[i];
      for (let j = i + 1; j < hs.length; j++) {
        const b = hs[j];
        // (newer worlds: more room up and down as well, a sitting hamster is as tall as it is wide)
        let dx = b.x - a.x, dy = (b.y - a.y) * (far ? 1.25 : 1.5);
        const d = Math.hypot(dx, dy), min = a.radius * (far ? 2.6 : 1.9);
        if (d >= min) continue;
        if (d < 0.01) { dx = a.id < b.id ? 1 : -1; dy = 0; }
        const k = push * (1 - d / min) / (Math.hypot(dx, dy) || 1);
        // (who eats stays put: in the newer worlds the other one gives way twice as fast)
        const ka = far && b.state === 'eat' ? k * 2 : k, kb = far && a.state === 'eat' ? k * 2 : k;
        const pa = a._fit(a.x - dx * ka, a.y - dy * ka), pb = b._fit(b.x + dx * kb, b.y + dy * kb);
        if (a.state !== 'eat') { a.x = pa.x; a.y = pa.y; }
        if (b.state !== 'eat') { b.x = pb.x; b.y = pb.y; }
      }
      if (a.free && a.state !== 'sniff') continue;
      for (const s of this.structures) {
        const q = s.bbox, r = a.radius;
        if (a.x > q.x - r * 0.7 && a.x < q.x + q.w + r * 0.7 && a.y + r * 0.68 > q.y - r * 0.2 && a.y + r * 0.68 < s.sortY) {
          // (stuffed cheeks are a sight: that one shuffles out into the open at once; 46 = the pace of levels 1–30)
          const step = a.cheeks > 0.6 ? 46 * this.u * dt * 4.5 : push * 1.6;
          // (to the nearer side, unless that would squeeze it against the wall)
          const ar = this.area, left = q.x - r * 0.7 < ar.minX + r * 0.6 ? false : q.x + q.w + r * 0.7 > ar.maxX - r * 0.6 ? true : a.x < q.x + q.w / 2;
          // (or just a step forward, in front of it, when that is the shorter way)
          const front = s.sortY - r * 0.68 + 1, fwd = front <= ar.maxY && front - a.y < r * 1.2;
          const p = fwd ? a._fit(a.x, Math.min(front, a.y + step)) : a._fit(a.x + (left ? -1 : 1) * step, a.y);
          a.x = p.x; a.y = p.y;
        }
      }
    }
  }

  // Hamsters at home: the escape artist works on the lid
  _updateHomeLife(dt) {
    if (this.picker) {
      const p = this.picker;
      p.t -= dt;
      if (p.h && p.h.state !== 'home') { this.picker = null; return; }
      if (p.h && Math.floor(p.t * 3) !== Math.floor((p.t + dt) * 3)) this.sfx('click');
      if (p.t <= 0 && p.h) {
        this.picker = null;
        this.lidOpenT = 1.1; this.sfx('lid');
        p.h.escapes = (p.h.escapes || 0) + 1;
        this._jumpOut(p.h, false);
        this.say(p.h, 'escaped', true);
      }
      return;
    }
    if (!this.hasLid || this.hamstersHome >= this.hamsters.length) return;
    for (const h of this.hamsters) {
      if (h.type !== 'utekar' || h.state !== 'home' || h.cheer > 0) continue;
      if ((h.escapes || 0) + (h.foils || 0) >= 2) continue;   // then he gives up
      h.pickT -= dt;
      if (h.pickT <= 0) {
        this.picker = { h, t: 3.4 };
        this.say(h, 'pick', true);
        break;
      }
    }
  }

  _updateLid(dt) {
    if (this.lidOpenT > 0) this.lidOpenT -= dt;
    this.lidAngle += ((this.lidOpenT > 0 ? 1 : 0) - this.lidAngle) * Math.min(1, dt * 10);
  }

  // Leaps out of the home onto the floor
  _jumpOut(h, far) {
    const a = this.area, u = this.u;
    h.x = this.home.x + this.home.w * (0.2 + Math.random() * 0.6); h.y = this.home.y;
    h.homeSlot = null; h.cheer = 0;
    const tx = far ? a.minX + Math.random() * (a.maxX - a.minX) : this.home.x - 30 * u - Math.random() * 90 * u;
    const ty = far ? a.block.y1 + Math.random() * (a.maxY - a.block.y1) : a.block.y1 + Math.random() * 60 * u;
    h.launch(tx, ty, { T: 0.55 + Math.random() * 0.25, H: 70, next: 'run', nextT: 1.5 + Math.random() * 1.5 });
    h.escapedCooldown = 3;
    this.sfx('boing');
  }

  _updateCat(dt) {
    const c = this.cat;
    if (!c) return;
    const g = this.grabbedHamster;
    if (c.purr > 0) c.purr -= dt;
    c.timer -= dt;
    if (c.mode === 'zone') {
      if (c.state === 'sleep') {
        if (g && ((g.x - c.x) / c.zone) ** 2 + ((g.y - c.y) / (c.zone * 0.72)) ** 2 < 1) this._catAlarm();
      } else if (c.timer <= 0) c.state = 'sleep';
      return;
    }
    // watch mode: sleeps, stirs (warning), looks around
    if (c.state === 'sleep' && c.timer <= 0) {
      c.state = 'stir'; c.timer = 1.7;
      this.fx.text(c.x, c.y - c.r * 1.9, 'Pozor, budí se!', { col: '#E0742B', size: 20 * this.u, life: 1.5 });
      this.sfx('purr');
    } else if (c.state === 'stir' && c.timer <= 0) {
      c.state = 'awake'; c.timer = 2.6; this.sfx('meow');
      if (g) this._catAlarm();
    } else if (c.state === 'awake') {
      if (g) this._catAlarm();
      if (c.timer <= 0) { c.state = 'sleep'; c.timer = 5.5 + Math.random() * 3; }
    }
  }

  // The cat noticed: the carried hamster wriggles free and everybody scatters
  _catAlarm() {
    const c = this.cat, g = this.grabbedHamster, u = this.u;
    if (c.mode === 'zone') { c.state = 'awake'; c.timer = 3; }
    this.sfx('meow');
    this.sayAt(c.x - c.r * 0.7, c.y - c.r * 1.1, c.mode === 'zone' ? 'Mňau? Kdo mě budí?' : 'Mňau! Vidím tě!');
    this.fx.shake(5 * u, 0.3);
    this.discover('m_kocka');
    this.combo = 0; this.comboT = 0;
    if (g) {
      this.grabbedHamster = null; this.hold = null; this.drops++;
      const dx = g.x - c.x, dy = g.y - c.y, d = Math.hypot(dx, dy) || 1;
      g.y = clamp(g.y, this.area.minY, this.area.maxY);
      g.launch(g.x + dx / d * 110 * u, g.y + dy / d * 90 * u, { T: 0.5, H: 50, next: 'run', nextT: 2.5 });
      this.say(g, 'cat', true);
    }
    for (const h of this.hamsters) {
      if (h.free || h.state === 'sleep' || h.state === 'eat' || h.state === 'pant') {
        h._go('run', 2 + Math.random()); h._pick(true); h.burst = false;
      }
    }
  }

  // The owl Hu-Hu watches the moonlight. A hamster carried through it wakes
  // her: her eyes light up and a ring fills for a second (time to get back
  // into the dark); then she swoops and the hamster wriggles free.
  _updateOwl(dt) {
    const o = this.owl;
    if (!o) return;
    const g = this.grabbedHamster, u = this.u;
    for (const m of this.moons) if (m.move) { m.ph += dt; this.moonPh = m.ph; m.x = m.cx + Math.sin(m.ph * m.w) * m.amp; }
    if (o.hoot > 0) o.hoot -= dt;
    if (o.cd > 0) o.cd -= dt;
    o.watch = !!g; o.look = g ? { x: g.x, y: g.y } : this.light;
    if (o.state !== 'sit') {
      o.t += dt;
      const T = o.state === 'swoop' ? 0.45 : 0.85, k = Math.min(1, o.t / T), e = k * k * (3 - 2 * k);
      if (o.state === 'swoop' && g) { o.to.x = g.x; o.to.y = g.y - g.radius * 1.2; }
      o.x = o.from.x + (o.to.x - o.from.x) * e; o.y = o.from.y + (o.to.y - o.from.y) * e - Math.sin(Math.PI * k) * 26 * u;
      if (k < 1) return;
      if (o.state === 'swoop') { this._owlCatch(); o.state = 'back'; o.t = 0; o.from = { x: o.x, y: o.y }; o.to = { x: o.px, y: o.py }; }
      else { o.state = 'sit'; o.cd = 1.5; o.x = o.px; o.y = o.py; }
      return;
    }
    const lit = g && o.cd <= 0 && this.moons.some(m => ((g.x - m.x) / m.rx) ** 2 + ((g.y - m.y) / m.ry) ** 2 < 0.81);
    if (lit) {
      if (o.warn <= 0) {
        this.sfx('hoot');
        this.bubbles = this.bubbles.filter(b => b.h !== g);   // the warning is not to be talked over
        this.fx.text(g.x, g.y - g.radius * 1.5, 'Rychle do tmy!', { col: '#E0742B', size: 20 * u, life: 1.2 });
      }
      o.warn += dt;
      if (o.warn >= 1) {
        o.warn = 0; o.state = 'swoop'; o.t = 0; o.from = { x: o.x, y: o.y }; o.to = { x: g.x, y: g.y - g.radius * 1.2 };
        this.sfx('swoop');
      }
    } else if (o.warn > 0) o.warn = Math.max(0, o.warn - dt * 2);
  }

  // Hu-Hu arrived: the carried hamster drops and runs for the dark
  _owlCatch() {
    const o = this.owl, g = this.grabbedHamster, u = this.u;
    if (!g) { this.sayAt(o.x, o.y - o.r * 1.2, 'Hú? Kde je?'); return; }
    this.grabbedHamster = null; this.hold = null; this.drops++;
    this.combo = 0; this.comboT = 0;
    this.sfx('boing'); this.fx.shake(4 * u, 0.25);
    this.sayAt(o.x, o.y - o.r * 1.2, pick(LINES.owlSays));
    this.discover('m_sova');
    let m = this.moons[0], md = Infinity;
    for (const q of this.moons) { const d = Math.hypot(g.x - q.x, g.y - q.y); if (d < md) { md = d; m = q; } }
    const dx = g.x - m.x || 1, dy = g.y - m.y, d = Math.hypot(dx, dy) || 1;
    g.y = clamp(g.y, this.area.minY, this.area.maxY);
    g.launch(g.x + dx / d * 130 * u, g.y + dy / d * 90 * u, { T: 0.5, H: 50, next: 'run', nextT: 2.2 });
    this.say(g, 'owl', true);
  }

  // ───── World 8: Magpie Straka (swoops for coins and occasionally grabs a hamster briefly) ─────
  _releaseMagpieHamster() {
    const m = this.magpie;
    if (!m || !m.carried) return;
    const h = m.carried;
    m.carried = null;
    h.state = 'wander'; h.lift = 0; h._clamp();
    h.escapedCooldown = 2.0;
    h.sqv = -6;
    this.fx.dust(h.x, h.y + h.radius * 0.6, 6, this.u, 'rgba(235,245,255,0.85)');
    this.sfx('land');
  }

  // Between raids she is never still: hops along her branch, turns around, and now and then
  // flutters a little loop over the garden and back to the branch
  _magpieIdle(m, dt) {
    const r = m.r;
    if (m.flap) {
      const f = m.flap, k = Math.min(1, (f.t += dt) / f.T), s = Math.sin(Math.PI * k);
      m.x = m.px + f.dx * s + Math.sin(Math.PI * 2 * k) * r * 0.6 * Math.sign(f.dx);
      m.y = m.py - f.h * Math.sin(Math.PI * Math.min(1, k * 1.15)) + Math.sin(f.t * 9) * r * 0.08;
      m.dir = Math.cos(Math.PI * k) >= 0 ? Math.sign(f.dx) : -Math.sign(f.dx);
      if (k >= 1) { m.flap = null; m.x = m.px; m.y = m.py; m.idleT = 1.2 + Math.random() * 1.4; }
      return;
    }
    if (m.hopK < 1) {
      m.hopK = Math.min(1, m.hopK + dt / 0.32);
      m.x = m.hopFrom + (m.hopTo - m.hopFrom) * m.hopK;
      m.y = m.py - Math.sin(Math.PI * m.hopK) * r * 0.42;
      return;
    }
    m.idleT = (m.idleT === undefined ? 1 : m.idleT) - dt;
    if (m.idleT > 0) return;
    const roll = Math.random();
    if (roll < 0.25 && m.cd > 2.6) {
      // a little loop out over the garden (towards the middle of the room)
      const room = Math.max(r * 2, Math.min(r * 4.2, this.W * 0.5 - m.px));
      m.flap = { t: 0, T: 2.1, dx: room, h: r * (1.3 + Math.random() * 0.7) };
    } else if (roll < 0.8) {
      m.hopFrom = m.x; m.hopTo = m.px + (Math.random() * 2 - 1) * r * 1.05; m.hopK = 0;
      if (Math.abs(m.hopTo - m.hopFrom) > r * 0.1) m.dir = m.hopTo > m.hopFrom ? 1 : -1;
      m.idleT = 0.7 + Math.random() * 1.1;
    } else {
      m.dir = -m.dir; m.idleT = 0.6 + Math.random() * 0.9;
    }
  }

  // Shoo the magpie off a raid (warning, swoop or carrying a hamster): she flies back to her branch
  _shooMagpie() {
    const mp = this.magpie;
    if (!mp || (mp.state !== 'warn' && mp.state !== 'swoop' && mp.state !== 'carry')) return false;
    if (mp.carried) this._releaseMagpieHamster();
    mp.warn = 0; mp.target = null; mp.state = 'back'; mp.t = 0;
    mp.from = { x: mp.x, y: mp.y }; mp.to = { x: mp.px, y: mp.py }; mp.hello = 0.8;
    this.sfx('magpie'); this.sayAt(mp.x, mp.y - mp.r, 'Krá! Tak jindy!');
    this._addCoins(1, mp.x + mp.r * 1.6, mp.y + mp.r * 0.2);   // beside her, not over her words
    return true;
  }

  _updateMagpie(dt) {
    const m = this.magpie;
    if (!m) return;
    const u = this.u, fast = this.level.magpie === 2;
    if (m.hello > 0) m.hello -= dt;
    if (m.state === 'perch') {
      this._magpieIdle(m, dt);
      m.cd -= dt;
      if (m.cd > 0 || m.flap || m.hopK < 1) return;   // she lands before she picks a target
      const freeH = this.hamsters.filter(h => h.free && h.isGrabbable() && h !== this.grabbedHamster);
      const wantCoin = this.coins.length > 0 && (Math.random() < 0.55 || !freeH.length);
      if (wantCoin) {
        m.target = pick(this.coins); m.targetKind = 'coin';
      } else if (freeH.length) {
        const pool = freeH.filter(h => h.type !== 'kral');
        m.target = pick(pool.length ? pool : freeH); m.targetKind = 'hamster';
      } else {
        m.cd = 1.8; return;
      }
      m.state = 'warn'; m.warn = 0; m.dir = m.target.x >= m.x ? 1 : -1;
      this.sfx('magpie');
      if (m.targetKind === 'hamster' && m.swoops < 2) {
        this.fx.text(m.target.x, m.target.y - m.target.radius * 1.4, 'Pozor, straka!', { col: '#E0742B', size: 19 * u, life: 1.2 });
      }
      return;
    }
    if (m.state === 'warn') {
      const valid = m.targetKind === 'coin'
        ? this.coins.includes(m.target)
        : (m.target && m.target.isGrabbable() && m.target !== this.grabbedHamster && m.target.state !== 'home');
      if (!valid) { m.state = 'perch'; m.warn = 0; m.target = null; m.cd = 2.0; return; }
      m.dir = m.target.x >= m.x ? 1 : -1;
      m.warn += dt / (fast ? 1.35 : 1.65);
      if (m.warn >= 1) {
        m.warn = 0; m.state = 'swoop'; m.t = 0; m.swoops++;
        m.from = { x: m.x, y: m.y }; m.to = { x: m.target.x, y: m.target.y - (m.targetKind === 'hamster' ? m.target.radius * 0.8 : 0) };
        this.sfx('swoop');
      }
      return;
    }
    if (m.state === 'swoop') {
      m.t += dt;
      const T = 0.52, k = Math.min(1, m.t / T), e = k * k * (3 - 2 * k);
      if (m.targetKind === 'hamster' && m.target && m.target.isGrabbable()) {
        m.to.x = m.target.x; m.to.y = m.target.y - m.target.radius * 0.8;
      }
      m.x = m.from.x + (m.to.x - m.from.x) * e;
      m.y = m.from.y + (m.to.y - m.from.y) * e - Math.sin(Math.PI * k) * 22 * u;
      m.dir = m.to.x >= m.from.x ? 1 : -1;
      if (k < 1) return;
      if (m.targetKind === 'coin') {
        const ci = this.coins.indexOf(m.target);
        if (ci >= 0) {
          this.coins.splice(ci, 1); m.coin = true;
          this.sayAt(m.x, m.y - m.r, 'Krá! Moje!');
          this.discover('m_straka');
        }
        m.state = 'back'; m.t = 0; m.from = { x: m.x, y: m.y }; m.to = { x: m.px, y: m.py }; m.target = null;
      } else if (m.target && m.target.isGrabbable() && m.target !== this.grabbedHamster) {
        const h = m.target;
        h.state = 'carried'; h.inHouse = h.inWheel = h.tunnelData = h.fly = h.food = null; h.lift = 0;
        m.carried = h; m.target = null;
        const drop = this._freeSpot(h.radius * 1.5);
        m.state = 'carry'; m.t = 0; m.from = { x: m.x, y: m.y }; m.to = { x: drop.x, y: drop.y - m.r * 0.8 };
        this.say(h, 'magpie', true);
        this.discover('m_straka');
      } else {
        this.sayAt(m.x, m.y - m.r, 'Krá? Kde je?');
        m.state = 'back'; m.t = 0; m.from = { x: m.x, y: m.y }; m.to = { x: m.px, y: m.py }; m.target = null;
      }
      return;
    }
    if (m.state === 'carry') {
      m.t += dt;
      const T = 1.05, k = Math.min(1, m.t / T), e = k * k * (3 - 2 * k);
      m.x = m.from.x + (m.to.x - m.from.x) * e;
      m.y = m.from.y + (m.to.y - m.from.y) * e - Math.sin(Math.PI * k) * 34 * u;
      m.dir = m.to.x >= m.from.x ? 1 : -1;
      if (m.carried) { m.carried.x = m.x; m.carried.y = m.y + m.r * 0.85; m.carried.lift = 0; }
      if (k < 1) return;
      this._releaseMagpieHamster();
      m.state = 'back'; m.t = 0; m.from = { x: m.x, y: m.y }; m.to = { x: m.px, y: m.py };
      return;
    }
    if (m.state === 'back') {
      m.t += dt;
      const T = 0.72, k = Math.min(1, m.t / T), e = k * k * (3 - 2 * k);
      m.x = m.from.x + (m.to.x - m.from.x) * e;
      m.y = m.from.y + (m.to.y - m.from.y) * e - Math.sin(Math.PI * k) * 18 * u;
      m.dir = m.to.x >= m.from.x ? 1 : -1;
      if (k < 1) return;
      m.x = m.px; m.y = m.py; m.dir = 1; m.state = 'perch'; m.coin = false; m.flap = null; m.hopK = 1; m.idleT = 1;
      m.cd = fast ? 3.8 : 6.2;
    }
  }

  // ───── World 9: Friendly dog Bobík and his throwable ball ─────
  _dogBatBall() {
    const d = this.dog, b = this.toyBall, a = this.area, u = this.u;
    if (!d || !b) return;
    d.ball = false;
    // pick a fun far spot on the floor for the ball to roll toward
    const tx = d.x < this.W * 0.5 ? a.maxX - 36 * u - Math.random() * 80 * u : a.minX + 36 * u + Math.random() * 80 * u;
    const ty = a.minY + 36 * u + Math.random() * Math.max(40 * u, a.maxY - a.minY - 60 * u);
    const dx = tx - b.x, dy = ty - b.y, dist = Math.hypot(dx, dy) || 1;
    const sp = (this.level.dog === 2 ? 380 : 300) * u;
    b.vx = dx / dist * sp; b.vy = dy / dist * sp; b.vz = 210 * u; b.lift = 2 * u;
    this.sfx('bounce');
    if (d.hat) this.fx.confetti(b.x, b.y, 8, u);
  }

  _updateDog(dt) {
    const d = this.dog, b = this.toyBall;
    if (!d || !b) return;
    const u = this.u, a = this.area;
    // Ball physics (when not held by player or in Bobík's mouth)
    if (!b.held && !d.ball) {
      b.x += b.vx * dt; b.y += b.vy * dt;
      const damp = Math.pow(0.24, dt);
      b.vx *= damp; b.vy *= damp;
      if (Math.hypot(b.vx, b.vy) < 8) { b.vx = 0; b.vy = 0; }
      let hit = false;
      if (b.x < a.minX) { b.x = a.minX; b.vx = Math.abs(b.vx) * 0.75; hit = true; }
      if (b.x > a.maxX) { b.x = a.maxX; b.vx = -Math.abs(b.vx) * 0.75; hit = true; }
      if (b.y < a.minY) { b.y = a.minY; b.vy = Math.abs(b.vy) * 0.75; hit = true; }
      if (b.y > a.maxY) { b.y = a.maxY; b.vy = -Math.abs(b.vy) * 0.75; hit = true; }
      if (a.block && b.x > a.block.x0 && b.y < a.block.y1) {
        if (a.block.y1 - b.y < b.x - a.block.x0) { b.y = a.block.y1; b.vy = Math.abs(b.vy) * 0.75; }
        else { b.x = a.block.x0; b.vx = -Math.abs(b.vx) * 0.75; }
        hit = true;
      }
      if (hit && Math.hypot(b.vx, b.vy) > 40 * u) this.sfx('bounce');
      if (b.lift > 0 || b.vz !== 0) {
        b.vz -= 820 * u * dt;
        b.lift += b.vz * dt;
        if (b.lift <= 0) {
          b.lift = 0;
          if (Math.abs(b.vz) > 95 * u) { b.vz = -b.vz * 0.55; this.sfx('bounce'); }
          else b.vz = 0;
        }
      }
      b.spin += (b.vx >= 0 ? 1 : -1) * Math.hypot(b.vx, b.vy) * dt / (b.r || 16);
    }

    if (d.pet > 0) d.pet = Math.max(0, d.pet - dt);
    if (d.state === 'held') return;
    if (d.state === 'happy') {
      if (d.pet <= 0) { d.state = 'lie'; d.timer = 1.4; }
      return;
    }
    if (d.state === 'chew') {
      b.x = d.x + d.dir * d.r * 1.1; b.y = d.y - d.r * 0.3; b.vx = b.vy = b.lift = b.vz = 0;
      d.timer -= dt;
      if (d.timer <= 0) {
        d.ball = false;
        b.x = clamp(d.x + d.dir * d.r * 1.1, a.minX, a.maxX);
        b.y = clamp(d.y + 6 * u, a.minY, a.maxY);
        if (this.level.dog === 2) { this._dogBatBall(); d.state = 'run'; }
        else { d.state = 'lie'; d.timer = 2.6; }
      }
      return;
    }
    const distBall = Math.hypot(b.x - d.x, b.y - d.y);
    if (d.state === 'lie') {
      if (!b.held && (distBall > d.r * 2.1 || b.thrown)) {
        d.state = 'run'; d.chases++;
        this.sfx('bark');
        if (b.thrown) { this.sayAt(d.x, d.y - d.r * 1.4, 'Haf! Míček!'); this.discover('m_bobik'); b.thrown = false; }
        return;
      }
      d.timer -= dt;
      if (d.timer <= 0 && !b.held) {
        this._dogBatBall();
        d.state = 'run'; d.chases++;
        this.sfx('bark');
      }
      return;
    }
    if (d.state === 'run') {
      if (b.held) {
        // Bobík excitedly faces the held ball waiting for the throw!
        d.dir = b.x >= d.x ? 1 : -1;
        return;
      }
      const dx = b.x - d.x, dy = b.y - d.y, dist = Math.hypot(dx, dy) || 1;
      const sp = (this.level.dog === 2 ? 178 : 142) * u;
      d.x = clamp(d.x + dx / dist * sp * dt, a.minX, a.maxX);
      d.y = clamp(d.y + dy / dist * sp * dt, a.minY + d.r * 0.4, a.maxY);
      if (a.block && d.x > a.block.x0 && d.y < a.block.y1 + d.r * 0.4) d.y = Math.min(a.maxY, a.block.y1 + d.r * 0.4);
      if (Math.abs(dx) > 4) d.dir = dx >= 0 ? 1 : -1;
      // Scatter nearby free hamsters playfully as Bobík bounds past!
      for (const h of this.hamsters) {
        if (h.dogCd > 0) { h.dogCd -= dt; continue; }
        if (!h.free && h.state !== 'sleep' && h.state !== 'eat' && h.state !== 'pant') continue;
        const hdx = h.x - d.x, hdy = h.y - d.y, hd = Math.hypot(hdx, hdy);
        if (hd < d.r + h.radius * 1.1) {
          h.dogCd = 2.0; d.scatters++;
          const k = 1 / (hd || 1);
          const p = h._fit(h.x + hdx * k * 145 * u, h.y + hdy * k * 115 * u);
          h.targetX = p.x; h.targetY = p.y; h.nextTarget = null;
          h._go('run', 1.5); h.burst = false; h.sqv = 5;
          this.say(h, 'dog');
        }
      }
      if (dist < d.r * 0.85 + b.r && b.lift < 28 * u) {
        d.ball = true; d.state = 'chew'; d.timer = this.level.dog === 2 ? 1.4 : 2.2;
        b.vx = b.vy = b.lift = b.vz = 0; b.thrown = false;
        this.sfx('happyBark');
      }
    }
  }

  // ───── World 10: Měsíční kočka (Moon cat) & friendly UFO saucer ─────
  _updateSpace(dt) {
    const u = this.u, a = this.area;
    const c = this.moonCat;
    if (c) {
      const fast = this.level.moonCat === 2;
      c.ph += dt * (fast ? 0.65 : 0.46);
      const maxCx = Math.max(a.minX + c.r, a.block.x0 - c.r * 0.65);
      c.x = clamp(c.cx + Math.sin(c.ph) * c.ampX, a.minX + c.r, maxCx);
      c.y = clamp(c.cy + Math.sin(c.ph * 1.35) * c.ampY, a.minY + c.r, a.maxY - c.r * 0.7);
      const g = this.grabbedHamster;
      c.showReach = !!g; c.look = g ? { x: g.x, y: g.y } : null;
      if (c.purr > 0) {
        c.purr -= dt; c.warn = 0; c.state = 'purr';
        if (c.purr <= 0) c.state = 'float';
      } else if (c.patT > 0) {
        c.patT -= dt;
        if (c.patT <= 0) c.state = 'float';
      } else {
        if (c.cd > 0) c.cd -= dt;
        const near = g && c.cd <= 0 && Math.hypot(g.x - c.x, g.y - c.y) < c.reach;
        if (near) {
          c.dir = g.x >= c.x ? 1 : -1;
          if (c.warn <= 0) {
            this.sfx('meow');
            this.fx.text(g.x, g.y - g.radius * 1.5, 'Pozor, kočka!', { col: '#E0742B', size: 19 * u, life: 1.1 });
          }
          c.state = 'warn';
          c.warn += dt / (fast ? 0.95 : 1.15);
          if (c.warn >= 1) {
            c.warn = 0; c.state = 'pat'; c.patT = 0.55; c.cd = 2.0; c.pats++;
            this.grabbedHamster = null; this.hold = null; this.drops++;
            this.combo = 0; this.comboT = 0;
            const dx = g.x - c.x || 1, dy = g.y - c.y, d = Math.hypot(dx, dy) || 1;
            g.y = clamp(g.y, a.minY, a.maxY);
            g.launch(g.x + dx / d * 120 * u, g.y + dy / d * 95 * u, { T: 0.65, H: 58, next: 'wander' });
            this.say(g, 'moonCat', true);
            this.sayAt(c.x, c.y - c.r * 1.4, 'Měsíční mňau!');
            this.sfx('boing');
            this.discover('m_mesicni');
          }
        } else if (c.warn > 0) {
          c.warn = Math.max(0, c.warn - dt * 2.2);
          if (c.warn <= 0) c.state = 'float';
        }
      }
    }
    const o = this.ufo;
    if (o) {
      o.ph += dt * 0.55;
      const x0 = a.minX + o.r, x1 = Math.max(x0 + 20 * u, a.block.x0 - o.r);
      o.x = (x0 + x1) * 0.5 + Math.sin(o.ph) * ((x1 - x0) * 0.45);
      if (o.off > 0) {
        o.off -= dt; o.beam = Math.max(0, o.beam - dt * 3);
        return;
      }
      o.beamT -= dt;
      if (o.beamT <= 0) {
        o.beamOn = !o.beamOn;
        o.beamT = o.beamOn ? 3.4 : 2.2;
        if (o.beamOn) this.sfx('ufo');
      }
      o.beam = clamp(o.beam + (o.beamOn ? 1 : -1) * dt * 2.4, 0, 1);
      o.busy = false;
      if (o.beam > 0.45) {
        for (const h of this.hamsters) {
          if (!h.free && h.state !== 'sleep' && h.state !== 'eat') continue;
          if (Math.abs(h.x - o.x) < o.r * 1.15 && h.y > o.y && h.y < o.y + o.beamH + 20 * u) {
            if (h.beamLift < 4 * u) { o.lifts++; this.say(h, 'ufo'); }
            h.beamLift = Math.min(44 * u, h.beamLift + dt * 95 * u); o.busy = true;
            if (Math.random() < dt * 4) this.fx.sparkle(h.x, h.y - h.lift, 1, u * 0.7, '#7CE8D0');
          }
        }
      }
    }
  }

  _updateVacuum(dt) {
    const v = this.vacuum;
    if (!v) return;
    const u = this.u, a = this.area;
    // every now and then plain Vilda goes crazy for a while: faster, pink, and somebody gets a ride
    if (v.base === 1) {
      if (v.crazyT > 0) { v.crazyT -= dt; if (v.crazyT <= 0) { v.mode = 1; v.crazyIn = 25 + Math.random() * 15; } }
      else if ((v.crazyIn -= dt) <= 0) {
        v.mode = 2; v.crazyT = 8; v.retarget = 0;
        this.sfx('beep'); this.sayAt(v.x, v.y - v.r, 'Vilda se zbláznil!');
      }
    }
    if (v.held) return;   // in the hand
    if (v.off > 0) { v.off -= dt; return; }
    v.retarget -= dt;
    const dx0 = v.tx - v.x, dy0 = v.ty - v.y;
    if (v.retarget <= 0 || dx0 * dx0 + dy0 * dy0 < 100) {
      v.retarget = v.car ? 2.4 : v.mode === 2 ? 1.6 : 2.6;
      const free = this.hamsters.filter(h => h.free);
      let t;
      const fans = v.car || v.rider ? [] : free.filter(h => h.rideCd <= 0);   // crazy Vilda offers a ride
      if (free.length && v.mode === 1 && Math.random() < 0.7) { const h = pick(free); t = { x: h.x, y: h.y }; }
      else if (fans.length && Math.random() < 0.65) { const h = pick(fans); t = { x: h.x, y: h.y }; }
      else t = { x: a.minX + Math.random() * (a.maxX - a.minX), y: a.minY + Math.random() * (a.maxY - a.minY) };
      if (t.x > a.block.x0 && t.y < a.block.y1 + v.r) t.y = a.block.y1 + v.r;
      if (this.cat) { const c = this.cat; if (Math.hypot(t.x - c.x, t.y - c.y) < c.r * 2) t.y = c.y + c.r * 2.4; }
      v.tx = clamp(t.x, a.minX, a.maxX); v.ty = clamp(t.y, a.minY + v.r * 0.4, a.maxY);
    }
    const dx = v.tx - v.x, dy = v.ty - v.y, d = Math.hypot(dx, dy) || 1;
    const sp = (v.car ? (v.car === 2 ? 138 : 98) : v.mode === 2 ? 118 : 60) * u;
    v.x += dx / d * sp * dt; v.y += dy / d * sp * dt;
    if (v.car) { if (Math.abs(dx) > 6 * u) v.dir = dx > 0 ? 1 : -1; return; }
    // sucks up crumbs on the way
    for (const f of this.foods) if (f.kind === 'crumb' && Math.hypot(f.x - v.x, f.y - v.y) < v.r) { f.amount = 0; this.fx.dust(f.x, f.y, 3, u); }
  }

  // Conveyor belts carry whoever stands on them; at the end a little hop off
  _updateBelts(dt) {
    const u = this.u, slow = this.activePowerUp && this.activePowerUp.type === 'slowmo' ? 0.3 : 1;
    for (const s of this.structures) {
      if (s.type !== 'belt') continue;
      const step = s.dir * s.speed * dt * slow;
      s.phase += step;
      for (const h of this.hamsters) {
        const st = h.state, fy = h.y + h.radius * 0.68;
        const on = (h.free || st === 'sleep' || st === 'pant' || st === 'dizzy' || st === 'conjure' || st === 'dig') && h.lift < 4 &&
          h.x > s.x0 && h.x < s.x1 && fy > s.y - s.hgt / 2 - 2 * u && fy < s.y + s.hgt / 2 + 5 * u;
        if (!on) { if (h.onBelt === s) h.onBelt = null; continue; }
        if (h.onBelt !== s) { h.onBelt = s; h.beltT = 0; this.say(h, 'belt'); }
        h.beltT += dt;
        h.x = h._fit(h.x + step, h.y).x;
        if (h.free && (s.dir > 0 ? h.x > s.x1 - 8 * u : h.x < s.x0 + 8 * u)) {
          h.onBelt = null;
          if (h.beltT > 1.5) this.discover('m_pas');
          h.launch(h.x + s.dir * 56 * u, h.y, { T: 0.38, H: 26, next: 'wander' });
          this.sfx('boing');
        }
      }
    }
  }

  // Secret level 1: five whole hamsters, clear of each other and of the wheel, inside the screen.
  _upsideSlots(n) {
    const r = this.hamR, a = this.area;
    const extra = r * 0.72;
    const x0 = a.minX + extra, x1 = a.maxX - extra;
    const y0 = a.minY + r * 0.55, y1 = a.maxY - r * 0.55;
    const blocks = this.structures.map(s => {
      const q = s.bbox;
      return { x: q.x - r * 1.2, y: q.y - r * 0.95, x1: q.x + q.w + r * 1.2, y1: q.y + q.h + r * 1.05 };
    });
    const hb = homeBounds(this.home);
    blocks.push({ x: hb.x - r * 0.35, y: hb.y - r * 0.2, x1: hb.x + hb.w + r * 0.35, y1: hb.y + hb.h + r * 0.45 });
    const blocked = (x, y) => x < x0 || x > x1 || y < y0 || y > y1 || blocks.some(b => x > b.x && x < b.x1 && y > b.y && y < b.y1);
    const cands = [];
    for (let c = 0; c < 6; c++) for (let row = 0; row < 8; row++) {
      const x = x0 + (c + 0.5) * (x1 - x0) / 6;
      const y = y0 + (row + 0.5) * (y1 - y0) / 8;
      if (!blocked(x, y)) cands.push({ x, y });
    }
    const picked = [];
    const take = (gap) => {
      const left = cands.filter(p => !picked.includes(p));
      let guard = 0;
      while (picked.length < n && left.length && guard++ < 40) {
        let best = -1, bestS = -1;
        for (let i = 0; i < left.length; i++) {
          if (picked.includes(left[i])) continue;
          const p = left[i];
          const d = picked.length ? Math.min(...picked.map(q => Math.hypot(q.x - p.x, (q.y - p.y) * 1.05))) : 1e9;
          const edge = Math.min(p.x - x0, x1 - p.x, p.y - y0, y1 - p.y);
          const score = picked.length ? d : edge;
          if (score > bestS) { bestS = score; best = i; }
        }
        if (best < 0 || (picked.length && bestS < gap)) break;
        picked.push(left[best]);
      }
    };
    take(r * 2.45);
    if (picked.length < n) take(r * 2.15);
    let k = 0;
    while (picked.length < n && k < 80) {
      const x = x0 + (k % 5 + 0.5) * (x1 - x0) / 5;
      const y = y0 + (Math.floor(k / 5) + 0.5) * r * 2.2;
      k++;
      if (y > y1 || blocked(x, y) || picked.some(q => Math.hypot(q.x - x, q.y - y) < r * 2.05)) continue;
      picked.push({ x, y });
    }
    while (picked.length < n) picked.push({ x: clamp(x0 + r, a.minX, a.maxX), y: clamp(y0 + r * (picked.length + 1), a.minY, a.maxY) });
    return picked.slice(0, n);
  }

  _freeSpot(margin) {
    const a = this.area, b = a.block;
    if (this.w4) {
      const x = Math.max(a.minX, margin), y = Math.max(a.minY, this.floorY + margin);
      return this.w4.fit(x + Math.random() * Math.max(0, this.W - x * 2), y + Math.random() * Math.max(0, Math.min(this.H - margin, a.maxY) - y), margin);
    }
    for (let i = 0; i < 12; i++) {
      const x = margin + Math.random() * (this.W - margin * 2);
      let y = this.floorY + margin + Math.random() * (this.H - this.floorY - margin * 2);
      if (x > b.x0 && y < b.y1) y = b.y1 + Math.random() * (this.H - margin - b.y1);
      const c = this.cat;
      if (c && Math.hypot(x - c.x, y - c.y) < c.r * 1.8) continue;
      if (this.structures.some(s => { const q = s.bbox; return x > q.x - margin * 0.6 && x < q.x + q.w + margin * 0.6 && y > q.y - margin * 0.6 && y < q.y + q.h + margin * 0.6; })) continue;
      return { x, y };
    }
    return { x: a.minX + 20, y: a.maxY - 20 };
  }

  _spawnCoin() {
    const p = this.w4 ? this.w4.seedSpot() : this._freeSpot(34 * this.u);
    this.coins.push({ id: Math.random(), x: p.x, y: p.y, lifetime: 9 });
  }

  _spawnBonus() {
    const types = ['bait','slowmo','magnet','freeze'];
    const type = types[Math.floor(Math.random() * types.length)];
    const p = this._freeSpot(44 * this.u);
    this.bonuses.push({ id: Math.random(), type, x: p.x, y: p.y, lifetime: 11 });
  }

  _spawnFood() {
    const p = this._freeSpot(40 * this.u);
    this.foods.push({ x: p.x, y: p.y, amount: 3, kind: this.level.room.id === 'kuchyn' ? 'crumb' : 'seed', seed: Math.floor(Math.random() * 1000) });
  }

  starsFor(time) {
    if (this.usedExtra) return 1;
    return time <= this.level.s3 ? 3 : time <= this.level.s2 ? 2 : 1;
  }

  _onWin() {
    this.won = true;
    const stars = this.starsFor(this.levelTime);
    const bonus = this.level.hamsterCount + stars * 4;
    if (!this.sim) playWin();
    const hx = this.home.x + this.home.w / 2, hy = this.home.y + this.home.h / 2;
    this.fx.confetti(hx, hy, 50, this.u); this.fx.shake(4 * this.u, 0.35);
    for (const h of this.hamsters) h.cheer = 2.5 + Math.random() * 0.4;
    const result = { levelNum: this.levelNum, stars, coinsEarned: bonus, coinsTotal: this.earned + bonus, time: this.levelTime, bestCombo: this.bestCombo, newCards: this.newCards.slice() };
    if (this.sim) { this.result = result; return; }
    setTimeout(() => {
      this.callbacks.onComplete && this.callbacks.onComplete(result);
    }, 1100);
  }

  _onFail() {
    this.failed = true;
    const g = this.grabbedHamster;
    if (g) { this.grabbedHamster = null; this.hold = null; g.drop(0, 0); }
    if (this.sim) return;
    sfx('fail');
    this.callbacks.onFail && this.callbacks.onFail({ levelNum: this.levelNum, home: this.hamstersHome, total: this.hamsters.length, canExtend: !this.usedExtra });
  }

  // ------------------------------------------------------------------ input

  _canvasPos(e) {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    let y = e.clientY - rect.top;
    if (this.level.upsideDown) y = HUD_H + this.H - y;
    return { x, y };
  }

  _onDown(e) {
    e.preventDefault();
    unlockAudio();
    const { x, y } = this._canvasPos(e);
    if (this.pointerDown(x, y, e.pointerType || 'mouse')) {
      try { this.canvas.setPointerCapture(e.pointerId); } catch {}
    }
  }
  _onMove(e) {
    e.preventDefault();
    const { x, y } = this._canvasPos(e);
    this.pointerMove(x, y, e.pointerType || 'mouse');
  }
  _onUp(e) {
    e.preventDefault();
    const { x, y } = this._canvasPos(e);
    this.pointerUp(x, y);
  }

  // Returns true when a hamster was picked up
  pointerDown(x, y, kind = 'mouse') {
    const p = this.pointer;
    p.x = x; p.y = y; p.down = true; p.active = true; p.kind = kind;
    if (this.loading || this.paused || this.won || this.failed || this.intro) return false;
    const u = this.u;
    if (this.w4?.pointerDown(x, y)) return false;

    // Coins
    const coinTarget = this.w4 ? Math.max(24, 26 * u) : 26 * u;
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      if ((x - c.x) ** 2 + (y - c.y) ** 2 < coinTarget ** 2) {
        this.coins.splice(i, 1);
        if (!this.sim) playCoin();
        this.fx.sparkle(c.x, c.y, 6, u);
        this._addCoins(1, c.x, c.y - 14 * u);
        return false;
      }
    }

    // Bonuses
    for (let i = this.bonuses.length - 1; i >= 0; i--) {
      const b = this.bonuses[i];
      if ((x - b.x) ** 2 + (y - b.y) ** 2 < (30 * u) ** 2) {
        this.bonuses.splice(i, 1);
        this.activePowerUp = { type: b.type, timeLeft: POWERUP_TIME, cursorX: x, cursorY: y, nearestId: null };
        if (b.type === 'magnet') {
          let near = null, nearD = Infinity;
          for (const h of this.hamsters) {
            if (h.free) {
              const d = (h.x - x) ** 2 + (h.y - y) ** 2;
              if (d < nearD) { nearD = d; near = h; }
            }
          }
          if (near) this.activePowerUp.nearestId = near.id;
        }
        if (b.type === 'bait') this.activePowerUp.target = { x, y };
        if (!this.sim) playCoin();
        this.fx.ring(b.x, b.y, u);
        return false;
      }
    }

    // Hamster balls pop open
    for (const h of this.hamsters) {
      if (h.state === 'in_ball' && h.containsPoint(x, y + h.radius * 0.28, 20 * u)) { h.popBall(); return false; }
    }

    const mp = this.magpie;
    // A finger right on the raiding magpie shoos her, even with her prey just under her
    if (mp && (x - mp.x) ** 2 + (y - mp.y) ** 2 < (mp.r * 1.1) ** 2 && this._shooMagpie()) return false;

    // Grab a hamster
    let best = null, bestD = Infinity;
    const pad = (kind === 'touch' ? 18 : 12) * u;
    for (const h of this.hamsters) {
      // (Vilda's or the car's rider is caught by his body only: a finger on the vehicle's rim
      // picks up the vehicle, so a tap on the car stops it and the driver hops off)
      if (h.isGrabbable() && h.containsPoint(x, y, h.state === 'riding' && this.vacuum ? 0 : pad)) {
        const d = (x - h.x) ** 2 + (y - (h.y - h.lift)) ** 2;
        if (d < bestD) { bestD = d; best = h; }
      }
    }
    if (best) {
      const hx = best.x, hy = best.y - best.lift;
      this.grabbedHamster = best;
      best.grab(hx, hy);
      this.w4?.onGrab(best);
      const tyOff = kind === 'touch' ? best.radius * 1.7 : best.radius * 0.2;
      this.hold = { ox: hx - x, oy: hy - y, ty: this.level.upsideDown ? tyOff : -tyOff, vx: 0, vy: 0, t0: this.time, x0: x, y0: y, moved: false };
      this.card = { h: best, t: 0, dur: 3.2 };
      this.banner = null;
      if (!this.sim) playSqueek();
      this.fx.dust(hx, hy + best.radius * 0.6, 4, u);
      const c = this.cat;
      if (c && c.mode === 'watch' && c.state === 'awake') this._catAlarm();
      if (this.w3) this.w3.onGrab(best);
      return true;
    }

    if (this.w4?.tapVineLine(x, y)) return false;

    // Worlds 11+: their creatures and props (a drag keeps the pointer)
    if (this.w3) { const r = this.w3.pointerDown(x, y, kind); if (r) return r === 'drag'; }

    // World 9: grab the toy ball to throw it (drag + release)
    const tb = this.toyBall;
    if (tb && (x - tb.x) ** 2 + (y - (tb.y - tb.lift)) ** 2 < (tb.r + 18 * u) ** 2) {
      if (this.dog) this.dog.ball = false;
      this.ballHold = { ox: tb.x - x, oy: tb.y - y, x0: x, y0: y, vx: 0, vy: 0, moved: false };
      tb.held = true; tb.vx = tb.vy = 0; tb.lift = 10 * u; tb.vz = 0;
      this.sfx('tap');
      return true;
    }

    // World 9: grab/drag or pet Bobík! (every character is interactive)
    const dg = this.dog;
    if (dg && (x - dg.x) ** 2 + (y - (dg.y - dg.r * 0.45)) ** 2 < (dg.r * 1.35) ** 2) {
      this.dogHold = { ox: dg.x - x, oy: dg.y - y, x0: x, y0: y, moved: false };
      dg.state = 'held'; dg.ball = false;
      return true;
    }

    // The robot vacuum (or the toy car) is picked up: a drag carries it elsewhere, a plain tap
    // switches it off for a while (see pointerUp). Whoever rides it jumps off.
    const v = this.vacuum;
    if (v && (x - v.x) ** 2 + (y - v.y) ** 2 < (v.r + 10 * u) ** 2) {
      this.vacHold = { ox: v.x - x, oy: v.y - y, x0: x, y0: y, moved: false };
      v.held = true;
      if (v.rider) v.rider.hopOff();
      return false;
    }

    // World 10: pet the Moon cat so she purrs and lets you pass safely!
    const mc = this.moonCat;
    if (mc && (x - mc.x) ** 2 + (y - mc.y) ** 2 < (mc.r * 1.45) ** 2) {
      mc.purr = 3.8; mc.warn = 0; mc.state = 'purr';
      this.sfx('purr'); this.fx.icons('heart', mc.x, mc.y - mc.r, 4, u, 55);
      this.sayAt(mc.x, mc.y - mc.r * 1.4, 'Vrrr… měsíční vrnění!');
      this.discover('m_mesicni');
      return false;
    }

    // World 10: tap the friendly UFO to chime & switch its beam off for a moment
    const ufo = this.ufo;
    if (ufo && (x - ufo.x) ** 2 + ((y - ufo.y) * 1.5) ** 2 < (ufo.r * 1.3) ** 2) {
      ufo.off = 4.0; ufo.beamOn = false;
      this.sfx('ufo'); this.fx.ring(ufo.x, ufo.y, u, '#7CE8D0');
      this.sayAt(ufo.x, ufo.y - ufo.r * 0.7, 'Píp-píp! Vesmírný pozdrav!');
      return false;
    }

    // The owl likes a hello
    const o = this.owl;
    if (o && o.state === 'sit' && (x - o.x) ** 2 + (y - o.y) ** 2 < (o.r * 1.5) ** 2) {
      if (o.hoot <= 0) { o.hoot = 1.2; this.sfx('hoot'); this.sayAt(o.x + o.r, o.y - o.r * 1.1, 'Hú-hú!'); }
      return false;
    }

    // World 8: tapping the snowman 3× does a headstand and unlocks Secret Level 1!
    // (before the magpie: she may flutter right over him, he is the smaller target)
    const sm = this.snowman;
    if (sm && Math.abs(x - sm.x) < sm.r * 1.35 && y > sm.y - sm.r * 2.2 && y < sm.y + sm.r * 0.4) {
      sm.wob = 0.6; sm.taps++; this.sfx('tap');
      if (sm.taps === 1) this.sayAt(sm.x, sm.y - sm.r * 2.0, 'Hihi, to lechtá!');
      else if (sm.taps === 2) this.sayAt(sm.x, sm.y - sm.r * 2.0, 'Pozor, padá mi mrkev!');
      else {
        sm.flipTarget = sm.flipTarget ? 0 : 1;
        this.sfx('secret'); this.fx.sparkle(sm.x, sm.y - sm.r, 16, u, '#FFE27A');
        const opened = this.unlockSecret('s1');
        if (!opened) this.sayAt(sm.x, sm.y - sm.r * 2.0, sm.flipTarget ? 'Stojka na hlavě!' : 'Zpátky na nohy!');
      }
      return false;
    }

    // World 8: tapping the magpie shoos her away (or makes her drop what she took!)
    if (mp && (x - mp.x) ** 2 + (y - mp.y) ** 2 < (mp.r * 1.7) ** 2) {
      if (this._shooMagpie()) return false;
      if (mp.state === 'back' && mp.coin) {
        mp.coin = false; this.sfx('magpie'); this.sayAt(mp.x, mp.y - mp.r, 'Krá! Tady máš!');
        this._addCoins(2, mp.x + mp.r * 1.6, mp.y + mp.r * 0.2);   // beside her, not over her words
      } else if (mp.hello <= 0) {
        mp.hello = 1.0; this.sfx('magpie');
        this.sayAt(mp.x + mp.r, mp.y - mp.r, 'Krá-krá! Něco se leskne?');
      }
      return false;
    }

    // Stroking the cat
    const c = this.cat;
    if (c && (x - c.x) ** 2 + ((y - c.y) * 1.4) ** 2 < (c.r * 1.2) ** 2) {
      if (c.purr <= 0) { c.purr = 1.5; this.sfx('purr'); this.fx.icons('heart', c.x - c.r * 0.6, c.y - c.r * 0.6, 3, u, 50); }
      return false;
    }

    // Plush toys squeak; the disguised one can't help giggling
    if (this.toys) {
      for (const it of this.toys.items) {
        if ((x - it.x) ** 2 + (y - it.y) ** 2 < (this.toys.r + 6 * u) ** 2) {
          it.wob = 0.6; this.sfx('toy');
          this.sayAt(it.x, it.y - this.toys.r, pick(LINES.toy));
          const m = this.hamsters.find(h => h.state === 'disguise');
          if (m) { m.sqv = 7; setTimeout(() => this.say(m, 'giggle', true), 350); }
          return false;
        }
      }
    }

    // The thing a secret riddle names (scenery: every hamster and creature above came first)
    if (this.sf && this.sf.tap(x, y)) return false;

    // Slam the lid on the escape artist
    const hm = this.home;
    if (x > hm.x - 12 * u && x < hm.x + hm.w + 12 * u && y > hm.y - 26 * u && y < hm.y + hm.h + 10 * u) {
      if (this.picker && this.picker.h) {
        const h = this.picker.h;
        this.picker = null;
        h.foils = (h.foils || 0) + 1; h.pickT = 9 + Math.random() * 5; h.sqv = -7;
        this.sfx('lid'); this.fx.shake(3 * u, 0.2);
        this.say(h, 'foiled', true);
        this.fx.text(hm.x + hm.w / 2, hm.y - 14 * u, 'Zavřeno!', { col: '#2F8F4E', size: 22 * u });
        this._addCoins(1, hm.x + hm.w / 2, hm.y + hm.h * 0.3);
      }
      return false;
    }

    // Tap a hiding place: whoever is inside peeks out
    for (const s of this.structures) {
      if (s.type !== 'house') continue;
      const b = s.bbox;
      if (x > b.x - 8 && x < b.x + b.w + 8 && y > b.y - 8 && y < b.y + b.h + 8) {
        s.wob = 0.4; this.sfx('tap');
        let any = false;
        for (const h of this.hamsters) { if (h.inHouse === s) {
          if (this.w4) { this.w4.tapBush(h); any = true; }
          else if (h.tapHouse()) any = true;
        } }
        if (s.skin === 'foam') this.fx.bubbles(s.px, s.py - s.h * 0.5, any ? 8 : 4, u);
        else if (!any) this.fx.dust(s.px, s.py, 3, u);
        return false;
      }
    }
    return false;
  }

  pointerMove(x, y, kind = 'mouse') {
    const p = this.pointer;
    if (this.hold && this.grabbedHamster) {
      const h = this.hold;
      h.vx = h.vx * 0.5 + (x - p.x) * 30; h.vy = h.vy * 0.5 + (y - p.y) * 30;   // ≈ px/s at 60 Hz
      if ((x - h.x0) ** 2 + (y - h.y0) ** 2 > 100) h.moved = true;
    }
    const vh = this.vacHold, v = this.vacuum;
    if (vh && v) {
      if ((x - vh.x0) ** 2 + (y - vh.y0) ** 2 > 100) vh.moved = true;
      if (vh.moved) {
        // it stays on the floor of the play area, clear of the home
        const a = this.area;
        v.x = clamp(x + vh.ox, a.minX, a.maxX); v.y = clamp(y + vh.oy, a.minY + v.r * 0.4, a.maxY);
        if (v.x > a.block.x0 && v.y < a.block.y1 + v.r) v.y = Math.min(a.block.y1 + v.r, a.maxY);
        if (v.car && Math.abs(x - p.x) > 1) v.dir = x > p.x ? 1 : -1;
      }
    }
    const bh = this.ballHold, tb = this.toyBall;
    if (bh && tb) {
      bh.vx = bh.vx * 0.45 + (x - p.x) * 34; bh.vy = bh.vy * 0.45 + (y - p.y) * 34;
      if ((x - bh.x0) ** 2 + (y - bh.y0) ** 2 > 80) bh.moved = true;
      const a = this.area;
      tb.x = clamp(x + bh.ox, a.minX, a.maxX);
      tb.y = clamp(y + bh.oy, a.minY, a.maxY);
    }
    const dh = this.dogHold, dg = this.dog;
    if (dh && dg) {
      if ((x - dh.x0) ** 2 + (y - dh.y0) ** 2 > 100) dh.moved = true;
      if (dh.moved) {
        const a = this.area;
        dg.x = clamp(x + dh.ox, a.minX, a.maxX);
        dg.y = clamp(y + dh.oy, a.minY + dg.r * 0.4, a.maxY);
        if (dg.x > a.block.x0 && dg.y < a.block.y1 + dg.r * 0.4) dg.y = Math.min(a.block.y1 + dg.r * 0.4, a.maxY);
        if (Math.abs(x - p.x) > 1) dg.dir = x > p.x ? 1 : -1;
      }
    }
    if (this.w3) this.w3.pointerMove(x, y);
    p.x = x; p.y = y;
    if (kind === 'mouse') p.hover = 2;
    if (this.activePowerUp) {
      this.activePowerUp.cursorX = x;
      this.activePowerUp.cursorY = y;
      if (this.activePowerUp.type === 'bait') this.activePowerUp.target = { x, y };
    }
  }

  // Vilda (or the car) is let go: after a drag it drives on from the new spot, after a tap it naps
  _dropVacuum() {
    const vh = this.vacHold, v = this.vacuum;
    this.vacHold = null;
    if (!vh || !v) return;
    v.held = false;
    const u = this.u;
    if (vh.moved) {
      v.retarget = 0; this.fx.ring(v.x, v.y, u);
      if (v.car) { this.sfx('honk'); this.sayAt(v.x, v.y - v.r, 'Tú-tú!'); }
      else { this.sfx('beep'); this.sayAt(v.x, v.y - v.r, 'Píp!'); }
    } else if (v.off <= 0) {
      v.off = 4.5; this.fx.ring(v.x, v.y, u);
      if (v.car) { this.sfx('honk'); this.sayAt(v.x, v.y - v.r, 'Cvak. Autíčko stojí.'); }
      else { this.sfx('beep'); this.sayAt(v.x, v.y - v.r, 'Píp. Vilda spinká.'); }
    }
  }

  _dropBall() {
    const bh = this.ballHold, tb = this.toyBall;
    this.ballHold = null;
    if (!bh || !tb) return;
    tb.held = false; tb.thrown = true;
    const u = this.u, d = this.dog;
    if (bh.moved) {
      let vx = clamp(bh.vx, -680 * u, 680 * u), vy = clamp(bh.vy, -680 * u, 680 * u);
      const sp = Math.hypot(vx, vy);
      if (sp < 180 * u) {
        const dx = tb.x - bh.x0, dy = tb.y - bh.y0, len = Math.hypot(dx, dy) || 1;
        vx = dx / len * 260 * u; vy = dy / len * 260 * u;
      }
      tb.vx = vx; tb.vy = vy; tb.vz = 250 * u;
      this.sfx('boing');
    } else {
      // plain tap: bounce the ball away from Bobík!
      const dx = d ? tb.x - d.x : 1, dy = d ? tb.y - d.y : 0, len = Math.hypot(dx, dy) || 1;
      tb.vx = dx / len * 320 * u; tb.vy = dy / len * 260 * u; tb.vz = 240 * u;
      this.sfx('bounce');
    }
    this.discover('m_bobik');
  }

  _dropDog() {
    const dh = this.dogHold, d = this.dog;
    this.dogHold = null;
    if (!dh || !d) return;
    const u = this.u;
    if (dh.moved) {
      d.state = 'happy'; d.pet = 1.6;
      this.sfx('happyBark'); this.fx.dust(d.x, d.y, 6, u);
      this.sayAt(d.x, d.y - d.r * 1.4, 'Jé, výlet! Haf!');
    } else {
      d.state = 'happy'; d.pet = 2.6;
      this.sfx('happyBark');
      this.fx.icons('heart', d.x, d.y - d.r * 1.2, 4, u, 60);
      this.sayAt(d.x, d.y - d.r * 1.5, 'Haf-haf! Ještě podrbat!');
    }
  }

  pointerUp(x, y) {
    const p = this.pointer;
    p.down = false;
    if (p.kind !== 'mouse') { p.active = false; p.hover = 0; }
    this._dropVacuum();
    this._dropBall();
    this._dropDog();
    if (this.w3) this.w3.pointerUp(x, y);
    const h = this.grabbedHamster, hold = this.hold;
    if (!h) return;
    this.grabbedHamster = null; this.hold = null;
    if (h.state !== 'grabbed') return;
    const u = this.u, hm = this.home, m = 14 * u;
    // where the hamster is hanging right now (above the finger on touch)
    const hx = h.x, hy = h.y;
    const tap = hold && !hold.moved && this.time - hold.t0 < 0.35;
    // (the rocket takes a hamster anywhere on its hull, not only at the cabin window)
    const dz = hm.hull ? { x: hm.hull.x, y: Math.min(hm.y, hm.hull.y), w: hm.hull.w, h: hm.hull.y + hm.hull.h - Math.min(hm.y, hm.hull.y) } : hm;
    const inHome = hx >= dz.x - m && hx <= dz.x + dz.w + m && hy >= dz.y - m - (this.hasLid ? 16 * u : 0) && hy <= dz.y + dz.h + m;
    if (inHome && !tap) {
      const king = this.hamsters.find(o => o.type === 'kral');
      if (king && king !== h && king.state !== 'home') {
        // the king goes first: hop back out
        this.say(h, 'vip', true); this.sfx('no');
        this.fx.text(hm.x + hm.w / 2, hm.y - 14 * u, 'Nejdřív král!', { col: '#C2255C', size: 22 * u });
        if (this.w4) h.drop();
        else {
          h.state = 'wander';
          h.launch(hm.x - 20 * u - Math.random() * 70 * u, this.area.block.y1 + 20 * u + Math.random() * 40 * u, { T: 0.5, H: 60, next: 'wander' });
        }
        this.combo = 0; this.comboT = 0;
        return;
      }
      this._arrive(h);
      return;
    }
    h.state = 'wander';
    h.drop(tap ? 0 : hold.vx, tap ? 0 : hold.vy);
    if (!tap) { this.drops++; if (!this.sim) playRelease(); }
    else { this.say(h, 'pet', true); this.fx.icons('heart', h.x, h.y - h.radius * 0.9, 2, u, 40); }   // a tap is a stroke
  }

  // ------------------------------------------------------------------ render

  _paintBackground() {
    for (const step of this._backgroundSteps(false)) { /* all at once (a resize, a GPU reset) */ }
  }

  // banded: the opening paints the room in a few steps straight into the canvas that keeps it
  *_backgroundSteps(banded = true) {
    const c = this.backgroundCanvas, { W, H, artScale, level } = this;
    c.width = Math.round(W * artScale);
    c.height = Math.round(H * artScale);
    c.style.width = W + 'px';
    c.style.height = H + 'px';
    const ctx = c.getContext('2d', { alpha: false });
    ctx.setTransform(artScale, 0, 0, artScale, 0, 0);
    if (level.upsideDown) {
      ctx.fillStyle = '#FFEFE6';
      ctx.fillRect(0, 0, W, HUD_H);
      ctx.beginPath();
      ctx.rect(0, HUD_H, W, H - HUD_H);
      ctx.clip();
      ctx.translate(0, HUD_H + H);
      ctx.scale(1, -1);
    }
    if (this.w4) this.w4.drawBackground(ctx);
    else if (banded) yield* roomSceneryBands(ctx, level.room.id, W, H, HUD_H, this.floorY, this.u, !!level.upsideDown, 4);
    else drawRoomScenery(ctx, level.room.id, W, H, HUD_H, this.floorY, this.u, !!level.upsideDown, artScale);
    this.backgroundDirty = false;
  }

  renderFrame() {
    if (this.backgroundCanvas && this.backgroundDirty) this._paintBackground();
    this.render(!this.backgroundCanvas);
  }

  render(composite = true) {
    const ctx = this.ctx;
    const dpr = this.dpr;
    const W = this.W, H = this.H, u = this.u;
    const t = this.time;
    const outfit = this.outfit;
    const grabbed = this.grabbedHamster;
    const lv = this.level;

    ctx.save();
    ctx.scale(dpr, dpr);
    if (!composite) ctx.clearRect(0, 0, W, H);
    const up = !!lv.upsideDown;
    if (up) {
      // Secret level 1: the whole room is flipped upside down below the HUD!
      if (composite) { ctx.fillStyle = '#FFEFE6'; ctx.fillRect(0, 0, W, HUD_H); }
      ctx.save();
      ctx.beginPath(); ctx.rect(0, HUD_H, W, H - HUD_H); ctx.clip();
      ctx.translate(0, HUD_H + H); ctx.scale(1, -1);
    }
    if (this.w4) {
      if (composite) this.w4.drawBackground(ctx);
    } else if (composite) {
      drawRoomBackground(ctx, lv.room.id, W, H, HUD_H, this.floorY, u, t, up, this.artScale);
    } else drawRoomAnimation(ctx, lv.room.id, W, H, HUD_H, this.floorY, u, t);
    if (this.sf) this.sf.drawBack(ctx);
    if (lv.dog === 2) drawPartyDecor(ctx, W, HUD_H, this.floorY, this.home, u, t);
    if (up) drawCeiling(ctx, W, HUD_H, this.floorY, this.home, u, t, this._bannerRegion());
    const sh = this.fx.offset();
    ctx.translate(sh.x, sh.y);

    // A rug under the first little house
    const rugHouse = lv.room.id === 'pokoj' && this.structures.find(s => s.type === 'house');
    if (rugHouse) {
      const rw = rugHouse.w * 1.5;
      drawRug(ctx, clamp(rugHouse.px, rw / 2 + 12 * u, W - rw / 2 - 12 * u), rugHouse.py + 2 * u, rw, 34 * u, u);
    }
    if (this.footprints.length) drawFootprints(ctx, this.footprints, u);
    if (this.costume2) drawPerkFloor(ctx, this, t);
    if (this.pepper) drawPepper(ctx, this.pepper, u, t);
    // (the seeds stay visible through the water of a wave, which is opaque)
    const wet = this.w3 && this.w3.wave;
    if (!wet) for (const f of this.foods) drawFood(ctx, f, u);
    if (this.w3) this.w3.drawFloor(ctx, t);
    this.w4?.drawFloor(ctx, t);
    if (wet) for (const f of this.foods) drawFood(ctx, f, u);
    const owl = this.owl;
    for (const m of this.moons) drawMoonPatch(ctx, m, u, t, owl ? owl.warn : 0, grabbed ? 1 : 0);
    for (const s of this.structures) if (s.type === 'belt') drawBelt(ctx, s, u, t);
    if (this.dog) drawDogBed(ctx, this.dog, u);
    if (this.snowman) drawSnowman(ctx, this.snowman, u, t);

    // Home with the hamsters living inside
    if (this.w4) this.w4.drawHomeBack(ctx);
    else {
      if (!this.homeArt) {
        const hb = homeBounds(this.home), pad = 28 * u;
        const x = Math.floor(hb.x - pad), y = Math.floor(hb.y - pad);
        const w = Math.ceil(hb.x + hb.w + pad - x), h = Math.ceil(hb.y + hb.h + pad - y);
        const art = layer(w, h, dpr, c => {
          c.translate(-x, -y);
          drawHomeBack(c, this.home, lv.homeType, u);
        });
        art.addEventListener('contextlost', () => { this.homeArt = null; });
        this.homeArt = { art, x, y, w, h };
      }
      const { art, x, y, w, h } = this.homeArt;
      stamp(ctx, art, x, y, w, h);
    }
    const atHome = this.homeHamsters;
    atHome.length = 0;
    for (const h of this.hamsters) if (h.state === 'home') atHome.push(h);
    atHome.sort(drawOrder);
    for (const h of atHome) h.draw(ctx, outfit, h.giant ? HOME_SCALE * 0.65 : HOME_SCALE);
    const glow = grabbed ? 0.5 + 0.5 * Math.sin(t * 6)
      : (lv.tutorial && this.levelTime < 10 ? 0.15 : 0);
    const rattle = this.picker ? Math.sin(t * 40) * 0.5 + 0.5 : 0;
    if (this.w4) this.w4.drawHomeFront(ctx, glow, this.lidAngle);
    else drawHomeFront(ctx, this.home, lv.homeType, this.hasLid ? this.lidAngle + rattle * 0.12 : null, u, glow, up);

    if (this.ufo) drawUfoBeam(ctx, this.ufo, u, t);

    // Everything standing on the floor, sorted back to front
    const items = this.renderItems;
    items.length = 0;
    for (const s of this.structures) {
      if (s.type === 'tube') {
        const inside = this.hamsters.filter(h => h.state === 'in_tube' && h.tunnelData && h.tunnelData.tube === s);
        items.push({ y: s.sortY, draw: () => drawTube(ctx, s, u, inside, outfit) });
      } else if (s.type === 'house') {
        const occ = this.hamsters.filter(h => h.state === 'hiding' && h.inHouse === s);
        items.push({ y: s.sortY, draw: () => this.w4 ? this.w4.drawHouse(ctx, s, occ, t, outfit) : drawHouse(ctx, s, u, occ, t, outfit) });
      } else if (s.type === 'wheel') {
        const runner = this.hamsters.find(h => h.state === 'in_wheel' && h.inWheel === s && h !== grabbed);
        items.push({ y: s.sortY, draw: () => this.w4 ? this.w4.drawWheel(ctx, s, runner, outfit) : drawWheel(ctx, s, u, runner, outfit) });
      } else if (s.type === 'bridge') {
        items.push({ y: s.sortY, draw: () => drawBridge(ctx, s, u) });
      } else if (s.draw) {
        items.push({ y: s.sortY, draw: () => s.draw(ctx, this, t) });
      }
    }
    if (this.w3) this.w3.items(items, ctx, t, grabbed, outfit);
    if (this.toys) for (const it of this.toys.items) items.push({ y: it.y + this.toys.r * 0.68, draw: () => drawToy(ctx, it, this.toys.r, u, t) });
    if (this.cat) items.push({ y: this.cat.y + this.cat.r * 0.5, draw: () => drawCat(ctx, this.cat, u, t, grabbed ? 1 : 0.35) });
    if (this.dog) items.push({ y: this.dog.y + (this.dog.state === 'held' ? 500 : 0), draw: () => drawDog(ctx, this.dog, u, t) });
    if (this.toyBall && (!this.dog || !this.dog.ball)) {
      const tb = this.toyBall;
      items.push({ y: tb.y + tb.r * 0.8 + (tb.held ? 520 : 0), draw: () => drawToyBall(ctx, tb, u, t) });
    }
    if (this.moonCat) items.push({ y: this.moonCat.y + this.moonCat.r * 0.6, draw: () => drawMoonCat(ctx, this.moonCat, u, t) });
    if (this.vacuum) {
      const v = this.vacuum;
      const rider = v.rider && v.rider !== grabbed ? v.rider : null;
      // (the car stays in front of the hamsters crowding round it: only one standing clearly nearer covers it)
      if (v.car) items.push({ y: v.y + v.r * 1.25, draw: () => { if (rider) rider.draw(ctx, outfit, 0.78); drawCar(ctx, v, u, t, rider); } });   // the driver sits inside
      else items.push({ y: v.y + v.r * 0.5, draw: () => { drawVacuum(ctx, v, u, t); if (rider) rider.draw(ctx, outfit, 0.9); } });
    }
    for (const h of this.hamsters) {
      if (h === grabbed) continue;
      const st = h.state;
      // the digger's heap of sawdust: over the hole he digs, travelling with him, where he climbs out
      if (st === 'burrow' || st === 'dig' || h.riseT > 0) {
        const k = st === 'dig' ? clamp(1.3 - h.stateTimer / 0.7, 0.3, 1) : st === 'burrow' ? 1 : clamp(h.riseT / 0.3, 0, 1);
        items.push({ y: h.y + h.radius * 0.68 + 1, draw: () => drawMound(ctx, h.x, h.y + h.radius * 0.7, h.radius, u, t, k) });
      }
      if (st === 'in_ball') items.push({ y: h.y + h.radius * 0.68, draw: () => drawBall(ctx, h, u, outfit) });
      else if (st === 'burrow') continue;
      else if (st !== 'home' && st !== 'hiding' && st !== 'in_tube' && st !== 'in_wheel' && st !== 'riding' && st !== 'carried') {
        // (the one in disguise is exactly as big as the toys around it)
        items.push({ y: h.y + h.radius * 0.68 + (st === 'fly' || st === 'liana' ? 400 : 0), draw: () => h.draw(ctx, outfit, st === 'disguise' && this.toys ? this.toys.r / h.radius : 1) });
      }
    }
    items.sort(drawOrder);
    // "Catch me!" auras first, so none of them lies over a neighbour's fur
    for (const h of this.hamsters) {
      const st = h.state;
      if (!this.w4 && h !== grabbed && st !== 'hiding' && st !== 'in_tube' && st !== 'riding' && st !== 'carried' && h.catchable) h.drawGlow(ctx);
    }
    // coins lie on the floor: a hamster walking over one covers it, never the other way round
    for (const c of this.coins) this.w4 ? this.w4.seed(ctx, c, t) : drawCoin(ctx, c, u);
    for (const it of items) it.draw();
    items.length = 0;
    if (this.magpie && this.magpie.state === 'warn' && this.magpie.target) {
      const mt = this.magpie.target;
      drawMagpieTarget(ctx, mt.x, mt.y, this.magpie.targetKind === 'hamster' ? mt.radius : 22 * u, this.magpie.warn, u, t);
    }

    for (const b of this.bonuses) drawBonus(ctx, b, u);
    if (this.ufo) drawUfo(ctx, this.ufo, u, t);
    if (this.magpie) {
      drawMagpiePerch(ctx, this.magpie, u);
      if (this.magpie.carried) this.magpie.carried.draw(ctx, outfit);
      drawMagpie(ctx, this.magpie, u, t);
    }
    if (this.costume2) drawPerkAir(ctx, this);
    this.fx.draw(ctx, FONT);

    // The attic at night: everything is dark but the flashlight, the moonlight and a glow at home
    if (this.light) {
      const L = this.light, hm = this.home;
      const holes = [{ x: L.x, y: L.y, rx: L.R, ry: L.R, k: 1 }, { x: hm.x + hm.w / 2, y: hm.y + hm.h * 0.5, rx: hm.w * 0.82, ry: hm.h * 0.95, k: 0.62 }];
      for (const m of this.moons) holes.push({ x: m.x, y: m.y, rx: m.rx * 1.08, ry: m.ry * 1.08, k: 0.86 });
      // whoever is out in the dark can just about be made out (a fair chance to find him)
      for (const h of this.hamsters) {
        // (one even veil over the whole body, ears to feet: dim, but never half see-through)
        // Classic's grey-brown back is the darkest coat. Asleep, the hamster is caught
        // mid-turn in side view, and that back then sits only just above the floor ring
        // (the gate wants body/halo ≥ 1.55). A little more of the dark comes off that coat only.
        if (h !== grabbed && h.state !== 'home' && h.isVisible()) {
          const veil = h.variant && h.variant.id === 'classic' ? 0.86 : 0.44;
          if (this.w3) { this.w3.hamsterHole(holes, h, veil); continue; }
          holes.push({ x: h.x, y: h.y - h.lift, rx: h.radius * 1.5, ry: h.radius * 1.32, k: veil, flat: 0.8 });
        }
      }
      // the hiding places keep a warm glimmer of their own, like the home
      const hides = this.structures.filter(s => s.type === 'house');
      for (const s of hides) holes.push({ x: s.px, y: s.py - s.h * 0.36, rx: s.w * 0.74, ry: s.h * 0.62, k: 0.6, flat: 0.62 });
      if (this.w3) this.w3.lightHoles(holes);
      drawDarkness(ctx, W, H, HUD_H - 8, 0.87 * this.darkK * (this.w3 ? this.w3.darkMul : 1), holes);
      for (const s of hides) drawWarmGlow(ctx, s.px, s.py - s.h * 0.36, s.w * 0.8, s.h * 0.66, this.darkK);
      drawFlashlight(ctx, L.x, L.y, L.R);
      for (const m of this.moons) drawMoonBeam(ctx, m, u, t, this.floorY - 60 * u);
    }
    if (owl) { drawOwlPerch(ctx, owl, u); drawOwl(ctx, owl, u, t); }
    if (this.w3) this.w3.drawOver(ctx, t);

    // Power-up tint + badge
    if (this.activePowerUp) {
      drawPowerUpGlow(ctx, this.activePowerUp.type, W, H);
      drawPowerUpBadge(ctx, this.activePowerUp.type, this.activePowerUp.timeLeft / POWERUP_TIME, 12 * u, H - 62 * u, u);
    }

    // Tutorial arrow (level 1, first 10s)
    if (lv.tutorial && this.levelTime < 10 && !grabbed) {
      const h = this.hamsters[0];
      if (h && h.state !== 'home') {
        drawTutorialArrow(ctx, h.x, h.y - h.radius * 1.5, this.home.x + this.home.w / 2, this.home.y + this.home.h * 0.6, u, this._homeLabel(ctx));
      }
    }

    // The hamster being carried is always on top
    if (grabbed) grabbed.draw(ctx, outfit);

    // End upside-down world flip before right-side-up UI overlays (hints, cards, bubbles, texts)
    if (up) {
      ctx.translate(-sh.x, -sh.y);
      ctx.restore();
      ctx.translate(sh.x, sh.y);
      // "Domov" stays readable: same screen rect as the flipped pill, letters upright
      const box = this._homeLabel(ctx);
      ctx.save();
      ctx.translate(0, HUD_H + H - 2 * box.y - box.h);
      drawHomeLabel(ctx, this.home, lv.homeType, u);
      ctx.restore();
    }

    // Speech bubbles: two at once never cover each other — the newer one climbs above the older.
    // The title banner and the hint card are drawn above them; a bubble that would end up under
    // either stays hidden meanwhile (its time keeps running, so a late remark never pops up).
    const walls = [this.bannerBox, this.hintBox].filter(Boolean).map(r => ({ bx: r.x, by: r.y, bw: r.w, bh: r.h }));
    const placed = [];
    // worlds 11+: every bubble keeps clear of all the hamsters, the home and the world's own things (see placeBubble)
    const w3 = up ? null : this.w3 || this.w4;
    const homeRects = w3 && this._homeRects(ctx);
    const boards = w3 && [this.bannerBox, this.hintBox, this.cardBox].filter(Boolean);
    for (const b of this.bubbles) {
      const h = b.h;
      let x = b.x, y = b.y;
      b.wait = false;
      if (h) {
        if (h.state === 'hiding' && h.peekTimer <= 0 || h.state === 'in_tube' || h.state === 'burrow') continue;
        const home = h.state === 'home';
        const top = h.state === 'hiding' ? h.inHouse.py - h.inHouse.h * 0.9 : home ? (w3 ? homeRects[0].y : this.home.y - 2 * u) : h.topY;
        x = h.x; y = top - 4 * u;
      }
      if (up) y = Math.max(HUD_H + 54 * u, HUD_H + H - y - 16 * u);
      const box = bubbleBox(ctx, x, y, b.text, u, W, HUD_H), gap = 6 * u;
      if (w3) {
        const spot = w3.placeBubble(b, box, x, y, homeRects,
          [...boards, ...placed.flatMap(p => [{ x: p.bx, y: p.by, w: p.bw, h: p.bh }, p.at.tail].filter(Boolean))], HUD_H, H);
        // no clean spot: it stays hidden (its time keeps running, so a stale remark never pops up later)
        if (!spot) continue;
        b.lift = 0;
        placed.push({ b, x: spot.ax, y: spot.ay, ...box, bx: spot.x, by: spot.y, at: spot });
        continue;
      }
      let lift = 0, free = false;
      for (let n = 0; n <= placed.length && !free; n++) {
        const hit = placed.find(p => box.bx < p.bx + p.bw + gap && p.bx < box.bx + box.bw + gap && box.by - lift < p.by + p.bh + gap && p.by < box.by - lift + box.bh + gap);
        if (hit) lift = box.by + box.bh + gap - hit.by; else free = true;
      }
      // no room left under the HUD: it waits (unseen, its time not running) until the other one is gone
      b.wait = !free || box.by - lift < HUD_H + 4;
      if (b.wait) continue;
      if (walls.some(r => box.bx < r.bx + r.bw && r.bx < box.bx + box.bw && box.by - lift < r.by + r.bh && r.by < box.by - lift + box.bh)) continue;
      b.lift = b.lift === undefined ? lift : b.lift + (lift - b.lift) * 0.3;
      box.by -= lift;
      placed.push({ b, x, y, ...box });
    }
    // the highest first: its long tail runs behind the bubbles below
    for (const p of placed.sort((p, q) => q.b.lift - p.b.lift)) {
      const b = p.b;
      drawBubble(ctx, p.x, p.y, b.text, u, Math.min(1, b.age * 6, (b.dur - b.age) * 4), W, HUD_H, b.lift, p.at);
    }
    // (where the bubbles stand this frame, for the test hook)
    this.bubbleBoxes = placed.map(p => ({ text: p.b.text, x: p.bx, y: p.by, w: p.bw, h: p.bh, h0: p.b.h ? p.b.h.id : null, tail: p.at ? p.at.tail : null }));
    // Hint: on the wall after the banner; it makes room for the hamster's card
    if (lv.hint && !this.intro && !this.card) {
      const t0 = lv.title || this.banner ? 2.7 : 0;
      const alpha = clamp(Math.min((this.levelTime - t0) * 3, t0 + 7.5 - this.levelTime), 0, 1);
      this.hintBox = this.w4 ? this.w4.notice(ctx, lv.hint, alpha) : drawHint(ctx, lv.hint, u, alpha, this._bannerRegion(up));
    } else this.hintBox = null;

    if (this.card) {
      const c = this.card;
      // low wall in the attic/winter garden: the card moves over so it never hides the owl/magpie
      const bird = owl || this.magpie;
      let cx = 10 * u;
      if (bird && bird.py - bird.r * 1.5 < HUD_H + 100 * u && W - (bird.px + bird.r * 2.35) >= 264 * u) cx = bird.px + bird.r * 2.35;
      drawCard(ctx, c.h, cx, HUD_H + 10 * u, u, Math.min(1, c.t * 3, Math.max(0, (c.dur - c.t) * 3) + (grabbed === c.h ? 1 : 0)), Math.max(W, 2 * cx + 250 * u));
      this.cardBox = { x: cx, y: HUD_H + 10 * u, w: Math.min(Math.max(W, 2 * cx + 250 * u) - 2 * cx, 250 * u), h: 96 * u };
    } else this.cardBox = null;
    if (this._toast) this._placeToast(ctx);
    if (this.sf) this.sf.draw(ctx, t);   // (a tapped riddle thing jumps out over the hint card too)

    if (up) {
      for (const ft of this.fx.texts) ft._oy = ft.y, ft.y = HUD_H + H - ft.y;
      this.fx.drawTexts(ctx, FONT, W);
      for (const ft of this.fx.texts) ft.y = ft._oy;
    } else {
      const placeText = w3 && this.fx.texts.some(t => t.placement) && ((text, box) => {
        if (text.placement === 'toast') {
          // the album toast stays clear of the hamsters all the time (see _placeToast)
          const at = text.full && this._toastSpot(text.full, text.at, false, homeRects, this._toastAvoid());
          if (!at) return null;
          text.at = at;
          return { x: at.cx - box.w / 2, y: at.cy - box.h / 2 };
        }
        const avoid = [this.bannerBox, this.hintBox, this.cardBox, ...w3.keepOut(),
          ...this.bubbleBoxes.flatMap(b => [b, b.tail])].filter(Boolean);
        const spot = bubbleRect(box.x, box.y, box.w, box.h, this.hamsters, homeRects, {
          u, W, minY: HUD_H, maxY: H,
          avoid, withTail: false, prev: text.offset,
        });
        text.offset = spot && { dx: spot.x - box.x, dy: spot.y - box.y };
        return spot;
      });
      this.fx.drawTexts(ctx, FONT, W, placeText);
    }
    ctx.translate(-sh.x, -sh.y);

    // The last ten seconds: the edges of the room throb red with every tick
    if (this.timeLimit && !this.won && !this.failed && this.timeLeft <= 10) {
      const left = this.timeLeft, beat = 1 - (left - Math.floor(left));   // 0 → 1 within each second
      const a = (0.16 + 0.22 * Math.max(0, 1 - beat * 2.2)) * Math.min(1, (10.4 - left) * 2);
      const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.hypot(W, H) * 0.56);
      vg.addColorStop(0, 'rgba(224,48,78,0)'); vg.addColorStop(1, `rgba(224,48,78,${a.toFixed(3)})`);
      ctx.fillStyle = vg; ctx.fillRect(0, HUD_H, W, H - HUD_H);
    }

    const hb = homeBounds(this.home);
    drawCombo(ctx, this.combo, this.comboT / COMBO_TIME, W - 10 * u, up ? HUD_H + 14 * u : hb.y + hb.h + 54 * u, u, t - (this.comboPop || -9));
    this.bannerBox = !this.banner ? null : this.w4
      ? this.w4.notice(ctx, this.banner, clamp(Math.min(this.bannerT * 6, (2.6 - this.bannerT) * 4), 0, 1), true)
      : drawBanner(ctx, this.banner, u, this.bannerT / 2.6, this._bannerRegion(up));

    ctx.restore();
  }

  // The banner lives on the wall strip, clear of the floor (hamsters) and the home
  _bannerRegion(up = false) {
    if (this.w4) return this.w4.bannerRegion();
    const u = this.u, top = HUD_H + 8 * u, bottom = this.floorY - this.hamR * 1.35;
    const x0 = 8 * u;
    let x1 = this.W - 8 * u, maxH = Math.min(Math.max(44 * u, bottom - top), 84 * u);
    const hb = homeBounds(this.home), overHome = hb.y - 6 * u - top;
    if (overHome >= 60 * u) maxH = Math.min(maxH, overHome);   // fits above the home
    else if (hb.x - 10 * u - x0 > this.W * 0.55) x1 = hb.x - 10 * u;   // low wall: beside it
    // (a tall home on a narrow screen: the banner passes over its top for a moment)
    const cy = up ? this.H - (top + maxH / 2 - HUD_H) : top + maxH / 2;
    return { cx: (x0 + x1) / 2, cy, maxW: x1 - x0, maxH };
  }

  // ---- Public state for test hook ----
  getState() {
    const extra = [];
    if (this.cat) extra.push({ type: 'cat', ...this.cat.bbox });
    if (this.toys) extra.push({ type: 'toys', ...this.toys.bbox });
    return {
      levelNum: this.levelNum,
      room: this.level.room.id,
      hamsters: this.hamsters.map(h => ({ id: h.id, x: h.x, y: h.y, state: h.state, name: h.name, type: h.type })),
      home: { ...this.home },
      hamstersHome: this.hamstersHome,
      totalHamsters: this.hamsters.length,
      levelTime: this.levelTime,
      timeLimit: this.timeLimit ? this.timeLimit + this.extraTime : null,
      s3: this.level.s3, s2: this.level.s2, starsNow: this.starsFor(this.levelTime),
      coins: this.progress.coins,
      floorY: this.floorY,
      combo: this.combo,
      banner: this.bannerBox || null,
      hint: this.hintBox || null,
      won: this.won, failed: this.failed,
      structures: [...this.structures.map(s => ({ type: s.type, ...s.bbox })), ...extra],
      ...(this.w3 ? { w3: this.w3.state() } : {}),
      ...(this.sf ? { finder: this.sf.state() } : {}),
      ...(this.w4 ? { w4: this.w4.state() } : {}),
    };
  }
}
