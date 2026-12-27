> **Hinweis zum Prüfstand:** Dieser Bericht dokumentiert die unabhängige Prüfung vor der Korrektur. Alle Muss-Befunde und alle Vorschläge wurden in den Quelldataten umgesetzt; die Umsetzung und Abweichungen stehen in [review-fixes.md](review-fixes.md). Die Zahlen beziehen sich auf den Ausgangsstand (1.818 Karten nach ersten bereichsübergreifenden Merges).

# Lektoratsbericht B – w1037–w1940 (Batches 05–08)

## Umfang und Methode

- **Geprüft:** alle **828 finalen Karten** mit IDs w1037–w1940, vollständig und nicht stichprobenartig. Die 904 Quell-IDs dieses Bereichs sind abgedeckt; 76 davon gehen als `mergeInto` auf (65 in andere Karten desselben Bereichs, 11 auf Ziele in w0001–w1036). Alle Merge-Ziele wurden auf Bedeutungsgleichheit und Abdeckung des deutschen Prompts geprüft.
- **Felder:** `en`, `de`, `exampleEn`, `exampleDe`, `acceptEn` sowie Merges. Zusätzlich die App-Logik (`js/core/matching.js`) mit Node importiert und konkrete Fälle getestet (u. a. Possessivpronomen, `his`/`ihr`, `must`/`owe`, `see`/`watch`, Klammer-Prompts).
- **Automatische Checks (Python):** Zielwort im `exampleEn` inkl. flektierter/irregularer Formen; Satzendzeichen, doppelte `exampleEn`/`exampleDe` im gesamten Wortschatz; Längen (alle innerhalb der Vorgaben); Encoding; US-Schreibweisen in `en`/`exampleEn`; doppelte `de`-Aliase und `en`-Kopfwörter; Near-Duplicates. LanguageTool (de-DE, en-GB) über alle 1656 Beispielsätze; zusätzlich maschinelle Rück-/Hinübersetzung als Heuristik für Bedeutungsabweichungen.
- **Ergebnis:** **81 Befunde** – **33 × `must`**, **48 × `suggestion`**. Vollständige Einzelbefunde mit ID, Feld, Ist/Soll und Begründung: **`review-b.json`**.

| Feld | must | suggestion | gesamt |
|---|---:|---:|---:|
| `acceptEn` | 15 | 41 | 56 |
| `merge` | 15 | 1 | 16 |
| `en` | 1 | 1 | 2 |
| `exampleEn` | 1 | 2 | 3 |
| `de` | 1 | 1 | 2 |
| `exampleDe` | 0 | 2 | 2 |

## Gesamtbild

- **`en`:** bis auf zwei Wörter sauber und durchgängig britisch (film, flat, lift, football, rubbish, licence, programme, theatre, jewellery …). Zu ändern: **w1060 `secretariat`** (im Schulsekretariat britisch `school office`; „secretariat“ ist fast nur für internationale/politische Gremien üblich) und **w1069 `eraser`** (vor allem US; britische Hauptform `rubber`, `eraser` als Alternative).
- **`exampleEn` / `exampleDe`:** keine Grammatik- oder Orthografiefehler, keine Dopplungen, keine Encoding-Probleme; alle Sätze enthalten das Zielwort klar und übersetzen sich inhaltlich genau. Nur wenige klare Verbesserungen (w1060/w1069 als Folge der Wortänderung; w1602 fehlendes „from the shelf“; w1646 mehrdeutiges „final match“; w1241 unübliche Kollokation „fünfzigstes Jubiläum“).
- **`acceptEn`:** Hauptproblemfeld (444 Karten mit Alternativen). Viele Listen sind zu großzügig; die falschen Alternativen stammen meist aus mehrdeutigen spanischen Quellwörtern bzw. aus im Englischen klar getrennten Wortfeldern: `career`/`profession`, `employment`/`occupation`, `wage`/`salary`, `payslip`/`payroll`, `pension`/`retirement`, `advertising`/`advertisement`, `photography`/`photo`, `ski`/`skiing`, `economic`/`economical`, `see`/`watch`, `lend`/`borrow`, `seat`/`sit`, `tall`/`high`, `low`/`short`.
- **`de`/Merges:** zwei Muster: (a) Pronomen/Possessiva wurden aus spanischen Genusformen zu breiten deutschen Sammel-Prompts zusammengezogen (`ihn/es`, `sie/es`, `ihm/ihr`, `sein/ihr/Ihr/seine/ihre/Ihre`), wodurch der EN→DE-Modus falsche deutsche Formen akzeptiert und die Pronominalformen aus den Beispielen („deiner“, „seiner“) im Prompt fehlen; (b) mehrdeutige spanische Verben/Präpositionen führen zu Misch-Prompts mit nicht deckungsgleichen englischen Antworten (`müssen/schulden`, `folgen/weitermachen`, `bitten/bestellen`, `zählen/erzählen`, `jucken/stechen`, `hoffen/warten`, `noch` für nor, `seit/von` für from, `durch/für` für through).
- **Bewusste Disambiguierungen** wie `play|spielen (Instrument)` / `spielen (Spiel)`, `to the`, `the day after tomorrow`, `erhalten (bewahren)` / `erhalten (aufrechterhalten)`, `dick (Gegenstand)` / `dick (Person)`, `leicht/schwer (Gewicht)` sind inhaltlich in Ordnung und **nicht** beanstandet. Ebenso sind die reinen Genuspaare (`mein/meine`, `dieser/diese/dies`, `unser/unsere` usw.) korrekt.

## Wichtigste Muss-Korrekturen

**Falsche `acceptEn` entfernen bzw. eingrenzen:**
- w1051 `profession` (career ist Laufbahn/Karriere, nicht Beruf), w1104 `occupation` (employment ≠ Beruf/Tätigkeit), w1118 `salary` (Gehalt, nicht Lohn; `pay` bleibt), w1119 `payroll` (nicht payslip), w1124 `retirement` (Ruhestand, nicht Rente).
- w1174 `skiing` (Sportart, nicht Ski), w1217 `watch` (beobachten, nicht sehen), w1234 `photo` (Foto, nicht Fotografie), w1266 `advertisement`/`advert` (Anzeige, nicht Werbung), w1272 `high` (nicht für Personen), w1436 `economical` (sparsam, nicht volkswirtschaftlich), w1483 `sit` (sitzen, nicht setzen), w1564 `borrow` (leihen ≠ verleihen), w1928 `fewer and fewer` (nicht bei „time“).

**Misch-Prompts bereinigen (Beispiele):**
- w1488 `must | müssen/schulden` → `müssen`, `have to`; „schulden/owe“ ggf. eigene Karte.
- w1525 `follow | folgen/weitermachen` → `folgen`; „weitermachen“ zu w1524 (`continue | fortsetzen`) hinzufügen.
- w1565 `ask for | bitten/bestellen` → `bitten (um)`, `request`; „bestellen/order“ bleibt bei w0604.
- w1594 `count | zählen/erzählen` → `zählen`; w1608 deckt `tell | erzählen` ab.
- w1680 `itch | jucken/stechen` → `jucken`; w1690 `wait | hoffen/warten` → `warten`.
- w1815 `nor | noch` → `noch (weder … noch)`, `acceptEn []` (das ungrammatische „or“ und die Kollision mit w0139 `still | noch` entfallen).
- w1839 `from | seit/von` → `von` (seit = w1821 since); w1848 `through | durch/für` → `durch` (für = w1847 for).
- w1273 `low | niedrig/klein` → `niedrig`, `acceptEn []` (short ist nicht low).

**Pronomen/Possessiva:**
- w1742 `him | ihn/es` → `ihn`; w1743 `her | sie/es` → `sie/ihr` (Dativ); w1746 `him | ihm/ihr` → `ihm`.
- w1752 `his | sein/ihr/Ihr/seine/ihre/Ihre` → `sein/seine`; w1764 `his | sein/ihr/seine/ihre` → `seiner/seine/seines`.
- w1762 `yours | dein/deine` → `deiner/deine/deines` (das Beispiel verwendet „deiner“; „dein“ lässt zudem „yours“ für den Prompt „dein“ zu). Analog als Vorschlag: w1760 `mine | mein/meine` → `meiner/meine/meines`.
- Für `es/it`, `her/their` (Possessivbegleiter) und `hers/theirs` ggf. eigene Karten anlegen; das ist in den Begründungen vermerkt. Die jetzigen Bündelungen decken diese Formen nur auf Kosten falscher Akzeptanz ab.

## Thematische Auffälligkeiten

- **Schule/Bildung/Arbeit:** auffälligste falsche Freunde `secretariat`, `career/profession`, `employment/occupation`, `wage/salary`, `payslip/payroll`, `training/education` (nicht beanstandet, da „Ausbildung“ beides sein kann) und `Rente/pension` vs. `retirement`.
- **Freizeit/Medien/Kultur:** `advertising`/`advertisement`, `photography`/`photo`, `ski`/`skiing`, `news`/`message` (beide „Nachricht“ – als bewusste Polysemie in Ordnung), `social media` (nicht beanstandet). `padel` / `paddle tennis` ist laut Collins eine übliche Nebenbezeichnung und bleibt.
- **Adjektive:** `tall/high` und `low/short` sind Mischungen aus span. `alto`/`bajo`; hier nur die kontextfalschen Alternativen beanstandet. Weitere Grenzfälle als Vorschlag: `smooth/sleek`, `rural/rustic`, `airy/breezy`, `sustainable/lasting`, `uncomfortable/inconvenient`, `plant-based/vegetable`.
- **Verben:** gehäuft sind Alternativen betroffen, die nur in anderer Konstruktion passen: `achieve to finish` (w1518), `go on the discussion` (w1524), `leave me stay` (w1563), `elect between dresses` (w1601), `mark the mistakes` (w1610), `revise the sentence` (w1611), `meet her dream` (w1632), `cure wounds` (w1637), `wonder to see` (w1657), `occurred to your car` (w1668), `turned out from` (w1670), `lacks from` (w1676), `want you good luck` (w1689), `found out a café` (w1698), `unhook pictures` (w1705), `split a flat` (w1710). Diese sind als `suggestion` markiert (wortart-/bedeutungsnah, aber im Satz falsch).
- **Funktionswörter:** die oben genannten Misch-Merges; außerdem kontextfalsche Alternativen bei `like/as` (w1791), `on top/above` (w1828), `between/among` (w1832), `on/over, above` (w1833), `of/from` (w1845), `no/none` (w1862), `later/afterwards` (w1886), `first/at first` (w1898), `really/actually` (w1916).
- **Interpunktion/Grammatik:** LanguageTool-Treffer waren fast ausschließlich Stilhinweise (Satzanfangswiederholungen, Komma-Empfehlungen, „well organised“) bzw. Eigennamen (`padel`, `Ancient Egypt`). Keine deutschen Grammatik-/Rechtschreibfehler gefunden.

## Abgleich mit Review A / laufenden Korrekturen

- Die von Review A bereits gemeldeten Cross-Range-Fälle mit Ziel in meinem Bereich habe ich geprüft: **w1565, w1690, w1815** sind hier als Misch-Merge-Befunde enthalten; **w1317** (hell/klar) als Vorschlag. **w1715** (`rent | vermieten/mieten`), **w1110** (`business | Geschäft`), **w1138** (`post | Post`), **w1461** (`elderly | alt`), **w1414/w1415** sind dagegen inhaltlich vertretbare Polysemien; ich habe sie nicht als Fehler gewertet. **w1074** (nur `whiteboard` als Vorschlag) und **w1285** (nur `antique` als Vorschlag) sind als `suggestion` markiert, nicht als Muss.
- **w0242** (`colleague | Kollege/Gefährte`) war bereits von Review A gemeldet und ist in der aktuellen `vocab.json` schon auf `Kollege/Kollegin` korrigiert – daher hier nicht doppelt aufgeführt.
- Die Klammer-Matching-Lücke aus Review A (w0560 `other`) betrifft auch meine Klammer-Prompts w1215, w1477, w1278, w1280, w1398, w1399, w1570, w1599, w1618. `js/core/matching.js` wurde während meiner Prüfung bereits angepasst; mit Node getestet: „spielen“ wird im EN→DE-Modus für w1215 jetzt ebenso akzeptiert wie „spielen (Instrument)“, „dick“ für w1278. Kein eigener Befund mehr nötig.
- Alle `current`-Werte in `review-b.json` wurden beim Schreiben (13:08 Uhr) gegen die dann aktuelle `data/vocab.json` validiert. Es wurden keine Quell- oder App-Dateien geändert; geschrieben wurden ausschließlich `review-b.json` und `review-b.md`.

## Befund-IDs im Überblick

Je Karte können mehrere Felder betroffen sein; die Zahl in Klammern nennt die Zahl der JSON-Befunde.

- **`must` (33 Befunde, 31 Karten):** w1051, w1060 (3 Felder), w1104, w1118, w1119, w1124, w1174, w1217, w1234, w1266, w1272, w1273, w1436, w1483, w1488, w1525, w1564, w1565, w1594, w1680, w1690, w1742, w1743, w1746, w1752, w1762, w1764, w1815, w1839, w1848, w1928.
- **`suggestion` (48 Befunde, 46 Karten):** w1069 (3 Felder), w1074, w1115, w1241, w1277, w1285, w1317, w1346, w1397, w1404, w1424, w1428, w1431, w1435, w1445, w1466, w1486, w1518, w1524, w1563, w1601, w1602, w1610, w1611, w1632, w1637, w1646, w1657, w1658, w1668, w1670, w1676, w1689, w1698, w1705, w1710, w1760, w1791, w1828, w1832, w1833, w1845, w1862, w1886, w1898, w1916.
