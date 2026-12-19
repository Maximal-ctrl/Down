import { checkGoals } from './goals.js';
import { state, save, uid } from './store.js';
import { getExercise } from './exercises.js';
import { lastSets, detectPRs } from './stats.js';
import { confirmDialog, exUnit, entryUnit, num, convW, roundW } from './util.js';
import { keepAwake, stopRest } from './timer.js';
import { go } from './nav.js';

export const FIELDS = { w: ['weight', 'reps'], b: ['weight', 'reps'], t: ['time'], c: ['dist', 'dur'] };

export function newSet(o = {}) {
  return { id: uid(), type: 'N', side: null, weight: '', reps: '', time: '', dist: '', dur: '', done: false, ...o };
}

export function restOf(exId) {
  const p = state.exPrefs[exId];
  return p && p.rest != null ? p.rest : state.settings.rest;
}

/** Neuer Übungseintrag – übernimmt Satzanzahl vom letzten Mal */
export function makeEntry(exId) {
  const p = state.exPrefs[exId] || {};
  const last = lastSets(exId);
  const count = last ? Math.max(1, Math.min(8, last.filter((s) => s.type !== 'W' && s.side !== 'R').length)) : 3;
  const sets = [];
  for (let i = 0; i < count; i++) {
    if (p.unilateral) sets.push(newSet({ side: 'L' }), newSet({ side: 'R' }));
    else sets.push(newSet());
  }
  return { exId, note: p.note || '', unilateral: !!p.unilateral, unit: exUnit(exId), sets };
}

/** Kopie von Plan/Training als neue Einheit (Zielwerte als Platzhalter) */
export function entriesFrom(exercises) {
  return exercises.map((e) => {
    const from = entryUnit(e), u = exUnit(e.exId);
    const tw = (s) => {
      const v = num(s.weight || s.tw);
      return v == null ? '' : String(from === u ? v : roundW(convW(v, from, u), u));
    };
    return {
      exId: e.exId,
      note: e.note || state.exPrefs[e.exId]?.note || '',
      unilateral: !!e.unilateral,
      ss: e.ss || null,
      unit: u,
      sets: e.sets.map((s) => newSet({
        type: s.type, side: s.side,
        tw: tw(s), tr: s.reps || s.tr || '', tt: s.time || '', tdist: s.dist || '', tdur: s.dur || '',
      })),
    };
  });
}

export async function startWorkout({ name, exercises = [], routineId = null } = {}) {
  if (state.active) {
    const ok = await confirmDialog('Es läuft bereits ein Training', 'Möchtest du es verwerfen und ein neues starten?', 'Neues Training starten', true);
    if (!ok) { go('/active'); return; }
    stopRest();
  }
  const h = new Date().getHours();
  const fallback = h < 11 ? 'Morgentraining' : h < 17 ? 'Mittagstraining' : 'Abendtraining';
  state.active = {
    id: uid(), name: name || fallback, start: Date.now(), routineId,
    exercises: entriesFrom(exercises), note: '', rest: null,
  };
  save(true);
  keepAwake(true);
  go('/active');
}

/** Fertiges Training ablegen: Rekorde und Ziele auswerten */
export function storeWorkout(w) {
  w.prs = detectPRs(w);
  state.workouts.push(w);
  const hit = checkGoals();
  if (hit.length) w.goalsHit = hit.map((g) => g.id);
  return w;
}

/** Training abschließen: offene Sätze entfernen, Rekorde berechnen, speichern */
export function finalizeActive() {
  const w = state.active;
  for (const e of w.exercises) e.sets = e.sets.filter((s) => s.done);
  w.exercises = w.exercises.filter((e) => e.sets.length);
  w.end = Date.now();
  delete w.rest;
  for (const e of w.exercises) for (const s of e.sets) { delete s.tw; delete s.tr; delete s.tt; delete s.tdist; delete s.tdur; }
  storeWorkout(w);
  state.active = null;
  stopRest();
  keepAwake(false);
  save(true);
  return w;
}

export function discardActive() {
  state.active = null;
  stopRest();
  keepAwake(false);
  save(true);
}

/** Plan aus Training erstellen */
export function routineFromWorkout(w, name) {
  return {
    id: uid(), name: name || w.name, createdAt: Date.now(),
    exercises: w.exercises.map((e) => ({
      exId: e.exId, note: e.note || '', unilateral: !!e.unilateral, ss: e.ss || null, unit: entryUnit(e),
      sets: e.sets.map((s) => newSet({ type: s.type, side: s.side, weight: s.weight, reps: s.reps, time: s.time, dist: s.dist, dur: s.dur })),
    })),
  };
}

export function routineSummary(r) {
  return r.exercises.map((e) => getExercise(e.exId).name).join(' · ');
}

/** Satz hat genug Werte, um als erledigt zu zählen */
export function setComplete(s, type) {
  if (type === 'w' || type === 'b') return s.reps !== '' && s.reps != null;
  if (type === 't') return s.time !== '' && s.time != null;
  if (type === 'c') return (s.dur !== '' && s.dur != null) || (s.dist !== '' && s.dist != null);
  return true;
}

/* ---------- Scheiben-Rechner ---------- */
export function plates(total, bar, unit) {
  const avail = unit === 'lbs' ? [45, 35, 25, 10, 5, 2.5] : [25, 20, 15, 10, 5, 2.5, 1.25];
  let side = (total - bar) / 2;
  const out = [];
  if (side < 0) return { out, rest: side * 2 };
  for (const p of avail) {
    while (side >= p - 1e-9) { out.push(p); side -= p; }
  }
  return { out, rest: Math.round(side * 2 * 100) / 100 };
}
