// Zirkel / Runden-Training: Stationen festlegen, Zeit wählen (z. B. 20 min), Uhr läuft runter,
// am Ende zählt, wie viele Runden geschafft sind. Wird als normales Training gespeichert.
import { state, save, uid } from './store.js';
import { getExercise } from './exercises.js';
import { esc, icon, num, fmtClock, toast, confirmDialog, openSheet, exUnit, eqChip, exThumb } from './util.js';
import { openPicker } from './picker.js';
import { newSet, storeWorkout } from './workout.js';
import { beep, unlockAudio, keepAwake } from './timer.js';
import { ring } from './charts.js';
import { go, refresh } from './nav.js';

const TIMES = [5, 10, 12, 15, 20, 25, 30, 45];
const A = () => window.DownAndroid;
const nativeStart = (c) => { try { A()?.circuitStart?.(c.endAt, c.name, c.rounds, stationLabel(c)); } catch { /* alte App */ } };
const nativeStop = () => { try { A()?.circuitStop?.(); } catch { /* alte App */ } };

export const circuitRunning = () => state.circuit?.phase === 'run';

function draft() {
  if (!state.circuit) state.circuit = { phase: 'setup', name: 'Zirkel', min: 20, stations: [], rounds: 0, at: 0 };
  return state.circuit;
}
function stationLabel(c) {
  const s = c.stations[c.at];
  return s ? `${getExercise(s.exId).name}${s.reps ? ` · ${s.reps}×` : ''}` : '';
}

/* ---------- Ansicht ---------- */
let tick = null;
export const circuitView = {
  focus: true,
  render() {
    const c = draft();
    return c.phase === 'run' ? runHTML(c) : setupHTML(c);
  },
  mount(root) {
    const c = state.circuit;
    clearInterval(tick);
    if (c?.phase === 'run') {
      keepAwake(true);
      tick = setInterval(() => update(root), 250);
      update(root);
    }
  },
  unmount() { clearInterval(tick); },
  onInput(e) {
    const c = state.circuit, t = e.target;
    if (!c) return;
    if (t.id === 'ci-name') c.name = t.value.slice(0, 40);
    if (t.id === 'ci-min') { const m = Math.round(num(t.value) || 0); if (m > 0 && m <= 180) c.min = m; document.querySelectorAll('.ci-time .chip').forEach((b) => b.classList.toggle('on', +b.dataset.m === c.min)); }
    const st = t.closest('[data-st]');
    if (st && t.dataset.f) c.stations[+st.dataset.st][t.dataset.f] = t.value.replace(',', '.').slice(0, 8);
    save();
  },
  actions: {
    'ci-time': (el) => { draft().min = +el.dataset.m; save(); refresh(); },
    'ci-add': async () => {
      const ids = await openPicker({ title: 'Stationen hinzufügen' });
      if (!ids?.length) return;
      const c = draft();
      for (const id of ids) c.stations.push({ id: uid(), exId: id, reps: getExercise(id).type === 't' ? '' : '12', weight: '', unit: exUnit(id) });
      save(); refresh();
    },
    'ci-rm': (el) => { const c = draft(); c.stations.splice(+el.dataset.i, 1); save(); refresh(); },
    'ci-up': (el) => { const c = draft(), i = +el.dataset.i; if (i > 0) { [c.stations[i - 1], c.stations[i]] = [c.stations[i], c.stations[i - 1]]; save(); refresh(); } },
    'ci-cancel': async () => {
      if (state.circuit?.stations.length && !(await confirmDialog('Zirkel verwerfen?', '', 'Verwerfen', true))) return;
      state.circuit = null; save(true); go('/training', true);
    },
    'ci-start': () => {
      const c = draft();
      if (!c.stations.length) return toast('Füge mindestens eine Station hinzu');
      if (state.active) return toast('Erst das laufende Training beenden');
      unlockAudio();
      Object.assign(c, { phase: 'run', start: Date.now(), endAt: Date.now() + c.min * 60000, rounds: 0, at: 0, pausedAt: 0, done: false });
      save(true); nativeStart(c); beep(); refresh();
    },
    'ci-next': () => {
      const c = state.circuit;
      if (!c || c.pausedAt) return;
      c.at++;
      if (c.at >= c.stations.length) { c.at = 0; c.rounds++; navigator.vibrate?.([60, 40, 60]); toast(`Runde ${c.rounds} geschafft 💪`); } else navigator.vibrate?.(30);
      save(); nativeStart(c); refresh();
    },
    'ci-round': (el) => { const c = state.circuit; c.rounds = Math.max(0, c.rounds + +el.dataset.d); save(); nativeStart(c); refresh(); },
    'ci-pause': () => {
      const c = state.circuit;
      if (c.pausedAt) { c.endAt += Date.now() - c.pausedAt; c.pausedAt = 0; nativeStart(c); } else { c.pausedAt = Date.now(); nativeStop(); }
      save(true); refresh();
    },
    'ci-stop': async () => {
      if (!(await confirmDialog('Zirkel jetzt beenden?', 'Du trägst gleich ein, wie viele Runden du geschafft hast.', 'Beenden'))) return;
      finishSheet();
    },
    'ci-discard': async () => {
      if (!(await confirmDialog('Zirkel verwerfen?', 'Nichts wird gespeichert.', 'Verwerfen', true))) return;
      state.circuit = null; nativeStop(); keepAwake(false); save(true); go('/training', true);
    },
  },
};

function setupHTML(c) {
  const rows = c.stations.map((s, i) => {
    const ex = getExercise(s.exId);
    const t = ex.type === 't' ? 'Sek.' : ex.type === 'c' ? 'm' : 'Wdh.';
    return `<div class="card ci-st" data-st="${i}">
      <span class="ci-n">${i + 1}</span>${exThumb(ex)}
      <span class="ci-t"><b>${esc(ex.name)}</b>${eqChip(ex.equipment)}</span>
      <label class="ci-in"><input class="input" data-f="reps" inputmode="numeric" value="${esc(s.reps)}" placeholder="–"><small>${t}</small></label>
      ${ex.type === 'w' || ex.type === 'b' ? `<label class="ci-in"><input class="input" data-f="weight" inputmode="decimal" value="${esc(s.weight)}" placeholder="–"><small>${esc(s.unit)}</small></label>` : ''}
      <span class="ci-tools">${i ? `<button class="icon-btn sm" data-act="ci-up" data-i="${i}" aria-label="Nach oben">${icon('up')}</button>` : ''}<button class="icon-btn sm" data-act="ci-rm" data-i="${i}" aria-label="Entfernen">${icon('x')}</button></span>
    </div>`;
  }).join('');
  return `<header class="bar"><button class="icon-btn" data-act="ci-cancel" aria-label="Abbrechen">${icon('back')}</button><h2 class="bar-title">Zirkel</h2><div class="bar-right"></div></header>
    <p class="muted ci-intro">Stationen festlegen, Zeit wählen, Uhr läuft. Du arbeitest die Stationen der Reihe nach ab – so viele Runden wie möglich.</p>
    <label class="field"><span>Name</span><input class="input" id="ci-name" maxlength="40" value="${esc(c.name)}"></label>
    <div class="field"><span>Zeit</span><div class="chips ci-time">${TIMES.map((m) => `<button class="chip ${c.min === m ? 'on' : ''}" data-act="ci-time" data-m="${m}">${m} min</button>`).join('')}
      <label class="chip ci-own">${icon('edit')}<input id="ci-min" inputmode="numeric" value="${TIMES.includes(c.min) ? '' : c.min}" placeholder="eigene"></label></div></div>
    <h2 class="sec">Stationen <span class="count">${c.stations.length}</span></h2>
    ${rows || `<div class="empty small">${icon('circuit')}<p>Noch keine Stationen. Z. B. Kettlebell Swings, Liegestütze, Rudern, Burpees.</p></div>`}
    <button class="btn btn-soft wide" data-act="ci-add">${icon('plus')} Station hinzufügen</button>
    <button class="btn btn-primary wide lg ci-go" data-act="ci-start">${icon('play')} ${c.min} Minuten starten</button>`;
}

function runHTML(c) {
  const s = c.stations[c.at], ex = getExercise(s.exId);
  const nx = c.stations[(c.at + 1) % c.stations.length];
  return `<header class="bar wk-bar"><button class="icon-btn" data-go="/home" aria-label="Minimieren">${icon('minimize')}</button>
      <div class="wk-title"><b>${esc(c.name)}</b><span>${c.min} min · ${c.stations.length} Stationen</span></div>
      <button class="btn btn-primary sm" data-act="ci-stop">Fertig</button></header>
    <div class="ci-clock ${c.pausedAt ? 'paused' : ''}">
      <div class="ci-ring" id="ci-ring">${ring(1, 240, 12)}</div>
      <div class="ci-mid"><b id="ci-left">${fmtClock(Math.round((c.endAt - Date.now()) / 1000))}</b><small>${c.pausedAt ? 'Pausiert' : 'verbleibend'}</small></div>
    </div>
    <div class="ci-rounds">
      <button class="icon-btn" data-act="ci-round" data-d="-1" aria-label="Runde abziehen">−</button>
      <div><b>${c.rounds}</b><small>${c.rounds === 1 ? 'Runde' : 'Runden'}</small></div>
      <button class="icon-btn" data-act="ci-round" data-d="1" aria-label="Runde dazu">+</button>
    </div>
    <button class="card ci-now" data-act="ci-next">
      <small>Station ${c.at + 1} von ${c.stations.length}</small>
      <b>${esc(ex.name)}</b>
      <span>${[s.reps ? `${esc(s.reps)} ${ex.type === 't' ? 'Sek.' : ex.type === 'c' ? 'm' : 'Wdh.'}` : '', s.weight ? `${esc(s.weight)} ${esc(s.unit)}` : ''].filter(Boolean).join(' · ') || 'So viel wie geht'}</span>
      <em>${icon('check')} Station erledigt – tippen</em>
    </button>
    <p class="fine center">Als Nächstes: ${esc(getExercise(nx.exId).name)}</p>
    <div class="ci-dots">${c.stations.map((_, i) => `<i class="${i < c.at ? 'done' : i === c.at ? 'on' : ''}"></i>`).join('')}</div>
    <div class="row2 tight" style="margin-top:18px">
      <button class="btn btn-soft" data-act="ci-pause">${icon(c.pausedAt ? 'play' : 'pause')} ${c.pausedAt ? 'Weiter' : 'Pause'}</button>
      <button class="btn btn-ghost danger-txt" data-act="ci-discard">Verwerfen</button>
    </div>`;
}

function update(root) {
  const c = state.circuit;
  if (!c || c.phase !== 'run') return;
  const left = c.pausedAt ? c.endAt - c.pausedAt : c.endAt - Date.now();
  const el = root.querySelector('#ci-left');
  if (el) el.textContent = fmtClock(Math.max(0, Math.ceil(left / 1000)));
  const r = root.querySelector('#ci-ring');
  if (r) r.innerHTML = ring(Math.max(0, left / (c.min * 60000)), 240, 12);
  if (left <= 0 && !c.done) {
    c.done = true; save(true);
    beep(); setTimeout(beep, 700); navigator.vibrate?.([300, 120, 300, 120, 500]);
    clearInterval(tick);
    finishSheet(true);
  }
}

/** Zeit um oder vorzeitig beendet: Runden eintragen, als Training speichern */
async function finishSheet(timeUp = false) {
  const c = state.circuit;
  if (!c) return;
  let rounds = c.rounds, extra = c.at;
  const html = () => `<div class="sh-top"><b>${timeUp ? 'Zeit um! 🔔' : 'Zirkel beenden'}</b></div>
    <p class="muted">Wie viele komplette Runden hast du geschafft?</p>
    <div class="ci-rounds big"><button class="icon-btn" data-act="r" data-d="-1">−</button><div><b>${rounds}</b><small>Runden</small></div><button class="icon-btn" data-act="r" data-d="1">+</button></div>
    <p class="muted">Plus Stationen der angefangenen Runde:</p>
    <div class="chips">${Array.from({ length: c.stations.length }, (_, i) => `<button class="chip ${extra === i ? 'on' : ''}" data-act="x" data-i="${i}">${i}</button>`).join('')}</div>
    <button class="btn btn-primary wide lg" data-act="save" style="margin-top:16px">${icon('check')} Speichern</button>
    ${timeUp ? '' : '<button class="btn btn-ghost wide" data-close>Weiter trainieren</button>'}`;
  const s = openSheet(html(), {
    locked: timeUp,
    onAction: (a, el, close) => {
      if (a === 'r') { rounds = Math.max(0, rounds + +el.dataset.d); s.el.querySelector('.sheet').innerHTML = html(); }
      if (a === 'x') { extra = +el.dataset.i; s.el.querySelector('.sheet').innerHTML = html(); }
      if (a === 'save') { close(); saveCircuit(rounds, extra); }
    },
  });
}

function saveCircuit(rounds, extra) {
  const c = state.circuit;
  const end = c.done ? c.endAt : (c.pausedAt || Date.now());
  const exercises = c.stations.map((st, i) => {
    const ex = getExercise(st.exId);
    const n = rounds + (i < extra ? 1 : 0);
    const f = ex.type === 't' ? { time: st.reps } : ex.type === 'c' ? { dist: st.reps ? String(num(st.reps) / 1000) : '' } : { reps: st.reps, weight: st.weight };
    return { exId: st.exId, note: '', unilateral: false, unit: st.unit, sets: Array.from({ length: n }, () => newSet({ ...f, done: true })) };
  }).filter((e) => e.sets.length);
  const w = {
    id: uid(), name: c.name || 'Zirkel', start: c.start, end, routineId: null, note: '',
    exercises, circuit: { min: c.min, rounds, extra, stations: c.stations.map((s) => ({ exId: s.exId, reps: s.reps, weight: s.weight, unit: s.unit })) },
  };
  storeWorkout(w);
  state.circuit = null;
  nativeStop(); keepAwake(false);
  save(true);
  toast(`${rounds} Runden in ${c.min} Minuten. Stark.`);
  go('/summary/' + w.id, true);
}

/** Zeile für die Mini-Leiste */
export function circuitMini() {
  const c = state.circuit;
  const left = c.pausedAt ? c.endAt - c.pausedAt : c.endAt - Date.now();
  return `<button class="mini" data-go="/circuit"><span class="pulse"></span>
    <span class="mini-t"><b>${esc(c.name)}</b><small>Zirkel · Runde ${c.rounds + 1} · <span data-ci-left>${fmtClock(Math.max(0, Math.ceil(left / 1000)))}</span></small></span>
    <span class="mini-go">Weiter ${icon('chev')}</span></button>`;
}
export function tickMini() {
  const c = state.circuit;
  if (!c || c.phase !== 'run') return;
  const left = c.pausedAt ? c.endAt - c.pausedAt : c.endAt - Date.now();
  document.querySelectorAll('[data-ci-left]').forEach((el) => { el.textContent = fmtClock(Math.max(0, Math.ceil(left / 1000))); });
  if (left <= 0 && !c.done && !location.hash.startsWith('#/circuit')) go('/circuit');
}
