// DOM helpers: element builder, toast, modal dialogs
import { icon } from './icons.js';

export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === false || v == null) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'data') Object.assign(el.dataset, v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

export const ic = name => h('span', { class: 'ico', html: icon(name) });

let toastTimer = 0;
export function toast(msg, ms = 2800) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

export function hideToast() {
  clearTimeout(toastTimer);
  document.getElementById('toast').classList.remove('show');
}

// Shows a modal card; returns a close() function
export function modal(content, { dismiss = true, cls = '' } = {}) {
  const root = document.getElementById('modals');
  const back = h('div', { class: 'modal-back ' + cls });
  const card = h('div', { class: 'modal-card', role: 'dialog', 'aria-modal': 'true' }, content);
  back.append(card);
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    back.remove();
  };
  if (dismiss) back.addEventListener('pointerdown', e => { if (e.target === back) close(); });
  root.append(back);
  return close;
}

export function confirmDlg(text, yes = 'Ano', no = 'Ne') {
  return new Promise(resolve => {
    let close = null;
    const done = v => { close(); resolve(v); };
    close = modal(h('div', { class: 'dlg' },
      h('p', { class: 'dlg-text' }, text),
      h('div', { class: 'dlg-btns' },
        h('button', { class: 'btn btn-soft', id: 'dlg-no', onclick: () => done(false) }, no),
        h('button', { class: 'btn btn-red', id: 'dlg-yes', onclick: () => done(true) }, yes))),
    { dismiss: false });
  });
}

export function textDlg(initial = '', title = 'Napiš svůj text') {
  return new Promise(resolve => {
    let close = null;
    const area = h('textarea', {
      id: 'text-input', rows: '2', maxlength: '80', placeholder: 'Veselé Vánoce!',
      autocomplete: 'off', autocapitalize: 'sentences', spellcheck: 'false',
    });
    area.value = initial;
    const done = v => { close(); resolve(v); };
    close = modal(h('div', { class: 'dlg' },
      h('h3', { class: 'dlg-title' }, title),
      area,
      h('div', { class: 'dlg-btns' },
        h('button', { class: 'btn btn-soft', id: 'text-cancel', onclick: () => done(null) }, 'Zrušit'),
        h('button', { class: 'btn btn-green', id: 'text-ok', onclick: () => done(area.value.trim()) }, 'Hotovo'))),
    { dismiss: false });
    setTimeout(() => { area.focus(); area.select(); }, 30);
  });
}
