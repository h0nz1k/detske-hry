// Dzungarian hamster drawings: side view (running), front view (sitting,
// sleeping, toy), held view (dangling, legs paddling) + everything they wear.
import { drawIcon } from './icons.js';

// Dzungarian coats: grey-brown back, thin dark dorsal stripe, lighter flank
// band, white belly and cheeks
export const VARIANTS = [
  { id:'classic',  name:'Šedohnědý',    fur:'#A7998B', furTop:'#86786B', band:'#D5C9BA', stripe:'#33281F', line:'#6B5C51', belly:'#FFFDF8', ear:'#F2B6C1', blush:'rgba(244,130,150,0.55)' },
  { id:'sapphire', name:'Safírový',     fur:'#A5B2C1', furTop:'#8493A6', band:'#D3DCE5', stripe:'#2F3D52', line:'#677890', belly:'#FCFEFF', ear:'#EDBBCB', blush:'rgba(244,130,160,0.5)' },
  { id:'pearl',    name:'Perleťový',    fur:'#EEE9E3', furTop:'#D9D2CA', band:'#F8F5F0', stripe:'#857B73', line:'#A89D93', belly:'#FFFFFF', ear:'#F6C4CF', blush:'rgba(246,140,160,0.5)' },
  { id:'mandarin', name:'Mandarinkový', fur:'#EBD9BD', furTop:'#DCC39E', band:'#F7EEDD', stripe:'#8E6A47', line:'#AD946F', belly:'#FFFDF8', ear:'#F4B9BD', blush:'rgba(244,125,140,0.5)' },
];

const EYE = '#2A1F1B';
const NOSE = '#F08CA8';
const TAU = Math.PI * 2;

function oval(ctx, cx, cy, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU);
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
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function star5(ctx, cx, cy, R) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5 - Math.PI / 2, rad = i % 2 ? R * 0.46 : R;
    i ? ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad) : ctx.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
  }
  ctx.closePath();
}

// One eye in any mood. R = eye radius.
function drawEye(ctx, x, y, R, mood, flip = 1) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = EYE; ctx.lineWidth = R * 0.42;
  if (mood === 'closed' || mood === 'blink') {          // sleeping: lashes down
    ctx.beginPath(); ctx.arc(x, y - R * 0.25, R * 0.85, 0.12 * Math.PI, 0.88 * Math.PI); ctx.stroke();
  } else if (mood === 'happy') {                        // smiling arcs
    ctx.beginPath(); ctx.arc(x, y + R * 0.45, R * 0.85, 1.12 * Math.PI, 1.88 * Math.PI); ctx.stroke();
  } else if (mood === 'squint') {                       // > <
    ctx.beginPath();
    ctx.moveTo(x - flip * R * 0.7, y - R * 0.7); ctx.lineTo(x + flip * R * 0.5, y); ctx.lineTo(x - flip * R * 0.7, y + R * 0.7);
    ctx.stroke();
  } else if (mood === 'dizzy') {                        // spiral
    ctx.lineWidth = R * 0.3;
    ctx.beginPath();
    for (let i = 0; i <= 26; i++) {
      const a = i * 0.48, rad = R * 1.05 * i / 26;
      i ? ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  } else {
    const k = mood === 'wide' ? 1.14 : 1;
    if (mood === 'wide') { oval(ctx, x, y, R * 1.3, R * 1.36); ctx.fillStyle = '#fff'; ctx.fill(); }
    oval(ctx, x, y, R * k, R * 1.08 * k); ctx.fillStyle = EYE; ctx.fill();
    oval(ctx, x + R * 0.32, y - R * 0.36, R * 0.40, R * 0.40); ctx.fillStyle = '#fff'; ctx.fill();
    oval(ctx, x - R * 0.34, y + R * 0.42, R * 0.20, R * 0.20); ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fill();
  }
}

// ───────────────────────────────────────────────────────────── side view
// Running hamster seen from the side with the big head turned a little
// towards us (so both eyes show). Nose at +x, feet on y = 0.68r,
// r ≈ half the length.

function sideTorso(ctx, r) {
  ctx.moveTo(0.46*r, 0.0*r);
  ctx.bezierCurveTo(0.46*r, -0.42*r, 0.14*r, -0.80*r, -0.32*r, -0.80*r);
  ctx.bezierCurveTo(-0.78*r, -0.80*r, -1.05*r, -0.46*r, -1.05*r, -0.04*r);
  ctx.bezierCurveTo(-1.05*r, 0.40*r, -0.88*r, 0.68*r, -0.56*r, 0.68*r);
  ctx.lineTo(0.30*r, 0.68*r);
  ctx.bezierCurveTo(0.44*r, 0.68*r, 0.46*r, 0.40*r, 0.46*r, 0.0*r);
  ctx.closePath();
}
function sideHead(ctx, r, puff = 0) {
  const c = puff * 0.34;
  ctx.moveTo(0.40*r, -0.74*r);
  ctx.bezierCurveTo(0.74*r, -0.74*r, 0.98*r, -0.50*r, 1.01*r, -0.16*r);
  ctx.bezierCurveTo((1.05 + c)*r, 0.20*r, (0.90 + c)*r, (0.52 + c * 0.6)*r, 0.48*r, (0.53 + c * 0.5)*r);
  ctx.bezierCurveTo((0.06 - c)*r, (0.54 + c * 0.6)*r, (-0.26 - c)*r, 0.34*r, -0.24*r, -0.02*r);
  ctx.bezierCurveTo(-0.22*r, -0.42*r, 0.04*r, -0.74*r, 0.40*r, -0.74*r);
  ctx.closePath();
}

// White underside of the torso: the arches where the belly meets the back
function sideBelly(ctx, r, up) {
  const o = -up * r;
  ctx.beginPath();
  ctx.moveTo(0.6*r, -0.10*r + o);
  ctx.quadraticCurveTo(0.10*r, -0.30*r + o, -0.22*r, 0.22*r + o);
  ctx.quadraticCurveTo(-0.44*r, -0.20*r + o, -0.66*r, 0.26*r + o);
  ctx.quadraticCurveTo(-0.88*r, -0.06*r + o, -1.2*r, 0.30*r + o);
  ctx.lineTo(-1.2*r, r); ctx.lineTo(0.6*r, r);
  ctx.closePath();
}

const SIDE = { face: [0.42, -0.07, 0.57, 0.54], hat: [0.38, -0.73, 0.06, 1], bow: [-0.02, -0.62, -0.4] };
const FRONT = { face: [0, -0.20, 0.70, 0.56], hat: [0, -0.97, 0, 1.12], bow: [0.50, -0.86, 0.35] };

// opts: footPhase, outfit, blink, eyes, mouth ('smile'|'o'|'tongue'|'grin'),
//       cheeks 0..1, crown, disguise, foam, t
export function drawHamster(ctx, v, r, o = {}) {
  const { footPhase = null, outfit = null, cheeks = 0, t = 0 } = o;
  const eyes = o.eyes || (o.blink ? 'blink' : 'open');
  const costume = outfit && outfit.costume ? outfit.costume.id : null;
  const lw = Math.max(1, r * 0.055);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  if (costume) costumeBehind(ctx, costume, r, 'side', t);

  // Outline of everything first; the fills below cover its inner half, so
  // head and body merge into one silhouette
  ctx.strokeStyle = v.line; ctx.lineWidth = lw * 2;
  const sw = footPhase === null ? 0 : Math.sin(footPhase) * 0.13 * r;
  const ears = [[0.74, -0.66, 0.15, 0.17, 0.35], [0.02, -0.60, 0.18, 0.20, -0.45]];
  const feet = [[0.70*r - sw, 0.12], [-0.34*r + sw, 0.16], [0.36*r + sw, 0.13], [-0.56*r - sw, 0.19]];
  for (const [x, y, rx, ry, rot] of ears) { oval(ctx, x*r, y*r, rx*r, ry*r, rot); ctx.stroke(); }
  for (const [x, rx] of feet) { oval(ctx, x, 0.665*r, rx*r, 0.075*r); ctx.stroke(); }
  ctx.beginPath(); sideTorso(ctx, r); ctx.stroke();
  ctx.beginPath(); sideHead(ctx, r, cheeks); ctx.stroke();

  // Far ear, feet
  oval(ctx, ears[0][0]*r, ears[0][1]*r, ears[0][2]*r, ears[0][3]*r, ears[0][4]); ctx.fillStyle = v.furTop; ctx.fill();
  oval(ctx, (ears[0][0] - 0.01)*r, (ears[0][1] + 0.02)*r, 0.085*r, 0.10*r, ears[0][4]); ctx.fillStyle = v.ear; ctx.fill();
  feet.forEach(([x, rx], i) => { oval(ctx, x, 0.665*r, rx*r, 0.075*r); ctx.fillStyle = i < 2 ? shade('#F2B6C1', -0.1) : v.ear; ctx.fill(); });

  // Torso
  const g = ctx.createLinearGradient(0, -0.85*r, 0, 0.1*r);
  g.addColorStop(0, v.furTop); g.addColorStop(1, v.fur);
  ctx.beginPath(); sideTorso(ctx, r); ctx.fillStyle = g; ctx.fill();
  ctx.save();
  ctx.beginPath(); sideTorso(ctx, r); ctx.clip();
  sideBelly(ctx, r, 0.075); ctx.fillStyle = v.band;  ctx.fill();
  sideBelly(ctx, r, 0);     ctx.fillStyle = v.belly; ctx.fill();
  // Thin dark dorsal stripe along the spine down to the rump
  ctx.beginPath();
  ctx.moveTo(0.30*r, -0.56*r);
  ctx.bezierCurveTo(0.08*r, -0.66*r, -0.14*r, -0.675*r, -0.34*r, -0.665*r);
  ctx.bezierCurveTo(-0.68*r, -0.65*r, -0.89*r, -0.40*r, -0.915*r, -0.02*r);
  ctx.strokeStyle = v.stripe; ctx.lineWidth = Math.max(2.2, 0.105*r); ctx.stroke();
  if (costume) costumeBody(ctx, costume, r, 'side');
  ctx.restore();

  // Scarf collar peeking out behind the head
  if (outfit && outfit.scarf) scarfBand(ctx, outfit.scarf, r, 'side');

  // Near ear
  oval(ctx, ears[1][0]*r, ears[1][1]*r, ears[1][2]*r, ears[1][3]*r, ears[1][4]); ctx.fillStyle = v.fur; ctx.fill();
  oval(ctx, (ears[1][0] + 0.01)*r, (ears[1][1] + 0.02)*r, 0.10*r, 0.12*r, ears[1][4]); ctx.fillStyle = v.ear; ctx.fill();

  // Head
  const hg = ctx.createLinearGradient(0, -0.75*r, 0, 0.1*r);
  hg.addColorStop(0, v.furTop); hg.addColorStop(1, v.fur);
  ctx.beginPath(); sideHead(ctx, r, cheeks);
  ctx.strokeStyle = 'rgba(70,50,40,0.22)'; ctx.lineWidth = lw * 0.9; ctx.stroke();   // soft jaw line over the body
  ctx.fillStyle = hg; ctx.fill();
  ctx.save();
  ctx.beginPath(); sideHead(ctx, r, cheeks); ctx.clip();
  const pc = cheeks * 0.32;
  for (const [grow, col] of [[0.05, v.band], [0, v.belly]]) {
    ctx.fillStyle = col;
    oval(ctx, (0.10 - pc)*r, 0.16*r, (0.38 + pc + grow)*r, (0.32 + pc * 0.6 + grow)*r, -0.15); ctx.fill();   // near cheek
    oval(ctx, (0.90 + pc)*r, 0.16*r, (0.26 + pc + grow)*r, (0.30 + pc * 0.6 + grow)*r, 0.15); ctx.fill();    // far cheek
    oval(ctx, 0.58*r, 0.06*r, (0.25 + grow)*r, (0.23 + grow)*r); ctx.fill();                                 // muzzle
    oval(ctx, 0.50*r, 0.42*r, (0.36 + grow)*r, (0.20 + grow)*r); ctx.fill();                                 // chin
  }
  // the stripe runs over the top of the head down the forehead
  ctx.beginPath(); ctx.moveTo(0.27*r, -0.78*r); ctx.lineTo(0.45*r, -0.78*r);
  ctx.quadraticCurveTo(0.50*r, -0.52*r, 0.535*r, -0.30*r); ctx.lineTo(0.495*r, -0.30*r);
  ctx.quadraticCurveTo(0.42*r, -0.52*r, 0.27*r, -0.78*r);
  ctx.closePath(); ctx.fillStyle = v.stripe; ctx.fill();
  if (costume) costumeHood(ctx, costume, r, 'side');
  ctx.restore();

  // Blush
  ctx.fillStyle = v.blush;
  oval(ctx, (0.06 - pc)*r, 0.14*r, 0.14*r, 0.09*r); ctx.fill();
  oval(ctx, (0.93 + pc * 0.6)*r, 0.14*r, 0.08*r, 0.08*r); ctx.fill();

  if (costume) costumeFace(ctx, costume, r, 'side');

  // Whiskers
  ctx.strokeStyle = 'rgba(100,80,70,0.4)'; ctx.lineWidth = Math.max(0.8, 0.018*r);
  for (const k of [-1, 0, 1]) {
    ctx.beginPath(); ctx.moveTo(0.38*r, (0.06 + k*0.03)*r); ctx.lineTo((-0.12 - pc)*r, (0.02 + k*0.11)*r); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0.78*r, (0.06 + k*0.03)*r); ctx.lineTo((1.16 + pc)*r, (0.02 + k*0.10)*r); ctx.stroke();
  }

  // Big glossy eyes (the far one a touch smaller)
  drawEye(ctx, 0.27*r, -0.22*r, 0.15*r, eyes, 1);
  drawEye(ctx, 0.80*r, -0.22*r, 0.125*r, eyes, -1);

  // Pink nose + mouth
  const nx = 0.60*r, ny = -0.03*r;
  oval(ctx, nx, ny, 0.062*r, 0.048*r); ctx.fillStyle = NOSE; ctx.fill();
  const mouth = o.mouth || 'smile';
  if (mouth === 'o' || mouth === 'grin') {
    oval(ctx, nx, ny + 0.13*r, mouth === 'o' ? 0.055*r : 0.085*r, 0.065*r); ctx.fillStyle = '#7A3B46'; ctx.fill();
    if (mouth === 'grin') { oval(ctx, nx, ny + 0.16*r, 0.05*r, 0.03*r); ctx.fillStyle = '#F27B92'; ctx.fill(); }
  } else {
    ctx.beginPath();
    ctx.moveTo(nx - 0.09*r, ny + 0.10*r); ctx.quadraticCurveTo(nx - 0.04*r, ny + 0.14*r, nx, ny + 0.06*r);
    ctx.quadraticCurveTo(nx + 0.04*r, ny + 0.14*r, nx + 0.09*r, ny + 0.10*r);
    ctx.strokeStyle = 'rgba(110,80,70,0.8)'; ctx.lineWidth = Math.max(0.8, 0.026*r); ctx.stroke();
    if (mouth === 'tongue') { oval(ctx, nx, ny + 0.17*r, 0.05*r, 0.07*r); ctx.fillStyle = '#F27B92'; ctx.fill(); }
  }

  if (o.disguise) drawDisguise(ctx, r, 'side');
  if (o.foam) drawFoam(ctx, r, 'side');
  if (outfit) {
    if (outfit.scarf)   scarfKnot(ctx, outfit.scarf, r, 'side');
    if (outfit.glasses && !o.disguise) drawGlasses(ctx, outfit.glasses, r, 'side');
  }
  if (costume) costumeFront(ctx, costume, r, 'side', t, !!(outfit.hat || o.crown));
  if (o.crown) drawHat(ctx, { id: 'korunka', color: '#FFC83D' }, r, 'side', 1.2);
  else if (outfit && outfit.hat) drawHat(ctx, outfit.hat, r, 'side');
  if (outfit && outfit.bow) drawBow(ctx, outfit.bow, r, 'side');
}

// ───────────────────────────────────────────────────────────── front view
// Centred on (0,0); r ≈ half the height, sitting on y = r.

function frontBody(ctx, r, puff = 0) {
  const c = 0.86 + 0.26 * puff;
  ctx.beginPath();
  ctx.moveTo(0, -1.0*r);
  ctx.bezierCurveTo( 0.44*r, -1.0*r,  0.68*r, -0.76*r,  0.74*r, -0.44*r);
  ctx.bezierCurveTo( c*r, -0.34*r,  (c + 0.04)*r, 0.06*r,  0.78*r,  0.16*r);
  ctx.bezierCurveTo( 0.98*r,  0.40*r,  0.98*r,  1.0*r,  0,  1.0*r);
  ctx.bezierCurveTo(-0.98*r,  1.0*r, -0.98*r,  0.40*r, -0.78*r,  0.16*r);
  ctx.bezierCurveTo(-(c + 0.04)*r, 0.06*r, -c*r, -0.34*r, -0.74*r, -0.44*r);
  ctx.bezierCurveTo(-0.68*r, -0.76*r, -0.44*r, -1.0*r,  0, -1.0*r);
  ctx.closePath();
}

// opts: pose 'sit'|'held'|'sleep', seed, shadow, eyes, mouth, cheeks, outfit,
//       crown, disguise, foam, toy (plush decoy), phase (limb animation), fist
export function drawHamsterFront(ctx, v, r, t = 0, o = {}) {
  const { pose = 'sit', shadow = pose === 'sit', outfit = null, cheeks = 0, toy = false } = o;
  const seed = o.seed !== undefined ? o.seed : (pose === 'sit' && !toy);
  const held = pose === 'held';
  const phase = o.phase !== undefined ? o.phase : t * 14;
  const costume = outfit && outfit.costume ? outfit.costume.id : null;
  const lw = Math.max(1.2, r * 0.04);
  const breathe = toy ? 0 : Math.sin(t * (pose === 'sleep' ? 1.3 : 2.2)) * (pose === 'sleep' ? 0.025 : 0.012);
  const nib = Math.sin(t * 13) * (Math.sin(t * 1.3) > -0.2 ? 1 : 0);
  let eyes = o.eyes || (pose === 'sleep' ? 'closed' : held ? 'wide' : 'open');
  if (eyes === 'open' && !toy && (t % 3.4) < 0.14) eyes = 'blink';
  const earWig = toy ? 0 : Math.max(0, Math.sin(t * 0.9 - 1)) ** 8 * Math.sin(t * 30) * 0.12;
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  if (shadow) { oval(ctx, 0, 1.0*r, 0.82*r, 0.10*r); ctx.fillStyle = 'rgba(120,80,50,0.18)'; ctx.fill(); }

  if (held) ctx.scale(0.93, 1.07);
  else { ctx.translate(0, r); ctx.scale(1 - breathe, 1 + breathe); ctx.translate(0, -r); }
  if (pose === 'sleep') ctx.rotate(0.06);

  if (costume) costumeBehind(ctx, costume, r, 'front', t);

  // Feet: sitting → tips peek out; held → dangling and paddling
  ctx.fillStyle = v.ear; ctx.strokeStyle = v.line; ctx.lineWidth = lw;
  for (const d of [-1, 1]) {
    if (held) {
      const k = Math.sin(phase + (d > 0 ? Math.PI : 0));
      ctx.save(); ctx.translate(d * 0.38*r, (0.98 + k * 0.07)*r); ctx.rotate(d * (0.15 + k * 0.25));
      oval(ctx, 0, 0.04*r, 0.13*r, 0.20*r); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else {
      oval(ctx, d*0.44*r, 0.965*r, 0.21*r, 0.08*r, d * -0.12); ctx.fill(); ctx.stroke();
    }
  }
  // Arms flung out while held (one shakes a tiny fist)
  if (held) {
    for (const d of [-1, 1]) {
      const fist = o.fist && d > 0;
      const k = fist ? Math.sin(phase * 1.6) * 0.35 : Math.sin(phase * 0.8 + d) * 0.12;
      ctx.save(); ctx.translate(d * 0.70*r, 0.10*r); ctx.rotate(d * (-0.35 - (fist ? 0.75 : 0)) + d * k);
      oval(ctx, d * 0.20*r, 0, 0.24*r, 0.12*r); ctx.fillStyle = v.fur; ctx.fill(); ctx.strokeStyle = v.line; ctx.stroke();
      oval(ctx, d * 0.40*r, 0, 0.095*r, 0.095*r); ctx.fillStyle = v.ear; ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }

  // Small ears close to the head
  for (const d of [-1, 1]) {
    ctx.save(); ctx.translate(d*0.50*r, -0.84*r); ctx.rotate(d * (0.25 + earWig));
    oval(ctx, 0, 0, 0.17*r, 0.19*r); ctx.fillStyle = v.fur; ctx.fill();
    ctx.strokeStyle = v.line; ctx.lineWidth = lw; ctx.stroke();
    oval(ctx, 0, 0.02*r, 0.095*r, 0.11*r); ctx.fillStyle = v.ear; ctx.fill();
    ctx.restore();
  }

  // Body
  frontBody(ctx, r, cheeks);
  const g = ctx.createLinearGradient(0, -r, 0, 0.2*r);
  g.addColorStop(0, v.furTop); g.addColorStop(1, v.fur);
  ctx.fillStyle = g; ctx.fill();
  ctx.save();
  frontBody(ctx, r, cheeks); ctx.clip();
  // lighter band, then white cheeks + muzzle + belly with scalloped flanks
  const cw = 0.42 + 0.24 * cheeks;
  for (const [grow, col] of [[0.055, v.band], [0, v.belly]]) {
    ctx.fillStyle = col;
    oval(ctx, 0, 0.66*r, (0.56 + grow)*r, (0.58 + grow)*r); ctx.fill();
    for (const d of [-1, 1]) {
      oval(ctx, d*0.52*r, 0.36*r, (0.21 + grow)*r, (0.19 + grow)*r); ctx.fill();
      oval(ctx, d*0.62*r, 0.74*r, (0.22 + grow)*r, (0.22 + grow)*r); ctx.fill();
      oval(ctx, d*(0.46 + 0.1 * cheeks)*r, -0.03*r, (cw + grow)*r, (0.31 + grow)*r, d * 0.15); ctx.fill();
    }
    oval(ctx, 0, -0.08*r, (0.27 + grow)*r, (0.25 + grow)*r); ctx.fill();
  }
  // Dorsal stripe coming over the top of the head down to between the eyes
  ctx.beginPath(); ctx.moveTo(-0.085*r, -1.02*r); ctx.lineTo(0.085*r, -1.02*r);
  ctx.quadraticCurveTo(0.06*r, -0.62*r, 0.016*r, -0.36*r); ctx.lineTo(-0.016*r, -0.36*r);
  ctx.quadraticCurveTo(-0.06*r, -0.62*r, -0.085*r, -1.02*r);
  ctx.closePath(); ctx.fillStyle = v.stripe; ctx.fill();
  if (toy) {   // stitched seam + patch of a plush toy
    ctx.strokeStyle = 'rgba(90,60,50,0.55)'; ctx.lineWidth = lw; ctx.setLineDash([0.06*r, 0.07*r]);
    ctx.beginPath(); ctx.moveTo(0, 0.22*r); ctx.lineTo(0, 1.0*r); ctx.stroke(); ctx.setLineDash([]);
    rrect(ctx, 0.22*r, 0.50*r, 0.30*r, 0.26*r, 0.04*r); ctx.fillStyle = '#F6A9B9'; ctx.fill();
    ctx.setLineDash([0.05*r, 0.05*r]); ctx.stroke(); ctx.setLineDash([]);
  }
  if (costume) costumeBody(ctx, costume, r, 'front');
  if (outfit && outfit.scarf) scarfBand(ctx, outfit.scarf, r, 'front');
  ctx.restore();
  frontBody(ctx, r, cheeks); ctx.strokeStyle = v.line; ctx.lineWidth = lw; ctx.stroke();

  // Blush
  ctx.fillStyle = v.blush;
  for (const d of [-1, 1]) { oval(ctx, d*(0.58 + 0.12 * cheeks)*r, -0.02*r, 0.15*r, 0.095*r); ctx.fill(); }

  if (costume) costumeFace(ctx, costume, r, 'front');

  // Whiskers
  ctx.strokeStyle = 'rgba(100,80,70,0.4)'; ctx.lineWidth = Math.max(1, 0.014*r);
  for (const d of [-1, 1]) for (const k of [-1, 0, 1]) {
    ctx.beginPath(); ctx.moveTo(d*0.26*r, (-0.08 + k*0.03)*r);
    ctx.lineTo(d*(0.80 + 0.2 * cheeks)*r, (-0.13 + k*0.11)*r); ctx.stroke();
  }

  // Eyes
  for (const d of [-1, 1]) {
    const ex = d * 0.34 * r, ey = -0.37 * r;
    if (toy) {   // button eyes
      oval(ctx, ex, ey, 0.13*r, 0.13*r); ctx.fillStyle = '#4A3B33'; ctx.fill();
      ctx.fillStyle = '#C9B8A8';
      oval(ctx, ex - 0.04*r, ey, 0.025*r, 0.025*r); ctx.fill(); oval(ctx, ex + 0.04*r, ey, 0.025*r, 0.025*r); ctx.fill();
    } else drawEye(ctx, ex, ey, 0.14*r, eyes, -d);
  }

  // Nose + mouth
  oval(ctx, 0, -0.17*r, 0.06*r, 0.045*r); ctx.fillStyle = NOSE; ctx.fill();
  const mouth = o.mouth || (held ? 'o' : 'smile');
  if (mouth === 'o' || mouth === 'grin') {
    oval(ctx, 0, -0.045*r, mouth === 'o' ? 0.055*r : 0.085*r, 0.065*r); ctx.fillStyle = '#7A3B46'; ctx.fill();
    if (mouth === 'grin') { oval(ctx, 0, -0.015*r, 0.05*r, 0.03*r); ctx.fillStyle = '#F27B92'; ctx.fill(); }
  } else {
    ctx.beginPath();
    ctx.moveTo(-0.09*r, -0.07*r); ctx.quadraticCurveTo(-0.04*r, -0.03*r, 0, -0.11*r);
    ctx.quadraticCurveTo(0.04*r, -0.03*r, 0.09*r, -0.07*r);
    ctx.strokeStyle = 'rgba(110,80,70,0.8)'; ctx.lineWidth = Math.max(1, 0.024*r); ctx.stroke();
    if (mouth === 'tongue') { oval(ctx, 0, -0.01*r, 0.045*r, 0.06*r); ctx.fillStyle = '#F27B92'; ctx.fill(); }
  }

  // Tiny pink paws on the chest (holding a sunflower seed)
  if (!held) {
    const sy = (0.24 + (seed ? nib * 0.012 : 0)) * r;
    if (seed) {
      ctx.save(); ctx.translate(0, sy); ctx.rotate(0.10 + nib * 0.03);
      drawIcon(ctx, 'seed', 0, 0, 0.58*r);
      ctx.restore();
    }
    ctx.fillStyle = v.ear; ctx.strokeStyle = v.line; ctx.lineWidth = lw * 0.9;
    for (const d of [-1, 1]) { oval(ctx, d*(seed ? 0.21 : 0.16)*r, sy + (seed ? 0.13 : 0.02)*r, 0.11*r, 0.085*r, d*0.55); ctx.fill(); ctx.stroke(); }
  }

  if (o.disguise) drawDisguise(ctx, r, 'front');
  if (o.foam) drawFoam(ctx, r, 'front');
  if (outfit) {
    if (outfit.scarf) scarfKnot(ctx, outfit.scarf, r, 'front');
    if (outfit.glasses && !o.disguise) drawGlasses(ctx, outfit.glasses, r, 'front');
  }
  if (costume) costumeFront(ctx, costume, r, 'front', t, !!((outfit && outfit.hat) || o.crown));
  if (o.crown) drawHat(ctx, { id: 'korunka', color: '#FFC83D' }, r, 'front', 1.15);
  else if (outfit && outfit.hat) drawHat(ctx, outfit.hat, r, 'front');
  if (outfit && outfit.bow) drawBow(ctx, outfit.bow, r, 'front');

  ctx.restore();
}

// ───────────────────────────────────────────────────────── accessories
// Fixed anchor per slot and view so nothing collides.

function drawHat(ctx, item, r, view, k = 1) {
  const c = item.color;
  const dark = shade(c, -0.3);
  const [hx, hy, rot, sc] = (view === 'side' ? SIDE : FRONT).hat;
  ctx.save();
  ctx.translate(hx*r, hy*r);
  ctx.rotate(rot);
  ctx.scale(sc * k, sc * k);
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
    case 'toque': // chef's hat
      ctx.strokeStyle = '#C9BFB6'; ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(-0.24*r, -0.05*r);
      ctx.bezierCurveTo(-0.62*r, -0.30*r, -0.36*r, -0.78*r, -0.08*r, -0.60*r);
      ctx.bezierCurveTo(0.02*r, -0.86*r, 0.40*r, -0.78*r, 0.30*r, -0.52*r);
      ctx.bezierCurveTo(0.60*r, -0.44*r, 0.44*r, -0.12*r, 0.24*r, -0.05*r);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      rrect(ctx, -0.27*r, -0.16*r, 0.54*r, 0.18*r, 0.04*r); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-0.08*r, -0.56*r); ctx.lineTo(-0.05*r, -0.26*r);
      ctx.moveTo(0.22*r, -0.48*r); ctx.lineTo(0.14*r, -0.26*r); ctx.stroke();
      break;
  }
  ctx.restore();
}

function drawBow(ctx, item, r, view) {
  const c = item.color;
  const [bx, by, rot] = (view === 'side' ? SIDE : FRONT).bow;
  ctx.save();
  ctx.translate(bx*r, by*r);
  ctx.rotate(rot);
  ctx.fillStyle = c; ctx.strokeStyle = shade(c, -0.3); ctx.lineWidth = Math.max(1, 0.04*r);
  if (item.id === 'hvezda') {
    star5(ctx, 0, 0, 0.17*r); ctx.fill(); ctx.stroke();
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

// Face geometry shared by glasses & co.: [centre x, eye half-gap, eye y, lens radius]
const EYES = { side: [0.535, 0.265, -0.22, 0.19], front: [0, 0.34, -0.37, 0.205] };

function drawGlasses(ctx, item, r, view) {
  const [cx, gap, ey, R] = EYES[view];
  const x1 = (cx - gap)*r, x2 = (cx + gap)*r, y = ey*r, R1 = R*r, R2 = R*r*(view === 'side' ? 0.86 : 1);
  const shape = () => {
    ctx.beginPath();
    ctx.arc(x1, y, R1, 0, TAU);
    ctx.moveTo(x2 + R2, y); ctx.arc(x2, y, R2, 0, TAU);
    ctx.moveTo(x1 + R1, y); ctx.lineTo(x2 - R2, y);
    ctx.moveTo(x1 - R1, y); ctx.lineTo(x1 - R1 - 0.18*r, y - 0.10*r);
    if (view === 'front') { ctx.moveTo(x2 + R2, y); ctx.lineTo(x2 + R2 + 0.18*r, y - 0.10*r); }
  };
  shape(); ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 0.115*r; ctx.stroke();
  shape(); ctx.strokeStyle = item.color; ctx.lineWidth = 0.058*r; ctx.stroke();
  ctx.beginPath(); ctx.arc(x1, y, R1 * 0.74, Math.PI * 1.05, Math.PI * 1.35);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 0.035*r; ctx.stroke();
}

// Band around the neck — drawn clipped to the body
function scarfCurve(ctx, r, view) {
  ctx.beginPath();
  if (view === 'side') {
    ctx.moveTo(-0.22*r, -0.20*r);
    ctx.bezierCurveTo(-0.30*r, 0.30*r, 0.04*r, 0.55*r, 0.46*r, 0.53*r);
  } else {
    ctx.moveTo(-0.95*r, 0.06*r);
    ctx.quadraticCurveTo(0, 0.42*r, 0.95*r, 0.06*r);
  }
}
function scarfBand(ctx, item, r, view) {
  ctx.lineCap = 'butt';
  scarfCurve(ctx, r, view);
  ctx.strokeStyle = shade(item.color, -0.3); ctx.lineWidth = 0.27*r; ctx.stroke();
  scarfCurve(ctx, r, view);
  ctx.strokeStyle = item.color; ctx.lineWidth = 0.20*r; ctx.stroke();
  scarfCurve(ctx, r, view);
  ctx.setLineDash([0.07*r, 0.13*r]);
  ctx.strokeStyle = item.color2 || '#fff'; ctx.lineWidth = 0.20*r; ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineCap = 'round';
}
function scarfKnot(ctx, item, r, view) {
  const c = item.color, dark = shade(c, -0.3);
  const kx = (view === 'side' ? -0.10 : 0.40) * r, ky = (view === 'side' ? 0.40 : 0.20) * r;
  ctx.fillStyle = c; ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1, 0.035*r);
  for (const [a, len] of [[0.5, 0.36], [0.05, 0.30]]) {
    ctx.save(); ctx.translate(kx, ky); ctx.rotate(view === 'side' ? a : -a + 0.2);
    rrect(ctx, -0.07*r, 0, 0.14*r, len*r, 0.04*r); ctx.fill(); ctx.stroke();
    ctx.fillStyle = item.color2 || '#fff';
    ctx.fillRect(-0.07*r, (len - 0.10)*r, 0.14*r, 0.05*r);
    ctx.fillStyle = c;
    ctx.restore();
  }
  oval(ctx, kx, ky, 0.10*r, 0.09*r); ctx.fill(); ctx.stroke();
}

// Funny glasses with a big nose and a moustache (master of disguise)
function drawDisguise(ctx, r, view) {
  const [cx, gap, ey, R] = EYES[view];
  const nx = cx*r + (view === 'side' ? 0.07*r : 0), ny = (ey + 0.22)*r;
  ctx.strokeStyle = '#3A2E2A'; ctx.lineWidth = 0.065*r; ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (const d of [-1, 1]) { oval(ctx, (cx + d * gap)*r, ey*r, R*r, R*r); ctx.fill(); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo((cx - gap + R)*r, ey*r); ctx.lineTo((cx + gap - R)*r, ey*r); ctx.stroke();
  oval(ctx, nx, ny, 0.13*r, 0.15*r); ctx.fillStyle = '#F6A77A'; ctx.fill();
  ctx.strokeStyle = '#C9744A'; ctx.lineWidth = 0.03*r; ctx.stroke();
  // moustache
  ctx.fillStyle = '#3A2E2A';
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(nx, ny + 0.13*r);
    ctx.quadraticCurveTo(nx + d*0.20*r, ny + 0.05*r, nx + d*0.36*r, ny + 0.20*r);
    ctx.quadraticCurveTo(nx + d*0.18*r, ny + 0.30*r, nx, ny + 0.20*r);
    ctx.closePath(); ctx.fill();
  }
}

// Foam hat + foam beard (bathroom)
function drawFoam(ctx, r, view) {
  const [hx, hy] = (view === 'side' ? SIDE : FRONT).hat;
  const bx = view === 'side' ? 0.60 : 0, by = view === 'side' ? 0.26 : 0.10;
  ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#BFDDEE'; ctx.lineWidth = Math.max(1, 0.035*r);
  const blobs = [[hx - 0.16, hy - 0.02, 0.17], [hx + 0.14, hy - 0.02, 0.16], [hx, hy - 0.17, 0.19],
                 [bx - 0.13, by, 0.13], [bx + 0.11, by + 0.01, 0.12], [bx, by + 0.11, 0.13]];
  for (const [x, y, k] of blobs) { oval(ctx, x*r, y*r, k*r, k*r); ctx.stroke(); }
  for (const [x, y, k] of blobs) { oval(ctx, x*r, y*r, k*r, k*r); ctx.fill(); }
}

// ───────────────────────────────────────────────────────────── costumes

const SUITS = {
  banan:     { col: '#FFDA4D', dark: '#D9A514' },
  dino:      { col: '#7CCB6B', dark: '#4E9A46' },
  astronaut: { col: '#F4F6FA', dark: '#A9B4C4' },
  santa_k:   { col: '#D9434E', dark: '#A62A36' },
};

function wings(ctx, r, view, big, fill, line) {
  ctx.fillStyle = fill; ctx.strokeStyle = line; ctx.lineWidth = Math.max(1, 0.035*r);
  const k = big ? 1 : 0.72;
  if (view === 'side') {
    ctx.save(); ctx.translate(-0.28*r, -0.74*r);
    oval(ctx, -0.22*r*k, -0.36*r*k, 0.50*r*k, 0.26*r*k, 0.95); ctx.fill(); ctx.stroke();
    oval(ctx, 0.20*r*k, -0.38*r*k, 0.50*r*k, 0.24*r*k, -1.05); ctx.fill(); ctx.stroke();
    ctx.restore();
  } else {
    for (const d of [-1, 1]) {
      oval(ctx, d*0.92*r, -0.30*r, 0.46*r*k, 0.27*r*k, d * -0.6); ctx.fill(); ctx.stroke();
      oval(ctx, d*0.92*r, 0.20*r, 0.34*r*k, 0.20*r*k, d * 0.5); ctx.fill(); ctx.stroke();
    }
  }
}

function costumeBehind(ctx, id, r, view, t) {
  const side = view === 'side';
  ctx.save();
  ctx.lineJoin = 'round';
  if (id === 'vily') wings(ctx, r, view, true, 'rgba(226,190,255,0.8)', 'rgba(170,110,220,0.85)');
  else if (id === 'cmelak') wings(ctx, r, view, false, 'rgba(214,236,255,0.85)', 'rgba(120,170,215,0.9)');
  else if (id === 'super') {
    const w = Math.sin(t * 5) * 0.06;
    ctx.fillStyle = '#E0344B'; ctx.strokeStyle = '#A61E33'; ctx.lineWidth = Math.max(1, 0.045*r);
    ctx.beginPath();
    if (side) {
      ctx.moveTo(0.0*r, -0.62*r);
      ctx.quadraticCurveTo(-0.80*r, -1.00*r, -1.56*r, (-0.46 + w)*r);
      ctx.quadraticCurveTo(-1.34*r, (-0.10 + w)*r, -1.50*r, (0.34 - w)*r);
      ctx.quadraticCurveTo(-0.90*r, 0.10*r, -0.20*r, 0.30*r);
    } else {
      ctx.moveTo(-0.60*r, -0.20*r);
      ctx.lineTo(-1.16*r, (0.88 + w)*r);
      ctx.quadraticCurveTo(-0.60*r, (1.04 - w)*r, 0, (0.94 + w)*r);
      ctx.quadraticCurveTo(0.60*r, (1.04 - w)*r, 1.16*r, (0.88 + w)*r);
      ctx.lineTo(0.60*r, -0.20*r);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (id === 'dino') {
    ctx.fillStyle = '#F2A33A'; ctx.strokeStyle = '#C97A1B'; ctx.lineWidth = Math.max(1, 0.04*r);
    const tri = (x, y, a, s) => {
      ctx.save(); ctx.translate(x*r, y*r); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(-0.13*r*s, 0.05*r); ctx.lineTo(0, -0.24*r*s); ctx.lineTo(0.13*r*s, 0.05*r); ctx.closePath();
      ctx.fill(); ctx.stroke(); ctx.restore();
    };
    if (side) {
      [[0.50, -0.73, 0.15, 0.9], [0.26, -0.72, -0.15, 1], [-0.30, -0.80, -0.05, 1.1], [-0.62, -0.72, -0.45, 1], [-0.90, -0.46, -0.95, 0.9]].forEach(a => tri(...a));
      ctx.fillStyle = SUITS.dino.col; ctx.strokeStyle = SUITS.dino.dark;   // tail
      ctx.beginPath(); ctx.moveTo(-0.90*r, 0.10*r); ctx.quadraticCurveTo(-1.30*r, 0.30*r, -1.52*r, 0.62*r);
      ctx.quadraticCurveTo(-1.10*r, 0.70*r, -0.70*r, 0.60*r); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      [[-0.26, -0.94, -0.3, 0.9], [0, -1.0, 0, 1.15], [0.26, -0.94, 0.3, 0.9]].forEach(a => tri(...a));
    }
  } else if (id === 'astronaut' && side) {
    rrect(ctx, -1.20*r, -0.56*r, 0.40*r, 0.86*r, 0.12*r);
    ctx.fillStyle = '#DDE3EC'; ctx.fill(); ctx.strokeStyle = '#A9B4C4'; ctx.lineWidth = Math.max(1, 0.045*r); ctx.stroke();
  } else if (id === 'banan') {
    // peel flaps hanging down
    ctx.fillStyle = '#FFE98A'; ctx.strokeStyle = SUITS.banan.dark; ctx.lineWidth = Math.max(1, 0.04*r);
    const flap = (x, y, a) => {
      ctx.save(); ctx.translate(x*r, y*r); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(-0.16*r, 0); ctx.quadraticCurveTo(-0.20*r, 0.40*r, 0.06*r, 0.56*r);
      ctx.quadraticCurveTo(0.20*r, 0.30*r, 0.16*r, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    };
    if (side) { flap(-1.0, -0.20, 0.9); flap(-0.84, -0.56, 1.5); }
    else { flap(-0.84, 0.0, 0.9); flap(0.84, 0.0, -0.9); }
  }
  ctx.restore();
}

// Whole-body suit; with `open` it leaves the face free
function suitFill(ctx, suit, r, view, open) {
  const [fx, fy, frx, fry] = (view === 'side' ? SIDE : FRONT).face;
  ctx.beginPath();
  ctx.rect(-1.5*r, -1.5*r, 3*r, 3*r);
  if (open) ctx.ellipse(fx*r, fy*r, frx*r, fry*r, 0, 0, TAU);
  ctx.fillStyle = suit.col; ctx.fill('evenodd');
  if (open) {
    oval(ctx, fx*r, fy*r, frx*r, fry*r);
    ctx.strokeStyle = suit.dark; ctx.lineWidth = Math.max(1, 0.05*r); ctx.stroke();
  }
}

// Inside the body clip (front view: whole body, side view: torso only)
function costumeBody(ctx, id, r, view) {
  const side = view === 'side';
  const suit = SUITS[id];
  if (suit) suitFill(ctx, suit, r, view, !side);
  if (!side) costumeHood(ctx, id, r, view, true);
  if (id === 'banan') {
    ctx.strokeStyle = 'rgba(217,165,20,0.55)'; ctx.lineWidth = 0.04*r;
    for (const k of side ? [-0.78, -0.48, -0.18] : [-0.62, 0.62]) {
      ctx.beginPath(); ctx.moveTo(k*r, -1.0*r); ctx.quadraticCurveTo((k - 0.12)*r, 0, k*r, 1.0*r); ctx.stroke();
    }
  } else if (id === 'dino') {
    ctx.fillStyle = '#DDF2B8';
    if (side) { oval(ctx, -0.30*r, 0.78*r, 0.62*r, 0.34*r); ctx.fill(); }
    else { oval(ctx, 0, 0.74*r, 0.46*r, 0.38*r); ctx.fill(); }
  } else if (id === 'astronaut') {
    const px = side ? -0.52 : 0, py = side ? 0.22 : 0.62;
    rrect(ctx, (px - 0.22)*r, (py - 0.14)*r, 0.44*r, 0.28*r, 0.05*r); ctx.fillStyle = '#DDE3EC'; ctx.fill();
    ctx.strokeStyle = '#A9B4C4'; ctx.lineWidth = 0.03*r; ctx.stroke();
    for (const [dx, col] of [[-0.12, '#EF6B7B'], [0, '#FFC83D'], [0.12, '#6FC3EE']]) {
      oval(ctx, (px + dx)*r, py*r, 0.045*r, 0.045*r); ctx.fillStyle = col; ctx.fill();
    }
  } else if (id === 'santa_k') {
    ctx.fillStyle = '#3A2E2A';
    ctx.fillRect(-1.1*r, (side ? 0.20 : 0.42)*r, 2.2*r, 0.13*r);
    const bx = side ? -0.50 : 0, by = side ? 0.265 : 0.485;
    rrect(ctx, (bx - 0.10)*r, (by - 0.10)*r, 0.20*r, 0.20*r, 0.03*r); ctx.fillStyle = '#FFC83D'; ctx.fill();
    ctx.fillStyle = '#FFFDF8'; ctx.fillRect(-1.1*r, 0.54*r, 2.2*r, 0.5*r);
  } else if (id === 'cmelak') {
    const cols = ['#4A3B33', '#FFD75E', '#4A3B33', '#FFD75E', '#4A3B33'];
    ctx.globalAlpha = 0.92;
    cols.forEach((col, i) => {
      ctx.fillStyle = col;
      if (side) ctx.fillRect((-1.06 + i * 0.20) * r, -r, 0.20 * r + 0.5, 2 * r);
      else ctx.fillRect(-r, (0.20 + i * 0.17) * r, 2 * r, 0.17 * r + 0.5);
    });
    ctx.globalAlpha = 1;
  } else if (id === 'super') {
    const px = side ? -0.50 : 0, py = side ? 0.16 : 0.56;
    ctx.fillStyle = '#3F66C9';
    if (side) ctx.fillRect(-1.1*r, -1.0*r, 2.2*r, 2*r); else ctx.fillRect(-1.1*r, 0.14*r, 2.2*r, 0.9*r);
    oval(ctx, px*r, py*r, 0.22*r, 0.22*r); ctx.fillStyle = '#FFD75E'; ctx.fill();
    star5(ctx, px*r, py*r, 0.15*r); ctx.fillStyle = '#E0344B'; ctx.fill();
  } else if (id === 'kuchar') {
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#C9BFB6'; ctx.lineWidth = 0.03*r;
    if (side) { rrect(ctx, -0.74*r, 0.06*r, 0.80*r, 0.8*r, 0.10*r); ctx.fill(); ctx.stroke(); }
    else {
      rrect(ctx, -0.46*r, 0.22*r, 0.92*r, 0.9*r, 0.10*r); ctx.fill(); ctx.stroke();
      rrect(ctx, -0.16*r, 0.52*r, 0.32*r, 0.22*r, 0.05*r); ctx.stroke();
    }
  }
}

// The hood part of a suit around the face (side view: inside the head clip)
function costumeHood(ctx, id, r, view, detailsOnly = false) {
  const suit = SUITS[id];
  if (!suit) return;
  if (!detailsOnly) suitFill(ctx, suit, r, view, true);
  if (id === 'dino') {   // teeth along the top of the hood opening
    const [fx, fy, frx, fry] = (view === 'side' ? SIDE : FRONT).face;
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (1.18 + i * 0.16);
      ctx.save(); ctx.translate((fx + Math.cos(a) * frx) * r, (fy + Math.sin(a) * fry) * r); ctx.rotate(a - Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(-0.06*r, -0.01*r); ctx.lineTo(0, -0.13*r); ctx.lineTo(0.06*r, -0.01*r); ctx.closePath(); ctx.fill(); ctx.restore();
    }
  }
}

// Between the fur and the eyes
function costumeFace(ctx, id, r, view) {
  if (id !== 'super') return;
  const [cx, gap, ey] = EYES[view];
  const x0 = (cx - gap - 0.30)*r, x1 = (cx + gap + (view === 'side' ? 0.20 : 0.30))*r, y = ey*r, c = cx*r + (view === 'side' ? 0.06*r : 0);
  ctx.fillStyle = '#2F4FA8';
  ctx.beginPath();
  ctx.moveTo(x0, y - 0.14*r); ctx.quadraticCurveTo(c, y - 0.30*r, x1, y - 0.14*r);
  ctx.lineTo(x1 - 0.03*r, y + 0.13*r); ctx.quadraticCurveTo((c + x1) / 2, y + 0.26*r, c, y + 0.10*r);
  ctx.quadraticCurveTo((c + x0) / 2, y + 0.26*r, x0 + 0.03*r, y + 0.13*r); ctx.closePath(); ctx.fill();
}

// On top of everything
function costumeFront(ctx, id, r, view, t, hasHat) {
  const side = view === 'side';
  const [hx, hy, hrot] = (side ? SIDE : FRONT).hat;
  const [ecx, , ey] = EYES[view];
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (id === 'banan' && !hasHat) {
    ctx.translate(hx*r, (hy + 0.02)*r); ctx.rotate(hrot);
    ctx.beginPath(); ctx.moveTo(-0.10*r, 0.02*r); ctx.quadraticCurveTo(-0.06*r, -0.24*r, 0.08*r, -0.34*r);
    ctx.lineTo(0.18*r, -0.28*r); ctx.quadraticCurveTo(0.10*r, -0.16*r, 0.12*r, 0.02*r); ctx.closePath();
    ctx.fillStyle = '#C9B03A'; ctx.fill(); ctx.strokeStyle = '#8A6A1E'; ctx.lineWidth = Math.max(1, 0.04*r); ctx.stroke();
  } else if (id === 'kuchar') {
    // curly moustache
    const nx = (ecx + (side ? 0.065 : 0))*r, ny = (ey + 0.27)*r;
    ctx.strokeStyle = '#4A3B33'; ctx.lineWidth = 0.055*r;
    for (const d of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(nx, ny);
      ctx.bezierCurveTo(nx + d*0.14*r, ny + 0.10*r, nx + d*0.30*r, ny + 0.06*r, nx + d*0.30*r, ny - 0.06*r);
      ctx.stroke();
    }
    if (!hasHat) drawHat(ctx, { id: 'toque', color: '#FFFFFF' }, r, view);
  } else if (id === 'astronaut') {
    const cx = side ? 0.40*r : 0, cy = side ? -0.10*r : -0.28*r, R = side ? 0.80*r : 0.92*r;
    oval(ctx, cx, cy, R, R); ctx.fillStyle = 'rgba(190,225,255,0.20)'; ctx.fill();
    ctx.strokeStyle = '#F4F6FA'; ctx.lineWidth = 0.09*r; ctx.stroke();
    ctx.strokeStyle = '#A9B4C4'; ctx.lineWidth = Math.max(1, 0.025*r);
    oval(ctx, cx, cy, R + 0.045*r, R + 0.045*r); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.80, Math.PI * 1.1, Math.PI * 1.42);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 0.07*r; ctx.stroke();
  } else if (id === 'santa_k') {
    // fluffy beard
    const bx = side ? 0.60 : 0, by = side ? 0.24 : 0.10, k0 = side ? 0.78 : 1;
    const blobs = [[-0.36, -0.08, 0.17], [-0.18, 0.06, 0.19], [0, 0.12, 0.20], [0.18, 0.06, 0.19], [0.36, -0.08, 0.17]];
    ctx.strokeStyle = '#D8CFC6'; ctx.lineWidth = Math.max(1, 0.04*r); ctx.fillStyle = '#FFFFFF';
    for (const [x, y, k] of blobs) { oval(ctx, (bx + x * k0)*r, (by + y * k0)*r, k*k0*r, k*k0*r); ctx.stroke(); }
    for (const [x, y, k] of blobs) { oval(ctx, (bx + x * k0)*r, (by + y * k0)*r, k*k0*r, k*k0*r); ctx.fill(); }
    if (!hasHat) drawHat(ctx, { id: 'santa', color: '#D9434E' }, r, view);
  } else if (id === 'cmelak' && !hasHat) {
    ctx.strokeStyle = '#4A3B33'; ctx.lineWidth = 0.04*r; ctx.fillStyle = '#FFD75E';
    for (const d of [-1, 1]) {
      const bx = (hx + d * 0.14) * r, by = hy * r, tx = (hx + d * 0.30) * r, ty = (hy - 0.36) * r;
      ctx.beginPath(); ctx.moveTo(bx, by + 0.04*r); ctx.quadraticCurveTo(bx, ty, tx, ty); ctx.stroke();
      oval(ctx, tx, ty, 0.07*r, 0.07*r); ctx.fill(); ctx.stroke();
    }
  } else if (id === 'vily') {
    ctx.fillStyle = '#FFE98A';
    const pts = side ? [[-0.9, -1.2], [-0.2, -1.45], [-1.15, -0.7]] : [[-1.2, -0.7], [1.2, -0.7], [1.05, 0.5]];
    pts.forEach(([x, y], i) => {
      const k = 0.5 + 0.5 * Math.sin(t * 4 + i * 2);
      star5(ctx, x*r, y*r, (0.06 + 0.07 * k)*r); ctx.fill();
    });
  }
  ctx.restore();
}

// Self-animating mascot on a <canvas>. Returns a stop() function.
// getOpts() may return drawHamsterFront options (outfit…) each frame.
export function mountMascot(canvas, variant = VARIANTS[0], getOpts = null) {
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
    const opts = getOpts ? getOpts() : {};
    const r = Math.min(w / 2.3, h / 2.6) * (opts.outfit ? 0.84 : 1);
    ctx.translate(w / 2, h / 2 + r * (opts.outfit ? 0.24 : 0.1) - Math.abs(Math.sin(t * 1.6)) * r * 0.035);
    drawHamsterFront(ctx, opts.variant || variant, r, t, opts);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}

// Title screen: a big hamster seen from the side (dorsal stripe and all),
// hopping on the spot. Tap it and it jumps. getInfo() → { variant, outfit }.
export function mountTitleScene(canvas, getInfo = null, onTap = null) {
  let raf = 0, hopT = -9;
  const ctx = canvas.getContext('2d');
  canvas.addEventListener('pointerdown', () => {
    const now = performance.now() / 1000;
    if (now - hopT > 0.55) { hopT = now; if (onTap) onTap(); }
  });
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    const t = now / 1000;
    const info = getInfo ? getInfo() : {};
    const big = info.outfit && (info.outfit.costume || info.outfit.hat);
    const r = Math.min(w / (big ? 3.1 : 2.5), h / (big ? 2.6 : 1.95));
    const k = Math.min(1, (t - hopT) / 0.55);            // 0..1 during a jump
    const jump = k < 1 ? Math.sin(Math.PI * k) * r * 0.42 : 0;
    const idle = k < 1 ? 0 : Math.abs(Math.sin(t * 2.4)) * r * 0.035;
    const sq = k < 1 ? Math.sin(Math.PI * 2 * k) * 0.07 : Math.sin(t * 4.8) * 0.012;
    const cx = w / 2 - r * 0.05, gy = h / 2 + r * (big ? 0.88 : 0.74);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    // soft floor shadow + a few seeds
    const sk = 1 - jump / (r * 1.4);
    oval(ctx, cx, gy, r * 1.0 * sk, r * 0.10 * sk); ctx.fillStyle = 'rgba(150,90,80,0.16)'; ctx.fill();
    ctx.save(); ctx.translate(cx + r * 1.12, gy - r * 0.02); ctx.rotate(0.5); drawIcon(ctx, 'seed', 0, 0, r * 0.26); ctx.restore();
    ctx.save(); ctx.translate(cx - r * 1.14, gy + r * 0.03); ctx.rotate(-0.9); drawIcon(ctx, 'seed', 0, 0, r * 0.22); ctx.restore();
    ctx.translate(cx, gy - jump - idle);
    ctx.scale(1 - sq, 1 + sq);
    ctx.translate(0, -r * 0.68);
    drawHamster(ctx, info.variant || VARIANTS[0], r, {
      outfit: info.outfit || null, t,
      footPhase: k < 1 ? t * 22 : null,
      eyes: k < 1 ? 'happy' : null, mouth: k < 1 ? 'grin' : 'smile',
      blink: (t % 3.6) < 0.13,
    });
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
