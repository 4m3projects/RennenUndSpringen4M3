# Online-Rennen: Entwurf, nicht freigeschaltet

`race-online.js` bereitet parallele Rennen mit 2 bis 8 anonymen Startplätzen über Game4M3 vor. Der Entwurf ist nicht in die Webseite oder den Offline-Download eingebunden. `node --test test-online.js` verwendet den simulierten Transport und erzeugt keine Serveranfragen.

Die eigene Fahrt wird lokal gerechnet; der gemeinsame Countdown liegt vor dem Start in der Zukunft. Das separate Zuschauerfeld soll nur sparsame Zwischenstände zeigen (kein kontinuierliches Streaming, keine Profile, Namen, Texte oder vollständigen Rennaufzeichnungen). Ergebnisnachrichten sind getrennt von Zwischenständen. Eine exakte Uhrensynchronisation oder bestätigte Kapazität für acht echte Geräte ist nicht nachgewiesen.

Vor Freigabe: Einladungs-, Start- und Fortsetzungsdialoge aus dem 4M3-Standard übernehmen, deutsche und englische Datenschutzhinweise zum tatsächlichen Datenaustausch ergänzen und mit getrennten Browserprofilen messen. Online eigene Strecke und Zuschauerfeld trennen; ohne bestätigten Einstieg keine API-Anfrage. Die Schritte aus dem [öffentlichen 4M3-Standard](https://github.com/4m3projects/4m3projects.github.io/blob/main/docs/game4m3-spielintegration.md) einhalten.
