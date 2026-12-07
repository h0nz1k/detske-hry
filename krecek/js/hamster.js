// Hamster entity: AI, drawing, grab/release
import { drawIcon } from './icons.js';

export const HAMSTER_NAMES = [
  'Pepiček','Šmíša','Bubli','Kulička','Chlupka','Močálek',
  'Fuzík','Puntík','Mrněk','Flíček','Bambulka','Pampuška',
  'Křupka','Šedivák','Zlatoušek','Bílásek','Mazlík','Chlupatec',
  'Mrousek','Duňásek',
];

// Dzungarian coats: light coat, thin dark dorsal stripe, white belly
export const VARIANTS = [
  { id:'classic',  name:'Šedohnědý',    fur:'#A99783', furTop:'#8F7E6C', band:'#CDBFAE', stripe:'#4E4037', line:'#75655A', belly:'#FFFBF4', ear:'#F0B9C2', blush:'rgba(244,130,150,0.55)' },
  { id:'sapphire', name:'Safírový',     fur:'#A9B8C8', furTop:'#93A3B5', band:'#CDD7E1', stripe:'#5A6A7E', line:'#73839A', belly:'#FBFDFF', ear:'#E9BCCB', blush:'rgba(244,130,160,0.5)' },
  { id:'pearl',    name:'Perleťový',    fur:'#F1ECE6', furTop:'#E4DDD5', band:'#F8F4EF', stripe:'#BDB5AE', line:'#B9AEA3', belly:'#FFFFFF', ear:'#F5C6D0', blush:'rgba(246,140,160,0.5)' },
  { id:'mandarin', name:'Mandarinkový', fur:'#EDC79C', furTop:'#E0B284', band:'#F6E0C3', stripe:'#B4835A', line:'#B98F68', belly:'#FFFBF2', ear:'#F3B7B7', blush:'rgba(244,120,130,0.5)' },
];

const BASE_SPEED = 68; // px/s at scale 1
const EYE = '#2A1F1B';
const NOSE = '#F08CA8';

export class Hamster {
  // area: { minX, maxX, minY, maxY, block: { x0, y1 } } — block is the corner
  // taken by the home (x > x0 && y < y1 is off limits)
  constructor(id, x, y, { speedMult = 1, variant, name, radius = 26, area }) {
    this.id = id;
    this.x = x; this.y = y;
    this.vx = 0; this.vy = 0;
    this.variant  = variant || VARIANTS[id % VARIANTS.length];
    this.name     = name   || HAMSTER_NAMES[id % HAMSTER_NAMES.length];
    this.facingRight = Math.random() < 0.5;
    this.state    = 'wander';
    this.stateTimer = 1 + Math.random() * 2;
    this.targetX  = x; this.targetY = y;
    this.nextTarget = null;
    this.radius   = radius;
    this.speed    = BASE_SPEED * speedMult * (radius / 26);
    this.bouncePhase = Math.random() * Math.PI * 2;
    this.footPhase   = Math.random() * Math.PI * 2;
    this.lift     = 0;      // raised on a bridge
    this.inHouse  = null;
    this.inWheel  = null;
    this.tunnelData = null;
    this.peekTimer  = 0;
    this.homeSlot   = null;
    this.homeEscapeTimer = 0;
    this.escapedCooldown = 0;
    this.area = area;
    this._pick(false);
  }

  _fit(x, y) {
    const a = this.area;
    x = Math.max(a.minX, Math.min(a.maxX, x));
    y = Math.max(a.minY, Math.min(a.maxY, y));
    if (a.block && x > a.block.x0 && y < a.block.y1) y = a.block.y1;
    return { x, y };
  }

  _pick(fast, structures) {
    const a = this.area;
    this.nextTarget = null;
    // Now and then head for one of the toys: over the bridge, into the
    // house, the wheel or a tube mouth
    if (structures && structures.length && Math.random() < 0.3) {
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
      } else if (st.type === 'wheel' && !st.occupied) {
        p = this._fit(st.px, st.py + r * 0.2);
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
      const range = 150 * (this.radius / 26);
      tx = this.x + (Math.random() - 0.5) * range * 2;
      ty = this.y + (Math.random() - 0.5) * range * 2;
    }
    const p = this._fit(tx, ty);
    this.targetX = p.x; this.targetY = p.y;
  }

  _clamp() {
    const p = this._fit(this.x, this.y);
    this.x = p.x; this.y = p.y;
  }

  update(dt, structures, activePowerUp, hasLid, lidOpen) {
    if (this.escapedCooldown > 0) this.escapedCooldown -= dt;

    if (this.state === 'home') {
      this.bouncePhase += dt * 3;
      if (hasLid && lidOpen) {
        this.homeEscapeTimer += dt;
        if (this.homeEscapeTimer > 2.6) {
          this.homeEscapeTimer = 0;
          this.homeSlot = null;
          this.state = 'run';
          this.escapedCooldown = 3;
          const b = this.area.block;
          if (b) this.y = b.y1;
          this._clamp();
          this._pick(true);
          this.stateTimer = 2 + Math.random() * 2;
        }
      } else {
        this.homeEscapeTimer = 0;
      }
      return;
    }
    if (this.state === 'grabbed') {
      this.bouncePhase += dt * 10;
      this.footPhase   += dt * 18;
      return;
    }

    // Apply power-up overrides
    let speedMult = 1.0;
    if (activePowerUp) {
      if (activePowerUp.type === 'slowmo')  speedMult = 0.3;
      if (activePowerUp.type === 'freeze')  speedMult = 0;
      const free = this.state === 'wander' || this.state === 'run' || this.state === 'sniff';
      if (free && activePowerUp.type === 'bait' && activePowerUp.target) {
        const p = this._fit(activePowerUp.target.x, activePowerUp.target.y);
        this.targetX = p.x; this.targetY = p.y; this.nextTarget = null;
        this.state = 'wander';
      }
      if (free && activePowerUp.type === 'magnet' && activePowerUp.nearestId === this.id) {
        const p = this._fit(activePowerUp.cursorX, activePowerUp.cursorY);
        this.targetX = p.x; this.targetY = p.y; this.nextTarget = null;
        this.state = 'wander';
      }
    }

    const moving = this.state === 'wander' || this.state === 'run' || this.state === 'in_tube' || this.state === 'in_wheel';
    this.bouncePhase += dt * (this.state === 'run' || this.state === 'in_wheel' ? 16 : 10) * (moving ? speedMult : 1);
    this.footPhase   += dt * (this.state === 'run' || this.state === 'in_wheel' ? 20 : 11) * speedMult;
    this.stateTimer  -= dt * (speedMult === 0 ? 0 : 1);

    // ----- State handling -----
    if (this.state === 'in_tube') {
      this._updateTube(dt * speedMult);
      return;
    }

    if (this.state === 'hiding') {
      if (this.peekTimer > 0) this.peekTimer -= dt;
      if (this.stateTimer <= 0) {
        const s = this.inHouse;
        this.state = 'wander'; this.inHouse = null; this.peekTimer = 0;
        if (s) { this.x = s.doorX; this.y = s.py + this.radius * 0.5; this._clamp(); }
        this.escapedCooldown = 2;
        this._pick(false, structures); this.stateTimer = 1 + Math.random() * 2;
      }
      return;
    }

    if (this.state === 'in_wheel') {
      if (this.stateTimer <= 0) {
        const s = this.inWheel;
        this.state = 'wander'; this.inWheel = null;
        if (s) { this.y = s.py + this.radius * 0.5; this._clamp(); }
        this.escapedCooldown = 2.5;
        this._pick(false, structures);
        this.stateTimer = 1 + Math.random() * 2;
      }
      return;
    }

    // Check structure interactions
    if (this.escapedCooldown <= 0 && speedMult > 0) {
      for (const s of structures) {
        if (s.type === 'house') {
          const dx = this.x - s.doorX, dy = this.y - (s.py + this.radius * 0.2);
          const rr = s.w * 0.42;
          if (dx*dx + dy*dy < rr*rr && Math.random() < dt * 0.4) {
            this.state = 'hiding'; this.inHouse = s;
            this.x = s.doorX; this.y = s.doorY; this.lift = 0;
            this.facingRight = true;
            this.stateTimer = 3.5 + Math.random() * 4; return;
          }
        }
        if (s.type === 'tube') {
          const out = this.radius * 0.6;
          const ex1 = s.px1 - Math.cos(s.angle) * out, ey1 = s.py1 - Math.sin(s.angle) * out;
          const ex2 = s.px2 + Math.cos(s.angle) * out, ey2 = s.py2 + Math.sin(s.angle) * out;
          const rr = s.r * 1.15;
          const d1 = (this.x - ex1) ** 2 + (this.y - ey1) ** 2;
          const d2 = (this.x - ex2) ** 2 + (this.y - ey2) ** 2;
          if ((d1 < rr*rr || d2 < rr*rr) && Math.random() < dt * 0.7) {
            this.state = 'in_tube'; this.lift = 0;
            this.tunnelData = { tube: s, fromEnd: d1 < d2 ? 1 : 2, dist: this.radius * 0.5, along: 0 };
            this._updateTube(0);
            return;
          }
        }
        if (s.type === 'wheel' && this.state === 'wander' && !s.occupied) {
          const dx = this.x - s.px, dy = this.y - s.py;
          const rr = s.R * 1.2;
          if (dx*dx + dy*dy < rr*rr && Math.random() < dt * 0.5) {
            this.state = 'in_wheel'; this.inWheel = s; s.occupied = true;
            this.x = s.px; this.y = s.cy + s.R * 0.84 - this.radius * 0.70; this.lift = 0;
            this.facingRight = Math.random() < 0.5;
            this.stateTimer = 2.5 + Math.random() * 3; return;
          }
        }
      }
    }

    // Bridge: walking over the planks lifts the hamster along the arch
    let lift = 0;
    for (const s of structures) {
      if (s.type !== 'bridge') continue;
      const t = (this.x - s.px) / s.pw;
      if (t > 0 && t < 1 && Math.abs(this.y - (s.py - 2)) < this.radius * 0.75) {
        lift = Math.sin(Math.PI * t) * s.arch + this.radius * 0.42;
      }
    }
    this.lift += (lift - this.lift) * Math.min(1, dt * 14);

    if (this.state === 'wander' || this.state === 'run') {
      this._updateMove(dt, speedMult * (this.state === 'run' ? 2.1 : 1.0), structures);
    } else if (this.state === 'sniff') {
      if (this.stateTimer <= 0) {
        if (Math.random() < 0.25) {
          this.state = 'run'; this._pick(true, structures);
          this.stateTimer = 2.5 + Math.random() * 2;
        } else {
          this.state = 'wander'; this._pick(false, structures);
          this.stateTimer = 1.5 + Math.random() * 2;
        }
      }
    }
  }

  _updateMove(dt, speedMult, structures) {
    const dx = this.targetX - this.x, dy = this.targetY - this.y;
    const dist = Math.sqrt(dx*dx + dy*dy);
    if (dist < 8) {
      if (this.nextTarget) {
        this.targetX = this.nextTarget.x; this.targetY = this.nextTarget.y;
        this.nextTarget = null;
        return;
      }
      this.vx = 0; this.vy = 0;
      if (this.state === 'run') {
        this.state = 'sniff'; this.stateTimer = 0.5 + Math.random();
      } else if (this.stateTimer <= 0) {
        if (Math.random() < 0.4) {
          this.state = 'sniff'; this.stateTimer = 0.5 + Math.random() * 1.5;
        } else {
          this._pick(false, structures); this.stateTimer = 1.5 + Math.random() * 2;
        }
      }
    } else {
      const spd = this.speed * speedMult;
      this.vx = (dx / dist) * spd;
      this.vy = (dy / dist) * spd;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      if (Math.abs(dx) > 2) this.facingRight = dx >= 0;
      this._clamp();
    }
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
      this.state = 'wander'; this.tunnelData = null;
      this.escapedCooldown = 2.5;
      this._clamp();
      this._pick(false); this.stateTimer = 1;
    }
  }

  grab(x, y) {
    this.state = 'grabbed';
    this.x = x; this.y = y; this.lift = 0;
    this.inHouse = null; this.inWheel = null; this.tunnelData = null;
    this.peekTimer = 0;
  }

  drag(x, y) {
    if (this.state !== 'grabbed') return;
    if (Math.abs(x - this.x) > 1.5) this.facingRight = x > this.x;
    this.x = x; this.y = y;
  }

  // Returns true when dropped into the home
  release(x, y, home) {
    const m = 10;
    if (x >= home.x - m && x <= home.x + home.w + m && y >= home.y - m && y <= home.y + home.h + m) {
      this.state = 'home';
      this.homeEscapeTimer = 0;
      return true;
    }
    this.state = 'wander';
    this.x = x; this.y = y; this._clamp();
    this.escapedCooldown = 0.5;
    this._pick(false); this.stateTimer = 1;
    return false;
  }

  tapHouse() {
    if (this.state === 'hiding') this.peekTimer = 2.2;
  }

  // Inside a tube only the part poking out of a mouth can be seen
  isVisible() {
    if (this.state === 'in_tube') {
      const td = this.tunnelData;
      return !!td && (td.along < 0 || td.along > td.tube.length);
    }
    if (this.state === 'hiding' && this.peekTimer <= 0) return false;
    return true;
  }

  isGrabbable() {
    return this.isVisible() && this.state !== 'home';
  }

  containsPoint(px, py) {
    if (!this.isGrabbable()) return false;
    const dx = px - this.x, dy = py - (this.y - this.lift);
    return dx*dx + dy*dy <= (this.radius + 12) * (this.radius + 12);
  }

  get blinking() {
    return (performance.now() / 1000 + this.id * 1.73) % 3.8 < 0.13;
  }

  // ------------------------------------------------------------------ drawing

  // Free-standing hamster (wandering, grabbed, at home, in the wheel)
  draw(ctx, outfit, scale = 1) {
    const r = this.radius * scale;
    const st = this.state;
    const moving = st === 'wander' || st === 'run' || st === 'in_wheel';
    ctx.save();
    ctx.translate(this.x, this.y - this.lift);

    // Ground shadow (drops away while carried)
    if (st !== 'in_wheel') {
      const far = st === 'grabbed' ? r * 0.55 : 0;
      ctx.fillStyle = `rgba(90,60,30,${st === 'grabbed' ? 0.12 : 0.18})`;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.70 + far + this.lift * 0.2, r * (far ? 0.6 : 0.85), r * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    let hop = 0, tilt = 0, sx = 1, sy = 1;
    if (st === 'grabbed') {
      // Wiggle while held
      tilt = Math.sin(this.bouncePhase * 1.4) * 0.2;
      hop  = -r * 0.25 + Math.sin(this.bouncePhase * 2) * r * 0.06;
      sy = 1.05; sx = 0.96;
    } else if (moving) {
      // Bouncy little hops while running
      const b = Math.abs(Math.sin(this.bouncePhase * 0.5));
      const amp = st === 'wander' ? 0.09 : 0.16;
      hop  = -b * r * amp;
      tilt = (0.5 - b) * (st === 'wander' ? 0.06 : 0.12);
      sy = 1 + (b - 0.5) * 0.06; sx = 1 - (b - 0.5) * 0.06;
    } else {
      // Breathing / sniffing
      sy = 1 + Math.sin(this.bouncePhase * 0.6) * 0.02;
    }
    ctx.translate(0, hop);
    if (!this.facingRight) ctx.scale(-1, 1);
    ctx.rotate(tilt);
    ctx.translate(0, r * 0.68); ctx.scale(sx, sy); ctx.translate(0, -r * 0.68);

    drawHamster(ctx, this.variant, r, {
      footPhase: moving || st === 'grabbed' ? this.footPhase : null,
      outfit, blink: this.blinking,
    });
    ctx.restore();
  }

  // Drawn in a local frame by the scene (tube mouth, house door)
  drawLocal(ctx, outfit, moving) {
    drawHamster(ctx, this.variant, this.radius, {
      footPhase: moving ? this.footPhase : null, outfit, blink: this.blinking,
    });
  }
}

// ───────────────────────────────────────────────────────────── side view
// One rounded "potato" silhouette, nose at +x. r ≈ half the body length.

function bodyPath(ctx, r) {
  ctx.beginPath();
  ctx.moveTo(1.00*r, 0.10*r);
  ctx.bezierCurveTo( 1.00*r, -0.25*r,  0.82*r, -0.58*r,  0.42*r, -0.67*r);
  ctx.bezierCurveTo( 0.05*r, -0.76*r, -0.45*r, -0.80*r, -0.75*r, -0.52*r);
  ctx.bezierCurveTo(-1.02*r, -0.27*r, -1.06*r,  0.25*r, -0.86*r,  0.50*r);
  ctx.bezierCurveTo(-0.74*r,  0.66*r, -0.40*r,  0.68*r,  0,       0.68*r);
  ctx.bezierCurveTo( 0.45*r,  0.68*r,  0.75*r,  0.62*r,  0.90*r,  0.42*r);
  ctx.bezierCurveTo( 0.98*r,  0.32*r,  1.00*r,  0.22*r,  1.00*r,  0.10*r);
  ctx.closePath();
}

// White underside: cheek, then the three Dzungarian arches along the flank
function bellyPath(ctx, r, up) {
  const o = -up * r;
  ctx.beginPath();
  ctx.moveTo(1.15*r, -0.02*r + o);
  ctx.bezierCurveTo(0.90*r, -0.10*r + o, 0.50*r, -0.08*r + o, 0.30*r, 0.22*r + o);
  ctx.bezierCurveTo(0.20*r, 0.04*r + o, -0.12*r, 0.02*r + o, -0.24*r, 0.26*r + o);
  ctx.bezierCurveTo(-0.34*r, 0.08*r + o, -0.66*r, 0.08*r + o, -0.80*r, 0.32*r + o);
  ctx.lineTo(-1.2*r, 0.40*r + o);
  ctx.lineTo(-1.2*r, r); ctx.lineTo(1.2*r, r);
  ctx.closePath();
}

function oval(ctx, cx, cy, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
}

export function drawHamster(ctx, v, r, { footPhase = null, outfit = null, blink = false } = {}) {
  const lw = Math.max(1, r * 0.055);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  if (outfit && outfit.costume) drawCostumeBehind(ctx, outfit.costume, r);

  // Far ear
  oval(ctx, 0.60*r, -0.57*r, 0.15*r, 0.15*r);
  ctx.fillStyle = v.furTop; ctx.fill();
  ctx.strokeStyle = v.line; ctx.lineWidth = lw; ctx.stroke();

  // Feet tucked under the body — only the tips peek out
  const sw = footPhase === null ? 0 : Math.sin(footPhase) * 0.11 * r;
  ctx.fillStyle = v.ear; ctx.strokeStyle = v.line; ctx.lineWidth = lw * 0.8;
  for (const [fx, dir, big] of [[0.62, -1, 0], [-0.36, 1, 1], [0.44, 1, 0], [-0.58, -1, 1]]) {
    oval(ctx, fx*r + sw*dir, 0.665*r, (big ? 0.17 : 0.14)*r, 0.075*r);
    ctx.fill(); ctx.stroke();
  }

  // Body
  bodyPath(ctx, r);
  const g = ctx.createLinearGradient(0, -0.8*r, 0, 0.1*r);
  g.addColorStop(0, v.furTop); g.addColorStop(1, v.fur);
  ctx.fillStyle = g; ctx.fill();

  ctx.save();
  bodyPath(ctx, r); ctx.clip();
  bellyPath(ctx, r, 0.07); ctx.fillStyle = v.band;  ctx.fill();
  bellyPath(ctx, r, 0);    ctx.fillStyle = v.belly; ctx.fill();
  // Thin dorsal stripe along the spine
  ctx.beginPath();
  ctx.moveTo(0.50*r, -0.555*r);
  ctx.bezierCurveTo(0.10*r, -0.66*r, -0.42*r, -0.70*r, -0.70*r, -0.45*r);
  ctx.bezierCurveTo(-0.86*r, -0.30*r, -0.95*r, -0.12*r, -0.96*r, 0.04*r);
  ctx.strokeStyle = v.stripe; ctx.lineWidth = 0.075*r; ctx.stroke();
  if (outfit && outfit.costume) drawCostumeOnBody(ctx, outfit.costume, r);
  if (outfit && outfit.scarf)   drawScarfBand(ctx, outfit.scarf, r);
  ctx.restore();

  bodyPath(ctx, r);
  ctx.strokeStyle = v.line; ctx.lineWidth = lw; ctx.stroke();

  // Near ear — small, close to the head
  oval(ctx, 0.34*r, -0.59*r, 0.17*r, 0.17*r);
  ctx.fillStyle = v.fur; ctx.fill();
  ctx.strokeStyle = v.line; ctx.lineWidth = lw; ctx.stroke();
  oval(ctx, 0.35*r, -0.58*r, 0.095*r, 0.10*r);
  ctx.fillStyle = v.ear; ctx.fill();

  // Blush on the white cheek
  oval(ctx, 0.50*r, 0.12*r, 0.14*r, 0.09*r);
  ctx.fillStyle = v.blush; ctx.fill();

  // Big shiny eye
  const ex = 0.64*r, ey = -0.17*r;
  if (blink) {
    ctx.beginPath(); ctx.arc(ex, ey - 0.04*r, 0.13*r, 0.15*Math.PI, 0.85*Math.PI);
    ctx.strokeStyle = EYE; ctx.lineWidth = 0.06*r; ctx.stroke();
  } else {
    oval(ctx, ex, ey, 0.15*r, 0.16*r); ctx.fillStyle = EYE; ctx.fill();
    oval(ctx, ex + 0.05*r, ey - 0.06*r, 0.062*r, 0.062*r); ctx.fillStyle = '#fff'; ctx.fill();
    oval(ctx, ex - 0.05*r, ey + 0.07*r, 0.03*r, 0.03*r); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill();
  }

  // Tiny pink nose + mouth
  oval(ctx, 0.975*r, 0.04*r, 0.055*r, 0.05*r);
  ctx.fillStyle = NOSE; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0.95*r, 0.12*r); ctx.quadraticCurveTo(0.90*r, 0.20*r, 0.82*r, 0.17*r);
  ctx.strokeStyle = 'rgba(110,80,70,0.7)'; ctx.lineWidth = Math.max(0.8, 0.03*r); ctx.stroke();

  if (outfit) {
    if (outfit.scarf)   drawScarfKnot(ctx, outfit.scarf, r);
    if (outfit.glasses) drawGlasses(ctx, outfit.glasses, r, ex, ey);
    if (outfit.hat)     drawHat(ctx, outfit.hat, r);
    if (outfit.bow)     drawBow(ctx, outfit.bow, r);
  }
}

// ── Accessories. Fixed anchor per slot so nothing collides:
//    hat — centred on top of the head, bow — at the base of the near ear,
//    glasses — around the eye, scarf — around the neck (behind the cheek).

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

function drawHat(ctx, item, r) {
  const c = item.color;
  const dark = shade(c, -0.3);
  ctx.save();
  ctx.translate(0.54*r, -0.65*r);
  ctx.rotate(0.13);
  ctx.lineWidth = Math.max(1, 0.045*r); ctx.strokeStyle = dark;
  switch (item.id) {
    case 'cepice': // beanie with a pom-pom
      ctx.beginPath(); ctx.ellipse(0, -0.02*r, 0.33*r, 0.36*r, 0, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = c; ctx.fill(); ctx.stroke();
      ctx.strokeStyle = shade(c, 0.45); ctx.lineWidth = 0.05*r;
      ctx.beginPath(); ctx.ellipse(0, -0.02*r, 0.27*r, 0.22*r, 0, Math.PI*1.08, Math.PI*1.92); ctx.stroke();
      ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1, 0.045*r);
      rrect(ctx, -0.37*r, -0.09*r, 0.74*r, 0.14*r, 0.07*r);
      ctx.fillStyle = '#FFFDF8'; ctx.fill(); ctx.stroke();
      oval(ctx, 0, -0.42*r, 0.12*r, 0.12*r); ctx.fillStyle = '#FFFDF8'; ctx.fill(); ctx.stroke();
      break;
    case 'korunka':
      ctx.beginPath();
      ctx.moveTo(-0.31*r, 0.04*r); ctx.lineTo(-0.36*r, -0.36*r);
      ctx.lineTo(-0.17*r, -0.19*r); ctx.lineTo(0, -0.46*r);
      ctx.lineTo(0.17*r, -0.19*r);  ctx.lineTo(0.36*r, -0.36*r);
      ctx.lineTo(0.31*r, 0.04*r); ctx.closePath();
      ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = '#D48A0C'; ctx.stroke();
      ctx.fillStyle = '#FFE9A6'; ctx.fillRect(-0.29*r, -0.05*r, 0.58*r, 0.05*r);
      for (const [gx, gy, col] of [[0, -0.46, '#F2679B'], [-0.36, -0.36, '#7CC4F0'], [0.36, -0.36, '#7CC4F0']]) {
        oval(ctx, gx*r, gy*r, 0.06*r, 0.06*r); ctx.fillStyle = col; ctx.fill();
      }
      oval(ctx, 0, -0.12*r, 0.055*r, 0.055*r); ctx.fillStyle = '#F2679B'; ctx.fill();
      break;
    case 'klobouk': // witch hat
      ctx.beginPath();
      ctx.moveTo(-0.26*r, -0.02*r);
      ctx.quadraticCurveTo(-0.14*r, -0.50*r, -0.22*r, -0.80*r);
      ctx.quadraticCurveTo(0.14*r, -0.52*r, 0.26*r, -0.02*r);
      ctx.closePath(); ctx.fillStyle = c; ctx.fill(); ctx.stroke();
      oval(ctx, 0, 0, 0.42*r, 0.09*r); ctx.fillStyle = c; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F2679B'; ctx.fillRect(-0.23*r, -0.19*r, 0.46*r, 0.09*r);
      ctx.fillStyle = '#FFC83D'; ctx.fillRect(-0.06*r, -0.21*r, 0.12*r, 0.13*r);
      break;
    case 'santa':
      ctx.beginPath();
      ctx.moveTo(-0.30*r, -0.02*r);
      ctx.quadraticCurveTo(-0.22*r, -0.60*r, -0.56*r, -0.40*r);
      ctx.quadraticCurveTo(-0.10*r, -0.78*r, 0.30*r, -0.02*r);
      ctx.closePath(); ctx.fillStyle = c; ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#D8CFC6';
      rrect(ctx, -0.37*r, -0.10*r, 0.74*r, 0.15*r, 0.075*r);
      ctx.fillStyle = '#FFFDF8'; ctx.fill(); ctx.stroke();
      oval(ctx, -0.57*r, -0.38*r, 0.10*r, 0.10*r); ctx.fillStyle = '#FFFDF8'; ctx.fill(); ctx.stroke();
      break;
    case 'klobouk_z': // little top hat
      rrect(ctx, -0.23*r, -0.44*r, 0.46*r, 0.44*r, 0.05*r);
      ctx.fillStyle = c; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFE9A6'; ctx.fillRect(-0.22*r, -0.15*r, 0.44*r, 0.08*r);
      oval(ctx, 0, 0, 0.40*r, 0.08*r); ctx.fillStyle = c; ctx.fill(); ctx.stroke();
      break;
  }
  ctx.restore();
}

function drawBow(ctx, item, r) {
  const c = item.color;
  ctx.save();
  ctx.translate(0.18*r, -0.45*r);
  ctx.rotate(-0.3);
  ctx.scale(0.9, 0.9);
  ctx.fillStyle = c; ctx.strokeStyle = shade(c, -0.3); ctx.lineWidth = Math.max(1, 0.04*r);
  if (item.id === 'hvezda') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 - Math.PI / 2;
      const rad = (i % 2 === 0 ? 0.17 : 0.08) * r;
      i === 0 ? ctx.moveTo(Math.cos(a)*rad, Math.sin(a)*rad) : ctx.lineTo(Math.cos(a)*rad, Math.sin(a)*rad);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (item.id === 'srdce') {
    const s = 0.15 * r;
    ctx.beginPath();
    ctx.moveTo(0, s);
    ctx.bezierCurveTo(-1.5*s, 0, -1.1*s, -1.3*s, 0, -0.45*s);
    ctx.bezierCurveTo(1.1*s, -1.3*s, 1.5*s, 0, 0, s);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(d*0.10*r, -0.15*r, d*0.19*r, -0.11*r);
      ctx.quadraticCurveTo(d*0.23*r, 0, d*0.19*r, 0.11*r);
      ctx.quadraticCurveTo(d*0.10*r, 0.15*r, 0, 0);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    oval(ctx, 0, 0, 0.055*r, 0.065*r); ctx.fillStyle = shade(c, 0.35); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function drawGlasses(ctx, item, r, ex, ey) {
  const R = 0.215 * r;
  const fx = 0.955 * r, fy = ey + 0.01 * r, fR = 0.12 * r;   // far lens peeks past the nose
  const shape = () => {
    ctx.beginPath();
    ctx.arc(ex, ey, R, 0, Math.PI * 2);
    ctx.moveTo(fx + fR, fy); ctx.arc(fx, fy, fR, 0, Math.PI * 2);
    // bridge over the nose, arm back to the ear
    ctx.moveTo(ex + R, ey - 0.02*r); ctx.lineTo(fx - fR, fy - 0.02*r);
    ctx.moveTo(ex - R, ey - 0.03*r); ctx.lineTo(0.30*r, -0.34*r);
  };
  shape(); ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 0.125*r; ctx.stroke();
  shape(); ctx.strokeStyle = item.color; ctx.lineWidth = 0.062*r; ctx.stroke();
  // glint on the lens
  ctx.beginPath(); ctx.arc(ex, ey, R * 0.74, Math.PI * 1.05, Math.PI * 1.35);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 0.035*r; ctx.stroke();
}

// Band around the neck — drawn clipped to the body
function scarfCurve(ctx, r) {
  ctx.beginPath();
  ctx.moveTo(-0.18*r, -0.84*r);
  ctx.quadraticCurveTo(0.16*r, -0.05*r, 0.22*r, 0.74*r);
}
function drawScarfBand(ctx, item, r) {
  scarfCurve(ctx, r);
  ctx.lineCap = 'butt';
  ctx.strokeStyle = shade(item.color, -0.3); ctx.lineWidth = 0.27*r; ctx.stroke();
  scarfCurve(ctx, r);
  ctx.strokeStyle = item.color; ctx.lineWidth = 0.20*r; ctx.stroke();
  scarfCurve(ctx, r);
  ctx.setLineDash([0.07*r, 0.13*r]);
  ctx.strokeStyle = item.color2 || '#fff'; ctx.lineWidth = 0.20*r; ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineCap = 'round';
}
function drawScarfKnot(ctx, item, r) {
  const c = item.color, dark = shade(c, -0.3);
  ctx.fillStyle = c; ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1, 0.035*r);
  // two tails hanging from the knot
  for (const [a, len] of [[0.5, 0.36], [0.05, 0.30]]) {
    ctx.save(); ctx.translate(0.15*r, 0.24*r); ctx.rotate(a);
    rrect(ctx, -0.07*r, 0, 0.14*r, len*r, 0.04*r); ctx.fill(); ctx.stroke();
    ctx.fillStyle = item.color2 || '#fff';
    ctx.fillRect(-0.07*r, (len - 0.10)*r, 0.14*r, 0.05*r);
    ctx.fillStyle = c;
    ctx.restore();
  }
  oval(ctx, 0.15*r, 0.24*r, 0.10*r, 0.09*r); ctx.fill(); ctx.stroke();
}

function drawCostumeBehind(ctx, item, r) {
  ctx.save();
  if (item.id === 'vily') {
    ctx.translate(-0.30*r, -0.50*r);
    ctx.fillStyle = 'rgba(226,190,255,0.75)';
    ctx.strokeStyle = 'rgba(170,110,220,0.8)'; ctx.lineWidth = Math.max(1, 0.035*r);
    oval(ctx, -0.22*r, -0.42*r, 0.50*r, 0.26*r, 0.95); ctx.fill(); ctx.stroke();
    oval(ctx, 0.20*r, -0.44*r, 0.50*r, 0.24*r, -1.05); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    oval(ctx, -0.30*r, -0.56*r, 0.07*r, 0.07*r); ctx.fill();
    oval(ctx, 0.30*r, -0.58*r, 0.06*r, 0.06*r); ctx.fill();
  } else if (item.id === 'cmelak') {
    ctx.translate(-0.35*r, -0.58*r);
    ctx.fillStyle = 'rgba(214,236,255,0.8)';
    ctx.strokeStyle = 'rgba(120,170,215,0.9)'; ctx.lineWidth = Math.max(1, 0.035*r);
    oval(ctx, -0.14*r, -0.24*r, 0.34*r, 0.18*r, 1.0); ctx.fill(); ctx.stroke();
    oval(ctx, 0.14*r, -0.26*r, 0.34*r, 0.17*r, -1.1); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

// Bee stripes — inside the body clip, on the back half only
function drawCostumeOnBody(ctx, item, r) {
  if (item.id !== 'cmelak') return;
  const cols = ['#4A3B33', '#FFD75E', '#4A3B33', '#FFD75E', '#4A3B33'];
  ctx.globalAlpha = 0.9;
  cols.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect((-1.06 + i * 0.19) * r, -r, 0.19 * r + 0.5, 2 * r);
  });
  ctx.globalAlpha = 1;
}

function rrect(ctx, x, y, w, h, rad) {
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

// ───────────────────────────────────────────────────────────── front view
// Sitting mascot nibbling a sunflower seed (title screen, landing page).
// Centred on (0,0); r ≈ half the height. t in seconds.

function frontBodyPath(ctx, r) {
  ctx.beginPath();
  ctx.moveTo(0, -1.0*r);
  ctx.bezierCurveTo( 0.58*r, -1.0*r,  0.84*r, -0.52*r,  0.92*r,  0.05*r);
  ctx.bezierCurveTo( 1.00*r,  0.62*r,  0.70*r,  1.0*r,  0,       1.0*r);
  ctx.bezierCurveTo(-0.70*r,  1.0*r,  -1.00*r,  0.62*r, -0.92*r,  0.05*r);
  ctx.bezierCurveTo(-0.84*r, -0.52*r, -0.58*r, -1.0*r,  0,      -1.0*r);
  ctx.closePath();
}

export function drawHamsterFront(ctx, v, r, t = 0, { seed = true, shadow = true } = {}) {
  const lw = Math.max(1.2, r * 0.035);
  const breathe = Math.sin(t * 2.2) * 0.012;
  const nib = Math.sin(t * 13) * (Math.sin(t * 1.3) > -0.2 ? 1 : 0); // nibbling in bursts
  const blink = (t % 3.4) < 0.14;
  const earWig = Math.max(0, Math.sin(t * 0.9 - 1)) ** 8 * Math.sin(t * 30) * 0.12;
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  // Shadow
  if (shadow) { oval(ctx, 0, 1.0*r, 0.78*r, 0.10*r); ctx.fillStyle = 'rgba(150,90,60,0.18)'; ctx.fill(); }

  ctx.translate(0, r); ctx.scale(1 - breathe, 1 + breathe); ctx.translate(0, -r);

  // Feet tips
  ctx.fillStyle = v.ear; ctx.strokeStyle = v.line; ctx.lineWidth = lw;
  for (const d of [-1, 1]) { oval(ctx, d*0.40*r, 0.965*r, 0.20*r, 0.075*r); ctx.fill(); ctx.stroke(); }

  // Small ears close to the head
  for (const d of [-1, 1]) {
    ctx.save(); ctx.translate(d*0.52*r, -0.80*r); ctx.rotate(d * earWig);
    oval(ctx, 0, 0, 0.18*r, 0.18*r); ctx.fillStyle = v.fur; ctx.fill();
    ctx.strokeStyle = v.line; ctx.lineWidth = lw; ctx.stroke();
    oval(ctx, 0, 0.01*r, 0.10*r, 0.105*r); ctx.fillStyle = v.ear; ctx.fill();
    ctx.restore();
  }

  // Body
  frontBodyPath(ctx, r);
  const g = ctx.createLinearGradient(0, -r, 0, 0.2*r);
  g.addColorStop(0, v.furTop); g.addColorStop(1, v.fur);
  ctx.fillStyle = g; ctx.fill();
  ctx.save();
  frontBodyPath(ctx, r); ctx.clip();
  // lighter band, then white cheeks + belly
  for (const [grow, col] of [[0.06, v.band], [0, v.belly]]) {
    ctx.fillStyle = col;
    oval(ctx, 0, 0.62*r, (0.62 + grow)*r, (0.60 + grow)*r); ctx.fill();
    oval(ctx, -0.44*r, -0.04*r, (0.42 + grow)*r, (0.33 + grow)*r, -0.15); ctx.fill();
    oval(ctx,  0.44*r, -0.04*r, (0.42 + grow)*r, (0.33 + grow)*r,  0.15); ctx.fill();
    oval(ctx, 0, -0.06*r, (0.26 + grow)*r, (0.24 + grow)*r); ctx.fill();
  }
  // Thin dorsal stripe coming over the top of the head
  ctx.beginPath(); ctx.moveTo(0, -1.02*r); ctx.lineTo(0, -0.66*r);
  ctx.strokeStyle = v.stripe; ctx.lineWidth = 0.06*r; ctx.stroke();
  ctx.restore();
  frontBodyPath(ctx, r); ctx.strokeStyle = v.line; ctx.lineWidth = lw; ctx.stroke();

  // Blush
  ctx.fillStyle = v.blush;
  for (const d of [-1, 1]) { oval(ctx, d*0.56*r, -0.04*r, 0.15*r, 0.095*r); ctx.fill(); }

  // Eyes
  for (const d of [-1, 1]) {
    const ex = d * 0.35 * r, ey = -0.36 * r;
    if (blink) {
      ctx.beginPath(); ctx.arc(ex, ey - 0.03*r, 0.11*r, 0.15*Math.PI, 0.85*Math.PI);
      ctx.strokeStyle = EYE; ctx.lineWidth = 0.045*r; ctx.stroke();
    } else {
      oval(ctx, ex, ey, 0.135*r, 0.155*r); ctx.fillStyle = EYE; ctx.fill();
      oval(ctx, ex + 0.04*r, ey - 0.055*r, 0.052*r, 0.052*r); ctx.fillStyle = '#fff'; ctx.fill();
      oval(ctx, ex - 0.045*r, ey + 0.06*r, 0.025*r, 0.025*r); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill();
    }
  }

  // Whiskers
  ctx.strokeStyle = 'rgba(120,95,85,0.35)'; ctx.lineWidth = Math.max(1, 0.012*r);
  for (const d of [-1, 1]) for (const k of [-1, 0, 1]) {
    ctx.beginPath(); ctx.moveTo(d*0.30*r, (-0.10 + k*0.03)*r);
    ctx.lineTo(d*0.78*r, (-0.14 + k*0.10)*r); ctx.stroke();
  }

  // Nose + mouth
  oval(ctx, 0, -0.17*r, 0.055*r, 0.042*r); ctx.fillStyle = NOSE; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-0.09*r, -0.07*r); ctx.quadraticCurveTo(-0.04*r, -0.03*r, 0, -0.11*r);
  ctx.quadraticCurveTo(0.04*r, -0.03*r, 0.09*r, -0.07*r);
  ctx.strokeStyle = 'rgba(110,80,70,0.75)'; ctx.lineWidth = Math.max(1, 0.022*r); ctx.stroke();

  // Sunflower seed held in two little paws
  if (seed) {
    const sy = (0.25 + nib * 0.012) * r;
    ctx.save(); ctx.translate(0, sy); ctx.rotate(0.10 + nib * 0.03);
    drawIcon(ctx, 'seed', 0, 0, 0.60*r);
    ctx.restore();
    ctx.fillStyle = v.band; ctx.strokeStyle = v.line; ctx.lineWidth = lw * 0.9;
    for (const d of [-1, 1]) { oval(ctx, d*0.21*r, sy + 0.14*r, 0.115*r, 0.085*r, d*0.55); ctx.fill(); ctx.stroke(); }
  }

  ctx.restore();
}

// Self-animating mascot on a <canvas>. Returns a stop() function.
export function mountMascot(canvas, variant = VARIANTS[0]) {
  let raf = 0;
  const ctx = canvas.getContext('2d');
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    const t = now / 1000;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const r = Math.min(w / 2.1, h / 2.5);
    ctx.translate(w / 2, h / 2 + r * 0.1 - Math.abs(Math.sin(t * 1.6)) * r * 0.035);
    drawHamsterFront(ctx, variant, r, t);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
