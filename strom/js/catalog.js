// Catalogue of everything that can be put on the tree, all drawn on canvas.
// Every draw(c, col, t) paints around the origin, roughly inside a 100x100 box.
import { TAU, shade, rr, starPath, rng } from './util.js';

export const COLORS = [
  { id: 'red', name: 'červená', hex: '#e5484d' },
  { id: 'gold', name: 'zlatá', hex: '#f2b632' },
  { id: 'blue', name: 'modrá', hex: '#4a90e2' },
  { id: 'green', name: 'zelená', hex: '#3fae5a' },
  { id: 'pink', name: 'růžová', hex: '#f58fb8' },
  { id: 'purple', name: 'fialová', hex: '#9b6bdf' },
  { id: 'silver', name: 'stříbrná', hex: '#cfd9e4' },
  { id: 'orange', name: 'oranžová', hex: '#f5893b' },
  { id: 'teal', name: 'tyrkysová', hex: '#35c2c1' },
];
export const colorHex = id => (COLORS.find(c => c.id === id) || COLORS[0]).hex;
export const colorName = id => (COLORS.find(c => c.id === id) || COLORS[0]).name;

export const PAINT_COLORS = [
  '#2f9e63', '#1f7a4d', '#8bd68f', '#8a5a33', '#e5484d', '#f5893b', '#f2b632',
  '#f58fb8', '#9b6bdf', '#4a90e2', '#35c2c1', '#ffffff', '#4a3350',
];
export const TEXT_COLORS = [
  '#e5484d', '#ffffff', '#f2b632', '#2f9e63', '#4a90e2', '#f58fb8', '#9b6bdf',
  '#f5893b', '#35c2c1', '#8a5a33', '#4a3350',
];

export const FONTS = [
  { name: 'Kulaté', css: '"Baloo 2","Nunito","Comic Sans MS","Chalkboard SE","Comic Neue",ui-rounded,"Arial Rounded MT Bold",system-ui,sans-serif', weight: 'bold' },
  { name: 'Psací', css: '"Segoe Script","Brush Script MT","Snell Roundhand","Apple Chancery","URW Chancery L",cursive', weight: 'normal' },
  { name: 'Knižní', css: 'Georgia,"Times New Roman","DejaVu Serif",serif', weight: 'bold', style: 'italic' },
  { name: 'Tučné', css: 'Impact,"Arial Black","Helvetica Neue","DejaVu Sans",system-ui,sans-serif', weight: '900' },
];

export const STICKERS = [
  { txt: 'Veselé Vánoce!', f: 0, c: '#e5484d', st: 1 },
  { txt: 'Šťastný nový rok!', f: 1, c: '#f2b632', st: 2 },
  { txt: 'Ho ho ho!', f: 3, c: '#ffffff', st: 2 },
  { txt: 'Ježíšek už jde!', f: 0, c: '#4a90e2', st: 1 },
  { txt: 'Krásné svátky', f: 2, c: '#2f9e63', st: 1 },
  { txt: 'Pro maminku', f: 1, c: '#f58fb8', st: 1 },
  { txt: 'Pro tatínka', f: 1, c: '#4a90e2', st: 1 },
  { txt: 'Pro babičku', f: 1, c: '#9b6bdf', st: 1 },
  { txt: 'Pro dědečka', f: 1, c: '#2f9e63', st: 1 },
  { txt: 'PF 2027', f: 3, c: '#f2b632', st: 2 },
];

export const GARLANDS = [
  { id: 'gold', name: 'Zlatý' },
  { id: 'silver', name: 'Stříbrný' },
  { id: 'red', name: 'Červený' },
  { id: 'beads', name: 'Korálky' },
  { id: 'flags', name: 'Vlaječky' },
  { id: 'candy', name: 'Cukrový', cost: 20 },
  { id: 'stars', name: 'Hvězdičky', cost: 20 },
];

export const PALETTES = [
  { id: 'warm', name: 'Teplá', cols: ['#ffd36b', '#ffe6a3'] },
  { id: 'multi', name: 'Barevná', cols: ['#ff5a5f', '#ffd23f', '#4cc9f0', '#6ee06e', '#ff8fd0'] },
  { id: 'ice', name: 'Ledová', cols: ['#9fdcff', '#e3f6ff', '#6fc3ff'] },
  { id: 'pink', name: 'Růžová', cols: ['#ff9ed1', '#ffd1ea', '#c9a0ff'], cost: 15 },
];

export const BGS = [
  { id: 'room', name: 'Pokojíček' },
  { id: 'paper', name: 'Čistý papír' },
  { id: 'night', name: 'Zasněžená zahrada', cost: 40 },
  { id: 'fire', name: 'U krbu', cost: 40 },
];

export const CATS = [
  { id: 'ball', name: 'Baňky' },
  { id: 'top', name: 'Špičky' },
  { id: 'sweet', name: 'Dobroty' },
  { id: 'nature', name: 'Příroda' },
  { id: 'deco', name: 'Mašle a zvonky' },
  { id: 'pet', name: 'Zvířátka' },
  { id: 'gift', name: 'Dárky' },
];

/* ───────────── drawing helpers ───────────── */

function circle(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function oval(c, x, y, rx, ry, rot, fill) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function line(c, x0, y0, x1, y1) {
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
}
function heartPath(c, x, y, s) {
  c.beginPath();
  c.moveTo(x, y + s * 0.9);
  c.bezierCurveTo(x - s * 1.35, y + s * 0.1, x - s * 0.75, y - s * 0.98, x, y - s * 0.35);
  c.bezierCurveTo(x + s * 0.75, y - s * 0.98, x + s * 1.35, y + s * 0.1, x, y + s * 0.9);
  c.closePath();
}
function flakeArms(c, x, y, R) {
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
    c.beginPath();
    c.moveTo(x, y); c.lineTo(x + ca * R, y + sa * R);
    for (const side of [-1, 1]) {
      const b = a + side * 0.9;
      c.moveTo(x + ca * R * 0.58, y + sa * R * 0.58);
      c.lineTo(x + ca * R * 0.58 + Math.cos(b) * R * 0.3, y + sa * R * 0.58 + Math.sin(b) * R * 0.3);
    }
    c.stroke();
  }
}
// Little dot eyes, smile and rosy cheeks
function face(c, x, y, k = 1, ink = '#4a2f2a') {
  circle(c, x - 8 * k, y, 3 * k, ink);
  circle(c, x + 8 * k, y, 3 * k, ink);
  circle(c, x - 9 * k, y - 1 * k, 1 * k, '#fff');
  circle(c, x + 7 * k, y - 1 * k, 1 * k, '#fff');
  c.strokeStyle = ink; c.lineWidth = 2 * k; c.lineCap = 'round';
  c.beginPath(); c.arc(x, y + 3 * k, 6 * k, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
  circle(c, x - 14 * k, y + 6 * k, 3.6 * k, 'rgba(255,120,140,.5)');
  circle(c, x + 14 * k, y + 6 * k, 3.6 * k, 'rgba(255,120,140,.5)');
}
function cap(c, y) {
  c.strokeStyle = '#c2952f'; c.lineWidth = 2.5;
  c.beginPath(); c.arc(0, y - 13, 5, Math.PI * 0.9, Math.PI * 0.1); c.stroke();
  rr(c, -8, y - 11, 16, 12, 3); c.fillStyle = '#e8c055'; c.fill();
  c.fillStyle = '#c99a30'; c.fillRect(-8, y - 3, 16, 2);
}
function sphere(c, col, cy = 9, r = 37) {
  const g = c.createRadialGradient(-r * 0.35, cy - r * 0.4, r * 0.08, 0, cy, r * 1.05);
  g.addColorStop(0, shade(col, 0.6)); g.addColorStop(0.42, col); g.addColorStop(1, shade(col, -0.3));
  circle(c, 0, cy, r, g);
}
function shine(c, cy = 9, r = 37) {
  oval(c, -r * 0.42, cy - r * 0.45, r * 0.2, r * 0.11, -0.7, 'rgba(255,255,255,.8)');
  circle(c, -r * 0.63, cy - r * 0.1, r * 0.05, 'rgba(255,255,255,.8)');
}

const PATTERNS = {
  stripe(c) {
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 6;
    for (const y of [-7, 9, 25]) {
      c.beginPath(); c.moveTo(-40, y - 4); c.quadraticCurveTo(0, y + 9, 40, y - 4); c.stroke();
    }
  },
  dots(c) {
    for (const [x, y] of [[-18, -8], [6, -15], [24, 2], [-5, 9], [-24, 20], [15, 25], [-3, 34]]) {
      circle(c, x, y, 5, 'rgba(255,255,255,.9)');
    }
  },
  zig(c) {
    c.strokeStyle = 'rgba(255,255,255,.92)'; c.lineWidth = 5; c.lineJoin = 'round';
    c.beginPath();
    for (let i = 0; i <= 8; i++) {
      const x = -40 + i * 10, y = 10 + (i % 2 ? -9 : 7);
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    }
    c.stroke();
    c.strokeStyle = 'rgba(255,236,170,.95)'; c.lineWidth = 3;
    for (const y of [-12, 30]) {
      c.beginPath(); c.moveTo(-40, y); c.quadraticCurveTo(0, y + 6, 40, y); c.stroke();
    }
  },
  star(c) {
    starPath(c, 0, 11, 18, 8); c.fillStyle = 'rgba(255,255,255,.95)'; c.fill();
    for (const [x, y] of [[-24, -6], [25, -2], [-20, 30], [22, 28]]) circle(c, x, y, 2.6, 'rgba(255,255,255,.9)');
  },
  snow(c) {
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 3.4; c.lineCap = 'round';
    flakeArms(c, 0, 10, 21);
  },
  glitter(c) {
    const r = rng(7);
    for (let i = 0; i < 70; i++) {
      c.fillStyle = i % 3 ? 'rgba(255,255,255,.85)' : 'rgba(255,240,170,.95)';
      c.fillRect(-37 + r() * 74, -28 + r() * 74, 2.6, 2.6);
    }
  },
};

function ball(pattern) {
  return (c, col) => {
    cap(c, -26);
    sphere(c, col);
    if (pattern) {
      c.save();
      c.beginPath(); c.arc(0, 9, 37, 0, TAU); c.clip();
      PATTERNS[pattern](c);
      c.restore();
    }
    shine(c);
  };
}

function drop(c, col) {
  cap(c, -35);
  c.beginPath();
  c.moveTo(0, -37);
  c.bezierCurveTo(8, -18, 29, -4, 29, 19);
  c.bezierCurveTo(29, 37, 16, 48, 0, 48);
  c.bezierCurveTo(-16, 48, -29, 37, -29, 19);
  c.bezierCurveTo(-29, -4, -8, -18, 0, -37);
  c.closePath();
  const g = c.createRadialGradient(-10, 6, 3, 0, 18, 36);
  g.addColorStop(0, shade(col, 0.6)); g.addColorStop(0.45, col); g.addColorStop(1, shade(col, -0.3));
  c.fillStyle = g; c.fill();
  c.save(); c.clip();
  c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(-32, 24); c.quadraticCurveTo(0, 36, 32, 24); c.stroke();
  c.restore();
  oval(c, -12, 6, 5, 9, 0.5, 'rgba(255,255,255,.75)');
}

function heart(c, col) {
  cap(c, -14);
  heartPath(c, 0, 8, 38);
  const g = c.createRadialGradient(-14, -8, 3, 0, 8, 46);
  g.addColorStop(0, shade(col, 0.55)); g.addColorStop(0.45, col); g.addColorStop(1, shade(col, -0.28));
  c.fillStyle = g; c.fill();
  oval(c, -18, -8, 8, 4.5, -0.7, 'rgba(255,255,255,.8)');
}

function star(c) {
  c.lineJoin = 'round';
  starPath(c, 0, 2, 46, 22);
  c.strokeStyle = '#e09a1a'; c.lineWidth = 7; c.stroke();
  const g = c.createRadialGradient(-8, -10, 4, 0, 2, 48);
  g.addColorStop(0, '#fff3b0'); g.addColorStop(0.5, '#ffd34e'); g.addColorStop(1, '#f5b01f');
  c.fillStyle = g; c.fill();
  face(c, 0, 0, 0.95);
}

function angel(c) {
  oval(c, -25, -2, 21, 13, 0.5, '#fff3cf');
  c.strokeStyle = '#efcf7a'; c.lineWidth = 2; c.stroke();
  oval(c, 25, -2, 21, 13, -0.5, '#fff3cf'); c.stroke();
  c.beginPath();
  c.moveTo(0, -16); c.quadraticCurveTo(-18, 14, -28, 44);
  c.quadraticCurveTo(0, 54, 28, 44); c.quadraticCurveTo(18, 14, 0, -16);
  c.closePath();
  const g = c.createLinearGradient(0, -16, 0, 50);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#dcebff');
  c.fillStyle = g; c.fill();
  c.strokeStyle = '#b9cfee'; c.lineWidth = 2; c.stroke();
  c.strokeStyle = '#f2c14a'; c.lineWidth = 3.5;
  c.beginPath(); c.moveTo(-25, 37); c.quadraticCurveTo(0, 46, 25, 37); c.stroke();
  starPath(c, 0, 20, 8, 3.6); c.fillStyle = '#f6c93c'; c.fill();
  circle(c, 0, -27, 16.5, '#f4c552');
  circle(c, 0, -24, 14, '#ffe2cc');
  c.beginPath(); c.arc(0, -26, 14.5, Math.PI * 1.05, Math.PI * 1.95); c.quadraticCurveTo(0, -28, -14, -30);
  c.fillStyle = '#f4c552'; c.fill();
  face(c, 0, -23, 0.62);
  c.strokeStyle = '#f6c93c'; c.lineWidth = 3;
  c.beginPath(); c.ellipse(0, -46, 12, 4, 0, 0, TAU); c.stroke();
}

function comet(c) {
  const g = c.createLinearGradient(-6, 14, 46, -46);
  g.addColorStop(0, 'rgba(255,224,120,1)'); g.addColorStop(1, 'rgba(255,236,170,.25)');
  c.fillStyle = g;
  for (const [x, y, w] of [[48, -46, 13], [50, -20, 9], [22, -50, 9]]) {
    c.beginPath(); c.moveTo(-8 - w, 14 - w * 0.2); c.quadraticCurveTo(x * 0.4, y * 0.5, x, y);
    c.quadraticCurveTo(x * 0.5, y * 0.2 + 8, -8 + w * 0.4, 14 + w); c.closePath(); c.fill();
  }
  c.lineJoin = 'round';
  starPath(c, -8, 14, 34, 16);
  c.strokeStyle = '#e09a1a'; c.lineWidth = 6; c.stroke();
  const g2 = c.createRadialGradient(-14, 6, 3, -8, 14, 36);
  g2.addColorStop(0, '#fff6c2'); g2.addColorStop(1, '#f7b92a');
  c.fillStyle = g2; c.fill();
  face(c, -8, 12, 0.7);
}

function spire(c, col) {
  rr(c, -9, 38, 18, 12, 3); c.fillStyle = '#e8c055'; c.fill();
  c.beginPath(); c.moveTo(-7, 8); c.quadraticCurveTo(-3, -20, 0, -50);
  c.quadraticCurveTo(3, -20, 7, 8); c.closePath();
  const g = c.createLinearGradient(-8, 0, 8, 0);
  g.addColorStop(0, shade(col, 0.5)); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, -0.3));
  c.fillStyle = g; c.fill();
  sphere(c, col, 22, 19);
  c.save(); c.beginPath(); c.arc(0, 22, 19, 0, TAU); c.clip();
  c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(-20, 22); c.quadraticCurveTo(0, 30, 20, 22); c.stroke();
  c.restore();
  shine(c, 22, 19);
}

function iceStar(c) {
  c.lineCap = 'round';
  c.strokeStyle = '#6fb6e8'; c.lineWidth = 12; flakeArms(c, 0, 0, 42);
  c.strokeStyle = '#d9f1ff'; c.lineWidth = 7; flakeArms(c, 0, 0, 42);
  c.strokeStyle = '#ffffff'; c.lineWidth = 2.5; flakeArms(c, 0, 0, 42);
  starPath(c, 0, 0, 13, 7, 6); c.fillStyle = '#ffffff'; c.fill();
  c.strokeStyle = '#6fb6e8'; c.lineWidth = 2; c.stroke();
}

function cane(c) {
  c.translate(4, -4);
  const path = () => {
    c.beginPath(); c.moveTo(14, 46); c.lineTo(14, -18);
    c.arc(-4, -18, 18, 0, Math.PI, true); c.lineTo(-22, -8);
  };
  c.lineCap = 'round';
  path(); c.strokeStyle = '#d9a9a9'; c.lineWidth = 20; c.stroke();
  path(); c.strokeStyle = '#ffffff'; c.lineWidth = 15; c.stroke();
  c.lineCap = 'butt'; c.setLineDash([9, 10]); c.lineDashOffset = 4;
  path(); c.strokeStyle = '#e5484d'; c.lineWidth = 15; c.stroke();
  c.setLineDash([]);
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.lineCap = 'round';
  line(c, 10, 40, 10, -16);
}

function ginger(c) {
  const body = (col, extra) => {
    c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'round'; c.lineWidth = 17 + extra;
    line(c, 0, 2, -29, -8); line(c, 0, 2, 29, -8);
    line(c, 0, 16, -17, 41); line(c, 0, 16, 17, 41);
    oval(c, 0, 10, 16 + extra / 2, 20 + extra / 2, 0, col);
    circle(c, 0, -29, 18 + extra / 2, col);
  };
  body('#9c6430', 5);
  body('#c98d4e', 0);
  c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round';
  line(c, -27, -14, -23, -2); line(c, 27, -14, 23, -2);
  line(c, -20, 34, -9, 39); line(c, 20, 34, 9, 39);
  circle(c, -6, -32, 2.6, '#fff'); circle(c, 6, -32, 2.6, '#fff');
  c.beginPath(); c.arc(0, -28, 7, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
  circle(c, -12, -25, 3, 'rgba(255,120,140,.55)'); circle(c, 12, -25, 3, 'rgba(255,120,140,.55)');
  circle(c, 0, 4, 3.4, '#e5484d'); circle(c, 0, 16, 3.4, '#3fae5a');
}

function gheart(c) {
  c.strokeStyle = '#e5484d'; c.lineWidth = 3;
  c.beginPath(); c.arc(0, -24, 8, Math.PI * 0.8, Math.PI * 0.2); c.stroke();
  heartPath(c, 0, 4, 41); c.fillStyle = '#9c6430'; c.fill();
  heartPath(c, 0, 4, 37); c.fillStyle = '#c98d4e'; c.fill();
  c.setLineDash([0.1, 8]); c.lineCap = 'round';
  heartPath(c, 0, 4, 30); c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke();
  c.setLineDash([]);
  c.strokeStyle = '#fff'; c.lineWidth = 2.6; flakeArms(c, 0, 4, 12);
  circle(c, 0, 4, 3, '#e5484d');
}

function cone(c) {
  c.strokeStyle = '#c2952f'; c.lineWidth = 2.5;
  c.beginPath(); c.arc(0, -40, 6, Math.PI * 0.9, Math.PI * 0.1); c.stroke();
  const body = () => {
    c.beginPath(); c.moveTo(0, -36);
    c.bezierCurveTo(30, -34, 34, 20, 0, 48);
    c.bezierCurveTo(-34, 20, -30, -34, 0, -36);
    c.closePath();
  };
  body(); c.fillStyle = '#7d4f2b'; c.fill();
  c.save(); body(); c.clip();
  let row = 0;
  for (let y = -30; y < 50; y += 12, row++) {
    for (let x = -36 + (row % 2) * 10; x < 40; x += 20) {
      c.beginPath(); c.arc(x, y, 10.5, 0, Math.PI);
      c.fillStyle = row % 2 ? '#b07a47' : '#a36c3b'; c.fill();
      c.strokeStyle = '#d7a56f'; c.lineWidth = 2; c.stroke();
    }
  }
  oval(c, 0, -37, 22, 11, 0, '#ffffff');
  c.restore();
}

function flake(c) {
  c.lineCap = 'round';
  c.strokeStyle = '#74b9ea'; c.lineWidth = 10; flakeArms(c, 0, 0, 43);
  c.strokeStyle = '#ffffff'; c.lineWidth = 5; flakeArms(c, 0, 0, 43);
  circle(c, 0, 0, 6, '#fff'); c.strokeStyle = '#74b9ea'; c.lineWidth = 2; c.stroke();
}

function holly(c) {
  const leaf = rot => {
    c.save(); c.translate(0, 6); c.rotate(rot);
    c.beginPath(); c.moveTo(0, 0);
    c.quadraticCurveTo(5, -3, 11, -13); c.quadraticCurveTo(17, -6, 24, -14);
    c.quadraticCurveTo(30, -6, 36, -10); c.quadraticCurveTo(41, -3, 48, 0);
    c.quadraticCurveTo(41, 3, 36, 10); c.quadraticCurveTo(30, 6, 24, 14);
    c.quadraticCurveTo(17, 6, 11, 13); c.quadraticCurveTo(5, 3, 0, 0);
    c.closePath();
    c.fillStyle = '#2f9e63'; c.fill();
    c.strokeStyle = '#1f7a4d'; c.lineWidth = 2.5; c.lineJoin = 'round'; c.stroke();
    c.strokeStyle = '#8bd6a4'; c.lineWidth = 2; line(c, 5, 0, 42, 0);
    c.restore();
  };
  leaf(-2.55); leaf(-0.6); leaf(-1.57);
  for (const [x, y] of [[-9, 12], [9, 12], [0, 24]]) {
    circle(c, x, y, 9.5, '#e5484d');
    circle(c, x - 3, y - 3, 2.6, 'rgba(255,255,255,.8)');
  }
}

function orange(c) {
  c.strokeStyle = '#e5484d'; c.lineWidth = 3;
  c.beginPath(); c.arc(0, -40, 7, Math.PI * 0.8, Math.PI * 0.2); c.stroke();
  circle(c, 0, 4, 40, '#ef8420');
  circle(c, 0, 4, 34.5, '#ffe2b0');
  for (let i = 0; i < 8; i++) {
    const a0 = i * Math.PI / 4 + 0.09, a1 = (i + 1) * Math.PI / 4 - 0.09;
    c.beginPath();
    c.moveTo(Math.cos(a0 + 0.3) * 6, 4 + Math.sin(a0 + 0.3) * 6);
    c.arc(0, 4, 31, a0, a1);
    c.closePath();
    c.fillStyle = i % 2 ? '#f9a53a' : '#fbb04c'; c.fill();
  }
  circle(c, 0, 4, 3.5, '#ffe2b0');
}

function bow(c, col) {
  c.translate(0, -7);
  const dark = shade(col, -0.3);
  c.lineJoin = 'round'; c.strokeStyle = dark; c.lineWidth = 2.5;
  for (const k of [-1, 1]) {
    c.beginPath(); c.moveTo(k * 3, 5); c.lineTo(k * 26, 44); c.lineTo(k * 14, 38); c.lineTo(k * 8, 50); c.lineTo(-k * 2, 8);
    c.closePath(); c.fillStyle = shade(col, -0.12); c.fill(); c.stroke();
  }
  for (const k of [-1, 1]) {
    c.beginPath(); c.moveTo(0, 0);
    c.bezierCurveTo(k * 14, -32, k * 50, -30, k * 46, -2);
    c.bezierCurveTo(k * 50, 24, k * 14, 22, 0, 0);
    c.closePath(); c.fillStyle = col; c.fill(); c.stroke();
    oval(c, k * 28, -3, 10, 7, 0, shade(col, -0.2));
    oval(c, k * 30, -16, 7, 3, k * 0.3, 'rgba(255,255,255,.45)');
  }
  rr(c, -10, -10, 20, 20, 7); c.fillStyle = shade(col, 0.15); c.fill(); c.stroke();
}

function bell(c) {
  c.strokeStyle = '#c2952f'; c.lineWidth = 3;
  c.beginPath(); c.arc(0, -40, 6, 0, TAU); c.stroke();
  circle(c, 0, 37, 8, '#b9770f');
  c.beginPath(); c.moveTo(0, -35);
  c.bezierCurveTo(-21, -35, -22, -10, -26, 12);
  c.bezierCurveTo(-28, 22, -35, 25, -38, 31);
  c.lineTo(38, 31);
  c.bezierCurveTo(35, 25, 28, 22, 26, 12);
  c.bezierCurveTo(22, -10, 21, -35, 0, -35);
  c.closePath();
  const g = c.createLinearGradient(-36, 0, 36, 0);
  g.addColorStop(0, '#ffe68a'); g.addColorStop(0.45, '#f7c53c'); g.addColorStop(1, '#d9951a');
  c.fillStyle = g; c.fill();
  rr(c, -39, 25, 78, 10, 5); c.fillStyle = '#e0a21f'; c.fill();
  oval(c, -11, -8, 4, 14, 0.25, 'rgba(255,255,255,.6)');
  for (const k of [-1, 1]) {
    c.beginPath(); c.moveTo(0, -31); c.lineTo(k * 17, -41); c.lineTo(k * 17, -22); c.closePath();
    c.fillStyle = '#e5484d'; c.fill();
  }
  circle(c, 0, -31, 5, '#c9343a');
}

function bells(c) {
  for (const k of [-1, 1]) {
    c.save(); c.translate(k * 17, 6); c.rotate(-k * 0.38); c.scale(0.74, 0.74); bell(c); c.restore();
  }
}

function candle(c, col, t = 0) {
  oval(c, 0, 40, 20, 6, 0, '#c99a30');
  rr(c, -13, 31, 26, 9, 4); c.fillStyle = '#e8c055'; c.fill();
  rr(c, -9, -16, 18, 49, 4);
  const g = c.createLinearGradient(-9, 0, 9, 0);
  g.addColorStop(0, '#fff8ea'); g.addColorStop(1, '#f1dcc0');
  c.fillStyle = g; c.fill();
  c.fillStyle = '#fffdf6';
  c.beginPath(); c.moveTo(-9, -12); c.quadraticCurveTo(-9, -18, 0, -18); c.quadraticCurveTo(9, -18, 9, -12);
  c.lineTo(9, -6); c.quadraticCurveTo(6, 2, 4, -6); c.quadraticCurveTo(0, -12, -4, -4); c.quadraticCurveTo(-7, 4, -9, -4);
  c.closePath(); c.fill();
  c.strokeStyle = '#5a4034'; c.lineWidth = 2; line(c, 0, -18, 0, -24);
  const k = 1 + 0.09 * Math.sin(t * 9) + 0.05 * Math.sin(t * 23);
  c.save(); c.translate(Math.sin(t * 6) * 0.8, -24); c.scale(1, k);
  c.beginPath(); c.moveTo(0, 2); c.bezierCurveTo(-11, -4, -6, -16, 0, -26); c.bezierCurveTo(6, -16, 11, -4, 0, 2);
  c.fillStyle = '#ffab3d'; c.fill();
  c.beginPath(); c.moveTo(0, 1); c.bezierCurveTo(-6, -3, -3, -10, 0, -16); c.bezierCurveTo(3, -10, 6, -3, 0, 1);
  c.fillStyle = '#fff2a0'; c.fill();
  c.restore();
}

function hamster(c) {
  c.scale(0.84, 0.84); c.translate(0, 10);
  const fur = '#f3b566', cream = '#fff4e2', pinkish = '#f7a8b8';
  oval(c, -14, 43, 9, 5.5, 0, pinkish); oval(c, 14, 43, 9, 5.5, 0, pinkish);
  circle(c, -23, -32, 10, fur); circle(c, 23, -32, 10, fur);
  circle(c, -23, -32, 5.5, pinkish); circle(c, 23, -32, 5.5, pinkish);
  oval(c, 0, 16, 31, 29, 0, fur);
  oval(c, 0, -11, 31, 27, 0, fur);
  oval(c, 0, 25, 19, 17, 0, cream);
  oval(c, -11, -3, 13, 11, 0, cream); oval(c, 11, -3, 13, 11, 0, cream);
  circle(c, -12, -15, 4.4, '#3a2a2a'); circle(c, 12, -15, 4.4, '#3a2a2a');
  circle(c, -13.4, -16.5, 1.5, '#fff'); circle(c, 10.6, -16.5, 1.5, '#fff');
  oval(c, 0, -7, 3.4, 2.5, 0, '#ef8aa0');
  c.strokeStyle = '#9a5f58'; c.lineWidth = 1.8; c.lineCap = 'round';
  c.beginPath(); c.arc(-3.4, -3.4, 3.4, 0.1, Math.PI * 0.9); c.stroke();
  c.beginPath(); c.arc(3.4, -3.4, 3.4, 0.1, Math.PI * 0.9); c.stroke();
  circle(c, -21, -4, 5, 'rgba(255,120,140,.45)'); circle(c, 21, -4, 5, 'rgba(255,120,140,.45)');
  oval(c, -9, 13, 5.5, 4.5, 0.3, '#fbd7a4'); oval(c, 9, 13, 5.5, 4.5, -0.3, '#fbd7a4');
  // Santa hat
  c.beginPath(); c.moveTo(-22, -31); c.quadraticCurveTo(-4, -62, 30, -56);
  c.quadraticCurveTo(20, -44, 21, -33); c.closePath();
  c.fillStyle = '#e5484d'; c.fill();
  c.save(); c.translate(0, -31); c.rotate(-0.04);
  rr(c, -26, -6, 50, 11, 5.5); c.fillStyle = '#fff'; c.fill();
  c.restore();
  circle(c, 31, -56, 7, '#fff');
}

function bird(c) {
  c.fillStyle = '#3a3640';
  c.beginPath(); c.moveTo(-22, 8); c.lineTo(-48, -6); c.lineTo(-46, 12); c.lineTo(-24, 22); c.closePath(); c.fill();
  c.strokeStyle = '#c98612'; c.lineWidth = 3; c.lineCap = 'round';
  line(c, -6, 30, -6, 43); line(c, 8, 30, 8, 43); line(c, -11, 43, -1, 43); line(c, 3, 43, 13, 43);
  circle(c, 2, 4, 31, '#f0685e');
  c.save(); c.beginPath(); c.arc(2, 4, 31, 0, TAU); c.clip();
  oval(c, -22, 6, 20, 30, 0.2, '#8793a3');
  oval(c, 8, -30, 30, 17, 0.1, '#35313b');
  oval(c, 6, 34, 18, 9, 0, '#fff1e6');
  c.restore();
  oval(c, -15, 10, 12, 17, 0.5, '#6a7686');
  circle(c, 16, -10, 5, '#fff'); circle(c, 17, -10, 2.8, '#2a262e');
  c.beginPath(); c.moveTo(29, -8); c.lineTo(43, -3); c.lineTo(30, 4); c.closePath();
  c.fillStyle = '#4b4753'; c.fill();
  circle(c, 20, 3, 4.5, 'rgba(255,255,255,.3)');
}

function snowman(c) {
  c.strokeStyle = '#7a5230'; c.lineWidth = 3.5; c.lineCap = 'round';
  line(c, -22, 14, -41, 0); line(c, -34, 5, -40, 10);
  line(c, 22, 14, 41, 0); line(c, 34, 5, 40, 10);
  const ballg = (x, y, r) => {
    const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#d6e8f7');
    circle(c, x, y, r, g);
    c.strokeStyle = '#a9c9e6'; c.lineWidth = 2; c.stroke();
  };
  ballg(0, 23, 26); ballg(0, -15, 19);
  circle(c, 0, 16, 3, '#4a3350'); circle(c, 0, 28, 3, '#4a3350');
  circle(c, -7, -20, 2.7, '#3a2a2a'); circle(c, 7, -20, 2.7, '#3a2a2a');
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (0.25 + i * 0.125);
    circle(c, Math.cos(a) * 9, -14 + Math.sin(a) * 8, 1.4, '#3a2a2a');
  }
  c.beginPath(); c.moveTo(0, -17); c.lineTo(17, -13); c.lineTo(0, -11); c.closePath();
  c.fillStyle = '#f5893b'; c.fill();
  rr(c, 8, 2, 10, 21, 4); c.fillStyle = '#c9343a'; c.fill();
  rr(c, -18, -3, 36, 10, 5); c.fillStyle = '#e5484d'; c.fill();
  rr(c, -13, -47, 26, 16, 3); c.fillStyle = '#4a90e2'; c.fill();
  rr(c, -18, -34, 36, 6, 3); c.fillStyle = '#3577c4'; c.fill();
  c.strokeStyle = '#3577c4'; c.lineWidth = 3;
  c.beginPath(); c.arc(15, -40, 5, -Math.PI / 2, Math.PI / 2); c.stroke();
}

function deer(c) {
  c.strokeStyle = '#7a5230'; c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const k of [-1, 1]) {
    c.beginPath(); c.moveTo(k * 12, -20); c.quadraticCurveTo(k * 14, -36, k * 24, -47);
    c.moveTo(k * 16, -33); c.lineTo(k * 34, -36);
    c.moveTo(k * 20, -42); c.lineTo(k * 11, -49);
    c.stroke();
  }
  for (const k of [-1, 1]) {
    oval(c, k * 29, -9, 13, 7.5, k * 0.5, '#b98455');
    oval(c, k * 29, -9, 8, 4, k * 0.5, '#f7a8b8');
  }
  oval(c, 0, 6, 27, 30, 0, '#b98455');
  oval(c, 0, 22, 18, 14, 0, '#ecd0aa');
  circle(c, -11, -2, 4.2, '#3a2a2a'); circle(c, 11, -2, 4.2, '#3a2a2a');
  circle(c, -12.3, -3.4, 1.4, '#fff'); circle(c, 9.7, -3.4, 1.4, '#fff');
  circle(c, 0, 16, 8.5, '#e5484d'); circle(c, -3, 13, 2.4, 'rgba(255,255,255,.8)');
  c.strokeStyle = '#7a4a38'; c.lineWidth = 2;
  c.beginPath(); c.arc(0, 24, 7, Math.PI * 0.2, Math.PI * 0.8); c.stroke();
  circle(c, -18, 10, 4.5, 'rgba(255,120,140,.45)'); circle(c, 18, 10, 4.5, 'rgba(255,120,140,.45)');
}

function penguin(c) {
  oval(c, -13, 45, 11, 5.5, 0, '#f5893b'); oval(c, 13, 45, 11, 5.5, 0, '#f5893b');
  oval(c, -29, 10, 7.5, 19, 0.3, '#2f3447'); oval(c, 29, 10, 7.5, 19, -0.3, '#2f3447');
  oval(c, 0, 4, 29, 40, 0, '#2f3447');
  oval(c, 0, 14, 20, 28, 0, '#ffffff');
  circle(c, -9, -15, 12, '#fff'); circle(c, 9, -15, 12, '#fff');
  circle(c, -9, -15, 3.6, '#2a262e'); circle(c, 9, -15, 3.6, '#2a262e');
  circle(c, -10.2, -16.3, 1.2, '#fff'); circle(c, 7.8, -16.3, 1.2, '#fff');
  c.beginPath(); c.moveTo(-7, -8); c.lineTo(7, -8); c.lineTo(0, 1); c.closePath();
  c.fillStyle = '#f5893b'; c.fill();
  circle(c, -17, -6, 4, 'rgba(255,120,140,.5)'); circle(c, 17, -6, 4, 'rgba(255,120,140,.5)');
  rr(c, -23, 3, 46, 9, 4.5); c.fillStyle = '#3fae5a'; c.fill();
  rr(c, 8, 8, 9, 19, 4); c.fillStyle = '#2f9e63'; c.fill();
}

function cat(c) {
  const fur = '#f2a25c';
  for (const k of [-1, 1]) {
    c.beginPath(); c.moveTo(k * 32, -6); c.lineTo(k * 27, -40); c.lineTo(k * 5, -22); c.closePath();
    c.fillStyle = fur; c.fill();
    c.beginPath(); c.moveTo(k * 27, -12); c.lineTo(k * 25, -32); c.lineTo(k * 12, -21); c.closePath();
    c.fillStyle = '#f7a8b8'; c.fill();
  }
  oval(c, 0, 6, 36, 30, 0, fur);
  c.strokeStyle = '#d98440'; c.lineWidth = 3.5; c.lineCap = 'round';
  line(c, 0, -23, 0, -13); line(c, -10, -21, -9, -13); line(c, 10, -21, 9, -13);
  oval(c, 0, 17, 15, 11, 0, '#fff3e2');
  c.strokeStyle = '#4a2f2a'; c.lineWidth = 2.6;
  c.beginPath(); c.arc(-14, 4, 6, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
  c.beginPath(); c.arc(14, 4, 6, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
  c.beginPath(); c.moveTo(-3.5, 11); c.lineTo(3.5, 11); c.lineTo(0, 15); c.closePath(); c.fillStyle = '#ef8aa0'; c.fill();
  c.lineWidth = 1.8;
  c.beginPath(); c.arc(-3.5, 17, 3.5, 0.1, Math.PI * 0.9); c.stroke();
  c.beginPath(); c.arc(3.5, 17, 3.5, 0.1, Math.PI * 0.9); c.stroke();
  c.strokeStyle = 'rgba(74,47,42,.6)'; c.lineWidth = 1.5;
  for (const k of [-1, 1]) { line(c, k * 18, 15, k * 40, 11); line(c, k * 18, 19, k * 40, 22); }
  circle(c, -24, 12, 4.5, 'rgba(255,120,140,.45)'); circle(c, 24, 12, 4.5, 'rgba(255,120,140,.45)');
}

function gift(w, hgt, pattern) {
  return (c, col) => {
    const rib = (col === '#f2b632' || col === '#f5893b') ? '#e5484d' : (col === '#e5484d' ? '#f6c945' : '#ffd84d');
    const top = -hgt / 2 + 8, x0 = -w / 2;
    for (const k of [-1, 1]) {
      oval(c, k * 13, top - 9, 13, 8, k * 0.45, rib);
      c.strokeStyle = shade(rib, -0.25); c.lineWidth = 2; c.stroke();
    }
    rr(c, x0, top + 6, w, hgt - 14, 5);
    const g = c.createLinearGradient(x0, 0, x0 + w, 0);
    g.addColorStop(0, shade(col, 0.12)); g.addColorStop(1, shade(col, -0.18));
    c.fillStyle = g; c.fill();
    c.save(); c.clip();
    c.fillStyle = 'rgba(255,255,255,.35)';
    if (pattern === 'dots') {
      for (let y = top + 22, row = 0; y < hgt / 2; y += 16, row++) {
        for (let x = x0 + 8 + (row % 2) * 8; x < w / 2; x += 16) { c.beginPath(); c.arc(x, y, 3.2, 0, TAU); c.fill(); }
      }
    } else if (pattern === 'stripes') {
      for (let x = x0 - hgt; x < w / 2; x += 18) {
        c.beginPath(); c.moveTo(x, hgt / 2); c.lineTo(x + hgt, top); c.lineTo(x + hgt + 7, top); c.lineTo(x + 7, hgt / 2); c.closePath(); c.fill();
      }
    }
    c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x0, top + 6, w, 15);
    c.restore();
    c.fillStyle = rib; c.fillRect(-7, top + 6, 14, hgt - 14);
    rr(c, x0 - 4, top - 2, w + 8, 16, 5); c.fillStyle = shade(col, 0.16); c.fill();
    c.fillStyle = shade(rib, 0.1); c.fillRect(-7, top - 2, 14, 16);
    circle(c, 0, top - 5, 6, shade(rib, -0.12));
  };
}

function giftRound(c, col) {
  const rib = col === '#f2b632' ? '#e5484d' : '#ffd84d';
  for (const k of [-1, 1]) { oval(c, k * 13, -30, 13, 8, k * 0.45, rib); c.strokeStyle = shade(rib, -0.25); c.lineWidth = 2; c.stroke(); }
  c.beginPath(); c.moveTo(-36, -8); c.lineTo(-36, 30); c.ellipse(0, 30, 36, 9, 0, Math.PI, 0, true); c.lineTo(36, -8); c.closePath();
  const g = c.createLinearGradient(-36, 0, 36, 0);
  g.addColorStop(0, shade(col, 0.15)); g.addColorStop(1, shade(col, -0.2));
  c.fillStyle = g; c.fill();
  c.fillStyle = rib; c.fillRect(-7, -8, 14, 46);
  c.beginPath(); c.moveTo(-40, -20); c.lineTo(-40, -8); c.ellipse(0, -8, 40, 9, 0, Math.PI, 0, true); c.lineTo(40, -20); c.closePath();
  c.fillStyle = shade(col, -0.08); c.fill();
  oval(c, 0, -20, 40, 9, 0, shade(col, 0.2));
  c.fillStyle = rib; c.fillRect(-7, -22, 14, 22);
  circle(c, 0, -25, 6, shade(rib, -0.12));
}

/* ───────────── definitions ─────────────
   w/h: half extents of the bounding box, s0: default scale, tint: takes a colour,
   cost: price in snowflakes (0 = free), glow: light colour in the dark */
const D = (id, name, cat, draw, extra = {}) => ({ id, name, cat, draw, w: 42, h: 50, s0: 0.8, tint: false, cost: 0, ...extra });

export const ORN_LIST = [
  D('ball-plain', 'baňka', 'ball', ball(null), { tint: true }),
  D('ball-stripe', 'baňka s proužky', 'ball', ball('stripe'), { tint: true }),
  D('ball-dots', 'baňka s puntíky', 'ball', ball('dots'), { tint: true }),
  D('ball-zig', 'baňka s cik-cak vzorem', 'ball', ball('zig'), { tint: true }),
  D('drop', 'kapka', 'ball', drop, { tint: true, w: 32 }),
  D('ball-star', 'baňka s hvězdou', 'ball', ball('star'), { tint: true, cost: 15 }),
  D('ball-snow', 'baňka s vločkou', 'ball', ball('snow'), { tint: true, cost: 15 }),
  D('ball-glit', 'třpytivá baňka', 'ball', ball('glitter'), { tint: true, cost: 20 }),
  D('heart', 'srdíčko', 'ball', heart, { tint: true, w: 46, h: 46, cost: 20 }),

  D('star', 'hvězda', 'top', star, { w: 50, h: 50, s0: 1.15, glow: '#ffd76a' }),
  D('angel', 'andílek', 'top', angel, { w: 46, h: 52, s0: 1.2, glow: '#fff0b8' }),
  D('spire', 'skleněná špička', 'top', spire, { tint: true, w: 22, h: 52, s0: 1.3, cost: 20 }),
  D('icestar', 'ledová hvězda', 'top', iceStar, { w: 48, h: 48, s0: 1.15, cost: 25, glow: '#bfe6ff' }),
  D('comet', 'betlémská hvězda', 'top', comet, { w: 52, h: 52, s0: 1.3, cost: 30, glow: '#ffd76a' }),

  D('cane', 'cukrová hůlka', 'sweet', cane, { w: 30, h: 54 }),
  D('ginger', 'perníček', 'sweet', ginger, { w: 42, h: 52 }),
  D('gheart', 'perníkové srdce', 'sweet', gheart, { w: 48, h: 44, cost: 15 }),

  D('cone', 'šiška', 'nature', cone, { w: 30, h: 50 }),
  D('flake', 'vločka', 'nature', flake, { w: 46, h: 46 }),
  D('holly', 'cesmína', 'nature', holly, { w: 46, h: 40 }),
  D('orange', 'plátek pomeranče', 'nature', orange, { w: 42, h: 48, cost: 15 }),

  D('bow', 'mašle', 'deco', bow, { tint: true, w: 50, h: 44 }),
  D('bell', 'zvoneček', 'deco', bell, { w: 40, h: 48 }),
  D('candle', 'svíčka', 'deco', candle, { w: 22, h: 52, glow: '#ffc56a' }),
  D('bells', 'dva zvonky', 'deco', bells, { w: 50, h: 44, cost: 20 }),

  D('hamster', 'křeček', 'pet', hamster, { w: 34, h: 50, s0: 0.95 }),
  D('bird', 'ptáček', 'pet', bird, { w: 48, h: 44, s0: 0.9 }),
  D('snowman', 'sněhulák', 'pet', snowman, { w: 42, h: 50, s0: 0.95 }),
  D('deer', 'sobík', 'pet', deer, { w: 42, h: 50, s0: 0.95, cost: 25 }),
  D('penguin', 'tučňák', 'pet', penguin, { w: 38, h: 50, s0: 0.95, cost: 25 }),
  D('cat', 'kočička', 'pet', cat, { w: 42, h: 42, s0: 0.95, cost: 25 }),

  D('gift-sq', 'dárek', 'gift', gift(78, 76, null), { tint: true, w: 44, h: 50, s0: 1.25 }),
  D('gift-wide', 'široký dárek', 'gift', gift(112, 62, 'stripes'), { tint: true, w: 60, h: 44, s0: 1.25 }),
  D('gift-tall', 'vysoký dárek', 'gift', gift(60, 100, 'dots'), { tint: true, w: 36, h: 62, s0: 1.25 }),
  D('gift-round', 'kulatá krabice', 'gift', giftRound, { tint: true, w: 42, h: 42, s0: 1.25, cost: 15 }),
];

export const ORN = Object.fromEntries(ORN_LIST.map(d => [d.id, d]));

// Everything that can be bought in the chest, with ownership ids
export function shopItems() {
  return [
    ...ORN_LIST.filter(d => d.cost).map(d => ({ id: d.id, name: d.name, cost: d.cost, kind: d.cat === 'top' ? 'top' : 'orn', def: d })),
    ...GARLANDS.filter(g => g.cost).map(g => ({ id: 'gar:' + g.id, name: 'řetěz ' + g.name.toLowerCase(), cost: g.cost, kind: 'gar', def: g })),
    ...PALETTES.filter(p => p.cost).map(p => ({ id: 'pal:' + p.id, name: 'světýlka ' + p.name.toLowerCase(), cost: p.cost, kind: 'pal', def: p })),
    ...BGS.filter(b => b.cost).map(b => ({ id: 'bg:' + b.id, name: b.name, cost: b.cost, kind: 'bg', def: b })),
  ];
}
