// Tutorial pointing hand: follows a step description that is re-evaluated a few times per second
import { clamp } from './util.js';

let el = null, timer = 0, raf = 0, cur = null, sig = '', t0 = 0, quietUntil = 0;

function anim(ts) {
  raf = requestAnimationFrame(anim);
  if (!cur || ts < quietUntil) { el.style.opacity = 0; return; }
  const u = ((ts - t0) % 2000) / 2000;
  let x, y, op = 1, press = false;
  if (cur.to) {
    const m = clamp((u - 0.18) / 0.58, 0, 1), e = m * m * (3 - 2 * m);
    x = cur.from.x + (cur.to.x - cur.from.x) * e;
    y = cur.from.y + (cur.to.y - cur.from.y) * e;
    op = u < 0.1 ? u / 0.1 : u > 0.86 ? (1 - u) / 0.14 : 1;
    press = u > 0.12 && u < 0.8;
  } else {
    x = cur.from.x;
    y = cur.from.y - Math.abs(Math.sin(u * Math.PI * 2)) * 12;
    press = y > cur.from.y - 4;
  }
  el.style.transform = `translate(${x - 25}px, ${y - 5}px) scale(${press ? 0.9 : 1})`;
  el.style.opacity = op;
}

export function startHand(stepFn) {
  stopHand();
  el = document.getElementById('hand');
  const tick = () => {
    const step = stepFn();
    const s = step ? JSON.stringify(step, (k, v) => (typeof v === 'number' ? Math.round(v) : v)) : '';
    if (s !== sig) { sig = s; cur = step; t0 = performance.now(); }
  };
  tick();
  timer = setInterval(tick, 350);
  raf = requestAnimationFrame(anim);
}

export function stopHand() {
  clearInterval(timer); cancelAnimationFrame(raf);
  timer = 0; raf = 0; cur = null; sig = '';
  if (el) el.style.opacity = 0;
}

// The hand hides while the child is touching the screen
window.addEventListener('pointerdown', () => { quietUntil = performance.now() + 1800; }, true);
