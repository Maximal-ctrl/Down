import { state } from './store.js';
import { getExercise } from './exercises.js';
import { num, fmt, unit, entryUnit, setIn } from './util.js';

export const sortedWorkouts = () => [...state.workouts].sort((a, b) => b.start - a.start);

export function e1rm(w, r) {
  if (!w || !r) return 0;
  if (r === 1) return w;
  return w * (1 + Math.min(r, 15) / 30); // Epley
}

export function setVolume(s, ex) {
  if (s.type === 'W' || !s.done) return 0;
  if (ex.type === 'w' || ex.type === 'b') return (num(s.weight) || 0) * (num(s.reps) || 0);
  return 0;
}

export function workoutStats(w) {
  let vol = 0, sets = 0, reps = 0, total = 0;
  for (const e of w.exercises) {
    const ex = getExercise(e.exId);
    for (const s of e.sets) {
      total++;
      if (!s.done) continue;
      sets++;
      vol += setVolume(setIn(s, entryUnit(e)), ex);
      if (s.type !== 'W') reps += num(s.reps) || 0;
    }
  }
  return { vol, sets, reps, total, duration: (w.end || Date.now()) - w.start };
}

/** Letzte erledigte Sätze einer Übung (vor einem Zeitpunkt, ohne ein bestimmtes Training) */
export function lastSets(exId, excludeId = null, before = Infinity, to = unit()) {
  for (const w of sortedWorkouts()) {
    if (w.id === excludeId || w.start >= before) continue;
    for (const e of w.exercises) {
      if (e.exId !== exId) continue;
      const sets = e.sets.filter((s) => s.done).map((s) => setIn(s, entryUnit(e), to, true));
      if (sets.length) return sets;
    }
  }
  return null;
}

export function exerciseHistory(exId, to = unit()) {
  const out = [];
  for (const w of sortedWorkouts()) {
    const sets = w.exercises.filter((e) => e.exId === exId).flatMap((e) => e.sets.filter((s) => s.done).map((s) => setIn(s, entryUnit(e), to)));
    if (sets.length) out.push({ w, sets });
  }
  return out;
}

export function bestOf(sets, ex) {
  const r = { maxW: 0, maxE: 0, maxR: 0, maxVol: 0, maxT: 0, maxD: 0, best: null };
  for (const s of sets) {
    if (s.type === 'W' || !s.done) continue;
    const w = num(s.weight) || 0, rp = num(s.reps) || 0;
    if (ex.type === 'w') {
      if (w > r.maxW) r.maxW = w;
      const e = e1rm(w, rp);
      if (e > r.maxE) { r.maxE = e; r.best = s; }
      if (w * rp > r.maxVol) r.maxVol = w * rp;
      if (rp > r.maxR) r.maxR = rp;
    } else if (ex.type === 'b') {
      if (rp > r.maxR) { r.maxR = rp; r.best = s; }
      if (w > r.maxW) r.maxW = w;
    } else if (ex.type === 't') {
      const t = num(s.time) || 0;
      if (t > r.maxT) { r.maxT = t; r.best = s; }
    } else if (ex.type === 'c') {
      const d = num(s.dist) || 0, t = num(s.dur) || 0;
      if (d > r.maxD) { r.maxD = d; r.best = s; }
      if (t > r.maxT) r.maxT = t;
    }
  }
  return r;
}

export function records(exId, before = Infinity, excludeId = null, to = unit()) {
  const ex = getExercise(exId);
  const all = [];
  for (const w of state.workouts) {
    if (w.id === excludeId || w.start >= before) continue;
    for (const e of w.exercises) if (e.exId === exId) all.push(...e.sets.filter((s) => s.done).map((s) => setIn(s, entryUnit(e), to)));
  }
  return { ...bestOf(all, ex), count: all.length };
}

export function bestSetText(s, ex, u = unit()) {
  if (!s) return '';
  switch (ex.type) {
    case 'w': return `${fmt(num(s.weight), 1)} ${u} × ${fmt(num(s.reps))}`;
    case 'b': return num(s.weight) ? `+${fmt(num(s.weight), 1)} ${u} × ${fmt(num(s.reps))}` : `${fmt(num(s.reps))} Wdh.`;
    case 't': return `${fmt(num(s.time))} s`;
    case 'c': return `${fmt(num(s.dist))} km · ${fmt(num(s.dur))} min`;
  }
  return '';
}

/** Persönliche Rekorde in einem Training erkennen */
export function detectPRs(w) {
  const prs = [];
  const seen = new Set();
  for (const e of w.exercises) {
    if (seen.has(e.exId)) continue;
    seen.add(e.exId);
    const ex = getExercise(e.exId);
    const u = entryUnit(e); // Rekorde in der Einheit anzeigen, in der trainiert wurde
    const sets = w.exercises.filter((x) => x.exId === e.exId).flatMap((x) => x.sets.filter((s) => s.done).map((s) => setIn(s, entryUnit(x), u)));
    if (!sets.length) continue;
    const prev = records(e.exId, w.start, w.id, u);
    if (!prev.count) continue; // erstes Mal = Startwert, kein Rekord
    const cur = bestOf(sets, ex);
    if (ex.type === 'w') {
      if (cur.maxW > prev.maxW + 0.01) prs.push({ exId: e.exId, label: 'Schwerstes Gewicht', value: `${fmt(cur.maxW, 1)} ${u}` });
      if (cur.maxE > prev.maxE + 0.01) prs.push({ exId: e.exId, label: 'Geschätztes 1RM', value: `${fmt(cur.maxE, 1)} ${u}` });
      else if (cur.maxVol > prev.maxVol + 0.01) prs.push({ exId: e.exId, label: 'Bester Satz', value: `${fmt(cur.maxVol, 0)} ${u}` });
    } else if (ex.type === 'b') {
      if (cur.maxR > prev.maxR) prs.push({ exId: e.exId, label: 'Meiste Wiederholungen', value: `${fmt(cur.maxR)}` });
      if (cur.maxW > prev.maxW + 0.01) prs.push({ exId: e.exId, label: 'Meistes Zusatzgewicht', value: `${fmt(cur.maxW, 1)} ${u}` });
    } else if (ex.type === 't') {
      if (cur.maxT > prev.maxT) prs.push({ exId: e.exId, label: 'Längste Zeit', value: `${fmt(cur.maxT)} s` });
    } else if (ex.type === 'c') {
      if (cur.maxD > prev.maxD) prs.push({ exId: e.exId, label: 'Weiteste Distanz', value: `${fmt(cur.maxD)} km` });
    }
  }
  return prs;
}

/** Vorschlag für progressive Überlastung */
export function suggestion(exId, excludeId, u = unit()) {
  const ex = getExercise(exId);
  const last = lastSets(exId, excludeId, Infinity, u);
  if (!last) return null;
  const work = last.filter((s) => s.type !== 'W');
  if (!work.length) return null;
  if (ex.type === 'w') {
    const top = work.reduce((a, s) => {
      const aw = num(a.weight) || 0, sw = num(s.weight) || 0;
      return sw > aw || (sw === aw && (num(s.reps) || 0) > (num(a.reps) || 0)) ? s : a;
    });
    const w = num(top.weight) || 0, r = num(top.reps) || 0;
    if (!w || !r) return null;
    const small = ['Kurzhantel', 'Kabel', 'Maschine', 'Kettlebell'].includes(ex.equipment);
    const inc = u === 'lbs' ? 5 : small ? 2 : 2.5;
    // umgerechnete lbs-Werte (z. B. 220,5) auf ein Scheiben-taugliches Gewicht bringen
    const up = u === 'lbs' ? Math.max(Math.round((w + inc) / 2.5) * 2.5, w + 2.5) : w + inc;
    const last = `${fmt(w)} ${u} × ${fmt(r)}`;
    if (r >= 12) return { last, next: `${fmt(up)} ${u} × ${fmt(Math.max(r - 3, 6))}` };
    return { last, next: `${fmt(w)}\u00a0${u}\u00a0×\u00a0${fmt(r + 1)} oder ${fmt(up)}\u00a0${u}\u00a0×\u00a0${fmt(r)}` };
  }
  if (ex.type === 'b') {
    const r = Math.max(...work.map((s) => num(s.reps) || 0));
    if (!r) return null;
    return { last: `${fmt(r)} Wdh.`, next: `${fmt(r + 1)} Wdh.` };
  }
  if (ex.type === 't') {
    const t = Math.max(...work.map((s) => num(s.time) || 0));
    if (!t) return null;
    return { last: `${fmt(t)} s`, next: `${fmt(t + 5)} s` };
  }
  return null;
}

/* ---------- Wochen & Serien ---------- */
export function weekStart(ts) {
  const d = new Date(ts); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

export function weekCounts() {
  const m = new Map();
  for (const w of state.workouts) {
    const k = weekStart(w.start);
    m.set(k, (m.get(k) || 0) + 1);
  }
  return m;
}

export function thisWeekCount() {
  return weekCounts().get(weekStart(Date.now())) || 0;
}

/** Anzahl Wochen in Folge, in denen das Wochenziel erreicht wurde */
export function streak() {
  const goal = state.settings.weeklyGoal || 1;
  const counts = weekCounts();
  let n = 0;
  const d = new Date(weekStart(Date.now()));
  if ((counts.get(d.getTime()) || 0) >= goal) n++;
  for (;;) {
    d.setDate(d.getDate() - 7);
    if ((counts.get(d.getTime()) || 0) >= goal) n++; else break;
  }
  return n;
}

/** Harte Sätze pro Muskelgruppe (Hauptmuskel 1, Nebenmuskel 0,5) */
export function muscleSets(since, until = Infinity) {
  const m = {};
  for (const w of state.workouts) {
    if (w.start < since || w.start >= until) continue;
    for (const e of w.exercises) {
      const ex = getExercise(e.exId);
      const n = e.sets.filter((s) => s.done && s.type !== 'W').length;
      if (!n) continue;
      m[ex.muscle] = (m[ex.muscle] || 0) + n;
      for (const s of ex.secondary) m[s] = (m[s] || 0) + n * 0.5;
    }
  }
  return m;
}

export function recentExercises(n = 8) {
  const out = [];
  for (const w of sortedWorkouts()) {
    for (const e of w.exercises) if (!out.includes(e.exId)) out.push(e.exId);
    if (out.length >= n) break;
  }
  return out.slice(0, n);
}

export function usageCount() {
  const m = {};
  for (const w of state.workouts) for (const e of w.exercises) m[e.exId] = (m[e.exId] || 0) + 1;
  return m;
}
