# Qualitätssicherung & Selbstcheck

Stand: 27.12.2026 · Wordwise 1.0.0

> **Hinweis:** Dieses Dokument beschreibt den QA-Stand vor dem UX-Update vom 28.12.2026. Die Prüfungen des UX-Updates (67 Tests) stehen in [UX-AUDIT.md](UX-AUDIT.md); die Weiterentwicklung vom 29.12.2026 (75 Tests, 12 axe-Ansichten, 38 Cache-Einträge) steht in [WEITERENTWICKLUNG.md](WEITERENTWICKLUNG.md).

Geprüft wurde die lokale Fassung im Projektordner `EnglischApp` und die
veröffentlichte Fassung unter **https://wgerst-byte.github.io/wordwise/**.
Die automatisierten Daten- und Unit-Prüfungen sowie die Browserabläufe sind
reproduzierbar; die Screenshots verwenden einen **Demo-Lernstand** (30
gesehene Wörter, 7-Tage-Serie, 4 fällige Karten, 8 neue Wörter heute) und
keine echten Nutzerdaten.

## Automatisierte Tests

Umgebung: Windows, Node.js 24.22.3, Python 3 (nur Standardbibliothek für den
Build), Microsoft Edge 159 (Chromium) headless. Der lokale Server lief unter
`http://127.0.0.1:4173/`.

| Prüfung | Befehl | Ergebnis |
|---|---|---|
| Unit-Tests | `node --test "tests/*.test.mjs"` | **65 Tests bestanden**, 0 fehlgeschlagen (SRS, Auswahl, Matching, Import, Zustand, Hervorhebung) |
| Daten-/PWA-Prüfung | `node scripts/check-data.mjs` | bestanden: 1.817 Wörter, 15 Themen, 1.817 Beispielsätze, 34 Merkhilfen, 17 falsche Freunde, 44 Verwechslungswörter, 37 SW-Precache-Einträge |
| Daten-Build | `python scripts/build_vocab.py` | 1.817 Karten aus 1.940 Quellzeilen; 123 zusammengeführt, 0 übersprungen; 1.727 englische Lemmata; Beispielabdeckung 1.817/1.817 |
| Datenintegrität | eigene Python-Prüfung | 0 doppelte `en`+`de`-Paare, 0 doppelte `exampleEn`, 0 doppelte `exampleDe`, 0 leere Felder, alle `exampleEn` 5–12 Wörter |
| Antwortalternativen | Zählung | 710 Karten mit `acceptEn`, insgesamt 1.001 geprüfte Alternativen |
| Hervorhebung | eigenes Prüfskript (lokales Entwicklungswerkzeug) | 1.817/1.817 Beispielsätze mit markiertem Zielwort (auch flektiert) |

Die Tests prüfen unter anderem:

- **Matching:** Groß-/Kleinschreibung, Artikel, Infinitiv-`to`, Satzzeichen,
  Kurz-/Langformen, fehlender/überzähliger Apostroph, britisch/amerikanische
  Schreibweisen, Umlaut-Umschreibungen, Tippfehler mit Schutz vor bekannten
  Wörtern und Verwechslungspaaren, optionale Klammerzusätze, `acceptEn` ohne
  Kreuzverknüpfung deutscher Bedeutungen, Synonymgruppen und Slash-Aliasse.
- **SRS:** Intervalle, Ease-Grenzen, Meisterschaft, Streaks, Vorschau,
  Tagesneuzugänge, Bewertungen `again`/`hard`/`good`/`easy`.
- **Auswahl:** Tageskontingent, Fälligkeiten zuerst, Themenmischung,
  Richtungswahl, Aufgabentyp, Antwortoptionen ohne gültige Alternativen,
  Wiederholung nach Fehlern.
- **Import:** Markdown- und CSV-Parser, Kopfzeilen-Aliasse, Trennzeichen,
  Anführungszeichen, Fehlerzeilen, Längenlimits, Dubletten, eigene IDs,
  Merge-Modi.
- **Zustand & Backup:** Normalisierung beschädigter Daten, SRS-Fortschreibung,
  Aktivitätszähler, Backup-Erstellung/Validierung/Rundreise, Bereinigung von
  Waisen, Statuslabels.
- **Hervorhebung:** exakte und flektierte Formen, unregelmäßige Verben,
  mehrteilige Wendungen, sicheres Escaping.

## Browser- und Ablaufprüfung

Durchgeführt mit Edge headless über das Chrome DevTools Protocol gegen den
lokalen Server. Die Browser-QA-Skripte waren lokale Entwicklungswerkzeuge und
sind nicht Teil der App-Auslieferung.

| Ablauf | Ergebnis |
|---|---|
| Erststart: Begrüßung, Marke, 1.817-Wörter-Angabe, Fokus auf der Überschrift | bestanden |
| Onboarding „Regelmäßig“ → erste Lernkarte, 10 Karten geplant, 4 Optionen | bestanden |
| Richtige Antwort → Feedback, Beispielsatz + Übersetzung, Review im Speicher | bestanden |
| Reload mitten im Feedback → Session wird wiederhergestellt | bestanden |
| Falsche Antwort → „Noch nicht“-Feedback, Nutzerantwort, Karte erneut in der Runde | bestanden |
| Einheit beenden → Bestätigungsdialog → Rückkehr zu „Heute“ | bestanden |
| Wortschatzsuche „house“ + Detaildialog mit Beispiel | bestanden |
| Markdown-Demo importieren (3 Einträge) → eigene Wörter | bestanden |
| CSV-Datei über Dateidialog importieren (3 Einträge, Vorschau) | bestanden |
| Einstellungen ändern, speichern, lokal persistiert | bestanden |
| Backup als JSON herunterladen → alle Daten löschen → Willkommen → Backup über Datei wiederherstellen (30 Lernstände, Tagesziel 20, Serie 7) | bestanden |
| Tastatur: `?` öffnet Kürzel (9 Einträge), `Esc` schließt, `1` beantwortet, `Enter` geht weiter | bestanden |
| 390 × 844 px: Heute, Lernen, Feedback; kein horizontaler Überlauf, Bottom-Navigation sichtbar | bestanden |
| 1440 × 960 / 1440 × 900 / 1280 × 800: kein horizontaler Überlauf; Screenshots erstellt | bestanden |
| Keine JavaScript-Ausnahmen, keine Konsolenfehler in den Flow-, Import-, Backup-, Tastatur- und Screenshot-Läufen | bestanden |
| GitHub-Veröffentlichung: Repository `WGerst-byte/wordwise` öffentlich, Branch `main` gepusht, CI-Lauf erfolgreich, Pages-Workflow erfolgreich | bestanden |
| Live-URL per HTTPS: Startseite (HTTP 200, Titel „Wordwise – Englisch, das bleibt.“), Manifest, `sw.js`, `data/vocab.json`, Icon, Screenshot und README erreichbar | bestanden |

**Service Worker / Offline:**

1. Service Worker installiert und aktiviert; Cache `static-wordwise-v1.0.0`
   mit 37 Einträgen; Seite wird vom Worker kontrolliert.
2. Netzwerk vollständig offline geschaltet, Seite neu geladen → Dashboard
   aus dem Cache, „Offline“-Kennzeichnung, 30 von 1.817 Wörtern werden
   angezeigt.
3. Offline zu „Wortschatz“ navigiert → 24 Karten, Suche funktioniert.
4. Zweiter Offline-Reload → weiterhin funktionsfähig.

**Screenshots:** `welcome.png`, `dashboard.png`, `desktop-heute.png`
(1280 × 800), `wortschatz.png`, `wortschatz-detail.png`, `fortschritt.png`,
`lernen-start.png`, `lernen-frage.png`, `lernen-feedback.png`,
`mobile-heute.png`, `mobile-lernen.png` und `mobile-feedback.png`
(390 × 844). Die Größen im Manifest stimmen mit den Dateien überein
(`desktop-heute` 1280 × 800, `mobile-lernen` 390 × 844).

## Redaktionelle Prüfung der Daten

- **Erstellung:** 1.940 Quellzeilen aus der Palabra-Themenvorlage wurden in
  acht Arbeitspaketen zu englischen Karten verarbeitet; jedes Paket prüfte
  Vollständigkeit, Beispiele, Dubletten und Zielwörter selbst.
- **Integration:** Der Lead führte bereichsübergreifende Dubletten zusammen
  (gesamt 123), ersetzte drei doppelte Beispielsätze, präzisierte Prompts und
  prüfte die Antwortalternativen. Die endgültige Kartenzahl beträgt 1.817;
  es wurde keine Quellzeile stillschweigend fallengelassen (0 Skips).
- **Unabhängiges Lektorat A:** 990 Karten (`w0001–w1036`), 67 Befunde
  (34 Muss, 33 Vorschläge). Schwerpunkte: zu breite `acceptEn`-Listen,
  vermischte deutsche Prompts, Art-/Bedeutungsfehler. Alle Befunde umgesetzt.
- **Unabhängiges Lektorat B:** 828 Karten (`w1037–w1940`), 81 Befunde
  (33 Muss, 48 Vorschläge). Schwerpunkte: `acceptEn`, Misch-Prompts,
  Pronomen/Possessiva und vier Beispielverbesserungen. Alle Befunde
  umgesetzt; die Abweichung bei `w1690` (eigenständige Karte `hope` statt
  Duplikat von `wait`) ist in
  [`data/source/reviews/review-fixes.md`](../data/source/reviews/review-fixes.md)
  dokumentiert.
- **Gesamt:** 148 Lektoratsbefunde (67 Muss, 81 Vorschläge); keine offenen
  Muss-Befunde. Die Berichte sind unter
  [`data/source/reviews/`](../data/source/reviews/) archiviert.
- **Antwortlogik:** Klammerzusätze in deutschen Prompts sind optional;
  `acceptEn` gilt nur für DE→EN und verknüpft keine deutschen Bedeutungen
  fremder Karten; bekannte Wörter werden nicht als Tippfehler verziehen.
- **Beispiele:** 1.817 eindeutige englische und 1.817 eindeutige deutsche
  Sätze; Länge 5–12 Wörter; alle mit Satzzeichen. LanguageTool-Läufe der
  Lektor:innen fanden keine Grammatik-/Orthografiefehler in den Kernfeldern
  (nur Stilhinweise); die verbleibenden Verbesserungsvorschläge wurden
  übernommen.

## Nicht in dieser Umgebung geprüft

- **Echte Installation auf einem physischen Android- oder iOS-Gerät.** PWA-
  Mechanik, Manifest, Icons, Screenshots, Service Worker, Offline-Modus und
  mobile Darstellung (390 × 844) wurden in Edge headless geprüft; die
  Installation selbst erfolgt nach einem Deploy über das Gerät.
- **Echte Screenreader** (NVDA, VoiceOver, TalkBack) und ein vollständiger
  axe-/WCAG-Audit. Semantische Struktur, Fokusführung, Labels und
  `aria`-Attribute sind implementiert; im Browser wurden Fokus auf der
  Startüberschrift, Dialoge und Tastaturkürzel geprüft. Eine unabhängige
  Screenreader-Prüfung steht aus.
- **Safari/Firefox auf realen Geräten.** Getestet wurde ausschließlich
  Edge (Chromium) auf Windows. Die App nutzt überwiegend breit unterstützte
  Standards, ein Cross-Browser-Lauf steht aber aus.
- **Sprachausgabe mit einer bestimmten Systemstimme.** Die App nutzt die
  Browser-Sprachsynthese; ob eine englische Stimme offline verfügbar ist,
  hängt vom Gerät ab. Ohne Audio funktioniert alles andere vollständig.
- **Test der Live-App auf einem echten Smartphone.** Das Deployment war
  erfolgreich und die HTTPS-Endpunkte wurden geprüft; die Installation und
  ein kompletter Lernablauf auf einem physischen Android-/iOS-Gerät stehen
  noch aus.
- **Fachliche CEFR-Einstufung.** Die Karten enthalten bewusst keine
  CEFR-Level; die Auswahl deckt einen breiten Grundwortschatz ab, ist aber
  keine zertifizierte Niveaustufe.
- **Rechteklärung der thematischen Vorlage.** Die englische Fassung wurde neu
  erstellt; die 15 Themen/1.940 Quellzeilen stammen aus der Palabra-App des
  Projekteigentümers. Eine öffentlich-rechtliche Prüfung vor Weitergabe der
  Vorlage steht aus (siehe [data/README.md](../data/README.md)).

## Akzeptanzkriterien – Kurzfassung

| Kriterium | Status |
|---|---|
| Englische Entsprechung der Spanisch-App auf dieselbe Weise | **erfüllt** – Architektur, Lernlogik, Designsystem, Import, Backup und PWA übernommen; englische Inhalte und Antwortlogik neu erstellt |
| Kein neuer Prompt nötig | **erfüllt** – die Spanisch-App diente als Bauplan; die englischen Karten wurden aus der Themenvorlage neu erstellt |
| Statische, offline nutzbare Web-App ohne Backend/Login | **erfüllt** – lokaler Server, Browser- und Offline-Tests bestanden |
| Startwortschatz ≥ 300 Wörter, thematisch, deutsch übersetzt | **erfüllt** – 1.817 Karten, 15 Themen, alle mit deutscher Übersetzung |
| Beispielsätze für alle Karten | **erfüllt** – 1.817/1.817, englisch + deutsch, Lektorat und Build geprüft |
| Import per Markdown/CSV (Textarea + Datei) | **erfüllt** – Markdown und CSV im Browser, Parser zusätzlich in Unit-Tests |
| SRS, adaptive Auswahl, Antwortprüfung | **erfüllt** – Unit-Tests und Browserabläufe |
| Lokale Persistenz und JSON-Backup | **erfüllt** – localStorage, Backup-Rundreise im Browser und in Unit-Tests |
| Responsive, freundlich, Dark/Light, Tastatur | **erfüllt** – mobile Emulation 390 × 844, Fokus/Tastatur-Smoke-Test, Theme-Tokens; vollständiger Screenreader-Audit offen |
| Keine Dark Patterns, keine Werbung, keine Bestrafung | **erfüllt** |
| Tests für SRS, Antwortprüfung, Auswahl | **erfüllt** – 65 Unit-Tests gesamt |
| README mit Start, Importformat, Tastenkürzeln, Didaktik | **erfüllt** |
| GitHub-Veröffentlichung | **erfüllt** – öffentliches Repository, CI, Pages-Workflow, HTTPS-Live-URL, Lizenz, Templates, Update-Anleitung |
| Smartphone-tauglich und installierbar | **erfüllt als PWA** – Manifest, Icons, Screenshots, Service Worker und mobile Ansicht geprüft; physische Installation offen |
