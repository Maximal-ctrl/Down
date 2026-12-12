import { state, save, uid, exportData, importData, resetAll } from './store.js';
import { getExercise, MUSCLES, TEMPLATES } from './exercises.js';
import {
  sortedWorkouts, workoutStats, streak, thisWeekCount, weekStart, weekCounts, muscleSets,
  exerciseHistory, bestOf, bestSetText, records, e1rm, detectPRs, usageCount,
} from './stats.js';
import {
  esc, icon, logoMark, fmt, num, fmtVol, fmtDur, fmtClock, fmtDate, fmtTime, relDay, dayDiff, unit,
  toast, openSheet, actionSheet, confirmDialog, promptDialog, confetti, isStandalone, isIOS,
} from './util.js';
import { lineChart, barChart, ring } from './charts.js';
import { editorHTML, editorActions, editorInput, REST_OPTIONS } from './editor.js';
import { exerciseRow, filterExercises, muscleChips, createExercise } from './picker.js';
import { startWorkout, finalizeActive, discardActive, routineFromWorkout, routineSummary, newSet, entriesFrom, setComplete, FIELDS } from './workout.js';
import { shareWorkout } from './share.js';
import { stopRest, adjustRest, keepAwake } from './timer.js';
import { go, refresh, back } from './nav.js';

/* ====================================================================== */
const QUOTES = [
  'Du musst nicht motiviert sein. Du musst nur anfangen.',
  'Ein Satz nach dem anderen. So kommt man hoch.',
  'Unten ist nur der Startpunkt.',
  'Heute schwer. Morgen leichter.',
  'Disziplin heißt: tun, was du dir versprochen hast.',
  'Du bereust kein Training – nur das, das du ausgelassen hast.',
  'Stärke wächst dort, wo es unbequem wird.',
  'Nicht perfekt. Nur konsequent.',
  'Der schwerste Satz ist der Weg ins Gym.',
  'Dein einziger Gegner bist du von letzter Woche.',
  'Fortschritt ist leise. Bleib dran.',
  'Wenn du unten bist, gibt es nur eine Richtung: hoch.',
  'Mach es für dich – nicht für den Spiegel.',
  'Ein bisschen besser als letztes Mal reicht völlig.',
  'Bewegung ist das beste Mittel gegen schlechte Tage.',
  'Komm hoch. Heute.',
  'Jeder Gipfel beginnt im Tal.',
  'Wie ein Baum: langsam, aber jedes Jahr ein Stück höher.',
  'Auch der höchste Berg wird Schritt für Schritt bestiegen.',
  'Nach jedem Tal kommt ein Aufstieg.',
];

const greeting = () => {
  const h = new Date().getHours();
  return h < 5 ? 'Gute Nacht' : h < 11 ? 'Guten Morgen' : h < 17 ? 'Hallo' : h < 22 ? 'Guten Abend' : 'Gute Nacht';
};

function coachLine() {
  const last = sortedWorkouts()[0];
  const wk = thisWeekCount(), goal = state.settings.weeklyGoal;
  if (!last) return 'Willkommen bei Down. Dein erstes Training ist der wichtigste Schritt – der Rest kommt von allein.';
  const days = dayDiff(last.start);
  if (days >= 7) return `${days} Tage Pause – kein Problem. Heute holen wir dich wieder hoch.`;
  if (days === 0 && wk >= goal) return 'Heute trainiert und Wochenziel geschafft. Stark! 🔥';
  if (days === 0) return 'Heute schon trainiert. Stark! Gönn deinem Körper jetzt Erholung.';
  if (wk >= goal) return 'Wochenziel geschafft. Alles ab jetzt ist Bonus. 🔥';
  if (goal - wk === 1) return 'Nur noch ein Training bis zu deinem Wochenziel. Hol es dir.';
  return `Noch ${goal - wk} Trainings bis zu deinem Wochenziel. Du schaffst das.`;
}

const head = (title, { back: b = null, right = '' } = {}) => `<header class="bar">
  ${b ? `<button class="icon-btn" data-act="back" data-fallback="${esc(b)}" aria-label="Zurück">${icon('back')}</button>` : '<span></span>'}
  <h2 class="bar-title">${esc(title)}</h2>
  <div class="bar-right">${right}</div></header>`;

function workoutCard(w) {
  const st = workoutStats(w);
  const lines = w.exercises.slice(0, 4).map((e) => {
    const ex = getExercise(e.exId);
    const n = e.sets.filter((s) => s.type !== 'W').length;
    return `<li><span>${n}×</span> ${esc(ex.name)}</li>`;
  }).join('');
  return `<button class="card wcard" data-go="/workout/${w.id}">
    <div class="wcard-top"><div><b>${esc(w.name)}</b><small>${relDay(w.start)} · ${fmtTime(w.start)}</small></div>${w.prs?.length ? `<span class="badge pr">${icon('trophy')} ${w.prs.length}</span>` : ''}</div>
    <div class="wcard-stats"><span>${icon('clock')} ${fmtDur(st.duration)}</span><span>${icon('dumbbell')} ${fmtVol(st.vol)}</span><span>${icon('list')} ${st.sets} Sätze</span></div>
    <ul class="wcard-ex">${lines}${w.exercises.length > 4 ? `<li class="more">+ ${w.exercises.length - 4} weitere</li>` : ''}</ul>
  </button>`;
}

function weekStrip() {
  const ws = weekStart(Date.now());
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(ws); d.setDate(d.getDate() + i); return d; });
  const trained = new Set(state.workouts.map((w) => new Date(w.start).toDateString()));
  const today = new Date().toDateString();
  return `<div class="week">${days.map((d) => `<div class="day"><span>${d.toLocaleDateString('de-DE', { weekday: 'narrow' })}</span>
    <i class="dot ${trained.has(d.toDateString()) ? 'on' : ''} ${d.toDateString() === today ? 'today' : ''}">${trained.has(d.toDateString()) ? icon('check') : d.getDate()}</i></div>`).join('')}</div>`;
}

/* ---------- Sicherung ---------- */
export async function exportBackup() {
  const blob = new Blob([exportData()], { type: 'application/json' });
  const name = `down-sicherung-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([blob], name, { type: 'application/json' });
  const done = () => { state.settings.lastBackup = Date.now(); save(true); refresh(); };
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Down Sicherung' }); return done(); } catch (e) { if (e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast('Sicherung gespeichert');
  done();
}

function backupDue() {
  const n = state.workouts.length;
  if (n < 5) return false;
  const last = state.settings.lastBackup || 0;
  const since = state.workouts.filter((w) => w.start > last).length;
  return Date.now() - last > 30 * 864e5 && since >= 5;
}

/* ---------- Installation ---------- */
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; });

export function showInstallGuide() {
  const ios = isIOS();
  const html = `<div class="dlg install">
    <div class="install-logo">${logoMark(64)}</div>
    <h3>Down auf deinen Home-Bildschirm</h3>
    <p>Dann startet Down wie eine echte App – im Vollbild, schnell und auch offline.</p>
    ${ios ? `<ol class="steps">
      <li><b>1</b><span>Öffne diese Seite in <b>Safari</b>.</span></li>
      <li><b>2</b><span>Tippe unten auf <b>Teilen</b> ${icon('share')}</span></li>
      <li><b>3</b><span>Wähle <b>„Zum Home-Bildschirm“</b> und tippe auf <b>Hinzufügen</b>.</span></li></ol>
      <p class="warn-box">${icon('info')}<span><b>Wichtig:</b> Auf dem iPhone speichern Safari und die Home-Bildschirm-App getrennt. Installiere Down am besten <b>bevor</b> du trainierst – oder übertrage deine Daten mit „Sicherung exportieren/importieren“ im Profil.</span></p>`
    : deferredPrompt ? `<button class="btn btn-primary wide" data-act="do-install">${icon('download')} Jetzt installieren</button>`
    : `<ol class="steps">
      <li><b>1</b><span>Öffne das Browser-Menü <b>⋮</b> (Chrome) oder <b>☰</b>.</span></li>
      <li><b>2</b><span>Tippe auf <b>„App installieren“</b> oder <b>„Zum Startbildschirm hinzufügen“</b>.</span></li></ol>`}
    <button class="btn btn-soft wide" data-close>Alles klar</button></div>`;
  openSheet(html, {
    onAction: async (a, el, close) => {
      if (a === 'do-install' && deferredPrompt) {
        deferredPrompt.prompt();
        await deferredPrompt.userChoice;
        deferredPrompt = null;
        close();
      }
    },
  });
}

/* ---------- Onboarding ---------- */
export function showOnboarding() {
  let goal = 3, u = 'kg';
  const html = `<div class="onb">
    <div class="onb-hero">${logoMark(84)}<h1>down</h1><p>Wir holen dich hoch.</p></div>
    <label class="field"><span>Wie heißt du?</span><input class="input" id="onb-name" placeholder="Dein Vorname" autocomplete="given-name"></label>
    <div class="field"><span>Wie oft willst du pro Woche trainieren?</span>
      <div class="seg" id="onb-goal">${[1, 2, 3, 4, 5, 6].map((n) => `<button data-act="goal" data-v="${n}" class="${n === goal ? 'on' : ''}">${n}×</button>`).join('')}</div></div>
    <div class="field"><span>Einheit</span>
      <div class="seg" id="onb-unit"><button data-act="unit" data-v="kg" class="on">kg</button><button data-act="unit" data-v="lbs">lbs</button></div></div>
    <button class="btn btn-primary wide lg" data-act="go">Los geht's ${icon('up')}</button>
    <p class="fine">Deine Daten bleiben auf deinem Gerät. Kein Konto, kein Abo, keine Werbung.</p>
  </div>`;
  document.body.classList.add('onb-open');
  const s = openSheet(html, {
    full: true, locked: true, cls: 'onb-modal', onClose: () => document.body.classList.remove('onb-open'),
    onAction: (a, el, close) => {
      if (a === 'goal') { goal = +el.dataset.v; s.el.querySelectorAll('#onb-goal button').forEach((b) => b.classList.toggle('on', b === el)); }
      if (a === 'unit') { u = el.dataset.v; s.el.querySelectorAll('#onb-unit button').forEach((b) => b.classList.toggle('on', b === el)); }
      if (a === 'go') {
        Object.assign(state.settings, { name: s.el.querySelector('#onb-name').value.trim(), weeklyGoal: goal, unit: u, onboarded: true });
        save(true);
        close();
        refresh();
        if (!isStandalone()) setTimeout(showInstallGuide, 500);
      }
    },
  });
}

/* ====================================================================== */
/* HEUTE                                                                   */
/* ====================================================================== */
const home = {
  render() {
    const s = state.settings;
    const wk = thisWeekCount(), goal = s.weeklyGoal, st = streak();
    const last = sortedWorkouts()[0];
    const q = QUOTES[Math.floor(Date.now() / 864e5) % QUOTES.length];
    const routines = state.routines.slice(0, 3);
    return `
    <div class="home-top">
      <div><div class="eyebrow">${fmtDate(Date.now(), { weekday: 'long', day: 'numeric', month: 'long' })}</div>
      <h1 class="title">${greeting()}${s.name ? `,<br>${esc(s.name)}` : ''}</h1></div>
      <button class="avatar" data-go="/profile" aria-label="Profil">${s.name ? esc(s.name[0].toUpperCase()) : icon('user')}</button>
    </div>

    ${state.active ? `<button class="card resume" data-go="/active">
      <span class="pulse"></span><div><b>Training läuft</b><small>${esc(state.active.name)} · <span data-elapsed></span></small></div>${icon('chev')}</button>` : ''}

    <section class="card hero">
      <div class="hero-row">
        <div class="hero-ring">${ring(wk / goal, 104, 10)}<div class="ring-txt"><b>${wk}</b><span>von ${goal}</span></div></div>
        <div class="hero-txt">
          <div class="eyebrow">Diese Woche</div>
          <p>${esc(coachLine())}</p>
          ${st ? `<span class="badge fire">${icon('flame')} ${st} ${st === 1 ? 'Woche' : 'Wochen'} in Folge</span>` : ''}
        </div>
      </div>
      ${weekStrip()}
    </section>

    ${state.active ? '' : `<button class="btn btn-primary wide lg start" data-act="quick">${icon('play')} Training starten</button>`}

    <h2 class="sec">Deine Pläne <button class="link" data-go="/training">Alle</button></h2>
    ${routines.length ? `<div class="rt-scroll">${routines.map((r) => `<div class="card rt-mini">
        <b>${esc(r.name)}</b><small>${r.exercises.length} Übungen</small>
        <button class="btn btn-soft sm" data-act="start-rt" data-id="${r.id}">${icon('play')} Start</button></div>`).join('')}
        <button class="card rt-mini add" data-go="/training">${icon('plus')}<small>Neuer Plan</small></button></div>`
      : `<button class="card empty-cta" data-go="/training">${icon('list')}<div><b>Erstelle deinen ersten Plan</b><small>Oder starte mit einer Vorlage – Push, Pull, Beine & mehr.</small></div>${icon('chev')}</button>`}

    ${last ? `<h2 class="sec">Letztes Training <button class="link" data-go="/history">Verlauf</button></h2>${workoutCard(last)}` : ''}

    <div class="quote">„${esc(q)}“</div>

    ${isIOS() && !isStandalone() && state.workouts.length ? `<button class="card warn-cta" data-act="install">${icon('info')}<div><b>Du nutzt Down in Safari</b><small>Safari kann Daten nach längerer Pause löschen. Exportiere eine Sicherung, installiere Down und importiere sie dort.</small></div></button>` : ''}
    ${backupDue() ? `<button class="card empty-cta" data-act="backup">${icon('download')}<div><b>Zeit für eine Sicherung</b><small>${state.workouts.length} Trainings – sichere sie mit einem Tipp.</small></div>${icon('chev')}</button>` : ''}

    ${!isStandalone() ? `<button class="card empty-cta install-cta" data-act="install">${icon('phone')}<div><b>Als App installieren</b><small>Zum Home-Bildschirm hinzufügen – Vollbild & offline.</small></div>${icon('chev')}</button>` : ''}
    `;
  },
  actions: {
    quick: () => startWorkout(),
    'start-rt': (el) => startRoutine(el.dataset.id),
    install: () => showInstallGuide(),
    backup: () => exportBackup(),
  },
};

function startRoutine(id) {
  const r = state.routines.find((x) => x.id === id);
  if (!r) return;
  r.lastUsed = Date.now();
  startWorkout({ name: r.name, exercises: r.exercises, routineId: r.id });
}

/* ====================================================================== */
/* TRAINING (Pläne)                                                        */
/* ====================================================================== */
const training = {
  render() {
    return `<h1 class="title">Training</h1>
    <button class="btn btn-primary wide lg" data-act="quick">${icon('play')} Leeres Training starten</button>
    <div class="row2">
      <button class="card tile" data-act="new-rt">${icon('plus')}<b>Neuer Plan</b></button>
      <button class="card tile" data-go="/exercises">${icon('dumbbell')}<b>Übungen</b></button>
    </div>

    <h2 class="sec">Meine Pläne <span class="count">${state.routines.length}</span></h2>
    ${state.routines.length ? state.routines.map((r) => `<div class="card rt">
        <div class="rt-head"><div><b>${esc(r.name)}</b><small>${r.exercises.length} Übungen${r.lastUsed ? ' · zuletzt ' + relDay(r.lastUsed).toLowerCase() : ''}</small></div>
        <button class="icon-btn" data-act="rt-menu" data-id="${r.id}" aria-label="Optionen">${icon('more')}</button></div>
        <p class="rt-sum">${esc(routineSummary(r))}</p>
        <button class="btn btn-primary wide" data-act="start-rt" data-id="${r.id}">${icon('play')} Plan starten</button>
      </div>`).join('')
      : `<div class="empty small">${icon('list')}<p>Noch keine Pläne. Erstelle einen eigenen oder übernimm eine Vorlage.</p></div>`}

    <h2 class="sec">Vorlagen</h2>
    <div class="list">${TEMPLATES.map((t, i) => `<button class="row" data-act="tpl" data-i="${i}">
      <span class="row-ic">${icon('layers')}</span><span class="row-txt"><b>${esc(t.name)}</b><small>${esc(t.desc)} · ${t.items.length} Übungen</small></span>${icon('plus', 'faint')}</button>`).join('')}</div>`;
  },
  actions: {
    quick: () => startWorkout(),
    'new-rt': () => { routineDraft = null; go('/routine/new'); },
    'start-rt': (el) => startRoutine(el.dataset.id),
    tpl: async (el) => {
      const t = TEMPLATES[+el.dataset.i];
      const ok = await confirmDialog(`Vorlage „${t.name}“ übernehmen?`, t.items.map(([id, n]) => `${n}× ${getExercise(id).name}`).join(', '), 'Zu meinen Plänen');
      if (!ok) return;
      state.routines.push({
        id: uid(), name: t.name, createdAt: Date.now(),
        exercises: t.items.map(([exId, n, reps]) => {
          const ex = getExercise(exId);
          return { exId, note: '', unilateral: false, sets: Array.from({ length: n }, () => newSet(ex.type === 't' ? { time: String(reps) } : { reps: String(reps) })) };
        }),
      });
      save(true);
      toast(`„${t.name}“ hinzugefügt`);
      refresh();
    },
    'rt-menu': async (el) => {
      const r = state.routines.find((x) => x.id === el.dataset.id);
      const v = await actionSheet(r.name, [
        { label: 'Bearbeiten', value: 'edit', icon: 'edit' },
        { label: 'Duplizieren', value: 'dup', icon: 'copy' },
        { label: 'Nach oben', value: 'top', icon: 'up' },
        { label: 'Löschen', value: 'del', icon: 'trash', danger: true },
      ]);
      if (v === 'edit') { routineDraft = null; go('/routine/' + r.id); }
      if (v === 'dup') { state.routines.push({ ...structuredClone(r), id: uid(), name: r.name + ' (Kopie)', lastUsed: null }); save(); refresh(); }
      if (v === 'top') { state.routines.splice(state.routines.indexOf(r), 1); state.routines.unshift(r); save(); refresh(); }
      if (v === 'del' && await confirmDialog(`„${r.name}“ löschen?`, 'Deine bisherigen Trainings bleiben erhalten.', 'Löschen', true)) {
        state.routines.splice(state.routines.indexOf(r), 1); save(); refresh();
      }
    },
  },
};

/* ---------- Plan bearbeiten ---------- */
let routineDraft = null;
const routineCtx = () => ({ w: routineDraft, mode: 'routine', rerender: refresh, persist: () => {} });
const routineView = {
  focus: true,
  render(id) {
    if (!routineDraft || routineDraft.id !== id && !(id === 'new' && routineDraft.isNew)) {
      const r = state.routines.find((x) => x.id === id);
      routineDraft = r ? structuredClone(r) : { id: uid(), isNew: true, name: '', exercises: [] };
    }
    return `${head(routineDraft.isNew ? 'Neuer Plan' : 'Plan bearbeiten', { back: '/training', right: `<button class="btn btn-primary sm" data-act="save-rt">Speichern</button>` })}
      <input class="input title-in" id="rt-name" value="${esc(routineDraft.name)}" placeholder="Name, z. B. Push Day" autocomplete="off">
      <p class="hint">Trage Zielwerte ein – beim Training siehst du sie als Vorschlag. Tippe auf die Satznummer für Aufwärm-, Drop- oder Versagenssätze.</p>
      ${editorHTML(routineCtx())}`;
  },
  actions: {
    ...editorActions(routineCtx),
    'save-rt': () => {
      const d = routineDraft;
      d.name = document.getElementById('rt-name').value.trim() || 'Mein Plan';
      if (!d.exercises.length) return toast('Füge mindestens eine Übung hinzu');
      const clean = { ...d }; delete clean.isNew;
      const i = state.routines.findIndex((x) => x.id === d.id);
      if (i >= 0) state.routines[i] = clean; else state.routines.push({ ...clean, createdAt: Date.now() });
      save(true);
      routineDraft = null;
      toast('Plan gespeichert');
      go('/training', true);
    },
  },
  onInput(e) {
    if (e.target.id === 'rt-name') routineDraft.name = e.target.value;
    else editorInput(routineCtx, e);
  },
};

/* ====================================================================== */
/* AKTIVES TRAINING                                                        */
/* ====================================================================== */
const activeCtx = () => ({ w: state.active, mode: 'active', rerender: refresh, persist: () => save(), onChange: updateLive });

function updateLive() {
  if (!state.active) return;
  const st = workoutStats(state.active);
  const v = document.getElementById('live-vol'), s = document.getElementById('live-sets');
  if (v) v.textContent = fmtVol(st.vol);
  if (s) s.textContent = `${st.sets}/${st.total}`;
}

const active = {
  focus: true,
  render() {
    const w = state.active;
    if (!w) { setTimeout(() => go('/home')); return ''; }
    const st = workoutStats(w);
    return `<header class="bar wk-bar">
        <button class="icon-btn" data-go="/home" aria-label="Minimieren">${icon('minimize')}</button>
        <div class="wk-title"><button data-act="rename">${esc(w.name)} ${icon('edit', 'xs')}</button><span data-elapsed>0:00</span></div>
        <button class="btn btn-primary sm" data-act="finish">Beenden</button>
      </header>
      <div class="live">
        <div><small>Dauer</small><b data-elapsed>0:00</b></div>
        <div><small>Volumen</small><b id="live-vol">${fmtVol(st.vol)}</b></div>
        <div><small>Sätze</small><b id="live-sets">${st.sets}/${st.total}</b></div>
      </div>
      ${editorHTML(activeCtx())}
      <button class="btn btn-ghost wide danger-txt" data-act="discard">${icon('trash')} Training verwerfen</button>`;
  },
  mount() { keepAwake(true); },
  actions: {
    ...editorActions(activeCtx),
    rename: async () => {
      const v = await promptDialog('Training benennen', { value: state.active.name });
      if (v && v.trim()) { state.active.name = v.trim(); save(); refresh(); }
    },
    discard: async () => {
      if (await confirmDialog('Training verwerfen?', 'Alle Sätze dieses Trainings werden gelöscht.', 'Verwerfen', true)) {
        discardActive(); go('/home', true); toast('Training verworfen');
      }
    },
    finish: async () => {
      const w = state.active;
      const all = w.exercises.flatMap((e) => e.sets.map((s) => ({ s, ex: getExercise(e.exId) })));
      const done = all.filter((x) => x.s.done);
      const open = all.filter((x) => !x.s.done);
      const fillable = open.filter((x) => setComplete(x.s, x.ex.type));
      if (!done.length && !fillable.length) {
        if (await confirmDialog('Noch keine Sätze abgehakt', 'Hake deine Sätze mit ✓ ab. Möchtest du das Training stattdessen verwerfen?', 'Training verwerfen', true)) {
          discardActive(); go('/home');
        }
        return;
      }
      if (open.length) {
        const opts = [];
        if (fillable.length) opts.push({ label: `${fillable.length} ausgefüllte Sätze abhaken & beenden`, value: 'fill', icon: 'check' });
        opts.push({ label: `Offene Sätze verwerfen & beenden`, value: 'drop', icon: 'x' }, { label: 'Weiter trainieren', value: 'cont', icon: 'dumbbell' });
        const v = await actionSheet(`${open.length} ${open.length === 1 ? 'Satz ist' : 'Sätze sind'} noch offen`, opts);
        if (!v || v === 'cont') return;
        if (v === 'fill') fillable.forEach((x) => { x.s.done = true; });
      } else if (!(await confirmDialog('Training beenden?', 'Super Arbeit! Dein Training wird gespeichert.', 'Beenden & speichern'))) return;
      const fin = finalizeActive();
      justFinished = fin.id;
      go('/summary/' + fin.id, true);
    },
  },
  onInput(e) { editorInput(activeCtx, e); },
};

/* ---------- Zusammenfassung ---------- */
let justFinished = null;
const summary = {
  focus: true,
  render(id) {
    const w = state.workouts.find((x) => x.id === id);
    if (!w) { setTimeout(() => go('/home')); return ''; }
    const st = workoutStats(w);
    const nth = state.workouts.filter((x) => x.start <= w.start).length;
    const fromRoutine = w.routineId && state.routines.find((r) => r.id === w.routineId);
    const n = state.settings.name;
    return `<div class="sum">
      <div class="sum-hero">
        <div class="sum-badge">${icon('trophy')}</div>
        <h1 class="title center">${w.prs?.length ? 'Neuer Rekord' : 'Stark'}${n ? `, ${esc(n)}` : ''}!</h1>
        <p class="muted center">Training #${nth} abgeschlossen. ${w.prs?.length ? 'Du bist heute über dich hinausgewachsen.' : 'Jedes Training bringt dich ein Stück höher.'}</p>
      </div>
      <div class="stats">
        <div class="stat"><span>Dauer</span><b>${fmtDur(st.duration)}</b></div>
        <div class="stat"><span>Volumen</span><b>${fmtVol(st.vol)}</b></div>
        <div class="stat"><span>Sätze</span><b>${st.sets}</b></div>
      </div>
      ${w.prs?.length ? `<h2 class="sec"><span class="sec-l">${icon('trophy')} Neue Rekorde</span></h2><div class="list">${w.prs.map((p) => `<div class="row"><span class="row-ic pr">${icon('trophy')}</span><span class="row-txt"><b>${esc(getExercise(p.exId).name)}</b><small>${esc(p.label)}</small></span><b class="accent">${esc(p.value)}</b></div>`).join('')}</div>` : ''}
      <h2 class="sec">Übungen</h2>
      ${exerciseSummary(w)}
      <div class="sum-actions">
        <button class="btn btn-soft wide" data-act="share">${icon('share')} Als Bild teilen</button>
        ${fromRoutine ? `<button class="btn btn-soft wide" data-act="update-rt">${icon('repeat')} Plan mit heutigen Werten aktualisieren</button>`
          : `<button class="btn btn-soft wide" data-act="save-rt">${icon('list')} Als Plan speichern</button>`}
        <button class="btn btn-primary wide lg" data-go="/home">Fertig</button>
      </div></div>`;
  },
  mount(root, id) {
    if (justFinished === id) { justFinished = null; setTimeout(confetti, 250); }
  },
  actions: {
    share: () => shareWorkout(currentWorkout()),
    'save-rt': async () => {
      const w = currentWorkout();
      const name = await promptDialog('Plan speichern', { value: w.name, ok: 'Als Plan speichern' });
      if (name == null) return;
      const r = routineFromWorkout(w, name.trim() || w.name);
      state.routines.push(r); w.routineId = r.id; save(true);
      toast('Plan gespeichert'); refresh();
    },
    'update-rt': async () => {
      const w = currentWorkout();
      const r = state.routines.find((x) => x.id === w.routineId);
      if (!r || !(await confirmDialog(`„${r.name}“ aktualisieren?`, 'Übungen, Sätze und Werte von heute werden in den Plan übernommen.', 'Aktualisieren'))) return;
      const nr = routineFromWorkout(w, r.name);
      r.exercises = nr.exercises; save(true); toast('Plan aktualisiert');
    },
  },
};

function currentWorkout() {
  const id = location.hash.split('/')[2];
  return state.workouts.find((x) => x.id === id);
}

function exerciseSummary(w) {
  return w.exercises.map((e) => {
    const ex = getExercise(e.exId);
    const labels = (() => { let n = 0; return e.sets.map((s) => (s.type === 'W' ? 'W' : s.side === 'R' ? `${n}` : `${++n}`) + (s.side || '')); })();
    return `<div class="card exs">
      <button class="exs-title" data-go="/exercise/${esc(ex.id)}">${esc(ex.name)} ${icon('chev', 'xs faint')}</button>
      ${e.note ? `<p class="exs-note">${esc(e.note)}</p>` : ''}
      <ul>${e.sets.map((s, j) => `<li class="t-${s.type}"><span class="sl">${s.type === 'D' || s.type === 'F' ? s.type + (s.side || '') : labels[j]}</span>${esc(bestSetText(s, ex))}${s.type !== 'W' && ex.type === 'w' && num(s.reps) ? `<small>1RM ≈ ${fmt(e1rm(num(s.weight), num(s.reps)), 1)}</small>` : ''}</li>`).join('')}</ul>
    </div>`;
  }).join('') || '<p class="muted">Keine Übungen.</p>';
}

/* ====================================================================== */
/* VERLAUF                                                                 */
/* ====================================================================== */
let calMonth = null;
const historyView = {
  render() {
    const ws = sortedWorkouts();
    const now = new Date();
    if (!calMonth) calMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const m = calMonth;
    const first = (m.getDay() + 6) % 7;
    const daysIn = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    const trained = new Map();
    for (const w of ws) { const k = new Date(w.start).toDateString(); trained.set(k, (trained.get(k) || 0) + 1); }
    const monthCount = ws.filter((w) => { const d = new Date(w.start); return d.getMonth() === m.getMonth() && d.getFullYear() === m.getFullYear(); }).length;
    let cells = '';
    for (let i = 0; i < first; i++) cells += '<span></span>';
    for (let d = 1; d <= daysIn; d++) {
      const dt = new Date(m.getFullYear(), m.getMonth(), d);
      const on = trained.has(dt.toDateString());
      cells += `<span class="d ${on ? 'on' : ''} ${dt.toDateString() === now.toDateString() ? 'today' : ''}">${d}</span>`;
    }
    // Gruppiert nach Monat
    let groups = '', cur = '';
    for (const w of ws) {
      const label = fmtDate(w.start, { month: 'long', year: 'numeric' });
      if (label !== cur) { cur = label; groups += `<h2 class="sec">${label}</h2>`; }
      groups += workoutCard(w);
    }
    return `<div class="title-row"><h1 class="title">Verlauf</h1><button class="btn btn-soft sm" data-act="log">${icon('plus')} Nachtragen</button></div>
      <section class="card cal-card">
        <div class="cal-head"><button class="icon-btn" data-act="m-prev">${icon('back')}</button>
          <div><b>${m.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</b><small>${monthCount} ${monthCount === 1 ? 'Training' : 'Trainings'}</small></div>
          <button class="icon-btn" data-act="m-next">${icon('chev')}</button></div>
        <div class="cal">${['M', 'D', 'M', 'D', 'F', 'S', 'S'].map((d) => `<span class="dh">${d}</span>`).join('')}${cells}</div>
      </section>
      ${ws.length ? groups : `<div class="empty">${icon('calendar')}<p>Hier erscheinen deine Trainings.<br>Starte dein erstes – du wirst es nicht bereuen.</p><button class="btn btn-primary" data-act="quick">${icon('play')} Training starten</button></div>`}`;
  },
  actions: {
    'm-prev': () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1); refresh(); },
    'm-next': () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1); refresh(); },
    quick: () => startWorkout(),
    log: () => { editDraft = null; go('/workout/new/edit'); },
  },
};

/* ---------- Training ansehen ---------- */
const workoutView = {
  render(id) {
    const w = state.workouts.find((x) => x.id === id);
    if (!w) { setTimeout(() => go('/history')); return ''; }
    const st = workoutStats(w);
    return `${head('', { back: '/history', right: `<button class="icon-btn" data-act="w-menu" aria-label="Optionen">${icon('more')}</button>` })}
      <div class="eyebrow">${fmtDate(w.start, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · ${fmtTime(w.start)}</div>
      <h1 class="title">${esc(w.name)}</h1>
      <div class="stats">
        <div class="stat"><span>Dauer</span><b>${fmtDur(st.duration)}</b></div>
        <div class="stat"><span>Volumen</span><b>${fmtVol(st.vol)}</b></div>
        <div class="stat"><span>Sätze</span><b>${st.sets}</b></div>
      </div>
      ${w.note ? `<p class="card note">${esc(w.note)}</p>` : ''}
      ${w.prs?.length ? `<div class="list prs">${w.prs.map((p) => `<div class="row"><span class="row-ic pr">${icon('trophy')}</span><span class="row-txt"><b>${esc(getExercise(p.exId).name)}</b><small>${esc(p.label)}</small></span><b class="accent">${esc(p.value)}</b></div>`).join('')}</div>` : ''}
      <h2 class="sec">Übungen</h2>
      ${exerciseSummary(w)}
      <div class="row2">
        <button class="btn btn-soft" data-act="edit">${icon('edit')} Bearbeiten</button>
        <button class="btn btn-soft" data-act="again">${icon('repeat')} Wiederholen</button>
      </div>`;
  },
  actions: {
    edit: () => { editDraft = null; go(`/workout/${currentWorkout().id}/edit`); },
    again: () => { const w = currentWorkout(); startWorkout({ name: w.name, exercises: w.exercises, routineId: w.routineId }); },
    'w-menu': async () => {
      const w = currentWorkout();
      const v = await actionSheet(w.name, [
        { label: 'Bearbeiten', value: 'edit', icon: 'edit' },
        { label: 'Als Bild teilen', value: 'share', icon: 'share' },
        { label: 'Als Plan speichern', value: 'rt', icon: 'list' },
        { label: 'Notiz', value: 'note', icon: 'note' },
        { label: 'Löschen', value: 'del', icon: 'trash', danger: true },
      ]);
      if (v === 'edit') { editDraft = null; go(`/workout/${w.id}/edit`); }
      if (v === 'share') shareWorkout(w);
      if (v === 'rt') { state.routines.push(routineFromWorkout(w)); save(true); toast('Plan gespeichert'); }
      if (v === 'note') { const t = await promptDialog('Notiz zum Training', { value: w.note || '', multiline: true }); if (t != null) { w.note = t.trim(); save(); refresh(); } }
      if (v === 'del' && await confirmDialog('Training löschen?', 'Das kann nicht rückgängig gemacht werden.', 'Löschen', true)) {
        state.workouts.splice(state.workouts.indexOf(w), 1);
        recomputePRs(); save(true); toast('Training gelöscht'); go('/history', true);
      }
    },
  },
};

function recomputePRs() {
  for (const w of state.workouts) w.prs = detectPRs(w);
}

/* ---------- Training bearbeiten / nachtragen ---------- */
let editDraft = null;
const editCtx = () => ({ w: editDraft, mode: 'edit', rerender: refresh, persist: () => {} });
const toLocalInput = (ts) => { const d = new Date(ts); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

const workoutEdit = {
  focus: true,
  render(id) {
    if (!editDraft || (id === 'new' ? !editDraft.isNew : editDraft.id !== id)) {
      if (id === 'new') {
        const end = Date.now();
        editDraft = { id: uid(), isNew: true, name: 'Training', start: end - 3600000, end, exercises: [] };
      } else {
        const w = state.workouts.find((x) => x.id === id);
        if (!w) { setTimeout(() => go('/history')); return ''; }
        editDraft = structuredClone(w);
      }
    }
    const d = editDraft;
    return `${head(d.isNew ? 'Training nachtragen' : 'Bearbeiten', { back: d.isNew ? '/history' : `/workout/${d.id}`, right: `<button class="btn btn-primary sm" data-act="save-w">Speichern</button>` })}
      <input class="input title-in" id="w-name" value="${esc(d.name)}" placeholder="Name" autocomplete="off">
      <div class="row2 tight">
        <label class="field"><span>Beginn</span><input class="input" type="datetime-local" id="w-start" value="${toLocalInput(d.start)}"></label>
        <label class="field"><span>Dauer (min)</span><input class="input" inputmode="numeric" id="w-dur" value="${Math.round((d.end - d.start) / 60000)}"></label>
      </div>
      <p class="hint">Vergessene Sätze einfach mit „+ Satz“ ergänzen und abhaken. Nur abgehakte Sätze werden gespeichert.</p>
      ${editorHTML(editCtx())}`;
  },
  actions: {
    ...editorActions(editCtx),
    'save-w': () => {
      const d = editDraft;
      const name = document.getElementById('w-name').value.trim();
      const startV = document.getElementById('w-start').value;
      const dur = Math.max(1, num(document.getElementById('w-dur').value) || 60);
      d.name = name || 'Training';
      if (startV) d.start = new Date(startV).getTime();
      d.end = d.start + dur * 60000;
      for (const e of d.exercises) {
        const ex = getExercise(e.exId);
        e.sets = e.sets.filter((s) => s.done || (d.isNew && setComplete(s, ex.type)));
        e.sets.forEach((s) => { s.done = true; delete s.tw; delete s.tr; delete s.tt; delete s.tdist; delete s.tdur; });
      }
      d.exercises = d.exercises.filter((e) => e.sets.length);
      if (!d.exercises.length) return toast('Hake mindestens einen Satz ab');
      const isNew = d.isNew; delete d.isNew;
      const i = state.workouts.findIndex((x) => x.id === d.id);
      if (i >= 0) state.workouts[i] = d; else state.workouts.push(d);
      recomputePRs();
      save(true);
      editDraft = null;
      toast(isNew ? 'Training nachgetragen' : 'Änderungen gespeichert');
      go('/workout/' + d.id, true);
    },
  },
  onInput(e) {
    if (e.target.id === 'w-name') editDraft.name = e.target.value;
    else if (e.target.id === 'w-start') { const v = e.target.value; if (v) { const dur = editDraft.end - editDraft.start; editDraft.start = new Date(v).getTime(); editDraft.end = editDraft.start + dur; } }
    else if (e.target.id === 'w-dur') { const m = num(e.target.value); if (m) editDraft.end = editDraft.start + m * 60000; }
    else editorInput(editCtx, e);
  },
};

/* ====================================================================== */
/* STATISTIK                                                               */
/* ====================================================================== */
let period = 12; // Wochen
const statsView = {
  render() {
    const now = Date.now();
    const ws0 = weekStart(now);
    const weeks = Array.from({ length: period }, (_, i) => { const d = new Date(ws0); d.setDate(d.getDate() - (period - 1 - i) * 7); return d.getTime(); });
    const since = weeks[0];
    const inP = state.workouts.filter((w) => w.start >= since);
    const counts = weekCounts();
    const volByWeek = new Map();
    let totVol = 0, totSets = 0, totDur = 0;
    for (const w of inP) {
      const st = workoutStats(w);
      totVol += st.vol; totSets += st.sets; totDur += st.duration;
      const k = weekStart(w.start); volByWeek.set(k, (volByWeek.get(k) || 0) + st.vol);
    }
    const lbl = (ts, i) => (period <= 12 || i % Math.ceil(period / 8) === 0 ? new Date(ts).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' }).replace(/\.$/, '') : '');
    const countItems = weeks.map((ts, i) => ({ value: counts.get(ts) || 0, label: lbl(ts, i), hl: ts === ws0 }));
    const volItems = weeks.map((ts, i) => ({ value: Math.round(volByWeek.get(ts) || 0), label: lbl(ts, i), hl: ts === ws0 }));

    // Sätze pro Muskel – Durchschnitt der letzten 4 Wochen
    const ms = muscleSets(now - 28 * 864e5);
    const rows = Object.keys(MUSCLES).filter((k) => k !== 'cardio' && k !== 'ganzkoerper')
      .map((k) => ({ k, v: (ms[k] || 0) / 4 })).sort((a, b) => b.v - a.v);
    const mMax = Math.max(22, ...rows.map((r) => r.v));

    // Top-Übungen
    const usage = usageCount();
    const top = Object.entries(usage).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id]) => getExercise(id)).filter((e) => !e.missing);

    // Körpergewicht
    const body = [...state.body].sort((a, b) => a.date - b.date);

    return `<h1 class="title">Statistik</h1>
      <div class="seg">${[[4, '4 Wochen'], [12, '3 Monate'], [52, '1 Jahr']].map(([v, l]) => `<button data-act="period" data-v="${v}" class="${period === v ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="stats four">
        <div class="stat"><span>Trainings</span><b>${inP.length}</b></div>
        <div class="stat"><span>Ø pro Woche</span><b>${fmt(inP.length / period, 1)}</b></div>
        <div class="stat"><span>Volumen</span><b>${fmtVol(totVol)}</b></div>
        <div class="stat"><span>Ø Dauer</span><b>${inP.length ? fmtDur(totDur / inP.length) : '–'}</b></div>
      </div>

      <section class="card chart-card"><div class="cc-head"><b>Trainings pro Woche</b><small>Linie = Wochenziel (${state.settings.weeklyGoal}×)</small></div>
        ${barChart(countItems, { goal: state.settings.weeklyGoal })}</section>

      <section class="card chart-card"><div class="cc-head"><b>Volumen pro Woche</b><small>Gewicht × Wiederholungen, ohne Aufwärmsätze</small></div>
        ${barChart(volItems, { fmtY: (v) => (v >= 1000 ? fmt(v / 1000, 1) + 'k' : v) })}</section>

      <section class="card chart-card">
        <div class="cc-head"><b>Sätze pro Muskel / Woche</b><small>Ø der letzten 4 Wochen · Grün = 10–20 Sätze (Empfehlung für Muskelaufbau)</small></div>
        <div class="mbars">${rows.map((r) => `<div class="mbar"><span>${MUSCLES[r.k]}</span>
          <div class="track"><i class="zone" style="left:${(10 / mMax) * 100}%;width:${(10 / mMax) * 100}%"></i><i class="fill ${r.v >= 10 ? 'ok' : r.v > 0 ? '' : 'none'}" style="width:${(r.v / mMax) * 100}%"></i></div>
          <b>${fmt(r.v, 1)}</b></div>`).join('')}</div>
      </section>

      <h2 class="sec">Körpergewicht <button class="btn btn-soft sm" data-act="add-bw">${icon('plus')} Eintragen</button></h2>
      <section class="card chart-card">
        ${body.length ? `<div class="cc-head"><b>${fmt(body[body.length - 1].weight, 1)} ${unit()}</b><small>${body.length > 1 ? `${fmt(body[body.length - 1].weight - body[0].weight, 1).replace(/^(?!-)/, '+')} ${unit()} seit ${fmtDate(body[0].date, { day: 'numeric', month: 'short' })}` : 'Erster Eintrag'}</small></div>` : ''}
        ${body.length ? lineChart(body.map((b) => ({ x: b.date, y: b.weight })), { fmtY: (v) => fmt(v, 1), fmtX: (x) => fmtDate(x, { day: 'numeric', month: 'short' }) }) : `<div class="chart-empty">Trag dein Gewicht regelmäßig ein, um deinen Verlauf zu sehen.</div>`}
        ${body.length ? `<button class="link sm" data-act="bw-list">Einträge verwalten</button>` : ''}
      </section>

      <h2 class="sec">Deine Top-Übungen <button class="link" data-go="/exercises">Alle</button></h2>
      ${top.length ? `<div class="list">${top.map((ex) => {
        const r = records(ex.id);
        const val = ex.type === 'w' ? (r.maxE ? `${fmt(r.maxE, 1)} ${unit()}` : (r.maxR ? `${fmt(r.maxR)} Wdh.` : '–')) : ex.type === 'b' ? `${fmt(r.maxR)} Wdh.` : ex.type === 't' ? `${fmt(r.maxT)} s` : `${fmt(r.maxD)} km`;
        return `<button class="row" data-go="/exercise/${esc(ex.id)}"><span class="row-txt"><b>${esc(ex.name)}</b><small>${usage[ex.id]}× trainiert · ${ex.type === 'w' ? 'bestes 1RM' : 'Rekord'}</small></span><b class="accent">${val}</b>${icon('chev', 'faint')}</button>`;
      }).join('')}</div>` : `<div class="empty small"><p>Nach deinen ersten Trainings siehst du hier deine Rekorde.</p></div>`}`;
  },
  actions: {
    period: (el) => { period = +el.dataset.v; refresh(); },
    'add-bw': async () => {
      const last = [...state.body].sort((a, b) => b.date - a.date)[0];
      const v = await promptDialog(`Körpergewicht (${unit()})`, { value: last ? String(last.weight).replace('.', ',') : '', inputmode: 'decimal', placeholder: 'z. B. 78,5' });
      const n = num(v);
      if (!n) return;
      state.body.push({ id: uid(), date: Date.now(), weight: n });
      save(true); refresh(); toast('Gewicht eingetragen');
    },
    'bw-list': async () => {
      const items = [...state.body].sort((a, b) => b.date - a.date).slice(0, 30);
      const v = await actionSheet('Eintrag löschen', items.map((b) => ({ label: `${fmtDate(b.date, { day: 'numeric', month: 'short', year: 'numeric' })} – ${fmt(b.weight, 1)} ${unit()}`, value: b.id, icon: 'trash' })));
      if (!v) return;
      state.body = state.body.filter((b) => b.id !== v); save(true); refresh();
    },
  },
};

/* ====================================================================== */
/* ÜBUNGEN                                                                 */
/* ====================================================================== */
let exQ = '', exM = '';
const exercisesView = {
  render() {
    return `${head('Übungen', { back: '/training', right: `<button class="icon-btn" data-act="new-ex" aria-label="Neue Übung">${icon('plus')}</button>` })}
      <label class="search">${icon('search')}<input id="ex-q" type="search" value="${esc(exQ)}" placeholder="Suchen …" autocomplete="off"></label>
      <div class="chips" id="ex-chips">${muscleChips(exM)}</div>
      <div class="list ex-list" id="ex-list">${this.list()}</div>`;
  },
  list() {
    const counts = usageCount();
    const items = filterExercises(exQ, exM);
    return items.map((e) => exerciseRow(e, { act: 'open', count: counts[e.id] })).join('') || `<div class="empty small"><p>Keine Übung gefunden.</p></div>`;
  },
  actions: {
    open: (el) => go('/exercise/' + el.dataset.id),
    muscle: (el) => { exM = el.dataset.m; document.getElementById('ex-chips').innerHTML = muscleChips(exM); document.getElementById('ex-list').innerHTML = exercisesView.list(); },
    'new-ex': async () => { const ex = await createExercise(exQ); if (ex) refresh(); },
  },
  onInput(e) {
    if (e.target.id === 'ex-q') { exQ = e.target.value; document.getElementById('ex-list').innerHTML = exercisesView.list(); }
  },
};

const exerciseView = {
  render(id) {
    const ex = getExercise(id);
    const hist = exerciseHistory(id);
    const r = records(id);
    const u = unit();
    let tiles = '', points = [], chartTitle = '';
    if (ex.type === 'w') {
      tiles = `<div class="stat"><span>1RM (geschätzt)</span><b>${r.maxE ? fmt(r.maxE, 1) + ' ' + u : '–'}</b></div>
        <div class="stat"><span>Max. Gewicht</span><b>${r.maxW ? fmt(r.maxW) + ' ' + u : '–'}</b></div>
        <div class="stat"><span>Bester Satz</span><b>${r.maxVol ? fmt(r.maxVol, 0) + ' ' + u : '–'}</b></div>`;
      points = hist.map((h) => ({ x: h.w.start, y: bestOf(h.sets, ex).maxE })).filter((p) => p.y).reverse();
      chartTitle = 'Geschätztes 1RM';
    } else if (ex.type === 'b') {
      tiles = `<div class="stat"><span>Meiste Wdh.</span><b>${r.maxR || '–'}</b></div><div class="stat"><span>Zusatzgewicht</span><b>${r.maxW ? fmt(r.maxW) + ' ' + u : '–'}</b></div><div class="stat"><span>Einheiten</span><b>${hist.length}</b></div>`;
      points = hist.map((h) => ({ x: h.w.start, y: bestOf(h.sets, ex).maxR })).filter((p) => p.y).reverse();
      chartTitle = 'Meiste Wiederholungen';
    } else if (ex.type === 't') {
      tiles = `<div class="stat"><span>Längste Zeit</span><b>${r.maxT ? fmtClock(r.maxT) : '–'}</b></div><div class="stat"><span>Einheiten</span><b>${hist.length}</b></div>`;
      points = hist.map((h) => ({ x: h.w.start, y: bestOf(h.sets, ex).maxT })).filter((p) => p.y).reverse();
      chartTitle = 'Längste Zeit (s)';
    } else {
      tiles = `<div class="stat"><span>Weiteste Distanz</span><b>${r.maxD ? fmt(r.maxD) + ' km' : '–'}</b></div><div class="stat"><span>Längste Dauer</span><b>${r.maxT ? fmt(r.maxT) + ' min' : '–'}</b></div>`;
      points = hist.map((h) => ({ x: h.w.start, y: bestOf(h.sets, ex).maxD })).filter((p) => p.y).reverse();
      chartTitle = 'Distanz (km)';
    }
    return `${head('', { back: '/exercises', right: ex.custom ? `<button class="icon-btn" data-act="ex-menu" aria-label="Optionen">${icon('more')}</button>` : '' })}
      <div class="eyebrow">${esc(MUSCLES[ex.muscle] || '')}${ex.secondary.length ? ' · ' + ex.secondary.map((s) => MUSCLES[s]).join(', ') : ''}</div>
      <h1 class="title">${esc(ex.name)}</h1>
      <p class="muted">${esc(ex.equipment)}${ex.custom ? ' · Eigene Übung' : ''}</p>
      <div class="stats">${tiles}</div>
      <section class="card chart-card"><div class="cc-head"><b>${chartTitle}</b><small>Bester Satz pro Training</small></div>
        ${lineChart(points, { fmtY: (v) => fmt(v, 1), fmtX: (x) => fmtDate(x, { day: 'numeric', month: 'short' }) })}</section>
      ${ex.type === 'w' && r.maxE ? `<section class="card"><div class="cc-head"><b>Wiederholungs-Rechner</b><small>Basierend auf deinem 1RM von ${fmt(r.maxE, 1)} ${u}</small></div>
        <div class="rm-grid">${[1, 3, 5, 8, 10, 12].map((n) => `<div><small>${n} Wdh.</small><b>${fmt(Math.round((r.maxE / (n === 1 ? 1 : 1 + n / 30)) * 2) / 2, 1)}</b></div>`).join('')}</div></section>` : ''}
      <h2 class="sec">Verlauf <span class="count">${hist.length}</span></h2>
      ${hist.length ? hist.slice(0, 30).map((h) => `<button class="card exs" data-go="/workout/${h.w.id}">
          <div class="exs-title">${relDay(h.w.start)} <small>${esc(h.w.name)}</small></div>
          <ul>${h.sets.map((s) => `<li class="t-${s.type}"><span class="sl">${s.type === 'N' ? '•' : s.type}${s.side || ''}</span>${esc(bestSetText(s, ex))}</li>`).join('')}</ul></button>`).join('')
        : `<div class="empty small"><p>Du hast diese Übung noch nicht gemacht.</p></div>`}`;
  },
  actions: {
    'ex-menu': async () => {
      const id = location.hash.split('/')[2];
      const ex = getExercise(id);
      const v = await actionSheet(ex.name, [{ label: 'Bearbeiten', value: 'edit', icon: 'edit' }, { label: 'Löschen', value: 'del', icon: 'trash', danger: true }]);
      if (v === 'edit') { await createExercise('', ex); refresh(); }
      if (v === 'del') {
        const used = state.workouts.some((w) => w.exercises.some((e) => e.exId === id)) || state.routines.some((r) => r.exercises.some((e) => e.exId === id));
        if (used) return toast('Wird in Trainings oder Plänen verwendet – kann nicht gelöscht werden');
        if (await confirmDialog('Übung löschen?', '', 'Löschen', true)) {
          state.customExercises = state.customExercises.filter((e) => e.id !== id); save(true); go('/exercises');
        }
      }
    },
  },
};

/* ====================================================================== */
/* PROFIL                                                                  */
/* ====================================================================== */
const profile = {
  render() {
    const s = state.settings;
    const total = state.workouts.length;
    const vol = state.workouts.reduce((a, w) => a + workoutStats(w).vol, 0);
    const prs = state.workouts.reduce((a, w) => a + (w.prs?.length || 0), 0);
    const first = sortedWorkouts().at(-1);
    const sw = (on, act) => `<button class="switch ${on ? 'on' : ''}" data-act="${act}" role="switch" aria-checked="${on}"></button>`;
    const row = (ic, label, value, act) => `<button class="row" data-act="${act}"><span class="row-ic">${icon(ic)}</span><span class="row-txt"><b>${label}</b></span><span class="row-val">${value}</span>${icon('chev', 'faint')}</button>`;
    const theme = { dark: 'Dunkel', light: 'Hell', auto: 'System' }[s.theme];
    return `<div class="prof">
        <button class="avatar xl" data-act="name">${s.name ? esc(s.name[0].toUpperCase()) : icon('user')}</button>
        <h1 class="title center">${esc(s.name || 'Dein Profil')}</h1>
        <p class="muted center">${first ? `Dabei seit ${fmtDate(first.start, { month: 'long', year: 'numeric' })}` : 'Bereit für dein erstes Training'}</p>
      </div>
      <div class="stats">
        <div class="stat"><span>Trainings</span><b>${total}</b></div>
        <div class="stat"><span>Volumen</span><b>${fmtVol(vol)}</b></div>
        <div class="stat"><span>Rekorde</span><b>${prs}</b></div>
      </div>

      <h2 class="sec">Einstellungen</h2>
      <div class="list">
        ${row('user', 'Name', esc(s.name || '–'), 'name')}
        ${row('target', 'Wochenziel', `${s.weeklyGoal}× pro Woche`, 'goal')}
        ${row('scale', 'Einheit', s.unit, 'unit')}
        ${row('timer', 'Standard-Pause', fmtClock(s.rest) + ' min', 'rest')}
        ${row('sun', 'Design', theme, 'theme')}
        <div class="row"><span class="row-ic">${icon('sound')}</span><span class="row-txt"><b>Ton nach der Pause</b></span>${sw(s.sound, 'tg-sound')}</div>
        <div class="row"><span class="row-ic">${icon('vibrate')}</span><span class="row-txt"><b>Vibration</b><small>Nur auf Android verfügbar</small></span>${sw(s.vibrate, 'tg-vibrate')}</div>
        <div class="row"><span class="row-ic">${icon('eye')}</span><span class="row-txt"><b>Bildschirm anlassen</b><small>Während des Trainings</small></span>${sw(s.keepAwake, 'tg-awake')}</div>
      </div>

      <h2 class="sec">Deine Daten</h2>
      <div class="list">
        <button class="row" data-act="export"><span class="row-ic">${icon('download')}</span><span class="row-txt"><b>Sicherung exportieren</b><small>${s.lastBackup ? 'Zuletzt ' + relDay(s.lastBackup).toLowerCase() : 'Noch nie gesichert'}</small></span>${icon('chev', 'faint')}</button>
        <button class="row" data-act="import"><span class="row-ic">${icon('upload')}</span><span class="row-txt"><b>Sicherung importieren</b><small>z. B. auf neuem Handy</small></span>${icon('chev', 'faint')}</button>
        <button class="row danger" data-act="reset"><span class="row-ic">${icon('trash')}</span><span class="row-txt"><b>Alle Daten löschen</b></span></button>
      </div>
      <input type="file" id="imp-file" accept="application/json,.json" hidden>

      <h2 class="sec">App</h2>
      <div class="list">
        ${isStandalone() ? '' : `<button class="row" data-act="install"><span class="row-ic">${icon('phone')}</span><span class="row-txt"><b>Zum Home-Bildschirm hinzufügen</b></span>${icon('chev', 'faint')}</button>`}
        <div class="row"><span class="row-ic">${icon('info')}</span><span class="row-txt"><b>Down</b><small>Version 2.0 · Deine Daten bleiben auf diesem Gerät.</small></span></div>
      </div>
      <p class="fine center brand-foot">${logoMark(22)} Down holt dich hoch.</p>`;
  },
  actions: {
    name: async () => { const v = await promptDialog('Wie heißt du?', { value: state.settings.name, placeholder: 'Vorname' }); if (v != null) { state.settings.name = v.trim(); save(); refresh(); } },
    goal: async () => { const v = await actionSheet('Wochenziel', [1, 2, 3, 4, 5, 6, 7].map((n) => ({ label: `${n}× pro Woche`, value: n, on: n === state.settings.weeklyGoal }))); if (v) { state.settings.weeklyGoal = v; save(); refresh(); } },
    unit: async () => { const v = await actionSheet('Einheit', [{ label: 'Kilogramm (kg)', value: 'kg', on: state.settings.unit === 'kg' }, { label: 'Pfund (lbs)', value: 'lbs', on: state.settings.unit === 'lbs' }]); if (v) { state.settings.unit = v; save(); refresh(); } },
    rest: async () => { const v = await actionSheet('Standard-Pause', REST_OPTIONS.filter(Boolean).map((n) => ({ label: fmtClock(n) + ' min', value: n, on: n === state.settings.rest }))); if (v) { state.settings.rest = v; save(); refresh(); } },
    theme: async () => {
      const v = await actionSheet('Design', [{ label: 'Dunkel', value: 'dark' }, { label: 'Hell', value: 'light' }, { label: 'Wie System', value: 'auto' }].map((o) => ({ ...o, on: o.value === state.settings.theme })));
      if (v) { state.settings.theme = v; save(); window.dispatchEvent(new Event('down:theme')); refresh(); }
    },
    'tg-sound': () => { state.settings.sound = !state.settings.sound; save(); refresh(); },
    'tg-vibrate': () => { state.settings.vibrate = !state.settings.vibrate; save(); refresh(); },
    'tg-awake': () => { state.settings.keepAwake = !state.settings.keepAwake; save(); refresh(); },
    install: () => showInstallGuide(),
    export: () => exportBackup(),
    import: () => document.getElementById('imp-file').click(),
    reset: async () => {
      if (!(await confirmDialog('Wirklich alles löschen?', 'Alle Trainings, Pläne und Einstellungen werden unwiderruflich gelöscht. Exportiere vorher eine Sicherung!', 'Alles löschen', true))) return;
      resetAll(); location.hash = ''; location.reload();
    },
  },
  async onChange(e) {
    if (e.target.id !== 'imp-file' || !e.target.files[0]) return;
    try {
      const text = await e.target.files[0].text();
      if (!(await confirmDialog('Sicherung importieren?', 'Deine aktuellen Daten werden durch die Sicherung ersetzt.', 'Importieren', true))) return;
      importData(text);
      toast(`${state.workouts.length} Trainings importiert`);
      window.dispatchEvent(new Event('down:theme'));
      refresh();
    } catch (err) {
      toast(err.message || 'Import fehlgeschlagen');
    } finally { e.target.value = ''; }
  },
};

/* ---------- Globale Aktionen ---------- */
export const globalActions = {
  back: (el) => back(el.dataset.fallback),
  'rest-minus': () => adjustRest(-15),
  'rest-plus': () => adjustRest(15),
  'rest-skip': () => stopRest(),
};

export const views = {
  home, training, routine: routineView, active, summary, history: historyView,
  workout: workoutView, workoutEdit, stats: statsView, exercises: exercisesView, exercise: exerciseView, profile,
};
