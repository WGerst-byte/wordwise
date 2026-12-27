# Wordwise auf GitHub – veröffentlicht & einfach aktualisierbar

> **Status:** Wordwise ist seit **27.12.2026** über GitHub Pages veröffentlicht.
>
> | | |
> |---|---|
> | **Live-App** | **[wgerst-byte.github.io/wordwise](https://wgerst-byte.github.io/wordwise/)** |
> | **Quellcode** | [github.com/WGerst-byte/wordwise](https://github.com/WGerst-byte/wordwise) |
> | **Deployment** | GitHub Actions → GitHub Pages, Branch `main`, HTTPS erzwungen |
> | **Erster Lauf** | CI erfolgreich; GitHub-Pages-Lauf erfolgreich; Live-URL mit HTTP 200 geprüft |

Du musst nichts mehr einrichten oder veröffentlichen – die App ist bereits
online. Die folgenden Abschnitte erklären, was eingerichtet wurde, wie du
später Änderungen hochlädst und wie du bei Bedarf eine eigene Kopie anlegst.

## 1. Was bereits eingerichtet ist

- Lokales Git-Repository im Projektordner `C:\Users\Walter\Downloads\EnglischApp`,
  Branch `main`, Remote `origin` =
  `https://github.com/WGerst-byte/wordwise.git`.
- Öffentliches GitHub-Repository **`WGerst-byte/wordwise`** mit Beschreibung,
  Homepage und Topics.
- GitHub Pages auf **GitHub Actions** gestellt (`build_type: workflow`);
  HTTPS ist erzwungen.
- `.github/workflows/ci.yml`: baut den Wortschatz reproduzierbar neu, prüft,
  ob `data/source/words.json`, `data/vocab.json` und `data/vocab.js` aktuell
  sind, und führt Unit-Tests sowie die Daten-/PWA-Prüfung aus.
- `.github/workflows/pages.yml`: veröffentlicht bei jedem Push auf `main`
  den gesamten statischen Ordner über GitHub Pages.
- Die App ist unter **https://wgerst-byte.github.io/wordwise/** erreichbar;
  Manifest, Service Worker, Wortschatz, Icons und Screenshots wurden über
  HTTPS geprüft.

## 2. Später aktualisieren

### Mit GitHub Desktop (bequem)

1. GitHub Desktop öffnen. Falls der Ordner nicht in der Repository-Liste
   steht: **File → Add Local Repository…** → `C:\Users\Walter\Downloads\EnglischApp`
   auswählen. (Der Ordner ist bereits ein Git-Repository.)
2. Änderungen an der App vornehmen.
3. Links die Änderungen prüfen, eine kurze Zusammenfassung schreiben und
   **Commit to main** klicken.
4. **Push origin** klicken.
5. Unter [Actions](https://github.com/WGerst-byte/wordwise/actions) prüfen,
   ob **CI** und **GitHub Pages** grün sind. Nach etwa einer Minute ist die
   Änderung unter der Live-URL sichtbar (ggf. mit `Strg`+`F5` neu laden).

### Mit der Kommandozeile

Git ist auf diesem Rechner im GitHub-Desktop-Paket enthalten und nicht im
globalen `PATH`. Deshalb entweder GitHub Desktop verwenden oder in
PowerShell den gebündelten Git-Pfad nutzen (Versionsnummer ggf. anpassen):

```powershell
$git = "$env:LOCALAPPDATA\GitHubDesktop\app-4.0.1\resources\app\git\cmd\git.exe"
Set-Location "$env:USERPROFILE\Downloads\EnglischApp"
& $git status
& $git add -A
& $git commit -m "Kurze Beschreibung der Änderung"
& $git push
```

Alternativ kannst du Git for Windows installieren; danach genügen `git add
-A`, `git commit -m "…"` und `git push` im Projektordner.

**Wichtig:** Wurden Dateien geändert, die im `APP_SHELL` von `sw.js` stehen
(z. B. HTML, CSS, JS, Daten, Bilder), dort `VERSION` erhöhen (z. B.
`wordwise-v1.0.1`). Sonst zeigen bereits installierte Geräte unter Umständen
noch die alte App-Shell. Der Pages-Workflow deployt danach automatisch; die
App bietet bei geöffneter Seite „Eine neue Version von Wordwise ist
verfügbar“ mit „Jetzt aktualisieren“ an.

Vor größeren Änderungen ein JSON-Backup aus der App herunterladen und
`python scripts/build_vocab.py`, `npm test` sowie `npm run check:data`
laufen lassen. Der Build schreibt `data/source/words.json`, `data/vocab.json`
und `data/vocab.js`; diese drei Dateien gehören mit ins Commit.

## 3. Auf dem Smartphone installieren

Öffne **[wgerst-byte.github.io/wordwise](https://wgerst-byte.github.io/wordwise/)**
auf dem Gerät – die Seite ist per HTTPS erreichbar:

- **Android (Chrome):** Menü (⋮) → „App installieren“ oder „Zum
  Startbildschirm hinzufügen“.
- **iPhone/iPad (Safari):** Teilen-Symbol → „Zum Home-Bildschirm“ →
  „Hinzufügen“.
- **Desktop (Chrome/Edge):** Installationssymbol in der Adressleiste oder
  Browsermenü → „Wordwise installieren“.

In Wordwise selbst führen die Buttons **App installieren** zur Anleitung,
falls der Browser keinen automatischen Installationsdialog anbietet. Nach
dem ersten vollständigen Laden werden App-Shell, Wortschatz, Schriften,
Bilder und Icons vom Service Worker gespeichert; danach funktioniert die App
auch ohne Internet.

## 4. Nach einem Deploy prüfen

1. [wgerst-byte.github.io/wordwise](https://wgerst-byte.github.io/wordwise/)
   öffnen und die Begrüßung abschließen.
2. Eine Karte beantworten, Seite neu laden: Der Fortschritt bleibt erhalten.
3. In den DevTools unter **Application → Service Workers** prüfen, ob der
   Worker aktiv ist; unter **Cache Storage** liegt `static-wordwise-v1.0.0`.
4. Flugmodus/Offline-Modus aktivieren und die Seite neu laden: Sie muss
   weiter funktionieren.
5. Auf dem Smartphone installieren und die App einmal im Standalone-Modus
   öffnen.

## 5. Repository auf GitHub

Beschreibung, Homepage (`https://wgerst-byte.github.io/wordwise/`) und Topics
sind gesetzt. Optional kannst du unter **Settings → General → Social preview**
noch `assets/screenshots/desktop-heute.png` hochladen. Unter **Releases**
lässt sich bei Bedarf ein Release `v1.0.0` anlegen.

## 6. Eigene Kopie in einem anderen Repository veröffentlichen

Falls du die App einmal unter einem anderen Konto oder Repository-Namen
veröffentlichen möchtest:

1. Auf [github.com/new](https://github.com/new) ein leeres öffentliches
   Repository anlegen (kein README, keine `.gitignore`, keine Lizenz).
2. Im Projektordner das Remote umbiegen:

   ```powershell
   $git = "$env:LOCALAPPDATA\GitHubDesktop\app-4.0.1\resources\app\git\cmd\git.exe"
   Set-Location "$env:USERPROFILE\Downloads\EnglischApp"
   & $git remote set-url origin https://github.com/DEIN-NAME/DEIN-REPO.git
   & $git push -u origin main
   ```

3. Im neuen Repository **Settings → Pages → Build and deployment → Source**
   auf **GitHub Actions** stellen. Der enthaltene Workflow
   `.github/workflows/pages.yml` veröffentlicht die App dann unter
   `https://DEIN-NAME.github.io/DEIN-REPO/`.
4. Alle Pfade sind relativ (`./`), deshalb funktioniert das Projekt auch in
   einem Unterordner wie `/DEIN-REPO/` ohne Anpassung. Die Datei `.nojekyll`
   ist enthalten.

**Falls Actions nicht verfügbar sind:** Unter Settings → Pages →
„Deploy from a branch“ wählen, Branch `main`, Ordner `/ (root)`. Der
Workflow kann dann unverändert im Repository bleiben.

## 7. Rechte an der Wortliste

Die MIT-Lizenz deckt Code und Dokumentation. Die 15 Themen und 1.940
Quellzeilen stammen aus der zuvor erstellten Palabra-App des
Projekteigentümers. Die englischen Wörter, Alternativen, Beispielsätze und
Lernhilfen wurden für Wordwise neu erstellt (Stand 27.12.2026); es wurde
keine fremde Wortliste mit anderer Lizenz eingebunden.

Die thematische Vorlage ist im öffentlichen Repository enthalten. Falls du
die Rechte an dieser Vorlage nicht selbst halten solltest, prüfe die
Weitergabe vor einer öffentlichen Veröffentlichung oder ersetze sie durch
eine eigene Liste; die Quelle ist in [data/README.md](../data/README.md)
beschrieben.
