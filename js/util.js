import { logoSVG } from './logo.js';
import { state } from './store.js';
import { miniBody } from './minibody.js';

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
/* ---------- Geräte-Chip & Übungs-Vorschaubild ---------- */
const EQ_TONE = {
  'Maschine': 'r', 'Kabel': 'b', 'Smith-Maschine': 'o', 'Langhantel': 's', 'SZ-Stange': 's', 'Trap Bar': 's', 'Landmine': 's',
  'Kurzhantel': 'g', 'Kettlebell': 'g',
};
/** Kleiner farbiger Chip für das Gerät (wie ein Etikett) */
export const eqChip = (eq) => (eq ? `<span class="eq eq-${EQ_TONE[eq] || 'n'}">${esc(eq)}</span>` : '');
/** Rundes Vorschaubild einer Übung: Anfangsbuchstabe in Muskelfarbe */
export const exThumb = (ex, cls = '') => `<span class="pk-av mb m-${esc(ex.muscle)} ${cls}">${miniBody(ex.muscle, ex.secondary || [])}</span>`;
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

export function fmtVol(v, u = unit()) {
  const n = v >= 100000
    ? new Intl.NumberFormat('de-DE', { notation: 'compact', maximumFractionDigits: 1 }).format(v)
    : fmt(Math.round(v), 0);
  return `${n} ${u}`;
}

export function fmtDur(ms) {
  const m = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(m / 60);
  if (!h && m === 0 && ms > 0) return "< 1 min";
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

/** Für Satzmitte: „heute“/„gestern“ klein, Wochentage & Daten bleiben groß */
export const relDayIn = (ts) => { const r = relDay(ts); return r === 'Heute' || r === 'Gestern' ? r.toLowerCase() : r; };

export function normalize(s) {
  return String(s).toLowerCase()
    .replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss')
    .replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

/* ---------- Icons ---------- */
const P = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  history: '<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6M3.5 4v4h4M12 7.5V12l3 2"/>',
  'chev-down': '<path d="m6 9 6 6 6-6"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4.5h-4.5"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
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
  run: '<circle cx="14.5" cy="4.5" r="2"/><path d="M8 21l3-6 3 2.5V22M6.5 12.5 9 9l4-1 2.5 3.5 3 1M11 15l-1-4.5"/>',
  bike: '<circle cx="5.5" cy="16.5" r="3.5"/><circle cx="18.5" cy="16.5" r="3.5"/><path d="M5.5 16.5 9 9h6l3.5 7.5M9 9l3 7.5h-6.5M13 5h2.5l1 4"/>',
  swim: '<circle cx="16" cy="6" r="2"/><path d="M2 18c1.7 0 1.7-1.2 3.3-1.2S7 18 8.7 18s1.7-1.2 3.3-1.2S13.7 18 15.3 18s1.7-1.2 3.4-1.2S20.3 18 22 18M4 13.5l5.5-4 3 2.5 3-2.5"/>',
  walk: '<circle cx="13" cy="4" r="2"/><path d="M9 21l2.5-7 2.5 3v4M8 11l2.5-3.5 3 .5 2 3.5 2.5 1M11.5 14 10.5 8"/>',
  ball: '<circle cx="12" cy="12" r="9"/><path d="m12 7 4 3-1.5 4.5h-5L8 10zM12 3v4M21 10.5l-5-.5M17.5 19.5l-3-5M6.5 19.5l3-5M3 10.5l5-.5"/>',
  yoga: '<circle cx="12" cy="4.5" r="2"/><path d="M4 20h16M7 20l5-4 5 4M12 16V8M5 11l7-2 7 2"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  heart: '<path d="M12 20.5s-7.5-4.6-9.2-9.3C1.7 8 3.6 4.5 7.1 4.5c2 0 3.4 1.1 4.9 3 1.5-1.9 2.9-3 4.9-3 3.5 0 5.4 3.5 4.3 6.7-1.7 4.7-9.2 9.3-9.2 9.3z"/>',
  snow: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 2.5L15 4M9 20l3-2.5 3 2.5M4 10.5l3.8.7-1.3 3.6M20 13.5l-3.8-.7 1.3-3.6M4.5 13.6l3.5-.7-1.3-3.6M19.5 10.4 16 11.1l1.3 3.6"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20.5a2 2 0 0 0 4 0"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.6 3.4-5.5 6.5-5.5s5.5 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.8"/><path d="M16.5 14.6c2.6.2 4.2 1.9 5 5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  archive: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8M10 12h4"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  circuit: '<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4"/><path d="M12 8v4l2.5 2"/>',
  'user-plus': '<circle cx="9.5" cy="8" r="3.5"/><path d="M3 20c1-3.6 3.4-5.5 6.5-5.5S15 16.4 16 20M19 8v6M16 11h6"/>',
};
export const icon = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;

export const logoMark = (size = 30) => logoSVG({ size });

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

export const isStandalone = () => !!window.DownAndroid || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const isAndroid = () => /android/i.test(navigator.userAgent);
/** Stabiler Download-Link der Android-App (immer die neueste Version) */
export const APK_URL = new URL('download/Down.apk', location.href.split('#')[0]).href;
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
