# Lernwelt Grundschule

Lernplattform mit Lernspielen für Mathe und Deutsch. Sie läuft als App auf einem Lern-Tablet, auch ohne Internet, und merkt sich den Lernstand jedes Kindes. Entwickelt wird sie an einem anderen Rechner.

## So hängt alles zusammen

```
PC (Entwicklung)  --git push-->  GitHub  --automatisch-->  Webadresse  --Update im Hintergrund-->  Tablet (App)
```

- **Ordner `lernwelt/`**: die eigentliche App (Startseite, Elternbereich, Spiele unter `games/`). Reines HTML und JavaScript, ohne Build-Werkzeuge.
- **Ordner `tools/`**: kleiner Webserver zum Entwickeln und das Bau-Skript für die Veröffentlichung.
- **`.github/workflows/veroeffentlichen.yml`**: veröffentlicht bei jedem Push automatisch.

Zwei Branches, zwei Adressen:

| Branch | Adresse | Wofür |
|---|---|---|
| `main` | `https://dringflo-elektro.github.io/Lernplattform_Grundschule/` | die echte Lernwelt auf dem Tablet |
| `test` | `https://dringflo-elektro.github.io/Lernplattform_Grundschule/test/` | Testversion zum Ausprobieren vor der Freigabe |

Die genaue Adresse steht nach der ersten Veröffentlichung unter *Settings → Pages*. Die Testversion speichert ihre Daten getrennt, ein Ausprobieren verändert also nie die Lernstände der Kinder. Wer mit echten Daten testen will, spielt dort eine Sicherung ein.

## Einmalig einrichten

1. **Node.js** auf dem PC installieren (Version 18 oder neuer, https://nodejs.org). Weitere Programme braucht es nicht.
2. Repository auf den PC holen: `git clone https://github.com/DrIngFlo-Elektro/Lernplattform_Grundschule.git`
3. Auf GitHub unter *Settings → Pages* bei *Source* „GitHub Actions“ wählen.
   GitHub Pages geht bei einem **privaten** Repository nur mit einem bezahlten Konto (GitHub Pro). Alternativ das Repository öffentlich machen. Die Seite selbst ist in beiden Fällen für jeden mit der Adresse erreichbar. Das ist unkritisch, weil dort keine Kinderdaten liegen: Die bleiben immer nur auf dem Tablet.

## Entwickeln am PC

```
node tools/serve.mjs
```

Dann im Browser http://localhost:8080 öffnen. Jede Änderung in `lernwelt/` ist nach dem Neuladen sofort zu sehen. Der Offline-Speicher ist dabei absichtlich aus.

Die fertige App so testen, wie sie aufs Tablet kommt (mit Offline-Speicher und Updates):

```
node tools/serve.mjs --dist
```

Der Server zeigt auch eine WLAN-Adresse an. Damit lässt sich die Lernwelt kurz am Tablet ansehen. Installieren und offline nutzen geht über diese Adresse aber nicht, dafür braucht der Browser https. Dafür ist die Testversion da.

## Neue Version veröffentlichen

1. **Testen**: Änderungen auf den Branch `test` pushen.
   ```
   git switch test        # beim ersten Mal: git switch -c test
   git merge main         # falls main inzwischen weiter ist
   # ... ändern, ansehen, committen ...
   git push origin test
   ```
   Nach etwa einer Minute ist die Testversion unter `…/test/` erreichbar. Am Tablet im Browser öffnen, ausprobieren. Unten rechts steht „Testversion“.
2. **Freigeben**: Auf GitHub einen Pull Request von `test` nach `main` öffnen und mergen. Eine Minute später ist die neue Version online.
3. **Zurücknehmen**: War etwas falsch, den Merge-Commit auf GitHub zurücknehmen (*Revert*). Die vorherige Version geht dann genauso als Update raus.

Unter *Actions* auf GitHub sieht man, ob die Veröffentlichung geklappt hat.

## Das Tablet

**Installieren** (einmalig, mit WLAN):

- **iPad**: Adresse in Safari öffnen, auf *Teilen* tippen, dann *Zum Home-Bildschirm*.
- **Android**: Adresse in Chrome öffnen, im Menü *App installieren* wählen. Alternativ im Elternbereich unter *Sicherung und Datenschutz* auf *Als App installieren*.

Danach startet die Lernwelt im Vollbild vom Startbildschirm und funktioniert ohne Internet. Auf dem iPad ist die installierte App auch deshalb wichtig, weil Safari Daten von Webseiten sonst nach einigen Wochen ohne Besuch löschen darf.

**Updates** laufen von selbst:

1. Bei jedem Start, beim Zurückkehren in die App und stündlich fragt die Lernwelt nach einer neuen Version (nur mit WLAN).
2. Gibt es eine, wird sie vollständig im Hintergrund geladen. Bricht das ab, bleibt einfach die alte Version aktiv.
3. Gewechselt wird erst beim nächsten Start der App, oder wenn die App mindestens 15 Minuten im Hintergrund lag und kein Spiel offen ist. Nie mitten in einem Spiel.

Im Elternbereich unter *Sicherung und Datenschutz → App und Updates* steht die installierte Version. Dort lässt sich auch sofort nach Updates suchen und eine geladene Version direkt starten.

**Lernstände** liegen nur im Speicher der App auf dem Tablet. Updates lassen sie unverändert. Verloren gehen sie, wenn die App gelöscht oder die Website-Daten im Browser gelöscht werden. Deshalb:

- Im Elternbereich ab und zu **Sicherung herunterladen** oder **Sicherung teilen** (z. B. per Mail an dich oder in die Cloud).
- Neues Tablet: Lernwelt installieren, im Elternbereich **Sicherung einspielen**.

## Android-App (APK)

Für Tablets, auf denen Chrome das Installieren nicht anbietet, etwa in einem Kinderkonto mit Family Link. Die App zeigt die Lernwelt in einem eigenen Fenster (WebView), unabhängig von Chrome.

- Sie lädt dieselbe Webadresse wie der Browser und bekommt **Updates der Lernwelt genauso von selbst**. Eine neue APK braucht es nur, wenn sich etwas im Ordner `android/` ändert.
- Ohne Internet beim allerersten Start springt eine mitgelieferte Kopie ein.
- Die Lernstände der App sind von denen in Chrome getrennt. Umzug: in Chrome eine Sicherung herunterladen, in der App einspielen.

**Bauen** (Ubuntu, Debian oder WSL, Pakete siehe Kopf des Skripts):

```
LERNWELT_SCHLUESSEL=/pfad/zum/signatur-ordner android/bauen.sh
```

Das Ergebnis liegt in `dist-android/lernwelt.apk`. Vorher in `android/version.properties` den `versionCode` um 1 erhöhen.

**Signaturschlüssel**: `lernwelt.p12` und `passwort.txt` gehören nie ins Repository. Ohne genau diesen Schlüssel lässt sich eine neue APK nicht über die installierte App legen. Dann bliebe nur Deinstallieren, und die Lernstände wären ohne Sicherung weg.

## Regeln für Änderungen am Code

- **Gespeicherte Daten nur abwärtskompatibel ändern.** Lernstände (`lernwelt.*` im localStorage, siehe `js/core.js`) und Spielstände der Spiele müssen nach einem Update weiter lesbar sein. Wenn sich ein Format ändert: Versionsnummer im Datensatz hochzählen und beim Laden die alte Form umwandeln, nie einfach verwerfen.
- **Keine Dateien aus dem Internet nachladen** (Schriften, Bibliotheken, Bilder). Alles gehört in `lernwelt/`, sonst fehlt es offline. Die Schriften liegen deshalb in `lernwelt/fonts/`.
- **Neue Dateien** in `lernwelt/` werden automatisch mit offline gespeichert. Ein neues Spiel kommt nach `lernwelt/games/<name>/` und wird in `js/catalog.js` angemeldet.
- `js/version.js` und `sw.js` erzeugt das Bau-Skript, nicht von Hand ändern.

## Technik in Kürze

- `lernwelt/js/pwa.js`: registriert den Service Worker, sucht Updates und entscheidet, wann gewechselt wird.
- `tools/sw.template.js`: Service Worker. Speichert alle Dateien einer Version, liefert sie offline aus und räumt alte Versionen erst nach dem Wechsel weg.
- `tools/build.mjs`: kopiert `lernwelt/` nach `dist/`, berechnet eine Versionskennung aus dem Inhalt aller Dateien und schreibt die Dateiliste in den Service Worker. Ändert sich nichts an der Lernwelt, bleibt die Kennung gleich und die Tablets laden nichts neu.
- `lernwelt/manifest.webmanifest` und `lernwelt/icons/`: Name und Symbol der App.
