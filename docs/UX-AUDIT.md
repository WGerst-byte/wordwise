# Wordwise – UX-/Usability-Audit und Umsetzung

Stand: 28.12.2026 · Scope: Oberfläche, Onboarding, Lernfluss, Formulare, Navigation und Basis-Barrierefreiheit.
Kein Screen wurde gelöscht. Selten genutzte Inhalte auf „Heute“ wurden nur in ein aufklappbares „Mehr entdecken“ verschoben.
Die Zeilenangaben beziehen sich auf den Stand nach der Umsetzung; bei späteren Änderungen können sie sich verschieben.

> **Hinweis:** Dieses Dokument beschreibt das UX-Update vom 28.12.2026 (67 Tests, Cache `wordwise-v1.1.0`). Die Weiterentwicklung vom 29.12.2026 (75 Tests, Cache `wordwise-v1.2.0` mit 38 Einträgen, Lesbarkeit, Aufdecken und Satzaufgaben) steht in [WEITERENTWICKLUNG.md](WEITERENTWICKLUNG.md).

## 1. Bestandsaufnahme

### Technik

| Bereich | Befund |
|---|---|
| Sprache/Stack | Vanilla JavaScript (ES-Module), HTML, CSS; kein Framework, kein Build-Schritt, keine Laufzeit-Abhängigkeiten |
| Entry-Points | `index.html` lädt `js/app.js`; Boot-Screen, Toast-Region, Modal-Root und SR-Live-Region liegen im HTML |
| Routing | Hash-Router in `js/app.js` (`#/willkommen`, `#/heute`, `#/lernen`, `#/wortschatz`, `#/fortschritt`, `#/daten`, `#/einstellungen`) |
| State | Lokaler State in `localStorage` (`wordwise.state.v1`), aktive Einheit separat (`wordwise.session.v1`); SRS-/Auswahl-/Importlogik in `js/core/` |
| Styling | Ein globales Designsystem in `css/styles.css` mit Tokens, Hell-/Dunkel-Theme, responsiven Breakpoints und `prefers-reduced-motion` |
| Icons/Assets | Eigene Inline-SVGs, lokale Fonts, keine externen Requests |
| PWA | Manifest, Service Worker, 37 App-Shell-Einträge, Offline-Fallback und Update-Hinweis |
| Qualitätssicherung | 67 Node-Tests (`tests/*.test.mjs`), Daten-/PWA-Prüfung (`scripts/check-data.mjs`), keine Lint-/Build-Konfiguration, keine E2E-Suite im Repo |

### Screens

| Route | Aufgabe | Wichtigste Aktionen |
|---|---|---|
| `/willkommen` | Erster Start, Nutzenversprechen, Rhythmus wählen | Preset wählen, direkt starten oder in die Einstellungen wechseln |
| `/heute` | Start-Dashboard mit nächster Runde, Tagesziel, Serie, Wortschatzfortschritt | „Jetzt lernen“/„Einheit fortsetzen“, Wortschatz/Fortschritt öffnen, „Mehr entdecken“ aufklappen |
| `/lernen` | Lernstart, Frage (Auswahl/Schreiben), Feedback, Abschluss | Einheit starten, antworten, Tipp, „Leicht“, Pausieren, Beenden, weiter, neue Runde |
| `/wortschatz` | Suche, Filter, Sortierung, Favoriten, Wortdetails | Suchen, filtern, Favorit setzen, Detail-Dialog, Import öffnen |
| `/fortschritt` | Kennzahlen, 7-Tage-Aktivität, Wiederholungsprognose, Meisterschaft, Themen | Zahlen lesen, Aktivitätstabelle aufklappen, Themen/Wörter öffnen |
| `/daten` | Import (CSV/Markdown), Backup/Restore, CSV-Export, Zurücksetzen | Vorschau, Import bestätigen, Backup sichern/wiederherstellen, Reset |
| `/einstellungen` | Rhythmus, Lernweise, Toleranzen, Audio, Theme, App-Installation | Werte ändern und speichern, Audio testen, Standard setzen, Installationsanleitung |

### Zentrale User-Journey

1. **Neuer User, Standardweg:** Willkommen → Preset prüfen → **ein Klick** auf „Mit ‚Regelmäßig‘ starten“ → erste Lernkarte. Das Onboarding ist ein Schritt; die Lernstartseite wird bewusst übersprungen.
2. **Neuer User, individueller Weg:** Willkommen → „Lieber selbst einstellen“ → Einstellungen mit „Schritt 2 von 2“ → „Speichern & erste Runde starten“ → erste Lernkarte. Vorher endete dieser Weg ohne Start-CTA in den Einstellungen.
3. **Wiederkehrender User:** Heute → „Jetzt lernen“/„Einheit fortsetzen“ → erste Karte (ein Klick). Über den Tab „Lernen“ sind es ohne aktive Einheit weiterhin zwei Klicks (Lernstartseite → „Einheit starten“); die Startseite bleibt als Orientierung bewusst erhalten.
4. **Lernschleife:** Frage → sofortiges Feedback mit Lösung/Beispiel → „Weiter“ → ggf. Wiederholung derselben Karte → Abschluss mit Statistik und Tagesziel.
5. **Pausieren:** „Pausieren“ speichert die Einheit und führt zu „Heute“; dort erscheint „Einheit fortsetzen“ mit Restkartenzahl. „Beenden“ schließt die Einheit weiterhin nach Rückfrage.

### Reibungspunkte vor der Änderung

- Auf Mobile lag der Start-Button außerhalb des ersten Viewports; der Weg „Lieber selbst einstellen“ hatte keinen geführten Start.
- Tagesziel und neue Wörter waren am ersten Tag rechnerisch nicht konsistent (z. B. 20 Karten Ziel bei nur 10 neuen Wörtern).
- Das Dashboard war dicht: mehrere gleichrangige Aktionen, doppelte Kennzahlen, „Thema des Tages“ und Lernmethode konkurrierten mit der nächsten Runde; mobil fehlte das Tagesziel im Hero.
- Der Fortschritt konnte 100 % zeigen, obwohl eine Wiederholungskarte noch offen war.
- Bei falscher Antwort war die richtige Lösung nicht eindeutig hervorgehoben; „Erkannt“ passte nicht zu DE→EN-Aufgaben.
- Frage und Antwortfeld waren für Screenreader nicht verbunden; der Skip-Link brach den Hash-Router.
- „Pausieren“ war nicht sichtbar; „Beenden“ und Wegnavigieren hatten unklare Semantik.
- Ungespeicherte Einstellungen gingen beim Routenwechsel verloren; auf Mobile lag die Speicherkarte am Ende der langen Seite.
- Import-Vorschau und Leer-Validierung waren für Tastatur-/Screenreader-Nutzung nicht ausreichend rückgemeldet.

## 2. Usability-Findings

Status: **umgesetzt** = im Code behoben, **offen** = bewusst nicht oder nur teilweise geändert.

| Problem | Ort | Schwere | Vorschlag / Status |
|---|---|---|---|
| Mobile-Onboarding: CTA unterhalb des ersten Viewports; Zweck klar, Handlung nicht | `js/views/welcome.js`, `css/styles.css` (Mobile-Regeln) | hoch | **umgesetzt:** Preset-Beschreibungen nur für Auswahl, kompakte Abstände, ausgeblendeter Lead auf kurzen Displays; CTA auf 320×568, 375×667, 360×800 und 390×844 vollständig sichtbar |
| „Lieber selbst einstellen“ endet ohne klaren Start | `js/views/welcome.js:150`, `js/views/settings.js:20–21, 68–79, 391–402` | mittel | **umgesetzt:** `?start=1`-Flow mit Banner „Schritt 2 von 2“; Button „Speichern & erste Runde starten“ startet direkt |
| Tagesziel am Tag 1 nicht erreichbar (Presets: 20 Ziel / 10 neue Wörter) | `js/core/state.js:32, 44–69` | hoch | **umgesetzt:** Default 10; Presets 5/10/15 Karten = neue Wörter; Regressionstest in `tests/state.test.mjs` |
| Skip-Link `#main` wird als Route `/main` gelesen und springt auf „Heute“ | `js/app.js:950–960` | mittel | **umgesetzt:** Klick wird abgefangen, Fokus bleibt in der aktuellen Ansicht; Hash bleibt unverändert |
| Mobiler Tab „Mehr“ führt nur zu Einstellungen; `/daten` hat keinen aktiven Zustand | `js/app.js:61–67, 651–660`, `js/views/settings.js:52–63` | mittel | **umgesetzt:** „Mehr“ ist auch auf `/daten` aktiv; Schnellzugriffe „Import & Daten“ und „Tastenkürzel“ auf Mobile/Tablet; Labels „Wortschatz“ vereinheitlicht; Fällig-Badge auch mobil |
| „Heute“ überladen; doppelte Zahlen; mobil kein Tagesziel sichtbar | `js/views/dashboard.js:82–114, 146–150, 224–275` | mittel | **umgesetzt:** ein Primär-CTA, kürzere Copy, Chips „… jetzt“, Label „Heute neu begonnen“; mobil kompakte Tagesziel-Zeile; „Thema des Tages“ + Lernmethode in `Mehr entdecken` |
| Fortschritt zeigt 100 %, obwohl eine Wiederholung offen ist | `js/views/learn.js:231, 299–306, 410, 460–467`, `js/session.js:53–65` | hoch | **umgesetzt:** Fortschritt aus Queue/Index/Phase; letzte Karte mit Wiederholung ergibt 7/7 erst am Ende; Test in `tests/session.test.mjs` |
| Falsche Antwort zeigt die Lösung nicht eindeutig; „Erkannt“ bei DE→EN falsch | `js/views/learn.js:420–421, 479–487` | hoch | **umgesetzt:** „Richtige Antwort: …“ in Zielsprache plus „Deine Antwort“; Label „Die Lösung“ / „Richtig ist“ / „Richtig beantwortet“ |
| Screenreader: Frage/Wort nicht mit Antwortfeld oder Optionsgruppe verbunden | `js/views/learn.js:242, 263, 319–321, 337–338` | hoch | **umgesetzt:** `aria-labelledby`/`aria-describedby`, IDs, `ctx.announce` beim Kartenwechsel; Fehler nicht doppelt angesagt |
| Einstellungen: ungespeicherte Änderungen gehen beim Routenwechsel verloren | `js/views/settings.js:297–318, 331–338`, `js/app.js:91, 934–936, 1013–1018` | mittel | **umgesetzt:** Bestätigungsdialog beim Verlassen + `beforeunload`; „Verwerfen“ setzt die Navigation fort, „Weiters bearbeiten“ stellt URL und Werte wieder her |
| Mobile Speichern erst am Seitenende; kleines Ziel | `js/views/settings.js:275–278`, `css/styles.css:5944–5970, 6052–6054, 6509–6520` | mittel | **umgesetzt:** fixierte Speicherleiste über der Bottom-Nav, nur bei ungespeicherten Änderungen bzw. im Onboarding sichtbar |
| Mobiles Feedback: „Das war leicht“ unter der Bottom-Nav, DOM-/Tab-Reihenfolge widersprüchlich | `js/views/learn.js:517–527`, `css/styles.css:6305–6337` | mittel | **umgesetzt:** kompakte, klebende Aktionszeile („Das war leicht“ + „Weiter“) über der Bottom-Nav; DOM- und Sichtreihenfolge gleich |
| Kein sichtbares „Pausieren“; „Beenden“ wirkt wie Pause | `js/views/learn.js:300–301, 461–462, 806–814, 859–861` | mittel | **umgesetzt:** „Pausieren“ speichert und führt zu „Heute“; „Beenden“ bleibt als echtes Schließen mit Rückfrage |
| Widerspruch bei falscher Antwort: „gleiche Runde“ vs. „später vorgemerkt“ | `js/views/learn.js:422–446, 531–537` | mittel | **umgesetzt:** Text an `requeued` gekoppelt; Beispiel/Merkhilfe nur nennen, wenn vorhanden; doppelte „zählt als geübt“-Notiz entfernt |
| Leere Antwort verweist auf nicht vorhandenen Tipp; doppelte Ansage | `js/views/learn.js:263, 266, 706–713` | niedrig | **umgesetzt:** Hinweis nur bei `showHints`; `aria-describedby` + `ctx.announce`, kein zusätzliches `role="alert"` |
| Tastaturhinweise auf Touch-Geräten | `js/views/learn.js:253, 527`, `css/styles.css:2759–2763` | niedrig | **umgesetzt:** `.keyboard-hint` auf groben Zeigern/kleinen Displays ausgeblendet |
| Erste Lernfrage erklärt neues Wort auf Mobile nicht | `js/views/learn.js:282–289, 321`, `css/styles.css:2740–2761, 6621–6623` | mittel | **umgesetzt:** einzeiliger `.question-mobile-tip` für neue Wörter und „Zweiter Anlauf“ |
| Drei Selects in Einstellungen haben doppelte zugängliche Namen | `js/views/settings.js:124–128, 161–165, 181–185` | niedrig | **umgesetzt:** sichtbares `<label for>` bleibt einzige Benennung; umschließendes Label/SR-Duplikat entfernt |
| Kontrast von Steuergrenzen, Platzhaltern und Fokus-Halo zu schwach | `css/styles.css:25, 105, 2659, 2780, 2801, 3495, 3504, 3580, 4654` | mittel | **umgesetzt:** `--control-border` (≥ 3,25:1), Platzhalter `opacity: 1`, deutlicher Fokus-Ring an Input, Suche, Select und Import-Textarea |
| Import: Leer-Validierung nur Toast; Vorschau ohne Fokus/Ansage | `js/views/data.js:116–117, 152, 250–258, 388–401, 568–570` | mittel | **umgesetzt:** Inline-Fehler mit `aria-invalid`, Fokus auf Vorschau-Überschrift, `role="region"`/`aria-live`, Fokus zurück auf „Vorschau anzeigen“ beim Schließen |
| Multiple Choice wertet sofort, ohne Undo; Zifferntasten global | `js/views/learn.js:686–698, 884–895` | mittel | **offen:** bewusst beibehalten, weil ein Bestätigungsschritt die Klickzahl erhöht. Optionale Alternative: „Rückgängig“ im Feedback oder Auswahl → „Prüfen“ |
| Tab „Lernen“ zeigt ohne aktive Einheit zuerst die Startseite (2 Klicks) | `js/views/learn.js:77–160, 820–835` | niedrig | **offen:** bewusst nicht automatisch gestartet, um die Orientierungsseite nicht zu entwerten; Onboarding- und Heute-CTA starten weiterhin mit einem Klick |
| Feedbackdichte: Erfolg erscheint mehrfach; Seitenspalte wiederholt die Wertung | `js/views/learn.js:349–392, 490–537` | niedrig | **teilweise:** Widerspruch und Doppel-Notiz entfernt; die Seitenspalte bleibt als ruhiger Lerntipp. Weitere Reduktion wäre möglich |
| Fortschrittsseite sehr dicht (4 KPIs, 2 Charts, Meisterschaft, Themen) | `js/views/progress.js:158–337` | niedrig | **offen:** als bewusste Analytikseite belassen; Charts haben Tabellen-Fallbacks. Künftig könnten Detailbereiche eingeklappt werden |
| Einige Meta-Texte bleiben klein (< 0,75 rem) | `css/styles.css:1716, 2017, 2934, 4252` | niedrig | **teilweise:** Preset-Meta, Badge und Bottom-Nav vergrößert; weitere Meta-Texte (z. B. Diagramm-Labels) könnten folgen |
| Keine automatisierte UI-/E2E-Suite im Repo | `tests/*.test.mjs` | niedrig | **offen:** Die Kernlogik ist gut getestet; die hier genutzten Headless-Browser-Prüfungen waren temporär. Eine kleine Playwright-Suite für Onboarding, Lernen und Einstellungen wäre der nächste Schritt |

## 3. Vereinfachtes Bedienkonzept

- **Eine klare Hauptansicht:** „Heute“ beantwortet zuerst „Was mache ich jetzt?“ mit genau einer primären Aktion pro Zustand („Jetzt lernen“, „Einheit fortsetzen“, „Weiterlernen“ oder „Wortschatz entdecken“). Sekundäres ist visuell nachrangig.
- **Kürzester Startweg:** Onboarding → erste Karte in einem Klick; individueller Weg → Einstellungen → „Speichern & erste Runde starten“. Kein Zwischen-Dashboard.
- **Weniger auf einmal:** Auf „Heute“ bleiben Hero, Serie/Heute-Fakten und Wortschatzfortschritt sichtbar. „Thema des Tages“ und „So lernst du“ wandern in ein aufklappbares „Mehr entdecken“.
- **Klare Microcopy:** „Pausieren“ vs. „Beenden“; „Richtige Antwort“ statt mehrdeutiger Sprachkarten; „Heute neu begonnen“ vs. „… jetzt“; „Regelmäßig“ = 10 Minuten, 10 Karten, 10 neue Wörter.
- **Mobile zuerst mitgedacht:** CTA im ersten Viewport, kompakte Presets, Tagesziel im Hero, klebende Aktionsleiste im Feedback, Speicherleiste bei Änderungen, „Mehr“-Schnellzugriffe.
- **Kein Zwang, kein Verlust:** Tagesziele sind weich; Einstellungen warnen vor Verwerfen; pausierte Einheiten bleiben erhalten; Tipps und Fehler bleiben ermutigend.

## 4. Umsetzung und Kontrolle

Die vollständige Datei- und Begründungsliste sowie die Prüfergebnisse stehen in der Abschlussantwort. Kurzfassung:

- **Automatisiert:** 67/67 Node-Tests, Syntaxprüfung aller 29 JS-/MJS-Dateien, `scripts/check-data.mjs` bestanden, Service Worker `v1.1.0` mit 37 Cache-Einträgen aktiv.
- **Manuell im isolierten Headless-Chrome (Desktop 1440×1000, Mobil 390×844, 375×667, 360×800, 320×568):** Onboarding (direkt und individuell), Skip-Link, erste Karte, falsche/korrekte Antwort, „Leicht“, Pausieren/Fortsetzen, Schreibaufgabe inkl. leerer Eingabe und Enter, kompletter Einheitendurchlauf mit Wiederholungen (17/17), Abschluss, alle Hauptrouten, Wortschatzsuche/-modal, Import-Vorschau/-Bestätigung, Einstellungs-Warnschutz und mobiler „Mehr“-Tab. Keine Konsolenfehler, kein horizontaler Overflow.

## Offene Punkte

- Kein Test mit echtem Screenreader (NVDA/VoiceOver) oder physischem Gerät; die Barrierefreiheit wurde semantisch und im Browser geprüft.
- Der erste Onboarding-Viewport wurde bis 320×568 geprüft; bei noch kleineren/querliegenden Sonderfällen bleibt die Seite normal scrollbar.
- Bestehende Lernstände mit altem Verhältnis (z. B. Tagesziel 20 bei 10 neuen Wörtern) werden nicht migriert; die neuen Defaults und Presets sind konsistent, individuell gesetzte Werte bleiben unverändert.
- Die Screenshots in `assets/screenshots/` und Teile der README zeigen noch den alten Dashboard-Aufbau und sollten bei Gelegenheit neu erstellt werden.
- „Lernen“-Startseite, sofortige Multiple-Choice-Wertung und die Dichte der Fortschrittsseite bleiben bewusste Designentscheidungen (siehe Tabelle).
