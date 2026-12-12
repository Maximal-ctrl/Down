import { state, save, uid } from './store.js';
import { getExercise } from './exercises.js';
import { records } from './stats.js';
import { fmt, unit } from './util.js';

export const GOAL_TYPES = { weight: 'Gewicht', reps: 'Wiederholungen', workouts: 'Trainings' };

export function currentValue(g) {
  if (g.type === 'workouts') return state.workouts.filter((w) => w.start >= g.createdAt).length;
  const r = records(g.exId);
  return g.type === 'weight' ? r.maxW : r.maxR;
}

export function goalTitle(g) {
  const v = fmt(g.target);
  if (g.type === 'workouts') return `${v} Trainings`;
  const ex = getExercise(g.exId).name;
  return g.type === 'weight' ? `${v} ${unit()} ${ex}` : `${v} Wdh. ${ex}`;
}

export function goalProgress(g) {
  const cur = currentValue(g);
  const start = g.startValue || 0;
  const span = g.target - start || 1;
  const pct = Math.max(0, Math.min(1, (cur - start) / span));
  const now = Date.now();
  const total = Math.max(1, g.deadline - g.createdAt);
  const timePct = Math.max(0, Math.min(1, (now - g.createdAt) / total));
  const daysLeft = Math.ceil((g.deadline - now) / 864e5);
  const weeksLeft = Math.max(daysLeft / 7, 1 / 7);
  const remaining = Math.max(0, g.target - cur);
  const perWeek = remaining / weeksLeft;
  const done = cur >= g.target;
  let status = 'ontrack';
  if (done) status = 'done';
  else if (daysLeft < 0) status = 'missed';
  else if (pct + 0.05 < timePct) status = 'behind';
  else if (pct > timePct + 0.1) status = 'ahead';
  return { cur, pct, timePct, daysLeft, perWeek, remaining, done, status };
}

export function paceText(g, p) {
  const u = g.type === 'weight' ? ` ${unit()}` : g.type === 'reps' ? ' Wdh.' : ' Trainings';
  if (p.done) return 'Ziel erreicht. Setz dir das nächste.';
  if (p.daysLeft < 0) return 'Frist abgelaufen. Neue Frist – gleicher Biss.';
  return `Noch ${fmt(p.remaining, 1)}${u} in ${p.daysLeft} Tagen · ${fmt(p.perWeek, g.type === 'workouts' ? 1 : 2)}${u}/Woche`;
}

export function addGoal({ type, exId, target, deadline }) {
  const g = { id: uid(), type, exId: type === 'workouts' ? null : exId, target, deadline, createdAt: Date.now(), achievedAt: null };
  g.startValue = type === 'workouts' ? 0 : currentValue(g);
  (state.goals ||= []).push(g);
  save(true);
  return g;
}

/** Nach dem Training: neu erreichte Ziele markieren */
export function checkGoals() {
  const hit = [];
  for (const g of state.goals || []) {
    if (g.achievedAt) continue;
    if (currentValue(g) >= g.target) { g.achievedAt = Date.now(); hit.push(g); }
  }
  if (hit.length) save(true);
  return hit;
}

export const activeGoals = () => (state.goals || []).filter((g) => !g.achievedAt);
