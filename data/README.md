# Daten & Herkunft

## Kurzüberblick

| Kennzahl | Wert |
|---|---:|
| Thematische Vorlage | `source/source-entries.json` (15 Themen, 1.940 Zeilen) |
| Roheinträge der Vorlage | 1.940 |
| Zusammengeführte Genus-/Flexions-/Synonym-Dubletten | 123 |
| Lernkarten im Startwortschatz | **1.817** |
| Unterschiedliche englische Lemmata | 1.727 |
| Themen | 15 |
| Karten mit Beispielsatz | 1.817 (100 %) |
| Karten mit geprüften Antwort-Alternativen (`acceptEn`) | 710 |
| Kuratierte Merkhilfen | 34 |
| Als „falscher Freund“ markiert | 17 |
| Wörter mit Verwechslungshinweis | 44 |

Die 15 Themen und 1.940 Quellzeilen stammen aus der zuvor erstellten
Spanisch-App **Palabra** (Themenbrücke). Für jede Zeile wurde eine neue
englische Lernkarte erstellt: eine natürliche englische Entsprechung, ein
neuer englischer Beispielsatz und dessen deutsche Übersetzung. Aus der
Vorlage wurden nur echte Dubletten zusammengeführt – etwa Genuspaare
(`profesor`/`profesora` → `teacher`), Flexions-/Synonympaare (`mucho`/`mucha`
→ `much`) oder die Doppelkarte `pasta`/`noodles`. Mehrdeutige Wörter bleiben
getrennt und werden im deutschen Prompt erklärt, z. B. `Fisch (Speise)` und
`Fisch (Tier)` oder `spielen (Instrument)` und `spielen (Spiel)`.

## Dateien

| Datei | Zweck |
|---|---|
| `vocab.json` | Kanonischer, eingebetteter Startwortschatz (lesbar, für Werkzeuge und Import) |
| `vocab.js` | Automatisch erzeugter ES-Modul-Spiegel für die App; wird vom Service Worker gecacht |
| `source/source-entries.json` | 1.940 thematische Quellzeilen aus der Palabra-Vorlage (`id`, `es`, `de`, `topic`) |
| `source/cards/cards-01.json` … `cards-08.json` | Autorenfassungen der englischen Karten je Arbeitspaket; **kanonische Quelle** |
| `source/words.json` | Vom Build erzeugte finale Wortliste (`id`, `en`, `de`, `topic`, ggf. `acceptEn`) |
| `source/enrichment.json` | Kuratierte Merkhilfen, Notizen, falsche Freunde und Verwechslungspaare |
| `source/reviews/` | Unabhängige Lektoratsberichte und Zusammenfassung der umgesetzten Korrekturen |

Die Kartendateien enthalten für jede der 1.940 Quell-IDs genau einen Eintrag:
entweder eine Karte (`en`, `exampleEn`, `exampleDe`, optional `de`, `acceptEn`)
oder einen Verweis `{"mergeInto": "w…"}` auf eine frühere Karte. Der Build
prüft, dass alle IDs vorhanden sind, Merge-Ziele früher im Datensatz liegen
und keine Ketten entstehen.

## Kartenmodell

```json
{
  "id": "w1150",
  "en": "receipt",
  "de": "Quittung",
  "topic": "Schule, Bildung und Arbeit",
  "topics": ["Schule, Bildung und Arbeit"],
  "sourceEs": "recibo",
  "exampleEn": "Keep the receipt in case you return the shoes.",
  "exampleDe": "Bewahre die Quittung auf, falls du die Schuhe zurückgibst.",
  "mnemonic": null,
  "note": "receipt = Quittung (das p bleibt stumm), nicht 'Rezept'. Rezept beim Arzt = prescription.",
  "falseFriend": true,
  "confusables": [],
  "confusableIds": [],
  "level": null,
  "wordClass": null,
  "gender": null,
  "plural": null,
  "verbForms": null
}
```

- `sourceEs` ist die spanische Brückenform aus der Vorlage; sie wird in der
  App nicht als Lerninhalt angezeigt. Die Quell-ID bleibt erhalten, auch wenn
  die Karte in einem anderen Arbeitspaket als ihre Nachbarn entstand.
- `de` kann in der Kartendatei überschrieben werden, wenn eine
  geschlechtergerechte Form, eine Präzisierung oder eine Disambiguierung nötig
  ist (z. B. `Lehrer/in`, `Fisch (Speise)`, `Rezept (Arzt)`). Die App akzeptiert
  bei EN→DE auch die Grundform ohne Klammerzusatz.
- `acceptEn` enthält 0–3 geprüfte, gleichwertige englische Antworten für
  DE→EN (z. B. `film`/`movie`, `flat`/`apartment`, `colour`/`color`). Sie
  werden **nicht** dazu verwendet, deutsche Bedeutungen verschiedener
  englischer Karten zu verknüpfen; das verhindert Kreuzverwechslungen wie
  `get on`/`blackboard` über das gemeinsame Wort `board`.
- `confusables` enthält die englischen Formen der Verwechslungsziele (für die
  Tippfehler-Sperre), `confusableIds` die exakten Ziel-IDs für die Anzeige.
  So bleibt bei gleicher englischer Form (etwa `listen` – `hören`/`zuhören`)
  die im Datensatz gemeinte Karte eindeutig.
- `level`, `wordClass`, `gender`, `plural` und `verbForms` bleiben bewusst
  `null`, weil die Vorlage diese Angaben nicht systematisch hergibt. Es
  werden keine Präzisionsdaten erfunden.
- Die englischen Antworten folgen der **britischen Hauptform**; häufige
  US-Varianten und synonyme Entsprechungen stehen in `acceptEn`. Die
  Antwortprüfung akzeptiert zusätzlich gängige britisch/amerikanische
  Schreibvarianten (`colour`/`color`, `travelling`/`traveling` …), ohne dass
  jede Schreibweise einzeln in `acceptEn` gepflegt werden muss.

## Herstellung & Qualitätssicherung

1. **Englische Erstellung in acht Arbeitspaketen.** Jedes Paket übersetzte
   seine Quellzeilen in eine natürliche englische Karte, schrieb zwei neue
   Beispielsätze und führte Genus-/Synonympaare innerhalb des Pakets zusammen.
   Die Autorenfassungen prüften ihre Batches automatisch (Vollständigkeit,
   Feldlängen, Satzzeichen, doppelte Sätze, Zielwort im Beispiel) und
   inhaltlich.
2. **Bereichsübergreifende Integration.** Der Lead führte doppelte Karten aus
   verschiedenen Paketen zusammen (u. a. `mucho`/`mucha`, `hasta`/`hasta que`,
   `pasta`/`noodles`), ergänzte disambiguierende deutsche Prompts, ersetzte
   drei über Pakete hinweg doppelte Beispielsätze und stichprobenprüfte die
   Daten. Dabei wurden insgesamt 123 echte Dubletten zusammengeführt und
   0 Quellzeilen übersprungen.
3. **Unabhängige Lektoratsberichte.** Zwei getrennte Prüfer:innen lasen alle
   Karten in den Bereichen `w0001–w1036` und `w1037–w1940` vollständig und
   prüften `en`, `de`, `exampleEn`, `exampleDe`, `acceptEn` und Merges. Die
   Berichte liegen unter `source/reviews/`; die umgesetzten Korrekturen sind
   dort dokumentiert. Schwerpunkt waren zu breite Alternativen in `acceptEn`,
   vermischte deutsche Prompts und einzelne Arten-/Bedeutungsfehler.
4. **Antwortlogik.** Die App wurde um englische Schreibvarianten,
   Kurz-/Langformen, Apostroph-Toleranz, optionale `to`-Infinitive und
   Klammerzusätze erweitert. Tippfehler werden nicht verziehen, wenn die
   Eingabe ein anderes bekanntes Wort oder ein Verwechslungspaar ist.
5. **Build & Browserprüfung.** `scripts/build_vocab.py` bricht bei fehlenden
   oder doppelten IDs, Paaren, Sätzen, ungültigen Längen oder nicht
   existierenden Anreicherungsschlüsseln ab. `scripts/check-data.mjs` prüft
   Daten, Manifest, Icons, Screenshots und den Service-Worker-Precache.
   65 Unit-Tests decken SRS, Auswahl, Antwortprüfung, Hervorhebung, Import
   und Zustand ab. Browserabläufe (Onboarding, Lernen, Feedback, Reload,
   Import, Einstellungen, Offline) wurden in Edge headless geprüft; Details
   in [docs/QA.md](../docs/QA.md).

## Reproduzierbarer Build

```bash
python3 scripts/build_vocab.py     # erzeugt words.json, vocab.json und vocab.js
node --test "tests/*.test.mjs"     # 65 Unit-Tests
node scripts/check-data.mjs        # Konsistenz inkl. PWA-Precache
```

Der Build benötigt nur die Python-Standardbibliothek. Die Ausgabe ist
deterministisch (LF-Zeilenenden, festes `generatedAt`). Er erzeugt
`source/words.json`, `vocab.json` und `vocab.js`; diese Dateien sollten nicht
von Hand bearbeitet werden. Die Quellen liegen in `source/source-entries.json`,
`source/cards/` und `source/enrichment.json`.

## Lizenz & Herkunft

- **Thematische Vorlage:** Die 15 Themen und 1.940 Quellzeilen stammen aus der
  zuvor erstellten Spanisch-App **Palabra** und damit aus einer vom
  Projekteigentümer bereitgestellten Liste. Eine Herkunfts-URL oder
  Lizenzangabe lag nicht bei. Die MIT-Lizenz des Codes erstreckt sich nicht
  automatisch auf diese Vorlage; vor einer öffentlichen Weitergabe bitte
  klären, ob sie weitergegeben werden darf.
- **Englische Inhalte:** Englische Entsprechungen, Alternativen, Beispielsätze,
  Merkhilfen und Notizen wurden für dieses Projekt neu erstellt (Stand
  27.12.2026), ohne Übernahme eines externen Wörterbuchs. Sie sind Teil der
  Projektinhalte und können unter der MIT-Lizenz weitergegeben werden;
  Korrekturhinweise sind willkommen.
- **Schriften:** Fraunces und DM Sans unter SIL Open Font License 1.1
  (`assets/fonts/OFL-*.txt`).

Eine öffentliche Veröffentlichung sollte die Herkunft der thematischen
Vorlage in diesem Dokument und in der README genau wie hier beschreiben.
