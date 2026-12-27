# Mitmachen

Schön, dass du Wordwise verbessern möchtest! Fehlerberichte,
Sprachkorrekturen, Barrierefreiheits-Hinweise und neue Import-Beispiele sind
willkommen.

## Grundsätze

- **Freundlich und ermutigend:** Die App bestraft nicht, erzeugt keinen
  künstlichen Druck und keine Werbung.
- **Lokal & offline:** Keine externen CDNs, Tracker, Backends oder API-Keys.
- **Robust:** Vanilla HTML, CSS und ES-Module, kein Build-Schritt für die App.
- **Barrierefrei:** Semantisches HTML, sichtbare Fokusringe, Tastaturbedienung,
  reduzierte Bewegung respektieren, ausreichende Kontraste.
- **Sicher:** Importierte Inhalte werden konsequent escaped; keine
  `innerHTML`-Eingaben ohne `escapeHtml` bzw. `textContent`.

## Lokal starten

Voraussetzung: Node.js ≥ 20 (nur für den kleinen Server und die Tests).

```bash
node scripts/serve.mjs --port 4173
# http://127.0.0.1:4173/
```

Der direkte Aufruf von `index.html` per Doppelklick funktioniert wegen der
ES-Module und des Service Workers nicht zuverlässig.

## Tests & Prüfungen

```bash
npm test                       # 65 Unit-Tests (Node ≥ 20)
npm run check:data             # Datenkonsistenz, Manifest, SW-Precache
python3 scripts/build_vocab.py # Daten aus den Quellen neu bauen
```

Für Datenänderungen:

- Die kanonischen Karten liegen in `data/source/cards/cards-01…08.json`; die
  thematische Brücke in `data/source/source-entries.json`.
- IDs nicht neu vergeben; `data/source/words.json`, `data/vocab.json` und
  `data/vocab.js` nur über `scripts/build_vocab.py` aktualisieren.
- Jede Karte braucht `en`, `de` (oder Quell-`de`), `exampleEn` und `exampleDe`.
  Brittisches Englisch ist die Hauptform; US-Varianten und gleichwertige
  Begriffe gehören in `acceptEn`.
- `mergeInto` nur für echte Genus-, Flexions- oder Synonym-Dubletten setzen;
  das Ziel muss früher im Datensatz stehen und die deutsche Bedeutung sauber
  abdecken.
- Anreicherungen (`mnemonic`, `note`, `falseFriend`, `confusables`) werden in
  `data/source/enrichment.json` gepflegt; Schlüssel sind exakt `en|de`.
  `python3 scripts/build_vocab.py` bricht bei ungültigen Schlüsseln ab.
- Bei Änderungen an gecachten Dateien in `sw.js` die `VERSION` erhöhen.

## Pull Requests

1. Kleine, fokussierte Änderung mit klarer Beschreibung.
2. `npm test` und `npm run check:data` laufen lassen.
3. Bei UI-Änderungen Tastaturbedienung, Fokus, Dark Theme und 390 px Breite
   prüfen.
4. Bei Sprachänderungen bitte die betroffene Karte samt Beispiel und
   Übersetzung nennen und, wenn möglich, die deutsche Bedeutung prüfen.
5. Bei neuen/geänderten Importformaten bitte Tests in
   `tests/importer.test.mjs` ergänzen und README aktualisieren.
6. Keine personenbezogenen Daten oder Zugangsdaten committen.

## Sprache & Stil

Die Oberfläche ist deutsch; englische Lemmata und deutsche Übersetzungen
folgen der englischen Hauptform bzw. natürlichem Deutsch. Fehlermeldungen
sollen ruhig, klar und lösungsorientiert formuliert sein. Bitte keine
Beschämung („falsch“, „versagt“) – „Noch nicht“ und „Fast richtig“ sind der
Ton.

## Lizenz

Mit deinem Beitrag erklärst du dich damit einverstanden, dass er unter der
MIT-Lizenz des Projekts veröffentlicht wird. Für Wortlisten-Beiträge gilt
zusätzlich: Bitte nur Inhalte beisteuern, deren Herkunft und Lizenz du
angeben kannst.
