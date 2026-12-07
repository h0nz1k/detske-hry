// Hamster entity: AI, drawing, grab/release

export const HAMSTER_NAMES = [
  'Pepiček','Šmíša','Bubli','Kulička','Chŷupka','Močálek',
  'Fuzík','Puntík','Mrněk','Flíček','Bambulka','Pampuška',
  'Křupka','Šedivák','Zlatoušek','Bílásek','Mazlík','Chlupatec',
  'Mrousek','Duňásek',
];

export const VARIANTS = [
  { id:'classic',   name:'Šedohnědý',   fur:'#8B7355', belly:'#F5F0E8', stripe:'#3D2B1F', ear:'#D4A0A0', blush:'rgba(255,140,140,0.35)' },
  { id:'sapphire',  name:'Safírový',    fur:'#6B8FA8', belly:'#E8EEF4', stripe:'#3A5068', ear:'#B0A0C8', blush:'rgba(160,140,210,0.35)' },
  { id:'pearl',     name:'Perleťový',   fur:'#D8D0C8', belly:'#F8F5F0', stripe:'#888080', ear:'#E0B8C8', blush:'rgba(255,160,180,0.35)' },
  { id:'mandarin',  name:'Mandarinkový',fur:'#D8886A', belly:'#FFF5EC', stripe:'#7A3820', ear:'#E8A0A0', blush:'rgba(255,120,120,0.35)' },
];

const BASE_SPEED = 68; // px/s

export class Hamster {
  constructor(id, x, y, canvasW, canvasH, speedMult, variant, name) {
    this.id = id;
    this.x = x; this.y = y;
    this.vx = 0; this.vy = 0;
    this.variant  = variant || VARIANTS[id % VARIANTS.length];
    this.name     = name   || HAMSTER_NAMES[id % HAMSTER_NAMES.length];
    this.angle    = Math.random() * Math.PI * 2;  // current facing angle
    this.facingRight = true;
    this.state    = 'wander';
    this.stateTimer = 1 + Math.random() * 2;
    this.targetX  = x; this.targetY = y;
    this.speed    = BASE_SPEED * speedMult;
    this.bouncePhase = Math.random() * Math.PI * 2;
    this.sniffPhase  = 0;
    this.footPhase   = Math.random() * Math.PI * 2;
    this.wiggle   = 0;
    this.inHouse  = null;
    this.tunnelData  = null;
    this.radius   = 26;
    this.peekTimer   = 0;
    this.homeEscapeTimer = 0;
    this.escapedCooldown = 0;
    this.cW = canvasW;
    this.cH = canvasH;
    this.hudH = 60;
    this._pick(false);
  }

  get _bounds() {
    const r = this.radius + 12, h = this.hudH;
    return { minX: r, maxX: this.cW - r, minY: h + r, maxY: this.cH - r };
  }

  _pick(fast) {
    const b = this._bounds;
    if (fast) {
      this.targetX = b.minX + Math.random() * (b.maxX - b.minX);
      this.targetY = b.minY + Math.random() * (b.maxY - b.minY);
    } else {
      const range = 140;
      this.targetX = Math.max(b.minX, Math.min(b.maxX, this.x + (Math.random()-0.5)*range*2));
      this.targetY = Math.max(b.minY, Math.min(b.maxY, this.y + (Math.random()-0.5)*range*2));
    }
  }

  _clamp() {
    const b = this._bounds;
    this.x = Math.max(b.minX, Math.min(b.maxX, this.x));
    this.y = Math.max(b.minY, Math.min(b.maxY, this.y));
  }

  update(dt, structures, home, activePowerUp, hasLid, lidOpen) {
    if (this.escapedCooldown > 0) this.escapedCooldown -= dt;

    if (this.state === 'home') {
      if (hasLid && lidOpen) {
        this.homeEscapeTimer += dt;
        if (this.homeEscapeTimer > 2.6) {
          this.homeEscapeTimer = 0;
          this.state = 'wander';
          this.escapedCooldown = 3;
          this._pick(true);
          this.stateTimer = 1 + Math.random() * 2;
        }
      } else {
        this.homeEscapeTimer = 0;
      }
      return;
    }
    if (this.state === 'grabbed') {
      this.bouncePhase += dt * 10;
      return;
    }

    this.bouncePhase += dt * (this.state === 'run' ? 16 : 10);
    this.footPhase   += dt * (this.state === 'run' ? 14 : 8);
    this.stateTimer  -= dt;

    // Apply power-up overrides
    let speedMult = 1.0;
    if (activePowerUp) {
      if (activePowerUp.type === 'slowmo')  speedMult = 0.3;
      if (activePowerUp.type === 'freeze')  speedMult = 0;
      if (activePowerUp.type === 'bait' && activePowerUp.target) {
        this.targetX = activePowerUp.target.x;
        this.targetY = activePowerUp.target.y;
        if (this.state !== 'grabbed') this.state = 'wander';
      }
      if (activePowerUp.type === 'magnet' && activePowerUp.nearestId === this.id) {
        this.targetX = activePowerUp.cursorX;
        this.targetY = activePowerUp.cursorY;
        if (this.state !== 'grabbed') this.state = 'wander';
      }
    }

    // ----- State handling -----
    if (this.state === 'in_tube') {
      this._updateTube(dt * speedMult);
      return;
    }

    if (this.state === 'hiding') {
      this.sniffPhase += dt * 3;
      if (this.peekTimer > 0) this.peekTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'wander'; this.inHouse = null;
        this._pick(false); this.stateTimer = 1 + Math.random() * 2;
      }
      return;
    }

    if (this.state === 'in_wheel') {
      if (this.stateTimer <= 0) {
        this.state = 'wander'; this._pick(false);
        this.stateTimer = 1 + Math.random() * 2;
      }
      return;
    }

    // Check structure interactions
    if (this.escapedCooldown <= 0) {
      for (const s of structures) {
        if (s.type === 'house') {
          const dx = this.x - s.px, dy = this.y - s.py;
          if (dx*dx + dy*dy < s.r*s.r && Math.random() < dt * 0.35) {
            this.state = 'hiding'; this.inHouse = s;
            this.x = s.px; this.y = s.py;
            this.stateTimer = 3.5 + Math.random() * 4; return;
          }
        }
        if (s.type === 'tube') {
          const dx1 = this.x - s.px1, dy1 = this.y - s.py1;
          if (dx1*dx1 + dy1*dy1 < s.r*s.r && Math.random() < dt * 0.55) {
            this.state = 'in_tube';
            this.tunnelData = { tube: s, progress: 0, fromEnd: 1 }; return;
          }
          const dx2 = this.x - s.px2, dy2 = this.y - s.py2;
          if (dx2*dx2 + dy2*dy2 < s.r*s.r && Math.random() < dt * 0.55) {
            this.state = 'in_tube';
            this.tunnelData = { tube: s, progress: 0, fromEnd: 2 }; return;
          }
        }
        if (s.type === 'wheel' && this.state === 'wander') {
          const dx = this.x - s.px, dy = this.y - s.py;
          if (dx*dx + dy*dy < (s.r*2.0)*(s.r*2.0) && Math.random() < dt * 0.18) {
            this.state = 'in_wheel';
            this.x = s.px; this.y = s.py;
            this.stateTimer = 2 + Math.random() * 3; return;
          }
        }
      }
    }

    if (this.state === 'wander' || this.state === 'run') {
      this._updateMove(dt, speedMult * (this.state === 'run' ? 2.1 : 1.0));
    } else if (this.state === 'sniff') {
      this.sniffPhase += dt * 3;
      if (this.stateTimer <= 0) {
        if (Math.random() < 0.25) {
          this.state = 'run'; this._pick(true);
          this.stateTimer = 2.5 + Math.random() * 2;
        } else {
          this.state = 'wander'; this._pick(false);
          this.stateTimer = 1.5 + Math.random() * 2;
        }
      }
    }
  }

  _updateMove(dt, speedMult) {
    const dx = this.targetX - this.x, dy = this.targetY - this.y;
    const dist = Math.sqrt(dx*dx + dy*dy);
    if (dist < 8) {
      this.vx = 0; this.vy = 0;
      if (this.state === 'run') {
        this.state = 'sniff'; this.stateTimer = 0.5 + Math.random();
      } else if (this.stateTimer <= 0) {
        if (Math.random() < 0.4) {
          this.state = 'sniff'; this.stateTimer = 0.5 + Math.random() * 1.5;
        } else {
          this._pick(false); this.stateTimer = 1.5 + Math.random() * 2;
        }
      }
    } else {
      const spd = this.speed * speedMult;
      this.vx = (dx / dist) * spd;
      this.vy = (dy / dist) * spd;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.angle = Math.atan2(dy, dx);
      this.facingRight = dx >= 0;
      this._clamp();
    }
  }

  _updateTube(dt) {
    const td = this.tunnelData;
    if (!td) { this.state = 'wander'; return; }
    const travelTime = Math.max(0.5, td.tube.length / (this.speed * 1.5));
    td.progress += dt / travelTime;
    if (td.progress >= 1) {
      if (td.fromEnd === 1) { this.x = td.tube.px2; this.y = td.tube.py2; }
      else                  { this.x = td.tube.px1; this.y = td.tube.py1; }
      this.state = 'wander'; this.tunnelData = null;
      this.escapedCooldown = 1.5;
      this._pick(false); this.stateTimer = 1;
    }
  }

  grab(x, y) {
    this.state = 'grabbed';
    this.x = x; this.y = y;
    this.inHouse = null; this.tunnelData = null;
    this.wiggle = 0;
  }

  drag(x, y) {
    if (this.state !== 'grabbed') return;
    this.x = x; this.y = y;
  }

  release(x, y, home) {
    if (x >= home.x && x <= home.x + home.w && y >= home.y && y <= home.y + home.h) {
      this.state = 'home';
      this.x = home.x + home.w * 0.5 + (Math.random()-0.5) * home.w * 0.4;
      this.y = home.y + home.h * 0.7  + (Math.random()-0.5) * home.h * 0.15;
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
    if (this.state === 'hiding') this.peekTimer = 2.0;
  }

  isVisible() {
    if (this.state === 'in_tube') return false;
    if (this.state === 'hiding' && this.peekTimer <= 0) return false;
    return true;
  }

  isGrabbable() {
    return this.isVisible() && this.state !== 'home';
  }

  containsPoint(px, py) {
    if (!this.isGrabbable()) return false;
    const dx = px - this.x, dy = py - this.y;
    return dx*dx + dy*dy <= (this.radius + 12) * (this.radius + 12);
  }

  // ------------------------------------------------------------------ drawing

  draw(ctx, outfit) {
    if (!this.isVisible()) return;
    ctx.save();
    ctx.translate(this.x, this.y);

    // Vertical bounce
    let bounce = 0;
    if (this.state === 'grabbed') bounce = Math.sin(Date.now() * 0.025) * 5;
    else if (this.state === 'wander' || this.state === 'run') bounce = Math.sin(this.bouncePhase) * 2.5;
    ctx.translate(0, bounce);

    // Horizontal flip for facing direction
    if (!this.facingRight) ctx.scale(-1, 1);

    // Slight tilt when grabbed
    if (this.state === 'grabbed') ctx.rotate(Math.sin(Date.now() * 0.018) * 0.18);

    this._drawBody(ctx, outfit);
    ctx.restore();
  }

  _drawBody(ctx, outfit) {
    const v = this.variant;
    const r = this.radius;

    // --- Costume behind body (wings etc.) ---
    if (outfit && outfit.costume) this._drawCostumeBehind(ctx, outfit.costume, r);

    // Body ellipse
    ctx.beginPath();
    ctx.ellipse(-r*0.08, r*0.08, r*1.18, r*0.78, 0, 0, Math.PI*2);
    ctx.fillStyle = v.fur;
    ctx.fill();

    // Dorsal stripe
    ctx.beginPath();
    ctx.moveTo(r*0.55, -r*0.68);
    ctx.quadraticCurveTo(0, -r*0.82, -r*0.75, -r*0.68);
    ctx.quadraticCurveTo(-r*1.1, -r*0.42, -r*1.08, -r*0.08);
    ctx.lineWidth = r*0.22;
    ctx.strokeStyle = v.stripe;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Belly patch
    ctx.beginPath();
    ctx.ellipse(r*0.1, r*0.32, r*0.62, r*0.47, 0, 0, Math.PI*2);
    ctx.fillStyle = v.belly;
    ctx.fill();

    // Head circle
    ctx.beginPath();
    ctx.arc(r*0.72, 0, r*0.68, 0, Math.PI*2);
    ctx.fillStyle = v.fur;
    ctx.fill();

    // Left ear
    ctx.beginPath();
    ctx.arc(r*0.52, -r*0.62, r*0.29, 0, Math.PI*2);
    ctx.fillStyle = v.fur; ctx.fill();
    ctx.beginPath();
    ctx.arc(r*0.52, -r*0.62, r*0.17, 0, Math.PI*2);
    ctx.fillStyle = v.ear; ctx.fill();

    // Right ear
    ctx.beginPath();
    ctx.arc(r*1.0, -r*0.62, r*0.29, 0, Math.PI*2);
    ctx.fillStyle = v.fur; ctx.fill();
    ctx.beginPath();
    ctx.arc(r*1.0, -r*0.62, r*0.17, 0, Math.PI*2);
    ctx.fillStyle = v.ear; ctx.fill();

    // White cheek pouch
    ctx.beginPath();
    ctx.arc(r*0.72, r*0.18, r*0.4, 0, Math.PI*2);
    ctx.fillStyle = 'rgba(255,255,245,0.55)';
    ctx.fill();

    // Blush
    ctx.beginPath();
    ctx.arc(r*0.62, r*0.22, r*0.22, 0, Math.PI*2);
    ctx.fillStyle = v.blush;
    ctx.fill();

    // Eye
    ctx.beginPath();
    ctx.arc(r*0.88, -r*0.1, r*0.145, 0, Math.PI*2);
    ctx.fillStyle = '#1A1A1A'; ctx.fill();
    // Eye shine
    ctx.beginPath();
    ctx.arc(r*0.92, -r*0.14, r*0.065, 0, Math.PI*2);
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill();

    // Nose
    ctx.beginPath();
    ctx.ellipse(r*1.3, r*0.06, r*0.1, r*0.072, 0, 0, Math.PI*2);
    ctx.fillStyle = '#FF9999'; ctx.fill();

    // Feet
    const fp = Math.sin(this.footPhase);
    const fp2 = Math.sin(this.footPhase + Math.PI);
    ctx.fillStyle = v.ear;
    this._oval(ctx, r*0.28, r*0.8  + fp*r*0.1,  r*0.22, r*0.13);
    this._oval(ctx, r*0.65, r*0.8  + fp2*r*0.1, r*0.22, r*0.13);
    this._oval(ctx, -r*0.18, r*0.8 + fp2*r*0.1, r*0.24, r*0.14);
    this._oval(ctx, -r*0.55, r*0.8 + fp*r*0.1,  r*0.24, r*0.14);

    // Short tail stub
    ctx.beginPath();
    ctx.arc(-r*1.08, -r*0.04, r*0.13, 0, Math.PI*2);
    ctx.fillStyle = v.belly; ctx.fill();

    // --- Outfits on top ---
    if (outfit) {
      if (outfit.hat)     this._drawHat(ctx, outfit.hat, r);
      if (outfit.bow)     this._drawBow(ctx, outfit.bow, r);
      if (outfit.glasses) this._drawGlasses(ctx, outfit.glasses, r);
      if (outfit.scarf)   this._drawScarf(ctx, outfit.scarf, r);
    }
  }

  _oval(ctx, cx, cy, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI*2);
    ctx.fill();
  }

  _drawHat(ctx, item, r) {
    ctx.save(); ctx.translate(r*0.75, -r*0.68);
    const c = item.color || '#4169E1';
    switch (item.id) {
      case 'cepice':
        ctx.beginPath();
        ctx.ellipse(0, r*0.02, r*0.52, r*0.14, 0, 0, Math.PI*2);
        ctx.fillStyle = '#fff'; ctx.fill();
        ctx.beginPath();
        ctx.ellipse(0, 0, r*0.44, r*0.38, 0, Math.PI, 0);
        ctx.fillStyle = c; ctx.fill();
        ctx.beginPath(); ctx.arc(0, -r*0.38, r*0.16, 0, Math.PI*2);
        ctx.fillStyle = '#fff'; ctx.fill();
        break;
      case 'korunka':
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.moveTo(-r*0.42, r*0.02); ctx.lineTo(-r*0.42,-r*0.38);
        ctx.lineTo(-r*0.21,-r*0.22); ctx.lineTo(0,-r*0.48);
        ctx.lineTo(r*0.21,-r*0.22); ctx.lineTo(r*0.42,-r*0.38);
        ctx.lineTo(r*0.42,r*0.02); ctx.closePath(); ctx.fill();
        ctx.strokeStyle='#E6A000'; ctx.lineWidth=1.5; ctx.stroke();
        // gems
        ctx.fillStyle='#FF4080';
        ctx.beginPath(); ctx.arc(0,-r*0.44,r*0.07,0,Math.PI*2); ctx.fill();
        break;
      case 'klobouk':
        ctx.fillStyle = c;
        ctx.fillRect(-r*0.48,-r*0.1,r*0.96,r*0.1);
        ctx.beginPath();
        ctx.moveTo(-r*0.24,-r*0.1); ctx.lineTo(-r*0.22,-r*0.65);
        ctx.lineTo(r*0.22,-r*0.65); ctx.lineTo(r*0.24,-r*0.1);
        ctx.closePath(); ctx.fill();
        // brim shade
        ctx.strokeStyle='rgba(0,0,0,0.3)'; ctx.lineWidth=1;
        ctx.strokeRect(-r*0.48,-r*0.1,r*0.96,r*0.1);
        break;
      case 'santa':
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.ellipse(0,0,r*0.5,r*0.14,0,0,Math.PI*2); ctx.fill();
        ctx.fillStyle = '#CC0000';
        ctx.beginPath();
        ctx.moveTo(-r*0.42,-r*0.02); ctx.quadraticCurveTo(-r*0.1,-r*0.65,r*0.2,-r*0.62);
        ctx.lineTo(r*0.18,-r*0.68); ctx.quadraticCurveTo(-r*0.08,-r*0.7,-r*0.42,-r*0.06);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(r*0.18,-r*0.68,r*0.12,0,Math.PI*2); ctx.fill();
        break;
      case 'klobouk_z':
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.ellipse(0,0,r*0.42,r*0.1,0,0,Math.PI*2); ctx.fill();
        ctx.fillRect(-r*0.3,-r*0.5,r*0.6,r*0.5);
        ctx.beginPath(); ctx.ellipse(0,-r*0.5,r*0.3,r*0.08,0,0,Math.PI*2); ctx.fill();
        break;
    }
    ctx.restore();
  }

  _drawBow(ctx, item, r) {
    // Bow sits on the left ear, below and left of hat
    ctx.save(); ctx.translate(r*0.52, -r*0.70);
    ctx.scale(0.75, 0.75);  // smaller so it doesn't crowd
    const c = item.color || '#FF69B4';
    if (item.id === 'hvezda') {
      ctx.fillStyle = c;
      ctx.beginPath();
      for (let i=0; i<10; i++) {
        const a = i*Math.PI/5 - Math.PI/2;
        const rad = i%2===0 ? r*0.28 : r*0.12;
        i===0 ? ctx.moveTo(Math.cos(a)*rad, Math.sin(a)*rad) : ctx.lineTo(Math.cos(a)*rad, Math.sin(a)*rad);
      }
      ctx.closePath(); ctx.fill();
    } else if (item.id === 'srdce') {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(0, r*0.1);
      ctx.bezierCurveTo(-r*0.3,-r*0.1,-r*0.4,r*0.22,0,r*0.3);
      ctx.bezierCurveTo(r*0.4,r*0.22,r*0.3,-r*0.1,0,r*0.1);
      ctx.fill();
    } else { // masle_ruzova etc.
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.ellipse(-r*0.22,0,r*0.22,r*0.12,-0.5,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(r*0.22,0,r*0.22,r*0.12,0.5,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(0,0,r*0.1,0,Math.PI*2); ctx.fill();
    }
    ctx.restore();
  }

  _drawGlasses(ctx, item, r) {
    ctx.save(); ctx.translate(r*0.95, -r*0.09);
    ctx.strokeStyle = item.color || '#8B4513';
    ctx.lineWidth = r*0.07;
    ctx.beginPath(); ctx.arc(r*0.17,0,r*0.15,0,Math.PI*2); ctx.stroke();
    ctx.beginPath(); ctx.arc(-r*0.17,0,r*0.15,0,Math.PI*2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-r*0.02,0); ctx.lineTo(r*0.02,0); ctx.stroke();
    ctx.restore();
  }

  _drawScarf(ctx, item, r) {
    // Scarf at the neck (junction of body and head)
    ctx.save(); ctx.translate(r*0.08, r*0.08);
    ctx.fillStyle = item.color || '#CC1111';
    ctx.beginPath(); ctx.ellipse(0,0,r*0.42,r*0.16,-0.1,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.rect(-r*0.09,-r*0.06,r*0.14,r*0.28); ctx.fill();
    ctx.restore();
  }

  _drawCostumeBehind(ctx, item, r) {
    if (item.id === 'vily') {
      ctx.save(); ctx.translate(-r*0.3,-r*0.15);
      ctx.fillStyle = 'rgba(220,180,255,0.55)';
      ctx.strokeStyle = 'rgba(190,100,240,0.4)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(-r*0.5,-r*0.1,r*0.52,r*0.3,-0.5,0,Math.PI*2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(-r*0.5,r*0.2,r*0.4,r*0.22,0.5,0,Math.PI*2);
      ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (item.id === 'cmelak') {
      // bee stripes
      ctx.save();
      for (let i=0; i<3; i++) {
        ctx.beginPath();
        ctx.ellipse(-r*0.3+i*r*0.32,r*0.08,r*0.1,r*0.52,0,0,Math.PI*2);
        ctx.fillStyle='rgba(20,20,20,0.3)'; ctx.fill();
      }
      // wings
      ctx.fillStyle='rgba(200,230,255,0.5)';
      ctx.beginPath(); ctx.ellipse(-r*0.1,-r*0.6,r*0.42,r*0.2,-0.3,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(r*0.3,-r*0.6,r*0.36,r*0.18,0.3,0,Math.PI*2); ctx.fill();
      ctx.restore();
    }
  }
}
