// Bewegungsmuster: Animierte Figur + Ausführung
import { getExercise } from './exercises.js';

const L = { torso: 30, ua: 15, fa: 14, th: 19.5, sh: 19.5 };
const dir = (a) => { const r = (a * Math.PI) / 180; return [Math.sin(r), -Math.cos(r)]; };
const add = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k];

function ik(root, target, a, b, pref) {
  let dx = target[0] - root[0], dy = target[1] - root[1];
  let d = Math.hypot(dx, dy) || 0.001;
  const dc = Math.min(Math.max(d, Math.abs(a - b) + 0.5), a + b - 0.05);
  const ux = dx / d, uy = dy / d;
  const cos = (a * a + dc * dc - b * b) / (2 * a * dc);
  const ang = Math.acos(Math.max(-1, Math.min(1, cos)));
  const cand = [1, -1].map((s) => {
    const c = Math.cos(ang * s), sn = Math.sin(ang * s);
    return [root[0] + (ux * c - uy * sn) * a, root[1] + (ux * sn + uy * c) * a];
  });
  const score = (j) => (j[0] - root[0]) * pref[0] + (j[1] - root[1]) * pref[1];
  const joint = score(cand[0]) >= score(cand[1]) ? cand[0] : cand[1];
  const end = add(root, [ux, uy], dc);
  return [joint, end];
}

/* Posen: hip, torso (Grad, 0 = aufrecht, 90 = nach vorn), ankle, ankle2, hand, knee/elbow-Präferenz */
const STAND = { hip: [50, 61], torso: 0, ankle: [51, 99], hand: [51, 60], knee: [1, 0], elbow: [0, 1] };
const P = {
  squat: { gear: 'barShoulder', a: { ...STAND, hand: [44, 32], elbow: [-1, 1] }, b: { hip: [35, 81], torso: 42, ankle: [52, 99], hand: [50, 60], knee: [1, -0.2], elbow: [-1, 1] } },
  hinge: { gear: 'bar', a: { ...STAND, hand: [53, 60] }, b: { hip: [38, 70], torso: 68, ankle: [52, 99], hand: [65, 90], knee: [1, 0], elbow: [0, 1] } },
  hpress: { gear: 'barBench', lie: true, a: { hip: [34, 66], torso: 90, ankle: [20, 99], hand: [63, 38], knee: [0, -1], elbow: [0, 1] }, b: { hip: [34, 66], torso: 90, ankle: [20, 99], hand: [62, 60], knee: [0, -1], elbow: [-0.6, 1] } },
  fly: { gear: 'dbBench', lie: true, a: { hip: [34, 66], torso: 90, ankle: [20, 99], hand: [63, 38], knee: [0, -1], elbow: [0, -1] }, b: { hip: [34, 66], torso: 90, ankle: [20, 99], hand: [48, 66], knee: [0, -1], elbow: [0, -1] } },
  pushup: { gear: '', a: { hip: [47, 85], torso: 67, ankle: [14, 99], hand: [75, 99], knee: [0, -1], elbow: [-1, 0] }, b: { hip: [47, 93], torso: 80, ankle: [14, 99], hand: [75, 99], knee: [0, -1], elbow: [-1, -1] } },
  vpress: { gear: 'bar', a: { ...STAND, hand: [57, 30], elbow: [1, 1] }, b: { ...STAND, hand: [52, 3], elbow: [1, 0] } },
  vpull: { gear: 'pullbar', a: { hip: [50, 64], torso: 0, ankle: [46, 101], hand: [52, 6], knee: [1, 0], elbow: [-1, 0] }, b: { hip: [50, 48], torso: 6, ankle: [45, 85], hand: [52, 6], knee: [1, 0], elbow: [-1, 0.4] } },
  row: { gear: 'bar', a: { hip: [40, 64], torso: 72, ankle: [52, 99], hand: [68, 84], knee: [1, 0], elbow: [0, 1] }, b: { hip: [40, 64], torso: 72, ankle: [52, 99], hand: [58, 66], knee: [1, 0], elbow: [-1, -0.3] } },
  standrow: { gear: 'cableFront', a: { ...STAND, hand: [78, 34], elbow: [0, 1] }, b: { ...STAND, hand: [58, 32], elbow: [-1, 0] } },
  curl: { gear: 'db', a: { ...STAND, hand: [52, 60] }, b: { ...STAND, hand: [59, 34], elbow: [0, 1] } },
  triext: { gear: 'cableTop', a: { ...STAND, hand: [60, 42], elbow: [-0.5, 1] }, b: { ...STAND, hand: [53, 60], elbow: [-0.5, 1] } },
  raise: { gear: 'db', a: { ...STAND, hand: [52, 59] }, b: { ...STAND, hand: [78, 33], elbow: [0, -0.3] } },
  lunge: { gear: 'db', a: { hip: [50, 61], torso: 0, ankle: [56, 99], ankle2: [44, 99], hand: [50, 60], knee: [1, 0], knee2: [1, 0] }, b: { hip: [46, 79], torso: 0, ankle: [66, 99], ankle2: [25, 99], hand: [46, 78], knee: [1, -0.5], knee2: [0, 1] } },
  legcurl: { gear: 'bench', lie: true, a: { hip: [45, 70], torso: -90, ankle: [83, 70], hand: [16, 78], knee: [1, 0], elbow: [0, 1] }, b: { hip: [45, 70], torso: -90, ankle: [62, 48], hand: [16, 78], knee: [1, 0.6], elbow: [0, 1] } },
  legext: { gear: 'seat', a: { hip: [40, 70], torso: -8, ankle: [60, 90], hand: [44, 72], knee: [1, -1], elbow: [0, 1] }, b: { hip: [40, 70], torso: -8, ankle: [78, 67], hand: [44, 72], knee: [1, -1], elbow: [0, 1] } },
  calf: { gear: 'db', a: { ...STAND }, b: { ...STAND, hip: [50, 56], ankle: [51, 94], hand: [51, 55] } },
  shrug: { gear: 'db', a: { ...STAND }, b: { ...STAND, hip: [50, 59], hand: [51, 56] } },
  crunch: { gear: 'mat', a: { hip: [48, 95], torso: -86, ankle: [72, 99], hand: [16, 88], knee: [0, -1], elbow: [0, -1] }, b: { hip: [48, 95], torso: -48, ankle: [72, 99], hand: [30, 70], knee: [0, -1], elbow: [0, -1] } },
  plank: { gear: 'mat', a: { hip: [45, 87], torso: 73, ankle: [12, 99], hand: [86, 99], knee: [0, -1], elbow: [0, 1] }, b: { hip: [45, 85], torso: 71, ankle: [12, 99], hand: [86, 99], knee: [0, -1], elbow: [0, 1] } },
  hipthrust: { gear: 'barBenchBack', a: { hip: [42, 95], torso: -37, ankle: [66, 99], hand: [44, 92], knee: [0, -1], elbow: [0, 1] }, b: { hip: [54, 72], torso: -90, ankle: [66, 99], hand: [54, 70], knee: [0, -1], elbow: [0, 1] } },
  hangleg: { gear: 'pullbar', a: { hip: [50, 64], torso: 0, ankle: [47, 101], hand: [52, 6], knee: [1, 0], elbow: [-1, 0] }, b: { hip: [50, 64], torso: -4, ankle: [86, 58], hand: [52, 6], knee: [1, 0], elbow: [-1, 0] } },
  dip: { gear: 'bars', a: { hip: [50, 62], torso: 4, ankle: [42, 96], hand: [53, 60], knee: [-1, 0], elbow: [-1, 0] }, b: { hip: [50, 76], torso: 14, ankle: [40, 108], hand: [53, 60], knee: [-1, 0], elbow: [-1, -0.2] } },
  swing: { gear: 'kb', a: { hip: [38, 68], torso: 62, ankle: [52, 99], hand: [56, 88], knee: [1, 0], elbow: [0, 1] }, b: { ...STAND, hand: [80, 36], elbow: [0, -1] } },
  olympic: { gear: 'bar', a: { hip: [38, 74], torso: 58, ankle: [52, 99], hand: [62, 90], knee: [1, 0], elbow: [0, 1] }, b: { ...STAND, hand: [52, 3], elbow: [1, 0] } },
  cardio: { gear: '', a: { hip: [50, 60], torso: 10, ankle: [64, 95], ankle2: [36, 90], hand: [62, 46], hand2: [40, 62], knee: [1, -0.4], knee2: [0, 1], elbow: [0, 1] }, b: { hip: [50, 60], torso: 10, ankle: [36, 90], ankle2: [64, 95], hand: [40, 62], hand2: [62, 46], knee: [0, 1], knee2: [1, -0.4], elbow: [0, 1] } },
};

const OF = {
  squat: 'squat front-squat smith-squat goblet hack-squat pendulum leg-press sissy bw-squat pistol wall-sit box-jump trap-dl',
  hinge: 'deadlift rdl rdl-db stiff-leg sumo-dl rack-pull good-morning hyperext reverse-hyper',
  hpress: 'bench-bb bench-db incline-bb incline-db decline-bb bench-smith incline-smith chest-press incline-chest-press close-grip-bench jm-press landmine-press',
  fly: 'fly-db incline-fly-db pec-deck cable-fly cable-fly-low cable-fly-high pullover-db reverse-pec-deck',
  pushup: 'pushup pushup-incline pushup-decline pushup-diamond pike-pushup handstand-pushup',
  vpress: 'ohp ohp-db shoulder-press-machine ohp-smith arnold overhead-db overhead-cable',
  vpull: 'pullup chinup pullup-assisted latpull latpull-close latpull-under latpull-single straight-arm-pulldown dead-hang',
  row: 'row-bb row-pendlay row-db row-chest-supported row-cable row-machine row-tbar row-seal row-inverted reverse-fly-db upright-row',
  standrow: 'face-pull pallof woodchop band-pull-apart reverse-cable-fly',
  curl: 'curl-bb curl-ez curl-db hammer incline-curl preacher-ez preacher-machine concentration cable-curl bayesian-curl spider-curl reverse-curl wrist-curl',
  triext: 'pushdown-rope pushdown-bar skullcrusher kickback',
  raise: 'lateral-db lateral-cable lateral-machine front-raise',
  lunge: 'bulgarian lunge-db walking-lunge step-up',
  legcurl: 'leg-curl-lying leg-curl-seated nordic cable-kickback',
  legext: 'leg-ext abductor adductor',
  calf: 'calf-standing calf-seated calf-legpress calf-bw jump-rope',
  shrug: 'shrug-bb shrug-db farmers',
  crunch: 'crunch cable-crunch crunch-machine situp russian-twist dead-bug v-up leg-raise',
  plank: 'plank side-plank hollow mountain ab-wheel',
  hipthrust: 'hip-thrust hip-thrust-machine glute-bridge',
  hangleg: 'hanging-leg-raise knee-raise',
  dip: 'dips dips-chest bench-dips dip-machine',
  swing: 'kb-swing turkish wall-ball',
  olympic: 'clean snatch thruster burpee',
  cardio: 'treadmill run walk bike rower elliptical stairs swim',
};
const PATTERN = {};
for (const [k, ids] of Object.entries(OF)) for (const id of ids.split(' ')) PATTERN[id] = k;

export function patternOf(ex) {
  if (PATTERN[ex.id]) return PATTERN[ex.id];
  const m = ex.muscle;
  return { brust: 'hpress', ruecken: 'row', schultern: 'vpress', bizeps: 'curl', trizeps: 'triext', quadrizeps: 'squat', beinbeuger: 'hinge', gesaess: 'hipthrust', waden: 'calf', bauch: 'crunch', cardio: 'cardio', unterarme: 'curl', trapez: 'shrug', unterer_ruecken: 'hinge', adduktoren: 'legext' }[m] || 'squat';
}

/* ---------- Ausführung ---------- */
const HOW = {
  squat: ['Füße schulterbreit, Zehen leicht nach außen. Brust raus, Bauch fest.', 'Hüfte nach hinten und unten schieben, Knie folgen den Zehen.', 'So tief, wie du den Rücken neutral halten kannst – idealerweise Oberschenkel parallel.', 'Über die ganze Fußsohle kraftvoll hochdrücken, ausatmen.'],
  hinge: ['Stange nah am Körper, Füße hüftbreit. Schultern über der Stange.', 'Rücken gerade, Lat anspannen, Bauch fest – wie ein Brett.', 'Bewegung kommt aus der Hüfte: Hüfte nach hinten, dann kraftvoll nach vorn strecken.', 'Oben Gesäß anspannen, nicht ins Hohlkreuz lehnen. Kontrolliert ablassen.'],
  hpress: ['Schulterblätter zusammen und nach unten ziehen, leichter Bogen im Rücken.', 'Füße fest am Boden, Griff etwas breiter als schulterbreit.', 'Gewicht kontrolliert zur unteren Brust senken, Ellbogen ca. 45° zum Körper.', 'Explosiv nach oben drücken, ohne die Schultern vom Polster zu lösen.'],
  fly: ['Arme leicht gebeugt – dieser Winkel bleibt die ganze Zeit gleich.', 'In einem weiten Bogen öffnen, bis du die Dehnung in der Brust spürst.', 'Mit der Brust (nicht den Armen) die Hände wieder zusammenführen.', 'Oben kurz anspannen, langsam zurück.'],
  pushup: ['Hände etwas breiter als schulterbreit, Körper bildet eine Linie.', 'Bauch und Gesäß fest – keine durchhängende Hüfte.', 'Brust kontrolliert Richtung Boden, Ellbogen ca. 45° nach hinten.', 'Kraftvoll hochdrücken, bis die Arme gestreckt sind.'],
  vpress: ['Bauch und Gesäß fest, Rippen unten – kein Hohlkreuz.', 'Gewicht startet auf Schulterhöhe, Unterarme senkrecht.', 'Gerade nach oben drücken, Kopf am Ende leicht „durch das Fenster“.', 'Kontrolliert zurück auf Schulterhöhe.'],
  vpull: ['Griff etwas breiter als schulterbreit, Schultern aktiv nach unten ziehen.', 'Brust raus, Ellbogen Richtung Hüfte ziehen.', 'Ziehen, bis das Kinn über der Stange ist bzw. die Stange die obere Brust erreicht.', 'Langsam ablassen, bis die Arme fast gestreckt sind.'],
  row: ['Oberkörper nach vorn geneigt, Rücken gerade, Knie leicht gebeugt.', 'Schulterblätter zuerst zusammenziehen.', 'Ellbogen nah am Körper Richtung Hüfte ziehen.', 'Kurz halten, dann kontrolliert strecken.'],
  standrow: ['Aufrecht stehen, Bauch fest, Knie leicht gebeugt.', 'Zug Richtung Gesicht/Brust, Ellbogen hoch und nach außen.', 'Schulterblätter am Ende zusammenziehen, kurz halten.', 'Langsam nachgeben, ohne die Spannung zu verlieren.'],
  curl: ['Aufrecht stehen, Ellbogen fest an der Seite.', 'Gewicht ohne Schwung nach oben beugen.', 'Oben den Bizeps bewusst anspannen.', 'Langsam (2–3 Sekunden) ablassen bis fast gestreckt.'],
  triext: ['Ellbogen bleiben fixiert am Körper bzw. zeigen nach oben.', 'Nur der Unterarm bewegt sich.', 'Arm komplett strecken und den Trizeps anspannen.', 'Kontrolliert zurück, Spannung halten.'],
  raise: ['Leicht nach vorn geneigt, Arme minimal gebeugt.', 'Gewicht seitlich bis auf Schulterhöhe führen – Ellbogen führen.', 'Kein Schwung, Schultern bleiben unten.', 'Langsam absenken.'],
  lunge: ['Großer Schritt, Oberkörper aufrecht.', 'Hinteres Knie Richtung Boden senken, vorderes Knie über dem Fuß.', 'Über die Ferse des vorderen Beins hochdrücken.', 'Seiten wechseln oder alle Wiederholungen pro Seite.'],
  legcurl: ['Polster knapp über der Ferse, Hüfte bleibt am Polster.', 'Fersen kraftvoll Richtung Gesäß ziehen.', 'Oben kurz anspannen.', 'Langsam zurück – nicht fallen lassen.'],
  legext: ['Rücken an der Lehne, Knie auf Höhe der Drehachse.', 'Beine kraftvoll strecken.', 'Oben den Oberschenkel 1 Sekunde anspannen.', 'Kontrolliert zurück.'],
  calf: ['Fußballen auf der Kante, Fersen frei.', 'So hoch wie möglich auf die Zehenspitzen drücken.', 'Oben 1 Sekunde halten.', 'Tief absenken für volle Dehnung.'],
  shrug: ['Aufrecht, Arme gestreckt neben dem Körper.', 'Schultern gerade nach oben zu den Ohren ziehen – nicht kreisen.', 'Oben kurz halten.', 'Langsam absenken.'],
  crunch: ['Rücken am Boden, Knie gebeugt, Hände an den Schläfen.', 'Bauch anspannen und den Oberkörper einrollen.', 'Nicht am Kopf ziehen, Blick schräg nach oben.', 'Langsam abrollen, Spannung halten.'],
  plank: ['Ellbogen unter den Schultern, Körper bildet eine gerade Linie.', 'Bauch, Gesäß und Oberschenkel fest anspannen.', 'Ruhig weiteratmen.', 'Halten, bis die Form nachlässt – nicht durchhängen.'],
  hipthrust: ['Oberer Rücken auf der Bank, Füße hüftbreit.', 'Kinn leicht zur Brust, Rippen unten.', 'Hüfte kraftvoll strecken, bis der Körper eine Linie bildet.', 'Oben Gesäß maximal anspannen, kontrolliert ablassen.'],
  hangleg: ['An der Stange hängen, Schultern aktiv.', 'Ohne Schwung die Beine nach vorn oben heben.', 'Becken am Ende leicht einrollen.', 'Langsam absenken.'],
  dip: ['Arme gestreckt, Schultern weg von den Ohren.', 'Ellbogen nach hinten beugen und absenken, bis die Oberarme ca. parallel sind.', 'Für Brust leicht nach vorn lehnen, für Trizeps aufrecht bleiben.', 'Kraftvoll hochdrücken.'],
  swing: ['Füße etwas breiter als schulterbreit, Rücken gerade.', 'Gewicht zwischen den Beinen nach hinten schwingen.', 'Hüfte explosiv nach vorn strecken – die Arme lenken nur.', 'Oben Gesäß und Bauch anspannen.'],
  olympic: ['Start wie beim Kreuzheben, Rücken gerade.', 'Explosiv aus Beinen und Hüfte strecken.', 'Gewicht nah am Körper nach oben führen.', 'Sicher annehmen, dann kontrolliert zurück.'],
  cardio: ['Locker beginnen, 3–5 Minuten Aufwärmen.', 'Aufrechte Haltung, gleichmäßig atmen.', 'Tempo so wählen, dass du noch kurze Sätze sprechen kannst – oder Intervalle einbauen.', 'Am Ende langsam auslaufen.'],
};
const TIP = {
  squat: 'Fehler: Knie fallen nach innen oder die Fersen heben ab.',
  hinge: 'Fehler: Runder Rücken. Lieber weniger Gewicht, saubere Form.',
  hpress: 'Fehler: Ellbogen 90° nach außen – belastet die Schultern.',
  vpull: 'Tipp: Stell dir vor, du ziehst die Ellbogen in die Hosentaschen.',
  curl: 'Fehler: Mit dem Oberkörper schwingen – Gewicht reduzieren.',
  raise: 'Tipp: Leichteres Gewicht, dafür kontrolliert und mehr Wiederholungen.',
  plank: 'Tipp: Lieber 3× sauber 30 Sekunden als 1× schlampig 2 Minuten.',
  cardio: 'Tipp: 2–3 lockere Einheiten pro Woche verbessern die Erholung im Krafttraining.',
};

export function howTo(ex) {
  const p = patternOf(ex);
  return { steps: HOW[p] || HOW.squat, tip: TIP[p] || 'Tipp: Volle Bewegung, kontrolliertes Tempo – Qualität vor Gewicht.' };
}

/* ---------- Zeichnen ---------- */
function solve(pose) {
  const hip = pose.hip;
  const sh = add(hip, dir(pose.torso), L.torso);
  const head = add(sh, dir(pose.torso), 9);
  const [knee, ankle] = ik(hip, pose.ankle, L.th, L.sh, pose.knee || [1, 0]);
  const [knee2, ankle2] = ik(hip, pose.ankle2 || pose.ankle, L.th, L.sh, pose.knee2 || pose.knee || [1, 0]);
  const [elbow, hand] = ik(sh, pose.hand, L.ua, L.fa, pose.elbow || [0, 1]);
  const [elbow2, hand2] = ik(sh, pose.hand2 || pose.hand, L.ua, L.fa, pose.elbow || [0, 1]);
  return { hip, sh, head, knee, ankle, knee2, ankle2, elbow, hand, elbow2, hand2 };
}

const lerp = (a, b, t) => a + (b - a) * t;
function mix(a, b, t) {
  const o = {};
  for (const k of Object.keys(a)) {
    const va = a[k], vb = b[k] ?? va;
    o[k] = Array.isArray(va) ? [lerp(va[0], vb[0], t), lerp(va[1], vb[1], t)] : typeof va === 'number' ? lerp(va, vb, t) : va;
  }
  for (const k of Object.keys(b)) if (!(k in o)) o[k] = b[k];
  if (t > 0.5) { o.knee = b.knee || o.knee; o.elbow = b.elbow || o.elbow; o.knee2 = b.knee2 || o.knee2; }
  return o;
}

const ln = (p, q, cls = '') => `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" ${cls ? `class="${cls}"` : ''}/>`;

function gear(kind, j) {
  const plate = (p, r = 7) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r}" class="g-plate"/>`;
  switch (kind) {
    case 'bar': case 'barShoulder': return plate(j.hand);
    case 'barBench': return `<rect x="14" y="69" width="60" height="5" rx="2" class="g-bench"/><path d="M22 74v25M66 74v25" class="g-line"/>${plate(j.hand)}`;
    case 'dbBench': return `<rect x="14" y="69" width="60" height="5" rx="2" class="g-bench"/><path d="M22 74v25M66 74v25" class="g-line"/><rect x="${(j.hand[0] - 5).toFixed(1)}" y="${(j.hand[1] - 3).toFixed(1)}" width="10" height="6" rx="2" class="g-plate"/>`;
    case 'barBenchBack': return `<rect x="6" y="66" width="22" height="6" rx="2" class="g-bench"/><path d="M12 72v27M24 72v27" class="g-line"/>${plate([j.hip[0], j.hip[1] - 6], 6)}`;
    case 'bench': return `<rect x="10" y="74" width="80" height="5" rx="2" class="g-bench"/><path d="M20 79v20M80 79v20" class="g-line"/>`;
    case 'seat': return `<rect x="26" y="72" width="34" height="5" rx="2" class="g-bench"/><rect x="24" y="40" width="5" height="34" rx="2" class="g-bench"/><path d="M40 77v22" class="g-line"/>`;
    case 'db': case 'kb': return `<rect x="${(j.hand[0] - 5).toFixed(1)}" y="${(j.hand[1] - 3).toFixed(1)}" width="10" height="6" rx="2" class="g-plate"/>`;
    case 'pullbar': return `<path d="M30 6h44M34 6V0M70 6V0" class="g-line thick"/>`;
    case 'bars': return `<path d="M44 61h26M60 61v38" class="g-line thick"/>`;
    case 'cableTop': return `<path d="M64 0L${j.hand[0].toFixed(1)} ${j.hand[1].toFixed(1)}" class="g-cable"/><circle cx="64" cy="2" r="3" class="g-plate"/>`;
    case 'cableFront': return `<path d="M98 34L${j.hand[0].toFixed(1)} ${j.hand[1].toFixed(1)}" class="g-cable"/><rect x="96" y="8" width="4" height="91" class="g-bench"/>`;
    case 'mat': return `<rect x="6" y="99" width="88" height="2.5" rx="1" class="g-bench"/>`;
    default: return '';
  }
}

function draw(svg, pose, pat) {
  const j = solve(pose);
  const far = `<g class="fig-far">${ln(j.hip, j.knee2)}${ln(j.knee2, j.ankle2)}${ln(j.sh, j.elbow2)}${ln(j.elbow2, j.hand2)}</g>`;
  const foot = (a, k) => { const f = pat.lie && pose.torso === -90 ? [a[0], a[1] - 5] : [a[0] + 6, a[1]]; return ln(a, f); };
  svg.querySelector('.fig').innerHTML = `${gear(pat.gear, j)}${far}
    <g class="fig-near">${ln(j.hip, j.sh, 'torso')}${ln(j.hip, j.knee)}${ln(j.knee, j.ankle)}${foot(j.ankle, j.knee)}${ln(j.sh, j.elbow)}${ln(j.elbow, j.hand)}</g>
    <circle cx="${j.head[0].toFixed(1)}" cy="${j.head[1].toFixed(1)}" r="6.5" class="fig-head"/>
    ${pat.gear === 'barShoulder' ? `<circle cx="${(j.sh[0] - 1).toFixed(1)}" cy="${(j.sh[1] - 1).toFixed(1)}" r="7" class="g-plate"/>` : ''}`;
}

const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/** Rendert die Figur in el. Gibt {play, stop} zurück. */
export function mountMove(el, ex) {
  const key = patternOf(ex);
  const pat = P[key] || P.squat;
  el.innerHTML = `<svg class="move-svg" viewBox="-4 -6 108 112"><line x1="-4" y1="101" x2="104" y2="101" class="g-ground"/><g class="fig"></g></svg>`;
  const svg = el.querySelector('svg');
  draw(svg, pat.b, pat);
  let raf = 0, t0 = 0;
  const period = key === 'cardio' ? 900 : key === 'plank' ? 2600 : 2400;
  const frame = (t) => {
    if (!svg.isConnected) return;
    if (!t0) t0 = t;
    const ph = ((t - t0) % period) / period;
    let k;
    if (key === 'cardio') k = ph < 0.5 ? ease(ph * 2) : 1 - ease((ph - 0.5) * 2);
    else k = ph < 0.42 ? ease(ph / 0.42) : ph < 0.5 ? 1 : ph < 0.92 ? 1 - ease((ph - 0.5) / 0.42) : 0;
    draw(svg, mix(pat.a, pat.b, k), pat);
    raf = requestAnimationFrame(frame);
  };
  return {
    play() { cancelAnimationFrame(raf); t0 = 0; raf = requestAnimationFrame(frame); },
    stop() { cancelAnimationFrame(raf); draw(svg, pat.b, pat); },
  };
}

export { getExercise };
