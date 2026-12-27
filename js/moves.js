// Bewegungsmuster: Animierte Figur + Ausführung
import { getExercise } from './exercises.js';
import { athlete, G } from './athlete.js';
import { exerciseLevels } from './anatomy.js';

const L = { torso: 30, ua: 15, fa: 14, th: 19.5, sh: 19.5 };
export const dir = (a) => { const r = (a * Math.PI) / 180; return [Math.sin(r), -Math.cos(r)]; };
export const add = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k];

export function ik(root, target, a, b, pref) {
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
  hpress: { gear: 'barBench', lie: true, flip: true, a: { hip: [34, 66], torso: 90, ankle: [20, 99], hand: [63, 38], knee: [0, -1], elbow: [0, 1] }, b: { hip: [34, 66], torso: 90, ankle: [20, 99], hand: [62, 60], knee: [0, -1], elbow: [-0.6, 1] } },
  fly: { gear: 'dbBench', lie: true, flip: true, a: { hip: [34, 66], torso: 90, ankle: [20, 99], hand: [63, 38], knee: [0, -1], elbow: [0, -1] }, b: { hip: [34, 66], torso: 90, ankle: [20, 99], hand: [48, 66], knee: [0, -1], elbow: [0, -1] } },
  pushup: { gear: '', a: { hip: [47, 85], torso: 67, ankle: [14, 99], hand: [75, 99], knee: [0, -1], elbow: [-1, 0] }, b: { hip: [47, 93], torso: 80, ankle: [14, 99], hand: [75, 99], knee: [0, -1], elbow: [-1, -1] } },
  vpress: { gear: 'bar', a: { ...STAND, hand: [57, 30], elbow: [1, 1] }, b: { ...STAND, hand: [52, 3], elbow: [1, 0] } },
  vpull: { gear: 'pullbar', a: { hip: [50, 64], torso: 0, ankle: [46, 101], hand: [52, 6], knee: [1, 0], elbow: [-1, 0] }, b: { hip: [50, 48], torso: 6, ankle: [45, 85], hand: [52, 6], knee: [1, 0], elbow: [-1, 0.4] } },
  row: { gear: 'bar', a: { hip: [40, 64], torso: 72, ankle: [52, 99], hand: [68, 84], knee: [1, 0], elbow: [0, 1] }, b: { hip: [40, 64], torso: 72, ankle: [52, 99], hand: [58, 66], knee: [1, 0], elbow: [-1, -0.3] } },
  standrow: { gear: 'cableFront', a: { ...STAND, hand: [78, 34], elbow: [0, 1] }, b: { ...STAND, hand: [58, 32], elbow: [-1, 0] } },
  curl: { gear: 'db', a: { ...STAND, hand: [52, 60] }, b: { ...STAND, hand: [59, 34], elbow: [0, 1] } },
  triext: { gear: 'cableTop', a: { ...STAND, hand: [60, 42], elbow: [-0.5, 1] }, b: { ...STAND, hand: [53, 60], elbow: [-0.5, 1] } },
  raise: { gear: 'db', a: { ...STAND, hand: [52, 59] }, b: { ...STAND, hand: [78, 33], elbow: [0, -0.3] } },
  lunge: { gear: 'db', a: { hip: [50, 61], torso: 0, ankle: [56, 99], ankle2: [44, 99], hand: [50, 60], knee: [1, 0], knee2: [1, 0] }, b: { hip: [46, 79], torso: 0, ankle: [66, 99], ankle2: [25, 99], hand: [46, 78], knee: [1, -0.5], knee2: [0, 1] } },
  legcurl: { gear: 'bench', lie: true, flip: true, a: { hip: [45, 70], torso: -90, ankle: [83, 70], hand: [16, 78], knee: [1, 0], elbow: [0, 1] }, b: { hip: [45, 70], torso: -90, ankle: [62, 48], hand: [16, 78], knee: [1, 0.6], elbow: [0, 1] } },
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
  pullover: { gear: 'dbBench', lie: true, flip: true, a: { hip: [34, 66], torso: 90, ankle: [20, 99], hand: [64, 40], knee: [0, -1], elbow: [1, 0] }, b: { hip: [34, 66], torso: 90, ankle: [20, 99], hand: [90, 64], knee: [0, -1], elbow: [0, -1] } },
  reardelt: { gear: 'db', a: { hip: [40, 64], torso: 70, ankle: [52, 99], hand: [69, 82], knee: [1, 0], elbow: [1, 0] }, b: { hip: [40, 64], torso: 70, ankle: [52, 99], hand: [62, 64], knee: [1, 0], elbow: [-1, 0.6] } },
  uprow: { gear: 'barLight', a: { ...STAND, hand: [53, 62] }, b: { ...STAND, hand: [55, 37], elbow: [-0.2, -1] } },
  ohext: { gear: 'db', a: { ...STAND, hand: [44, 26], elbow: [1, -1] }, b: { ...STAND, hand: [51, 3], elbow: [1, -0.4] } },
  skull: { gear: 'ezBench', lie: true, flip: true, a: { hip: [34, 66], torso: 90, ankle: [20, 99], hand: [65, 38], knee: [0, -1], elbow: [0, -1] }, b: { hip: [34, 66], torso: 90, ankle: [20, 99], hand: [76, 56], knee: [0, -1], elbow: [-1, -1] } },
  kickback: { gear: 'db', a: { hip: [40, 64], torso: 70, ankle: [52, 99], hand: [62, 76], knee: [1, 0], elbow: [-1, -1] }, b: { hip: [40, 64], torso: 70, ankle: [52, 99], hand: [40, 62], knee: [1, 0], elbow: [0, -1] } },
  legpress: { gear: 'sled', a: { hip: [42, 80], torso: -58, ankle: [66, 58], knee: [1, -1], hand: [40, 84], elbow: [0, 1] }, b: { hip: [42, 80], torso: -58, ankle: [80, 50], knee: [1, -1], hand: [40, 84], elbow: [0, 1] } },
  nordic: { gear: 'mat', a: { hip: [44, 80], torso: 0, ankle: [24, 98], knee: [1, 0.2], hand: [50, 76], elbow: [1, 0] }, b: { hip: [58, 88], torso: 58, ankle: [24, 98], knee: [1, 0.2], hand: [82, 94], elbow: [0, 1] } },
  legraise: { gear: 'mat', a: { hip: [52, 95], torso: -90, ankle: [88, 97], hand: [26, 99], knee: [0, -1], elbow: [0, 1] }, b: { hip: [52, 95], torso: -90, ankle: [56, 60], hand: [26, 99], knee: [1, -1], elbow: [0, 1] } },
  rollout: { gear: 'wheel', a: { hip: [42, 80], torso: 52, ankle: [16, 98], knee: [0, 1], hand: [58, 96], elbow: [0, 1] }, b: { hip: [52, 88], torso: 78, ankle: [16, 98], knee: [0, 1], hand: [86, 96], elbow: [0, 1] } },
  hyper: { gear: 'hyper', a: { hip: [42, 69], torso: 90, ankle: [14, 82], knee: [0, 1], hand: [66, 66], elbow: [-1, 0] }, b: { hip: [42, 69], torso: 160, ankle: [14, 82], knee: [0, 1], hand: [56, 90], elbow: [-1, 0] } },
  carry: { gear: 'db', a: { hip: [50, 61], torso: 2, ankle: [62, 97], ankle2: [40, 99], hand: [52, 62], hand2: [50, 62], knee: [1, -0.3], knee2: [0, 1] }, b: { hip: [50, 61], torso: 2, ankle: [40, 99], ankle2: [62, 97], hand: [52, 62], hand2: [50, 62], knee: [0, 1], knee2: [1, -0.3] } },
  ropes: { gear: 'rope', a: { hip: [44, 70], torso: 16, ankle: [52, 99], hand: [74, 52], knee: [1, -0.3], elbow: [0, 1] }, b: { hip: [44, 70], torso: 16, ankle: [52, 99], hand: [72, 72], knee: [1, -0.3], elbow: [0, 1] } },
  sled: { gear: 'sledPush', a: { hip: [42, 64], torso: 50, ankle: [60, 97], ankle2: [24, 99], hand: [80, 52], knee: [1, -0.4], knee2: [0, 1] }, b: { hip: [46, 64], torso: 50, ankle: [24, 99], ankle2: [60, 97], hand: [82, 52], knee: [0, 1], knee2: [1, -0.4] } },
  jump: { gear: 'box', a: { hip: [36, 80], torso: 40, ankle: [52, 99], hand: [34, 76], knee: [1, -0.2], elbow: [0, 1] }, b: { hip: [50, 50], torso: 0, ankle: [51, 88], hand: [62, 24], knee: [1, 0], elbow: [0, -1] } },
  cardio: { gear: '', a: { hip: [50, 60], torso: 10, ankle: [64, 95], ankle2: [36, 90], hand: [62, 46], hand2: [40, 62], knee: [1, -0.4], knee2: [0, 1], elbow: [0, 1] }, b: { hip: [50, 60], torso: 10, ankle: [36, 90], ankle2: [64, 95], hand: [40, 62], hand2: [62, 46], knee: [0, 1], knee2: [1, -0.4], elbow: [0, 1] } },
};

// Weitere Muster → vorhandene Bewegung
const ALIAS = { facepull: 'standrow', rotation: 'standrow', antirot: 'standrow', pushdown: 'triext', wrist: 'curl', hang: 'vpull', kickleg: 'legcurl', abduct: 'legext', adduct: 'legext', twist: 'crunch', sidebend: 'shrug', getup: 'swing', burpee: 'pushup' };
// Bei welchen Mustern ist a→b die Kraftphase (konzentrisch)?
const CON_AB = new Set(['curl', 'raise', 'row', 'standrow', 'triext', 'legcurl', 'legext', 'calf', 'shrug', 'crunch', 'hipthrust', 'hangleg', 'vpull', 'swing', 'olympic', 'vpress', 'uprow', 'reardelt', 'kickback', 'ohext', 'legpress', 'jump', 'legraise', 'hyper']);
const STATIC = new Set(['plank']);

const OF = {
  legpress: 'leg-press', jump: 'box-jump', hyper: 'hyperext reverse-hyper', pullover: 'pullover-db', uprow: 'upright-row', reardelt: 'reverse-fly-db',
  skull: 'skullcrusher', kickback: 'kickback', ohext: 'overhead-db overhead-cable', carry: 'farmers', nordic: 'nordic', legraise: 'leg-raise', rollout: 'ab-wheel',
  squat: 'squat front-squat smith-squat goblet hack-squat pendulum sissy bw-squat pistol wall-sit trap-dl',
  hinge: 'deadlift rdl rdl-db stiff-leg sumo-dl rack-pull good-morning ',
  hpress: 'bench-bb bench-db incline-bb incline-db decline-bb bench-smith incline-smith chest-press incline-chest-press close-grip-bench jm-press landmine-press',
  fly: 'fly-db incline-fly-db pec-deck cable-fly cable-fly-low cable-fly-high reverse-pec-deck',
  pushup: 'pushup pushup-incline pushup-decline pushup-diamond pike-pushup handstand-pushup',
  vpress: 'ohp ohp-db shoulder-press-machine ohp-smith arnold ',
  vpull: 'pullup chinup pullup-assisted latpull latpull-close latpull-under latpull-single straight-arm-pulldown dead-hang',
  row: 'row-bb row-pendlay row-db row-chest-supported row-cable row-machine row-tbar row-seal row-inverted ',
  standrow: 'face-pull pallof woodchop band-pull-apart reverse-cable-fly',
  curl: 'curl-bb curl-ez curl-db hammer incline-curl preacher-ez preacher-machine concentration cable-curl bayesian-curl spider-curl reverse-curl wrist-curl',
  triext: 'pushdown-rope pushdown-bar ',
  raise: 'lateral-db lateral-cable lateral-machine front-raise',
  lunge: 'bulgarian lunge-db walking-lunge step-up',
  legcurl: 'leg-curl-lying leg-curl-seated cable-kickback',
  legext: 'leg-ext abductor adductor',
  calf: 'calf-standing calf-seated calf-legpress calf-bw jump-rope',
  shrug: 'shrug-bb shrug-db ',
  crunch: 'crunch cable-crunch crunch-machine situp russian-twist dead-bug v-up ',
  plank: 'plank side-plank hollow mountain ',
  hipthrust: 'hip-thrust hip-thrust-machine glute-bridge',
  hangleg: 'hanging-leg-raise knee-raise',
  dip: 'dips dips-chest bench-dips dip-machine',
  swing: 'kb-swing turkish wall-ball',
  olympic: 'clean snatch thruster burpee',
  cardio: 'treadmill run walk bike rower elliptical stairs swim',
};
const PATTERN = {};
for (const [k, ids] of Object.entries(OF)) for (const id of ids.trim().split(/\s+/)) PATTERN[id] = k;

export function patternOf(ex) {
  if (PATTERN[ex.id]) return PATTERN[ex.id];
  if (ex.pattern) return P[ex.pattern] ? ex.pattern : ALIAS[ex.pattern] || 'squat';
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
  pullover: ['Oberer Rücken quer oder längs auf der Bank, Hüfte stabil.', 'Gewicht mit fast gestreckten Armen über der Brust halten.', 'In einem Bogen hinter den Kopf senken, bis Brust und Lat gedehnt sind.', 'Mit Brust und Lat zurück über die Brust ziehen.'],
  reardelt: ['Oberkörper fast waagerecht, Rücken gerade, Knie leicht gebeugt.', 'Arme hängen, Ellbogen minimal gebeugt.', 'Gewichte seitlich nach außen und oben führen – die hintere Schulter arbeitet.', 'Kurz halten, langsam zurück. Kein Schwung.'],
  uprow: ['Aufrecht, Griff etwa schulterbreit.', 'Ellbogen führen nach oben und außen.', 'Bis knapp unter Schulterhöhe ziehen – nicht höher.', 'Kontrolliert absenken.'],
  ohext: ['Aufrecht, Bauch fest, Oberarme neben dem Kopf.', 'Gewicht hinter den Kopf senken, Ellbogen zeigen nach oben.', 'Nur die Unterarme bewegen sich – volle Dehnung unten.', 'Kraftvoll strecken und oben anspannen.'],
  skull: ['Rücken auf der Bank, Arme senkrecht über der Brust.', 'Ellbogen fixiert – nur die Unterarme klappen Richtung Stirn.', 'Tief in die Dehnung, Ellbogen zeigen zur Decke.', 'Mit dem Trizeps zurück strecken.'],
  kickback: ['Oberkörper nach vorn, Oberarm parallel zum Boden.', 'Oberarm bleibt fixiert am Körper.', 'Unterarm nach hinten strecken, bis der Arm gerade ist.', 'Oben anspannen, langsam zurück.'],
  legpress: ['Rücken und Gesäß fest im Polster, Füße hüftbreit.', 'Schlitten lösen, Knie Richtung Brust senken.', 'So tief, wie das Becken nicht abrollt.', 'Über die ganze Fußsohle wegdrücken, Knie nicht durchstrecken.'],
  nordic: ['Kniend, Fersen sicher fixiert, Körper gerade von Knie bis Kopf.', 'Langsam nach vorn kippen – die Beinbeuger bremsen.', 'So lange halten, wie es geht, dann mit den Händen abfangen.', 'Mit Schwung der Hände und Beinbeuger zurück.'],
  legraise: ['Rückenlage, unterer Rücken fest am Boden.', 'Beine gestreckt anheben, bis sie senkrecht sind.', 'Becken leicht einrollen.', 'Langsam absenken, ohne den Boden zu berühren.'],
  rollout: ['Kniend, Hände am Rad unter den Schultern.', 'Bauch fest, Becken leicht eingerollt.', 'Langsam nach vorn rollen, so weit der Rücken gerade bleibt.', 'Mit dem Bauch zurückziehen.'],
  hyper: ['Hüfte auf dem Polster, Fersen fixiert.', 'Oberkörper gerade nach unten senken.', 'Mit Gesäß und Rückenstrecker hochkommen bis zur Linie.', 'Nicht ins Hohlkreuz überstrecken.'],
  carry: ['Schwere Gewichte neben dem Körper, Schultern zurück.', 'Bauch fest, aufrechter Gang.', 'Kurze, schnelle Schritte.', 'Strecke oder Zeit durchziehen – nicht absetzen.'],
  ropes: ['Halbe Kniebeuge, Rücken gerade, Bauch fest.', 'Seile kraftvoll aus den Schultern auf und ab schlagen.', 'Gleichmäßig atmen, Tempo halten.', 'Intervalle: 20–30 Sekunden voll, dann Pause.'],
  sled: ['Tief nach vorn lehnen, Arme gestreckt am Schlitten.', 'Kräftige Schritte über den Fußballen.', 'Hüfte tief halten.', 'Strecke voll durchziehen.'],
  jump: ['Hüftbreit stehen, Arme nach hinten.', 'Kurz in die Hocke, Arme schwingen mit.', 'Explosiv abspringen und weich landen.', 'Kurz stabilisieren, dann nächste Wiederholung.'],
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
  const tempo = STATIC.has(p) || p === 'cardio' ? '' : CON_AB.has(p) ? 'Tempo: 1 s kraftvoll, kurz halten, 2 s ablassen.' : 'Tempo: 2 s ablassen, kurz Pause, 1 s explosiv zurück.';
  return { steps: HOW[p] || HOW.squat, tip: TIP[p] || 'Tipp: Volle Bewegung, kontrolliertes Tempo – Qualität vor Gewicht.', tempo };
}

/* ---------- Zeichnen ---------- */
export function solve(pose) {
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

let uidN = 0;
function gearFor(kind, j, uid, pat) {
  const back = [], hand = [], front = [];
  const tdir = [(j.sh[0] - j.hip[0]) / 30, (j.sh[1] - j.hip[1]) / 30];
  switch (kind) {
    case 'barShoulder': { const c = [j.sh[0] + tdir[1] * 5, j.sh[1] - tdir[0] * 5]; back.push(G.rack(), G.plate(c, 11, uid)); front.push(G.sleeve(c)); break; }
    case 'bar': back.push(G.plate(j.hand, 11, uid)); front.push(G.sleeve(j.hand)); break;
    case 'barLight': back.push(G.plate(j.hand, 7.5, uid)); front.push(G.sleeve(j.hand)); break;
    case 'barBench': back.push(G.rack(), G.bench(10, 78, 71), G.plate(j.hand, 11, uid)); front.push(G.sleeve(j.hand)); break;
    case 'dbBench': back.push(G.bench(10, 78, 71)); front.push(G.dumbbell(j.hand, uid)); break;
    case 'ezBench': back.push(G.bench(10, 78, 71), G.plate(j.hand, 6.5, uid)); front.push(G.sleeve(j.hand)); break;
    case 'barBenchBack': back.push(G.bench(2, 26, 66)); front.push(G.plate([j.hip[0], j.hip[1] - 9], 9.5, uid)); break;
    case 'bench': back.push(G.bench(14, 66, 76)); front.push(G.legpad(j.ankle)); break;
    case 'seat': back.push(G.seat()); front.push(G.legpad(j.ankle)); break;
    case 'db': hand.push(G.dumbbell(j.hand2, uid)); front.push(G.dumbbell(j.hand, uid)); break;
    case 'kb': front.push(G.kettlebell(j.hand, uid)); break;
    case 'pullbar': back.push(G.pullbar()); break;
    case 'bars': back.push(G.bars()); break;
    case 'cableTop': back.push(G.tower(92, j.hand)); break;
    case 'cableFront': back.push(G.tower(96, j.hand)); break;
    case 'mat': back.push(G.mat()); break;
    case 'wheel': back.push(G.mat()); front.push(G.wheel(j.hand)); break;
    case 'hyper': back.push(G.hyper()); break;
    case 'sled': back.push(G.bench(22, 48, 83), G.sledPlate(j.ankle)); break;
    case 'sledPush': front.push(`<g class="machine"><rect x="80" y="76" width="18" height="22" rx="2" class="frame-fill"/><path d="M${j.hand[0].toFixed(1)} ${j.hand[1].toFixed(1)}L86 76" class="frame"/></g>`); break;
    case 'rope': front.push(G.rope(j.hand)); break;
    case 'box': back.push('<rect x="64" y="80" width="30" height="21" rx="2" class="box"/>'); break;
    default: break;
  }
  return { gearBack: back.join(''), gearHand: hand.join(''), gearFront: front.join('') };
}

function draw(svg, pose, pat, lv, tension, uid) {
  const j = solve(pose);
  const g = gearFor(pat.gear, j, uid, pat);
  const a = athlete(j, { lv, tension, uid, lie: !!pat.lie, flip: !!pat.flip, ...g });
  const sh = ((j.ankle[0] + j.ankle2[0]) / 2).toFixed(1);
  svg.querySelector('.defs-live').innerHTML = a.defs + G.plateDefs(uid);
  svg.querySelector('.fig').innerHTML = `<ellipse cx="${sh}" cy="101.2" rx="${pat.lie ? 34 : 18}" ry="2.2" class="shadow"/>${a.body}`;
}

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 2.2);

// Übungen ohne Geräte bekommen die passende Figur aus figures.js (erst bei Bedarf geladen). Erster Treffer gilt.
const FIGS = [
  [/sprungkniebeugen/, 'squatJump'], [/koerpergewicht-sumo/, 'sumo'], [/^bw-squat$|^x-kniebeugen-koerpergewicht|^x-hindu-squats/, 'squat'], [/^wall-sit$/, 'wallsit'], [/^x-deep-squat-hold$/, 'deepSquat'],
  [/^x-ausfallschritte-(rueckwaerts|curtsy)-koerpergewicht/, 'lungeBack'], [/^x-(ausfallschritte-seitlich|lateral-lunges)-koerpergewicht/, 'sideLunge'], [/^x-ausfallschritte(-gehend|-mit-sprung)?-koerpergewicht/, 'lunge'],
  [/^x-cossack-squats-koerpergewicht/, 'cossack'], [/^calf-bw$/, 'calf'], [/^x-einbeiniges-kreuzheben-koerpergewicht/, 'hinge1'], [/^x-glute-bridge-einbeinig-koerpergewicht/, 'bridge1'], [/^glute-bridge$|^x-frog-pumps$/, 'bridge'],
  [/^x-eselstritte.*koerpergewicht/, 'donkey'], [/^x-glute-kickbacks.*koerpergewicht/, 'kickback'], [/^x-seitliches-beinheben-stehend-koerpergewicht/, 'legOut'], [/^x-(seitliches-beinheben|abduktoren-liegend).*koerpergewicht/, 'sideLeg'],
  [/^x-liegestuetze-auf-knien/, 'kneePush'], [/^pushup-incline$/, 'inclinePush'], [/^(x-)?pike-push/, 'pike'], [/^bench-dips$/, 'dip'],
  [/^x-seitstuetz-mit-hueftheben/, 'sidePlankDip'], [/^side-plank$|^x-seitstuetz/, 'sidePlank'], [/^mountain$/, 'mountain'], [/^x-mountain-climbers/, 'mountainSlow'], [/^x-bear-/, 'bear'], [/^x-bird-dog$/, 'birddog'], [/^plank$/, 'plank'],
  [/^burpee$|^x-burpees-(mit-liegestuetz|ohne-sprung)$/, 'burpee'], [/^x-schwimmer-pilates/, 'swimmer'], [/^x-crunches-reverse-crunches-koerpergewicht/, 'revCrunch'], [/^x-crunches-fahrrad/, 'bicycle'], [/^situp$/, 'situp'], [/^dead-bug$/, 'deadbug'],
  [/^hollow$|^x-hollow/, 'hollow'], [/(flutter|scissor)-kicks-koerpergewicht/, 'scissor'], [/^russian-twist$/, 'twist'], [/^x-inchworm/, 'inchworm'], [/^x-hampelmaenner/, 'jack'], [/^x-high-knees/, 'highKnees'], [/^x-shadow-boxing$/, 'shadowBox'],
  [/^x-katze-kuh/, 'catcow'], [/^x-kindhaltung/, 'child'], [/^x-herabschauender-hund/, 'downdog'], [/^x-beinbeuger-dehnung/, 'forwardFold'], [/^x-brustdehnung/, 'chestOpen'], [/couch-stretch/, 'couch'], [/^x-hueftbeuger-dehnung/, 'hipFlexor'],
  [/^x-mobility-huefte/, 'hipCircle'], [/^x-mobility-schultern/, 'towelPass'], [/^x-mobility-wirbel/, 'catcow'], [/^x-mobility(-ganzkoerper)?$/, 'greatest'], [/^x-dehnen-spagat/, 'straddle'], [/^x-dehnen-oberkoerper/, 'crossArm'], [/^x-dehnen/, 'forwardFold'], [/^x-schulterkreisen-koerpergewicht/, 'armCircle'],
];
export const figureOf = (id) => FIGS.find(([re]) => re.test(id))?.[1] || '';
function lazyFigure(el, ex, p) {
  let f = null, on = false;
  import('./figures.js').then((m) => { if (!el.isConnected) return; f = m.mountFigure(el, { p, ex, name: ex.name }); if (on) f.play(); }).catch(() => {});
  return { play() { on = true; f?.play(); }, stop() { on = false; f?.stop(); } };
}

/** Rendert den Athleten in el. Gibt {play, stop} zurück. */
export function mountMove(el, ex) {
  const own = figureOf(ex.id);
  if (own) return lazyFigure(el, ex, own);
  const key = patternOf(ex);
  const pat = P[key] || P.squat;
  const uid = 'mv' + (++uidN);
  const lv = exerciseLevels(ex);
  el.innerHTML = `<svg class="move-svg" viewBox="-4 -8 108 114" preserveAspectRatio="xMidYMax meet">
    <defs><linearGradient id="${uid}fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="floor-a"/><stop offset="1" class="floor-b"/></linearGradient><g class="defs-live"></g></defs>
    <rect x="-4" y="101" width="108" height="6" fill="url(#${uid}fl)"/><line x1="-4" y1="101" x2="104" y2="101" class="g-ground"/>
    <g class="fig"></g><text x="0" y="-2" class="hud"></text></svg>`;
  const svg = el.querySelector('svg');
  const hud = svg.querySelector('.hud');
  const con = CON_AB.has(key);
  const rest = con ? pat.a : pat.b;
  draw(svg, key === 'cardio' ? pat.a : pat.a, pat, lv, 0.35, uid);
  let raf = 0, t0 = 0;
  // Tempo: Kraftphase 1 s, Halten 0,45 s, Ablassen 1,7 s, Pause 0,35 s
  const T = { con: 1000, top: 450, ecc: 1700, bot: 350 };
  const period = key === 'cardio' ? 1100 : STATIC.has(key) ? 3000 : T.con + T.top + T.ecc + T.bot;
  const frame = (t) => {
    if (!svg.isConnected) return;
    if (!t0) t0 = t;
    const ms = (t - t0) % period;
    let k, tension, label;
    if (key === 'cardio') { const ph = ms / period; k = ph < 0.5 ? ease(ph * 2) : 1 - ease((ph - 0.5) * 2); tension = 0.7; label = 'Gleichmäßig'; }
    else if (STATIC.has(key)) { k = 0.5 + 0.5 * Math.sin((ms / period) * Math.PI * 2); tension = 0.85; label = 'Halten'; }
    else {
      // c = Grad der Kontraktion (0 = gedehnt, 1 = kontrahiert)
      let c;
      if (ms < T.con) { c = easeOut(ms / T.con); tension = 1; label = 'Kraft ↑'; }
      else if (ms < T.con + T.top) { c = 1; tension = 0.9; label = 'Halten'; }
      else if (ms < T.con + T.top + T.ecc) { c = 1 - ease((ms - T.con - T.top) / T.ecc); tension = 0.65; label = 'Langsam ↓'; }
      else { c = 0; tension = 0.45; label = 'Pause'; }
      // konzentrisch a→b: k=c; sonst ist b die gedehnte Position
      k = con ? c : 1 - c;
    }
    hud.textContent = label;
    draw(svg, mix(pat.a, pat.b, k), pat, lv, tension, uid);
    raf = requestAnimationFrame(frame);
  };
  return {
    play() { cancelAnimationFrame(raf); t0 = 0; raf = requestAnimationFrame(frame); },
    stop() { cancelAnimationFrame(raf); hud.textContent = ''; draw(svg, rest, pat, lv, 0.35, uid); },
  };
}

export { getExercise };
