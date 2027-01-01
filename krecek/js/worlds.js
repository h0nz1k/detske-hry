// Things that live in the newer worlds: the attic at night (darkness, the
// flashlight, moonlight on the floor, the owl Hu-Hu) and the workshop (the
// remote-control car, the conveyor belt)
import { FONT, roundRect } from './render.js';
import { softStamp } from './material.js';

const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ───── Darkness with holes of light ─────
// Painted every frame into a small canvas of its own (half resolution: it is
// all soft gradients) and laid over the room. holes: [{ x, y, rx, ry, k }],
// k = how much of the dark the light takes away (0..1); flat = the share of the radius that stays evenly lit
// (otherwise the light fades from the middle).
let darkCv = null;
export function drawDarkness(ctx, W, H, top, a, holes) {
  if (a <= 0.01) return;
  const q = 0.5, cw = Math.ceil(W * q), ch = Math.ceil(H * q);
  if (!darkCv) darkCv = document.createElement('canvas');
  if (darkCv.width !== cw || darkCv.height !== ch) { darkCv.width = cw; darkCv.height = ch; }
  const c = darkCv.getContext('2d');
  c.setTransform(q, 0, 0, q, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, W, H);
  c.fillStyle = `rgba(15,13,42,${a.toFixed(3)})`; c.fillRect(0, top, W, H - top);
  c.globalCompositeOperation = 'destination-out';
  for (const h of holes) {
    c.globalAlpha = h.k;
    softStamp(c, lightMask(h.flat || 0), h.x - h.rx, h.y - h.ry, h.rx * 2, h.ry * 2);
  }
  c.globalAlpha = 1;
  const m = ctx.getTransform();
  if (m.b || m.c || ctx.globalAlpha !== 1 || ctx.globalCompositeOperation !== 'source-over') { ctx.drawImage(darkCv, 0, 0, W, H); return; }
  // The upscaled layer is one even colour away from the holes and the edges. There it is laid
  // as a plain fill on whole device pixels; only the tiles near a light are filtered from the layer.
  const T = 48, cols = Math.ceil(ctx.canvas.width / T), rows = Math.ceil(ctx.canvas.height / T);
  const pad = 3 / q, x0 = Math.min(m.e, m.e + m.a * W), x1 = Math.max(m.e, m.e + m.a * W);
  const y0 = Math.min(m.f + m.d * top, m.f + m.d * H), y1 = Math.max(m.f + m.d * top, m.f + m.d * H);
  const boxes = [];
  for (const h of holes) {
    const ax = m.e + m.a * (h.x - h.rx - pad), bx = m.e + m.a * (h.x + h.rx + pad);
    const ay = m.f + m.d * (h.y - h.ry - pad), by = m.f + m.d * (h.y + h.ry + pad);
    boxes.push(Math.min(ax, bx), Math.max(ax, bx), Math.min(ay, by), Math.max(ay, by));
  }
  const edge = pad * Math.abs(m.a), rects = [[], [], []], open = [];
  for (let r = 0; r <= rows; r++) {
    const ty = r * T, tb = ty + T, runs = [];
    if (r < rows && tb > y0 - edge && ty < y1 + edge) {
      let run = -1, kind = 0;
      for (let col = 0; col <= cols; col++) {
        let k = 0;
        if (col < cols) {
          const tx = col * T, tr = tx + T;
          if (tr > x0 - edge && tx < x1 + edge) {
            k = tx < x0 + edge || tr > x1 - edge || ty < y0 + edge || tb > y1 - edge ? 2 : 1;
            for (let i = 0; k === 1 && i < boxes.length; i += 4) {
              if (tx < boxes[i + 1] && tr > boxes[i] && ty < boxes[i + 3] && tb > boxes[i + 2]) k = 2;
            }
          }
        }
        if (k !== kind) {
          if (kind) runs.push(kind, run, col);
          run = col; kind = k;
        }
      }
    }
    // a run that continues the same columns of the row above grows downwards
    for (let i = open.length - 1; i >= 0; i--) {
      const o = open[i];
      let j = 0;
      while (j < runs.length && !(runs[j] === o[0] && runs[j + 1] === o[1] && runs[j + 2] === o[2])) j += 3;
      if (j < runs.length) { o[4] = r + 1; runs.splice(j, 3); continue; }
      rects[o[0]].push(o);
      open.splice(i, 1);
    }
    for (let j = 0; j < runs.length; j += 3) open.push([runs[j], runs[j + 1], runs[j + 2], r, r + 1]);
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = `rgba(15,13,42,${a.toFixed(3)})`;
  for (const [, c0, c1, r0, r1] of rects[1]) ctx.fillRect(c0 * T, r0 * T, (c1 - c0) * T, (r1 - r0) * T);
  for (const [, c0, c1, r0, r1] of rects[2]) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(c0 * T, r0 * T, (c1 - c0) * T, (r1 - r0) * T);
    ctx.clip();
    ctx.setTransform(m);
    ctx.drawImage(darkCv, 0, 0, W, H);
    ctx.restore();
  }
  ctx.restore();
}

const lights = new Map();
function radialLight(key, inner, stops) {
  let art = lights.get(key);
  if (art) return art;
  const n = 128;
  art = document.createElement('canvas');
  art.width = art.height = n * 2;
  const c = art.getContext('2d'), g = c.createRadialGradient(n, n, n * inner, n, n, n);
  for (const [pos, color] of stops) g.addColorStop(pos, color);
  c.fillStyle = g;
  c.fillRect(0, 0, art.width, art.height);
  art.addEventListener('contextlost', () => lights.delete(key));
  lights.set(key, art);
  return art;
}

function lightMask(flat) {
  return lights.get(flat) || radialLight(flat, .2, [
    [0, '#000'], [flat || .6, flat ? '#000' : 'rgba(0,0,0,.82)'], [1, 'rgba(0,0,0,0)'],
  ]);
}

// The warm cone of the flashlight (over the darkness, barely there)
export function drawFlashlight(ctx, x, y, R) {
  const art = lights.get('flash') || radialLight('flash', .1, [
    [0, 'rgba(255,238,170,.16)'], [.7, 'rgba(255,230,150,.07)'], [1, 'rgba(255,230,150,0)'],
  ]);
  softStamp(ctx, art, x - R, y - R, R * 2, R * 2);
}

export function drawWarmGlow(ctx, x, y, rx, ry, a) {
  if (a <= .01) return;
  const art = lights.get('warm') || radialLight('warm', .2, [
    [0, 'rgba(255,214,140,.10)'], [.7, 'rgba(255,196,110,.13)'], [1, 'rgba(255,190,100,0)'],
  ]);
  ctx.save();
  ctx.globalAlpha *= a;
  softStamp(ctx, art, x - rx, y - ry, rx * 2, ry * 2);
  ctx.restore();
}

// ───── Moonlight on the floor ─────
// m: { x, y, rx, ry }; warn 0..1 = the owl is getting curious; carrying: a hamster is in the hand
export function drawMoonPatch(ctx, m, u, t, warn, carrying) {
  ctx.save();
  ctx.translate(m.x, m.y); ctx.scale(1, m.ry / m.rx);
  const R = m.rx;
  const g = ctx.createRadialGradient(0, 0, R * 0.1, 0, 0, R);
  g.addColorStop(0, 'rgba(232,240,255,0.66)'); g.addColorStop(0.75, 'rgba(210,225,255,0.50)'); g.addColorStop(1, 'rgba(206,222,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(226,236,255,0.62)'; ctx.lineWidth = 2.5 * u;
  ctx.beginPath(); ctx.arc(0, 0, R * 0.9, 0, TAU); ctx.stroke();
  // the shadow of the window cross
  ctx.strokeStyle = 'rgba(70,70,130,0.20)'; ctx.lineWidth = 5 * u;
  ctx.beginPath(); ctx.moveTo(-R * 0.8, 0); ctx.lineTo(R * 0.8, 0); ctx.moveTo(0, -R * 0.8); ctx.lineTo(0, R * 0.8); ctx.stroke();
  // carrying a hamster: "not through here" (amber, redder as the owl wakes up)
  if (carrying > 0 || warn > 0) {
    const a = Math.max(carrying * 0.6, warn);
    ctx.strokeStyle = warn > 0 ? `rgba(240,${Math.round(150 - 70 * warn)},60,${0.5 + 0.5 * warn})` : `rgba(255,214,110,${a})`;
    ctx.lineWidth = (3 + 2 * warn) * u;
    ctx.setLineDash([9 * u, 8 * u]); ctx.lineDashOffset = -t * 20;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.9, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

// The beam itself, over the darkness: a pale shaft slanting down from the window,
// a rim that shimmers (brighter on the side a wandering beam is heading to) and a few motes of dust
export function drawMoonBeam(ctx, m, u, t, top) {
  ctx.save();
  const R = m.rx, lean = R * 0.9, h = Math.max(0, m.y - top);
  const sg = ctx.createLinearGradient(0, m.y, 0, m.y - h * 0.85);
  sg.addColorStop(0, 'rgba(222,233,255,0.20)'); sg.addColorStop(1, 'rgba(222,233,255,0)');
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.moveTo(m.x - R * 0.86, m.y); ctx.lineTo(m.x - R * 0.42 - lean, m.y - h * 0.85); ctx.lineTo(m.x + R * 0.42 - lean, m.y - h * 0.85); ctx.lineTo(m.x + R * 0.86, m.y); ctx.closePath(); ctx.fill();
  ctx.translate(m.x, m.y); ctx.scale(1, m.ry / m.rx);
  ctx.lineCap = 'round';
  const tw = 0.5 + 0.5 * Math.sin(t * 2.6);
  ctx.strokeStyle = `rgba(240,246,255,${0.30 + 0.30 * tw})`; ctx.lineWidth = 2.2 * u;
  ctx.setLineDash([14 * u, 10 * u]); ctx.lineDashOffset = t * 9 * u;
  ctx.beginPath(); ctx.arc(0, 0, R * 0.9, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  if (m.move) {   // the leading edge glints
    const a = Math.cos(m.ph * m.w) >= 0 ? 0 : Math.PI;
    ctx.strokeStyle = `rgba(255,255,255,${0.55 + 0.3 * tw})`; ctx.lineWidth = 4 * u;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.9, a - 0.75, a + 0.75); ctx.stroke();
  }
  ctx.restore();
  // motes of dust floating in the light
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  for (let i = 0; i < 6; i++) {
    const ph = t * (0.25 + i * 0.04) + i * 1.7, k = ph % 1;
    const x = m.x + Math.sin(i * 2.4 + t * 0.4) * R * 0.55 - lean * k * 0.5, y = m.y - k * h * 0.42;
    ctx.globalAlpha = Math.sin(Math.PI * k) * (0.45 + 0.25 * Math.sin(t * 3 + i));
    ctx.beginPath(); ctx.arc(x, y, (1.2 + (i % 3) * 0.5) * u, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// ───── The owl Hu-Hu ─────
// o: { x, y, px, py (perch), r, state: 'sit'|'swoop'|'back', warn 0..1, watch: a hamster is carried,
//      look: { x, y } where she looks, hoot: seconds of a happy hoot left }
export function drawOwlPerch(ctx, o, u) {
  const r = o.r;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#3A335F'; ctx.lineWidth = 9 * u;
  ctx.beginPath(); ctx.moveTo(o.px - r * 1.7, o.py + r * 1.02); ctx.lineTo(o.px + r * 1.7, o.py + r * 1.02); ctx.stroke();
  ctx.strokeStyle = '#6A5F9A'; ctx.lineWidth = 6 * u; ctx.stroke();
  ctx.restore();
}
export function drawOwl(ctx, o, u, t) {
  const r = o.r, flying = o.state !== 'sit', warn = o.warn;
  const pulse = 0.5 + 0.5 * Math.sin(t * 11);
  ctx.save();
  // she has spotted the hamster in the moonlight: a beam of her yellow stare points at it…
  if (warn > 0 && !flying && o.look) {
    const dx = o.look.x - o.x, dy = o.look.y - o.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, w0 = r * 0.3, w1 = r * 1.5;
    const sg = ctx.createLinearGradient(o.x, o.y, o.look.x, o.look.y);
    sg.addColorStop(0, `rgba(255,222,90,${0.50 * Math.min(1, warn * 4)})`); sg.addColorStop(1, `rgba(255,222,90,${0.10 * Math.min(1, warn * 4)})`);
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.moveTo(o.x + nx * w0, o.y - r * 0.3 + ny * w0); ctx.lineTo(o.look.x + nx * w1, o.look.y + ny * w1); ctx.lineTo(o.look.x - nx * w1, o.look.y - ny * w1); ctx.lineTo(o.x - nx * w0, o.y - r * 0.3 - ny * w0); ctx.closePath(); ctx.fill();
  }
  ctx.translate(o.x, o.y);
  // …and a yellow ring throbs around her
  if (warn > 0 && !flying) {
    for (const q of [0, 0.5]) {
      const k = (t * 1.6 + q) % 1;
      ctx.strokeStyle = `rgba(255,214,70,${(1 - k) * 0.75})`; ctx.lineWidth = (5 - 3 * k) * u;
      ctx.beginPath(); ctx.arc(0, 0, r * (1.55 + 0.75 * k), 0, TAU); ctx.stroke();
    }
  }
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const BODY = '#B98A5E', DARK = '#7D5A3C', BELLY = '#F3E1C0';
  // the moon lights her a little, so she is always to be seen
  const halo = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.1);
  halo.addColorStop(0, warn > 0 ? `rgba(255,214,90,${0.42 + 0.3 * pulse})` : 'rgba(214,224,255,0.22)'); halo.addColorStop(1, warn > 0 ? 'rgba(255,214,90,0)' : 'rgba(214,224,255,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, r * 2.1, 0, TAU); ctx.fill();
  if (flying) ctx.rotate(Math.sin(t * 16) * 0.06);
  else ctx.translate(0, Math.sin(t * 1.7) * r * 0.015 - (o.hoot > 0 ? Math.abs(Math.sin(o.hoot * 12)) * r * 0.12 : 0));
  // wings: folded, or spread and flapping
  ctx.fillStyle = DARK; ctx.strokeStyle = '#5E4129'; ctx.lineWidth = 1.6 * u;
  for (const d of [-1, 1]) {
    ctx.save(); ctx.scale(d, 1);
    ctx.beginPath();
    if (flying) {
      const f = Math.sin(t * 16) * 0.35;
      ctx.moveTo(r * 0.5, -r * 0.2);
      ctx.quadraticCurveTo(r * 1.5, -r * (0.9 + f), r * 2.1, -r * (0.2 + f * 1.4));
      ctx.quadraticCurveTo(r * 1.5, r * (0.1 - f * 0.5), r * 0.6, r * 0.5);
    } else {
      ctx.moveTo(r * 0.62, -r * 0.3); ctx.quadraticCurveTo(r * 1.12, r * 0.2, r * 0.6, r * 0.82); ctx.quadraticCurveTo(r * 0.5, r * 0.3, r * 0.62, -r * 0.3);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // feet
  if (!flying) {
    ctx.strokeStyle = '#E8A13B'; ctx.lineWidth = 3 * u;
    for (const d of [-1, 1]) for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(d * r * 0.3, r * 0.88); ctx.lineTo(d * r * 0.3 + k * r * 0.11, r * 1.02); ctx.stroke(); }
  }
  // body and belly
  ctx.beginPath(); ctx.ellipse(0, r * 0.1, r * 0.8, r * 0.88, 0, 0, TAU);
  ctx.fillStyle = BODY; ctx.fill(); ctx.strokeStyle = '#5E4129'; ctx.lineWidth = 1.8 * u; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, r * 0.38, r * 0.5, r * 0.5, 0, 0, TAU); ctx.fillStyle = BELLY; ctx.fill();
  ctx.strokeStyle = 'rgba(125,90,60,0.55)'; ctx.lineWidth = 1.4 * u;
  for (const [bx, by] of [[-0.2, 0.25], [0.2, 0.25], [0, 0.42], [-0.22, 0.58], [0.22, 0.58]]) { ctx.beginPath(); ctx.arc(bx * r, by * r, r * 0.09, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
  // ear tufts
  ctx.fillStyle = DARK; ctx.strokeStyle = '#5E4129'; ctx.lineWidth = 1.6 * u;
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(d * r * 0.34, -r * 0.62); ctx.lineTo(d * r * 0.72, -r * 0.98); ctx.lineTo(d * r * 0.7, -r * 0.42); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  // face disc
  ctx.beginPath(); ctx.ellipse(0, -r * 0.28, r * 0.74, r * 0.52, 0, 0, TAU); ctx.fillStyle = '#E3C39A'; ctx.fill(); ctx.strokeStyle = '#7D5A3C'; ctx.stroke();
  // eyes: dozing, watching, or wide and bright
  const open = flying ? 1 : warn > 0 ? 1 : o.watch ? 0.8 : o.hoot > 0 ? 0 : 0.34;
  const lx = clamp((o.look ? o.look.x - o.x : 0) / (r * 9), -1, 1), ly = clamp((o.look ? o.look.y - o.y : 0) / (r * 9), -0.4, 1);
  for (const d of [-1, 1]) {
    const ex = d * r * 0.33, ey = -r * 0.3, er = r * 0.27;
    if (warn > 0 && !flying) {   // glowing eyes
      const eg = ctx.createRadialGradient(ex, ey, er * 0.6, ex, ey, er * (2.0 + 0.5 * pulse));
      eg.addColorStop(0, `rgba(255,236,120,${0.75 + 0.2 * pulse})`); eg.addColorStop(1, 'rgba(255,226,90,0)');
      ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(ex, ey, er * 2.5, 0, TAU); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(ex, ey, er * (warn > 0 && !flying ? 1.08 + 0.06 * pulse : 1), 0, TAU);
    ctx.fillStyle = warn > 0 ? '#FFE95C' : '#FFF8E6'; ctx.fill(); ctx.strokeStyle = '#7D5A3C'; ctx.lineWidth = 1.5 * u; ctx.stroke();
    if (open > 0.05) {
      const pr = er * (warn > 0 || flying ? 0.5 : 0.56);
      ctx.beginPath(); ctx.arc(ex + lx * er * 0.3, ey + ly * er * 0.3, pr, 0, TAU); ctx.fillStyle = '#3A2A20'; ctx.fill();
      ctx.beginPath(); ctx.arc(ex + lx * er * 0.3 - pr * 0.3, ey + ly * er * 0.3 - pr * 0.35, pr * 0.3, 0, TAU); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    }
    if (open < 1) {   // sleepy lids (or happily shut while hooting)
      ctx.save(); ctx.beginPath(); ctx.arc(ex, ey, er, 0, TAU); ctx.clip();
      ctx.fillStyle = '#C9A27A'; ctx.fillRect(ex - er, ey - er, er * 2, er * 2 * (1 - open));
      ctx.strokeStyle = '#7D5A3C'; ctx.lineWidth = 1.4 * u;
      ctx.beginPath(); ctx.moveTo(ex - er, ey - er + er * 2 * (1 - open)); ctx.lineTo(ex + er, ey - er + er * 2 * (1 - open)); ctx.stroke();
      ctx.restore();
    }
  }
  // beak
  ctx.beginPath(); ctx.moveTo(-r * 0.09, -r * 0.2); ctx.lineTo(r * 0.09, -r * 0.2); ctx.lineTo(0, -r * 0.02); ctx.closePath();
  ctx.fillStyle = '#F2A33A'; ctx.fill(); ctx.strokeStyle = '#B5741A'; ctx.lineWidth = 1.2 * u; ctx.stroke();
  ctx.restore();

  // the warning: a ring that fills in one second
  if (warn > 0 && !flying) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 5 * u;
    ctx.beginPath(); ctx.arc(o.x, o.y, r * 1.5, 0, TAU); ctx.stroke();
    ctx.strokeStyle = warn > 0.66 ? '#E0344B' : '#F2A33A'; ctx.lineWidth = 5 * u;
    ctx.beginPath(); ctx.arc(o.x, o.y, r * 1.5, -Math.PI / 2, -Math.PI / 2 + TAU * warn); ctx.stroke();
    const k = 1 + Math.sin(t * 14) * 0.1;
    ctx.font = `900 ${Math.round(24 * u * k)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5 * u;
    const s = warn > 0.66 ? '!' : '?', tx = o.x + r * 1.95, ty = o.y - r * 0.9;
    ctx.strokeText(s, tx, ty); ctx.fillStyle = warn > 0.66 ? '#E0344B' : '#F2A33A'; ctx.fillText(s, tx, ty);
    ctx.restore();
  }
}

// ───── Remote-control toy car ─────
// v: { x, y, r, dir (1 = drives to the right), off, rider, mode }
export function drawCar(ctx, v, u, t, rider) {
  const r = v.r, on = v.off <= 0;
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.fillStyle = 'rgba(90,60,30,0.18)';
  ctx.beginPath(); ctx.ellipse(v.x, v.y + r * 0.46, r * 1.2, r * 0.26, 0, 0, TAU); ctx.fill();
  ctx.translate(v.x, v.y + (on ? Math.sin(t * 26) * 0.7 * u : 0));
  ctx.scale(v.dir < 0 ? -1 : 1, 1);
  const RED = v.car === 2 ? '#F2679B' : '#EF6B4A', DARK = v.car === 2 ? '#C2255C' : '#B8422A';   // the racing one is pink
  // aerial with a little flag
  ctx.strokeStyle = '#6E7B90'; ctx.lineWidth = 1.6 * u;
  ctx.beginPath(); ctx.moveTo(-r * 0.86, -r * 0.1); ctx.lineTo(-r * 0.98, -r * 0.95); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-r * 0.98, -r * 0.95); ctx.lineTo(-r * 0.62, -r * 0.84 + Math.sin(t * 9) * r * 0.03); ctx.lineTo(-r * 0.96, -r * 0.72); ctx.closePath();
  ctx.fillStyle = '#FFC83D'; ctx.fill();
  // body: an open cabriolet, so the driver can be seen
  ctx.beginPath();
  ctx.moveTo(-r * 1.08, r * 0.3); ctx.lineTo(-r * 1.08, -r * 0.08); ctx.quadraticCurveTo(-r * 1.04, -r * 0.26, -r * 0.8, -r * 0.26);
  ctx.lineTo(-r * 0.5, -r * 0.26); ctx.lineTo(-r * 0.44, -r * 0.06); ctx.lineTo(r * 0.36, -r * 0.06);
  ctx.quadraticCurveTo(r * 0.52, -r * 0.32, r * 0.74, -r * 0.2); ctx.quadraticCurveTo(r * 1.14, -r * 0.1, r * 1.14, r * 0.16);
  ctx.lineTo(r * 1.14, r * 0.3); ctx.closePath();
  ctx.fillStyle = RED; ctx.fill(); ctx.strokeStyle = DARK; ctx.lineWidth = 2 * u; ctx.stroke();
  // racing stripe and number
  ctx.fillStyle = '#FFFDF8'; ctx.fillRect(-r * 1.02, r * 0.06, r * 2.1, r * 0.09);
  ctx.beginPath(); ctx.arc(-r * 0.02, r * 0.12, r * 0.17, 0, TAU); ctx.fillStyle = '#FFFDF8'; ctx.fill(); ctx.strokeStyle = DARK; ctx.lineWidth = 1.2 * u; ctx.stroke();
  ctx.save(); ctx.translate(-r * 0.02, r * 0.13); ctx.scale(v.dir < 0 ? -1 : 1, 1);
  ctx.font = `900 ${Math.round(r * 0.27)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = DARK; ctx.fillText('7', 0, 0);
  ctx.restore();
  // windscreen, headlight
  ctx.strokeStyle = '#9CC3DD'; ctx.lineWidth = 3 * u;
  ctx.beginPath(); ctx.moveTo(r * 0.36, -r * 0.08); ctx.lineTo(r * 0.5, -r * 0.42); ctx.stroke();
  ctx.beginPath(); ctx.arc(r * 1.06, r * 0.08, r * 0.08, 0, TAU); ctx.fillStyle = on ? '#FFF3B0' : '#D8D2C4'; ctx.fill(); ctx.strokeStyle = DARK; ctx.lineWidth = 1.2 * u; ctx.stroke();
  // wheels
  for (const wx of [-0.66, 0.68]) {
    ctx.beginPath(); ctx.arc(wx * r, r * 0.32, r * 0.27, 0, TAU); ctx.fillStyle = '#4A4350'; ctx.fill(); ctx.strokeStyle = '#2E2933'; ctx.lineWidth = 1.6 * u; ctx.stroke();
    ctx.beginPath(); ctx.arc(wx * r, r * 0.32, r * 0.12, 0, TAU); ctx.fillStyle = '#E8ECF2'; ctx.fill();
    ctx.strokeStyle = '#8A96A8'; ctx.lineWidth = 1.4 * u;
    const a = on ? t * 14 : 0;
    ctx.beginPath(); ctx.moveTo(wx * r - Math.cos(a) * r * 0.11, r * 0.32 - Math.sin(a) * r * 0.11); ctx.lineTo(wx * r + Math.cos(a) * r * 0.11, r * 0.32 + Math.sin(a) * r * 0.11); ctx.stroke();
  }
  ctx.restore();
  if (!on) {
    ctx.save(); ctx.font = `900 ${Math.round(14 * u)}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#6E7B90';
    ctx.fillText('z z', v.x + r * 0.9, v.y - r * 0.9 - Math.sin(t * 3) * 3 * u); ctx.restore();
  } else if (rider) {
    // speed lines behind a car with a driver
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.4 * u; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const k = (t * 3 + i / 3) % 1, x = v.x - v.dir * r * (1.3 + k * 0.7), y = v.y - r * 0.2 + i * r * 0.26;
      ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - v.dir * r * 0.3, y); ctx.stroke();
    }
    ctx.restore();
  }
}

// ───── Conveyor belt (flat on the floor) ─────
// s: { x0, x1, y, hgt, dir, speed, phase }
export function drawBelt(ctx, s, u, t) {
  const { x0, x1, y, hgt } = s, top = y - hgt / 2, rr = hgt / 2;
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.fillStyle = 'rgba(90,60,30,0.16)';
  roundRect(ctx, x0 - 4 * u, top + 5 * u, x1 - x0 + 8 * u, hgt + 3 * u, rr); ctx.fill();
  // frame with the two end rollers
  roundRect(ctx, x0 - 5 * u, top - 4 * u, x1 - x0 + 10 * u, hgt + 8 * u, rr + 4 * u);
  ctx.fillStyle = '#8A96A8'; ctx.fill(); ctx.strokeStyle = '#5E6A7E'; ctx.lineWidth = 2 * u; ctx.stroke();
  // the rubber band with moving ribs
  roundRect(ctx, x0, top, x1 - x0, hgt, rr);
  ctx.fillStyle = '#5C6475'; ctx.fill();
  ctx.save(); ctx.clip();
  const step = 26 * u, off = ((s.phase % step) + step) % step;
  ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 3 * u;
  for (let x = x0 - step + off; x < x1 + step; x += step) { ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, top + hgt); ctx.stroke(); }
  // arrows: which way it goes
  ctx.strokeStyle = 'rgba(255,224,138,0.85)'; ctx.lineWidth = 3.4 * u;
  const a = 7 * u;
  for (let x = x0 - step + off + step / 2; x < x1 + step; x += step * 2) {
    ctx.beginPath(); ctx.moveTo(x - s.dir * a, y - a); ctx.lineTo(x + s.dir * a * 0.4, y); ctx.lineTo(x - s.dir * a, y + a); ctx.stroke();
  }
  ctx.restore();
  roundRect(ctx, x0, top, x1 - x0, hgt, rr); ctx.strokeStyle = '#3F4656'; ctx.lineWidth = 2 * u; ctx.stroke();
  for (const [x, d] of [[x0 + rr, 1], [x1 - rr, 1]]) {
    ctx.beginPath(); ctx.arc(x, y, rr * 0.42, 0, TAU); ctx.fillStyle = '#C9D2DE'; ctx.fill(); ctx.strokeStyle = '#5E6A7E'; ctx.lineWidth = 1.6 * u; ctx.stroke();
    const ang = s.phase / (rr * 0.6) * d;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang) * rr * 0.36, y + Math.sin(ang) * rr * 0.36); ctx.stroke();
  }
  ctx.restore();
}
