// Things that live in worlds 8–10: the winter garden (snow footprints, the
// magpie Straka, the interactive snowman), the living room (the friendly dog
// Bobík, his bed and his throwable ball), and space (the Moon cat, the UFO).
import { FONT, roundRect } from './render.js';
import { drawIcon } from './icons.js';

const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ───── Footprints in the snow ─────
// prints: [{ x, y, a (rad), side (-1|1), life, max, r }]
export function drawFootprints(ctx, prints, u) {
  if (!prints || !prints.length) return;
  ctx.save();
  for (const p of prints) {
    const a = clamp(p.life / 1.8, 0, 1) * 0.62;
    if (a <= 0.01) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.a);
    const sc = (p.r ? p.r / 37 : 1) * u;
    // soft icy recess in snow
    ctx.fillStyle = `rgba(115,150,196,${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.6 * sc, 2.5 * sc, 0, 0, TAU);
    ctx.fill();
    // three tiny toe dots ahead of the pad
    for (const [tx, ty] of [[4.2, -2.0], [5.1, 0], [4.2, 2.0]]) {
      ctx.beginPath();
      ctx.arc(tx * sc, ty * sc, 1.15 * sc, 0, TAU);
      ctx.fill();
    }
    // crisp snow rim highlight on the back edge
    ctx.strokeStyle = `rgba(255,255,255,${(a * 0.7).toFixed(3)})`;
    ctx.lineWidth = 0.9 * sc;
    ctx.beginPath();
    ctx.arc(-0.4 * sc, 0, 3.3 * sc, Math.PI * 0.6, Math.PI * 1.4);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

// ───── The magpie (Straka) ─────
// m: { x, y, r, px, py, dir, state: 'perch'|'warn'|'swoop'|'carry'|'back',
//      warn 0..1, coin, hello, look: {x,y}|null }
export function drawMagpiePerch(ctx, m, u) {
  const r = m.r;
  ctx.save();
  ctx.lineCap = 'round';
  // snowy wooden branch
  ctx.strokeStyle = '#6B4E35'; ctx.lineWidth = 9 * u;
  ctx.beginPath(); ctx.moveTo(m.px - r * 1.9, m.py + r * 0.88); ctx.lineTo(m.px + r * 1.9, m.py + r * 0.88); ctx.stroke();
  ctx.strokeStyle = '#8F6A48'; ctx.lineWidth = 6 * u; ctx.stroke();
  // snow cap on the branch
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(m.px - r * 1.1, m.py + r * 0.74, r * 0.55, 3.2 * u, 0, Math.PI, TAU);
  ctx.ellipse(m.px + r * 1.15, m.py + r * 0.74, r * 0.48, 3.0 * u, 0, Math.PI, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawMagpie(ctx, m, u, t) {
  const r = m.r, flying = m.state !== 'perch' && m.state !== 'warn' || !!m.flap, warn = m.warn || 0;
  const dir = m.dir < 0 ? -1 : 1;
  ctx.save();
  // soft ground shadow when flying low
  if (flying && !m.flap) {
    ctx.fillStyle = 'rgba(70,95,130,0.18)';
    ctx.beginPath(); ctx.ellipse(m.x, m.y + r * 1.25, r * 0.95, r * 0.24, 0, 0, TAU); ctx.fill();
  }
  ctx.translate(m.x, m.y);
  // warning throbbing ring around perch
  if (warn > 0 && !flying) {
    const k = (t * 1.8) % 1;
    ctx.strokeStyle = `rgba(242,163,58,${(1 - k) * 0.75})`; ctx.lineWidth = (4.5 - 2.5 * k) * u;
    ctx.beginPath(); ctx.arc(0, 0, r * (1.3 + 0.7 * k), 0, TAU); ctx.stroke();
  }
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const hop = !flying && m.hello > 0 ? -Math.abs(Math.sin(m.hello * 14)) * r * 0.22 : 0;
  const lean = warn > 0 && !flying ? 0.16 * Math.sin(t * 14) + 0.14 : 0;
  ctx.translate(0, hop + (flying ? Math.sin(t * 18) * r * 0.06 : Math.sin(t * 2.2) * r * 0.02));
  ctx.scale(dir, 1);
  ctx.rotate(lean);

  const INK = '#23283A', SHEEN = '#2F5573', BELLY = '#F9FBFF';

  // long magpie tail (iridescent dark navy-teal)
  const tailWag = flying ? Math.sin(t * 16) * 0.14 : Math.sin(t * 3.2) * 0.06 + (m.hello > 0 ? Math.sin(t * 22) * 0.2 : 0);
  ctx.save(); ctx.translate(-r * 0.62, r * 0.18); ctx.rotate(-0.28 + tailWag);
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.14); ctx.lineTo(-r * 1.28, -r * 0.08);
  ctx.quadraticCurveTo(-r * 1.38, r * 0.05, -r * 1.22, r * 0.16);
  ctx.lineTo(0, r * 0.14); ctx.closePath();
  ctx.fillStyle = SHEEN; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.6 * u; ctx.stroke();
  ctx.restore();

  // back wing (when flying)
  if (flying) {
    const f = Math.sin(t * 20) * 0.48;
    ctx.beginPath();
    ctx.moveTo(-r * 0.1, -r * 0.2);
    ctx.quadraticCurveTo(-r * 0.8, -r * (1.35 + f), r * 0.45, -r * (1.1 + f * 1.1));
    ctx.quadraticCurveTo(r * 0.3, -r * 0.5, r * 0.15, -r * 0.2);
    ctx.closePath();
    ctx.fillStyle = INK; ctx.fill(); ctx.strokeStyle = '#141724'; ctx.lineWidth = 1.5 * u; ctx.stroke();
  }

  // legs
  ctx.strokeStyle = '#3A3E4E'; ctx.lineWidth = 2.4 * u;
  if (!flying) {
    for (const lx of [-0.14, 0.16]) {
      ctx.beginPath(); ctx.moveTo(lx * r, r * 0.56); ctx.lineTo(lx * r, r * 0.88);
      ctx.moveTo(lx * r - r * 0.1, r * 0.88); ctx.lineTo(lx * r + r * 0.16, r * 0.88); ctx.stroke();
    }
  } else {
    for (const lx of [-0.1, 0.12]) {
      ctx.beginPath(); ctx.moveTo(lx * r, r * 0.52); ctx.lineTo(lx * r - r * 0.08, r * 0.82); ctx.stroke();
    }
  }

  // body: dark oval with crisp white belly & shoulder patch
  ctx.beginPath(); ctx.ellipse(0, r * 0.1, r * 0.82, r * 0.56, -0.1, 0, TAU);
  ctx.fillStyle = INK; ctx.fill(); ctx.strokeStyle = '#141724'; ctx.lineWidth = 1.8 * u; ctx.stroke();
  // white belly
  ctx.beginPath(); ctx.ellipse(r * 0.05, r * 0.30, r * 0.56, r * 0.32, 0.05, 0, TAU);
  ctx.fillStyle = BELLY; ctx.fill();
  // white shoulder patch
  ctx.beginPath(); ctx.ellipse(-r * 0.12, -r * 0.02, r * 0.42, r * 0.20, -0.2, 0, TAU);
  ctx.fillStyle = BELLY; ctx.fill();

  // front wing
  ctx.beginPath();
  if (flying) {
    const f = Math.sin(t * 20) * 0.55;
    ctx.moveTo(-r * 0.25, -r * 0.06);
    ctx.quadraticCurveTo(-r * 1.2, -r * (0.95 - f), -r * 0.2, -r * (1.15 - f * 1.2));
    ctx.quadraticCurveTo(r * 0.45, -r * (0.6 - f * 0.4), r * 0.25, r * 0.12);
  } else {
    ctx.moveTo(-r * 0.6, r * 0.16);
    ctx.quadraticCurveTo(-r * 0.1, -r * 0.12, r * 0.26, r * 0.08);
    ctx.quadraticCurveTo(-r * 0.15, r * 0.32, -r * 0.6, r * 0.16);
  }
  ctx.closePath();
  ctx.fillStyle = SHEEN; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.6 * u; ctx.stroke();

  // head
  const hx = r * 0.52, hy = -r * 0.36;
  ctx.beginPath(); ctx.arc(hx, hy, r * 0.42, 0, TAU);
  ctx.fillStyle = INK; ctx.fill(); ctx.strokeStyle = '#141724'; ctx.lineWidth = 1.6 * u; ctx.stroke();
  // cute cheek highlight
  ctx.beginPath(); ctx.arc(hx - r * 0.06, hy - r * 0.12, r * 0.16, 0, TAU);
  ctx.fillStyle = 'rgba(105,155,195,0.22)'; ctx.fill();

  // beak (opens slightly when chirping or warning)
  const open = (m.hello > 0 || warn > 0) ? 0.12 : 0;
  ctx.fillStyle = '#4B5268'; ctx.strokeStyle = '#1F2433'; ctx.lineWidth = 1.4 * u;
  ctx.beginPath();
  ctx.moveTo(hx + r * 0.34, hy - r * 0.09); ctx.lineTo(hx + r * 0.82, hy - r * (0.01 + open));
  ctx.lineTo(hx + r * 0.34, hy + r * 0.04); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hx + r * 0.34, hy + r * 0.02); ctx.lineTo(hx + r * 0.76, hy + r * (0.06 + open));
  ctx.lineTo(hx + r * 0.32, hy + r * 0.14); ctx.closePath(); ctx.fill(); ctx.stroke();

  // shiny coin in the beak!
  if (m.coin) {
    drawIcon(ctx, 'coin', hx + r * 0.85, hy + r * 0.14, r * 0.72);
  }

  // bright expressive eye
  ctx.beginPath(); ctx.arc(hx + r * 0.12, hy - r * 0.06, r * 0.14, 0, TAU);
  ctx.fillStyle = '#FFFFFF'; ctx.fill();
  ctx.beginPath(); ctx.arc(hx + r * 0.15, hy - r * 0.06, r * 0.085, 0, TAU);
  ctx.fillStyle = '#1B1E2B'; ctx.fill();
  ctx.beginPath(); ctx.arc(hx + r * 0.12, hy - r * 0.10, r * 0.035, 0, TAU);
  ctx.fillStyle = '#FFFFFF'; ctx.fill();
  // cheeky brow when warning
  if (warn > 0) {
    ctx.strokeStyle = '#F9FBFF'; ctx.lineWidth = 1.8 * u;
    ctx.beginPath(); ctx.moveTo(hx - r * 0.02, hy - r * 0.24); ctx.lineTo(hx + r * 0.24, hy - r * 0.18); ctx.stroke();
  }
  ctx.restore();

  // warning gauge & ? / ! badge
  if (warn > 0 && !flying) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 4.5 * u;
    ctx.beginPath(); ctx.arc(m.x, m.y, r * 1.4, 0, TAU); ctx.stroke();
    ctx.strokeStyle = warn > 0.65 ? '#E0344B' : '#F2A33A'; ctx.lineWidth = 4.5 * u;
    ctx.beginPath(); ctx.arc(m.x, m.y, r * 1.4, -Math.PI / 2, -Math.PI / 2 + TAU * warn); ctx.stroke();
    const k = 1 + Math.sin(t * 14) * 0.1;
    ctx.font = `900 ${Math.round(23 * u * k)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5 * u;
    const s = warn > 0.65 ? '!' : '?', tx = m.x + r * 1.75, ty = m.y - r * 0.85;
    ctx.strokeText(s, tx, ty); ctx.fillStyle = warn > 0.65 ? '#E0344B' : '#F2A33A'; ctx.fillText(s, tx, ty);
    ctx.restore();
  }
}

// Fair warning reticle on the hamster (or coin) the magpie is about to swoop for
export function drawMagpieTarget(ctx, x, y, r, k, u, t) {
  ctx.save();
  const rad = r * (1.55 - 0.32 * k + Math.sin(t * 14) * 0.05);
  ctx.strokeStyle = k > 0.65 ? 'rgba(224,52,75,0.88)' : 'rgba(242,163,58,0.88)';
  ctx.lineWidth = (3 + k * 1.5) * u;
  ctx.setLineDash([8 * u, 6 * u]); ctx.lineDashOffset = -t * 28;
  ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  // soft tint
  ctx.fillStyle = k > 0.65 ? 'rgba(224,52,75,0.09)' : 'rgba(242,163,58,0.08)';
  ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill();
  ctx.restore();
}

// ───── Interactive snowman (tap 3× in Zimní zahrada → headstand + unlocks Secret Level 1) ─────
// s: { x, y, r, wob, taps 0..3, flip 0..1 }
export function drawSnowman(ctx, s, u, t) {
  const r = s.r;
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // shadow
  ctx.fillStyle = 'rgba(100,130,170,0.22)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 2 * u, r * 0.82, r * 0.2, 0, 0, TAU); ctx.fill();

  const wob = s.wob > 0 ? Math.sin(s.wob * 32) * 0.16 * Math.min(1, s.wob * 3) : 0;
  const flipAngle = (s.flip || 0) * Math.PI;
  const centerY = s.y - r * 0.92;
  ctx.translate(s.x, centerY);
  ctx.rotate(wob + flipAngle);
  ctx.translate(0, -centerY + s.y);

  // twig arms
  ctx.strokeStyle = '#7A5438'; ctx.lineWidth = 2.6 * u;
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(d * r * 0.45, -r * 0.88); ctx.lineTo(d * r * 1.02, -r * 1.12);
    ctx.moveTo(d * r * 0.82, -r * 1.03); ctx.lineTo(d * r * 0.98, -r * 1.24);
    ctx.stroke();
  }

  // bottom snowball
  ctx.beginPath(); ctx.arc(0, -r * 0.52, r * 0.56, 0, TAU);
  ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.strokeStyle = '#9DB8D8'; ctx.lineWidth = 2 * u; ctx.stroke();
  // coal buttons
  ctx.fillStyle = '#3B4254';
  for (const by of [-0.66, -0.44]) { ctx.beginPath(); ctx.arc(0, r * by, 2.3 * u, 0, TAU); ctx.fill(); }

  // middle/head snowball
  ctx.beginPath(); ctx.arc(0, -r * 1.28, r * 0.40, 0, TAU);
  ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.strokeStyle = '#9DB8D8'; ctx.lineWidth = 2 * u; ctx.stroke();

  // red scarf around neck
  roundRect(ctx, -r * 0.36, -r * 1.00, r * 0.72, r * 0.20, 4 * u);
  ctx.fillStyle = '#E85B6B'; ctx.fill(); ctx.strokeStyle = '#B8394B'; ctx.lineWidth = 1.4 * u; ctx.stroke();
  roundRect(ctx, r * 0.12, -r * 0.84, r * 0.18, r * 0.36, 3 * u);
  ctx.fillStyle = '#E85B6B'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFF3C4';
  ctx.fillRect(-r * 0.2, -r * 0.99, r * 0.1, r * 0.18);
  ctx.fillRect(r * 0.08, -r * 0.99, r * 0.1, r * 0.18);

  // face: rosy cheeks, coal eyes, carrot nose, smile
  ctx.fillStyle = 'rgba(244,140,165,0.55)';
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(d * r * 0.20, -r * 1.22, r * 0.08, r * 0.05, 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#2B3040';
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(d * r * 0.14, -r * 1.35, 2.2 * u, 0, TAU); ctx.fill(); }
  // carrot nose
  ctx.beginPath(); ctx.moveTo(0, -r * 1.28); ctx.lineTo(r * 0.36, -r * 1.23); ctx.lineTo(0, -r * 1.19); ctx.closePath();
  ctx.fillStyle = '#F28A30'; ctx.fill(); ctx.strokeStyle = '#C66618'; ctx.lineWidth = 1.1 * u; ctx.stroke();
  // happy smile
  ctx.strokeStyle = '#2B3040'; ctx.lineWidth = 1.6 * u;
  ctx.beginPath(); ctx.arc(0, -r * 1.23, r * 0.15, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();

  // blue knit beanie with pompom
  ctx.beginPath(); ctx.arc(0, -r * 1.54, r * 0.34, Math.PI, TAU);
  ctx.fillStyle = '#5FA8D8'; ctx.fill(); ctx.strokeStyle = '#3B7BA8'; ctx.lineWidth = 1.6 * u; ctx.stroke();
  roundRect(ctx, -r * 0.38, -r * 1.60, r * 0.76, r * 0.16, 4 * u);
  ctx.fillStyle = '#8CCBF2'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -r * 1.92, r * 0.12, 0, TAU);
  ctx.fillStyle = '#FFFDF8'; ctx.fill(); ctx.stroke();

  // subtle sparkle cue after 1–2 taps or when flipped
  if (s.taps > 0) {
    const n = s.taps >= 3 ? 3 : s.taps;
    for (let i = 0; i < n; i++) {
      const a = t * 2.4 + i * TAU / n;
      const sx = Math.cos(a) * r * 0.85, sy = -r * 1.1 + Math.sin(a) * r * 0.65;
      drawIcon(ctx, 'star', sx, sy, 9 * u);
    }
  }
  ctx.restore();
}

// ───── Bobík's birthday party (event level 53): bunting, balloons and streamers on the wall ─────
const PARTY = ['#F2679B', '#FFC93C', '#4FC1B5', '#9B7BE0', '#FF8A4C'];
export function drawPartyDecor(ctx, W, top, floorY, home, u, t) {
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // two swags of bunting across the wall, each pennant swaying a little
  const y0 = top + 10 * u, sag = 24 * u, ends = [8 * u, W * 0.5, W - 8 * u];
  let n = 0;
  for (let s = 0; s < 2; s++) {
    const xa = ends[s], xb = ends[s + 1];
    const at = (k) => ({ x: xa + (xb - xa) * k, y: y0 + Math.sin(Math.PI * k) * sag });
    ctx.strokeStyle = '#B98A5E'; ctx.lineWidth = 1.8 * u;
    ctx.beginPath(); ctx.moveTo(xa, y0); ctx.quadraticCurveTo((xa + xb) / 2, y0 + sag * 2, xb, y0); ctx.stroke();
    const count = Math.max(4, Math.round((xb - xa) / (27 * u)));
    for (let i = 0; i < count; i++) {
      const k = (i + 0.5) / count, p = at(k), w = 9 * u, hgt = 19 * u, sw = Math.sin(t * 2.3 + n * 1.7) * 0.09;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(sw);
      ctx.beginPath(); ctx.moveTo(-w, 0); ctx.lineTo(w, 0); ctx.lineTo(0, hgt); ctx.closePath();
      ctx.fillStyle = PARTY[n++ % PARTY.length]; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.4 * u; ctx.stroke();
      ctx.restore();
    }
  }
  // curly streamers hanging from the bunting
  for (const [k, len, c] of [[0.06, 46, 2], [0.5, 34, 0], [0.94, 52, 3], [0.29, 26, 1], [0.71, 30, 4]]) {
    const x = 8 * u + (W - 16 * u) * k, s = k < 0.5 ? k * 2 : (k - 0.5) * 2, y = y0 + Math.sin(Math.PI * s) * sag;
    ctx.strokeStyle = PARTY[c]; ctx.lineWidth = 3.2 * u;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let i = 1; i <= 16; i++) {
      const q = i / 16;
      ctx.lineTo(x + Math.sin(q * 14 + t * 2.6 + k * 9) * 4.5 * u * q, y + q * len * u);
    }
    ctx.stroke();
  }
  // balloon bunches: one on the left of the wall, one beside the home
  const bunch = (bx, by, cols, ph) => {
    const knot = { x: bx, y: by };
    const spots = [[-13, -62, 15], [12, -70, 16], [-1, -88, 14]];
    spots.forEach(([dx, dy, r], i) => {
      const bob = Math.sin(t * 1.6 + ph + i * 2.1) * 3 * u, x = bx + dx * u + Math.sin(t * 1.1 + ph + i) * 2 * u, y = by + dy * u + bob, rr = r * u;
      ctx.strokeStyle = 'rgba(120,100,90,0.7)'; ctx.lineWidth = 1.2 * u;
      ctx.beginPath(); ctx.moveTo(knot.x, knot.y); ctx.quadraticCurveTo((x + knot.x) / 2 + 5 * u, (y + knot.y) / 2, x, y + rr * 1.15); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x, y, rr * 0.88, rr * 1.08, 0, 0, TAU);
      ctx.fillStyle = cols[i]; ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.14)'; ctx.lineWidth = 1.2 * u; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 3 * u, y + rr * 1.06); ctx.lineTo(x + 3 * u, y + rr * 1.06); ctx.lineTo(x, y + rr * 1.22); ctx.closePath();
      ctx.fillStyle = cols[i]; ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.ellipse(x - rr * 0.32, y - rr * 0.42, rr * 0.18, rr * 0.3, -0.5, 0, TAU); ctx.fill();
    });
    ctx.fillStyle = '#B98A5E'; ctx.beginPath(); ctx.arc(knot.x, knot.y, 2.4 * u, 0, TAU); ctx.fill();
  };
  const wallH = floorY - top;
  const by = floorY - Math.min(18 * u, wallH * 0.1);
  bunch(36 * u, by, [PARTY[0], PARTY[1], PARTY[3]], 0);
  if (home.x > W * 0.4) bunch(home.x - 22 * u, Math.min(by, home.y + home.h * 0.55), [PARTY[2], PARTY[4], PARTY[0]], 1.3);
  ctx.restore();
}

// ───── Secret level 1, the world upside down: drawn in room coordinates under the flip, so the
// ceiling with its molding and the hanging lamp end up at the bottom of the screen, the lamp
// standing up on its cord like everything else that hangs. hint: the hint's region on the wall
// in room coordinates (the _bannerRegion of the unflipped room) ─────
export function drawCeiling(ctx, W, top, floorY, home, u, t, hint) {
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // room corners: the side walls fold away into soft shade
  for (const d of [0, 1]) {
    const g = ctx.createLinearGradient(d ? W : 0, 0, d ? W - 26 * u : 26 * u, 0);
    g.addColorStop(0, 'rgba(120,70,60,0.22)'); g.addColorStop(1, 'rgba(120,70,60,0)');
    ctx.fillStyle = g; ctx.fillRect(d ? W - 26 * u : 0, top, 26 * u, floorY - top);
  }
  // dust motes falling to the floor (on screen they drift up: gravity is upside down too)
  for (let i = 0; i < 9; i++) {
    const k = (t * (0.07 + (i % 3) * 0.02) + i * 0.37) % 1;
    const mx = W * ((i * 0.618 + 0.1) % 1) + Math.sin(t * 1.3 + i) * 8 * u, my = top + 30 * u + (floorY - top - 30 * u) * k;
    ctx.fillStyle = `rgba(255,255,255,${(0.75 * Math.min(1, k * 5, (1 - k) * 5)).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(mx, my, (1.6 + (i % 3)) * u, 0, TAU); ctx.fill();
  }
  // the ceiling and its crown molding
  const ch = 22 * u;
  ctx.fillStyle = '#FFF8F2'; ctx.fillRect(0, top, W, ch);
  ctx.fillStyle = '#F1DDD0'; ctx.fillRect(0, top + ch, W, 7 * u);
  ctx.strokeStyle = '#D8B9A6'; ctx.lineWidth = 2 * u;
  ctx.beginPath(); ctx.moveTo(0, top + ch); ctx.lineTo(W, top + ch); ctx.moveTo(0, top + ch + 7 * u); ctx.lineTo(W, top + ch + 7 * u); ctx.stroke();
  ctx.fillStyle = '#E6CBB9';
  for (let x = 6 * u; x < W; x += 16 * u) ctx.fillRect(x, top + ch + 1.5 * u, 7 * u, 4 * u);
  // Pendant lamp. After the flip the ceiling is the bottom edge, the same band as the
  // hint pill. The whole lamp (mount, cord, shade, glow) hangs on the inner side of
  // that band, and the band itself is clipped out so decoration never paints the hint.
  const shadeH = 18 * u;
  const yCeil = top + ch + 7 * u;
  const forbid = hint ? {
    l: hint.cx - hint.maxW / 2 - 2 * u,
    r: hint.cx + hint.maxW / 2 + 2 * u,
    t: hint.cy - hint.maxH / 2 - 2 * u,
    b: hint.cy + hint.maxH / 2 + 4 * u,
  } : null;
  // left of the home: the terrarium keeps the right side, the lamp the open wall
  let lx = home.x > W * 0.45 ? Math.max(34 * u, Math.min(W * 0.22, home.x - 46 * u)) : Math.min(W - 34 * u, Math.max(W * 0.78, home.x + home.w + 36 * u));
  let y0 = yCeil;
  if (forbid && lx > forbid.l - 30 * u && lx < forbid.r + 30 * u) y0 = Math.max(yCeil, forbid.b + 3 * u);
  const roomBelow = Math.min(home.x < lx && lx < home.x + home.w ? home.y - 10 * u : floorY - 12 * u, floorY - 12 * u) - y0;
  const len = clamp(roomBelow * 0.42, 14 * u, 34 * u);
  const sw = Math.sin(t * 1.4) * 0.08;
  ctx.save();
  if (forbid) {
    ctx.beginPath();
    ctx.rect(0, top - 4 * u, W, floorY - top + 8 * u);
    ctx.rect(forbid.l, forbid.t, Math.max(0, forbid.r - forbid.l), Math.max(0, forbid.b - forbid.t));
    ctx.clip('evenodd');
  }
  ctx.translate(lx, y0); ctx.rotate(sw);
  ctx.fillStyle = '#C9A98F'; roundRect(ctx, -8 * u, -2 * u, 16 * u, 5 * u, 2 * u); ctx.fill();
  ctx.strokeStyle = '#6B5A50'; ctx.lineWidth = 1.8 * u;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, len); ctx.stroke();
  // glow only past the shade, toward the floor — it must not wash back over the hint
  const gy = len + shadeH + 8 * u;
  const lg = ctx.createRadialGradient(0, gy, 2 * u, 0, gy, 26 * u);
  lg.addColorStop(0, 'rgba(255,226,140,0.42)'); lg.addColorStop(1, 'rgba(255,226,140,0)');
  ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(0, gy, 26 * u, 0, TAU); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-7 * u, len); ctx.lineTo(7 * u, len); ctx.lineTo(19 * u, len + shadeH); ctx.lineTo(-19 * u, len + shadeH); ctx.closePath();
  ctx.fillStyle = '#F2679B'; ctx.fill(); ctx.strokeStyle = '#C24778'; ctx.lineWidth = 1.6 * u; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, len + shadeH, 6 * u, 0, Math.PI); ctx.fillStyle = '#FFE58A'; ctx.fill();
  ctx.restore();
  ctx.restore();
}

// ───── Friendly Dog Bobík & His Ball ─────
// d: { x, y, r, dir, state: 'lie'|'run'|'chew'|'happy'|'held'|'sit', ball, hat, pet, bx, by }
export function drawDogBed(ctx, d, u) {
  const r = d.r;
  ctx.save();
  ctx.lineJoin = 'round';
  // cozy plush oval rug/bed
  ctx.fillStyle = 'rgba(110,70,40,0.16)';
  ctx.beginPath(); ctx.ellipse(d.bx, d.by + 4 * u, r * 1.62, r * 0.62, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(d.bx, d.by, r * 1.55, r * 0.56, 0, 0, TAU);
  ctx.fillStyle = '#EF8B68'; ctx.fill(); ctx.strokeStyle = '#C45B3A'; ctx.lineWidth = 2.4 * u; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(d.bx, d.by + 2 * u, r * 1.18, r * 0.39, 0, 0, TAU);
  ctx.fillStyle = '#FFF2DC'; ctx.fill(); ctx.strokeStyle = '#E0B88A'; ctx.lineWidth = 1.6 * u; ctx.stroke();
  // tiny bone embroidery in the middle
  ctx.fillStyle = '#E8C59A';
  ctx.fillRect(d.bx - 8 * u, d.by - 1 * u, 16 * u, 4 * u);
  for (const dx of [-8, 8]) for (const dy of [-2, 3]) {
    ctx.beginPath(); ctx.arc(d.bx + dx * u, d.by + dy * u, 2.8 * u, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

export function drawDog(ctx, d, u, t) {
  const r = d.r, dir = d.dir < 0 ? -1 : 1;
  const running = d.state === 'run', happy = d.state === 'happy' || d.pet > 0, held = d.state === 'held';
  const lying = d.state === 'lie';
  const bounce = running ? Math.abs(Math.sin(t * 14)) * r * 0.16 : happy ? Math.abs(Math.sin(t * 10)) * r * 0.08 : 0;
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // floor shadow
  const shScale = held ? 0.72 : 1;
  ctx.fillStyle = 'rgba(90,60,30,0.20)';
  ctx.beginPath(); ctx.ellipse(d.x, d.y + (held ? r * 0.55 : r * 0.18), r * 1.18 * shScale, r * 0.28 * shScale, 0, 0, TAU); ctx.fill();

  ctx.translate(d.x, d.y - bounce - (held ? r * 0.22 : 0));
  if (held) ctx.rotate(Math.sin(t * 9) * 0.06);
  ctx.scale(dir, 1);

  const FUR = '#DFA058', DARK = '#A86B2B', LIGHT = '#FCE5BC', EAR = '#B97834';

  // wagging tail
  const wagSpd = happy || running ? 20 : 6;
  const wagAmp = happy ? 0.55 : running ? 0.35 : 0.18;
  ctx.save();
  ctx.translate(-r * 0.9, -r * 0.52);
  ctx.rotate(-0.4 + Math.sin(t * wagSpd) * wagAmp);
  ctx.strokeStyle = DARK; ctx.lineWidth = r * 0.26;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-r * 0.35, -r * 0.35, -r * 0.12, -r * 0.65); ctx.stroke();
  ctx.strokeStyle = FUR; ctx.lineWidth = r * 0.17; ctx.stroke();
  ctx.restore();

  // back legs
  const legA = running ? Math.sin(t * 14) * 0.45 : held ? Math.sin(t * 12) * 0.25 : 0;
  ctx.fillStyle = EAR; ctx.strokeStyle = DARK; ctx.lineWidth = 1.8 * u;
  for (const [lx, ph] of [[-0.56, 1], [0.46, -1]]) {
    ctx.save(); ctx.translate(lx * r, -r * 0.18); ctx.rotate(legA * ph);
    if (lying) {
      ctx.beginPath(); ctx.ellipse(lx > 0 ? r * 0.18 : -r * 0.1, r * 0.22, r * 0.24, r * 0.14, 0, 0, TAU); ctx.fill(); ctx.stroke();
    } else {
      roundRect(ctx, -r * 0.13, 0, r * 0.26, r * 0.38, r * 0.12); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  // plump puppy body
  const bodyY = lying ? -r * 0.30 : -r * 0.44;
  ctx.beginPath(); ctx.ellipse(-r * 0.06, bodyY, r * 0.94, r * (lying ? 0.48 : 0.54), 0, 0, TAU);
  ctx.fillStyle = FUR; ctx.fill(); ctx.strokeStyle = DARK; ctx.lineWidth = 2 * u; ctx.stroke();
  // soft cream chest/belly
  ctx.beginPath(); ctx.ellipse(r * 0.18, bodyY + r * 0.14, r * 0.55, r * 0.30, -0.15, 0, TAU);
  ctx.fillStyle = LIGHT; ctx.fill();
  // cute spot on back
  ctx.beginPath(); ctx.ellipse(-r * 0.34, bodyY - r * 0.18, r * 0.28, r * 0.18, -0.25, 0, TAU);
  ctx.fillStyle = EAR; ctx.fill();

  // front legs
  ctx.fillStyle = FUR; ctx.strokeStyle = DARK; ctx.lineWidth = 1.8 * u;
  for (const [lx, ph] of [[-0.36, -1], [0.56, 1]]) {
    ctx.save(); ctx.translate(lx * r, -r * 0.16); ctx.rotate(legA * ph);
    if (lying) {
      ctx.beginPath(); ctx.ellipse(r * 0.16, r * 0.22, r * 0.25, r * 0.13, 0, 0, TAU); ctx.fill(); ctx.stroke();
    } else {
      roundRect(ctx, -r * 0.13, 0, r * 0.26, r * 0.40, r * 0.12); ctx.fill(); ctx.stroke();
      // pale paw
      ctx.beginPath(); ctx.ellipse(r * 0.04, r * 0.36, r * 0.14, r * 0.09, 0, 0, TAU); ctx.fillStyle = LIGHT; ctx.fill(); ctx.stroke();
      ctx.fillStyle = FUR;
    }
    ctx.restore();
  }

  // red collar with golden tag
  ctx.strokeStyle = '#E04B5A'; ctx.lineWidth = r * 0.15;
  ctx.beginPath(); ctx.moveTo(r * 0.40, bodyY - r * 0.34); ctx.lineTo(r * 0.72, bodyY + r * 0.04); ctx.stroke();
  ctx.beginPath(); ctx.arc(r * 0.68, bodyY + r * 0.08, r * 0.11, 0, TAU);
  ctx.fillStyle = '#FFD34D'; ctx.fill(); ctx.strokeStyle = '#C99018'; ctx.lineWidth = 1.3 * u; ctx.stroke();

  // head
  const hx = r * 0.78, hy = lying ? -r * 0.66 : -r * 0.86, hr = r * 0.48;
  const headBob = d.state === 'chew' ? Math.sin(t * 16) * 0.08 : 0;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(headBob);

  // far ear
  ctx.beginPath(); ctx.ellipse(hr * 0.28, -hr * 0.2, hr * 0.26, hr * 0.48, -0.3, 0, TAU);
  ctx.fillStyle = EAR; ctx.fill(); ctx.strokeStyle = DARK; ctx.lineWidth = 1.8 * u; ctx.stroke();

  // head sphere
  ctx.beginPath(); ctx.ellipse(0, 0, hr * 1.02, hr * 0.90, 0, 0, TAU);
  ctx.fillStyle = FUR; ctx.fill(); ctx.strokeStyle = DARK; ctx.lineWidth = 2 * u; ctx.stroke();
  // snout
  ctx.beginPath(); ctx.ellipse(hr * 0.66, hr * 0.18, hr * 0.50, hr * 0.36, 0, 0, TAU);
  ctx.fillStyle = LIGHT; ctx.fill(); ctx.strokeStyle = DARK; ctx.lineWidth = 1.8 * u; ctx.stroke();

  // ball in mouth when chewing/holding it
  if (d.ball) {
    ctx.beginPath(); ctx.arc(hr * 1.04, hr * 0.30, hr * 0.42, 0, TAU);
    ctx.fillStyle = '#EF5350'; ctx.fill(); ctx.strokeStyle = '#B71C1C'; ctx.lineWidth = 1.6 * u; ctx.stroke();
    ctx.strokeStyle = '#FFD54F'; ctx.lineWidth = 2.6 * u;
    ctx.beginPath(); ctx.arc(hr * 1.04, hr * 0.30, hr * 0.30, -0.6, 1.2); ctx.stroke();
  }

  // happy panting tongue
  if ((happy || running) && !d.ball) {
    const pant = Math.sin(t * 14) * hr * 0.06;
    ctx.beginPath(); ctx.ellipse(hr * 0.72, hr * 0.46 + pant, hr * 0.16, hr * 0.24, 0.1, 0, TAU);
    ctx.fillStyle = '#F585A0'; ctx.fill(); ctx.strokeStyle = '#C95472'; ctx.lineWidth = 1.3 * u; ctx.stroke();
  }

  // nose
  ctx.beginPath(); ctx.ellipse(hr * 1.02, hr * 0.04, hr * 0.22, hr * 0.16, 0, 0, TAU);
  ctx.fillStyle = '#3A2820'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(hr * 0.96, -hr * 0.01, hr * 0.08, hr * 0.05, 0, 0, TAU);
  ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.fill();

  // eyes
  if (happy) {
    ctx.strokeStyle = '#3A2820'; ctx.lineWidth = 2.4 * u;
    ctx.beginPath(); ctx.arc(hr * 0.28, -hr * 0.14, hr * 0.18, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(hr * 0.28, -hr * 0.16, hr * 0.18, 0, TAU);
    ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.strokeStyle = DARK; ctx.lineWidth = 1.3 * u; ctx.stroke();
    ctx.beginPath(); ctx.arc(hr * 0.33, -hr * 0.16, hr * 0.11, 0, TAU); ctx.fillStyle = '#2B1F1A'; ctx.fill();
    ctx.beginPath(); ctx.arc(hr * 0.29, -hr * 0.21, hr * 0.045, 0, TAU); ctx.fillStyle = '#FFFFFF'; ctx.fill();
  }
  // smile line
  ctx.strokeStyle = '#5A3A22'; ctx.lineWidth = 1.6 * u;
  ctx.beginPath(); ctx.arc(hr * 0.65, hr * 0.22, hr * 0.20, 0.15 * Math.PI, 0.78 * Math.PI); ctx.stroke();

  // near floppy ear (bounces while running)
  const earFlop = running ? Math.sin(t * 14) * 0.35 : happy ? Math.sin(t * 10) * 0.15 : 0;
  ctx.save(); ctx.translate(-hr * 0.42, -hr * 0.26); ctx.rotate(0.28 + earFlop);
  ctx.beginPath(); ctx.ellipse(0, hr * 0.36, hr * 0.28, hr * 0.54, 0, 0, TAU);
  ctx.fillStyle = EAR; ctx.fill(); ctx.strokeStyle = DARK; ctx.lineWidth = 1.8 * u; ctx.stroke();
  ctx.restore();

  // birthday party hat (event level 53)
  if (d.hat) {
    ctx.save(); ctx.translate(-hr * 0.05, -hr * 0.80); ctx.rotate(-0.15);
    ctx.beginPath(); ctx.moveTo(-hr * 0.42, 0); ctx.lineTo(0, -hr * 0.95); ctx.lineTo(hr * 0.42, 0); ctx.closePath();
    ctx.fillStyle = '#F2679B'; ctx.fill(); ctx.strokeStyle = '#B8396B'; ctx.lineWidth = 1.6 * u; ctx.stroke();
    ctx.fillStyle = '#FFD34D';
    ctx.beginPath(); ctx.arc(-hr * 0.1, -hr * 0.25, hr * 0.09, 0, TAU); ctx.arc(hr * 0.12, -hr * 0.48, hr * 0.08, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -hr * 0.98, hr * 0.16, 0, TAU); ctx.fillStyle = '#FFE08A'; ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.restore(); // head
  ctx.restore();
}

// Bouncy throwable ball for Bobík
// b: { x, y, r, lift, spin, held, vx, vy }
export function drawToyBall(ctx, b, u, t) {
  const r = b.r, lift = b.lift || 0;
  ctx.save();
  // shadow
  const k = clamp(1 - lift / (r * 5), 0.4, 1);
  ctx.fillStyle = `rgba(90,60,30,${(0.20 * k).toFixed(3)})`;
  ctx.beginPath(); ctx.ellipse(b.x, b.y + r * 0.85, r * 0.95 * k, r * 0.26 * k, 0, 0, TAU); ctx.fill();

  // glowing ring when held or idle-inviting
  if (b.held) {
    ctx.strokeStyle = 'rgba(255,215,94,0.85)'; ctx.lineWidth = 3 * u;
    ctx.setLineDash([7 * u, 5 * u]); ctx.lineDashOffset = -t * 25;
    ctx.beginPath(); ctx.arc(b.x, b.y - lift, r * 1.38, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.translate(b.x, b.y - lift);
  ctx.rotate(b.spin || 0);
  // red rubber ball with yellow stripe & star
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU);
  ctx.fillStyle = '#EF5350'; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip();
  ctx.strokeStyle = '#FFD54F'; ctx.lineWidth = r * 0.42;
  ctx.beginPath(); ctx.arc(-r * 0.65, 0, r * 0.95, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#FFF3C4';
  ctx.beginPath(); ctx.arc(r * 0.45, -r * 0.15, r * 0.22, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU);
  ctx.strokeStyle = '#B72D2A'; ctx.lineWidth = 2 * u; ctx.stroke();
  // glossy shine
  ctx.beginPath(); ctx.ellipse(-r * 0.32, -r * 0.34, r * 0.24, r * 0.13, -0.6, 0, TAU);
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fill();
  ctx.restore();
}

// ───── Space: Měsíční kočka (Moon cat) and UFO ─────
// c: { x, y, r, dir, state: 'float'|'warn'|'pat'|'purr', warn 0..1, reach, showReach, look, patT }
export function drawMoonCat(ctx, c, u, t) {
  const r = c.r, warn = c.warn || 0, purr = c.state === 'purr', pat = c.state === 'pat';
  const floatY = Math.sin(t * 2.1) * r * 0.14;
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  // reach ring (visible when carrying a hamster or warning, soft lavender/amber)
  if (c.showReach && !purr) {
    ctx.strokeStyle = warn > 0 ? `rgba(255,${Math.round(190 - 100 * warn)},90,${0.65 + 0.35 * warn})` : 'rgba(195,212,255,0.52)';
    ctx.lineWidth = (2.6 + warn * 2.2) * u;
    ctx.setLineDash([9 * u, 8 * u]); ctx.lineDashOffset = -t * 18;
    ctx.beginPath(); ctx.arc(c.x, c.y, c.reach, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = warn > 0 ? 'rgba(255,190,90,0.08)' : 'rgba(195,212,255,0.06)';
    ctx.beginPath(); ctx.arc(c.x, c.y, c.reach, 0, TAU); ctx.fill();
  }

  // soft moon shadow underneath
  ctx.fillStyle = 'rgba(60,65,115,0.22)';
  ctx.beginPath(); ctx.ellipse(c.x, c.y + r * 1.05, r * 0.9, r * 0.22, 0, 0, TAU); ctx.fill();

  ctx.translate(c.x, c.y + floatY);
  const tilt = Math.sin(t * 1.5) * 0.08 + (pat ? (c.dir || 1) * 0.25 : 0);
  ctx.rotate(tilt);

  const FUR = '#D7DEF6', DARK = '#7D89B8', LIGHT = '#F5F7FF', PINK = '#F5A5C2';

  // starry curled tail
  ctx.strokeStyle = DARK; ctx.lineWidth = r * 0.26;
  ctx.beginPath(); ctx.moveTo(-r * 0.65, r * 0.25);
  ctx.bezierCurveTo(-r * 1.45, r * (0.2 + Math.sin(t * 3) * 0.2), -r * 1.35, -r * 0.65, -r * 0.78, -r * 0.55); ctx.stroke();
  ctx.strokeStyle = FUR; ctx.lineWidth = r * 0.18; ctx.stroke();
  // little star on tail tip
  drawIcon(ctx, 'star', -r * 0.78, -r * 0.55, r * 0.42);

  // floating cat body (cozy white-silver space suit belly)
  ctx.beginPath(); ctx.ellipse(0, r * 0.34, r * 0.64, r * 0.52, 0, 0, TAU);
  ctx.fillStyle = FUR; ctx.fill(); ctx.strokeStyle = DARK; ctx.lineWidth = 2 * u; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, r * 0.40, r * 0.38, r * 0.30, 0, 0, TAU);
  ctx.fillStyle = LIGHT; ctx.fill();

  // floating paws (one reaches out gently when patting!)
  ctx.fillStyle = LIGHT; ctx.strokeStyle = DARK; ctx.lineWidth = 1.6 * u;
  for (const d of [-1, 1]) {
    const ext = pat && d === (c.dir || 1) ? r * 0.45 : 0;
    ctx.beginPath(); ctx.ellipse(d * (r * 0.52 + ext), r * 0.24 - ext * 0.2, r * 0.22, r * 0.16, d * 0.3, 0, TAU);
    ctx.fill(); ctx.stroke();
  }

  // head & ears inside glass helmet
  const hy = -r * 0.26, hr = r * 0.54;
  for (const d of [-1, 1]) {
    ctx.save(); ctx.translate(d * hr * 0.56, hy - hr * 0.54); ctx.rotate(d * 0.28);
    ctx.beginPath(); ctx.moveTo(-hr * 0.28, hr * 0.22); ctx.lineTo(0, -hr * 0.44); ctx.lineTo(hr * 0.28, hr * 0.22); ctx.closePath();
    ctx.fillStyle = FUR; ctx.fill(); ctx.strokeStyle = DARK; ctx.lineWidth = 1.6 * u; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-hr * 0.12, hr * 0.15); ctx.lineTo(0, -hr * 0.22); ctx.lineTo(hr * 0.12, hr * 0.15); ctx.closePath();
    ctx.fillStyle = PINK; ctx.fill();
    ctx.restore();
  }
  ctx.beginPath(); ctx.ellipse(0, hy, hr, hr * 0.88, 0, 0, TAU);
  ctx.fillStyle = FUR; ctx.fill(); ctx.strokeStyle = DARK; ctx.lineWidth = 1.8 * u; ctx.stroke();
  // golden crescent mark on forehead
  ctx.strokeStyle = '#FFD34D'; ctx.lineWidth = 2.2 * u;
  ctx.beginPath(); ctx.arc(0, hy - hr * 0.44, hr * 0.15, 0.25 * Math.PI, 1.35 * Math.PI); ctx.stroke();

  // eyes
  for (const d of [-1, 1]) {
    const ex = d * hr * 0.36, ey = hy - hr * 0.02;
    if (purr) {
      ctx.strokeStyle = '#4A527A'; ctx.lineWidth = 2.2 * u;
      ctx.beginPath(); ctx.arc(ex, ey + hr * 0.05, hr * 0.16, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.ellipse(ex, ey, hr * 0.18, hr * 0.21, 0, 0, TAU);
      ctx.fillStyle = warn > 0 ? '#FFE27A' : '#A9E8FF'; ctx.fill(); ctx.strokeStyle = '#4A527A'; ctx.lineWidth = 1.4 * u; ctx.stroke();
      const lx = c.look ? clamp((c.look.x - c.x) / (r * 5), -1, 1) * hr * 0.06 : 0;
      const ly = c.look ? clamp((c.look.y - c.y) / (r * 5), -1, 1) * hr * 0.06 : 0;
      ctx.beginPath(); ctx.ellipse(ex + lx, ey + ly, hr * 0.08, hr * 0.14, 0, 0, TAU); ctx.fillStyle = '#2B3050'; ctx.fill();
      ctx.beginPath(); ctx.arc(ex + lx - hr * 0.03, ey + ly - hr * 0.05, hr * 0.04, 0, TAU); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    }
  }
  // cute pink nose & cat mouth
  ctx.beginPath(); ctx.moveTo(-hr * 0.09, hy + hr * 0.18); ctx.lineTo(hr * 0.09, hy + hr * 0.18); ctx.lineTo(0, hy + hr * 0.28); ctx.closePath();
  ctx.fillStyle = PINK; ctx.fill();
  ctx.strokeStyle = '#5B648E'; ctx.lineWidth = 1.5 * u;
  ctx.beginPath(); ctx.moveTo(-hr * 0.16, hy + hr * 0.36); ctx.quadraticCurveTo(-hr * 0.06, hy + hr * 0.44, 0, hy + hr * 0.28);
  ctx.quadraticCurveTo(hr * 0.06, hy + hr * 0.44, hr * 0.16, hy + hr * 0.36); ctx.stroke();

  // transparent space helmet bubble around head!
  const hmR = hr * 1.42;
  ctx.beginPath(); ctx.arc(0, hy - hr * 0.06, hmR, 0, TAU);
  ctx.fillStyle = 'rgba(210,235,255,0.20)'; ctx.fill();
  ctx.strokeStyle = 'rgba(230,242,255,0.88)'; ctx.lineWidth = 2.4 * u; ctx.stroke();
  // helmet collar ring
  ctx.strokeStyle = '#99A8D8'; ctx.lineWidth = 4 * u;
  ctx.beginPath(); ctx.ellipse(0, hy + hmR * 0.72, hr * 0.85, hr * 0.22, 0, 0, Math.PI); ctx.stroke();
  // glass shine arc
  ctx.strokeStyle = 'rgba(255,255,255,0.82)'; ctx.lineWidth = 3 * u;
  ctx.beginPath(); ctx.arc(0, hy - hr * 0.06, hmR * 0.82, Math.PI * 1.15, Math.PI * 1.45); ctx.stroke();
  ctx.restore();

  // warning ring + ? / !
  if (warn > 0 && !purr) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 4.5 * u;
    ctx.beginPath(); ctx.arc(c.x, c.y + floatY, r * 1.38, 0, TAU); ctx.stroke();
    ctx.strokeStyle = warn > 0.65 ? '#E0344B' : '#FFD34D'; ctx.lineWidth = 4.5 * u;
    ctx.beginPath(); ctx.arc(c.x, c.y + floatY, r * 1.38, -Math.PI / 2, -Math.PI / 2 + TAU * warn); ctx.stroke();
    ctx.font = `900 ${Math.round(23 * u)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5 * u;
    const s = warn > 0.65 ? '!' : '?';
    ctx.strokeText(s, c.x + r * 1.5, c.y + floatY - r * 1.0);
    ctx.fillStyle = warn > 0.65 ? '#E0344B' : '#F2A33A'; ctx.fillText(s, c.x + r * 1.5, c.y + floatY - r * 1.0);
    ctx.restore();
  }
}

// Friendly pastel UFO saucer (event level 59)
// o: { x, y, r, beam 0..1, off }
// The tractor beam is drawn behind the floor things, so a hamster floating in it stays in front;
// when nobody real is in it, a little hamster rides it up as a demo of what it does
export function drawUfoBeam(ctx, o, u, t) {
  if (o.beam <= 0.02) return;
  const r = o.r, bob = Math.sin(t * 3.5) * 4 * u, bh = o.beamH || 130 * u, top = o.y + bob + r * 0.12, bot = o.y + bob + bh;
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // glow pool on the ground
  ctx.fillStyle = `rgba(124,232,208,${(0.38 * o.beam).toFixed(3)})`;
  ctx.beginPath(); ctx.ellipse(o.x, bot, r * 1.3, r * 0.3, 0, 0, TAU); ctx.fill();
  // the cone: brighter, with crisp edges
  const g = ctx.createLinearGradient(0, top, 0, bot);
  g.addColorStop(0, `rgba(150,255,230,${(0.78 * o.beam).toFixed(3)})`);
  g.addColorStop(0.7, `rgba(124,232,208,${(0.42 * o.beam).toFixed(3)})`);
  g.addColorStop(1, `rgba(124,232,208,${(0.12 * o.beam).toFixed(3)})`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(o.x - r * 0.42, top); ctx.lineTo(o.x - r * 1.25, bot);
  ctx.lineTo(o.x + r * 1.25, bot); ctx.lineTo(o.x + r * 0.42, top);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = `rgba(225,255,248,${(0.85 * o.beam).toFixed(3)})`; ctx.lineWidth = 2.2 * u;
  ctx.beginPath(); ctx.moveTo(o.x - r * 0.42, top); ctx.lineTo(o.x - r * 1.25, bot);
  ctx.moveTo(o.x + r * 0.42, top); ctx.lineTo(o.x + r * 1.25, bot); ctx.stroke();
  // rising shimmer rings
  ctx.strokeStyle = `rgba(235,255,250,${(0.8 * o.beam).toFixed(3)})`; ctx.lineWidth = 2.2 * u;
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.9 + i / 3) % 1, yy = top + (bot - top) * (1 - k), ww = r * (0.45 + 0.8 * (1 - k));
    ctx.beginPath(); ctx.ellipse(o.x, yy, ww, ww * 0.22, 0, 0, TAU); ctx.stroke();
  }
  // a little hamster floating up the middle, turning slowly
  if (!o.busy && o.beam > 0.3) {
    const k = (t * 0.28) % 1, hy = bot - r * 0.3 - (bot - top - r * 1.5) * k, hr = r * 0.44;
    ctx.globalAlpha = o.beam * Math.min(1, k * 12, (1 - k) * 10);
    ctx.translate(o.x + Math.sin(t * 2.2) * r * 0.12, hy);
    ctx.rotate(Math.sin(t * 1.7) * 0.35);
    drawBeamHamster(ctx, hr, u, t);
  }
  ctx.restore();
}

function drawBeamHamster(ctx, r, u, t) {
  const FUR = '#F1CF9E', DARK = '#9A6B3F', BELLY = '#FFF6E8';
  ctx.lineWidth = 1.6 * u; ctx.strokeStyle = DARK;
  // paddling legs
  for (const d of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(d * r * 0.42, r * 0.68 + Math.sin(t * 9 + d) * r * 0.08, r * 0.16, r * 0.11, 0, 0, TAU);
    ctx.fillStyle = '#F5B8C4'; ctx.fill();
  }
  // ears
  for (const d of [-1, 1]) {
    ctx.beginPath(); ctx.arc(d * r * 0.5, -r * 0.62, r * 0.22, 0, TAU);
    ctx.fillStyle = FUR; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(d * r * 0.5, -r * 0.62, r * 0.11, 0, TAU); ctx.fillStyle = '#F5B8C4'; ctx.fill();
  }
  // round body
  ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.86, 0, 0, TAU);
  ctx.fillStyle = FUR; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, r * 0.3, r * 0.62, r * 0.48, 0, 0, TAU); ctx.fillStyle = BELLY; ctx.fill();
  // wide-eyed face: "I'm flying!"
  ctx.fillStyle = '#2A1F1A';
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(d * r * 0.32, -r * 0.18, r * 0.11, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#FFFFFF';
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(d * r * 0.32 - r * 0.03, -r * 0.22, r * 0.04, 0, TAU); ctx.fill(); }
  ctx.beginPath(); ctx.arc(0, r * 0.02, r * 0.07, 0, TAU); ctx.fillStyle = '#E58A9B'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, r * 0.2, r * 0.08, r * 0.1, 0, 0, TAU); ctx.fillStyle = '#7A3B3B'; ctx.fill();
  // little paws up in the air
  ctx.fillStyle = '#F5B8C4';
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(d * r * 0.86, -r * 0.18 + Math.sin(t * 6 + d) * r * 0.06, r * 0.13, 0, TAU); ctx.fill(); }
}

export function drawUfo(ctx, o, u, t) {
  const r = o.r, bob = Math.sin(t * 3.5) * 4 * u;
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.translate(o.x, o.y + bob);
  // glass dome
  ctx.beginPath(); ctx.arc(0, -r * 0.08, r * 0.50, Math.PI, TAU);
  ctx.fillStyle = '#B8F2E6'; ctx.fill(); ctx.strokeStyle = '#5CA8A0'; ctx.lineWidth = 2 * u; ctx.stroke();
  ctx.beginPath(); ctx.arc(-r * 0.16, -r * 0.28, r * 0.12, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fill();
  // metallic saucer body
  ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.34, 0, 0, TAU);
  ctx.fillStyle = '#C9D6EC'; ctx.fill(); ctx.strokeStyle = '#6C7FA6'; ctx.lineWidth = 2.2 * u; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, -r * 0.06, r * 0.76, r * 0.18, 0, 0, TAU);
  ctx.fillStyle = '#E8F0FC'; ctx.fill();
  // twinkling rim lights
  const cols = ['#FFE27A', '#FF8FB8', '#7CE8D0', '#A8C8FF'];
  for (let i = -2; i <= 2; i++) {
    const lx = i * r * 0.35, ly = r * 0.08 + Math.abs(i) * r * 0.02;
    const on = o.off <= 0 && Math.sin(t * 7 + i * 1.4) > -0.3;
    ctx.beginPath(); ctx.arc(lx, ly, r * 0.08, 0, TAU);
    ctx.fillStyle = on ? cols[(i + 4) % cols.length] : '#8E9BB8'; ctx.fill();
  }
  ctx.restore();
}
