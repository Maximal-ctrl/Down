// Anatomische Muskelkarte (Vorder- und Rückansicht) + Muskelanalyse
import { MUSCLES, getExercise } from './exercises.js';

/* ---------- 23 Einzelmuskeln → Muskelgruppe ---------- */
export const FINE = {
  brust_o: ['Obere Brust', 'brust'],
  brust_m: ['Mittlere & untere Brust', 'brust'],
  serratus: ['Sägezahnmuskel', 'brust'],
  delt_v: ['Vordere Schulter', 'schultern'],
  delt_s: ['Seitliche Schulter', 'schultern'],
  delt_h: ['Hintere Schulter', 'schultern'],
  rotator: ['Rotatorenmanschette', 'schultern'],
  trapez_o: ['Oberer Trapez', 'trapez'],
  trapez_m: ['Mittlerer Rücken', 'ruecken'],
  lat: ['Latissimus', 'ruecken'],
  ruecken_u: ['Rückenstrecker', 'unterer_ruecken'],
  bizeps: ['Bizeps', 'bizeps'],
  brachialis: ['Brachialis', 'bizeps'],
  trizeps: ['Trizeps', 'trizeps'],
  unterarme: ['Unterarme', 'unterarme'],
  bauch: ['Gerade Bauchmuskeln', 'bauch'],
  obliques: ['Seitliche Bauchmuskeln', 'bauch'],
  quad: ['Quadrizeps', 'quadrizeps'],
  adduktoren: ['Adduktoren', 'adduktoren'],
  beinbeuger: ['Beinbeuger', 'beinbeuger'],
  gesaess: ['Großer Gesäßmuskel', 'gesaess'],
  gesaess_m: ['Mittlerer Gesäßmuskel', 'gesaess'],
  waden: ['Waden', 'waden'],
  tibialis: ['Schienbeinmuskel', 'waden'],
};
export const fineName = (k) => FINE[k]?.[0] || k;

const GROUP = {
  brust: { brust_m: 1, brust_o: 0.7, serratus: 0.25 },
  schultern: { delt_v: 0.9, delt_s: 0.7, delt_h: 0.25 },
  trapez: { trapez_o: 1, trapez_m: 0.35 },
  ruecken: { lat: 1, trapez_m: 0.75, delt_h: 0.3, rotator: 0.3 },
  unterer_ruecken: { ruecken_u: 1 },
  bizeps: { bizeps: 1, brachialis: 0.5 },
  trizeps: { trizeps: 1 },
  unterarme: { unterarme: 1 },
  bauch: { bauch: 1, obliques: 0.45 },
  quadrizeps: { quad: 1 },
  beinbeuger: { beinbeuger: 1 },
  gesaess: { gesaess: 1, gesaess_m: 0.4 },
  adduktoren: { adduktoren: 1 },
  waden: { waden: 1 },
  ganzkoerper: { quad: 0.6, gesaess: 0.6, beinbeuger: 0.5, ruecken_u: 0.5, trapez_o: 0.55, delt_v: 0.4, lat: 0.3, bauch: 0.4 },
  cardio: { quad: 0.4, waden: 0.35, beinbeuger: 0.2, gesaess: 0.25 },
};

// Name-basierte Feinheiten: welche Teile des Hauptmuskels wirklich arbeiten
// Geprüft gegen gängige Kinesiologie-Quellen (ExRx-Kinesiologie, NASM, Strengthlog, Studien zu EMG):
// z. B. Schrägbank → klavikulärer Brustanteil, sitzendes Wadenheben → Soleus, Kreuzheben → Gesäß/Adduktor magnus/Rückenstrecker,
// Latziehen → Latissimus mit unterem Trapez, Face Pulls → hintere Schulter + Rotatorenmanschette.
const RULES = [
  [/unterer_ruecken|beinbeuger|gesaess/, /^kreuzheben|^deadlift|sumo|trap[- ]?bar|rack pull|defizit-kreuzheben/, { ruecken_u: 1, gesaess: 0.9, beinbeuger: 0.7, adduktoren: 0.55, quad: 0.5, trapez_o: 0.45, lat: 0.3, unterarme: 0.5 }],
  [/beinbeuger/, /rumänisch|rdl|steifbein|good morning|einbeinig/, { beinbeuger: 1, gesaess: 0.8, ruecken_u: 0.55, adduktoren: 0.35 }],
  [/gesaess/, /swing/, { gesaess: 1, beinbeuger: 0.7, ruecken_u: 0.5, bauch: 0.3, delt_v: 0.2 }],
  [/gesaess/, /hip thrust|glute bridge|brücke|beckenheben/, { gesaess: 1, gesaess_m: 0.45, beinbeuger: 0.4, quad: 0.25 }],
  [/quadrizeps/, /front|frontkniebeuge|goblet|zercher/, { quad: 1, gesaess: 0.55, adduktoren: 0.4, bauch: 0.35, ruecken_u: 0.3 }],
  [/quadrizeps/, /kniebeuge|squat|hackenschmidt|hack/, { quad: 1, gesaess: 0.75, adduktoren: 0.55, ruecken_u: 0.3 }],
  [/quadrizeps/, /ausfallschritt|lunge|split|step-up|aufsteiger/, { quad: 1, gesaess: 0.8, gesaess_m: 0.4, adduktoren: 0.4 }],
  [/quadrizeps/, /beinpresse|leg press/, { quad: 1, gesaess: 0.6, adduktoren: 0.4 }],
  [/waden/, /sitzend|seated/, { waden: 1 }],
  [/unterarme|trapez/, /farmer|carry|koffer/, { unterarme: 1, trapez_o: 0.8, obliques: 0.45, bauch: 0.35 }],
  [/bauch/, /plank|unterarmstütz|stütz|hollow|dead bug/, { bauch: 1, obliques: 0.55, serratus: 0.25 }],
  [/bauch/, /beinheben|leg raise|knieheben|toes/, { bauch: 1, obliques: 0.5 }],
  [/trapez/, /aufrecht|upright/, { delt_s: 1, trapez_o: 0.8, delt_v: 0.3 }],
  [/brust/, /schräg|von unten nach oben|landmine-brust|svend/, { brust_o: 1, brust_m: 0.5, delt_v: 0.45 }],
  [/brust/, /negativ|dips|von oben nach unten/, { brust_m: 1, brust_o: 0.2 }],
  [/brust/, /überzüge|pullover/, { brust_m: 0.8, serratus: 0.7, lat: 0.6 }],
  [/schultern/, /aufrecht|upright|high pull/, { delt_s: 1, trapez_o: 0.8, delt_v: 0.3 }],
  [/schultern/, /seitheben|lu raise|y-raise|cuban/, { delt_s: 1, delt_v: 0.25, trapez_o: 0.35 }],
  [/schultern/, /frontheben/, { delt_v: 1, brust_o: 0.3 }],
  [/schultern/, /vorgebeugt|reverse|face pull|pull-apart|hintere/, { delt_h: 1, trapez_m: 0.6, rotator: 0.6 }],
  [/schultern/, /rotation/, { rotator: 1, delt_h: 0.3 }],
  [/schultern/, /drücken|press|push|handstand|pike|jerk/, { delt_v: 1, delt_s: 0.5, serratus: 0.2 }],
  [/schultern/, /carry|battle/, { delt_v: 0.7, delt_s: 0.7, trapez_o: 0.5 }],
  [/ruecken/, /face pull|reverse fly|pull-apart|hintere schulter/, { delt_h: 1, trapez_m: 0.6, rotator: 0.6 }],
  [/ruecken/, /latziehen|klimmz|pulldown|überzüge|pullover|lat-|hängen/, { lat: 1, trapez_m: 0.35, rotator: 0.3, delt_h: 0.2 }],
  [/ruecken/, /rudern|row|rack pull/, { trapez_m: 1, lat: 0.8, delt_h: 0.45, ruecken_u: 0.2 }],
  [/trapez/, /shrug|farmer|carry|high pull/, { trapez_o: 1, trapez_m: 0.3 }],
  [/bizeps|unterarme/, /hammer|reverse curl|reverse curls|zottman/, { brachialis: 1, bizeps: 0.6, unterarme: 0.7 }],
  [/bauch/, /twist|seit|holzhacker|pallof|rotation|fahrrad|windscheiben|copenhagen|landmine/, { obliques: 1, bauch: 0.4 }],
  [/gesaess/, /abdukt|seitliches beinheben|clamshell/, { gesaess_m: 1, gesaess: 0.3 }],
  [/waden/, /tibia/, { tibialis: 1 }],
  [/quadrizeps/, /sissy|beinstrecker/, { quad: 1 }],
];

function primaryOf(ex) {
  const name = ex.name.toLowerCase();
  for (const [m, re, dist] of RULES) if (m.test(ex.muscle) && re.test(name)) return dist;
  return GROUP[ex.muscle] || {};
}

/** Belastung je Einzelmuskel (0..1) für eine Übung */
export function exerciseLevels(ex) {
  const lv = {};
  const add = (dist, f) => { for (const [k, v] of Object.entries(dist)) lv[k] = Math.max(lv[k] || 0, v * f); };
  const prim = primaryOf(ex);
  add(prim, 1);
  for (const s of ex.secondary || []) {
    let g = GROUP[s];
    // Hintere-Schulter-Übungen (Face Pulls, Reverse Flys) belasten den Latissimus kaum
    if (g && s === 'ruecken' && prim.delt_h >= 1) g = { trapez_m: 1 };
    if (!g) continue;
    // Nur den stärksten Teil eines Nebenmuskels anrechnen
    const top = Object.entries(g).sort((a, b) => b[1] - a[1]).slice(0, 2);
    add(Object.fromEntries(top), 0.45);
  }
  return lv;
}

const hardSets = (e) => e.sets.filter((s) => s.done && s.type !== 'W');

/** Effektive Sätze je Einzelmuskel */
export function fineSets(workouts) {
  const m = {};
  for (const w of workouts) for (const e of w.exercises) {
    const n = hardSets(e).length;
    if (!n) continue;
    for (const [k, v] of Object.entries(exerciseLevels(getExercise(e.exId)))) m[k] = (m[k] || 0) + n * v;
  }
  return m;
}

/** Harte Sätze je Muskelgruppe (Statistik-Balken) */
export function setsPerMuscle(workouts) {
  const m = {};
  for (const w of workouts) for (const e of w.exercises) {
    const ex = getExercise(e.exId);
    const n = hardSets(e).length;
    if (!n) continue;
    m[ex.muscle] = (m[ex.muscle] || 0) + n;
    ex.secondary.forEach((s) => { m[s] = (m[s] || 0) + n * 0.5; });
  }
  return m;
}

/** Erholung je Muskel: 1 = frisch, 0 = komplett platt */
export function recovery(workouts, now = Date.now()) {
  const load = {};
  for (const w of workouts) {
    const h = (now - (w.end || w.start)) / 36e5;
    if (h > 120 || h < 0) continue;
    const decay = Math.exp(-h / 30);
    for (const e of w.exercises) {
      const sets = hardSets(e);
      if (!sets.length) continue;
      const hard = sets.reduce((a, s) => a + (s.type === 'F' || s.type === 'D' ? 1.4 : 1), 0);
      for (const [k, v] of Object.entries(exerciseLevels(getExercise(e.exId)))) load[k] = (load[k] || 0) + hard * v * decay;
    }
  }
  const out = {};
  for (const k of Object.keys(FINE)) out[k] = Math.max(0, 1 - (load[k] || 0) / 9);
  return out;
}
export function recoveryLabel(r) {
  if (r >= 0.85) return { label: 'Bereit', cls: 'lv3' };
  if (r >= 0.55) return { label: 'Fast erholt', cls: 'lv2' };
  return { label: 'Erholt sich', cls: 'lv1' };
}

/** Balance-Verhältnisse */
export function balance(fs) {
  const sum = (...ks) => ks.reduce((a, k) => a + (fs[k] || 0), 0);
  const pair = (name, a, b, la, lb, lo, hi, tip) => {
    const r = b ? a / b : a ? 9 : 1;
    const ok = r >= lo && r <= hi;
    return { name, a, b, la, lb, r, ok, tip: ok ? 'Im Gleichgewicht' : tip(r < lo) };
  };
  return [
    pair('Drücken : Ziehen', sum('brust_o', 'brust_m', 'delt_v', 'trizeps'), sum('lat', 'trapez_m', 'delt_h', 'bizeps'), 'Drücken', 'Ziehen', 0.7, 1.3,
      (low) => (low ? 'Mehr Drücken einbauen' : 'Mehr Rudern & Klimmzüge – schützt die Schultern')),
    pair('Quadrizeps : Beinbeuger', sum('quad'), sum('beinbeuger'), 'Quads', 'Beinbeuger', 0.8, 1.7,
      (low) => (low ? 'Mehr Kniebeugen & Beinpresse' : 'Beinbeuger nachziehen – schützt die Knie')),
    pair('Vorne : Hinten', sum('brust_o', 'brust_m', 'delt_v', 'bauch', 'quad', 'bizeps'), sum('lat', 'trapez_m', 'delt_h', 'ruecken_u', 'gesaess', 'beinbeuger', 'trizeps'), 'Vorne', 'Hinten', 0.7, 1.3,
      (low) => (low ? 'Vorderseite kommt zu kurz' : 'Rückseite stärken – bessere Haltung')),
    pair('Schulter vorne : hinten', sum('delt_v'), sum('delt_h'), 'Vorne', 'Hinten', 0.5, 2,
      (low) => (low ? 'Vordere Schulter kommt zu kurz' : 'Hintere Schulter gezielt trainieren')),
  ];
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
export const FINE_KEYS = Object.keys(FINE);

/* ====================================================================== */
/* Zeichnung – linke Körperhälfte (x < 60), wird gespiegelt                */
/* Format je Muskel: [Pfad, Faserwinkel]                                   */
/* ====================================================================== */
const OUTLINE = `M60 5 C51 5 46.5 11.5 46.5 21 C46.5 29 49 35 52.5 38.5 L51.5 44.5 C46 48 40 50.5 33 52.5
C24 55 18 61 17 71 C16.2 79 16.8 85 18 91 C16.5 100 15.5 108 15.2 115 C12.5 123 10.5 133 10.2 143
C10 151 10.8 157 11.8 163 C10 169 9.8 176 11.5 182 C13.5 186.5 18.5 186.5 20.2 182 C21 176 21.8 170 22.2 164
C24.5 152 27 138 29 124 C29.8 119 30 116.5 30.2 114 C31.8 104 32.2 95 33 88.5 C34 100 35 116 37.6 131
C38 139 37.2 146 35.8 152 C32.6 166 31.6 186 35.6 204 C36.8 210 38.6 214 38 220 C36 230 36.8 240 39.6 248
C40 252 37 256 35.8 258.5 C41.5 261 48 261 50.5 258.5 C50.5 254 50.2 250 49.3 246 C53 236 54 226 51.2 216
C51.8 212 52.2 208 53 204 C56 192 58 180 59 170 L60 168 Z`;

const EDGE = OUTLINE.replace(/ L60 168 Z$/, '');

const FRONT = {
  trapez_o: [['M50.5 40.5 C47 46 41 50 33.5 53.4 C39 54.4 44 54.8 49 55 C50.5 50 51.3 45 50.5 40.5Z', 60]],
  delt_s: [['M31 53.8 C24 55.5 18.6 61.5 18.3 70.5 C18.3 77 20 82.5 23.5 86.5 C21.8 78 22.2 68 25.5 61 C27.2 57.6 29 55.3 31 53.8Z', 95]],
  delt_v: [['M33.5 53.8 C28.5 55.5 25.2 59.5 24.2 66 C23.5 73 25 80 28.4 85.5 C30.5 79 33.5 71 38.5 63.6 C40 60 38.5 56 33.5 53.8Z', 70]],
  brust_o: [['M40.5 57.4 C46 56.2 53 56 59.5 56.6 L59.5 69 C52 69.5 44.5 67.6 37.2 65.2 C37.6 62 38.6 59.4 40.5 57.4Z', 10]],
  brust_m: [['M37 65.8 C44.5 68.2 52 70.2 59.5 69.8 L59.5 86.5 C53 90.5 44.5 91 38.6 86.6 C34.4 83.6 32.4 78.6 33.2 74 C33.8 70.6 35.2 67.8 37 65.8Z', 160]],
  serratus: [['M34.6 89 L39.6 90.4 L37.2 94.2Z', 20], ['M35.2 95.6 L40.4 96.8 L37.8 100.6Z', 20], ['M35.8 102 L41 103 L38.6 106.6Z', 20]],
  bizeps: [['M22.6 87.6 C19.6 95 18.6 103.5 20.2 111 C22.6 115.4 26.8 115.6 29 111.6 C30.8 103.6 30.8 95 29 88 C27 85.6 24.4 85.6 22.6 87.6Z', 92]],
  brachialis: [['M18.2 99 C16.6 105 16.4 111 17.8 115.6 C19 112.6 19.6 106 19.4 99.6Z', 85]],
  unterarme: [['M17.6 118 C13.8 126 12.4 136 13 147.6 C14.4 155.6 16.6 161.4 18.6 163.6 L22.6 163.6 C24.8 151.6 27 136.6 28.8 122.4 C26.6 117 21.4 116 17.6 118Z', 100],
    ['M16.6 117.6 C13 122.4 11.2 130 11 139.8 C12.2 133.6 14 126 17.8 119.4Z', 105]],
  bauch: [], // generiert
  obliques: [['M38.6 92.4 C36.6 104 37.2 120 39.8 136.6 C41.6 143 44.6 147.6 47.6 150.4 L47.8 94.2 C44.8 92 41.6 91.4 38.6 92.4Z', 125]],
  quad: [['M37.4 156 C33.6 170 33.4 188 37 203.6 C38.8 208 41 210.4 43 208.6 C42.2 194 42.2 176 41.2 160 C40.4 157 38.8 155.4 37.4 156Z', 95],
    ['M43.2 155.6 C41.2 172 41.8 190 44 204 C45.8 206.4 48 206.2 49.2 202.4 C51.2 188 51 172 48.2 158 C46.6 155 44.6 154.8 43.2 155.6Z', 90],
    ['M49.4 189.6 C47.4 197.6 48 205.6 51.2 210 C54 208.4 55 202.4 54.2 196.4 C53.2 192 51.4 189.8 49.4 189.6Z', 70]],
  adduktoren: [['M50.2 160 C52.4 170 54.2 180 53.4 191.6 C55.4 186 57.2 176 58.4 168 C56.2 164 53.2 161 50.2 160Z', 60]],
  gesaess_m: [['M37.4 150.4 C35.6 154 35.4 158 37 162 L41.2 158.2 C40.4 154.4 39.2 151.6 37.4 150.4Z', 80]],
  tibialis: [['M41.2 218.4 C39.4 228 40 238 42 246 L44.2 246 C44.4 236 44.4 226 44.2 218.4Z', 92]],
  waden: [['M49 216.6 C53 222 54 232 51 240.4 C49 236 48 228 47 220.4Z', 85], ['M39.2 218.4 C37.4 226 37.4 234 39.2 242 C40.2 234 40.4 226 40.2 218.4Z', 92]],
};
// Bauchmuskel-Pakete (Sixpack)
[[93, 104], [106, 117.5], [119.5, 131.5], [133.5, 150]].forEach(([a, b], i) => {
  const l = 48.6 + i * 0.3;
  FRONT.bauch.push([`M${l} ${a + 1} Q${l - 0.6} ${(a + b) / 2} ${l} ${b - 0.5} Q54 ${b + 0.6} 59.4 ${b} L59.4 ${a} Q54 ${a - 0.4} ${l} ${a + 1}Z`, 0]);
});

const BACK = {
  trapez_o: [['M50.6 38.6 C48.6 44 42.6 49.6 33.6 53.6 C40.4 56.2 47.6 58.4 53.6 60.4 L59.6 62 L59.6 40.4 C56.4 40.2 53.4 39.6 50.6 38.6Z', 25]],
  trapez_m: [['M53.6 60.6 C48 62.2 42.6 64 40.2 66.2 C46.2 72.6 52.4 85 59.6 104 L59.6 62.4Z', 140]],
  delt_s: FRONT.delt_s,
  delt_h: [['M33.4 54.6 C27.6 56 22.6 62 21.6 69.8 C23 75.6 26 79.6 29 82 C31 74 34 66.6 39.2 62 C37.6 58.4 35.6 56.2 33.4 54.6Z', 110]],
  rotator: [['M40.4 66.4 C37.2 72 37 78 39.8 83.8 C44.8 82.6 49.8 80.6 53 78.4 C51 72 46.2 67.2 40.4 66.4Z', 160]],
  lat: [['M34.4 82 C33.4 93 35 108 39.6 123.6 C43.6 134 49.6 140 58 140.6 L58 121 C54 109 50.4 97 50 86.6 C45 82.6 39.6 81 34.4 82Z', 60]],
  ruecken_u: [['M53.2 104.4 C51.2 118 51 134 52.2 150 L59.4 152.4 L59.4 104 C57.4 102.4 55.2 102.4 53.2 104.4Z', 90]],
  trizeps: [['M22.4 86.2 C19.2 94 18.2 104 20 113.6 C22.8 117.8 27.8 118 30 113.8 C31.8 106 32 96 30.2 88 C27.6 84.4 24.6 84.2 22.4 86.2Z', 90],
    ['M19.6 90 C17.8 98 17.8 106 19.6 112.4 C21.6 104 22.4 96 21.6 90Z', 86]],
  unterarme: FRONT.unterarme,
  gesaess_m: [['M37 142.2 C35.2 146 35 150 36.8 154 C43 150.4 50 148.4 56.4 148 C52.2 143 44.4 141 37 142.2Z', 20]],
  gesaess: [['M38 150.4 C34.8 160 35.8 172 42 180 C48 184.4 55 184.6 59.4 180.4 L59.4 154 C53 150.2 45 148.4 38 150.4Z', 30]],
  beinbeuger: [['M38 184.4 C36 196 38 206 42 212.4 C44 204 45 194 46 184.4 C43 183 40.4 183 38 184.4Z', 92],
    ['M47 184.2 C46 194 47 204 49 212.4 C52 204 54 194 54 184.4 C52 183 49.4 183 47 184.2Z', 88]],
  adduktoren: [['M54.4 182.4 C56.4 190 56.4 198 53.4 206.2 C57.4 198 58.4 190 58.4 182.4Z', 80]],
  waden: [['M39 216.4 C36 224 37 234 41 240.4 C43 232 44 224 44 216.4Z', 90], ['M45 216.4 C45 226 46 236 50 242.4 C53 234 53 224 50 216.4Z', 90],
    ['M41.2 240.6 C41.2 245.6 43 249.4 45.4 249.8 L49.2 249.8 C49.8 247 49.8 244.6 49.8 242.6 C47 243.6 44 242.8 41.2 240.6Z', 90]],
};

// Feine Konturlinien (Anatomie-Details, rein dekorativ)
const LINES_FRONT = 'M60 56.6 L60 152 M47 41 C49 44 53 47 60 48 M38 64 C36 60 34.5 57 33.5 54.6 M48.6 92.6 C46.4 88 44 85 41 84 M43 208 C45 212 50 213 53 210 M44 213 C46 216 49 216 51 214';
const LINES_BACK = 'M60 40 L60 156 M40 66 C44 66 49 63 54 61 M42 180 C47 186 54 186 59.4 182 M46 184 L46 210';

let uidN = 0;
const pathsFor = (set, levels, id) => Object.entries(set).map(([k, list]) => {
  const v = Math.min(1, levels[k] || 0);
  const on = v > 0.01;
  return list.map(([d, ang]) => {
    const attrs = `class="mm${on ? ' on' : ''}" data-m="${k}" style="--v:${v.toFixed(2)}"`;
    const fib = `<path d="${d}" class="mf" fill="url(#${id}-f${Math.round(ang / 15) * 15 % 180})"/>`;
    return `<g ${attrs}><path d="${d}"/>${fib}</g><g ${attrs} transform="translate(120 0) scale(-1 1)"><path d="${d}"/>${fib}</g>`;
  }).join('');
}).join('');

function figure(set, lines, levels, dx, label, id, back) {
  return `<g transform="translate(${dx} 0)">
    <g class="body-sil"><path d="${OUTLINE}"/><path d="${OUTLINE}" transform="translate(120 0) scale(-1 1)"/><ellipse cx="60" cy="21.5" rx="13" ry="16"/><rect x="56" y="30" width="8" height="140"/></g>
    <g class="body-edge"><path d="${EDGE}"/><path d="${EDGE}" transform="translate(120 0) scale(-1 1)"/></g>
    ${back ? '' : '<g class="face"><path d="M55 22.5 q2.4 -1.4 4.2 0 M60.8 22.5 q2.4 -1.4 4.2 0 M58.5 29.8 q1.5 0.9 3 0"/></g>'}
    ${pathsFor(set, levels, id)}
    <g class="anat-lines"><path d="${lines}"/><path d="${lines}" transform="translate(120 0) scale(-1 1)"/></g>
    <g clip-path="url(#${id}-clip)"><rect x="0" y="0" width="120" height="262" fill="url(#${id}-shade)" class="bm-shade"/></g>
    <text x="60" y="276" text-anchor="middle" class="bm-lbl">${label}</text>
  </g>`;
}

/** SVG-Karte. levels: { feinmuskel: 0..1 } */
export function bodyMap(levels, { cls = '', mode = 'load' } = {}) {
  const id = 'bm' + (++uidN);
  const angles = Array.from({ length: 12 }, (_, i) => i * 15);
  const pats = angles.map((a) => `<pattern id="${id}-f${a}" width="2.6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="rotate(${a})"><path d="M0 1.3 H2.6" class="fib"/></pattern>`).join('');
  return `<svg class="bodymap ${cls} mode-${mode}" viewBox="0 0 250 282" role="img" aria-label="Muskelkarte">
    <defs>${pats}
      <linearGradient id="${id}-shade" x1="0" y1="0" x2="1" y2=".35"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
      <clipPath id="${id}-clip"><path d="${OUTLINE}"/><path d="${OUTLINE}" transform="translate(120 0) scale(-1 1)"/></clipPath>
    </defs>
    <g>
      ${figure(FRONT, LINES_FRONT, levels, 2, 'Vorne', id, false)}
      ${figure(BACK, LINES_BACK, levels, 128, 'Hinten', id, true)}
    </g>
  </svg>`;
}

/** Kompakte Legende mit Farbskala */
export function heatLegend(lo = 'wenig', hi = 'viel') {
  return `<div class="heat-legend"><span>${lo}</span><i></i><span>${hi}</span></div>`;
}

/** Tippen auf Muskel → Name zeigen */
export function bindMap(root, info = () => '') {
  root.querySelectorAll('.bodymap').forEach((svg) => {
    svg.addEventListener('click', (e) => {
      const g = e.target.closest('[data-m]');
      const tip = svg.parentElement.querySelector('.bm-tip');
      if (!g || !tip) return;
      const k = g.dataset.m;
      tip.innerHTML = `<b>${fineName(k)}</b> ${info(k)}`;
      tip.classList.add('show');
      svg.querySelectorAll('.sel').forEach((x) => x.classList.remove('sel'));
      svg.querySelectorAll(`[data-m="${k}"]`).forEach((x) => x.classList.add('sel'));
    });
  });
}
