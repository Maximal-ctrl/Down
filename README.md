# Down – holt dich hoch

**Down** ist eine Fitness-App für dein Krafttraining. Sie läuft im Browser und lässt sich wie eine echte App auf den Home-Bildschirm legen. Sie ist kostenlos, funktioniert offline und braucht kein Konto. Deine Daten bleiben auf deinem Gerät.

## Installieren

1. Öffne die App-Adresse (GitHub Pages) auf deinem Handy.
2. **iPhone (Safari):** Tippe auf *Teilen* und dann auf *Zum Home-Bildschirm*.
   **Android (Chrome):** Öffne das Menü *⋮* und tippe auf *App installieren*.

## Design

Oldschool-Eisen statt Glas und Natur: warmes Eisen-Schwarz am Abend, Gym-Plakat-Papier am Tag (automatisch nach Uhrzeit oder fest). Messing als Standard-Akzent, Ochsenblut-Rot als Signal, kantige Karten, Körnung und Vignette. Überschriften in Anton und Oswald (beide unter SIL Open Font License, liegen in `fonts/`).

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
