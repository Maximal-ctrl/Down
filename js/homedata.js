// Übungen für zu Hause: 100+ Mobilitätsübungen und Eigengewichts-Übungen ohne Geräte – eigene, kurze Anleitungen.
// Zeile: id|Name|Bereich|Figur|Art|Muskel|Anleitung
// Art: d = in Bewegung, h = halten · s = je Seite · t = Handtuch · b = im Büro machbar (Sitzen/Stehen) · w = Wand/Stuhl

export const AREAS = { nacken: 'Nacken', schultern: 'Schultern', ruecken: 'Rücken & BWS', huefte: 'Hüfte', beine: 'Beine', fuss: 'Füße & Knöchel', hand: 'Handgelenke', ganz: 'Ganzer Körper' };

const M = `
nk1|Nacken seitlich neigen|nacken|neckTilt|d b|trapez|Ohr langsam Richtung Schulter sinken lassen, dann zur anderen Seite. Die Schultern bleiben tief.
nk2|Nackendehnung seitlich|nacken|neckTiltHold|h s b|trapez|Kopf zur Seite neigen, die Hand liegt nur leicht auf – nicht ziehen. Die Gegenschulter sinkt nach unten.
nk3|Kopf drehen|nacken|neckTurn|d b|trapez|Blick langsam über die eine, dann über die andere Schulter. Das Kinn bleibt auf einer Höhe.
nk4|Kinn zurückschieben|nacken|chinTuck|d b|trapez|Kinn gerade nach hinten schieben, als würdest du ein Doppelkinn machen. 2 Sekunden halten, lösen.
nk5|Nicken|nacken|neckNod|d b|trapez|Kinn zur Brust, Nacken lang. Dann nur so weit nach oben schauen, wie es angenehm ist.
nk6|Halbkreise mit dem Kopf|nacken|neckCircle|d b|trapez|Von Schulter zu Schulter über vorne rollen. Nicht in den Nacken kreisen.
nk7|Schultern hochziehen & fallen lassen|nacken|shrug|d b|trapez|Schultern zu den Ohren, kurz halten, mit dem Ausatmen fallen lassen.
nk8|Schulterkreise rückwärts|nacken|shrug|d b|trapez,schultern|Große, langsame Kreise nach hinten. Die Schulterblätter gleiten nach unten.
nk9|Kopf gegen die Hand drücken|nacken|neckTiltHold|h s b|trapez|Handfläche an die Schläfe, Kopf sanft dagegen drücken – er bewegt sich nicht. Ruhig atmen.
sh1|Handtuch hinter den Rücken|schultern|towelPass|d t|schultern,brust|Handtuch weit greifen, mit gestreckten Armen über den Kopf nach hinten führen und zurück. Zwickt es, greif weiter.
sh2|Handtuch-Zug hinter dem Rücken|schultern|towelBack|d s t|schultern,trizeps|Eine Hand oben, eine unten am Handtuch. Die obere zieht die untere sanft nach oben.
sh3|Armkreise groß|schultern|armCircle|d b|schultern|Arme gegengleich kreisen lassen, so groß wie schmerzfrei möglich.
sh4|Armkreise rückwärts|schultern|armCircle|d b|schultern,ruecken|Beide Arme nach hinten kreisen, Brust offen, Rippen unten.
sh5|Schulterdehnung quer|schultern|crossArm|h s b|schultern|Arm gestreckt vor die Brust, mit dem anderen Arm heranziehen. Die Schulter bleibt tief.
sh6|Arme öffnen & umarmen|schultern|hug|d b|brust,schultern|Arme weit öffnen, dann dich selbst umarmen. Den oberen Arm wechseln.
sh7|Y-T-W im Stand|schultern|ytw|d b|ruecken,schultern|Arme zum Y, dann zum T, dann die Ellbogen nach unten zum W ziehen. Schulterblätter zusammen.
sh8|Wand-Engel|schultern|wallAngel|d w|schultern,ruecken|Rücken und Hinterkopf an die Wand, Arme an der Wand hoch und runter gleiten lassen.
sh9|Außenrotation|schultern|extRot|d b|schultern|Ellbogen am Körper, Unterarme nach außen drehen, kurz halten.
sh10|Handtuch auseinanderziehen|schultern|towelPull|d t b|ruecken,schultern|Handtuch auf Zug halten und vor die Brust ziehen, dann wieder nach oben strecken.
sh11|Brustöffner im Stand|schultern|chestOpen|h b|brust,schultern|Hände hinter dem Rücken verschränken, Arme strecken und leicht anheben. Brustbein nach vorn.
sh12|Herzöffner an der Wand|schultern|wallSlideFold|h w|schultern,ruecken|Hände an die Wand, Hüfte nach hinten, Brustkorb sinkt zwischen die Arme.
sh13|Arme lang nach oben|schultern|overheadReach|d b|schultern,ruecken|Finger verschränken, Handflächen zur Decke schieben, lang machen, ausatmen, lösen.
sh14|Fädel durch|schultern|threadNeedle|d s|schultern,ruecken|Im Vierfüßler einen Arm zur Decke öffnen, dann unter dem Körper durchschieben.
sh15|Handtuch-Seitbeuge|schultern|towelSide|d t b|bauch,schultern|Handtuch über dem Kopf auf Zug, langsam nach links und rechts neigen.
sh16|Trizeps-Dehnung|schultern|towelBack|h s t b|trizeps,schultern|Ellbogen zeigt zur Decke, Hand zwischen die Schulterblätter. Mit dem Handtuch sanft nach unten ziehen.
rk1|Katze & Kuh|ruecken|catcow|d|unterer_ruecken,bauch|Im Vierfüßler Rücken rund machen, dann ins leichte Hohlkreuz. Mit dem Atem fließen.
rk2|Kindhaltung|ruecken|child|h|ruecken,unterer_ruecken|Po auf die Fersen, Arme lang nach vorn, Stirn ablegen. In den Rücken atmen.
rk3|Vierfüßler zur Kindhaltung|ruecken|childRock|d|ruecken,gesaess|Aus dem Vierfüßler den Po zu den Fersen schieben und wieder nach vorn kommen.
rk4|Kobra|ruecken|cobra|d|bauch,unterer_ruecken|Bauchlage, Hände neben der Brust. Brustbein nach vorn oben, die Hüfte bleibt unten.
rk5|Sphinx|ruecken|sphinx|h|bauch,unterer_ruecken|Auf die Unterarme stützen, Brust offen, Po locker. Nur so hoch, wie es gut tut.
rk6|Brustwirbelsäule aufdrehen|ruecken|quadRot|d s|ruecken,schultern|Vierfüßler, eine Hand an den Hinterkopf oder nach oben. Ellbogen und Blick zur Decke drehen.
rk7|Buch öffnen|ruecken|bookOpen|d s|brust,ruecken|Seitlage, Knie gebeugt. Den oberen Arm in großem Bogen nach hinten öffnen, Blick geht mit.
rk8|Drehung im Stand|ruecken|torsoTwist|d b|bauch,ruecken|Locker von links nach rechts drehen, die Arme schwingen mit. Die Hüfte darf leicht folgen.
rk9|Handtuch-Drehung|ruecken|towelTwist|d t b|bauch,ruecken|Handtuch vor der Brust auf Zug, Oberkörper langsam nach links und rechts drehen.
rk10|Seitbeuge|ruecken|sideBend|h s b|bauch,ruecken|Einen Arm über den Kopf, lang zur Seite ziehen. Beide Füße bleiben fest am Boden.
rk11|Seitbeuge im Wechsel|ruecken|sideBendBoth|d b|bauch,ruecken|Beide Arme oben, fließend von einer Seite zur anderen.
rk12|Wirbel für Wirbel abrollen|ruecken|rollDown|d b|unterer_ruecken,beinbeuger|Kinn zur Brust, langsam nach unten rollen, Arme hängen. Ebenso langsam wieder hoch.
rk13|Knie zur Brust|ruecken|kneeChest|h s|unterer_ruecken,gesaess|Rückenlage, ein Knie heranziehen, das andere Bein bleibt lang.
rk14|Beide Knie zur Brust|ruecken|kneesChest|d|unterer_ruecken,gesaess|Knie umfassen, sanft vor und zurück oder seitlich wiegen.
rk15|Becken kippen|ruecken|pelvicTilt|d|bauch,unterer_ruecken|Rückenlage, unteren Rücken in den Boden drücken, dann lösen. Klein und kontrolliert.
rk16|Drehung im Sitzen|ruecken|sitTwist|h s b|ruecken,bauch|Aufrecht sitzen, zur Seite drehen, Hand ans Knie. Bei jedem Ausatmen etwas weiter.
rk17|Seitbeuge im Sitzen|ruecken|sitSide|h s|bauch,ruecken|Eine Hand am Boden, den anderen Arm über den Kopf ziehen. Der Po bleibt unten.
rk18|Schulterbrücke rollen|ruecken|bridge|d|gesaess,unterer_ruecken|Wirbel für Wirbel in die Brücke rollen und genauso langsam ablegen.
rk19|Diagonal strecken|ruecken|birddog|d|unterer_ruecken,gesaess|Vierfüßler, Arm und Gegenbein lang machen, 2 Sekunden halten, Seite wechseln.
rk20|Scheibenwischer|ruecken|wiper|d|bauch,unterer_ruecken|Rückenlage oder Sitz, Füße weit aufstellen. Beide Knie langsam nach links und rechts sinken lassen.
hf1|Hüftbeuger-Dehnung|huefte|hipFlexor|h s|quadrizeps|Halb kniend, Po anspannen und das Becken nach vorn schieben. Kein Hohlkreuz.
hf2|Hüftbeuger mit Armzug|huefte|hipFlexorReach|d s|quadrizeps,bauch|Aus dem Halbkniestand nach vorn schieben und beide Arme lang nach oben strecken.
hf3|Hüftbeuger an der Wand|huefte|couch|h s w|quadrizeps|Hinteren Fuß an die Wand, Oberkörper langsam aufrichten. Unter das Knie etwas Weiches legen.
hf4|Taube|huefte|pigeon|h s|gesaess|Vorderes Schienbein quer ablegen, hinteres Bein lang. Oberkörper nach vorn sinken lassen.
hf5|90/90-Wechsel|huefte|ninety|d|gesaess,adduktoren|Sitzend beide Knie im 90°-Winkel, Knie auf die andere Seite kippen. Die Hände stützen.
hf6|Schmetterling|huefte|butterfly|d|adduktoren|Fußsohlen aneinander, Rücken lang. Knie sanft wippen – ohne Druck.
hf7|Schmetterling halten|huefte|butterfly|h|adduktoren|Fußsohlen aneinander, aus der Hüfte leicht nach vorn. Ruhig atmen.
hf8|Frosch|huefte|frog|h|adduktoren|Knie weit auseinander, Unterarme oder Hände auf den Boden. Hüfte langsam nach hinten schieben.
hf9|Hüftkreise|huefte|hipCircle|d b|gesaess,bauch|Hände in die Hüfte, große Kreise. Nach der Hälfte die Richtung wechseln.
hf10|Hüfttor öffnen|huefte|gateOpen|d s b|gesaess,adduktoren|Knie anheben und nach außen führen, wieder absetzen. Das Standbein bleibt ruhig.
hf11|Beinpendel|huefte|legSwing|d s w|beinbeuger,quadrizeps|An der Wand abstützen, Bein locker vor und zurück schwingen. Der Oberkörper bleibt ruhig.
hf12|Tiefe Hocke halten|huefte|deepSquat|h|quadrizeps,adduktoren|So tief wie möglich hocken, Fersen am Boden. Mit den Ellbogen die Knie sanft nach außen drücken.
hf13|Hocke mit Armzug|huefte|squatReach|d|adduktoren,ruecken|In der tiefen Hocke im Wechsel einen Arm zur Decke strecken, Blick folgt.
hf14|Kosaken-Wechsel|huefte|cossack|d|adduktoren,quadrizeps|Breiter Stand, langsam von einer Seite zur anderen. Das andere Bein bleibt lang.
hf15|Großer Ausfallschritt mit Drehung|huefte|greatest|d s|quadrizeps,ruecken|Weiter Schritt, Hand neben den Fuß, den anderen Arm zur Decke drehen.
hf16|Fersensitz-Schaukel breit|huefte|childRock|d|adduktoren,gesaess|Knie weit auseinander, Po Richtung Fersen schieben und wieder vor.
hf17|Knie hoch & halten|huefte|balance|h s b|gesaess,quadrizeps|Auf einem Bein stehen, das andere Knie auf Hüfthöhe. Lang und ruhig bleiben.
hf18|Grätsche seitlich|huefte|straddle|h s|adduktoren,beinbeuger|Beine weit, Oberkörper seitlich über ein Bein neigen. Der Rücken bleibt lang.
be1|Vorbeuge im Stand|beine|forwardFold|h b|beinbeuger|Aus der Hüfte nach vorn sinken, Knie dürfen weich sein. Der Kopf hängt.
be2|Vorbeuge im Sitzen|beine|seatFold|h|beinbeuger,unterer_ruecken|Beine lang, aus der Hüfte nach vorn ziehen. Lieber gerader Rücken als weite Hände.
be3|Beinrückseite mit Handtuch|beine|hamTowel|h s t|beinbeuger|Rückenlage, Handtuch um den Fuß. Das gestreckte Bein langsam heranziehen.
be4|Halber Spagat|beine|halfSplit|h s|beinbeuger|Aus dem Halbkniestand die Hüfte nach hinten schieben, das vordere Bein strecken.
be5|Vorderseite Oberschenkel|beine|quadStand|h s b|quadrizeps|Fuß zum Po ziehen, Knie zeigen nach unten, Hüfte leicht vor. Bei Bedarf festhalten.
be6|Herabschauender Hund|beine|downdog|d|beinbeuger,waden|Hüfte hoch und nach hinten, abwechselnd eine Ferse Richtung Boden treten.
be7|Hund zu Kobra|beine|dogCobra|d|beinbeuger,bauch|Aus dem Hund nach vorn gleiten, Hüfte senken, Brust öffnen – und zurück.
be8|Beinpendel seitlich|beine|legOut|d s w|gesaess,adduktoren|Bein locker nach außen und zurück führen, Hüfte bleibt gerade.
be9|Raupe|beine|inchworm|d|beinbeuger,bauch|Vorbeugen, mit den Händen in den Stütz laufen, die Füße hinterher bzw. zurück.
be10|Hüftbeuge mit geradem Rücken|beine|hinge|d b|beinbeuger,unterer_ruecken|Po nach hinten schieben, Rücken gerade, bis du die Beinrückseite spürst.
be11|Standwaage|beine|hinge1|d s|beinbeuger,gesaess|Auf einem Bein nach vorn kippen, das andere Bein nach hinten lang machen.
be12|Seitlicher Ausfallschritt|beine|sideLunge|d|adduktoren,quadrizeps|Weit zur Seite, ein Knie beugen, das andere Bein lang. Im Wechsel.
be13|Marschieren mit hohen Knien|beine|march|d b|quadrizeps,bauch|Langsam auf der Stelle, Knie auf Hüfthöhe, die Arme gehen mit.
be14|Beinrückseite dynamisch|beine|hamTowel|d s|beinbeuger|Rückenlage, Oberschenkel halten und das Knie strecken und beugen.
fs1|Wadendehnung an der Wand|fuss|calfWall|h s w|waden|Hinteres Bein gestreckt, Ferse fest am Boden, Hüfte nach vorn.
fs2|Knie zur Wand|fuss|ankleWall|d s w|waden|Fuß flach, Knie über die Zehen Richtung Wand schieben. Die Ferse bleibt unten.
fs3|Knöchelkreise|fuss|ankleCircle|d s b|waden|Fuß anheben und große Kreise mit dem Knöchel zeichnen, beide Richtungen.
fs4|Fersen heben & senken|fuss|calf|d b|waden|Langsam auf die Zehenspitzen, oben 1 Sekunde halten, langsam ab.
fs5|Einbeinstand|fuss|balance|h s b|waden,gesaess|Barfuß auf einem Bein, das Fußgewölbe leicht aufrichten. Blick auf einen Punkt.
fs6|Wade treten im Hund|fuss|downdog|d|waden|Im herabschauenden Hund die Fersen im Wechsel nach unten treten.
fs7|Zehen spreizen|fuss|calf|d b|waden|Im Stand die Zehen anheben, weit spreizen und nacheinander ablegen.
fs8|Schienbein-Dehnung kniend|fuss|childRock|d|waden,quadrizeps|Fußrücken flach, Po langsam Richtung Fersen senken. Nur bis zum angenehmen Zug.
ha1|Handgelenke kreisen|hand|wristCircle|d b|unterarme|Hände locker zur Faust, langsam in beide Richtungen kreisen.
ha2|Handgelenk beugen|hand|wristFlex|h s b|unterarme|Arm strecken, Handrücken mit der anderen Hand zu dir ziehen.
ha3|Handgelenk strecken|hand|wristFlex|h s b|unterarme|Arm strecken, Finger mit der anderen Hand sanft nach hinten ziehen.
ha4|Handstütz-Schaukel|hand|wristRock|d|unterarme|Vierfüßler, Finger zeigen nach vorn. Gewicht langsam über die Hände schieben.
ha5|Finger spreizen & Faust|hand|wristCircle|d b|unterarme|Finger weit spreizen, 2 Sekunden halten, feste Faust. Ideal nach viel Tippen.
ha6|Handtuch wringen|hand|towelTwist|d t b|unterarme|Handtuch fest greifen und wie beim Auswringen gegeneinander drehen.
gz1|Bauchatmung|ganz|breath|h b|bauch|Eine Hand auf den Bauch. 4 Sekunden ein, 6 Sekunden aus. Die Schultern bleiben ruhig.
gz2|Tiefe Hocke zu Stand|ganz|squatReach|d|beinbeuger,adduktoren|In die Hocke, Hände an die Füße, Beine strecken, wieder tief – ganz fließend.
gz3|Lang machen|ganz|overheadReach|d b|ruecken,schultern|Auf die Zehenspitzen, Arme zur Decke, einatmen. Ausatmen und lösen.
gz4|Ausfallschritt & Arme hoch|ganz|hipFlexorReach|d s|quadrizeps,schultern|Tiefer Ausfallschritt, Arme nach oben, lang bleiben und zurück.
gz5|Kniebeuge langsam|ganz|squat|d b|quadrizeps,gesaess|3 Sekunden runter, 1 Sekunde halten, locker hoch. So tief, wie es sauber geht.
gz6|Ausschütteln|ganz|hipCircle|d b|ganzkoerper|Arme und Beine locker ausschütteln, die Hüfte kreisen, tief atmen.
gz7|Beinheben & Atmen|ganz|legraise|d|beinbeuger,bauch|Rückenlage, Beine langsam nach oben und kontrolliert ab. Der untere Rücken bleibt am Boden.
gz8|Entspannt liegen|ganz|roll|h|ganzkoerper|Rückenlage, Beine angewinkelt oder auf einem Stuhl. Alles sinken lassen, lange ausatmen.
gz9|Hampelmann ohne Sprung|ganz|jackLow|d b|ganzkoerper|Abwechselnd zur Seite tippen und die Arme öffnen. Macht warm, bleibt leise.
gz10|Boxen in der Luft|ganz|shadowBox|d b|schultern,bauch|Locker abwechselnd nach vorn schlagen, die Hüfte dreht mit. Knie weich.
gz11|Langsamer Bergsteiger|ganz|mountainSlow|d|bauch,quadrizeps|Im Stütz ein Knie langsam nach vorn, kurz halten, wechseln.
`;

// Eigengewicht: id|Name|Bereich|Figur|Stufe 1–3|Merkmale|Muskeln|Anleitung – s = je Seite, l = leise, j = Sprung, w = Wand/Stuhl, t = Handtuch
const H = `
h1|Kniebeugen|beine|squat|1|l|quadrizeps,gesaess|Hüfte nach hinten unten, Knie folgen den Zehen, Fersen bleiben am Boden.
h2|Kniebeugen auf den Stuhl|beine|chairSquat|1|l w|quadrizeps,gesaess|Langsam setzen, kurz antippen, ohne Schwung aufstehen.
h3|Kniebeugen mit Puls|beine|squatPulse|2|l|quadrizeps,gesaess|Unten bleiben und kleine Bewegungen machen. Brust bleibt oben.
h4|Sprungkniebeugen|beine|squatJump|3|j|quadrizeps,waden|Explosiv hoch, leise und weich landen.
h5|Wandsitz|beine|wallsit|1|l w|quadrizeps|Rücken an die Wand, Knie etwa im rechten Winkel, ruhig atmen.
h6|Ausfallschritte rückwärts|beine|lungeBack|1|l|quadrizeps,gesaess|Schritt zurück, hinteres Knie Richtung Boden, über die vordere Ferse hoch. Im Wechsel.
h7|Ausfallschritte|beine|lunge|2|l|quadrizeps,gesaess|Großer Schritt, Oberkörper aufrecht, im Wechsel.
h8|Sumo-Kniebeugen|beine|sumo|1|l|adduktoren,gesaess|Breiter Stand, Zehen nach außen, gerade nach unten.
h9|Seitliche Ausfallschritte|beine|sideLunge|2|l|adduktoren,quadrizeps|Weit zur Seite, Hüfte nach hinten, das andere Bein bleibt lang.
h10|Kosaken-Kniebeugen|beine|cossack|3|l|adduktoren,quadrizeps|Tief auf eine Seite, dann fließend zur anderen.
h11|Wadenheben|beine|calf|1|l|waden|Hoch auf die Zehenspitzen, oben halten, langsam ab.
h12|Treppensteiger auf den Stuhl|beine|stepUp|2|w|quadrizeps,gesaess|Auf einen stabilen Tritt oder eine Stufe steigen, im Wechsel. Kein wackliger Stuhl.
p1|Schulterbrücke|po|bridge|1|l|gesaess,beinbeuger|Fersen drücken, Po oben fest anspannen, langsam ab.
p2|Schulterbrücke einbeinig|po|bridge1|3|l s|gesaess,beinbeuger|Ein Bein lang, das Becken bleibt gerade.
p3|Schulterbrücke halten|po|bridgeHold|1|l|gesaess,beinbeuger|Oben bleiben, Po fest, Rippen unten.
p4|Eselstritte|po|donkey|1|l s|gesaess|Vierfüßler, Fuß zur Decke drücken, Rücken bleibt ruhig.
p5|Bein nach hinten strecken|po|kickback|1|l s|gesaess|Bein lang nach hinten, kurz halten, nicht ins Hohlkreuz.
p6|Seitliches Beinheben|po|sideLeg|1|l s|gesaess|Seitlage, das obere Bein gestreckt heben, Zehen zeigen nach vorn.
p7|Beinheben seitlich im Stand|po|legOut|1|l s|gesaess|Standbein fest, Bein kontrolliert zur Seite.
p8|Standwaage|po|hinge1|2|l s|beinbeuger,gesaess|Auf einem Bein nach vorn kippen, Hüfte bleibt gerade.
p9|Hüftbeuge|po|hinge|1|l|beinbeuger,gesaess|Po nach hinten, Rücken gerade, mit Kraft aus dem Po hoch.
d1|Liegestütze an der Wand|druck|wallPush|1|l w|brust,trizeps|Körper eine Linie, Brust zur Wand, kräftig wegdrücken.
d2|Liegestütze auf Knien|druck|kneePush|1|l|brust,trizeps|Von den Knien bis zum Kopf eine Linie, Ellbogen etwa 45°.
d3|Liegestütze erhöht|druck|inclinePush|2|l w|brust,trizeps|Hände auf einer stabilen Kante, Bauch fest.
d4|Liegestütze|druck|pushup|3|l|brust,trizeps,schultern|Brust kontrolliert zum Boden, kraftvoll hoch.
d5|Dips am Stuhl|druck|dip|2|l w|trizeps,brust|Hände an der stabilen Kante, Ellbogen nach hinten, Schultern tief.
d6|Pike-Liegestütze|druck|pike|3|l|schultern,trizeps|Hüfte hoch, Kopf Richtung Boden, über die Schultern drücken.
d7|Schultertippen|druck|shoulderTap|2|l|schultern,bauch|Im Stütz abwechselnd die Schulter antippen, Hüfte bleibt ruhig.
d8|Boxen|druck|shadowBox|1|l|schultern,bauch|Schnelle, lockere Schläge, Bauch fest, Knie weich.
r1|Superman|rueck|superman|1|l|unterer_ruecken,gesaess|Arme und Beine leicht anheben, 2 Sekunden halten.
r2|Schwimmer|rueck|swimmer|2|l|unterer_ruecken,ruecken|Bauchlage, Arme und Beine im Wechsel paddeln.
r3|Y-Zug in Bauchlage|rueck|ypull|1|l|ruecken,schultern|Arme vorn, Ellbogen zu den Rippen ziehen, Schulterblätter zusammen.
r4|Diagonal strecken|rueck|birddog|1|l|unterer_ruecken,gesaess|Arm und Gegenbein lang, 2 Sekunden halten, wechseln.
r5|Handtuch-Rudern|rueck|towelRow|1|l t|ruecken,bizeps|Vorgebeugt, Handtuch kräftig auseinanderziehen und zum Bauch rudern.
r6|Handtuch-Zug|rueck|towelPull|1|l t|ruecken,schultern|Handtuch auf voller Spannung vor die Brust ziehen, wieder hoch.
c1|Unterarmstütz|core|plank|1|l|bauch|Ellbogen unter den Schultern, Bauch und Po fest, ruhig atmen.
c2|Stütz-Schaukel|core|plankSaw|2|l|bauch,schultern|Im Unterarmstütz den ganzen Körper vor und zurück schieben.
c3|Seitstütz|core|sidePlank|2|l s|bauch|Hüfte hoch, Körper lang. Leichter: unteres Knie ablegen.
c4|Seitstütz mit Hüftheben|core|sidePlankDip|3|l s|bauch|Hüfte langsam senken und wieder hochdrücken.
c5|Bergsteiger|core|mountain|2|j|bauch,quadrizeps|Schnelle Knie im Stütz, die Hüfte bleibt tief.
c6|Langsamer Bergsteiger|core|mountainSlow|1|l|bauch,quadrizeps|Knie langsam nach vorn, kurz halten, wechseln.
c7|Käfer|core|deadbug|1|l|bauch|Rücken am Boden, Arm und Gegenbein langsam ablassen.
c8|Crunches|core|crunch|1|l|bauch|Oberkörper einrollen, nicht am Kopf ziehen.
c9|Sit-ups|core|situp|3|l|bauch|Kontrolliert hoch, langsam abrollen.
c10|Fahrrad-Crunches|core|bicycle|2|l|bauch|Ellbogen Richtung Gegenknie, langsam und sauber.
c11|Beinheben|core|legraise|2|l|bauch|Beine langsam senken, der untere Rücken bleibt am Boden.
c12|Scherenschlag|core|scissor|2|l|bauch|Kleine, schnelle Wechsel, Rücken in den Boden drücken.
c13|Umgekehrte Crunches|core|revCrunch|2|l|bauch|Becken einrollen, Knie Richtung Brust.
c14|Hohlkörper halten|core|hollow|3|l|bauch|Schultern und Beine leicht hoch, unterer Rücken fest am Boden.
c15|Russische Drehung|core|twist|2|l|bauch|Zurücklehnen, Oberkörper von Seite zu Seite drehen.
c16|Bärenstand mit Tippen|core|bear|2|l|bauch,schultern|Knie knapp über dem Boden, abwechselnd eine Hand anheben.
k1|Hampelmänner|cardio|jack|2|j|ganzkoerper|Locker federn, Arme ganz nach oben.
k2|Hampelmann ohne Sprung|cardio|jackLow|1|l|ganzkoerper|Zur Seite tippen, Arme öffnen, zügiges Tempo.
k3|Knie hoch|cardio|highKnees|2|j|quadrizeps,bauch|Schnell auf der Stelle, Knie auf Hüfthöhe.
k4|Marschieren|cardio|march|1|l|quadrizeps,bauch|Kräftig auf der Stelle, Arme arbeiten mit.
k5|Anfersen|cardio|buttKick|1|j|beinbeuger,waden|Fersen Richtung Po, locker auf dem Vorfuß.
k6|Eisläufer|cardio|skater|2|j|gesaess,quadrizeps|Seitlich von Bein zu Bein, weich landen.
k7|Burpees|cardio|burpee|3|j|ganzkoerper|Hände auf den Boden, Beine zurück, vor und hoch. Tempo nach Gefühl.
k8|Raupe|cardio|inchworm|1|l|bauch,beinbeuger|Mit den Händen in den Stütz laufen und zurück.
k9|Boxen & Knie|cardio|shadowBox|1|l|schultern,bauch|Schnelle Schläge, dazwischen ein Knie hoch.
`;
// Beckenboden: eigene Liste, gehört nur zum gleichnamigen Programm (nicht in Suche und Zufallsrunden)
const B = `
bb1|Kurz anspannen|becken|pelvicTilt|d|bauch|Rückenlage, Knie angewinkelt. Beckenboden nach innen oben ziehen, als wolltest du Wasser halten. Bauch und Po bleiben locker.
bb2|Lang halten|becken|breath|d b|bauch|Aufrecht sitzen. Sanft nach innen oben ziehen, weiteratmen, danach genauso lange ganz loslassen.
bb3|Brücke mit Beckenboden|becken|bridge|d|gesaess,bauch|Erst anspannen, dann das Becken heben. Oben ruhig atmen, unten ganz loslassen.
bb4|Vierfüßler mit Beckenboden|becken|catcow|d|bauch|Beim Rundwerden ausatmen und anspannen, beim Zurückkommen loslassen.
bb5|Aufstehen mit Beckenboden|becken|chairSquat|d b w|quadrizeps,gesaess|Anspannen und ausatmen, dann aufstehen. Beim Hinsetzen loslassen. Hilft später beim Heben und Tragen.
bb6|Im Stand anspannen|becken|calf|d b|waden,bauch|Beim Hochgehen auf die Zehenspitzen anspannen, unten loslassen. Ruhig weiteratmen.
`;
const parse = (txt, home) => txt.trim().split('\n').map((l) => {
  const p = l.split('|');
  const [id, name, area, fig] = p, m = (home ? p[6] : p[5]).split(','), fl = (home ? p[5] : p[4]).split(' ');
  return { id, name, area, p: fig, lvl: home ? +p[4] : 1, hold: !home && fl.includes('h'), side: fl.includes('s'), towel: fl.includes('t'), desk: fl.includes('b'), quiet: home ? !fl.includes('j') : true, prop: fl.includes('w'), muscle: m[0], secondary: m.slice(1), text: home ? p[7] : p[6], mob: !home };
});
export const MOBILITY = parse(M, false);
export const HOME = parse(H, true);
const BY = new Map([...MOBILITY, ...HOME, ...parse(B, false)].map((x) => [x.id, x]));
export const move = (id) => BY.get(id);

/* ---------- Programme ---------- */
// slots: Bereiche des Hauptteils (Reihenfolge = Tag); Mobilitätsprogramme: areas je Tag
export const PROGRAMS = {
  ganz: { name: 'Ganzkörper', icon: '🔥', color: '#E0762C', desc: 'Kraft, Kreislauf und Rumpf im Wechsel. Der Allrounder.', slots: ['cardio', 'beine', 'druck', 'core', 'po', 'rueck', 'cardio', 'beine', 'core'], rest: ['huefte', 'ruecken', 'schultern'] },
  core: { name: 'Bauch & Core', icon: '⚡', color: '#D9A43B', desc: 'Starke Mitte – vorne, seitlich und hinten.', slots: ['cardio', 'core', 'core', 'rueck', 'core', 'po', 'core', 'cardio', 'core'], rest: ['ruecken', 'huefte'] },
  beine: { name: 'Beine & Po', icon: '🍑', color: '#D8577F', desc: 'Kniebeugen, Brücken, Ausfallschritte – mit Rumpf dazwischen.', slots: ['cardio', 'beine', 'po', 'beine', 'core', 'po', 'beine', 'po', 'core'], rest: ['huefte', 'beine'] },
  ober: { name: 'Oberkörper', icon: '💪', color: '#3B82F6', desc: 'Brust, Arme, Schultern und Rücken – ein Handtuch genügt.', slots: ['cardio', 'druck', 'rueck', 'core', 'druck', 'rueck', 'core', 'druck', 'rueck'], rest: ['schultern', 'ruecken', 'nacken'] },
  sanft: { name: 'Sanfter Einstieg', icon: '🌱', color: '#3FA96B', desc: 'Ohne Sprünge, leise, gelenkschonend. Gut nach einer Pause.', soft: true, slots: ['cardio', 'beine', 'druck', 'po', 'core', 'rueck', 'cardio', 'beine', 'po'], rest: ['ruecken', 'huefte', 'schultern'] },
  mob: { name: 'Beweglich', icon: '🧘', color: '#22A6A0', desc: 'Jeden Tag ein anderer Schwerpunkt, vom Nacken bis zu den Füßen.', mobility: true, areas: [['huefte', 'beine'], ['schultern', 'nacken'], ['ruecken', 'ganz'], ['beine', 'fuss'], ['huefte', 'ruecken'], ['schultern', 'hand', 'nacken'], ['ganz', 'ruecken', 'huefte']] },
  boden: { name: 'Beckenboden', icon: '🌸', color: '#B0709A', desc: 'Rund 8 ruhige Minuten mit Taktansage. Für Frauen und Männer.', mobility: true, floor: true, note: 'Kurz und lang anspannen, dann ganz loslassen. Die Haltezeit wächst jede Woche bis höchstens 10 Sekunden. In der Schwangerschaft, nach einer Geburt oder bei Beschwerden am besten mit Physiotherapie.' },
  buero: { name: 'Schreibtisch-Pause', icon: '🪑', color: '#7A8CA5', desc: 'Nacken, Schultern, Handgelenke. Im Stehen oder Sitzen, ohne Matte.', mobility: true, desk: true, areas: [['nacken', 'schultern'], ['hand', 'ruecken', 'nacken'], ['schultern', 'huefte'], ['ruecken', 'beine', 'fuss']] },
};
/** 100er-Challenge: eine Bewegung, viele kleine Portionen über den Tag */
export const HUNDREDS = ['sh1', 'rk1', 'gz5', 'sh7', 'hf9', 'fs4', 'rk8', 'sh4', 'p1', 'd2', 'hf5', 'nk4'];

export const LEVELS = [['Leicht', 'mehr Pause'], ['Mittel', 'ausgewogen'], ['Schwer', 'kaum Pause']];
export const isRest = (key, day) => !PROGRAMS[key]?.mobility && day % 4 === 0 && day !== 28;

/** Tagesplan: Liste von Abschnitten {id, sec, rest, part}. Gleicher Tag = gleicher Plan (auf allen Geräten). */
export function dayPlan(key, day, level = 1, skip = []) {
  const no = new Set(skip), ok = (x) => !no.has(x.id);
  const P = PROGRAMS[key];
  const out = [], used = new Set();
  const pick = (pool, n) => { for (const strict of [true, false]) for (let i = 0; i < pool.length; i++) { const x = pool[(n + i) % pool.length]; if (!used.has(x.id) && (!strict || !used.has(x.p))) { used.add(x.id); used.add(x.p); return x; } } return pool[n % pool.length]; };
  const mob = (areas, n, sec, part, seed) => {
    const pools = areas.map((a) => MOBILITY.filter((x) => x.area === a && ok(x) && (!P.desk || x.desk))).filter((l) => l.length);
    if (!pools.length) pools.push(MOBILITY.filter((x) => x.area === areas[0]));
    for (let i = 0; i < n; i++) { const pool = pools[i % pools.length], x = pick(pool, seed + Math.floor(i / pools.length) * 3 + i); out.push({ id: x.id, sec: x.side ? Math.max(40, sec) : sec, rest: 6, part }); }
  };
  if (P.floor) {
    const hold = Math.min(10, [3, 5, 6][level] + Math.min(4, Math.floor((day - 1) / 7)) * (level ? 2 : 1)), reps = hold > 6 ? 5 : 7;
    const add = (id, sec, part, pulse) => out.push({ id, sec, rest: 6, part, ...(pulse ? { pulse } : {}) });
    const var2 = [['bb3', 'bb4'], ['bb5', 'bb3'], ['bb4', 'bb6'], ['bb3', 'bb5']][(day - 1) % 4];
    add('gz1', 40, 'Ankommen'); add('bb1', 40, 'Kurz', [2, 2]); add('bb2', hold * 2 * reps, 'Lang', [hold, hold]);
    add('rk15', 40, 'Lockern'); var2.forEach((id) => add(id, 48, 'In Bewegung', [3, 3]));
    add('bb1', 40, 'Kurz', [2, 2]); add(day % 2 ? 'rk2' : 'hf6', 40, 'Lockern'); add('gz1', 40, 'Runterkommen');
    out[out.length - 1].rest = 0;
    return out;
  }
  if (P.mobility) {
    const sec = [35, 42, 50][level], n = P.desk ? 7 : [12, 12, 11][level];
    mob(P.areas[(day - 1) % P.areas.length], n - 1, sec, 'Mobilität', day * 2);
    out.push({ id: 'gz1', sec: 30, rest: 0, part: 'Runterkommen' });
    return out;
  }
  if (isRest(key, day)) { // Erholungstag: nur bewegen
    mob(P.rest, 8, [35, 40, 45][level], 'Erholung', day);
    out.push({ id: 'gz1', sec: 40, rest: 0, part: 'Runterkommen' });
    return out;
  }
  const week = Math.min(3, Math.floor((day - 1) / 7));
  const work = [25, 30, 35][level] + week * 2, rest = 45 - work; // Abschnitt bleibt 45 s – nur der Arbeitsanteil wächst
  const warm = ['gz9', 'hf9', 'sh3', 'be13', 'rk8', 'gz5', 'sh6'];
  for (let i = 0; i < 3; i++) out.push({ id: warm[(day + i * 2) % warm.length], sec: 30, rest: 5, part: 'Aufwärmen' });
  out.forEach((o) => { used.add(o.id); used.add(move(o.id).p); });
  const max = P.soft ? 1 : level + 1 + (level < 2 && week >= 2 ? 1 : 0), min = P.soft ? 1 : level === 2 ? 2 : 1;
  P.slots.forEach((area, i) => {
    let pool = HOME.filter((x) => x.area === area && x.lvl <= max && (!P.soft || x.quiet));
    const hard = pool.filter((x) => x.lvl >= min);
    if (hard.length >= 2) pool = hard;
    if (pool.some(ok)) pool = pool.filter(ok);
    const x = pick(pool, day * 2 + i);
    out.push({ id: x.id, sec: work, rest, part: 'Training' });
  });
  const cool = ['rk2', 'hf1', 'be1', 'hf4', 'sh11', 'be2', 'rk13'];
  for (let i = 0; i < 2; i++) out.push({ id: cool[(day + i * 3) % cool.length], sec: 40, rest: 5, part: 'Dehnen' });
  out[out.length - 1].rest = 0;
  return out;
}
/** Eigenes Programm: gewählte Bereiche + Minuten. Kraft und Mobilität gewählt = im Wechsel, nur Kraft = jeder vierte Tag Erholung. */
export const OWN = { cardio: 'Ausdauer', beine: 'Beine', po: 'Po', core: 'Bauch', druck: 'Brust & Arme', rueck: 'Rücken' };
export function ownKind(mix, day) {
  const f = mix.some((x) => x[0] === 'k'), m = mix.some((x) => x[0] === 'm');
  return !f ? 'mob' : m ? (day % 2 ? 'kraft' : 'mob') : day % 4 === 0 ? 'rest' : 'kraft';
}
export function ownPlan(mix, min, day, level = 1, skip = []) {
  const kind = ownKind(mix, day), of = (c) => mix.filter((x) => x[0] === c).map((x) => x.slice(2));
  if (kind !== 'kraft') return quickPlan(kind === 'rest' ? ['huefte', 'ruecken', 'schultern'] : of('m'), kind === 'rest' ? Math.min(6, min) : min, day * 2, skip);
  const ok = (x) => !skip.includes(x.id), used = new Set(), out = [], areas = of('k');
  const week = Math.min(3, Math.floor((day - 1) / 7)), work = [25, 30, 35][level] + week * 2;
  const warm = ['gz9', 'hf9', 'sh3', 'be13', 'rk8', 'gz5', 'sh6'], cool = ['rk2', 'hf1', 'be1', 'hf4', 'sh11', 'be2', 'rk13'];
  const nw = min > 5 ? 3 : 2, nc = min > 5 ? 2 : 1, n = Math.max(3, Math.round((min * 60 - nw * 35 - nc * 45) / 45));
  for (let i = 0; i < nw; i++) out.push({ id: warm[(day + i * 2) % 7], sec: 30, rest: 5, part: 'Aufwärmen' });
  for (let i = 0; i < n; i++) {
    const all = HOME.filter((x) => x.area === areas[(i + day) % areas.length]);
    let pool = all.filter((x) => x.lvl <= level + 1 && ok(x));
    if (!pool.length) pool = all;
    const start = day * 2 + i, turn = [...pool.keys()].map((j) => pool[(start + j) % pool.length]);
    const last = out[out.length - 1]?.id, x = turn.find((y) => !used.has(y.id)) || turn.find((y) => y.id !== last) || turn[0];
    used.add(x.id); out.push({ id: x.id, sec: work, rest: 45 - work, part: 'Training' });
  }
  for (let i = 0; i < nc; i++) out.push({ id: cool[(day + i * 3) % 7], sec: 40, rest: 5, part: 'Dehnen' });
  out[out.length - 1].rest = 0;
  return out;
}
/** Einzelne Einheit ohne Programm: Bereiche + Minuten */
export function quickPlan(areas, min, seed = 0, skip = []) {
  const pools = areas.map((a) => MOBILITY.filter((x) => x.area === a && !skip.includes(x.id))).filter((l) => l.length);
  const n = Math.max(3, Math.round((min * 60 - 30) / 50)), out = [], used = new Set();
  for (let i = 0; i < n && pools.length; i++) {
    const pool = pools[i % pools.length];
    const x = [...pool.keys()].map((j) => pool[(seed + j * 3 + i) % pool.length]).find((y) => !used.has(y.id)) || pool.find((y) => !used.has(y.id)) || pool[i % pool.length];
    used.add(x.id); out.push({ id: x.id, sec: 44, rest: 6, part: 'Mobilität' });
  }
  out.push({ id: 'gz1', sec: 30, rest: 0, part: 'Runterkommen' });
  return out;
}
export const planSec = (pl) => pl.reduce((a, s) => a + s.sec + s.rest, 0);
/** 100er-Challenge: Tagesziel steigt in Etappen auf 100 */
export const hundredGoal = (day, level = 1) => Math.min(100, [30, 50, 80][level] + Math.floor((day - 1) / 3) * [8, 6, 5][level]) - (Math.min(100, [30, 50, 80][level] + Math.floor((day - 1) / 3) * [8, 6, 5][level]) % 5);
