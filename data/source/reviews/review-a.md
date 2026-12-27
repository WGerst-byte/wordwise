> **Hinweis zum Prüfstand:** Dieser Bericht dokumentiert die unabhängige Prüfung vor der Korrektur. Alle Muss-Befunde und alle Vorschläge wurden in den Quelldataten umgesetzt; die Umsetzung und Abweichungen stehen in [review-fixes.md](review-fixes.md). Die Zahlen beziehen sich auf den Ausgangsstand (1.818 Karten nach ersten bereichsübergreifenden Merges).

# Lektoratsbericht A – w0001–w1036 (Batches 01–04)

## Umfang und Methode

- **Geprüft:** alle **990 finalen Karten** mit IDs w0001–w1036, vollständig und nicht stichprobenartig. Alle 1036 Quell-IDs sind abgedeckt; 46 Quell-IDs gehen als `mergeInto` in anderen Karten auf (alle Merge-Ziele geprüft: ausschließlich Genus- bzw. echte Synonympaare, keine fehlerhaften Merge-Ziele).
- **Felder:** `en`, `de`, `exampleEn`, `exampleDe`, `acceptEn` sowie Merges und Querverbindungen. Zusätzlich die App-Logik (`js/core/matching.js`) mit Node importiert und konkrete Annahme-/Ablehnungsfälle getestet.
- **Automatische Checks (Python):** Zielwort im `exampleEn` inkl. flektierter/irregularer Formen, Satzendzeichen, doppelte `exampleEn`/`exampleDe` (im gesamten Wortschatz), Längen (alle Beispiele 5–12 Wörter), Encoding/Auffälligkeiten, US-Schreibweisen in Beispielen, doppelte `en`/`de` sowie gemeinsame `de`-Aliase.
- **Ergebnis:** **67 Befunde** – **34 × `must`**, **33 × `suggestion`**. Davon 0 in `en`, 0 in `exampleEn`, 0 in `exampleDe`. Vollständige Einzelbefunde mit ID, Feld, Ist/Soll und Begründung: **`review-a.json`**.

| Feld | must | suggestion | gesamt |
|---|---:|---:|---:|
| `acceptEn` | 22 | 32 | 54 |
| `merge` | 10 | 0 | 10 |
| `de` | 1 | 1 | 2 |
| `other` (Matching) | 1 | 0 | 1 |

## Gesamtbild

- **`en`:** alle 990 Einträge korrekt, natürlich und passend zur gemeinten deutschen Bedeutung; britische Hauptformen durchgängig sauber.
- **`exampleEn` / `exampleDe`:** keine Fehler gefunden. Die Sätze sind idiomatisch, grammatisch korrekt, enthalten das Zielwort klar und übersetzen sich gegenseitig genau (inkl. Zeitformen, Mengen, Ortsangaben). Kein Encoding-Problem, keine Duplikate.
- **`acceptEn`:** Hauptproblemfeld. Von 364 Karten mit Alternativen sind viele Listen zu großzügig; falsche Alternativen stammen überwiegend aus mehrdeutigen spanischen Quellwörtern (z. B. `receta`, `reloj`, `clásico`, `poner`, `tiempo`, `pollo`, `novio`, `niño`, `compañero`, `pañuelo`, `plato`) oder aus Tier-/Sachbegriffen, die im Englischen klar getrennt sind (hare/rabbit, monkey/ape, turtle/tortoise, falcon/hawk, mosquito/midge).
- **`de`/Merges:** 10 Karten führen im deutschen Prompt zwei nicht deckungsgleiche Bedeutungen zusammen (9 Merge-Befunde: `Freund/Bräutigam`, `Freundin/Braut`, `Kind/Junge`, `Kollege/Kollegin/Gefährte/Gefährtin`, `Polizei/Polizist`, `Taschentuch/Halstuch`, `Gericht/Teller`, `Wetter/Zeit`, `Huhn/Küken`; dazu w0242 `Kollege/Gefährte`). Dazu kommt die echte Doppelkarte `pasta`/`noodles` („Nudeln“).
- **Bewusste Disambiguierungen** wie `Fisch (Speise)` / `Fisch (Tier)` sind **inhaltlich in Ordnung** – siehe aber den Matching-Befund unten.

## Wichtigste Muss-Korrekturen

**Falsche `acceptEn` entfernen (Auswahl):**
- Klassische falsche Freunde: w0352 `recipe` (Rezept → prescription), w0436 `clock` (Uhr/Armbanduhr → watch), w0474 `classical` (klassisch/Kleidung → classic), w0461 `get dressed`/`dress` (anziehen → put on), w0871 `heaven` (sky), w0139 `yet` (still), w0176 `bright` (hell als Farbe).
- Mengen/Grammatik: w0068 `many`, w0069 `few`, w0071 `too many`, w0076 `anything`, w0086 `bigger`/`larger`, w0087 `smaller`, w0435 `contact lens` (Singular bei „Kontaktlinsen“).
- Medizin: w0361 `vaccine` (= Impfstoff, nicht Impfung).
- Verkehr: w0851 `ride`/`go` (für `drive`).
- Tiere: w0970 `rabbit` (hare), w0986 `ape` (monkey), w1003 `tortoise` (turtle), w1013 `midge`/`gnat` (mosquito), w1021 `hawk` (falcon), w1022 `owl`/`horned owl` (eagle owl).

**Prompt-/Merges bereinigen:** w0219, w0220, w0225, w0240 + w0242, w0257, w0429, w0483, w0893, w1034 (mit w0556), w0500 → w0499.  
**Matching:** Klammer-Prompts (`Fisch (Speise)` usw.) werden im EN→DE-Modus nur mit Klammertext akzeptiert (`Fisch` → falsch). Details im JSON-Befund zu w0560 (`other`).

## Thematische Auffälligkeiten

- **Familie/Personen:** `novio`/`novia` → „Freund/Bräutigam“ bzw. „Freundin/Braut“, `niño` → „Kind/Junge“, `compañero` → „Kollege/…/Gefährte“, `policía` → „Polizei/Polizist“. Jeweils bezeichnet der englische Zielbegriff nur eine der beiden deutschen Bedeutungen.
- **Kleidung/Haus:** `pañuelo` → „Taschentuch/Halstuch“ (handkerchief/scarf), `plato` → „Gericht/Teller“ (dish/plate), `clásico` → classical, `sudadera` → hoodie, `gorro` → hat, `bolso` → bag, `persiana` → blind, `patio` → patio, `tronco` → stem, `ático`/`Dachgeschoss` u. Ä.
- **Tiere:** mehrfach Artverwechslungen in `acceptEn` (siehe oben) sowie `deer` für `roe deer`, `owl` für `barn owl`, `bug` für `beetle`, `chicken` für `hen`.
- **Essen/Trinken:** `receta` → recipe; `salty/sour/spicy` okay; `sweet` = Nachtisch (BrE) korrekt; `pastry`/`gebäck` etc. unauffällig. Einzige echte Dopplung: `pasta`/`noodles` → beide „Nudeln“.
- **Farben:** `hell` → bright ist falsch für den Farbton; `rosa` → rose, `himmelblau` → light blue sind Grenzfälle (Vorschläge).
- **Zahlen/Mengen:** `viel`/`wenig`/`zu viel` → many/few/too many sind zählbar; `größer/älter` und `kleiner/jünger` werden im Englischen als older/younger getrennt (bigger/smaller treffen die gemeinte Bedeutung nicht).
- **Gleiche deutsche Prompts bei verschiedenen englischen Wörtern:** `während` (during/while), `Karte` (map/card), `gehen` (walk/go), `Essen`/`essen` (food/eat). Geprüft: Die App akzeptiert hier jeweils beide englischen Entsprechungen (über gemeinsame `de`-Aliase); im Multiple Choice werden beide aus den Distraktoren ausgeschlossen. Kein Fehlerbefund, nur `Nudeln` ist eine echte Dopplung.
- **`acceptEn` mit gleicher englischer Form und verschiedener Bedeutung** (z. B. `sweet` = Nachtisch/Bonbon/süß, `light` = hell/Licht, `cold` = Erkältung/Kälte, `park`, `cook`, `drink`, `garage`, `fish`): Diese Paare sind als bewusste Polysemie angelegt und wurden nicht beanstandet, solange die deutsche Bedeutung der einzelnen Karte korrekt bleibt.

## Matching-Auffälligkeit außerhalb der Karteninhalte (in JSON als `other`)

Die Klammer-Disambiguierungen sind inhaltlich sinnvoll, aber `checkAnswer` toleriert sie nicht:

- `Fisch` (für w0560 `Fisch (Speise)` und w0952 `Fisch (Tier)`), `Eis` (w0648), `Tasche` (w0444) werden im **EN→DE**-Modus als **falsch** gewertet; nur die vollständige Eingabe samt Klammertext ist richtig. Getestet mit `js/core/matching.js`.
- `Glas` (w0679) funktioniert nur, weil w0642 `glass | Glas` dieselbe englische Form hat; der Hinweis zählt beim Klammer-Prompt „2 Wörter“.
- Empfehlung: Klammerzusätze im Matching optional machen (Basiswort zusätzlich akzeptieren); das ist einer Änderung der bewusst disambiguierten Prompts vorzuziehen.

## Bereichsübergreifende Kollisionen (Ursache außerhalb w0001–w1036)

Die App akzeptiert über gemeinsame Prompts/`acceptEn` auch Antworten aus Karten anderer Bereiche. Die folgenden betreffen meine Karten, lassen sich aber nicht in w0001–w1036 beheben (nicht in `review-a.json`, bitte an die zuständige Prüfung weitergeben):

- w1815 `nor | noch` → w0139 `still | noch` akzeptiert zusätzlich `nor`, `or`.
- w1317 `bright | hell/klar` → w0158 `sure | klar` akzeptiert `bright`, `clear`, `light`; w0176 `light | hell` akzeptiert zusätzlich `clear`.
- w1565 `ask for | bitten/bestellen` → w0604 `order | bestellen` akzeptiert `ask`, `ask for`, `request`.
- w1715 `rent | vermieten/mieten` → w0744 `rent | mieten` akzeptiert `let`, `hire`; EN→DE `rent` akzeptiert zusätzlich `vermieten`.
- w1110 `business | Geschäft` → w0766 `shop | Geschäft` akzeptiert `business`.
- w1138 `post | Post` → w0814 `post office | Post` akzeptiert `mail`.
- w1690 `wait | hoffen/warten` → w0855 `wait | warten` akzeptiert `hope`.
- w1074 `blackboard | Tafel` → w0866 `get on | einsteigen` akzeptiert (über `board`) `Tafel`.
- w1285 `old | alt/antik`, w1461 `elderly | alt` → w0466 `old | alt` akzeptiert `ancient`, `antique`, `elderly`.
- w1414 `frequent | häufig`, w1415 `rare | selten` → w0133/w0134 akzeptieren `frequent`, `common` bzw. `rare`, `uncommon`.
- Systembedingte Polysemie-Verknüpfungen (vermutlich gewollt, nur zur Kenntnis): z. B. `fire` → Feuer/entlassen (w0904/w1717), `watch` → Uhr/beobachten/anschauen (w0436/w1706/w1218), `tie` → Krawatte/unentschieden spielen (w0423/w1646), `ring` → Ring/rufen (w0440/w1502), `preserve` → Marmelade/erhalten (w0579/w1570), `sweet` → Nachtisch/Bonbon/süß/niedlich (w0482/w0581/w0582/w1290).

## Hinweise zu Vorschlägen

Die 33 Vorschläge sind Grenzfälle, die die App derzeit als „richtig“ akzeptiert (zu breite, zu enge oder nur verwandte Begriffe), z. B. `rose`/`light blue` bei Farben, `hoodie`, `hat`, `bag`, `nursing station`, `blind`, `patio`, `travel`, `stroll`, `dawn`, `bay`, `rainforest`, `grassland`, `stem`, `deer`, `bug`, `owl`, `chicken`. Sie sind mit `severity: "suggestion"` markiert und können ohne Risiko nach Priorität übernommen werden. Einziger `de`-Vorschlag: w0155 „etwa“ → „etwa (in Fragen)“ (ohne Kontext meist als „ungefähr“ gelesen).

Alle Angaben beziehen sich auf `data/vocab.json` im Ausgangszustand; es wurden keine Quell- oder App-Dateien geändert. Geschrieben wurden ausschließlich `review-a.json` und `review-a.md`.

**Hinweis zum Datenstand:** Während der Prüfung wurden in `data/vocab.json` nachträglich die Enrichment-Felder `mnemonic`, `note`, `falseFriend` und `confusables` ergänzt (nicht Teil dieses Auftrags und nicht bewertet). Die geprüften Kernfelder `en`, `de`, `exampleEn`, `exampleDe`, `acceptEn` sind unverändert geblieben (per Diff gegen meinen ersten Dump geprüft). Die neue Notiz zu w0352 warnt selbst davor, `recipe` mit „Rezept“ (Arzt) zu verwechseln – sie stützt den Befund, dass `recipe` nicht in `acceptEn` gehört.

## Befund-IDs im Überblick

- **`must` (34):** w0068, w0069, w0071, w0076, w0086, w0087, w0139, w0176, w0219, w0220, w0225, w0240, w0242, w0257, w0352, w0361, w0429, w0435, w0436, w0461, w0474, w0483, w0500, w0560 (`other`), w0851, w0871, w0893, w0970, w0986, w1003, w1013, w1021, w1022, w1034.
- **`suggestion` (33):** w0155, w0170, w0185, w0355, w0362, w0406, w0426, w0430, w0537, w0540, w0563, w0589, w0596, w0663, w0669, w0680, w0781, w0797, w0800, w0807, w0849, w0853, w0856, w0865, w0899, w0917, w0923, w0927, w0944, w0978, w1016, w1023, w1032.
