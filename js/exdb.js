// Erweiterte Übungsdatenbank: Familien × Geräte × Varianten → ~1000 Übungen
// Format: Name|Hauptmuskel|Nebenmuskeln|Bewegung|Typ|Geräte|Varianten (mod@GERÄT+GERÄT;…)
// Typ: w = Gewicht×Wdh, b = Körpergewicht(+kg), t = Zeit, c = Distanz/Dauer

export const EQ = {
  LH: 'Langhantel', KH: 'Kurzhantel', SZ: 'SZ-Stange', KB: 'Kabel', MA: 'Maschine', SM: 'Smith-Maschine',
  KG: 'Körpergewicht', KE: 'Kettlebell', BA: 'Band', TB: 'Trap Bar', LM: 'Landmine', MB: 'Medizinball',
  SC: 'Schlingentrainer', SO: 'Sonstiges',
};

const F = `
Bankdrücken|brust|trizeps,schultern|hpress|w|LH,KH,SM|enger Griff@LH+SM;weiter Griff@LH+SM;pausiert@LH+KH+SM;Spoto Press@LH;Pin Press@LH+SM;einarmig@KH;neutraler Griff@KH;abwechselnd@KH;Tempo 3-1-1@LH+KH;mit Ketten@LH;mit Bändern@LH;Larsen Press@LH+KH
Schrägbankdrücken|brust|schultern,trizeps|hpress|w|LH,KH,SM,MA|enger Griff@LH+SM;pausiert@LH+KH;neutraler Griff@KH;einarmig@KH;flache Schräge@LH+KH+SM;steile Schräge@KH;abwechselnd@KH
Negativbankdrücken|brust|trizeps|hpress|w|LH,KH,SM,MA|enger Griff@LH;neutraler Griff@KH
Floor Press|brust|trizeps|hpress|w|LH,KH,KE|einarmig@KH+KE;pausiert@LH
Brustpresse|brust|trizeps,schultern|hpress|w|MA,KB,BA|einarmig@MA+KB;konvergierend@MA;stehend@KB+BA;schräg@KB
Squeeze Press|brust|trizeps|hpress|w|KH|schräg
Svend Press|brust|schultern|hpress|w|SO|stehend
Landmine-Brustpresse|brust|schultern,trizeps|hpress|w|LM|einarmig;kniend
Fliegende|brust||fly|w|KH,KB,BA|schräg@KH+KB;negativ@KH+KB;einarmig@KB;stehend@KB+BA
Kabelzug-Fliegende|brust||fly|w|KB|von unten nach oben;von oben nach unten;auf Brusthöhe;einarmig;sitzend;kniend
Butterfly|brust||fly|w|MA|einarmig;schräg
Liegestütze|brust|trizeps,schultern|pushup|b|KG|enger Griff;weiter Griff;Archer;Klatsch;an Ringen;mit Gewichtsweste;Defizit;Spiderman;Hindu;Pseudo-Planche;einarmig;auf Knien;an Griffen;mit Band;Tempo 3-0-1;T-Push-up
Brust-Dips|brust|trizeps,schultern|dip|b|KG,MA|an Ringen@KG;mit Gewicht@KG;negativ@KG
Überzüge|brust|ruecken,trizeps|pullover|w|KH,LH,SZ|quer zur Bank@KH;auf der Flachbank
Pullover-Maschine|ruecken|brust|pullover|w|MA|einarmig
Schulterdrücken|schultern|trizeps|vpress|w|LH,KH,SM,MA,KE,BA|sitzend@LH+KH+SM;stehend@KH+KE+BA;einarmig@KH+KE+MA;neutraler Griff@KH;hinter dem Nacken@LH+SM;Z-Press@LH+KH;abwechselnd@KH;Bottoms-up@KE;halbkniend@KH+KE
Arnold Press|schultern|trizeps|vpress|w|KH|stehend;sitzend;einarmig
Push Press|schultern|trizeps,quadrizeps,ganzkoerper|vpress|w|LH,KH,KE|einarmig@KH+KE;hinter dem Nacken@LH
Landmine Press|schultern|brust,trizeps|vpress|w|LM|einarmig;kniend;halbkniend;stehend beidarmig
Bradford Press|schultern|trizeps|vpress|w|LH|sitzend
Seitheben|schultern|trapez|raise|w|KH,KB,MA,BA,KE|sitzend@KH;einarmig@KH+KB;Lean-away@KH+KB;liegend auf der Schrägbank@KH;hinter dem Rücken@KB;Teilwiederholungen@KH;Y-Raise@KB;Cheat-Seitheben@KH;vor dem Körper@KB
Frontheben|schultern|brust|raise|w|KH,LH,KB,BA,SO|einarmig@KH+KB;abwechselnd@KH;neutraler Griff@KH;mit Hantelscheibe@SO;Seil@KB
Vorgebeugtes Seitheben|schultern|trapez,ruecken|reardelt|w|KH,KB,BA|sitzend@KH;liegend auf der Schrägbank@KH;einarmig@KB+KH;stehend@KB
Reverse Butterfly|schultern|trapez,ruecken|reardelt|w|MA,KB|einarmig;neutraler Griff@MA
Face Pulls|schultern|trapez,ruecken|facepull|w|KB,BA|kniend;sitzend;Untergriff@KB;mit Außenrotation;liegend@KB
Aufrechtes Rudern|schultern|trapez,bizeps|uprow|w|LH,KH,KB,SZ,SM,KE|weiter Griff@LH+SZ+SM;Seil@KB;einarmig@KB+KH
Y-Raise|schultern|trapez|raise|w|KH,KB|liegend auf der Schrägbank@KH;kniend@KB
Cuban Press|schultern|trapez|vpress|w|KH,LH|sitzend@KH
Lu Raises|schultern|trapez|raise|w|KH,SO|
Außenrotation|schultern||rotation|w|KB,KH,BA|liegend@KH;stehend 90°@KB+BA;sitzend@KH
Innenrotation|schultern||rotation|w|KB,BA|stehend 90°
Pike Push-ups|schultern|trizeps|pushup|b|KG|Füße erhöht;Defizit
Handstand-Liegestütze|schultern|trizeps|vpress|b|KG|an der Wand;Defizit;negativ;freistehend
Klimmzüge|ruecken|bizeps,unterarme|vpull|b|KG|weiter Griff;enger Griff;neutraler Griff;mit Gewicht;L-Sit;Archer;Commando;negativ;an Ringen;mit Band;Typewriter;Kipping;Brust zur Stange;pausiert;einarmig unterstützt
Klimmzüge Untergriff|ruecken|bizeps|vpull|b|KG|mit Gewicht;enger Griff;negativ;mit Band
Latziehen|ruecken|bizeps|vpull|w|KB,MA,BA|weiter Griff@KB+MA;enger Griff@KB;Untergriff@KB+MA;neutraler Griff@KB+MA;einarmig@KB+MA;hinter den Nacken@KB;kniend@KB+BA;V-Griff@KB;Seil@KB;Dual Handle@KB
Lat-Überzüge|ruecken|trizeps|pullover|w|KB,BA|Seil@KB;Stange@KB;einarmig@KB;kniend@KB;vorgebeugt
Langhantelrudern|ruecken|bizeps,unterer_ruecken,trapez|row|w|LH,SM|Untergriff;Yates@LH;Pendlay@LH;enger Griff@LH;weiter Griff@LH+SM;pausiert@LH
Kurzhantelrudern|ruecken|bizeps|row|w|KH|einarmig auf der Bank;beidarmig vorgebeugt;auf der Schrägbank;Kroc Row;neutraler Griff;Seal Row;Renegade Row;einarmig stehend
Kabelrudern|ruecken|bizeps,trapez|row|w|KB|enger Griff;weiter Griff;einarmig;Seil;Untergriff;stehend;hoch zum Gesicht;kniend einarmig;neutraler Griff
Rudermaschine|ruecken|bizeps,trapez|row|w|MA|einarmig;hoher Zug;tiefer Zug;brustgestützt;Untergriff;neutraler Griff
T-Bar-Rudern|ruecken|bizeps,trapez|row|w|LM,MA|enger Griff;weiter Griff;brustgestützt@MA
Meadows Row|ruecken|bizeps|row|w|LM|
Seal Row|ruecken|bizeps,trapez|row|w|LH,KH|enger Griff@LH
Rudern mit Band|ruecken|bizeps|row|w|BA|einarmig;stehend;sitzend
Kettlebell-Rudern|ruecken|bizeps|row|w|KE|einarmig;Gorilla Row;Renegade Row
Australische Klimmzüge|ruecken|bizeps|row|b|KG,SC|Füße erhöht@KG;an Ringen@KG;Untergriff@KG;einarmig@SC;mit Gewichtsweste@KG
Kreuzheben|unterer_ruecken|gesaess,beinbeuger,ruecken,trapez,unterarme|hinge|w|LH,TB,KH,KE,SM|Defizit@LH+TB;pausiert@LH;Snatch Grip@LH;Block Pull@LH;mit Ketten@LH;mit Bändern@LH;hoher Griff@TB;Touch and Go@LH;Hook Grip@LH
Sumo-Kreuzheben|gesaess|unterer_ruecken,adduktoren,beinbeuger,quadrizeps|hinge|w|LH,KH,KE|pausiert@LH;Defizit@LH
Rumänisches Kreuzheben|beinbeuger|gesaess,unterer_ruecken|hinge|w|LH,KH,SM,KB,KE,TB,LM|einbeinig@KH+KE+LM;Defizit@LH+KH;pausiert@LH;einarmig@KH+KE
Kreuzheben mit gestreckten Beinen|beinbeuger|unterer_ruecken,gesaess|hinge|w|LH,KH|Defizit@LH
Good Mornings|beinbeuger|unterer_ruecken,gesaess|hinge|w|LH,SM,BA|sitzend@LH;breiter Stand@LH;Safety Bar@LH
Rack Pulls|ruecken|trapez,gesaess,unterer_ruecken|hinge|w|LH,TB|unterhalb der Knie@LH;oberhalb der Knie@LH
Hyperextensions|unterer_ruecken|gesaess,beinbeuger|hyper|b|KG,MA|mit Gewicht@KG;45°@KG;Gesäßfokus@KG;einbeinig@KG
Reverse Hyperextensions|gesaess|unterer_ruecken,beinbeuger|hyper|w|MA,KG|
Superman|unterer_ruecken|gesaess|hyper|t|KG|mit Armheben
Bird Dog|unterer_ruecken|bauch,gesaess|plank|b|KG|mit Band
Shrugs|trapez|unterarme|shrug|w|LH,KH,SM,MA,KB,TB|hinter dem Rücken@LH+SM;einarmig@KH+KB;Schrägbank@KH;Overhead@LH
Farmer's Walk|unterarme|trapez,ganzkoerper|carry|w|KH,TB,KE|einarmig (Suitcase Carry)@KH+KE;Bottoms-up@KE
Overhead Carry|schultern|bauch,trapez|carry|w|KH,KE|einarmig
Bizepscurls|bizeps|unterarme|curl|w|LH,KH,SZ,KB,MA,BA,KE|stehend@KH;sitzend@KH;abwechselnd@KH+KE;einarmig@KB+KH+MA;enger Griff@LH+SZ;weiter Griff@LH+SZ;Cheat Curls@LH+SZ;Seil@KB;liegend@KB;hoch am Kabel@KB;21er@LH+SZ;Tempo 4-0-1@SZ+KH
Drag Curls|bizeps|unterarme|curl|w|LH,SZ,KH|
Hammercurls|bizeps|unterarme|curl|w|KH,KB,KE|Cross-Body@KH;sitzend@KH;abwechselnd@KH;Seil@KB;Schrägbank@KH
Konzentrationscurls|bizeps||curl|w|KH,KB|stehend vorgebeugt@KH
Scottcurls|bizeps||curl|w|SZ,KH,MA,KB,LH|einarmig@KH+KB+MA;Untergriff eng@SZ;Hammergriff@KH
Schrägbank-Curls|bizeps||curl|w|KH|abwechselnd;Hammergriff
Spider Curls|bizeps||curl|w|SZ,KH,LH|Hammergriff@KH
Reverse Curls|unterarme|bizeps|curl|w|LH,SZ,KH,KB|Scott@SZ
Zottman Curls|bizeps|unterarme|curl|w|KH|sitzend
Waiter Curls|bizeps||curl|w|KH|
Bayesian Curls|bizeps||curl|w|KB|einarmig;Hammergriff
Trizepsdrücken|trizeps||pushdown|w|KB,BA|Seil@KB;gerade Stange@KB;V-Griff@KB;Untergriff@KB;einarmig@KB;einarmig Untergriff@KB;Cross-Body@KB;breiter Griff@KB
Überkopf-Trizepsstrecken|trizeps||ohext|w|KH,KB,SZ,BA,KE|einarmig@KH+KB;sitzend@KH+SZ;Seil@KB;kniend@KB;liegend am Kabel@KB
Stirndrücken|trizeps||skull|w|SZ,LH,KH,KB|Schrägbank@SZ+KH;Negativbank@SZ;neutraler Griff@KH;hinter den Kopf@SZ+KH
Trizeps-Kickbacks|trizeps||kickback|w|KH,KB,BA|beidarmig@KH;einarmig@KB
Enges Bankdrücken|trizeps|brust,schultern|hpress|w|LH,SM,KH|pausiert@LH;Board Press@LH;Pin Press@LH
JM Press|trizeps|brust|hpress|w|LH,SM|
Tate Press|trizeps||skull|w|KH|
Trizepsmaschine|trizeps||pushdown|w|MA|einarmig
Bankdips|trizeps|brust,schultern|dip|b|KG|mit Gewicht;Füße erhöht
Dips|trizeps|brust,schultern|dip|b|KG|mit Gewicht;an Ringen;negativ;Korean Dips;gerader Oberkörper
Handgelenk-Curls|unterarme||wrist|w|LH,KH,KB,SZ|hinter dem Rücken@LH;einarmig@KH
Reverse Handgelenk-Curls|unterarme||wrist|w|LH,KH,SZ|einarmig@KH
Wrist Roller|unterarme||wrist|w|SO|
Pinch Grip Hold|unterarme||carry|t|SO|
Hängen an der Stange|unterarme|ruecken|hang|t|KG|einarmig;mit Gewicht;aktiv (Schultern runter)
Kniebeugen|quadrizeps|gesaess,beinbeuger,unterer_ruecken|squat|w|LH,SM,KH,KE|Low Bar@LH;High Bar@LH;pausiert@LH+SM;Box Squat@LH;Pin Squat@LH;Safety Bar@LH;Anderson@LH;Tempo 3-1-1@LH;mit Ketten@LH;Fersen erhöht@KH+SM;Sumo@KH+KE;Defizit@SM
Frontkniebeugen|quadrizeps|gesaess,bauch|squat|w|LH,SM,KH,KE|pausiert@LH;Cross-Arm@LH;Doppel-Kettlebell@KE
Zercher Squats|quadrizeps|gesaess,bauch,bizeps|squat|w|LH|pausiert
Overhead Squats|quadrizeps|schultern,bauch,gesaess|squat|w|LH,KH|einarmig@KH
Goblet Squats|quadrizeps|gesaess|squat|w|KH,KE|pausiert;Fersen erhöht;1¼-Wiederholungen
Hackenschmidt-Kniebeugen|quadrizeps|gesaess|squat|w|MA,LH|enger Stand@MA;Reverse@MA;pausiert@MA
Belt Squat|quadrizeps|gesaess|squat|w|MA|
V-Squat|quadrizeps|gesaess|squat|w|MA|
Beinpresse|quadrizeps|gesaess,beinbeuger|legpress|w|MA|enger Stand;breiter Stand;einbeinig;hohe Fußposition;tiefe Fußposition;horizontal;pausiert
Bulgarian Split Squats|quadrizeps|gesaess,adduktoren|lunge|w|KH,LH,SM,KE,KG|Gesäßfokus@KH;Defizit@KH;Frontrack@KE
Split Squats|quadrizeps|gesaess|lunge|w|KH,LH,SM,KG|vorderer Fuß erhöht@KH
Ausfallschritte|quadrizeps|gesaess,adduktoren|lunge|w|KH,LH,SM,KE,KG|rückwärts@KH+LH+KG+SM;gehend@KH+LH+KG;seitlich@KH+KG+KE;Curtsy@KH+KG;Defizit rückwärts@KH;mit Sprung@KG
Step-ups|quadrizeps|gesaess|lunge|w|KH,LH,KG,KE|seitlich@KH+KG;hohe Box@KH
Beinstrecker|quadrizeps||legext|w|MA,BA|einbeinig@MA;pausiert@MA
Sissy Squats|quadrizeps||squat|b|KG,MA|mit Gewicht@KG
Pistol Squats|quadrizeps|gesaess|squat|b|KG,KH,KE|auf die Box@KG
Kniebeugen Körpergewicht|quadrizeps|gesaess|squat|b|KG|Sprungkniebeugen;pausiert;Sumo
Wandsitzen|quadrizeps|gesaess|squat|t|KG|mit Gewicht;einbeinig
Beinbeuger liegend|beinbeuger|waden|legcurl|w|MA,KH|einbeinig@MA
Beinbeuger sitzend|beinbeuger||legcurl|w|MA|einbeinig
Beinbeuger stehend|beinbeuger||legcurl|w|MA,KB,BA|
Nordic Curls|beinbeuger||nordic|b|KG|negativ;mit Band
Glute-Ham Raise|beinbeuger|gesaess|nordic|b|MA|mit Gewicht
Gleit-Beincurls|beinbeuger|gesaess|legcurl|b|SO,SC|einbeinig@SO
Hip Thrusts|gesaess|beinbeuger,quadrizeps|hipthrust|w|LH,MA,SM,KH,BA,KG|einbeinig@KG+KH;pausiert@LH;B-Stance@LH+KH;Tempo 2-2-1@LH
Glute Bridge|gesaess|beinbeuger|hipthrust|w|LH,KH,KG,BA|einbeinig@KG+KH;Füße erhöht@KG;pausiert@LH
Frog Pumps|gesaess||hipthrust|b|KG|mit Gewicht
Glute Kickbacks|gesaess|beinbeuger|kickleg|w|KB,MA,BA,KG|kniend@KB+KG;stehend@KB+BA
Abduktoren|gesaess||abduct|w|MA,KB,BA|vorgebeugt@MA;liegend@KG;stehend@KB
Seitliches Beinheben|gesaess||abduct|b|KG,BA|liegend;stehend
Clamshells|gesaess||abduct|b|BA,KG|
Cable Pull-through|gesaess|beinbeuger|hinge|w|KB,BA|
Adduktoren|adduktoren||adduct|w|MA,KB|einbeinig@KB
Copenhagen Plank|adduktoren|bauch|plank|t|KG|kurzer Hebel
Wadenheben stehend|waden||calf|w|MA,SM,LH,KH,KG|einbeinig@KH+KG+MA;pausiert@MA;auf der Treppe@KG
Wadenheben sitzend|waden||calf|w|MA,LH,KH|einbeinig@KH
Wadenheben an der Beinpresse|waden||calf|w|MA|einbeinig
Donkey Calf Raises|waden||calf|w|MA,KG|
Tibia Raises|waden||calf|b|KG,SO|
Crunches|bauch||crunch|b|KG,KH,BA|mit Gewicht@KG;Negativbank@KG;auf dem Gymnastikball@KG;Reverse Crunches@KG;Fahrrad-Crunches@KG;seitlich@KG
Kabel-Crunches|bauch||crunch|w|KB|kniend;stehend;schräg;einarmig
Bauchmaschine|bauch||crunch|w|MA|schräg
Sit-ups|bauch||crunch|b|KG,KH,MB|Negativbank@KG;mit Gewicht@KH+MB;Butterfly@KG;mit Wurf@MB
Beinheben hängend|bauch||hangleg|b|KG|Knie anziehen;Zehen zur Stange;Knie zu Ellbogen;seitlich;mit Gewicht;Windscheibenwischer;L-Sit hängend
Beinheben liegend|bauch||legraise|b|KG,KH|Negativbank@KG;Flutter Kicks@KG;Scissor Kicks@KG
Beinheben am Dip-Barren|bauch||hangleg|b|KG,MA|Knie angezogen@KG
Unterarmstütz|bauch|schultern|plank|t|KG|mit Gewicht;RKC;auf dem Gymnastikball;Shoulder Taps;Up-Down;Beinheben;Body Saw
Seitstütz|bauch||plank|t|KG|mit Hüftheben;Star Plank;mit Rotation
Hollow Hold|bauch||plank|t|KG|Hollow Rocks
L-Sit|bauch|trizeps|plank|t|KG|am Barren;auf dem Boden
Ab Wheel Rollouts|bauch|schultern|rollout|b|SO,LH|kniend@SO;stehend@SO
Russian Twists|bauch||twist|b|KG,KH,MB,KE|mit Gewicht@KG
Holzhacker|bauch|schultern|twist|w|KB,BA,MB,KH|hoch zu tief@KB+BA;tief zu hoch@KB+BA;kniend@KB
Pallof Press|bauch||antirot|w|KB,BA|kniend;halbkniend;mit Rotation;Überkopf
Dead Bug|bauch||plank|b|KG,KH,BA|
Dragon Flag|bauch||legraise|b|KG|negativ;Knie gebeugt
Mountain Climbers|bauch|schultern|plank|t|KG|Cross-Body;langsam
V-Ups|bauch||crunch|b|KG,MB|Tuck-ups@KG
Seitbeugen|bauch||sidebend|w|KH,KB,KE|einarmig
Landmine-Rotation|bauch|schultern|twist|w|LM|kniend
Toes to Bar|bauch|ruecken|hangleg|b|KG|
Umsetzen|ganzkoerper|beinbeuger,gesaess,trapez,quadrizeps|olympic|w|LH,KH,KE|Power Clean@LH+KH;Hang Clean@LH+KH;Hang Power Clean@LH;Muscle Clean@LH;Squat Clean@LH;einarmig@KH+KE
Reißen|ganzkoerper|beinbeuger,gesaess,schultern,trapez|olympic|w|LH,KH,KE|Power Snatch@LH;Hang Snatch@LH;Hang Power Snatch@LH;Muscle Snatch@LH;einarmig@KH+KE
Umsetzen und Stoßen|ganzkoerper|schultern,quadrizeps,gesaess|olympic|w|LH|Power Clean & Push Jerk
Stoßen|ganzkoerper|schultern,trizeps,quadrizeps|vpress|w|LH|Push Jerk;Split Jerk;Power Jerk
High Pulls|trapez|schultern,ganzkoerper|uprow|w|LH,KE,KH|Snatch Grip@LH;Clean Grip@LH
Thrusters|ganzkoerper|quadrizeps,schultern|olympic|w|LH,KH,KE|einarmig@KH+KE
Kettlebell Swings|gesaess|beinbeuger,schultern,unterer_ruecken|swing|w|KE,KH|einarmig@KE;American@KE;Hand-zu-Hand@KE
Turkish Get-up|ganzkoerper|schultern,bauch|getup|w|KE,KH|halber Get-up@KE
Kettlebell Snatch|ganzkoerper|schultern,gesaess|swing|w|KE|
Kettlebell Clean & Press|ganzkoerper|schultern|olympic|w|KE|Doppel-Kettlebell
Wall Balls|ganzkoerper|quadrizeps,schultern|olympic|w|MB|
Medizinball-Slams|ganzkoerper|bauch,schultern|olympic|w|MB|seitlich
Medizinball-Würfe|ganzkoerper|brust,bauch|olympic|w|MB|Brustpass;rotierend gegen die Wand;über Kopf
Burpees|ganzkoerper|brust,quadrizeps|burpee|b|KG|mit Liegestütz;Box Jump Burpee;Bar-Facing Burpee;Weitsprung (Broad Jump);ohne Sprung
Box Jumps|quadrizeps|gesaess,waden|jump|b|SO,KG|einbeinig@SO;seitlich@SO;Depth Jumps@SO
Weitsprung aus dem Stand|quadrizeps|gesaess|jump|b|KG|Serien
Schlittenschieben|quadrizeps|gesaess,waden,ganzkoerper|sled|c|SO|schwer;Sprint
Schlittenziehen|beinbeuger|gesaess,ruecken|sled|c|SO|rückwärts;Hand-über-Hand
Battle Ropes|schultern|ganzkoerper,bauch|ropes|t|SO|Wellen abwechselnd;Doppelwellen;Slams
Sandsack-Tragen|ganzkoerper|bauch,bizeps|carry|c|SO|Bärenumarmung;Schulter
Sandsack-Ausfallschritte|quadrizeps|gesaess,bauch|lunge|w|SO|gehend;auf der Schulter;rückwärts
Sandsack auf die Schulter|ganzkoerper|gesaess,ruecken|olympic|w|SO|
Reifen umdrehen|ganzkoerper|gesaess,ruecken|olympic|w|SO|
Laufband|cardio|beinbeuger,quadrizeps|cardio|c|MA|Steigung gehen;Intervalle;Sprint
Laufen|cardio|quadrizeps,waden|cardio|c|SO|Intervalle;Tempolauf;Bergsprints;Trail
Radfahren|cardio|quadrizeps|cardio|c|MA,SO|Spinning@MA;Intervalle@MA;Rennrad@SO;Mountainbike@SO
Rudergerät|cardio|ruecken,quadrizeps|cardio|c|MA|Intervalle;Sprint 500 m
Crosstrainer|cardio|quadrizeps|cardio|c|MA|Intervalle
Treppensteiger|cardio|gesaess,quadrizeps|cardio|c|MA|Intervalle
Air Bike|cardio|ganzkoerper|cardio|c|MA|Intervalle;Sprint
Ski-Ergometer|cardio|ruecken,trizeps|cardio|c|MA|Intervalle
Schwimmen|cardio|ruecken,schultern|cardio|c|SO|Kraul;Brust;Rücken;Delfin
Wandern|cardio|quadrizeps,waden|cardio|c|SO|mit Rucksack (Rucking)
Seilspringen|cardio|waden|cardio|t|SO|Double Unders;einbeinig
Hampelmänner|cardio|waden|cardio|t|KG|
Shadow Boxing|cardio|schultern|cardio|t|KG|mit Gewichten
Rudern am Schlingentrainer|ruecken|bizeps|row|b|SC|einarmig;Y-Fly
Liegestütze am Schlingentrainer|brust|trizeps|pushup|b|SC|Fliegende
Schlingentrainer-Beincurls|beinbeuger|gesaess|legcurl|b|SC|einbeinig
Schlingentrainer-Pike|bauch|schultern|plank|b|SC|Knie anziehen
Muscle-ups|ruecken|brust,trizeps|vpull|b|KG|an Ringen;an der Stange;Kipping;negativ;mit Band
Front Lever|ruecken|bauch|plank|t|KG|Tuck;Advanced Tuck;Straddle;einbeinig;Rudern
Back Lever|ruecken|brust,bizeps|plank|t|KG|Tuck;Straddle
Planche|schultern|brust,bauch|plank|t|KG|Tuck;Advanced Tuck;Straddle;Lean
Skin the Cat|ruecken|schultern,bauch|hangleg|b|KG|an Ringen
Scapula-Klimmzüge|ruecken|trapez|vpull|b|KG|aktives Hängen
Scapula-Liegestütze|brust|schultern|pushup|b|KG|auf Knien
Band Pull-aparts|schultern|trapez,ruecken|reardelt|w|BA|Untergriff;diagonal;über Kopf
Kelso Shrugs|trapez|ruecken|shrug|w|KH,LH,MA|brustgestützt@KH+MA
Helms Row|ruecken|bizeps,trapez|row|w|KH|
High Row|ruecken|bizeps,trapez|row|w|MA,KB|einarmig;Untergriff
Jefferson Curl|unterer_ruecken|beinbeuger|hinge|w|KH,LH,KE|
Einbeiniges Kreuzheben|beinbeuger|gesaess,unterer_ruecken|hinge|w|KH,KE,KG,LM|mit Stütze@KH+KE
Kickstand-Kreuzheben|beinbeuger|gesaess|hinge|w|KH,LH,KE|
Hip Airplane|gesaess|adduktoren|hinge|b|KG|mit Stütze
45°-Rückenstrecker|unterer_ruecken|gesaess,beinbeuger|hyper|b|MA|Gesäßfokus;mit Gewicht;einbeinig
Cossack Squats|adduktoren|quadrizeps,gesaess|lunge|w|KG,KH,KE|Goblet@KH+KE
Hindu Squats|quadrizeps|waden|squat|b|KG|
Cyclist Squats|quadrizeps|gesaess|squat|w|KH,LH,SM|Goblet@KH
Spanish Squats|quadrizeps||squat|w|BA|mit Gewicht
Reverse Nordic|quadrizeps||nordic|b|KG|mit Band;Teilwiederholungen
Poliquin Step-ups|quadrizeps||lunge|w|KH,KG|
Skater Squats|quadrizeps|gesaess|lunge|b|KG,KH|
Lateral Lunges|adduktoren|quadrizeps,gesaess|lunge|w|KG,KH,KE|
Glute Ham Bridge|gesaess|beinbeuger|hipthrust|b|KG|einbeinig
Kniende Hüftstreckung|gesaess|beinbeuger|hipthrust|w|KB,BA|
Fire Hydrants|gesaess||abduct|b|KG,BA|
Monster Walk|gesaess||abduct|t|BA|seitlich;vorwärts;rückwärts
Banded Side Steps|gesaess||abduct|t|BA|tief;über den Knien
Wadenheben einbeinig|waden||calf|w|KG,KH,SM|auf der Treppe@KG
Tibialis Raises|waden||calf|b|KG,KH,BA|an der Wand@KG;einbeinig@KG
Eselstritte|gesaess|beinbeuger|kickleg|b|KG,BA|mit Gewicht@KG;pulsierend@KG
Lat Prayer|ruecken|trizeps|pullover|w|KB|kniend;Seil
Wadenheben an der Smith-Maschine|waden||calf|w|SM|sitzend;einbeinig
Hüftbeuger-Heben|bauch|quadrizeps|legraise|b|KG,BA|Psoas-March;hängend@KG
Heel Taps|bauch||crunch|b|KG|
Toe Touches|bauch||crunch|b|KG,KH|
Stir the Pot|bauch|schultern|plank|t|SO|
Plank Jacks|bauch|schultern|plank|t|KG|
Bear Plank|bauch|schultern,quadrizeps|plank|t|KG|Shoulder Taps;Beinheben
Bear Crawl|ganzkoerper|schultern,bauch,quadrizeps|plank|t|KG|rückwärts;seitlich
Crab Walk|trizeps|schultern,gesaess|plank|t|KG|
Inchworm|ganzkoerper|beinbeuger,schultern|pushup|b|KG|mit Liegestütz
Kettlebell Halo|schultern|bauch,trapez|raise|w|KE,KH,SO|halbkniend@KE
Kettlebell Windmill|bauch|schultern,beinbeuger|sidebend|w|KE|Low Windmill
Kettlebell Goblet Carry|bauch|bizeps,quadrizeps|carry|c|KE|
Kettlebell Rack Carry|bauch|schultern|carry|c|KE|einarmig;Doppel-Kettlebell
Waiter Walk|schultern|bauch,trapez|carry|c|KH,KE|
Yoke Walk|ganzkoerper|trapez,quadrizeps,bauch|carry|c|SO|
Atlas Stones|ganzkoerper|ruecken,gesaess,bizeps|olympic|w|SO|über die Schulter;auf den Sockel
Log Press|schultern|trizeps,bauch|vpress|w|SO|Clean & Press;Push Press
Axle Deadlift|unterer_ruecken|unterarme,gesaess|hinge|w|SO|
Viking Press|schultern|trizeps|vpress|w|LM,MA|
Handtrainer|unterarme||wrist|w|SO|
Finger-Streckung|unterarme||wrist|w|BA|
Scheiben-Pinch|unterarme||carry|t|SO|
Fat Grip Hold|unterarme|trapez|carry|t|SO|
Prowler Push|quadrizeps|gesaess,waden,ganzkoerper|sled|c|SO|hohe Griffe;tiefe Griffe
Kabel-Seitheben hinter dem Körper|schultern||raise|w|KB|
Seitheben am Schlingentrainer|schultern||raise|b|SC|
Brustpresse schräg|brust|schultern,trizeps|hpress|w|MA|einarmig;konvergierend
Guillotine Press|brust|schultern|hpress|w|LH,SM|
Plate Press|brust|schultern|hpress|w|SO|stehend;liegend
Kurzhantel-Curls auf der Schrägbank|bizeps||curl|w|KH|einarmig
Preacher Hammer Curls|bizeps|unterarme|curl|w|KH,KB|
Kabel-Curls hinter dem Körper|bizeps||curl|w|KB|einarmig
Trizeps-Dips an der Maschine|trizeps|brust|dip|w|MA|
Overhead-Kabel-Trizeps|trizeps||ohext|w|KB|Seil;einarmig;Stange
Rolling Trizeps Extensions|trizeps||skull|w|KH|
World's Greatest Stretch|ganzkoerper|beinbeuger,gesaess|lunge|t|KG|
Katze-Kuh|unterer_ruecken|bauch|plank|t|KG|
Hüftbeuger-Dehnung|quadrizeps|gesaess|lunge|t|KG|Couch Stretch;kniend
Beinbeuger-Dehnung|beinbeuger||hinge|t|KG,BA|stehend@KG;liegend@BA
Brustdehnung|brust|schultern|fly|t|KG|an der Wand;im Türrahmen
Schulterkreisen|schultern||rotation|t|KG,BA|Dislocates mit Band@BA
Deep Squat Hold|quadrizeps|adduktoren|squat|t|KG|mit Gewicht
Rumpfrotation-Maschine|bauch||twist|w|MA|
Rückenstrecker-Maschine|unterer_ruecken|gesaess|hyper|w|MA|
Glute-Kickback-Maschine|gesaess|beinbeuger|kickleg|w|MA|einbeinig
Dip-Maschine unterstützt|trizeps|brust,schultern|dip|w|MA|
Beinpresse 45°|quadrizeps|gesaess,beinbeuger|legpress|w|MA|enger Stand;breiter Stand;einbeinig
Ruderzug sitzend|ruecken|bizeps,trapez|row|w|KB|breiter Griff;V-Griff
Herabschauender Hund|beinbeuger|schultern,waden|plank|t|KG|
Kindhaltung|unterer_ruecken||plank|t|KG|
Taube (Hüftöffner)|gesaess|adduktoren|lunge|t|KG|
Krieger-Position|quadrizeps|gesaess,schultern|lunge|t|KG|Krieger 1;Krieger 2;Krieger 3
Sonnengruß|ganzkoerper||plank|t|KG|A;B
Pilates Hundred|bauch||crunch|t|KG|
Pilates Roll-up|bauch||crunch|b|KG|
Pilates Teaser|bauch|quadrizeps|crunch|b|KG|
Schwimmer (Pilates)|unterer_ruecken|gesaess,schultern|hyper|t|KG|
Sprint-Intervalle|cardio|quadrizeps,beinbeuger|cardio|c|SO|Berg;Laufband;Fahrrad
Sprungausfallschritte|quadrizeps|gesaess|lunge|b|KG|
Skater Jumps|gesaess|quadrizeps,adduktoren|jump|b|KG|
Tuck Jumps|quadrizeps|bauch|jump|b|KG|
Medizinball-Rotationswurf|bauch|schultern|twist|w|MB|kniend
`;

// Ausdauer, Sportarten & Freizeit (Down 5.0)
const CARDIO = `
Joggen|cardio|quadrizeps,waden|cardio|c|SO|locker;im Wald;am Strand;im Schnee;mit Hund;mit Kinderwagen;Nüchternlauf;Regenerationslauf
Dauerlauf|cardio|quadrizeps,waden|cardio|c|SO|lang;Grundlagenausdauer (Zone 2);Fahrtspiel;progressiv;Halbmarathon-Training;Marathon-Training
Sprinttraining|cardio|quadrizeps,beinbeuger,gesaess|cardio|c|SO|100 m;200 m;400 m;Bergsprint;Pyramide;fliegende Sprints;Treppensprints
Laufband-Training|cardio|quadrizeps,waden|cardio|c|MA|12-3-30;Intervalle 1:1;Rückwärts gehen;seitliches Gehen;Hill Climb;Zone 2
Gehen|cardio|quadrizeps,waden|cardio|c|SO|zügig;Spaziergang;Nordic Walking;Walking mit Gewichtsweste;Treppen;Bergauf
Trailrunning|cardio|quadrizeps,waden,gesaess|cardio|c|SO|bergauf;bergab;Ultra
Crosslauf|cardio|quadrizeps,waden|cardio|c|SO|Gelände;Wiese
Orientierungslauf|cardio|quadrizeps|cardio|c|SO|Sprint;Langdistanz
Schwimmtraining|cardio|ruecken,schultern,brust|cardio|c|SO|Kraul Technik;Brust Technik;Rücken Technik;Delfin Technik;Lagen;Intervalle 100 m;Sprints 50 m;Ausdauer 1500 m;mit Pullbuoy;mit Flossen;mit Paddles;Beinschlag mit Brett;Freiwasser;im Meer
Aquajogging|cardio|quadrizeps,beinbeuger|cardio|c|SO|Intervalle;Tiefwasser
Aquafitness|cardio|ganzkoerper|cardio|c|SO|Aqua-Zumba;Aqua-Cycling
Wassergymnastik|cardio|ganzkoerper|cardio|c|SO|sanft
Radtour|cardio|quadrizeps,waden|cardio|c|SO|Stadt;Gravel;E-Bike;Bergauf;Pendeln zur Arbeit;Langstrecke
Ergometer|cardio|quadrizeps|cardio|c|MA|Intervalle;Zone 2;Sprint;Bergprofil;Liegerad
Indoor Cycling|cardio|quadrizeps,waden|cardio|c|MA|Kurs;Intervalle;Ausdauer;Tabata
Rudern|cardio|ruecken,quadrizeps,bizeps|cardio|c|MA,SO|Intervalle 250 m@MA;2000 m Test@MA;Ausdauer@MA;Ruderboot@SO;Kajak@SO;Kanu@SO;Stand-up-Paddling@SO;Drachenboot@SO
Ellipsentrainer|cardio|quadrizeps,gesaess|cardio|c|MA|rückwärts;Intervalle;ohne Hände
Stepper|cardio|gesaess,waden|cardio|c|MA|Intervalle;seitlich
Treppenlauf|cardio|gesaess,quadrizeps,waden|cardio|c|SO|Stadion;Hochhaus;zwei Stufen auf einmal
Hampelmann|cardio|waden,schultern|cardio|c|KG|Intervalle;Seal Jacks;Power Jacks
High Knees|cardio|quadrizeps,bauch|cardio|c|KG|Intervalle;auf der Stelle
Butt Kicks|cardio|beinbeuger|cardio|c|KG|Intervalle
Skater Jumps|cardio|gesaess,quadrizeps|cardio|c|KG|Intervalle
Shuttle Runs|cardio|quadrizeps|cardio|c|SO|5-10-5;Beep-Test;Yo-Yo-Test
Schlitten schieben|cardio|quadrizeps,gesaess|cardio|c|SO|schwer;Sprint;Rückwärts ziehen
HIIT|cardio|ganzkoerper|cardio|c|KG|Tabata;EMOM;20/10;40/20;Pyramide;Partner-HIIT
Zirkeltraining|cardio|ganzkoerper|cardio|c|KG,SO|Stationen@SO;Bodyweight@KG;Bootcamp@SO
Bootcamp|cardio|ganzkoerper|cardio|c|SO|draußen;Kurs
CrossFit-WOD|cardio|ganzkoerper|cardio|c|SO|AMRAP;For Time;EMOM;Hero WOD;Chipper
Hyrox-Training|cardio|ganzkoerper|cardio|c|SO|Simulation;Stationen;Lauf-Intervalle
Boxen|cardio|schultern,bauch|cardio|c|SO|Sandsack;Pratzen;Schattenboxen;Sparring;Seil & Sack;Technik
Kickboxen|cardio|ganzkoerper|cardio|c|SO|Sandsack;Pratzen;Sparring;Technik
Muay Thai|cardio|ganzkoerper|cardio|c|SO|Sandsack;Pratzen;Clinch;Technik
Kampfsport|cardio|ganzkoerper|cardio|c|SO|Judo;Karate;Taekwondo;Brazilian Jiu-Jitsu;Ringen;MMA;Krav Maga;Kung Fu;Aikido;Capoeira
Tanzen|cardio|ganzkoerper|cardio|c|SO|Zumba;Hip-Hop;Salsa;Standard;Latein;Ballett;Breakdance;Jazz Dance;Dance Fitness;Line Dance
Aerobic|cardio|ganzkoerper|cardio|c|SO|Step-Aerobic;Low Impact;High Impact;Kurs
Fußball|cardio|quadrizeps,beinbeuger|cardio|c|SO|Spiel;Training;Futsal;Bolzen
Basketball|cardio|quadrizeps,schultern|cardio|c|SO|Spiel;Training;Streetball 3x3;Würfe üben
Handball|cardio|schultern,quadrizeps|cardio|c|SO|Spiel;Training
Volleyball|cardio|schultern,quadrizeps|cardio|c|SO|Halle;Beachvolleyball
Tennis|cardio|schultern,unterarme|cardio|c|SO|Einzel;Doppel;Training
Badminton|cardio|schultern|cardio|c|SO|Einzel;Doppel
Squash|cardio|schultern,quadrizeps|cardio|c|SO|Spiel
Padel|cardio|schultern|cardio|c|SO|Spiel
Tischtennis|cardio|unterarme|cardio|c|SO|Spiel;Training
Hockey|cardio|quadrizeps|cardio|c|SO|Feldhockey;Eishockey;Inlinehockey
American Football|cardio|ganzkoerper|cardio|c|SO|Training;Spiel
Rugby|cardio|ganzkoerper|cardio|c|SO|Training;Spiel
Golf|cardio|bauch,unterarme|cardio|c|SO|18 Loch zu Fuß;Driving Range
Klettern|cardio|ruecken,unterarme,bizeps|cardio|c|SO|Bouldern;Seilklettern;Speed;Outdoor;Klettersteig
Skifahren|cardio|quadrizeps,gesaess|cardio|c|SO|Piste;Tiefschnee;Skitour;Langlauf klassisch;Langlauf Skating
Snowboarden|cardio|quadrizeps,bauch|cardio|c|SO|Piste;Freestyle;Splitboard-Tour
Schneeschuhwandern|cardio|quadrizeps,waden|cardio|c|SO|Tour
Eislaufen|cardio|quadrizeps,gesaess|cardio|c|SO|Schlittschuh;Eisschnelllauf
Inlineskaten|cardio|quadrizeps,gesaess|cardio|c|SO|Fitness;Speed;Rollschuh
Skateboarden|cardio|quadrizeps|cardio|c|SO|Cruisen;Park;Longboard
Surfen|cardio|schultern,ruecken|cardio|c|SO|Wellenreiten;Kitesurfen;Windsurfen;Wakeboarden
Segeln|cardio|ruecken,unterarme|cardio|c|SO|Jolle
Reiten|cardio|beinbeuger,bauch|cardio|c|SO|Ausritt;Dressur;Springen
Bergsteigen|cardio|quadrizeps,waden|cardio|c|SO|Hochtour;Gipfeltour
Wanderung|cardio|quadrizeps,waden|cardio|c|SO|Tagestour;Mehrtagestour;Bergwanderung;Fernwanderweg
Spinning-Kurs|cardio|quadrizeps|cardio|c|MA|45 min;60 min
Trampolin|cardio|waden,bauch|cardio|c|SO|Jumping Fitness;Freestyle
Hula-Hoop|cardio|bauch|cardio|c|SO|mit Gewicht
Yoga|ganzkoerper|bauch|cardio|t|SO|Vinyasa;Power Yoga;Hatha;Yin;Ashtanga;Hot Yoga;Morgenroutine
Pilates|bauch|ganzkoerper|cardio|t|SO|Matte;Reformer
Mobility|ganzkoerper||cardio|t|SO|Ganzkörper;Hüfte;Schultern;Wirbelsäule;Faszienrolle
Dehnen|ganzkoerper||cardio|t|SO|Ganzkörper;nach dem Training;Spagat-Training;Beine;Oberkörper
Gartenarbeit|cardio|ruecken,unterarme|cardio|c|SO|Umgraben;Holz hacken;Rasen mähen
Schneeschaufeln|cardio|ruecken,schultern|cardio|c|SO|schwer
Spielplatz-Workout|cardio|ganzkoerper|cardio|c|KG|Calisthenics-Park;Parkour
Calisthenics-Session|ganzkoerper|ruecken,brust|cardio|c|KG|Skills;Ausdauer;Freestyle
`;

const slug = (s) => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
  .replace(/[¼]/g, '14').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Bereits in der Grunddatenbank vorhanden (andere Schreibweise)
const SKIP = new Set([
  'Schulterdrücken (Langhantel)', 'Seitheben (Kabel)', 'Reverse Butterfly (Kabel)', 'Klimmzüge Untergriff', 'Lat-Überzüge (Kabel)',
  'Kurzhantelrudern, einarmig auf der Bank', 'Bizepscurls (Kabel)', 'Trizepsdrücken (Kabel)', 'Trizepsdrücken, Seil (Kabel)',
  'Trizepsdrücken, gerade Stange (Kabel)', 'Kniebeugen Körpergewicht', 'Glute Kickbacks (Kabel)', 'Abduktoren (Maschine)',
  'Adduktoren (Maschine)', 'Wadenheben stehend (Körpergewicht)', 'Holzhacker (Kabel)', 'Umsetzen, Power Clean (Langhantel)',
  'Reißen (Langhantel)', 'Kettlebell Swings', 'Turkish Get-up (Kettlebell)', 'Hängen an der Stange', 'Farmer\'s Walk (Kurzhantel)',
  'Box Jumps (Sonstiges)', 'Wall Balls', 'Dips', 'Bankdips', 'Klimmzüge', 'Burpees', 'Liegestütze', 'Mountain Climbers',
  'Landmine Press', 'Dead Bug (Körpergewicht)', 'Pallof Press (Kabel)', 'Hollow Hold', 'Seitstütz', 'Unterarmstütz', 'Nordic Curls', 'Sissy Squats (Körpergewicht)',
]);

export function generate() {
  const out = [];
  for (const line of (F.trim() + '\n' + CARDIO.trim()).split('\n')) {
    const [base, muscle, sec, pattern, type, eqs, mods] = line.split('|');
    const equips = eqs.split(',');
    const variants = [['', equips]];
    for (const m of (mods || '').split(';').filter(Boolean)) {
      const [name, only] = m.split('@');
      variants.push([name.trim(), only ? only.split('+').filter((e) => equips.includes(e) || EQ[e]) : equips]);
    }
    for (const [mod, list] of variants) {
      for (const e of list) {
        const equipment = EQ[e];
        const inName = new RegExp(equipment.split(/[ -]/)[0], 'i').test(base + ' ' + mod);
        const showEq = !inName && (equips.length > 1 || !['KG', 'SO'].includes(e));
        const name = `${base}${mod ? ', ' + mod : ''}${showEq ? ` (${equipment})` : ''}`;
        let t = type;
        if (e === 'KG' && t === 'w') t = 'b';
        if (/mit Gewicht|Gewichtsweste/.test(mod) && t === 'b') t = 'b';
        if (SKIP.has(name)) continue;
        out.push({ id: 'x-' + slug(name), name, base, mod, muscle, secondary: sec ? sec.split(',') : [], equipment, type: t, pattern });
      }
    }
  }
  return out;
}
