// Shop screen — HTML-based, draws preview hamster on a small canvas
import { SHOP_ITEMS, getItemById } from './items.js';
import { Hamster, VARIANTS } from './hamster.js';
import { saveProgress } from './storage.js';

const HUD_H = 60;

export class Shop {
  constructor(el, previewCanvas, progress, onClose) {
    this.el = el;
    this.previewCanvas = previewCanvas;
    this.progress = progress;
    this.onClose = onClose;
    this.selectedId = null;
    this._previewHamster = new Hamster(0, 0, 0, 200, 200, 1, VARIANTS[0], 'Ukázkáč');
    this._previewHamster.hudH = 0;
    this._animRaf = null;
  }

  open() {
    this._build();
    this.el.classList.add('active');
    this._startPreviewLoop();
  }

  close() {
    this.el.classList.remove('active');
    this._stopPreviewLoop();
  }

  _build() {
    this.el.innerHTML = '';

    // Header
    const hdr = document.createElement('div');
    hdr.className = 'shop-header';
    hdr.innerHTML = `<h2>🛍️ Obchod</h2><span id="shop-coins">🌻 ${this.progress.coins}</span>`;
    this.el.appendChild(hdr);

    // Preview pane
    const preview = document.createElement('div');
    preview.className = 'shop-preview';
    preview.appendChild(this.previewCanvas);
    this.el.appendChild(preview);

    // Items grid
    const grid = document.createElement('div');
    grid.className = 'shop-grid';

    const slots = ['bow', 'hat', 'glasses', 'scarf', 'costume'];
    const slotLabel = { bow:'Mašličky', hat:'Čepice', glasses:'Brýle', scarf:'Šály', costume:'Kostýmy' };

    for (const slot of slots) {
      const items = SHOP_ITEMS.filter(i => i.slot === slot);
      if (!items.length) continue;
      const sec = document.createElement('div'); sec.className='shop-section';
      sec.innerHTML = `<div class="shop-slot-label">${slotLabel[slot]}</div>`;
      for (const item of items) {
        const btn = document.createElement('button');
        btn.className = 'shop-item' +
          (this.progress.owned.includes(item.id) ? ' owned' : '') +
          (this.progress.equipped[slot] === item.id ? ' equipped' : '');
        btn.dataset.id = item.id;
        const price = this.progress.owned.includes(item.id) ? '' : `<div class="item-price">🌻${item.price}</div>`;
        const badge = this.progress.equipped[slot] === item.id ? '<div class="item-badge">✓</div>' : '';
        btn.innerHTML = `<span class="item-emoji">${item.emoji}</span><div class="item-name">${item.name}</div>${price}${badge}`;
        if (!this.progress.owned.includes(item.id) && this.progress.coins < item.price) {
          btn.disabled = true; btn.classList.add('too-expensive');
        }
        btn.addEventListener('click', () => this._onItemClick(item, btn));
        sec.appendChild(btn);
      }
      grid.appendChild(sec);
    }
    this.el.appendChild(grid);

    // Reset / Close buttons
    const footer = document.createElement('div'); footer.className='shop-footer';
    const closeBtn = document.createElement('button'); closeBtn.className='btn btn-primary'; closeBtn.textContent='← Zpět';
    closeBtn.addEventListener('click', () => { saveProgress(this.progress); this.onClose(); });
    const resetBtn = document.createElement('button'); resetBtn.className='btn btn-warn'; resetBtn.textContent='Začít znovu';
    resetBtn.addEventListener('click', () => {
      if (confirm('Opravdu chceš začít znovu? Přijdeš o vše!')) {
        import('./storage.js').then(({ resetProgress }) => { resetProgress(); location.reload(); });
      }
    });
    footer.appendChild(closeBtn); footer.appendChild(resetBtn);
    this.el.appendChild(footer);

    this._resizePreview();
  }

  _onItemClick(item, btn) {
    if (!this.progress.owned.includes(item.id)) {
      // Buy
      if (this.progress.coins < item.price) return;
      this.progress.coins -= item.price;
      this.progress.owned.push(item.id);
    }
    // Equip / unequip toggle
    if (this.progress.equipped[item.slot] === item.id) {
      delete this.progress.equipped[item.slot];
    } else {
      this.progress.equipped[item.slot] = item.id;
    }
    saveProgress(this.progress);
    this._build(); // Rebuild UI
  }

  _resizePreview() {
    const c = this.previewCanvas;
    const size = Math.min(140, window.innerWidth * 0.3);
    const dpr = window.devicePixelRatio || 1;
    c.style.width = size + 'px'; c.style.height = size + 'px';
    c.width = size * dpr; c.height = size * dpr;
  }

  _startPreviewLoop() {
    const draw = () => {
      this._drawPreview();
      this._animRaf = requestAnimationFrame(draw);
    };
    this._animRaf = requestAnimationFrame(draw);
  }

  _stopPreviewLoop() {
    if (this._animRaf) { cancelAnimationFrame(this._animRaf); this._animRaf = null; }
  }

  _drawPreview() {
    const c = this.previewCanvas;
    if (!c.isConnected) return;
    const dpr = window.devicePixelRatio || 1;
    const W = c.width / dpr, H = c.height / dpr;
    const ctx = c.getContext('2d');
    ctx.save(); ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, W, H);

    // Background circle
    ctx.beginPath(); ctx.arc(W/2, H/2, W/2, 0, Math.PI*2);
    ctx.fillStyle = '#FFF5EC'; ctx.fill();

    // Animate preview hamster
    const h = this._previewHamster;
    h.x = W/2; h.y = H/2 + 10;
    h.bouncePhase += 0.05;
    h.footPhase += 0.04;
    h.facingRight = true;

    // Build outfit from progress
    const outfit = {};
    for (const [slot, id] of Object.entries(this.progress.equipped || {})) {
      if (id) { const item = getItemById(id); if (item) outfit[slot] = item; }
    }

    h.draw(ctx, Object.keys(outfit).length ? outfit : null);
    ctx.restore();
  }
}
