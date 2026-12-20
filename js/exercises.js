import { state } from './store.js';
import { generate, EQ } from './exdb.js';

export const MUSCLES = {
  brust: 'Brust', ruecken: 'Rücken', unterer_ruecken: 'Unterer Rücken', trapez: 'Trapez',
  schultern: 'Schultern', bizeps: 'Bizeps', trizeps: 'Trizeps', unterarme: 'Unterarme',
  bauch: 'Bauch', quadrizeps: 'Quadrizeps', beinbeuger: 'Beinbeuger', gesaess: 'Gesäß',
  adduktoren: 'Adduktoren', waden: 'Waden', ganzkoerper: 'Ganzkörper', cardio: 'Cardio',
};

export const EQUIPMENT = Object.values(EQ);

export const TYPES = { w: 'Gewicht & Wiederholungen', b: 'Körpergewicht (+ Zusatzgewicht)', t: 'Zeit (Sekunden)', c: 'Distanz & Dauer' };

// id|Name|Hauptmuskel|Nebenmuskeln|Equipment|Typ
const RAW = `
bench-bb|Bankdrücken (Langhantel)|brust|trizeps,schultern|Langhantel|w
bench-db|Bankdrücken (Kurzhantel)|brust|trizeps,schultern|Kurzhantel|w
incline-bb|Schrägbankdrücken (Langhantel)|brust|schultern,trizeps|Langhantel|w
incline-db|Schrägbankdrücken (Kurzhantel)|brust|schultern,trizeps|Kurzhantel|w
decline-bb|Negativbankdrücken (Langhantel)|brust|trizeps|Langhantel|w
bench-smith|Bankdrücken (Smith-Maschine)|brust|trizeps,schultern|Smith-Maschine|w
incline-smith|Schrägbankdrücken (Smith-Maschine)|brust|schultern,trizeps|Smith-Maschine|w
chest-press|Brustpresse (Maschine)|brust|trizeps,schultern|Maschine|w
incline-chest-press|Schrägbrustpresse (Maschine)|brust|schultern,trizeps|Maschine|w
fly-db|Fliegende (Kurzhantel)|brust||Kurzhantel|w
incline-fly-db|Schräge Fliegende (Kurzhantel)|brust|schultern|Kurzhantel|w
pec-deck|Butterfly (Maschine)|brust||Maschine|w
cable-fly|Cable Crossover|brust||Kabel|w
cable-fly-low|Cable Fly von unten|brust|schultern|Kabel|w
cable-fly-high|Cable Fly von oben|brust||Kabel|w
pushup|Liegestütze|brust|trizeps,schultern|Körpergewicht|b
pushup-incline|Liegestütze erhöht|brust|trizeps|Körpergewicht|b
pushup-decline|Liegestütze (Füße erhöht)|brust|schultern,trizeps|Körpergewicht|b
pushup-diamond|Diamond-Liegestütze|trizeps|brust|Körpergewicht|b
dips-chest|Dips (Brustfokus)|brust|trizeps,schultern|Körpergewicht|b
pullover-db|Überzüge (Kurzhantel)|brust|ruecken|Kurzhantel|w
deadlift|Kreuzheben|unterer_ruecken|gesaess,beinbeuger,ruecken,trapez,unterarme|Langhantel|w
pullup|Klimmzüge|ruecken|bizeps,unterarme|Körpergewicht|b
chinup|Klimmzüge (Untergriff)|ruecken|bizeps|Körpergewicht|b
pullup-assisted|Klimmzüge (Maschine, unterstützt)|ruecken|bizeps|Maschine|w
latpull|Latziehen|ruecken|bizeps|Kabel|w
latpull-close|Latziehen (enger Griff)|ruecken|bizeps|Kabel|w
latpull-under|Latziehen (Untergriff)|ruecken|bizeps|Kabel|w
latpull-single|Latziehen einarmig|ruecken|bizeps|Kabel|w
row-bb|Langhantelrudern|ruecken|bizeps,unterer_ruecken,trapez|Langhantel|w
row-pendlay|Pendlay-Rudern|ruecken|bizeps,trapez|Langhantel|w
row-db|Kurzhantelrudern einarmig|ruecken|bizeps|Kurzhantel|w
row-chest-supported|Brustgestütztes Rudern|ruecken|bizeps,trapez|Kurzhantel|w
row-cable|Rudern am Kabel (sitzend)|ruecken|bizeps,trapez|Kabel|w
row-machine|Rudern (Maschine)|ruecken|bizeps|Maschine|w
row-tbar|T-Bar-Rudern|ruecken|bizeps,trapez|Langhantel|w
row-seal|Seal Row|ruecken|bizeps|Langhantel|w
row-inverted|Australische Klimmzüge|ruecken|bizeps|Körpergewicht|b
straight-arm-pulldown|Lat-Überzüge am Kabel|ruecken||Kabel|w
rack-pull|Rack Pulls|ruecken|trapez,gesaess,unterer_ruecken|Langhantel|w
hyperext|Hyperextensions|unterer_ruecken|gesaess,beinbeuger|Körpergewicht|b
good-morning|Good Mornings|beinbeuger|unterer_ruecken,gesaess|Langhantel|w
shrug-bb|Shrugs (Langhantel)|trapez||Langhantel|w
shrug-db|Shrugs (Kurzhantel)|trapez||Kurzhantel|w
face-pull|Face Pulls|schultern|trapez,ruecken|Kabel|w
ohp|Schulterdrücken stehend (Langhantel)|schultern|trizeps|Langhantel|w
ohp-db|Schulterdrücken (Kurzhantel)|schultern|trizeps|Kurzhantel|w
shoulder-press-machine|Schulterpresse (Maschine)|schultern|trizeps|Maschine|w
ohp-smith|Schulterdrücken (Smith-Maschine)|schultern|trizeps|Smith-Maschine|w
arnold|Arnold Press|schultern|trizeps|Kurzhantel|w
lateral-db|Seitheben (Kurzhantel)|schultern||Kurzhantel|w
lateral-cable|Seitheben am Kabel|schultern||Kabel|w
lateral-machine|Seitheben (Maschine)|schultern||Maschine|w
front-raise|Frontheben|schultern||Kurzhantel|w
reverse-fly-db|Reverse Flys vorgebeugt (hintere Schulter)|schultern|ruecken,trapez|Kurzhantel|w
reverse-pec-deck|Reverse Butterfly (hintere Schulter)|schultern|ruecken|Maschine|w
reverse-cable-fly|Reverse Cable Fly (hintere Schulter)|schultern|ruecken|Kabel|w
upright-row|Aufrechtes Rudern|schultern|trapez|Langhantel|w
landmine-press|Landmine Press|schultern|brust,trizeps|Langhantel|w
pike-pushup|Pike Push-ups|schultern|trizeps|Körpergewicht|b
handstand-pushup|Handstand-Liegestütze|schultern|trizeps|Körpergewicht|b
curl-bb|Bizepscurls (Langhantel)|bizeps|unterarme|Langhantel|w
curl-ez|Bizepscurls (SZ-Stange)|bizeps|unterarme|SZ-Stange|w
curl-db|Bizepscurls (Kurzhantel)|bizeps|unterarme|Kurzhantel|w
hammer|Hammercurls|bizeps|unterarme|Kurzhantel|w
incline-curl|Schrägbank-Curls|bizeps||Kurzhantel|w
preacher-ez|Scottcurls (SZ-Stange)|bizeps||SZ-Stange|w
preacher-machine|Scottcurls (Maschine)|bizeps||Maschine|w
concentration|Konzentrationscurls|bizeps||Kurzhantel|w
cable-curl|Bizepscurls am Kabel|bizeps||Kabel|w
bayesian-curl|Bayesian Curls|bizeps||Kabel|w
spider-curl|Spider Curls|bizeps||Kurzhantel|w
reverse-curl|Reverse Curls|unterarme|bizeps|SZ-Stange|w
wrist-curl|Handgelenk-Curls|unterarme||Kurzhantel|w
farmers|Farmer's Walk|unterarme|trapez,ganzkoerper|Kurzhantel|w
dead-hang|Dead Hang|unterarme|ruecken|Körpergewicht|t
pushdown-rope|Trizepsdrücken am Seil|trizeps||Kabel|w
pushdown-bar|Trizepsdrücken am Kabel (Stange)|trizeps||Kabel|w
overhead-cable|Überkopf-Trizepsstrecken (Kabel)|trizeps||Kabel|w
overhead-db|Überkopf-Trizepsstrecken (Kurzhantel)|trizeps||Kurzhantel|w
skullcrusher|French Press / Skull Crusher|trizeps||SZ-Stange|w
close-grip-bench|Enges Bankdrücken|trizeps|brust,schultern|Langhantel|w
dips|Dips|trizeps|brust,schultern|Körpergewicht|b
bench-dips|Bankdips|trizeps|schultern|Körpergewicht|b
kickback|Trizeps-Kickbacks|trizeps||Kurzhantel|w
jm-press|JM Press|trizeps|brust|Langhantel|w
dip-machine|Dip-Maschine|trizeps|brust|Maschine|w
squat|Kniebeugen (Langhantel)|quadrizeps|gesaess,adduktoren,unterer_ruecken|Langhantel|w
front-squat|Frontkniebeugen|quadrizeps|gesaess,bauch|Langhantel|w
smith-squat|Kniebeugen (Smith-Maschine)|quadrizeps|gesaess|Smith-Maschine|w
goblet|Goblet Squats|quadrizeps|gesaess|Kurzhantel|w
hack-squat|Hackenschmidt-Kniebeugen|quadrizeps|gesaess|Maschine|w
pendulum|Pendulum Squat|quadrizeps|gesaess|Maschine|w
leg-press|Beinpresse|quadrizeps|gesaess|Maschine|w
bulgarian|Bulgarian Split Squats|quadrizeps|gesaess|Kurzhantel|w
lunge-db|Ausfallschritte|quadrizeps|gesaess|Kurzhantel|w
walking-lunge|Ausfallschritte gehend|quadrizeps|gesaess|Kurzhantel|w
step-up|Step-ups|quadrizeps|gesaess|Kurzhantel|w
leg-ext|Beinstrecker|quadrizeps||Maschine|w
sissy|Sissy Squats|quadrizeps||Körpergewicht|b
bw-squat|Kniebeugen (Körpergewicht)|quadrizeps|gesaess|Körpergewicht|b
pistol|Pistol Squats|quadrizeps|gesaess|Körpergewicht|b
wall-sit|Wandsitzen|quadrizeps||Körpergewicht|t
box-jump|Box Jumps|quadrizeps|gesaess,waden|Sonstiges|b
rdl|Rumänisches Kreuzheben (Langhantel)|beinbeuger|gesaess,unterer_ruecken|Langhantel|w
rdl-db|Rumänisches Kreuzheben (Kurzhantel)|beinbeuger|gesaess,unterer_ruecken|Kurzhantel|w
stiff-leg|Kreuzheben mit gestreckten Beinen|beinbeuger|gesaess,unterer_ruecken|Langhantel|w
sumo-dl|Sumo-Kreuzheben|gesaess|beinbeuger,adduktoren,quadrizeps,unterer_ruecken|Langhantel|w
trap-dl|Trap-Bar-Kreuzheben|quadrizeps|gesaess,beinbeuger,trapez|Sonstiges|w
leg-curl-lying|Beinbeuger liegend|beinbeuger||Maschine|w
leg-curl-seated|Beinbeuger sitzend|beinbeuger||Maschine|w
nordic|Nordic Curls|beinbeuger||Körpergewicht|b
hip-thrust|Hip Thrusts (Langhantel)|gesaess|beinbeuger|Langhantel|w
hip-thrust-machine|Hip Thrusts (Maschine)|gesaess|beinbeuger|Maschine|w
glute-bridge|Glute Bridge|gesaess|beinbeuger|Körpergewicht|b
cable-kickback|Glute Kickbacks am Kabel|gesaess||Kabel|w
abductor|Abduktoren-Maschine|gesaess||Maschine|w
adductor|Adduktoren-Maschine|adduktoren||Maschine|w
kb-swing|Kettlebell Swings|gesaess|beinbeuger,unterer_ruecken|Kettlebell|w
calf-standing|Wadenheben stehend|waden||Maschine|w
calf-seated|Wadenheben sitzend|waden||Maschine|w
calf-legpress|Wadenheben an der Beinpresse|waden||Maschine|w
calf-bw|Wadenheben (Körpergewicht)|waden||Körpergewicht|b
crunch|Crunches|bauch||Körpergewicht|b
cable-crunch|Kabel-Crunches|bauch||Kabel|w
crunch-machine|Bauchmaschine|bauch||Maschine|w
situp|Sit-ups|bauch||Körpergewicht|b
plank|Unterarmstütz (Plank)|bauch||Körpergewicht|t
side-plank|Seitstütz|bauch||Körpergewicht|t
hollow|Hollow Hold|bauch||Körpergewicht|t
hanging-leg-raise|Beinheben hängend|bauch||Körpergewicht|b
knee-raise|Knieheben hängend|bauch||Körpergewicht|b
leg-raise|Beinheben liegend|bauch||Körpergewicht|b
russian-twist|Russian Twists|bauch||Körpergewicht|b
ab-wheel|Ab Wheel Rollouts|bauch|unterer_ruecken|Sonstiges|b
dead-bug|Dead Bug|bauch||Körpergewicht|b
v-up|V-Ups|bauch||Körpergewicht|b
pallof|Pallof Press|bauch||Kabel|w
woodchop|Holzhacker am Kabel|bauch||Kabel|w
mountain|Mountain Climbers|bauch|cardio|Körpergewicht|t
clean|Umsetzen (Power Clean)|ganzkoerper|trapez,quadrizeps,gesaess|Langhantel|w
snatch|Reißen (Snatch)|ganzkoerper|schultern,quadrizeps|Langhantel|w
thruster|Thrusters|ganzkoerper|quadrizeps,schultern|Langhantel|w
turkish|Turkish Get-up|ganzkoerper|schultern,bauch|Kettlebell|w
wall-ball|Wall Balls|ganzkoerper|quadrizeps,schultern|Sonstiges|w
burpee|Burpees|ganzkoerper|cardio|Körpergewicht|b
band-pull-apart|Band Pull-aparts|schultern|trapez|Band|b
treadmill|Laufband|cardio||Maschine|c
run|Laufen (draußen)|cardio||Sonstiges|c
walk|Gehen / Spazieren|cardio||Sonstiges|c
bike|Fahrrad / Ergometer|cardio||Maschine|c
rower|Rudergerät|cardio|ruecken|Maschine|c
elliptical|Crosstrainer|cardio||Maschine|c
stairs|Stepper / Treppensteiger|cardio|waden|Maschine|c
swim|Schwimmen|cardio|ganzkoerper|Sonstiges|c
jump-rope|Seilspringen|cardio|waden|Sonstiges|t
`;

export const BUILTIN = RAW.trim().split('\n').map((l) => {
  const [id, name, muscle, sec, equipment, type] = l.split('|');
  return { id, name, muscle, secondary: sec ? sec.split(',') : [], equipment, type };
});
// Erweiterung: ~900 weitere Varianten (ohne Dubletten)
{
  const key = (n, eq) => n.toLowerCase().replace(/\s*\(.*?\)\s*/g, ' ').replace(/[^a-zäöüß0-9]+/g, ' ').trim() + '|' + eq;
  const have = new Set(BUILTIN.map((e) => key(e.name, e.equipment)));
  for (const e of generate()) {
    const k = key(e.name, e.equipment);
    if (have.has(k)) continue;
    have.add(k); BUILTIN.push(e);
  }
}
const MAP = new Map(BUILTIN.map((e) => [e.id, e]));
let sorted = null;

/** Zusammengelegte Doppel – alte IDs bleiben in Verlauf und Plänen lesbar */
const ALIAS = { 'x-schlitten-schieben': 'x-schlittenschieben', 'x-schlitten-schieben-schwer': 'x-schlittenschieben-schwer', 'x-schlitten-schieben-sprint': 'x-schlittenschieben-sprint', 'x-schlitten-schieben-rueckwaerts-ziehen': 'x-schlittenziehen-rueckwaerts' };
export function getExercise(id) {
  return MAP.get(id) || (ALIAS[id] && MAP.get(ALIAS[id])) || state.customExercises.find((e) => e.id === id) ||
    { id, name: 'Gelöschte Übung', muscle: 'ganzkoerper', secondary: [], equipment: 'Sonstiges', type: 'w', missing: true };
}

export function allExercises() {
  const sig = state.customExercises.map((e) => e.name + e.muscle + e.equipment).join('|');
  if (!sorted || sorted.sig !== sig) {
    sorted = [...BUILTIN, ...state.customExercises].sort((a, b) => a.name.localeCompare(b.name, 'de'));
    sorted.sig = sig;
  }
  return sorted;
}
export const exerciseCount = () => BUILTIN.length;

// Vorlagen: [Übung, Sätze, Ziel-Wdh.]
export const TEMPLATES = [
  { name: 'Push', desc: 'Brust, Schultern, Trizeps', items: [['bench-bb', 4, 8], ['incline-db', 3, 10], ['ohp-db', 3, 10], ['lateral-db', 3, 15], ['pushdown-rope', 3, 12], ['overhead-cable', 3, 12]] },
  { name: 'Pull', desc: 'Rücken, Bizeps, hintere Schulter', items: [['pullup', 4, 8], ['row-bb', 3, 10], ['latpull', 3, 12], ['face-pull', 3, 15], ['curl-ez', 3, 10], ['hammer', 3, 12]] },
  { name: 'Beine', desc: 'Quadrizeps, Beinbeuger, Gesäß, Waden', items: [['squat', 4, 6], ['rdl', 3, 10], ['leg-press', 3, 12], ['leg-curl-seated', 3, 12], ['calf-standing', 4, 12], ['hanging-leg-raise', 3, 12]] },
  { name: 'Oberkörper', desc: 'Upper/Lower-Split', items: [['bench-bb', 4, 6], ['row-cable', 4, 10], ['ohp-db', 3, 10], ['latpull', 3, 10], ['lateral-cable', 3, 15], ['curl-db', 2, 12], ['pushdown-bar', 2, 12]] },
  { name: 'Unterkörper', desc: 'Upper/Lower-Split', items: [['squat', 4, 6], ['rdl', 3, 8], ['bulgarian', 3, 10], ['leg-ext', 3, 12], ['leg-curl-lying', 3, 12], ['calf-seated', 4, 15]] },
  { name: 'Ganzkörper A', desc: 'Perfekt für 2–3× pro Woche', items: [['squat', 3, 8], ['bench-bb', 3, 8], ['row-cable', 3, 10], ['ohp-db', 2, 10], ['plank', 3, 45]] },
  { name: 'Ganzkörper B', desc: 'Im Wechsel mit A', items: [['deadlift', 3, 5], ['incline-db', 3, 10], ['latpull', 3, 10], ['bulgarian', 2, 10], ['curl-db', 2, 12]] },
  { name: 'Hyrox-Vorbereitung', desc: 'Laufen + Stationen · Distanzen in km', items: [['x-joggen', 4, 1], ['x-ski-ergometer-maschine', 1, 1], ['x-schlittenschieben', 4, 0.025], ['x-schlittenziehen', 4, 0.025], ['x-burpees-weitsprung-broad-jump', 4, 10], ['rower', 1, 1], ['farmers', 4, 50], ['x-sandsack-ausfallschritte', 4, 12], ['wall-ball', 4, 25]] },
  { name: 'Zuhause ohne Geräte', desc: 'Nur Körpergewicht', items: [['pushup', 4, 12], ['bw-squat', 4, 20], ['row-inverted', 3, 10], ['pike-pushup', 3, 8], ['glute-bridge', 3, 15], ['plank', 3, 45]] },
];
