# Hamsterrennen: nur das gewählte Profil in der Online-Partie teilen

Dies ist ein nicht eingebundener Prototyp. Er enthält keinen Servercode, keine Live-Freigabe
und keinen Zugriff auf lokale Spielerlisten. Die Auswahl im künftigen Online-Dialog übergibt
genau das eine Profil des eigenen Platzes an den Baustein. Lokale Läufe bleiben unberührt.

## Ausgetauschte Daten

- Anzeigename (höchstens 26 UTF-16-Codeeinheiten, kein abgeschnittener Emoji-Codepunkt;
  Steuerzeichen und Bidi-Umschalter entfernt) und eine freigegebene 4M3-Figuren-ID.
  Unbekannte IDs führen zu einer neutralen Anzeige, nie zu einer URL.
- Figur und Name sind Sitzplatzbeschriftung. Die Lauffigur und ihre Leistung kommen
  dadurch nicht aus dem Profil. In dieser Fassung ist kein Hamster in der Profilnachricht;
  beim ersten Online-Test sollten alle die gleichen Ausgangswerte erhalten.
- Kein Konto, keine Profil-ID, keine Liste, keine Bilder, kein Chat, keine Pflegewerte,
  Statistiken, Kontakte oder privaten Felder. Bei der Übermittlung niemals das
  Profilobjekt serialisieren, nur das vom Baustein ausgewählte Paar.
- H4P1: verwendet den vorhandenen gemeinsamen Web-Crypto-Baustein
  shared/game4m3-profile.js (AES-GCM, eigener Kontext für das Spiel, Bindung an
  Spiel-ID und Absenderplatz). Der empfangene Platz kommt vom Relay-SDK.
  Die Partie teilt einen Schlüssel. Das verbirgt die Anzeigeinfos vor dem Relay,
  nicht vor anderen Teilnehmenden, und verifiziert keine reale Identität.
- Der vom Beitrittsschlüssel getrennte zufällige Partienspielschlüssel steht nur
  im bewusst geteilten Einladungsfragment. Die Einladung benutzt den gemeinsamen
  Link-/Scan-Baustein. Aus der sichtbaren Adresse wie bei den Brettspielen entfernen;
  die entschlüsselte Partiekopie und der Schlüssel bleiben lokal für „Fortsetzen“,
  getrennt von exportierbaren Spielständen; mit dem Partiende oder Verlassen entfernen.

## Verkabelter Renncontroller (keine Website-Einbindung)

Der Rennentwurf in race-online.js akzeptiert den Adapter über
createController(client,{roomProfiles}). Eigene Auswahl nur explizit mitgeben:

    await controller.create(seats, config, selectedProfile)
    const link = controller.invitationLink(gamePage)
    const invite = roomProfiles.parseInvite(explicitSharedFragment)
    await guestController.join(invite, selectedProfile)

Beim Anlegen und Beitreten sendet das SDK nur die Standardeingaben an die API,
nicht profileLobby. Der Host gibt über invitationLink() nur den Spiel-Link,
kein persönliches Relay-Token frei. Der Gast prüft die eingeladene Konfiguration
gegen die Startnachricht. Der Controller behält profileLobby in der lokalen
Sitzung, sendet das eigene verschlüsselte Profil einmal pro Platz und wartet
bei den abgefragten Nachrichten in Reihenfolge auf Web Crypto, bevor er den
Zustand speichert und bestätigt. Beim Wiederaufnehmen bleiben die Anzeigen
erhalten. Ohne Adapter ist der bisherige anonyme Entwurf weiter testbar.

## Vor der Website- und Live-Freigabe

1. Wie in Vier4m3 die gemeinsamen Helfer Game4M3Profiles, Game4M3Invite und
   Game4M3Relay einbinden, keine zweite Verschlüsselung schreiben.
   Dem Adapter die bereits validierten IDs aus dem 4M3-Katalog übergeben.
   Spieler wählen das eigene Profil oder geben einen Anzeigenamen für diese
   Partie an; beim Beitreten keine zusätzlichen Profile oder Pflegedaten verwenden.
   Namen aus snapshot().profiles als Text rendern und Bild-Dateien nur aus dem
   geprüften Katalog auflösen. Ohne Name oder bis zur Nachricht „Spieler 1“
   usw. anzeigen. Race-Setup und Offline-Download getrennt lassen.
2. Eigenen, sprachlich passenden Online-/Datenschutzhinweis ergänzen: Das aktuelle
   Profil-Ausnahmeverfahren nennt nur die drei bisherigen Spiele. In der Start-
   und Beitrittsansicht DE/EN deutlich machen, welche Informationen andere
   Mitspieler sehen und dass der Raumlink nur für die Teilnehmenden bestimmt ist.
   Controller erst nach bewusster Wahl des Online-Modus ansprechen, auch wenn
   bereits ein freigegebener Link geöffnet wurde. Vorher kein Request/Preconnect.
3. Der Rennentwurf kennt jetzt Strecken 1–15, aber braucht vor einem echten
   Test weiterhin eine gegen unterschiedliche Builds prüfbare Streckenversion,
   gemeinsame Ausgangswerte, Punkte/Wertung plus Endposition für ausgeschiedene
   Läufer, Messung des Startversatzes sowie eine Bestätigung der Ergebniszustellung
   vor dem Löschen des Raums. Der periodische Zwischenstand ist kein Live-Stream
   und ein fairer globaler Vergleich ist aus ungeprüften Client-Zeiten nicht
   möglich. Einladungsformular und Ergebnisansicht fehlen noch.
4. Danach getrennt mobil/Desktop im Opt-in-Test prüfen: richtige Plätze,
   Wiederaufnahme, Netzunterbrechung, tatsächliche Laufdaten und Latenz, erst
   mit zwei Geräten; danach Testreihe für mehr Geräte und reale Serverlast.
   Bei abgelaufenem Raum keine automatische Neuanlage oder Neuverbindung.

## Lokaler Test

Mit unveränderten gemeinsamen Produktionshelfern aus dem Brettspiel4M3- oder
Vier4m3-Repository, ohne Browser-Netzwerk und ohne Live-Raum:

    GAME4M3_SHARED_DIR=/pfad/zum/vier4m3/shared node --test test-online.js prototype/hamster-room-profiles.test.js

Der Test nutzt echtes Web Crypto sowie den echten gemeinsamen Relay-Client mit
einem simulierten Transport. Er kontrolliert die beschränkte Projektion,
Einladung, Kontextbindung, zwei ausgewählte Anzeigen, persistente
Wiederaufnahme mit exakt derselben Sendung und das Bestätigen nach Speicherung.
Zwei Controller werden in einer simulierten Partie verbunden:
Einladung, Profil auf beiden Geräten, ACK erst nach entschlüsselter Speicherung,
Start, Fortschritt, Ergebnis und sichtbare Profile nach Wiederaufnahme.
