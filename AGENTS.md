# RennenUndSpringen4M3

Vor Änderungen die [Vorschau-Regeln für geteilte Links](https://github.com/4m3projects/4m3projects.github.io/blob/main/docs/4m3-projektstandard.md#12-vorschaubilder-beim-teilen) und den [gemeinsamen 4M3-Spielaufbau](https://github.com/4m3projects/4m3projects.github.io/blob/main/docs/4m3-projektstandard.md#11-gemeinsamer-spielaufbau) und [Brettspiel4M3](https://github.com/4m3projects/brettspiel4m3/blob/main/AGENTS.md) lesen. Das 4M3-Grundlayout ist in `4m3-ui.css` gebündelt (Grundstil aus Brettspiel4M3). Neue Spiele benutzen die gemeinsamen Leisten, SVG-Symbole, Dialoge und Klassen; nicht pro Spiel neu erfinden. QR und Server nur anbieten, wenn der konkrete Modus unterstützt wird. Keine Serverinterna veröffentlichen.

Hamsterrennen: 2D von der Seite, 2D von oben und perspektivische 3D-Ansicht greifen auf denselben Rennzustand zu. Tastatur und sichtbare Touchsteuerung gleichwertig halten. Hamster rennen freiwillig. Punkte schalten Strecken frei, keine bezahlten oder schnelleren Tiere. Schutznischen und Tunnel schützen vor Greifvögeln, kein Verletzungsbild.

Bei Änderungen `python3 build.py` ausführen und die erzeugte Einzeldatei unter `download/` mit aktualisieren. `node --test test-race.js` prüft die Spielregeln; außerdem Browser schmal und breit und Offline-HTML testen.

Klettern und der sichere Abstieg sind Einmal-Aktionen: Ein kurzer Tastendruck reicht. Der Rennzustand führt die begonnene Animation selbständig zu Ende; linke und rechte Laufrichtung bleiben Halte-Aktionen. `race.js` verwaltet Regeln, Eingabe und Speicher; `race-render.js` zeichnet die Strecke in den drei Ansichten, `race-art.js` die Figuren. Grafikcode ändert weder Positionen noch Fortschritt. Die 3D-Ansicht bezieht Perspektivkamera, räumliche Modelle und projizierte Schatten aus race-depth.js. 2D und Draufsicht bleiben eigene Darstellungen desselben Rennzustands. Der Kamera-Stick steht separat links, der Lauf-Stick bleibt rechts. Die Kamera startet frontal mit festem, leicht erhöhtem Blickwinkel oder stellt den zuletzt lokal gewählten Schwenk wieder her. Sie schwenkt nur horizontal bis schräg vorne bzw. schräg hinten und hat einen Rückstellknopf. Das ändert weder Bewegungsrichtung noch Zeit, Spielstand oder Mitspieleransicht. Die Pfoten im 3D-Modell haben getrennte Stütz- und Schwungphasen; Spezialanimationen bleiben räumlich. Beim Klettern greifen die Vorderpfoten nach der Kante, die Hinterpfoten stoßen an der Wand ab. Wasser wird vor Wald und Kisten als Teil des Bodens gezeichnet und endet am Ufer vor der ersten Baumreihe. Baumkronen, Ufer und Felssteine mit beiden Kamerawinkeln prüfen. Auf Desktop stehen die klickbaren Kameratasten J/L in derselben Reihe wie die Laufknöpfe im 3D-Modus. Waldgeometrie wird begrenzt zwischengespeichert, aber aus der jeweiligen Kameraposition projiziert. Laufräder haben eine geschlossene, sichtbar mitdrehende Korkfläche. Horizontales Wischen auf der freien 3D-Spielfläche schwenkt dieselbe Kamera wie der linke Stick, ohne die Laufsteuerung zu berühren. Bewegung und Kameradrehung gleichzeitig mit zwei unabhängigen Touch-Eingaben testen. Lauf, Kamerawechsel, kleines Querformat und Offline-HTML vor Veröffentlichung prüfen. Gespeicherte Hindernisindizes stets gegen die gespeicherte Strecke prüfen, nicht gegen die aktuell angezeigte.

Die Schwierigkeit ändert die Zielzeiten und im Computermodus Tempo und Reaktionszeit des Gegners, nie die Bewegungswerte der menschlich gesteuerten Figur. Freischaltungen bleiben pro Spielername erhalten, Bestzeiten werden je Strecke und Schwierigkeit geführt. Abgeschlossene Läufe bleiben als Punkte sichtbar, aber neue Strecken werden per Zielzeit freigeschaltet. Bestehende Freischaltungen aus der älteren Punkteregel werden einmalig übernommen.

Zielzeiten auf Extrem nicht anhand eines theoretisch perfekten Laufs festlegen. Der Test fährt jede Strecke mit normaler Spielergeschwindigkeit, kurzen Reaktionspausen und einem wiederholten Klettertipp. Änderungen an Bewegungsdauer, Strecken oder Zielzeiten müssen diesen Test weiterhin bestehen.

Die Streckenlänge ist unabhängig von der Schwierigkeit. Kurz bleibt das ursprüngliche Layout; Mittel, Lang und Sehr lang hängen begehbare Abschnitte an. Freischaltungen gelten pro Spielername, Bestzeiten und Zielzeiten je Strecke, Schwierigkeit und Länge. Frühere Spielstände ohne Länge bleiben Kurz. Vor Änderungen alle Kombinationen aus Strecke und Länge prüfen.

Der Laufradgarten führt das Laufrad ein: ↑ zum Einsteigen, ← und → als abwechselnde kurze Tastenaktionen, mit → halten als gleichwertig spielbare, etwas langsamere Alternative. Auf der Bachwiese muss der Spieler vor dem Ufer stoppen, wenn das Floß nicht angelegt hat. Rechtzeitig aufgestiegen bleibt der Hamster während der Fahrt sicher. Weitere Strecken kombinieren bekannte Aufgaben. Alle Strecken in vier Längen durchsimulieren, bei Extrem auch mit einem verpassten Eingabemoment und ohne schnelle Wiederholungen im Laufrad.

Die Rennfiguren sind Flocke, Pünktchen, Kiesel und Ähre (Feldhamster). Bobby bleibt ausschließlich als nicht sichtbarer Schlüssel zum Übernehmen älterer Spielstände. Andy erklärt als separater Spielbegleiter im Dialog mit dem bestehenden Bild aus der 4M3-Figurensammlung. Einführung und Countdown zählen nicht zur Rennzeit. Im Mehrkammernhaus sind Gewichte fiktiv; reale Vergleichswerte immer als Studienbereich kennzeichnen, nicht als Idealgewicht. Ruhestand ist freiwillig, die Figuren bleiben im Haus, und ein verlorener Rennlauf ändert nichts am Mehrkammernhaus.

Der Adler fliegt beim Einstieg von links nach rechts. Im „Mondgarten“ und in der „Nacht der Pfoten“ übernimmt eine Eule das Zurücktragen; Flugbahn und Rückkehrregeln bleiben gleich. Spätere Strecken haben wendende, unterschiedlich schnelle und zeitversetzte Patrouillen; der Schatten und Schutznischen müssen lesbar bleiben. In den Jagdbereichen sind die markierten Keramik- und Kokosverstecke die Deckung; Tunnelabkürzungen nicht durch die gesamte Patrouille führen. Hamster sterben nicht. Adler und Katze setzen den Hamster am Start ab. Dort stehen die Sprechblasen genau fünf Sekunden. Erst danach kann er wieder laufen; die Rennuhr läuft durch. Nach einem Sturz ins Wasser klettert er ans gleiche Ufer zurück und schüttelt sich trocken; insgesamt pausiert die Steuerung etwa zehn Sekunden. Die Uhr läuft weiter. Das Floß, der Spieler darauf und das Signal am Ufer verwenden denselben zeitabhängigen Zustand. Bewegungen beim Ablegen, Anlegen und am Zyklusübergang auf Sprünge testen.

Pflege und Marken gehören ins Mehrkammernhaus. Futterpunkte sind erspielte Spielwährung. Verdiente Punkte werden im Rennen und beim Ergebnis angezeigt; gekauft wird nichts mit echtem Geld. Hindernisse geben je Lauf nur einmal Punkte, auch nach einem Neuladen. Neue Strecken bleiben an Zielzeiten gebunden. Die kostenlose Grundportion lädt pro Hamster nach fünf Minuten wieder auf; bezahltes Spielfutter und Ausruhen sind davon unabhängig. Die Wartezeit wird lokal pro Profil gespeichert und im Mehrkammernhaus angezeigt. Kraft, Spielgewicht und Tempo werden als Spielwerte bezeichnet; echte Fütterungstipps verlinken eine Tierschutzquelle und enthalten keine übernommenen Spielportionen. Untergewicht pausiert den Start statt einen Hamster dauerhaft zu entfernen. Die Pflege verändert keine laufenden Rennen und wirkt erst bei einem neuen Start.

Mehrspieler am selben Gerät bedeutet 2 bis 8 getrennte Läufe mit Übergabe und eigenem Countdown, nicht gleichzeitige Pfeiltasten. Die frühere Aufzeichnung ist eine reine Darstellung im zweiten Feld und beeinflusst weder Physik noch Rennzeit. Nur der aktive Spieler hat Eingaben. Nach Neuladen bleiben Lauf, Übergabe und lokale Spuren erhalten. Alte parallel gestartete Zweierduelle bleiben fortsetzbar. Mehrgerätelauf ist eine getrennte Option und darf kein Polling im lokalen oder heruntergeladenen Spiel auslösen.

Auf Touchgeräten kann wahlweise ein Daumenstick im Spielfeld oder die Pfeiltastenleiste genutzt werden. Beide erzeugen dieselben Aktionen wie die Tastatur. Beim Loslassen, Drehen, Pausieren und bei Geräteübergabe dürfen keine Richtungen hängen bleiben. Hoch- und Querformat ohne erzwungenes Vollbild prüfen.

Die Rennansicht ist ab Start im Hoch- und Querformat sichtbar. Natives Vollbild nur bei erlaubter Benutzergeste versuchen; die CSS-Rennansicht bleibt ohne Berechtigung nutzbar. Nur nötige Renninfos und Steuerung im Blick halten. Zieleinlauf, Konfetti und Ergebnis bleiben in der gewählten Rennansicht. Nochmal und nächste Stufe behalten die Ansicht; Beenden führt zur Einrichtung zurück. Pause, Beenden und die Ergebnisliste auch quer ohne Drehen testen. Eine persönliche Touch-Einstellung wird nicht überschrieben.

Sound ist optional und lokal gespeichert. Sound und Konfetti brauchen keine externen Dateien. Effekte nur bei Zustandswechseln des aktiven menschlichen Laufs, nicht beim bloßen Neuzeichnen erzeugen; bei reduzierter Bewegung kein Konfetti.

Bei Greifvögeln markiert der dunkle Bodenschatten den gefährlichen Bereich bis zu seinem Rand. Adler und Eulen verfolgen den Hamster bis zum Griff, wenn er nicht rechtzeitig in ein grünes Versteck oder einen Tunnel kommt. Nach der Flucht in Deckung bricht der Vogel den Sturzflug ab und zieht sichtbar weg. Die Flugpose darf auf hohen Spielflächen weiter oben liegen. Kollisionsregeln, Sturzflug und Schutz durch Verstecke bleiben von der Bildschirmgröße unabhängig. Das Mehrkammernhaus und die Waage sind eigenständige bildschirmfüllende Ansichten. Wiegen erklärt den Spielwert Schritt für Schritt. Eine Gewichtskontrolle ist nach drei Läufen oder bei ungeprüftem starkem Untergewicht vor dem nächsten Start nötig.

Der Adler hebt die Figur von ihrer tatsächlichen Höhe ab, fliegt mit ihr zur Startlinie, setzt sie dort ab und fliegt erst dann allein davon. Alle drei Ansichten folgen derselben Bewegung. Der optionale Greifvogelschrei kommt einmal pro Sturzflug.

Wenn Kraft oder Spielgewicht den Start blockiert, im Mehrkammernhaus den Grund und die passende Aktion zeigen. „Weiterspielen“ bleibt dort gesperrt, bis der konkrete Hamster fit ist, und führt dann zurück zum vorgesehenen Rennen. Die Waage nennt Spielgrenzen getrennt von belegten Vergleichswerten. Feldhamster als geschütztes Wildtier vorstellen, nicht mit Heimtier-Haltungstipps verwechseln. Andy gibt nach einem Fehlversuch einen kurzen, zur Ursache passenden Tipp.

Eine tatsächlich gestartete Schwierigkeit setzt die Untergrenze dieses lokalen Spielstands; sie kann für spätere Läufe erhöht, aber nie gesenkt werden. Laufende oder fortgesetzte Läufe behalten ihren ursprünglichen Wert. Ein vollständiger Spiel-Reset erfordert eine Bestätigung, löscht ausschließlich Hamsterrennen-Fortschritt und startet wieder bei der ersten Strecke ohne Mindeststufe. Bedienpräferenzen bleiben erhalten.

Spielernamen und Punkte stehen oben in der eigenen Spielfeldansicht. Bei geteiltem 2D-Feld erhält jede sichtbare Bahn ihre eigene Beschriftung, Punktgewinne werden nur auf der Bahn des menschlichen Läufers angezeigt. Im lokalen Mehrspielerbetrieb kennzeichnet der Bildschirm den aktuell laufenden Spieler.

Die Hamsterauswahl zeigt barrierearme, lokal gezeichnete Spielporträts mit Artennamen. Flocke steht sofort bereit. Pünktchen, Kiesel und Ähre folgen nach den Levels 3, 7 und 10; im Auswahlbild steht das Level, keine Zielzeit. Vorhandener Level-Fortschritt und bereits freigeschaltete Hamster bleiben erhalten. Laufende gespeicherte Rennen bleiben unabhängig von der Auswahl fortsetzbar.

Am Floß ist das Erreichen der sichtbaren Brettkante maßgeblich; Warnsignal, Status und Spielregel verwenden dieselbe Position. Ein kurzer Rechts-Tipp an der Uferkante zählt. Seitenansicht, Draufsicht und 3D verwenden denselben Renn-Vollbildmodus und bleiben darin wechselbar. Kisten bieten keinen Schutz vor Adlern: Beim Griff beginnt der Abflug auf der tatsächlichen Höhe der Figur.

Die Schmetterlingswiese ist eine eigene Strecke direkt nach der Bachwiese und ihr Falterabschnitt kann per Tunnel umgangen werden. Gespeicherte Strecken-IDs und die Anzeigereihenfolge sind getrennt: Beim Einfügen einer neuen Strecke bleiben bestehende Bestzeiten, Freischaltungen und laufende Spielstände bei ihrer bisherigen Strecke. Beim ersten oberirdischen Vorbeilaufen pro Lauf hält der Hamster kurz an, schaut den bunten Faltern nach und die Rennuhr läuft durch. Bekannte Hindernisse werden nach ihrer Einführung in neuen Kombinationen wiederverwendet. Nach Level 6 begegnet man Faltern auf Abenteuerpfad, im Pilzwald, am Steg-Slalom (zweite große Wiese) und im Kräutergarten. Die Falter- und Flachsabschnitte haben jeweils eine Tunnelabkürzung; Sandbäder bleiben auf dem Hauptweg. Bereits laufende lokale Rennen und ältere Online-Räume behalten ihren Streckenplan. Nachtfalter auf Nachtstrecken sind reine Dekoration.

Flachssamen hängen in braunen Samenkapseln am Halm, nicht lose auf dem Boden. Der Hamster richtet sich auf, zieht den deutlich sichtbaren Halm herab und knabbert die Samen; er stoppt nur beim ersten oberirdischen Vorbeilaufen und knabbert 2,85 Sekunden einschließlich Griff und Aufrichten. Zielzeiten der betroffenen Strecken sind daran angepasst. Ältere Online-Einladungen behalten die kürzere Pause; ein Tunnel führt ohne Knabberpause darunter vorbei. An einer Sandkuhle endet das Geradeauslaufen, bis der Hamster nach einmal ↓ zwei Drehungen im Sand beendet hat. Der kurze zufällige Spruch gehört zur ersten Drehung, die zweite bleibt für die Sandwolke frei. In 3D rollt der Hamster sichtbar seitlich mit aktiven Pfoten; die Bewegung und Sandstöße sind rein optisch und ändern weder Position noch Rennzeit. Zusätzliche Strecken kombinieren bekannte Elemente. Pflegeboni sind Spielwerte und werden erst nach dem Lauf verbucht. Andys Infos zum Sandbad für Heimhamster sind ausdrücklich davon getrennt und nennen die Quelle.

Die Katze in Level 14–16 ist eine Gefahr am Boden. Sie patrouilliert über Löcher hinweg, schleicht, lauert und springt. Jede Jagdzone hat ein erreichbares Versteck und einen Tunnel, der dahinter endet. Nur diese Deckung stoppt die Jagd; den Unterschlupf erst verlassen, wenn die Katze abgedreht ist. Bei einem Fang trägt die Katze den Hamster sichtbar zurück zur Startlinie. Danach läuft der Hamster selbst weiter. Freigeschaltete Level und vorhandene Bestzeiten bleiben bestehen.

Im lokalen Mehrspieler-Modus kann man die geräteinternen 4M3-Personen auswählen oder Gastnamen eingeben. Namens- und Hamsterauswahl bleiben getrennt. Der Ablauf stoppt zur Geräteübergabe und startet den nächsten Countdown erst nach „[Name] startet“. Vergleiche laufen immer mit derselben Rennzeit: Hochkant im separaten Feld, quer als transparente, nummerierte Rennspuren hinter der aktiven Figur. Die Kamera folgt nur der aktiven Figur. Am großen Rechner kann ein Detailfenster hinzugeschaltet werden. Ausgeschiedene bleiben am Unfallort markiert. Jeder tatsächlich erspielte Rennpunkt zieht 0,50 s von der Wertungszeit ab. Laufzeit und persönliche Bestzeiten bleiben unverändert; ausgeschiedene Spieler stehen hinter Finishern und werden nach erreichter Strecke gelistet.

Die lokale Personenauswahl verwendet denselben Dialog für Einzelspiel, Computermodus und lokale Mehrspielerplätze. Gästenamen bleiben möglich. Die Spielfigur des 4M3-Profils kennzeichnet die Person; der Rennhamster bleibt unabhängig davon. Die echte Figur wird nur aus dem gleichnamigen lokalen Figurenkatalog geladen, der Offline-Download nutzt Initialen. Im Computermodus laufen beide Spielfiguren in allen Geräteausrichtungen im selben Feld. Kamera und Vordergrund gehören dem Menschen; der Computer läuft mit eigener Position dahinter in der Bildebene, nicht zwingend weiter hinten auf der Strecke.

Online-Rennen nutzen Game4M3 nur nach ausdrücklicher Schaltflächenwahl. Die Helfer unter `online/` unverändert aus Brettspiel4M3 übernehmen. Keine API-Aufrufe, Profile oder Ressourcen des Online-Modus im Offline-Build. Rennversion und Streckenregeln in der Einladung prüfen. Die lokale Physik bleibt die Referenz; keine Serveränderungen für die Client-Anbindung. Ablauf, Empfangsbestätigung und Privacy siehe [Online-Dokumentation](prototype/ONLINE-PROFILE.md).

Vorzeitiger Start schließt freie Plätze ab zwei Beitritten. Nur die bestätigte Teilnehmerzahl zählt für Countdown, Ergebnisse und Quittungen. Die Zuschauerfreigabe verwendet den getrennten Game4M3-Zugang und dieselben Dialoge wie Brettspiel4M3. Nur anonymen, erkennbar verzögerten Fortschritt und Rennergebnisse zeigen. Profil- und Zuschauerschlüssel strikt trennen.

## Mobiles Spiellayout

Den [Handy-Standard für Hoch- und Querformat](https://github.com/4m3projects/4m3projects.github.io/blob/main/docs/4m3-projektstandard.md#handy-im-hochformat-und-querformat) bei Rennansicht, Einrichtung, Pflege, Hilfe und Ergebnis anwenden. `test-phone-layout.cjs` für die kleinen Größen mit Stick und Pfeiltasten ausführen, `test-online-browser.cjs` für den Lagewechsel im Onlinespiel. Große Screens können eine Zusatzansicht bekommen; auf kleinen darf sie nicht mit der Rennsteuerung konkurrieren.

Die Hamsterpflege darf eine Partie nie wegen fehlender Futterpunkte festsetzen: Bei Kraftmangel bleibt kostenloses Ausruhen möglich. Nach Wiegen gibt die normale Gratisportion bei sperrendem Untergewicht mindestens genug Spielgewicht für den Start. Während ihrer Wartezeit gibt es nur ohne ausreichende Futterpunkte eine kostenlose Notration; sie reicht zum Start, ändert die Wartezeit nicht und wird nach der Erholung nicht erneut angeboten. Guthaben und Restzeit im Mehrkammernhaus anzeigen.

Im Mehrkammernhaus bleiben Übersicht, Wiegen und Füttern in der festen Kopfleiste beim Titel. Weiterspielen oder Zurück bleibt in der festen Fußleiste. Nur der Inhalt dazwischen scrollt; beide Leisten auch im kleinen Querformat prüfen. Wiegen misst sofort und zeigt den Messwert. Bei einer Startsperre nennen alle Ansichten Grund und nächsten Schritt; die Futterauswahl zeigt Wirkung, Kosten bzw. Wartezeit und hebt eine passende Aktion hervor. Die Regeln für Pflege und Fortschritt nicht mit Layoutänderungen verändern. Einladungslink, Kopieren und QR verwenden die Kennung der geladenen Ausgabe aus race.js, nicht eine alte Nummer aus der URL.

Für Praxistipps zur Haltung von Heimhamstern zuerst die veröffentlichten Empfehlungen spezialisierter Hamster-Pflegestellen vergleichen und direkt verlinken (z. B. Lucy-Seelenhamster, Hamsterpfötchen Oldenburg und Hamsternest Nordwest). Vermittlungsgrenzen sind keine Idealmaße. Empfehle zusammenhängende Grundfläche und Platz zum Buddeln; vermeide 0,5 m² als Gehegeempfehlung und senke keine großzügigeren Planungswerte. Tiermedizinische Daten und Artenschutz separat aus Fachquellen belegen. Deutsche und englische Hinweise sowie Offline-Fassung gemeinsam pflegen.

Tierrennen: Strecken-IDs, Rennregeln, Warnhinweise und Zeichnung des Hindernisses müssen zusammenpassen. Das Waldoval bleibt ohne Hindernisse; im Höhenpfad wird nicht gewickelt und es gibt einen Start, Zwischenbögen bei mehreren Durchläufen und ein separates Endziel. Nach einem Zieleinlauf erst die direkt nächste Strecke freigeben, nie durch einen Gastbeitritt Strecken überspringen. Bestzeiten und Geister je Strecke und Rundenzahl speichern; alte Waldoval-Schlüssel weiter lesen. Online gilt die ausgewählte Strecke der Spielleitung unverändert für den Raum und Gäste. Die eigenständige Offline-Datei nach Änderungen mit `python3 build-tierrennen.py` erneuern. Baumstämme und Wasser kosten Tempo, kein Tier wird verletzt.

Im besonders schmalen Hamsterrennen-Hochformat (bis 350 CSS-Pixel) ersetzt eine
Ansichtsauswahl die zweite Leiste. Die Tasten bleiben mindestens 44 Pixel hoch
und breit. Auf kleinen Hochkant-Displays liegen Laufstick und 3D-Kamera unter
der eigentlichen Szene; im kurzen Hochformat lässt sich die zweite Rennkamera
einblenden, während der Gegnerfortschritt sichtbar bleibt. Vor Freigabe den
Online-Gast bei 250 × 410 und 320 × 480 im Hochformat und nach Drehung prüfen.

Hamsterrennen: Verstecke werden in allen Ansichten abwechselnd als Keramik und
Kokosschale mit gut sichtbarem Eingang dargestellt. ↑ am Eingang versteckt den
Hamster, ↓ bleibt vor allem die Tunnelaktion. Ein kurzes → lässt ihn geschützt
am Eingang rausschauen. Erst gehaltenes → bei freier Strecke verlässt das
Versteck. Am Kletter- oder Laufradanschlag bleibt ↑ die passende Hindernisaktion.
Alte Abwärts-Eingaben, Streckenpositionen und Rennzeitregeln beibehalten.

Neue Hamsterrennen verteilen höchstens ein Versteck pro Vogelpatrouille und
behalten die festen Katzenverstecke. Zu Tunneleingängen und -ausgängen,
Hindernissen, anderen Verstecken und Ziellinie Abstand lassen. Ist die
Patrouille durch eine Kiste belegt, Deckung davor anbieten. Alle Strecken und
Längen prüfen. Alte laufende Spielstände und Online-Räume behalten ihr Layout;
neue Online-Einladungen kennzeichnen das entzerrte Layout als Regelversion 12.

Tierrennen: Die bestehenden fünf Strecken behalten ihre IDs und Hindernisse.
In der Floßfähre springt man am Anleger auf das pendelnde Floß und steigt am
anderen Ufer automatisch ab. Bei den Floßsprüngen ist jeder Sprung zur
nächsten Plattform oder zum Ufer eine eigene Spielaktion. Die Adlerrampe
entführt niemanden: Der Adler hilft beim Überqueren und setzt das Tier sicher
ab. Grafik und Spielregeln verwenden dieselben Positionen; Computer und
Online-Spiel verwenden dieselben Regeln. Lokale Läufe beginnen mit dem
Fuchs; nach Level 1 bis 6 folgen die anderen Tiere in der Auswahlliste.
Online bleiben alle Tiere auswählbar. Kein Online-Beitritt verändert lokalen
Fortschritt oder die lokale Tierwahl. Bestehende Bestzeiten bleiben getrennt.

Floßlandungen: Deckdaten für Sprung, Stand, Schatten und Grafik gemeinsam
verwenden. Vor der Kante wartet das Tier auf trockenem Boden; die einfache
Floßfähre bleibt unverändert. Bei den Floßsprüngen sind die Decks schmaler,
pendeln über die ganze Breite und haben keine Absprungmarken. Jeder Punkt
der sicheren Standfläche erlaubt den Absprung. Erst die Position bei der
Landung bestimmt, ob das Tier das nächste Deck trifft. Bei einem
Wassertreffer zur letzten sicheren Stelle zurückpaddeln und ans Ufer oder
auf die bewegliche Kante klettern, ohne Teleport oder Rennabbruch. Die Figur
dreht davor und danach sichtbar. Steuerung erst danach freigeben, Sprünge
nicht puffern. Zeit und Deckbewegung laufen weiter; Floßsprung-Bestzeiten und
Einladungen wegen der Kantenphysik als Version 4 getrennt halten.
Fehlsprünge landen vor dem ganzen Bewegungsbereich des nächsten Floßes.
Das Floß bleibt für die Mitspieler in Bewegung. Bei Erfolg und beim Rückweg
Vorderpfoten sichtbar an die Brettkante setzen, bevor der Körper aufs Deck
kommt. Alle Arten auf Landung, Klettern und knappem Fehlsprung prüfen.
Alle Strecken erlauben ein bis fünf Runden bzw. Durchläufe. Bei getrenntem
Start und Ziel folgt nach jedem Zwischenbogen dieselbe Hindernisfolge in
einem geometrisch lückenlos angeschlossenen Streckenabschnitt.
Die Adlerrampe bleibt ein deckendes Holzdeck. Fuchs bis Wildschwein an beiden
Ufern und auf allen Plattformen prüfen.

Im Eichhörnchenwald nimmt jedes Tier beim nahen Vorbeilaufen ein
Eichhörnchen mit. Es wirft höchstens zwei Nüsse automatisch auf nahe
vorauslaufende Konkurrenten und springt nach kurzer Zeit wieder ab. Ein Treffer
stoppt nur das getroffene Tier kurz: Es dreht sich um, meldet sich mit
„Aua!“ und „Lass das!“ und kann danach wieder beschleunigen. Mitfahrende
Eichhörnchen springen dabei ab. Ausweichen bleibt möglich.
Der Bestzeit-Geist wird nie getroffen. Im Online-Modus bestimmt der Gastgeber
den Rennzustand, die Darstellung bleibt im bestehenden Datenlimit von 512 Byte.

Hinter der letzten Ziellinie läuft das Tier sichtbar ein paar Meter aus.
Weg, Waldränder und Bäume bleiben hinter dem Ziel sichtbar. Der Auslauf ist
nur Darstellung; Zeit, Rang, Bestzeit und Aufzeichnung enden an der Linie.
Bei reduzierter Bewegung das Ergebnis sofort zeigen.

Tierrennen: Die Spielgeräusche kommen ohne externe Dateien aus dem vorhandenen
Synthesizer. Die Toneinstellung gilt nur für dieses Spiel und wird lokal
gespeichert. Geräusche an Ereignisse des eigenen Tiers koppeln, nicht an jedes
Neuzeichnen. Konfetti im Zeitrennen beim Ziel und bei Gegnern für den ersten
Platz; bei reduzierter Bewegung kein Konfetti. Effekte niemals in die
Rennregeln, Uhr oder Netzwerk-Pakete mischen. Offline mitprüfen.
