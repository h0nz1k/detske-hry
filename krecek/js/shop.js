import { canvasScale, screenAnimation } from './quality.js';
import { MenuArt, spritePicture } from './menu-art.js';
// Shop screen — HTML-based, with a big preview hamster drawn on a canvas
import { SHOP_ITEMS, SLOTS, SLOT_LABELS, outfitFrom } from './items.js';
import { drawHamster, drawHamsterFront, VARIANTS, frameBudget, pumpSprites } from './hamster.js';
import { saveProgress, resetProgress } from './storage.js';
import { icon } from './icons.js';

const SHOP_PAINT_MS = 12;

export class Shop {
  constructor(el, previewCanvas, progress, onClose) {
    this.el = el;
    this.previewCanvas = previewCanvas;
    this.progress = progress;
    this.onClose = onClose;
    this._previewLoop = screenAnimation(previewCanvas, (now, w, h) => this._drawPreview(now / 1000, w, h), 30);
    this._list = null;
    this._sel = null;        // id of an item being tried on (not bought yet)
    this._onResize = () => this._updateCue();
  }

  open(viewEpoch) {
    this.close(true);
    const { coins, owned, equipped } = this.progress;
    const sig = JSON.stringify([coins, owned, equipped, canvasScale(), viewEpoch]);
    const cached = this._art && this._sel === null && this._builtFor === sig;
    this._sel = null;
    this._builtFor = sig;
    const ready = cached ? this._resume() : this._build(), art = this._art;
    ready.then(() => {
      if (this._art === art && this.el.classList.contains('active')) {
        this.el.dataset.artLayout = '';
        this._previewLoop.setActive(true);
      }
    });
    window.addEventListener('resize', this._onResize);
    return ready;
  }

  close(keep = false) {
    this._previewLoop();
    if (keep && this._list?.hasAttribute('data-art-layout')) this._art?.pause();
    else {
      this._art?.close();
      this._art = null;
      delete this.el.dataset.artLayout;
    }
    this._barObserver?.disconnect();
    window.removeEventListener('resize', this._onResize);
  }

  invalidate() { this._builtFor = null; }

  _resume() {
    for (const canvas of this._list.querySelectorAll('canvas[data-art-ready]:not([data-art-cached])')) canvas.dataset.artCached = '';
    this._art.resume();
    this._barObserver.observe(this._bar);
    if (this._listTop) requestAnimationFrame(() => {
      if (this.el.classList.contains('active')) this._list.scrollTop = 0;
    });
    return Promise.resolve();
  }

  _build() {
    this._art?.close();
    delete this.el.dataset.artLayout;
    this.el.innerHTML = '';

    // Header
    const hdr = document.createElement('div');
    hdr.className = 'screen-header shop-header';
    hdr.innerHTML =
      `<button class="icon-btn" id="btn-shop-back" aria-label="Zpět">${icon('back', 26)}</button>` +
      `<h2>${icon('bag', 26)}Obchod</h2>` +
      `<span class="pill" title="Semínka">${icon('coin', 22)}<b id="shop-coins">${this.progress.coins}</b></span>`;
    hdr.querySelector('#btn-shop-back').addEventListener('click', () => { saveProgress(this.progress); this.onClose(); });
    this.el.appendChild(hdr);

    const body = document.createElement('div');
    body.className = 'shop-body';

    // Preview pane (side panel on wide screens, top panel in portrait)
    const preview = document.createElement('div');
    preview.className = 'shop-preview';
    preview.appendChild(this.previewCanvas);
    const cap = document.createElement('div');
    cap.className = 'shop-preview-caption';
    this._cap = cap;
    preview.appendChild(cap);
    // Try on first, buy on purpose: the buy bar shows up under the preview
    const bar = this._bar = document.createElement('div');
    bar.className = 'shop-buy-bar';
    this._barHeight = 0;
    this._barObserver = new ResizeObserver(() => { this._barHeight = bar.offsetHeight; });
    this._barObserver.observe(bar);
    preview.appendChild(bar);
    body.appendChild(preview);

    // Scrollable list
    const wrap = document.createElement('div');
    wrap.className = 'shop-list-wrap';
    const list = this._list = document.createElement('div');
    list.className = 'shop-list';
    list.addEventListener('scroll', () => this._updateCue(), { passive: true });
    wrap.appendChild(list);
    const cue = this._cue = document.createElement('button');
    cue.className = 'shop-scroll-cue';
    cue.setAttribute('aria-label', 'Posunout dolů');
    cue.innerHTML = icon('down', 24);
    cue.addEventListener('click', () => list.scrollBy({ top: list.clientHeight * 0.7, behavior: 'smooth' }));
    wrap.appendChild(cue);
    body.appendChild(wrap);
    this.el.appendChild(body);

    this._art = new MenuArt(list, SHOP_PAINT_MS);
    return this._art.build(this._listSteps(0));
  }

  _renderList() {
    const scroll = this._list.scrollTop;
    this._art.close();
    this._art = new MenuArt(this._list, SHOP_PAINT_MS);
    for (const step of this._listSteps(scroll)) { /* refresh after changing an item */ }
  }

  *_listSteps(scroll) {
    const list = this._list;
    list.innerHTML = '';
    const p = this.progress;

    for (const slot of SLOTS) {
      const items = SHOP_ITEMS.filter(i => i.slot === slot);
      if (!items.length) continue;
      const label = document.createElement('h3');
      label.className = 'shop-slot-label';
      label.textContent = SLOT_LABELS[slot];
      list.appendChild(label);

      const sec = document.createElement('div');
      sec.className = 'shop-section';
      list.appendChild(sec);
      for (const item of items) {
        const owned = p.owned.includes(item.id);
        const equipped = p.equipped[slot] === item.id;
        const poor = !owned && p.coins < item.price;
        const picked = this._sel === item.id;

        // a card, not one big button: every card has a Zkusit (try on) button that always works,
        // and next to it what buying takes: Koupit za N, or Chybí N while the seeds are not enough
        const btn = document.createElement('div');
        btn.className = 'shop-item' + (owned ? ' owned' : '') + (equipped ? ' equipped' : '') + (poor ? ' too-expensive' : '') + (picked ? ' selected' : '');
        btn.dataset.id = item.id;

        let status, actions;
        if (equipped) {
          status = `<span class="badge badge-on">${icon('check', 16)}Nasazeno</span>`;
          actions = '<button class="item-action ghost" data-do="toggle">Sundat</button>';
        } else if (owned) {
          status = '<span class="badge badge-own">Vlastněno</span>';
          actions = '<button class="item-action" data-do="toggle">Nasadit</button>';
        } else {
          status = `<span class="item-price">${icon('coin', 20)}${item.price}</span>`;
          actions = `<button class="item-action try${picked ? ' picked' : ''}" data-do="try">${picked ? 'Zkouším' : 'Zkusit'}</button>` +
            (poor ? `<button class="item-action none" disabled>Chybí ${icon('coin', 16)}${item.price - p.coins}</button>`
                  : `<button class="item-action buy" data-do="buy">Koupit za ${icon('coin', 16)}${item.price}</button>`);
        }
        btn.innerHTML = `<canvas class="item-thumb" width="1" height="1"></canvas><span class="item-name">${item.name}</span>${status}<span class="item-actions">${actions}</span>`;
        btn.addEventListener('click', (e) => {
          const b = e.target.closest('button');
          if (b && b.disabled) return;
          if (b && b.dataset.do === 'buy') { this._buy(item); return; }
          this._onItemClick(item);
        });
        sec.appendChild(btn);
        this._art.add(btn.querySelector('canvas'), 'shop|' + item.id, art => spritePicture(c => this._drawThumb(c, item), art));
        yield;
      }
    }

    // Reset
    const footer = document.createElement('div');
    footer.className = 'shop-footer';
    const resetBtn = document.createElement('button');
    resetBtn.className = 'btn btn-warn';
    resetBtn.textContent = 'Začít hlavní hru znovu';
    resetBtn.addEventListener('click', () => {
      if (confirm('Začít hlavní hru znovu? Smažou se mince, hvězdičky, album a oblečky.')) {
        resetProgress();
        location.reload();
      }
    });
    footer.appendChild(resetBtn);
    list.appendChild(footer);

    // what the costume does
    const sel = SHOP_ITEMS.find(i => i.id === this._sel);
    const worn = SHOP_ITEMS.find(i => i.id === p.equipped.costume);
    const shown = sel || worn;
    this._cap.textContent = shown ? (shown.perk ? `${shown.name}: ${shown.perk}` : shown.name) : 'Tvůj křeček';
    this._renderBuyBar(sel);
    this._previewOutfit = outfitFrom(sel ? { ...p.equipped, [sel.slot]: sel.id } : p.equipped);

    list.scrollTop = scroll;
    const coins = this.el.querySelector('#shop-coins');
    if (coins) coins.textContent = p.coins;
    requestAnimationFrame(() => this._updateCue());
  }

  // Show the "more below" cue until the list is scrolled to its end
  _updateCue() {
    const l = this._list;
    if (!l || !this._cue) return;
    this._listTop = l.scrollTop;
    const more = l.scrollHeight - this._listTop - l.clientHeight > 12;
    this._cue.parentElement.classList.toggle('has-more', more);
  }

  _renderBuyBar(sel) {
    const bar = this._bar;
    if (!bar) return;
    bar.innerHTML = '';
    bar.classList.toggle('on', !!sel);
    if (!sel) return;
    const p = this.progress;
    const buy = document.createElement('button');
    buy.id = 'btn-shop-buy';
    if (p.coins >= sel.price) {
      buy.className = 'shop-buy';
      buy.innerHTML = `Koupit za ${icon('coin', 20)}<b>${sel.price}</b>`;
      buy.addEventListener('click', () => this._buy(sel));
    } else {
      buy.className = 'shop-buy poor';
      buy.disabled = true;
      buy.innerHTML = `Chybí ${icon('coin', 20)}<b>${sel.price - p.coins}</b>`;
    }
    const cancel = document.createElement('button');
    cancel.id = 'btn-shop-cancel';
    cancel.className = 'shop-cancel';
    cancel.textContent = 'Zpět';
    cancel.addEventListener('click', () => { this._sel = null; this._renderList(); });
    bar.append(buy, cancel);
  }

  _buy(item) {
    const p = this.progress;
    if (p.owned.includes(item.id) || p.coins < item.price) return;
    p.coins -= item.price;
    p.owned.push(item.id);
    p.equipped[item.slot] = item.id;
    this._sel = null;
    saveProgress(p);
    this._renderList();
  }

  _onItemClick(item) {
    const p = this.progress;
    if (!p.owned.includes(item.id)) {
      // Not bought yet: only try it on (tap again to put it back)
      this._sel = this._sel === item.id ? null : item.id;
      this._renderList();
      return;
    }
    this._sel = null;
    if (p.equipped[item.slot] === item.id) {
      delete p.equipped[item.slot];
    } else {
      p.equipped[item.slot] = item.id;
    }
    saveProgress(p);
    this._renderList();
  }

  // Small picture of a hamster wearing just this item
  _drawThumb(c, item) {
    const w = 104, h = 84, dpr = canvasScale();
    c.style.width = w + 'px'; c.style.height = h + 'px';
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    const ctx = c.getContext('2d');
    ctx.scale(dpr, dpr);
    const tall = item.slot === 'hat' || item.slot === 'costume';
    const r = tall ? 25 : 30;
    ctx.translate(w / 2 + (item.slot === 'costume' ? 5 : -1), tall ? h * 0.76 : h * 0.57);
    drawHamster(ctx, VARIANTS[0], r, { outfit: { [item.slot]: item } });
  }

  _drawPreview(t, W, H) {
    const c = this.previewCanvas;
    const dpr = Math.min(1.25, canvasScale());
    if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    }
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // Hamster 3–4× the in-game size; leave head-room for tall hats and wings
    // while trying something on, keep the hamster above the buy bar
    const barH = this._sel ? this._barHeight + 16 : 0;
    const Hs = H - barH;
    const r = Math.min(W / 2.7, Hs / 2.75, 160);
    const cx = W / 2, cy = Hs * 0.5 + r * 0.42;

    // Spotlight + little podium
    const g = ctx.createRadialGradient(cx, cy - r * 0.2, r * 0.2, cx, cy - r * 0.2, r * 1.7);
    g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.72, r * 1.15, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#F9C9D8'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.70, r * 0.8, r * 0.09, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(160,90,110,0.22)'; ctx.fill();

    // Gentle idle bounce
    const hop = Math.abs(Math.sin(t * 2.2)) * r * 0.04;
    const sq = 1 + Math.sin(t * 4.4) * 0.012;
    ctx.translate(cx, cy - hop + r * 0.68);
    ctx.scale(1 / sq, sq);
    ctx.translate(0, -r * 0.68);
    const outfit = this._previewOutfit;
    // shows the outfit from the side, then turns to face us (and has a look around)
    // (big sprites: a pose not painted yet is stood in for by the resting one for a moment)
    const turn = t % 9;
    frameBudget(0);
    if (turn < 5) {
      drawHamster(ctx, VARIANTS[0], r, { outfit, t, blink: (t % 3.6) < 0.13, pose: turn > 3.2 ? 'sniff' : 'idle', k: t * 1.6 });
    } else {
      const fr = r * 0.88;
      ctx.translate(0, r * 0.68 - fr);
      drawHamsterFront(ctx, VARIANTS[0], fr, t, { outfit, seed: false, shadow: false, pose: turn > 6.4 && turn < 8.4 ? 'wash' : 'sit' });
    }
    frameBudget(Infinity);
    pumpSprites(3);
  }
}
