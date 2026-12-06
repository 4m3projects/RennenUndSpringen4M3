# RennenUndSpringen4M3

Vor Änderungen den [gemeinsamen 4M3-Spielaufbau](https://github.com/4m3projects/4m3projects.github.io/blob/main/docs/4m3-projektstandard.md#11-gemeinsamer-spielaufbau) und [Brettspiel4M3](https://github.com/4m3projects/brettspiel4m3/blob/main/AGENTS.md) lesen. Das 4M3-Grundlayout ist in `4m3-ui.css` gebündelt (Grundstil aus Brettspiel4M3). Neue Spiele benutzen die gemeinsamen Leisten, SVG-Symbole, Dialoge und Klassen; nicht pro Spiel neu erfinden. QR und Server nur anbieten, wenn der konkrete Modus unterstützt wird. Keine Serverinterna veröffentlichen.

Hamsterrennen: 2D von der Seite, 2D von oben und perspektivische 3D-Ansicht greifen auf denselben Rennzustand zu. Tastatur und sichtbare Touchsteuerung gleichwertig halten. Hamster rennen freiwillig. Punkte schalten Strecken frei, keine bezahlten oder schnelleren Tiere. Schutznischen und Tunnel schützen vor Greifvögeln, kein Verletzungsbild.

Bei Änderungen `python3 build.py` ausführen und die erzeugte Einzeldatei unter `download/` mit aktualisieren. `node --test test-race.js` prüft die Spielregeln; außerdem Browser schmal und breit und Offline-HTML testen.

Klettern und der sichere Abstieg sind Einmal-Aktionen: Ein kurzer Tastendruck reicht. Der Rennzustand führt die begonnene Animation selbständig zu Ende; linke und rechte Laufrichtung bleiben Halte-Aktionen. `race.js` verwaltet Regeln, Eingabe und Speicher; `race-render.js` zeichnet die Strecke in den drei Ansichten, `race-art.js` die Figuren. Grafikcode ändert weder Positionen noch Fortschritt. Gespeicherte Hindernisindizes stets gegen die gespeicherte Strecke prüfen, nicht gegen die aktuell angezeigte.

Die Schwierigkeit ändert nur die Zielzeiten. Freischaltungen bleiben pro Spielername erhalten, Bestzeiten werden je Strecke und Schwierigkeit geführt. Abgeschlossene Läufe bleiben als Punkte sichtbar, aber neue Strecken werden per Zielzeit freigeschaltet. Bestehende Freischaltungen aus der älteren Punkteregel werden einmalig übernommen.

Zielzeiten auf Extrem nicht anhand eines theoretisch perfekten Laufs festlegen. Der Test fährt jede Strecke mit normaler Spielergeschwindigkeit, kurzen Reaktionspausen und einem wiederholten Klettertipp. Änderungen an Bewegungsdauer, Strecken oder Zielzeiten müssen diesen Test weiterhin bestehen.

Die Streckenlänge ist unabhängig von der Schwierigkeit. Kurz bleibt das ursprüngliche Layout; Mittel, Lang und Sehr lang hängen begehbare Abschnitte an. Freischaltungen gelten pro Spielername, Bestzeiten und Zielzeiten je Strecke, Schwierigkeit und Länge. Frühere Spielstände ohne Länge bleiben Kurz. Vor Änderungen alle zwölf Kombinationen aus Strecke und Länge prüfen.

Der Laufradgarten führt das Laufrad ein: ↑ zum Einsteigen, ← und → als abwechselnde kurze Tastenaktionen, mit → halten als gleichwertig spielbare, etwas langsamere Alternative. Auf der Bachwiese muss der Spieler vor dem Ufer stoppen, wenn das Floß nicht angelegt hat. Rechtzeitig aufgestiegen bleibt der Hamster während der Fahrt sicher. Weitere Strecken kombinieren bekannte Aufgaben. Alle zwölf Strecken in vier Längen durchsimulieren, bei Extrem auch mit einem verpassten Eingabemoment und ohne schnelle Wiederholungen im Laufrad.

Die Rennfiguren sind Flocke, Pünktchen und Kiesel. Bobby bleibt ausschließlich als nicht sichtbarer Schlüssel zum Übernehmen älterer Spielstände. Andy erklärt als separater Spielbegleiter im Dialog mit dem bestehenden Bild aus der 4M3-Figurensammlung. Einführung und Countdown zählen nicht zur Rennzeit. Im Hamsterhaus sind Gewichte fiktiv; reale Vergleichswerte immer als Studienbereich kennzeichnen, nicht als Idealgewicht. Ruhestand ist freiwillig, die Figuren bleiben im Haus, und ein verlorener Rennlauf ändert nichts am Hamsterhaus.

Der Adler patrouilliert von links nach rechts. In den Jagdbereichen sind sichtbare grüne Verstecke die Deckung; Tunnelabkürzungen nicht durch die gesamte Patrouille führen. Adler und Wasser können einen Rennlauf beenden, ohne Blut oder dauerhaften Verlust. Das Floß, der Spieler darauf und das Signal am Ufer verwenden denselben zeitabhängigen Zustand. Bewegungen beim Ablegen, Anlegen und am Zyklusübergang auf Sprünge testen.
