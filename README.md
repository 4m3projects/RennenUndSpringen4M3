# RennenUndSpringen4M3

[Hamsterrennen im Browser spielen](https://4m3projects.github.io/rennen-und-springen/hamsterrennen.html)

Steuerung: Pfeiltasten oder WASD, auf Touchgeräten Daumenstick oder Pfeiltasten auf dem Bildschirm. Beim Rennstart blendet die Rennansicht die Startmenüs aus; zum Ziel erscheinen Ergebnis und Mehrkammernhaus. Ton ist über das Lautsprechersymbol oder die Einstellungen zuschaltbar und funktioniert offline. Kletter an Kisten hoch, nimm Tunnelabkürzungen und versteck dich vor kreisenden Adlern. Bis zu acht Personen laufen am selben Gerät nacheinander. Im lokalen Modus bleibt der Spielfortschritt im verwendeten Browser; ein Spielserver ist dafür nicht nötig.

Die gewählte Touch-Steuerung bleibt auch im Querformat erhalten und lässt sich im Rennen umschalten. Im lokalen Mehrspielerbetrieb zeigt der Fortschrittsbalken den aktuellen Lauf. Für Gleichstände zählt die angezeigte Zeit auf Hundertstelsekunden; alle gemeinsam Schnellsten werden genannt, auch wenn andere den Lauf vorzeitig beenden. Im Spiel stirbt kein Hamster: Adler und Katze setzen ihn am Start ab, und nach einem Sturz ins Wasser klettert er ans Ufer und schüttelt sich trocken. Im Spiel hilft ein Rettungsring. Echte Hamster bitte nicht ins Wasser setzen ([Haltungshinweise von Happy Hamsters UK](https://www.hamsterwelfare.com/wp-content/uploads/2021/07/2022-Syrian-Hamster-Care-Guide-Happy-Hamsters.pdf#page=15)). Die Hindernisse kosten Strecke oder Zeit, nicht den Lauf.

## Entwicklung und Veröffentlichung

`node --test test-race.js test-sound.js` prüft die Spielregeln; `python3 build.py` erzeugt die autarke HTML-Datei. Ein lokaler statischer Webserver reicht für die Webversion.

Dieses Repository ist die Quelle. Solange GitHub Pages hier nicht eigenständig ausliefert, liegt der gebaute öffentliche Stand unter `rennen-und-springen/` im [4M3-Hauptrepository](https://github.com/4m3projects/4m3projects.github.io). Bei Releases dort nur die statischen Laufzeitdateien spiegeln, nicht die Entwicklung duplizieren. Bei eigener GitHub-Pages-Auslieferung aus `main` kann der Spiegel nach geprüftem Umstieg entfallen.

## Online-Rennen

Im Browser „Online spielen“ wählen, einen Raum für zwei bis acht Personen eröffnen und den Einladungslink teilen oder „Einladung als QR-Code zeigen“ wählen. Auf dem zweiten Gerät mit der Kamera scannen und den Beitritt bestätigen; dasselbe WLAN ist nicht erforderlich. Jede Person läuft auf ihrem Gerät. Die Spielleitung kann ab zwei Beitritten starten; freie Plätze werden geschlossen. Auf Wunsch teilt sie einen getrennten Zuschauerlink mit QR-Code für die anonyme, leicht verzögerte Rennansicht. Positionen werden ungefähr alle paar Sekunden aktualisiert; für die Wertung zählen Laufzeit minus 0,50 Sekunden je Rennpunkt und bei ausgeschiedenen Hamstern die Position. [Daten, Ablauf und Tests](prototype/ONLINE-PROFILE.md)

## Tierrennen

[Tierrennen spielen](https://4m3projects.github.io/rennen-und-springen/tierrennen.html): Waldoval mit vier Linkskurven und ein bis fünf Runden, Einzelspieler gegen die eigene Zeit. Eine Runde ist voreingestellt. Der Fuchs hält das zuletzt erreichte Tempo; auf Touchgeräten ist Kippen voreingestellt. Links unten wird zwischen Kippen und Touch-Pfeilen mit Stick umgeschaltet; rechts sind alle Fahr- und Sprungtasten. Die Linkshänder-Einstellung tauscht die Seiten, ohne die Lenkrichtungen zu ändern. Gas und Bremse sind beim Kippen eigene Tasten; im Touch-Modus übernimmt die senkrechte Stick-Achse. Springen ist per Taste oder kurzem Tipp auf die freie Streckenmitte mit Abstand zur Spielfeldsteuerung möglich, am Rechner auch mit Leertaste. Beim Start und nach einer Unterbrechung versucht das Spiel, mit der nächsten Spieleingabe Browser-Vollbild zu öffnen, ohne den Lauf zurückzusetzen. Ohne Sensordaten bleiben die Touch-Pfeile erreichbar. Keine Hindernisse auf der Waldrunde. Sterne sind optional und ändern nicht die Zeit.

`node --test test-tierrennen.cjs test-tierrennen-tilt.cjs` prüft Strecke, Tempo, Lenkung, finale Zielüberfahrt und Sterne. `python3 build-tierrennen.py` aktualisiert die Einzeldatei unter `download/`. Online-Lobby und Hamsterrennen-Build sind davon unabhängig. Die statischen Laufzeitdateien werden ebenso wie Hamsterrennen in den öffentlichen Katalog gespiegelt. Die Sammlung nutzt den gemeinsamen 4M3-Spielaufbau.
