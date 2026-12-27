import { setFigure } from './athlete.js';
import './android.js';
import { state, save } from './store.js';
import { views, globalActions, showOnboarding } from './views.js';
import { esc, icon, fmtClock, toast, confirmDialog, promptDialog } from './util.js';
import { restoreRest, keepAwake } from './timer.js';
import { setRenderer, go, markInternal } from './nav.js';
import { initBackground, applySky, onThemeChange } from './bg.js';
import { applyAccent } from './theme.js';
import { initSync } from './sync.js';
import { takeAuthRedirect, updatePassword } from './cloud.js';
import { circuitMini, tickMini } from './circuit.js';
import { initNotify } from './notify.js';
import { applyWinter } from './winter.js';

const viewEl = document.getElementById('view');
let current = null, currentName = '';

const ROUTES = [
  [/^\/?(?:home)?$/, 'home'],
  [/^\/training$/, 'training'],
  [/^\/routine\/([\w-]+)$/, 'routine'],
  [/^\/active$/, 'active'],
  [/^\/summary\/([\w-]+)$/, 'summary'],
  [/^\/history$/, 'history'],
  [/^\/history\/(habits)$/, 'history'],
  [/^\/workout\/([\w-]+)\/edit$/, 'workoutEdit'],
  [/^\/workout\/([\w-]+)$/, 'workout'],
  [/^\/stats$/, 'stats'],
  [/^\/exercises$/, 'exercises'],
  [/^\/exercise\/([\w-]+)$/, 'exercise'],
  [/^\/profile$/, 'profile'],
  [/^\/goals$/, 'goals'],
  [/^\/friends$/, 'friends'],
  [/^\/friends\/add\/([\w-]+)$/, 'friends'],
  [/^\/u\/([\w-]+)$/, 'user'],
  [/^\/g\/([\w-]+)$/, 'group'],
  [/^\/circuit$/, 'circuit'],
  [/^\/program$/, 'programs'],
  [/^\/program\/([\w-]+)$/, 'program'],
  [/^\/mobility$/, 'mobility'],
  [/^\/session$/, 'session'],
];
const TAB_OF = { home: 'home', training: 'training', exercises: 'training', exercise: 'training', history: 'history', workout: 'history', stats: 'stats', profile: 'home', goals: 'home', friends: 'friends', user: 'friends', group: 'friends', circuit: 'training', programs: 'training', program: 'training', mobility: 'training', session: 'training' };

function parse() {
  const h = location.hash.replace(/^#/, '') || '/';
  for (const [re, name] of ROUTES) {
    const m = h.match(re);
    if (m) return [name, m.slice(1)];
  }
  return ['home', []];
}

/* Verlauf merken: Richtung der Animation + Scrollposition beim Zurückgehen */
const trail = [];
const scrollOf = {};
let lastHash = location.hash;
function direction() {
  const h = location.hash;
  if (h === lastHash) return '';
  scrollOf[lastHash] = window.scrollY;
  const prevTab = TAB_OF[currentName];
  let dir;
  if (trail.length && trail[trail.length - 1] === h) { trail.pop(); dir = 'back'; }
  else { trail.push(lastHash); if (trail.length > 50) trail.shift(); dir = 'fwd'; }
  lastHash = h;
  const [n] = parse();
  if (TAB_OF[n] !== prevTab && ['home', 'training', 'history', 'stats', 'friends'].includes(n)) dir = 'tab';
  return dir;
}
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function render(keepScroll = false) {
  const dir = keepScroll ? '' : direction();
  const [name, params] = parse();
  const y = keepScroll ? window.scrollY : dir === 'back' ? scrollOf[location.hash] || 0 : 0;
  current?.unmount?.();
  const view = views[name];
  current = view; currentName = name;
  document.body.classList.toggle('focus', !!view.focus);
  document.body.dataset.view = name;
  viewEl.innerHTML = view.render(...params);
  view.mount?.(viewEl, ...params);
  document.querySelectorAll('#tabs a').forEach((a) => a.classList.toggle('on', a.dataset.tab === TAB_OF[name]));
  renderMini();
  tickElapsed();
  window.scrollTo(0, y);
  if (dir && !calm()) {
    viewEl.classList.remove('vt-fwd', 'vt-back', 'vt-tab');
    void viewEl.offsetWidth;
    viewEl.classList.add('vt-' + dir);
  }
}
viewEl.addEventListener('animationend', (e) => { if (e.target === viewEl) viewEl.classList.remove('vt-fwd', 'vt-back', 'vt-tab'); });
setRenderer(render);

window.addEventListener('hashchange', () => { markInternal(); render(); });

/* ---------- Event-Delegation ---------- */
document.getElementById('app').addEventListener('click', (e) => {
  const g = e.target.closest('[data-go]');
  if (g) { e.preventDefault(); go(g.dataset.go); return; }
  const a = e.target.closest('[data-act]');
  if (a) {
    const fn = current?.actions?.[a.dataset.act] || globalActions[a.dataset.act];
    if (fn) { e.preventDefault(); fn(a, e); }
    return;
  }
  const tab = e.target.closest('#tabs a');
  if (tab && tab.classList.contains('on')) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
});
viewEl.addEventListener('input', (e) => current?.onInput?.(e));
viewEl.addEventListener('change', (e) => current?.onChange?.(e));
viewEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches('.set-in')) {
    e.preventDefault();
    const ins = [...viewEl.querySelectorAll('.set-in')];
    const next = ins[ins.indexOf(e.target) + 1];
    if (next) next.focus(); else e.target.blur();
  }
});
// Beim Antippen eines Feldes Inhalt markieren – schneller überschreiben
viewEl.addEventListener('focusin', (e) => { if (e.target.matches('.set-in')) setTimeout(() => e.target.select?.(), 0); });

/* ---------- Laufende Uhr & Mini-Leiste ---------- */
function tickElapsed() {
  tickMini();
  if (!state.active) return;
  const s = (Date.now() - state.active.start) / 1000;
  document.querySelectorAll('[data-elapsed]').forEach((el) => { el.textContent = fmtClock(s); });
}
setInterval(tickElapsed, 1000);

function renderMini() {
  const el = document.getElementById('mini');
  const circ = state.circuit?.phase === 'run' && !current?.focus;
  const show = (!!state.active || circ) && !current?.focus;
  document.body.classList.toggle('has-mini', show);
  el.innerHTML = circ ? circuitMini() : show ? `<button class="mini" data-go="/active"><span class="pulse"></span>
    <span class="mini-t"><b>${esc(state.active.name)}</b><small>Training läuft · <span data-elapsed></span></small></span>
    <span class="mini-go">Weiter ${icon('chev')}</span></button>` : '';
}

/* ---------- Design ---------- */
function applyTheme() {
  setFigure(state.settings.figure);
  applySky();
  applyAccent();
  applyWinter();
}
onThemeChange(() => applyAccent());
window.addEventListener('down:theme', applyTheme);
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
window.addEventListener('down:save-error', () => toast('Speicher voll – bitte Sicherung exportieren'));

/* ---------- Konto-Sync ---------- */
// Daten von anderem Gerät angekommen → aktuelle Ansicht neu zeichnen (nicht mitten im Training)
window.addEventListener('down:remote', () => { setFigure(state.settings.figure); if (!current?.focus && !document.querySelector('.modal')) render(true); });
window.addEventListener('down:auth', () => { if (!current?.focus) render(true); });

/* ---------- Start ---------- */
const authBack = takeAuthRedirect(); // Link aus Bestätigungs-/Passwort-Mail – vor dem ersten Zeichnen
if (authBack && !state.settings.onboarded) { state.settings.onboarded = true; save(true); } // Daten kommen aus dem Konto
initBackground();
applyTheme();
render();
restoreRest();
if (state.active) keepAwake(true);
if (!state.settings.onboarded) showOnboarding();
else import('./cover.js').then((m) => m.splash());
initSync();
initNotify();
// Gewohnheits-Erinnerungen an die Android-App geben (und Zeitzone fürs Konto merken)
const habitSync = () => import('./habits.js').then((m) => { m.invalidate(); m.pushReminders(); }).catch(() => {});
setTimeout(habitSync, 1500);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && state.habits?.length) habitSync(); });
authBack?.then(async (r) => {
  if (r.error) return confirmDialog('Link funktioniert nicht', r.error, 'OK');
  if (r.type === 'recovery') return newPasswordDialog();
  toast(r.type === 'signup' ? 'E-Mail bestätigt – du bist angemeldet 💪' : 'Angemeldet');
});

async function newPasswordDialog() {
  const pw = await promptDialog('Neues Passwort', { placeholder: 'Mindestens 6 Zeichen', ok: 'Speichern', type: 'password' });
  if (pw == null) return;
  if (pw.length < 6) { toast('Mindestens 6 Zeichen'); return newPasswordDialog(); }
  try { await updatePassword(pw); toast('Passwort geändert – du bist angemeldet'); }
  catch (e) { toast(e.message); }
}

/* ---------- Offline / Updates ---------- */
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').then((reg) => {
    setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);
  }).catch(() => {});
  let had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had) { had = true; return; }
    toast('Es gibt ein neues Update – check\'s direkt aus 🔥', { action: 'Neu laden', onAction: () => location.reload(), duration: 12000 });
  });
}
