# Abnahme: schneller Kanal für Online-Rennen

Der Game4M3-Live-Kanal ist kein WebSocket und kein externer Dienst. Wenn zwei
Geräte Bewegungsdaten zuverlässig direkt austauschen, braucht es den schnellen
HTTP-Kanal nicht. Cloudflare STUN ist je Gerät freiwillig und vermittelt keine
Rennbewegungen; TURN ist nicht vorgesehen. Bei fehlender Direktverbindung
transportiert der eigene Spielserver die neuesten Proben. Start und Resultate
hängen nicht von der Zustellung einzelner Positionsproben ab.

## Vor der allgemeinen Freigabe

- Mit zwei getrennten Browserprofilen den Einladungslink oder QR-Code öffnen.
  Vor der Bestätigung und beim Abbrechen dürfen keine API-Anfragen entstehen.
- Mit zwei Geräten im gleichen WLAN die Direktverbindung prüfen. Wenn sie auf
  beiden Seiten stabil ist, sollen keine fortlaufenden schnellen Anfragen mehr
  entstehen. Die getrennten Anfragen für die Partie bleiben erlaubt.
- In verschiedenen Netzen testen (zum Beispiel WLAN und Mobilfunk). Prüfen, ob
  bei fehlender Direktverbindung der Server-Livekanal übernimmt. Zweimal im
  selben Raum starten; Zieleinlauf, Anzeige und alte Proben der Vorrunde prüfen.
- Beim Hamsterrennen zusätzlich vorzeitigen Start und mehr als zwei Teilnehmende
  prüfen. Zuschauer behalten ihre getrennte, verzögerte Anzeige.
- Einmal während des Rennens den Tab wechseln: im Hintergrund darf der
  schnelle Kanal nicht weiter abfragen. Nach Wiederkehr müssen Bewegung und
  Ergebnis konsistent sein.
- Im Hosting bei kontrolliertem Test die Zahl der Anfragen, Antwortzeiten und
  vorübergehende Serverfehler beobachten. Nie Tokens, Anfragedaten oder private
  Profile in Testprotokolle übernehmen. Ohne Lastmessung kein Kapazitätsversprechen.
- Mit Serverzugriff prüfen, dass nur der letzte Stand je Platz vorliegt und die
  Proben beim Löschen und Bereinigen der Testpartie tatsächlich entfernt werden.
  Technische Zugriffsprotokolle und Sicherungskopien sind davon getrennt.

Die Browser- und Protokolltests simulieren Direkttransport und Spielserver.
Ein erreichbares `live: true` belegt die angekündigte Fähigkeit des
bereitgestellten Servers, nicht den Betrieb unter Rennlast.
