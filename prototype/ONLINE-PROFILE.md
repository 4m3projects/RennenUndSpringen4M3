# Hamsterrennen: Online-Rennen und Profile

Hamsterrennen nutzt Game4M3 für geschlossene Räume mit zwei bis acht Plätzen. Die Spielleitung wählt Strecke, Länge und Schwierigkeitsgrad und teilt den Einladungslink. Ab zwei beigetretenen Personen kann die Spielleitung „Jetzt starten“ wählen, auch wenn noch Plätze frei sind. Der Relay schließt die freien Plätze verbindlich. Erst nach dem Profil- und Bereit-Austausch mit genau den hinzugekommenen Geräten beginnt der gemeinsame Countdown. Diese Teilnehmerzahl gilt für den gesamten Raum. Vor- und Rücklauf, Verstecke und Hindernisse bleiben lokale Simulation, keine autoritative Rangliste. Positionsdaten laufen vorzugsweise direkt zwischen zwei Geräten, sonst über den schnellen Serverkanal oder die bisherigen verzögerten Zwischenstände. Für vergleichbare Läufe bekommen alle dieselben Lauf- und Kletterwerte, unabhängig von Figur und Pflegefortschritt. Die Wertungszeit zieht 0,50 Sekunden je Rennpunkt ab; ausgeschiedene Läufer stehen hinter den Zieleinläufen, mit ihrer zuletzt erreichten Position.

- Die zustimmungsfreie lokale und Offline-Fassung ruft die API nicht auf. Einladungen im Fragment werden aus der Adresszeile entfernt. Eine Serververbindung braucht eine ausdrücklich bestätigte Schaltfläche beim Eröffnen, Beitreten oder Fortsetzen.
- Geteilt werden nur kompakte Rennregeln, Uhrzeit, Zustände zur Anzeige und Endergebnisse. Der freiwillige Anzeigename und die Figurenkennung aus dem validierten Katalog werden mit dem unveränderten gemeinsamen AES-GCM-Helfer verschlüsselt. Kein Konto, keine Profil-ID, keine Fotos, keine Spielerliste vom Gerät, kein Chat, keine Pflegewerte, keine freien Texte auf der API. Der separate Schlüssel liegt nur im Einladungsfragment. Die Teilnehmenden können das gewählte Profil sehen; das ist keine Identitätsprüfung.
- Rennen bleiben bei Neuladen im selben Tab fortsetzbar. Der Zeitplan pausiert dabei nicht. Mitspielende können ausscheiden, aber einen Platz kann man nicht neu vergeben; im Wartezimmer muss die Spielleitung gegebenenfalls abbrechen und neu anlegen.
- Gäste quittieren jede vollständige Ergebnisliste nach lokal gespeicherter Verarbeitung. Danach wählt die Spielleitung „Dieselbe Strecke noch mal“, „Andere Strecke“ oder schließt den Raum ausdrücklich. Bei einer Serie bleiben Einladung, Profile und Zuschauerzugang gültig. Länge und Schwierigkeit bleiben gleich; zur Wahl stehen die Strecken, die die Spielleitung lokal freigeschaltet hat. Gäste können in neuen Räumen auf Einladung auch gesperrte Strecken fahren, ohne sie lokal freizuschalten. Neue Räume übertragen keine Freischaltungen von Gastgeräten; Räume mit älteren Einladungen behalten ihre bisherige Regel. Die Spielleitung wartet auf die Bestätigung des Starts. Jede Folgerunde hat einen neuen gemeinsamen Countdown; alte Positionsmeldungen und Quittungen gelten nicht für die neue Runde. Ein ausgeschiedener Läufer kann in der Gruppe bleiben und an der Folgerunde teilnehmen. Wer den Raum ausdrücklich verlässt, nimmt nicht mehr an der Rennserie teil. Die Serverregeln für Löschung und Inaktivität bleiben unverändert.
- Seit Einladungsversion 11 gilt die neue Flachspause von 2,85 Sekunden mit angepasster Zielzeit. Bestehende Räume bis v10 behalten 1,65 Sekunden und dieselben bisherigen Zielzeiten, auch für den Zielbonus. Die Zutrittsregel aus v10 bleibt bestehen.
- Protokoll und Datenschutzhinweise stehen im 4M3-Hauptprojekt. Der Servercode gehört nicht in das Repository. Für inkompatible Rennregeln die Einladungsversion anheben. Die gemeinsamen Online-Helfer und der QR-Encoder unter `online/` werden unverändert aus Brettspiel4M3 übernommen.

## Zuschauen

In der Online-Lobby zeigt die Spielleitung über „Einladung als QR-Code zeigen“ den Beitrittslink als QR-Code. Er wird mit dem vorhandenen lokalen QR-Encoder erzeugt; der Einladungslink wird dafür nicht an einen weiteren Dienst gesendet. Das zweite Gerät öffnet die gescannte URL und bestätigt den Beitritt. Der getrennte Zuschauer-QR-Code kann nicht zum Beitritt verwendet werden.

Im Einladungsdialog wählt die Spielleitung „Zuschauen erlauben“ und erzeugt einen getrennten Zuschauerlink mit QR-Code. Zuschauer verbinden sich erst durch „Jetzt zuschauen“ mit dem Relay, belegen keinen Platz und können nichts am Rennen ändern. Die Darstellung zeigt leicht verzögert nur nummerierte Starter, Positionen und Felder zum Ergebnis. Keine Namen, Profilbilder, Bestzeiten, Pflegewerte oder Eingaben.

Die Spielleitung sendet einen kompakten und mit einem separaten, zufälligen Schlüssel verschlüsselten Stand. Der eigene Schlüssel und die Berechtigung zum Zuschauen stehen nur im bewusst geteilten Fragment; die Ansichtsseite entfernt es vor dem ersten Aufruf. Sie wertet nur die verschlüsselte Darstellung aus, nicht die Spielnachrichten in der Serverantwort. Profile sind unabhängig mit dem Schlüssel des Spielerlinks verschlüsselt. Ein einmal ausgegebener Zuschauerlink bleibt bis zum Ende, Abbruch oder Ablauf gültig. Kein widerrufbarer Einzelzugang. Die Offline-Fassung enthält den Zuschauermodus nicht.

## Tests

`node --test test-race.js test-sound.js test-online.js prototype/hamster-room-profiles.test.js` (für das Profil-Testskript den Pfad `GAME4M3_SHARED_DIR` auf `online/` setzen). Browserprüfung: `test-online-browser.cjs` mit Playwright gegen einen lokal bereitgestellten Checkout, standardmäßig Port 8942. Alle API-Aufrufe bleiben simuliert. Danach den bereitgestellten HTTPS-Einstieg mit drei Rennprofilen und einem getrennten Zuschauer und ausschließlich fiktiven Namen prüfen.

## Optionale Direktverbindung zu zweit

Bei bestätigter Belegung mit genau zwei Spielern versuchen Browser im Hintergrund einen WebRTC-Datenkanal. Game4M3 dient zur Anmeldung, zum Austausch der verschlüsselten Handshake-Daten und weiterhin für Countdown, die langsame Positionsspur und Ergebnisse. Die Verschlüsselung des Handshakes nutzt den Spielerschlüssel, nicht den Zuschauerschlüssel. Der Direktkanal sendet höchstens zehn kurze Positionsmeldungen pro Sekunde, ohne Reihenfolgegarantie oder Nachsenden alter Bewegungen. Die Darstellung glättet nur frische Werte, nie die eigentliche Physik oder Wertung. Ohne Verbindung übernimmt die langsamere Positionsspur, sobald bekannt; bei älterem Stand bleibt der zuletzt bekannte Hamsterpunkt sichtbar. Die freiwillige Verbindungshilfe verwendet Cloudflare STUN nur nach Auswahl am jeweiligen Gerät. TURN sowie Mikrofon und Kamera bleiben aus. Räume mit mehr als zwei Teilnehmenden nutzen Game4M3; Zuschauer bleiben auf ihrer getrennten, verzögerten Spur. Der Einwahldialog erklärt den möglichen Austausch von Netzwerkadressen vor dem Beitritt.


## Schneller Serverkanal

Die Rennbewegung verwendet zu zweit bevorzugt den frischen WebRTC-Datenstrom,
sonst den Live-Kanal von Game4M3. Fehlt dieser, bleiben die bisherigen
Zwischenstände über die quittierte Warteschlange. Countdown, Zieleinläufe,
Empfangsbestätigungen, Zuschauer und die nächste Runde bleiben getrennt.

Pro belegtem Spielerplatz hält Game4M3 nur die letzte Probe bis zur Löschung
des Raums. Nach einem neuen Start verwerfen die Clients Proben der alten Runde.
Der schnelle Kanal ist ausschließlich für Spielwerte und bleibt im lokalen und
Offline-Spiel, in der Lobby und im Hintergrund aus. Der zentrale
[Datenschutzhinweis](https://4m3projects.github.io/infos/projekte/spiele/datenschutz-game4m3/)
erklärt die getrennten Aufbewahrungszeiten für Proben und Hosting-Protokolle.

Regelversion 12 nutzt den entzerrten Streckenplan: weniger Verstecke mit
Abstand zu anderen Hindernissen und beiden Tunnelöffnungen. Version 11 und
ältere Räume behalten ihren bisherigen Verlauf. Neu erstellte Räume und
Wiederholungen in diesen Räumen teilen die gewählte Layoutversion.
