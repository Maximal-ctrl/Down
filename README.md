# Down – holt dich hoch

**Down** ist eine Fitness-App für dein Krafttraining. Sie läuft im Browser und lässt sich wie eine echte App auf den Home-Bildschirm legen. Sie ist kostenlos, funktioniert offline und braucht kein Konto. Deine Daten bleiben auf deinem Gerät.

## Installieren

1. Öffne die App-Adresse (GitHub Pages) auf deinem Handy.
2. **iPhone (Safari):** Tippe auf *Teilen* und dann auf *Zum Home-Bildschirm*.
   **Android (Chrome):** Öffne das Menü *⋮* und tippe auf *App installieren*.

## Design

Oldschool-Eisen mit Natur: Berge, Tannenwald, Sonne und Mond in Gold- und Eisentönen. Der Himmel folgt der Uhrzeit (Morgen, Tag, Abend, Nacht), tagsüber hell wie Gym-Plakat-Papier, abends dunkel. Messing ist der Standard-Akzent, Ochsenblut-Rot das Signal. Überschriften in Anton und Oswald (SIL Open Font License, in `fonts/`).

## Neu in 4.3

- **Neues Titelbild** – goldene Stunde in den Bergen: aufgehende Sonne, Lichtstrahlen, Nebel, Tannen, Glut-Funken und ein „DOWN“-Schriftzug in poliertem Gold. Erscheint beim ersten Start und kurz beim Öffnen der App (Tippen überspringt).
- **Pause frei wählen** – Profil → Pause (oder im Training auf „Pause“ tippen): *Countdown*, *Frei* (nur eine mitlaufende Stoppuhr „Seit letztem Satz“, kein Signal) oder *Aus*.
- **Profilbilder** – Profil → aufs Bild tippen → Selfie oder Galerie. Freunde sehen es in der Rangliste und bei deinen Posts.

## Eigene Domain (GitHub Pages)

1. Domain bei einem Anbieter kaufen (z. B. INWX, IONOS, Strato, Namecheap, Cloudflare).
2. GitHub → Repo **Down** → *Settings → Pages → Custom domain* → Domain eintragen → *Save*.
3. Beim Domain-Anbieter im DNS eintragen:
   - **Subdomain** (z. B. `app.deinedomain.de`): `CNAME`  `app` → `maximal-ctrl.github.io`
   - **Hauptdomain** (`deinedomain.de`): vier `A`-Einträge für `@` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` und zusätzlich `CNAME`  `www` → `maximal-ctrl.github.io`
4. Warten, bis GitHub „DNS check successful“ zeigt, dann **Enforce HTTPS** anhaken.
5. Supabase → *Authentication → URL Configuration*: neue Adresse als *Site URL* und unter *Redirect URLs* eintragen.

Hinweis: Daten im Browser hängen an der Adresse. Auf der neuen Domain einloggen (Konto) oder vorher eine Sicherung exportieren und dort importieren. Die Home-Bildschirm-App einmal neu von der neuen Adresse hinzufügen.

## Neu in 4.2

- **kg oder lbs pro Übung** – im Training einfach auf die Spaltenüberschrift „KG ⇄“ tippen (oder ⋯ → Einheit), oder auf der Übungsseite umschalten. Die Einheit wird pro Übung gemerkt und mit dem Konto synchronisiert. Vorher-Werte, Vorschläge, Rekorde und der Scheiben-Rechner rechnen automatisch um; Volumen und Statistik bleiben in deiner Haupteinheit.

## Neu in 4.1

- **Natur-Hintergrund in Gold** – Landschaft und Tag-Nacht-Himmel sind zurück, passend zum Messing-Look.
- **Konto mit E-Mail & Passwort** – Daten liegen im Konto und auf allen Geräten. Down bleibt offline voll nutzbar; Änderungen werden beim nächsten Online-Moment hochgeladen und per Drei-Wege-Abgleich zusammengeführt (Löschungen bleiben gelöscht, nichts wird doppelt).
- **Freunde per Code** – mit Konto einfach den Freundescode eingeben. Rangliste, Stand und Posts kommen automatisch. Links ohne Konto funktionieren weiter.
- **Foto-Posts nach dem Training** – Foto aufnehmen oder hochladen, kurzer Text dazu. Erscheint im Kalender als Tagebuch und, mit Konto, im Feed deiner Freunde. Fotos werden verkleinert und offline zwischengespeichert.
- **Muskel-Zuordnung geprüft** – Grundübungen gegen gängige Kinesiologie-Quellen abgeglichen (z. B. Kreuzheben, Kniebeugen, Ausfallschritte, Face Pulls, aufrechtes Rudern, Swings, Carries).

## Konten einrichten (einmalig, kostenlos)

Down nutzt [Supabase](https://supabase.com) als Server – im kostenlosen Tarif reicht das für viele Nutzer.

1. Auf supabase.com ein Projekt anlegen.
2. Im Dashboard **SQL Editor** öffnen, den Inhalt von `supabase/schema.sql` einfügen und ausführen. Das legt Tabellen, Zugriffsschutz (jeder sieht nur Eigenes und das seiner Freunde) und den privaten Foto-Speicher an.
3. Unter **Project Settings → API** die *Project URL* und den *anon public key* kopieren und in `js/config.js` eintragen.
4. Unter **Authentication → URL Configuration** die Adresse deiner Down-Seite als *Site URL* eintragen (für Bestätigungs-Mails). Wer ohne Bestätigungs-Mail starten will, schaltet unter **Authentication → Providers → Email** „Confirm email“ aus.
5. Committen und veröffentlichen – fertig.

Ohne Eintrag in `js/config.js` läuft Down wie bisher rein lokal.

## Neu in 4.0

- **Neues Design** im Stil der goldenen Bodybuilding-Ära, mit neuem App-Icon (Hantelscheibe mit Messingring).
- **Über 1000 Übungen** – Varianten für Langhantel, Kurzhantel, Kabel, Maschine, Kettlebell, Band, Trap Bar, Landmine und mehr; die Liste lädt beim Scrollen nach.
- **Muskelanalyse mit 24 Einzelmuskeln** (obere Brust, seitliche/hintere Schulter, Brachialis, Sägezahn, mittlerer Gesäßmuskel …) mit Faserrichtung auf der Karte. In der Statistik gibt es drei Ansichten: Volumen (7 Tage), Erholung (jetzt) und Balance (Drücken:Ziehen, Quads:Beinbeuger, Vorne:Hinten, Schulter). Muskeln lassen sich antippen.
- **Neue Animationen**: schattierter Athlet mit Muskeln, die sich beim Anspannen aufhellen, echtem Hantel-Equipment, Tempo-Anzeige (Kraft ↑, Halten, Langsam ↓) und über 30 Bewegungsmustern.
- **Freunde-Tab**: Stand als Link teilen, Freunde per Link oder Code hinzufügen, Wochen-Rangliste, Aktivität mit Rekorden, Vergleich der großen Übungen. Ohne Konto und Server, Updates kommen über geteilte Links.
- **Schlichtere Menüs**: Startseite und Profil zeigen nur noch das Wichtigste. Das Profil erreichst du über deinen Avatar auf „Heute“.

## Neu in 3.0

- **Akzentfarbe frei wählbar** – 8 Farben oder eine eigene (Profil → Akzentfarbe).
- **Echter Tag-Nacht-Zyklus** – Himmel, Sonne und Mond folgen der Uhrzeit; tagsüber hell, nachts dunkel, damit alles lesbar bleibt. Optional Zeitraffer, immer Tag oder immer Nacht.
- **Muskelkarte, Ausführung & Animation** auf jeder Übungsseite.
- **Nach dem Training**: welche Muskeln wie stark trainiert wurden.
- **Statistik**: Muskelkarte der Woche mit Bewertung pro Muskel.
- **Startseite mit Biss**: Mindset des Tages, gebrochene Rekorde und „Rekord wartet“.
- **Ziele mit Frist** – z. B. 100 kg Bankdrücken in 90 Tagen, mit Plan pro Woche und Markierung im Kalender.

## Funktionen

- Trainingspläne mit Zielwerten und 8 Vorlagen (Push/Pull/Beine, Upper/Lower, Ganzkörper, Zuhause)
- Über 150 Übungen auf Deutsch, plus eigene Übungen
- Satz-Typen: Aufwärmsatz, Drop-Satz, Satz bis zum Versagen und einseitige Sätze (L/R)
- Die Werte vom letzten Mal erscheinen als Vorschlag. Ein Antippen übernimmt sie.
- Ein Ziel für heute, damit du das letzte Training übertriffst (progressive Überlastung)
- Supersätze, bei denen die Pause erst nach der letzten Übung startet
- Scheiben-Rechner für die Langhantel
- „Rückgängig“ nach dem Löschen von Sätzen oder Übungen
- Erinnerung an eine Sicherung und ein iPhone-Hinweis (Safari speichert getrennt von der App)
- Pausen-Timer mit Ton und Vibration, die Pause ist pro Übung einstellbar
- Der Bildschirm bleibt während des Trainings an
- Persönliche Rekorde mit Konfetti 🎉
- Vergangene Trainings bearbeiten oder nachtragen, z. B. einen vergessenen Satz
- Statistiken: Trainings und Volumen pro Woche, Sätze pro Muskel (Empfehlung 10–20), Körpergewicht
- Übungsdetails mit 1RM-Verlauf und Wiederholungs-Rechner
- Wochenziel mit Serie in Folge 🔥
- Training als Bild teilen
- Sicherung exportieren und importieren, helles und dunkles Design

## Technik

Reines HTML, CSS und JavaScript ohne Build-Schritt. Ein Service Worker macht die App offline verfügbar. Die Daten liegen im `localStorage`.
Lokal starten: `python3 -m http.server` und dann `http://localhost:8000` öffnen.
