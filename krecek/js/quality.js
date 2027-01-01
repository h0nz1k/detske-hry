const KEY = 'krecek_vykon_dpr';
const STEPS = [2, 1.5, 1.25, 1];
let step = STEPS[0];
try {
  const saved = typeof window === 'undefined' ? 0 : Number(window.localStorage.getItem(KEY));
  if (STEPS.includes(saved)) step = saved;
} catch { /* storage can be disabled */ }

export function canvasScale() {
  return Math.min(step, globalThis.devicePixelRatio || 1);
}

export class FrameQuality {
  last = null;
  slow = 0;
  elapsed = 0;

  reset() {
    this.last = null;
    this.slow = this.elapsed = 0;
  }

  sample(now) {
    const dt = this.last === null ? 0 : now - this.last;
    this.last = now;
    if (dt <= 0) {
      this.slow = this.elapsed = 0;
      return dt;
    }
    const sample = Math.min(dt, 250);
    this.elapsed += sample;
    if (dt > 24) this.slow += sample;
    if (this.elapsed >= 2000) {
      if (this.slow >= this.elapsed * .7 && canvasScale() > 1) {
        step = STEPS.find(value => value < canvasScale()) ?? 1;
        try { localStorage.setItem(KEY, String(step)); } catch { /* storage can be disabled */ }
      }
      this.slow = this.elapsed = 0;
    }
    return dt;
  }
}

export function diagnostics(canvas) {
  if (new URLSearchParams(location.search).get('vykon') !== '1') return null;
  const panel = document.createElement('output');
  panel.className = 'performance-panel';
  panel.hidden = true;
  document.body.append(panel);
  const times = new Float64Array(1024), intervals = new Float32Array(1024);
  let length = 0, index = 0, lastPaint = -Infinity;
  return {
    remove() { panel.remove(); },
    frame(now, dt, dpr, level) {
      if (dt > 0) {
        times[index] = now;
        intervals[index] = dt;
        index = (index + 1) % times.length;
        length = Math.min(times.length, length + 1);
      }
      if (now - lastPaint < 300) return;
      lastPaint = now;
      let worst = 0, sum = 0, count = 0;
      for (let i = 0; i < length; i++) {
        const age = now - times[i], interval = intervals[i];
        if (age <= 5000) worst = Math.max(worst, interval);
        if (age <= 1000) { sum += interval; count++; }
      }
      const fps = sum ? Math.round(count * 1000 / sum) : 0;
      panel.textContent = `${fps} sn./s · max. ${Math.round(worst)} ms / 5 s\nRozlišení ${dpr.toLocaleString('cs')} · Úroveň ${level}\n${canvas.width} × ${canvas.height} px`;
      panel.hidden = false;
    },
  };
}

// Observe canvas dimensions only while active. A hidden tab has no pending frame.
export function screenAnimation(canvas, paint, minInterval = 0) {
  let active = false, raf = 0, w = 0, h = 0, last = -Infinity;
  const observer = new ResizeObserver(([entry]) => {
    w = entry.contentRect.width;
    h = entry.contentRect.height;
  });
  const frame = now => {
    if (!active || document.hidden) { raf = 0; return; }
    raf = requestAnimationFrame(frame);
    if (w && h && now - last >= minInterval) {
      last = now;
      paint(now, w, h);
    }
  };
  const sync = () => {
    if (active && !document.hidden) {
      if (!raf) raf = requestAnimationFrame(frame);
    } else {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
  const stop = () => stop.setActive(false);
  stop.setActive = value => {
    if (active === value) return;
    active = value;
    if (active) {
      observer.observe(canvas);
      document.addEventListener('visibilitychange', sync);
    } else {
      observer.disconnect();
      w = h = 0;
      document.removeEventListener('visibilitychange', sync);
    }
    sync();
  };
  return stop;
}
