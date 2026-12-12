import { state } from './store.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function num(v) {
  if (v === '' || v == null) return null;
  const n = parseFloat(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

export const fmt = (n, d = 2) => (n == null || Number.isNaN(n) ? '' : Number(n).toLocaleString('de-DE', { maximumFractionDigits: d }));
export const unit = () => state.settings.unit;

/* ---------- Profilbilder ---------- */
const AVA_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
export const validAvatar = (a) => typeof a === 'string' && a.length < 60000 && AVA_RE.test(a);
/** Runder Avatar: Foto, sonst Anfangsbuchstabe */
export function avatarHTML(name, src, cls = '', inner = null) {
  if (validAvatar(src)) return `<span class="avatar has-img ${cls}"><img src="${src}" alt="" draggable="false"></span>`;
  const ch = esc((name || '').trim()[0]?.toUpperCase() || '');
  return `<span class="avatar ${cls}">${ch || inner || '?'}</span>`;
}
export const myAvatar = () => (validAvatar(state.settings.avatar) ? state.settings.avatar : '');

/* ---------- Einheiten pro Übung (kg / lbs) ---------- */
export const LB = 2.20462;
/** Bevorzugte Einheit einer Übung (fällt auf die globale Einheit zurück) */
export const exUnit = (exId) => state.exPrefs?.[exId]?.unit || state.settings.unit;
/** Einheit, in der ein Übungseintrag erfasst wurde */
export const entryUnit = (e) => (e && e.unit) || state.settings.unit;
export function convW(v, from, to) {
  if (v == null || from === to) return v;
  return from === 'lbs' ? v / LB : v * LB;
}
/** Gewicht hübsch runden (kg auf 0,25 / lbs auf 0,5) */
export const roundW = (v, u) => (v == null ? v : u === 'lbs' ? Math.round(v * 2) / 2 : Math.round(v * 4) / 4);
/** Satz mit Gewicht in Zieleinheit (Kopie, nur falls nötig) */
export function setIn(s, from, to = state.settings.unit, round = false) {
  if (!s || from === to) return s;
  const w = num(s.weight);
  if (w == null) return s;
  const c = convW(w, from, to);
  return { ...s, weight: String(round ? roundW(c, to) : c) };
}

export function fmtVol(v) {
  const n = v >= 100000
    ? new Intl.NumberFormat('de-DE', { notation: 'compact', maximumFractionDigits: 1 }).format(v)
    : fmt(Math.round(v), 0);
  return `${n} ${unit()}`;
}

export function fmtDur(ms) {
  const m = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(m / 60);
  return h ? (m % 60 ? `${h} h ${m % 60} min` : `${h} h`) : `${m} min`;
}

export function fmtClock(sec) {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return (h ? `${h}:${String(m).padStart(2, '0')}` : m) + ':' + String(s).padStart(2, '0');
}

export function fmtDate(ts, o = { weekday: 'short', day: 'numeric', month: 'short' }) {
  return new Date(ts).toLocaleDateString('de-DE', o);
}
export const fmtTime = (ts) => new Date(ts).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

export function dayDiff(ts) {
  const d = new Date(ts); d.setHours(0, 0, 0, 0);
  const t = new Date(); t.setHours(0, 0, 0, 0);
  return Math.round((t - d) / 864e5);
}

export function relDay(ts) {
  const diff = dayDiff(ts);
  if (diff === 0) return 'Heute';
  if (diff === 1) return 'Gestern';
  if (diff > 1 && diff < 7) return new Date(ts).toLocaleDateString('de-DE', { weekday: 'long' });
  const sameYear = new Date(ts).getFullYear() === new Date().getFullYear();
  return fmtDate(ts, { weekday: 'short', day: 'numeric', month: 'short', year: sameYear ? undefined : 'numeric' });
}

export function normalize(s) {
  return String(s).toLowerCase()
    .replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss')
    .replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

/* ---------- Icons ---------- */
const P = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  chart: '<path d="M4 20V13M10 20V5M16 20v-9M21 20H3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  more: '<g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></g>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
  flame: '<path d="M12 22c4 0 7-2.8 7-7 0-3.5-2.2-5.6-4-7.5-.6 2-1.6 3-3 3.5.5-3-1-6.5-4-9 0 4-4 6.5-4 11.5C4 18.4 7.6 22 12 22z"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>',
  share: '<path d="M12 3v13M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13M9 7V4h6v3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  arrowDown: '<path d="M12 5v14M5 12l7 7 7-7"/>',
  note: '<path d="M5 4h14v12l-4 4H5z"/><path d="M9 9h6M9 13h4"/>',
  swap: '<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
  scale: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M8 10a5 5 0 0 1 8 0M12 10l1.5-2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  upload: '<path d="M12 15V3M7 8l5-5 5 5M5 21h14"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  sound: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  vibrate: '<rect x="7" y="4" width="10" height="16" rx="2"/><path d="M3 9v6M21 9v6"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  minimize: '<path d="M6 9l6 6 6-6"/>',
  repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  drop: '<path d="M12 3s-6 6.6-6 11a6 6 0 0 0 12 0c0-4.4-6-11-6-11z"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01"/>',
};
export const icon = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;

let logoN = 0;
export const logoMark = (size = 30) => { const id = 'lm' + (logoN++); return `<svg class="logo-mark" width="${size}" height="${size}" viewBox="0 0 512 512" aria-hidden="true"><defs><radialGradient id="${id}b" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#2A241D"/><stop offset="1" stop-color="#0E0C0A"/></radialGradient><radialGradient id="${id}p" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#4A443D"/><stop offset=".55" stop-color="#25211D"/><stop offset="1" stop-color="#121010"/></radialGradient><linearGradient id="${id}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4D58E"/><stop offset=".5" stop-color="#D9A43B"/><stop offset="1" stop-color="#8E6418"/></linearGradient></defs><rect width="512" height="512" rx="120" fill="url(#${id}b)"/><g transform="translate(256 256) scale(1) translate(-256 -256)"><circle cx="256" cy="262" r="214" fill="#000" opacity=".45"/><circle cx="256" cy="256" r="212" fill="url(#${id}p)" stroke="#0A0908" stroke-width="6"/><circle cx="256" cy="256" r="188" fill="none" stroke="#5B544B" stroke-width="2" opacity=".6"/><circle cx="256" cy="256" r="168" fill="none" stroke="url(#${id}m)" stroke-width="16"/><circle cx="256" cy="256" r="146" fill="#1A1714" stroke="#0A0908" stroke-width="4"/><path d="M256 362V200M180 250l76-76 76 76" stroke="#000" stroke-opacity=".5" stroke-width="50" stroke-linecap="butt" stroke-linejoin="miter" fill="none" transform="translate(0 6)"/><path d="M256 362V200M180 250l76-76 76 76" stroke="url(#${id}m)" stroke-width="46" stroke-linecap="butt" stroke-linejoin="miter" fill="none"/><path d="M90 170A190 190 0 0 1 330 70" stroke="#fff" stroke-opacity=".14" stroke-width="10" fill="none" stroke-linecap="round"/></g></svg>`; };

/* ---------- Toast ---------- */
export function toast(msg, opts = {}) {
  const host = document.getElementById('toasts');
  host.querySelectorAll('.toast').forEach((t) => t.remove());
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span>${esc(msg)}</span>${opts.action ? `<button>${esc(opts.action)}</button>` : ''}`;
  if (opts.action) el.querySelector('button').onclick = () => { opts.onAction?.(); el.remove(); };
  host.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, opts.duration || (opts.action ? 6000 : 2600));
}

/* ---------- Modals ---------- */
const stack = [];
export function openSheet(html, { onAction, full = false, onClose, locked = false, cls = '' } = {}) {
  const layer = document.getElementById('layer');
  const wrap = document.createElement('div');
  wrap.className = `modal ${full ? 'full' : ''} ${cls}`;
  wrap.innerHTML = `<div class="backdrop" ${locked ? '' : 'data-close'}></div><div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  layer.appendChild(wrap);
  document.body.classList.add('modal-open');
  requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add('open')));
  let closed = false;
  const close = (v) => {
    if (closed) return; closed = true;
    stack.splice(stack.indexOf(api), 1);
    wrap.classList.remove('open');
    setTimeout(() => { wrap.remove(); if (!stack.length) document.body.classList.remove('modal-open'); }, 280);
    onClose?.(v);
  };
  wrap.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) return close();
    const a = e.target.closest('[data-act]');
    if (a && onAction) onAction(a.dataset.act, a, close, e);
  });
  const api = { el: wrap, close, locked };
  stack.push(api);
  return api;
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && stack.length && !stack[stack.length - 1].locked) stack[stack.length - 1].close();
});

export function actionSheet(title, items) {
  return new Promise((resolve) => {
    const html = `${title ? `<div class="sheet-title">${esc(title)}</div>` : ''}<div class="act-list">${items.map((it, i) =>
      `<button class="act-item ${it.danger ? 'danger' : ''} ${it.on ? 'on' : ''}" data-act="pick" data-i="${i}">${it.icon ? icon(it.icon) : ''}<span>${esc(it.label)}</span>${it.on ? icon('check', 'tick') : ''}</button>`).join('')}</div>
      <button class="btn btn-soft wide" data-close>Abbrechen</button>`;
    openSheet(html, {
      onAction: (act, el, close) => { if (act === 'pick') close(items[+el.dataset.i].value); },
      onClose: (v) => resolve(v),
    });
  });
}

export function confirmDialog(title, text = '', ok = 'OK', danger = false) {
  return new Promise((resolve) => {
    const html = `<div class="dlg"><h3>${esc(title)}</h3>${text ? `<p>${esc(text)}</p>` : ''}
      <button class="btn ${danger ? 'btn-danger-solid' : 'btn-primary'} wide" data-act="ok">${esc(ok)}</button>
      <button class="btn btn-soft wide" data-close>Abbrechen</button></div>`;
    openSheet(html, { onAction: (a, el, close) => a === 'ok' && close(true), onClose: (v) => resolve(!!v) });
  });
}

export function promptDialog(title, { value = '', placeholder = '', type = 'text', inputmode = '', ok = 'Speichern', multiline = false } = {}) {
  return new Promise((resolve) => {
    const field = multiline
      ? `<textarea class="input area" id="pd-in" placeholder="${esc(placeholder)}">${esc(value)}</textarea>`
      : `<input class="input" id="pd-in" type="${type}" ${inputmode ? `inputmode="${inputmode}"` : ''} value="${esc(value)}" placeholder="${esc(placeholder)}" autocomplete="off">`;
    const html = `<form class="dlg" id="pd-form"><h3>${esc(title)}</h3>${field}
      <button class="btn btn-primary wide" type="submit">${esc(ok)}</button>
      <button class="btn btn-soft wide" type="button" data-close>Abbrechen</button></form>`;
    let result = null;
    const s = openSheet(html, { onClose: () => resolve(result) });
    const inp = s.el.querySelector('#pd-in');
    setTimeout(() => { inp.focus(); if (inp.select && type !== 'number') inp.select(); }, 320);
    s.el.querySelector('#pd-form').addEventListener('submit', (e) => { e.preventDefault(); result = inp.value; s.close(); });
  });
}

/* ---------- Confetti ---------- */
export function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas');
  c.className = 'confetti';
  const dpr = Math.min(2, devicePixelRatio || 1);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  document.body.appendChild(c);
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  const colors = [getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#D9A43B', '#EFE6D2', '#B3372B', '#D9A43B', '#8A857B'];
  const parts = Array.from({ length: 140 }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 80, y: innerHeight * 0.35,
    vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4,
    s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
    c: colors[(Math.random() * colors.length) | 0],
  }));
  const t0 = performance.now();
  (function frame(t) {
    g.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of parts) {
      p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore();
    }
    if (t - t0 < 3200) requestAnimationFrame(frame); else c.remove();
  })(t0);
}

export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
