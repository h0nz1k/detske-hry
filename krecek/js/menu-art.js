import { frameBudget, takeUrgent } from './fur.js';

const pictures = new Map();

// Artwork stays detached until all its sprites have been prepared.
export function* spritePicture(draw, canvas) {
  frameBudget(0);
  try { draw(canvas); } finally { frameBudget(Infinity); }
  const pending = takeUrgent();
  if (!pending.length) return;
  for (const sprite of pending) yield* sprite;
  draw(canvas);
}

// Pictures of a menu screen: the page is built in a few large slices, then the
// pictures that are on the screen are painted top first, a few milliseconds a
// frame, and kept for the next visit. A placeholder canvas gets its final pixel
// size before it is painted, so filling it in never lays the page out again.
export class MenuArt {
  constructor(root) {
    this.root = root;
    this.pending = new Map();
    this.visible = new Map();
    this.raf = 0;
    this.observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) this.visible.set(entry.target, entry.boundingClientRect.top * 4 + entry.boundingClientRect.left / 1000);
        else this.visible.delete(entry.target);
      }
      this.schedule();
    }, { root, rootMargin: '0px 0px 120px 0px' });
    this.tick = this.tick.bind(this);
    this.onVisibility = () => this.schedule();
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  // size(canvas) → [width, height] in device pixels, read once the page is laid out
  add(canvas, key, paint, size = null) {
    this.pending.set(canvas, { key, paint, size });
    if (!this.layout) this.observer.observe(canvas);
  }

  build(steps) {
    this.finish?.();
    delete this.root.dataset.artLayout;
    this.layout = steps;
    const ready = new Promise(resolve => { this.finish = resolve; });
    this.schedule();
    return ready;
  }

  schedule() {
    if (!this.closed && !this.paused && !this.raf && (this.layout || this.visible.size) && !document.hidden) this.raf = requestAnimationFrame(this.tick);
  }

  laidOut() {
    this.layout = null;
    // all reads first, then all writes: one layout for every placeholder
    const sizes = [];
    for (const [canvas, job] of this.pending) {
      sizes.push(job.size?.(canvas));
      if (typeof job.key === 'function') job.key = job.key(canvas);
      const art = pictures.get(job.key);
      job.cached = art;
    }
    let i = 0;
    for (const [canvas, job] of this.pending) {
      const size = job.cached ? [job.cached.width, job.cached.height] : sizes[i];
      i++;
      if (size && (canvas.width !== size[0] || canvas.height !== size[1])) { canvas.width = size[0]; canvas.height = size[1]; }
      // already painted on an earlier visit: shown at once
      if (job.cached) this.show(canvas, job, job.cached, true);
      else this.observer.observe(canvas);
    }
    this.root.dataset.artLayout = '';
    this.finish?.();
    this.finish = null;
  }

  show(canvas, job, art, cached) {
    if (canvas.width !== art.width || canvas.height !== art.height) { canvas.width = art.width; canvas.height = art.height; }
    const c = canvas.getContext('2d');
    c.clearRect(0, 0, art.width, art.height);
    c.drawImage(art, 0, 0);
    canvas.dataset.artReady = '';
    if (cached) canvas.dataset.artCached = '';
    this.pending.delete(canvas);
    this.visible.delete(canvas);
    this.observer.unobserve(canvas);
  }

  tick() {
    this.raf = 0;
    if (document.hidden || this.closed || this.paused) return;
    const start = performance.now();
    if (this.layout) {
      while (performance.now() - start < 24) {
        if (this.layout.next().done) { this.laidOut(); break; }
      }
      this.schedule();
      return;
    }
    const order = [...this.visible].sort((a, b) => a[1] - b[1]);
    for (const [canvas] of order) {
      if (performance.now() - start > 10) break;
      const job = this.pending.get(canvas);
      if (!job) { this.visible.delete(canvas); continue; }
      if (typeof job.key === 'function') job.key = job.key(canvas);
      let art = pictures.get(job.key);
      const cached = !!art;
      if (!art) {
        if (!job.steps) {
          job.art = document.createElement('canvas');
          job.steps = job.paint(job.art, canvas);
        }
        let done;
        do { done = job.steps.next().done; } while (!done && performance.now() - start < 10);
        if (!done) break;
        art = job.art;
        pictures.set(job.key, art);
        if (pictures.size > 240) pictures.delete(pictures.keys().next().value);
      }
      this.show(canvas, job, art, cached);
    }
    this.schedule();
  }

  // the screen is left but kept: no frames until it is shown again
  pause() {
    this.paused = true;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  resume() {
    this.paused = false;
    this.schedule();
  }

  close() {
    this.closed = true;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.observer.disconnect();
    this.finish?.();
    this.finish = this.layout = null;
    this.pending.clear();
    this.visible.clear();
  }
}

export function clearMenuArt() { pictures.clear(); }
