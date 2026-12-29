# Wordwise · Englisch, das bleibt.

**Die offlinefähige Englisch-Lern-App fürs Handy, Tablet und den Desktop – für jedes Alter und in deinem Tempo.**
1.817 Grundwörter aus 15 Themen, jedes mit Beispielsatz und deutscher Übersetzung, kluge Wiederholungen, eigene Wortlisten und Fortschritt – ohne Konto, ohne Backend, ohne Tracking.

**Live:** [wgerst-byte.github.io/wordwise](https://wgerst-byte.github.io/wordwise/) · **Quellcode:** [github.com/WGerst-byte/wordwise](https://github.com/WGerst-byte/wordwise)

Wordwise ist die Englisch-Schwester der Spanisch-App **Palabra**: gleiche ruhige Lernidee, gleiches Designsystem, gleiche Datenschutzversprechen – aber ein neu erstellter englischer Wortschatz, englische Antwortlogik und eine eigene Wortmarke. Für die Einrichtung brauchst du keinen neuen Prompt; die Spanisch-App diente als Bauplan.

| Desktop | Smartphone |
|:---:|:---:|
| ![Wordwise – Heute-Ansicht mit Tagesziel, Wiederholungen und Thema des Tages](assets/screenshots/dashboard.png) | ![Wordwise – Lernen auf dem Smartphone](assets/screenshots/mobile-lernen.png) |

[![Lizenz: MIT](https://img.shields.io/badge/Lizenz-MIT-B4482F.svg)](#wortschatz--lizenz)
[![PWA](https://img.shields.io/badge/PWA-installierbar-256B4E.svg)](#auf-dem-smartphone-installieren)
[![Keine Abhängigkeiten](https://img.shields.io/badge/Laufzeit-0%20Abhängigkeiten-72500F.svg)](#technik)

> **Hinweis zu den Badges:** Sie sind reine README-Grafiken. Die App selbst lädt zur Laufzeit nichts von außen.

## Auf einen Blick

- **1.817 Lernkarten** aus 1.940 Einträgen der thematischen Vorlage – 123 echte Genus-, Flexions- oder Synonym-Dubletten wurden zusammengeführt, nichts wurde gekürzt oder stillschweigend weggelassen.
- **Alle Karten mit Beispielsatz** auf Englisch und Deutsch, dazu **34 Merkhilfen**, **17 falsche Freunde** mit Erklärung und **44 Wörter mit Verwechslungshinweis**.
- **Für jedes Alter:** drei Schriftgrößen (Standard, Groß, Sehr groß), ruhige Bewegung, klare Führung, ein 5-Minuten-Preset und Vorlesen – ohne Zeitlimit und ohne Bestrafung.
- **710 Karten mit geprüften Antwort-Alternativen**: britische Hauptform plus amerikanische Schreibweise oder gleichwertige Begriffe (z. B. `film`/`movie`, `flat`/`apartment`, `colour`/`color`).
- **Echte Lernlogik:** SM-2-inspirierte Spaced Repetition, adaptive Auswahl, wechselnde Richtungen, Multiple Choice, freies Schreiben und Lückensätze aus echten Beispielsätzen.
- **Verzeihende Antwortprüfung:** Groß-/Kleinschreibung, Artikel, Infinitiv-`to`, Kurz-/Langformen und kleine Tippfehler werden sinnvoll behandelt; britisch/amerikanische Schreibvarianten gelten als „fast richtig“. Erklärung statt Strafe.
- **Nicht raten müssen:** „Lösung zeigen“ deckt die Antwort auf, zählt als noch nicht gewusst und plant die Karte für dieselbe Runde neu ein.
- **Eigene Wörter:** Import per CSV oder Markdown (Datei-Upload, Drag & Drop oder Textarea), Vorschau, Duplikaterkennung, Aktualisieren eigener Einträge, CSV-Export.
- **Lokal & sicher:** Speicherung im `localStorage`, vollständiges JSON-Backup, Wiederherstellung, Fortschritt zurücksetzen. Kein Konto, keine Cloud, keine Telemetrie.
- **Offline-PWA:** Manifest, Icons, Screenshots, Service Worker und App-Shell-Cache. Nach dem ersten Laden funktioniert die App ohne Netz.
- **Barrierefrei & responsiv:** Tastaturbedienung, sichtbare Fokusringe, Fokusfalle in Dialogen, `aria-live`, drei Schriftgrößen, systemische und app-interne reduzierte Bewegung, helles/dunkles Theme und mobile Bottom-Navigation.
- **Keine Dark Patterns:** Keine Werbung, keine Kaufanreize, keine Push-Nötigung, keine Bestrafung, kein Vergleich mit anderen.

## Schnellstart

Voraussetzung: **Node.js ≥ 20** (nur für den lokalen Server; die App selbst hat keine Laufzeit-Abhängigkeiten).

```bash
node scripts/serve.mjs --port 4173
# → http://127.0.0.1:4173/
```

Alternativ genügt jeder andere statische Server, z. B. `python3 -m http.server 4173`.

> **Wichtig:** Bitte die Seite über `http://localhost` (oder HTTPS) öffnen, nicht per Doppelklick als `file://`. ES-Module und Service Worker benötigen einen HTTP-Ursprung. Für die PWA-Installation ist `localhost` oder HTTPS erforderlich – GitHub Pages liefert HTTPS automatisch.

Beim ersten Start fragt Wordwise nach deinem Rhythmus (5, 10 oder 15 Minuten) und startet direkt in die erste Lerneinheit. Alles lässt sich später in den Einstellungen anpassen.

## Veröffentlichung & Updates

**Status:** Veröffentlicht am 27.12.2026 unter **[wgerst-byte.github.io/wordwise](https://wgerst-byte.github.io/wordwise/)**; letzte Weiterentwicklung am 29.12.2026 (für jedes Alter, siehe [docs/WEITERENTWICKLUNG.md](docs/WEITERENTWICKLUNG.md)). Der Quellcode liegt unter **[github.com/WGerst-byte/wordwise](https://github.com/WGerst-byte/wordwise)**; GitHub Pages wird über GitHub Actions aus dem Branch `main` deployt. CI und Pages-Läufe waren erfolgreich.

Das lokale Repository ist eingerichtet (`main`, Remote `origin`). Für Updates genügt ein Commit und ein Push auf `main` – GitHub Desktop oder die Kommandozeile; die Workflows unter `.github/workflows/` starten CI und Deployment automatisch. Für eine eigene Kopie in einem anderen Repository: leeres GitHub-Repository anlegen, `origin` auf die eigene Adresse setzen, `main` pushen und unter **Settings → Pages → Source** „GitHub Actions“ wählen. Die ausführliche Anleitung (inkl. GitHub Desktop, Fallback ohne Actions, Updates und Rechtecheck) steht in **[docs/VEROEFFENTLICHEN.md](docs/VEROEFFENTLICHEN.md)**.

Enthalten sind außerdem:

- `.github/workflows/pages.yml` – automatisches Deployment auf GitHub Pages
- `.github/workflows/ci.yml` – Daten-Build, Tests und PWA-Konsistenz bei jedem Push/PR
- `.github/ISSUE_TEMPLATE/` – Bug- und Ideenvorlagen
- `LICENSE` (MIT für Code), `CONTRIBUTING.md`, `.gitignore`, `.gitattributes`, `.editorconfig`
- `docs/VEROEFFENTLICHEN.md`, `docs/QA.md`, `docs/import-vorlage.csv`, `docs/import-beispiel.md`
- `docs/UX-AUDIT.md` – Bestandsaufnahme, Usability-Findings und die umgesetzten Verbesserungen (Stand 28.12.2026)
- `docs/WEITERENTWICKLUNG.md` – Weiterentwicklung für unterschiedliche Alters- und Bedürfnisgruppen (Stand 29.12.2026)

## Auf dem Smartphone installieren

Wordwise ist eine installierbare **PWA** – kein App-Store, keine Anmeldung, keine Kosten. Nach dem ersten Laden liegen alle Dateien im Cache. Öffne auf dem Smartphone einfach **[wgerst-byte.github.io/wordwise](https://wgerst-byte.github.io/wordwise/)** und installiere die App wie unten beschrieben.

| Gerät | Installation |
|---|---|
| **Android (Chrome)** | Seite öffnen → Menü ⋮ → „App installieren“ bzw. „Zum Startbildschirm hinzufügen“ |
| **iPhone / iPad (Safari)** | Seite öffnen → Teilen-Symbol → „Zum Home-Bildschirm“ → „Hinzufügen“ |
| **Desktop (Chrome/Edge)** | Installationssymbol in der Adressleiste oder Browsermenü → „Wordwise installieren“ |

In der App findest du unter **App installieren** (Sidebar bzw. mobil oben rechts und in den Einstellungen) eine plattformspezifische Anleitung, falls der Browser keinen automatischen Dialog zeigt. Die Seite muss dafür über **HTTPS** geladen sein – GitHub Pages erledigt das.

Nach der Installation:

- eigenes App-Icon, Vollbild-Start und eigenständiges Fenster
- offline weiterlernen (App-Shell, Wortschatz, Schriften, Icons und Screenshots sind gecacht)
- Tagesfortschritt und Einstellungen bleiben lokal gespeichert
- optionale Sprachausgabe über die englische Systemstimme des Geräts (ob diese offline verfügbar ist, hängt vom Gerät ab)

## So lernst du mit Wordwise

### Eine Runde

1. **Heute** zeigt Tagesziel, fällige Wiederholungen, neue Wörter, Serie und ein Thema des Tages.
2. **Lernen** plant eine Einheit aus fälligen Wiederholungen und – im Rahmen deines Tageskontingents – neuen Wörtern. Die Länge folgt deiner gewählten Einheitendauer (Standard: 10 Minuten ≈ 12 Karten).
3. Du beantwortest pro Karte eine Frage: Multiple Choice, freies Schreiben oder – bei bekannten Wörtern – einen Lückensatz aus dem Beispielsatz, je nach Sicherheit und Einstellung.
4. Nach jeder Antwort gibt es sofort Feedback: Lösung, Beispielsatz, ggf. Merkhilfe, falscher Freund oder Verwechslungshinweis.
5. Nicht gewusste Karten kommen in derselben Runde noch einmal. Wer nicht raten möchte, wählt vorher „Lösung zeigen“; das zählt als noch nicht gewusst. Falsch ist Teil des Lernens – ohne Strafe, ohne Punktabzug.
6. Am Ende zeigt die Auswertung Karten, „auf Anhieb richtig“, neue Wörter und Zeit. Bei richtiger Antwort kannst du optional „Das war leicht“ wählen.

### Spaced Repetition

Die App nutzt einen bewusst schlanken, **SM-2-inspirierten** Planer mit vier Bewertungen:

| Bewertung | Auslöser | Wirkung |
|---|---|---|
| `again` | Antwort nicht gewusst oder Lösung aufgedeckt | fällig heute, Ease −0,20, Meisterschaft sinkt, Karte wird einmal in der Runde wiederholt |
| `hard` | fast richtig (Schreibvariante/Tippfehler) oder mit Tipp gelöst | kurzes Intervall (1 Tag, danach +20 % bzw. +1 Tag), Ease −0,15 |
| `good` | frei richtig | 1 → 3 → ca. 8 → 20 → … Tage (Intervall × Ease) |
| `easy` | freiwillig „Das war leicht“ | 3 → ca. 10 → … Tage, Ease +0,12, schnellere Meisterschaft |

Ease startet bei 2,5 (Grenzen 1,3–3,0), Intervalle sind auf 365 Tage begrenzt. Die Meisterschaft (0–100 %) wächst mit jeder richtigen Begegnung und sinkt bei Fehlern; ab 80 % gilt ein Wort als **gemeistert**, ab 45 % als **gefestigt**. Das ist eine didaktische Heuristik, keine wissenschaftliche Garantie – und keine Note.

### Adaptive Auswahl

- **Fällige zuerst:** Überfällige und heute fällige Karten haben Vorrang. Freie Plätze werden mit neuen Wörtern gefüllt.
- **Tageskontingent:** Neue Wörter werden nur eingeführt, solange `neue Wörter pro Tag − heute schon eingeführte` Platz lässt. Eingeführte Wörter werden über `firstSeenAt` tagesgenau gezählt.
- **Themen mischen:** Fällige und neue Karten werden abwechselnd über Themen verteilt; aufeinanderfolgende Karten mit demselben Thema werden möglichst vermieden. Auch die Auswahl neuer Wörter greift reihum über die vorhandenen Themen, damit schon die erste Lektion eine Mischung ist und nicht aus einem einzigen Themenblock besteht.
- **Richtung nach Erfahrung:** „Gemischt“ beginnt mit Erkennen (EN→DE) und wählt danach die Richtung mit weniger Übung bzw. schwächerer Trefferquote. So wird aus Erkennen schrittweise Abrufen (DE→EN).
- **Übungsform nach Sicherheit:** Neue Wörter und die erste Begegnung in einer Richtung sind Multiple Choice. Mit wachsender Sicherheit kommt Schreiben hinzu; in den Einstellungen lässt sich beides fest vorgeben. In gemischten Runden und im Schreibmodus wird bei bekannten Wörtern gelegentlich aus einer Schreibaufgabe ein Lückensatz; die Satzaufgaben lassen sich in den Einstellungen abschalten.
- **Sanfte Ablenker:** Falsche Optionen sind nie gültige Alternativübersetzungen. Bevorzugt kommen sie aus demselben Thema und aus den kuratierten Verwechslungspaaren.
- **Fehler erneut sehen:** Eine falsch beantwortete oder aufgedeckte Karte wird nach drei Karten erneut eingereiht – höchstens einmal pro Runde. Auch danach bleibt sie für die nächste Wiederholung vorgemerkt.

### Antwortprüfung auf Englisch

Die Prüfung ist absichtlich freundlich, aber nicht beliebig:

- Groß-/Kleinschreibung, Satzzeichen und ein führender Artikel (`the`, `a`, `an`) sind egal. Bei Verben darf ein `to` vor dem Infinitiv stehen.
- **Britisches Englisch ist die Hauptform.** Amerikanische Schreibweisen (`colour`/`color`, `centre`/`center`, `organise`/`organize`, `travelling`/`traveling`, `grey`/`gray` u. a.) werden als **fast richtig** akzeptiert – mit Hinweis auf die Hauptform. Die Toleranz lässt sich in den Einstellungen abschalten.
- **Kurz- und Langformen** gelten als gleichwertig: `don't` = `do not`, `can't` = `cannot`; ein fehlender Apostroph (`dont`, `its` für `it's`) wird verziehen, ein zusätzlicher falscher Apostroph nicht.
- **Deutsche Umlaute** dürfen umschrieben werden (`ue`, `oe`, `ae`, `ss`), z. B. `fuenf` für `fünf`. Leere oder falsche Antworten werden klar unterschieden.
- **Ein Tippfehler** (Damerau-Levenshtein 1) wird ab fünf Zeichen verziehen; bei vier Zeichen nur ein vertauschtes Buchstabenpaar. Bekannte Wörter und Verwechslungspaare werden **nicht** als Tippfehler verziehen: `quiet` ≠ `quite`, `form` ≠ `from`, `dessert` ≠ `desert`.
- **Mehrdeutige Wörter** akzeptieren alle passenden Übersetzungen. Zusätzlich hinterlegte gleichwertige Begriffe (`acceptEn`, z. B. `film`/`movie`, `lift`/`elevator`) und Synonymgruppen sind gültig.
- **Disambiguierende Klammern** im deutschen Prompt sind optional: Auf `fish` sind sowohl `Fisch` als auch `Fisch (Speise)` richtig; der Klammerzusatz erklärt nur die gemeinte Bedeutung.
- Ein genutzter Tipp führt zu `hard`; die „Leicht“-Option gibt es nur bei frei richtiger Antwort ohne Tipp.
- **Satzaufgaben** nutzen einen echten Beispielsatz, in dem die gesuchte Grundform exakt vorkommt (Groß-/Kleinschreibung egal). Die deutsche Übersetzung bleibt als Kontext sichtbar; die normale Antwortprüfung mit Schreibvarianten und Tippfehlertoleranz gilt weiterhin.

Einstellbar sind Schreibvarianten- und Tippfehlertoleranz. Wer strenger üben möchte, schaltet sie einfach aus.

### Didaktische Leitlinien

- **Erkennen vor Abrufen:** Produktion wird erst allmählich verlangt.
- **Interleaving:** Themen wechseln, damit Wörter nicht nur im Themenblock abrufbar sind.
- **Kontext statt Vokabelisolat:** Jede Karte hat einen Beispielsatz; Lückensätze holen das Wort gelegentlich direkt aus dem Satz ab, Merkhilfen und Verwechslungshinweise verankern Besonderheiten.
- **Positive Fehlerkultur:** Fehler werden erklärt, nicht bestraft; es gibt keine Serien-Verluste oder Beschämung.
- **Nicht raten müssen:** Wer unsicher ist, kann die Lösung aufdecken. Das kostet keinen Punkt und keine Serie, zählt aber ehrlich als noch nicht gewusst; die Karte kommt erneut.
- **Autonomie:** Tagesziel, Tempo, Richtung, Antwortform, Satzaufgaben, Toleranzen, Audio, Theme, Schriftgröße und Bewegung sind einstellbar. Nichts drängt.
- **Für jedes Alter:** Große Schrift, ruhige Bewegung, klare Beschriftungen, Vorlesen und ein sanfter Einstieg mit fünf Minuten unterstützen Kinder, Wiedereinsteiger:innen und ältere Lernende gleichermaßen. Die App schreibt niemandem ein Alter oder Tempo vor.
- **Transparenz:** Jede Karte zeigt im Wortschatz ihren Lernstand, die nächste Wiederholung und die Treffer je Richtung.

### Lesbarkeit & Tempo

- **Schriftgröße:** Standard, Groß oder Sehr groß – auf dem Willkommensbildschirm direkt wählbar (auf sehr kurzen Displays über die Einstellungen) und für die ganze App gültig.
- **Ruhige Bewegung:** Die Systemeinstellung „Bewegung reduzieren“ wird immer respektiert. Zusätzlich kannst du in den Einstellungen „Ruhige Bewegung“ einschalten; Animationen und weiche Scrolls werden dann app-weit reduziert.
- **Sanfter Start:** Das 5-Minuten-Preset eignet sich für Kinder, Wiedereinsteiger:innen und alle, die klein anfangen möchten. Es gibt kein Zeitlimit und keine Pflicht, eine Serie zu halten.
- **Gut lesbare Oberfläche:** Klare Beschriftungen, ausreichend große Schaltflächen, fokussierte Lernansicht und Rückmeldungen in einfacher Sprache.

## Wortschatz

| Kennzahl | Wert |
|---|---:|
| Einträge in der thematischen Vorlage (`source-entries.json`) | 1.940 |
| Zusammengeführte Genus-/Flexions-/Synonym-Dubletten | 123 |
| Lernkarten | **1.817** |
| Unterschiedliche englische Lemmata | 1.727 |
| Themen | 15 |
| Karten mit Beispielsatz | 1.817 (100 %) |
| Karten mit geprüften Antwort-Alternativen | 710 |
| Kuratierte Merkhilfen | 34 |
| Falsche Freunde mit Erklärung | 17 |
| Wörter mit Verwechslungshinweis | 44 |

Die 15 Themen und 1.940 Quellzeilen stammen aus der Spanisch-Vorlage der zuvor erstellten Palabra-App. Für jede Zeile wurde eine **neue englische Karte** erstellt: natürliche englische Entsprechung, ein neuer englischer Beispielsatz und dessen deutsche Übersetzung. Die spanische Ausgangs-ID bleibt zur Nachvollziehbarkeit erhalten (`w0001`–`w1940`, mit Lücken bei zusammengeführten Einträgen). Echte Doppelungen – etwa `profesor`/`profesora` → `teacher`, `mucho`/`mucha` → `much` oder `pasta`/`noodles` – teilen sich eine Karte; die deutschen Prompts nennen dann beide Formen (`Lehrer/in`, `Kollege/Kollegin`). Wo eine deutsche Form mehrere englische Konzepte trifft, bleibt die Karte getrennt und wird erklärt, z. B. `Fisch (Speise)`/`Fisch (Tier)` oder `spielen (Instrument)`/`spielen (Spiel)`.

Die englischen Übersetzungen, Beispielsätze, Alternativen und Lernhilfen wurden für dieses Projekt neu erstellt (Stand 27.12.2026) und in zwei unabhängigen Lektoratsdurchgängen geprüft: 990 Karten im ersten, 828 im zweiten Bereich, zusammen **148 Befunde** (67 Muss, 81 Vorschläge), alle umgesetzt. Die Berichte und Korrekturen stehen unter [`data/source/reviews/`](data/source/reviews/), die Einzelheiten in [`data/README.md`](data/README.md) und [`docs/QA.md`](docs/QA.md).

Die Felder `level`, `wordClass`, `gender`, `plural` und `verbForms` bleiben bewusst `null`, weil die Vorlage diese Angaben nicht systematisch hergibt. So werden keine falschen Präzisionsdaten erfunden. Die Karten nennen die britische Hauptform; häufige US-Varianten und synonyme Antworten stehen in `acceptEn`.

## Eigene Wörter importieren

**Import & Daten** bietet Datei-Upload, Drag & Drop und eine Textarea. Nach „Vorschau anzeigen“ siehst du erkannte Wörter, neue/bereits vorhandene Einträge, Fehler mit Zeilennummern und wählst:

- **Vorhandene überspringen** (Standard): neue Wörter werden hinzugefügt, bestehende bleiben unverändert.
- **Eigene Wörter aktualisieren**: Thema und Beispielsätze vorhandener eigener Einträge werden aufgefrischt. Eingebaute Wörter werden nie überschrieben.

### Markdown

Themen als Überschrift `## Thema`, darunter Paare mit Gedankenstrich, Pipe oder Tabulator. Mehrere Paare pro Zeile trennst du mit Semikolon. Eine erste `#`-Überschrift wird als Dokumenttitel ignoriert.

```markdown
## Reisen
- ferry – die Fähre; luggage – das Gepäck
- delay | die Verspätung
```

Beispielsätze sind im Markdown-Import nicht vorgesehen – dafür CSV verwenden. Fertige Datei: [docs/import-beispiel.md](docs/import-beispiel.md).

### CSV

Kopfzeile empfohlen; Trennzeichen Semikolon, Komma oder Tabulator. Beispiele sind optional. Anführungszeichen schützen Semikolons, Kommas und Zeilenumbrüche. Akzeptierte Spaltennamen sind `en`, `de`, `topic`, `exampleEn`, `exampleDe` (auch deutsche Varianten wie `englisch`, `deutsch`, `thema`, `beispiel_en`, `beispiel_de`).

```csv
en;de;topic;exampleEn;exampleDe
commute;pendeln;Alltag;I commute to work by train.;Ich pendle mit dem Zug zur Arbeit.
cosy;gemütlich;Alltag;The little café feels very cosy.;Das kleine Café ist sehr gemütlich.
```

Ohne Kopfzeile gilt die Reihenfolge `en, de, topic, exampleEn, exampleDe`. Fertige Datei: [docs/import-vorlage.csv](docs/import-vorlage.csv).

**Grenzen & Verhalten:** maximal 2 MB, maximal 160 Zeichen für `en`, 200 für `de`, 80 für `topic`, je 500 für die Beispiele. Dateiendungen `.csv`, `.md`, `.markdown`, `.txt`. Eigene Wörter erhalten stabile IDs (`c-…`) und werden mit dem Startwortschatz zusammen gelernt. Duplikate werden über normalisiertes `en` + `de` erkannt. Im Markdown-Import haben eigene Wörter zunächst keinen Beispielsatz; die App sagt das freundlich und du kannst ihn per CSV-Update nachliefern.

## Daten, Backup & Offline

- **Speicherort:** `localStorage` unter `wordwise.state.v1`; die laufende Einheit zusätzlich unter `wordwise.session.v1`, damit ein Reload mitten im Feedback nichts verliert.
- **Backup:** In „Import & Daten“ erstellst du ein JSON-Backup mit Lernständen, Tagesaktivität, Einstellungen, Favoriten und eigenen Wörtern. Die Wiederherstellung fragt nach, zeigt eine Zusammenfassung und ersetzt den aktuellen Stand.
- **Eigene Wörter als CSV:** separat sicherbar und wieder importierbar.
- **Zurücksetzen:** „Fortschritt zurücksetzen“ behält Einstellungen und eigene Wörter; „Alle Daten löschen“ führt zurück zur Begrüßung. Beides ist bestätigungspflichtig.
- **Löschung von Websitedaten:** Wenn du die Websitedaten im Browser löschst, ist auch der Lernstand weg. Ein JSON-Backup schafft Sicherheit.
- **Kein Konto, kein Server:** Es gibt keine Anmeldung, keine Synchronisation und keine Übertragung an Dritte. Backup-Dateien verlassen dein Gerät nur, wenn du sie selbst weitergibst.
- **Offline:** Der Service Worker cacht 38 App-Shell-Einträge (HTML, CSS, JS, Fonts, Wortschatz, Icons, Manifest-Screenshots). Navigationen sind network-first mit Cache-Fallback; statische Dateien cache-first. Ein Update-Hinweis ermöglicht die kontrollierte Aktivierung einer neuen Version.
- **Audio:** Die optionale Sprachausgabe nutzt ausschließlich die Browser-Sprachsynthese (`speechSynthesis`) mit englischer Stimme (`en-GB` bevorzugt). Es wird kein Audio heruntergeladen und kein Dienst aufgerufen. Ob eine englische Stimme offline verfügbar ist, hängt vom Browser/Gerät ab. Ohne Audio funktioniert alles andere vollständig.

## Tastenkürzel

| Taste | Wirkung |
|---|---|
| `1` – `4` | Antwort in Multiple Choice wählen |
| `Enter` | Antwort prüfen bzw. in der Auflösung weitergehen |
| `H` / `Alt`+`H` | Tipp einblenden (wenn verfügbar); `Alt`+`H` funktioniert auch im Schreibfeld |
| `L` / `Alt`+`L` | Englisch anhören; `Alt`+`L` funktioniert auch im Schreibfeld |
| `E` | Nach frei richtiger Antwort als „leicht“ bewerten |
| `Esc` | Offenen Dialog schließen |
| `?` | Übersicht der Tastenkürzel öffnen |
| `Tab` / `Shift`+`Tab` | Zwischen Bedienelementen wechseln; in Dialogen bleibt der Fokus gefangen |
| `Leertaste` / `Enter` | Schaltflächen und Links auslösen |

`H` und `L` greifen nicht, während du in ein Textfeld tippst – so bleiben Buchstaben deiner Eingabe vorbehalten. Die vollständige Übersicht ist auch in der App über „Tastenkürzel“ (Sidebar bzw. `?`) erreichbar.

## Barrierefreiheit & Design

- **WCAG-AA-Farbkontraste** in hellem und dunklem Theme; semantische Farbtokens.
- **Tastaturbedienung** für alle Funktionen; `:focus-visible`-Ringe; Skip-Link; logische Fokusführung; Fokusfalle und `Esc` in Dialogen; Fokus kehrt nach dem Schließen zurück.
- **Screenreader-Unterstützung:** Landmarks, Labels, `aria-current`, `aria-pressed`, `aria-live`-Statusmeldungen, Fortschrittsbalken mit Werten, Diagramme mit zusammenfassendem `aria-label` und Tabellen-Fallback.
- **Schriftgröße:** Drei Stufen (Standard, Groß, Sehr groß) skalieren die gesamte App; auf schmalen Displays bleibt der Start-Button auch bei großer Schrift erreichbar.
- **Bewegung:** `prefers-reduced-motion` und der app-interne Schalter „Ruhige Bewegung“ reduzieren Übergänge und Scroll-Animationen; keine essenziellen Animationen.
- **Responsiv:** Desktop-Sidebar, mobile Bottom-Navigation, Touch-Ziele, Bottom-Sheet-Dialoge, kein horizontaler Überlauf bei 320, 360, 390, 768 und 1366 px (auch mit großer Schrift).
- **Automatisierte Barrierefreiheitsprüfung:** axe-core 4.14.1 (WCAG 2.0/2.1/2.2 A + AA) meldete in den 12 nach der Weiterentwicklung erneut geprüften Ansichten **0 Verstöße** (Details in [docs/WEITERENTWICKLUNG.md](docs/WEITERENTWICKLUNG.md)).
- **Ruhiges Design:** warmes Papier, Terrakotta, Waldgrün und Sonnengold; Fraunces für Überschriften, DM Sans für Lesetext. Die Wortmarke wurde von „Palabra“ zu „Wordwise“ mit einem gezeichneten W neu gestaltet.

## Technik

- **Stack:** statische Single-Page-App mit Vanilla HTML, CSS und JavaScript (ES-Module). Kein Build-Schritt, keine Laufzeit-Abhängigkeiten, keine externen CDNs. Die App läuft auf jedem statischen HTTP-Server und lässt sich als PWA installieren.
- **Daten:** eingebetteter Wortschatz in `data/vocab.json` und `data/vocab.js`; der Service Worker cacht die JS-Variante.
- **Kernlogik:** `js/core/` enthält reine, testbare Module für SRS, Auswahl, Antwortprüfung, Import, Zustand und Datumshelfer. `js/views/` enthält die Ansichten; `js/app.js` Bootstrap, Router, Dialoge, Audio und PWA.
- **Tests:** 75 Unit-Tests mit Node-Standardbibliothek (`node --test`, Node ≥ 20) für SRS, Datenmodell, Auswahl, Antwortprüfung, Satzaufgaben, Import und Zustand. Dazu `scripts/check-data.mjs` für Daten-, Manifest- und Service-Worker-Konsistenz.

```text
Wordwise/
├── index.html                  App-Shell, Metadaten, Skip-Link
├── manifest.webmanifest        PWA-Manifest (Icons, Screenshots, Shortcuts)
├── sw.js                       Service Worker (App-Shell-Cache, Offline)
├── css/styles.css              Designsystem, Komponenten, Responsive, Dark Mode
├── assets/
│   ├── fonts/                  Fraunces & DM Sans (WOFF2) + OFL-Lizenzen
│   ├── icons/                  SVG-Favicon + PNG-Icons (192, 512, maskable, Apple)
│   └── screenshots/            App-Screenshots (u. a. für Manifest & README)
├── js/
│   ├── app.js                  Bootstrap, Router, Modale, Toasts, PWA, Session-Steuerung
│   ├── store.js                localStorage-Wrapper
│   ├── session.js              Einheitenablauf, Feedback, Wiederholung
│   ├── data.js                 Zugriff auf Startwortschatz + eigene Wörter
│   ├── icons.js                Inline-SVG-Icons & Wortmarke
│   ├── ui.js                   Escaping, Badges, Ringe, Beispielblöcke
│   ├── core/                   Reine, testbare Logik:
│   │                           dates, srs, matching, variants, cloze,
│   │                           selection, importer, state
│   └── views/                  Willkommen, Heute, Lernen, Wortschatz,
│                               Fortschritt, Import & Daten, Einstellungen
├── data/
│   ├── vocab.json / vocab.js   Eingebetteter Startwortschatz (kanonisch + Modul)
│   ├── README.md               Datenmodell, Herkunft, Prüfung
│   └── source/
│       ├── source-entries.json 1.940 thematische Quellzeilen (Brücke aus Palabra)
│       ├── cards/cards-01…08.json  Autorenfassungen der englischen Karten
│       ├── words.json          Finale Wortliste (vom Build erzeugt)
│       └── enrichment.json     Merkhilfen, falsche Freunde, Verwechslungen
├── scripts/
│   ├── build_vocab.py          reproduzierbarer Daten-Build (nur Python-Stdlib)
│   ├── check-data.mjs          Daten-, Manifest- und SW-Precache-Prüfung
│   ├── serve.mjs               kleiner Zero-Dependency-Dev-Server
│   └── create_icons.py         Icon-Generator (Entwicklungswerkzeug, Pillow)
├── tests/                      75 Unit-Tests (node:test)
├── docs/                       Deployment, QA, Importbeispiele
└── .github/                    CI, GitHub Pages, Issue-Templates
```

### Lokale Entwicklung

```bash
node scripts/serve.mjs --port 4173   # lokaler Server
npm test                              # 75 Unit-Tests
npm run check:data                    # Datenkonsistenz + PWA-Precache
python3 scripts/build_vocab.py        # Wortschatz aus den Quellen neu bauen
```

`npm test` nutzt ausschließlich Node-Standardbibliothek (`node:test`), keine Installationsschritte. Getestet wurde mit Node 24; deklariert ist Node ≥ 20. Die Python-Skripte benötigen nur die Standardbibliothek (Icon-Generator zusätzlich Pillow).

### Daten ändern

1. Quelle unter `data/source/` bearbeiten: `cards/cards-01…08.json` enthalten je ID `en`, `exampleEn`, `exampleDe` und optional `de`, `acceptEn`, `mergeInto`. Die 1.940 Quellzeilen stehen in `source-entries.json`.
2. `python3 scripts/build_vocab.py` ausführen; der Build validiert Vollständigkeit, Merges, doppelte Paare/Sätze und Anreicherungsschlüssel und erzeugt `data/source/words.json`, `data/vocab.json` und `data/vocab.js`.
3. `npm test && npm run check:data`.
4. Wurden gecachte Dateien geändert, in `sw.js` `VERSION` erhöhen.

Der CI-Workflow baut den Wortschatz neu und schlägt fehl, wenn `data/vocab.json`/`vocab.js` nicht zum Quellstand passen.

### Grenzen & bewusste Entscheidungen

- Kein Konto, keine Cloud-Synchronisation – dafür vollständige Datenhoheit. Für Gerätewechsel dient das JSON-Backup.
- Kein echtes Audio-Paket: Sprachausgabe hängt von der Systemstimme ab.
- Keine CEFR-Einstufung, keine Genus-/Pluraldaten, weil die Vorlage sie nicht hergibt.
- Die englische Liste ist keine vollständige Sprachkurs-Progression: Sie deckt einen breiten Grundwortschatz und Funktionswörter ab, nicht alle Fachgebiete oder Redewendungen.
- `acceptEn` ist bewusst kuratiert; nicht jede denkbare Übersetzung ist akzeptiert, sondern nur gleichwertige Entsprechungen. Bei Fehlern sind Korrekturen willkommen.
- Custom-Wörter aus Markdown haben keine Beispielsätze, bis sie per CSV-Update ergänzt werden.
- PWA-Installation auf dem iPhone erfordert Safari und „Zum Home-Bildschirm“; das ist eine Plattformbeschränkung.
- Der Service Worker benötigt HTTPS oder `localhost`. Ohne ihn (z. B. bei `file://`) funktioniert die App nicht zuverlässig; siehe Schnellstart.
- Getestet wurde in Microsoft Edge (Chromium) auf Windows sowie in mobiler Emulation bei 320 × 568, 360 × 740, 390 × 844, 768 × 1024 und 1366 × 900 px – auch mit großer Schrift; ein Test auf realen iOS-/Android-Geräten und mit echten Screenreadern steht noch aus (siehe [docs/WEITERENTWICKLUNG.md](docs/WEITERENTWICKLUNG.md)).

## Wortschatz & Lizenz

- **Code & Dokumentation:** MIT-Lizenz, siehe [LICENSE](LICENSE).
- **Schriften:** Fraunces und DM Sans unter SIL Open Font License 1.1; Lizenztexte unter `assets/fonts/OFL-fraunces.txt` und `assets/fonts/OFL-dmsans.txt`.
- **Thematische Vorlage:** Die 15 Themen und 1.940 Quellzeilen stammen aus der zuvor erstellten Spanisch-App **Palabra** und damit aus einer vom Projekteigentümer bereitgestellten Liste. Sie dient hier nur als thematische Brücke; Rechte an dieser Liste sollten vor einer öffentlichen Weitergabe geprüft werden.
- **Englischer Wortschatz, Beispielsätze, Alternativen, Merkhilfen und Notizen:** Für dieses Projekt neu erstellt (Stand 27.12.2026), ohne Übernahme eines externen Wörterbuchs. Sie sind mit der MIT-Lizenz des Projekts vereinbar; Hinweise auf Fehler sind willkommen. Eine externe Wortliste mit abweichender Lizenz wurde nicht eingebunden.

## Kurz auf Englisch

**Wordwise** is an offline-first English vocabulary PWA for German speakers of all ages, built as the English sister of the Spanish app Palabra. It contains 1,817 cards across 15 topics, each with an example sentence and German translation, plus adaptive spaced repetition, multiple-choice, typed and sentence-cloze exercises, an explicit "show solution" path, forgiving answer checking with British/American spelling variants, CSV/Markdown import, JSON backup, light/dark themes, three text sizes, reduced-motion support and accessible keyboard support. No backend, no account, no tracking. Run `node scripts/serve.mjs`, or deploy the static folder to GitHub Pages. Code is MIT-licensed; newly authored English content belongs to this project.

---

**Viel Freude beim Lernen – and keep going!**
