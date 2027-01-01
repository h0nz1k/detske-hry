import { canvasScale, screenAnimation } from './quality.js';
import { MenuArt, spritePicture } from './menu-art.js';
// Shop screen — HTML-based, with a big preview hamster drawn on a canvas
import { SHOP_ITEMS, SLOTS, SLOT_LABELS, COSTUME_SETS, outfitFrom } from './items.js';
import { drawHamster, drawHamsterFront, VARIANTS, frameBudget, pumpSprites } from './hamster.js';
import { saveProgress, resetProgress } from './storage.js';
import { icon } from './icons.js';

const SHOP_PAINT_MS = 12;
// The pictures on the cards: the figure fills about nine tenths of the height. What a hamster with
// each item takes up around its origin, in units of its radius (left, right, top, bottom), measured
// beforehand: from the side for the cards, from the side and the front for the big preview.
const THUMB_H = 130;
const FITS = {
  plain: [[-1, 1.1, -1.03, 0.71], [-0.96, 0.97, -0.99, 1.04]],
  masle_ruzova: [[-1, 1.1, -1.03, 0.71], [-0.96, 0.97, -1.06, 1.04]],
  srdce: [[-1, 1.1, -1.03, 0.71], [-0.96, 0.97, -1.02, 1.04]],
  hvezda: [[-1, 1.1, -1.03, 0.71], [-0.96, 0.97, -1.04, 1.04]],
  cepice: [[-1, 1.1, -1.27, 0.71], [-0.96, 0.97, -1.49, 1.04]],
  korunka: [[-1, 1.1, -1.26, 0.71], [-0.96, 0.97, -1.44, 1.04]],
  klobouk: [[-1, 1.1, -1.53, 0.71], [-0.96, 0.97, -1.76, 1.04]],
  santa: [[-1, 1.1, -1.38, 0.71], [-0.96, 0.97, -1.47, 1.04]],
  klobouk_z: [[-1, 1.1, -1.23, 0.71], [-0.96, 0.97, -1.39, 1.04]],
  bryle_hn: [[-1, 1.1, -1.03, 0.71], [-0.96, 0.97, -0.99, 1.04]],
  bryle_rd: [[-1, 1.1, -1.03, 0.71], [-0.96, 0.97, -0.99, 1.04]],
  sala_hn: [[-1, 1.1, -1.03, 0.71], [-0.96, 0.97, -0.99, 1.04]],
  sala_ce: [[-1, 1.1, -1.03, 0.71], [-0.96, 0.97, -0.99, 1.04]],
  banan: [[-1.39, 1.1, -1.11, 0.71], [-1.27, 1.33, -1.24, 1.04]],
  kuchar: [[-1, 1.1, -1.41, 0.71], [-0.96, 0.97, -1.71, 1.04]],
  cmelak: [[-1, 1.1, -1.34, 0.71], [-1.23, 1.23, -1.36, 1.04]],
  vily: [[-1.21, 1.1, -1.57, 0.71], [-1.36, 1.34, -0.99, 1.04]],
  dino: [[-1.54, 1.1, -1.07, 0.71], [-0.96, 0.97, -1.3, 1.04]],
  super: [[-1.59, 1.1, -1.03, 0.71], [-1.19, 1.19, -0.99, 1.04]],
  santa_k: [[-1, 1.11, -1.38, 0.71], [-0.96, 0.97, -1.47, 1.04]],
  astronaut: [[-1, 1.38, -1.07, 0.71], [-0.98, 0.98, -1.26, 1.04]],
  zahradnik: [[-1, 1.1, -1.27, 0.71], [-1.03, 0.97, -1.34, 1.04]],
  dracek: [[-1.57, 1.1, -1.18, 0.71], [-0.96, 1.46, -1.26, 1.04]],
  veznik: [[-1, 1.14, -1.92, 0.71], [-0.96, 0.97, -2.33, 1.04]],
  rytir: [[-1, 1.1, -1.57, 0.71], [-1.08, 0.97, -1.76, 1.04]],
  kkouzelnik: [[-1.37, 1.1, -1.57, 0.71], [-1.2, 1.2, -1.94, 1.04]],
  panda: [[-1, 1.1, -1.31, 0.71], [-0.96, 0.97, -0.99, 1.04]],
  bublina: [[-1, 1.1, -1.11, 0.71], [-1.08, 0.97, -1.16, 1.04]],
  karamelka: [[-1, 1.1, -1.23, 0.71], [-0.96, 0.97, -1.26, 1.04]],
  dj: [[-1, 1.1, -1.08, 0.71], [-1.09, 1.09, -1.18, 1.04]],
  kometa: [[-2.19, 1.1, -1.32, 0.71], [-0.96, 1.63, -1.34, 1.04]],
  liska: [[-1.72, 1.1, -1.4, 0.71], [-0.96, 1.52, -1.31, 1.04]],
};
function thumbFit(item, w, h) {
  const [L, R, T, B] = (FITS[item.id] || FITS.plain)[0];
  const rH = (h * 0.9) / (B - T), rW = (w - 4) / (R - L);
  // a long tail or trail may run out of the picture a little rather than shrink the hamster
  const r = rH <= rW ? rH : Math.max(rW, Math.min(rH, 54 * w / 158));
  return { r, x: r > rW ? w - 2 - R * r : w / 2 - (L + R) / 2 * r, y: h - (h - (B - T) * r) / 2 - B * r + 1 };
}
// How far the big preview figure reaches around its centre (from the side and from the front),
// so that it can be kept clear of the caption whatever it wears
function previewSpan(outfit) {
  const span = { up: 0, L: 0, R: 0 };
  for (const id of ['plain', ...SLOTS.map(sl => outfit?.[sl]?.id)]) {
    if (!FITS[id]) continue;
    const [a, b] = FITS[id];
    span.up = Math.max(span.up, -a[2], 0.2 - 0.88 * b[2]);
    span.L = Math.min(span.L, a[0], b[0] * 0.88);
    span.R = Math.max(span.R, a[1], b[1] * 0.88);
  }
  span.up += 0.1;
  return span;
}

export class Shop {
  constructor(el, previewCanvas, progress, onClose) {
    this.el = el;
    this.previewCanvas = previewCanvas;
    this.progress = progress;
    this.onClose = onClose;
    this._previewLoop = screenAnimation(previewCanvas, (now, w, h) => this._drawPreview(now / 1000, w, h), 30);
    this._list = null;
    this._sel = null;        // id of an item being tried on (not bought yet)
    this._tabs = [];         // quick jumps at the top of the list: { btn, target }
    this._tabPick = null;    // the jump that was tapped (stays lit until the list is moved by hand)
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
    list.addEventListener('scroll', () => { this._updateCue(); this._updateTabs(); }, { passive: true });
    // moving the list by hand: the lit jump follows the list again
    const byHand = (e) => { if (!e.target.closest('.shop-jump')) this._tabPick = null; };
    for (const ev of ['wheel', 'touchstart', 'pointerdown']) list.addEventListener(ev, byHand, { passive: true });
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

    // quick jumps: with twenty costumes the hats would be a long way down
    const jump = document.createElement('div');
    jump.className = 'shop-jump';
    list.appendChild(jump);
    this._jump = jump;
    this._tabs = [];
    const addJump = (text, target) => {
      const b = document.createElement('button');
      b.className = 'shop-jump-btn';
      b.textContent = text;
      b.addEventListener('click', () => {
        this._tabPick = text; this._updateTabs();
        list.scrollTo({ top: target.offsetTop - jump.offsetHeight - 4, behavior: 'smooth' });
      });
      jump.appendChild(b);
      this._tabs.push({ text, btn: b, target });
    };

    for (const slot of SLOTS) {
      const all = SHOP_ITEMS.filter(i => i.slot === slot);
      if (!all.length) continue;
      const label = document.createElement('h3');
      label.className = 'shop-slot-label';
      label.textContent = SLOT_LABELS[slot];
      list.appendChild(label);
      // the costumes come in sets, each under its own small heading
      const groups = slot === 'costume'
        ? COSTUME_SETS.map(([id, name]) => ({ name, items: all.filter(i => (i.set || 'klasika') === id) })).filter(g => g.items.length)
        : [{ name: null, items: all }];
      if (slot !== 'costume') addJump(SLOT_LABELS[slot], label);

      for (const { name, items } of groups) {
        if (name) {
          const sub = document.createElement('h4');
          sub.className = 'shop-set-label';
          sub.innerHTML = `<span>${name}</span><small>${items.length} kostýmů</small>`;
          list.appendChild(sub);
          addJump(name, sub);
        }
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
            // the price stands on the button; only when the seeds are not enough yet
            // (the button then says how many are missing) a small price tag stays in the corner
            status = poor ? `<span class="item-price" title="Cena">${icon('coin', 16)}${item.price}</span>` : '';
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
          this._art.add(btn.querySelector('canvas'), canvas => `shop|${item.id}|${this._thumbWidth(canvas)}`,
            (art, canvas) => { const w = this._thumbWidth(canvas); return spritePicture(c => this._drawThumb(c, item, w), art); });
          yield;
        }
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
    this._updateTabs();
    requestAnimationFrame(() => this._updateCue());
  }

  // Light up the jump of the part of the list that is on the screen
  _updateTabs() {
    const l = this._list, tabs = this._tabs;
    if (!l || !tabs.length) return;
    const line = l.scrollTop + this._jump.offsetHeight + 12;
    let on = tabs[0];
    for (const tb of tabs) if (tb.target.offsetTop <= line) on = tb;
    on = tabs.find(tb => tb.text === this._tabPick) || on;
    for (const tb of tabs) {
      const act = tb === on;
      if (tb.btn.classList.contains('active') === act) continue;
      tb.btn.classList.toggle('active', act);
      if (act) {
        tb.btn.setAttribute('aria-current', 'true');
        // keep the lit one in sight in the row of jumps
        const j = this._jump, x = tb.btn.offsetLeft - (j.clientWidth - tb.btn.offsetWidth) / 2;
        j.scrollTo({ left: Math.max(0, x), behavior: 'smooth' });
      } else tb.btn.removeAttribute('aria-current');
    }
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

  // The pictures are as wide as the cards let them be
  _thumbWidth(canvas) {
    return Math.max(120, Math.min(170, (canvas.parentElement?.clientWidth || 140) - 8));
  }

  // Small picture of a hamster wearing just this item: as big as the picture lets it be
  _drawThumb(c, item, w = 132) {
    const h = THUMB_H, dpr = canvasScale();
    c.style.width = w + 'px'; c.style.height = h + 'px';
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    const ctx = c.getContext('2d');
    ctx.scale(dpr, dpr);
    const { r, x, y } = thumbFit(item, w, h);
    ctx.translate(x, y);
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
    const outfit = this._previewOutfit;
    // (the block and stage costumes have tails, trails and flags: a little more room around)
    const roomy = outfit && outfit.costume && outfit.costume.set;
    let r = Math.min(W / (roomy ? 3.4 : 2.7), Hs / (roomy ? 3.1 : 2.75), 160);
    let cx = W / 2 + (roomy ? r * 0.2 : 0), cy = Hs * 0.5 + r * (roomy ? 0.6 : 0.42);
    // the caption lies over the top of the canvas: where it reaches above the figure,
    // the figure gets smaller and stands lower, so that a gap stays between them
    const cap = this._cap, span = previewSpan(outfit);
    if (cap && cap.offsetWidth && cap.offsetLeft < cx + span.R * r && cap.offsetLeft + cap.offsetWidth > cx + span.L * r) {
      const top = cap.offsetTop + cap.offsetHeight + 10;
      r = Math.min(r, (Hs - top) / (span.up + 0.95));
      cx = W / 2 + (roomy ? r * 0.2 : 0); cy = Math.max(Hs * 0.5 + r * (roomy ? 0.6 : 0.42), top + span.up * r);
    }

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
