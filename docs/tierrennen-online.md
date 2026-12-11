# Tierrennen zu zweit

Auf der veröffentlichten Spielseite **Online-Rennen** auswählen. Der Gastgeber
erstellt den Raum und zeigt den Einladungslink oder den lokal gezeichneten QR-Code.
Auf Gerät 2 den Link öffnen, ein Tier wählen und dem Raum ausdrücklich beitreten.
Der Gastgeber startet das Rennen und kann nach beiden Zieleinläufen im selben Raum
ein weiteres Rennen starten. Die ursprüngliche Rundenzahl bleibt für diesen Raum
gleich. Das eigene Ergebnis bleibt beim Zuschauen stehen. Mit „Raum verlassen“
wird die Sitzung beendet. Nach einem Neuladen kann ein alter Raum verworfen werden,
ein laufendes Rennen wird dadurch nicht wiederhergestellt.

Der Modus bevorzugt eine direkte Browser-Verbindung. Dafür lässt sich die
Cloudflare-STUN-Hilfe auf jedem Gerät freiwillig zuschalten. Sie leitet keine
Rennbewegungen weiter. Wenn die Direktverbindung nicht klappt, können beide
aktuellen Spielversionen den schnellen Game4M3-Kanal nutzen. Beide Tabs müssen offen
bleiben. Der Host berechnet Bewegung, Kontakt und Reihenfolge für beide. Der Server
hält jeweils nur den neuesten Stand des Platzes; Bestzeiten und Profile werden
nicht geschickt.
Der Einladungslink ist ausschließlich für den Mitspieler gedacht.
Im heruntergeladenen Spiel bleibt der Online-Modus deaktiviert.

## Prüfen

- `node --test test-tierrennen-online.cjs` prüft das Protokoll und die
  Kollisionsberechnung mit einem simulierten Gegenüber.
- `node test-tierrennen-online-browser.cjs` prüft zwei Browser-Kontexte,
  die Einwilligung, exakt dekodierten QR-Link, beide Zieleinläufe, erneuten Start
  mit demselben Raum und Löschen des Raums. Der Test braucht Playwright,
  jsQR und Chromium (`CHROMIUM` kann den Pfad vorgeben).
- Ohne Zusatzoption simuliert der Browsertest Vermittlung und Direkttransport.
  `TIER_NATIVE_RTC=1` verwendet echtes WebRTC, sofern die Umgebung es unterstützt.
  `TIER_ACTUAL_RELAY=1` verwendet den öffentlichen Spieleserver zum Test mit
  flüchtigem, anonymen Spielraum; nur bewusst ausführen.

## Strecken und Durchläufe

Die ersten vier Strecken sind Rundkurse. Alle anderen führen mit einem bis
fünf nahtlos verbundenen Durchläufen vom Start zum eigenen Ziel. Die Host-Auswahl bestimmt Strecke und Rundenzahl für den
Raum, auch beim Wiederholen. Gäste brauchen die Strecke nicht freigeschaltet
zu haben. Das Waldoval verwendet weiterhin die alten Regeln `[1, Runden]`;
neue Strecken ergänzen eine stabile Strecken-ID. Die Angabe wird beim Start
zwischen den beiden Geräten abgeglichen. Für mehrere Durchläufe auf Punkt-zu-Punkt-Strecken gibt es ab Version 23
Regeln `[3, Durchläufe, Strecke]`; Floßsprünge nutzen ab Version 24
`[4, Durchläufe, rafts]`. Alte Floßsprung-Räume behalten ihre bisherige
Fassung; für die neue Variante beide Geräte neu laden und neu einladen.
Der Servertransport bleibt gleich. Die Floßrettung und der Kantengriff teilen sich ein kompaktes Zeitfeld.
Rennzeit und Deckbewegung laufen für beide Spieler weiter.

### Hindernishinweise auf beiden Geräten

V18 zeigt den vom Host berechneten Hindernistreffer auch beim Gast. Nach einer
freiwilligen Versionsmeldung des Gasts kann der bisherige Bewegungszustand pro
Tier ein zusätzliches kompaktes Feld für Hindernisart und Restdauer enthalten.
Ohne Meldung bleiben die bisherigen Pakete unverändert. Die Gastanzeige läuft
auch bei fehlender Folgeprobe ab; weder Simulation noch Zeitmessung ändern sich.
Keine zusätzlichen Live-Anfragen und keine Änderungen an der Server-API.

Den Hinweis mit `TIER_CHECK_CUE=1 TIER_COURSE=logs` im Online-Browsertest
prüfen; für den Server-Ersatzweg `TIER_LIVE_FALLBACK=1 TIER_COURSE=ditch`
verwenden. Beide Tests prüfen auf dem Gastgerät Anzeige, Ende der Anzeige und
Wiederholung im gleichen Raum.
