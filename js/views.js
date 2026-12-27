import { state, save, uid, exportData, importData, resetAll } from './store.js';
import { getExercise, MUSCLES, TEMPLATES, allExercises } from './exercises.js';
import {
  sortedWorkouts, workoutStats, streak, thisWeekCount, weekStart, weekCounts, muscleSets,
  exerciseHistory, bestOf, bestSetText, records, e1rm, detectPRs, usageCount,
} from './stats.js';
import {
  esc, icon, logoMark, fmt, num, fmtVol, fmtDur, fmtClock, fmtDate, fmtTime, relDay, relDayIn, dayDiff, unit, exUnit, entryUnit, avatarHTML, myAvatar, eqChip, exThumb,
  toast, openSheet, actionSheet, confirmDialog, promptDialog, confetti, isStandalone, isIOS, isAndroid, APK_URL,
} from './util.js';
import { lineChart, barChart, ring } from './charts.js';
import { editorHTML, editorActions, editorInput, REST_OPTIONS } from './editor.js';
import { exerciseRow, filterExercises, createExercise, lazyFill, filterBar, filterPanel, filterAction, filterSummary, lastTopSets } from './picker.js';
import { startWorkout, finalizeActive, discardActive, routineFromWorkout, routineSummary, newSet, entriesFrom, setComplete, FIELDS } from './workout.js';
import { shareWorkout } from './share.js';
import { stopRest, adjustRest, keepAwake } from './timer.js';
import { go, refresh, back } from './nav.js';
import { bodyMap, exerciseLevels, fineSets, fineName, recovery, recoveryLabel, balance, rateWorkout, rateWeek, heatLegend, bindMap, FINE_KEYS } from './anatomy.js';
import { howTo, mountMove } from './moves.js';
import { toggleFav, alternatives } from './exinfo.js';
import { miniBodies } from './minibody.js';
import { habitsPane, habitActions, invalidate as invalidateHabits, todaySummary, habitChip, dk as dayKey } from './habits.js';
import { openDay, entry as jEntry, moodOf as jMood, moodStrip, memory as jMemory, moodInsight, journalStreak, eveningCard } from './journal.js';
/** Muskelverteilung einer Übungsliste (für den Mini-Körper) */
function planWeights(ids) {
  const w = {};
  for (const id of ids) { const ex = getExercise(id); if (ex.missing) continue; w[ex.muscle] = (w[ex.muscle] || 0) + 1; for (const m of ex.secondary || []) w[m] = (w[m] || 0) + 0.35; }
  const max = Math.max(0, ...Object.values(w)); if (max) for (const k in w) w[k] /= max;
  return w;
}
import { GOAL_TYPES, goalTitle, goalProgress, paceText, addGoal, activeGoals, currentValue } from './goals.js';
import { ACCENTS, accentHex, applyAccent } from './theme.js';
import { openPicker } from './picker.js';
import { communityView, userView, groupView, friendNews, warmFriendFeed } from './community.js';
import { circuitView } from './circuit.js';
import { programCard, programActions, programsView, programView, mobilityView, sessionView, extraRow, startExtra, figureSheet } from './program.js';
import { activitySheet, activityCard, activityMenu, sortedActivities } from './activity.js';
import { notifySupported, notifyOn, enableNotify, disableNotify, testNotify, APP_VERSION, appOutdated, needsAppUpdate, nativeAllowed, openNotifySettings, APK_DIRECT } from './notify.js';
import { winterOn, WINTER_QUOTES, applyWinter } from './winter.js';
import { postSection, postSheet, postOf, showPhotos, moodTag } from './posts.js';
import { cloudReady, isLoggedIn, currentUser, signIn, signUp, signOut, resetPassword } from './cloud.js';
import { syncNow, statusText, status as syncStatus, clearCloudCache } from './sync.js';

/* ====================================================================== */
const QUOTES = [
  'Niemand kommt, um dich zu retten. Steh auf und mach es selbst.',
  'Dein Kopf gibt bei 40 Prozent auf. Der Rest gehört dir – hol ihn dir.',
  'Du bist nicht müde. Du bist bequem geworden. Das ist heilbar.',
  'Motivation ist ein Gast. Disziplin wohnt hier.',
  'Such dir heute das, was dir am meisten stinkt. Und dann mach genau das.',
  'Die Stimme, die „morgen“ sagt, hat noch nie etwas aufgebaut.',
  'Keiner wird dich je so hart rannehmen wie das Leben. Also trainier härter.',
  'Schweiß heute oder Ausreden morgen. Beides fühlt sich nicht gut an – nur eins macht stärker.',
  'Merk dir jeden Satz, den du durchgezogen hast, obwohl du nicht wolltest. Das ist dein Vorrat für harte Tage.',
  'Du verhandelst mit dir selbst? Dann verlier wenigstens nicht.',
  'Bequemlichkeit ist ein leiser Dieb. Sie nimmt dir jeden Tag ein bisschen.',
  'Schmerz ist eine Nachricht, kein Befehl.',
  'Es geht nicht darum, ob du Lust hast. Es geht darum, wer du sein willst.',
  'Wenn es leicht wäre, würden es alle machen. Machen sie aber nicht.',
  'Werde der Mensch, mit dem dein altes Ich nicht mithalten kann.',
  'Unten ist kein Ort zum Bleiben. Nur zum Abstoßen.',
  'Jeder Wecker, den du schlägst, ist ein Rekord, den keiner sieht. Du schon.',
  'Halbe Sachen bringen halbe Ergebnisse. Und du bist kein halber Mensch.',
  'Hart zu dir sein heißt nicht, dich zu hassen. Es heißt, an dich zu glauben.',
  'Leiden ist freiwillig. Wachsen auch. Such dir beides aus.',
  'Du wirst nicht stärker, wenn es leicht ist. Du wirst stärker, wenn du weitermachst, obwohl es schwer ist.',
  'Die anderen schlafen. Gut. Dann hast du die Hantelbank für dich.',
];
const quoteOfDay = (n = 0) => {
  const list = winterOn() ? [...WINTER_QUOTES, ...QUOTES] : QUOTES;
  return list[(Math.floor(Date.now() / 864e5) + n) % list.length];
};
let quoteShift = 0;

const greeting = () => {
  const h = new Date().getHours();
  return h < 5 ? 'Gute Nacht' : h < 11 ? 'Guten Morgen' : h < 17 ? 'Hallo' : h < 22 ? 'Guten Abend' : 'Gute Nacht';
};

function coachLine() {
  const last = sortedWorkouts()[0];
  const wk = thisWeekCount(), goal = state.settings.weeklyGoal;
  if (!last) return 'Tag eins. Kein Plan ist perfekt – Anfangen schon. Los.';
  const days = dayDiff(last.start);
  if (days >= 7) return `${days} Tage nichts. Schluss mit Ausreden – heute geht's zurück ins Gym.`;
  if (days >= 3) return `${days} Tage Pause. Genug erholt. Zeit, wieder Arbeit abzuliefern.`;
  if (days === 0 && wk >= goal) return 'Erledigt. Wochenziel steht. Morgen wieder – kein Ausruhen auf Erfolgen.';
  if (days === 0) return 'Heute geliefert. Jetzt essen, schlafen, wachsen.';
  if (wk >= goal) return 'Wochenziel geknackt. Alles ab jetzt baut den Vorsprung aus.';
  if (goal - wk === 1) return 'Ein Training fehlt noch. Nicht verhandeln – holen.';
  return `Noch ${goal - wk} Trainings diese Woche. Kein Mensch macht die für dich.`;
}

/* ---------- Rekorde & Ziele (Startseite) ---------- */
function prCard() {
  const ws = sortedWorkouts();
  if (!ws.length) return '';
  const recent = [];
  for (const w of ws) {
    if (dayDiff(w.start) > 14) break;
    for (const p of w.prs || []) if (!recent.some((r) => r.exId === p.exId)) recent.push({ ...p, ts: w.start });
  }
  if (recent.length) {
    return `<section class="card pr-card">
      <div class="pr-head"><span class="pr-tag">${icon('trophy')} Gebrochen</span><small>${recent.length} ${recent.length === 1 ? 'Rekord' : 'Rekorde'} in 14 Tagen</small></div>
      ${recent.slice(0, 3).map((p) => `<button class="pr-row" data-go="/exercise/${esc(p.exId)}"><span><b>${esc(getExercise(p.exId).name)}</b><small>${esc(p.label)} · ${relDay(p.ts)}</small></span><b class="accent">${esc(p.value)}</b></button>`).join('')}
      <p class="pr-line">Du hast ihn gebrochen. Und du brichst ihn wieder.</p>
    </section>`;
  }
  // Kein frischer Rekord: der älteste Rekord unter den Top-Übungen
  const usage = usageCount();
  const top = Object.entries(usage).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id]) => id);
  let pick = null;
  for (const id of top) {
    const ex = getExercise(id);
    if (ex.missing) continue;
    const prW = ws.find((w) => (w.prs || []).some((p) => p.exId === id));
    const since = prW ? prW.start : (ws.filter((w) => w.exercises.some((e) => e.exId === id)).at(-1) || {}).start;
    if (!since) continue;
    const best = bestSetText(records(id).best || {}, ex);
    if (!pick || since < pick.since) pick = { id, ex, since, best };
  }
  if (!pick) return '';
  const d = dayDiff(pick.since);
  return `<button class="card pr-card idle" data-go="/exercise/${esc(pick.id)}">
    <div class="pr-head"><span class="pr-tag">${icon('target')} Rekord wartet</span><small>${d ? `seit ${d} ${d === 1 ? 'Tag' : 'Tagen'}` : 'seit heute'}</small></div>
    <div class="pr-row"><span><b>${esc(pick.ex.name)}</b><small>Bestwert: ${esc(pick.best || '–')}</small></span>${icon('chev')}</div>
    <p class="pr-line">${d < 7 ? 'Der nächste Rekord liegt schon bereit. Hol ihn dir.' : `${d} Tage ohne neuen Rekord. Zeit, ihn zu brechen.`}</p>
  </button>`;
}

function goalCard(g, { compact = false } = {}) {
  const p = goalProgress(g);
  const u = g.type === 'weight' ? ' ' + unit() : g.type === 'reps' ? ' Wdh.' : '';
  const st = { done: 'Erreicht', missed: 'Abgelaufen', behind: 'Hinter Plan', ahead: 'Vor Plan', ontrack: 'Im Plan' }[p.status];
  return `<button class="card goal ${p.status}" data-act="goal" data-id="${g.id}">
    <div class="goal-top"><b>${esc(goalTitle(g))}</b><span class="gchip ${p.status}">${st}</span></div>
    <div class="goal-bar"><i style="width:${(p.pct * 100).toFixed(1)}%"></i><em style="left:${(p.timePct * 100).toFixed(1)}%"></em></div>
    <div class="goal-meta"><span>${fmt(p.cur, 1)}${u} / ${fmt(g.target, 1)}${u}</span><span>${p.done ? fmtDate(g.achievedAt || Date.now(), { day: 'numeric', month: 'short' }) : p.daysLeft >= 0 ? `bis ${fmtDate(g.deadline, { day: 'numeric', month: 'short' })}` : 'Frist vorbei'}</span></div>
    ${compact ? '' : `<small class="goal-pace">${esc(paceText(g, p))}</small>`}
  </button>`;
}

function goalsSection() {
  const gs = activeGoals().sort((a, b) => a.deadline - b.deadline).slice(0, 2);
  return `<h2 class="sec">Ziele <span class="sec-r"><button class="link" data-act="new-goal">${icon('plus')} Ziel</button>${(state.goals || []).length ? '<button class="link" data-go="/goals">Alle</button>' : ''}</span></h2>
    ${gs.length ? gs.map((g) => goalCard(g, { compact: true })).join('') : `<button class="card empty-cta" data-act="new-goal">${icon('target')}<div><b>Setz dir ein Ziel mit Frist</b><small>z. B. 100 kg Bankdrücken in 90 Tagen. Ohne Frist ist es nur ein Wunsch.</small></div>${icon('chev')}</button>`}`;
}

const DAY = 864e5;
const dateInput = (ts) => { const d = new Date(ts); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };

export function newGoalSheet() {
  const f = { type: 'weight', exId: null, target: '', deadline: Date.now() + 90 * DAY };
  const top = Object.entries(usageCount()).sort((a, b) => b[1] - a[1]).map(([id]) => id);
  f.exId = top.find((id) => getExercise(id).type === 'w') || 'bench';
  const html = () => {
    const ex = getExercise(f.exId);
    const g = { ...f, target: num(f.target), createdAt: Date.now() };
    const cur = f.type === 'workouts' ? 0 : currentValue(g);
    const days = Math.ceil((f.deadline - Date.now()) / DAY);
    const u = f.type === 'weight' ? ' ' + unit() : f.type === 'reps' ? ' Wdh.' : ' Trainings';
    const tgt = num(f.target);
    const preview = tgt && days > 0 ? (f.type === 'workouts'
      ? `${fmt(tgt / (days / 7), 1)} Trainings pro Woche`
      : tgt <= cur ? 'Das hast du schon geschafft – setz es höher.'
      : `Von ${fmt(cur, 1)} auf ${fmt(tgt, 1)}${u}: +${fmt((tgt - cur) / (days / 7), 2)}${u} pro Woche`) : 'Zielwert und Datum wählen.';
    return `<div class="sh-top"><b>Neues Ziel</b><button class="icon-btn" data-close>${icon('close')}</button></div>
      <div class="seg">${Object.entries(GOAL_TYPES).map(([k, l]) => `<button data-act="g-type" data-v="${k}" class="${f.type === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${f.type === 'workouts' ? '' : `<button class="row field-row" data-act="g-ex"><span class="row-txt"><small>Übung</small><b>${esc(ex.name)}</b></span><span class="row-val">${cur ? 'Jetzt ' + fmt(cur, 1) + u : ''}</span>${icon('chev', 'faint')}</button>`}
      <label class="field"><span>Ziel${f.type === 'weight' ? ` (${unit()})` : f.type === 'reps' ? ' (Wdh.)' : ' (Anzahl Trainings)'}</span>
        <input id="g-target" inputmode="decimal" value="${esc(f.target)}" placeholder="${f.type === 'weight' ? 'z. B. 100' : f.type === 'reps' ? 'z. B. 20' : 'z. B. 36'}"></label>
      <div class="field"><span>Frist</span>
        <div class="chips">${[30, 60, 90, 180].map((d) => `<button class="chip ${Math.abs(days - d) <= 0 ? 'on' : ''}" data-act="g-days" data-v="${d}">${d} Tage</button>`).join('')}</div>
        <input id="g-date" type="date" value="${dateInput(f.deadline)}" min="${dateInput(Date.now() + DAY)}"></div>
      <p class="goal-preview" id="g-prev">${icon('flame')} ${esc(preview)}</p>
      <button class="btn btn-primary wide lg" data-act="g-save">Ziel setzen</button>`;
  };
  const s = openSheet('<div class="goal-sheet"></div>', {
    onAction: async (act, el, close) => {
      if (act === 'g-type') { f.type = el.dataset.v; draw(); }
      if (act === 'g-days') { f.deadline = Date.now() + +el.dataset.v * DAY; draw(); }
      if (act === 'g-ex') { const r = await openPicker({ multi: false, title: 'Übung wählen' }); const id = Array.isArray(r) ? r[0] : r; if (id) { f.exId = id; draw(); } }
      if (act === 'g-save') {
        const t = num(f.target);
        if (!t) return toast('Bitte einen Zielwert eingeben');
        if (f.deadline <= Date.now()) return toast('Die Frist muss in der Zukunft liegen');
        addGoal({ type: f.type, exId: f.exId, target: t, deadline: f.deadline });
        close(); toast('Ziel gesetzt. Jetzt liefern.'); refresh();
      }
    },
  });
  const box = s.el.querySelector('.goal-sheet');
  const draw = () => { box.innerHTML = html(); };
  box.addEventListener('input', (e) => {
    if (e.target.id === 'g-target') { f.target = e.target.value; const pos = e.target.selectionStart; draw(); const i = box.querySelector('#g-target'); i.focus(); i.setSelectionRange(pos, pos); }
  });
  box.addEventListener('change', (e) => {
    if (e.target.id === 'g-date' && e.target.value) { const [y, m, d] = e.target.value.split('-').map(Number); f.deadline = new Date(y, m - 1, d, 23, 59).getTime(); draw(); }
  });
  draw();
}

async function goalMenu(id) {
  const g = (state.goals || []).find((x) => x.id === id);
  if (!g) return;
  const v = await actionSheet(goalTitle(g), [
    ...(g.exId ? [{ label: 'Übung ansehen', value: 'ex', icon: 'chart' }] : []),
    { label: 'Frist um 30 Tage verlängern', value: 'ext', icon: 'calendar' },
    { label: 'Ziel löschen', value: 'del', icon: 'trash', danger: true },
  ]);
  if (v === 'ex') go('/exercise/' + g.exId);
  if (v === 'ext') { g.deadline = Math.max(g.deadline, Date.now()) + 30 * DAY; save(true); refresh(); }
  if (v === 'del' && (await confirmDialog('Ziel löschen?', '', 'Löschen', true))) { state.goals = state.goals.filter((x) => x.id !== id); save(true); refresh(); }
}

const goalsView = {
  render() {
    const all = [...(state.goals || [])];
    const open = all.filter((g) => !g.achievedAt).sort((a, b) => a.deadline - b.deadline);
    const done = all.filter((g) => g.achievedAt).sort((a, b) => b.achievedAt - a.achievedAt);
    return `${head('Ziele', { back: '/home', right: `<button class="icon-btn" data-act="new-goal" aria-label="Neues Ziel">${icon('plus')}</button>` })}
      <p class="muted">Ein Ziel ohne Frist ist nur ein Wunsch. Die Linie im Balken zeigt, wo du heute sein solltest.</p>
      ${open.length ? open.map((g) => goalCard(g)).join('') : `<div class="empty small"><p>Keine offenen Ziele.</p><button class="btn btn-primary" data-act="new-goal">${icon('plus')} Ziel setzen</button></div>`}
      ${done.length ? `<h2 class="sec">Erreicht <span class="count">${done.length}</span></h2>${done.map((g) => goalCard(g, { compact: true })).join('')}` : ''}`;
  },
  actions: { 'new-goal': () => newGoalSheet(), goal: (el) => goalMenu(el.dataset.id) },
};

const head = (title, { back: b = null, right = '' } = {}) => `<header class="bar">
  ${b ? `<button class="icon-btn" data-act="back" data-fallback="${esc(b)}" aria-label="Zurück">${icon('back')}</button>` : '<span></span>'}
  <h2 class="bar-title">${esc(title)}</h2>
  <div class="bar-right">${right}</div></header>`;

/** Trainingskarte im Verlauf: Kopf, Kennzahlen, wischbare Seiten (Foto · Übungen · Muskeln · Rekord) */
function workoutCard(w) {
  const st = workoutStats(w);
  const post = postOf(w.id);
  const prs = w.prs || [];
  const exRows = w.exercises.slice(0, 3).map((e) => {
    const ex = getExercise(e.exId);
    const n = e.sets.filter((s) => s.type !== 'W').length;
    const pr = prs.some((p) => p.exId === e.exId);
    return `<li>${exThumb(ex)}<span><b>${n} ${n === 1 ? 'Satz' : 'Sätze'}</b> ${esc(ex.name)}</span>${pr ? `<i class="wp-medal" title="Rekord">${icon('trophy')}</i>` : ''}</li>`;
  }).join('');
  const more = w.exercises.length > 3 ? `<li class="more">+ ${w.exercises.length - 3} weitere ${w.exercises.length - 3 === 1 ? 'Übung' : 'Übungen'}</li>` : '';
  const slides = [];
  if (post?.photo) slides.push(`<div class="wp-slide wp-photo"><div class="ph"><img data-photo="p:${esc(post.id)}" alt=""></div></div>`);
  const pw = planWeights(w.exercises.flatMap((e) => Array(Math.max(1, e.sets.filter((x) => x.type !== 'W').length)).fill(e.exId)));
  slides.push(`<div class="wp-slide wp-exs"><ul class="wp-ex">${exRows}${more}</ul>${Object.keys(pw).length ? `<span class="wp-mus">${miniBodies(pw)}</span>` : ''}</div>`);
  if (prs.length) {
    const p = prs[0];
    slides.push(`<div class="wp-slide wp-hl">${icon('trophy')}<b>${prs.length === 1 ? 'Neuer Rekord' : `${prs.length} neue Rekorde`}</b><span>${esc(p.label)} bei ${esc(getExercise(p.exId).name)}: ${esc(p.value)}</span></div>`);
  }
  return `<article class="card wpost" data-go="/workout/${w.id}">
    <div class="wp-head"><span class="wp-t"><b>${esc(w.name)}</b><small>${relDay(w.start)} · ${fmtTime(w.start)}</small></span>${icon('chev', 'faint')}</div>
    ${post?.stats?.mood ? moodTag(post.stats.mood) : ''}${post?.text ? `<p class="wc-text">„${esc(post.text)}“</p>` : ''}
    <div class="wp-stats"><div><small>Dauer</small><b>${fmtDur(st.duration)}</b></div><div><small>Volumen</small><b>${fmtVol(st.vol)}</b></div><div><small>${prs.length ? 'Rekorde' : 'Sätze'}</small><b>${prs.length || st.sets}</b></div></div>
    <div class="wp-car">${slides.join('')}</div>
    ${slides.length > 1 ? `<div class="wp-dots">${slides.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}
  </article>`;
}

/** Karussells der Trainingskarten: Punkte mitführen, Muskelkarte erst beim Hinwischen zeichnen */
function bindCarousels(root) {
  root.querySelectorAll('.wp-car').forEach((car) => {
    const dots = car.nextElementSibling?.classList.contains('wp-dots') ? [...car.nextElementSibling.children] : [];
    let raf = 0;
    car.addEventListener('scroll', () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const i = Math.round(car.scrollLeft / car.clientWidth);
        dots.forEach((d, j) => d.classList.toggle('on', i === j));
        const sl = car.children[i];
        if (sl?.dataset.map && !sl.firstChild) {
          const w = state.workouts.find((x) => x.id === sl.dataset.map);
          if (!w) return;
          const fs = fineSets([w]);
          const ks = FINE_KEYS.filter((k) => fs[k] >= 0.5);
          sl.innerHTML = bodyMap(Object.fromEntries(ks.map((k) => [k, Math.min(1, fs[k] / 6)])));
        }
      });
    }, { passive: true });
  });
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
    ${isAndroid() ? `<div class="apk-box"><b>Lieber als Android-App?</b>
      <p>Lade die Down-App direkt herunter und öffne die Datei. Android fragt einmal, ob du Apps aus dieser Quelle erlauben willst.</p>
      <a class="btn btn-soft wide" href="${APK_URL}" rel="noopener">${icon('download')} Android-App laden (APK)</a>
      <small>Browser und App speichern getrennt – mit Konto wird alles abgeglichen, sonst nimm „Sicherung exportieren/importieren“.</small></div>` : ''}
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

/* ---------- Profilbild ---------- */
export function avatarSheet() {
  const st = state.settings;
  const draw = () => `<div class="sh-top"><b>Profilbild</b><button class="icon-btn" data-close>${icon('close')}</button></div>
    <div class="ava-prev">${avatarHTML(st.name, myAvatar(), 'xl', icon('user'))}</div>
    <p class="fine center" style="margin:0 0 14px">Deine Freunde sehen es in der Rangliste und bei deinen Posts.</p>
    <div class="row2 tight">
      <label class="btn btn-soft">${icon('camera')} Selfie<input type="file" accept="image/*" capture="user" hidden class="ava-in"></label>
      <label class="btn btn-soft">${icon('upload')} Galerie<input type="file" accept="image/*" hidden class="ava-in"></label>
    </div>
    ${myAvatar() ? `<button class="btn btn-ghost wide danger-txt" data-act="ava-del">${icon('trash')} Bild entfernen</button>` : ''}
    <button class="btn btn-primary wide" data-close style="margin-top:8px">Fertig</button>`;
  const bind = () => s.el.querySelectorAll('.ava-in').forEach((inp) => inp.addEventListener('change', async () => {
    const f = inp.files?.[0];
    if (!f) return;
    try {
      const { avatarFrom } = await import('./photos.js');
      st.avatar = await avatarFrom(f);
      save(true); s.el.querySelector('.sheet-body, .sheet')?.scrollTo?.(0, 0);
      redraw(); refresh(); toast('Profilbild gespeichert');
    } catch { toast('Das Bild konnte nicht gelesen werden'); }
  }));
  const redraw = () => { const host = s.el.querySelector('.ava-host'); host.innerHTML = draw(); bind(); };
  const s = openSheet(`<div class="ava-host">${draw()}</div>`, {
    onAction: (a) => { if (a === 'ava-del') { st.avatar = ''; save(true); redraw(); refresh(); toast('Profilbild entfernt'); } },
  });
  bind();
}

/* ---------- Onboarding ---------- */
export async function showOnboarding() {
  document.body.classList.add('onb-open');
  const { onboardingFlow } = await import('./cover.js');
  const { avatarFrom } = await import('./photos.js');
  const d = await onboardingFlow({
    cloud: cloudReady(),
    avatar: (f) => avatarFrom(f),
    reset: (mail) => resetPassword(mail),
    auth: async (mode, mail, pw) => {
      if (mode === 'login') { await signIn(mail, pw); return { confirmed: true }; }
      return signUp(mail, pw);
    },
  });
  const st = state.settings;
  if (d.account !== 'login') {
    Object.assign(st, { name: d.name.trim(), weeklyGoal: d.goal, unit: d.unit });
    if (d.avatar) st.avatar = d.avatar;
  }
  st.onboarded = true;
  save(true);
  document.body.classList.remove('onb-open');
  refresh();
  if (d.account === 'pending') setTimeout(() => confirmDialog('Fast geschafft', `Wir haben dir eine E-Mail an ${d.mail} geschickt. Tipp auf den Link darin und melde dich dann im Profil an.`, 'Alles klar'), 500);
  else if (d.account === 'login') toast('Angemeldet – deine Daten werden geladen');
  else if (d.account === 'signup') toast('Konto erstellt – dein Fortschritt ist gesichert');
  if (!isStandalone()) setTimeout(showInstallGuide, d.account === 'pending' ? 4000 : 900);
}

/* ====================================================================== */
/* HEUTE                                                                   */
/* ====================================================================== */
const ago = (ts) => { const d = dayDiff(ts); return d <= 0 ? 'heute' : d === 1 ? 'gestern' : `vor ${d} Tagen`; };
/** Gewohnheiten heute – kompakt, Abhaken direkt auf Heute */
function habitsCard() {
  invalidateHabits();
  const sm = todaySummary();
  if (!sm.all) return '';
  const p = sm.n / sm.all;
  return `<section class="card hb-home">
    <button class="hb-home-h" data-go="/history/habits"><span class="hb-mini-ring" style="--p:${p}"><b>${sm.n}</b></span><div><div class="eyebrow">Gewohnheiten heute</div><b>${sm.n === sm.all ? 'Alles erledigt' : `${sm.n} von ${sm.all} erledigt`}</b></div>${icon('chev')}</button>
    <div class="hb-home-row">${sm.list.slice(0, 8).map((h) => habitChip(h)).join('')}</div>
  </section>`;
}
/** Wochenrückblick (Mo–Mi): letzte Woche vs. Vorwoche – kurz, ehrlich, wegklickbar */
function recapCard() {
  const now = Date.now(), wk = weekStart(now), dow = (new Date(now).getDay() + 6) % 7;
  if (dow > 2 || state.settings.recapSeen === wk) return '';
  const D = 7 * 864e5, a = wk - D, b = wk - 2 * D;
  const sum = (from, to) => state.workouts.filter((w) => w.start >= from && w.start < to).reduce((o, w) => { const st = workoutStats(w); o.n++; o.vol += st.vol; o.prs += (w.prs || []).length; return o; }, { n: 0, vol: 0, prs: 0 });
  const L = sum(a, wk), P = sum(b, a);
  if (!L.n) return '';
  const d0 = P.vol ? Math.round((L.vol / P.vol - 1) * 100) : null, diff = d0 != null && Math.abs(d0) <= 300 ? d0 : null;
  const goal = state.settings.weeklyGoal;
  return `<section class="card recap"><button class="icon-btn recap-x" data-act="recap-x" aria-label="Ausblenden">${icon('x')}</button>
    <div class="eyebrow">Letzte Woche</div>
    <div class="recap-row"><div><b>${L.n}</b><small>${L.n === 1 ? 'Training' : 'Trainings'}${goal ? ` von ${goal}` : ''}</small></div>
      <div><b>${fmtVol(L.vol)}</b><small>Volumen${diff != null ? ` · <i class="${diff >= 0 ? 'up' : 'down'}">${diff >= 0 ? '+' : ''}${diff} %</i>` : ''}</small></div>
      <div><b>${L.prs}</b><small>${L.prs === 1 ? 'Rekord' : 'Rekorde'}</small></div></div>
    <p class="recap-t">${L.n >= goal ? 'Wochenziel geschafft. Genau so weiter.' : diff != null && diff > 0 ? 'Mehr bewegt als die Woche davor. Stark.' : 'Neue Woche, neue Chance. Leg los.'}</p></section>`;
}

/** Vorschlag: der Plan, der am längsten nicht dran war */
function nextPlanHint() {
  const rs = state.routines.filter((r) => r.exercises.length);
  if (rs.length < 2) return '';
  const last = (r) => r.lastUsed || 0;
  const r = [...rs].sort((a, b) => last(a) - last(b))[0];
  return `<button class="next-plan" data-act="start-rt" data-id="${r.id}"><span>Als Nächstes</span><b>${esc(r.name)}</b><small>${r.lastUsed ? 'zuletzt ' + ago(r.lastUsed) : 'noch nie gemacht'}</small>${icon('chev')}</button>`;
}

const newsDot = () => { const n = friendNews(); return n ? `<i class="qk-dot" aria-label="${n} neue Beiträge von Freunden">${n > 9 ? '9+' : n}</i>` : ''; };

/* Bausteine von „Heute“ – Reihenfolge und Sichtbarkeit wählt jeder selbst (settings.homeOrder / homeHide) */
const HOME = {
  quick: ['Schnellzugriff', () => `<div class="quick-row">
      <button class="qk" data-act="activity-new">${icon('run')}<span>Cardio</span></button>
      <button class="qk" data-go="/circuit">${icon('circuit')}<span>Zirkel</span></button>
      <button class="qk" data-go="/program">${icon('home')}<span>Zuhause</span></button>
      <button class="qk" data-go="/friends">${icon('globe')}<span>Community</span>${newsDot()}</button>
    </div>`],
  week: ['Diese Woche', () => {
    const wk = thisWeekCount(), goal = state.settings.weeklyGoal, st = streak();
    return `<section class="card hero">
      <div class="hero-row">
        <div class="hero-ring">${ring(wk / goal, 96, 9)}<div class="ring-txt"><b>${wk}</b><span>von ${goal}</span></div></div>
        <div class="hero-txt">
          <div class="eyebrow">Diese Woche</div>
          <p>${esc(coachLine())}</p>
          ${st ? `<span class="badge fire">${icon('flame')} ${st} ${st === 1 ? 'Woche' : 'Wochen'} Serie</span>` : ''}
        </div>
      </div>
      ${weekStrip()}
    </section>${recapCard()}`;
  }],
  diary: ['Tagebuch am Abend', () => eveningCard()],
  habits: ['Gewohnheiten', () => habitsCard()],
  record: ['Rekord wartet', () => prCard()],
  goals: ['Ziele', () => goalsSection()],
  plans: ['Pläne', () => {
    const routines = state.routines.slice(0, 4);
    return `<h2 class="sec">Pläne <button class="link" data-go="/training">Alle</button></h2>
    ${routines.length ? `<div class="rt-scroll">${routines.map((r) => `<div class="card rt-mini">
        <b>${esc(r.name)}</b><small>${r.exercises.length} ${r.exercises.length === 1 ? 'Übung' : 'Übungen'}</small>
        <button class="btn btn-soft sm" data-act="start-rt" data-id="${r.id}">${icon('play')} Start</button></div>`).join('')}
        <button class="card rt-mini add" data-go="/training">${icon('plus')}<small>Neu</small></button></div>`
      : `<button class="card empty-cta" data-go="/training">${icon('list')}<div><b>Ersten Plan anlegen</b><small>Oder eine Vorlage nehmen – Push, Pull, Beine.</small></div>${icon('chev')}</button>`}`;
  }],
};
const homeOff = (k) => (state.settings.homeHide || []).includes(k);
function homeOrder() { const all = Object.keys(HOME), o = (state.settings.homeOrder || []).filter((k) => HOME[k]); return [...new Set([...o, ...all])]; }
function homeEditSheet() {
  const line = (k, name, i, n) => `<div class="row he-row"><span class="row-txt"><b>${name}</b></span>${i == null ? '' : `<button class="icon-btn sm up" data-act="he-up" data-k="${k}" aria-label="${name} nach oben" ${i ? '' : 'disabled'}>${icon('chev')}</button><button class="icon-btn sm down" data-act="he-down" data-k="${k}" aria-label="${name} nach unten" ${i < n - 1 ? '' : 'disabled'}>${icon('chev')}</button>`}<button class="switch ${homeOff(k) ? '' : 'on'}" role="switch" aria-checked="${!homeOff(k)}" aria-label="${name}" data-act="he-tg" data-k="${k}"></button></div>`;
  const html = () => { const o = homeOrder(); return `<div class="sheet-title">Heute anpassen</div><p class="muted center he-p">Blende aus, was du nicht brauchst, und sortiere den Rest.</p>
    <div class="list he-list">${line('quote', 'Spruch')}${o.map((k, i) => line(k, HOME[k][0], i, o.length)).join('')}</div>
    <button class="btn btn-primary wide" data-act="ok">Fertig</button><button class="btn btn-ghost wide" data-act="he-reset">Zurücksetzen</button>`; };
  const s = openSheet(html(), { onClose: () => { if (location.hash === '' || location.hash.startsWith('#/home')) refresh(); }, onAction: (a, el, close) => {
    const S = state.settings, k = el.dataset.k;
    if (a === 'ok') return close();
    if (a === 'he-tg') S.homeHide = homeOff(k) ? S.homeHide.filter((x) => x !== k) : [...(S.homeHide || []), k];
    if (a === 'he-up' || a === 'he-down') { const o = homeOrder(), i = o.indexOf(k), j = i + (a === 'he-up' ? -1 : 1); [o[i], o[j]] = [o[j], o[i]]; S.homeOrder = o; }
    if (a === 'he-reset') { S.homeOrder = []; S.homeHide = []; }
    save(true);
    const b = s.el.querySelector('.sheet'), y = b.scrollTop; b.innerHTML = html(); b.scrollTop = y;
  } });
}

const home = {
  render() {
    const s = state.settings;
    const q = quoteOfDay(quoteShift);
    return `
    <div class="home-top">
      <div><div class="eyebrow">${fmtDate(Date.now(), { weekday: 'long', day: 'numeric', month: 'long' })}</div>
      <h1 class="title">${s.name ? esc(s.name) : greeting()}</h1></div>
      <button class="ava-btn" data-go="/profile" aria-label="Profil">${avatarHTML(s.name, myAvatar(), '', icon('user'))}</button>
    </div>

    ${homeOff('quote') ? '<div class="no-quote"></div>' : `<button class="mindset" data-act="next-quote" aria-label="Nächster Spruch">
      <p>„${esc(q)}“</p><small>Antippen für den nächsten</small></button>`}

    ${state.active ? `<button class="card resume" data-go="/active">
      <span class="pulse"></span><div><b>Training läuft</b><small>${esc(state.active.name)} · <span data-elapsed></span></small></div>${icon('chev')}</button>`
      : state.circuit?.phase === 'run' ? `<button class="card resume" data-go="/circuit"><span class="pulse"></span><div><b>Zirkel läuft</b><small>${esc(state.circuit.name)} · Runde ${state.circuit.rounds + 1}</small></div>${icon('chev')}</button>`
      : `<button class="btn btn-primary wide lg start" data-act="quick">${icon('play')} Training starten</button>${nextPlanHint()}`}
    <div class="pg-list home">${programCard()}</div>
    ${appOutdated() ? `<a class="card empty-cta app-upd" href="${APK_DIRECT}" rel="noopener">${icon('download')}<div><b>Neue App-Version</b><small>Mit Gewohnheits-Erinnerungen zur Wunschzeit. Tippen zum Laden – Daten bleiben.</small></div>${icon('chev')}</a>` : ''}
    ${homeOrder().filter((k) => !homeOff(k)).map((k) => HOME[k][1]()).join('')}

    ${backupDue() ? `<button class="card empty-cta" data-act="backup" style="margin-top:12px">${icon('download')}<div><b>Zeit für eine Sicherung</b><small>${state.workouts.length} Trainings – mit einem Tipp sichern.</small></div>${icon('chev')}</button>` : ''}
    <button class="btn btn-soft sm home-edit" data-act="home-edit">${icon('edit')} Heute anpassen</button>
    `;
  },
  mount() {
    warmFriendFeed().then((ok) => {
      const b = ok && document.querySelector('.quick-row [data-go="/friends"]');
      if (b) { b.querySelector('.qk-dot')?.remove(); b.insertAdjacentHTML('beforeend', newsDot()); }
    });
  },
  actions: {
    ...habitActions(() => refresh()),
    ...programActions,
    'j-today': () => openDay(dayKey(), { onChange: () => refresh() }),
    quick: () => startWorkout(),
    'home-edit': () => homeEditSheet(),
    'recap-x': (el) => { state.settings.recapSeen = weekStart(Date.now()); save(); el.closest('.recap')?.remove(); },
    'next-quote': () => { quoteShift++; const p = document.querySelector('.mindset p'); if (p) { p.classList.remove('in'); void p.offsetWidth; p.textContent = `„${quoteOfDay(quoteShift)}“`; p.classList.add('in'); } },
    'activity-new': () => activitySheet(),
    'start-rt': (el) => startRoutine(el.dataset.id),
    install: () => showInstallGuide(),
    backup: () => exportBackup(),
    'new-goal': () => newGoalSheet(),
    goal: (el) => goalMenu(el.dataset.id),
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
      <button class="card tile" data-act="new-rt">${icon('plus')}<b>Neuer Plan</b><small>Eigene Routine bauen</small></button>
      <button class="card tile" data-go="/exercises">${icon('dumbbell')}<b>Übungen</b><small>${allExercises().length} mit Anleitung</small></button>
      <button class="card tile" data-go="/circuit">${icon('circuit')}<b>Zirkel</b><small>Stationen & Runden</small></button>
      <button class="card tile" data-act="activity-new">${icon('run')}<b>Cardio & Sport</b><small>Laufen, Schwimmen …</small></button>
    </div>
    <button class="card pg-entry" data-go="/program"><span class="pg-emo">🏠</span><span class="pg-t"><b>Zuhause & Mobilität</b><small>30 Tage mit rund 10 Minuten, ohne Geräte. Oder einfach eine Runde für heute.</small></span>${icon('chev')}</button>
    <div class="pg-list">${programCard()}</div>

    <h2 class="sec">Meine Pläne <span class="count">${state.routines.length}</span></h2>
    ${state.routines.length ? state.routines.map((r) => `<div class="card rt">
        <div class="rt-head"><span class="rt-mus">${miniBodies(planWeights(r.exercises.map((e) => e.exId)))}</span><div><b>${esc(r.name)}</b><small>${r.exercises.length} ${r.exercises.length === 1 ? "Übung" : "Übungen"}${r.lastUsed ? ' · zuletzt ' + ago(r.lastUsed) : ''}</small></div>
        <button class="icon-btn" data-act="rt-menu" data-id="${r.id}" aria-label="Optionen">${icon('more')}</button></div>
        <p class="rt-sum">${esc(routineSummary(r))}</p>
        <button class="btn btn-soft wide rt-go" data-act="start-rt" data-id="${r.id}">${icon('play')} Plan starten</button>
      </div>`).join('')
      : `<div class="empty small">${icon('list')}<p>Noch keine Pläne. Erstelle einen eigenen oder übernimm eine Vorlage.</p></div>`}

    <h2 class="sec">Vorlagen</h2>
    <div class="list">${TEMPLATES.map((t, i) => `<button class="row" data-act="tpl" data-i="${i}">
      <span class="row-ic tpl-ic">${miniBodies(planWeights(t.items.map(([id]) => id)))}</span><span class="row-txt"><b>${esc(t.name)}</b><small>${esc(t.desc)} · ${t.items.length} Übungen</small></span>${icon('plus', 'faint')}</button>`).join('')}</div>`;
  },
  actions: {
    ...programActions,
    quick: () => startWorkout(),
    'new-rt': () => { routineDraft = null; go('/routine/new'); },
    'activity-new': () => activitySheet(),
    'start-rt': (el) => startRoutine(el.dataset.id),
    tpl: async (el) => {
      const t = TEMPLATES[+el.dataset.i];
      const ok = await confirmDialog(`Vorlage „${t.name}“ übernehmen?`, t.items.map(([id, n]) => `${n}× ${getExercise(id).name}`).join(', '), 'Zu meinen Plänen');
      if (!ok) return;
      state.routines.push({
        id: uid(), name: t.name, createdAt: Date.now(),
        exercises: t.items.map(([exId, n, reps]) => {
          const ex = getExercise(exId);
          return { exId, note: '', unilateral: false, sets: Array.from({ length: n }, () => newSet(ex.type === 't' ? { time: String(reps) } : ex.type === 'c' ? { dist: String(reps) } : { reps: String(reps) })) };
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
      ${w.exercises.length && !w.circuit && !st.sets ? extraRow(w, 'warm') : ''}
      ${editorHTML(activeCtx())}`;
  },
  mount() { keepAwake(true); },
  actions: {
    'pg-extra': (el) => startExtra(state.active, el.dataset.k),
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
        ${w.circuit ? `<div class="stat"><span>Runden</span><b>${w.circuit.rounds}</b></div>` : `<div class="stat"><span>Volumen</span><b>${fmtVol(st.vol)}</b></div>`}
        <div class="stat"><span>Sätze</span><b>${st.sets}</b></div>
      </div>
      ${Date.now() - w.end < 3 * 36e5 ? extraRow(w, 'cool') : ''}
      ${postSection(w)}
      ${w.prs?.length ? `<h2 class="sec"><span class="sec-l">${icon('trophy')} Neue Rekorde</span></h2><div class="list">${w.prs.map((p) => `<div class="row"><span class="row-ic pr">${icon('trophy')}</span><span class="row-txt"><b>${esc(getExercise(p.exId).name)}</b><small>${esc(p.label)}</small></span><b class="accent">${esc(p.value)}</b></div>`).join('')}</div>` : ''}
      ${(w.goalsHit || []).map((gid) => (state.goals || []).find((g) => g.id === gid)).filter(Boolean).map((g) => `<section class="card goal-hit">${icon('target')}<div><b>Ziel erreicht: ${esc(goalTitle(g))}</b><small>Gesagt. Getan. Setz dir das nächste – höher.</small></div></section>`).join('')}
      ${muscleSummary(w)}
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
    const w = state.workouts.find((x) => x.id === id);
    if (w) { const fs = fineSets([w]); bindMap(root, (k) => `· ${fmt(fs[k] || 0, 1)} Sätze`); }
    showPhotos(root);
  },
  actions: {
    'pg-extra': (el) => startExtra(currentWorkout(), el.dataset.k),
    'post-new': () => postSheet(currentWorkout()),
    'post-edit': () => postSheet(currentWorkout()),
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

function muscleSummary(w) {
  const fs = fineSets([w]);
  const ks = FINE_KEYS.filter((k) => fs[k] >= 0.5).sort((a, b) => fs[b] - fs[a]);
  if (!ks.length) return '';
  const lv = Object.fromEntries(ks.map((k) => [k, Math.min(1, fs[k] / 6)]));
  return `<h2 class="sec">Getroffene Muskeln</h2>
    <section class="card musc-card"><div class="bm-wrap">${bodyMap(lv)}<div class="bm-tip"></div></div>${heatLegend('leicht', 'zerstört')}
      <div class="musc-list">${ks.slice(0, 8).map((k) => { const r = rateWorkout(fs[k]); return `<div class="musc-row"><b>${fineName(k)}</b><span class="dots ${r.cls}"><i></i><i></i><i></i></span><small>${r.label}</small><small>${fmt(fs[k], 1)} S.</small></div>`; }).join('')}</div>
    </section>`;
}

function exerciseSummary(w) {
  return w.exercises.map((e) => {
    const ex = getExercise(e.exId);
    const labels = (() => { let n = 0; return e.sets.map((s) => (s.type === 'W' ? 'W' : s.side === 'R' ? `${n}` : `${++n}`) + (s.side || '')); })();
    return `<div class="card exs">
      <button class="exs-title" data-go="/exercise/${esc(ex.id)}">${esc(ex.name)} ${icon('chev', 'xs faint')}</button>
      ${e.note ? `<p class="exs-note">${esc(e.note)}</p>` : ''}
      <ul>${e.sets.map((s, j) => `<li class="t-${s.type}"><span class="sl">${s.type === 'D' || s.type === 'F' ? s.type + (s.side || '') : labels[j]}</span>${esc(bestSetText(s, ex, entryUnit(e)))}${s.type !== 'W' && ex.type === 'w' && num(s.reps) ? `<small>1RM ≈ ${fmt(e1rm(num(s.weight), num(s.reps)), 1)}</small>` : ''}</li>`).join('')}</ul>
    </div>`;
  }).join('') || '<p class="muted">Keine Übungen.</p>';
}

/* ====================================================================== */
/* VERLAUF                                                                 */
/* ====================================================================== */
let calMonth = null;
const hvTabs = (on) => `<div class="seg hv-seg" role="tablist"><button role="tab" data-act="hv" data-v="log" class="${on === 'log' ? 'on' : ''}" aria-selected="${on === 'log'}">${icon('calendar')} Kalender</button><button role="tab" data-act="hv" data-v="habits" class="${on === 'habits' ? 'on' : ''}" aria-selected="${on === 'habits'}">${icon('check')} Gewohnheiten</button></div>`;
/** Tagebuch-Kopf unter dem Kalender: Serie, Rückblick, Erkenntnis */
function journalBlock() {
  const st = journalStreak(), mem = jMemory(), ins = moodInsight();
  const today = jEntry(dayKey());
  const done = today && (today.text || today.mood || today.photo);
  return `<section class="card jr-card">
    <button class="jr-today" data-act="j-today"><span class="jr-ic">📓</span><div><b>${done ? 'Heute eingetragen' : 'Tagebuch für heute'}</b><small>${done ? (jMood(today.mood)?.[1] || '✓') + ' ' + esc((today.text || '').slice(0, 60) || 'Foto gespeichert') : 'Foto, Stimmung, ein Satz – nur für dich.'}</small></div>${st ? `<span class="jr-streak">${icon('flame')} ${st}</span>` : icon('chev')}</button>
    ${mem ? `<button class="jr-mem" data-act="day" data-d="${mem.k}">${mem.e.photo ? `<img data-photo="j:${mem.k}" alt="">` : ''}<div><small>${mem.label}</small><span>${jMood(mem.e.mood)?.[1] || ''} ${esc((mem.e.text || 'Dein Foto von damals').slice(0, 90))}</span></div></button>` : ''}
    ${ins ? `<p class="jr-ins">${icon('info')} ${ins}</p>` : ''}
  </section>`;
}
function dayOpen(k) {
  const same = (t) => dayKey(t) === k;
  openDay(k, {
    workouts: state.workouts.filter((w) => same(w.start)).map((w) => ({ id: w.id, name: w.name })),
    activities: (state.activities || []).filter((a) => same(a.ts)).map((a) => ({ id: a.id, label: a.name })),
    onChange: () => refresh(),
  });
}
// Lange Verläufe häppchenweise: erst 15 Einträge, der Rest beim Scrollen
let histN = 15, histIO = null, histLbl = '';
const histItems = () => [...sortedWorkouts().map((w) => ({ ts: w.start, w })), ...sortedActivities().map((a) => ({ ts: a.ts, a }))].sort((x, y) => y.ts - x.ts);
function histHTML(items, from, to) {
  if (!from) histLbl = '';
  return items.slice(from, to).map((it) => {
    const label = fmtDate(it.ts, { month: 'long', year: 'numeric' }), h = label !== histLbl ? `<h2 class="sec">${label}</h2>` : '';
    histLbl = label;
    return h + (it.w ? workoutCard(it.w) : activityCard(it.a));
  }).join('');
}
const historyView = {
  mount(root) {
    showPhotos(root); bindCarousels(root);
    const end = root.querySelector('#hist-end');
    if (!end) return;
    histIO = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      const items = histItems(), box = document.createElement('div');
      box.innerHTML = histHTML(items, histN, histN + 15); histN += 15;
      end.before(box); showPhotos(box); bindCarousels(box);
      if (histN >= items.length) { histIO.disconnect(); end.remove(); } else { histIO.unobserve(end); histIO.observe(end); }
    }, { rootMargin: '900px' });
    histIO.observe(end);
  },
  unmount() { histIO?.disconnect(); histIO = null; },
  render(sub) {
    if (sub === 'habits') {
      invalidateHabits();
      return `<div class="title-row"><h1 class="title">Verlauf</h1></div>${hvTabs('habits')}${habitsPane()}`;
    }
    const ws = sortedWorkouts();
    const now = new Date();
    if (!calMonth) calMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const m = calMonth;
    const first = (m.getDay() + 6) % 7;
    const daysIn = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    const trained = new Map();
    for (const w of ws) { const k = new Date(w.start).toDateString(); trained.set(k, (trained.get(k) || 0) + 1); }
    const acts = sortedActivities();
    const actDays = new Set(acts.map((a) => new Date(a.ts).toDateString()));
    const monthCount = ws.filter((w) => { const d = new Date(w.start); return d.getMonth() === m.getMonth() && d.getFullYear() === m.getFullYear(); }).length;
    let cells = '';
    for (let i = 0; i < first; i++) cells += '<span></span>';
    for (let d = 1; d <= daysIn; d++) {
      const dt = new Date(m.getFullYear(), m.getMonth(), d);
      const on = trained.has(dt.toDateString());
      const gl = (state.goals || []).filter((g) => !g.achievedAt && new Date(g.deadline).toDateString() === dt.toDateString());
      const dw = on ? ws.find((w) => new Date(w.start).toDateString() === dt.toDateString()) : null;
      const k = dayKey(dt.getTime()), je = jEntry(k), jm = je?.mood ? jMood(je.mood) : null;
      const ph = je?.photo ? 'j:' + k : (dw && state.posts.find((p) => p.photo && new Date(p.ts).toDateString() === dt.toDateString()) ? 'p:' + state.posts.find((p) => p.photo && new Date(p.ts).toDateString() === dt.toDateString()).id : '');
      const ad = actDays.has(dt.toDateString());
      const fut = dt > now;
      cells += `<${fut ? 'span' : 'button'} class="d ${on ? 'on' : ''} ${ad ? 'act-d' : ''} ${ph ? 'ph-d' : ''} ${je && (je.text || je.mood || je.photo) ? 'jr-d' : ''} ${gl.length ? 'goal-d' : ''} ${dt.toDateString() === now.toDateString() ? 'today' : ''}" ${fut ? '' : `data-act="day" data-d="${k}" aria-label="${dt.toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}${on ? ', Training' : ''}${jm ? ', ' + jm[2] : ''}"`} ${gl.length ? `title="Ziel: ${esc(gl.map(goalTitle).join(', '))}"` : ''}>${ph ? `<img data-photo="${esc(ph)}" alt="">` : ''}<em>${d}</em>${jm ? `<i class="d-mood">${jm[1]}</i>` : ''}</${fut ? 'span' : 'button'}>`;
    }
    const items = histItems(), groups = histHTML(items, 0, histN) + (items.length > histN ? '<div id="hist-end"></div>' : '');
    return `<div class="title-row"><h1 class="title">Verlauf</h1><button class="btn btn-soft sm" data-act="log">${icon('plus')} Nachtragen</button></div>
      ${hvTabs('log')}
      <section class="card cal-card">
        <div class="cal-head"><button class="icon-btn" data-act="m-prev">${icon('back')}</button>
          <div><b>${m.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</b><small>${monthCount} ${monthCount === 1 ? 'Training' : 'Trainings'}</small></div>
          <button class="icon-btn" data-act="m-next">${icon('chev')}</button></div>
        <div class="cal">${['M', 'D', 'M', 'D', 'F', 'S', 'S'].map((d) => `<span class="dh">${d}</span>`).join('')}${cells}</div>
        ${(() => { const gm = (state.goals || []).filter((g) => !g.achievedAt && new Date(g.deadline).getMonth() === m.getMonth() && new Date(g.deadline).getFullYear() === m.getFullYear()); return gm.length ? `<div class="cal-goals">${gm.map((g) => `<button class="cal-goal" data-go="/goals"><i></i>${fmtDate(g.deadline, { day: 'numeric', month: 'short' })} · ${esc(goalTitle(g))}</button>`).join('')}</div>` : `<div class="cal-legend"><span><i class="lg-on"></i>Training</span><span><i class="lg-act"></i>Cardio</span><span><i class="lg-goal"></i>Ziel-Frist</span></div>`; })()}
        ${moodStrip(m)}
      </section>
      ${journalBlock()}
      ${items.length ? groups : `<div class="empty">${icon('calendar')}<p>Hier erscheinen deine Trainings.<br>Starte dein erstes – du wirst es nicht bereuen.</p><button class="btn btn-primary" data-act="quick">${icon('play')} Training starten</button></div>`}`;
  },
  actions: {
    ...habitActions(() => refresh()),
    hv: (el) => go(el.dataset.v === 'habits' ? '/history/habits' : '/history', true),
    day: (el) => dayOpen(el.dataset.d),
    'j-today': () => dayOpen(dayKey()),
    'm-prev': () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1); refresh(); },
    'm-next': () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1); refresh(); },
    quick: () => startWorkout(),
    log: async () => {
      const v = await actionSheet('Nachtragen', [{ label: 'Krafttraining nachtragen', value: 'w', icon: 'dumbbell' }, { label: 'Cardio & Sport eintragen', value: 'a', icon: 'run' }]);
      if (v === 'w') { editDraft = null; go('/workout/new/edit'); }
      if (v === 'a') activitySheet();
    },
    activity: (el) => activityMenu(el.dataset.id),
  },
};

/* ---------- Training ansehen ---------- */
const workoutView = {
  mount(root) { showPhotos(root); },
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
      ${postSection(w)}
      ${w.prs?.length ? `<div class="list prs">${w.prs.map((p) => `<div class="row"><span class="row-ic pr">${icon('trophy')}</span><span class="row-txt"><b>${esc(getExercise(p.exId).name)}</b><small>${esc(p.label)}</small></span><b class="accent">${esc(p.value)}</b></div>`).join('')}</div>` : ''}
      ${(w.goalsHit || []).map((gid) => (state.goals || []).find((g) => g.id === gid)).filter(Boolean).map((g) => `<section class="card goal-hit">${icon('target')}<div><b>Ziel erreicht: ${esc(goalTitle(g))}</b><small>Gesagt. Getan. Setz dir das nächste – höher.</small></div></section>`).join('')}
      ${muscleSummary(w)}
      <h2 class="sec">Übungen</h2>
      ${exerciseSummary(w)}
      <div class="row2">
        <button class="btn btn-soft" data-act="edit">${icon('edit')} Bearbeiten</button>
        <button class="btn btn-soft" data-act="again">${icon('repeat')} Wiederholen</button>
      </div>`;
  },
  actions: {
    'post-new': () => postSheet(currentWorkout()),
    'post-edit': () => postSheet(currentWorkout()),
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
let amode = 'vol';
let aInfo = () => '';
const RARE = new Set(['rotator', 'tibialis', 'serratus']);
function muscleAnalysis() {
  const now = Date.now();
  const wk = state.workouts.filter((w) => now - w.start < 7 * 864e5);
  const seg = `<div class="seg">${[['vol', 'Volumen'], ['rec', 'Erholung'], ['bal', 'Balance']].map(([v, l]) => `<button data-act="amode" data-v="${v}" class="${amode === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  let body = '';
  if (amode === 'vol') {
    const fs = fineSets(wk);
    const lv = Object.fromEntries(FINE_KEYS.map((k) => [k, Math.min(1, (fs[k] || 0) / 14)]));
    aInfo = (k) => `· ${fmt(fs[k] || 0, 1)} Sätze`;
    const ks = FINE_KEYS.filter((k) => (fs[k] || 0) >= 0.5).sort((a, b) => fs[b] - fs[a]);
    const f14 = fineSets(state.workouts.filter((w) => now - w.start < 14 * 864e5));
    const miss = FINE_KEYS.filter((k) => !RARE.has(k) && !(f14[k] >= 0.5));
    body = `<div class="cc-head"><b>Letzte 7 Tage</b><small>Harte Sätze je Muskel · Ziel 10–20 · tippe einen Muskel an</small></div>
      <div class="bm-wrap">${bodyMap(lv)}<div class="bm-tip"></div></div>${heatLegend('0', '14+ Sätze')}
      ${ks.length ? `<div class="musc-list">${ks.slice(0, 10).map((k) => { const r = rateWeek(fs[k]); return `<div class="musc-row"><b>${fineName(k)}</b><span class="dots ${r.cls}"><i></i><i></i><i></i></span><small>${r.label}</small><small>${fmt(fs[k], 1)} S.</small></div>`; }).join('')}</div>` : '<div class="chart-empty">Diese Woche noch nichts. Das Eisen wartet.</div>'}
      ${miss.length && state.workouts.length ? `<div class="neglect"><b>Seit 14 Tagen nicht getroffen:</b> ${miss.map(fineName).join(', ')}</div>` : ''}`;
  } else if (amode === 'rec') {
    const rc = recovery(state.workouts, now);
    const lv = Object.fromEntries(FINE_KEYS.map((k) => [k, 1 - rc[k]]));
    aInfo = (k) => `· ${Math.round(rc[k] * 100)} % erholt`;
    const ks = FINE_KEYS.filter((k) => rc[k] < 0.97).sort((a, b) => rc[a] - rc[b]);
    body = `<div class="cc-head"><b>Erholung jetzt</b><small>Rot = noch erschöpft · geschätzt aus Sätzen und Zeit seit dem Training</small></div>
      <div class="bm-wrap">${bodyMap(lv, { mode: 'recovery' })}<div class="bm-tip"></div></div><div class="heat-legend rec"><span>bereit</span><i></i><span>platt</span></div>
      ${ks.length ? `<div class="musc-list rec">${ks.slice(0, 10).map((k) => { const r = recoveryLabel(rc[k]); return `<div class="musc-row"><b>${fineName(k)}</b><span class="dots ${r.cls}"><i></i><i></i><i></i></span><small>${r.label}</small><small>${Math.round(rc[k] * 100)} %</small></div>`; }).join('')}</div>` : '<div class="chart-empty">Alles erholt. Keine Ausrede – ab ins Gym.</div>'}`;
  } else {
    const fs = fineSets(state.workouts.filter((w) => now - w.start < 28 * 864e5));
    const bl = balance(fs);
    const any = Object.values(fs).some((v) => v > 0);
    body = `<div class="cc-head"><b>Balance · 4 Wochen</b><small>Verhältnis der Sätze – Strich in der Mitte = ausgeglichen</small></div>
      ${any ? `<div class="bal">${bl.map((x) => { const t = x.a + x.b || 1; return `<div class="bal-row"><b>${x.name}<em>${fmt(x.r, 2)} : 1</em></b>
        <div class="bal-bar"><i style="width:${(x.a / t) * 100}%"></i><i style="width:${(x.b / t) * 100}%"></i></div>
        <small><span>${x.la} ${fmt(x.a, 0)}</span><span>${fmt(x.b, 0)} ${x.lb}</span></small><p class="bal-tip ${x.ok ? 'ok' : 'bad'}">${esc(x.tip)}</p></div>`; }).join('')}</div>` : '<div class="chart-empty">Trainiere ein paar Einheiten, dann siehst du hier deine Balance.</div>'}`;
  }
  return `<h2 class="sec">Muskelanalyse</h2><section class="card musc-card">${seg}${body}</section>`;
}
const statsView = {
  mount(root) { bindMap(root, (k) => aInfo(k)); },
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

    // Wochen vor dem ersten Training zählen nicht in den Schnitt
    const firstWs = state.workouts.length ? weekStart(Math.min(...state.workouts.map((w) => w.start))) : ws0;
    const activeWeeks = Math.max(1, Math.min(period, Math.round((ws0 - firstWs) / 6048e5) + 1));

    const homeByWeek = new Map();
    for (const a of state.activities || []) if ((a.mini || a.mob) && a.dur && a.ts >= since) { const k = weekStart(a.ts); homeByWeek.set(k, (homeByWeek.get(k) || 0) + a.dur); }

    // Top-Übungen
    const usage = usageCount();
    const top = Object.entries(usage).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id]) => getExercise(id)).filter((e) => !e.missing);

    // Körpergewicht
    const body = [...state.body].sort((a, b) => a.date - b.date);

    return `<h1 class="title">Statistik</h1>
      <div class="seg">${[[4, '4 Wochen'], [12, '3 Monate'], [52, '1 Jahr']].map(([v, l]) => `<button data-act="period" data-v="${v}" class="${period === v ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="stats four">
        <div class="stat"><span>Trainings</span><b>${inP.length}</b></div>
        <div class="stat"><span>Ø pro Woche</span><b>${fmt(inP.length / activeWeeks, 1)}</b></div>
        <div class="stat"><span>Volumen</span><b>${fmtVol(totVol)}</b></div>
        <div class="stat"><span>Ø Dauer</span><b>${inP.length ? fmtDur(totDur / inP.length) : '–'}</b></div>
      </div>

      <section class="card chart-card"><div class="cc-head"><b>Trainings pro Woche</b><small>Linie = Wochenziel (${state.settings.weeklyGoal}×)</small></div>
        ${barChart(countItems, { goal: state.settings.weeklyGoal })}</section>

      <section class="card chart-card"><div class="cc-head"><b>Volumen pro Woche</b><small>Gewicht × Wiederholungen, ohne Aufwärmsätze</small></div>
        ${barChart(volItems, { fmtY: (v) => (v >= 1000 ? fmt(v / 1000, 1) + 'k' : v) })}</section>

      ${homeByWeek.size ? `<section class="card chart-card"><div class="cc-head"><b>Zuhause & Mobilität</b><small>Minuten pro Woche</small></div>
        ${barChart(weeks.map((ts, i) => ({ value: homeByWeek.get(ts) || 0, label: lbl(ts, i), hl: ts === ws0 })))}</section>` : ''}

      ${muscleAnalysis()}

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
    amode: (el) => { amode = el.dataset.v; refresh(); },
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
let exQ = '';
const exF = { muscle: '', fine: '', gear: [], panel: '', saveGear: false };
const exFilter = (act) => (el) => { if (filterAction(act, el, exF)) { exercisesView.bar(); exercisesView.fill(); } };
const exercisesView = {
  render() {
    return `${head('Übungen', { back: '/training', right: `<button class="icon-btn" data-act="new-ex" aria-label="Neue Übung">${icon('plus')}</button>` })}
      <label class="search">${icon('search')}<input id="ex-q" type="search" value="${esc(exQ)}" placeholder="Übung, Muskel oder Gerät" autocomplete="off"></label>
      <div id="ex-fbar"></div><div class="pk-panel" id="ex-panel"></div>
      <div class="list ex-list" id="ex-list"></div>`;
  },
  mount() { exercisesView.bar(); exercisesView.fill(); },
  bar() {
    document.getElementById('ex-fbar').innerHTML = filterBar(exF);
    const p = document.getElementById('ex-panel');
    p.innerHTML = filterPanel(exF);
    p.hidden = !exF.panel;
  },
  fill() {
    const counts = usageCount();
    const last = lastTopSets();
    const items = filterExercises(exQ, exF.muscle, exF.gear, counts);
    lazyFill(document.getElementById('ex-list'), items, (e) => exerciseRow(e, { act: 'open', count: counts[e.id], last: last.get(e.id) }), { head: filterSummary(exF, items.length, exQ), empty: '<div class="empty small"><p>Keine Übung gefunden.</p></div>' });
  },
  actions: {
    open: (el) => go('/exercise/' + el.dataset.id),
    ...Object.fromEntries(['pf-mus', 'pf-eq', 'pf-close', 'pf-m', 'pf-eq-all', 'pf-g', 'pf-reset'].map((k) => [k, exFilter(k)])),
    'new-ex': async () => { const ex = await createExercise(exQ); if (ex) refresh(); },
  },
  onInput(e) {
    if (e.target.id === 'ex-q') { exQ = e.target.value; exercisesView.fill(); }
  },
};

let mover = null;
const exerciseView = {
  mount(root, id) {
    const box = root.querySelector('#move-box');
    if (box) mover = mountMove(box, getExercise(id));
    const lv = exerciseLevels(getExercise(id));
    bindMap(root, (k) => (lv[k] >= 0.9 ? '· Hauptmuskel' : lv[k] ? '· mitbeteiligt' : '· kaum beteiligt'));
  },
  unmount() { mover?.stop(); mover = null; },
  render(id) {
    const ex = getExercise(id);
    const u = exUnit(id);
    const hist = exerciseHistory(id, u);
    const r = records(id, Infinity, null, u);
    let recs = [], points = [], chartTitle = '';
    const kg = (v, d = 1) => (v ? `${fmt(v, d)} ${u}` : '');
    if (ex.type === 'w') {
      recs = [['Max. Gewicht', kg(r.maxW)], ['1RM (geschätzt)', kg(r.maxE)], ['Bester Satz (Volumen)', kg(r.maxVol, 0)], ['Meiste Wiederholungen', r.maxR ? fmt(r.maxR) : '']];
      points = hist.map((h) => ({ x: h.w.start, y: bestOf(h.sets, ex).maxE })).filter((p) => p.y).reverse();
      chartTitle = 'Geschätztes 1RM';
    } else if (ex.type === 'b') {
      recs = [['Meiste Wiederholungen', r.maxR ? fmt(r.maxR) : ''], ['Max. Zusatzgewicht', kg(r.maxW)]];
      points = hist.map((h) => ({ x: h.w.start, y: bestOf(h.sets, ex).maxR })).filter((p) => p.y).reverse();
      chartTitle = 'Meiste Wiederholungen';
    } else if (ex.type === 't') {
      recs = [['Längste Zeit', r.maxT ? fmtClock(r.maxT) : '']];
      points = hist.map((h) => ({ x: h.w.start, y: bestOf(h.sets, ex).maxT })).filter((p) => p.y).reverse();
      chartTitle = 'Längste Zeit (s)';
    } else {
      recs = [['Weiteste Distanz', r.maxD ? `${fmt(r.maxD)} km` : ''], ['Längste Dauer', r.maxT ? `${fmt(r.maxT)} min` : '']];
      points = hist.map((h) => ({ x: h.w.start, y: bestOf(h.sets, ex).maxD })).filter((p) => p.y).reverse();
      chartTitle = 'Distanz (km)';
    }
    const all = hist.flatMap((h) => h.sets).filter((s) => s.type !== 'W');
    const totReps = all.reduce((a, s) => a + (num(s.reps) || 0), 0);
    const totVol = all.reduce((a, s) => a + (num(s.weight) || 0) * (num(s.reps) || 0), 0);
    const mine = [
      ['Wie oft trainiert', hist.length ? `${hist.length}×` : '–'],
      ['Sätze gesamt', all.length || '–'],
      ...(ex.type === 'w' || ex.type === 'b' ? [['Wiederholungen gesamt', totReps ? fmt(totReps) : '–']] : []),
      ...(ex.type === 'w' ? [['Volumen gesamt', totVol ? fmtVol(totVol, u) : '–']] : []),
      ['Zuletzt', hist.length ? relDay(hist[0].w.start) : '–'],
    ];
    const valRow = ([l, v]) => `<div class="row kv"><span class="row-txt"><b>${l}</b></span><span class="row-val">${esc(String(v))}</span></div>`;
    return `${head('', { back: '/exercises', right: `<button class="icon-btn exi-fav ${state.favEx.includes(id) ? 'on' : ''}" data-act="ex-fav" aria-label="Favorit">${icon('star')}</button>${ex.custom ? `<button class="icon-btn" data-act="ex-menu" aria-label="Optionen">${icon('more')}</button>` : ''}` })}
      <div class="eyebrow">${esc(MUSCLES[ex.muscle] || '')}${ex.secondary.length ? ' · ' + ex.secondary.map((s) => MUSCLES[s]).join(', ') : ''}</div>
      <h1 class="title">${esc(ex.name)}</h1>
      <p class="ex-tags">${eqChip(ex.equipment)}${ex.custom ? '<span class="muted">Eigene Übung</span>' : ''}</p>
      ${(() => { const h = howTo(ex); return `<section class="card ex-visual">
        <div class="exv-move"><div class="move-box" id="move-box"></div>
          <button class="btn btn-soft sm" data-act="anim" id="anim-btn">${icon('play')} Bewegung abspielen</button></div>
        <div class="exv-map"><div class="bm-wrap">${bodyMap(exerciseLevels(ex), { mode: 'target' })}<div class="bm-tip"></div></div><div class="exv-legend"><span><i class="lg-p"></i>Hauptmuskel</span><span><i class="lg-s"></i>Mitbeteiligt</span></div></div>
        <h3 class="exv-h">Ausführung</h3>
        <ol class="howto">${h.steps.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
        ${h.tempo ? `<p class="howto-tip">${icon('timer')} ${esc(h.tempo)}</p>` : ''}
        ${h.tip ? `<p class="howto-tip">${icon('info')} ${esc(h.tip)}</p>` : ''}
      </section>`; })()}
      <section class="card chart-card"><div class="cc-head"><b>${chartTitle}</b><small>Bester Satz pro Training</small></div>
        ${lineChart(points, { fmtY: (v) => fmt(v, 1), fmtX: (x) => fmtDate(x, { day: 'numeric', month: 'short' }) })}</section>
      ${ex.type === 'w' && r.maxE ? `<section class="card"><div class="cc-head"><b>Wiederholungs-Rechner</b><small>Basierend auf deinem 1RM von ${fmt(r.maxE, 1)} ${u}</small></div>
        <div class="rm-grid">${[1, 3, 5, 8, 10, 12].map((n) => `<div><small>${n} Wdh.</small><b>${fmt(Math.round((r.maxE / (n === 1 ? 1 : 1 + n / 30)) * 2) / 2, 1)}</b></div>`).join('')}</div></section>` : ''}
      ${ex.type === 'w' || ex.type === 'b' ? `<div class="field unit-seg"><span>Gewicht bei dieser Übung</span><div class="seg" id="ex-unit"><button data-act="ex-unit" data-v="kg" class="${u === 'kg' ? 'on' : ''}">kg</button><button data-act="ex-unit" data-v="lbs" class="${u === 'lbs' ? 'on' : ''}">lbs</button></div></div>` : ''}
      <h2 class="sec">Deine Statistik</h2>
      <div class="list">${mine.map(valRow).join('')}</div>
      <h2 class="sec">Rekorde</h2>
      <div class="list">${recs.map(([l, v]) => `<div class="row kv"><span class="row-ic ${v ? 'pr' : ''}">${icon('trophy')}</span><span class="row-txt"><b>${l}</b></span><span class="row-val ${v ? 'accent' : ''}">${v ? esc(v) : '–'}</span></div>`).join('')}</div>
      ${(() => { const al = alternatives(ex, 6); return al.length ? `<h2 class="sec">Alternativen <span class="count">gleicher Muskel</span></h2>
        <div class="exi-alts card-alts">${al.map((e) => `<button class="exi-alt" data-go="/exercise/${esc(e.id)}">${exThumb(e)}<span><b>${esc(e.name)}</b><small>${esc(e.equipment)}</small></span>${icon('chev', 'faint')}</button>`).join('')}</div>` : ''; })()}
      <h2 class="sec">Verlauf <span class="count">${hist.length}</span></h2>
      ${hist.length ? hist.slice(0, 30).map((h) => `<button class="card exs" data-go="/workout/${h.w.id}">
          <div class="exs-title">${relDay(h.w.start)} <small>${esc(h.w.name)}</small></div>
          <ul>${h.sets.map((s) => `<li class="t-${s.type}"><span class="sl">${s.type === 'N' ? '•' : s.type}${s.side || ''}</span>${esc(bestSetText(s, ex, u))}</li>`).join('')}</ul></button>`).join('')
        : `<div class="empty small"><p>Du hast diese Übung noch nicht gemacht.</p></div>`}`;
  },
  actions: {
    'ex-fav': (el) => { const on = toggleFav(location.hash.split('/')[2]); el.classList.toggle('on', on); toast(on ? 'Zu Favoriten hinzugefügt' : 'Aus Favoriten entfernt'); },
    'ex-unit': (el) => {
      const id = location.hash.split('/')[2];
      const v = el.dataset.v;
      if (exUnit(id) === v) return;
      (state.exPrefs[id] ||= {}).unit = v;
      // laufendes Training: noch leere Einträge dieser Übung mitziehen
      state.active?.exercises.forEach((e) => { if (e.exId === id && !e.sets.some((s) => s.done || num(s.weight) != null)) e.unit = v; });
      save(true);
      refresh();
      toast(`${getExercise(id).name}: ab jetzt in ${v}`);
    },
    anim: (el) => {
      if (!mover) return;
      const on = el.classList.toggle('on');
      if (on) { mover.play(); el.innerHTML = `${icon('pause')} Stopp`; } else { mover.stop(); el.innerHTML = `${icon('play')} Bewegung abspielen`; }
    },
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
function accountSection() {
  if (!cloudReady()) {
    return `<h2 class="sec">Konto</h2><div class="list"><button class="row" data-act="acc-info"><span class="row-ic">${icon('user')}</span><span class="row-txt"><b>Konto & Sync</b><small>Server noch nicht eingerichtet – Down läuft lokal</small></span>${icon('chev', 'faint')}</button></div>`;
  }
  if (!isLoggedIn()) {
    return `<h2 class="sec">Konto</h2><button class="card empty-cta" data-act="login">${icon('user')}<div><b>Anmelden oder Konto erstellen</b><small>Mit E-Mail & Passwort: Daten auf allen Geräten, Freunde & Foto-Posts.</small></div>${icon('chev')}</button>`;
  }
  const u = currentUser();
  return `<h2 class="sec">Konto</h2><div class="list">
    <div class="row"><span class="row-ic">${icon('user')}</span><span class="row-txt"><b>${esc(u.email)}</b><small class="sync-${syncStatus.mode}" id="sync-txt">${esc(statusText())}</small></span></div>
    <button class="row" data-act="sync"><span class="row-ic">${icon('repeat')}</span><span class="row-txt"><b>Jetzt synchronisieren</b></span>${icon('chev', 'faint')}</button>
    <button class="row" data-act="logout"><span class="row-ic">${icon('back')}</span><span class="row-txt"><b>Abmelden</b><small>Deine Daten bleiben auf diesem Gerät</small></span></button>
  </div>`;
}

export function authSheet({ mode = 'login' } = {}) {
  const draw = () => `<div class="sh-top"><b>${mode === 'login' ? 'Anmelden' : 'Konto erstellen'}</b><button class="icon-btn" data-close>${icon('close')}</button></div>
    <div class="seg"><button data-act="m-login" class="${mode === 'login' ? 'on' : ''}">Anmelden</button><button data-act="m-signup" class="${mode === 'signup' ? 'on' : ''}">Registrieren</button></div>
    <form id="auth-f" class="dlg">
      <label class="field"><span>E-Mail</span><input class="input" type="email" id="au-mail" autocomplete="email" inputmode="email" required></label>
      <label class="field"><span>Passwort</span><input class="input" type="password" id="au-pw" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" minlength="6" required></label>
      <p class="auth-err" id="au-err" hidden></p>
      <button class="btn btn-primary wide lg" type="submit">${mode === 'login' ? 'Anmelden' : 'Konto erstellen'}</button>
      ${mode === 'login' ? '<button class="link sm" type="button" data-act="forgot">Passwort vergessen?</button>' : '<p class="fine">Deine bisherigen Trainings auf diesem Gerät werden automatisch ins Konto übernommen.</p>'}
    </form>`;
  const s = openSheet('<div class="auth-box"></div>', {
    onAction: async (a) => {
      if (a === 'm-login' || a === 'm-signup') { mode = a.slice(2); paint(); }
      if (a === 'forgot') {
        const mail = s.el.querySelector('#au-mail').value.trim();
        if (!mail) return err('Gib zuerst deine E-Mail ein.');
        try { await resetPassword(mail); toast('Link zum Zurücksetzen ist unterwegs'); } catch (e) { err(e.message); }
      }
    },
  });
  const box = s.el.querySelector('.auth-box');
  const err = (m) => { const el = s.el.querySelector('#au-err'); el.textContent = m; el.hidden = !m; };
  const paint = () => {
    box.innerHTML = draw();
    box.querySelector('#auth-f').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = box.querySelector('button[type=submit]');
      const mail = box.querySelector('#au-mail').value.trim(), pw = box.querySelector('#au-pw').value;
      if (!navigator.onLine) return err('Zum Anmelden brauchst du einmal Internet. Danach klappt alles auch offline.');
      btn.disabled = true; err('');
      try {
        if (mode === 'signup') {
          const r = await signUp(mail, pw);
          if (!r.confirmed) { err(''); s.close(); confirmDialog('Fast geschafft', `Wir haben dir eine E-Mail an ${mail} geschickt. Bestätige den Link und melde dich dann an.`, 'Alles klar'); return; }
          toast('Konto erstellt – deine Daten werden hochgeladen');
        } else {
          await signIn(mail, pw);
          toast('Angemeldet – Daten werden abgeglichen');
        }
        s.close(); refresh();
      } catch (ex) { err(ex.message); } finally { btn.disabled = false; }
    });
  };
  paint();
}

const profile = {
  mount() {
    this._p = () => refresh();
    window.addEventListener('down:notify-perm', this._p);
    this._h = () => { const el = document.getElementById('sync-txt'); if (el) { el.textContent = statusText(); el.className = 'sync-' + syncStatus.mode; } };
    window.addEventListener('down:sync', this._h);
  },
  unmount() { window.removeEventListener('down:sync', this._h); window.removeEventListener('down:notify-perm', this._p); },
  render() {
    const s = state.settings;
    const total = state.workouts.length;
    const vol = state.workouts.reduce((a, w) => a + workoutStats(w).vol, 0);
    const prs = state.workouts.reduce((a, w) => a + (w.prs?.length || 0), 0);
    const first = sortedWorkouts().at(-1);
    const sw = (on, act) => `<button class="switch ${on ? 'on' : ''}" data-act="${act}" role="switch" aria-checked="${on}"></button>`;
    const row = (ic, label, value, act) => `<button class="row" data-act="${act}"><span class="row-ic">${icon(ic)}</span><span class="row-txt"><b>${label}</b></span><span class="row-val">${value}</span>${icon('chev', 'faint')}</button>`;
    const theme = { sky: 'Nach Tageszeit', dark: 'Dunkel', light: 'Hell', auto: 'System' }[s.theme] || 'Dunkel';
    const acc = accentHex();
    return `${head('Profil', { back: '/home' })}<div class="prof">
        <button class="ava-wrap" data-act="avatar" aria-label="Profilbild ändern">${avatarHTML(s.name, myAvatar(), 'xl', icon('user'))}<span class="ava-cam">${icon('camera')}</span></button>
        <h1 class="title center"><button class="link-plain" data-act="name">${esc(s.name || 'Dein Profil')}</button></h1>
        <p class="muted center">${first ? `Dabei seit ${fmtDate(first.start, { month: 'long', year: 'numeric' })}` : 'Bereit für dein erstes Training'}</p>
      </div>
      <div class="stats">
        <div class="stat"><span>Trainings</span><b>${total}</b></div>
        <div class="stat"><span>Volumen</span><b>${vol >= 10000 && unit() === 'kg' ? fmt(vol / 1000, vol < 1e5 ? 1 : 0) + ' t' : fmtVol(vol)}</b></div>
        <div class="stat"><span>Rekorde</span><b>${prs}</b></div>
      </div>

      ${accountSection()}

      <h2 class="sec">Training</h2>
      <div class="list">
        ${row('target', 'Wochenziel', `${s.weeklyGoal}×`, 'goal')}
        ${row('scale', 'Einheit', s.unit, 'unit')}
        ${row('timer', 'Pause', (s.restMode || 'auto') === 'auto' ? fmtClock(s.rest) : s.restMode === 'free' ? 'frei' : 'aus', 'rest')}
        <div class="row"><span class="row-ic">${icon('sound')}</span><span class="row-txt"><b>Ton nach der Pause</b></span>${sw(s.sound, 'tg-sound')}</div>
        <div class="row"><span class="row-ic">${icon('eye')}</span><span class="row-txt"><b>Bildschirm anlassen</b></span>${sw(s.keepAwake, 'tg-awake')}</div>
      </div>

      <h2 class="sec">Benachrichtigungen</h2>
      <div class="list">
        ${needsAppUpdate() ? `<a class="row" href="${APK_DIRECT}" rel="noopener"><span class="row-ic">${icon('bell')}</span><span class="row-txt"><b>App-Update nötig</b><small>Benachrichtigungen gibt es ab App-Version ${'2.1'}. Tippen, neue APK laden und installieren – deine Daten bleiben.</small></span>${icon('download', 'faint')}</a>`
          : `<div class="row"><span class="row-ic">${icon('bell')}</span><span class="row-txt"><b>Erinnern & Updates</b><small>${notifySupported() ? 'Nach 7, 14, 30 Tagen ohne Training – mit klarer Ansage. Und bei neuen Updates.' : isIOS() ? 'Auf dem iPhone: erst „Zum Home-Bildschirm“, dann hier einschalten' : 'Dieser Browser kann keine Benachrichtigungen'}</small></span>${notifySupported() ? sw(notifyOn(), 'tg-notify') : ''}</div>`}
        ${notifyOn() && nativeAllowed() === false ? `<button class="row warn-row" data-act="notify-settings"><span class="row-ic">${icon('info')}</span><span class="row-txt"><b>Von Android blockiert</b><small>Tippen und Benachrichtigungen für Down erlauben</small></span>${icon('chev', 'faint')}</button>` : ''}
        ${notifyOn() ? `<button class="row" data-act="test-notify"><span class="row-ic">${icon('bolt')}</span><span class="row-txt"><b>Test-Benachrichtigung</b></span>${icon('chev', 'faint')}</button>` : ''}
      </div>
      ${isLoggedIn() ? `<h2 class="sec">Community</h2>
      <div class="list">
        <div class="row"><span class="row-ic">${icon('globe')}</span><span class="row-txt"><b>Öffentliches Profil</b><small>${s.publicProfile !== false ? 'Jeder kann dein Profil sehen und dich adden' : 'Nur Freunde und Gruppen sehen dein Profil'}</small></span>${sw(s.publicProfile !== false, 'tg-public')}</div>
        <button class="row" data-go="/u/${esc(currentUser()?.id || '')}"><span class="row-ic">${icon('user')}</span><span class="row-txt"><b>Mein öffentliches Profil ansehen</b></span>${icon('chev', 'faint')}</button>
      </div>` : ''}

      <h2 class="sec">Aussehen</h2>
      <div class="list">
        ${row('sun', 'Licht', theme, 'theme')}
        <button class="row" data-act="accent"><span class="row-ic">${icon('drop')}</span><span class="row-txt"><b>Akzentfarbe</b></span><span class="row-val"><i class="swatch-dot" style="background:${acc}"></i></span>${icon('chev', 'faint')}</button>
        ${row('user', 'Figur in den Übungen', s.figure === 'w' ? 'Frau' : 'Mann', 'figure')}
        ${winterOn() ? `<div class="row"><span class="row-ic">${icon('snow')}</span><span class="row-txt"><b>Schneefall</b><small>Winter-Edition – bis Silvester</small></span>${sw(s.snow !== false, 'tg-snow')}</div>` : ''}
      </div>

      <h2 class="sec">Daten</h2>
      <div class="list">
        <button class="row" data-act="export"><span class="row-ic">${icon('download')}</span><span class="row-txt"><b>Sicherung exportieren</b><small>${s.lastBackup ? 'Zuletzt ' + relDayIn(s.lastBackup) : 'Noch nie gesichert'}</small></span>${icon('chev', 'faint')}</button>
        <button class="row" data-act="import"><span class="row-ic">${icon('upload')}</span><span class="row-txt"><b>Sicherung importieren</b></span>${icon('chev', 'faint')}</button>
        ${isStandalone() ? '' : `<button class="row" data-act="install"><span class="row-ic">${icon('phone')}</span><span class="row-txt"><b>Als App installieren</b>${isIOS() ? '<small>Safari löscht Daten nach langer Pause – installieren schützt sie</small>' : ''}</span>${icon('chev', 'faint')}</button>`}
        <button class="row danger" data-act="reset"><span class="row-ic">${icon('trash')}</span><span class="row-txt"><b>Alle Daten löschen</b></span></button>
      </div>
      <input type="file" id="imp-file" accept="application/json,.json" hidden>
      <p class="fine center brand-foot">${logoMark(22)} Down ${APP_VERSION.replace(/\.0$/, '')}</p>`;
  },
  actions: {
    avatar: () => avatarSheet(),
    name: async () => { const v = await promptDialog('Wie heißt du?', { value: state.settings.name, placeholder: 'Vorname' }); if (v != null) { state.settings.name = v.trim(); save(); refresh(); } },
    goal: async () => { const v = await actionSheet('Wochenziel', [1, 2, 3, 4, 5, 6, 7].map((n) => ({ label: `${n}× pro Woche`, value: n, on: n === state.settings.weeklyGoal }))); if (v) { state.settings.weeklyGoal = v; save(); refresh(); } },
    unit: async () => { const v = await actionSheet('Einheit', [{ label: 'Kilogramm (kg)', value: 'kg', on: state.settings.unit === 'kg' }, { label: 'Pfund (lbs)', value: 'lbs', on: state.settings.unit === 'lbs' }]); if (v) { state.settings.unit = v; save(); refresh(); } },
    rest: async () => {
      const m = state.settings.restMode || 'auto';
      const v = await actionSheet('Pause zwischen den Sätzen', [
        { label: 'Frei – ich entscheide selbst (nur Stoppuhr)', value: 'free', icon: 'timer', on: m === 'free' },
        { label: 'Aus – kein Timer', value: 'off', icon: 'x', on: m === 'off' },
        ...REST_OPTIONS.filter(Boolean).map((n) => ({ label: `Countdown ${fmtClock(n)} min`, value: n, on: m === 'auto' && n === state.settings.rest })),
      ]);
      if (!v) return;
      if (v === 'free' || v === 'off') state.settings.restMode = v;
      else Object.assign(state.settings, { restMode: 'auto', rest: v });
      save(); refresh();
    },
    theme: async () => {
      const v = await actionSheet('Licht', [{ label: 'Nach Tageszeit (tags hell, abends dunkel)', value: 'sky' }, { label: 'Immer dunkel', value: 'dark' }, { label: 'Immer hell', value: 'light' }, { label: 'Wie System', value: 'auto' }].map((o) => ({ ...o, on: o.value === state.settings.theme })));
      if (v) { state.settings.theme = v; save(); window.dispatchEvent(new Event('down:theme')); refresh(); }
    },
    accent: () => accentSheet(),
    figure: () => figureSheet(),
    login: () => authSheet(),
    sync: () => { if (!navigator.onLine) return toast('Offline – Sync startet automatisch, sobald du online bist'); syncNow({ friends: true }); },
    logout: async () => {
      if (!(await confirmDialog('Abmelden?', 'Deine Daten bleiben auf diesem Gerät. Noch nicht hochgeladene Änderungen werden beim nächsten Anmelden abgeglichen.', 'Abmelden'))) return;
      await signOut(); clearCloudCache(); refresh();
    },
    'acc-info': () => openSheet(`<div class="dlg"><h3>Konto & Sync</h3><p>Für Konten braucht Down einen Server. Der Betreiber dieser Seite trägt dazu einmalig die Supabase-Zugangsdaten in <b>js/config.js</b> ein (Anleitung in der README). Bis dahin speichert Down alles sicher auf diesem Gerät.</p><button class="btn btn-soft wide" data-close>Alles klar</button></div>`),
    'tg-sound': () => { state.settings.sound = !state.settings.sound; save(); refresh(); },
    'tg-awake': () => { state.settings.keepAwake = !state.settings.keepAwake; save(); refresh(); },
    'tg-snow': () => { state.settings.snow = state.settings.snow === false; save(); applyWinter(); refresh(); },
    'tg-public': () => { state.settings.publicProfile = state.settings.publicProfile === false; save(); refresh(); syncNow(); },
    'tg-notify': async () => { if (notifyOn()) await disableNotify(); else if (await enableNotify()) toast('Benachrichtigungen an. Wir melden uns, wenn du nachlässt.'); refresh(); },
    'test-notify': () => testNotify(),
    'notify-settings': () => openNotifySettings(),
    install: () => showInstallGuide(),
    export: () => exportBackup(),
    import: () => document.getElementById('imp-file').click(),
    reset: async () => {
      if (!(await confirmDialog('Wirklich alles löschen?', `Alle Trainings, Pläne und Einstellungen werden unwiderruflich gelöscht${isLoggedIn() ? ' – auch in deinem Konto auf allen Geräten' : ''}. Exportiere vorher eine Sicherung!`, 'Alles löschen', true))) return;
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

function accentSheet() {
  const draw = () => {
    const cur = state.settings.accent || 'brass';
    return `<div class="sh-top"><b>Akzentfarbe</b><button class="icon-btn" data-close>${icon('close')}</button></div>
      <div class="swatches">${ACCENTS.map((a) => `<button class="swatch ${cur === a.id ? 'on' : ''}" data-act="pick" data-v="${a.id}" style="--c:${a.hex}" aria-label="${a.name}"><i></i><small>${a.name}</small></button>`).join('')}
        <label class="swatch custom ${cur.startsWith('#') ? 'on' : ''}" style="--c:${cur.startsWith('#') ? cur : '#ffffff'}"><i><input type="color" id="acc-custom" value="${accentHex()}"></i><small>Eigene</small></label></div>
      <div class="acc-preview"><button class="btn btn-primary">${icon('play')} So sieht's aus</button><span class="badge fire">${icon('flame')} Serie</span><b class="accent">82,5 kg</b></div>`;
  };
  const set = (v) => { state.settings.accent = v; save(); applyAccent(); s.el.querySelector('.acc-box').innerHTML = draw(); };
  const s = openSheet('<div class="acc-box"></div>', {
    onAction: (act, el) => { if (act === 'pick') set(el.dataset.v); },
    onClose: () => refresh(),
  });
  s.el.querySelector('.acc-box').innerHTML = draw();
  s.el.addEventListener('input', (e) => { if (e.target.id === 'acc-custom') { state.settings.accent = e.target.value; save(); applyAccent(); } });
  s.el.addEventListener('change', (e) => { if (e.target.id === 'acc-custom') set(e.target.value); });
}

/* ---------- Globale Aktionen ---------- */
export const globalActions = {
  back: (el) => back(el.dataset.fallback),
  'rest-minus': () => adjustRest(-15),
  'rest-plus': () => adjustRest(15),
  'rest-skip': () => stopRest(),
  'rest-mob': (el) => import('./program.js').then((m) => m.moveSheet(el.dataset.id)),
};

export const views = {
  home, training, routine: routineView, active, summary, history: historyView,
  workout: workoutView, workoutEdit, stats: statsView, exercises: exercisesView, exercise: exerciseView, profile, goals: goalsView, friends: communityView, user: userView, group: groupView, circuit: circuitView, programs: programsView, program: programView, mobility: mobilityView, session: sessionView,
};
