# Umsetzung der Lektoratsberichte

Die Berichte [review-a.md](review-a.md) und [review-b.md](review-b.md)
dokumentieren den Prüfstand mit 1.818 Karten nach den ersten
bereichsübergreifenden Merges. Insgesamt gingen **148 Befunde** ein:

| Bericht | Karten | Muss | Vorschläge | gesamt |
|---|---:|---:|---:|---:|
| A (`w0001–w1036`) | 990 | 34 | 33 | 67 |
| B (`w1037–w1940`) | 828 | 33 | 48 | 81 |
| **gesamt** | **1.818** | **67** | **81** | **148** |

Alle Muss-Befunde und alle Vorschläge wurden fachlich umgesetzt. Die
Ergebnisdateien (1.817 Karten) sind die maßgebliche Fassung; die
Berichte bleiben aus Nachvollziehbarkeitsgründen im Ausgangsstand erhalten.

## Review A – w0001–w1036

- **Antwortalternativen (`acceptEn`):** 54 Befunde umgesetzt (22 Muss,
  32 Vorschläge). Entfernt bzw. eingegrenzt wurden u. a. falsche Freunde und
  nicht deckungsgleiche Begriffe: `recipe` bei `prescription`, `clock` bei
  `watch`, `classical` bei `classic`, `heaven` bei `sky`, `yet` bei `still`,
  `bright` bei `light`, `many` bei `much`, `few` bei `little`, `too many` bei
  `too much`, `ride`/`go` bei `drive`, `vaccine` bei `vaccination`,
  `rabbit` bei `hare`, `ape` bei `monkey`, `tortoise` bei `turtle`,
  `midge`/`gnat` bei `mosquito`, `hawk` bei `falcon`, `owl` bei `eagle owl`.
  Auch zu breite oder zu enge Vorschläge (u. a. `pepper`, `squash`, `boat`,
  `road`, `dawn`, `bay`, `rainforest`, `stem`, `bug`, `owl`) wurden
  bereinigt.
- **Vermischte Prompts/Merges:** `Freund/Bräutigam` → `Freund`,
  `Freundin/Braut` → `Freundin`, `Kind/Junge` → `Kind`,
  `Kollege/…/Gefährte` → getrennt in `Kollege/Kollegin` und
  `Gefährte/Gefährtin`, `Polizei/Polizist` → `Polizist/Polizistin`,
  `Taschentuch/Halstuch` → `Taschentuch`, `Gericht/Teller` → `Gericht`,
  `Wetter/Zeit` → `Wetter`; `Huhn (Tier)` für die Tierkarte;
  `Rezept (Arzt)` für `prescription`.
- **Echte Doppelkarte:** `noodles | Nudeln` wurde in `pasta | Nudeln`
  zusammengeführt (`noodles` bleibt als Alternative erhalten).
- **Matching:** Klammerzusätze in deutschen Antworten sind jetzt optional
  (`Fisch` = `Fisch (Speise)`); siehe auch Review B.

## Review B – w1037–w1940

- **Antwortalternativen (`acceptEn`):** 56 Befunde umgesetzt (15 Muss,
  41 Vorschläge). Typische Korrekturen: `profession` bei `career`,
  `occupation` bei `employment`, `salary` bei `wage`,
  `payroll` bei `payslip`, `retirement` bei `pension`, `skiing` bei `ski`,
  `watch` bei `see`, `photo` bei `photography`,
  `advertisement`/`advert` bei `advertising`, `high` bei `tall`,
  `economical` bei `economic`, `sit` bei `seat`, `borrow` bei `lend`,
  `fewer and fewer` bei `less and less` sowie kontextfalsche Alternativen
  bei Verben und Funktionswörtern.
- **Britische Hauptformen:** `secretariat` → `school office`
  (`secretariat`, `secretary's office` als Alternativen);
  `eraser` → `rubber` (`eraser` als US-Alternative).
- **Vermischte Prompts:** `niedrig/klein` → `niedrig`;
  `müssen/schulden` → `müssen` (`have to`); `folgen/weitermachen` → `folgen`;
  `bitten/bestellen` → `bitten (um)` (`request`);
  `zählen/erzählen` → `zählen`; `jucken/stechen` → `jucken`;
  `noch` → `noch (weder … noch)`; `seit/von` → `von`;
  `durch/für` → `durch`; `leihen` → `leihen (verleihen)`.
- **Pronomen/Possessiva:** Prompts auf die tatsächlich gelehrten Formen
  reduziert: `ihn`, `sie/ihr`, `ihm`, `sein/seine`,
  `seiner/seine/seines`, `deiner/deine/deines`, `meiner/meine/meines`.
  Zusätzlich wurde `you | Sie` zu `Sie (höflich)` präzisiert, damit die
  Höflichkeitsform nicht mit `sie` (she/they) kollidiert.
- **Abweichung bei w1690:** Statt die Karte auf das bereits vorhandene
  `wait | warten` zu reduzieren, wurde sie zu einer eigenständigen Karte
  **`hope | hoffen`** mit neuem Beispielsatz umgebaut. `wait | warten`
  bleibt als w0855 erhalten; die zugehörige Notiz wurde auf `hope|hoffen`
  umgezogen. Damit ist `hoffen` weiterhin abgedeckt, ohne eine Doppelkarte
  zu erzeugen.
- **Beispiele:** `final match` → `the final` (w1646), `fünfzigstes Jubiläum`
  → `fünfzigjähriges Jubiläum` (w1241), `from the shelf` in der deutschen
  Übersetzung ergänzt (w1602), `secretariat`/`eraser` als Folgeänderungen.

## Zusätzliche Korrekturen des Leads

- 3 über Arbeitspakete hinweg doppelte englische Beispielsätze wurden durch
  eigene Sätze ersetzt (w1737, w1835, w1726).
- `acceptEn` wird nur für DE→EN ausgewertet und verknüpft nicht mehr die
  deutschen Bedeutungen verschiedener englischer Karten. Das behebt
  Kreuzverwechslungen wie `get on`/`blackboard` über `board`.
- 123 echte Genus-, Flexions- oder Synonym-Dubletten wurden zusammengeführt;
  wo nötig, wurden deutsche Prompts disambiguiert (`Fisch (Speise)`/
  `Fisch (Tier)`, `spielen (Instrument)`/`spielen (Spiel)`,
  `dick (Gegenstand)`/`dick (Person)` u. a.).
- Die Hervorhebung im Beispielsatz erkennt nun auch flektierte Formen
  (`years`, `taught`, `went out` …) und erreicht alle 1.817 Karten.
- Die Antwortprüfung erkennt englische Schreibvarianten, Kurz-/Langformen,
  optionale `to`-Infinitive und optionale Klammerzusätze; bekannte Wörter und
  Verwechslungspaare werden nicht als Tippfehler verziehen.

## Ergebnis

- **1.817 Karten** aus 1.940 Quellzeilen; **123** zusammengeführt,
  **0** übersprungen.
- **1.727** unterschiedliche englische Lemmata; **15** Themen; **1.817**
  Beispielpaare.
- **710** Karten mit insgesamt **1.001** geprüften Antwort-Alternativen.
- **34** Merkhilfen, **17** falsche Freunde, **44** Wörter mit
  Verwechslungshinweis.
- Offene Muss-Befunde: **keine**.
