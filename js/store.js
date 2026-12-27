const KEY = 'down:v1';

function defaults() {
  return {
    v: 1,
    createdAt: Date.now(),
    settings: {
      name: '', unit: 'kg', rest: 90, restMode: 'auto', avatar: '', weeklyGoal: 3, theme: 'sky', sky: 'real', accent: 'brass', v2: true, v4: true,
      sound: true, vibrate: true, keepAwake: true, onboarded: false, uid: '',
    },
    customExercises: [],
    routines: [],
    workouts: [],
    active: null,
    body: [],
    exPrefs: {},
    goals: [],
    friends: [],
    posts: [],
    activities: [],
    circuit: null,
    favEx: [],
    gear: [],
    habits: [],
    habitLog: [],
    journal: [],
    programs: [],
    session: null,
  };
}

function hydrate(d) {
  const def = defaults();
  const o = Object.assign(def, d, { settings: Object.assign(def.settings, d && d.settings) });
  if (d && d.settings && !d.settings.v2) { o.settings.theme = 'sky'; o.settings.v2 = true; }
  // 4.0: neue Oldschool-Palette – alte Standardfarbe wird Messing
  if (d && d.settings && !d.settings.v4) { if (!d.settings.accent || d.settings.accent === 'lime') o.settings.accent = 'brass'; o.settings.v4 = true; }
  if (!o.settings.uid) o.settings.uid = Math.random().toString(36).slice(2, 10);
  if (!Array.isArray(o.friends)) o.friends = [];
  if (!Array.isArray(o.posts)) o.posts = [];
  if (!Array.isArray(o.activities)) o.activities = [];
  if (!Array.isArray(o.favEx)) o.favEx = [];
  if (!Array.isArray(o.gear)) o.gear = [];
  if (!Array.isArray(o.habits)) o.habits = [];
  if (!Array.isArray(o.habitLog)) o.habitLog = [];
  if (!Array.isArray(o.journal)) o.journal = [];
  if (!Array.isArray(o.programs)) o.programs = [];
  return o;
}

const BAK = KEY + ':bak';
function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
    if (raw) return hydrate(JSON.parse(raw));
  } catch (e) {
    console.error('Daten konnten nicht geladen werden', e);
    // Kaputte Daten nicht überschreiben: beiseitelegen und die Tages-Sicherung nehmen
    try { if (raw) localStorage.setItem(KEY + ':corrupt', raw); } catch { /* voll */ }
    try { const b = localStorage.getItem(BAK); if (b) return hydrate(JSON.parse(b)); } catch { /* auch kaputt */ }
  }
  return defaults();
}

export const state = load();

let timer = null;
export function save(immediate = false) {
  clearTimeout(timer);
  const write = () => {
    try {
      const json = JSON.stringify(state);
      try { localStorage.setItem(KEY, json); } catch (e) {
        // Speicher voll? Erst die Zweitkopie opfern, dann nochmal
        localStorage.removeItem(BAK); localStorage.removeItem(BAK + ':day');
        localStorage.setItem(KEY, json);
      }
      backupDaily(json);
      window.dispatchEvent(new Event('down:saved'));
    } catch (e) {
      console.error(e);
      window.dispatchEvent(new CustomEvent('down:save-error'));
    }
  };
  if (immediate) write(); else timer = setTimeout(write, 200);
}

/** Einmal am Tag eine zweite Kopie – Rettungsanker, falls der Hauptstand je beschädigt wird */
let bakDay = null;
function backupDaily(json) {
  const d = new Date().toDateString();
  if (bakDay === d) return;
  try {
    if (localStorage.getItem(BAK + ':day') !== d) { localStorage.setItem(BAK, json); localStorage.setItem(BAK + ':day', d); }
    bakDay = d;
  } catch { bakDay = d; try { localStorage.removeItem(BAK); } catch { /* egal */ } }
}

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function exportData() {
  return JSON.stringify({ app: 'down', version: 1, exportedAt: new Date().toISOString(), data: state }, null, 2);
}

export function importData(text) {
  const o = JSON.parse(text);
  const d = o && o.data ? o.data : o;
  if (!d || !Array.isArray(d.workouts)) throw new Error('Das ist keine gültige Down-Sicherung.');
  const next = hydrate(d);
  Object.keys(state).forEach((k) => delete state[k]);
  Object.assign(state, next);
  save(true);
}

export function resetAll() {
  [KEY, BAK, BAK + ':day', KEY + ':corrupt'].forEach((k) => localStorage.removeItem(k));
}

// Nichts verlieren: beim Verlassen/Minimieren sofort speichern
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(true); });
window.addEventListener('pagehide', () => save(true));
// Browser bitten, die Daten dauerhaft zu behalten (Safari löscht sonst ggf. nach Inaktivität)
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
