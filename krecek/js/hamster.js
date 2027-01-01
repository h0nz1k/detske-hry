import { contactShadow, softStamp, warmSoftStamps } from './material.js';
// Hamster entity: personalities, AI states, drawing in the scene
import { drawHamster, drawHamsterFront, VARIANTS } from './hamsterart.js';
export { VARIANTS, drawHamster, drawHamsterFront, mountMascot, mountTitleScene, warmJobs, spriteCount, frameBudget, takeUrgent, pumpSprites } from './hamsterart.js';
export { HAMSTER_NAMES } from './texts.js';

import { perkUpdate } from './costumes2.js';
export const HAM_BASE = 37; // hamster radius at scale 1 (speeds and ranges are tuned to it)
const BASE_SPEED = 68; // px/s at scale 1
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const FREE = new Set(['wander', 'run', 'sniff']);
// standing on the floor without walking
const STILL = new Set(['sleep', 'eat', 'pant', 'sneeze', 'dizzy', 'disguise', 'conjure', 'dig']);

// What a hamster does when it stops for a moment (state 'sniff'). Each act
// is a short animation: [seconds, view]. 'sniff' and 'freeze' last as long
// as the stop itself.
const ACTS = {
  sniff:   [0, 'side'],     // head up, nose twitching, whiskers quivering
  freeze:  [0, 'side'],     // stop-and-freeze, one paw in the air
  stand:   [2.3, 'front'],  // periscope: up on the hind legs, look left and right
  nibble:  [1.9, 'front'],  // a seed from the cheek pouch, held in both paws
  wash:    [1.9, 'front'],  // washing the face with both paws
  scratch: [1.3, 'side'],   // hind foot behind the ear
  yawn:    [1.3, 'side'],   // big yawn and a stretch
};
// Personalities: how often each act comes up  [sniff, freeze, stand, nibble, wash, scratch, yawn]
const ACT_NAMES = ['sniff', 'freeze', 'stand', 'nibble', 'wash', 'scratch', 'yawn'];
const ACT_BIAS = {
  obyc:     [3, 1, 2, 2, 2, 1, 1],
  spac:     [2, 0, 1, 1, 2, 1, 5],
  jedlik:   [2, 0, 1, 7, 1, 1, 1],
  sprinter: [3, 4, 1, 1, 1, 1, 0],
  zvedavec: [5, 1, 7, 1, 1, 0, 0],
  utekar:   [3, 3, 3, 1, 1, 1, 0],
  prevlek:  [3, 2, 2, 1, 2, 1, 1],
  kral:     [2, 0, 3, 2, 3, 1, 1],
  kouzelnik: [2, 1, 4, 1, 2, 0, 1],
  kopac:    [4, 1, 2, 2, 1, 3, 0],
  maminka:  [3, 1, 4, 2, 3, 1, 1],
  dvojce:   [3, 2, 3, 2, 2, 1, 1],
  zlaty:    [2, 2, 3, 2, 2, 1, 0],
};
// Personalities of the newer worlds (worlds3.js): fn(hamster, dt) → true when it took over this frame
export const PERSONALITIES = {};
const SAWDUST = 'rgba(226,190,128,0.6)';
const RISE_T = 0.3;
const ACT_SAY = { stand: 'actStand', nibble: 'actNibble', wash: 'actWash', yawn: 'actYawn' };

export class Hamster {
  // g: the Game (area, structures, fx, say(), sfx(), pointer, foods, cat, vacuum…)
  constructor(g, id, x, y, { type = 'obyc', variant, name, radius = HAM_BASE, speedMult = 1, giant = false }) {
    this.g = g;
    this.id = id;
    this.type = type;
    this.giant = !!giant;
    this.x = x; this.y = y;
    this.vx = 0; this.vy = 0;
    this.variant = variant || VARIANTS[id % VARIANTS.length];
    this.name = name;
    this.facingRight = Math.random() < 0.5;
    this.state = 'wander';
    this.stateTimer = 1 + Math.random() * 2;
    this.targetX = x; this.targetY = y;
    this.nextTarget = null;
    this.radius = this.giant ? radius * 1.85 : radius;
    this.speed = BASE_SPEED * speedMult * g.u * (type === 'kral' ? 0.8 : type === 'zlaty' ? 1.12 : this.giant ? 0.78 : 1);
    this.t = Math.random() * 10;
    this.bouncePhase = Math.random() * Math.PI * 2;
    this.footPhase = Math.random() * Math.PI * 2;
    this.lift = 0;          // raised on a bridge / in the air
    this.rot = 0;           // tumbling
    this.sq = 0; this.sqv = 0;   // squash & stretch spring
    this.swing = 0; this.swingV = 0; this.px = x;
    this.inHouse = null; this.inWheel = null; this.tunnelData = null;
    this.peekTimer = 0;
    this.homeSlot = null; this.cheer = 0;
    this.escapedCooldown = 0;
    this.cheeks = 0;        // 0..1 stuffed with seeds
    this.asleep = 0;        // seconds of sleep left while carried
    this.foamT = 0;
    this.sleepCd = 4 + Math.random() * 4;
    this.sprintCd = 1.5 + Math.random() * 2;
    this.dodgeCd = 0; this.sneezeCd = 0; this.hopCd = 4 + Math.random() * 5; this.rideCd = 2 + Math.random() * 4;
    this.curiousCd = 0; this.fxCd = 0; this.sayCd = 0; this.freeTime = 0;
    this.flyT = 0;          // superhero hop
    this.fly = null;        // { x0,y0,x1,y1,t,T,H,next,spin }
    this.food = null;
    this.ball = null;       // { vx, vy, ang, hits }
    this.magicCd = 4 + Math.random() * 3;   // the magician: seconds to the next vanishing trick
    this.digCd = 4 + Math.random() * 3;     // the digger: seconds to the next tunnel
    this.burrow = null;     // { x0,y0,x1,y1,t,T } travelling underground
    this.riseT = 0;         // climbing out of the hole
    this.frozen = false;
    this.act = 'sniff'; this.actT = 1; this.yawnT = 0;   // what it is doing while stopped, and for how long
    this.twin = null;       // paired hamster for 'dvojce'
    this.goldCoinCd = 7 + Math.random() * 4;
    this.spaceHopCd = 2.5 + Math.random() * 3.5;
    this.stompCd = 0.8;
    this.printDist = 0; this.printSide = 1;
    this.beamLift = 0;      // lifted gently by the UFO tractor beam
    this.trail = [];
    this.babies = type === 'maminka' ? [
      { x: x - radius * 0.9, y: y + radius * 0.15, facingRight: this.facingRight },
      { x: x - radius * 1.55, y: y + radius * 0.25, facingRight: this.facingRight },
    ] : null;
    this._pick(false);
  }

  get area() { return this.g.area; }
  get free() { return FREE.has(this.state); }
  get masked() { return this.type === 'prevlek'; }

  _fit(x, y) {
    const a = this.area;
    x = clamp(x, a.minX, a.maxX);
    y = clamp(y, a.minY, a.maxY);
    if (this.g.w4) return this.g.w4.fit(x, y, this.radius);
    if (a.block && x > a.block.x0 && y < a.block.y1) {
      // out of the home corner by the shorter way
      if (a.block.y1 - y < x - a.block.x0) y = a.block.y1; else x = a.block.x0;
    }
    const c = this.g.cat;
    if (c) {   // never walk through the cat
      const dx = x - c.x, dy = y - c.y, d = Math.hypot(dx, dy * 1.4), R = c.r + this.radius * 0.8;
      if (d < R) { const k = R / (d || 1); x = c.x + dx * k; y = c.y + dy * k; x = clamp(x, a.minX, a.maxX); y = clamp(y, a.minY, a.maxY); }
    }
    return { x, y };
  }

  _clamp() {
    const p = this._fit(this.x, this.y);
    this.x = p.x; this.y = p.y;
  }

  _pick(fast) {
    const a = this.area, structures = this.g.structures || [];
    this.nextTarget = null;
    // Now and then head for one of the toys: over the bridge, into the
    // house, the wheel or a tube mouth
    const fond = this.giant ? 0 : this.type === 'utekar' ? 0.45 : 0.3;
    if (structures.length && Math.random() < fond) {
      const st = structures[Math.floor(Math.random() * structures.length)];
      const r = this.radius;
      let p = null;
      if (st.type === 'bridge') {
        const y = st.py - 2;
        const ends = [{ x: st.px - r, y }, { x: st.px + st.pw + r, y }];
        if (Math.abs(this.x - ends[0].x) > Math.abs(this.x - ends[1].x)) ends.reverse();
        p = this._fit(ends[0].x, ends[0].y);
        this.nextTarget = this._fit(ends[1].x, ends[1].y);
      } else if (st.type === 'house') {
        p = this._fit(st.doorX, st.py + r * 0.3);
        // (newer worlds: no queue at the door, two hamsters squeezed there read as one blob)
        if ((this.g.level.num || this.g.levelNum) > 30 && (this.g.hamsters || []).some(o => o !== this && o.free && Math.hypot(o.targetX - p.x, o.targetY - p.y) < r * 1.6)) p = null;
      } else if (st.type === 'wheel' && !st.occupied) {
        p = this._fit(st.px, st.py + r * 0.2);
      } else if (st.type === 'belt') {
        // hop on where the belt starts
        p = this._fit(st.dir > 0 ? st.x0 + r : st.x1 - r, st.y - r * 0.68);
      } else if (st.type === 'tube') {
        const d = Math.random() < 0.5 ? -1 : 1, out = r * 0.6;
        p = this._fit((d < 0 ? st.px1 : st.px2) + d * Math.cos(st.angle) * out,
                      (d < 0 ? st.py1 : st.py2) + d * Math.sin(st.angle) * out);
      }
      if (p) { this.targetX = p.x; this.targetY = p.y; return; }
    }
    let tx, ty;
    if (fast) {
      tx = a.minX + Math.random() * (a.maxX - a.minX);
      ty = a.minY + Math.random() * (a.maxY - a.minY);
    } else {
      const range = 150 * this.g.u;
      tx = this.x + (Math.random() - 0.5) * range * 2;
      ty = this.y + (Math.random() - 0.5) * range * 2;
    }
    const p = this._fit(tx, ty);
    this.targetX = p.x; this.targetY = p.y;
  }

  _go(state, timer) { this.state = state; this.stateTimer = timer; }

  // Stop for a moment and do something hamstery; the personality picks what.
  // Still a free hamster: anything (a hand, the vacuum, a flight) interrupts it.
  _idle(timer, act = null) {
    if (!act) {
      const w = ACT_BIAS[this.type] || ACT_BIAS.obyc;
      let k = Math.random() * w.reduce((a, b) => a + b, 0), i = 0;
      while (i < w.length - 1 && (k -= w[i]) > 0) i++;
      act = ACT_NAMES[i];
      if (act === this.act && Math.random() < 0.6) act = 'sniff';         // not the same trick twice in a row
      if (this.g.level.slippery && act !== 'freeze') act = 'sniff';       // no standing up on a wet floor
    }
    this.act = act;
    this.actT = Math.max(timer, ACTS[act][0]);
    this._go('sniff', this.actT);
    if (ACT_SAY[act] && Math.random() < 0.22) this.g.say(this, ACT_SAY[act]);
    if (act === 'stand' || act === 'yawn') this.sqv = 2.5;
  }

  _wander(t = 1 + Math.random() * 2) {
    this.state = 'wander'; this.stateTimer = t; this.rot = 0;
    this._pick(false);
  }

  // Jump through the air to (x1,y1); lands in state `next`
  launch(x1, y1, { T = 0.6, H = 60, next = 'wander', spin = 0, nextT = 1.5 } = {}) {
    const p = this._fit(x1, y1);
    const sp = this.g.level.space ? 1.38 : 1;
    this.inHouse = this.inWheel = this.tunnelData = null; this.ball = null;
    this.fly = { x0: this.x, y0: this.y, x1: p.x, y1: p.y, t: 0, T: T * sp, H: H * this.g.u * (this.g.level.space ? 1.32 : 1), next, spin, nextT };
    this.state = 'fly';
    if (Math.abs(p.x - this.x) > 2) this.facingRight = p.x > this.x;
  }

  _updateBabies(dt) {
    if (!this.babies) return;
    const r = this.radius;
    if (this.state === 'home') {
      const side = this.facingRight ? -1 : 1;
      this.babies[0].x = this.x + side * r * 0.34; this.babies[0].y = this.y + r * 0.14; this.babies[0].facingRight = this.facingRight;
      this.babies[1].x = this.x - side * r * 0.34; this.babies[1].y = this.y + r * 0.16; this.babies[1].facingRight = this.facingRight;
      return;
    }
    if (this.state === 'grabbed' || this.state === 'carried') {
      const k = Math.min(1, dt * 16);
      for (let i = 0; i < this.babies.length; i++) {
        const b = this.babies[i], tx = this.x + (i === 0 ? -r * 0.48 : r * 0.48), ty = this.y + r * 0.68;
        b.x += (tx - b.x) * k; b.y += (ty - b.y) * k; b.facingRight = i === 1;
      }
      return;
    }
    // record trail points as mum moves
    const last = this.trail[0];
    if (!last || Math.hypot(this.x - last.x, this.y - last.y) > 4) {
      this.trail.unshift({ x: this.x, y: this.y, facingRight: this.facingRight });
      if (this.trail.length > 40) this.trail.pop();
    }
    const k = Math.min(1, dt * 10);
    for (let i = 0; i < this.babies.length; i++) {
      const b = this.babies[i];
      const want = (i + 1) * r * 0.92;
      let acc = 0, tx = this.x - (this.facingRight ? 1 : -1) * want, ty = this.y + (i + 1) * 3;
      for (let j = 1; j < this.trail.length; j++) {
        acc += Math.hypot(this.trail[j].x - this.trail[j - 1].x, this.trail[j].y - this.trail[j - 1].y);
        if (acc >= want) { tx = this.trail[j].x; ty = this.trail[j].y; break; }
      }
      const dx = tx - b.x, dy = ty - b.y;
      b.x += dx * k; b.y += dy * k;
      if (Math.abs(dx) > 1.2) b.facingRight = dx > 0;
      else b.facingRight = this.facingRight;
    }
  }

  update(dt) {
    const g = this.g, u = g.u;
    this.t += dt;
    if (this.escapedCooldown > 0) this.escapedCooldown -= dt;
    if (this.foamT > 0) this.foamT -= dt;
    if (this.riseT > 0) this.riseT -= dt;
    this.sayCd -= dt; this.fxCd -= dt; this.dodgeCd -= dt; this.sneezeCd -= dt; this.curiousCd -= dt; this.rideCd -= dt;
    // squash & stretch spring (in steps of at most 1/60 s: one long frame on a slow phone would make it blow up)
    for (let left = dt; left > 1e-6; left -= 1 / 60) {
      const s = Math.min(left, 1 / 60);
      this.sqv += (-220 * this.sq - 14 * this.sqv) * s; this.sq += this.sqv * s;
    }
    if (g.costume2) perkUpdate(this, dt);   // block and stage costumes (costumes2.js)

    if (this.state === 'home') {
      this.bouncePhase += dt * 3;
      if (this.cheer > 0) this.cheer -= dt;
      if (this.cheeks > 0) this.cheeks = Math.max(0, this.cheeks - dt * 0.8);
      this._updateBabies(dt);
      return;
    }
    if (this.state === 'carried') {
      this.bouncePhase += dt * 10;
      this.footPhase += dt * 16;
      this._updateBabies(dt);
      return;
    }
    if (this.state === 'grabbed') {
      this.bouncePhase += dt * 10;
      this.footPhase += dt * (this.asleep > 0 ? 2 : 16);
      // dangling: the body swings behind the hand
      const vx = (this.x - this.px) / Math.max(dt, 0.001); this.px = this.x;
      this.swingV += ((clamp(-vx * 0.0014, -0.7, 0.7) - this.swing) * 90 - this.swingV * 9) * dt;
      this.swing += this.swingV * dt;
      if (this.asleep > 0) {
        this.asleep -= dt;
        if (this.fxCd <= 0) { this.fxCd = 0.7; g.fx.zzz(this.x + this.radius * 0.6, this.y - this.radius, u); }
        if (this.asleep <= 0) { g.say(this, 'wake', true); this.sqv = 5; }
      }
      this._updateBabies(dt);
      return;
    }
    if (this.state === 'fly') { this._updateFly(dt); this._updateBabies(dt); return; }

    // Power-ups
    let speedMult = 1.0;
    const pu = g.activePowerUp;
    if (pu) {
      if (pu.type === 'slowmo') speedMult = 0.3;
      if (pu.type === 'freeze') speedMult = 0;
      if (this.free && pu.type === 'bait' && pu.target) {
        const p = this._fit(pu.target.x, pu.target.y);
        this.targetX = p.x; this.targetY = p.y; this.nextTarget = null;
        this.state = 'wander';
      }
      if (this.free && pu.type === 'magnet' && pu.nearestId === this.id) {
        const p = this._fit(pu.cursorX, pu.cursorY);
        this.targetX = p.x; this.targetY = p.y; this.nextTarget = null;
        this.state = 'wander';
      }
    }
    if (speedMult === 0) return;
    dt *= speedMult;

    if (this.state === 'in_ball') { this._updateBall(dt); return; }
    if (this.state === 'riding') { this._updateRide(dt); return; }

    const fast = this.state === 'run' || this.state === 'in_wheel';
    const moving = this.state === 'wander' || fast || this.state === 'in_tube';
    this.bouncePhase += dt * (fast ? 16 : 10) * (moving || this.state === 'sniff' ? 1 : 0.5);
    this.footPhase += dt * (fast ? 20 : 11);
    this.stateTimer -= dt;

    if (this.state === 'liana') return;
    if (this.state === 'in_tube') { this._updateTube(dt); return; }
    if (this.state === 'burrow') { this._updateBurrow(dt); return; }

    if (this.state === 'hiding') {
      if (this.peekTimer > 0) this.peekTimer -= dt;
      if (this.stateTimer <= 0) {
        const s = this.inHouse;
        this.inHouse = null; this.peekTimer = 0;
        if (s) {
          this.x = s.doorX; this.y = s.py + this.radius * 0.5; this._clamp();
          if ((g.level.num || g.levelNum) > 30) {
            // somebody stands on the doorstep: wait a moment, or climb out beside him
            const y0 = this.y, gap = (x) => Math.min(...g.hamsters.filter(o => o !== this && o.state !== 'home' && o.isVisible()).map(o => Math.hypot(o.x - x, (o.y - y0) * 1.5)), 9999);
            if (gap(this.x) < this.radius * 2.2) {
              if ((this.doorWait = (this.doorWait || 0) + 1) <= 4) { this.inHouse = s; this.x = s.doorX; this.y = s.doorY; this.stateTimer = 0.5; return; }
              let best = this.x, bd = gap(this.x);
              for (const k of [-1.3, 1.3, -2.4, 2.4]) { const p = this._fit(s.doorX + k * this.radius, y0); const d = gap(p.x); if (d > bd) { bd = d; best = p.x; } }
              this.x = best;
            }
            this.doorWait = 0;
          }
          if (s.skin === 'foam') { this.foamT = 9; g.fx.bubbles(this.x, this.y - this.radius, 6, u); if (Math.random() < 0.5) g.say(this, 'foam'); }
        }
        this.escapedCooldown = 3;
        this._wander();
      }
      return;
    }

    if (this.state === 'in_wheel') { this._updateWheel(dt); return; }

    // On the floor: sliding, bridges
    if (STILL.has(this.state)) {
      this._steer(dt, 0, 0);
      this._updateStill(dt);
      return;
    }
    if (this.state === 'tumble') {
      this.rot += dt * 10.5 * (this.facingRight ? 1 : -1);
      this._steer(dt, (this.facingRight ? 1 : -1) * this.speed * 1.6, 0);
      if (this.stateTimer <= 0) { this.rot = 0; this._go('dizzy', 0.9); this.sqv = -6; g.fx.dust(this.x, this.y + this.radius * 0.6, 4, u); }
      return;
    }

    // The watching cat: everybody plays statue (on the stage: everybody strikes a dance pose on the big beat)
    const cat = g.cat;
    this.dance = g.statue > 0;
    this.frozen = !!(cat && cat.mode === 'watch' && cat.state === 'awake') || this.dance;
    if (this.frozen) {
      this._steer(dt, 0, 0);
      if (this.sayCd <= 0 && Math.random() < dt * 0.25) g.say(this, this.dance ? 'dance' : 'freeze');
      return;
    }
    this.freeTime += dt;

    if (this._interact(dt)) return;
    this._personality(dt);
    if (!this.free) return;

    // Bridge: walking over the planks lifts the hamster along the arch
    let lift = 0;
    for (const s of g.structures) {
      if (s.type !== 'bridge') continue;
      const t = (this.x - s.px) / s.pw;
      if (t > 0 && t < 1 && Math.abs(this.y - (s.py - 2)) < this.radius * 0.75) {
        lift = Math.sin(Math.PI * t) * s.arch + this.radius * 0.42;
      }
    }
    // Superhero / space low-gravity: a short floating hop
    if (this.flyT > 0) {
      this.flyT -= dt;
      const dur = g.level.space ? 1.1 : 0.8;
      lift += Math.sin(Math.PI * clamp(1 - this.flyT / dur, 0, 1)) * (g.level.space ? 34 : 42) * u;
      if (this.flyT <= 0) { this.sqv = -4; g.fx.dust(this.x, this.y + this.radius * 0.6, 3, u); }
    }
    // UFO tractor beam gentle float
    if (this.beamLift > 0) {
      lift += this.beamLift;
      this.beamLift = Math.max(0, this.beamLift - dt * 45 * u);
    }
    this.lift += (lift - this.lift) * Math.min(1, dt * (g.level.space ? 7 : 14));

    if (this.state === 'wander' || this.state === 'run') {
      const k = this.state === 'run' ? (this.type === 'sprinter' ? 3.0 : 2.1) : 1.0;
      this._updateMove(dt, k * (1 - 0.45 * this.cheeks) * (this.flyT > 0 ? (g.level.space ? 1.25 : 2.2) : 1));
    } else if (this.state === 'sniff') {
      this._steer(dt, 0, 0);
      if (this.act === 'nibble' && this.fxCd <= 0 && this.stateTimer < this.actT - 0.4) {   // bits of shell fall
        this.fxCd = 0.28; g.fx.crumbs(this.x, this.y + this.radius * 0.05, 2, u);
      }
      if (this.stateTimer <= 0) {
        if (Math.random() < 0.25) { this._go('run', 2 + Math.random() * 1.5); this._pick(true); }
        else this._wander(1.5 + Math.random() * 2);
      }
    }
    this._updateBabies(dt);
  }

  // Velocity steering; on a slippery floor hamsters skate, in space they float gently
  _steer(dt, dvx, dvy) {
    const lv = this.g.level;
    const k = lv.slippery ? 1.7 : lv.space ? 3.4 : 16;
    const pace = this.g.w4 && (dvx || dvy) ? this.g.w4.pace(this) : 1;
    dvx *= pace; dvy *= pace;
    this.vx += (dvx - this.vx) * Math.min(1, dt * k);
    this.vy += (dvy - this.vy) * Math.min(1, dt * k);
    if (Math.abs(this.vx) + Math.abs(this.vy) < 0.5) return;
    const ox = this.x, oy = this.y;
    this.x += this.vx * dt; this.y += this.vy * dt;
    const bx = this.x, by = this.y;
    this._clamp();
    if (lv.slippery || lv.space) {   // bounce softly off the walls
      if (bx !== this.x) this.vx *= -0.55;
      if (by !== this.y) this.vy *= -0.55;
    }
    // Snow footprints in Zimní zahrada
    if (lv.snow && this.lift < 4 && this.g.footprints) {
      const moved = Math.hypot(this.x - ox, this.y - oy);
      this.printDist += moved;
      const step = 14 * this.g.u;
      if (this.printDist >= step) {
        this.printDist = 0;
        const a = Math.atan2(this.y - oy, this.x - ox);
        const side = this.printSide; this.printSide = -side;
        const perpX = -Math.sin(a) * 5.5 * this.g.u * side, perpY = Math.cos(a) * 3.5 * this.g.u * side;
        this.g.footprints.push({ x: this.x + perpX, y: this.y + this.radius * 0.62 + perpY, a, side, life: 7.5, max: 7.5, r: this.radius });
        if (this.g.footprints.length > 220) this.g.footprints.shift();
      }
    }
    // Giant hamster stomps
    if (this.giant) {
      this.stompCd -= dt;
      if (this.stompCd <= 0 && Math.hypot(this.vx, this.vy) > 25) {
        this.stompCd = 0.85;
        this.g.fx.dust(this.x, this.y + this.radius * 0.65, 5, this.g.u);
        this.g.fx.shake(1.6 * this.g.u, 0.12);
      }
    }
  }

  _updateMove(dt, speedMult) {
    const g = this.g;
    const dx = this.targetX - this.x, dy = this.targetY - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 8 || (g.level.slippery && dist < 22)) {
      if (this.nextTarget) {
        this.targetX = this.nextTarget.x; this.targetY = this.nextTarget.y;
        this.nextTarget = null;
        return;
      }
      this._steer(dt, 0, 0);
      if (this.state === 'run') {
        if (this.type === 'sprinter' && this.burst) this._endBurst();
        else this._idle(0.5 + Math.random(), Math.random() < 0.6 ? 'freeze' : null);
      } else if (this.stateTimer <= 0) {
        if (Math.random() < 0.4) this._idle(0.5 + Math.random() * 1.5);
        else { this._pick(false); this.stateTimer = 1.5 + Math.random() * 2; }
      }
      return;
    }
    if (this.state === 'run' && this.stateTimer <= 0) {
      if (this.type === 'sprinter' && this.burst) { this._endBurst(); return; }
      this._wander(); return;
    }
    const spd = this.speed * speedMult;
    let vx = (dx / dist) * spd, vy = (dy / dist) * spd;
    if (g.costume === 'cmelak') {   // bumblebee zigzag
      const z = Math.sin(this.t * 9) * spd * 0.55;
      vx += (-dy / dist) * z; vy += (dx / dist) * z;
    }
    this._steer(dt, vx, vy);
    if (Math.abs(dx) > 2) this.facingRight = dx >= 0;
    if (g.costume === 'vily' && this.fxCd <= 0) { this.fxCd = 0.16; g.fx.sparkle(this.x, this.y, 1, g.u * 0.7, '#E9C4FF'); }
    if (g.level.slippery && this.state === 'run' && this.fxCd <= 0) { this.fxCd = 0.25; g.fx.drops(this.x, this.y + this.radius * 0.6, 1, g.u); }
  }

  _endBurst() {
    this.burst = false;
    this._go('pant', 2.4); this.sprintCd = 1.2 + Math.random() * 1.6;
    this.g.say(this, 'pant');
  }

  // Sleeping, eating, panting… Returns nothing; switches back to wander when done.
  _updateStill(dt) {
    const g = this.g, u = g.u, r = this.radius;
    if (this.state === 'sleep') {
      if (this.yawnT > 0) { this.yawnT -= dt; if (this.yawnT <= 0) this.sqv = -3; return; }   // a big yawn first
      if (this.fxCd <= 0) { this.fxCd = 0.8; g.fx.zzz(this.x + r * 0.7, this.y - r * 0.9, u); }
      if (this.stateTimer <= 0) { this.sleepCd = 6 + Math.random() * 5; this.sqv = 5; this._wander(); }
    } else if (this.state === 'eat') {
      if (this.fxCd <= 0) { this.fxCd = 0.5; g.sfx('nibble'); g.fx.crumbs(this.x, this.y + r * 0.05, 3, u); }
      if (this.stateTimer <= 0) {
        const f = this.food; this.food = null;
        if (f && f.amount > 0) f.amount--;
        const big = this.type === 'jedlik';
        this.cheeks = Math.min(big ? 1 : 0.3, this.cheeks + (big ? 0.34 : 0.15));
        this.sqv = 4;
        if (big && this.cheeks >= 1) { g.say(this, 'full'); g.discover('m_tvare'); }
        this._wander();
      }
    } else if (this.state === 'pant') {
      if (this.fxCd <= 0) { this.fxCd = 0.35; g.fx.drops(this.x + (this.facingRight ? -1 : 1) * r * 0.2, this.y - r * 0.8, 1, u); }
      if (this.stateTimer <= 0) this._wander();
    } else if (this.state === 'sneeze') {
      if (!this.sneezed && this.stateTimer <= 1.1) {
        this.sneezed = true;
        g.say(this, 'sneeze', true); g.sfx('sneeze'); g.discover('m_kychnuti');
        const d = this.facingRight ? -1 : 1;
        g.fx.dust(this.x - d * r, this.y, 7, u, 'rgba(120,100,90,0.45)');
        this.launch(this.x + d * 70 * u, this.y, { T: 0.45, H: 46, next: 'dizzy', nextT: 1.2 });
      }
    } else if (this.state === 'dizzy') {
      if (this.stateTimer <= 0) this._wander();
    } else if (this.state === 'disguise') {
      this.freeTime = 0;
    } else if (this.state === 'conjure') {
      // glitter gathers… and he is gone
      if (this.fxCd <= 0) { this.fxCd = 0.08; g.fx.sparkle(this.x + (Math.random() - 0.5) * r * 1.8, this.y - Math.random() * r * 1.2, 1, u * 0.8, '#C9A6FF'); }
      if (this.stateTimer <= 0) this._vanish();
    } else if (this.state === 'dig') {
      if (this.fxCd <= 0) { this.fxCd = 0.1; g.fx.dust(this.x, this.y + r * 0.55, 2, u, SAWDUST); }
      if (this.stateTimer <= 0) {
        // he comes up a body's height clear of the bottom edge, so that all of him is to be seen
        const q = this._farSpot(r * 4), p = this._fit(q.x, Math.min(q.y, Math.max(this.area.minY, this.area.maxY - r)));
        const d = Math.hypot(p.x - this.x, p.y - this.y);
        this.burrow = { x0: this.x, y0: this.y, x1: p.x, y1: p.y, t: 0, T: clamp(d / (150 * u), 1.3, 2.2) };
        this.state = 'burrow'; this.vx = this.vy = 0;
      }
    }
  }

  // A free spot well away from here (for the magician and the digger)
  _farSpot(minD) {
    // (far from where it was, and not on top of anybody else)
    const g = this.g, room = this.radius * 2.6, others = g.hamsters.filter(o => o !== this && o.state !== 'home' && o.isVisible());
    let best = null, bs = -1;
    for (let i = 0; i < 16; i++) {
      const p = g._freeSpot(this.radius * 1.4), d = Math.hypot(p.x - this.x, p.y - this.y);
      const gap = Math.min(...others.map(o => Math.hypot(o.x - p.x, (o.y - p.y) * 1.25)), 9999);
      const sc = Math.min(d / minD, 1) + Math.min(gap / room, 1);
      if (sc > bs) { bs = sc; best = p; }
      if (sc >= 2) break;
    }
    return this._fit(best.x, best.y);
  }

  // The magician: a puff of glitter here, another one over there
  _vanish() {
    const g = this.g, u = g.u, r = this.radius;
    g.fx.sparkle(this.x, this.y - r * 0.2, 14, u, '#C9A6FF'); g.fx.ring(this.x, this.y, u, 'rgba(201,166,255,0.9)');
    const p = this._farSpot(r * 5);
    this.x = p.x; this.y = p.y; this.vx = this.vy = 0; this.lift = 0;
    g.fx.sparkle(this.x, this.y - r * 0.2, 12, u, '#FFE27A'); g.fx.ring(this.x, this.y, u, 'rgba(255,226,122,0.9)');
    g.sfx('magic');
    this.magicCd = 6.5 + Math.random() * 3; this.escapedCooldown = 1.5;
    this._idle(1.3, 'stand'); this.sqv = 8;     // takes a bow: a fair moment to catch him
    g.say(this, 'magic');
  }

  // The digger travels under the floor (the game draws the moving heap) and pops up
  _updateBurrow(dt) {
    const b = this.burrow, g = this.g, u = g.u;
    if (!b) { this._wander(); return; }
    b.t += dt;
    const k = clamp(b.t / b.T, 0, 1);
    this.x = b.x0 + (b.x1 - b.x0) * k; this.y = b.y0 + (b.y1 - b.y0) * k;
    if (this.fxCd <= 0) { this.fxCd = 0.14; g.fx.dust(this.x, this.y + this.radius * 0.55, 1, u, SAWDUST); }
    if (k < 1) return;
    this.burrow = null; this._clamp();
    this.digCd = 6 + Math.random() * 3; this.escapedCooldown = 1.5; this.riseT = RISE_T;
    this._idle(1.8, 'stand');                   // looks around first: the moment to catch him
    g.fx.dust(this.x, this.y + this.radius * 0.55, 8, u, SAWDUST); g.sfx('pop');
    g.say(this, 'popup');
  }

  // Things on the floor a free hamster can bump into. Returns true when the state changed.
  _interact(dt) {
    const g = this.g, u = g.u, r = this.radius;
    if (!this.free) return false;

    // Robot vacuum: run away… or hop on for a ride
    const v = g.vacuum;
    if (v && v.off <= 0 && !v.held) {
      const dx = this.x - v.x, dy = this.y - v.y, d = Math.hypot(dx, dy);
      if (v.mode === 2 && !v.rider && this.rideCd <= 0 && d < v.r + r * 0.9) {
        v.rider = this; this._go('riding', 4 + Math.random() * 3); this.lift = 0; this.burst = false;
        if (v.car) { g.say(this, 'drive'); g.discover('m_ridic'); } else { g.say(this, 'ride'); g.discover('m_jezdec'); }
        g.sfx('boing');
        return true;
      }
      if (v.car) {
        // the toy car: whoever sees it empty runs after it for a ride
        if (!v.rider && this.rideCd <= 0 && this.state === 'wander' && d < (v.car === 2 ? 260 : 170) * u) {
          const p = this._fit(v.x, v.y);
          this.targetX = p.x; this.targetY = p.y; this.nextTarget = null;
          this.stateTimer = Math.max(this.stateTimer, 0.5);
        }
      } else if (v.mode === 2 && !v.rider && this.rideCd <= 0) {
        // Vilda gone crazy is a merry-go-round: nobody runs away from an empty seat, whoever is near runs up to hop on
        if (d < v.r + 130 * u && (this.state === 'wander' || this.state === 'run')) {
          if (!(this.state === 'run' && this.chasing)) { this._go('run', 1.2); this.chasing = true; this.burst = false; }
          const p = this._fit(v.x, v.y);
          this.targetX = p.x; this.targetY = p.y; this.nextTarget = null; this.fleeing = false;
          return false;
        }
      } else if (d < v.r + 62 * u && !(this.state === 'run' && this.fleeing)) {
        const k = 1 / (d || 1);
        const p = this._fit(this.x + dx * k * 170 * u, this.y + dy * k * 170 * u);
        this.targetX = p.x; this.targetY = p.y; this.nextTarget = null;
        this._go('run', 1.4); this.fleeing = true; this.burst = false;
        g.say(this, 'vacuum');
        return false;
      }
    }
    if (this.state !== 'run') this.fleeing = this.chasing = false;

    // Pepper: a-a-achoo!
    const pp = g.pepper;
    if (pp && this.sneezeCd <= 0 && (this.x - pp.x) ** 2 + ((this.y - pp.y) * 1.6) ** 2 < pp.r * pp.r) {
      this.sneezeCd = 8; this.sneezed = false; this.burst = false;
      this._go('sneeze', 1.6);
      return true;
    }

    if (this.escapedCooldown > 0 || this.giant) return false;
    for (const s of g.structures) {
      if (s.type === 'house') {
        const dx = this.x - s.doorX, dy = this.y - (s.py + r * 0.2);
        const rr = this.g.w4 ? s.w * .42 + r * .75 : s.w * .42;
        // (newer worlds: one at a time, two heads in one door read as one blob)
        if ((g.level.num || g.levelNum) > 30 && g.hamsters.some(o => o.inHouse === s && o.state === 'hiding')) continue;
        if (s.away) continue;   // a toy cube knocked aside hides nobody
        if (dx * dx + dy * dy < rr * rr && Math.random() < dt * (this.type === 'utekar' ? 0.8 : 0.4)) {
          // Leave snow footprints leading right up to the birdhouse doorway!
          if (g.level.snow && g.footprints) {
            const ang = Math.atan2(s.py - this.y, s.doorX - this.x);
            g.footprints.push({ x: s.doorX - Math.cos(ang) * 10 * u, y: s.py + 5 * u, a: ang, side: 1, life: 12, max: 12, r });
            g.footprints.push({ x: s.doorX, y: s.py + 1 * u, a: ang, side: -1, life: 12, max: 12, r });
          }
          this.state = 'hiding'; this.inHouse = s; this.burst = false;
          this.x = s.doorX; this.y = s.doorY; this.lift = 0; this.vx = this.vy = 0;
          this.facingRight = true;
          this.stateTimer = 3.5 + Math.random() * 4;
          if (Math.random() < 0.3) g.say(this, 'hide');
          return true;
        }
      }
      if (s.type === 'tube') {
        const out = r * 0.6;
        const ex1 = s.px1 - Math.cos(s.angle) * out, ey1 = s.py1 - Math.sin(s.angle) * out;
        const ex2 = s.px2 + Math.cos(s.angle) * out, ey2 = s.py2 + Math.sin(s.angle) * out;
        const rr = s.r * 1.15;
        const d1 = (this.x - ex1) ** 2 + (this.y - ey1) ** 2;
        const d2 = (this.x - ex2) ** 2 + (this.y - ey2) ** 2;
        if ((d1 < rr * rr || d2 < rr * rr) && Math.random() < dt * 0.7) {
          this.state = 'in_tube'; this.lift = 0; this.vx = this.vy = 0; this.burst = false;
          this.tunnelData = { tube: s, fromEnd: d1 < d2 ? 1 : 2, dist: r * 0.5, along: 0 };
          this._updateTube(0);
          return true;
        }
      }
      if (s.type === 'wheel' && this.state === 'wander' && !s.occupied) {
        const dx = this.x - s.px, dy = this.y - s.py;
        const rr = s.R * 1.2 + (g.w4 ? r * .38 : 0);
        if (dx * dx + dy * dy < rr * rr && Math.random() < dt * 0.5) {
          this.state = 'in_wheel'; this.inWheel = s; s.occupied = true;
          this.x = s.px; this.y = s.cy + s.R * 0.84 - r * 0.70; this.lift = 0; this.vx = this.vy = 0;
          this.facingRight = Math.random() < 0.5;
          this.wheelMode = this.type === 'sprinter' ? 'turbo' : this.type === 'spac' ? 'sleep' : 'run';
          this.stateTimer = this.wheelMode === 'turbo' ? 2.2 : this.wheelMode === 'sleep' ? 6 : 2.5 + Math.random() * 3;
          return true;
        }
      }
    }
    return false;
  }

  // What makes every hamster a bit different
  _personality(dt) {
    const g = this.g, u = g.u, r = this.radius, ptr = g.pointer;
    const near = (x, y, d) => (this.x - x) ** 2 + (this.y - y) ** 2 < d * d;
    if (PERSONALITIES[this.type] && PERSONALITIES[this.type](this, dt)) return;

    if (this.type === 'spac') {
      this.sleepCd -= dt;
      if (this.sleepCd <= 0 && this.state !== 'run') { this._go('sleep', 5 + Math.random() * 2.5); this.yawnT = 1.1; g.say(this, 'sleep'); return; }
    }
    if (this.type === 'kouzelnik') {
      this.magicCd -= dt;
      if (this.magicCd <= 0 && this.lift < 2) {   // the telegraph: 0.6 s of gathering glitter
        this._go('conjure', 0.6); this.burst = false; this.sqv = 4;
        g.sfx('spell'); g.say(this, 'conjure');
        return;
      }
    }
    if (this.type === 'kopac') {
      this.digCd -= dt;
      if (this.digCd <= 0 && this.lift < 2) { this._go('dig', 0.7); this.burst = false; g.sfx('dig'); return; }
    }
    if (this.type === 'sprinter') {
      this.sprintCd -= dt;
      if (this.sprintCd <= 0 && this.state === 'wander') {
        this._go('run', 1.5 + Math.random() * 0.8); this.burst = true; this._pick(true);
        g.fx.dust(this.x, this.y + r * 0.6, 5, u);
        if (g.costume === 'banan' && Math.random() < 0.35) { this._go('tumble', 0.6); g.say(this, 'banan'); }
        return;
      }
    }
    if (this.type === 'zvedavec' && ptr.active && !g.grabbedHamster && near(ptr.x, ptr.y, 250 * u) && !near(ptr.x, ptr.y, 30 * u)) {
      const p = this._fit(ptr.x, ptr.y);
      this.targetX = p.x; this.targetY = p.y; this.nextTarget = null;
      if (this.state !== 'wander') this._go('wander', 1);
      this.stateTimer = Math.max(this.stateTimer, 0.5);
      if (this.curiousCd <= 0) { this.curiousCd = 7; g.say(this, 'curious'); }
    }
    if (this.type === 'utekar' && this.dodgeCd <= 0 && ptr.active && !g.grabbedHamster && near(ptr.x, ptr.y, 80 * u)) {
      const dx = this.x - ptr.x, dy = this.y - ptr.y, d = Math.hypot(dx, dy) || 1;
      const p = this._fit(this.x + dx / d * 150 * u, this.y + dy / d * 150 * u);
      this.targetX = p.x; this.targetY = p.y; this.nextTarget = null;
      this._go('run', 0.8); this.dodgeCd = 2.8;
      g.fx.dust(this.x, this.y + r * 0.6, 4, u);
      return;
    }
    if (this.type === 'prevlek' && g.toys && this.freeTime > 7) {
      const s = g.toys.spot;
      if (near(s.x, s.y, 10)) { this.x = s.x; this.y = s.y; this.vx = this.vy = 0; this._go('disguise', 0); this.lift = 0; return; }
      this.targetX = s.x; this.targetY = s.y; this.nextTarget = null;
      if (this.state !== 'wander') this._go('wander', 1);
      this.stateTimer = Math.max(this.stateTimer, 0.5);
    }

    if (this.type === 'dvojce' && this.twin) {
      const tw = this.twin;
      if (tw.state === 'grabbed') {
        // worried twin scurries after its sibling
        const p = this._fit(tw.x, tw.y);
        this.targetX = p.x; this.targetY = p.y; this.nextTarget = null;
        if (this.state !== 'run') { this._go('run', 1.2); if (this.curiousCd <= 0) { this.curiousCd = 6; g.say(this, 'grabDvojce'); } }
      } else if (tw.free && this.id > tw.id) {
        // second twin keeps pace right beside the first twin
        const ox = (tw.facingRight ? -1 : 1) * r * 1.95;
        const p = this._fit(tw.targetX + ox, tw.targetY + r * 0.25);
        this.targetX = p.x; this.targetY = p.y; this.nextTarget = null;
        if (tw.state === 'run' && this.state !== 'run') this._go('run', Math.max(0.6, tw.stateTimer));
        else if (tw.state === 'sniff' && this.state !== 'sniff' && near(tw.x, tw.y, r * 3.2)) {
          this._idle(Math.max(0.6, tw.stateTimer), tw.act);
        } else if (tw.state === 'wander' && this.state === 'sniff' && !near(tw.x, tw.y, r * 2.8)) {
          this._go('wander', 1.5);
        }
      }
    }
    if (this.type === 'zlaty') {
      if (this.fxCd <= 0) { this.fxCd = 0.22; g.fx.sparkle(this.x + (Math.random() - 0.5) * r, this.y - r * 0.2, 1, u * 0.72, '#FFD75E'); }
      this.goldCoinCd -= dt;
      if (this.goldCoinCd <= 0) {
        this.goldCoinCd = 8 + Math.random() * 5;
        if (g.coins && g.coins.length < 6) {
          g.coins.push({ id: Math.random(), x: this.x, y: this.y + r * 0.4, lifetime: 9 });
          g.fx.sparkle(this.x, this.y, 4, u, '#FFD75E');
        }
      }
      if (this.dodgeCd <= 0 && ptr.active && !g.grabbedHamster && near(ptr.x, ptr.y, 65 * u)) {
        const dx = this.x - ptr.x, dy = this.y - ptr.y, d = Math.hypot(dx, dy) || 1;
        const p = this._fit(this.x + dx / d * 125 * u, this.y + dy / d * 125 * u);
        this.targetX = p.x; this.targetY = p.y; this.nextTarget = null;
        this._go('run', 0.7); this.dodgeCd = 3.2;
        g.fx.sparkle(this.x, this.y, 5, u, '#FFD75E');
        return;
      }
    }
    if (g.level.space && this.lift < 2) {
      this.spaceHopCd -= dt;
      if (this.spaceHopCd <= 0 && (this.state === 'wander' || this.state === 'run')) {
        this.spaceHopCd = 3 + Math.random() * 4;
        this.flyT = 1.1; this.sqv = 5;
      }
    }

    // Food: gluttons go for it from far away, the others only nibble when passing by
    const glutton = this.type === 'jedlik' || g.costume === 'kuchar';
    // (the magician taking his bow and the digger fresh out of the hole stand still: that is the moment to catch them)
    const bowing = (this.type === 'kouzelnik' || this.type === 'kopac') && this.state === 'sniff' && this.act === 'stand';
    if (g.foods.length && !bowing && this.cheeks < (this.type === 'jedlik' ? 1 : 0.3) && this.state !== 'run') {
      let best = null, bd = (glutton ? 300 : 26) * u;
      for (const f of g.foods) {
        if (f.amount <= 0) continue;
        if ((g.level.num || g.levelNum) > 30 && g.hamsters.some(o => o !== this && o.state === 'eat' && o.food === f)) continue;   // newer worlds: one diner at a time
        const d = Math.hypot(f.x - this.x, f.y - this.y);
        if (d < bd) { bd = d; best = f; }
      }
      if (best) {
        if (bd < 14 * u) {
          this.food = best; this._go('eat', this.type === 'jedlik' ? 1.8 : 1.2);
          this.facingRight = best.x >= this.x;
          if (Math.random() < 0.35) g.say(this, 'eat');
          return;
        }
        if (glutton) {
          const p = this._fit(best.x, best.y);
          this.targetX = p.x; this.targetY = p.y; this.nextTarget = null;
          this.stateTimer = Math.max(this.stateTimer, 0.5);
        }
      }
    }
    // stuffed cheeks get in the way
    if (this.type === 'jedlik' && this.cheeks >= 1 && this.state === 'wander' && Math.random() < dt * 0.12) {
      this._go('tumble', 0.6); g.say(this, 'tumble'); g.sfx('boing');
      return;
    }

    // Costume antics
    if (g.costume === 'super' || g.costume === 'astronaut') {
      this.hopCd -= dt;
      if (this.hopCd <= 0 && this.lift < 2) {
        this.hopCd = (g.costume === 'super' ? 5 : 3) + Math.random() * 4; this.flyT = 0.8; this.sqv = 6;
        if (g.costume === 'super' && Math.random() < 0.5) g.say(this, 'superhop');
      }
    }
  }

  _updateWheel(dt) {
    const g = this.g, s = this.inWheel, u = g.u;
    if (this.wheelMode === 'sleep') {
      if (this.fxCd <= 0) { this.fxCd = 0.8; g.fx.zzz(this.x + this.radius * 0.5, this.y - this.radius * 0.6, u); g.discover('m_spackolo'); }
    }
    if (this.stateTimer > 0) return;
    this.inWheel = null;
    if (this.wheelMode === 'turbo' && s) {
      // spun it so fast that he flies out
      const d = this.facingRight ? 1 : -1;
      g.say(this, 'wheelFly', true); g.sfx('whee'); g.discover('m_vylet');
      this.y = s.py;
      this.launch(this.x + d * 130 * u, s.py + this.radius * 0.6, { T: 0.75, H: 95, next: 'dizzy', spin: d * 12, nextT: 2.4 });
      this.escapedCooldown = 5;
      return;
    }
    if (s) { this.y = s.py + this.radius * 0.5; this._clamp(); }
    this.escapedCooldown = 2.5;
    this._wander();
  }

  // Travels from just outside one mouth to just outside the other
  _updateTube(dt) {
    const td = this.tunnelData;
    if (!td) { this.state = 'wander'; return; }
    const tube = td.tube;
    const out = this.radius * 1.3;
    const total = tube.length + out * 2;
    td.dist += dt * this.speed * 1.7;
    const d = Math.min(td.dist, total);
    td.along = td.fromEnd === 1 ? d - out : tube.length + out - d;
    this.x = tube.px1 + Math.cos(tube.angle) * td.along;
    this.y = tube.py1 + Math.sin(tube.angle) * td.along;
    this.facingRight = td.fromEnd === 1;
    if (td.dist >= total) {
      this.tunnelData = null;
      this.escapedCooldown = 2.5;
      this._clamp();
      this._wander(1);
    }
  }

  _updateFly(dt) {
    const f = this.fly, g = this.g;
    f.t += dt;
    const k = clamp(f.t / f.T, 0, 1);
    this.x = f.x0 + (f.x1 - f.x0) * k; this.y = f.y0 + (f.y1 - f.y0) * k;
    this.lift = Math.sin(Math.PI * k) * f.H;
    this.rot = f.spin * k;
    this.footPhase += dt * 18;
    if (k >= 1) {
      this.fly = null; this.lift = 0; this.rot = 0; this.vx = this.vy = 0;
      this.sqv = -8;
      g.fx.dust(this.x, this.y + this.radius * 0.6, 6, g.u);
      g.sfx('land');
      if (f.next === 'dizzy') this._go('dizzy', f.nextT);
      else if (f.next === 'run') { this._go('run', f.nextT); this._pick(true); }
      else this._wander();
    }
  }

  // Rolling around in a hamster ball until somebody taps it
  enterBall() {
    const a = Math.random() * Math.PI * 2, sp = 95 * this.g.u * (0.8 + 0.3 * this.g.level.hamsterSpeed);
    this.ball = { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, ang: 0, sp, cd: 0 };
    this.state = 'in_ball';
  }
  _updateBall(dt) {
    const b = this.ball, a = this.area, g = this.g;
    b.cd -= dt;
    this.x += b.vx * dt; this.y += b.vy * dt;
    b.ang += (b.vx > 0 ? 1 : -1) * Math.hypot(b.vx, b.vy) * dt / (this.radius * 1.3);
    this.footPhase += dt * 20; this.bouncePhase += dt * 16;
    this.facingRight = b.vx >= 0;
    let hit = false;
    if (this.x < a.minX) { this.x = a.minX; b.vx = Math.abs(b.vx); hit = true; }
    if (this.x > a.maxX) { this.x = a.maxX; b.vx = -Math.abs(b.vx); hit = true; }
    if (this.y < a.minY) { this.y = a.minY; b.vy = Math.abs(b.vy); hit = true; }
    if (this.y > a.maxY) { this.y = a.maxY; b.vy = -Math.abs(b.vy); hit = true; }
    const bl = a.block;
    if (bl && this.x > bl.x0 && this.y < bl.y1) {
      if (bl.y1 - this.y < this.x - bl.x0) { this.y = bl.y1; b.vy = Math.abs(b.vy); } else { this.x = bl.x0; b.vx = -Math.abs(b.vx); }
      hit = true;
    }
    if (hit) {
      // keep it lively: nudge the direction a little
      const ang = Math.atan2(b.vy, b.vx) + (Math.random() - 0.5) * 0.6;
      b.vx = Math.cos(ang) * b.sp; b.vy = Math.sin(ang) * b.sp;
      if (b.cd <= 0) { b.cd = 0.3; g.sfx('bonk'); this.sqv = 3; }
      if (Math.random() < 0.15) g.say(this, 'ball');
    }
  }
  popBall() {
    const g = this.g;
    this.ball = null;
    g.fx.sparkle(this.x, this.y, 12, g.u, '#9FD8F5'); g.fx.ring(this.x, this.y, g.u);
    g.sfx('pop'); g.discover('m_koule');
    this._go('dizzy', 3.2); this.sqv = 7; this.escapedCooldown = 4;
    g.say(this, 'ballPop', true);
  }

  _updateRide(dt) {
    const v = this.g.vacuum;
    this.stateTimer -= dt;
    if (!v || v.rider !== this) { this._wander(); return; }
    if (v.car) { this.x = v.x - v.dir * v.r * 0.1; this.y = v.y - v.r * 0.5; this.facingRight = v.dir > 0; }
    else { this.x = v.x; this.y = v.y - v.r * 0.2; }
    if (this.stateTimer <= 0 || v.off > 0) this.hopOff();
  }
  hopOff() {
    const v = this.g.vacuum;
    if (v && v.rider === this) v.rider = null;
    this.rideCd = 6;
    const a = Math.random() * Math.PI * 2;
    this.launch(this.x + Math.cos(a) * 80 * this.g.u, this.y + Math.sin(a) * 60 * this.g.u, { T: 0.45, H: 40, next: 'wander' });
  }

  // ───────────────────────────────────────────────── picked up / put down

  grab(x, y) {
    const g = this.g;
    if (g.vacuum && g.vacuum.rider === this) { g.vacuum.rider = null; this.rideCd = 6; }
    this.asleep = this.state === 'sleep' || (this.state === 'in_wheel' && this.wheelMode === 'sleep') ? 2.4 : 0;
    this.wasFoamy = this.foamT > 0;
    this.state = 'grabbed';
    this.x = x; this.y = y; this.px = x; this.lift = 0; this.rot = 0;
    this.vx = this.vy = 0; this.swing = 0; this.swingV = 0;
    this.inHouse = null; this.inWheel = null; this.tunnelData = null; this.fly = null; this.food = null; this.burrow = null; this.riseT = 0;
    this.peekTimer = 0; this.burst = false; this.flyT = 0;
    this.sqv = 9;
    this.fist = !this.asleep && Math.random() < 0.4;
    if (this.giant) g.say(this, 'giant', true);
    else if (this.asleep) g.say(this, 'grabSpac');
    else if (this.cheeks > 0.6) g.say(this, 'grabJedlik');
    else {
      const key = { sprinter: 'grabSprinter', zvedavec: 'grabZvedavec', utekar: 'grabUtekar', kral: 'grabKral', prevlek: 'grabPrevlek', kouzelnik: 'grabKouzelnik', kopac: 'grabKopac', maminka: 'grabMaminka', dvojce: 'grabDvojce', zlaty: 'grabZlaty', kotrmelec: 'grabKotrmelec', tanecnik: 'grabTanecnik', surfar: 'grabSurfar', lianar: 'liana', straspytel: 'straspytel', mlsoun: 'mlsoun' }[this.type];
      g.say(this, key && Math.random() < 0.6 ? key : 'grab');
    }
  }

  drag(x, y) {
    if (this.state !== 'grabbed') return;
    this.x = x; this.y = y;
  }

  // Put back on the floor (vx, vy: how fast the hand was moving)
  drop(vx = 0, vy = 0) {
    const g = this.g;
    this._clamp();
    this.vx = clamp(vx, -500, 500) * (g.level.slippery ? 0.9 : 0.25);
    this.vy = clamp(vy, -500, 500) * (g.level.slippery ? 0.9 : 0.25);
    this.escapedCooldown = 0.5; this.freeTime = 0;
    this.magicCd = Math.max(this.magicCd, 2.5); this.digCd = Math.max(this.digCd, 2.5);   // no trick right out of the hand
    this.sqv = -8; this.lift = 0;
    g.fx.dust(this.x, this.y + this.radius * 0.6, 5, g.u);
    if (this.asleep > 0) { this._go('sleep', this.asleep + 1.5); this.asleep = 0; return; }
    this._wander(1);
    if (g.level.slippery && Math.hypot(vx, vy) > 200) g.say(this, 'slide');
    else if (Math.random() < 0.3) g.say(this, 'drop');
  }

  tapHouse() {
    if (this.state === 'hiding' && this.peekTimer <= 0) {
      this.peekTimer = 2.2;
      const s = this.inHouse;
      if (s && s.skin === 'gift') this.g.say(this, 'gift');
      else if (Math.random() < 0.35) this.g.say(this, 'peek');
      return true;
    }
    return false;
  }

  // Inside a tube only the part poking out of a mouth can be seen
  isVisible() {
    if (this.state === 'in_tube') {
      const td = this.tunnelData;
      return !!td && (td.along < 0 || td.along > td.tube.length);
    }
    if (this.state === 'hiding' && this.peekTimer <= 0) return false;
    if (this.state === 'burrow') return false;
    return true;
  }

  // Can be picked up right now and should say so (the glow is drawn by the game, under everything on the floor)
  get catchable() {
    const g = this.g;
    return this.state !== 'disguise' && !g.won && !g.failed && !g.intro && this.isGrabbable();
  }
  drawGlow(ctx) {
    ctx.save(); ctx.translate(this.x, this.y - this.lift);
    // (dark attic: the halo is the colour of the mandarin coat and, lit through the darkness, made that
    // hamster look see-through; there only a faint disc stays, the sparkles do the pointing)
    drawCatchGlow(ctx, this.radius, this.t + this.id * 1.9, this.g.light ? 0.3 : 1);
    ctx.restore();
  }

  isGrabbable() {
    if (this.state === 'liana') return this.g.w4.canPluck();
    return this.isVisible() && this.state !== 'home' && this.state !== 'in_ball' && this.state !== 'fly' && this.state !== 'grabbed' && this.state !== 'carried';
  }

  containsPoint(px, py, pad = 12) {
    const dx = px - this.x, dy = py - (this.y - this.lift);
    const R = this.radius + pad;
    if (dx * dx + dy * dy <= R * R) return true;
    if (this.babies && this.isGrabbable()) {
      const br = this.radius * 0.55 + pad;
      for (const b of this.babies) {
        if ((px - b.x) ** 2 + (py - b.y) ** 2 <= br * br) return true;
      }
    }
    return false;
  }

  get blinking() {
    return (this.t + this.id * 1.73) % 3.8 < 0.13;
  }

  // Position of the head (for speech bubbles)
  get topY() {
    const front = this.state === 'grabbed' || STILL.has(this.state) && this.state !== 'pant' && this.state !== 'sneeze';
    if (this.state === 'sniff' && ACTS[this.act][1] === 'front') return this.y - this.lift - this.radius * (this.act === 'stand' ? 1.65 : 1.25);
    return this.y - this.lift - this.radius * (front ? 1.25 : 0.95);
  }

  // ------------------------------------------------------------------ drawing

  _opts(outfit) {
    return { outfit, cheeks: this.cheeks, crown: this.type === 'kral', wizard: this.type === 'kouzelnik', miner: this.type === 'kopac', disguise: this.masked, foam: this.foamT > 0, t: this.t, cx: this.cx };
  }

  // Free-standing hamster (on the floor, grabbed, at home, in the wheel)
  draw(ctx, outfit, scale = 1) {
    const r = this.radius * scale;
    const st = this.state, g = this.g;
    const o = this._opts(outfit);
    const moving = st === 'wander' || st === 'run' || st === 'in_wheel' || st === 'tumble';

    // Maminka's babies waddling behind her (drawn in world coords before/around mum)
    if (this.babies && st !== 'hiding' && st !== 'in_tube' && st !== 'burrow' && st !== 'in_wheel') {
      const br = r * 0.45;
      for (let i = 0; i < this.babies.length; i++) {
        const b = this.babies[i];
        ctx.save();
        ctx.translate(b.x, b.y - (st === 'grabbed' || st === 'carried' ? 0 : this.lift * 0.5));
        if (st === 'grabbed' || st === 'carried') {
          drawHamsterFront(ctx, this.variant, br * 0.96, this.t + i, { pose: 'held', phase: this.footPhase + i * 2, eyes: 'wide', mouth: 'o', shadow: false, seed: false });
        } else if (st === 'home') {
          const hop = this.cheer > 0 ? Math.abs(Math.sin((this.cheer + i * 0.2) * 10)) * br * 0.7 : 0;
          ctx.translate(0, br * 0.65 - hop);
          drawHamsterFront(ctx, this.variant, br * 0.9, this.t + i, { eyes: this.cheer > 0 ? 'happy' : 'open', mouth: this.cheer > 0 ? 'grin' : 'smile', shadow: false, seed: false });
        } else {
          ctx.fillStyle = 'rgba(90,60,30,0.16)';
          ctx.beginPath(); ctx.ellipse(0, br * 0.70, br * 0.8, br * 0.14, 0, 0, Math.PI * 2); ctx.fill();
          const hop = moving ? -Math.abs(Math.sin(this.bouncePhase * 0.7 + i * 1.4)) * br * 0.14 : 0;
          ctx.translate(0, hop);
          if (!b.facingRight) ctx.scale(-1, 1);
          drawHamster(ctx, this.variant, br, { footPhase: moving ? this.footPhase + i * 1.5 : null, run: st === 'run', blink: this.blinking, t: this.t + i });
        }
        ctx.restore();
      }
    }

    ctx.save();
    ctx.translate(this.x, this.y - this.lift);

    // Golden hamster subtle shimmering ring
    if (this.type === 'zlaty' && scale === 1 && st !== 'home') {
      const k = 0.5 + 0.5 * Math.sin(this.t * 5);
      ctx.strokeStyle = `rgba(255,212,64,${(0.45 + 0.35 * k).toFixed(3)})`;
      ctx.lineWidth = Math.max(2, r * 0.08);
      ctx.beginPath(); ctx.ellipse(0, r * 0.58, r * (0.98 + 0.08 * k), r * 0.24, 0, 0, Math.PI * 2); ctx.stroke();
    }

    // Ground shadow (shrinks while up in the air)
    if (g.w4) {
      const lift = st === 'grabbed' ? r * .8 : this.lift;
      contactShadow(ctx, 0, r * .68 + lift, r * .71, r * .14, lift);
    } else if (st !== 'in_wheel' && st !== 'home' && st !== 'riding' && !this.noShadow) {
      const far = st === 'grabbed' ? r * 1.2 : this.lift;
      const k = clamp(1 - far / (r * 4), 0.45, 1);
      ctx.fillStyle = `rgba(90,60,30,${0.18 * k})`;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.70 + far, r * 0.85 * k, r * 0.13 * k, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // "Catch me!": every hamster that can be picked up right now glows warmly,
    // breathes a little and wears a ring of twinkling sparkles
    if (scale === 1 && this.catchable) {
      const pulse = 1.04 + 0.04 * Math.sin((this.t + this.id * 1.9) * 3.4);   // 1.0 → 1.08 → 1.0
      ctx.translate(0, r * 0.68); ctx.scale(pulse, pulse); ctx.translate(0, -r * 0.68);
    }

    const sx = 1 - this.sq * 0.5, sy = 1 + this.sq * 0.5;

    // the digger sinks into the floor / climbs out of it
    const sink = st === 'dig' ? clamp(1 - this.stateTimer / 0.7, 0, 1) : this.riseT > 0 && st !== 'grabbed' ? this.riseT / RISE_T : 0;
    if (sink > 0) {
      ctx.beginPath(); ctx.rect(-r * 2, -r * 4, r * 4, r * 4.68); ctx.clip();
      ctx.translate(0, sink * r * 1.5);
    }
    // the magician fades into glitter at the end of the spell
    if (st === 'conjure') ctx.globalAlpha = clamp(this.stateTimer / 0.18, 0, 1);

    if (st === 'grabbed' || st === 'carried' || st === 'liana') {
      // dangling from the hand (or gently carried by the magpie), legs paddling
      ctx.translate(0, -r * 0.9); ctx.rotate(st === 'liana' ? this.rot : this.swing); ctx.translate(0, r * 0.9);
      ctx.scale(sx, sy);
      drawHamsterFront(ctx, this.variant, r * 0.98, this.t, { ...o, pose: 'held', phase: this.footPhase, fist: this.fist,
        eyes: this.asleep > 0 ? 'closed' : this.cheeks > 0.6 ? 'open' : 'wide', mouth: this.asleep > 0 ? 'smile' : 'o', shadow: false });
      ctx.restore();
      return;
    }
    const act = st === 'sniff' ? this.act : null;
    const actK = act ? clamp(1 - this.stateTimer / this.actT, 0, 0.999) : 0;
    const dancing = this.dance && g.statue > 0 && this.free;
    const wantFront = dancing || st === 'home' || (st === 'sleep' && !(this.yawnT > 0)) || st === 'eat' || st === 'dizzy' || st === 'disguise' || st === 'riding' || st === 'fly' || st === 'conjure' || st === 'dig' || !!(act && ACTS[act][1] === 'front' && !this.frozen);
    // turning between profile and facing us: a quick squeeze, the view swaps half-way
    if (this._front !== wantFront) {
      this._turnAt = this._front === undefined || st === 'home' || st === 'fly' || st === 'riding' || st === 'in_wheel' || st === 'tumble' ? -9 : this.t;
      this._front = wantFront;
    }
    const tk = clamp((this.t - this._turnAt) / 0.2, 0, 1);
    const turn = 0.5 + 0.5 * Math.abs(Math.cos(Math.PI * tk));
    if (tk < 0.5 ? !wantFront : wantFront) {
      // facing us
      let hop = 0, fo = { ...o, shadow: false, seed: false };
      const fr = st === 'fly' ? r * 0.98 : r * 0.86;
      if (st === 'home') {
        if (this.cheer > 0) {   // popcorn jumps of joy
          hop = Math.abs(Math.sin(this.cheer * 9)) * r * 0.75 * Math.min(1, this.cheer);
          fo.eyes = 'happy'; fo.mouth = 'grin';
        } else {
          // life at home: now and then a wash or a look around
          const c = g.time < 4 ? 0.3 : (this.bouncePhase * 0.045 + this.id * 0.37) % 1;
          if (c < 0.12) { fo.pose = 'wash'; fo.k = c / 0.12 * 3; }
          else if (c > 0.5 && c < 0.64) { fo.pose = 'stand'; fo.k = (c - 0.5) / 0.14; }
          else hop = Math.max(0, Math.sin(this.bouncePhase * 0.7 + this.id)) ** 6 * r * 0.12;
        }
      } else if (st === 'sleep') { fo.pose = 'sleep'; }   // curled up into a ball
      else if (st === 'eat') { fo.pose = 'nibble'; fo.k = this.t * 1.6; fo.cheeks = Math.min(1, this.cheeks + 0.25 * clamp(1 - this.stateTimer / 1.5, 0, 1)); }
      else if (st === 'dizzy') { fo.eyes = 'dizzy'; ctx.rotate(Math.sin(this.t * 5) * 0.12); }
      else if (st === 'riding') { fo.eyes = 'happy'; fo.mouth = 'grin'; hop = Math.abs(Math.sin(this.t * 9)) * r * 0.08; }
      else if (st === 'fly') { fo.pose = 'held'; fo.phase = this.footPhase; ctx.rotate(this.rot); }
      else if (st === 'disguise') { hop = Math.max(0, Math.sin(this.t * 1.6 + this.id)) ** 20 * r * 0.10; }   // a tiny tell-tale wiggle
      else if (st === 'conjure') { fo.pose = 'stand'; fo.k = 0.5; fo.eyes = 'happy'; hop = Math.abs(Math.sin(this.t * 14)) * r * 0.06; }
      else if (st === 'dig') { fo.pose = 'wash'; fo.k = this.t * 7; fo.eyes = 'squint'; }
      else if (dancing) { fo.pose = 'stand'; fo.k = 0.5; fo.eyes = 'happy'; fo.mouth = 'grin'; ctx.rotate((this.id % 2 ? 1 : -1) * (0.1 + (this.id % 3) * 0.05)); }
      else if (act === 'stand') { fo.pose = 'stand'; fo.k = actK; }
      else if (act === 'nibble') { fo.pose = 'nibble'; fo.k = actK * this.actT * 1.6; }
      else if (act === 'wash') { fo.pose = 'wash'; fo.k = actK * this.actT * 1.7; }
      ctx.translate(0, r * 0.68 - hop);
      if (this.cx && this.cx.sway) ctx.rotate(this.cx.sway);
      ctx.scale(sx * turn, sy);
      ctx.translate(0, -fr);
      drawHamsterFront(ctx, this.variant, fr, this.t, fo);
      if (st === 'dizzy') drawDizzyStars(ctx, 0, -fr * 1.15, fr, this.t);
      ctx.restore();
      return;
    }

    // Side view
    let hop = 0, tilt = 0, bx = 1, by = 1;
    if (st === 'in_wheel' && this.wheelMode === 'sleep') {
      // fast asleep belly-up in the wheel
      ctx.translate(0, r * 0.25); ctx.rotate(Math.PI);
      drawHamsterFront(ctx, this.variant, r * 0.8, this.t, { ...o, pose: 'held', phase: Math.sin(this.t * 1.5) * 0.4, eyes: 'closed', mouth: 'smile', shadow: false });
      ctx.restore();
      return;
    }
    const running = st === 'run' || st === 'in_wheel' || st === 'tumble';
    if (moving) {
      // Bouncy little hops while running (floaty moon hops in space!)
      const moon = g.level.space ? 2.4 : g.costume === 'astronaut' ? 2.2 : 1;
      const b = Math.abs(Math.sin(this.bouncePhase * 0.5 / (moon > 1 ? 1.7 : 1)));
      const amp = (st === 'wander' ? 0.05 : 0.10) * moon;
      hop = -b * r * amp;
      tilt = (0.5 - b) * (st === 'wander' ? 0.04 : 0.08);
      by = 1 + (b - 0.5) * 0.04; bx = 1 - (b - 0.5) * 0.04;
      if (st === 'in_wheel' && this.wheelMode === 'turbo') tilt += 0.18;
    } else {
      by = 1 + Math.sin(this.bouncePhase * 0.6) * 0.02;   // breathing
    }
    if (st === 'sleep') { o.pose = 'yawn'; o.k = clamp(1 - this.yawnT / 1.1, 0, 0.999); o.eyes = 'closed'; }
    else if (st === 'pant') { by = 1 + Math.sin(this.t * 16) * 0.035; o.pose = 'pant'; o.k = this.t * 5; o.eyes = 'happy'; }
    else if (st === 'sneeze') {
      const k = clamp((1.6 - this.stateTimer) / 0.5, 0, 1);   // winding up…
      tilt = -0.2 * k; o.eyes = 'squint'; o.pose = 'sneeze'; o.k = k * 0.99;
    }
    else if (this.frozen) { o.eyes = 'wide'; o.pose = 'freeze'; }
    else if (act === 'sniff') { o.pose = 'sniff'; o.k = this.t * 1.7; }
    else if (act === 'freeze') { o.pose = 'freeze'; }
    else if (act === 'scratch') { o.pose = 'scratch'; o.k = this.t * 3.2; o.eyes = 'closed'; }
    else if (act === 'yawn') { o.pose = 'yawn'; o.k = actK; if (actK > 0.2 && actK < 0.8) o.eyes = 'closed'; }
    if (this.flyT > 0) { tilt -= 0.25; o.eyes = 'happy'; }
    if (this.cx) tilt += this.cx.tilt;
    ctx.translate(0, hop);
    if (!this.facingRight) ctx.scale(-1, 1);
    ctx.rotate(tilt + (this.facingRight ? this.rot : -this.rot));
    ctx.translate(0, r * 0.68); ctx.scale(sx * bx * turn, sy * by); ctx.translate(0, -r * 0.68);
    drawHamster(ctx, this.variant, r, { ...o, footPhase: moving ? this.footPhase : null, run: running, blink: this.blinking });
    ctx.restore();
  }

  // Drawn in a local frame by the scene (tube mouth, hamster ball)
  drawLocal(ctx, outfit, moving, scale = 1) {
    drawHamster(ctx, this.variant, this.radius * scale, { ...this._opts(outfit), footPhase: moving ? this.footPhase : null, blink: this.blinking });
  }
  drawPeek(ctx, outfit, r, t) {
    drawHamsterFront(ctx, this.variant, r, t + this.id, { ...this._opts(outfit), seed: false, shadow: false });
  }
}

// Golden-amber aura under a catchable hamster and a ring of sparkles around it
const catchHalos = [];
let catchStar;
function catchHalo(index) {
  if (catchHalos[index]) return catchHalos[index];
  const art = document.createElement('canvas'), half = 128, k = index / 16;
  art.width = art.height = half * 2;
  const c = art.getContext('2d');
  const g = c.createRadialGradient(half, half, half * .3 / (1.62 + .12 * k), half, half, half);
  g.addColorStop(0, `rgba(255,240,170,${.62 + .14 * k})`);
  g.addColorStop(.5, `rgba(255,208,84,${.40 + .14 * k})`);
  g.addColorStop(.8, `rgba(255,186,48,${.16 + .08 * k})`);
  g.addColorStop(1, 'rgba(255,170,30,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, art.width, art.height);
  art.addEventListener('contextlost', () => { catchHalos[index] = null; });
  return catchHalos[index] = art;
}

export function drawCatchGlow(ctx, r, t, disc = 1) {
  const k = .5 + .5 * Math.sin(t * 3.4), R = r * (1.62 + .12 * k);
  ctx.save();
  ctx.translate(0, r * .08); ctx.scale(1, .84);
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * disc;
  softStamp(ctx, catchHalo(Math.round(k * 16)), -R, -R, R * 2, R * 2);
  const m = ctx.getTransform(), lw = Math.max(1, r * .035);
  for (let i = 0; i < 6; i++) {
    const a = t * .9 + i * Math.PI / 3, tw = .5 + .5 * Math.sin(t * 5 + i * 2.4);
    const s = r * (.10 + .11 * tw), x = Math.cos(a) * r * 1.42, y = Math.sin(a) * r * 1.42;
    ctx.globalAlpha = alpha * (.55 + .45 * tw);
    if (m.b || m.c) {
      ctx.save();
      ctx.translate(x, y); ctx.scale(s, s);
      ctx.lineWidth = lw / s;
      paintStar(ctx);
      ctx.restore();
      continue;
    }
    // a small picture of the star at its size on the screen, laid on whole pixels
    const art = starArt(s * Math.abs(m.a), s * Math.abs(m.d), lw * Math.abs(m.a));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(art, Math.round(m.a * x + m.c * y + m.e - art.width / 2), Math.round(m.b * x + m.d * y + m.f - art.height / 2));
    ctx.setTransform(m);
  }
  ctx.restore();
}

function paintStar(c) {
  catchStar ||= new Path2D('M0 -1 L.26 -.26 L1 0 L.26 .26 L0 1 L-.26 .26 L-1 0 L-.26 -.26 Z');
  c.fillStyle = '#FFFAE0';
  c.strokeStyle = '#F0A014';
  c.lineJoin = 'round';
  c.fill(catchStar); c.stroke(catchStar);
}

const stars = new Map();
// sx, sy: half size of the star in device pixels, lw: its outline in device pixels
function starArt(sx, sy, lw) {
  const qx = Math.round(sx * 2), qy = Math.round(sy * 2), ql = Math.round(lw * 4), key = (qx * 512 + qy) * 256 + ql;
  let art = stars.get(key);
  if (art) return art;
  const hx = qx / 2, hy = qy / 2, line = ql / 4 / Math.max(.5, hx);
  art = document.createElement('canvas');
  art.width = 2 * Math.ceil(hx * (1 + line) + 2);
  art.height = 2 * Math.ceil(hy * (1 + line) + 2);
  const c = art.getContext('2d');
  c.setTransform(hx, 0, 0, hy, art.width / 2, art.height / 2);
  c.lineWidth = line;
  paintStar(c);
  art.addEventListener('contextlost', () => stars.delete(key));
  if (stars.size > 400) stars.delete(stars.keys().next().value);
  stars.set(key, art);
  return art;
}

// While a level loads: the halo of every breath and the sparkles of every twinkle at the
// sizes the level will draw them (r: radius of a hamster, sc: device pixels per unit)
export function* catchGlowSteps(r, sc) {
  const c = document.createElement('canvas').getContext('2d');
  warmSoftStamps(true);
  try {
    for (let i = 0; i <= 16; i++) {
      const R = r * (1.62 + .12 * i / 16);
      c.setTransform(sc, 0, 0, sc * .84, 0, 0);
      softStamp(c, catchHalo(i), -R, -R, R * 2, R * 2);
      yield;   // (one halo a step: on a large screen one costs ~6 ms)
    }
  } finally { warmSoftStamps(false); }
  const lw = Math.max(1, r * .035) * sc;
  for (let i = 0; i <= 24; i++) {
    const s = r * (.10 + .11 * i / 24);
    starArt(s * sc, s * sc * .84, lw);
  }
  yield;
}

export function drawDizzyStars(ctx, x, y, r, t) {
  ctx.fillStyle = '#FFC83D'; ctx.strokeStyle = '#E59E0B'; ctx.lineWidth = Math.max(1, r * 0.04);
  for (let i = 0; i < 3; i++) {
    const a = t * 4 + i * Math.PI * 2 / 3;
    const sx = x + Math.cos(a) * r * 0.75, sy = y + Math.sin(a) * r * 0.2, R = r * 0.17;
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const b = k * Math.PI / 5 - Math.PI / 2 + t * 3, rad = k % 2 ? R * 0.46 : R;
      k ? ctx.lineTo(sx + Math.cos(b) * rad, sy + Math.sin(b) * rad) : ctx.moveTo(sx + Math.cos(b) * rad, sy + Math.sin(b) * rad);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}
