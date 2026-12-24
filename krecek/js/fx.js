// Juice: particles, floating texts, screen shake
import { drawIcon } from './icons.js';

const TAU = Math.PI * 2;

export class Fx {
  constructor() {
    this.parts = [];
    this.texts = [];
    this.shakeT = 0; this.shakeAmp = 0;
    this.quiet = false;   // simulation: skip everything
  }

  _add(p) { if (!this.quiet && this.parts.length < 260) this.parts.push(p); }

  // little dust clouds on the floor
  dust(x, y, n = 5, u = 1, col = 'rgba(255,247,232,0.5)') {
    for (let i = 0; i < n; i++) {
      const a = Math.PI + Math.random() * Math.PI;
      this._add({ kind: 'puff', x: x + (Math.random() - 0.5) * 16 * u, y, vx: Math.cos(a) * 46 * u, vy: Math.sin(a) * 22 * u - 10 * u,
        life: 0.5 + Math.random() * 0.25, age: 0, size: (5 + Math.random() * 5) * u, col, grow: 14 * u });
    }
  }
  sparkle(x, y, n = 10, u = 1, col = '#FFD75E') {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, sp = (40 + Math.random() * 120) * u;
      this._add({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40 * u, g: 160 * u,
        life: 0.6 + Math.random() * 0.5, age: 0, size: (4 + Math.random() * 5) * u, col: i % 3 ? col : '#FFFFFF', rot: Math.random() * TAU });
    }
  }
  icons(name, x, y, n = 4, u = 1, spread = 90) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, sp = (0.5 + Math.random()) * spread * u;
      this._add({ kind: 'icon', name, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 220 * u,
        life: 0.8 + Math.random() * 0.4, age: 0, size: (13 + Math.random() * 6) * u, rot: (Math.random() - 0.5) * 0.8, vr: (Math.random() - 0.5) * 6 });
    }
  }
  zzz(x, y, u = 1) {
    this._add({ kind: 'text', str: 'z', x, y, vx: 14 * u, vy: -26 * u, life: 1.5, age: 0, size: 15 * u, col: '#7C8BC4', wob: Math.random() * 6 });
  }
  drops(x, y, n = 2, u = 1, col = '#8CCBF2') {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.8;
      this._add({ kind: 'drop', x, y, vx: Math.cos(a) * 60 * u, vy: Math.sin(a) * 70 * u, g: 300 * u, life: 0.5, age: 0, size: 3.2 * u, col });
    }
  }
  bubbles(x, y, n = 6, u = 1) {
    for (let i = 0; i < n; i++) {
      this._add({ kind: 'bubble', x: x + (Math.random() - 0.5) * 40 * u, y: y + (Math.random() - 0.5) * 20 * u, vx: (Math.random() - 0.5) * 30 * u, vy: -(20 + Math.random() * 50) * u,
        life: 0.8 + Math.random() * 0.8, age: 0, size: (4 + Math.random() * 7) * u });
    }
  }
  confetti(x, y, n = 30, u = 1) {
    const cols = ['#F2679B', '#FFC83D', '#6FC3EE', '#7CCB6B', '#B79AE0'];
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, sp = (120 + Math.random() * 260) * u;
      this._add({ kind: 'conf', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 420 * u, life: 1.3 + Math.random() * 0.6, age: 0,
        size: (5 + Math.random() * 4) * u, col: cols[i % cols.length], rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 14 });
    }
  }
  ring(x, y, u = 1, col = 'rgba(255,255,255,0.9)') {
    this._add({ kind: 'ring', x, y, vx: 0, vy: 0, life: 0.4, age: 0, size: 12 * u, grow: 130 * u, col });
  }

  // bouncy pop-up text ("+1", "3× série!")
  // rise: how far it floats up over its life
  text(x, y, str, { col = '#C2255C', size = 20, life = 1.1, icon = null, rise = 46, placement = null } = {}) {
    if (this.quiet) return;
    this.texts.push({ x, y, str, col, size, life, age: 0, icon, rise, placement });
  }

  shake(amp = 6, t = 0.3) { if (!this.quiet) { this.shakeAmp = Math.max(this.shakeAmp, amp); this.shakeT = Math.max(this.shakeT, t); } }

  // tiny bits of seed shell falling from a nibbling hamster
  crumbs(x, y, n = 2, u = 1) {
    for (let i = 0; i < n; i++) {
      this._add({ kind: 'conf', x: x + (Math.random() - 0.5) * 10 * u, y, vx: (Math.random() - 0.5) * 50 * u, vy: -(10 + Math.random() * 30) * u, g: 380 * u,
        life: 0.45 + Math.random() * 0.2, age: 0, size: (2.2 + Math.random() * 1.6) * u, col: i % 2 ? '#4A3B33' : '#E9DCC6', rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 16 });
    }
  }
  update(dt) {
    for (const p of this.parts) {
      p.age += dt;
      if (p.g) p.vy += p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.vr) p.rot += p.vr * dt;
      if (p.kind === 'puff') { p.vx *= 1 - 3 * dt; p.vy *= 1 - 3 * dt; }
    }
    this.parts = this.parts.filter(p => p.age < p.life);
    for (const t of this.texts) t.age += dt;
    this.texts = this.texts.filter(t => t.age < t.life);
    if (this.shakeT > 0) { this.shakeT -= dt; if (this.shakeT <= 0) this.shakeAmp = 0; }
  }

  offset() {
    if (this.shakeT <= 0) return { x: 0, y: 0 };
    const k = this.shakeAmp * Math.min(1, this.shakeT * 4);
    return { x: (Math.random() - 0.5) * 2 * k, y: (Math.random() - 0.5) * 2 * k };
  }

  draw(ctx, font) {
    for (const p of this.parts) {
      const k = p.age / p.life;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - k * k);
      if (p.kind === 'puff') {
        ctx.fillStyle = p.col;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size + p.grow * k, 0, TAU); ctx.fill();
      } else if (p.kind === 'spark') {
        ctx.translate(p.x, p.y); ctx.rotate(p.rot + k * 3);
        const r = p.size * (1 - k * 0.5);
        ctx.fillStyle = p.col;
        ctx.beginPath();
        ctx.moveTo(0, -r); ctx.quadraticCurveTo(0, 0, r, 0); ctx.quadraticCurveTo(0, 0, 0, r);
        ctx.quadraticCurveTo(0, 0, -r, 0); ctx.quadraticCurveTo(0, 0, 0, -r); ctx.fill();
      } else if (p.kind === 'icon') {
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        drawIcon(ctx, p.name, 0, 0, p.size);
      } else if (p.kind === 'text') {
        ctx.font = `900 ${Math.round(p.size * (0.8 + k * 0.7))}px ${font}`;
        ctx.fillStyle = p.col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(p.str, p.x + Math.sin(p.age * 4 + p.wob) * 4, p.y);
      } else if (p.kind === 'drop') {
        ctx.fillStyle = p.col;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill();
      } else if (p.kind === 'bubble') {
        ctx.strokeStyle = 'rgba(140,190,225,0.9)'; ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(p.x + Math.sin(p.age * 5 + p.size) * 3, p.y, p.size, 0, TAU); ctx.fill(); ctx.stroke();
      } else if (p.kind === 'conf') {
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.col; ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      } else if (p.kind === 'ring') {
        ctx.strokeStyle = p.col; ctx.lineWidth = 4 * (1 - k);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size + p.grow * k, 0, TAU); ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawTexts(ctx, font, W, place) {
    for (const t of this.texts) {
      const k = t.age / t.life;
      // pop in with an overshoot, float up, fade
      const s = k < 0.18 ? 0.4 + (k / 0.18) * 0.85 : k < 0.3 ? 1.25 - ((k - 0.18) / 0.12) * 0.25 : 1;
      const fs = Math.round(t.size * s);
      ctx.save();
      ctx.globalAlpha = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1;
      ctx.font = `900 ${fs}px ${font}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const tw = ctx.measureText(t.str).width + (t.icon ? fs * 1.15 : 0);
      let x = Math.max(tw / 2 + 6, Math.min(W - tw / 2 - 6, t.x)), y = t.y - k * t.rise;
      const stroke = Math.max(4, fs * 0.28);
      if (t.placement && place) {
        const w = tw + stroke + 4, h = fs * 1.1 + stroke;
        const pos = place(t, { x: x - w / 2, y: y - h / 2, w, h });
        if (!pos) { ctx.restore(); continue; }
        x = pos.x + w / 2; y = pos.y + h / 2;
      }
      const tx = x + (t.icon ? fs * 0.55 : 0);
      ctx.lineJoin = 'round'; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = stroke;
      ctx.strokeText(t.str, tx, y);
      ctx.fillStyle = t.col; ctx.fillText(t.str, tx, y);
      if (t.icon) drawIcon(ctx, t.icon, x - tw / 2 + fs * 0.5, y, fs * 1.05);
      ctx.restore();
    }
  }
}
