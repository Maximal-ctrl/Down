// Aktivitäten: Cardio & Freies (Laufen, Schwimmen, Fußball …). Fürs eigene Tagebuch und zum Posten –
// zählt bewusst NICHT als Training (Wochenziel, Serie und Statistik bleiben beim Krafttraining).
import { state, save, uid } from './store.js';
import { getExercise } from './exercises.js';
import { esc, icon, fmt, num, toast, openSheet, actionSheet, confirmDialog, relDay, fmtTime } from './util.js';
import { openPicker } from './picker.js';
import { refresh } from './nav.js';

export const QUICK = [
  ['Laufen', 'x-joggen', 'run', 9.8], ['Radfahren', 'x-radtour', 'bike', 7.5], ['Schwimmen', 'x-schwimmtraining', 'swim', 8],
  ['Spazieren', 'x-gehen-spaziergang', 'walk', 3.5], ['Wandern', 'x-wanderung', 'walk', 6], ['Fußball', 'x-fussball-spiel', 'ball', 7],
  ['HIIT', 'x-hiit', 'bolt', 8], ['Yoga', 'x-yoga', 'yoga', 3], ['Tanzen', 'x-tanzen-zumba', 'music', 6.5], ['Boxen', 'x-boxen-sandsack', 'bolt', 9],
];
const MET = Object.fromEntries(QUICK.map((q) => [q[1], q[3]]));

/** Körpergewicht für die Kalorien-Schätzung (letzter Eintrag, sonst 75 kg) */
function bodyKg() {
  const last = [...(state.body || [])].sort((a, b) => b.date - a.date)[0];
  const w = num(last?.weight);
  if (!w) return 75;
  return state.settings.unit === 'lbs' ? w / 2.20462 : w;
}
/** Grobe Schätzung: MET × kg × Stunden */
export function kcalOf(a) {
  if (!a.dur) return 0;
  const met = a.met || MET[a.exId] || (/lauf|jogg|sprint/i.test(a.name) ? 9.5 : /rad|cycl|ergo/i.test(a.name) ? 7.5 : /schwimm/i.test(a.name) ? 8 : /geh|spazier/i.test(a.name) ? 3.5 : /yoga|dehn|mobil|pilates/i.test(a.name) ? 3 : 6);
  return Math.round(met * bodyKg() * (a.dur / 60));
}
export function paceOf(a) {
  if (!a.dist || !a.dur) return '';
  const p = a.dur / a.dist; // min/km
  if (/rad|cycl|ergo|bike/i.test(a.name)) return `${fmt((a.dist / a.dur) * 60, 1)} km/h`;
  return `${Math.floor(p)}:${String(Math.round((p % 1) * 60)).padStart(2, '0')} /km`;
}
export const actLine = (a) => [a.dur ? `${a.dur} min` : '', a.dist ? `${fmt(a.dist, 2)} km` : '', paceOf(a), kcalOf(a) ? `≈ ${kcalOf(a)} kcal` : ''].filter(Boolean).join(' · ');

export const sortedActivities = () => [...state.activities].sort((a, b) => b.ts - a.ts);

const toLocal = (ts) => { const d = new Date(ts); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

/** Aktivität eintragen oder bearbeiten */
export function activitySheet(existing = null) {
  const a = existing ? { ...existing } : { name: 'Laufen', exId: 'x-joggen', ts: Date.now(), dur: 30, dist: '', note: '' };
  const chips = () => QUICK.map(([n, id, ic]) => `<button class="act-chip ${a.exId === id ? 'on' : ''}" data-act="ac-q" data-id="${id}" data-n="${esc(n)}">${icon(ic)}<span>${esc(n)}</span></button>`).join('')
    + `<button class="act-chip ${!a.exId ? 'on' : ''}" data-act="ac-free">${icon('edit')}<span>Frei</span></button>
       <button class="act-chip more" data-act="ac-more">${icon('search')}<span>370+ mehr</span></button>`;
  const html = `<div class="sh-top"><b>${existing ? 'Aktivität' : 'Aktivität eintragen'}</b><button class="icon-btn" data-close>${icon('close')}</button></div>
    <p class="fine" style="margin:-8px 0 14px">Cardio, Sport oder einfach Bewegung – fürs Tagebuch. Zählt nicht als Krafttraining.</p>
    <div class="act-chips" id="ac-chips">${chips()}</div>
    <label class="field"><span>Was?</span><input class="input" id="ac-name" maxlength="60" value="${esc(a.name)}" placeholder="z. B. 5 km Lauf am Fluss"></label>
    <div class="row2 tight">
      <label class="field"><span>Dauer (min)</span><input class="input" id="ac-dur" inputmode="numeric" value="${esc(a.dur ?? '')}" placeholder="30"></label>
      <label class="field"><span>Distanz (km)</span><input class="input" id="ac-dist" inputmode="decimal" value="${esc(a.dist ?? '')}" placeholder="optional"></label>
    </div>
    <label class="field"><span>Wann?</span><input class="input" id="ac-ts" type="datetime-local" value="${toLocal(a.ts)}"></label>
    <label class="field"><span>Notiz</span><input class="input" id="ac-note" maxlength="200" value="${esc(a.note || '')}" placeholder="optional"></label>
    <p class="act-est" id="ac-est"></p>
    <button class="btn btn-primary wide lg" data-act="ac-save">${icon('check')} ${existing ? 'Speichern' : 'Eintragen'}</button>
    ${existing ? `<button class="btn btn-ghost wide danger-txt" data-act="ac-del">Löschen</button>` : ''}`;
  const s = openSheet(html, {
    onAction: async (act, el, close) => {
      if (act === 'ac-q') { a.exId = el.dataset.id; a.name = el.dataset.n; sync(); }
      if (act === 'ac-free') { a.exId = ''; a.name = ''; sync(); s.el.querySelector('#ac-name').focus(); }
      if (act === 'ac-more') {
        const [id] = await openPicker({ multi: false, title: 'Aktivität wählen', muscle: 'cardio' });
        if (id) { const ex = getExercise(id); a.exId = id; a.name = ex.name; sync(); }
      }
      if (act === 'ac-del' && await confirmDialog('Aktivität löschen?', '', 'Löschen', true)) {
        state.activities = state.activities.filter((x) => x.id !== existing.id); save(true); close(); refresh();
      }
      if (act === 'ac-save') {
        read();
        if (!a.name.trim()) return toast('Gib der Aktivität einen Namen');
        if (!a.dur && !a.dist) return toast('Dauer oder Distanz eintragen');
        const out = { id: existing?.id || uid(), ts: a.ts, exId: a.exId || '', name: a.name.trim(), dur: a.dur || 0, dist: a.dist || 0, note: a.note.trim() };
        if (existing) Object.assign(state.activities.find((x) => x.id === existing.id), out); else state.activities.push(out);
        save(true); close();
        toast(existing ? 'Gespeichert' : `${out.name} eingetragen`, existing ? {} : { action: 'Posten', onAction: async () => { const { postSheet } = await import('./posts.js'); postSheet(out, 'activity'); } });
        refresh();
      }
    },
  });
  function read() {
    a.name = s.el.querySelector('#ac-name').value;
    a.dur = Math.max(0, Math.round(num(s.el.querySelector('#ac-dur').value) || 0));
    a.dist = Math.max(0, num(s.el.querySelector('#ac-dist').value) || 0);
    a.note = s.el.querySelector('#ac-note').value;
    const t = Date.parse(s.el.querySelector('#ac-ts').value);
    if (t) a.ts = t;
  }
  function sync() {
    s.el.querySelector('#ac-chips').innerHTML = chips();
    s.el.querySelector('#ac-name').value = a.name;
    est();
  }
  function est() { read(); s.el.querySelector('#ac-est').textContent = actLine(a); }
  s.el.addEventListener('input', est);
  est();
}

/** Karte im Verlauf */
export function activityCard(a) {
  const post = state.posts.find((p) => p.activityId === a.id);
  return `<button class="card act-card" data-act="activity" data-id="${esc(a.id)}">
    <span class="act-ic">${icon(QUICK.find((q) => q[1] === a.exId)?.[2] || (a.mob ? 'yoga' : a.mini ? 'bolt' : 'run'))}</span>
    <span class="act-t"><b>${esc(a.name)}</b><small>${[relDay(a.ts), fmtTime(a.ts), esc(actLine(a))].filter(Boolean).join(' · ')}</small></span>
    ${post ? `<span class="badge">${icon('drop')}</span>` : ''}${icon('chev', 'faint')}</button>`;
}

export async function activityMenu(id) {
  const a = state.activities.find((x) => x.id === id);
  if (!a) return;
  const has = state.posts.some((p) => p.activityId === id);
  const v = await actionSheet(a.name, [
    { label: 'Bearbeiten', value: 'edit', icon: 'edit' },
    { label: has ? 'Beitrag bearbeiten' : 'Posten', value: 'post', icon: 'drop' },
    { label: 'Löschen', value: 'del', icon: 'trash', danger: true },
  ]);
  if (v === 'edit') activitySheet(a);
  if (v === 'post') { const { postSheet } = await import('./posts.js'); postSheet(a, 'activity'); }
  if (v === 'del' && await confirmDialog('Aktivität löschen?', '', 'Löschen', true)) {
    state.activities = state.activities.filter((x) => x.id !== id);
    state.posts = state.posts.filter((p) => p.activityId !== id);
    save(true); refresh();
  }
}
