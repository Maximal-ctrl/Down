// Stilisierte Muskelkarte (Vorder- und Rückansicht)
import { MUSCLES, getExercise } from './exercises.js';

const MIRROR = (d) => d; // Pfade werden per transform gespiegelt

// Formen pro Muskel – linke Körperhälfte (x < 50), wird gespiegelt
const FRONT = {
  trapez: ['M44 27 L35 33 L44 32Z'],
  schultern: ['M36 32 Q27 32 26 42 Q29 46 33 45 Q36 38 39 35Z'],
  brust: ['M49 34 L39 35 Q34 40 35 48 Q41 54 49 51Z'],
  bizeps: ['M26 46 Q23 54 25 62 Q29 64 31 61 Q32 53 31 47Z'],
  unterarme: ['M24 64 Q20 74 21 84 Q24 86 26 84 Q29 75 30 65Z'],
  bauch: ['M44 54 L49 53 L49 88 Q44 87 43 80Z', 'M42 56 Q37 60 38 72 Q40 80 42 82 L42 58Z'],
  quadrizeps: ['M38 92 Q33 108 36 128 Q41 134 46 130 Q48 112 47 96 Q43 90 38 92Z'],
  adduktoren: ['M47 96 Q50 100 49 118 Q47 112 46 100Z'],
  waden: ['M37 140 Q34 152 37 166 Q41 168 42 164 Q44 152 42 140Z'],
};
const BACK = {
  trapez: ['M49 25 L36 33 Q42 36 49 50Z'],
  schultern: ['M36 32 Q27 32 26 42 Q29 46 33 45 Q36 38 39 35Z'],
  ruecken: ['M38 37 Q34 50 38 66 Q44 72 49 72 L49 52Z'],
  unterer_ruecken: ['M43 72 L49 73 L49 88 L42 86 Q41 79 43 72Z'],
  trizeps: ['M26 46 Q23 54 25 62 Q29 64 31 61 Q32 53 31 47Z'],
  unterarme: ['M24 64 Q20 74 21 84 Q24 86 26 84 Q29 75 30 65Z'],
  gesaess: ['M49 89 L40 88 Q35 94 37 103 Q43 108 49 104Z'],
  beinbeuger: ['M37 106 Q34 118 37 132 Q42 135 46 131 Q48 118 47 107 Q42 108 37 106Z'],
  waden: ['M36 138 Q33 150 37 163 Q41 165 43 160 Q45 148 42 138Z'],
};

const BASE = `<ellipse cx="50" cy="13" rx="8" ry="10"/>
  <path d="M45 21h10v7H45z"/>
  <path d="M36 30 Q50 25 64 30 Q73 32 74 42 L71 62 Q75 74 79 85 L74 88 Q69 76 67 66 L64 88 Q66 96 64 104 L62 132 Q64 150 60 168 L58 176 L52 176 L53 160 Q51 140 52 128 L50 100 L48 128 Q49 140 47 160 L48 176 L42 176 L40 168 Q36 150 38 132 L36 104 Q34 96 36 88 L33 66 Q31 76 26 88 L21 85 Q25 74 29 62 L26 42 Q27 32 36 30Z"/>`;

function figure(map, levels, dx, label) {
  const shapes = Object.entries(map).map(([m, paths]) => {
    const v = levels[m] || 0;
    const cls = v > 0 ? 'mm on' : 'mm';
    const style = v > 0 ? ` style="fill-opacity:${(0.25 + 0.75 * Math.min(1, v)).toFixed(2)}"` : '';
    return paths.map((d) => `<path d="${d}" class="${cls}" data-m="${m}"${style}/><path d="${d}" class="${cls}" data-m="${m}"${style} transform="translate(100 0) scale(-1 1)"/>`).join('');
  }).join('');
  return `<g transform="translate(${dx} 0)"><g class="body-base">${BASE}</g>${shapes}<text x="50" y="190" text-anchor="middle" class="bm-lbl">${label}</text></g>`;
}

/** levels: { muskel: 0..1 } */
export function bodyMap(levels, { cls = '' } = {}) {
  const lv = { ...levels };
  return `<svg class="bodymap ${cls}" viewBox="0 0 210 196" role="img" aria-label="Muskelkarte">
    ${figure(FRONT, lv, 2, 'Vorne')}${figure(BACK, lv, 108, 'Hinten')}
  </svg>`;
}

const SPREAD = {
  ganzkoerper: ['quadrizeps', 'gesaess', 'ruecken', 'schultern', 'bauch', 'beinbeuger'],
  cardio: ['quadrizeps', 'waden', 'beinbeuger'],
};

export function exerciseLevels(ex) {
  const lv = {};
  const add = (m, v) => {
    for (const k of SPREAD[m] || [m]) lv[k] = Math.max(lv[k] || 0, v);
  };
  add(ex.muscle, 1);
  ex.secondary.forEach((s) => add(s, 0.4));
  return lv;
}

/** Harte Sätze je Muskel in einer Liste von Trainings */
export function setsPerMuscle(workouts) {
  const m = {};
  for (const w of workouts) {
    for (const e of w.exercises) {
      const ex = getExercise(e.exId);
      const n = e.sets.filter((s) => s.done && s.type !== 'W').length;
      if (!n) continue;
      const add = (k, v) => { for (const x of SPREAD[k] || [k]) m[x] = (m[x] || 0) + v; };
      add(ex.muscle, n);
      ex.secondary.forEach((s) => add(s, n * 0.5));
    }
  }
  return m;
}

export function rateWorkout(sets) {
  if (sets >= 6) return { label: 'Stark', cls: 'lv3' };
  if (sets >= 3) return { label: 'Gut', cls: 'lv2' };
  if (sets > 0) return { label: 'Leicht', cls: 'lv1' };
  return { label: '–', cls: 'lv0' };
}
export function rateWeek(sets) {
  if (sets >= 10) return { label: sets > 20 ? 'Sehr viel' : 'Optimal', cls: 'lv3' };
  if (sets >= 5) return { label: 'Gut', cls: 'lv2' };
  if (sets > 0) return { label: 'Wenig', cls: 'lv1' };
  return { label: 'Offen', cls: 'lv0' };
}

export const MAP_MUSCLES = Object.keys(MUSCLES).filter((k) => k !== 'cardio' && k !== 'ganzkoerper');
