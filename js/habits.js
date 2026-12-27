// Gewohnheiten – privat, nur für dich. Punkte-Raster je Gewohnheit, Serien mit Nachsicht
// („nie zweimal hintereinander verpassen“), Mengen-Ziele, Pause-Tage, Notizen, Erinnerungen.
// Daten: state.habits + state.habitLog (Einträge {id: "<habit>|YYYY-MM-DD", v, note}); v = -1 heißt Pause.
import { state, save, uid } from './store.js';
import { esc, icon, toast, openSheet, actionSheet, confirmDialog, fmt } from './util.js';

export const COLORS = ['#D9A43B', '#E0362C', '#3FA96B', '#22A6A0', '#3B82F6', '#8B5CF6', '#F07A2B', '#E0558F', '#9AA0A6'];
const ICONS = ['✨', '💧', '💪', '🏃', '🚶', '🧘', '😴', '🥩', '🥗', '🍎', '💊', '☀️', '❄️', '📖', '🧠', '✍️', '🎯', '🚭', '🍬', '🍺', '📵', '🦷', '🛏️', '🚴', '🏊', '🧴', '🌳', '🙏', '🔥'];
const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

export const SUGGEST = [
  { name: 'Wasser trinken', icon: '💧', color: '#3B82F6', kind: 'count', target: 8, unit: 'Gläser', desc: 'Über den Tag verteilt' },
  { name: 'Training', icon: '💪', color: '#D9A43B', auto: 'workout', mode: 'week', perWeek: 3, desc: 'Hakt sich selbst ab, wenn du trainierst' },
  { name: 'Tagebuch', icon: '📓', color: '#C9A227', auto: 'journal', desc: 'Hakt sich selbst ab, wenn du ins Tagebuch schreibst' },
  { name: '10 Minuten zu Hause', icon: '🏠', color: '#22A6A0', auto: 'mini', desc: 'Hakt sich nach jeder Home- oder Mobilitäts-Einheit ab' },
  { name: 'Cardio & Bewegung', icon: '🏃', color: '#3FA96B', auto: 'cardio', mode: 'week', perWeek: 2, desc: 'Zählt deine Cardio-Einträge' },
  { name: '10.000 Schritte', icon: '🚶', color: '#22A6A0' },
  { name: '7+ Stunden Schlaf', icon: '😴', color: '#8B5CF6' },
  { name: 'Proteinziel', icon: '🥩', color: '#E0362C', desc: 'z. B. 2 g pro kg Körpergewicht' },
  { name: 'Dehnen & Mobility', icon: '🧘', color: '#22A6A0', desc: '10 Minuten reichen' },
  { name: 'Kreatin', icon: '💊', color: '#9AA0A6', desc: '3–5 g täglich' },
  { name: 'Kein Zucker', icon: '🍬', color: '#E0558F', quit: true },
  { name: 'Kein Alkohol', icon: '🍺', color: '#F07A2B', quit: true },
  { name: 'Kein Handy im Bett', icon: '📵', color: '#8B5CF6', quit: true },
  { name: 'Lesen', icon: '📖', color: '#D9A43B', desc: '10 Seiten' },
  { name: 'Meditation', icon: '🧠', color: '#3B82F6', desc: '5 Minuten Ruhe' },
  { name: 'Kalt duschen', icon: '❄️', color: '#22A6A0' },
  { name: 'Gemüse zu jeder Mahlzeit', icon: '🥗', color: '#3FA96B' },
];

/* ---------- Datum ---------- */
const pad = (n) => String(n).padStart(2, '0');
export const dk = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const day0 = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const wd = (d) => (d.getDay() + 6) % 7; // Mo = 0
const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };

/* ---------- Zugriff ---------- */
export const habits = () => (state.habits || []).filter((h) => !h.archived).sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.created - b.created);
let logMap = null, autoSets = null;
function idx() {
  if (!logMap) logMap = new Map((state.habitLog || []).map((e) => [e.id, e]));
  if (!autoSets) {
    const w = new Map(), c = new Map();
    for (const x of state.workouts) { const k = dk(x.start); w.set(k, (w.get(k) || 0) + 1); }
    for (const x of state.activities || []) if (!x.mob) { const k = dk(x.ts); c.set(k, (c.get(k) || 0) + 1); }
    const j = new Map();
    for (const x of state.journal || []) if (x.mood || x.text || x.photo) j.set(x.id, 1);
    const m = new Map(); // 10-Minuten-Einheiten: Programme + einzelne Einheiten
    for (const p of state.programs || []) for (const t of Object.values(p.done || {})) m.set(dk(t), 1);
    for (const x of state.activities || []) if (x.mini) m.set(dk(x.ts), 1);
    autoSets = { workout: w, cardio: c, journal: j, mini: m };
  }
}
export const invalidate = () => { logMap = null; autoSets = null; };
const ent = (h, k) => { idx(); return logMap.get(`${h.id}|${k}`); };
const target = (h) => (h.kind === 'count' ? Math.max(1, h.target || 1) : 1);
export function val(h, k) {
  if (h.auto) { idx(); return autoSets[h.auto]?.get(k) || 0; }
  const e = ent(h, k);
  return e && e.v > 0 ? e.v : 0;
}
export const done = (h, k) => val(h, k) >= target(h);
const skipped = (h, k) => !h.auto && ent(h, k)?.v === -1;
const due = (h, d) => (h.mode === 'week' ? true : (h.days || ALL_DAYS).includes(wd(d)));
const started = (h) => day0(h.created || Date.now());

function setEntry(h, k, patch) {
  state.habitLog ||= [];
  const id = `${h.id}|${k}`;
  let e = state.habitLog.find((x) => x.id === id);
  if (!e) { e = { id, v: 0 }; state.habitLog.push(e); }
  Object.assign(e, patch);
  if (!e.v && !e.note) state.habitLog.splice(state.habitLog.indexOf(e), 1);
  invalidate();
  save();
  pushReminders();
}

/* ---------- Statistik ---------- */
/** Serie mit Nachsicht: ein einzelner verpasster Tag bricht sie nicht – zwei hintereinander schon */
export function streak(h) {
  const today = day0();
  if (h.mode === 'week') {
    let s = 0;
    const ws = addDays(today, -wd(today));
    for (let i = 0; i < 104; i++) {
      const a = addDays(ws, -7 * i);
      if (a < addDays(started(h), -6)) break;
      let n = 0;
      for (let j = 0; j < 7; j++) if (done(h, dk(addDays(a, j)))) n++;
      if (n >= (h.perWeek || 1)) s++; else if (i > 0) break;
    }
    return { n: s, unit: s === 1 ? 'Woche' : 'Wochen' };
  }
  let s = 0, miss = 0;
  for (let i = 0; i < 730; i++) {
    const d = addDays(today, -i);
    if (d < started(h)) break;
    const k = dk(d);
    if (!due(h, d) || skipped(h, k)) continue;
    if (done(h, k)) { s++; miss = 0; } else if (i === 0) continue; else if (++miss >= 2) break;
  }
  return { n: s, unit: s === 1 ? 'Tag' : 'Tage' };
}
function bestStreak(h) {
  let best = 0, s = 0, miss = 0;
  for (let d = started(h), end = day0(); d <= end; d = addDays(d, 1)) {
    const k = dk(d);
    if (!due(h, d) || skipped(h, k)) continue;
    if (done(h, k)) { s++; miss = 0; best = Math.max(best, s); } else if (++miss >= 2) { s = 0; }
  }
  return best;
}
function rate(h, days = 30) {
  let ok = 0, all = 0;
  for (let i = 0; i < days; i++) {
    const d = addDays(day0(), -i);
    if (d < started(h)) break;
    const k = dk(d);
    if (h.mode !== 'week' && (!due(h, d) || skipped(h, k))) continue;
    if (i === 0 && !done(h, k)) continue;
    all++; if (done(h, k)) ok++;
  }
  if (h.mode === 'week') { const weeks = Math.max(1, Math.round(all / 7)); return Math.min(100, Math.round((ok / ((h.perWeek || 1) * weeks)) * 100)); }
  return all ? Math.round((ok / all) * 100) : 0;
}
function total(h) {
  if (h.auto) { idx(); let n = 0; for (const [k, v] of autoSets[h.auto]) if (fromKey(k) >= started(h) && v) n++; return n; }
  return (state.habitLog || []).filter((e) => e.id.startsWith(h.id + '|') && e.v >= target(h)).length;
}
const weekCount = (h) => { const a = addDays(day0(), -wd(day0())); let n = 0; for (let j = 0; j < 7; j++) if (done(h, dk(addDays(a, j)))) n++; return n; };

/** Für „Heute“: fällige Gewohnheiten und wie viele erledigt sind */
export function todaySummary() {
  const t = day0(), k = dk(t);
  const list = habits().filter((h) => (h.mode === 'week' ? weekCount(h) < (h.perWeek || 1) || done(h, k) : due(h, t)) && !skipped(h, k));
  return { list, n: list.filter((h) => done(h, k)).length, all: list.length };
}

/* ---------- Darstellung ---------- */
const WEEKS = 20;
/** Punkte-Raster: Spalten = Wochen, Zeilen = Mo–So */
function grid(h, weeks = WEEKS, tap = false) {
  const today = day0();
  const start = addDays(today, -wd(today) - 7 * (weeks - 1));
  const tg = target(h);
  let cells = '';
  for (let i = 0; i < weeks * 7; i++) {
    const d = addDays(start, i), k = dk(d);
    if (d > today) { cells += '<i class="f"></i>'; continue; }
    const v = val(h, k), sk = skipped(h, k);
    const lvl = v >= tg ? 4 : v > 0 ? Math.max(1, Math.min(3, Math.ceil((v / tg) * 3))) : 0;
    const off = h.mode !== 'week' && !due(h, d);
    cells += `<i class="l${lvl}${sk ? ' sk' : ''}${off ? ' off' : ''}${k === dk(today) ? ' t' : ''}"${tap ? ` data-act="hb-day" data-d="${k}"` : ''}></i>`;
  }
  return `<div class="hb-grid" style="--c:${esc(h.color)};--w:${weeks}">${cells}</div>`;
}
function checkBtn(h) {
  const k = dk(), v = val(h, k), tg = target(h), ok = v >= tg;
  if (h.kind === 'count') {
    const p = Math.min(1, v / tg), C = 2 * Math.PI * 15;
    return `<button class="hb-check ring ${ok ? 'on' : ''}" data-act="hb-tap" data-id="${h.id}" aria-label="${esc(h.name)}: ${v} von ${tg}" style="--c:${esc(h.color)}">
      <svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" class="bg"/><circle cx="18" cy="18" r="15" class="fg" stroke-dasharray="${(C * p).toFixed(1)} ${C.toFixed(1)}"/></svg>
      ${ok ? icon('check') : `<b>${v}</b>`}</button>`;
  }
  return `<button class="hb-check ${ok ? 'on' : ''} ${h.auto ? 'auto' : ''}" data-act="hb-tap" data-id="${h.id}" aria-pressed="${ok}" aria-label="${esc(h.name)} ${ok ? 'erledigt' : 'abhaken'}" style="--c:${esc(h.color)}">${icon('check')}</button>`;
}
/** Kleiner Abhak-Knopf mit Emoji (für Heute) */
export function habitChip(h) {
  const k = dk(), v = val(h, k), ok = v >= target(h);
  return `<button class="hb-chipbtn ${ok ? 'on' : ''}" data-act="hb-tap" data-id="${h.id}" aria-pressed="${ok}" aria-label="${esc(h.name)} ${ok ? 'erledigt' : 'abhaken'}" style="--c:${esc(h.color)}"><span>${esc(h.icon || '•')}</span><small>${esc(h.name)}</small></button>`;
}
function sub(h) {
  const parts = [];
  if (h.when) parts.push(esc(h.when));
  else if (h.desc) parts.push(esc(h.desc));
  if (h.kind === 'count') parts.push(`${fmt(val(h, dk()))}/${target(h)} ${esc(h.unit || '')}`.trim());
  if (h.mode === 'week') parts.push(`${weekCount(h)}/${h.perWeek || 1} diese Woche`);
  else if ((h.days || ALL_DAYS).length < 7) parts.push((h.days || []).map((i) => WD[i]).join(' '));
  if (h.remind) parts.push(`🔔 ${esc(h.remind)}`);
  return parts.join(' · ');
}
function card(h) {
  const s = streak(h);
  return `<article class="hb-card" style="--c:${esc(h.color)}">
    <div class="hb-top" data-act="hb-open" data-id="${h.id}">
      <span class="hb-ic">${esc(h.icon || '✓')}</span>
      <span class="hb-t"><b>${esc(h.name)}${h.quit ? ' <em>abgewöhnen</em>' : ''}</b><small>${sub(h)}</small></span>
    </div>
    ${checkBtn(h)}
    <div class="hb-gwrap" data-act="hb-open" data-id="${h.id}">${grid(h)}</div>
    <div class="hb-foot"><span class="hb-streak ${s.n ? 'on' : ''}">${icon('flame')} ${s.n} ${s.unit}</span><span>${rate(h)} % in 30 Tagen</span></div>
  </article>`;
}
function row(h) {
  const t = day0(), a = addDays(t, -wd(t));
  return `<article class="hb-row" style="--c:${esc(h.color)}">
    <span class="hb-ic" data-act="hb-open" data-id="${h.id}">${esc(h.icon || '✓')}</span>
    <span class="hb-t" data-act="hb-open" data-id="${h.id}"><b>${esc(h.name)}</b><span class="hb-week">${WD.map((n, j) => { const d = addDays(a, j), k = dk(d); return `<i class="${done(h, k) ? 'on' : ''} ${skipped(h, k) ? 'sk' : ''} ${k === dk(t) ? 't' : ''} ${d > t ? 'f' : ''}">${n[0]}</i>`; }).join('')}</span></span>
    ${checkBtn(h)}
  </article>`;
}

let view = localStorage.getItem('down:hbView') || 'cards';
export function habitsPane() {
  const hs = habits();
  if (!hs.length) {
    return `<section class="card hb-empty">
      <div class="hb-hero">${['#D9A43B', '#3B82F6', '#3FA96B'].map((c, i) => `<div class="hb-grid demo" style="--c:${c};--w:26">${Array.from({ length: 182 }, (_, j) => `<i class="l${(j * 7 + i * 13) % 11 > 3 + i + (j < 60 ? 3 : 0) ? 4 : (j % 5 === 0 ? 2 : 0)}"></i>`).join('')}</div>`).join('')}</div>
      <h3>Kleine Dinge, jeden Tag.</h3>
      <p>Wasser, Schlaf, Dehnen, kein Zucker – hak ab, was dir wichtig ist. Jede Gewohnheit bekommt ihr eigenes Punkte-Raster. Privat, nur für dich.</p>
      <button class="btn btn-primary wide" data-act="hb-new">${icon('plus')} Erste Gewohnheit</button>
    </section>
    <h2 class="sec">Beliebt</h2>
    <div class="hb-sugg">${SUGGEST.slice(0, 8).map((s, i) => `<button class="hb-chip" data-act="hb-sugg" data-i="${i}" style="--c:${s.color}"><span>${s.icon}</span>${esc(s.name)}</button>`).join('')}</div>`;
  }
  const sm = todaySummary();
  const p = sm.all ? sm.n / sm.all : 0;
  const line = !sm.all ? 'Heute ist nichts fällig. Genieß es.' : sm.n === sm.all ? 'Alles erledigt. Genau so baut man sich auf.' : sm.n === 0 ? 'Ein Haken reicht für den Anfang.' : `Noch ${sm.all - sm.n} – du bist dran.`;
  return `<section class="hb-head">
      <div class="hb-ring" style="--p:${p}"><b>${sm.n}</b><small>von ${sm.all}</small></div>
      <div class="hb-hl"><div class="eyebrow">Heute</div><p>${line}</p>
        <div class="hb-tools"><div class="seg sm" role="tablist"><button data-act="hb-view" data-v="cards" class="${view === 'cards' ? 'on' : ''}" aria-label="Raster">${icon('grid')}</button><button data-act="hb-view" data-v="list" class="${view === 'list' ? 'on' : ''}" aria-label="Liste">${icon('list')}</button></div>
        <button class="btn btn-soft sm" data-act="hb-new">${icon('plus')} Neu</button></div></div>
    </section>
    <div class="hb-list ${view}">${hs.map(view === 'list' ? row : card).join('')}</div>
    <p class="fine center hb-private">${icon('lock')} Privat – nur du siehst deine Gewohnheiten. Ein verpasster Tag bricht keine Serie, erst zwei hintereinander.</p>`;
}

/* ---------- Bearbeiten ---------- */
function editor(h0 = {}, onSaved) {
  const isNew = !h0.id;
  const h = { name: '', desc: '', icon: '✨', color: COLORS[0], kind: 'check', target: 8, unit: '', mode: 'days', days: [...ALL_DAYS], perWeek: 3, remind: '', when: '', quit: false, ...structuredClone(h0) };
  const html = () => `<div class="hb-ed">
    <div class="sheet-title">${isNew ? 'Neue Gewohnheit' : 'Gewohnheit bearbeiten'}</div>
    ${isNew ? `<div class="hb-sugg mini">${SUGGEST.map((s, i) => `<button class="hb-chip" data-act="ed-sugg" data-i="${i}" style="--c:${s.color}"><span>${s.icon}</span>${esc(s.name)}</button>`).join('')}</div>` : ''}
    <div class="hb-prev" style="--c:${esc(h.color)}"><span class="hb-ic big">${esc(h.icon)}</span>${grid({ ...h, id: '_', created: Date.now() - 864e5 * 60 }, 12)}</div>
    <label class="field"><span>Name</span><input class="input" id="hb-name" value="${esc(h.name)}" placeholder="z. B. Wasser trinken" maxlength="40" autocomplete="off"></label>
    <label class="field"><span>Wann & wo? <small>macht es leichter</small></span><input class="input" id="hb-when" value="${esc(h.when)}" placeholder="z. B. Nach dem Aufstehen, in der Küche" maxlength="60" autocomplete="off"></label>
    <div class="field"><span>Symbol</span><div class="hb-icons">${ICONS.map((ic) => `<button data-act="ed-icon" data-v="${ic}" class="${ic === h.icon ? 'on' : ''}">${ic}</button>`).join('')}</div></div>
    <div class="field"><span>Farbe</span><div class="hb-colors">${COLORS.map((c) => `<button data-act="ed-color" data-v="${c}" class="${c === h.color ? 'on' : ''}" style="--c:${c}" aria-label="Farbe"></button>`).join('')}</div></div>
    ${h.auto ? `<p class="fine">${icon('info')} ${h.auto === 'workout' ? 'Hakt sich automatisch ab, sobald du ein Training speicherst.' : h.auto === 'journal' ? 'Hakt sich automatisch ab, sobald du im Kalender ins Tagebuch schreibst.' : h.auto === 'mini' ? 'Hakt sich automatisch ab, sobald du eine Home- oder Mobilitäts-Einheit beendest.' : 'Hakt sich automatisch ab, sobald du Cardio einträgst.'}</p>` : `
    <div class="field"><span>Art</span><div class="seg"><button data-act="ed-quit" data-v="0" class="${!h.quit ? 'on' : ''}">Aufbauen</button><button data-act="ed-quit" data-v="1" class="${h.quit ? 'on' : ''}">Abgewöhnen</button></div></div>
    <div class="field"><span>Abhaken</span><div class="seg"><button data-act="ed-kind" data-v="check" class="${h.kind === 'check' ? 'on' : ''}">Einmal am Tag</button><button data-act="ed-kind" data-v="count" class="${h.kind === 'count' ? 'on' : ''}">Mit Ziel-Menge</button></div></div>
    ${h.kind === 'count' ? `<div class="row2 tight"><label class="field"><span>Ziel pro Tag</span><input class="input" id="hb-target" inputmode="numeric" value="${esc(h.target)}"></label><label class="field"><span>Einheit</span><input class="input" id="hb-unit" value="${esc(h.unit)}" placeholder="Gläser, Seiten …" maxlength="14"></label></div>` : ''}`}
    <div class="field"><span>Wie oft?</span><div class="seg"><button data-act="ed-mode" data-v="days" class="${h.mode !== 'week' ? 'on' : ''}">Feste Tage</button><button data-act="ed-mode" data-v="week" class="${h.mode === 'week' ? 'on' : ''}">X-mal pro Woche</button></div>
      ${h.mode === 'week' ? `<div class="hb-days">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<button data-act="ed-pw" data-v="${n}" class="${n === h.perWeek ? 'on' : ''}">${n}×</button>`).join('')}</div>`
        : `<div class="hb-days">${WD.map((n, i) => `<button data-act="ed-day" data-v="${i}" class="${h.days.includes(i) ? 'on' : ''}">${n}</button>`).join('')}</div>`}</div>
    <div class="field"><span>Erinnerung</span><div class="hb-rem"><input class="input" type="time" id="hb-remind" value="${esc(h.remind)}" step="900"><button class="btn btn-soft sm" data-act="ed-norem" ${h.remind ? '' : 'hidden'}>Aus</button></div><small class="fine">Nur an fälligen Tagen – und nur, wenn noch nicht abgehakt.</small></div>
    <button class="btn btn-primary wide" data-act="ed-save">${icon('check')} Speichern</button>
    ${isNew ? '' : `<div class="row2 tight"><button class="btn btn-soft" data-act="ed-archive">${icon('archive')} Archivieren</button><button class="btn btn-danger-soft" data-act="ed-del">${icon('trash')} Löschen</button></div>`}
  </div>`;
  const read = (el) => {
    const q = (s) => el.querySelector(s);
    if (q('#hb-name')) h.name = q('#hb-name').value.trim();
    if (q('#hb-when')) h.when = q('#hb-when').value.trim();
    if (q('#hb-target')) h.target = Math.max(1, Math.min(999, parseInt(q('#hb-target').value, 10) || 1));
    if (q('#hb-unit')) h.unit = q('#hb-unit').value.trim();
    if (q('#hb-remind')) h.remind = q('#hb-remind').value || '';
  };
  const s = openSheet(html(), {
    cls: 'hb-sheet',
    onAction: async (a, el, close) => {
      read(s.el);
      const v = el.dataset.v;
      if (a === 'ed-sugg') { const t = SUGGEST[+el.dataset.i]; Object.assign(h, { desc: '', kind: 'check', mode: 'days', quit: false, auto: '', ...t, days: [...ALL_DAYS] }); }
      else if (a === 'ed-icon') h.icon = v;
      else if (a === 'ed-color') h.color = v;
      else if (a === 'ed-quit') h.quit = v === '1';
      else if (a === 'ed-kind') h.kind = v;
      else if (a === 'ed-mode') h.mode = v;
      else if (a === 'ed-pw') h.perWeek = +v;
      else if (a === 'ed-day') { const i = +v; h.days = h.days.includes(i) ? h.days.filter((x) => x !== i) : [...h.days, i].sort(); if (!h.days.length) h.days = [i]; }
      else if (a === 'ed-norem') h.remind = '';
      else if (a === 'ed-save') {
        if (!h.name) { s.el.querySelector('#hb-name').focus(); return toast('Gib der Gewohnheit einen Namen'); }
        state.habits ||= [];
        if (isNew) state.habits.push({ ...h, id: uid(), created: day0().getTime(), order: state.habits.length });
        else Object.assign(state.habits.find((x) => x.id === h.id), h);
        invalidate(); save(true); close();
        toast(isNew ? `„${h.name}“ angelegt – los geht's` : 'Gespeichert');
        if (h.remind) ensureNotify();
        pushReminders();
        return onSaved?.();
      } else if (a === 'ed-archive') {
        Object.assign(state.habits.find((x) => x.id === h.id), { archived: true });
        save(true); close(); pushReminders(); toast('Archiviert – Daten bleiben erhalten'); return onSaved?.();
      } else if (a === 'ed-del') {
        if (!(await confirmDialog(`„${h.name}“ löschen?`, 'Alle Haken und Notizen dieser Gewohnheit werden gelöscht.', 'Löschen', true))) return;
        state.habits = state.habits.filter((x) => x.id !== h.id);
        state.habitLog = (state.habitLog || []).filter((e) => !e.id.startsWith(h.id + '|'));
        invalidate(); save(true); close(); pushReminders(); toast('Gelöscht'); return onSaved?.();
      } else return;
      const y = s.el.querySelector('.sheet').scrollTop;
      s.el.querySelector('.sheet').innerHTML = html();
      s.el.querySelector('.sheet').scrollTop = y;
    },
  });
  s.el.addEventListener('input', (e) => { if (e.target.id === 'hb-remind') s.el.querySelector('[data-act="ed-norem"]')?.removeAttribute('hidden'); });
}

/* ---------- Detail ---------- */
function monthBars(h) {
  const out = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const m = new Date(now.getFullYear(), now.getMonth() - i, 1), days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    let n = 0;
    for (let d = 1; d <= days; d++) if (done(h, dk(new Date(m.getFullYear(), m.getMonth(), d)))) n++;
    out.push([m.toLocaleDateString('de-DE', { month: 'short' }).replace('.', ''), n]);
  }
  const max = Math.max(1, ...out.map((x) => x[1]));
  return `<div class="hb-bars">${out.map(([l, n]) => `<div><i style="height:${Math.round((n / max) * 100)}%"></i><b>${n}</b><small>${l}</small></div>`).join('')}</div>`;
}
function notes(h) {
  const ns = (state.habitLog || []).filter((e) => e.id.startsWith(h.id + '|') && e.note).sort((a, b) => (a.id < b.id ? 1 : -1)).slice(0, 12);
  return ns.length ? `<h3 class="exv-h">Notizen</h3><div class="hb-notes">${ns.map((e) => { const k = e.id.split('|')[1]; return `<button data-act="hb-day" data-d="${k}"><small>${fromKey(k).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' })}</small><span>${esc(e.note)}</span></button>`; }).join('')}</div>` : '';
}
export function openHabit(id, refresh) {
  const h = (state.habits || []).find((x) => x.id === id);
  if (!h) return;
  const html = () => {
    const s = streak(h);
    return `<div class="hb-detail" style="--c:${esc(h.color)}">
      <div class="hb-dh"><span class="hb-ic big">${esc(h.icon)}</span><div><b>${esc(h.name)}</b><small>${sub(h) || (h.quit ? 'Abgewöhnen' : 'Aufbauen')}</small></div>${checkBtn(h)}</div>
      <div class="hb-big">${grid(h, 26, !h.auto)}</div>
      <p class="fine center">${h.auto ? 'Wird automatisch aus deinem Verlauf gefüllt.' : 'Tippe auf einen Tag zum Nachtragen, Pausieren oder für eine Notiz.'}</p>
      <div class="hb-stats">
        <div><b>${s.n}</b><small>Serie (${s.unit})</small></div>
        <div><b>${bestStreak(h)}</b><small>Beste Serie</small></div>
        <div><b>${rate(h)} %</b><small>Quote 30 T.</small></div>
        <div><b>${total(h)}</b><small>Gesamt</small></div>
      </div>
      <h3 class="exv-h">Pro Monat</h3>${monthBars(h)}
      ${notes(h)}
      <div class="row2 tight" style="margin-top:14px"><button class="btn btn-soft" data-act="hb-edit">${icon('edit')} Bearbeiten</button><button class="btn btn-soft" data-close>Fertig</button></div>
    </div>`;
  };
  const s = openSheet(html(), {
    full: true, cls: 'hb-sheet',
    onAction: (a, el, close) => {
      if (a === 'hb-tap') { tap(h, () => { s.el.querySelector('.sheet').innerHTML = html(); refresh?.(); }); }
      else if (a === 'hb-day') return dayEditor(h, el.dataset.d, () => { s.el.querySelector('.sheet').innerHTML = html(); refresh?.(); });
      else if (a === 'hb-edit') { close(); return editor(h, refresh); }
      else return;
      s.el.querySelector('.sheet').innerHTML = html();
      refresh?.();
    },
  });
}
function dayEditor(h, k, after) {
  const e = ent(h, k) || {};
  const d = fromKey(k);
  let v = e.v || 0;
  const html = `<div class="hb-dayed"><div class="sheet-title">${esc(h.icon)} ${esc(h.name)} · ${d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
    ${h.kind === 'count' ? `<div class="hb-step"><button class="icon-btn" data-act="m">−</button><b id="hb-v">${Math.max(0, v)}</b><small>/ ${target(h)} ${esc(h.unit || '')}</small><button class="icon-btn" data-act="p">+</button></div>` : ''}
    <div class="seg hb-st"><button data-act="st" data-v="done" class="${v >= target(h) ? 'on' : ''}">${icon('check')} Erledigt</button><button data-act="st" data-v="skip" class="${v === -1 ? 'on' : ''}">Pause</button><button data-act="st" data-v="open" class="${v === 0 ? 'on' : ''}">Offen</button></div>
    <p class="fine">„Pause“ für Krankheit, Reise oder Ruhetag – die Serie bleibt erhalten.</p>
    <label class="field"><span>Notiz</span><textarea class="input area" id="hb-note" maxlength="280" placeholder="Wie lief's? Was hat geholfen?">${esc(e.note || '')}</textarea></label>
    <button class="btn btn-primary wide" data-act="ok">Speichern</button></div>`;
  const s = openSheet(html, {
    onAction: (a, el, close) => {
      if (a === 'm' || a === 'p') { v = Math.max(0, (v > 0 ? v : 0) + (a === 'p' ? 1 : -1)); s.el.querySelector('#hb-v').textContent = v; }
      else if (a === 'st') { v = el.dataset.v === 'done' ? target(h) : el.dataset.v === 'skip' ? -1 : 0; s.el.querySelectorAll('.hb-st button').forEach((b) => b.classList.toggle('on', b === el)); if (s.el.querySelector('#hb-v')) s.el.querySelector('#hb-v').textContent = Math.max(0, v); }
      else if (a === 'ok') { setEntry(h, k, { v, note: s.el.querySelector('#hb-note').value.trim() }); close(); after?.(); }
    },
  });
}

/* ---------- Abhaken ---------- */
function tap(h, refresh) {
  const k = dk();
  if (h.auto === 'journal') return import('./journal.js').then((m) => m.openDay(dk(), { onChange: () => setTimeout(() => refresh?.(), 50) }));
  if (h.auto === 'mini') return import('./nav.js').then((m) => m.go('/program'));
  if (h.auto) return toast(h.auto === 'workout' ? 'Hakt sich selbst ab – speichere einfach ein Training' : 'Hakt sich selbst ab – trag Cardio ein');
  const v = val(h, k), tg = target(h);
  if (h.kind === 'count') {
    if (v >= tg) { setEntry(h, k, { v: 0 }); toast('Zurückgesetzt'); return; }
    setEntry(h, k, { v: v + 1 });
    if (v + 1 >= tg) celebrate(h);
    return;
  }
  if (v >= tg) { setEntry(h, k, { v: 0 }); return; }
  setEntry(h, k, { v: 1 });
  celebrate(h);
}
function celebrate(h) {
  if (state.settings.vibrate) navigator.vibrate?.([12, 40, 18]);
  const s = streak(h);
  const sm = todaySummary();
  if (sm.all && sm.n === sm.all) toast('Alles für heute erledigt 🔥');
  else if ([3, 7, 14, 21, 30, 50, 66, 100, 200, 365].includes(s.n) && h.mode !== 'week') toast(`${s.n} Tage Serie – ${s.n >= 66 ? 'das ist jetzt ein Teil von dir.' : 'bleib dran.'}`);
}

/* ---------- Aktionen (Verlauf → Gewohnheiten) ---------- */
export const habitActions = (refresh) => ({
  'hb-new': () => editor({}, refresh),
  'hb-sugg': (el) => editor({ ...SUGGEST[+el.dataset.i] }, refresh),
  'hb-open': (el) => openHabit(el.dataset.id, refresh),
  'hb-tap': (el) => {
    const h = state.habits.find((x) => x.id === el.dataset.id);
    if (!h) return;
    tap(h, refresh);
    el.classList.add('pop');
    setTimeout(refresh, 160);
  },
  'hb-view': (el) => { view = el.dataset.v; localStorage.setItem('down:hbView', view); refresh(); },
});

/* ---------- Erinnerungen ---------- */
/** Aus dem 30-Tage-Programm heraus: Gewohnheit „10 Minuten zu Hause“ anlegen oder Uhrzeit ändern */
export function miniReminder(time) {
  state.habits ||= [];
  let h = state.habits.find((x) => x.auto === 'mini' && !x.archived);
  if (!h) {
    const t = SUGGEST.find((x) => x.auto === 'mini');
    h = { ...t, id: uid(), kind: 'check', target: 1, unit: '', mode: 'days', days: [...ALL_DAYS], perWeek: 3, when: '', quit: false, created: day0().getTime(), order: state.habits.length };
    state.habits.push(h);
  }
  h.remind = time || '';
  invalidate(); save(true); pushReminders();
  if (time) ensureNotify();
}
export const miniTime = () => (state.habits || []).find((x) => x.auto === 'mini' && !x.archived)?.remind || '';
async function ensureNotify() {
  try {
    const n = await import('./notify.js');
    if (!n.notifyOn() && n.notifySupported()) {
      if (await confirmDialog('Erinnerungen erlauben?', 'Damit Down dich zur gewählten Uhrzeit an deine Gewohnheit erinnern kann.', 'Erlauben')) await n.enableNotify();
    } else if (!n.notifySupported()) toast(n.inApp() ? 'Für Erinnerungen bitte die neue App-Version laden' : 'Erinnerungen im Browser brauchen ein Konto (Profil → Anmelden)');
  } catch { /* egal */ }
}
/** Erinnerungen weitergeben: Android-App plant lokal, der Server liest sie aus deinem Konto (Zeitzone mitschicken) */
export function pushReminders() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && state.settings.tz !== tz) { state.settings.tz = tz; save(); }
  } catch { /* egal */ }
  const A = window.DownAndroid;
  if (!A?.setHabits) return;
  const k = dk();
  const list = habits().filter((h) => h.remind).map((h) => ({ id: h.id, name: h.name, icon: h.icon, when: h.when || '', time: h.remind, days: h.mode === 'week' ? ALL_DAYS : (h.days || ALL_DAYS), doneToday: done(h, k) || skipped(h, k) }));
  try { A.setHabits(JSON.stringify({ date: k, list })); } catch { /* alte App */ }
}
