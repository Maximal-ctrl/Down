// Übungssuche: Synonyme (DE/EN), Umgangssprache und Tippfehler-Toleranz
import { MUSCLES } from './exercises.js';
import { normalize } from './util.js';

/* Wortteil im (normalisierten) Namen → zusätzliche Suchbegriffe */
const SYN = [
  ['bankdruck', 'bench press bankdruck brustdrucken flachbank'],
  ['schragbank', 'incline schragbankdrucken'],
  ['negativbank', 'decline'],
  ['floor press', 'bodendrucken'],
  ['fliegende', 'fly flys flies flyes'],
  ['butterfly', 'pec deck fly flys maschine fliegende'],
  ['kabelzug fliegende', 'cable crossover cable fly kabelziehen'],
  ['liegestutz', 'push up pushup pushups liegestutzen'],
  ['dips', 'dip barren'],
  ['uberzug', 'pullover pull over'],
  ['schulterdruck', 'shoulder press overhead press military press ohp schulterpresse nackendrucken'],
  ['arnold', 'arnold press'],
  ['seitheben', 'lateral raise lateral raises side raise seitenheben seitliches heben seitlichheben schulterheben seitlich'],
  ['frontheben', 'front raise frontdrucken vorheben'],
  ['vorgebeugtes seitheben', 'rear delt reverse fly hintere schulter'],
  ['reverse butterfly', 'rear delt reverse fly reverse pec deck hintere schulter'],
  ['face pull', 'facepull facepulls gesichtszug'],
  ['aufrechtes rudern', 'upright row'],
  ['klimmzug', 'pull up pullup pullups chin up klimmzuge'],
  ['untergriff', 'chin up chinup'],
  ['latziehen', 'lat pulldown pulldown latzug latzuge'],
  ['rudern', 'row rows rowing'],
  ['australische', 'inverted row'],
  ['brustgestutzt', 'chest supported row'],
  ['lat uberzug', 'straight arm pulldown'],
  ['diamond', 'diamant'],
  ['kreuzheben', 'deadlift deadlifts kreuz heben'],
  ['rumanisch', 'rdl romanian deadlift'],
  ['gestreckten beinen', 'stiff leg sldl'],
  ['good morning', 'guten morgen'],
  ['hyperextension', 'back extension ruckenstrecker ruckenstrecken'],
  ['shrugs', 'schulterheben shrug schulterzucken nacken'],
  ['farmer', 'bauernlauf farmers walk koffertragen'],
  ['bizepscurl', 'biceps curl curls bicep armbeugen armcurls'],
  ['hammercurl', 'hammer hammercurl'],
  ['konzentrationscurl', 'concentration curl'],
  ['scottcurl', 'preacher curl larry scott'],
  ['trizepsdruck', 'pushdown triceps pushdown pressdown trizeps kabel'],
  ['stirndruck', 'skull crusher skullcrusher french press lying triceps'],
  ['uberkopf trizeps', 'overhead extension french press overhead triceps'],
  ['kickback', 'kick back kickbacks'],
  ['kniebeug', 'squat squats kniebeuge kniebeugen hocke'],
  ['frontkniebeug', 'front squat'],
  ['goblet', 'goblet squat'],
  ['hackenschmidt', 'hack squat'],
  ['beinpresse', 'leg press beinpress'],
  ['ausfallschritt', 'lunge lunges ausfallschritte'],
  ['bulgarian', 'bulgarische kniebeuge split squat'],
  ['step up', 'aufsteigen stepups'],
  ['beinstrecker', 'leg extension beinstrecken'],
  ['beinbeuger', 'leg curl hamstring curl beincurl'],
  ['hip thrust', 'huftheben hufte hip thrusts hipthrust'],
  ['beinheben hangend', 'hanging leg raise raises hanging knee'],
  ['wandsitzen', 'wall sit wallsit'],
  ['schlittenschieben', 'sled push prowler'],
  ['schlittenziehen', 'sled pull sled drag'],
  ['abduktoren', 'hip abduction abductor abduktion'],
  ['adduktoren', 'hip adduction adductor adduktion'],
  ['einbeiniges kreuzheben', 'single leg rdl single leg deadlift'],
  ['treppensteiger', 'stair climber stairmaster stepmill'],
  ['air bike', 'assault bike airbike echo bike fan bike'],
  ['wadenheben sitzend', 'seated calf raise'],
  ['wadenheben stehend', 'standing calf raise'],
  ['ausfallschritte gehend', 'walking lunge lunges'],
  ['ausfallschritte, gehend', 'walking lunge lunges'],
  ['fahrrad-crunches', 'bicycle crunch crunches'],
  ['tibialis', 'tibialis raise tib raise schienbein'],
  ['eselstritte', 'donkey kicks donkey kick'],
  ['lat prayer', 'lat prayer'],
  ['sandsack-ausfallschritte', 'sandbag lunges lunge hyrox'],
  ['weitsprung (broad jump)', 'burpee broad jump broad jumps hyrox'],
  ['knie zu ellbogen', 'knees to elbows knees to elbow k2e'],
  ['glute bridge', 'beckenheben bridge'],
  ['abduktor', 'abduction abduktoren auswarts'],
  ['adduktor', 'adduction adduktoren einwarts'],
  ['wadenheben', 'calf raise calf raises wade waden'],
  ['crunch', 'crunches bauchpresse'],
  ['sit up', 'situp situps aufrichten'],
  ['beinheben', 'leg raise leg raises'],
  ['unterarmstutz', 'plank planke brett'],
  ['seitstutz', 'side plank'],
  ['russian twist', 'russischer twist'],
  ['holzhacker', 'woodchopper wood chop'],
  ['umsetzen', 'clean'],
  ['reissen', 'snatch'],
  ['stossen', 'jerk'],
  ['kettlebell swing', 'kb swing schwingen'],
  ['laufband', 'treadmill'],
  ['laufen', 'running joggen run rennen'],
  ['radfahren', 'cycling bike fahrrad radeln'],
  ['rudergerat', 'rowing machine ruderergometer concept'],
  ['crosstrainer', 'elliptical ellipsentrainer'],
  ['schwimmen', 'swimming swim'],
  ['seilspringen', 'jump rope springseil'],
  ['hampelmann', 'jumping jacks'],
  ['weitsprung', 'broad jump'],
  ['herabschauender hund', 'downward dog yoga'],
  ['kindhaltung', 'child pose yoga'],
  ['taube', 'pigeon yoga hufte'],
  ['krieger', 'warrior yoga'],
  ['sonnengruss', 'sun salutation yoga'],
  ['schwimmer pilates', 'swimmer'],
  ['katze kuh', 'cat cow yoga mobility'],
  ['dehnung', 'stretch stretching dehnen'],
  ['muscle up', 'muscleup'],
  ['planche', 'calisthenics'],
  ['front lever', 'calisthenics frontlever'],
  ['rumpfrotation', 'torso rotation'],
  ['ruckenstrecker', 'back extension'],
];

/* Geräte & Muskeln (umgangssprachlich / englisch) */
const EQ_SYN = {
  Kurzhantel: 'dumbbell dumbbells db hantel hanteln kurzhanteln',
  Langhantel: 'barbell bb stange',
  'SZ-Stange': 'ez bar ez curl bar sz',
  Kabel: 'cable kabelzug seilzug zug',
  Maschine: 'machine gerat geraet',
  'Smith-Maschine': 'smith multipresse',
  Körpergewicht: 'bodyweight calisthenics eigengewicht ohne gerat zuhause',
  Kettlebell: 'kugelhantel kb',
  Band: 'resistance band widerstandsband gummiband theraband',
  'Trap Bar': 'hex bar',
  Landmine: 'landmine',
  Medizinball: 'medball medicine ball',
  Schlingentrainer: 'trx sling',
};
const MUS_SYN = {
  brust: 'chest pecs brustmuskel',
  ruecken: 'back lat lats latissimus',
  unterer_ruecken: 'lower back ruckenstrecker',
  trapez: 'traps nacken',
  schultern: 'shoulder shoulders delts delta schulter',
  bizeps: 'biceps bicep arme arm',
  trizeps: 'triceps tricep arme arm',
  unterarme: 'forearms griff grip',
  bauch: 'abs core sixpack rumpf',
  quadrizeps: 'quads oberschenkel beine bein',
  beinbeuger: 'hamstrings beine bein',
  gesaess: 'glutes po hintern gesass',
  adduktoren: 'innenschenkel',
  waden: 'calves wade',
  ganzkoerper: 'fullbody ganzkorper',
  cardio: 'ausdauer kardio',
};

const SYN_N = SYN.map(([k, v]) => [normalize(k), v]);

/** Suchtext & Tokens je Übung (gecacht) */
function index(e) {
  if (e._h && !e.custom) return e;
  const name = normalize(e.name);
  let extra = '', lead = '';
  for (const [k, v] of SYN_N) if (name.includes(k)) { extra += ' ' + v; if (name.startsWith(k)) lead += ' ' + v; }
  e._l = lead.split(' ');
  e._pm = normalize(`${MUSCLES[e.muscle] || ''} ${MUS_SYN[e.muscle] || ''}`).split(' ');
  const mus = [e.muscle, ...(e.secondary || [])].map((m) => `${MUSCLES[m] || ''} ${MUS_SYN[m] || ''}`).join(' ');
  e._n = name;
  e._h = normalize(`${e.name} ${extra} ${e.equipment} ${EQ_SYN[e.equipment] || ''} ${mus}`);
  e._t = [...new Set(e._h.split(' '))];
  return e;
}

/** Levenshtein mit Abbruch bei max */
function lev(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i), pp = prev;
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      // vertauschte Buchstaben (sqaut → squat) zählen als ein Fehler
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], pp[j - 2] + 1);
      if (cur[j] < best) best = cur[j];
    }
    if (best > max) return max + 1;
    pp = prev; prev = cur;
  }
  return prev[b.length];
}

const tol = (w) => (w.length >= 8 ? 2 : w.length >= 4 ? 1 : 0);

/** Punkte für ein Wort: 0 = kein Treffer */
function wordScore(e, w) {
  if (w.length <= 3) return e._pm.includes(w) ? 7 : e._t.includes(w) ? 4 : e._n.startsWith(w) ? 2 : e._t.some((t) => t.startsWith(w)) ? 1 : 0; // kurze Wörter nur am Wortanfang
  if (e._n.startsWith(w)) return 6;
  if (e._l.includes(w)) return 5; // Synonym der Grundübung (bench → Bankdrücken)
  if (e._n.includes(w)) return 4;
  if (e._t.includes(w)) return 4;
  if (e._h.includes(w)) return 3;
  const t = tol(w);
  if (!t) return 0;
  for (const tok of e._t) {
    if (tok.length < 3) continue;
    // ganzes Wort oder gleich langer Anfang (beim Tippen)
    if (lev(w, tok, t) <= t || (tok.length > w.length && lev(w, tok.slice(0, w.length), t) <= t)) return 1;
  }
  return 0;
}

/** Liefert Trefferliste sortiert nach Relevanz (leere Suche: unverändert) */
const POP = { Kurzhantel: 1, Langhantel: 1, Maschine: 0.6, Kabel: 0.6, Körpergewicht: 0.8 };
export function searchExercises(list, q, counts = {}) {
  const words = normalize(q).split(' ').filter(Boolean);
  if (!words.length) return list;
  const full = words.join(' ');
  const out = [];
  for (const e of list) {
    index(e);
    let sc = 0;
    for (const w of words) {
      const s = wordScore(e, w);
      if (!s) { sc = -1; break; }
      sc += s;
    }
    if (sc < 0) continue;
    if (e._n === full) sc += 20;
    else if (full.length >= 4 && e._n.startsWith(full)) sc += 8;
    else if (full.length >= 4 && e._n.includes(full)) sc += 4;
    if (!e.mod && !e.custom) sc += 1; // Grundübung vor Varianten
    if (!e.id.startsWith('x-')) sc += 2.5; // Klassiker aus der Grunddatenbank
    sc += (POP[e.equipment] || 0) + Math.min(counts[e.id] || 0, 5) * 1.5;
    out.push([sc, e]);
  }
  out.sort((a, b) => b[0] - a[0] || a[1].name.length - b[1].name.length);
  return out.map((x) => x[1]);
}

/** Familie (Grundübung ohne Gerät/Variante) */
export function familyOf(e) {
  if (e.base) return normalize(e.base);
  return normalize(e.name.replace(/\s*\(.*\)\s*$/, '').replace(/,.*$/, ''));
}
