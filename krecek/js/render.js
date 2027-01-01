// Canvas drawing helpers — room, home, structures, coins, bonuses, hints
import { drawIcon } from './icons.js';
import { drawHamsterFront, VARIANTS } from './hamsterart.js';

export const FONT = '"Nunito","Baloo 2","Comic Neue","Varela Round",ui-rounded,"Arial Rounded MT Bold",system-ui,sans-serif';

const WOOD = '#E2B77E', WOOD_D = '#B5895A', WOOD_L = '#F1D2A2';

// Cheap deterministic noise for scattered details
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// A small rug lying under a piece of furniture (stripes + fringe, clearly flat)
export function drawRug(ctx, cx, cy, w, h, u) {
  const x = cx - w / 2, y = cy - h / 2;
  ctx.strokeStyle = '#E88FAB'; ctx.lineWidth = 2 * u; ctx.lineCap = 'round';
  for (let fy = y + 5 * u; fy < y + h - 3 * u; fy += 6 * u) {
    ctx.beginPath(); ctx.moveTo(x - 7 * u, fy); ctx.lineTo(x + 2 * u, fy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + w - 2 * u, fy); ctx.lineTo(x + w + 7 * u, fy); ctx.stroke();
  }
  roundRect(ctx, x, y, w, h, 9 * u); ctx.fillStyle = '#F8C4D6'; ctx.fill();
  ctx.strokeStyle = '#E88FAB'; ctx.lineWidth = 2 * u; ctx.stroke();
  ctx.save(); roundRect(ctx, x, y, w, h, 9 * u); ctx.clip();
  ctx.fillStyle = '#FBDDE8';
  ctx.fillRect(x + w * 0.10, y, w * 0.07, h);
  ctx.fillRect(x + w * 0.83, y, w * 0.07, h);
  ctx.fillStyle = '#FFF3F7';
  ctx.fillRect(x + w * 0.20, y, w * 0.025, h);
  ctx.fillRect(x + w * 0.775, y, w * 0.025, h);
  ctx.restore();
}

// ───── Home (terrarium / aquarium) ─────
// home = glass box rect { x, y, w, h } standing on the floor.

function glassPath(ctx, home, isAqua) {
  const { x, y, w, h } = home;
  roundRect(ctx, x, y, w, h, isAqua ? Math.min(w, h) * 0.16 : 4);
}

// Everything behind the hamsters living inside
export function drawHomeBack(ctx, home, homeType, u) {
  const { x, y, w, h } = home;
  const isAqua = homeType === 'aquarium';
  const isRocket = homeType === 'rocket';
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  if (isRocket) {
    drawRocketBack(ctx, home, u);
    return;
  }

  // Shadow on the floor
  ctx.fillStyle = 'rgba(120,80,40,0.20)';
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + h + 9 * u, w * 0.56, 11 * u, 0, 0, Math.PI * 2); ctx.fill();

  // Stand: wooden tray (terrarium) / soft mat (aquarium)
  if (isAqua) {
    roundRect(ctx, x - 8 * u, y + h - 5 * u, w + 16 * u, 13 * u, 6.5 * u);
    ctx.fillStyle = '#B9A6E8'; ctx.fill(); ctx.strokeStyle = '#8E78C8'; ctx.lineWidth = 1.5; ctx.stroke();
  } else {
    roundRect(ctx, x - 7 * u, y + h - 4 * u, w + 14 * u, 13 * u, 4 * u);
    ctx.fillStyle = WOOD; ctx.fill(); ctx.strokeStyle = WOOD_D; ctx.lineWidth = 1.5; ctx.stroke();
  }

  // Glass (back pane)
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, 'rgba(236,250,255,0.88)');
  g.addColorStop(1, 'rgba(206,234,246,0.80)');
  glassPath(ctx, home, isAqua); ctx.fillStyle = g; ctx.fill();

  ctx.save();
  glassPath(ctx, home, isAqua); ctx.clip();

  // Bedding layer
  const bedY = y + h * 0.70;
  ctx.beginPath(); ctx.moveTo(x, bedY);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const x0 = x + (w / n) * i, x1 = x + (w / n) * (i + 1);
    ctx.quadraticCurveTo((x0 + x1) / 2, bedY - (4 + rnd(i) * 5) * u, x1, bedY + (rnd(i + 9) - 0.5) * 3 * u);
  }
  ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath();
  ctx.fillStyle = isAqua ? '#F6D9E6' : '#F0D9A8'; ctx.fill();
  ctx.strokeStyle = isAqua ? '#E3B4CB' : '#D4B47A'; ctx.lineWidth = 1.5; ctx.stroke();
  // shavings / paper flakes
  ctx.lineWidth = 1.6 * u;
  for (let i = 0; i < 26; i++) {
    const sx = x + rnd(i * 3 + 1) * w, sy = bedY + 3 * u + rnd(i * 3 + 2) * (h * 0.27);
    const a = rnd(i * 3 + 3) * Math.PI;
    ctx.strokeStyle = isAqua ? (i % 2 ? '#FFF4F9' : '#E9BFD3') : (i % 2 ? '#FBEBC8' : '#D9BA82');
    ctx.beginPath(); ctx.arc(sx, sy, 3.2 * u, a, a + 2.2); ctx.stroke();
  }

  // Mini hideout
  const hx = x + w * 0.24, hb = y + h * 0.80, hw = w * 0.30, hh = h * 0.27;
  ctx.beginPath();
  ctx.moveTo(hx - hw / 2, hb);
  ctx.bezierCurveTo(hx - hw / 2, hb - hh * 1.3, hx + hw / 2, hb - hh * 1.3, hx + hw / 2, hb);
  ctx.closePath();
  ctx.fillStyle = isAqua ? '#F6A9B9' : '#E9A56B'; ctx.fill();
  ctx.strokeStyle = isAqua ? '#D97B92' : '#B9773F'; ctx.lineWidth = 1.5 * u; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hx - hw * 0.20, hb);
  ctx.bezierCurveTo(hx - hw * 0.20, hb - hh * 0.75, hx + hw * 0.20, hb - hh * 0.75, hx + hw * 0.20, hb);
  ctx.closePath(); ctx.fillStyle = '#6B4636'; ctx.fill();

  // Tiny wheel
  const wx = x + w * 0.60, wr = h * 0.15, wy = y + h * 0.80 - wr - 2 * u;
  ctx.strokeStyle = '#B79AE0'; ctx.lineWidth = 3 * u;
  ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx - wr * 0.7, wy + wr + 3 * u);
  ctx.moveTo(wx, wy); ctx.lineTo(wx + wr * 0.7, wy + wr + 3 * u); ctx.stroke();
  ctx.beginPath(); ctx.arc(wx, wy, wr, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill();
  ctx.strokeStyle = '#F7C64F'; ctx.lineWidth = 3.5 * u; ctx.stroke();
  ctx.strokeStyle = '#E3A92E'; ctx.lineWidth = 1.2 * u;
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI / 3 + 0.3;
    ctx.beginPath(); ctx.moveTo(wx - Math.cos(a) * wr, wy - Math.sin(a) * wr);
    ctx.lineTo(wx + Math.cos(a) * wr, wy + Math.sin(a) * wr); ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(wx, wy, 2.4 * u, 0, Math.PI * 2); ctx.fillStyle = '#8E78C8'; ctx.fill();

  // Water bottle hanging on the right pane
  const bw = Math.max(9 * u, w * 0.085), bh = h * 0.34;
  ctx.save();
  ctx.translate(x + w * 0.87, y + h * 0.15);
  ctx.rotate(0.22);
  ctx.strokeStyle = '#A9B4BE'; ctx.lineWidth = 2.6 * u;
  ctx.beginPath(); ctx.moveTo(0, bh); ctx.lineTo(-bw * 0.9, bh + bw * 1.1); ctx.stroke();
  ctx.beginPath(); ctx.arc(-bw * 0.9, bh + bw * 1.1, 1.6 * u, 0, Math.PI * 2); ctx.fillStyle = '#C9D2DA'; ctx.fill();
  roundRect(ctx, -bw / 2, 0, bw, bh, bw * 0.35);
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
  ctx.save(); roundRect(ctx, -bw / 2, 0, bw, bh, bw * 0.35); ctx.clip();
  ctx.fillStyle = '#8CCBF2'; ctx.fillRect(-bw / 2, bh * 0.30, bw, bh);
  ctx.restore();
  ctx.strokeStyle = '#6FA8D0'; ctx.lineWidth = 1.4 * u;
  roundRect(ctx, -bw / 2, 0, bw, bh, bw * 0.35); ctx.stroke();
  roundRect(ctx, -bw * 0.4, bh - 2 * u, bw * 0.8, 5 * u, 2 * u); ctx.fillStyle = '#F27BA5'; ctx.fill();
  ctx.restore();

  ctx.restore();
}

// The "Domov" pill. Readable on its own, so an upside-down level can draw it
// after the scene flip and keep the letters the right way up.
export function drawHomeLabel(ctx, home, homeType, u) {
  const rocket = homeType === 'rocket' || !!home.hull;
  const { x: px, y: py, w: pw, h: pH, fs } = homeLabelBox(ctx, home, u);
  roundRect(ctx, px, py, pw, pH, pH / 2);
  ctx.fillStyle = '#FFFDF8'; ctx.fill();
  ctx.strokeStyle = rocket ? '#7A66F0' : '#F27BA5'; ctx.lineWidth = 2; ctx.stroke();
  drawIcon(ctx, 'home', px + pH * 0.62, py + pH / 2, fs * 1.3);
  ctx.fillStyle = '#A61E4D';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('Domov', px + pH * 1.2, py + pH / 2 + 1);
}

// Glass front, frame, lid and label — drawn over the hamsters inside.
// lidAngle: null = no lid, 0 = closed … 1 = fully open. glow 0..1 = drop hint.
// skipLabel: true leaves the pill out (the upside-down level draws it upright later).
export function drawHomeFront(ctx, home, homeType, lidAngle, u, glow, skipLabel) {
  const { x, y, w, h } = home;
  const isAqua = homeType === 'aquarium';
  const isRocket = homeType === 'rocket';
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  if (isRocket) {
    drawRocketFront(ctx, home, lidAngle, u, glow);
    if (skipLabel !== true) drawHomeLabel(ctx, home, homeType, u);
    return;
  }

  // Sheen / reflection lines
  ctx.save();
  glassPath(ctx, home, isAqua); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.34)';
  for (const [fx, fw] of [[0.10, 0.11], [0.26, 0.045]]) {
    ctx.beginPath();
    ctx.moveTo(x + w * (fx + 0.20), y); ctx.lineTo(x + w * (fx + 0.20 + fw), y);
    ctx.lineTo(x + w * (fx + fw) - h * 0.1, y + h); ctx.lineTo(x + w * fx - h * 0.1, y + h);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.90, y); ctx.lineTo(x + w * 0.95, y);
  ctx.lineTo(x + w * 0.80, y + h); ctx.lineTo(x + w * 0.75, y + h); ctx.closePath(); ctx.fill();
  ctx.restore();

  // Frame
  if (isAqua) {
    glassPath(ctx, home, true);
    ctx.strokeStyle = '#7DBFE6'; ctx.lineWidth = 5 * u; ctx.stroke();
    roundRect(ctx, x + 4 * u, y + 4 * u, w - 8 * u, h - 8 * u, Math.min(w, h) * 0.13);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.6 * u; ctx.stroke();
  } else {
    ctx.strokeStyle = '#4E9E7C'; ctx.lineWidth = 1.5;
    ctx.fillStyle = '#7CC6A4';
    for (const [rx, ry, rw, rh] of [
      [x - 3 * u, y - 3 * u, 7 * u, h + 4 * u], [x + w - 4 * u, y - 3 * u, 7 * u, h + 4 * u],
      [x - 4 * u, y - 4 * u, w + 8 * u, 8 * u], [x - 4 * u, y + h - 7 * u, w + 8 * u, 9 * u],
    ]) { roundRect(ctx, rx, ry, rw, rh, 3 * u); ctx.fill(); ctx.stroke(); }
  }

  // Mesh lid, hinged on the left
  if (lidAngle !== null && lidAngle !== undefined) {
    const lh = 13 * u, lw = w + 12 * u;
    ctx.save();
    ctx.translate(x - 6 * u, y - 3 * u);
    ctx.rotate(-lidAngle * 0.30);
    roundRect(ctx, 0, -lh, lw, lh, 4 * u);
    ctx.fillStyle = 'rgba(236,240,244,0.92)'; ctx.fill();
    ctx.save(); roundRect(ctx, 0, -lh, lw, lh, 4 * u); ctx.clip();
    ctx.strokeStyle = '#8D9AA6'; ctx.lineWidth = 1.1 * u;
    for (let mx = -lh; mx < lw + lh; mx += 6 * u) {
      ctx.beginPath(); ctx.moveTo(mx, 0); ctx.lineTo(mx + lh, -lh); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(mx, -lh); ctx.lineTo(mx + lh, 0); ctx.stroke();
    }
    ctx.restore();
    roundRect(ctx, 0, -lh, lw, lh, 4 * u);
    ctx.strokeStyle = isAqua ? '#5E9DC6' : '#4E9E7C'; ctx.lineWidth = 3 * u; ctx.stroke();
    // handle
    roundRect(ctx, lw / 2 - 11 * u, -lh - 6 * u, 22 * u, 7 * u, 3.5 * u);
    ctx.fillStyle = '#F27BA5'; ctx.fill(); ctx.strokeStyle = '#C2255C'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
  }

  // Drop-zone glow
  if (glow > 0) {
    ctx.strokeStyle = `rgba(242,103,155,${0.35 + glow * 0.5})`;
    ctx.lineWidth = (3 + glow * 3) * u;
    ctx.setLineDash([10 * u, 8 * u]); ctx.lineDashOffset = -performance.now() / 40;
    roundRect(ctx, x - 9 * u, y - 9 * u, w + 18 * u, h + 22 * u, 14 * u); ctx.stroke();
    ctx.setLineDash([]);
  }

  if (skipLabel !== true) drawHomeLabel(ctx, home, homeType, u);
}

// ───── World 10's home: an upright rocket ─────
// The home rect is the cabin window the hamsters live in; it sits in a hull twice as tall
// as it is wide, under a slim nose cone (≈ 58° at the tip), with fins and an engine bell
// below. The hamsters ride on three little decks. The rocket stands in the right column,
// on a phone it reaches into the floor, on a wide screen almost down to the bottom.
export function rocketHome(W, H, hudH, floorY, u) {
  const top = hudH + 8 * u;
  // (on a wide screen the "Domov" pill under the engine still has to fit)
  const floor = W > H * 1.1 ? H - 36 * u : floorY + (H - floorY) * 0.45;
  const hw = Math.min(130 * u, W * 0.34, (floor - top) / 3.16);
  const fin = hw * 0.26, coneH = hw;
  const hx = W - 12 * u - fin - hw, hy = top + coneH;
  const cw = hw * 0.68, ch = hw * 1.1;
  return { x: hx + (hw - cw) / 2, y: hy + hw * 0.6, w: cw, h: ch, decks: 3,
    hull: { x: hx, y: hy, w: hw, h: hw * 2 }, coneH, fin };
}

// Everything the home covers on screen (the rocket with its cone, fins and engine)
export function homeBounds(home) {
  if (!home.hull) return home;
  const { x, y, w, h } = home.hull;
  return { x: x - home.fin, y: y - home.coneH, w: w + home.fin * 2, h: h + home.coneH + w * 0.16 };
}

const deckY = (home, d) => home.y + home.h * (0.95 - d * 0.31);

function rocketCone(ctx, home, u) {
  const { x, y, w } = home.hull, cx = x + w / 2, apex = y - home.coneH;
  ctx.beginPath();
  ctx.moveTo(x + 1 * u, y + 3 * u);
  ctx.quadraticCurveTo(x + w * 0.22, y - home.coneH * 0.5, cx, apex);
  ctx.quadraticCurveTo(x + w * 0.78, y - home.coneH * 0.5, x + w - 1 * u, y + 3 * u);
  ctx.closePath();
}

function drawRocketBack(ctx, home, u) {
  const { x: hx, y: hy, w: hw, h: hh } = home.hull, cx = hx + hw / 2, bot = hy + hh, TAU = Math.PI * 2;
  const nzH = hw * 0.16;
  // Shadow on the moon dust
  ctx.fillStyle = 'rgba(40,40,95,0.28)';
  ctx.beginPath(); ctx.ellipse(cx, bot + nzH + 2 * u, hw * 0.82, 9 * u, 0, 0, TAU); ctx.fill();
  // Engine bell under the hull
  ctx.beginPath();
  ctx.moveTo(cx - hw * 0.2, bot - 2 * u); ctx.lineTo(cx + hw * 0.2, bot - 2 * u);
  ctx.lineTo(cx + hw * 0.3, bot + nzH); ctx.quadraticCurveTo(cx, bot + nzH + 5 * u, cx - hw * 0.3, bot + nzH);
  ctx.closePath();
  const ng = ctx.createLinearGradient(cx - hw * 0.3, 0, cx + hw * 0.3, 0);
  ng.addColorStop(0, '#7C8199'); ng.addColorStop(0.4, '#A9AEC4'); ng.addColorStop(1, '#4C5068');
  ctx.fillStyle = ng; ctx.fill(); ctx.strokeStyle = '#2F3248'; ctx.lineWidth = 2 * u; ctx.stroke();
  ctx.strokeStyle = 'rgba(47,50,72,0.55)'; ctx.lineWidth = 1.6 * u;
  ctx.beginPath(); ctx.moveTo(cx - hw * 0.24, bot + nzH * 0.45); ctx.lineTo(cx + hw * 0.24, bot + nzH * 0.45); ctx.stroke();
  // Side fins, swept back down past the hull (they stay on screen: fin ≤ the margin)
  const fg = ctx.createLinearGradient(hx - home.fin, 0, hx + hw + home.fin, 0);
  fg.addColorStop(0, '#A797FF'); fg.addColorStop(0.5, '#7A66F0'); fg.addColorStop(1, '#5644C8');
  for (const d of [-1, 1]) {
    const sx = d < 0 ? hx + 2 * u : hx + hw - 2 * u;
    ctx.beginPath();
    ctx.moveTo(sx, bot - hh * 0.36);
    ctx.quadraticCurveTo(sx + d * home.fin * 1.05, bot - hh * 0.12, sx + d * home.fin, bot + nzH * 0.9);
    ctx.quadraticCurveTo(sx + d * home.fin * 0.5, bot + nzH * 0.35, sx - d * 3 * u, bot - 1 * u);
    ctx.closePath();
    ctx.fillStyle = fg; ctx.fill(); ctx.strokeStyle = '#3E3192'; ctx.lineWidth = 2 * u; ctx.stroke();
  }
  // Slim nose cone with a shine and a tip light
  rocketCone(ctx, home, u);
  const cg = ctx.createLinearGradient(hx, 0, hx + hw, 0);
  cg.addColorStop(0, '#A797FF'); cg.addColorStop(0.45, '#7A66F0'); cg.addColorStop(1, '#5644C8');
  ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = '#3E3192'; ctx.lineWidth = 2.2 * u; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 3 * u;
  ctx.beginPath(); ctx.moveTo(hx + hw * 0.2, hy - home.coneH * 0.08); ctx.quadraticCurveTo(hx + hw * 0.3, hy - home.coneH * 0.5, hx + hw * 0.44, hy - home.coneH * 0.84); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, hy - home.coneH, 3.4 * u, 0, TAU);
  ctx.fillStyle = '#FFD34D'; ctx.fill(); ctx.strokeStyle = '#C99018'; ctx.lineWidth = 1.2 * u; ctx.stroke();
  // The tall round hull, shaded at the sides like a cylinder
  const rr = hw * 0.1;
  roundRect(ctx, hx, hy, hw, hh, rr);
  const hg = ctx.createLinearGradient(hx, 0, hx + hw, 0);
  hg.addColorStop(0, '#C6C0EE'); hg.addColorStop(0.32, '#FFFFFF'); hg.addColorStop(0.68, '#EFEDFF'); hg.addColorStop(1, '#ABA2E2');
  ctx.fillStyle = hg; ctx.fill(); ctx.strokeStyle = '#4F4A99'; ctx.lineWidth = 2.4 * u; ctx.stroke();
  // Trim: yellow ring under the cone, a pink band low on the hull, panel seams
  ctx.save(); roundRect(ctx, hx, hy, hw, hh, rr); ctx.clip();
  ctx.fillStyle = '#FFD34D'; ctx.fillRect(hx, hy, hw, 4 * u);
  ctx.fillStyle = '#F27BA5'; ctx.fillRect(hx, bot - hh * 0.09, hw, hh * 0.05);
  ctx.strokeStyle = 'rgba(79,74,153,0.25)'; ctx.lineWidth = 1.4 * u;
  ctx.beginPath(); ctx.moveTo(hx, hy + hh * 0.27); ctx.lineTo(hx + hw, hy + hh * 0.27); ctx.stroke();
  ctx.restore();
  // A little round porthole up in the nose section
  const pr = hw * 0.15, py = hy + hw * 0.29;
  ctx.beginPath(); ctx.arc(cx, py, pr, 0, TAU);
  const pg = ctx.createLinearGradient(0, py - pr, 0, py + pr);
  pg.addColorStop(0, '#BFE6FB'); pg.addColorStop(1, '#6F86DA');
  ctx.fillStyle = pg; ctx.fill(); ctx.strokeStyle = '#FFD34D'; ctx.lineWidth = 3.4 * u; ctx.stroke();
  ctx.strokeStyle = '#C99018'; ctx.lineWidth = 1 * u;
  ctx.beginPath(); ctx.arc(cx, py, pr + 1.8 * u, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx - pr * 0.32, py - pr * 0.32, pr * 0.28, 0, TAU);
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
  // The cabin window (back pane) with its three decks
  const { x, y, w, h } = home, wr = w * 0.36;
  roundRect(ctx, x, y, w, h, wr);
  const wg = ctx.createLinearGradient(0, y, 0, y + h);
  wg.addColorStop(0, '#2E3470'); wg.addColorStop(1, '#525AA2');
  ctx.fillStyle = wg; ctx.fill();
  ctx.save(); roundRect(ctx, x, y, w, h, wr); ctx.clip();
  for (let d = 0; d < home.decks; d++) {
    const dy = deckY(home, d);
    ctx.fillStyle = '#E6D6F7'; ctx.fillRect(x, dy - 1 * u, w, d ? 5 * u : h);
    ctx.strokeStyle = '#B79AE0'; ctx.lineWidth = 1.4 * u;
    ctx.beginPath(); ctx.moveTo(x, dy - 1 * u); ctx.lineTo(x + w, dy - 1 * u); ctx.stroke();
  }
  // twinkling control lights along the top
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(x + w * (0.3 + i * 0.2), y + h * 0.07, 2.4 * u, 0, TAU);
    ctx.fillStyle = ['#FFE27A', '#7CE8D0', '#FF8FB8'][i]; ctx.fill();
  }
  ctx.restore();
}

function drawRocketFront(ctx, home, lidAngle, u, glow) {
  const { x: hx, y: hy, w: hw, h: hh } = home.hull, cx = hx + hw / 2, bot = hy + hh;
  const { x, y, w, h } = home, wr = w * 0.36;
  // Glass sheen over the cabin window
  ctx.save(); roundRect(ctx, x, y, w, h, wr); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.14, y); ctx.lineTo(x + w * 0.3, y);
  ctx.lineTo(x + w * 0.1, y + h); ctx.lineTo(x - w * 0.06, y + h); ctx.closePath(); ctx.fill();
  ctx.restore();
  // Silver bezel with rivets
  roundRect(ctx, x, y, w, h, wr);
  ctx.strokeStyle = '#B9B3E6'; ctx.lineWidth = 4.5 * u; ctx.stroke();
  ctx.strokeStyle = '#4F4A99'; ctx.lineWidth = 1.5 * u; ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.arc(x - 6.5 * u + (i % 2) * (w + 13 * u), y + h * (0.3 + (i >> 1) * 0.4), 1.8 * u, 0, Math.PI * 2); ctx.fill();
  }
  // The middle fin, seen edge-on, in front of the low hull
  ctx.beginPath();
  ctx.moveTo(cx - hw * 0.035, bot - hh * 0.12); ctx.lineTo(cx + hw * 0.035, bot - hh * 0.12);
  ctx.lineTo(cx + hw * 0.06, bot + hw * 0.15); ctx.lineTo(cx - hw * 0.06, bot + hw * 0.15); ctx.closePath();
  ctx.fillStyle = '#6A57E0'; ctx.fill(); ctx.strokeStyle = '#3E3192'; ctx.lineWidth = 1.8 * u; ctx.stroke();
  // Hatch lid over the window if an escape artist is aboard
  if (lidAngle !== null && lidAngle !== undefined) {
    const lh = 10 * u, lw = w * 0.9;
    ctx.save();
    ctx.translate(x + w * 0.05, y - 1 * u);
    ctx.rotate(-lidAngle * 0.30);
    roundRect(ctx, 0, -lh, lw, lh, 5 * u);
    ctx.fillStyle = '#D9D4F5'; ctx.fill(); ctx.strokeStyle = '#4F4A99'; ctx.lineWidth = 2.2 * u; ctx.stroke();
    roundRect(ctx, lw / 2 - 8 * u, -lh - 4 * u, 16 * u, 5 * u, 2.5 * u);
    ctx.fillStyle = '#FFD34D'; ctx.fill(); ctx.strokeStyle = '#C99018'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
  }
  if (glow > 0) {
    ctx.strokeStyle = `rgba(255,214,90,${0.4 + glow * 0.5})`;
    ctx.lineWidth = (3 + glow * 3) * u;
    ctx.setLineDash([10 * u, 8 * u]); ctx.lineDashOffset = -performance.now() / 40;
    roundRect(ctx, hx - 8 * u, hy - 8 * u, hw + 16 * u, hh + 16 * u, 14 * u); ctx.stroke();
    ctx.setLineDash([]);
  }
}

// The "Domov" pill under the home (also sets the label font)
const homeTextWidths = new Map();

export function homeLabelBox(ctx, home, u) {
  const fs = Math.round(14 * u), h = fs * 1.75;
  ctx.font = `800 ${fs}px ${FONT}`;
  let textWidth = homeTextWidths.get(fs);
  if (textWidth === undefined) {
    textWidth = ctx.measureText('Domov').width;
    homeTextWidths.set(fs, textWidth);
  }
  const w = h * 1.2 + textWidth + fs * 0.8;
  // (under the rocket it sits just below the engine bell)
  const y = home.hull ? home.hull.y + home.hull.h + home.hull.w * 0.16 + 1 * u : home.y + home.h - 3 * u;
  return { x: home.x + home.w / 2 - w / 2, y, w, h, fs };
}

// Feet position of the n-th hamster living in the home
export function homeSlotPos(home, slot) {
  if (home.decks) {
    // the rocket: two to a deck from the bottom up, then one more in the middle of each
    const i = slot % 9, d = i < 6 ? i >> 1 : i - 6;
    return { x: home.x + home.w * (i < 6 ? (i % 2 ? 0.74 : 0.26) : 0.5), y: deckY(home, d) - (i < 6 ? 0 : 3) };
  }
  const front = [0.42, 0.74, 0.16, 0.58], back = [0.50, 0.80, 0.30, 0.66];
  const i = slot % 8;
  const fx = i < 4 ? front[i] : back[i - 4];
  return { x: home.x + home.w * fx, y: home.y + home.h * (i < 4 ? 0.93 : 0.82) };
}

// ───── Structures ─────

function floorShadow(ctx, cx, cy, rx, ry) {
  ctx.fillStyle = 'rgba(120,80,40,0.18)';
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}

// Hiding places and tubes of the newer worlds are drawn in their own module (worlds3.js)
const SKINS = { house: {}, tube: {} };
export function registerSkin(kind, name, draw) { SKINS[kind][name] = draw; }

// Tube: opaque plastic pipe with two open mouths. `inside` are the hamsters
// travelling through — only the part poking out of a mouth is visible.
export function drawTube(ctx, s, u, inside, outfit) {
  if (s.skin && SKINS.tube[s.skin]) { SKINS.tube[s.skin](ctx, s, u, inside, outfit); return; }
  const r = s.r, len = s.length, mrx = r * 0.42;
  ctx.save();
  ctx.translate(s.px1, s.py1);
  floorShadow(ctx, Math.cos(s.angle) * len / 2, Math.sin(s.angle) * len / 2 + r * 0.95, len / 2 + mrx, r * 0.32);
  ctx.rotate(s.angle);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  // Body
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(0, -r); ctx.lineTo(len, -r);
    ctx.ellipse(len, 0, mrx, r, 0, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(0, r);
    ctx.ellipse(0, 0, mrx, r, 0, Math.PI / 2, Math.PI * 1.5);
    ctx.closePath();
  };
  const g = ctx.createLinearGradient(0, -r, 0, r);
  g.addColorStop(0, '#B5E6DC'); g.addColorStop(0.45, '#8ED3C7'); g.addColorStop(1, '#6CBDB0');
  body(); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = '#4C9C90'; ctx.lineWidth = 2 * u; ctx.stroke();

  // Ring joints
  const nRings = Math.max(1, Math.round(len / (58 * u)) - 1);
  for (let i = 1; i <= nRings; i++) {
    const x = (len / (nRings + 1)) * i;
    ctx.beginPath(); ctx.ellipse(x, 0, mrx * 0.7, r + 2.5 * u, 0, -Math.PI / 2, Math.PI / 2);
    ctx.strokeStyle = '#FFD46B'; ctx.lineWidth = 7 * u; ctx.stroke();
    ctx.strokeStyle = '#D9A23B'; ctx.lineWidth = 1.2 * u;
    ctx.beginPath(); ctx.ellipse(x + 3.5 * u, 0, mrx * 0.7, r + 2.5 * u, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x - 3.5 * u, 0, mrx * 0.7, r + 2.5 * u, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  }
  // Highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 4 * u;
  ctx.beginPath(); ctx.moveTo(mrx, -r * 0.58); ctx.lineTo(len - mrx * 0.2, -r * 0.58); ctx.stroke();

  // Mouths
  for (const ex of [0, len]) {
    const mg = ctx.createLinearGradient(0, -r, 0, r);
    mg.addColorStop(0, '#2F5F5A'); mg.addColorStop(1, '#4A857D');
    ctx.beginPath(); ctx.ellipse(ex, 0, mrx, r, 0, 0, Math.PI * 2);
    ctx.fillStyle = mg; ctx.fill();
    ctx.strokeStyle = '#B5E6DC'; ctx.lineWidth = 4 * u; ctx.stroke();
    ctx.strokeStyle = '#4C9C90'; ctx.lineWidth = 1.3 * u;
    ctx.beginPath(); ctx.ellipse(ex, 0, mrx + 2 * u, r + 2 * u, 0, 0, Math.PI * 2); ctx.stroke();
  }

  // Hamsters entering / leaving through the mouths
  if (inside && inside.length) {
    ctx.save();
    const BIG = 4000;
    ctx.beginPath();
    ctx.rect(-BIG, -BIG, BIG, BIG * 2);
    ctx.ellipse(0, 0, mrx * 0.9, r * 0.94, 0, 0, Math.PI * 2);
    ctx.rect(len, -BIG, BIG, BIG * 2);
    ctx.ellipse(len, 0, mrx * 0.9, r * 0.94, 0, 0, Math.PI * 2);
    ctx.clip();
    for (const h of inside) {
      ctx.save();
      ctx.translate(h.tunnelData.along, r - h.radius * 0.68 - 4 * u);
      if (!h.facingRight) ctx.scale(-1, 1);
      h.drawLocal(ctx, outfit, true);
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.restore();
}

// Hiding place standing on the floor; one skin per room. occupants: hamsters
// hiding inside. s.wob > 0 → it just got tapped (wobbles).
export function drawHouse(ctx, s, u, occupants, t, outfit) {
  const { px, py, w, h } = s;
  const skin = s.skin || 'house';
  if (SKINS.house[skin]) { SKINS.house[skin](ctx, s, u, occupants, t, outfit); return; }
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  floorShadow(ctx, px, py + 2 * u, w * 0.58, 9 * u);
  const peeking = occupants.filter(o => o.peekTimer > 0)[0];
  const rise = peeking ? Math.min(1, (2.2 - peeking.peekTimer) * 5, peeking.peekTimer * 5) : 0;
  const wob = s.wob > 0 ? Math.sin(s.wob * 30) * 0.05 * Math.min(1, s.wob * 4) : 0;
  const blink = occupants.length && (t + occupants[0].id) % 2.6 < 0.15;
  ctx.save();
  ctx.translate(px, py); ctx.rotate(wob); ctx.translate(-px, -py);

  if (skin === 'foam' || skin === 'gift' || skin === 'suitcase' || skin === 'bucket' || skin === 'cushion' || skin === 'crater' || skin === 'picture') {
    // the hamster pops out of the top
    const topY = skin === 'foam' ? py - h * 0.62 : skin === 'suitcase' ? py - h * 0.50 : skin === 'bucket' ? py - h * 0.70 : skin === 'cushion' ? py - h * 0.54 : skin === 'crater' ? py - h * 0.58 : skin === 'picture' ? py - h * 0.78 : py - h * 0.60;
    const fr = w * 0.24;
    const hamster = () => {
      if (!peeking) return;
      ctx.save();
      ctx.beginPath(); ctx.rect(px - w, py - h * 3, w * 2, h * 3 - (py - topY) + 3 * u); ctx.clip();
      ctx.translate(px, topY + fr * 0.55 - rise * fr * 1.25);
      peeking.drawPeek(ctx, outfit, fr, t);
      ctx.restore();
    };
    if (skin === 'cushion') {
      // cozy plump sofa cushion / knitted pouf: hamster pops out from behind it!
      hamster();
      const bw = w * 0.94, bh = h * 0.56;
      // cute corner tassels
      ctx.fillStyle = '#FFD34D'; ctx.strokeStyle = '#C99628'; ctx.lineWidth = 1.4 * u;
      for (const d of [-1, 1]) {
        ctx.beginPath(); ctx.arc(px + d * bw * 0.50, py - bh * 0.14, 5 * u, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(px + d * bw * 0.44, py - bh * 0.92, 4.5 * u, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      // cushion body
      ctx.beginPath();
      ctx.moveTo(px - bw * 0.46, py - 2 * u);
      ctx.quadraticCurveTo(px - bw * 0.54, py - bh * 0.52, px - bw * 0.40, py - bh * 0.94);
      ctx.quadraticCurveTo(px, py - bh * 1.08, px + bw * 0.40, py - bh * 0.94);
      ctx.quadraticCurveTo(px + bw * 0.54, py - bh * 0.52, px + bw * 0.46, py - 2 * u);
      ctx.quadraticCurveTo(px, py + 5 * u, px - bw * 0.46, py - 2 * u);
      ctx.closePath();
      const cg = ctx.createLinearGradient(px, py - bh, px, py);
      cg.addColorStop(0, '#F7A88C'); cg.addColorStop(1, '#E67D5C');
      ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = '#B85438'; ctx.lineWidth = 2 * u; ctx.stroke();
      // quilted diamond stitch & centre button
      ctx.strokeStyle = 'rgba(255,245,230,0.45)'; ctx.lineWidth = 1.4 * u;
      ctx.beginPath();
      ctx.moveTo(px - bw * 0.28, py - bh * 0.50); ctx.lineTo(px, py - bh * 0.78); ctx.lineTo(px + bw * 0.28, py - bh * 0.50); ctx.lineTo(px, py - bh * 0.22); ctx.closePath();
      ctx.stroke();
      ctx.beginPath(); ctx.arc(px, py - bh * 0.50, 5.5 * u, 0, Math.PI * 2);
      ctx.fillStyle = '#FFE28A'; ctx.fill(); ctx.strokeStyle = '#B85438'; ctx.lineWidth = 1.5 * u; ctx.stroke();
      if (occupants.length && !peeking && !blink) {
        ctx.fillStyle = '#2A1F1B';
        for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(px + d * w * 0.10, py - bh * 0.96 - Math.abs(Math.sin(t * 5 + px)) * 1.5 * u, 2.3 * u, 0, Math.PI * 2); ctx.fill(); }
      }
    } else if (skin === 'crater') {
      // glowing Moon crater pod: hamster pops up over the rim
      const tw = w * 0.86, bw = w * 0.98, bh = h * 0.56, rimY = py - bh;
      // dark inner crater bowl
      ctx.beginPath(); ctx.ellipse(px, rimY + 2 * u, tw * 0.44, 10 * u, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#3B3F70'; ctx.fill(); ctx.strokeStyle = '#7CE8D0'; ctx.lineWidth = 2.2 * u; ctx.stroke();
      if (occupants.length && !peeking && !blink) {
        ctx.fillStyle = '#FFF8CC';
        for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(px + d * tw * 0.11, rimY - 1 * u + Math.abs(Math.sin(t * 5 + px)) * 1.4 * u, 2.5 * u, 0, Math.PI * 2); ctx.fill(); }
      }
      hamster();
      // front crater ridge
      ctx.beginPath();
      ctx.moveTo(px - tw * 0.46, rimY + 2 * u);
      ctx.quadraticCurveTo(px - bw * 0.52, py - bh * 0.28, px - bw * 0.48, py - 2 * u);
      ctx.quadraticCurveTo(px, py + 7 * u, px + bw * 0.48, py - 2 * u);
      ctx.quadraticCurveTo(px + bw * 0.52, py - bh * 0.28, px + tw * 0.46, rimY + 2 * u);
      ctx.quadraticCurveTo(px, rimY + 18 * u, px - tw * 0.46, rimY + 2 * u);
      ctx.closePath();
      const mg = ctx.createLinearGradient(px, rimY, px, py);
      mg.addColorStop(0, '#B7BEDE'); mg.addColorStop(1, '#8C95BC');
      ctx.fillStyle = mg; ctx.fill(); ctx.strokeStyle = '#5F6894'; ctx.lineWidth = 2 * u; ctx.stroke();
      // little moon dimples + glowing teal rim
      ctx.fillStyle = 'rgba(85,92,135,0.35)';
      ctx.beginPath(); ctx.ellipse(px - w * 0.18, py - bh * 0.34, 6 * u, 4 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(px + w * 0.22, py - bh * 0.24, 5 * u, 3.2 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(140,245,220,0.75)'; ctx.lineWidth = 2 * u;
      ctx.beginPath(); ctx.moveTo(px - tw * 0.42, rimY + 4 * u); ctx.quadraticCurveTo(px, rimY + 18 * u, px + tw * 0.42, rimY + 4 * u); ctx.stroke();
    } else if (skin === 'bucket') {
      // tin bucket: whoever hides inside pops up over the rim
      const tw = w * 0.74, bw = w * 0.54, bh = h * 0.72, rimY = py - bh;
      const TIN = '#A9C3DA', DARK = '#5F7F9E', LIGHT = '#D6E6F2';
      // the far side of the rim and the dark inside
      ctx.beginPath(); ctx.ellipse(px, rimY, tw / 2, 7 * u, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#4A5F78'; ctx.fill(); ctx.strokeStyle = DARK; ctx.lineWidth = 2 * u; ctx.stroke();
      if (occupants.length && !peeking && !blink) {   // two eyes just over the rim
        ctx.fillStyle = '#FFFFFF';
        for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(px + d * tw * 0.11, rimY - 1.5 * u + Math.abs(Math.sin(t * 5 + px)) * 1.5 * u, 2.4 * u, 0, Math.PI * 2); ctx.fill(); }
      }
      hamster();
      // the body in front
      ctx.beginPath();
      ctx.moveTo(px - tw / 2, rimY); ctx.lineTo(px - bw / 2, py - 5 * u); ctx.quadraticCurveTo(px, py + 5 * u, px + bw / 2, py - 5 * u); ctx.lineTo(px + tw / 2, rimY);
      ctx.quadraticCurveTo(px, rimY + 14 * u, px - tw / 2, rimY); ctx.closePath();
      const bg = ctx.createLinearGradient(px - tw / 2, 0, px + tw / 2, 0);
      bg.addColorStop(0, TIN); bg.addColorStop(0.3, LIGHT); bg.addColorStop(0.62, TIN); bg.addColorStop(1, '#8FAAC4');
      ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = DARK; ctx.lineWidth = 2 * u; ctx.stroke();
      // hoops, the handle hanging down in front, a paint drip
      ctx.strokeStyle = 'rgba(95,127,158,0.6)'; ctx.lineWidth = 1.6 * u;
      for (const k of [0.3, 0.72]) {
        const yy = rimY + bh * k, ww = tw / 2 + (bw / 2 - tw / 2) * k;
        ctx.beginPath(); ctx.moveTo(px - ww, yy); ctx.quadraticCurveTo(px, yy + 10 * u, px + ww, yy); ctx.stroke();
      }
      ctx.strokeStyle = '#7C8BA8'; ctx.lineWidth = 2.6 * u;
      ctx.beginPath(); ctx.moveTo(px - tw / 2 + 2 * u, rimY + 3 * u); ctx.quadraticCurveTo(px, rimY + bh * 0.72, px + tw / 2 - 2 * u, rimY + 3 * u); ctx.stroke();
      ctx.fillStyle = '#C98A4E'; roundRect(ctx, px - 9 * u, rimY + bh * 0.33, 18 * u, 7 * u, 3.5 * u); ctx.fill(); ctx.strokeStyle = '#8E6238'; ctx.lineWidth = 1.2 * u; ctx.stroke();
      ctx.fillStyle = '#E8743B';
      ctx.beginPath(); ctx.moveTo(px + tw * 0.2, rimY + 5 * u); ctx.quadraticCurveTo(px + tw * 0.26, rimY + 26 * u, px + tw * 0.3, rimY + 4 * u); ctx.quadraticCurveTo(px + tw * 0.36, rimY + 15 * u, px + tw * 0.4, rimY + 2.5 * u); ctx.closePath(); ctx.fill();
    } else if (skin === 'suitcase') {
      // old travel suitcase: the lid opens when somebody peeks out
      const bw = w * 0.92, bh = h * 0.50, lh = h * 0.17, lift = rise * h * 0.42 + (occupants.length && !peeking ? Math.abs(Math.sin(t * 7 + px)) * 2.5 * u : 0);
      const LEATHER = '#B9794A', DARK = '#7E4E2C', TRIM = '#E9C98F';
      hamster();
      roundRect(ctx, px - bw / 2, py - bh, bw, bh, 7 * u);
      ctx.fillStyle = LEATHER; ctx.fill(); ctx.strokeStyle = DARK; ctx.lineWidth = 2 * u; ctx.stroke();
      // straps, corner caps and travel stickers
      ctx.fillStyle = TRIM;
      for (const d of [-1, 1]) ctx.fillRect(px + d * bw * 0.27 - bw * 0.04, py - bh + 1 * u, bw * 0.08, bh - 2 * u);
      ctx.fillStyle = DARK;
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(px + d * bw / 2, py - 10 * u); ctx.quadraticCurveTo(px + d * bw / 2, py, px + d * (bw / 2 - 10 * u), py); ctx.lineTo(px + d * bw / 2, py); ctx.closePath(); ctx.fill(); }
      ctx.beginPath(); ctx.arc(px - bw * 0.06, py - bh * 0.42, 7 * u, 0, Math.PI * 2); ctx.fillStyle = '#7CC4F0'; ctx.fill(); ctx.strokeStyle = '#FFFDF8'; ctx.lineWidth = 1.5 * u; ctx.stroke();
      ctx.save(); ctx.translate(px + bw * 0.1, py - bh * 0.5); ctx.rotate(0.2); roundRect(ctx, -6 * u, -4.5 * u, 15 * u, 10 * u, 2 * u); ctx.fillStyle = '#F58FB0'; ctx.fill(); ctx.stroke(); ctx.restore();
      drawIcon(ctx, 'star', px - bw * 0.06, py - bh * 0.42, 9 * u);
      // lid with the handle (hinged at the back, flies up)
      ctx.save();
      ctx.translate(px + rise * bw * 0.30, py - bh - lift); ctx.rotate(rise * 0.45);
      ctx.strokeStyle = DARK; ctx.lineWidth = 3.4 * u;
      ctx.beginPath(); ctx.arc(0, -lh, bw * 0.13, Math.PI, 0); ctx.stroke();
      roundRect(ctx, -bw / 2 - 2 * u, -lh, bw + 4 * u, lh + 1 * u, 6 * u);
      ctx.fillStyle = '#C98A58'; ctx.fill(); ctx.lineWidth = 2 * u; ctx.stroke();
      ctx.fillStyle = TRIM;
      for (const d of [-1, 1]) ctx.fillRect(d * bw * 0.27 - bw * 0.04, -lh + 1 * u, bw * 0.08, lh - 1 * u);
      ctx.fillStyle = '#F2C84B'; ctx.strokeStyle = '#B5892A'; ctx.lineWidth = 1.2 * u;
      for (const d of [-1, 1]) { roundRect(ctx, d * bw * 0.27 - 4 * u, -5 * u, 8 * u, 7 * u, 1.5 * u); ctx.fill(); ctx.stroke(); }
      ctx.restore();
      if (occupants.length && !peeking) {   // eyes in the gap under the lid
        ctx.fillStyle = '#3A2418'; ctx.fillRect(px - bw * 0.3, py - bh - lift - 1 * u, bw * 0.6, lift + 2 * u);
        if (!blink && lift > 1.5 * u) { ctx.fillStyle = '#fff'; for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(px + d * bw * 0.12, py - bh - lift / 2, 1.6 * u, 0, Math.PI * 2); ctx.fill(); } }
      }
    } else if (skin === 'gift') {
      const bw = w * 0.80, bh = h * 0.60, lift = rise * h * 0.50 + (occupants.length && !peeking ? Math.abs(Math.sin(t * 7 + px)) * 2.5 * u : 0);
      hamster();
      roundRect(ctx, px - bw / 2, py - bh, bw, bh, 5 * u);
      ctx.fillStyle = '#EF6B7B'; ctx.fill(); ctx.strokeStyle = '#B8394B'; ctx.lineWidth = 2 * u; ctx.stroke();
      ctx.fillStyle = '#FFE08A'; ctx.fillRect(px - bw * 0.09, py - bh, bw * 0.18, bh);
      ctx.strokeStyle = 'rgba(184,57,75,0.35)'; ctx.lineWidth = 1.2 * u;
      for (const [dx, dy] of [[-0.30, 0.3], [0.30, 0.5], [-0.26, 0.74], [0.28, 0.82]]) {
        ctx.beginPath(); ctx.arc(px + bw * dx, py - bh * (1 - dy), 3 * u, 0, Math.PI * 2); ctx.stroke();
      }
      // lid (flies up when somebody peeks out)
      ctx.save();
      ctx.translate(px + rise * bw * 0.34, py - bh - lift); ctx.rotate(rise * 0.5);
      roundRect(ctx, -bw / 2 - 5 * u, -h * 0.14, bw + 10 * u, h * 0.18, 4 * u);
      ctx.fillStyle = '#F58F9B'; ctx.fill(); ctx.strokeStyle = '#B8394B'; ctx.lineWidth = 2 * u; ctx.stroke();
      ctx.fillStyle = '#FFE08A'; ctx.fillRect(-bw * 0.09, -h * 0.14, bw * 0.18, h * 0.18);
      ctx.fillStyle = '#FFD75E'; ctx.strokeStyle = '#D9A23B'; ctx.lineWidth = 1.5 * u;
      for (const d of [-1, 1]) {
        ctx.beginPath(); ctx.ellipse(d * bw * 0.14, -h * 0.20, bw * 0.15, h * 0.085, d * -0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(0, -h * 0.16, 4 * u, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
      if (occupants.length && !peeking) {   // eyes in the gap under the lid
        ctx.fillStyle = '#4A2E22'; ctx.fillRect(px - bw * 0.3, py - bh - lift - 1 * u, bw * 0.6, lift + 2 * u);
        if (!blink && lift > 1.5 * u) { ctx.fillStyle = '#fff'; for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(px + d * bw * 0.12, py - bh - lift / 2, 1.6 * u, 0, Math.PI * 2); ctx.fill(); } }
      }
    } else if (skin === 'picture') {
      // framed flower picture on a little easel: a decoration, not a second home
      const bw = w * 0.70, bh = h * 0.58, top = py - bh - 6 * u;
      hamster();
      ctx.strokeStyle = '#C9A27A'; ctx.lineWidth = 4 * u; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px - bw * 0.32, py - 1 * u); ctx.lineTo(px - bw * 0.06, top + bh * 0.72);
      ctx.moveTo(px + bw * 0.32, py - 1 * u); ctx.lineTo(px + bw * 0.06, top + bh * 0.72);
      ctx.stroke();
      roundRect(ctx, px - bw / 2, top, bw, bh, 5 * u);
      ctx.fillStyle = '#FFFDF8'; ctx.fill(); ctx.strokeStyle = '#C99668'; ctx.lineWidth = 5 * u; ctx.stroke();
      roundRect(ctx, px - bw / 2 + 5 * u, top + 5 * u, bw - 10 * u, bh - 10 * u, 3 * u);
      ctx.fillStyle = '#F4FBFF'; ctx.fill();
      ctx.fillStyle = '#7CCB8B';
      ctx.beginPath(); ctx.moveTo(px, top + bh * 0.78); ctx.quadraticCurveTo(px + 2 * u, top + bh * 0.55, px + 1 * u, top + bh * 0.42); ctx.lineWidth = 2 * u; ctx.strokeStyle = '#5CA86E'; ctx.stroke();
      ctx.fillStyle = '#F58BA8';
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        ctx.beginPath(); ctx.ellipse(px + Math.cos(a) * 7 * u, top + bh * 0.40 + Math.sin(a) * 7 * u, 4.2 * u, 6 * u, a, 0, Math.PI * 2); ctx.fill();
      }
      ctx.beginPath(); ctx.arc(px, top + bh * 0.40, 4.2 * u, 0, Math.PI * 2); ctx.fillStyle = '#FFE08A'; ctx.fill();
      if (occupants.length && !peeking && !blink) {
        ctx.fillStyle = '#2A1F1B';
        for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(px + d * w * 0.08, top - 2 * u, 2.2 * u, 0, Math.PI * 2); ctx.fill(); }
      }
    } else {
      // pile of bath foam
      const blobs = [[-0.34, -0.16, 0.24], [0.32, -0.15, 0.25], [0, -0.20, 0.30], [-0.18, -0.40, 0.24], [0.16, -0.42, 0.25], [0, -0.58, 0.20], [-0.44, -0.04, 0.14], [0.45, -0.04, 0.14]];
      const pile = (fill) => {
        for (const [bx, by, br] of blobs) {
          const k = 1 + Math.sin(t * 2 + bx * 9) * 0.03;
          ctx.beginPath(); ctx.arc(px + bx * w, py + by * h * 1.05, br * w * k, 0, Math.PI * 2);
          if (fill) { ctx.fillStyle = '#FFFFFF'; ctx.fill(); } else { ctx.strokeStyle = '#A9D3EA'; ctx.lineWidth = 3 * u; ctx.stroke(); }
        }
      };
      pile(false); pile(true);
      hamster();
      // front blobs cover the hamster's feet
      ctx.fillStyle = '#FFFFFF';
      for (const [bx, by, br] of blobs.slice(0, 3)) { ctx.beginPath(); ctx.arc(px + bx * w, py + by * h * 1.05, br * w, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = 'rgba(169,211,234,0.8)'; ctx.lineWidth = 1.4 * u;
      for (const [bx, by, br] of [[-0.25, -0.22, 0.07], [0.2, -0.3, 0.05], [0.05, -0.1, 0.06], [-0.08, -0.45, 0.05], [0.33, -0.1, 0.05]]) {
        ctx.beginPath(); ctx.arc(px + bx * w, py + by * h, br * w, 0.3, 2.2); ctx.stroke();
      }
      if (occupants.length && !peeking && !blink) {   // two eyes in the foam
        ctx.fillStyle = '#2A1F1B';
        for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(px + d * w * 0.09, py - h * 0.36, 2.6 * u, 0, Math.PI * 2); ctx.fill(); }
      }
    }
    ctx.restore();
    return;
  }

  // Skins with a dark doorway at the front
  const dw = s.doorW, dh = s.doorH, dx = s.doorX;
  const door = () => {
    ctx.beginPath();
    ctx.moveTo(dx - dw / 2, py - 1.5 * u);
    ctx.lineTo(dx - dw / 2, py - dh + dw / 2);
    ctx.arc(dx, py - dh + dw / 2, dw / 2, Math.PI, 0);
    ctx.lineTo(dx + dw / 2, py - 1.5 * u);
    ctx.closePath();
  };
  let frame = '#C9A27A';
  if (skin === 'box') {
    // cereal box lying on its side
    const bw = w * 0.98, bh = h * 0.66;
    roundRect(ctx, px - bw / 2, py - bh, bw, bh, 5 * u);
    ctx.fillStyle = '#FFD46B'; ctx.fill(); ctx.strokeStyle = '#D9A23B'; ctx.lineWidth = 2 * u; ctx.stroke();
    ctx.save(); roundRect(ctx, px - bw / 2, py - bh, bw, bh, 5 * u); ctx.clip();
    ctx.fillStyle = '#F58FB0'; ctx.fillRect(px - bw / 2, py - bh, bw, bh * 0.26);
    ctx.fillStyle = '#FFF3C4';
    for (const [sx, sy, sr] of [[-0.36, 0.52, 0.07], [-0.38, 0.80, 0.05], [0.36, 0.5, 0.07], [0.38, 0.8, 0.055]]) {
      ctx.beginPath(); ctx.arc(px + bw * sx, py - bh * (1 - sy), bw * sr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    drawIcon(ctx, 'star', px - bw * 0.36, py - bh * 0.87, 13 * u); drawIcon(ctx, 'star', px + bw * 0.36, py - bh * 0.87, 13 * u);
    frame = '#D9A23B';
  } else if (skin === 'pot') {
    // terracotta flower pot tipped on its side, a daisy still in it
    const bw = w * 0.92, bh = h * 0.62;
    ctx.strokeStyle = '#5FAE6E'; ctx.lineWidth = 3 * u;
    ctx.beginPath(); ctx.moveTo(px + bw * 0.30, py - bh * 0.9); ctx.quadraticCurveTo(px + bw * 0.5, py - bh * 1.3, px + bw * 0.42, py - h * 0.90); ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3; ctx.beginPath(); ctx.arc(px + bw * 0.42 + Math.cos(a) * 6 * u, py - h * 0.90 + Math.sin(a) * 6 * u, 4 * u, 0, Math.PI * 2); ctx.fill(); }
    ctx.beginPath(); ctx.arc(px + bw * 0.42, py - h * 0.90, 4 * u, 0, Math.PI * 2); ctx.fillStyle = '#FFC83D'; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px - bw * 0.40, py); ctx.lineTo(px - bw * 0.50, py - bh * 0.80);
    ctx.quadraticCurveTo(px, py - bh * 1.12, px + bw * 0.50, py - bh * 0.80); ctx.lineTo(px + bw * 0.40, py);
    ctx.closePath(); ctx.fillStyle = '#E58F5E'; ctx.fill(); ctx.strokeStyle = '#B5653A'; ctx.lineWidth = 2 * u; ctx.stroke();
    roundRect(ctx, px - bw * 0.56, py - bh * 1.0, bw * 1.12, bh * 0.26, 5 * u);
    ctx.fillStyle = '#F0A473'; ctx.fill(); ctx.stroke();
    frame = '#B5653A';
  } else if (skin === 'birdhouse') {
    // cozy winter wooden birdhouse with snowy pitched roof & winter berries
    const wallTop = py - h * 0.58, wl = px - w * 0.40, ww = w * 0.80;
    roundRect(ctx, wl, wallTop - 4 * u, ww, py - wallTop + 4 * u, 5 * u);
    ctx.fillStyle = '#E8C59A'; ctx.fill();
    ctx.strokeStyle = '#A67A4B'; ctx.lineWidth = 2 * u; ctx.stroke();
    // plank seams
    ctx.strokeStyle = 'rgba(166,122,75,0.35)'; ctx.lineWidth = 1.2 * u;
    for (let i = 1; i < 4; i++) {
      const lx = wl + ww * i / 4;
      ctx.beginPath(); ctx.moveTo(lx, wallTop); ctx.lineTo(lx, py - 2 * u); ctx.stroke();
    }
    frame = '#8E6238';
  } else {
    const wallTop = py - h * 0.56, wl = px - w * 0.44, ww = w * 0.88;
    roundRect(ctx, wl, wallTop - 6 * u, ww, py - wallTop + 6 * u, 6 * u);
    ctx.fillStyle = '#FFF1DC'; ctx.fill();
    ctx.strokeStyle = '#C9A27A'; ctx.lineWidth = 2 * u; ctx.stroke();
    ctx.strokeStyle = 'rgba(201,162,122,0.35)'; ctx.lineWidth = 1.2 * u;
    for (let i = 1; i < 4; i++) {
      const ly = wallTop + (py - wallTop) * i / 4;
      ctx.beginPath(); ctx.moveTo(wl + 4 * u, ly); ctx.lineTo(wl + ww - 4 * u, ly); ctx.stroke();
    }
  }

  const dg = ctx.createLinearGradient(0, py - dh, 0, py);
  dg.addColorStop(0, '#4A2E22'); dg.addColorStop(1, '#6B4636');
  door(); ctx.fillStyle = dg; ctx.fill();
  if (peeking) {
    ctx.save(); door(); ctx.clip();
    const fr = dw * 0.47;
    ctx.translate(dx, py - fr * 0.55 + (1 - rise) * fr * 1.6);
    peeking.drawPeek(ctx, outfit, fr, t);
    ctx.restore();
  } else if (occupants.length && !blink) {
    // somebody is in there: two eyes glinting in the dark
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(dx + d * dw * 0.17, py - dh * 0.52, 2.6 * u, 0, Math.PI * 2); ctx.fill(); }
  }
  door(); ctx.strokeStyle = frame; ctx.lineWidth = 3 * u; ctx.stroke();

  if (skin === 'house') {
    // Roof with scalloped shingles
    const wallTop = py - h * 0.56;
    const roof = () => {
      ctx.beginPath();
      ctx.moveTo(px - w / 2, wallTop);
      ctx.lineTo(px, py - h + 4 * u);
      ctx.lineTo(px + w / 2, wallTop);
      ctx.closePath();
    };
    roof(); ctx.fillStyle = '#F4909A'; ctx.fill();
    ctx.save(); roof(); ctx.clip();
    ctx.strokeStyle = 'rgba(190,70,90,0.45)'; ctx.lineWidth = 1.4 * u;
    const sr = 9 * u;
    let rowI = 0;
    for (let y = wallTop - 2 * u; y > py - h; y -= sr * 0.95, rowI++) {
      for (let x = px - w / 2 - (rowI % 2 ? sr : 0); x < px + w / 2 + sr; x += sr * 2) {
        ctx.beginPath(); ctx.arc(x + sr, y - sr * 0.2, sr, 0.1, Math.PI - 0.1); ctx.stroke();
      }
    }
    ctx.restore();
    roof(); ctx.strokeStyle = '#D9606E'; ctx.lineWidth = 5 * u; ctx.stroke();
    drawIcon(ctx, 'heart', px, py - h * 0.71, 17 * u);
  } else if (skin === 'birdhouse') {
    // snowy pitched roof + winter berries + perch under doorway
    const wallTop = py - h * 0.58;
    const roof = () => {
      ctx.beginPath();
      ctx.moveTo(px - w * 0.50, wallTop + 3 * u);
      ctx.lineTo(px, py - h + 4 * u);
      ctx.lineTo(px + w * 0.50, wallTop + 3 * u);
      ctx.closePath();
    };
    roof(); ctx.fillStyle = '#6FA2C8'; ctx.fill();
    ctx.strokeStyle = '#4B7AA0'; ctx.lineWidth = 3.5 * u; ctx.stroke();
    // thick snowy cap on the roof
    ctx.beginPath();
    ctx.moveTo(px - w * 0.52, wallTop + 1 * u);
    ctx.quadraticCurveTo(px - w * 0.24, py - h * 0.80, px, py - h + 2 * u);
    ctx.quadraticCurveTo(px + w * 0.24, py - h * 0.80, px + w * 0.52, wallTop + 1 * u);
    ctx.quadraticCurveTo(px + w * 0.34, wallTop + 10 * u, px + w * 0.16, wallTop + 4 * u);
    ctx.quadraticCurveTo(px, wallTop + 10 * u, px - w * 0.16, wallTop + 4 * u);
    ctx.quadraticCurveTo(px - w * 0.34, wallTop + 10 * u, px - w * 0.52, wallTop + 1 * u);
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.strokeStyle = '#BDD4EC'; ctx.lineWidth = 1.6 * u; ctx.stroke();
    // tiny holly leaf & red berries on roof peak
    ctx.fillStyle = '#5CA86E';
    ctx.beginPath(); ctx.ellipse(px - 6 * u, py - h * 0.76, 6 * u, 3 * u, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(px + 6 * u, py - h * 0.76, 6 * u, 3 * u, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#E8535B';
    for (const [bx, by] of [[-2.5, -0.76], [2.5, -0.76], [0, -0.79]]) {
      ctx.beginPath(); ctx.arc(px + bx * u, py + by * h, 2.6 * u, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// Running wheel on a stand. occupant: hamster running inside (or null).
export function drawWheel(ctx, s, u, occupant, outfit) {
  const { px, py, R, cy } = s;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  floorShadow(ctx, px, py + 2 * u, R * 0.95, 8 * u);

  // Stand behind the drum
  ctx.strokeStyle = '#8E78C8'; ctx.lineWidth = 9 * u;
  ctx.beginPath();
  ctx.moveTo(px - R * 0.70, py - 3 * u); ctx.lineTo(px, cy); ctx.lineTo(px + R * 0.70, py - 3 * u);
  ctx.stroke();
  ctx.strokeStyle = '#B79AE0'; ctx.lineWidth = 6 * u; ctx.stroke();
  roundRect(ctx, px - R * 0.95, py - 7 * u, R * 1.9, 9 * u, 4.5 * u);
  ctx.fillStyle = '#B79AE0'; ctx.fill(); ctx.strokeStyle = '#8E78C8'; ctx.lineWidth = 1.5 * u; ctx.stroke();

  // Back of the drum
  ctx.beginPath(); ctx.arc(px, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,250,235,0.6)'; ctx.fill();

  // Spokes + rungs turn with the wheel
  ctx.save(); ctx.translate(px, cy); ctx.rotate(s.spin || 0);
  ctx.strokeStyle = '#F2CE7A'; ctx.lineWidth = 2.5 * u;
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI / 3;
    ctx.beginPath(); ctx.moveTo(-Math.cos(a) * R, -Math.sin(a) * R); ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R); ctx.stroke();
  }
  ctx.strokeStyle = '#D9A23B'; ctx.lineWidth = 2.2 * u;
  for (let i = 0; i < 18; i++) {
    const a = i * Math.PI / 9;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * R * 0.83, Math.sin(a) * R * 0.83);
    ctx.lineTo(Math.cos(a) * R * 0.97, Math.sin(a) * R * 0.97); ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(px, cy, 5 * u, 0, Math.PI * 2);
  ctx.fillStyle = '#F27BA5'; ctx.fill(); ctx.strokeStyle = '#C2255C'; ctx.lineWidth = 1.5 * u; ctx.stroke();

  if (occupant) occupant.draw(ctx, outfit);

  // Rim in front
  ctx.beginPath(); ctx.arc(px, cy, R, 0, Math.PI * 2);
  ctx.strokeStyle = '#D9A23B'; ctx.lineWidth = 8 * u; ctx.stroke();
  ctx.strokeStyle = '#FFD46B'; ctx.lineWidth = 5 * u; ctx.stroke();

  // Front brackets holding the drum
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(px + d * R * 0.80, py - 4 * u); ctx.lineTo(px + d * R * 0.58, cy + R * 0.84);
    ctx.strokeStyle = '#8E78C8'; ctx.lineWidth = 8 * u; ctx.stroke();
    ctx.strokeStyle = '#B79AE0'; ctx.lineWidth = 5 * u; ctx.stroke();
  }
}

// Arched wooden bridge. Deck centre line: y = py + 6u − sin(πt)·arch
export function drawBridge(ctx, s, u) {
  const { px, py, pw, arch } = s;
  const deckY = (t) => py + 6 * u - Math.sin(Math.PI * t) * arch;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  floorShadow(ctx, px + pw / 2, py + 17 * u, pw * 0.52, 8 * u);

  // Back handrail
  const railH = 24 * u;
  ctx.strokeStyle = WOOD_D; ctx.lineWidth = 6 * u;
  for (const t of [0.04, 0.5, 0.96]) {
    const x = px + pw * t;
    ctx.beginPath(); ctx.moveTo(x, deckY(t) - 6 * u); ctx.lineTo(x, deckY(t) - railH - 8 * u); ctx.stroke();
  }
  const rail = () => {
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) {
      const t = 0.02 + 0.96 * i / 16, x = px + pw * t, y = deckY(t) - railH - 8 * u;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
  };
  rail(); ctx.strokeStyle = WOOD_D; ctx.lineWidth = 7 * u; ctx.stroke();
  rail(); ctx.strokeStyle = WOOD_L; ctx.lineWidth = 4 * u; ctx.stroke();
  ctx.strokeStyle = WOOD; ctx.lineWidth = 3.4 * u;
  for (const t of [0.04, 0.5, 0.96]) {
    const x = px + pw * t;
    ctx.beginPath(); ctx.moveTo(x, deckY(t) - 6 * u); ctx.lineTo(x, deckY(t) - railH - 8 * u); ctx.stroke();
  }

  // Side beam under the planks
  ctx.beginPath();
  for (let i = 0; i <= 16; i++) {
    const t = i / 16, x = px + pw * t, y = deckY(t) + 10 * u;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.lineTo(px + pw, py + 17 * u);
  ctx.quadraticCurveTo(px + pw / 2, py + 17 * u - arch * 1.5, px, py + 17 * u);
  ctx.closePath();
  ctx.fillStyle = '#C99A62'; ctx.fill();
  ctx.strokeStyle = WOOD_D; ctx.lineWidth = 1.5 * u; ctx.stroke();

  // Planks
  const n = Math.max(6, Math.round(pw / (17 * u)));
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, tm = (t0 + t1) / 2;
    const x = px + pw * tm, y = deckY(tm);
    const ang = Math.atan2(deckY(t1) - deckY(t0), pw / n);
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    roundRect(ctx, -pw / n / 2 + 1 * u, -11 * u, pw / n - 2 * u, 22 * u, 3 * u);
    ctx.fillStyle = i % 2 ? WOOD : WOOD_L; ctx.fill();
    ctx.strokeStyle = WOOD_D; ctx.lineWidth = 1.4 * u; ctx.stroke();
    ctx.restore();
  }
}

// ───── Coins ─────
export function drawCoin(ctx, coin, u) {
  const { x, y, lifetime } = coin;
  const alpha = Math.min(1, lifetime * 0.6);
  const t = performance.now() / 1000;
  const scale = 1 + 0.07 * Math.sin(t * 5 + x);
  ctx.save();
  ctx.globalAlpha = alpha;
  floorShadow(ctx, x, y + 17 * u, 12 * u, 3.5 * u);
  drawIcon(ctx, 'coin', x, y - Math.abs(Math.sin(t * 2.4 + x)) * 4 * u, 34 * u * scale);
  // sparkle
  const sp = (t * 0.8 + x * 0.01) % 1;
  ctx.globalAlpha = alpha * Math.sin(sp * Math.PI);
  ctx.fillStyle = '#fff';
  star4(ctx, x + 11 * u, y - 13 * u, 5 * u);
  ctx.restore();
}

function star4(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
}

// ───── Bonuses ─────
export const BONUS_COLORS = { bait: '#F27BA5', slowmo: '#B79AE0', magnet: '#EF6B7B', freeze: '#6FC3EE' };
export const BONUS_NAMES  = { bait: 'Návnada', slowmo: 'Zpomalení', magnet: 'Magnet', freeze: 'Zmrazení' };

export function drawBonus(ctx, bonus, u) {
  const { x, y, type, lifetime } = bonus;
  const alpha = Math.min(1, lifetime * 0.5);
  const t = performance.now() / 1000;
  const bob = Math.sin(t * 3 + x) * 4 * u;
  const col = BONUS_COLORS[type] || '#F9C846';
  ctx.save();
  ctx.globalAlpha = alpha;
  floorShadow(ctx, x, y + 26 * u, 16 * u, 4 * u);
  ctx.translate(x, y + bob);
  // glow ring
  ctx.beginPath(); ctx.arc(0, 0, (27 + Math.sin(t * 4) * 2) * u, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.globalAlpha = alpha * 0.25; ctx.fill();
  ctx.globalAlpha = alpha;
  ctx.beginPath(); ctx.arc(0, 0, 21 * u, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFDF8'; ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 3.5 * u; ctx.stroke();
  drawIcon(ctx, type, 0, 0, 28 * u);
  ctx.restore();
}

// Active power-up badge with a shrinking timer ring
export function drawPowerUpBadge(ctx, type, frac, x, y, u) {
  const col = BONUS_COLORS[type] || '#F9C846';
  const fs = Math.round(14 * u), R = 19 * u;
  ctx.save();
  ctx.font = `800 ${fs}px ${FONT}`;
  const label = BONUS_NAMES[type] || '';
  const tw = ctx.measureText(label).width;
  roundRect(ctx, x, y, R * 2 + tw + 18 * u, R * 2 + 8 * u, R + 4 * u);
  ctx.fillStyle = 'rgba(255,253,248,0.94)'; ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
  const cx = x + R + 4 * u, cy = y + R + 4 * u;
  ctx.beginPath(); ctx.arc(cx, cy, R - 2 * u, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
  ctx.strokeStyle = col; ctx.lineWidth = 4 * u; ctx.lineCap = 'round'; ctx.stroke();
  drawIcon(ctx, type, cx, cy, 22 * u);
  ctx.fillStyle = '#6B3A1E'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(label, cx + R + 4 * u, cy + 1);
  ctx.restore();
}

// ───── Tutorial arrow ─────
// keep: a box the arrow must not paint over (the "Domov" label)
export function drawTutorialArrow(ctx, hx, hy, tx, ty, u, keep) {
  const dx = tx - hx, dy = ty - hy;
  const len = Math.sqrt(dx*dx + dy*dy);
  if (len < 30) return;
  const ux = dx / len, uy = dy / len;
  const prog = (performance.now() % 1400) / 1400;
  const mx = hx + ux * len * prog, my = hy + uy * len * prog;

  ctx.save();
  if (keep) {
    const m = 3 * u;
    roundRect(ctx, keep.x - m, keep.y - m, keep.w + 2 * m, keep.h + 2 * m, keep.h / 2 + m);
    ctx.rect(-1e4, -1e4, 2e4, 2e4); ctx.clip('evenodd');
  }
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 9 * u;
  ctx.setLineDash([14 * u, 12 * u]);
  ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx - ux * 14 * u, ty - uy * 14 * u); ctx.stroke();
  ctx.strokeStyle = '#F2679B'; ctx.lineWidth = 5 * u;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.save(); ctx.translate(tx, ty); ctx.rotate(Math.atan2(dy, dx));
  ctx.beginPath(); ctx.moveTo(6 * u, 0); ctx.lineTo(-18 * u, -13 * u); ctx.lineTo(-18 * u, 13 * u); ctx.closePath();
  ctx.fillStyle = '#F2679B'; ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5 * u; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();

  // Moving paw dot
  ctx.beginPath(); ctx.arc(mx, my, 9 * u, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFDF8'; ctx.fill();
  ctx.strokeStyle = '#F2679B'; ctx.lineWidth = 3 * u; ctx.stroke();
  ctx.restore();
}

// ───── Hint bubble at the bottom of the play area ─────
// Hint pill on the wall strip (where it cannot cover a hamster); long hints
// wrap to two lines. region: { cx, cy, maxW, maxH }. Returns the box it covers.
export function drawHint(ctx, text, u, alpha, region) {
  if (alpha <= 0) return null;
  let fs = Math.max(16, Math.round(17 * u));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `900 ${fs}px ${FONT}`;
  let lines = [text];
  if (ctx.measureText(text).width > region.maxW - fs * 3.6) {
    const words = text.split(' '); let best = 1, bd = 1e9;
    for (let i = 1; i < words.length; i++) {
      const d = Math.abs(ctx.measureText(words.slice(0, i).join(' ')).width - ctx.measureText(words.slice(i).join(' ')).width);
      if (d < bd) { bd = d; best = i; }
    }
    lines = [words.slice(0, best).join(' '), words.slice(best).join(' ')];
    const widest = Math.max(...lines.map(l => ctx.measureText(l).width));
    fs = Math.floor(Math.min(fs, region.maxH / 3.7, fs * (region.maxW - fs * 3.6) / widest));
    ctx.font = `900 ${fs}px ${FONT}`;
  }
  const tw = Math.max(...lines.map(l => ctx.measureText(l).width));
  const bw = tw + fs * 3.4, bh = fs * (1.3 + lines.length * 1.2);
  const x = region.cx - bw / 2, y = region.cy - bh / 2;
  roundRect(ctx, x, y, bw, bh, Math.min(bh / 2, fs * 1.5));
  // Opaque white at rest (globalAlpha is 1): pale brown on a see-through pink
  // pill failed 4.5:1 once the pink wall showed through.
  ctx.fillStyle = '#FFFFFF'; ctx.fill();
  ctx.strokeStyle = '#C2255C'; ctx.lineWidth = 3; ctx.stroke();
  drawIcon(ctx, 'hamster', x + fs * 1.5, y + bh / 2, fs * 1.7);
  ctx.fillStyle = '#3F2214'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, x + fs * 2.6, y + bh / 2 + 1 + (i - (lines.length - 1) / 2) * fs * 1.2));
  ctx.restore();
  return { x, y, w: bw, h: bh };
}

export function drawPowerUpGlow(ctx, type, w, h) {
  const cols = { slowmo:'rgba(150,120,230,0.08)', freeze:'rgba(120,200,255,0.14)', bait:'rgba(255,200,80,0.07)', magnet:'rgba(255,100,160,0.07)' };
  if (cols[type]) {
    ctx.fillStyle = cols[type];
    ctx.fillRect(0, 0, w, h);
  }
}

// ───── Utility ─────
export function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
