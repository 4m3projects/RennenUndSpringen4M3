# RennenUndSpringen4M3

[Hamsterrennen im Browser spielen](https://4m3projects.github.io/RennenUndSpringen4M3/hamsterrennen.html)

Steuerung: Pfeile. Im Zwei-Spieler-Modus nutzt Spieler 2 WASD. Auf Touchgeräten stehen beide Steuerungen unter dem Spielfeld. Kletter an Kisten hoch, nimm Tunnelabkürzungen und versteck dich vor Vögeln. Der Spielfortschritt bleibt pro Spielername im verwendeten Browser. Multiplayer in dieser Fassung läuft am selben Gerät, ohne Server.

## Entwicklung und Veröffentlichung

`node --test test-race.js` prüft die Spielregeln; `python3 build.py` erzeugt die autarke HTML-Datei. Ein lokaler statischer Webserver reicht für die Webversion.

Dieses Repository ist die Quelle. Solange GitHub Pages hier nicht eigenständig ausliefert, liegt der gebaute öffentliche Stand unter `RennenUndSpringen4M3/` im [4M3-Hauptrepository](https://github.com/4m3projects/4m3projects.github.io). Bei Releases dort nur die statischen Laufzeitdateien spiegeln, nicht die Entwicklung duplizieren. Bei eigener GitHub-Pages-Auslieferung aus `main` kann der Spiegel nach geprüftem Umstieg entfallen.
