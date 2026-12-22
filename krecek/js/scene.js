// Things that live in the rooms (cat, robot vacuum, hamster ball, plush toys,
// pepper, crumbs) and the comic overlays (speech bubbles, cards, banners)
import { drawIcon } from './icons.js';
import { drawHamsterFront, VARIANTS } from './hamsterart.js';
import { FONT, roundRect } from './render.js';
import { TYPES } from './texts.js';

const TAU = Math.PI * 2;
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function shadow(ctx, cx, cy, rx, ry, a = 0.18) {
  ctx.fillStyle = `rgba(90,60,30,${a})`;
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.fill();
}

// ───── Sleeping cat ─────
// cat: { x, y, r, state: 'sleep'|'stir'|'awake', timer, mode, zone }
export function drawCat(ctx, c, u, t, showZone) {
  const r = c.r, awake = c.state === 'awake', stir = c.state === 'stir';
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (showZone > 0 && c.mode === 'zone') {
    // "quiet, please" circle while a hamster is being carried
    ctx.strokeStyle = `rgba(232,90,110,${0.55 * showZone})`; ctx.lineWidth = 3 * u;
    ctx.setLineDash([9 * u, 8 * u]); ctx.lineDashOffset = -t * 20;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, c.zone, c.zone * 0.72, 0, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = `rgba(232,90,110,${0.07 * showZone})`; ctx.fill();
  }
  shadow(ctx, c.x, c.y + r * 0.5, r * 1.3, r * 0.26);
  ctx.translate(c.x, c.y);
  const FUR = '#F2A85B', DARK = '#C97A2E', LIGHT = '#FFE2B8';
  const breathe = 1 + Math.sin(t * 1.6) * 0.025;
  // tail curled around the body
  ctx.strokeStyle = DARK; ctx.lineWidth = r * 0.30;
  const tw = awake ? Math.sin(t * 9) * 0.25 : Math.sin(t * 1.2) * 0.06;
  ctx.beginPath(); ctx.moveTo(r * 0.95, r * 0.05);
  ctx.bezierCurveTo(r * 1.55, r * (0.5 + tw), r * 0.5, r * (0.80 + tw * 0.5), -r * 0.25, r * 0.52); ctx.stroke();
  ctx.strokeStyle = FUR; ctx.lineWidth = r * 0.21; ctx.stroke();
  // body
  ctx.beginPath(); ctx.ellipse(r * 0.12, -r * 0.02, r * 1.05, r * 0.60 * breathe, 0, 0, TAU);
  ctx.fillStyle = FUR; ctx.fill(); ctx.strokeStyle = DARK; ctx.lineWidth = 2 * u; ctx.stroke();
  ctx.save(); ctx.clip();
  ctx.strokeStyle = 'rgba(201,122,46,0.75)'; ctx.lineWidth = r * 0.09;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.arc(r * (0.0 + i * 0.30), -r * 1.1, r * 0.85, Math.PI * 0.32, Math.PI * 0.68); ctx.stroke();
  }
  ctx.restore();
  // head: resting on the paws, lifted when awake
  const hx = -r * 0.78, hy = awake ? -r * 0.42 : stir ? -r * 0.06 : r * 0.06, hr = r * 0.50;
  ctx.fillStyle = LIGHT; ctx.strokeStyle = DARK; ctx.lineWidth = 1.6 * u;
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(hx + d * hr * 0.45 + r * 0.12, r * 0.44, hr * 0.34, hr * 0.20, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
  const twitch = stir ? Math.sin(t * 30) * 0.2 : 0;
  for (const d of [-1, 1]) {   // ears
    ctx.save(); ctx.translate(hx + d * hr * 0.62, hy - hr * 0.62); ctx.rotate(d * (0.35 + twitch));
    ctx.beginPath(); ctx.moveTo(-hr * 0.32, hr * 0.26); ctx.lineTo(0, -hr * 0.46); ctx.lineTo(hr * 0.32, hr * 0.26); ctx.closePath();
    ctx.fillStyle = FUR; ctx.fill(); ctx.strokeStyle = DARK; ctx.lineWidth = 2 * u; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-hr * 0.14, hr * 0.18); ctx.lineTo(0, -hr * 0.20); ctx.lineTo(hr * 0.14, hr * 0.18); ctx.closePath();
    ctx.fillStyle = '#F7B7C2'; ctx.fill();
    ctx.restore();
  }
  ctx.beginPath(); ctx.ellipse(hx, hy, hr, hr * 0.88, 0, 0, TAU);
  ctx.fillStyle = FUR; ctx.fill(); ctx.strokeStyle = DARK; ctx.lineWidth = 2 * u; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(hx, hy + hr * 0.36, hr * 0.50, hr * 0.36, 0, 0, TAU); ctx.fillStyle = LIGHT; ctx.fill();
  ctx.strokeStyle = 'rgba(201,122,46,0.8)'; ctx.lineWidth = hr * 0.09;
  for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(hx + k * hr * 0.2, hy - hr * 0.84); ctx.lineTo(hx + k * hr * 0.16, hy - hr * 0.52); ctx.stroke(); }
  // eyes
  ctx.strokeStyle = '#4A2E22'; ctx.lineWidth = hr * 0.09;
  for (const d of [-1, 1]) {
    const ex = hx + d * hr * 0.40, ey = hy - hr * 0.04;
    if (awake || (stir && d > 0 && Math.sin(t * 6) > 0)) {
      ctx.beginPath(); ctx.ellipse(ex, ey, hr * 0.17, hr * (awake ? 0.21 : 0.10), 0, 0, TAU); ctx.fillStyle = '#B7E07A'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(ex, ey, hr * 0.06, hr * (awake ? 0.16 : 0.08), 0, 0, TAU); ctx.fillStyle = '#2A1F1B'; ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(ex, ey - hr * 0.05, hr * 0.15, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    }
  }
  // nose, mouth, whiskers
  ctx.beginPath(); ctx.moveTo(hx - hr * 0.08, hy + hr * 0.20); ctx.lineTo(hx + hr * 0.08, hy + hr * 0.20); ctx.lineTo(hx, hy + hr * 0.30); ctx.closePath();
  ctx.fillStyle = '#F08CA8'; ctx.fill();
  ctx.lineWidth = hr * 0.06;
  ctx.beginPath(); ctx.moveTo(hx - hr * 0.16, hy + hr * 0.42); ctx.quadraticCurveTo(hx - hr * 0.06, hy + hr * 0.50, hx, hy + hr * 0.32);
  ctx.quadraticCurveTo(hx + hr * 0.06, hy + hr * 0.50, hx + hr * 0.16, hy + hr * 0.42); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = Math.max(1, hr * 0.035);
  for (const d of [-1, 1]) for (const k of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(hx + d * hr * 0.34, hy + hr * 0.34); ctx.lineTo(hx + d * hr * 1.05, hy + hr * (0.34 + k * 0.14)); ctx.stroke();
  }
  ctx.restore();
  // Zzz / ?! above the head
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (c.state === 'sleep') {
    ctx.fillStyle = '#7C8BC4';
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.5 + i / 3) % 1;
      ctx.globalAlpha = Math.sin(k * Math.PI);
      ctx.font = `900 ${Math.round((12 + k * 12) * u)}px ${FONT}`;
      ctx.fillText('z', c.x - r * 0.5 + k * r * 0.7, c.y - r * 0.7 - k * r * 0.9);
    }
  } else {
    const k = 1 + Math.sin(t * 14) * 0.1;
    ctx.font = `900 ${Math.round(30 * u * k)}px ${FONT}`;
    ctx.lineJoin = 'round'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 6 * u;
    const s = stir ? '?' : '!';
    ctx.strokeText(s, hx + c.x, c.y + hy - hr * 1.7); ctx.fillStyle = stir ? '#F2A33A' : '#E0344B'; ctx.fillText(s, hx + c.x, c.y + hy - hr * 1.7);
  }
  ctx.restore();
}

// ───── Robot vacuum "Vilda" ─────
// v: { x, y, r, ang, off, rider, mode }
export function drawVacuum(ctx, v, u, t) {
  const r = v.r;
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  shadow(ctx, v.x, v.y + r * 0.42, r * 1.05, r * 0.42);
  ctx.translate(v.x, v.y);
  const on = v.off <= 0;
  // spinning side brushes
  ctx.strokeStyle = '#F2A33A'; ctx.lineWidth = 2 * u;
  for (const d of [-1, 1]) for (let i = 0; i < 3; i++) {
    const a = (on ? t * 14 * d : 0) + i * TAU / 3;
    ctx.beginPath(); ctx.moveTo(d * r * 0.72, r * 0.30); ctx.lineTo(d * r * 0.72 + Math.cos(a) * r * 0.34, r * 0.30 + Math.sin(a) * r * 0.2); ctx.stroke();
  }
  const wob = on ? Math.sin(t * 22) * 0.6 * u : 0;
  ctx.translate(0, wob);
  // body: a chunky disc
  ctx.beginPath(); ctx.ellipse(0, r * 0.12, r, r * 0.66, 0, 0, TAU);
  ctx.fillStyle = '#9AA6B8'; ctx.fill(); ctx.strokeStyle = '#6E7B90'; ctx.lineWidth = 2 * u; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, -r * 0.04, r, r * 0.62, 0, 0, TAU);
  ctx.fillStyle = '#F4F6FA'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, -r * 0.04, r * 0.70, r * 0.42, 0, 0, TAU);
  ctx.fillStyle = v.mode === 2 ? '#F9C9D8' : '#CFE6F5'; ctx.fill(); ctx.strokeStyle = v.mode === 2 ? '#E88FAB' : '#9CC3DD'; ctx.lineWidth = 1.5 * u; ctx.stroke();
  // little face
  ctx.fillStyle = '#3A4A60'; ctx.strokeStyle = '#3A4A60'; ctx.lineWidth = 2.4 * u;
  for (const d of [-1, 1]) {
    if (on) {
      if (v.mode === 2) {   // crazy eyes
        ctx.beginPath(); ctx.arc(d * r * 0.26, -r * 0.08, r * 0.12, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(d * r * 0.26 + Math.cos(t * 9 + d) * r * 0.05, -r * 0.08 + Math.sin(t * 9 + d) * r * 0.05, r * 0.05, 0, TAU); ctx.fillStyle = '#3A4A60'; ctx.fill();
      } else { ctx.beginPath(); ctx.ellipse(d * r * 0.26, -r * 0.08, r * 0.07, r * 0.10, 0, 0, TAU); ctx.fill(); }
    } else { ctx.beginPath(); ctx.moveTo(d * r * 0.26 - r * 0.09, -r * 0.08); ctx.lineTo(d * r * 0.26 + r * 0.09, -r * 0.08); ctx.stroke(); }
  }
  ctx.beginPath();
  if (on) ctx.arc(0, r * 0.04, r * 0.14, 0.15 * Math.PI, 0.85 * Math.PI); else { ctx.moveTo(-r * 0.1, r * 0.14); ctx.lineTo(r * 0.1, r * 0.14); }
  ctx.stroke();
  // status light
  ctx.beginPath(); ctx.arc(0, -r * 0.44, r * 0.07, 0, TAU);
  ctx.fillStyle = on ? (Math.sin(t * 8) > 0 ? '#7CCB6B' : '#B9E8AE') : '#EF6B7B'; ctx.fill();
  ctx.restore();
  if (!on) {
    ctx.save(); ctx.font = `900 ${Math.round(14 * u)}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#6E7B90';
    ctx.fillText('z z', v.x + r * 0.7, v.y - r * 0.8 - Math.sin(t * 3) * 3 * u); ctx.restore();
  }
}

// ───── The digger's heap of sawdust (travels over the floor while he is underneath) ─────
export function drawMound(ctx, x, y, r, u, t, k = 1) {
  ctx.save();
  ctx.translate(x, y); ctx.lineJoin = 'round';
  const w = r * 0.95 * k, h = r * 0.46 * k * (1 + Math.sin(t * 17) * 0.07);
  shadow(ctx, 0, r * 0.03, w * 1.1, r * 0.11, 0.14);
  ctx.beginPath();
  ctx.moveTo(-w, 0);
  ctx.bezierCurveTo(-w * 0.72, -h * 0.55, -w * 0.42, -h * 1.05, 0, -h);
  ctx.bezierCurveTo(w * 0.45, -h * 1.02, w * 0.7, -h * 0.5, w, 0);
  ctx.closePath();
  ctx.fillStyle = '#EBCB92'; ctx.fill(); ctx.strokeStyle = '#B98A4E'; ctx.lineWidth = 1.8 * u; ctx.stroke();
  ctx.fillStyle = '#C9A064';
  for (let i = 0; i < 7; i++) {
    const a = rnd(i + 3) * Math.PI, q = 0.25 + rnd(i + 11) * 0.6;
    ctx.beginPath(); ctx.ellipse(Math.cos(a) * w * q * 0.9, -Math.sin(a) * h * q * 0.8 - h * 0.06, 2.2 * u, 1.1 * u, rnd(i) * 3, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// ───── Hamster ball ─────
export function drawBall(ctx, h, u, outfit) {
  const R = h.radius * 1.34, cy = h.y - h.radius * 0.28;
  ctx.save();
  shadow(ctx, h.x, h.y + h.radius * 0.72, R * 0.9, R * 0.18);
  ctx.translate(h.x, cy);
  ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU);
  ctx.fillStyle = 'rgba(160,215,245,0.30)'; ctx.fill();
  // the runner inside
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, R * 0.96, 0, TAU); ctx.clip();
  ctx.translate(0, R * 0.26 - Math.abs(Math.sin(h.bouncePhase * 0.5)) * 2 * u);
  if (!h.facingRight) ctx.scale(-1, 1);
  h.drawLocal(ctx, outfit, true, 0.74);
  ctx.restore();
  // shell: air slots turning with the ball
  ctx.rotate(h.ball ? h.ball.ang : 0);
  ctx.strokeStyle = 'rgba(90,160,205,0.75)'; ctx.lineWidth = 2.2 * u; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.80, a - 0.16, a + 0.16); ctx.stroke();
  }
  ctx.rotate(h.ball ? -h.ball.ang : 0);
  ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU);
  ctx.strokeStyle = '#5AA0CD'; ctx.lineWidth = 3 * u; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, R * 0.80, Math.PI * 1.12, Math.PI * 1.42);
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 4.5 * u; ctx.stroke();
  ctx.restore();
}

// ───── Plush toys (the master of disguise hides in the row) ─────
// s: { items: [{ x, y, kind, variant, wob }], r }
export function drawToy(ctx, it, r, u, t) {
  const wob = it.wob > 0 ? Math.sin(it.wob * 28) * 0.22 * Math.min(1, it.wob * 3) : 0;
  ctx.save();
  shadow(ctx, it.x, it.y + r * 0.68, r * 0.7, r * 0.11);
  ctx.translate(it.x, it.y + r * 0.68); ctx.rotate(wob); ctx.translate(0, -r * 0.86);
  if (it.kind === 'plush') {
    drawHamsterFront(ctx, VARIANTS[it.variant % VARIANTS.length], r * 0.86, 0, { toy: true, shadow: false, seed: false });
  } else if (it.kind === 'bear') {
    const R = r * 0.86;
    ctx.lineJoin = 'round'; ctx.fillStyle = '#D9A066'; ctx.strokeStyle = '#A8733F'; ctx.lineWidth = Math.max(1.2, R * 0.045);
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(d * R * 0.50, -R * 0.78, R * 0.24, 0, TAU); ctx.fill(); ctx.stroke(); }
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(d * R * 0.46, R * 0.90, R * 0.26, R * 0.14, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(0, R * 0.42, R * 0.66, R * 0.60, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -R * 0.38, R * 0.62, R * 0.54, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#F3D5A8';
    ctx.beginPath(); ctx.ellipse(0, -R * 0.24, R * 0.28, R * 0.22, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, R * 0.48, R * 0.36, R * 0.34, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#4A3B33';
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(d * R * 0.24, -R * 0.48, R * 0.07, 0, TAU); ctx.fill(); }
    ctx.beginPath(); ctx.ellipse(0, -R * 0.30, R * 0.08, R * 0.06, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#F2679B';   // bow tie
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, R * 0.08); ctx.lineTo(d * R * 0.26, -R * 0.04); ctx.lineTo(d * R * 0.26, R * 0.20); ctx.closePath(); ctx.fill(); }
  }
  ctx.restore();
}

// ───── Spilled pepper & crumbs ─────
export function drawPepper(ctx, p, u, t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = 'rgba(90,70,60,0.10)';
  ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.62, 0, 0, TAU); ctx.fill();
  for (let i = 0; i < 46; i++) {
    const a = rnd(i) * TAU, d = Math.sqrt(rnd(i + 50)) * p.r * 0.92;
    ctx.fillStyle = i % 3 ? '#4A3B33' : '#8A6A55';
    ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d * 0.62, (1 + rnd(i + 9) * 1.2) * u, 0, TAU); ctx.fill();
  }
  // the tipped-over shaker
  ctx.translate(-p.r * 0.80, -p.r * 0.30); ctx.rotate(-1.05);
  ctx.lineJoin = 'round';
  roundRect(ctx, -9 * u, -15 * u, 18 * u, 30 * u, 6 * u);
  ctx.fillStyle = '#F4F6FA'; ctx.fill(); ctx.strokeStyle = '#9AA6B8'; ctx.lineWidth = 1.6 * u; ctx.stroke();
  roundRect(ctx, -9 * u, -15 * u, 18 * u, 9 * u, 4 * u); ctx.fillStyle = '#B9C2CF'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#4A3B33'; ctx.font = `900 ${Math.round(13 * u)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('P', 0, 4 * u);
  ctx.restore();
}

export function drawFood(ctx, f, u) {
  if (f.amount <= 0) return;
  ctx.save();
  ctx.translate(f.x, f.y);
  if (f.kind === 'crumb') {
    for (let i = 0; i < f.amount * 3 + 2; i++) {
      const a = rnd(i + f.seed) * TAU, d = rnd(i + f.seed + 7) * 11 * u;
      ctx.fillStyle = i % 2 ? '#E8B56A' : '#C98E45';
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * d, Math.sin(a) * d * 0.6, (2 + rnd(i + f.seed + 3) * 2.2) * u, (1.6 + rnd(i + f.seed + 5) * 1.6) * u, a, 0, TAU); ctx.fill();
    }
  } else {
    for (let i = 0; i < Math.min(5, f.amount + 1); i++) {
      const a = rnd(i + f.seed) * TAU, d = rnd(i + f.seed + 7) * 8 * u;
      ctx.save(); ctx.translate(Math.cos(a) * d, Math.sin(a) * d * 0.6); ctx.rotate(a);
      drawIcon(ctx, 'seed', 0, 0, 13 * u); ctx.restore();
    }
  }
  ctx.restore();
}

// ───── Speech bubble ─────
// Where a bubble for (x, y) = point above the speaker's head would sit (the font must fit the unit u).
export function bubbleBox(ctx, x, y, text, u, W, minY) {
  const fs = Math.max(16, Math.round(15.5 * u));
  ctx.save();
  ctx.font = `800 ${fs}px ${FONT}`;
  // wrap into two lines when too long
  let lines = [text];
  const maxW = Math.min(W - 24, 230 * u);
  if (ctx.measureText(text).width > maxW) {
    const words = text.split(' '); let best = 1, bd = 1e9;
    for (let i = 1; i < words.length; i++) {
      const d = Math.abs(ctx.measureText(words.slice(0, i).join(' ')).width - ctx.measureText(words.slice(i).join(' ')).width);
      if (d < bd) { bd = d; best = i; }
    }
    lines = [words.slice(0, best).join(' '), words.slice(best).join(' ')];
  }
  const tw = Math.max(...lines.map(l => ctx.measureText(l).width));
  ctx.restore();
  const bw = tw + fs * 1.3, bh = lines.length * fs * 1.22 + fs * 0.75, tail = 9 * u;
  const bx = Math.max(6, Math.min(W - bw - 6, x - bw / 2));
  const by = Math.max(minY + 4, y - bh - tail);
  return { fs, lines, bw, bh, tail, bx, by };
}
// The body a hamster covers on screen (ears to feet), or null when nothing of it shows.
export function hamsterRect(h, u) {
  const st = h.state, r = h.radius;
  if (st === 'home' || st === 'burrow' || (h.isVisible && !h.isVisible())) return null;
  if (st === 'in_tube') {
    // it pokes out of the mouths: drawn below the tube's axis, kept clear along the whole way
    const s = h.tunnelData && h.tunnelData.tube;
    const off = s ? s.r - r * 0.68 - 4 * u : 0, dx = s ? -Math.sin(s.angle) * off : 0, dy = s ? Math.cos(s.angle) * off : 0;
    const x0 = Math.min(h.x, h.x + dx) - r * 1.1, x1 = Math.max(h.x, h.x + dx) + r * 1.1;
    const y0 = Math.min(h.y, h.y + dy) - r * 1.1 - 3 * u, y1 = Math.max(h.y, h.y + dy) + r * 0.78;
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  if (st === 'hiding') {
    const s = h.inHouse;
    return s ? { x: s.px - s.w * 0.32, y: s.py - s.h - r * 0.9, w: s.w * 0.64, h: r * 0.9 + s.h * 0.25 } : null;
  }
  const big = st === 'in_ball' ? 1.3 : 1.1;
  const top = Math.min(h.topY, h.y - h.lift - r * big) - (h.star ? r * 0.55 : 3 * u);
  return { x: h.x - r * big, y: top, w: r * big * 2, h: h.y - h.lift + r * 0.78 - top };
}

// Where a speech bubble of w × h (natural top-left x, y) can sit without covering another
// hamster, the home (rect: glass, frame, lid and label) or anything in o.avoid; o.bubbles: the ones already standing.
// o.ax, o.ay: the point the tail shows to; o.speaker keeps its own body clear only from the side.
// Returns the top-left { x, y } to draw it at, the point { ax, ay } its tail shows to and the strip the tail covers,
// or null when there is no clean spot (stay quiet then).
export function bubbleRect(x, y, w, h, hamsters, home, o = {}) {
  const u = o.u || 1, W = o.W || 1e4, minY = o.minY || 0, maxY = o.maxY || 1e4, gap = 5 * u;
  const ax = o.ax ?? x + w / 2, ay = o.ay ?? y + h, sp = o.speaker || null;
  const rects = [...(o.avoid || [])], bodies = [];
  if (home) rects.push(...(Array.isArray(home) ? home : [home]));
  for (const q of hamsters) {
    const r = hamsterRect(q, u);
    if (!r) continue;
    // the speaker's own head is where the tail points: only its body below the tail is in the way
    if (q === sp) { const top = Math.max(r.y, ay + 2 * u); if (r.y + r.h - top > 4 * u) rects.push({ ...r, y: top, h: r.y + r.h - top }); continue; }
    rects.push(r); bodies.push(r);
  }
  const sr = sp ? sp.radius : 20 * u;
  // under the speaker the tail shows to its feet, not up through it to the head
  const anchor = (by) => (sp && by >= sp.y ? sp.y - sp.lift + sr * 0.75 : ay);
  const over = (list, x0, y0, x1, y1, pad) => list.some(r => x0 < r.x + r.w + pad && r.x < x1 + pad && y0 < r.y + r.h + pad && r.y < y1 + pad);
  // the strip the tail covers between the box and the point it shows to
  const tailBox = (bx, by) => {
    const ty = anchor(by), tx = Math.max(bx + 14 * u, Math.min(bx + w - 14 * u, ax));
    const y0 = ty > by + h ? by + h : ty < by ? ty : ty - 7 * u, y1 = ty > by + h ? ty : ty < by ? by : ty + 7 * u;
    const x0 = ty >= by && ty <= by + h ? Math.min(ax, bx + w) : Math.min(tx, ax), x1 = ty >= by && ty <= by + h ? Math.max(ax, bx) : Math.max(tx, ax);
    return { x: x0 - 3 * u, y: y0, w: x1 - x0 + 6 * u, h: y1 - y0 };
  };
  // the middle of each body: a tail may graze a hamster's edge at most
  const cores = bodies.map(r => ({ x: r.x + r.w * 0.28, y: r.y + r.h * 0.2, w: r.w * 0.44, h: r.h * 0.8 }));
  const clean = (bx, by, tailToo) => {
    if (bx < 6 || bx + w > W - 6 || by < minY + 4 || by + h > maxY - 4 || over(rects, bx, by, bx + w, by + h, gap)) return false;
    // a tail never runs through another bubble (o.bubbles); the first choice keeps it off other hamsters too
    const t = tailBox(bx, by);
    if (over(o.bubbles || [], t.x, t.y, t.x + t.w, t.y + t.h, 2 * u)) return false;
    return !over(tailToo ? bodies : cores, t.x, t.y, t.x + t.w, t.y + t.h, 0);
  };
  const spot = (bx, by) => ({ x: bx, y: by, ax, ay: anchor(by), tail: tailBox(bx, by) });
  // where it stood last frame stays as long as it is clean (a bubble must not hop about)
  if (o.prev && clean(x + o.prev.dx, y + o.prev.dy, false)) return spot(x + o.prev.dx, y + o.prev.dy);
  const cands = [];
  const clampX = (bx) => Math.max(6, Math.min(W - w - 6, bx));
  const left = clampX(ax + 18 * u - w), right = clampX(ax - 18 * u), step = h * 0.55;
  const lifted = (k) => [x, left, right].map(bx => [bx, y - k * step]);
  // beside the speaker's head (the tail runs sideways) and, last, below its feet
  const side = sr * 1.15 + 12 * u;
  const beside = (d) => [[ax - side - w, ay - h / 2 + d * step], [ax + side, ay - h / 2 + d * step]];
  cands.push(...lifted(0), ...lifted(1), ...beside(0), ...beside(-1), ...lifted(2), ...beside(1), ...lifted(3), ...lifted(4));
  if (sp) { const by = sp.y + sr * 0.8 + 12 * u; cands.push([x, by], [left, by], [right, by]); }
  for (const tailToo of [true, false]) {
    for (const [bx, by] of cands) if (clean(bx, by, tailToo)) return spot(bx, by);
  }
  return null;
}

// k: 0..1 pop-in / fade. lift: the bubble sits this much higher (the tail grows) to make room for another one.
// at: { x, y } top-left chosen by bubbleRect; the tail then runs from the nearest edge to (x, y).
export function drawBubble(ctx, x, y, text, u, k, W, minY, lift = 0, at = null) {
  const { fs, lines, bw, bh, tail: tail0, bx: bx0, by: by0 } = bubbleBox(ctx, x, y, text, u, W, minY);
  const bx = at ? at.x : bx0, by = at ? at.y : by0 - lift, tail = tail0 + lift;
  ctx.save();
  ctx.font = `800 ${fs}px ${FONT}`;
  const s = k < 1 ? 0.6 + 0.4 * (1 - (1 - k) ** 3) : 1;
  ctx.globalAlpha = Math.min(1, k * 1.5);
  const oy = at ? y : by + bh + tail;
  ctx.translate(x, oy); ctx.scale(s, s); ctx.translate(-x, -oy);
  ctx.lineJoin = 'round';
  const tx = Math.max(bx + 14 * u, Math.min(bx + bw - 14 * u, x));
  const path = () => {
    roundRect(ctx, bx, by, bw, bh, Math.min(16 * u, bh / 2));
    if (!at) { ctx.moveTo(tx - 7 * u, by + bh - 1); ctx.lineTo(tx, by + bh + tail); ctx.lineTo(tx + 7 * u, by + bh - 1); }
    else if (y >= by + bh) { ctx.moveTo(tx - 7 * u, by + bh - 1); ctx.lineTo(x, y); ctx.lineTo(tx + 7 * u, by + bh - 1); }
    else if (y <= by) { ctx.moveTo(tx + 7 * u, by + 1); ctx.lineTo(x, y); ctx.lineTo(tx - 7 * u, by + 1); }
    else {
      const ty = Math.max(by + 10 * u, Math.min(by + bh - 10 * u, y)), ex = x < bx ? bx + 1 : bx + bw - 1;
      ctx.moveTo(ex, ty - 7 * u); ctx.lineTo(x, y); ctx.lineTo(ex, ty + 7 * u);
    }
    ctx.closePath();
  };
  path(); ctx.strokeStyle = '#8A5A48'; ctx.lineWidth = 3.5; ctx.stroke();
  path(); ctx.fillStyle = '#FFFFFF'; ctx.fill();
  ctx.fillStyle = '#4A2E22'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, bx + bw / 2, by + fs * 0.38 + fs * 0.61 + i * fs * 1.22));
  ctx.restore();
}

// ───── Personality card (shown when a hamster is picked up) ─────
export function drawCard(ctx, h, x, y, u, k, W) {
  const info = TYPES[h.type] || TYPES.obyc;
  const fs = Math.max(15, Math.round(15 * u)), fsS = Math.max(14, Math.round(13.5 * u));
  const pr = 26 * u, pad = 9 * u;
  ctx.save();
  ctx.font = `800 ${fsS}px ${FONT}`;
  // tip wrapped to the card width
  const cw = Math.min(W - 2 * x, 250 * u), textW = cw - pr * 2 - pad * 3;
  const words = info.tip.split(' '); const lines = [''];
  for (const w of words) {
    const cand = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + w : w;
    if (ctx.measureText(cand).width > textW && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = cand;
  }
  const ch = Math.max(pr * 2 + pad * 2, pad * 2 + fs * 1.25 + fsS * 1.3 + lines.length * fsS * 1.2);
  ctx.globalAlpha = Math.min(1, k * 2);
  ctx.translate(-(1 - Math.min(1, k * 3)) * 40 * u, 0);
  roundRect(ctx, x, y, cw, ch, 16 * u);
  ctx.fillStyle = 'rgba(255,253,248,0.96)'; ctx.fill();
  ctx.strokeStyle = '#F2A3BD'; ctx.lineWidth = 2.5; ctx.stroke();
  // portrait
  const cx = x + pad + pr, cy = y + ch / 2;
  ctx.beginPath(); ctx.arc(cx, cy, pr, 0, TAU); ctx.fillStyle = '#FFE9F1'; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, pr, 0, TAU); ctx.clip();
  ctx.translate(cx, cy + pr * 0.42);
  drawHamsterFront(ctx, h.variant, pr * 0.98, 1, { shadow: false, seed: false, crown: h.type === 'kral', wizard: h.type === 'kouzelnik', miner: h.type === 'kopac', disguise: h.type === 'prevlek', cheeks: h.type === 'jedlik' ? 0.7 : 0, pose: h.type === 'spac' ? 'sleep' : 'sit' });
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, pr, 0, TAU); ctx.strokeStyle = '#F2A3BD'; ctx.lineWidth = 2; ctx.stroke();
  // text
  const tx = x + pad * 2 + pr * 2;
  let ty = y + pad + fs * 0.6;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = `900 ${fs}px ${FONT}`; ctx.fillStyle = '#5B3A29';
  ctx.fillText(h.name, tx, ty);
  ty += fs * 0.7 + fsS * 0.6;
  ctx.font = `900 ${fsS}px ${FONT}`; ctx.fillStyle = '#C2255C';
  ctx.fillText(info.name, tx, ty);
  ctx.font = `700 ${fsS}px ${FONT}`; ctx.fillStyle = '#7A5A48';
  for (const l of lines) { ty += fsS * 1.2; ctx.fillText(l, tx, ty); }
  ctx.restore();
}

// ───── Event banner ("Velký útěk!") ─────
// region: { cx, cy, maxW, maxH } — the ribbon is scaled to fit it.
// Returns the box it covers (or null when it is not shown).
export function drawBanner(ctx, title, u, k, region) {
  if (k <= 0 || k >= 1) return null;
  const inK = Math.min(1, k * 6), outK = Math.min(1, (1 - k) * 5);
  const s = (0.5 + 0.5 * (1 - (1 - inK) ** 3)) * (1 + Math.sin(k * 40) * 0.01);
  const rot = -0.025;
  ctx.save();
  // whole ribbon = text + padding + tails + the stars on the corners
  let fs = 34 * u;
  ctx.font = `900 ${fs}px ${FONT}`;
  const total = ctx.measureText(title).width + fs * 4.6;
  const slack = region.maxW * Math.abs(rot);
  fs = Math.floor(Math.min(fs, fs * region.maxW / total, (region.maxH - slack) / 2.5));
  ctx.font = `900 ${fs}px ${FONT}`;
  const tw = ctx.measureText(title).width, bw = tw + fs * 2.0, bh = fs * 2.0;
  const full = bw + fs * 2.6;
  ctx.globalAlpha = Math.min(inK, outK);
  ctx.translate(region.cx, region.cy); ctx.rotate(rot); ctx.scale(s, s);
  ctx.lineJoin = 'round';
  // ribbon tails
  ctx.fillStyle = '#A61E4D';
  for (const d of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(d * (bw / 2 - fs * 0.3), -bh * 0.30); ctx.lineTo(d * (bw / 2 + fs * 0.8), -bh * 0.30);
    ctx.lineTo(d * (bw / 2 + fs * 0.45), bh * 0.12); ctx.lineTo(d * (bw / 2 + fs * 0.8), bh * 0.56); ctx.lineTo(d * (bw / 2 - fs * 0.3), bh * 0.56); ctx.closePath(); ctx.fill();
  }
  roundRect(ctx, -bw / 2, -bh / 2, bw, bh, 14 * u);
  ctx.fillStyle = '#F2679B'; ctx.fill(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = Math.max(2.5, fs * 0.11); ctx.stroke();
  ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(title, 0, fs * 0.06);
  drawIcon(ctx, 'star', -bw / 2 + fs * 0.1, -bh / 2 + fs * 0.1, fs * 0.95); drawIcon(ctx, 'star', bw / 2 - fs * 0.1, -bh / 2 + fs * 0.1, fs * 0.95);
  ctx.restore();
  const hh = bh * 0.62 + slack / 2;
  return { x: region.cx - full / 2, y: region.cy - hh, w: full, h: hh * 2 };
}

// ───── Combo meter in the corner ─────
// pop: seconds since the streak grew (the pill bounces)
export function drawCombo(ctx, combo, frac, x, y, u, pop = 9) {
  if (combo < 2 || frac <= 0) return;
  const fs = Math.max(16, Math.round((17 + Math.min(combo, 6)) * u));
  ctx.save();
  if (pop < 0.45) {
    const k = 1 + Math.sin(Math.PI * pop / 0.45) * 0.38;
    ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(-0.06 * Math.sin(Math.PI * pop / 0.45)); ctx.translate(-x, -y);
  }
  ctx.font = `900 ${fs}px ${FONT}`;
  const str = `${combo}× série!`;
  const tw = ctx.measureText(str).width, bw = tw + fs * 1.4, bh = fs * 1.9;
  roundRect(ctx, x - bw, y, bw, bh, bh / 2);
  ctx.fillStyle = 'rgba(255,253,248,0.95)'; ctx.fill();
  ctx.save(); roundRect(ctx, x - bw, y, bw, bh, bh / 2); ctx.clip();
  ctx.fillStyle = '#FFE08A'; ctx.fillRect(x - bw, y, bw * frac, bh);
  ctx.restore();
  roundRect(ctx, x - bw, y, bw, bh, bh / 2); ctx.strokeStyle = '#F2A33A'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#A65A00'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(str, x - bw / 2, y + bh / 2 + 1);
  ctx.restore();
}
