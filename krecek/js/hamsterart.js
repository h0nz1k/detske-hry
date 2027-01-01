import { canvasScale, screenAnimation } from './quality.js';
// Dzungarian hamsters: picks the furry sprite for a pose (see fur.js), adds
// the live eyes and everything the hamster wears. Side view (profile: running,
// sniffing…), front view (sitting, standing up, nibbling, held, plush toy).
import { drawIcon } from './icons.js';
import { getSprite, spriteSteps, frameBudget, pumpSprites, blit, devScale, trace, SIDE_POSES, FRONT_POSES } from './fur.js';
import { C2, HOODS2, c2Behind, c2Body, c2Face, c2Front, c2Curl } from './costumes2.js';
export { warmJobs, spriteCount, frameBudget, takeUrgent, pumpSprites } from './fur.js';

// Dzungarian coats: grey-brown back, thin dark dorsal stripe, lighter flank
// band, white belly and cheeks. On blue-grey coats the guard hairs of the
// mantle have a cooler tint than the soft fur at the cheeks and ear roots.
export const VARIANTS = [
  { id:'classic',  name:'Šedohnědý',    fur:'#A28A70', furTop:'#69584B', band:'#D7C6AF', stripe:'#332820', line:'#5E5148', belly:'#F8F4EC', ear:'#E3AFAE', blush:'rgba(244,130,150,0.55)' },
  { id:'sapphire', name:'Safírový',     fur:'#9BA2AB', mantle:'#93A0B8', furTop:'#7B89A3', band:'#D4DBE5', stripe:'#364152', line:'#666E78', belly:'#FAFAF8', ear:'#E2B4B8', blush:'rgba(244,130,160,0.5)' },
  { id:'pearl',    name:'Perleťový',    fur:'#E9E6E1', furTop:'#D2CEC9', band:'#F4F2EE', stripe:'#8D8781', line:'#A39B94', belly:'#FFFFFF', ear:'#EDBFC2', blush:'rgba(246,140,160,0.5)' },
  { id:'mandarin', name:'Mandarinkový', fur:'#E8BB84', furTop:'#CD935A', band:'#F7E1C5', stripe:'#955F32', line:'#A98B66', belly:'#FFF9EF', ear:'#EBB5B0', blush:'rgba(244,125,140,0.5)' },
];

const EYE = '#17100E';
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

// Short locks grow back from the bridge of the nose. Keep their tips over
// the moving eye, with the longer hair and socket baked into the sprite.
let browTips, cheekTips;
function paintBead(ctx, v, flip) {
  if (!browTips) {
    browTips = new Path2D('M.93 -.71 Q.54 -.89 .21 -.58 L.61 -.69 L.39 -.49 Q.78 -.64 1.12 -.35 Z ' +
      'M-.17 -.96 L-.94 -.32 L-.71 -.64 L-1.09 -.29 Q-.83 -.96 -.17 -.96');
    cheekTips = new Path2D('M-1.24 .28 L-.74 .35 L-.93 .47 L-.56 .5 L-.81 .63 L-.33 .65 Q-.93 .97 -1.24 .28 ' +
      'M1.12 .36 Q.73 .42 .45 .64 L.81 .56 L.58 .73 Q1 .66 1.12 .36');
  }
  // One corner is tucked under the brow and the other points at the nose.
  ctx.beginPath(); ctx.moveTo(-1.06, -0.07);
  ctx.bezierCurveTo(-0.74, -0.99, 0.53, -1.21, 1.01, 0.16);
  ctx.bezierCurveTo(0.64, 0.95, -0.78, 1.13, -1.06, -0.07);
  const glass = ctx.createLinearGradient(0, -0.86, 0.1, 0.8);
  glass.addColorStop(0, '#0f0b0c'); glass.addColorStop(0.31, '#26232b');
  glass.addColorStop(0.53, '#100d11'); glass.addColorStop(0.81, '#100b0b'); glass.addColorStop(1, '#49352a');
  ctx.fillStyle = glass; ctx.fill();
  // A soft reflection with a single small point of light.
  const gleam = ctx.createRadialGradient(-0.27 * flip, -0.27, 0, -0.27 * flip, -0.27, 0.46);
  gleam.addColorStop(0, 'rgba(204,222,239,0.28)'); gleam.addColorStop(1, 'rgba(204,222,239,0)');
  ctx.fillStyle = gleam; ctx.fill();
  oval(ctx, -0.29 * flip, -0.29, 0.145, 0.105, -0.49 * flip);
  ctx.fillStyle = 'rgba(255,254,250,0.91)'; ctx.fill();
  ctx.globalAlpha *= 0.64;
  ctx.fillStyle = v.fur; ctx.fill(browTips);
  ctx.globalAlpha *= 0.76;
  ctx.fillStyle = v.band; ctx.fill(cheekTips);
}

const beadArt = new Map();
// (a world that treats the fur pictures it is handed, see worlds5.js, leaves the eyes alone)
export function isEyeArt(img) {
  for (const art of beadArt.values()) if (art === img) return true;
  return false;
}

function bead(ctx, v, x, y, rx, ry, flip, angle) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle); ctx.scale(flip * rx, ry);
  if (ctx.globalAlpha === 1 && ctx.globalCompositeOperation === 'source-over') {
    const key = v.id + flip;
    let art = beadArt.get(key);
    if (!art) {
      art = document.createElement('canvas');
      art.width = art.height = 72;
      const c = art.getContext('2d');
      c.setTransform(24, 0, 0, 24, 36, 36);
      paintBead(c, v, flip);
      art.addEventListener('contextlost', () => beadArt.delete(key));
      beadArt.set(key, art);
    }
    ctx.drawImage(art, -1.5, -1.5, 3, 3);
  } else paintBead(ctx, v, flip);
  ctx.restore();
}

function drawEyes(ctx, m, r, mood, v) {
  // Retain a readable dot and blink on the small playing pieces.
  const scale = 1 + 0.34 * Math.max(0, Math.min(1, (72 - r) / 40));
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [ex, ey, eR, sq] of m.eyes) {
    const x = ex * r, y = ey * r, R = eR * r * scale, flip = m.view === 'side' || ex < 0 ? 1 : -1;
    ctx.strokeStyle = EYE; ctx.lineWidth = Math.max(1, R * 0.32);
    if (mood === 'closed' || mood === 'blink') {
      ctx.beginPath(); ctx.moveTo(x - R, y - R * 0.14);
      ctx.quadraticCurveTo(x, y + R * 0.92, x + R, y - R * 0.14); ctx.stroke();
    } else if (mood === 'happy') {
      ctx.beginPath(); ctx.moveTo(x - R, y + R * 0.32);
      ctx.quadraticCurveTo(x, y - R, x + R, y + R * 0.32); ctx.stroke();
    } else if (mood === 'squint') {
      ctx.beginPath();
      ctx.moveTo(x - flip * R * 0.8, y - R * 0.7); ctx.lineTo(x + flip * R * 0.5, y); ctx.lineTo(x - flip * R * 0.8, y + R * 0.7);
      ctx.stroke();
    } else if (mood === 'dizzy') {
      ctx.lineWidth = Math.max(0.8, R * 0.32);
      ctx.beginPath();
      for (let i = 0; i <= 26; i++) {
        const a = i * 0.48, rad = R * 1.25 * i / 26;
        i ? ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    } else {
      const k = mood === 'wide' ? 1.14 : 1;
      const rx = R * sq * k, ry = R * k;
      // In the levels a whole eye can be just four pixels across. The
      // socket is already in the sprite, so keep only the bead and glint.
      if (R < 5) {
        oval(ctx, x, y, rx * 1.04, ry * 0.96, 0.12 * flip);
        ctx.fillStyle = EYE; ctx.fill();
        oval(ctx, x - rx * 0.33, y - ry * 0.36, rx * 0.26, ry * 0.23, -0.57);
        ctx.fillStyle = '#fffefa'; ctx.fill();
        continue;
      }
      bead(ctx, v, x, y, rx, ry, flip, m.H ? m.H.a : 0.083 * flip);
    }
  }
}

// Coordinates below are in the frame of the resting head / body; these put
// the canvas into that frame for the pose of the sprite (head lifted, turned,
// body standing tall…), so hats and scarves stay where they belong.
function inHead(ctx, m, r) {
  if (m.view === 'side') {
    const h = m.H; ctx.translate((h.px + h.dx) * r, (h.py + h.dy) * r); ctx.rotate(h.a);
    ctx.translate((h.qx - h.px) * r, (h.qy - h.py) * r); ctx.scale(h.kx, h.ky); ctx.translate(-h.qx * r, -h.qy * r);
  }
  else ctx.translate(m.dx * r, m.up * r);
}
function inBody(ctx, m, r) {
  if (m.view === 'side') ctx.translate(0, -m.lift * r); else ctx.translate(0, m.bup * r);
}

// [x, y, rx, ry, rot] of the face opening of a hood; hat [x, y, rot, scale]; bow [x, y, rot]
const SIDE  = { face: [0.643, -0.116, 0.444, 0.488, -0.39], hat: [0.364, -0.817, 0.34, 0.84], bow: [0.101, -0.75, -0.5] };
const FRONT = { face: [0, -0.225, 0.712, 0.551, 0], hat: [0, -0.904, 0, 1.03], bow: [0.50, -0.86, 0.35] };
const CURL  = { face: [0.7, 0.5, 0.3, 0.3, 0], hat: [0.432, -0.342, 0.53, 0.75], bow: [0.2, -0.1, 0] };
const anchors = (m) => (m.view === 'side' ? SIDE : m.view === 'curl' ? CURL : FRONT);

// Everything a hamster wears, around an already chosen sprite
function wear(ctx, v, r, s, o, eyes, t) {
  const m = s.meta, outfit = o.outfit || null;
  const costume = outfit && outfit.costume ? outfit.costume.id : null;
  const dressed = m.view !== 'curl';
  CX = o.cx || null; CT = t;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (costume && dressed) costumeBehind(ctx, costume, r, m, t);
  blit(ctx, s, r);
  if (dressed && SUITS[costume] && m.ears) {   // a hood has pockets for the ears
    ctx.fillStyle = SUITS[costume].col; ctx.strokeStyle = SUITS[costume].dark; ctx.lineWidth = Math.max(1, 0.04*r);
    for (const [x, y, rx, ry, rot] of m.ears) { oval(ctx, x*r, y*r, rx*r*1.12, ry*r*1.12, rot); ctx.fill(); ctx.stroke(); }
  }
  if (dressed && (costume || (outfit && outfit.scarf))) {
    ctx.save();
    trace(ctx, m.outline, r); ctx.clip();
    if (costume) costumeBody(ctx, costume, r, m);
    if (outfit.scarf) scarfBand(ctx, outfit.scarf, r, m);
    ctx.restore();
  }
  if (costume && dressed) costumeFace(ctx, costume, r, m);
  if (!o.toy) drawEyes(ctx, m, r, eyes, v);
  if (!dressed) {
    if (C2[costume]) c2Curl(ctx, costume, r, m, t, !!((outfit && outfit.hat) || o.crown || typeHat(o)), FRAME);
    if (o.crown) drawHat(ctx, { id: 'korunka', color: '#FFC83D' }, r, m, 1.1);
    else if (typeHat(o)) drawHat(ctx, typeHat(o), r, m, 1.1);
    else if (outfit && outfit.hat) drawHat(ctx, outfit.hat, r, m);
    return;
  }
  if (o.disguise) drawDisguise(ctx, r, m);
  if (o.foam) drawFoam(ctx, r, m);
  if (outfit) {
    if (outfit.scarf) scarfKnot(ctx, outfit.scarf, r, m);
    if (outfit.glasses && !o.disguise) drawGlasses(ctx, outfit.glasses, r, m);
  }
  if (costume) costumeFront(ctx, costume, r, m, t, !!((outfit && outfit.hat) || o.crown || typeHat(o)));
  if (o.crown) drawHat(ctx, { id: 'korunka', color: '#FFC83D' }, r, m, 1.15);
  else if (typeHat(o)) drawHat(ctx, typeHat(o), r, m, 1.12);
  else if (outfit && outfit.hat) drawHat(ctx, outfit.hat, r, m);
  if (outfit && outfit.bow) drawBow(ctx, outfit.bow, r, m);
}

// Hats that belong to a personality (the magician, the digger) and win over the shop hat
const WIZARD_HAT = { id: 'carodej', color: '#7A5BD0' }, MINER_HAT = { id: 'helma', color: '#FFC83D' };
function typeHat(o) { return o.wizard ? WIZARD_HAT : o.miner ? MINER_HAT : null; }

const MOUTH = { o: 0.5, grin: 1 };

// ───────────────────────────────────────────────────────────── side view
// True profile: nose at +x, feet on y = 0.68r, r ≈ half the length.
// opts: pose ('idle'|'walk'|'run'|'sniff'|'freeze'|'scratch'|'yawn'|'pant'|'sneeze'),
//       k (0..1 along the pose), footPhase (walks when given), run, outfit,
//       blink, eyes, mouth ('o'|'grin'|'tongue'), cheeks 0..1, crown, disguise, foam, t
export function drawHamster(ctx, v, r, o = {}) {
  let pose = o.pose, k = o.k || 0;
  if (!pose) {
    if (o.footPhase !== null && o.footPhase !== undefined) { pose = o.run ? 'run' : 'walk'; k = o.footPhase / TAU / (o.run ? 1.5 : 1); }
    else pose = 'idle';
  }
  const eyes = o.eyes || (o.blink ? 'blink' : 'open');
  const s = o.sprite || getSprite('side', v, pose, k, { cheeks: o.cheeks || 0, mouth: MOUTH[o.mouth] || 0, tongue: o.mouth === 'tongue', arcs: o.arcs }, devScale(ctx) * r);
  ctx.save();
  if (s) wear(ctx, v, r, s, o, eyes, o.t || 0);
  ctx.restore();
}

// ───────────────────────────────────────────────────────────── front view
// Centred on (0,0); r ≈ half the height, sitting on y = r.
// opts: pose 'sit'|'held'|'sleep'|'stand'|'nibble'|'wash', k (0..1 along the pose),
//       seed, shadow, eyes, mouth, cheeks, outfit, crown, disguise, foam,
//       toy (plush decoy), phase (limb animation), fist
export function drawHamsterFront(ctx, v, r, t = 0, o = {}) {
  const { shadow = !o.pose || o.pose === 'sit', toy = false } = o;
  let pose = o.pose || 'sit', k = o.k || 0;
  const seed = o.seed !== undefined ? o.seed : (pose === 'sit' && !toy);
  const held = pose === 'held', sleep = pose === 'sleep';
  if (toy) pose = 'toy';
  else if (sleep) pose = 'curl';
  else if (held) { pose = o.fist ? 'fist' : 'held'; k = (o.phase !== undefined ? o.phase : t * 14) / TAU; }
  else if (pose === 'sit' && seed) { pose = 'nibble'; k = Math.sin(t * 1.3) > -0.2 ? t * 1.5 : 0; }
  else if (pose === 'nibble' && o.k === undefined) k = t * 1.5;
  else if (pose === 'wash' && o.k === undefined) k = t * 1.8;
  const breathe = toy ? 0 : Math.sin(t * (sleep ? 1.3 : 2.2)) * (sleep ? 0.03 : 0.012);
  let eyes = o.eyes || (pose === 'wash' ? 'closed' : held ? 'wide' : 'open');
  if (eyes === 'open' && !toy && (t % 3.4) < 0.14) eyes = 'blink';
  const mouth = o.mouth || (held ? 'o' : null);
  ctx.save();
  if (shadow) { oval(ctx, 0, 1.0*r, 0.82*r, 0.10*r); ctx.fillStyle = 'rgba(120,80,50,0.18)'; ctx.fill(); }
  if (!held) { ctx.translate(0, r); ctx.scale(1 - breathe, 1 + breathe); ctx.translate(0, -r); }
  const s = o.sprite || getSprite('front', v, pose, k, { cheeks: o.cheeks || 0, mouth: MOUTH[mouth] || 0, tongue: mouth === 'tongue', arcs: o.arcs }, devScale(ctx) * r);
  if (s) wear(ctx, v, r, s, o, eyes, t);
  ctx.restore();
}

// ───────────────────────────────────────────────────────── accessories
// Fixed anchor per slot and view so nothing collides. m: sprite meta.

function drawHat(ctx, item, r, m, k = 1) {
  const c = item.color;
  const dark = shade(c, -0.3);
  const [hx, hy, rot, sc] = anchors(m).hat;
  ctx.save();
  inHead(ctx, m, r);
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
    case 'carodej': { // the magician's pointed hat with stars, its tip flopped over
      ctx.beginPath();
      ctx.moveTo(-0.27*r, -0.02*r);
      ctx.quadraticCurveTo(-0.10*r, -0.52*r, 0.06*r, -0.78*r);
      ctx.quadraticCurveTo(0.24*r, -0.86*r, 0.36*r, -0.66*r);
      ctx.quadraticCurveTo(0.20*r, -0.70*r, 0.17*r, -0.56*r);
      ctx.quadraticCurveTo(0.20*r, -0.26*r, 0.27*r, -0.02*r);
      ctx.closePath(); ctx.fillStyle = c; ctx.fill(); ctx.stroke();
      oval(ctx, 0, 0, 0.41*r, 0.085*r); ctx.fillStyle = shade(c, 0.12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFD75E';
      for (const [sx, sy, sr] of [[-0.06, -0.24, 0.085], [0.10, -0.47, 0.055], [-0.14, -0.10, 0.04]]) {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = i * Math.PI / 5 - Math.PI / 2, q = (i % 2 ? 0.45 : 1) * sr * r;
          i ? ctx.lineTo(sx*r + Math.cos(a) * q, sy*r + Math.sin(a) * q) : ctx.moveTo(sx*r + Math.cos(a) * q, sy*r + Math.sin(a) * q);
        }
        ctx.closePath(); ctx.fill();
      }
      break; }
    case 'helma': // the digger's hard hat with a lamp
      ctx.beginPath(); ctx.ellipse(0, -0.03*r, 0.33*r, 0.34*r, 0, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = '#C98A0C'; ctx.stroke();
      rrect(ctx, -0.045*r, -0.38*r, 0.09*r, 0.34*r, 0.04*r); ctx.fillStyle = shade(c, 0.3); ctx.fill();
      rrect(ctx, -0.42*r, -0.08*r, 0.84*r, 0.10*r, 0.05*r); ctx.fillStyle = c; ctx.fill(); ctx.stroke();
      oval(ctx, 0, -0.17*r, 0.17*r, 0.17*r); ctx.fillStyle = 'rgba(255,246,190,0.45)'; ctx.fill();
      oval(ctx, 0, -0.17*r, 0.10*r, 0.10*r); ctx.fillStyle = '#FFF8D6'; ctx.fill(); ctx.strokeStyle = '#8A7A66'; ctx.stroke();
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

function drawBow(ctx, item, r, m) {
  const c = item.color;
  const [bx, by, rot] = anchors(m).bow;
  ctx.save();
  inHead(ctx, m, r);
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

// Lenses: [x, y, radius] in the head frame. In profile the near lens sits on
// the eye, the far one peeks over the bridge of the nose.
const LENS = { side: [[0.561, -0.278, 0.166], [0.89, -0.267, 0.069]], front: [[-0.369, -0.361, 0.183], [0.369, -0.361, 0.183]] };
const lenses = (m) => LENS[m.view === 'side' ? 'side' : 'front'];

function drawGlasses(ctx, item, r, m) {
  const side = m.view === 'side';
  const [[x1, y1, R1], [x2, y2, R2]] = lenses(m).map(l => l.map(n => n * r));
  ctx.save(); inHead(ctx, m, r);
  const shape = () => {
    ctx.beginPath();
    ctx.arc(x1, y1, R1, 0, TAU);
    if (side) {
      ctx.moveTo(x1 + R1, y1 - 0.03*r); ctx.lineTo(x2 - R2 * 0.6, y2 + 0.02*r);
      ctx.moveTo(x2 + R2 * 0.2, y2 - R2); ctx.arc(x2, y2, R2, -1.3, 1.5);
      ctx.moveTo(x1 - R1, y1); ctx.lineTo(x1 - R1 - 0.22*r, y1 - 0.16*r);
    } else {
      ctx.moveTo(x2 + R2, y2); ctx.arc(x2, y2, R2, 0, TAU);
      ctx.moveTo(x1 + R1, y1); ctx.lineTo(x2 - R2, y2);
      ctx.moveTo(x1 - R1, y1); ctx.lineTo(x1 - R1 - 0.18*r, y1 - 0.10*r);
      ctx.moveTo(x2 + R2, y2); ctx.lineTo(x2 + R2 + 0.18*r, y2 - 0.10*r);
    }
  };
  shape(); ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = (side ? 0.085 : 0.105)*r; ctx.stroke();
  shape(); ctx.strokeStyle = item.color; ctx.lineWidth = (side ? 0.045 : 0.055)*r; ctx.stroke();
  ctx.beginPath(); ctx.arc(x1, y1, R1 * 0.74, Math.PI * 1.05, Math.PI * 1.35);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 0.035*r; ctx.stroke();
  ctx.restore();
}

// Band around the neck — drawn clipped to the body. In profile it runs
// behind the cheek, from the nape down to the chest.
function scarfCurve(ctx, r, m) {
  ctx.beginPath();
  if (m.view === 'side') {
    ctx.moveTo(-0.02*r, -0.90*r);
    ctx.bezierCurveTo(0.16*r, -0.40*r, 0.12*r, 0.25*r, 0.26*r, 0.76*r);
  } else {
    ctx.moveTo(-0.98*r, 0.10*r);
    ctx.quadraticCurveTo(0, 0.46*r, 0.98*r, 0.10*r);
  }
}
function scarfBand(ctx, item, r, m) {
  ctx.save(); inBody(ctx, m, r);
  ctx.lineCap = 'butt';
  scarfCurve(ctx, r, m);
  ctx.strokeStyle = shade(item.color, -0.3); ctx.lineWidth = 0.27*r; ctx.stroke();
  scarfCurve(ctx, r, m);
  ctx.strokeStyle = item.color; ctx.lineWidth = 0.20*r; ctx.stroke();
  scarfCurve(ctx, r, m);
  ctx.setLineDash([0.07*r, 0.13*r]);
  ctx.strokeStyle = item.color2 || '#fff'; ctx.lineWidth = 0.20*r; ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}
function scarfKnot(ctx, item, r, m) {
  const c = item.color, dark = shade(c, -0.3), side = m.view === 'side';
  const kx = (side ? 0.17 : 0.40) * r, ky = (side ? 0.32 : 0.24) * r;
  ctx.save(); inBody(ctx, m, r);
  ctx.fillStyle = c; ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1, 0.035*r);
  for (const [a, len] of side ? [[0.75, 0.34], [0.25, 0.30]] : [[0.5, 0.36], [0.05, 0.30]]) {
    ctx.save(); ctx.translate(kx, ky); ctx.rotate(side ? a : -a + 0.2);
    rrect(ctx, -0.07*r, 0, 0.14*r, len*r, 0.04*r); ctx.fill(); ctx.stroke();
    ctx.fillStyle = item.color2 || '#fff';
    ctx.fillRect(-0.07*r, (len - 0.10)*r, 0.14*r, 0.05*r);
    ctx.fillStyle = c;
    ctx.restore();
  }
  oval(ctx, kx, ky, 0.10*r, 0.09*r); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// Funny glasses with a big nose and a moustache (master of disguise)
function drawDisguise(ctx, r, m) {
  const side = m.view === 'side', L = lenses(m);
  const nx = (side ? 0.925 : 0) * r, ny = (side ? -0.063 : -0.105) * r;
  ctx.save(); inHead(ctx, m, r);
  ctx.strokeStyle = '#3A2E2A'; ctx.lineWidth = 0.06*r; ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (const [x, y, R] of L) { oval(ctx, x*r, y*r, R*r, R*r); ctx.fill(); ctx.stroke(); }
  ctx.beginPath();
  if (side) { ctx.moveTo((L[0][0] + L[0][2])*r, L[0][1]*r); ctx.lineTo((L[1][0] - L[1][2])*r, L[1][1]*r); ctx.moveTo((L[0][0] - L[0][2])*r, L[0][1]*r); ctx.lineTo(0.32*r, -0.30*r); }
  else { ctx.moveTo((L[0][0] + L[0][2])*r, L[0][1]*r); ctx.lineTo((L[1][0] - L[1][2])*r, L[1][1]*r); }
  ctx.stroke();
  oval(ctx, nx, ny, (side ? 0.12 : 0.13)*r, (side ? 0.13 : 0.15)*r); ctx.fillStyle = '#F6A77A'; ctx.fill();
  ctx.strokeStyle = '#C9744A'; ctx.lineWidth = 0.03*r; ctx.stroke();
  // moustache
  ctx.fillStyle = '#3A2E2A';
  for (const d of side ? [-1] : [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(nx + (side ? 0.04*r : 0), ny + 0.13*r);
    ctx.quadraticCurveTo(nx + d*0.20*r, ny + 0.05*r, nx + d*0.36*r, ny + 0.20*r);
    ctx.quadraticCurveTo(nx + d*0.18*r, ny + 0.30*r, nx + (side ? 0.04*r : 0), ny + 0.20*r);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// Foam hat + foam beard (bathroom)
function drawFoam(ctx, r, m) {
  const side = m.view === 'side';
  const [hx, hy] = anchors(m).hat;
  const bx = side ? 0.86 : 0, by = side ? 0.24 : 0.12;
  ctx.save(); inHead(ctx, m, r);
  ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#BFDDEE'; ctx.lineWidth = Math.max(1, 0.035*r);
  const blobs = [[hx - 0.16, hy - 0.02, 0.17], [hx + 0.14, hy - 0.02, 0.16], [hx, hy - 0.17, 0.19],
                 [bx - 0.13, by, 0.13], [bx + 0.11, by + 0.01, 0.12], [bx, by + 0.11, 0.13]];
  for (const [x, y, k] of blobs) { oval(ctx, x*r, y*r, k*r, k*r); ctx.stroke(); }
  for (const [x, y, k] of blobs) { oval(ctx, x*r, y*r, k*r, k*r); ctx.fill(); }
  ctx.restore();
}

// ───────────────────────────────────────────────────────────── costumes

const SUITS = {
  banan:     { col: '#FFDA4D', dark: '#D9A514' },
  dino:      { col: '#7CCB6B', dark: '#4E9A46' },
  astronaut: { col: '#F4F6FA', dark: '#A9B4C4' },
  santa_k:   { col: '#D9434E', dark: '#A62A36' },
  ...HOODS2,   // the hoods of the block and stage costumes (costumes2.js)
};
// what the costumes in costumes2.js need from here; CX: the perk state of the hamster being drawn
const FRAME = { inHead, inBody, anchors };
let CX = null, CT = 0;

function wings(ctx, r, side, big, fill, line) {
  ctx.fillStyle = fill; ctx.strokeStyle = line; ctx.lineWidth = Math.max(1, 0.035*r);
  const k = big ? 1 : 0.72;
  if (side) {
    ctx.save(); ctx.translate(-0.22*r, -0.68*r);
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

function costumeBehind(ctx, id, r, m, t) {
  if (C2[id]) return c2Behind(ctx, id, r, m, t, FRAME, CX);
  const side = m.view === 'side';
  ctx.save();
  inBody(ctx, m, r);
  ctx.lineJoin = 'round';
  if (id === 'vily') wings(ctx, r, side, true, 'rgba(226,190,255,0.8)', 'rgba(170,110,220,0.85)');
  else if (id === 'cmelak') wings(ctx, r, side, false, 'rgba(214,236,255,0.85)', 'rgba(120,170,215,0.9)');
  else if (id === 'super') {
    const w = Math.sin(t * 5) * 0.06;
    ctx.fillStyle = '#E0344B'; ctx.strokeStyle = '#A61E33'; ctx.lineWidth = Math.max(1, 0.045*r);
    ctx.beginPath();
    if (side) {
      ctx.moveTo(0.14*r, -0.62*r);
      ctx.quadraticCurveTo(-0.80*r, -1.00*r, -1.56*r, (-0.46 + w)*r);
      ctx.quadraticCurveTo(-1.34*r, (-0.10 + w)*r, -1.50*r, (0.34 - w)*r);
      ctx.quadraticCurveTo(-0.90*r, 0.10*r, -0.20*r, 0.30*r);
    } else {
      ctx.moveTo(-0.60*r, -0.10*r);
      ctx.lineTo(-1.16*r, (0.88 + w)*r - m.bup*r);
      ctx.quadraticCurveTo(-0.60*r, (1.04 - w)*r - m.bup*r, 0, (0.94 + w)*r - m.bup*r);
      ctx.quadraticCurveTo(0.60*r, (1.04 - w)*r - m.bup*r, 1.16*r, (0.88 + w)*r - m.bup*r);
      ctx.lineTo(0.60*r, -0.10*r);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (id === 'dino') {
    ctx.fillStyle = '#F2A33A'; ctx.strokeStyle = '#C97A1B'; ctx.lineWidth = Math.max(1, 0.04*r);
    const tri = (x, y, a, s) => {
      ctx.save(); ctx.translate(x*r, y*r); ctx.rotate(a);
      ctx.fillStyle = '#F2A33A'; ctx.strokeStyle = '#C97A1B'; ctx.lineWidth = Math.max(1, 0.04*r);
      ctx.beginPath(); ctx.moveTo(-0.13*r*s, 0.05*r); ctx.lineTo(0, -0.24*r*s); ctx.lineTo(0.13*r*s, 0.05*r); ctx.closePath();
      ctx.fill(); ctx.stroke(); ctx.restore();
    };
    if (side) {
      [[0.02, -0.70, 0.1, 1], [-0.36, -0.73, -0.08, 1.1], [-0.70, -0.60, -0.5, 1], [-0.95, -0.30, -1.05, 0.9]].forEach(a => tri(...a));
      ctx.fillStyle = SUITS.dino.col; ctx.strokeStyle = SUITS.dino.dark;   // tail
      ctx.beginPath(); ctx.moveTo(-0.90*r, 0.10*r); ctx.quadraticCurveTo(-1.30*r, 0.30*r, -1.52*r, 0.62*r);
      ctx.quadraticCurveTo(-1.10*r, 0.70*r, -0.70*r, 0.60*r); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore(); ctx.save(); inHead(ctx, m, r);
      tri(0.48, -0.56, 0.5, 0.9);
    } else {
      ctx.restore(); ctx.save(); inHead(ctx, m, r);
      [[-0.26, -0.94, -0.3, 0.9], [0, -1.0, 0, 1.15], [0.26, -0.94, 0.3, 0.9]].forEach(a => tri(...a));
    }
  } else if (id === 'astronaut' && side) {
    rrect(ctx, -0.92*r, -1.02*r, 0.56*r, 0.50*r, 0.12*r);
    ctx.fillStyle = '#DDE3EC'; ctx.fill(); ctx.strokeStyle = '#A9B4C4'; ctx.lineWidth = Math.max(1, 0.045*r); ctx.stroke();
  } else if (id === 'banan') {
    // peel flaps hanging down
    ctx.fillStyle = '#FFE98A'; ctx.strokeStyle = SUITS.banan.dark; ctx.lineWidth = Math.max(1, 0.04*r);
    const flap = (x, y, a) => {
      ctx.save(); ctx.translate(x*r, y*r); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(-0.16*r, 0); ctx.quadraticCurveTo(-0.20*r, 0.40*r, 0.06*r, 0.56*r);
      ctx.quadraticCurveTo(0.20*r, 0.30*r, 0.16*r, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    };
    if (side) { flap(-0.96, -0.10, 0.9); flap(-0.80, -0.50, 1.5); }
    else { flap(-0.84, 0.0, 0.9); flap(0.84, 0.0, -0.9); }
  }
  ctx.restore();
}

// Whole-body suit that leaves the face free (the opening follows the head)
function suitFill(ctx, suit, r, m) {
  const [fx, fy, frx, fry, rot] = anchors(m).face;
  ctx.beginPath();
  ctx.rect(-2.5*r, -3.5*r, 5*r, 7*r);
  ctx.save(); inHead(ctx, m, r);
  ctx.ellipse(fx*r, fy*r, frx*r, fry*r, rot, 0, TAU);
  ctx.restore();
  ctx.fillStyle = suit.col; ctx.fill('evenodd');
  ctx.save(); inHead(ctx, m, r);
  oval(ctx, fx*r, fy*r, frx*r, fry*r, rot);
  ctx.strokeStyle = suit.dark; ctx.lineWidth = Math.max(1, 0.05*r); ctx.stroke();
  if (suit === SUITS.dino) {   // teeth along the top of the hood opening
    ctx.fillStyle = '#FFFFFF';
    ctx.translate(fx*r, fy*r); ctx.rotate(rot);
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (1.18 + i * 0.16);
      ctx.save(); ctx.translate(Math.cos(a) * frx * r, Math.sin(a) * fry * r); ctx.rotate(a - Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(-0.06*r, -0.01*r); ctx.lineTo(0, -0.13*r); ctx.lineTo(0.06*r, -0.01*r); ctx.closePath(); ctx.fill(); ctx.restore();
    }
  }
  ctx.restore();
}

// Inside the body clip
function costumeBody(ctx, id, r, m) {
  if (C2[id]) return c2Body(ctx, id, r, m, CT, FRAME, CX);
  const side = m.view === 'side';
  const suit = SUITS[id];
  if (suit) suitFill(ctx, suit, r, m);
  ctx.save();
  inBody(ctx, m, r);
  if (id === 'banan') {
    ctx.strokeStyle = 'rgba(217,165,20,0.55)'; ctx.lineWidth = 0.04*r;
    for (const k of side ? [-0.78, -0.48, -0.18] : [-0.62, 0.62]) {
      ctx.beginPath(); ctx.moveTo(k*r, -1.0*r); ctx.quadraticCurveTo((k - 0.12)*r, 0, k*r, 1.0*r); ctx.stroke();
    }
  } else if (id === 'dino') {
    ctx.fillStyle = '#DDF2B8';
    if (side) { oval(ctx, -0.30*r, 0.78*r, 0.62*r, 0.34*r); ctx.fill(); }
    else { oval(ctx, 0, 0.74*r - m.bup*r*0.5, 0.46*r*m.nar, 0.38*r - m.bup*r*0.6); ctx.fill(); }
  } else if (id === 'astronaut') {
    const px = side ? -0.42 : 0, py = side ? 0.12 : 0.62;
    rrect(ctx, (px - 0.22)*r, (py - 0.14)*r, 0.44*r, 0.28*r, 0.05*r); ctx.fillStyle = '#DDE3EC'; ctx.fill();
    ctx.strokeStyle = '#A9B4C4'; ctx.lineWidth = 0.03*r; ctx.stroke();
    for (const [dx, col] of [[-0.12, '#EF6B7B'], [0, '#FFC83D'], [0.12, '#6FC3EE']]) {
      oval(ctx, (px + dx)*r, py*r, 0.045*r, 0.045*r); ctx.fillStyle = col; ctx.fill();
    }
  } else if (id === 'santa_k') {
    ctx.fillStyle = '#3A2E2A';
    if (side) {
      ctx.fillRect(-0.50*r, -1.2*r, 0.14*r, 2.4*r);
      rrect(ctx, -0.53*r, -0.06*r, 0.20*r, 0.20*r, 0.03*r); ctx.fillStyle = '#FFC83D'; ctx.fill();
      ctx.fillStyle = '#FFFDF8'; ctx.fillRect(-1.3*r, -1.2*r, 0.42*r, 2.4*r);
    } else {
      ctx.fillRect(-1.1*r, 0.42*r, 2.2*r, 0.13*r);
      rrect(ctx, -0.10*r, 0.385*r, 0.20*r, 0.20*r, 0.03*r); ctx.fillStyle = '#FFC83D'; ctx.fill();
      ctx.fillStyle = '#FFFDF8'; ctx.fillRect(-1.1*r, 0.80*r - m.bup*r, 2.2*r, 0.5*r);
    }
  } else if (id === 'cmelak') {
    const cols = ['#4A3B33', '#FFD75E', '#4A3B33', '#FFD75E', '#4A3B33'];
    ctx.globalAlpha = 0.9;
    cols.forEach((col, i) => {
      ctx.fillStyle = col;
      if (side) ctx.fillRect((-1.10 + i * 0.25) * r, -1.2*r, 0.25 * r + 0.5, 2.4 * r);
      else ctx.fillRect(-r, (0.24 + i * 0.16) * r, 2 * r, 0.16 * r + 0.5);
    });
    ctx.globalAlpha = 1;
  } else if (id === 'super') {
    const px = side ? -0.38 : 0, py = side ? 0.06 : 0.60;
    ctx.fillStyle = '#3F66C9';
    if (side) { ctx.beginPath(); ctx.moveTo(0.10*r, -1.2*r); ctx.quadraticCurveTo(0.30*r, 0, 0.36*r, 1.2*r); ctx.lineTo(-1.4*r, 1.2*r); ctx.lineTo(-1.4*r, -1.2*r); ctx.closePath(); ctx.fill(); }
    else ctx.fillRect(-1.1*r, 0.20*r, 2.2*r, 1.6*r);
    oval(ctx, px*r, py*r, 0.22*r, 0.22*r); ctx.fillStyle = '#FFD75E'; ctx.fill();
    star5(ctx, px*r, py*r, 0.15*r); ctx.fillStyle = '#E0344B'; ctx.fill();
  } else if (id === 'kuchar') {
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#C9BFB6'; ctx.lineWidth = 0.03*r;
    if (side) { rrect(ctx, -0.70*r, 0.0*r, 0.86*r, 0.9*r, 0.10*r); ctx.fill(); ctx.stroke(); }
    else {
      rrect(ctx, -0.46*r, 0.26*r, 0.92*r, 1.2*r, 0.10*r); ctx.fill(); ctx.stroke();
      rrect(ctx, -0.16*r, 0.56*r, 0.32*r, 0.22*r, 0.05*r); ctx.stroke();
    }
  }
  ctx.restore();
}

// Between the fur and the eyes
function costumeFace(ctx, id, r, m) {
  if (C2[id]) return c2Face(ctx, id, r, m, CT, FRAME, CX);
  if (id !== 'super') return;
  ctx.save(); inHead(ctx, m, r);
  ctx.fillStyle = '#2F4FA8';
  if (m.view === 'side') {
    ctx.beginPath();
    ctx.moveTo(0.42*r, -0.39*r); ctx.quadraticCurveTo(0.68*r, -0.52*r, 0.95*r, -0.32*r);
    ctx.lineTo(0.98*r, -0.20*r); ctx.quadraticCurveTo(0.74*r, 0.02*r, 0.44*r, -0.13*r);
    ctx.closePath(); ctx.fill();
  } else {
    const x0 = -0.70*r, x1 = 0.70*r, y = -0.37*r;
    ctx.beginPath();
    ctx.moveTo(x0, y - 0.14*r); ctx.quadraticCurveTo(0, y - 0.30*r, x1, y - 0.14*r);
    ctx.lineTo(x1 - 0.03*r, y + 0.13*r); ctx.quadraticCurveTo(x1 / 2, y + 0.26*r, 0, y + 0.10*r);
    ctx.quadraticCurveTo(x0 / 2, y + 0.26*r, x0 + 0.03*r, y + 0.13*r); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// On top of everything
function costumeFront(ctx, id, r, m, t, hasHat) {
  if (C2[id]) return c2Front(ctx, id, r, m, t, hasHat, FRAME, CX);
  const side = m.view === 'side';
  const [hx, hy, hrot] = anchors(m).hat;
  ctx.save();
  inHead(ctx, m, r);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (id === 'banan' && !hasHat) {
    ctx.translate(hx*r, (hy + 0.02)*r); ctx.rotate(hrot);
    ctx.beginPath(); ctx.moveTo(-0.10*r, 0.02*r); ctx.quadraticCurveTo(-0.06*r, -0.24*r, 0.08*r, -0.34*r);
    ctx.lineTo(0.18*r, -0.28*r); ctx.quadraticCurveTo(0.10*r, -0.16*r, 0.12*r, 0.02*r); ctx.closePath();
    ctx.fillStyle = '#C9B03A'; ctx.fill(); ctx.strokeStyle = '#8A6A1E'; ctx.lineWidth = Math.max(1, 0.04*r); ctx.stroke();
  } else if (id === 'kuchar') {
    // curly moustache under the nose
    const nx = (side ? 0.907 : 0)*r, ny = (side ? 0.024 : 0.016)*r;
    ctx.strokeStyle = '#4A3B33'; ctx.lineWidth = 0.055*r;
    for (const d of side ? [-1] : [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(nx, ny);
      ctx.bezierCurveTo(nx + d*0.14*r, ny + 0.10*r, nx + d*0.30*r, ny + 0.06*r, nx + d*0.30*r, ny - 0.06*r);
      ctx.stroke();
    }
  } else if (id === 'astronaut') {
    const cx = side ? 0.66*r : 0, cy = side ? -0.06*r : -0.28*r, R = side ? 0.66*r : 0.92*r;
    oval(ctx, cx, cy, R, R); ctx.fillStyle = 'rgba(190,225,255,0.20)'; ctx.fill();
    ctx.strokeStyle = '#F4F6FA'; ctx.lineWidth = 0.09*r; ctx.stroke();
    ctx.strokeStyle = '#A9B4C4'; ctx.lineWidth = Math.max(1, 0.025*r);
    oval(ctx, cx, cy, R + 0.045*r, R + 0.045*r); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.80, Math.PI * 1.1, Math.PI * 1.42);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 0.07*r; ctx.stroke();
  } else if (id === 'santa_k') {
    // fluffy beard under the chin
    const bx = side ? 0.765 : 0, by = side ? 0.22 : 0.16, k0 = side ? 0.62 : 1;
    const blobs = [[-0.36, -0.08, 0.17], [-0.18, 0.06, 0.19], [0, 0.12, 0.20], [0.18, 0.06, 0.19], [0.36, -0.08, 0.17]];
    ctx.strokeStyle = '#D8CFC6'; ctx.lineWidth = Math.max(1, 0.04*r); ctx.fillStyle = '#FFFFFF';
    for (const [x, y, k] of blobs) { oval(ctx, (bx + x * k0)*r, (by + y * k0)*r, k*k0*r, k*k0*r); ctx.stroke(); }
    for (const [x, y, k] of blobs) { oval(ctx, (bx + x * k0)*r, (by + y * k0)*r, k*k0*r, k*k0*r); ctx.fill(); }
  } else if (id === 'cmelak' && !hasHat) {
    ctx.strokeStyle = '#4A3B33'; ctx.lineWidth = 0.04*r; ctx.fillStyle = '#FFD75E';
    ctx.translate(hx*r, hy*r); ctx.rotate(hrot);
    for (const d of [-1, 1]) {
      const bx = d * 0.12 * r, tx = d * 0.28 * r, ty = -0.36 * r;
      ctx.beginPath(); ctx.moveTo(bx, 0.04*r); ctx.quadraticCurveTo(bx, ty, tx, ty); ctx.stroke();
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
  if (!hasHat && id === 'kuchar') drawHat(ctx, { id: 'toque', color: '#FFFFFF' }, r, m);
  if (!hasHat && id === 'santa_k') drawHat(ctx, { id: 'santa', color: '#D9434E' }, r, m);
}

// Self-animating mascot on a <canvas>. Returns a stop() function.
// getOpts() may return drawHamsterFront options (outfit…) each frame.
export function mountMascot(canvas, variant = VARIANTS[0], getOpts = null) {
  const ctx = canvas.getContext('2d');
  return screenAnimation(canvas, (now, w, h) => {
    const dpr = canvasScale();
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    const t = now / 1000;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const opts = getOpts ? getOpts() : {};
    const r = Math.min(w / 2.3, h / 2.6) * (opts.outfit ? 0.84 : 1);
    ctx.translate(w / 2, h / 2 + r * (opts.outfit ? 0.24 : 0.1) - Math.abs(Math.sin(t * 1.6)) * r * 0.035);
    frameBudget(0);
    try { drawHamsterFront(ctx, opts.variant || variant, r, t, opts); }
    finally { frameBudget(Infinity); }
    pumpSprites(2);
  }, 30);
}

// Title screen: a big hamster living its little life — sniffing, standing
// up on the hind legs, nibbling a seed, washing, scratching, yawning. Tap it
// and it hops. getInfo() → { variant, outfit }.
const SHOW = [   // [view, pose, seconds, speed (cycles per second for looping poses)]
  ['side', 'rest', 2.2, 1.1], ['side', 'sniff', 2.2, 1.6], ['front', 'stand', 3.0], ['front', 'nibble', 3.2, 1.5],
  ['side', 'rest', 1.6, 1.1], ['front', 'wash', 2.6, 1.7], ['side', 'scratch', 1.5, 3], ['side', 'rest', 1.4, 1.1], ['side', 'yawn', 1.6],
];
const AIR = [   // [x -1..1, y 0..1 in the band, size, seed rotation | 0 = sparkle]
  [-0.66, 0.62, 0.22, -0.5], [0.72, 0.42, 0.20, 0.7], [0.06, 0.30, 0.17, 0.2],
  [-0.96, 0.18, 0.075, 0], [-0.32, 0.22, 0.06, 0], [0.40, 0.72, 0.055, 0], [1.0, 0.80, 0.08, 0], [0.44, 0.08, 0.05, 0], [-0.30, 0.86, 0.045, 0],
];
export function mountTitleScene(canvas, getInfo = null, onTap = null) {
  let hopT = -9, seg = 0, segT0 = null, todo = [], job = null, todoKey = '', until = 0;
  let lastW = 0, lastH = 0, over = 0;
  const sprites = new Map();
  const ctx = canvas.getContext('2d');
  canvas.addEventListener('pointerdown', () => {
    const now = performance.now() / 1000;
    if (now - hopT > 0.55) { hopT = now; if (onTap) onTap(); }
  });
  return screenAnimation(canvas, (now, w, h) => {
    const dpr = canvasScale();
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    const t = now / 1000;
    const info = getInfo ? getInfo() : {};
    const v = info.variant || VARIANTS[0], outfit = info.outfit || null;
    const big = outfit && (outfit.costume || outfit.hat);
    // room for the whiskers at the side and for the hamster standing tall; in portrait the top of
    // the canvas slides under the logo (negative margin), so the sitting hamster fills the part below it
    if (w !== lastW || h !== lastH) { lastW = w; lastH = h; over = Math.max(0, -parseFloat(getComputedStyle(canvas.parentElement).marginTop) || 0); }
    const tall = outfit && outfit.costume && !outfit.hat && C2[outfit.costume.id] === 2 ? 0.82 : 1;   // tower with a flag, juggled cubes
    const r = Math.min(w / (big ? 3.3 : 2.6), (h - over) / (big ? 2.5 : 2.12), h / (big ? 3.05 : 2.6)) * tall;
    const fr = r * 0.85;
    const k = Math.min(1, (t - hopT) / 0.55);            // 0..1 during a jump
    const jump = k < 1 ? Math.sin(Math.PI * k) * r * 0.42 : 0;
    const sq = k < 1 ? Math.sin(Math.PI * 2 * k) * 0.07 : Math.sin(t * 2.4) * 0.02;   // jumping; breathing
    const cx = w / 2 - r * 0.12, gy = h - Math.max(8, r * 0.22);

    // what is it doing right now
    if (segT0 === null) segT0 = t;
    if (k < 1) { seg = 0; segT0 = t; }
    else if (t - segT0 > SHOW[seg][2]) { seg = (seg + 1) % SHOW.length; segT0 = t; }
    const [view, pose, dur, speed] = SHOW[seg], el = t - segT0;
    const pk = speed ? el * speed : Math.min(0.999, el / dur);
    const pop = Math.max(0, 1 - el / 0.18) * 0.05;       // a little squash when the pose changes

    // the frames of the tricks to come are prepared in small steps between the
    // frames; until one is ready, a neighbouring frame or the resting pose stands in
    const R = Math.min(68, dpr * r), key = v.id + '|' + Math.round(R / 8);
    if (key !== todoKey) {
      todoKey = key; todo = []; job = null; sprites.clear();
      until = now + 8000;
      const poses = new Map(SHOW.map(([vw, ps]) => [ps, vw]));
      poses.set('run', 'side');
      const queue = (vw, ps, f, n) => {
        const opts = ps === 'run' ? { mouth: 1 } : {};
        todo.push({ key: ps + f, steps: spriteSteps(vw, v, ps, (f + .5) / n, opts, vw === 'side' ? R : R * .85) });
      };
      queue('side', 'idle', 0, 1);
      queue('front', 'sit', 0, 1);
      for (const [ps, vw] of poses) {
        const n = (vw === 'side' ? SIDE_POSES : FRONT_POSES)[ps].n;
        queue(vw, ps, 0, n);
        queue(vw, ps, Math.floor(n / 2), n);
      }
    }
    const activePose = k < 1 ? 'run' : pose;
    const def = (view === 'side' || k < 1 ? SIDE_POSES : FRONT_POSES)[activePose];
    const f = Math.floor((k < 1 ? t * 3.2 : pk) * def.n) % def.n;
    const sprite = sprites.get(activePose + (f >= def.n / 4 && f < def.n * .75 ? Math.floor(def.n / 2) : 0))
      || sprites.get(activePose + '0') || sprites.get(view === 'side' || k < 1 ? 'idle0' : 'sit0');

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    // soft floor shadow + a few seeds
    const sk = 1 - jump / (r * 1.4);
    oval(ctx, cx, gy, r * 1.0 * sk, r * 0.10 * sk); ctx.fillStyle = 'rgba(150,90,80,0.16)'; ctx.fill();
    ctx.save(); ctx.translate(cx + r * 1.14, gy - r * 0.02); ctx.rotate(0.5); drawIcon(ctx, 'seedpale', 0, 0, r * 0.26); ctx.restore();
    ctx.save(); ctx.translate(cx - r * 1.08, gy + r * 0.03); ctx.rotate(-0.9); drawIcon(ctx, 'seedpale', 0, 0, r * 0.22); ctx.restore();
    // seeds and sparkles drift in the air between the logo and the resting hamster
    // (they make way when it stands up into that room)
    const up = k >= 1 && pose === 'stand' ? Math.max(0, Math.min(1, el / 0.3, (dur - el) / 0.3)) : 0;
    const a0 = over - r * 0.02, a1 = gy - r * 1.68;
    if (a1 - a0 > r * 0.18 && up < 1) {
      ctx.save(); ctx.globalAlpha = 1 - up;
      AIR.forEach(([fx, fy, size, seed], i) => {
        const x = cx + r * 0.12 + fx * r * 1.12 + Math.sin(t * 0.7 + i * 2.1) * r * 0.03;
        const y = a0 + (a1 - a0) * fy + Math.sin(t * 1.3 + i * 1.7) * r * 0.035;
        if (seed) { ctx.save(); ctx.translate(x, y); ctx.rotate(seed + Math.sin(t * 0.9 + i) * 0.25); drawIcon(ctx, 'seedpale', 0, 0, r * size); ctx.restore(); return; }
        const q = r * size * (0.7 + 0.3 * Math.sin(t * 2.3 + i * 1.9));
        ctx.beginPath();
        for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, d = j % 2 ? q * 0.34 : q; ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
        ctx.closePath(); ctx.fillStyle = '#FFC83D'; ctx.fill();
        ctx.lineWidth = Math.max(1, q * 0.16); ctx.lineJoin = 'round'; ctx.strokeStyle = '#fff'; ctx.stroke();
      });
      ctx.restore();
    }
    ctx.translate(cx, gy - jump);
    ctx.scale(1 - sq + pop, 1 + sq - pop);
    if (sprite && k < 1) {
      ctx.translate(0, -r * 0.68);
      drawHamster(ctx, v, r, { outfit, sprite, t, pose: 'run', k: t * 3.2, eyes: 'happy', mouth: 'grin' });
    } else if (sprite && view === 'side') {
      ctx.translate(0, -r * 0.68);
      drawHamster(ctx, v, r, { outfit, sprite, t, pose, k: pk, blink: (t % 3.6) < 0.13,
        eyes: pose === 'scratch' || (pose === 'yawn' && pk > 0.2 && pk < 0.8) ? 'closed' : null });
    } else if (sprite) {
      ctx.translate(r * 0.12, -fr);
      drawHamsterFront(ctx, v, fr, t, { outfit, sprite, pose, k: pk, shadow: false, seed: false });
    }
    if (now >= until) { job = null; todo.length = 0; }
    const end = performance.now() + 4;
    while ((job || todo.length) && performance.now() < end) {
      job ||= todo.shift();
      const result = job.steps.next();
      if (result.done) { sprites.set(job.key, result.value); job = null; }
    }
  }, 30);
}
