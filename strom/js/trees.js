// Tree shapes and scene backgrounds (scene space is 1000 x 1200)
import { TAU, rr, rng, starPath, hexA } from './util.js';

export const SCENE_W = 1000;
export const SCENE_H = 1200;
const CX = 500;

const T = (y0, y1, w) => ({ y0, y1, w });

export const TREES = {
  smrk: {
    name: 'Smrček', zig: true, teeth: [5, 6, 7, 8],
    tiers: [T(190, 430, 150), T(330, 620, 215), T(500, 820, 275), T(690, 1010, 330)],
    cols: ['#1c7449', '#2f9e63', '#63c98c'],
  },
  jedle: {
    name: 'Kulatá jedlička', zig: false, teeth: [4, 5, 6],
    tiers: [T(215, 480, 185), T(390, 730, 265), T(610, 1005, 335)],
    cols: ['#1c7a63', '#35ab8a', '#7fdcba'],
  },
  stihly: {
    name: 'Štíhlý stromek', zig: true, teeth: [4, 5, 6, 7],
    tiers: [T(150, 400, 105), T(310, 600, 145), T(500, 810, 180), T(700, 1015, 212)],
    cols: ['#19633f', '#28895a', '#55b782'],
  },
  kvetinac: {
    name: 'Stromeček v květináči', zig: true, teeth: [4, 5, 6], pot: true,
    tiers: [T(500, 690, 120), T(620, 830, 165), T(750, 965, 205)],
    cols: ['#2b8a41', '#4db560', '#93de9b'],
  },
  borovice: {
    name: 'Borovice se sněhem', zig: true, teeth: [5, 6, 7, 8, 9], snow: true,
    tiers: [T(180, 395, 135), T(315, 555, 185), T(465, 715, 235), T(625, 870, 282), T(780, 1015, 325)],
    cols: ['#175f4b', '#288a6c', '#55b596'],
  },
  vlastni: { name: 'Nakreslím si vlastní', tiers: [], own: true },
};

export function treeTip(id) {
  const t = TREES[id];
  return t && t.tiers.length ? { x: CX, y: t.tiers[0].y0 } : { x: CX, y: 200 };
}
export function treeBase(id) {
  const t = TREES[id];
  return t && t.tiers.length ? t.tiers[t.tiers.length - 1].y1 : 1010;
}
export function treeSpan(id) {
  return { top: treeTip(id).y, bottom: treeBase(id) };
}

// Forgiving "is this point on the tree" test; pad widens the silhouette
export function inTree(id, x, y, pad = 0) {
  const t = TREES[id];
  if (!t) return false;
  if (!t.tiers.length) return x > 60 && x < 940 && y > 80 && y < 1100;
  for (const r of t.tiers) {
    if (y < r.y0 - pad || y > r.y1 + pad) continue;
    const f = Math.max(0, Math.min(1, (y - r.y0) / (r.y1 - r.y0)));
    if (Math.abs(x - CX) <= r.w * f + pad) return true;
  }
  return false;
}

function tierPath(c, r, n, zig) {
  const hgt = r.y1 - r.y0, step = 2 * r.w / n, depth = zig ? -hgt * 0.16 : hgt * 0.13;
  c.beginPath();
  c.moveTo(CX, r.y0);
  c.quadraticCurveTo(CX + r.w * 0.42, r.y0 + hgt * 0.62, CX + r.w, r.y1);
  for (let i = 0; i < n; i++) {
    const xa = CX + r.w - i * step;
    c.quadraticCurveTo(xa - step / 2, r.y1 + depth, xa - step, r.y1);
  }
  c.quadraticCurveTo(CX - r.w * 0.42, r.y0 + hgt * 0.62, CX, r.y0);
  c.closePath();
}

function edgePath(c, r, n, zig) {
  const hgt = r.y1 - r.y0, step = 2 * r.w / n, depth = zig ? -hgt * 0.16 : hgt * 0.13;
  c.beginPath();
  c.moveTo(CX + r.w, r.y1);
  for (let i = 0; i < n; i++) {
    const xa = CX + r.w - i * step;
    c.quadraticCurveTo(xa - step / 2, r.y1 + depth, xa - step, r.y1);
  }
}

export function drawTree(c, id) {
  const t = TREES[id];
  if (!t || !t.tiers.length) return;
  const base = treeBase(id), wmax = t.tiers[t.tiers.length - 1].w;
  c.save();
  c.fillStyle = 'rgba(60,40,30,.16)';
  c.beginPath(); c.ellipse(CX, base + (t.pot ? 122 : 70), wmax * (t.pot ? 0.6 : 0.85), 24, 0, 0, TAU); c.fill();
  if (t.pot) {
    c.fillStyle = '#8a5a33'; c.fillRect(CX - 16, base - 40, 32, 50);
    c.beginPath(); c.moveTo(CX - 82, base + 4); c.lineTo(CX + 82, base + 4); c.lineTo(CX + 62, base + 124); c.lineTo(CX - 62, base + 124); c.closePath();
    const g = c.createLinearGradient(CX - 80, 0, CX + 80, 0);
    g.addColorStop(0, '#ea7a84'); g.addColorStop(1, '#c9485a');
    c.fillStyle = g; c.fill();
    c.fillStyle = 'rgba(255,255,255,.75)';
    for (const [x, y] of [[-44, 50], [-12, 72], [22, 48], [46, 80], [-30, 100], [8, 104]]) { c.beginPath(); c.arc(CX + x, base + y, 7, 0, TAU); c.fill(); }
    rr(c, CX - 94, base - 8, 188, 30, 10); c.fillStyle = '#f39aa2'; c.fill();
  } else {
    rr(c, CX - 30, base - 60, 60, 132, 8);
    const g = c.createLinearGradient(CX - 30, 0, CX + 30, 0);
    g.addColorStop(0, '#a06a3d'); g.addColorStop(1, '#774a28');
    c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(60,30,10,.25)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(CX - 10, base + 10); c.lineTo(CX - 8, base + 62); c.moveTo(CX + 12, base + 6); c.lineTo(CX + 10, base + 50); c.stroke();
  }
  for (let i = t.tiers.length - 1; i >= 0; i--) {
    const r = t.tiers[i], n = t.teeth[i], hgt = r.y1 - r.y0;
    tierPath(c, r, n, t.zig);
    const g = c.createLinearGradient(0, r.y0, 0, r.y1 + 10);
    g.addColorStop(0, i ? t.cols[0] : t.cols[1]);
    g.addColorStop(0.3, i ? t.cols[0] : t.cols[1]);
    g.addColorStop(0.62, t.cols[1]);
    g.addColorStop(1, t.cols[2]);
    c.fillStyle = g; c.fill();
    c.save(); c.clip();
    // needle texture
    const rnd = rng(31 + i * 17 + r.w);
    c.lineCap = 'round'; c.lineWidth = 3.5;
    for (let k = 0; k < 16 + i * 9; k++) {
      const f = 0.3 + rnd() * 0.66, y = r.y0 + hgt * f, x = CX + (rnd() * 2 - 1) * r.w * f * 0.82;
      c.strokeStyle = k % 3 ? 'rgba(255,255,255,.16)' : 'rgba(0,40,20,.14)';
      c.beginPath(); c.moveTo(x - 8, y); c.quadraticCurveTo(x, y + 8, x + 8, y); c.stroke();
    }
    if (t.snow) {
      edgePath(c, r, n, t.zig);
      c.strokeStyle = '#ffffff'; c.lineWidth = 46; c.lineJoin = 'round'; c.stroke();
      edgePath(c, r, n, t.zig);
      c.strokeStyle = 'rgba(190,220,245,.55)'; c.lineWidth = 12; c.stroke();
      if (i === 0) { c.fillStyle = '#fff'; c.beginPath(); c.arc(CX, r.y0, 42, 0, TAU); c.fill(); }
    }
    c.restore();
    tierPath(c, r, n, t.zig);
    c.strokeStyle = hexA(t.cols[0], 0.55); c.lineWidth = 3; c.lineJoin = 'round'; c.stroke();
  }
  c.restore();
}

/* ───────────── backgrounds ───────────── */

function floor(c, y0) {
  const g = c.createLinearGradient(0, y0, 0, SCENE_H);
  g.addColorStop(0, '#e2b78b'); g.addColorStop(1, '#cf9b6b');
  c.fillStyle = g; c.fillRect(0, y0, SCENE_W, SCENE_H - y0);
  c.strokeStyle = 'rgba(120,70,30,.22)'; c.lineWidth = 3;
  let row = 0;
  for (let y = y0 + 48; y < SCENE_H; y += 52, row++) {
    c.beginPath(); c.moveTo(0, y); c.lineTo(SCENE_W, y); c.stroke();
    for (let x = (row % 2) * 130 + 90; x < SCENE_W; x += 260) { c.beginPath(); c.moveTo(x, y - 52); c.lineTo(x, y); c.stroke(); }
  }
  c.fillStyle = '#fffaf2'; c.fillRect(0, y0 - 24, SCENE_W, 24);
  c.fillStyle = 'rgba(120,70,30,.15)'; c.fillRect(0, y0, SCENE_W, 5);
}

function rug(c) {
  c.fillStyle = '#d9606b'; c.beginPath(); c.ellipse(CX, 1092, 440, 92, 0, 0, TAU); c.fill();
  c.fillStyle = '#fbeee0'; c.beginPath(); c.ellipse(CX, 1092, 404, 76, 0, 0, TAU); c.fill();
  c.strokeStyle = '#e98b9a'; c.lineWidth = 6; c.setLineDash([18, 14]);
  c.beginPath(); c.ellipse(CX, 1092, 368, 60, 0, 0, TAU); c.stroke();
  c.setLineDash([]);
}

function wallDots(c, col, yMax) {
  c.fillStyle = col;
  let row = 0;
  for (let y = 46; y < yMax; y += 72, row++) {
    for (let x = (row % 2) * 36 + 22; x < SCENE_W; x += 72) { c.beginPath(); c.arc(x, y, 4.5, 0, TAU); c.fill(); }
  }
}

function wreath(c, x, y) {
  c.strokeStyle = '#d9606b'; c.lineWidth = 7;
  c.beginPath(); c.moveTo(x, y - 62); c.lineTo(x, y - 128); c.stroke();
  c.fillStyle = '#b98455'; c.beginPath(); c.arc(x, y - 130, 7, 0, TAU); c.fill();
  c.strokeStyle = '#2f9e63'; c.lineWidth = 36;
  c.beginPath(); c.arc(x, y, 58, 0, TAU); c.stroke();
  const rnd = rng(5);
  c.lineCap = 'round'; c.lineWidth = 6;
  for (let i = 0; i < 44; i++) {
    const a = i / 44 * TAU, r = 44 + rnd() * 28;
    c.strokeStyle = i % 2 ? '#1f7a4d' : '#63c98c';
    c.beginPath(); c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    c.lineTo(x + Math.cos(a + 0.22) * (r + 9), y + Math.sin(a + 0.22) * (r + 9)); c.stroke();
  }
  for (const a of [0.4, 1.3, 2.5, 3.4, 4.3, 5.5]) {
    c.fillStyle = '#e5484d'; c.beginPath(); c.arc(x + Math.cos(a) * 58, y + Math.sin(a) * 58, 8, 0, TAU); c.fill();
  }
  for (const k of [-1, 1]) {
    c.beginPath(); c.moveTo(x, y + 56); c.bezierCurveTo(x + k * 14, y + 30, x + k * 46, y + 34, x + k * 42, y + 56);
    c.bezierCurveTo(x + k * 46, y + 78, x + k * 14, y + 76, x, y + 56); c.closePath();
    c.fillStyle = '#e5484d'; c.fill();
    c.beginPath(); c.moveTo(x, y + 58); c.lineTo(x + k * 24, y + 100); c.lineTo(x + k * 8, y + 92); c.closePath(); c.fill();
  }
  c.fillStyle = '#c9343a'; c.beginPath(); c.arc(x, y + 56, 9, 0, TAU); c.fill();
}

const WIN = { x: 88, y: 168, w: 264, h: 334 };

function windowStatic(c) {
  // curtain rod
  rr(c, 30, 116, 380, 12, 6); c.fillStyle = '#b98455'; c.fill();
  c.beginPath(); c.arc(30, 122, 11, 0, TAU); c.arc(410, 122, 11, 0, TAU); c.fill();
  // frame + night
  c.save(); c.shadowColor = 'rgba(90,50,30,.25)'; c.shadowBlur = 14; c.shadowOffsetY = 5;
  rr(c, 70, 150, 300, 370, 14); c.fillStyle = '#fffaf2'; c.fill();
  c.restore();
  const g = c.createLinearGradient(0, WIN.y, 0, WIN.y + WIN.h);
  g.addColorStop(0, '#26356d'); g.addColorStop(1, '#6f86c4');
  rr(c, WIN.x, WIN.y, WIN.w, WIN.h, 6); c.fillStyle = g; c.fill();
  c.save(); c.clip();
  c.fillStyle = 'rgba(255,244,196,.25)'; c.beginPath(); c.arc(296, 232, 44, 0, TAU); c.fill();
  c.fillStyle = '#fff4c4'; c.beginPath(); c.arc(296, 232, 27, 0, TAU); c.fill();
  const rnd = rng(11);
  c.fillStyle = 'rgba(255,255,255,.8)';
  for (let i = 0; i < 16; i++) { c.beginPath(); c.arc(WIN.x + rnd() * WIN.w, WIN.y + rnd() * 180, 1.6 + rnd() * 1.6, 0, TAU); c.fill(); }
  c.fillStyle = '#c9dcf2'; c.beginPath(); c.ellipse(150, 520, 170, 70, 0, 0, TAU); c.fill();
  c.fillStyle = '#1f6a54';
  c.beginPath(); c.moveTo(150, 372); c.lineTo(178, 470); c.lineTo(122, 470); c.closePath(); c.fill();
  c.fillStyle = '#f2f8ff'; c.beginPath(); c.ellipse(310, 530, 170, 80, 0, 0, TAU); c.fill();
  c.restore();
}
function windowFront(c) {
  c.fillStyle = '#fffaf2';
  c.fillRect(215, WIN.y, 10, WIN.h); c.fillRect(WIN.x, 328, WIN.w, 10);
  c.save(); c.shadowColor = 'rgba(90,50,30,.2)'; c.shadowBlur = 8; c.shadowOffsetY = 4;
  rr(c, 54, 508, 332, 24, 9); c.fill();
  c.restore();
  // curtains
  for (const k of [0, 1]) {
    c.save();
    if (k) { c.translate(440, 0); c.scale(-1, 1); }
    c.beginPath(); c.moveTo(44, 124); c.lineTo(156, 124); c.quadraticCurveTo(146, 330, 64, 428);
    c.quadraticCurveTo(84, 490, 72, 566); c.lineTo(44, 566); c.closePath();
    const g = c.createLinearGradient(44, 0, 156, 0);
    g.addColorStop(0, '#e9798a'); g.addColorStop(0.5, '#f4a3b0'); g.addColorStop(1, '#e58796');
    c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(180,60,80,.25)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(80, 124); c.quadraticCurveTo(84, 300, 56, 420); c.moveTo(118, 124); c.quadraticCurveTo(112, 310, 62, 424); c.stroke();
    rr(c, 44, 418, 34, 16, 7); c.fillStyle = '#f6c945'; c.fill();
    c.restore();
  }
}

function bgRoom(c) {
  const g = c.createLinearGradient(0, 0, 0, 980);
  g.addColorStop(0, '#fdebdc'); g.addColorStop(1, '#f8dcc8');
  c.fillStyle = g; c.fillRect(0, 0, SCENE_W, 980);
  wallDots(c, 'rgba(255,255,255,.6)', 950);
  windowStatic(c);
  windowFront(c);
  wreath(c, 842, 300);
  floor(c, 980);
  rug(c);
}

function bgPaper(c) {
  c.fillStyle = '#fffdf8'; c.fillRect(0, 0, SCENE_W, SCENE_H);
  c.strokeStyle = '#f3c9d2'; c.lineWidth = 6; c.setLineDash([2, 22]); c.lineCap = 'round';
  rr(c, 30, 30, SCENE_W - 60, SCENE_H - 60, 30); c.stroke();
  c.setLineDash([]);
  c.fillStyle = '#eef6fc'; c.beginPath(); c.ellipse(CX, 1120, 420, 46, 0, 0, TAU); c.fill();
}

function bgNight(c) {
  const g = c.createLinearGradient(0, 0, 0, 940);
  g.addColorStop(0, '#1b2757'); g.addColorStop(0.6, '#4a5fa5'); g.addColorStop(1, '#93a8dc');
  c.fillStyle = g; c.fillRect(0, 0, SCENE_W, SCENE_H);
  const rnd = rng(23);
  for (let i = 0; i < 70; i++) {
    c.fillStyle = `rgba(255,255,255,${0.4 + rnd() * 0.6})`;
    c.beginPath(); c.arc(rnd() * SCENE_W, rnd() * 640, 1.5 + rnd() * 2.4, 0, TAU); c.fill();
  }
  for (const [x, y] of [[130, 120], [640, 90], [420, 60], [900, 420]]) { starPath(c, x, y, 11, 4.5, 4); c.fillStyle = '#fff6c9'; c.fill(); }
  c.fillStyle = 'rgba(255,244,196,.18)'; c.beginPath(); c.arc(820, 190, 96, 0, TAU); c.fill();
  c.fillStyle = '#fff4c4'; c.beginPath(); c.arc(820, 190, 58, 0, TAU); c.fill();
  c.fillStyle = 'rgba(230,215,160,.6)';
  c.beginPath(); c.arc(800, 172, 10, 0, TAU); c.arc(838, 206, 14, 0, TAU); c.arc(812, 218, 6, 0, TAU); c.fill();
  c.fillStyle = '#b9cdea'; c.beginPath(); c.ellipse(240, 990, 520, 150, 0, 0, TAU); c.fill();
  c.fillStyle = '#cbdbf2'; c.beginPath(); c.ellipse(820, 1010, 500, 160, 0, 0, TAU); c.fill();
  // little cottage
  c.fillStyle = '#7d4e3c'; c.fillRect(70, 770, 150, 96);
  c.fillStyle = '#5c3829'; c.fillRect(176, 716, 22, 44);
  c.fillStyle = '#f6fbff'; c.beginPath(); c.moveTo(48, 778); c.lineTo(145, 700); c.lineTo(242, 778); c.closePath(); c.fill();
  rr(c, 170, 708, 34, 12, 6); c.fill();
  c.fillStyle = '#ffd76a'; rr(c, 92, 800, 40, 38, 5); c.fill();
  c.fillStyle = '#5c3829'; c.fillRect(110, 800, 4, 38); c.fillRect(92, 817, 40, 4);
  rr(c, 160, 808, 38, 58, 5); c.fill();
  for (const [x, y, s] of [[330, 850, 1], [880, 860, 1.2], [950, 830, 0.8]]) {
    c.fillStyle = '#1f6a54';
    c.beginPath(); c.moveTo(x, y - 90 * s); c.lineTo(x + 34 * s, y); c.lineTo(x - 34 * s, y); c.closePath(); c.fill();
    c.fillStyle = '#f2f8ff';
    c.beginPath(); c.moveTo(x, y - 90 * s); c.lineTo(x + 14 * s, y - 54 * s); c.lineTo(x - 14 * s, y - 54 * s); c.closePath(); c.fill();
  }
  const g2 = c.createLinearGradient(0, 900, 0, SCENE_H);
  g2.addColorStop(0, '#f6faff'); g2.addColorStop(1, '#d6e4f5');
  c.fillStyle = g2;
  c.beginPath(); c.moveTo(0, 950); c.quadraticCurveTo(250, 890, 520, 940); c.quadraticCurveTo(800, 990, 1000, 930);
  c.lineTo(1000, 1200); c.lineTo(0, 1200); c.closePath(); c.fill();
}

const FIRE = { x: 86, y: 716, w: 150, h: 240 };

function bgFire(c) {
  const g = c.createLinearGradient(0, 0, 0, 980);
  g.addColorStop(0, '#f6dcc6'); g.addColorStop(1, '#efc9ac');
  c.fillStyle = g; c.fillRect(0, 0, SCENE_W, 980);
  wallDots(c, 'rgba(255,255,255,.4)', 950);
  // picture on the wall
  c.save(); c.shadowColor = 'rgba(90,50,30,.25)'; c.shadowBlur = 12; c.shadowOffsetY = 5;
  rr(c, 730, 170, 210, 170, 10); c.fillStyle = '#b98455'; c.fill(); c.restore();
  rr(c, 746, 186, 178, 138, 4); c.fillStyle = '#bfe0f5'; c.fill();
  c.save(); c.clip();
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(740, 330); c.lineTo(800, 236); c.lineTo(850, 300); c.lineTo(890, 250); c.lineTo(940, 330); c.closePath(); c.fill();
  c.fillStyle = '#fff4c4'; c.beginPath(); c.arc(890, 214, 14, 0, TAU); c.fill();
  c.restore();
  floor(c, 980);
  // fireplace
  rr(c, 30, 610, 262, 370, 10); c.fillStyle = '#c9705a'; c.fill();
  c.save(); c.clip();
  c.strokeStyle = 'rgba(255,230,210,.5)'; c.lineWidth = 4;
  let row = 0;
  for (let y = 610; y < 980; y += 34, row++) {
    c.beginPath(); c.moveTo(30, y); c.lineTo(292, y); c.stroke();
    for (let x = 30 + (row % 2) * 33; x < 292; x += 66) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 34); c.stroke(); }
  }
  c.restore();
  c.beginPath(); c.moveTo(FIRE.x, 980); c.lineTo(FIRE.x, FIRE.y + 60); c.quadraticCurveTo(FIRE.x + FIRE.w / 2, FIRE.y - 40, FIRE.x + FIRE.w, FIRE.y + 60); c.lineTo(FIRE.x + FIRE.w, 980); c.closePath();
  c.fillStyle = '#33201f'; c.fill();
  c.strokeStyle = '#6b3f2a'; c.lineWidth = 16; c.lineCap = 'round';
  c.beginPath(); c.moveTo(112, 962); c.lineTo(210, 944); c.moveTo(112, 944); c.lineTo(210, 962); c.stroke();
  c.save(); c.shadowColor = 'rgba(90,50,30,.3)'; c.shadowBlur = 10; c.shadowOffsetY = 5;
  rr(c, 12, 582, 298, 32, 9); c.fillStyle = '#8a5a33'; c.fill(); c.restore();
  // stockings
  const cols = ['#e5484d', '#3fae5a', '#4a90e2'];
  cols.forEach((col, i) => {
    const x = 62 + i * 82, y = 612;
    c.fillStyle = col;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 30, y); c.lineTo(x + 30, y + 50);
    c.quadraticCurveTo(x + 30, y + 76, x + 4, y + 76); c.quadraticCurveTo(x - 20, y + 76, x - 18, y + 58);
    c.quadraticCurveTo(x - 14, y + 46, x, y + 48); c.closePath(); c.fill();
    rr(c, x - 4, y - 4, 38, 16, 7); c.fillStyle = '#fff'; c.fill();
  });
  rug(c);
}

const STATIC = { room: bgRoom, paper: bgPaper, night: bgNight, fire: bgFire };

export function drawBgStatic(c, id) {
  (STATIC[id] || bgRoom)(c);
}

function snowDots(c, n, seed, x0, y0, w, h, t, rmin, rmax) {
  const rnd = rng(seed);
  c.fillStyle = 'rgba(255,255,255,.92)';
  for (let i = 0; i < n; i++) {
    const sx = rnd(), sy = rnd(), sp = 22 + rnd() * 38, r = rmin + rnd() * (rmax - rmin), ph = rnd() * TAU;
    const x = x0 + ((sx * w + Math.sin(t * 0.9 + ph) * 14) % w + w) % w;
    const y = y0 + (sy * h + t * sp) % h;
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
}

// Animated bits drawn above the static background (but below the tree)
export function drawBgAnim(c, id, t) {
  if (id === 'room' || !STATIC[id]) {
    c.save();
    c.beginPath(); c.rect(WIN.x, WIN.y, WIN.w, WIN.h); c.clip();
    snowDots(c, 26, 3, WIN.x, WIN.y, WIN.w, WIN.h, t, 2, 4.5);
    c.restore();
    windowFront(c);
  } else if (id === 'night') {
    snowDots(c, 44, 9, 0, 0, SCENE_W, 940, t, 2.5, 6);
  } else if (id === 'fire') {
    c.save();
    c.translate(FIRE.x + FIRE.w / 2, 950);
    for (const [dx, hgt, wd, col, ph] of [[-30, 120, 30, '#f5893b', 0], [26, 104, 28, '#f5893b', 2], [0, 150, 36, '#ffab3d', 4], [-4, 92, 22, '#ffe27a', 1]]) {
      const k = 1 + 0.12 * Math.sin(t * 7 + ph) + 0.06 * Math.sin(t * 17 + ph);
      const sway = Math.sin(t * 4 + ph) * 6;
      c.beginPath(); c.moveTo(dx - wd, 0);
      c.bezierCurveTo(dx - wd, -hgt * 0.5 * k, dx + sway - 6, -hgt * 0.7 * k, dx + sway, -hgt * k);
      c.bezierCurveTo(dx + sway + 6, -hgt * 0.7 * k, dx + wd, -hgt * 0.5 * k, dx + wd, 0);
      c.closePath(); c.fillStyle = col; c.fill();
    }
    c.restore();
  }
}

function glow(c, x, y, r, col, a) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, hexA(col, a)); g.addColorStop(1, hexA(col, 0));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}

// Light sources of the background that stay bright when the room is dark
export function drawBgGlow(c, id, t) {
  if (id === 'room' || !STATIC[id]) {
    glow(c, 296, 232, 130, '#fff4c4', 0.5);
  } else if (id === 'night') {
    glow(c, 820, 190, 190, '#fff4c4', 0.55);
    glow(c, 112, 819, 80, '#ffd76a', 0.7);
  } else if (id === 'fire') {
    glow(c, FIRE.x + FIRE.w / 2, 900, 330 + Math.sin(t * 7) * 14, '#ff9a3d', 0.6);
  }
}
