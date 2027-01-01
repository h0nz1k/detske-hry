// Twelve more costumes: the block set (chunky toy cubes with stepped edges)
// and the stage set (glitter, hair, microphones, drumsticks). The drawings and
// the perks live here; hamsterart.js, hamster.js and game.js only call in.
// Every figure is our own design.
import { trace } from './fur.js';

const TAU = Math.PI * 2;

// (2: a tall one, the title screen leaves it more headroom)
export const C2 = {
  zahradnik: 1, dracek: 1, rytir: 1, veznik: 2, kkouzelnik: 2, kacenka: 1,
  kometa: 1, karamelka: 1, bublina: 1, dj: 1, liska: 1, panda: 1,
};
// hoods: the colour of the pockets for the ears (see wear() in hamsterart.js)
export const HOODS2 = {
  dracek:  { col: '#C8643C', dark: '#8E3F22' },
  liska:   { col: '#F27A2A', dark: '#B94F12' },
  panda:   { col: '#3A3536', dark: '#1F1B1C' },
};

// ───────────────────────────────────────────────────────────── helpers
// Everything below is drawn in units of the hamster radius (the canvas is scaled by r).
let PX = 0.03;   // one device-independent pixel in those units
const L = (ctx, w) => { ctx.lineWidth = Math.max(w, PX); };

function oval(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.001, rx), Math.max(0.001, ry), rot, 0, TAU);
}
function rr(ctx, x, y, w, h, q) {
  q = Math.min(q, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + q, y);
  ctx.arcTo(x + w, y, x + w, y + h, q); ctx.arcTo(x + w, y + h, x, y + h, q);
  ctx.arcTo(x, y + h, x, y, q); ctx.arcTo(x, y, x + w, y, q);
  ctx.closePath();
}
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function star(ctx, x, y, R, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5 - Math.PI / 2 + rot, q = i % 2 ? R * 0.46 : R;
    i ? ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : ctx.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath();
}
// a four-pointed glint
function twinkle(ctx, x, y, R, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + rot, q = i % 2 ? R * 0.3 : R;
    i ? ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : ctx.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath();
}
// a toy cube seen from the front: bevelled, a light top and a dark foot
function cube(ctx, x, y, s, col, rot = 0) {
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
  const h = s / 2;
  rr(ctx, -h, -h, s, s, s * 0.17); ctx.fillStyle = col; ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.42)'; ctx.fillRect(-h + s * 0.16, -h + s * 0.13, s * 0.68, s * 0.17);
  ctx.fillStyle = 'rgba(0,0,0,0.17)'; ctx.fillRect(-h + s * 0.16, h - s * 0.28, s * 0.68, s * 0.15);
  rr(ctx, -h, -h, s, s, s * 0.17); ctx.strokeStyle = shade(col, -0.38); L(ctx, s * 0.11); ctx.stroke();
  ctx.restore();
}
function poly(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}
function paint(ctx, fill, line, w = 0.045) {
  ctx.fillStyle = fill; ctx.fill();
  if (line) { ctx.strokeStyle = line; L(ctx, w); ctx.stroke(); }
}

function enter(ctx, F, m, r, frame) {
  ctx.save();
  if (frame === 'head') F.inHead(ctx, m, r); else if (frame === 'body') F.inBody(ctx, m, r);
  ctx.scale(r, r); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
}
// the frame of a hat: brim on y = 0, the hat grows towards -y
function enterHat(ctx, F, m, r) {
  const [hx, hy, rot, sc] = F.anchors(m).hat;
  enter(ctx, F, m, r, 'head');
  ctx.translate(hx, hy); ctx.rotate(rot); ctx.scale(sc, sc);
}

// what the garment covers (inside the clip of the body)
function torso(ctx, side, top = 0.2, bottom = 1.9) {
  ctx.beginPath();
  if (side) {
    ctx.moveTo(0.10, -1.3); ctx.quadraticCurveTo(0.30, 0, 0.36, 1.3);
    ctx.lineTo(-1.9, 1.3); ctx.lineTo(-1.9, -1.3); ctx.closePath();
  } else ctx.rect(-1.4, top, 2.8, bottom - top);
}
// a hood over the head only; `more` adds to the covered area (same frame)
function hoodPath(ctx, F, m, grow = 0) {
  const side = m.view === 'side';
  const [fx, fy, frx, fry, rot] = F.anchors(m).face;
  ctx.beginPath();
  if (side) ctx.ellipse(0.40, -0.25, 0.74 + grow, 0.80 + grow, 0, 0, TAU);
  else ctx.ellipse(0, -0.34, 1.2, 0.71 + grow, 0, 0, TAU);
  ctx.ellipse(fx, fy, frx, fry, rot, 0, TAU);
}
function hood(ctx, F, m, r, col, dark, pattern, grow = 0) {
  const [fx, fy, frx, fry, rot] = F.anchors(m).face;
  enter(ctx, F, m, r, 'head');
  hoodPath(ctx, F, m, grow); ctx.fillStyle = col; ctx.fill('evenodd');
  if (pattern) { ctx.save(); hoodPath(ctx, F, m, grow); ctx.clip('evenodd'); pattern(); ctx.restore(); }
  // the lower edge of the hood and the rim of the opening
  ctx.strokeStyle = dark; L(ctx, 0.05);
  ctx.beginPath();
  if (m.view === 'side') ctx.ellipse(0.40, -0.25, 0.74 + grow, 0.80 + grow, 0, 0, TAU);
  else ctx.ellipse(0, -0.34, 1.2, 0.71 + grow, 0, 0, TAU);
  ctx.stroke();
  oval(ctx, fx, fy, frx, fry, rot); ctx.stroke();
  ctx.restore();
}

// perk state of a hamster that is only shown (shop, album, title): a gentle demo
const DEMO = { demo: true, mv: 0, act: 0, rip: 0, dx: 1, dy: -0.25, face: 1 };

const BRICK = '#C8643C', BRICK_D = '#8E3F22', MORTAR = '#EDB08A', CREAM = '#F6E7C8';
const COPPER = '#C77B3F', TILE = '#F3E3C3';
const NAVY = '#27356F', GOLD = '#FFD23F';
const STONE = '#C3C8D1', STONE_D = '#7F8794', RED = '#C8423F';

function bricks(ctx, x0, y0, x1, y1) {
  ctx.strokeStyle = MORTAR; L(ctx, 0.028); ctx.lineCap = 'butt';
  ctx.beginPath();
  let row = 0;
  for (let y = y0; y <= y1; y += 0.2, row++) {
    ctx.moveTo(x0, y); ctx.lineTo(x1, y);
    for (let x = x0 + (row % 2 ? 0.17 : 0); x <= x1; x += 0.34) { ctx.moveTo(x, y); ctx.lineTo(x, y + 0.2); }
  }
  ctx.stroke(); ctx.lineCap = 'round';
}
function mirrorTiles(ctx, pts, t, s = 0.15) {
  pts.forEach(([x, y], i) => {
    const k = 0.5 + 0.5 * Math.sin(t * 3.1 + i * 2.3);
    ctx.fillStyle = k > 0.8 ? '#FFFFFF' : i % 3 ? '#DCEBF6' : '#BFD9EC';
    ctx.fillRect(x - s / 2, y - s / 2, s, s);
    ctx.strokeStyle = 'rgba(70,110,150,0.55)'; L(ctx, 0.018); ctx.strokeRect(x - s / 2, y - s / 2, s, s);
    if (k > 0.8) { ctx.fillStyle = 'rgba(255,255,255,0.9)'; star(ctx, x, y, s * 0.9 * (k - 0.6) * 2.2); ctx.fill(); }
  });
}

// boots or socks on the hind (and in profile also the front) paws
function shoes(ctx, m, kind) {
  if (!m.feet) return;
  const sock = kind === 'sock';
  const col = sock ? '#FF8FB1' : '#E0393E', dark = sock ? '#C4517A' : '#9E1F28';
  if (m.view === 'side') {
    for (const far of [true, false]) for (const [x, y, a, hind, isFar] of m.feet) {
      if (!!isFar !== far) continue;
      const l = hind ? 0.26 : 0.22;
      ctx.save(); ctx.translate(x, y - 0.01); ctx.rotate(a);
      rr(ctx, -0.07, -0.085, l, 0.15, 0.07); paint(ctx, far ? shade(col, -0.22) : col, dark, 0.03);
      if (sock) { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0.0, -0.07, 0.045, 0.12); ctx.fillRect(0.09, -0.07, 0.045, 0.12); }
      else { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(0.02, -0.06, 0.1, 0.03); ctx.fillStyle = '#FFF3D6'; ctx.fillRect(-0.07, -0.085, 0.05, 0.15); }
      ctx.restore();
    }
  } else if (m.view === 'front') {
    for (const [x, y, held] of m.feet) {
      const d = x < 0 ? -1 : 1;
      ctx.save(); ctx.translate(x, y); ctx.rotate(held ? d * -0.25 : 0);
      if (held) { rr(ctx, -0.12, -0.14, 0.24, 0.32, 0.1); paint(ctx, col, dark, 0.03); }
      else { rr(ctx, -0.17, -0.09, 0.34, 0.17, 0.08); paint(ctx, col, dark, 0.03); }
      if (sock) { ctx.fillStyle = '#FFFFFF'; if (held) { ctx.fillRect(-0.11, -0.07, 0.22, 0.045); ctx.fillRect(-0.11, 0.03, 0.22, 0.045); } else { ctx.fillRect(-0.08, -0.08, 0.045, 0.15); ctx.fillRect(0.03, -0.08, 0.045, 0.15); } }
      else { ctx.fillStyle = '#FFF3D6'; if (held) ctx.fillRect(-0.12, -0.14, 0.24, 0.06); else ctx.fillRect(-0.15, -0.09, 0.3, 0.04); }
      ctx.restore();
    }
  }
}

// ───────────────────────────────────────────────────────────── behind the fur
export function c2Behind(ctx, id, r, m, t, F, cx) {
  PX = 1 / r;
  const side = m.view === 'side', P = cx || DEMO, bup = m.bup || 0;
  if (id === 'dracek') {
    // short stepped tail: three cubes, the last one cream
    enter(ctx, F, m, r, 'body');
    const w = Math.sin(t * 5) * 0.03;
    const tail = side ? [[-1.46, 0.50 + w * 2, 0.17, CREAM], [-1.28, 0.38 + w, 0.26, BRICK], [-1.04, 0.24, 0.36, BRICK]]
                      : [[1.36, 0.93 - bup + w * 2, 0.16, CREAM], [1.19, 0.86 - bup + w, 0.24, BRICK], [0.97, 0.76 - bup, 0.32, BRICK]];
    for (const [x, y, s, col] of tail) cube(ctx, x, y, s, col, 0.12);
    ctx.restore();
  } else if (id === 'kkouzelnik') {
    // short cape with a stepped hem
    enter(ctx, F, m, r, 'body');
    const w = Math.sin(t * 4.5) * 0.04 * (0.4 + P.mv);
    if (side) {
      ctx.beginPath(); ctx.moveTo(0.05, -0.6); ctx.lineTo(-0.5, -0.74); ctx.bezierCurveTo(-0.92, -0.66, -1.08, -0.3, -1.16, 0.3 + w);
      for (const [x, y] of [[-1.02, 0.3], [-1.02, 0.4], [-0.86, 0.4], [-0.86, 0.48], [-0.5, 0.48]]) ctx.lineTo(x, y + w);
      ctx.closePath(); paint(ctx, NAVY, '#161F47');
    } else {
      for (const d of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(d * 0.5, 0); ctx.bezierCurveTo(d * 0.95, 0.1, d * 1.04, 0.5, d * 1.08, 0.86 + w * d);
        ctx.lineTo(d * 0.9, 0.86 + w * d); ctx.lineTo(d * 0.9, 0.95); ctx.lineTo(d * 0.5, 0.95); ctx.closePath();
        paint(ctx, NAVY, '#161F47');
      }
    }
    ctx.restore();
  } else if (id === 'kacenka') {
    // a short tail curling up from the rump (from the front the body hides it)
    if (side) {
      enter(ctx, F, m, r, 'body');
      ctx.translate(-0.86, -0.3); ctx.rotate(Math.sin(t * 5) * 0.04); ctx.scale(1.35, 1.35);
      duckTail(ctx);
      ctx.restore();
    }
  } else if (id === 'kometa') {
    // the tail of the comet: a thin ribbon of light, white at the body and orange at the tip,
    // with star dust along it. Long on the run, a short glow at rest.
    enter(ctx, F, m, r, 'body');
    const len = side ? (P.demo ? 1.15 : 0.3 + 1.25 * Math.min(1, P.mv * 1.2)) : 1;
    if (!side) { ctx.translate(0.55, 0.42 - bup); ctx.rotate(2.62); ctx.scale(0.8, 0.8); ctx.translate(0.5, 0.12); }
    cometTail(ctx, len, t);
    ctx.restore();
  } else if (id === 'dj') {
    if (side) {
      // the hood of the sweatshirt lies on the back of the neck
      enter(ctx, F, m, r, 'body');
      ctx.beginPath(); ctx.moveTo(0.12, -0.86); ctx.quadraticCurveTo(-0.22, -1.16, -0.56, -0.98);
      ctx.quadraticCurveTo(-0.70, -0.80, -0.5, -0.6); ctx.lineTo(0.05, -0.5); ctx.closePath();
      paint(ctx, '#8E96A3', '#5D6573');
      ctx.restore();
    } else {
      enter(ctx, F, m, r, 'head');
      ctx.beginPath(); ctx.moveTo(-0.9, -0.38); ctx.bezierCurveTo(-0.95, -1.32, 0.95, -1.32, 0.9, -0.38);
      ctx.strokeStyle = '#1E222B'; L(ctx, 0.17); ctx.stroke();
      ctx.strokeStyle = '#39D0C0'; L(ctx, 0.05); ctx.stroke();
      ctx.restore();
    }
  } else if (id === 'liska') {
    // bushy tail with a cream tip
    enter(ctx, F, m, r, 'body');
    const w = Math.sin(t * 4) * 0.05;
    ctx.save();
    if (side) ctx.translate(-0.82, 0.12); else { ctx.translate(0.78, 0.72 - bup); ctx.scale(-0.82, 0.82); }
    ctx.rotate(w);
    ctx.beginPath(); ctx.moveTo(0.1, -0.12); ctx.bezierCurveTo(-0.35, -0.2, -0.62, -0.5, -0.82, -0.78);
    ctx.bezierCurveTo(-0.95, -0.35, -0.72, 0.18, 0.1, 0.2); ctx.closePath();
    paint(ctx, HOODS2.liska.col, HOODS2.liska.dark);
    ctx.beginPath(); ctx.moveTo(-0.82, -0.78); ctx.bezierCurveTo(-0.9, -0.6, -0.9, -0.45, -0.82, -0.3);
    ctx.bezierCurveTo(-0.7, -0.42, -0.62, -0.5, -0.52, -0.52); ctx.bezierCurveTo(-0.62, -0.6, -0.72, -0.68, -0.82, -0.78); ctx.closePath();
    paint(ctx, CREAM, HOODS2.liska.dark, 0.035);
    mirrorTiles(ctx, [[-0.16, -0.02], [-0.44, -0.12]], t, 0.13);
    ctx.restore();
    ctx.restore();
  } else if (id === 'panda') {
    if (side) {
      // drumsticks tucked behind the back
      enter(ctx, F, m, r, 'body');
      for (const [x0, y0, x1, y1] of [[-0.74, -0.5, -0.12, -1.22], [-0.14, -0.5, -0.76, -1.22]]) stick(ctx, x0, y0, x1, y1);
      ctx.restore();
    }
  } else if (id === 'zahradnik') {
    if (side) { enter(ctx, F, m, r, 'body'); wateringCan(ctx, -0.52, -1.02, 0.44, -1); ctx.restore(); }
  }
}

// knight's helm with the visor pushed up: round copper dome with a few tiles,
// a red plume, the visor plate with its dark slit
function helm(ctx) {
  const dk = '#7C4318';
  ctx.beginPath(); ctx.moveTo(0.04, -0.48); ctx.bezierCurveTo(0.0, -0.9, -0.5, -0.92, -0.66, -0.52);
  ctx.bezierCurveTo(-0.5, -0.68, -0.26, -0.64, -0.1, -0.42); ctx.closePath(); paint(ctx, RED, '#8A2422', 0.04);
  ctx.beginPath(); ctx.moveTo(-0.02, -0.56); ctx.quadraticCurveTo(-0.2, -0.78, -0.46, -0.66); ctx.strokeStyle = 'rgba(255,255,255,0.45)'; L(ctx, 0.035); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, -0.02, 0.42, 0.52, 0, Math.PI, 0); ctx.closePath(); paint(ctx, COPPER, dk, 0.045);
  ctx.fillStyle = TILE; ctx.fillRect(-0.05, -0.47, 0.1, 0.1); ctx.fillStyle = '#E4A96F'; ctx.fillRect(-0.22, -0.4, 0.1, 0.1); ctx.fillRect(0.12, -0.4, 0.1, 0.1);
  ctx.beginPath(); ctx.ellipse(0, -0.02, 0.33, 0.43, 0, Math.PI * 1.06, Math.PI * 1.26); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; L(ctx, 0.04); ctx.stroke();
  // visor
  rr(ctx, -0.48, -0.27, 0.96, 0.29, 0.08); paint(ctx, '#EDB77E', dk, 0.045);
  rr(ctx, -0.35, -0.18, 0.7, 0.1, 0.025); ctx.fillStyle = '#2E1B10'; ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(-0.38, -0.24, 0.76, 0.025);
  for (const d of [-1, 1]) { oval(ctx, d * 0.42, -0.13, 0.04, 0.04); ctx.fillStyle = dk; ctx.fill(); }
}
// heater shield laid with copper and cream tiles
function shield(ctx, s, rip) {
  const dk = '#7C4318';
  const path = () => {
    ctx.beginPath(); ctx.moveTo(-s, -s * 0.92); ctx.quadraticCurveTo(0, -s * 1.12, s, -s * 0.92); ctx.lineTo(s, s * 0.05);
    ctx.quadraticCurveTo(s * 0.92, s * 0.85, 0, s * 1.3); ctx.quadraticCurveTo(-s * 0.92, s * 0.85, -s, s * 0.05); ctx.closePath();
  };
  path(); ctx.fillStyle = COPPER; ctx.fill();
  ctx.save(); path(); ctx.clip();
  const q = s / 2.5;
  for (let j = -3; j < 4; j++) for (let i = -3; i < 3; i++) {
    ctx.fillStyle = (i + j) & 1 ? TILE : (i * 3 + j * 5) % 4 ? '#D9905A' : '#C77B3F';
    ctx.fillRect(i * q + 0.012, j * q - q * 0.3 + 0.012, q - 0.024, q - 0.024);
    if (rip > 0) {
      const k = Math.max(0, Math.sin((i + j) * 0.9 - (1 - rip) * 9)) * rip;
      if (k > 0.05) { ctx.fillStyle = `rgba(255,255,255,${0.75 * k})`; ctx.fillRect(i * q, j * q - q * 0.3, q, q); }
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(-s, -s * 1.1, s * 0.34, s * 2.6);
  ctx.restore();
  path(); ctx.strokeStyle = dk; L(ctx, 0.1); ctx.stroke();
  ctx.strokeStyle = '#E9A66B'; L(ctx, 0.04); ctx.stroke();
}
// The three lobes share one base at the crown.
function kacenkaTuft(ctx) {
  ctx.beginPath(); ctx.moveTo(-0.331, 0.012);
  ctx.bezierCurveTo(-0.39, -0.062, -0.339, -0.204, -0.252, -0.194);
  ctx.bezierCurveTo(-0.184, -0.187, -0.161, -0.121, -0.148, -0.063);
  ctx.quadraticCurveTo(-0.137, -0.025, -0.125, -0.063);
  ctx.bezierCurveTo(-0.122, -0.157, -0.089, -0.272, -0.005, -0.269);
  ctx.bezierCurveTo(0.079, -0.266, 0.118, -0.156, 0.127, -0.062);
  ctx.quadraticCurveTo(0.136, -0.024, 0.149, -0.061);
  ctx.bezierCurveTo(0.161, -0.12, 0.194, -0.188, 0.256, -0.187);
  ctx.bezierCurveTo(0.343, -0.186, 0.383, -0.055, 0.332, 0.012);
  ctx.quadraticCurveTo(0, 0.1, -0.331, 0.012); ctx.closePath();
  paint(ctx, '#FFEC6E', DUCK_LINE, 0.035);
}
// ── the duckling: a plush yellow onesie with a round hood, wings, a tail and webbed feet
const DUCK = '#FFD84F', DUCK_L = '#FFEB97', DUCK_D = '#EDB52A', DUCK_LINE = '#C99317', DUCK_CREAM = '#FFF6D2';
const BODY_L = '#FFE27C', BODY = '#FBC936', BODY_D = '#E4A51E';
const WING = '#F7B91E', WING_D = '#B9800F', FOOT = '#F59A2B', FOOT_D = '#B25A12';
// a closed smooth curve through the points
function smooth(ctx, pts) {
  const n = pts.length;
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
      p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  ctx.closePath();
}
// The hood (head frame) wraps the crown and the back of the head and ends round the cheeks.
const HOOD_SIDE = [[0.9, -0.47], [0.86, -0.86], [0.62, -1.08], [0.22, -1.13], [-0.13, -0.97], [-0.30, -0.56],
  [-0.27, -0.16], [-0.08, 0.15], [0.24, 0.37], [0.5, 0.44], [0.72, 0.39], [0.84, 0.3]];
const HOOD_FRONT = [[0, -1.15], [0.58, -1.08], [0.93, -0.80], [1.04, -0.38], [0.98, 0.03], [0.82, 0.29], [0.46, 0.33],
  [-0.46, 0.33], [-0.82, 0.29], [-0.98, 0.03], [-1.04, -0.38], [-0.93, -0.80], [-0.58, -1.08]];
function duckHood(ctx, side) { smooth(ctx, side ? HOOD_SIDE : HOOD_FRONT); }
// Clip away what stays free: the face (and the snout in profile). From the front the onesie closes
// right under the chin (an open neckline read as a stray brown spot under the bill).
function duckOpening(ctx, F, m, r) {
  const [fx, fy, frx, fry, rot] = F.anchors(m).face;
  ctx.beginPath(); ctx.rect(-1.7 * r, -1.7 * r, 3.4 * r, 3 * r);
  ctx.save(); F.inHead(ctx, m, r); ctx.scale(r, r);
  if (m.view === 'side') {
    // the back of the face opening, then round the snout
    const c = Math.cos(rot), s = Math.sin(rot), a0 = 1.31;
    ctx.moveTo(fx + frx * Math.cos(a0) * c - fry * Math.sin(a0) * s, fy + frx * Math.cos(a0) * s + fry * Math.sin(a0) * c);
    ctx.ellipse(fx, fy, frx, fry, rot, a0, 5.9);
    for (const [x, y] of [[0.97, -2], [3, -2], [3, 1], [1.08, 1], [0.84, 0.3]]) ctx.lineTo(x, y);
    ctx.closePath();
  } else ctx.ellipse(fx, fy, frx, fry, rot, 0, TAU);
  ctx.restore();
  ctx.clip('evenodd');
}
// the scalloped hem of the onesie (body frame), filled above: low on the legs, so the whole tummy is dressed
const HEM_SIDE = [0.54, 0.34, -1.24, 1.1, 0.13], HEM_FRONT = [0.96, 0.3, -1.2, 1.2, 0.11];
function duckHemPath(ctx, side) {
  const [y, w, x0, x1, d] = side ? HEM_SIDE : HEM_FRONT;
  ctx.moveTo(-2, -2); ctx.lineTo(2, -2); ctx.lineTo(2, y); ctx.lineTo(x1, y);
  for (let x = x1; x > x0; x -= w) ctx.quadraticCurveTo(x - w / 2, y + d, x - w, y);
  ctx.lineTo(-2, y); ctx.closePath();
}
function duckHemLine(ctx, side) {
  const [y, w, x0, x1, d] = side ? HEM_SIDE : HEM_FRONT;
  ctx.beginPath(); ctx.moveTo(x1, y);
  for (let x = x1; x > x0; x -= w) ctx.quadraticCurveTo(x - w / 2, y + d, x - w, y);
}
// The rigid parts (hood, wing, foot) are drawn once per size into a bitmap and then stamped:
// clipping and gradients for nine hamsters every frame cost too much.
// The most recently used bitmaps stay, up to a pixel budget: a level needs a few dozen at once
// (nine hamsters, two views, a few scales) and evicting a hood or a suit that is still in use means
// drawing it again in the very next frame. Big ones (the title mascot, the shop preview: up to
// 1.5 million pixels each) have their own budget, so they never push out the small ones.
const STAMPS = { small: new Map(), big: new Map(), smallPx: 0, bigPx: 0 };
const stampScale = (s) => 2 ** (Math.ceil(Math.log2(Math.min(400, Math.max(8, s))) * 5) / 5);
function stamp(ctx, key, [x0, y0, x1, y1], draw) {
  // the scale goes up in steps of a fifth of an octave, so a breathing or turning head reuses its bitmap
  const t = ctx.getTransform(), S = stampScale(Math.hypot(t.a, t.b));
  const k = key + '|' + S, big = S > 160, cache = big ? STAMPS.big : STAMPS.small;
  let c = cache.get(k);
  if (c) cache.delete(k);
  else {
    const w = Math.ceil((x1 - x0) * S), h = Math.ceil((y1 - y0) * S);
    c = typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : new OffscreenCanvas(w, h);
    const g = c.getContext('2d');
    g.scale(S, S); g.translate(-x0, -y0); g.lineJoin = 'round'; g.lineCap = 'round';
    const px = PX; PX = 1 / S;
    draw(g);
    PX = px;
    const budget = big ? 8e6 : 3e6;
    let used = (big ? STAMPS.bigPx : STAMPS.smallPx) + w * h;
    for (const [q, old] of cache) { if (used < budget) break; cache.delete(q); used -= old.width * old.height; }
    if (big) STAMPS.bigPx = used; else STAMPS.smallPx = used;
  }
  cache.set(k, c);
  ctx.drawImage(c, x0, y0, c.width / S, c.height / S);
}
// The onesie on the body: drawn inside the clip of the fur outline (c2Body).
// (Few clips: every clip with a curve costs a mask the size of the hamster.)
function duckSuit(ctx, F, m, r) {
  const side = m.view === 'side';
  ctx.save();
  duckOpening(ctx, F, m, r);
  enter(ctx, F, m, r, 'body');
  stamp(ctx, side ? 'suit-s' : 'suit-f', side ? [-1.7, -1.7, 1.7, 0.74] : [-1.7, -1.7, 1.7, 1.1], (g) => duckSuitArt(g, side));
  ctx.restore();
  ctx.restore();
}
// light from above (body frame; or scaled by k and moved down by dy body units).
// The body is one tone deeper than the hood, so the two read as separate shapes.
function duckShade(ctx, side, k = 1, dy = 0) {
  const g = ctx.createLinearGradient(0, ((side ? -1.05 : -0.2) + dy) * k, 0, ((side ? 0.5 : 0.95) + dy) * k);
  g.addColorStop(0, BODY_L); g.addColorStop(0.45, BODY); g.addColorStop(1, BODY_D);
  return g;
}
// the onesie in the frame of the body: light from above, a cream tummy, the scalloped hem
function duckSuitArt(ctx, side) {
  ctx.beginPath(); duckHemPath(ctx, side);
  let g = duckShade(ctx, side);
  ctx.fillStyle = g; ctx.fill();
  // (seen from the front the tummy fades to the darker flanks)
  const [bx, by] = side ? [0.42, 0.3] : [0, 0.58];
  g = ctx.createRadialGradient(bx, by, 0.05, bx, by, side ? 0.55 : 1.05);
  g.addColorStop(0, DUCK_CREAM);
  if (side) { g.addColorStop(0.55, 'rgba(255,246,210,0.75)'); g.addColorStop(1, 'rgba(255,246,210,0)'); }
  else { g.addColorStop(0.3, 'rgba(255,246,210,0.9)'); g.addColorStop(0.52, 'rgba(255,246,210,0)'); g.addColorStop(0.8, 'rgba(214,150,20,0)'); g.addColorStop(1, 'rgba(214,150,20,0.3)'); }
  ctx.fillStyle = g; ctx.fill();
  duckHemLine(ctx, side); ctx.strokeStyle = DUCK_LINE; L(ctx, 0.03); ctx.stroke();
  // a few wisps of down over the hem
  ctx.strokeStyle = 'rgba(255,240,170,0.6)'; L(ctx, 0.02);
  ctx.beginPath();
  for (const x of side ? [-0.84, -0.16, 0.52] : [-0.6, 0.0, 0.6]) {
    const y = (side ? HEM_SIDE : HEM_FRONT)[0] + 0.03;
    ctx.moveTo(x - 0.05, y - 0.03); ctx.quadraticCurveTo(x - 0.03, y + 0.04, x + 0.01, y + 0.03);
    ctx.moveTo(x + 0.04, y - 0.02); ctx.quadraticCurveTo(x + 0.05, y + 0.03, x + 0.08, y + 0.02);
  }
  ctx.stroke();
}
// The fur sticks out past the outline that clips the onesie: a plush rim along the outline hides it,
// from the hood down to the hem, leaving the face free. No clips (they cost a mask per hamster):
// only the runs of outline points that the onesie covers are stroked, the band on the outline and
// the seam line on a copy pushed outwards.
function duckRim(ctx, F, m, r) {
  // it depends only on the sprite frame (meta) and the scale: drawn once into a bitmap. The most recently
  // used ones stay, up to a pixel budget (a level shows about a hundred frames in half a minute, nine at a time).
  // A big mascot shares sprite frames with the small hamsters: it is drawn straight, its bitmaps would
  // crowd out the small ones.
  const t = ctx.getTransform(), s = Math.hypot(t.a, t.b) * r;
  if (s > 160) { ctx.save(); ctx.scale(r, r); duckRimDraw(ctx, F, m, 1 / s); ctx.restore(); return; }
  const S = stampScale(s);
  let id = RIM_IDS.get(m);
  if (id === undefined) RIM_IDS.set(m, id = ++rimSeq);
  const k = id + '|' + S;
  let e = RIMS.get(k);
  if (e) RIMS.delete(k);
  else {
    e = duckRimArt(F, m, S); rimPixels += e.c.width * e.c.height;
    for (const [q, old] of RIMS) { if (rimPixels < 4e6) break; RIMS.delete(q); rimPixels -= old.c.width * old.c.height; }
  }
  RIMS.set(k, e);
  ctx.drawImage(e.c, e.x0 * r, e.y0 * r, e.c.width / S * r, e.c.height / S * r);
}
const RIMS = new Map(), RIM_IDS = new WeakMap(), RIM_LOW = 0.12;
let rimPixels = 0, rimSeq = 0;
function duckRimArt(F, m, S) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of m.outline) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  x0 -= 0.15; y0 -= 0.15; x1 += 0.15; y1 += 0.15;
  const w = Math.ceil((x1 - x0) * S), h = Math.ceil((y1 - y0) * S);
  const c = typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : new OffscreenCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.scale(S, S); ctx.translate(-x0, -y0); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  duckRimDraw(ctx, F, m, 1 / S);
  return { S, c, x0, y0 };
}
// the rim in outline units (px: one device pixel)
function duckRimDraw(ctx, F, m, px) {
  const side = m.view === 'side', pl = m.outline, n = pl.length;
  const [fx, fy, frx, fry, rot] = F.anchors(m).face;
  const cs = Math.cos(rot), sn = Math.sin(rot);
  // outline units -> head frame
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); F.inHead(ctx, m, 1); const H = ctx.getTransform().inverse(); ctx.restore();
  // when the hem reaches down to the bottom of the outline (sitting, walking), the rim goes on round
  // the bottom too and hides the belly fur that sticks out under the onesie; on long standing legs it stops at the hem
  // (the front hem sits low enough that the middle point of its scallops stays under the rim: the margin is smaller)
  let hem = (side ? HEM_SIDE : HEM_FRONT)[0] + (side ? -(m.lift || 0) : m.bup || 0);
  if (Math.max(...pl.map((p) => p[1])) - hem < (side ? 0.1 : 0.07)) hem += RIM_LOW;
  const covered = (x, y) => {
    if (y > hem) return false;
    const hx = H.a * x + H.c * y + H.e - fx, hy = H.b * x + H.d * y + H.f - fy;
    const u = (hx * cs + hy * sn) / frx, v = (-hx * sn + hy * cs) / fry;
    if (u * u + v * v < 1.15) return false;
    return !(side && hx + fx > 0.84);
  };
  // which way is out: the sign of the area
  let area = 0;
  for (let i = 0; i < n; i++) { const [ax, ay] = pl[i], [bx, by] = pl[(i + 1) % n]; area += ax * by - bx * ay; }
  // the seam sits further out along the bottom, where the belly fur sticks out most under the onesie
  const out = area > 0 ? 1 : -1, dAt = (y) => 0.06 + 0.05 * Math.min(1, Math.max(0, (y - hem + 0.3) / 0.2));
  const band = new Path2D(), seam = new Path2D(), fill = new Path2D();
  let start = 0;
  while (start < n && covered(...pl[start])) start++;   // begin the walk on a free point
  if (start === n) start = 0;
  let run = null;
  const close = () => {
    // the strip between the outline and the seam, filled
    if (run) { fill.moveTo(...run[0]); for (const p of run.slice(1)) fill.lineTo(...p); fill.closePath(); }
    run = null;
  };
  for (let k = 1; k <= n + 1; k++) {
    const i = (start + k) % n, [x, y] = pl[i];
    if (!covered(x, y)) { close(); continue; }
    const [ax, ay] = pl[(i + n - 1) % n], [bx, by] = pl[(i + 1) % n];
    const tx = bx - ax, ty = by - ay, tl = Math.hypot(tx, ty) || 1, d = dAt(y);
    const ox = x + out * ty / tl * d, oy = y - out * tx / tl * d;
    if (run) { band.lineTo(x, y); seam.lineTo(ox, oy); run.splice(run.length / 2, 0, [x, y], [ox, oy]); }
    else { band.moveTo(x, y); seam.moveTo(ox, oy); run = [[x, y], [ox, oy]]; }
  }
  close();
  const shade = duckShade(ctx, side, 1, side ? -(m.lift || 0) : m.bup || 0);
  ctx.fillStyle = shade; ctx.fill(fill);
  ctx.strokeStyle = DUCK_LINE; ctx.lineWidth = Math.max(px, 0.03); ctx.stroke(seam);
  ctx.strokeStyle = shade; ctx.lineWidth = 0.09; ctx.stroke(band);
}
// The hood over the head (c2Face: after the fur, so whiskers and stray hairs stay under it).
function duckHoodTop(ctx, F, m, r) {
  const side = m.view === 'side';
  duckRim(ctx, F, m, r);
  enter(ctx, F, m, r, 'head');
  stamp(ctx, side ? 'hood-s' : 'hood-f', side ? [-0.45, -1.3, 1.15, 0.62] : [-1.2, -1.3, 1.2, 0.45], (g) => duckHoodArt(g, F.anchors(m).face, side));
  ctx.restore();
}
// the hood in its own frame (head), with the face cut out
function duckHoodArt(ctx, [fx, fy, frx, fry, rot], side) {
  // the soft shadow the hood casts on the onesie
  ctx.fillStyle = 'rgba(160,95,0,0.15)';
  for (const k of [0.1, 0.065, 0.03]) { ctx.save(); ctx.translate(0, k); duckHood(ctx, side); ctx.fill(); ctx.restore(); }
  const g = ctx.createRadialGradient(side ? 0.18 : -0.3, side ? -0.86 : -0.9, 0.05, side ? 0.3 : 0, side ? -0.5 : -0.45, side ? 0.95 : 1.25);
  g.addColorStop(0, DUCK_L); g.addColorStop(0.55, DUCK); g.addColorStop(1, DUCK_D);
  duckHood(ctx, side); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = DUCK_LINE; L(ctx, 0.035); ctx.stroke();
  // a soft sheen on the crown
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; L(ctx, 0.07);
  ctx.beginPath();
  if (side) ctx.ellipse(0.3, -0.5, 0.5, 0.5, 0, 3.6, 4.6); else ctx.ellipse(0, -0.42, 0.78, 0.56, 0, 3.75, 4.6);
  ctx.stroke();
  // the plush rim round the face
  faceArc(ctx, side, 0.035); ctx.strokeStyle = DUCK_L; L(ctx, 0.07); ctx.stroke();
  // the face (and in profile the snout) stay free; from the front the hood comes up under the bill
  // and covers the chin, so no pale strip of fur shows between the bill and the neckline
  ctx.globalCompositeOperation = 'destination-out';
  if (side) {
    oval(ctx, fx, fy, frx, fry, rot); ctx.fill();
    poly(ctx, [[0.97, -2], [3, -2], [3, 1], [1.08, 1], [0.84, 0.3], [0.97, 0.25]]); ctx.fill();
  } else {
    ctx.beginPath(); ctx.ellipse(fx, fy, frx, fry, rot, Math.PI, TAU); ctx.ellipse(fx, fy, frx, FACE_LOW, rot, 0, Math.PI); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  if (side) {
    // in profile the hood comes forward under the chin up to the bill (no gap between the rim and the bill):
    // its inner edge is the face opening itself, carried on past the end of the rim (CHIN_END), so the rim
    // and the chin are one line; its outer edge keeps 0.1 off the opening (clear of the plush rim), ends in
    // a round drop under the snout (a bezier cap, CHIN_TIP of its width long, no point or flat cut), and comes back onto
    // the hood outline at CHIN_BACK (where that offset ellipse meets it).
    // The chin lies past the end of the radial gradient (transparent there), so its darkest colour goes under it
    const chin = new Path2D(), outer = new Path2D(), c = Math.cos(rot), sn = Math.sin(rot);
    fitArc(chin, CHIN_BACK, CHIN_END, 0);
    const at = (t, x, y) => [fx + x * c - y * sn, fy + x * sn + y * c];
    // the drop: from the end of the inner edge round to the outer one, bulging on along the chin
    const s0 = 1 - CHIN_DIP, A = at(0, frx * s0 * Math.cos(CHIN_END), fry * s0 * Math.sin(CHIN_END));
    // (the outer edge swells CHIN_BULB out by the end and narrows behind it: the drop hangs on the lower side)
    const bulb = (k) => 0.075 + 0.025 * Math.min(1, k / 16) + CHIN_BULB * Math.exp(-(((k - 6) / 10) ** 2)), d0 = bulb(0);
    const B = at(0, (frx + d0) * Math.cos(CHIN_END), (fry + d0) * Math.sin(CHIN_END));
    const tx = frx * Math.sin(CHIN_END), ty = -fry * Math.cos(CHIN_END), tl = Math.hypot(tx, ty), w = Math.hypot(B[0] - A[0], B[1] - A[1]) * CHIN_TIP;
    // (turned CHIN_SAG off the chin line outwards, so the end hangs a little like a drop)
    const ux = Math.cos(CHIN_SAG) * tx / tl + Math.sin(CHIN_SAG) * -ty / tl, uy = Math.cos(CHIN_SAG) * ty / tl + Math.sin(CHIN_SAG) * tx / tl;
    // (the outer edge leaves the drop along its own line, no corner)
    const T = [(ux * c - uy * sn) * w, (ux * sn + uy * c) * w], U = [(tx * c - ty * sn) / tl * w, (tx * sn + ty * c) / tl * w];
    const cap = [A[0] + T[0], A[1] + T[1], B[0] + U[0], B[1] + U[1], ...B];
    outer.moveTo(...A); outer.bezierCurveTo(...cap); chin.bezierCurveTo(...cap);
    for (let k = 1; k <= 48; k++) {
      const t = CHIN_END + (CHIN_BACK - CHIN_END) * k / 48, d = bulb(k);
      const [px, py] = at(0, (frx + d) * Math.cos(t), (fry + d) * Math.sin(t));
      chin.lineTo(px, py); outer.lineTo(px, py);
    }
    ctx.fillStyle = DUCK_D; ctx.fill(chin); ctx.fillStyle = g; ctx.fill(chin);
    // only the outer edge gets the hood outline (the inner one is the face edge, drawn below)
    ctx.strokeStyle = DUCK_LINE; L(ctx, 0.035); ctx.stroke(outer);
    // the plush rim goes on round the chin (drawn again over the part the chin covers: same colour, no seam)
    ctx.beginPath(); fitArc(ctx, CHIN_BACK + 0.05, CHIN_END, 0.035);
    ctx.strokeStyle = DUCK_L; L(ctx, 0.07); ctx.stroke();
  }
  faceArc(ctx, side, 0); ctx.strokeStyle = DUCK_LINE; L(ctx, 0.03); ctx.stroke();
  // the edge of the open face: in profile round the back of the face; from the front over the top,
  // down the cheeks and into the raised chin (the middle of it hides under the bill)
  function faceArc(ctx, side, d) {
    ctx.beginPath();
    if (side) {
      if (d) ctx.ellipse(fx, fy, frx + d, fry + d, rot, 1.55, 5.65);
      else { fitArc(ctx, CHIN_END, CHIN_FIT, 0); ctx.ellipse(fx, fy, frx, fry, rot, CHIN_FIT, 5.65); }
      return;
    }
    ctx.ellipse(fx, fy, frx + d, fry + d, rot, Math.PI, TAU);
    ctx.ellipse(fx, fy, frx + d, FACE_LOW + d, rot, 0, Math.PI);
  }
  // in profile, under the chin the opening is drawn in onto the fur (CHIN_DIP of its radius, eased out
  // round the back by CHIN_FIT), so the chin sits snug in the hood with no pale crescent under it
  function fitArc(p, t0, t1, d) {
    const c = Math.cos(rot), sn = Math.sin(rot);
    for (let k = 0; k <= 40; k++) {
      const t = t0 + (t1 - t0) * k / 40, u = Math.min(1, Math.max(0, (CHIN_FIT - t) / 0.75));
      const s = 1 - CHIN_DIP * u * u * (3 - 2 * u), x = (frx * s + d) * Math.cos(t), y = (fry * s + d) * Math.sin(t);
      p.lineTo(fx + x * c - y * sn, fy + x * sn + y * c);
    }
  }
}
// in profile the face opening (and its rim) runs on under the chin up to the bill (angle on the face ellipse)
const CHIN_END = 0.95, CHIN_BACK = 2.3, CHIN_DIP = 0.25, CHIN_FIT = 2.25, CHIN_TIP = 0.4, CHIN_SAG = 0.9, CHIN_BULB = 0.04;
// from the front the face opening ends just under the closed bill (head frame: its lower half radius)
const FACE_LOW = 0.38;
// The bill is the peak of the hood: short and wide, it grows out of the rim over the forehead and leaves
// the whole face of the hamster free (eyes, nose, mouth, cheeks, whiskers). Head frame; k = 1 for a quack:
// the halves open a little round a hinge on the edge of the hood, both stay above the eyes.
const BILL = '#F28C28', BILL_D = '#B45A10', BILL_IN = '#7A2A1C', BILL_TONGUE = '#F2798A';
// in profile: the hinge of the bill on the edge of the hood, and the width of the contact shadow there
// from the front: [the height the bill is scaled about, its scale]; the line between its halves
const PEAK_FRONT = [-0.6, 1.2], BILL_LINE = '#5A2206';
const PEAK_HINGE = [0.9, -0.5], PEAK_SHADOW = 0.055, PEAK_BRIM = [0.885, -0.62, 0.0975, 0.238, 0.05];
function duckPeak(ctx, side, k) {
  if (side) {
    // the hinge lies on the edge of the hood: the root of the bill (a good sixth of its length) is tucked
    // under the hood, which is drawn again over it, with a thin contact shadow along its edge
    const px = PEAK_HINGE[0], py = PEAK_HINGE[1], up = 0.1 - 0.29 * k, down = 0.1 + 0.06 * k;
    const turn = (a) => { ctx.translate(px, py); ctx.rotate(a); ctx.translate(-px, -py); };
    // the shadow of the hood on the root of a half (its path is the current one, turned by a)
    const brim = () => oval(ctx, ...PEAK_BRIM);
    const tuck = (a) => {
      ctx.save(); ctx.clip(); turn(-a);
      ctx.strokeStyle = 'rgba(95,45,5,0.7)'; L(ctx, 0.035 + PEAK_SHADOW * 2);
      smooth(ctx, HOOD_SIDE); ctx.stroke(); brim(); ctx.stroke();
      ctx.restore();
    };
    // its soft shadow on the forehead
    let g = ctx.createRadialGradient(0, 0, 0.01, 0, 0, 0.17);
    g.addColorStop(0, 'rgba(70,40,10,0.26)'); g.addColorStop(1, 'rgba(70,40,10,0)');
    ctx.save(); ctx.translate(0.86, -0.42); ctx.rotate(0.5); ctx.scale(1, 0.5);
    oval(ctx, 0, 0, 0.17, 0.17); ctx.fillStyle = g; ctx.fill(); ctx.restore();
    ctx.save();
    // everything of the bill stays outside the hood (0.03 inside its outline, which is stroked again below)
    const out = () => { smooth(ctx, HOOD_SIDE); ctx.rect(-3, -3, 6, 6); ctx.clip('evenodd'); };
    out(); brim(); ctx.rect(-3, -3, 6, 6); ctx.clip('evenodd');
    // the lower half
    ctx.save(); turn(down);
    ctx.beginPath(); ctx.moveTo(0.8, -0.55);
    ctx.bezierCurveTo(0.96, -0.51, 1.16, -0.51, 1.29, -0.5);
    ctx.bezierCurveTo(1.34, -0.47, 1.31, -0.425, 1.24, -0.42);
    ctx.bezierCurveTo(1.1, -0.41, 0.94, -0.42, 0.8, -0.46); ctx.closePath();
    paint(ctx, shade(BILL, -0.16), BILL_D, 0.036);
    tuck(down);
    ctx.restore();
    if (k) {
      // the open mouth between the halves
      const cu = Math.cos(up), su = Math.sin(up), cd = Math.cos(down), sd = Math.sin(down);
      const U = (x, y) => [px + (x - px) * cu - (y - py) * su, py + (x - px) * su + (y - py) * cu];
      const D = (x, y) => [px + (x - px) * cd - (y - py) * sd, py + (x - px) * sd + (y - py) * cd];
      ctx.beginPath(); ctx.moveTo(px - 0.04, py + 0.02); ctx.lineTo(...U(1.32, -0.49)); ctx.lineTo(...D(1.24, -0.48)); ctx.closePath();
      ctx.fillStyle = BILL_IN; ctx.fill();
      oval(ctx, ...D(1.13, -0.5), 0.07, 0.026, down + 0.05); ctx.fillStyle = BILL_TONGUE; ctx.fill();
    }
    // the upper half
    ctx.save(); turn(up);
    ctx.beginPath(); ctx.moveTo(0.76, -0.6);
    ctx.bezierCurveTo(0.8, -0.79, 1.02, -0.78, 1.17, -0.69);
    ctx.bezierCurveTo(1.27, -0.64, 1.35, -0.64, 1.39, -0.58);
    ctx.bezierCurveTo(1.42, -0.5, 1.35, -0.46, 1.26, -0.46);
    ctx.bezierCurveTo(1.1, -0.46, 0.95, -0.46, 0.82, -0.48);
    ctx.quadraticCurveTo(0.75, -0.52, 0.76, -0.6); ctx.closePath();
    paint(ctx, BILL, BILL_D, 0.041);
    tuck(up);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; L(ctx, 0.032);
    ctx.beginPath(); ctx.moveTo(0.98, -0.705); ctx.quadraticCurveTo(1.06, -0.71, 1.15, -0.655); ctx.stroke();
    ctx.fillStyle = BILL_D; oval(ctx, 1.24, -0.57, 0.027, 0.019, 0.3); ctx.fill();
    ctx.restore();
    ctx.restore();
    // the brim of the hood over the root of the bill: a soft bulge of its edge, in the colours of the hood
    g = ctx.createRadialGradient(0.18, -0.86, 0.05, 0.3, -0.5, 0.95);
    g.addColorStop(0, DUCK_L); g.addColorStop(0.55, DUCK); g.addColorStop(1, DUCK_D);
    brim(); ctx.fillStyle = g; ctx.fill();
    ctx.save(); out(); brim(); ctx.strokeStyle = DUCK_LINE; L(ctx, 0.035); ctx.stroke(); ctx.restore();
    // a warm light along its upper curve, so at play size it reads as a bulge and not as the hood outline
    ctx.save(); brim(); ctx.clip();
    const [bx, by, brx, bry, brot] = PEAK_BRIM;
    ctx.beginPath(); ctx.ellipse(bx, by, brx - 0.025, bry - 0.025, brot, -1.45, -0.15);
    ctx.strokeStyle = 'rgba(255,244,190,0.9)'; L(ctx, 0.03); ctx.stroke(); ctx.restore();
    return;
  }
  // from the front the hinge is the top edge of the bill, on the hood: it stays put, the lip lifts
  const lift = 0.065 * k, drop = 0.035 * k;
  ctx.save(); ctx.translate(0, PEAK_FRONT[0]); ctx.scale(PEAK_FRONT[1], PEAK_FRONT[1]); ctx.translate(0, -PEAK_FRONT[0]);
  // its soft shadow on the forehead
  const g = ctx.createRadialGradient(0, 0, 0.02, 0, 0, 0.5);
  g.addColorStop(0, 'rgba(70,40,10,0.42)'); g.addColorStop(0.5, 'rgba(70,40,10,0.24)'); g.addColorStop(1, 'rgba(70,40,10,0)');
  ctx.save(); ctx.translate(0, -0.57 + drop); ctx.scale(1, 0.26);
  oval(ctx, 0, 0, 0.5, 0.5); ctx.fillStyle = g; ctx.fill(); ctx.restore();
  // the lower half: a lip under the upper one
  const lip = (y0, y1, w) => {
    ctx.beginPath(); ctx.moveTo(-w, y0); ctx.lineTo(w, y0);
    ctx.bezierCurveTo(w + 0.03, y1 - 0.03, w * 0.5, y1, 0, y1); ctx.bezierCurveTo(-w * 0.5, y1, -w - 0.03, y1 - 0.03, -w, y0); ctx.closePath();
  };
  // the contact shadow under the bill: a thin dark sliver along its lower edge
  ctx.save(); ctx.translate(0, PEAK_SHADOW); lip(-0.68, -0.545 + drop, 0.345); ctx.fillStyle = 'rgba(95,45,5,0.36)'; ctx.fill(); ctx.restore();
  lip(-0.68, -0.545 + drop, 0.34); paint(ctx, shade(BILL, -0.16), BILL_D, 0.036);
  if (k) {
    lip(-0.7, -0.59 + drop, 0.28); ctx.fillStyle = BILL_IN; ctx.fill();
    oval(ctx, 0, -0.6 + drop, 0.1, 0.03); ctx.fillStyle = BILL_TONGUE; ctx.fill();
  }
  // the upper half
  ctx.save(); ctx.translate(0, -0.865); ctx.scale(1.12, 0.75 * (1 - lift / 0.275)); ctx.translate(0, 0.267);
  ctx.beginPath(); ctx.moveTo(-0.26, -0.2); ctx.bezierCurveTo(-0.14, -0.29, 0.14, -0.29, 0.26, -0.2);
  ctx.bezierCurveTo(0.4, -0.12, 0.47, -0.02, 0.4, 0.05); ctx.bezierCurveTo(0.2, 0.12, -0.2, 0.12, -0.4, 0.05);
  ctx.bezierCurveTo(-0.47, -0.02, -0.4, -0.12, -0.26, -0.2); ctx.closePath();
  paint(ctx, BILL, BILL_D, 0.045);
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; L(ctx, 0.04);
  ctx.beginPath(); ctx.moveTo(-0.2, -0.19); ctx.quadraticCurveTo(0, -0.25, 0.2, -0.19); ctx.stroke();
  ctx.fillStyle = BILL_D; oval(ctx, -0.08, -0.06, 0.028, 0.024, -0.3); ctx.fill(); oval(ctx, 0.08, -0.06, 0.028, 0.024, 0.3); ctx.fill();
  // the line between the halves, along the lip of the upper one
  // (with a thin light band on the top of the lower half right by it, so it does not melt into its dark edge)
  ctx.save(); ctx.translate(0, 0.03);
  ctx.beginPath(); ctx.moveTo(-0.38, 0.025); ctx.bezierCurveTo(-0.2, 0.1, 0.2, 0.1, 0.38, 0.025);
  ctx.strokeStyle = 'rgba(255,200,100,0.4)'; L(ctx, 0.02); ctx.stroke(); ctx.restore();
  ctx.beginPath(); ctx.moveTo(-0.41, 0.025); ctx.bezierCurveTo(-0.2, 0.1, 0.2, 0.1, 0.41, 0.025);
  ctx.strokeStyle = BILL_LINE; L(ctx, 0.038); ctx.stroke();
  ctx.restore();
  ctx.restore();
}
// The wing grows out of the shoulder: a soft darker socket under its root and a plush cap of the
// onesie over it, both fixed on the body while the wing turns under them. The cap is the onesie
// itself, a shade darker (it is a fold of cloth), with a seam only where the wing comes out of it.
// (in profile only, at (-0.16, -0.02) of the body; from the front the wing melts into the shoulder by itself)
function duckShoulder(ctx, over) {
  if (over) stamp(ctx, 'cap-s', [-0.3, -0.3, 0.3, 0.3], duckCapArt);
  else stamp(ctx, 'socket', [-0.3, -0.3, 0.3, 0.3], duckSocketArt);
}
function duckSocketArt(ctx) {
  const g = ctx.createRadialGradient(0, 0.02, 0.02, 0, 0.02, 0.28);
  g.addColorStop(0, 'rgba(190,120,10,0.5)'); g.addColorStop(1, 'rgba(190,120,10,0)');
  oval(ctx, 0, 0.02, 0.28, 0.28); ctx.fillStyle = g; ctx.fill();
}
function duckCapArt(ctx) {
  oval(ctx, 0, 0, 0.21, 0.13);
  ctx.fillStyle = duckShade(ctx, true, 1, 0.02); ctx.fill();
  // a shade darker than the onesie round it
  ctx.fillStyle = 'rgba(200,125,0,0.17)'; ctx.fill();
  // the seam on the lower half, on the side where the wing leaves the cap (the back)
  ctx.beginPath();
  ctx.ellipse(0, 0, 0.21, 0.13, 0, 0.9, Math.PI + 0.35);
  ctx.strokeStyle = DUCK_LINE; L(ctx, 0.025); ctx.stroke();
}
// A wing of three round feathers, root at (0, 0), pointing to -x, its leading edge on top.
function duckWing(ctx) { stamp(ctx, 'wing', [-0.92, -0.27, 0.16, 0.42], duckWingArt); }
function duckWingArt(ctx) {
  ctx.save(); ctx.translate(0.02, 0.07);
  duckWingPath(ctx); ctx.fillStyle = 'rgba(150,90,0,0.22)'; ctx.fill();
  ctx.restore();
  duckWingPath(ctx);
  const g = ctx.createLinearGradient(0, -0.2, 0, 0.3);
  g.addColorStop(0, '#FFCB3A'); g.addColorStop(1, WING);
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = WING_D; L(ctx, 0.032); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-0.6, 0.045); ctx.quadraticCurveTo(-0.4, 0.0, -0.17, 0.0);
  ctx.moveTo(-0.47, 0.165); ctx.quadraticCurveTo(-0.32, 0.12, -0.14, 0.07);
  ctx.strokeStyle = WING_D; L(ctx, 0.026); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-0.04, -0.1); ctx.quadraticCurveTo(-0.34, -0.17, -0.66, -0.09);
  ctx.strokeStyle = 'rgba(255,240,180,0.85)'; L(ctx, 0.035); ctx.stroke();
}
// Seen from the front: one round wing with three lobes along its lower edge (deep notches between them,
// so they read at game size too), root at (0, 0), pointing to -x. It has the outline of the onesie and
// a tone one step darker; towards the root it fades out, so it grows out of the shoulder with no joint.
function duckWingFront(ctx) { stamp(ctx, 'wing-f', [-0.92, -0.34, 0.2, 0.48], duckWingFrontArt); }
function duckWingFrontArt(ctx) {
  const path = () => {
    ctx.beginPath(); ctx.moveTo(0.1, -0.15);
    ctx.bezierCurveTo(-0.12, -0.28, -0.5, -0.25, -0.68, -0.11);
    ctx.bezierCurveTo(-0.885, 0.01, -0.74, 0.25, -0.48, 0.04);
    ctx.bezierCurveTo(-0.65, 0.315, -0.36, 0.41, -0.25, 0.1);
    ctx.bezierCurveTo(-0.37, 0.405, -0.065, 0.405, 0.06, 0.2);
  };
  ctx.save(); ctx.translate(0.015, 0.05); path(); ctx.fillStyle = 'rgba(150,90,0,0.2)'; ctx.fill(); ctx.restore();
  path();
  const g = ctx.createLinearGradient(0.1, -0.2, -0.6, 0.25);
  g.addColorStop(0, '#F5BC28'); g.addColorStop(0.5, '#EFAD1C'); g.addColorStop(1, '#E39A12');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = DUCK_LINE; L(ctx, 0.035); ctx.stroke();
  // a short dark cut into each notch (0.07 in along its fold), so the lobes stay apart at play size
  ctx.beginPath();
  ctx.moveTo(-0.48, 0.04); ctx.lineTo(-0.414, 0.016);
  ctx.moveTo(-0.25, 0.1); ctx.lineTo(-0.187, 0.069);
  ctx.strokeStyle = 'rgba(100,55,0,0.7)'; L(ctx, 0.03); ctx.stroke();
  // two soft folds between the lobes and the light along the leading edge
  ctx.beginPath();
  ctx.moveTo(-0.48, 0.04); ctx.quadraticCurveTo(-0.42, 0.0, -0.34, -0.01);
  ctx.moveTo(-0.25, 0.1); ctx.quadraticCurveTo(-0.2, 0.05, -0.13, 0.04);
  ctx.strokeStyle = 'rgba(190,130,15,0.75)'; L(ctx, 0.026); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-0.08, -0.14); ctx.quadraticCurveTo(-0.36, -0.19, -0.6, -0.08);
  ctx.strokeStyle = 'rgba(255,240,180,0.8)'; L(ctx, 0.04); ctx.stroke();
  // the root melts into the shoulder
  const f = ctx.createLinearGradient(0.12, 0, -0.1, 0);
  f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = f; ctx.fillRect(-0.2, -0.4, 0.5, 0.9);
  ctx.globalCompositeOperation = 'source-over';
}
function duckWingPath(ctx) {
  ctx.beginPath(); ctx.moveTo(0.05, -0.1);
  ctx.bezierCurveTo(-0.1, -0.22, -0.5, -0.2, -0.74, -0.1);
  ctx.bezierCurveTo(-0.87, -0.05, -0.84, 0.07, -0.72, 0.055);
  ctx.quadraticCurveTo(-0.66, 0.05, -0.6, 0.045);
  ctx.bezierCurveTo(-0.73, 0.1, -0.71, 0.21, -0.59, 0.2);
  ctx.quadraticCurveTo(-0.53, 0.19, -0.47, 0.165);
  ctx.bezierCurveTo(-0.55, 0.24, -0.49, 0.33, -0.37, 0.3);
  ctx.bezierCurveTo(-0.22, 0.26, -0.04, 0.17, 0.05, 0.08);
  ctx.quadraticCurveTo(0.11, -0.01, 0.05, -0.1); ctx.closePath();
}
// the short tail: a plump wedge of down flicked up and back from the top of the rump,
// its end a fan of three feathers that spread out from one root (longest on top).
// The same saturated yellow as the suit so it reads as part of the onesie.
const TAIL_TILT = 1.1;
function duckTail(ctx) { stamp(ctx, 'tail', [-0.46, -0.62, 0.24, 0.2], duckTailArt); }
// fan pivot and feather tips in the tail's own frame (u to the tip, v across, negative v on top);
// the tips sit on an arc around the pivot, about 81 degrees apart top to bottom (43 and 38 between neighbours)
const TAIL_PIVOT = [-0.12, 0.02];
const TAIL_TIPS = [[-0.49, -0.3], [-0.6, 0.036], [-0.432, 0.284]];
// radius of each feather's round end
const TAIL_TIP_R = [0.09, 0.095, 0.08];
function duckTailArt(ctx) {
  // a plump root (half-width 0.18) with three teardrop feathers tucked under its end: each feather runs from
  // the pivot along its shaft, swells and ends in a round cap; they overlap only near the root (middle one
  // on top), so the gaps between them reach more than half way down the tail
  const [pu, pv] = TAIL_PIVOT;
  const feathers = TAIL_TIPS.map(([tu, tv], i) => {
    const a = Math.atan2(tv - pv, tu - pu), r = TAIL_TIP_R[i];
    return { a, r, du: Math.cos(a), dv: Math.sin(a), cu: tu - Math.cos(a) * r, cv: tv - Math.sin(a) * r };
  });
  const at = (f, k, s, w) => [pu + f.du * k + w * Math.cos(f.a + s * Math.PI / 2), pv + f.dv * k + w * Math.sin(f.a + s * Math.PI / 2)];
  // each part starts a new path unless it is added to one (the shadow is filled once, as a union)
  const feather = (f, add) => {
    const len = Math.hypot(f.cu - pu, f.cv - pv);
    if (!add) ctx.beginPath();
    ctx.moveTo(...at(f, 0, 1, 0.02));
    ctx.bezierCurveTo(...at(f, len * 0.3, 1, 0.016), ...at(f, len - 0.1, 1, f.r * 1.1), ...at(f, len, 1, f.r));
    ctx.arc(f.cu, f.cv, f.r, f.a + Math.PI / 2, f.a - Math.PI / 2, true);
    ctx.bezierCurveTo(...at(f, len - 0.1, -1, f.r * 1.1), ...at(f, len * 0.3, -1, 0.016), ...at(f, 0, -1, 0.02));
    ctx.closePath();
  };
  const root = (add) => {
    if (!add) ctx.beginPath();
    ctx.moveTo(0, -0.18);
    ctx.bezierCurveTo(-0.06, -0.21, -0.14, -0.22, -0.2, -0.205);
    ctx.bezierCurveTo(-0.26, -0.19, -0.3, -0.1, -0.29, 0.0);
    ctx.bezierCurveTo(-0.28, 0.05, -0.2, 0.07, -0.12, 0.09);
    ctx.bezierCurveTo(-0.07, 0.1, -0.03, 0.1, 0, 0.1);
    ctx.closePath();
  };
  // feather line: a shaft down the middle of the feather, pointing from the fan pivot to its tip
  const shaft = (i) => {
    const [tu, tv] = TAIL_TIPS[i];
    ctx.strokeStyle = 'rgba(160,110,0,0.9)'; L(ctx, 0.022);
    ctx.beginPath(); ctx.moveTo(pu + (tu - pu) * 0.5, pv + (tv - pv) * 0.5);
    ctx.lineTo(pu + (tu - pu) * 0.8, pv + (tv - pv) * 0.8); ctx.stroke();
  };
  const order = [-1, 0, 2, 1];
  const part = (i, add) => (i < 0 ? root(add) : feather(feathers[i], add));
  ctx.save(); ctx.rotate(TAIL_TILT);
  ctx.save(); ctx.translate(0.01, 0.035); ctx.fillStyle = 'rgba(150,100,0,0.16)';
  ctx.beginPath(); for (const i of order) part(i, true);
  ctx.fill();
  ctx.restore();
  const g = ctx.createRadialGradient(-0.2, -0.08, 0.02, -0.2, 0, 0.42);
  g.addColorStop(0, '#FFE55A'); g.addColorStop(0.5, '#F5C020'); g.addColorStop(1, '#E5A020');
  for (const i of order) {
    part(i); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(160,110,0,0.9)'; L(ctx, 0.024); ctx.stroke();
    if (i >= 0) shaft(i);
    else {
      // a soft sheen along the upper curve of the root, under the feathers
      ctx.strokeStyle = 'rgba(255,240,170,0.85)'; L(ctx, 0.035);
      ctx.beginPath(); ctx.moveTo(-0.07, -0.15); ctx.quadraticCurveTo(-0.2, -0.18, -0.27, -0.12); ctx.stroke();
    }
  }
  ctx.restore();
}
// orange webbed feet instead of boots
function duckFeet(ctx, m) {
  if (!m.feet) return;
  if (m.view === 'side') {
    for (const far of [true, false]) for (const [x, y, a, hind, isFar] of m.feet) {
      if (!!isFar !== far) continue;
      const l = hind ? 1 : 0.85;
      ctx.save(); ctx.translate(x, y - 0.02); ctx.rotate(a); ctx.scale(l, l);
      stamp(ctx, far ? 'foot-s-far' : 'foot-s', [-0.14, -0.13, 0.32, 0.13], (g) => duckFootSide(g, far));
      ctx.restore();
    }
  } else if (m.view === 'front') {
    for (const [x, y, held] of m.feet) {
      const d = x < 0 ? -1 : 1;
      ctx.save(); ctx.translate(x, y + 0.02); ctx.rotate(held ? d * -0.25 : d * 0.12);
      stamp(ctx, 'foot-f', [-0.23, -0.13, 0.23, 0.18], duckFootFront);
      ctx.restore();
    }
  }
}
function duckFootSide(ctx, far) {
  ctx.beginPath(); ctx.moveTo(-0.07, -0.05);
  ctx.quadraticCurveTo(0.08, -0.08, 0.22, -0.09);
  ctx.quadraticCurveTo(0.27, -0.06, 0.22, -0.03);
  ctx.quadraticCurveTo(0.29, 0.0, 0.24, 0.035);
  ctx.quadraticCurveTo(0.3, 0.07, 0.23, 0.09);
  ctx.quadraticCurveTo(0.06, 0.1, -0.07, 0.06);
  ctx.quadraticCurveTo(-0.11, 0.0, -0.07, -0.05); ctx.closePath();
  paint(ctx, far ? shade(FOOT, -0.18) : FOOT, FOOT_D, 0.03);
  ctx.strokeStyle = 'rgba(178,90,18,0.7)'; L(ctx, 0.02);
  ctx.beginPath(); ctx.moveTo(0.02, 0.0); ctx.lineTo(0.19, -0.03); ctx.moveTo(0.02, 0.03); ctx.lineTo(0.2, 0.06); ctx.stroke();
}
function duckFootFront(ctx) {
  ctx.beginPath(); ctx.moveTo(-0.07, -0.07);
  ctx.lineTo(-0.19, 0.04);
  ctx.quadraticCurveTo(-0.2, 0.11, -0.13, 0.1); ctx.quadraticCurveTo(-0.07, 0.15, 0, 0.11);
  ctx.quadraticCurveTo(0.07, 0.15, 0.13, 0.1); ctx.quadraticCurveTo(0.2, 0.11, 0.19, 0.04);
  ctx.lineTo(0.07, -0.07); ctx.quadraticCurveTo(0, -0.1, -0.07, -0.07); ctx.closePath();
  paint(ctx, FOOT, FOOT_D, 0.03);
  ctx.strokeStyle = 'rgba(178,90,18,0.7)'; L(ctx, 0.02);
  ctx.beginPath(); ctx.moveTo(-0.04, -0.02); ctx.lineTo(-0.08, 0.08); ctx.moveTo(0.04, -0.02); ctx.lineTo(0.08, 0.08); ctx.stroke();
}
function stick(ctx, x0, y0, x1, y1) {
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
  ctx.strokeStyle = '#8A5A2B'; L(ctx, 0.105); ctx.stroke();
  ctx.strokeStyle = '#EBC98E'; L(ctx, 0.06); ctx.stroke();
  oval(ctx, x1, y1, 0.075, 0.075); paint(ctx, '#F6E3BC', '#8A5A2B', 0.03);
}
// the tail of the comet, drawn towards -x from x = -0.5 (the rear of the body in profile)
function cometTail(ctx, len, t) {
  const x0 = -0.5, x1 = -0.95 - len, w = Math.sin(t * 7) * 0.05;
  const ribbon = (y, half, k, c0, c1, c2) => {
    const xe = x0 + (x1 - x0) * k;
    const g = ctx.createLinearGradient(x0 - 0.3, 0, xe, 0);
    g.addColorStop(0, c0); g.addColorStop(0.5, c1); g.addColorStop(1, c2);
    ctx.beginPath(); ctx.moveTo(x0, y - half);
    ctx.bezierCurveTo(x0 + (xe - x0) * 0.4, y - half * 0.9, x0 + (xe - x0) * 0.7, y - half * 0.3 + w, xe, y + w * 2);
    ctx.bezierCurveTo(x0 + (xe - x0) * 0.7, y + half * 0.5 + w, x0 + (xe - x0) * 0.4, y + half * 0.9, x0, y + half);
    ctx.closePath(); ctx.fillStyle = g; ctx.fill();
  };
  ribbon(-0.12, 0.46, 1, 'rgba(255,170,70,0.5)', 'rgba(255,150,60,0.32)', 'rgba(255,120,40,0)');     // glow
  ribbon(-0.42, 0.07, 0.62, 'rgba(255,255,255,0.95)', 'rgba(255,214,90,0.8)', 'rgba(255,138,60,0)');  // side streaks
  ribbon(0.2, 0.07, 0.72, 'rgba(255,255,255,0.95)', 'rgba(255,214,90,0.8)', 'rgba(255,138,60,0)');
  ribbon(-0.12, 0.2, 1, '#FFFFFF', '#FFC84A', 'rgba(255,122,40,0.05)');                               // the ribbon itself
  ribbon(-0.12, 0.08, 0.7, '#FFFFFF', '#FFFFFF', 'rgba(255,240,200,0)');                              // white-hot core
  // star dust
  [[0.3, -0.36, 0.1], [0.48, 0.14, 0.075], [0.62, -0.3, 0.085], [0.8, 0.02, 0.065], [1.0, -0.12, 0.09]].forEach(([k, y, R], i) => {
    const x = x0 + (x1 - x0) * k, tw = 0.75 + 0.25 * Math.sin(t * 6 + i * 2.1);
    star(ctx, x, y + w * k * 2, R * tw, t * 1.5 + i); paint(ctx, i % 2 ? '#FFF4C2' : GOLD, '#D9860C', 0.022);
    if (i % 2 === 0) { ctx.fillStyle = '#FFFFFF'; twinkle(ctx, x + 0.14, y - 0.16 + w, 0.07 * tw, 0.4); ctx.fill(); }
  });
}
// a cube can: square body, stepped spout, handle
function wateringCan(ctx, x, y, s, d) {
  const col = '#58B8C8', dark = '#2E7F8E';
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.arc(-d * s * 0.5, -s * 0.02, s * 0.3, 0, TAU); ctx.strokeStyle = dark; L(ctx, s * 0.2); ctx.stroke();
  ctx.strokeStyle = col; L(ctx, s * 0.1); ctx.stroke();
  rr(ctx, d > 0 ? s * 0.4 : -s * 0.72, -s * 0.12, s * 0.32, s * 0.2, 0.02); paint(ctx, col, dark, 0.035);
  rr(ctx, d > 0 ? s * 0.62 : -s * 0.98, -s * 0.36, s * 0.36, s * 0.3, 0.03); paint(ctx, '#8FD6E2', dark, 0.035);
  cube(ctx, 0, 0, s, col);
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-s * 0.2, s * 0.02, s * 0.4, s * 0.12);
  ctx.restore();
}

// ───────────────────────────────────────────────────────────── on the fur (clipped to the body)
export function c2Body(ctx, id, r, m, t, F, cx) {
  PX = 1 / r;
  const side = m.view === 'side', P = cx || DEMO, bup = m.bup || 0;
  const body = () => enter(ctx, F, m, r, 'body');
  if (id === 'zahradnik') {
    const col = '#F08A2E', dark = '#B55E12', light = '#F9AE5E';
    body();
    if (side) {
      ctx.beginPath(); ctx.moveTo(-1.9, -0.10); ctx.lineTo(0.26, -0.10); ctx.quadraticCurveTo(0.33, 0.5, 0.36, 1.3); ctx.lineTo(-1.9, 1.3); ctx.closePath();
      paint(ctx, col, dark, 0.05);
      poly(ctx, [[0.10, -0.12], [0.27, -0.12], [0.02, -1.1], [-0.16, -1.1]]); paint(ctx, col, dark, 0.04);   // strap
      cube(ctx, 0.19, -0.2, 0.15, CREAM);
      rr(ctx, -0.66, 0.08, 0.34, 0.3, 0.05); paint(ctx, light, dark, 0.035);
      cube(ctx, -0.49, 0.06, 0.15, '#6CBF5B');
    } else {
      ctx.beginPath(); ctx.rect(-1.4, 0.47, 2.8, 1.5); paint(ctx, col, dark, 0.05);
      for (const d of [-1, 1]) { poly(ctx, [[d * 0.2, 0.5], [d * 0.36, 0.5], [d * 0.46, 0.18], [d * 0.32, 0.18]]); paint(ctx, col, dark, 0.04); cube(ctx, d * 0.29, 0.5, 0.14, CREAM); }
      rr(ctx, -0.2, 0.64, 0.4, 0.26, 0.05); paint(ctx, light, dark, 0.035);
      cube(ctx, 0, 0.62, 0.15, '#6CBF5B');
    }
    ctx.restore();
  } else if (id === 'dracek') {
    // a brick cape over the back, then the hood
    body();
    ctx.beginPath();
    if (side) { ctx.moveTo(0.14, -1.3); ctx.quadraticCurveTo(0.26, -0.3, 0.2, 0.18); ctx.lineTo(-1.9, 0.18); ctx.lineTo(-1.9, -1.3); ctx.closePath(); }
    else ctx.rect(-1.4, 0.15, 2.8, 0.32);
    ctx.fillStyle = BRICK; ctx.fill();
    ctx.save(); ctx.clip(); if (side) bricks(ctx, -1.2, -1.02, 0.4, 0.2); else bricks(ctx, -1.2, 0.07, 1.2, 0.5); ctx.restore();
    // stepped hem
    ctx.fillStyle = BRICK; ctx.strokeStyle = BRICK_D; L(ctx, 0.04);
    if (side) { for (let x = -1.1; x < 0.2; x += 0.36) { ctx.fillRect(x, 0.16, 0.18, 0.14); ctx.strokeRect(x, 0.16, 0.18, 0.14); } }
    else for (let x = -1.08; x < 1.0; x += 0.36) { ctx.fillRect(x, 0.45, 0.18, 0.13); ctx.strokeRect(x, 0.45, 0.18, 0.13); }
    ctx.restore();
    hood(ctx, F, m, r, BRICK, BRICK_D, () => (side ? bricks(ctx, -0.4, -1.05, 1.2, 0.6) : bricks(ctx, -1.2, -1.13, 1.2, 0.5)));
  } else if (id === 'rytir') {
    // mosaic armour; a bump sends a ripple of light across the tiles
    body();
    torso(ctx, side); ctx.fillStyle = COPPER; ctx.fill();
    ctx.save(); torso(ctx, side); ctx.clip();
    const s = 0.22, x0 = side ? -1.21 : -1.1, x1 = side ? 0.4 : 1.1, y0 = side ? -1.1 : 0.2, y1 = side ? 0.8 : 1.2 - bup;
    let j = 0;
    for (let y = y0; y < y1; y += s, j++) {
      let i = 0;
      for (let x = x0; x < x1; x += s, i++) {
        const q = (i * 7 + j * 13 + i * j * 3) % 5;
        if (q !== 1) { ctx.fillStyle = q === 0 ? TILE : q < 3 ? '#E4A96F' : '#D9905A'; ctx.fillRect(x, y, s, s); }
        if (P.rip > 0) {
          const k = Math.max(0, Math.sin((i + j) * 0.9 - (1 - P.rip) * 9)) * P.rip;
          if (k > 0.05) { ctx.fillStyle = `rgba(255,255,255,${0.75 * k})`; ctx.fillRect(x, y, s, s); }
        }
      }
    }
    ctx.strokeStyle = 'rgba(110,60,25,0.75)'; L(ctx, 0.022); ctx.lineCap = 'butt';
    ctx.beginPath();
    for (let y = y0; y < y1; y += s) { ctx.moveTo(x0, y); ctx.lineTo(x1, y); }
    for (let x = x0; x < x1; x += s) { ctx.moveTo(x, y0); ctx.lineTo(x, y1); }
    ctx.stroke(); ctx.lineCap = 'round';
    ctx.restore();
    torso(ctx, side); ctx.strokeStyle = '#7C4318'; L(ctx, 0.07); ctx.stroke();
    ctx.restore();
  } else if (id === 'veznik') {
    // grey and red tunic with a battlement where the colours meet
    body();
    torso(ctx, side); ctx.fillStyle = '#9AA1AD'; ctx.fill();
    ctx.save(); torso(ctx, side); ctx.clip();
    ctx.fillStyle = RED;
    if (side) { ctx.fillRect(-1.9, 0.02, 2.4, 1.4); for (let x = -1.15; x < 0.4; x += 0.36) ctx.fillRect(x, -0.14, 0.18, 0.18); }
    else { ctx.fillRect(0, 0.1, 1.5, 2); ctx.fillStyle = '#9AA1AD'; ctx.fillRect(-1.5, 0.1, 1.5, 2); }
    ctx.restore();
    if (!side) { cube(ctx, 0, 0.62, 0.3, CREAM); ctx.fillStyle = RED; ctx.fillRect(-0.07, 0.56, 0.14, 0.14); }
    torso(ctx, side); ctx.strokeStyle = '#5B6270'; L(ctx, 0.06); ctx.stroke();
    ctx.restore();
  } else if (id === 'kkouzelnik') {
    body();
    if (side) {
      ctx.beginPath(); ctx.moveTo(0.12, -1.3); ctx.quadraticCurveTo(0.24, -0.6, 0.16, -0.22);
      for (const [x, y] of [[-0.1, -0.22], [-0.1, 0], [-0.36, 0], [-0.36, 0.2], [-0.62, 0.2], [-0.62, 0.38], [-1.9, 0.38], [-1.9, -1.3]]) ctx.lineTo(x, y);
      ctx.closePath(); paint(ctx, NAVY, '#161F47', 0.05);
      ctx.beginPath(); ctx.moveTo(0.1, -0.3);
      for (const [x, y] of [[-0.18, -0.3], [-0.18, -0.08], [-0.44, -0.08], [-0.44, 0.12], [-0.7, 0.12], [-0.7, 0.3], [-1.9, 0.3]]) ctx.lineTo(x, y);
      ctx.strokeStyle = GOLD; L(ctx, 0.045); ctx.stroke();
      ctx.fillStyle = GOLD; star(ctx, -0.86, -0.1, 0.09); ctx.fill();
      ctx.fillStyle = GOLD; star(ctx, -0.34, -0.62, 0.11); ctx.fill(); star(ctx, -0.72, -0.46, 0.07); ctx.fill();
      cube(ctx, 0.2, -0.3, 0.16, GOLD);
    } else {
      for (const d of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(0, 0.4); ctx.quadraticCurveTo(d * 0.5, 0.36, d * 1.5, -0.1);
        for (const [x, y] of [[1.5, 1.3], [0.58, 1.3], [0.58, 0.84], [0.4, 0.84], [0.4, 0.66], [0.2, 0.66], [0.2, 0.52], [0, 0.52]]) ctx.lineTo(d * x, y);
        ctx.closePath();
        paint(ctx, NAVY, '#161F47', 0.05);
        ctx.fillStyle = GOLD; star(ctx, d * 0.7, 0.58, 0.08); ctx.fill();
      }
      ctx.fillStyle = GOLD; star(ctx, 0.76, 0.84, 0.06); ctx.fill();
      cube(ctx, 0, 0.47, 0.17, GOLD);
    }
    ctx.restore();
  } else if (id === 'kacenka') {
    duckSuit(ctx, F, m, r);
  } else if (id === 'kometa') {
    const col = '#FF8A3C', dark = '#C45A16';
    body();
    torso(ctx, side); paint(ctx, col, dark, 0.06);
    ctx.save(); torso(ctx, side); ctx.clip();
    ctx.strokeStyle = '#FFFFFF'; L(ctx, 0.1); ctx.lineCap = 'butt';
    ctx.beginPath();
    if (side) { ctx.moveTo(0.22, -0.72); ctx.quadraticCurveTo(-0.3, 0.1, -1.15, 0.42); }
    else { ctx.moveTo(-0.7, 0.2); ctx.lineTo(0, 0.52); ctx.lineTo(0.7, 0.2); }
    ctx.stroke(); ctx.lineCap = 'round';
    ctx.fillStyle = GOLD; ctx.strokeStyle = '#C98A0C'; L(ctx, 0.025);
    const tw = (i) => 0.8 + 0.2 * Math.sin(t * 5 + i * 1.9);
    if (side) {
      star(ctx, -0.5, -0.24, 0.2); ctx.fill(); ctx.stroke();
      [[-0.14, 0.3, 0.09], [-0.86, 0.02, 0.08], [-0.22, -0.62, 0.07], [-0.62, 0.46, 0.06]].forEach(([x, y, R], i) => { star(ctx, x, y, R * tw(i), i); ctx.fill(); });
      ctx.fillStyle = '#FFFFFF'; twinkle(ctx, -0.36, -0.4, 0.07); ctx.fill();
    } else {
      star(ctx, -0.42, 0.68, 0.17); ctx.fill(); ctx.stroke();
      [[0.5, 0.56, 0.08], [0.3, 0.86, 0.065], [0.72, 0.84, 0.055], [-0.74, 0.44, 0.055]].forEach(([x, y, R], i) => { star(ctx, x, y, R * tw(i), i); ctx.fill(); });
      ctx.fillStyle = '#FFFFFF'; twinkle(ctx, -0.3, 0.56, 0.06); ctx.fill();
      ctx.strokeStyle = dark; L(ctx, 0.03); ctx.beginPath(); ctx.moveTo(0, 0.52); ctx.lineTo(0, 1.2); ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  } else if (id === 'karamelka') {
    const col = '#8FDCC2', dark = '#3F9A7C';
    body();
    ctx.save();
    if (side) { torso(ctx, true); ctx.clip(); ctx.beginPath(); ctx.rect(-1.9, -1.3, 2.4, 1.56); }
    else ctx.beginPath(), ctx.rect(-1.4, 0.2, 2.8, 0.56);
    paint(ctx, col, null);
    // ribbed hem and collar
    ctx.fillStyle = CREAM;
    const hy = side ? 0.2 : 0.66;
    ctx.fillRect(-1.9, hy, 3.8, 0.13);
    ctx.fillStyle = dark; for (let x = -1.3; x < 1.3; x += 0.13) ctx.fillRect(x, hy, 0.05, 0.13);
    ctx.strokeStyle = dark; L(ctx, 0.035); ctx.beginPath(); ctx.moveTo(-1.9, hy); ctx.lineTo(1.9, hy); ctx.moveTo(-1.9, hy + 0.13); ctx.lineTo(1.9, hy + 0.13); ctx.stroke();
    if (side) {
      ctx.beginPath(); ctx.moveTo(-0.62, -0.18); ctx.lineTo(-0.38, -0.02); ctx.stroke();                 // pocket
      ctx.fillStyle = '#FF8FB1'; oval(ctx, -0.16, -0.48, 0.1, 0.1); ctx.fill(); ctx.stroke();           // candy badge
    } else {
      ctx.beginPath(); ctx.moveTo(0, 0.2); ctx.lineTo(0, 0.66); ctx.stroke();
      ctx.fillStyle = '#FF8FB1'; oval(ctx, -0.44, 0.42, 0.09, 0.09); ctx.fill(); ctx.stroke();
      ctx.fillStyle = CREAM; ctx.fillRect(-1.4, 0.19, 2.8, 0.08); ctx.beginPath(); ctx.moveTo(-1.4, 0.27); ctx.lineTo(1.4, 0.27); ctx.stroke();
    }
    ctx.restore();
    if (side) { torso(ctx, true); ctx.strokeStyle = dark; L(ctx, 0.06); ctx.stroke(); }
    ctx.restore();
  } else if (id === 'bublina') {
    // see-through raincoat: the fur shows under it
    body();
    torso(ctx, side); ctx.fillStyle = 'rgba(186,228,255,0.46)'; ctx.fill();
    ctx.save(); torso(ctx, side); ctx.clip();
    ctx.fillStyle = '#E8394A';
    const x0 = side ? -1.1 : -1.0, y0 = side ? -0.9 : 0.34;
    for (let j = 0; j < (side ? 6 : 4); j++) for (let i = 0; i < (side ? 5 : 7); i++) {
      oval(ctx, x0 + i * 0.32 + (j % 2) * 0.16, y0 + j * 0.27, 0.07, 0.07); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; L(ctx, 0.07);
    ctx.beginPath();
    if (side) { ctx.moveTo(-0.85, -0.55); ctx.quadraticCurveTo(-0.5, -0.86, -0.1, -0.84); }
    else { ctx.moveTo(-0.78, 0.36); ctx.quadraticCurveTo(-0.86, 0.6, -0.8, 0.86); }
    ctx.stroke();
    ctx.restore();
    torso(ctx, side); ctx.strokeStyle = '#6FB6E6'; L(ctx, 0.08); ctx.stroke();
    ctx.strokeStyle = '#FFFFFF'; L(ctx, 0.03); ctx.stroke();
    ctx.restore();
  } else if (id === 'dj') {
    const col = '#8E96A3', dark = '#5D6573';
    body();
    torso(ctx, side); paint(ctx, col, dark, 0.06);
    // the equaliser on the chest
    const ex = side ? -0.42 : 0, ey = side ? 0.02 : 0.62, hot = P.demo ? 0.8 : 0.45 + 0.55 * Math.min(1, P.act);
    rr(ctx, ex - 0.33, ey - 0.2, 0.66, 0.4, 0.06); paint(ctx, '#232833', '#12151C', 0.03);
    ['#39D0C0', '#7CE36B', '#FFD23F', '#FF9A3C', '#FF5C8A'].forEach((c, i) => {
      const h = (0.07 + 0.25 * Math.abs(Math.sin(t * (5 + i * 1.3) + i * 1.9)) * hot);
      ctx.fillStyle = c; ctx.globalAlpha = 0.35; ctx.fillRect(ex - 0.29 + i * 0.12, ey + 0.16 - h - 0.015, 0.1, h + 0.03);
      ctx.globalAlpha = 1; ctx.fillRect(ex - 0.275 + i * 0.12, ey + 0.16 - h, 0.07, h);
    });
    if (!side) {
      ctx.strokeStyle = CREAM; L(ctx, 0.04);
      ctx.beginPath(); ctx.moveTo(-0.12, 0.22); ctx.lineTo(-0.14, 0.38); ctx.moveTo(0.12, 0.22); ctx.lineTo(0.14, 0.38); ctx.stroke();
      rr(ctx, -0.34, 0.9 - bup, 0.68, 0.3, 0.06); paint(ctx, shade(col, -0.12), dark, 0.03);
    }
    ctx.restore();
  } else if (id === 'liska') {
    const { col, dark } = HOODS2.liska;
    body();
    ctx.beginPath();
    if (side) { ctx.moveTo(0.14, -1.3); ctx.quadraticCurveTo(0.24, -0.5, 0.16, -0.2); ctx.lineTo(-0.2, -0.1); ctx.lineTo(-0.38, -0.3); ctx.lineTo(-0.56, -0.1); ctx.lineTo(-0.74, -0.3); ctx.lineTo(-0.92, -0.1); ctx.lineTo(-1.9, -0.3); ctx.lineTo(-1.9, -1.3); ctx.closePath(); }
    else { ctx.moveTo(-1.4, 0.1); ctx.lineTo(1.4, 0.1); ctx.lineTo(1.4, 0.34); for (let x = 1.08; x > -1.3; x -= 0.36) { ctx.lineTo(x, 0.5); ctx.lineTo(x - 0.18, 0.34); } ctx.lineTo(-1.4, 0.34); ctx.closePath(); }
    paint(ctx, col, dark, 0.045);
    mirrorTiles(ctx, side ? [[-0.34, -0.66], [-0.74, -0.5], [-0.1, -0.36]] : [[-0.62, 0.28], [0, 0.3], [0.62, 0.28]], t);
    ctx.restore();
    hood(ctx, F, m, r, col, dark, () => {
      mirrorTiles(ctx, side ? [[0.0, -0.44], [0.2, -0.82], [0.62, -0.88], [0.04, 0.02], [0.4, 0.44]]
        : [[-0.9, -0.5], [-0.34, -0.93], [0.34, -0.93], [0.9, -0.5], [-0.86, -0.06], [0.86, -0.06]], t);
    });
    // cream rim of the opening, like the cheeks of a fox
    const [fx, fy, frx, fry, rot] = F.anchors(m).face;
    enter(ctx, F, m, r, 'head');
    ctx.beginPath(); ctx.ellipse(fx, fy, frx + 0.035, fry + 0.035, rot, side ? 0.6 : 0.25, side ? 2.6 : Math.PI - 0.25);
    ctx.strokeStyle = CREAM; L(ctx, 0.09); ctx.stroke();
    ctx.restore();
  } else if (id === 'panda') {
    const red = '#D8343F', rd = '#96202B';
    if (side) {
      // black shoulder and sleeve down the front leg, like the markings of a panda (never across the face)
      const [fx, fy, frx, fry, rot] = F.anchors(m).face;
      ctx.save();
      ctx.beginPath(); ctx.rect(-3 * r, -3 * r, 6 * r, 6 * r);
      ctx.save(); F.inHead(ctx, m, r); ctx.ellipse(fx * r, fy * r, (frx + 0.03) * r, (fry + 0.03) * r, rot, 0, TAU); ctx.restore();
      ctx.clip('evenodd');
      F.inBody(ctx, m, r); ctx.scale(r, r);
      ctx.beginPath(); ctx.moveTo(-0.12, -1.3); ctx.lineTo(0.5, -1.3); ctx.quadraticCurveTo(0.52, 0.2, 0.66, 1.3); ctx.lineTo(0.02, 1.3); ctx.quadraticCurveTo(0.08, 0.2, -0.12, -1.3); ctx.closePath();
      ctx.fillStyle = '#3A3536'; ctx.fill();
      ctx.restore();
    }
    body();
    if (side) {
      ctx.beginPath(); ctx.moveTo(0.02, -0.52); ctx.quadraticCurveTo(0.12, -0.1, 0.1, 0.3); ctx.lineTo(-0.86, 0.3); ctx.quadraticCurveTo(-1.0, -0.1, -0.8, -0.52); ctx.closePath();
      paint(ctx, red, rd, 0.05);
      for (const y of [-0.32, -0.07, 0.16]) cube(ctx, -0.03, y, 0.12, GOLD);
    } else {
      for (const d of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(d * 1.4, 0.2); ctx.lineTo(d * 0.3, 0.2); ctx.quadraticCurveTo(d * 0.14, 0.5, d * 0.3, 0.8); ctx.lineTo(d * 1.4, 0.8); ctx.closePath();
        paint(ctx, red, rd, 0.05);
      }
      for (const y of [0.36, 0.62]) cube(ctx, -0.36, y, 0.12, GOLD);
    }
    ctx.restore();
    hood(ctx, F, m, r, '#FAFAF6', '#B9B6B0', null, side ? -0.07 : 0);
  }
}

// ───────────────────────────────────────────────────────────── between the fur and the eyes
export function c2Face(ctx, id, r, m, t, F, cx) {
  if (id === 'kacenka') { PX = 1 / r; duckHoodTop(ctx, F, m, r); return; }
  if (id !== 'panda') return;
  // dark patches around the eyes (they come with the sprite, so no head frame)
  ctx.save(); ctx.scale(r, r);
  ctx.fillStyle = 'rgba(52,47,48,0.9)';
  for (const [x, y, R] of m.eyes) {
    const d = m.view === 'side' ? 1 : x < 0 ? -1 : 1;
    const k = m.view === 'side' ? 1.12 : 1;   // in profile there is only one patch to tell the panda by
    oval(ctx, x - d * 0.012, y + 0.03, R * 2.2 * k, R * 2.9 * k, d * 0.5 + (m.H ? m.H.a : 0)); ctx.fill();
  }
  ctx.restore();
}

// ───────────────────────────────────────────────────────────── on top of everything
// short hair on the crown: the ears and the eyes stay free
function hairCap(ctx, side, col, dark, light) {
  ctx.beginPath();
  if (side) {
    ctx.moveTo(0.84, -0.46);
    ctx.bezierCurveTo(0.80, -0.86, 0.56, -1.06, 0.34, -1.02);
    ctx.bezierCurveTo(0.2, -1.0, 0.14, -0.9, 0.2, -0.72);
    ctx.quadraticCurveTo(0.34, -0.6, 0.5, -0.6); ctx.lineTo(0.54, -0.72); ctx.quadraticCurveTo(0.64, -0.52, 0.84, -0.46);
  } else {
    ctx.moveTo(-0.47, -0.66);
    ctx.bezierCurveTo(-0.5, -0.98, -0.3, -1.12, 0, -1.12);
    ctx.bezierCurveTo(0.3, -1.12, 0.5, -0.98, 0.47, -0.66);
    ctx.quadraticCurveTo(0.36, -0.56, 0.12, -0.62); ctx.lineTo(0.06, -0.78); ctx.quadraticCurveTo(-0.1, -0.56, -0.47, -0.66);
  }
  ctx.closePath(); paint(ctx, col, dark, 0.04);
  // a few strands of light
  ctx.strokeStyle = light; L(ctx, 0.035);
  ctx.beginPath();
  if (side) { ctx.moveTo(0.36, -0.94); ctx.quadraticCurveTo(0.56, -0.9, 0.68, -0.68); ctx.moveTo(0.28, -0.84); ctx.quadraticCurveTo(0.42, -0.82, 0.5, -0.7); }
  else { ctx.moveTo(-0.26, -0.98); ctx.quadraticCurveTo(-0.3, -0.86, -0.26, -0.78); ctx.moveTo(0.02, -1.03); ctx.quadraticCurveTo(0.0, -0.9, 0.04, -0.8); ctx.moveTo(0.28, -0.97); ctx.quadraticCurveTo(0.3, -0.86, 0.26, -0.78); }
  ctx.stroke();
}

export function c2Front(ctx, id, r, m, t, hasHat, F, cx) {
  PX = 1 / r;
  const side = m.view === 'side', P = cx || DEMO, bup = m.bup || 0;
  const run = Math.sin(t * 13) * P.mv;           // hair and tassels swing with the run
  const still = !(m.lift > 0.01) && P.mv < 0.5;  // paws free to hold something
  const head = () => enter(ctx, F, m, r, 'head'), body = () => enter(ctx, F, m, r, 'body');

  if (id === 'zahradnik') {
    if (!side) { body(); wateringCan(ctx, -0.66, 0.66 - bup * 0.5, 0.36, -1); ctx.restore(); }
    if (!hasHat) {
      // square straw hat
      const straw = '#F2D27A', sd = '#B98A2E';
      enterHat(ctx, F, m, r);
      rr(ctx, -0.28, -0.4, 0.56, 0.4, 0.05); paint(ctx, straw, sd);
      ctx.fillStyle = '#5FAE6E'; ctx.fillRect(-0.27, -0.17, 0.54, 0.1);
      rr(ctx, -0.5, -0.07, 1.0, 0.13, 0.04); paint(ctx, straw, sd);
      ctx.strokeStyle = 'rgba(185,138,46,0.6)'; L(ctx, 0.022);
      ctx.beginPath(); for (let x = -0.36; x <= 0.37; x += 0.18) { ctx.moveTo(x, -0.06); ctx.lineTo(x, 0.05); } ctx.moveTo(-0.26, -0.28); ctx.lineTo(0.26, -0.28); ctx.stroke();
      cube(ctx, 0.17, -0.13, 0.13, '#F2679B');
      ctx.restore();
    }
  } else if (id === 'dracek') {
    if (!hasHat) {
      enterHat(ctx, F, m, r);
      for (const d of [-1, 1]) { cube(ctx, d * 0.3, -0.26, 0.13, CREAM, d * 0.2); cube(ctx, d * 0.24, -0.1, 0.2, CREAM, d * 0.1); }
      ctx.restore();
    }
  } else if (id === 'rytir') {
    // mosaic shield on the arm
    body();
    ctx.save();
    if (side) { ctx.translate(-0.3, 0.06); ctx.rotate(-0.08); } else { ctx.translate(-0.68, 0.56 - bup * 0.5); ctx.rotate(-0.1); ctx.scale(0.9, 0.9); }
    shield(ctx, 0.36, P.rip);
    ctx.restore();
    ctx.restore();
    if (!hasHat) {
      // helm with a raised visor
      enterHat(ctx, F, m, r);
      helm(ctx);
      ctx.restore();
    }
  } else if (id === 'veznik') {
    enterHat(ctx, F, m, r);
    const top = hasHat ? -0.5 : -0.78;
    // the flag points where he is about to run
    let fdx = side ? P.dx * P.face : P.dx, fdy = P.dy;
    const none = !fdx && !fdy;
    const a = none ? 1.25 : Math.atan2(fdy, fdx) - F.anchors(m).hat[2];
    ctx.strokeStyle = '#6B4A2A'; L(ctx, 0.05);
    ctx.beginPath(); ctx.moveTo(hasHat ? 0.3 : 0, hasHat ? 0 : top); ctx.lineTo(hasHat ? 0.3 : 0, top - 0.52); ctx.stroke();
    ctx.save(); ctx.translate(hasHat ? 0.3 : 0, top - 0.42); ctx.rotate(a + Math.sin(t * 7) * 0.12);
    const w = Math.sin(t * 9) * 0.04;
    ctx.beginPath(); ctx.moveTo(0, -0.13); ctx.quadraticCurveTo(0.2, -0.16 + w, 0.52, w); ctx.quadraticCurveTo(0.2, 0.16 + w, 0, 0.13); ctx.closePath();
    paint(ctx, RED, '#8A2422', 0.035);
    ctx.fillStyle = GOLD; ctx.fillRect(0.06, -0.045, 0.16, 0.09);
    ctx.restore();
    oval(ctx, hasHat ? 0.3 : 0, top - 0.54, 0.05, 0.05); paint(ctx, GOLD, '#C98A0C', 0.02);
    if (!hasHat) {
      // little castle tower
      rr(ctx, -0.26, -0.6, 0.52, 0.62, 0.03); paint(ctx, STONE, STONE_D);
      ctx.fillStyle = RED; ctx.fillRect(-0.25, -0.12, 0.5, 0.1);
      rr(ctx, -0.33, -0.68, 0.66, 0.12, 0.02); paint(ctx, STONE, STONE_D);
      for (const x of [-0.33, -0.08, 0.17]) { rr(ctx, x, -0.8, 0.16, 0.14, 0.02); paint(ctx, STONE, STONE_D); }
      ctx.beginPath(); ctx.moveTo(-0.07, -0.2); ctx.lineTo(-0.07, -0.36); ctx.arc(0, -0.36, 0.07, Math.PI, 0); ctx.lineTo(0.07, -0.2); ctx.closePath();
      ctx.fillStyle = '#3B4150'; ctx.fill();
      ctx.strokeStyle = 'rgba(127,135,148,0.7)'; L(ctx, 0.02);
      ctx.beginPath(); ctx.moveTo(-0.24, -0.46); ctx.lineTo(-0.1, -0.46); ctx.moveTo(0.12, -0.3); ctx.lineTo(0.24, -0.3); ctx.stroke();
      rr(ctx, -0.36, -0.04, 0.72, 0.1, 0.03); paint(ctx, STONE, STONE_D);
    }
    ctx.restore();
  } else if (id === 'kkouzelnik') {
    if (!hasHat) {
      // stepped hat with stars
      enterHat(ctx, F, m, r);
      for (const [x, y, w, h] of [[-0.07, -0.76, 0.14, 0.16], [-0.14, -0.62, 0.28, 0.18], [-0.21, -0.46, 0.42, 0.2], [-0.29, -0.28, 0.58, 0.26]]) {
        rr(ctx, x, y, w, h, 0.03); paint(ctx, NAVY, '#161F47', 0.04);
      }
      ctx.fillStyle = GOLD; ctx.fillRect(-0.28, -0.14, 0.56, 0.07);
      rr(ctx, -0.46, -0.06, 0.92, 0.12, 0.04); paint(ctx, NAVY, '#161F47', 0.04);
      star(ctx, -0.08, -0.36, 0.08); ctx.fillStyle = GOLD; ctx.fill(); star(ctx, 0.07, -0.54, 0.055); ctx.fill();
      cube(ctx, 0, -0.84, 0.13, GOLD, 0.3);
      ctx.restore();
    }
    if (P.demo ? !side : P.act > 0) {
      // three little cubes in the air
      ctx.save(); ctx.scale(r, r);
      const cx0 = side ? 0.6 : 0, cy0 = (side ? -1.3 : -1.55 + (m.up || 0)) - (hasHat ? 0 : 0.08), sp = P.demo ? 3 : 6.5;
      ['#E8494A', GOLD, '#39B8C8'].forEach((c, i) => {
        const a = t * sp + i * TAU / 3;
        cube(ctx, cx0 + Math.cos(a) * 0.56, cy0 - Math.abs(Math.sin(a)) * 0.3 + 0.1, 0.23, c, a);
      });
      ctx.restore();
    }
  } else if (id === 'kacenka') {
    const open = P.act > 0;
    if (!side) {
      // wings out of the shoulders of the onesie; for a quack they spread to the sides
      body();
      const flap = open ? 0.12 - Math.sin(t * 30) * 0.24 : 1.08;
      for (const d of [-1, 1]) {
        ctx.save(); ctx.scale(d, 1); ctx.translate(0.7, 0.34);
        ctx.rotate(flap); ctx.scale(-0.86, 0.86); duckWingFront(ctx);
        ctx.restore();
      }
      ctx.restore();
    }
    if (!hasHat) {
      // three soft feathers on the crown of the hood
      head();
      ctx.translate(side ? 0.3 : 0, side ? -1.1 : -1.13);
      if (side) ctx.transform(0.7, 0, 0.16, 0.9, 0, 0);
      kacenkaTuft(ctx);
      ctx.restore();
    }
    // the bill is the peak of the hood, over the forehead
    head(); duckPeak(ctx, side, open ? 1 : 0); ctx.restore();
    if (side) {
      // the wing lies along the flank, its root on the shoulder just behind the hood
      body();
      ctx.translate(-0.16, -0.02);
      duckShoulder(ctx, false);
      ctx.save(); ctx.rotate(P.act > 0 ? 0.55 + Math.sin(t * 30) * 0.22 : -0.04); duckWing(ctx); ctx.restore();
      duckShoulder(ctx, true);
      ctx.restore();
    }
    ctx.save(); ctx.scale(r, r); duckFeet(ctx, m); ctx.restore();
  } else if (id === 'kometa') {
    const hair = '#CDD2E4', hd = '#7F88A6';
    head();
    // a cowlick on top
    ctx.save(); if (hasHat) ctx.globalAlpha = 0; ctx.translate(side ? 0.46 : 0.06, side ? -1.0 : -1.08); ctx.rotate((side ? 0.3 : 0.1) + run * 0.15);
    ctx.beginPath(); ctx.moveTo(-0.12, 0.04); ctx.quadraticCurveTo(-0.06, -0.24, 0.16, -0.26); ctx.quadraticCurveTo(0.06, -0.12, 0.12, 0.04); ctx.closePath();
    paint(ctx, hair, hd, 0.035);
    ctx.beginPath(); ctx.moveTo(0.0, -0.17); ctx.quadraticCurveTo(0.06, -0.25, 0.16, -0.26); ctx.quadraticCurveTo(0.1, -0.18, 0.09, -0.1); ctx.closePath();
    ctx.fillStyle = '#FF8A3C'; ctx.fill();   // the tip glows
    ctx.restore();
    hairCap(ctx, side, hair, hd, '#FFFFFF');
    star(ctx, side ? 0.6 : -0.4, side ? -0.84 : -0.9, 0.15, 0.2); paint(ctx, GOLD, '#C98A0C', 0.03);
    // star dust twinkling around the head
    (side ? [[0.12, -1.22, 0.09], [0.86, -1.08, 0.07], [-0.12, -0.9, 0.06]] : [[-0.84, -1.0, 0.09], [0.62, -1.2, 0.07], [0.92, -0.78, 0.06]]).forEach(([x, y, R], i) => {
      const k = 0.55 + 0.45 * Math.sin(t * 4.5 + i * 2.2);
      twinkle(ctx, x, y, R * (0.7 + 0.5 * k), 0); paint(ctx, i === 1 ? '#FFFFFF' : '#FFE27A', '#E0A21B', 0.018);
    });
    // headset microphone
    ctx.strokeStyle = '#3A3F4B'; L(ctx, 0.035);
    ctx.beginPath();
    if (side) { ctx.moveTo(0.3, -0.5); ctx.quadraticCurveTo(0.42, 0.16, 0.8, 0.13); }
    else { ctx.moveTo(0.72, -0.5); ctx.quadraticCurveTo(0.86, 0.14, 0.3, 0.14); }
    ctx.stroke();
    oval(ctx, side ? 0.82 : 0.27, side ? 0.13 : 0.14, 0.06, 0.06); paint(ctx, '#3A3F4B', null);
    ctx.restore();
  } else if (id === 'karamelka') {
    const c = '#C98A4B', cd = '#8A5526', cl = '#E9BC84';
    head();
    const curls = side ? [[0.1, -0.9, 0.15], [0.24, -1.0, 0.16], [0.44, -1.04, 0.17], [0.62, -0.94, 0.16], [0.76, -0.76, 0.14], [0.3, -0.82, 0.15], [0.52, -0.8, 0.15], [0.7, -0.6, 0.11]]
      : [[-0.4, -0.84, 0.16], [-0.22, -1.0, 0.17], [0, -1.06, 0.18], [0.22, -1.0, 0.17], [0.4, -0.84, 0.16], [-0.24, -0.76, 0.14], [0, -0.8, 0.15], [0.24, -0.76, 0.14]];
    curls.forEach(([x, y, q], i) => {
      const b = Math.sin(t * 13 + i * 1.7) * 0.025 * P.mv;
      oval(ctx, x, y + b, q, q); paint(ctx, c, cd, 0.035);
      ctx.beginPath(); ctx.arc(x, y + b, q * 0.55, Math.PI * 1.1, Math.PI * 1.7); ctx.strokeStyle = cl; L(ctx, 0.035); ctx.stroke();
    });
    ctx.restore();
    ctx.save(); ctx.scale(r, r); shoes(ctx, m, 'sock'); ctx.restore();
    if (!side) {
      // light stick: goes up for the dance pose
      body();
      const up = P.act > 0 ? 0.5 + 0.2 * Math.sin(t * 12) : 0;
      ctx.save(); ctx.translate(-0.14, 0.42 + (m.up || 0) * 0.5); ctx.rotate(-0.85 - up);
      ctx.strokeStyle = '#3F9A7C'; L(ctx, 0.1); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -0.42); ctx.stroke();
      ctx.strokeStyle = '#8FDCC2'; L(ctx, 0.05); ctx.stroke();
      oval(ctx, 0, -0.56, 0.2, 0.2); ctx.fillStyle = 'rgba(255,236,150,0.45)'; ctx.fill();
      oval(ctx, 0, -0.56, 0.14, 0.14); paint(ctx, '#FFE27A', '#D9A21B', 0.03);
      star(ctx, 0, -0.56, 0.08, t * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
      ctx.restore();
      ctx.restore();
    }
  } else if (id === 'bublina') {
    const hair = '#4AA3F0', hd = '#1F62B0';
    head();
    // side ponytail with a red bobble
    ctx.save();
    if (side) {
      ctx.translate(0.25, -0.95); ctx.rotate(run * 0.2); ctx.translate(-0.25, 0.95);
      ctx.beginPath(); ctx.moveTo(0.3, -1.0); ctx.bezierCurveTo(0.05, -1.2, -0.3, -1.05, -0.38, -0.6);
      ctx.bezierCurveTo(-0.42, -0.36, -0.36, -0.2, -0.52, -0.06); ctx.bezierCurveTo(-0.26, -0.12, -0.2, -0.36, -0.22, -0.6);
      ctx.bezierCurveTo(-0.2, -0.82, -0.02, -0.9, 0.24, -0.86); ctx.closePath();
      paint(ctx, hair, hd, 0.04);
      ctx.beginPath(); ctx.moveTo(0.04, -1.0); ctx.quadraticCurveTo(-0.26, -0.92, -0.3, -0.5); ctx.strokeStyle = '#A9D6FF'; L(ctx, 0.035); ctx.stroke();
      oval(ctx, 0.22, -0.94, 0.09, 0.09); paint(ctx, '#E8394A', '#9E1F28', 0.03);
    } else {
      ctx.translate(-0.42, -0.94); ctx.rotate(Math.sin(t * 2.2) * 0.04 + run * 0.1); ctx.translate(0.42, 0.94);
      ctx.beginPath(); ctx.moveTo(-0.36, -1.02); ctx.bezierCurveTo(-0.7, -1.3, -1.16, -1.02, -1.04, -0.38);
      ctx.bezierCurveTo(-0.96, -0.7, -0.76, -0.82, -0.44, -0.84); ctx.closePath();
      paint(ctx, hair, hd, 0.04);
      ctx.beginPath(); ctx.moveTo(-0.6, -1.06); ctx.quadraticCurveTo(-0.96, -1.0, -1.0, -0.62); ctx.strokeStyle = '#A9D6FF'; L(ctx, 0.035); ctx.stroke();
      oval(ctx, -0.45, -0.95, 0.09, 0.09); paint(ctx, '#E8394A', '#9E1F28', 0.03);
    }
    ctx.restore();
    hairCap(ctx, side, hair, hd, '#A9D6FF');
    ctx.restore();
    // microphone on a red headset: an ear cup and an arm along the cheek
    head();
    const [ex, ey, qx, qy, x1, y1] = side ? [0.2, -0.3, 0.3, 0.2, 0.74, 0.14] : [-0.84, -0.3, -0.84, 0.16, -0.36, 0.12];
    ctx.beginPath(); ctx.moveTo(ex, ey); ctx.quadraticCurveTo(qx, qy, x1, y1);
    ctx.strokeStyle = '#9E1F28'; L(ctx, 0.085); ctx.stroke(); ctx.strokeStyle = '#E8394A'; L(ctx, 0.045); ctx.stroke();
    oval(ctx, ex, ey, 0.12, 0.15); paint(ctx, '#E8394A', '#9E1F28', 0.035);
    oval(ctx, ex, ey, 0.05, 0.07); ctx.fillStyle = '#FFB3BC'; ctx.fill();
    oval(ctx, x1, y1, 0.095, 0.085); paint(ctx, '#3A3F4C', '#1E222B', 0.03);
    oval(ctx, x1 - 0.03, y1 - 0.03, 0.03, 0.025); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fill();
    ctx.restore();
  } else if (id === 'dj') {
    head();
    if (side) {
      ctx.beginPath(); ctx.moveTo(0.22, -0.5); ctx.quadraticCurveTo(0.2, -0.98, 0.5, -1.0);
      ctx.strokeStyle = '#1E222B'; L(ctx, 0.15); ctx.stroke(); ctx.strokeStyle = '#39D0C0'; L(ctx, 0.045); ctx.stroke();
      oval(ctx, 0.24, -0.42, 0.25, 0.27); paint(ctx, '#2B303B', '#12151C', 0.04);
      oval(ctx, 0.24, -0.42, 0.15, 0.17); paint(ctx, '#39D0C0', '#1F8F86', 0.03);
      oval(ctx, 0.24, -0.42, 0.06, 0.07); ctx.fillStyle = '#2B303B'; ctx.fill();
    } else {
      for (const d of [-1, 1]) {
        rr(ctx, d * 0.92 - 0.15, -0.6, 0.3, 0.5, 0.13); paint(ctx, '#2B303B', '#12151C', 0.04);
        rr(ctx, d * 0.92 - 0.07, -0.5, 0.14, 0.3, 0.07); paint(ctx, '#39D0C0', '#1F8F86', 0.025);
      }
    }
    ctx.restore();
  } else if (id === 'liska') {
    // pointed ears with dark tips
    const { col, dark } = HOODS2.liska;
    head();
    const ear = (x, y, a, k, dim) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(k, k);
      poly(ctx, [[-0.22, 0.06], [0, -0.52], [0.22, 0.06]]); paint(ctx, dim ? shade(col, -0.18) : col, dark, 0.045);
      poly(ctx, [[-0.075, -0.32], [0, -0.52], [0.075, -0.32]]); paint(ctx, '#5A3620', null);
      poly(ctx, [[-0.1, 0.02], [0, -0.26], [0.1, 0.02]]); paint(ctx, CREAM, null);
      ctx.restore();
    };
    if (side) { ear(0.05, -0.7, -0.45, 0.9, true); ear(0.42, -0.86, 0.12, 1, false); }
    else { ear(-0.56, -0.8, -0.38, 1, false); ear(0.56, -0.8, 0.38, 1, false); }
    ctx.restore();
  } else if (id === 'panda') {
    if (side && m.ears) {
      // round black ears on top of the white hood (the far one first)
      ctx.save(); ctx.scale(r, r);
      m.ears.forEach(([x, y, rx, ry, rot], i) => {
        oval(ctx, x, y - 0.01, rx * 1.06, ry * 0.98, rot); paint(ctx, i ? '#3A3536' : '#2A2627', '#1F1B1C', 0.04);
        if (i) { oval(ctx, x + 0.02, y + 0.02, rx * 0.5, ry * 0.5, rot); ctx.fillStyle = '#5A5355'; ctx.fill(); }
      });
      ctx.restore();
    }
    if (!side) {
      // a drumstick in each paw; they take turns when he drums
      body();
      const y = 0.42 + (m.up || 0) * 0.5;
      for (const d of [-1, 1]) {
        const beat = P.act > 0 ? Math.max(0, Math.sin(t * 14 + (d > 0 ? Math.PI : 0))) * 0.7 : 0;
        ctx.save(); ctx.translate(d * 0.12, y); ctx.rotate(d * (0.95 + beat));
        stick(ctx, 0, 0.06, 0, -0.62);
        ctx.restore();
      }
      ctx.restore();
    }
  }
}

// ───────────────────────────────────────────────────────────── asleep (curled up)
// The ball keeps the colours of the costume and its hat or hair.
const CURL_FILL = {
  zahradnik: '#F08A2E', dracek: BRICK, rytir: COPPER, veznik: '#9AA1AD', kkouzelnik: NAVY,
  kometa: '#FF8A3C', karamelka: '#8FDCC2', bublina: 'rgba(186,228,255,0.5)', dj: '#8E96A3', liska: '#F27A2A', panda: '#D8343F',
};
export function c2Curl(ctx, id, r, m, t, hasHat, F) {
  PX = 1 / r;
  if (id === 'kacenka') { duckCurl(ctx, r, m, t, hasHat, F); return; }
  const hoodCol = { dracek: BRICK, liska: '#F27A2A', panda: '#FAFAF6' }[id];
  ctx.save();
  trace(ctx, m.outline, r); ctx.clip();
  ctx.scale(r, r); ctx.lineJoin = 'round';
  // the back of the ball wears the garment
  ctx.beginPath(); ctx.moveTo(0.34, -1.2); ctx.bezierCurveTo(0.0, -0.3, -0.1, 0.4, 0.22, 1.3); ctx.lineTo(-1.6, 1.3); ctx.lineTo(-1.6, -1.2); ctx.closePath();
  ctx.fillStyle = CURL_FILL[id]; ctx.fill();
  ctx.save(); ctx.clip();
  if (id === 'dracek') bricks(ctx, -1.2, -0.7, 0.4, 1.1);
  else if (id === 'rytir') { for (let j = 0; j < 9; j++) for (let i = 0; i < 8; i++) { const q = (i * 7 + j * 13 + i * j * 3) % 5; if (q !== 1) { ctx.fillStyle = q === 0 ? TILE : q < 3 ? '#E4A96F' : '#D9905A'; ctx.fillRect(-1.2 + i * 0.22, -0.8 + j * 0.22, 0.21, 0.21); } } }
  else if (id === 'veznik') { ctx.fillStyle = RED; ctx.fillRect(-1.6, 0.3, 2.2, 1.2); for (let x = -1.1; x < 0.4; x += 0.36) ctx.fillRect(x, 0.14, 0.18, 0.18); }
  else if (id === 'kkouzelnik') { ctx.fillStyle = GOLD; star(ctx, -0.4, -0.1, 0.13); ctx.fill(); star(ctx, -0.7, 0.4, 0.09); ctx.fill(); star(ctx, -0.2, 0.55, 0.07); ctx.fill(); }
  else if (id === 'kometa') { ctx.strokeStyle = '#FFFFFF'; L(ctx, 0.1); ctx.beginPath(); ctx.moveTo(0.2, -0.5); ctx.quadraticCurveTo(-0.5, 0.1, -1.1, 0.2); ctx.stroke(); ctx.fillStyle = GOLD; star(ctx, -0.45, 0.45, 0.17); ctx.fill(); star(ctx, -0.8, -0.1, 0.08); ctx.fill(); star(ctx, -0.15, 0.75, 0.07); ctx.fill(); star(ctx, -0.3, -0.5, 0.06); ctx.fill(); }
  else if (id === 'karamelka') { ctx.fillStyle = CREAM; ctx.fillRect(-1.6, 0.62, 2.2, 0.14); ctx.fillStyle = '#3F9A7C'; for (let x = -1.3; x < 0.5; x += 0.13) ctx.fillRect(x, 0.62, 0.05, 0.14); }
  else if (id === 'bublina') { ctx.fillStyle = '#E8394A'; for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) { oval(ctx, -1.0 + i * 0.32 + (j % 2) * 0.16, -0.6 + j * 0.27, 0.07, 0.07); ctx.fill(); } }
  else if (id === 'dj') { rr(ctx, -0.75, 0.0, 0.66, 0.4, 0.06); paint(ctx, '#232833', '#12151C', 0.03); ['#39D0C0', '#7CE36B', '#FFD23F', '#FF9A3C', '#FF5C8A'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(-0.7 + i * 0.12, 0.3, 0.07, 0.06); }); }
  else if (id === 'liska') mirrorTiles(ctx, [[-0.3, -0.3], [-0.62, 0.0], [-0.2, 0.2], [-0.5, 0.5], [-0.85, 0.4], [-0.05, 0.7]], t);
  else if (id === 'zahradnik') { rr(ctx, -0.66, 0.1, 0.34, 0.3, 0.05); paint(ctx, '#F9AE5E', '#B55E12', 0.035); }
  else if (id === 'panda') { for (const y of [0.0, 0.3, 0.6]) cube(ctx, 0.0, y, 0.12, GOLD); }
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(0.34, -1.2); ctx.bezierCurveTo(0.0, -0.3, -0.1, 0.4, 0.22, 1.3);
  ctx.strokeStyle = 'rgba(60,40,30,0.45)'; L(ctx, 0.05); ctx.stroke();
  if (hoodCol) {
    // the hood stays on: only the sleeping face looks out
    ctx.beginPath(); ctx.rect(0, -1.3, 1.6, 2.7); ctx.ellipse(0.62, 0.42, 0.37, 0.47, 0.1, 0, TAU);
    ctx.fillStyle = hoodCol; ctx.fill('evenodd');
    if (id === 'dracek') { ctx.save(); ctx.clip('evenodd'); bricks(ctx, 0, -0.7, 1.2, 1.1); ctx.restore(); }
    if (id === 'liska') mirrorTiles(ctx, [[0.3, -0.25], [0.2, 0.2], [0.24, 0.7], [0.6, -0.2]], t);
    oval(ctx, 0.62, 0.42, 0.37, 0.47, 0.1); ctx.strokeStyle = 'rgba(60,40,30,0.5)'; L(ctx, 0.045); ctx.stroke();
  }
  if (id === 'panda') {
    // black shoulders, and the patch around the sleeping eye
    ctx.beginPath(); ctx.moveTo(0.34, -1.2); ctx.bezierCurveTo(0.0, -0.3, -0.1, 0.4, 0.22, 1.3);
    ctx.strokeStyle = '#3A3536'; L(ctx, 0.3); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'; L(ctx, 0.05); ctx.stroke();
    oval(ctx, 0.585, 0.275, 0.2, 0.15, 0.45); ctx.fillStyle = 'rgba(52,47,48,0.92)'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(0.49, 0.25); ctx.quadraticCurveTo(0.6, 0.36, 0.7, 0.3);
    ctx.strokeStyle = '#F4F1EC'; L(ctx, 0.035); ctx.stroke();
  }
  ctx.restore();
  if (hasHat) return;
  // hat or hair on the sleeping head
  enterHat(ctx, F, m, r);
  curlTop(ctx, id, t);
  ctx.restore();
}
// Curled up in the onesie: the hood round the sleeping face, a wing over the flank.
function duckCurl(ctx, r, m, t, hasHat, F) {
  const face = () => ctx.ellipse(0.62, 0.42, 0.37, 0.47, 0.1, 0, TAU);
  ctx.save(); ctx.scale(r, r); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.translate(-0.72, -0.06); ctx.rotate(Math.sin(t * 1.3) * 0.04); ctx.scale(1.2, 1.2); duckTail(ctx);
  ctx.restore();
  ctx.save();
  trace(ctx, m.outline, r); ctx.clip();
  ctx.scale(r, r); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.rect(-2, -2, 4, 4); face(); ctx.clip('evenodd');
  let g = ctx.createLinearGradient(0, -0.9, 0, 1.0);
  g.addColorStop(0, DUCK_L); g.addColorStop(0.5, DUCK); g.addColorStop(1, DUCK_D);
  ctx.save(); ctx.beginPath(); ctx.rect(-2, -2, 4, 2.76);
  for (let x = 1.2; x > -1.3; x -= 0.32) ctx.quadraticCurveTo(x - 0.16, 0.93, x - 0.32, 0.76);
  ctx.lineTo(-2, 0.76); ctx.closePath(); ctx.clip();
  ctx.fillStyle = g; ctx.fillRect(-2, -2, 4, 4);
  // the hood round the face, its shadow on the back
  ctx.beginPath(); ctx.ellipse(0.56, 0.36, 0.66, 0.74, 0.1, 0, TAU);
  ctx.fillStyle = 'rgba(170,105,0,0.16)'; ctx.save(); ctx.translate(-0.05, 0.04); ctx.fill(); ctx.restore();
  g = ctx.createRadialGradient(0.4, -0.1, 0.05, 0.56, 0.3, 0.8);
  g.addColorStop(0, DUCK_L); g.addColorStop(0.6, DUCK); g.addColorStop(1, DUCK_D);
  ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = DUCK_LINE; L(ctx, 0.035); ctx.stroke();
  ctx.restore();
  ctx.beginPath(); for (let x = 1.2; x > -1.3; x -= 0.32) { ctx.moveTo(x, 0.76); ctx.quadraticCurveTo(x - 0.16, 0.93, x - 0.32, 0.76); }
  ctx.strokeStyle = DUCK_LINE; L(ctx, 0.03); ctx.stroke();
  ctx.restore();
  ctx.save(); trace(ctx, m.outline, r); ctx.strokeStyle = DUCK_LINE; ctx.lineWidth = Math.max(1, 0.04 * r); ctx.stroke(); ctx.restore();
  ctx.save(); ctx.scale(r, r); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // the plush rim round the face
  ctx.beginPath(); ctx.ellipse(0.62, 0.42, 0.4, 0.5, 0.1, 0, TAU); ctx.strokeStyle = DUCK_L; L(ctx, 0.07); ctx.stroke();
  ctx.beginPath(); face(); ctx.strokeStyle = DUCK_LINE; L(ctx, 0.03); ctx.stroke();
  // the wing over the flank
  ctx.save(); ctx.translate(-0.08, 0.12); ctx.rotate(0.25); ctx.scale(0.9, 0.9); duckWing(ctx); ctx.restore();
  // the bill, the peak of the hood, over the sleeping forehead
  ctx.translate(0.74, 0.0); ctx.rotate(0.3);
  rr(ctx, -0.2, -0.1, 0.44, 0.2, 0.095); paint(ctx, BILL, BILL_D, 0.04);
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; rr(ctx, -0.1, -0.065, 0.22, 0.04, 0.02); ctx.fill();
  ctx.restore();
  if (hasHat) return;
  enterHat(ctx, F, m, r);
  curlTop(ctx, 'kacenka', t);
  ctx.restore();
}
function curlTop(ctx, id, t) {
  if (id === 'zahradnik') {
    rr(ctx, -0.28, -0.4, 0.56, 0.4, 0.05); paint(ctx, '#F2D27A', '#B98A2E');
    ctx.fillStyle = '#5FAE6E'; ctx.fillRect(-0.27, -0.17, 0.54, 0.1);
    rr(ctx, -0.5, -0.07, 1.0, 0.13, 0.04); paint(ctx, '#F2D27A', '#B98A2E');
  } else if (id === 'dracek') {
    for (const d of [-1, 1]) { cube(ctx, d * 0.3, -0.26, 0.13, CREAM, d * 0.2); cube(ctx, d * 0.24, -0.1, 0.2, CREAM, d * 0.1); }
  } else if (id === 'rytir') {
    helm(ctx);
  } else if (id === 'veznik') {
    rr(ctx, -0.26, -0.6, 0.52, 0.62, 0.03); paint(ctx, STONE, STONE_D);
    ctx.fillStyle = RED; ctx.fillRect(-0.25, -0.12, 0.5, 0.1);
    for (const x of [-0.33, -0.08, 0.17]) { rr(ctx, x, -0.8, 0.16, 0.2, 0.02); paint(ctx, STONE, STONE_D); }
    rr(ctx, -0.36, -0.04, 0.72, 0.1, 0.03); paint(ctx, STONE, STONE_D);
  } else if (id === 'kkouzelnik') {
    for (const [x, y, w, h] of [[-0.07, -0.76, 0.14, 0.16], [-0.14, -0.62, 0.28, 0.18], [-0.21, -0.46, 0.42, 0.2], [-0.29, -0.28, 0.58, 0.26]]) { rr(ctx, x, y, w, h, 0.03); paint(ctx, NAVY, '#161F47', 0.04); }
    rr(ctx, -0.46, -0.06, 0.92, 0.12, 0.04); paint(ctx, NAVY, '#161F47', 0.04);
    star(ctx, -0.06, -0.36, 0.08); ctx.fillStyle = GOLD; ctx.fill();
  } else if (id === 'kacenka') {
    ctx.scale(0.9, 0.9);
    kacenkaTuft(ctx);
  } else if (id === 'kometa' || id === 'bublina') {
    const col = id === 'kometa' ? '#DDE2EC' : '#4AA3F0', dark = id === 'kometa' ? '#8C96A8' : '#1F62B0';
    ctx.beginPath(); ctx.moveTo(-0.42, 0.06); ctx.bezierCurveTo(-0.5, -0.34, 0.4, -0.4, 0.46, 0.04); ctx.lineTo(0.3, -0.06); ctx.lineTo(0.16, 0.08); ctx.lineTo(0, -0.06); ctx.lineTo(-0.16, 0.08); ctx.lineTo(-0.3, -0.06); ctx.closePath();
    paint(ctx, col, dark, 0.04);
    if (id === 'kometa') { star(ctx, 0.2, -0.16, 0.12); paint(ctx, GOLD, '#C98A0C', 0.03); }
    else { oval(ctx, -0.4, -0.12, 0.09, 0.09); paint(ctx, '#E8394A', '#9E1F28', 0.03); }
  } else if (id === 'karamelka') {
    for (const [x, y, q] of [[-0.3, -0.04, 0.15], [-0.12, -0.18, 0.16], [0.1, -0.2, 0.16], [0.3, -0.06, 0.15], [0, -0.04, 0.14]]) { oval(ctx, x, y, q, q); paint(ctx, '#C98A4B', '#8A5526', 0.035); }
  } else if (id === 'dj') {
    ctx.beginPath(); ctx.moveTo(-0.4, 0.14); ctx.bezierCurveTo(-0.4, -0.3, 0.4, -0.3, 0.4, 0.14);
    ctx.strokeStyle = '#1E222B'; L(ctx, 0.15); ctx.stroke(); ctx.strokeStyle = '#39D0C0'; L(ctx, 0.045); ctx.stroke();
  } else if (id === 'liska') {
    for (const d of [-1, 1]) { poly(ctx, [[d * 0.32 - 0.17, 0.06], [d * 0.36, -0.4], [d * 0.32 + 0.17, 0.06]]); paint(ctx, '#F27A2A', '#B94F12', 0.045); poly(ctx, [[d * 0.36 - 0.06, -0.24], [d * 0.36, -0.4], [d * 0.36 + 0.06, -0.24]]); paint(ctx, '#5A3620', null); }
  } else if (id === 'panda') {
    for (const d of [-1, 1]) { oval(ctx, d * 0.37, 0.0, 0.25, 0.25); paint(ctx, '#3A3536', '#1F1B1C', 0.04); oval(ctx, d * 0.37, 0.03, 0.11, 0.11); ctx.fillStyle = '#5A5355'; ctx.fill(); }
  }
}

// ───────────────────────────────────────────────────────────── perks
// Playful only: nothing here keeps a hamster from being caught. h.cx is the
// perk state of one hamster (also read by the drawings above), g.perkFx the
// little things the perks leave in the room (flowers, notes, light spots).
const NOTE_COLS = ['#F2679B', '#39B8C8', '#FFB02E', '#8C6BD8'];
const SPOT_COLS = ['#FF5C8A', '#FFD23F', '#39D0C0', '#8C6BD8'];
const PETALS = ['#F2679B', '#FFD23F', '#8C6BD8', '#FF8A3C', '#39B8C8'];

function fired(h) { h.cx.fired++; h.g.perkFired = (h.g.perkFired || 0) + 1; }
function drop(g, o) { const a = g.perkFx || (g.perkFx = []); if (a.length < 60) a.push(o); }
// the perks that stop a hamster take turns, so the room never freezes at once
function turn(g, gap = 2.2) { if (g.time < (g.perkNext || 0)) return false; g.perkNext = g.time + gap; return true; }
// stop for a little show (standing up, except on a wet floor where nobody stands up)
function show(h, T) { h._idle(T, h.g.level.slippery ? 'sniff' : 'stand'); }
// the nearest toy of the room: [x, y, structure]
function nearestProp(h) {
  const g = h.g; let best = null, bd = 330 * g.u;
  for (const s of g.structures || []) {
    const x = s.type === 'tube' ? s.px1 : s.type === 'bridge' ? s.px + s.pw / 2 : s.type === 'belt' ? (s.x0 + s.x1) / 2 : s.px;
    const y = s.type === 'tube' ? s.py1 : s.type === 'belt' ? s.y : s.py;
    if (x === undefined || y === undefined) continue;
    const d = Math.hypot(x - h.x, y - h.y);
    if (d < bd) { bd = d; best = [x, y, s]; }
  }
  return best;
}

export function perkUpdate(h, dt) {
  const g = h.g, id = g.costume, u = g.u, r = h.radius;
  const cx = h.cx || (h.cx = { cd: 2.5 + Math.random() * 4.5, fired: 0, mv: 0, act: 0, rip: 0, tilt: 0, sway: 0, dx: 0, dy: 0, face: 1, prev: h.state, plan: null, goal: null, bump: 0, emit: 0 });
  const st = h.state, moving = st === 'wander' || st === 'run';
  cx.mv += ((moving ? 1 : 0) - cx.mv) * Math.min(1, dt * 8);
  cx.face = h.facingRight ? 1 : -1;
  if (cx.act > 0) cx.act = Math.max(0, cx.act - dt);
  if (cx.rip > 0) cx.rip = Math.max(0, cx.rip - dt * 1.2);
  cx.bump -= dt; cx.tilt = 0; cx.sway = 0;
  const was = cx.prev; cx.prev = st;
  if (!h.free) { cx.plan = cx.goal = null; return; }
  cx.cd -= dt;
  const say = (p = 0.5) => { if (Math.random() < p) g.say(h, 'c2_' + id); };

  if (id === 'zahradnik') {
    if (moving && cx.cd <= 0) {
      cx.cd = 2.4 + Math.random() * 2;
      drop(g, { k: 'flower', x: h.x - cx.face * r * 0.9, y: h.y + r * 0.62, age: 0, life: 3.4, s: r * 0.42, col: PETALS[Math.floor(Math.random() * PETALS.length)] });
      fired(h); say(0.25);
    }
  } else if (id === 'dracek') {
    if (cx.cd <= 0) {
      cx.cd = 6 + Math.random() * 4; cx.act = 0.5; h.sqv = -5;
      g.fx.confetti(h.x + cx.face * r * 0.9, h.y - r * 0.1, 12, u * 0.5);
      g.sfx('sneeze'); fired(h); say(0.6);
    }
  } else if (id === 'rytir') {
    let hit = moving && cx.cd <= 0;   // the armour is a bit clumsy: now and then it clanks by itself
    if (hit) { cx.cd = 6 + Math.random() * 4; h.sqv = 4; }
    if (!hit && cx.bump <= 0) for (const o of g.hamsters) {
      if (o !== h && o.free && Math.hypot(o.x - h.x, (o.y - h.y) * 1.5) < r * 2.05) { hit = true; if (o.cx) { o.cx.rip = 1; o.cx.bump = 2.5; } break; }
    }
    if (hit) {
      cx.rip = 1; cx.bump = 2.5;
      if (g.time >= (g.perkChime || 0)) { g.perkChime = g.time + 0.7; g.sfx('chime'); } g.fx.sparkle(h.x, h.y - r * 0.2, 4, u * 0.6, '#F3E3C3');
      fired(h); say(0.3);
    }
  } else if (id === 'veznik') {
    if (st === 'sniff') {
      // shortly before he sets off he makes up his mind, and the flag swings that way
      if (!cx.plan && h.stateTimer < 0.9) {
        h._pick(false);
        cx.plan = { x: h.targetX, y: h.targetY, n: h.nextTarget }; cx.act = 0.9;
        fired(h); say(0.2);
      }
    } else if (cx.plan) {
      if (was === 'sniff' && st === 'wander') { h.targetX = cx.plan.x; h.targetY = cx.plan.y; h.nextTarget = cx.plan.n; }
      cx.plan = null;
    }
    const tx = cx.plan ? cx.plan.x : moving ? h.targetX : h.x, ty = cx.plan ? cx.plan.y : moving ? h.targetY : h.y;
    const d = Math.hypot(tx - h.x, ty - h.y);
    if (d > r * 0.3) { cx.dx = (tx - h.x) / d; cx.dy = (ty - h.y) / d; } else if (!moving) cx.dx = cx.dy = 0;
  } else if (id === 'kkouzelnik') {
    if (cx.cd <= 0 && st === 'wander' && turn(g)) {
      cx.cd = 7 + Math.random() * 4; cx.act = 1.7;
      show(h, 1.7); g.sfx('toy'); fired(h); say(0.5);
    }
  } else if (id === 'kacenka') {
    cx.tilt = Math.sin(h.footPhase * 0.5) * 0.12 * cx.mv;   // waddle
    if (cx.cd <= 0) {
      cx.cd = 5 + Math.random() * 4; cx.act = 0.45; h.sqv = 3;
      g.sfx('quack'); fired(h); say(0.6);
    }
  } else if (id === 'kometa') {
    if (cx.cd <= 0 && turn(g, 2.5)) {
      cx.cd = 8 + Math.random() * 4; cx.act = 1.2;
      for (let i = 0; i < 2; i++) drop(g, { k: 'note', x: h.x + (i ? 1 : -1) * r * 0.5, y: h.y - r * (1.1 + i * 0.3), age: -i * 0.25, life: 1.5, s: r * 0.34, col: NOTE_COLS[(h.id + i) % 4], wob: Math.random() * 6 });
      let n = 0;
      for (const o of g.hamsters) {   // whoever is near stops and looks up
        if (o === h || o.state !== 'wander' || n >= 3 || Math.hypot(o.x - h.x, o.y - h.y) > 190 * u) continue;
        show(o, 0.9); n++;
      }
      g.sfx('note'); fired(h); say(0.5);
    }
  } else if (id === 'karamelka') {
    if (cx.act > 0) cx.sway = Math.sin(h.t * 11) * 0.13;
    if (cx.cd <= 0 && st === 'wander' && turn(g)) {
      cx.cd = 7 + Math.random() * 4; cx.act = 1.5;
      show(h, 1.5); h.sqv = 4;
      g.fx.sparkle(h.x, h.y - r, 6, u * 0.7, '#8FDCC2'); g.sfx('toy'); fired(h); say(0.5);
    }
  } else if (id === 'bublina') {
    if (cx.act > 0 && (cx.emit -= dt) <= 0) { cx.emit = 0.16; g.fx.bubbles(h.x + cx.face * r * 0.8, h.y - r * 0.2, 1, u); }
    if (cx.cd <= 0) {
      cx.cd = 7 + Math.random() * 4; cx.act = 1.6; cx.emit = 0;
      g.sfx('bubble'); fired(h); say(0.7);
    }
  } else if (id === 'dj') {
    if (cx.act > 0) { cx.tilt = Math.sin(h.t * 12) * 0.07; cx.sway = Math.sin(h.t * 12) * 0.06; }
    if (cx.cd <= 0) {
      cx.cd = 6 + Math.random() * 4; cx.act = 2;
      g.sfx('beat'); fired(h); say(0.5);
    }
  } else if (id === 'liska') {
    if (cx.cd <= 0) {
      cx.cd = 6 + Math.random() * 4; cx.act = 2;
      for (let i = 0; i < 4; i++) {
        const a = Math.random() * TAU, sp = (60 + Math.random() * 50) * u;
        drop(g, { k: 'spot', x: h.x, y: h.y + r * 0.6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6, age: 0, life: 2.2, s: r * (0.4 + Math.random() * 0.25), col: SPOT_COLS[i] });
      }
      g.sfx('chime'); fired(h); say(0.5);
    }
  } else if (id === 'panda') {
    if (cx.act > 0 && (cx.emit -= dt) <= 0) {
      cx.emit = 0.22; g.sfx('drum');
      const q = cx.drum;
      if (q) { g.fx.ring(q[0], q[1] - r * 0.3, u * 0.5, 'rgba(216,52,63,0.8)'); if (q[2] && 'wob' in q[2]) q[2].wob = 0.4; }
      else g.fx.dust(h.x, h.y + r * 0.6, 2, u);
    }
    const drum = (prop) => {
      cx.goal = null; cx.cd = 8 + Math.random() * 4; cx.act = 1.4; cx.emit = 0; cx.drum = prop;
      if (prop) h.facingRight = prop[0] >= h.x;
      show(h, 1.4); fired(h); say(0.6);
    };
    if (cx.goal) {
      // on his way to the toy he wants to drum on
      cx.goal.T -= dt;
      if (st !== 'wander') cx.goal = null;
      else if (cx.goal.T <= 0 || Math.hypot(h.x - cx.goal.x, h.y - cx.goal.y) < r * 0.6) { if (turn(g)) drum(cx.goal.p); else cx.goal = null; }
      else { h.targetX = cx.goal.x; h.targetY = cx.goal.y; h.nextTarget = null; h.stateTimer = Math.max(h.stateTimer, 0.5); }
    } else if (cx.cd <= 0 && st === 'wander') {
      const p = nearestProp(h);
      if (p) {
        const q = h._fit(p[0] + (h.x < p[0] ? -1 : 1) * r * 1.5, p[1] + r * 0.5);
        cx.goal = { x: q.x, y: q.y, p, T: 4 }; cx.cd = 1;
      } else if (turn(g)) drum(null);
    }
  }
}

// once a frame: the things the perks left in the room grow old
export function perkTick(g, dt) {
  const a = g.perkFx;
  if (!a || !a.length) return;
  for (const p of a) { p.age += dt; if (p.vx !== undefined && p.age > 0) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt; p.vy *= 1 - dt; } }
  g.perkFx = a.filter(p => p.age < p.life);
}

// a spot of coloured light on the floor: it brightens what is under it
function lightSpot(ctx, x, y, s, col, a) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = a; ctx.fillStyle = col;
  ctx.beginPath(); ctx.ellipse(x, y, s, s * 0.5, 0, 0, TAU); ctx.fill();
  ctx.globalAlpha = a * 0.8; ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.ellipse(x, y, s * 0.5, s * 0.25, 0, 0, TAU); ctx.fill();
  ctx.restore();
}
// on the floor, under the hamsters: cube flowers and the light spots of the disco fox
export function drawPerkFloor(ctx, g, t) {
  if (g.costume === 'liska') {
    for (const h of g.hamsters) {
      if (!h.free && h.state !== 'eat' && h.state !== 'sleep') continue;
      const r = h.radius, hot = h.cx && h.cx.act > 0 ? 1 : 0;
      for (let i = 0; i < 3; i++) {
        const a = t * (1.1 + i * 0.23) + h.id * 2.1 + i * TAU / 3, d = r * (1.35 + 0.35 * Math.sin(t * 0.9 + i) + hot * 0.4);
        lightSpot(ctx, h.x + Math.cos(a) * d, h.y + r * 0.62 + Math.sin(a) * d * 0.42, r * 0.36, SPOT_COLS[(i + h.id) % 4], 0.3 + hot * 0.16);
      }
    }
  }
  for (const p of g.perkFx || []) {
    if (p.age < 0) continue;
    const k = p.age / p.life;
    if (p.k === 'spot') {
      lightSpot(ctx, p.x, p.y, p.s * (1 + k * 0.5), p.col, 0.5 * (1 - k * k));
    } else if (p.k === 'flower') {
      const pop = p.age < 0.25 ? p.age / 0.25 * 1.15 : p.age < 0.35 ? 1.15 - (p.age - 0.25) * 1.5 : 1;
      ctx.save(); ctx.globalAlpha = Math.min(1, (p.life - p.age) / 0.8);
      ctx.translate(p.x, p.y); ctx.scale(p.s * pop, p.s * pop); PX = 1 / p.s;
      ctx.fillStyle = '#4F9A46'; ctx.fillRect(-0.09, -0.9, 0.18, 0.9);
      cube(ctx, -0.3, -0.32, 0.36, '#6CBF5B'); cube(ctx, 0.3, -0.52, 0.36, '#6CBF5B');
      for (const [x, y] of [[-0.42, -1.3], [0.42, -1.3], [0, -1.72], [0, -0.88]]) cube(ctx, x, y, 0.44, p.col);
      cube(ctx, 0, -1.3, 0.44, '#FFE27A');
      ctx.restore();
    }
  }
}
// in the air, above the hamsters: the notes of a song
export function drawPerkAir(ctx, g) {
  for (const p of g.perkFx || []) {
    if (p.k !== 'note' || p.age < 0) continue;
    const k = p.age / p.life, s = p.s;
    ctx.save(); ctx.globalAlpha = Math.max(0, 1 - k * k);
    ctx.translate(p.x + Math.sin(p.age * 5 + p.wob) * s * 0.4, p.y - k * s * 3.2); ctx.rotate(Math.sin(p.age * 4 + p.wob) * 0.2);
    ctx.fillStyle = p.col; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = Math.max(1.5, s * 0.14); ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.ellipse(-s * 0.2, s * 0.3, s * 0.34, s * 0.26, -0.4, 0, TAU);
    ctx.rect(s * 0.02, -s * 0.7, s * 0.14, s * 1.0);
    ctx.moveTo(s * 0.16, -s * 0.7); ctx.quadraticCurveTo(s * 0.7, -s * 0.5, s * 0.56, -s * 0.05); ctx.quadraticCurveTo(s * 0.5, -s * 0.35, s * 0.16, -s * 0.4); ctx.closePath();
    ctx.stroke(); ctx.fill();
    ctx.restore();
  }
}
