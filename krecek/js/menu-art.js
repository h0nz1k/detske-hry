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

export class MenuArt {
  constructor(root) {
    this.pending = new Map();
    this.visible = new Set();
    this.raf = 0;
    this.observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) this.visible.add(entry.target);
        else this.visible.delete(entry.target);
      }
      this.schedule();
    }, { root });
    this.tick = this.tick.bind(this);
    this.onVisibility = () => this.schedule();
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  add(canvas, key, paint) {
    this.pending.set(canvas, { key, paint });
    this.observer.observe(canvas);
  }

  schedule() {
    if (!this.raf && this.visible.size && !document.hidden) this.raf = requestAnimationFrame(this.tick);
  }

  tick() {
    this.raf = 0;
    if (document.hidden) return;
    const end = performance.now() + 4;
    for (const canvas of this.visible) {
      const job = this.pending.get(canvas);
      if (!job) continue;
      if (!job.keyResolved) {
        job.key = typeof job.key === 'function' ? job.key(canvas) : job.key;
        job.keyResolved = true;
      }
      let art = pictures.get(job.key);
      if (!art) {
        if (!job.steps) {
          job.art = document.createElement('canvas');
          job.steps = job.paint(job.art, canvas);
        }
        let done;
        do { done = job.steps.next().done; } while (!done && performance.now() < end);
        if (!done) break;
        art = job.art;
        pictures.set(job.key, art);
        if (pictures.size > 200) pictures.delete(pictures.keys().next().value);
      }
      canvas.width = art.width;
      canvas.height = art.height;
      canvas.getContext('2d').drawImage(art, 0, 0);
      canvas.dataset.artReady = '';
      this.pending.delete(canvas);
      this.visible.delete(canvas);
      this.observer.unobserve(canvas);
      if (performance.now() >= end) break;
    }
    this.schedule();
  }

  close() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.observer.disconnect();
    this.pending.clear();
    this.visible.clear();
  }
}

export function clearMenuArt() { pictures.clear(); }
