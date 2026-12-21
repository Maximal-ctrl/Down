// Privates Tagebuch: pro Tag ein Foto, eine Stimmung und ein paar Zeilen – gekoppelt mit Gewohnheiten und Training.
// Texte & Stimmung synchronisieren mit dem Konto, Fotos bleiben auf diesem Gerät (nie im Feed, nie bei Freunden).
import { state, save } from './store.js';
import { esc, icon, toast, openSheet, confirmDialog } from './util.js';
import { putPhoto, delPhoto, compress, hydratePhotos } from './photos.js';
import { habits, val, done as hbDone, invalidate as hbInvalidate, dk, pushReminders } from './habits.js';

export const MOODS = [
  [1, '😞', 'Mies', '#7B8794'], [2, '😕', 'Naja', '#8E9AAF'], [3, '😐', 'Okay', '#C9A227'], [4, '🙂', 'Gut', '#7FB069'], [5, '😄', 'Super', '#3FA96B'],
];
export const moodOf = (n) => MOODS.find((m) => m[0] === n) || null;

/* Kurze Impulse – positives Schreiben wirkt am beständigsten; wechselt täglich */
const PROMPTS = [
  'Was lief heute gut?', 'Wofür bist du heute dankbar?', 'Was hat dir heute Energie gegeben?', 'Worauf bist du heute stolz?',
  'Was hat dich heute geärgert – und was nimmst du mit?', 'Ein Moment, den du behalten willst?', 'Wie hat sich dein Körper heute angefühlt?',
  'Was machst du morgen ein bisschen besser?', 'Wer hat dir heute gutgetan?', 'Was war heute leichter als gedacht?',
];
export const promptFor = (k) => PROMPTS[[...k].reduce((a, c) => a + c.charCodeAt(0), 0) % PROMPTS.length];

const pad = (n) => String(n).padStart(2, '0');
const keyOf = (d) => dk(d instanceof Date ? d.getTime() : d);
const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };

export const entry = (k) => (state.journal || []).find((e) => e.id === k) || null;
export const hasEntry = (k) => { const e = entry(k); return !!(e && (e.mood || e.text || e.photo)); };

function put(k, patch) {
  state.journal ||= [];
  let e = entry(k);
  if (!e) { e = { id: k }; state.journal.push(e); }
  Object.assign(e, patch, { ts: Date.now() });
  if (!e.mood && !e.text && !e.photo) state.journal.splice(state.journal.indexOf(e), 1);
  hbInvalidate();
  save(true);
  pushReminders();
}

/** Tage am Stück mit Eintrag (heute zählt mit, fehlt heute noch, zählt die Serie bis gestern) */
export function journalStreak() {
  let n = 0;
  const d = new Date(); d.setHours(0, 0, 0, 0);
  if (!hasEntry(keyOf(d))) d.setDate(d.getDate() - 1);
  while (hasEntry(keyOf(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/** Stimmung an Trainingstagen vs. Ruhetagen (ab je 3 Einträgen) */
export function moodInsight() {
  const tr = new Set([...state.workouts.map((w) => keyOf(w.start)), ...(state.activities || []).map((a) => keyOf(a.ts))]);
  const a = [], b = [];
  for (const e of state.journal || []) if (e.mood) (tr.has(e.id) ? a : b).push(e.mood);
  if (a.length < 3 || b.length < 3) return '';
  const avg = (x) => x.reduce((s, v) => s + v, 0) / x.length;
  const diff = avg(a) - avg(b);
  if (Math.abs(diff) < 0.2) return 'Deine Stimmung ist an Trainings- und Ruhetagen ähnlich.';
  return diff > 0 ? `An Trainingstagen geht's dir im Schnitt ${(diff).toFixed(1).replace('.', ',')} Punkte besser.` : `An Ruhetagen bist du im Schnitt ${(-diff).toFixed(1).replace('.', ',')} Punkte besser drauf – gönn dir Erholung.`;
}

/** Rückblick: Eintrag vor genau einem Monat / einem Jahr */
export function memory() {
  const t = new Date();
  for (const [label, d] of [['Vor einem Jahr', new Date(t.getFullYear() - 1, t.getMonth(), t.getDate())], ['Vor einem Monat', new Date(t.getFullYear(), t.getMonth() - 1, t.getDate())], ['Vor einer Woche', new Date(t.getFullYear(), t.getMonth(), t.getDate() - 7)]]) {
    const e = entry(keyOf(d));
    if (e && (e.photo || e.text)) return { label, k: keyOf(d), e };
  }
  return null;
}

/** Monats-Stimmung als kleine Punktreihe */
export function moodStrip(month) {
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  let out = '', n = 0, sum = 0;
  for (let d = 1; d <= days; d++) {
    const e = entry(`${month.getFullYear()}-${pad(month.getMonth() + 1)}-${pad(d)}`);
    const m = e?.mood ? moodOf(e.mood) : null;
    if (m) { n++; sum += m[0]; }
    out += `<i style="${m ? `--h:${m[0] * 20}%;--c:${m[3]}` : ''}" class="${m ? 'on' : ''}"></i>`;
  }
  return n ? `<div class="jr-mood"><div class="jr-mood-h"><span>Stimmung</span><b>${moodOf(Math.round(sum / n))[1]} Ø ${(sum / n).toFixed(1).replace('.', ',')}</b></div><div class="jr-bars" style="--n:${days}">${out}</div></div>` : '';
}

/* ---------- Tages-Blatt ---------- */
/**
 * @param {string} k  YYYY-MM-DD
 * @param {object} o  { workouts:[{id,name}], activities:[{id,label}], onChange }
 */
export function openDay(k, { workouts = [], activities = [], onChange } = {}) {
  const d = fromKey(k), today = keyOf(new Date()) === k, future = d > new Date();
  const e0 = entry(k) || {};
  const draft = { mood: e0.mood || 0, text: e0.text || '', photo: !!e0.photo };
  let photoChanged = null; // Blob | 'del' | null
  let preview = null;
  const hs = habits().filter((h) => !h.auto && (h.created || 0) <= d.getTime() + 864e5);
  const html = () => `<div class="jr-day">
    <div class="jr-dh"><div><div class="eyebrow">${today ? 'Heute' : d.toLocaleDateString('de-DE', { weekday: 'long' })}</div><b>${d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}</b></div><span class="jr-lock">${icon('lock')} Privat</span></div>
    <label class="jr-photo ${draft.photo ? 'has' : ''}">
      ${draft.photo ? `<img ${preview ? `src="${preview}"` : `data-photo="j:${k}"`} alt="Foto des Tages">` : `<span>${icon('camera')}<b>Foto des Tages</b><small>Ein Bild sagt mehr – bleibt nur auf diesem Gerät</small></span>`}
      <input type="file" accept="image/*" hidden id="jr-file">
    </label>
    ${draft.photo ? `<button class="link jr-rm" data-act="j-rmph">${icon('trash')} Foto entfernen</button>` : ''}
    <div class="jr-sec">Wie fühlst du dich?</div>
    <div class="jr-moods">${MOODS.map(([n, e, l, c]) => `<button data-act="j-mood" data-v="${n}" class="${draft.mood === n ? 'on' : ''}" style="--c:${c}" aria-pressed="${draft.mood === n}"><span>${e}</span><small>${l}</small></button>`).join('')}</div>
    <div class="jr-sec">${esc(promptFor(k))}</div>
    <textarea class="input area jr-text" id="jr-text" maxlength="2000" placeholder="Ein paar Zeilen reichen …">${esc(draft.text)}</textarea>
    ${hs.length && !future ? `<div class="jr-sec">Gewohnheiten</div><div class="jr-habits">${hs.map((h) => { const ok = hbDone(h, k); return `<button data-act="j-hb" data-id="${h.id}" class="${ok ? 'on' : ''}" style="--c:${esc(h.color)}" aria-pressed="${ok}"><span>${esc(h.icon || '•')}</span>${esc(h.name)}${h.kind === 'count' ? ` <small>${val(h, k)}/${h.target}</small>` : ''}</button>`; }).join('')}</div>` : ''}
    ${workouts.length || activities.length ? `<div class="jr-sec">Training</div><div class="jr-links">${workouts.map((w) => `<button data-act="j-go" data-to="/workout/${w.id}">${icon('dumbbell')} ${esc(w.name)}${icon('chev')}</button>`).join('')}${activities.map((a) => `<span>${icon('run')} ${esc(a.label)}</span>`).join('')}</div>` : ''}
    <button class="btn btn-primary wide jr-save" data-act="j-save">${icon('check')} Speichern</button>
  </div>`;
  const s = openSheet(html(), {
    full: true, cls: 'jr-sheet',
    onAction: async (a, el, close) => {
      const t = s.el.querySelector('#jr-text'); if (t) draft.text = t.value;
      if (a === 'j-mood') { draft.mood = draft.mood === +el.dataset.v ? 0 : +el.dataset.v; s.el.querySelectorAll('.jr-moods button').forEach((b) => { const on = +b.dataset.v === draft.mood; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); navigator.vibrate?.(8); return; }
      if (a === 'j-hb') {
        const h = state.habits.find((x) => x.id === el.dataset.id);
        if (!h) return;
        state.habitLog ||= [];
        const id = `${h.id}|${k}`;
        let le = state.habitLog.find((x) => x.id === id);
        const tg = h.kind === 'count' ? Math.max(1, h.target || 1) : 1;
        if (!le) { le = { id, v: 0 }; state.habitLog.push(le); }
        le.v = (le.v || 0) >= tg ? 0 : tg;
        if (!le.v && !le.note) state.habitLog.splice(state.habitLog.indexOf(le), 1);
        hbInvalidate(); save(); pushReminders();
        el.classList.toggle('on', le.v >= tg); navigator.vibrate?.(8);
        const sm = el.querySelector('small'); if (sm) sm.textContent = `${Math.max(0, le.v)}/${h.target}`;
        onChange?.();
        return;
      }
      if (a === 'j-rmph') { draft.photo = false; photoChanged = 'del'; preview = null; }
      else if (a === 'j-go') { await commit(); close(); location.hash = '#' + el.dataset.to; return; }
      else if (a === 'j-save') { await commit(); close(); toast(hasEntry(k) ? (today ? 'Gespeichert – schön, dass du dir Zeit nimmst' : 'Gespeichert') : 'Gespeichert'); return; }
      else return;
      rerender();
    },
    onClose: () => { if (dirty()) commit(); },
  });
  const rerender = () => { const sh = s.el.querySelector('.sheet'); const y = sh.scrollTop; sh.innerHTML = html(); sh.scrollTop = y; bind(); };
  const dirty = () => draft.mood !== (e0.mood || 0) || draft.text.trim() !== (e0.text || '') || photoChanged;
  let committed = false;
  async function commit() {
    if (committed) return;
    committed = true;
    const t = s.el.querySelector('#jr-text'); if (t) draft.text = t.value;
    if (photoChanged === 'del') await delPhoto('j:' + k).catch(() => {});
    else if (photoChanged) await putPhoto('j:' + k, photoChanged).catch(() => toast('Foto konnte nicht gespeichert werden'));
    put(k, { mood: draft.mood || 0, text: draft.text.trim(), photo: draft.photo });
    onChange?.();
  }
  function bind() {
    hydratePhotos(s.el);
    s.el.querySelector('#jr-file')?.addEventListener('change', async (ev) => {
      const f = ev.target.files?.[0];
      if (!f) return;
      try {
        const blob = await compress(f, 1280, 0.82);
        photoChanged = blob; draft.photo = true;
        if (preview) URL.revokeObjectURL(preview);
        preview = URL.createObjectURL(blob);
        const t = s.el.querySelector('#jr-text'); if (t) draft.text = t.value;
        rerender();
      } catch { toast('Bild konnte nicht gelesen werden'); }
    });
  }
  bind();
}

/** Kurzer Abend-Impuls für Heute (ab 18 Uhr, wenn noch kein Eintrag) */
export function eveningCard() {
  const now = new Date();
  if (now.getHours() < 18) return '';
  const k = keyOf(now);
  if (hasEntry(k)) return '';
  const st = journalStreak();
  return `<button class="card jr-eve" data-act="j-today"><span class="jr-eve-ic">📓</span><div><b>Wie war dein Tag?</b><small>${st ? `${st} ${st === 1 ? 'Tag' : 'Tage'} Tagebuch am Stück – mach weiter.` : 'Ein Foto, eine Stimmung, ein Satz. 30 Sekunden.'}</small></div>${icon('chev')}</button>`;
}
export { keyOf as journalKey };
