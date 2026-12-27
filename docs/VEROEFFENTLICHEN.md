# Wordwise auf GitHub veröffentlichen

> **Status:** Die App ist vollständig lokal fertig und für GitHub Pages vorbereitet,
> aber in diesem Arbeitsschritt **noch nicht veröffentlicht** worden. Es gibt
> noch keine öffentliche Wordwise-URL. Die Anleitung unten beschreibt, wie du
> das Projekt in ein eigenes GitHub-Repository hochlädst und die enthaltenen
> Workflows aktivierst.

Der Projektordner enthält die fertige App, die GitHub-Workflows und alle
Daten. Ein lokales Git-Repository mit Remote wurde noch nicht angelegt; die
Schritte unten führen dich von null bis zur eigenen Pages-Adresse.

## 1. GitHub-Repository anlegen

1. Auf [github.com/new](https://github.com/new) ein neues Repository anlegen,
   z. B. `wordwise`.
2. **Kein** README, **keine** `.gitignore` und **keine** Lizenz auf GitHub
   hinzufügen – diese Dateien sind schon im lokalen Projekt.
3. Als Sichtbarkeit „Public“ wählen (für GitHub Pages im Free-Tarif nötig).

## 2. Lokales Repository verbinden und pushen

Git muss installiert sein. Alternativ kannst du [GitHub Desktop](https://desktop.github.com/)
öffnen, „Add existing repository“ wählen und den Projektordner hinzufügen.
Für die Kommandozeile im Projektordner:

```powershell
cd C:\Users\Walter\Downloads\EnglischApp
git init -b main
git add .
git commit -m "Wordwise v1.0.0"
git remote add origin https://github.com/DEIN-NAME/wordwise.git
git push -u origin main
```

`DEIN-NAME` durch deinen GitHub-Benutzernamen ersetzen. Falls `origin` schon
existiert:

```powershell
git remote set-url origin https://github.com/DEIN-NAME/wordwise.git
git push -u origin main
```

Beim ersten Push fragt Git nach Zugangsdaten. Nutze am besten GitHub Desktop
oder einen Personal Access Token bzw. `gh auth login`; dein Passwort wird nicht
mehr akzeptiert. Ein eventuell vorhandener `_work/`-Ordner ist nur lokale
Entwicklungswerkstatt und gehört nicht ins Repository; er steht in
`.gitignore`. Die hier ausgelieferte Fassung wurde ohne ihn gepackt.

## 3. GitHub Pages aktivieren

1. Im Repository **Settings → Pages** öffnen.
2. Unter **Build and deployment → Source** die Option **GitHub Actions**
   auswählen (nicht „Deploy from a branch“).
3. Der Workflow `.github/workflows/pages.yml` startet automatisch nach dem
   Push auf `main`. Unter **Actions** den Lauf „GitHub Pages“ beobachten.
4. Nach etwa einer Minute erscheint die Adresse:
   `https://DEIN-NAME.github.io/wordwise/`

Alle Pfade sind relativ (`./`), deshalb funktioniert das Projekt auch in
einem Unterordner wie `/wordwise/` ohne Anpassung. Die Datei `.nojekyll` ist
enthalten.

**Falls Actions nicht verfügbar sind:** Unter Settings → Pages →
„Deploy from a branch“ wählen, Branch `main`, Ordner `/ (root)`. Der
Workflow kann dann unverändert im Repository bleiben.

## 4. Auf dem Smartphone installieren

Die Seite muss über **HTTPS** erreichbar sein – bei GitHub Pages ist das
automatisch der Fall. Öffne die Pages-Adresse:

- **Android (Chrome):** Menü (⋮) → „App installieren“ oder „Zum
  Startbildschirm hinzufügen“.
- **iPhone/iPad (Safari):** Teilen-Symbol → „Zum Home-Bildschirm“ →
  „Hinzufügen“.
- **Desktop (Chrome/Edge):** Installationssymbol in der Adressleiste oder
  Browsermenü → „Wordwise installieren“.

In Wordwise selbst führen die Buttons **App installieren** (Sidebar, mobil
oben rechts bzw. in den Einstellungen) zur Anleitung, falls der Browser
keinen automatischen Installationsdialog anbietet.

Nach dem ersten vollständigen Laden werden App-Shell, Wortschatz, Schriften,
Bilder und Icons vom Service Worker gespeichert. Danach funktioniert Wordwise
auch ohne Internet. Der erste Besuch und die Installation benötigen noch
eine Verbindung.

## 5. Nach dem ersten Deploy prüfen

1. `https://DEIN-NAME.github.io/wordwise/` öffnen und die Begrüßung abschließen.
2. Eine Karte beantworten, Seite neu laden: Der Fortschritt bleibt erhalten.
3. In den DevTools unter **Application → Service Workers** prüfen, ob der
   Worker aktiv ist; unter **Cache Storage** liegt `static-wordwise-v1.0.0`.
4. Flugmodus/Offline-Modus aktivieren und die Seite neu laden: Sie muss
   weiter funktionieren.
5. Auf dem Smartphone installieren und die App einmal im Standalone-Modus
   öffnen.
6. In den Einstellungen ein JSON-Backup herunterladen und die Datei
   aufbewahren.

## 6. Repository auf GitHub hübsch machen

- **About:** Beschreibung z. B. „Offlinefähige Englisch-Lern-PWA mit 1.817
  Grundwörtern, SRS, Import und Fortschritt – ohne Konto und Tracking.“
- **Topics:** `english`, `englisch`, `language-learning`, `pwa`,
  `offline-first`, `spaced-repetition`, `vanilla-javascript`, `education`.
- **Website:** deine Pages-Adresse.
- **Social Preview:** `assets/screenshots/desktop-heute.png` hochladen.
- **Releases:** Nach dem ersten Deploy ein Release `v1.0.0` anlegen.

## 7. Später aktualisieren

1. Änderungen committen und auf `main` pushen.
2. Wurden Dateien geändert, die im `APP_SHELL` von `sw.js` stehen, dort
   `VERSION` erhöhen (z. B. `wordwise-v1.0.1`). Sonst zeigen installierte
   Geräte u. U. noch die alte App-Shell.
3. Der Pages-Workflow deployt automatisch. Die App zeigt bei geöffneter
   Seite „Eine neue Version von Wordwise ist verfügbar“ mit
   „Jetzt aktualisieren“.
4. Vor größeren Änderungen ein JSON-Backup aus der App herunterladen und
   `python scripts/build_vocab.py` sowie `npm test` laufen lassen.

## 8. Rechte an der Wortliste

Die MIT-Lizenz deckt Code und Dokumentation. Die 15 Themen und 1.940
Quellzeilen stammen aus der zuvor erstellten Palabra-App des
Projekteigentümers. Die englischen Wörter, Alternativen, Beispielsätze und
Lernhilfen wurden für Wordwise neu erstellt (Stand 27.12.2026); es wurde
keine fremde Wortliste mit anderer Lizenz eingebunden.

Vor einer öffentlichen Veröffentlichung bitte prüfen, ob die thematische
Vorlage aus der Palabra-App weitergegeben werden darf, oder die Quelle in
[data/README.md](../data/README.md) ergänzen. Die App bezieht ihren Wortschatz
aus `data/vocab.js`; für eine ganz andere Liste genügen Anpassungen an
`data/source/` und `scripts/build_vocab.py`.
