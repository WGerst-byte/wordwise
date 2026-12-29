# Wordwise – Weiterentwicklung für jedes Alter

Stand: 29. Dezember 2026 · Ausgangscommit: `43d26df` · Umsetzung: `e2972e0` · Cache-Version: `wordwise-v1.2.0`

Diese Runde baut auf der bestehenden Wordwise-App und dem UX-Audit vom 28.12.2026 auf. Nichts wurde neu erfunden, kein Screen entfernt und kein Lernstand-Format gebrochen.

## 1. Leitidee

Wordwise soll sich für Kinder, Jugendliche, Erwachsene und ältere Menschen gleichermaßen eignen, ohne ihnen ein Alter oder ein Lerntempo vorzuschreiben. Die Weiterentwicklung setzt deshalb nicht auf getrennte „Altersmodi“, sondern auf **anpassbare Bedürfnisse** und eine **geduldige Lernhaltung**:

- **Lesbarkeit:** Wer größere Schrift braucht, bekommt sie – sofort und in der ganzen App.
- **Reizarmut:** Wer Bewegung als unangenehm empfindet, kann sie unabhängig von der Systemeinstellung reduzieren.
- **Nicht raten müssen:** Wer unsicher ist, deckt die Lösung auf, statt zu raten.
- **Kontext statt isolierter Wortliste:** Bekannte Wörter werden gelegentlich in echten Beispielsätzen abgerufen.
- **Abwechslung von Anfang an:** Neue Wörter werden über die Themen gestreut.
- **Autonomie:** Satzaufgaben und alle Darstellungsoptionen lassen sich abschalten.

Die App bleibt vollständig lokal, offlinefähig, kontofrei und ohne Tracking.

## 2. Umgesetzte Verbesserungen

| Bereich | Befund vorher | Umsetzung | Wirkung |
|---|---|---|---|
| Lesbarkeit | Nur die System-/Browservergrößerung wirkte; keine app-interne Schriftgröße. | Drei Stufen: Standard (16 px), Groß (18 px), Sehr groß (20 px). Schnellwahl auf dem Willkommensbildschirm, dauerhaft in den Einstellungen. | Ältere Lernende und Menschen mit Sehbeeinträchtigung können die gesamte Oberfläche vergrößern, ohne die App zu verlassen. |
| Ruhige Darstellung | `prefers-reduced-motion` wurde respektiert, aber nicht in der App angeboten. | Schalter „Ruhige Bewegung“ in den Einstellungen; Systemeinstellung wird weiterhin immer respektiert. | Auch Menschen, die Systemeinstellungen nicht kennen oder teilen, können Animationen und weiche Scrolls reduzieren. |
| Aufdecken | Wer unsicher war, musste raten oder eintippen. | „Lösung zeigen“ in Auswahl-, Schreib- und Satzaufgaben. Zählt als nicht gewusst, zeigt die Lösung, plant die Karte in derselben Runde neu ein. | Kein Raten, keine Bestrafung; die Karte kommt trotzdem ehrlich wieder. |
| Themenvielfalt | Die ersten neuen Wörter kamen aus einem einzigen Themenblock (z. B. zehn Zahlenwörter). | Neue Wörter werden reihum über die vorhandenen Themen gewählt, danach wie bisher gemischt. | Die erste Lektion fühlt sich abwechslungsreich an; Interleaving beginnt sofort. |
| Satzaufgaben | Beispielsätze wurden nur im Feedback gelesen; die Übungsform war stets Auswahl oder freies Schreiben. | Bekannte Wörter werden in gemischten Runden und im Schreibmodus gelegentlich als Lückensatz abgefragt. Der Beispielsatz mit Lücke und die deutsche Übersetzung stehen im Fokus; die Lösung wird getippt. | Wörter werden im Satzkontext abgerufen – näher am echten Sprachgebrauch und an einer Lehrbuchaufgabe. |
| Rückmeldung | Feedback und Seitenspalte konnten sich bei Fehlern widersprechen. | Einheitliche Texte für „falsch“, „aufgedeckt“ und „erneut eingeplant“; beim Aufdecken keine erfundene „Deine Antwort“-Zeile. | Lernende erhalten eine klare, widerspruchsfreie Erklärung. |
| Orientierung | Bei großer Schrift konnten der Start-Button und die mobile Navigation an den Rand geraten. | Start-Button bleibt auf schmalen Displays bei großer Schrift sichtbar; mobile Navigationslabels werden für große Schrift passend dimensioniert. | Einstieg und Navigation bleiben auch bei 125 % Schrift und 320 px Breite erreichbar. |

### Didaktische Begründung

- **Retrieval Practice:** Das Abrufen aus dem Gedächtnis bleibt der Kern. Lückensätze ergänzen das isolierte Kartenabrufen um kontextgebundenes Abrufen.
- **Kein Raten:** „Lösung zeigen“ vermeidet zufällige Treffer, die das Lernsystem sonst als Wissen werten würden.
- **Interleaving:** Die Themenstreuung beginnt bereits bei der Auswahl neuer Wörter.
- **Spacing:** Unverändert verantwortlich bleibt der SM-2-inspirierte Planer; Aufdecken und Lückensätze schreiben denselben Lernstand fort wie andere Aufgaben.
- **Positive Fehlerkultur:** Kein Punktabzug, keine Serienstrafe, keine Beschämung. Fehler sind Information für den nächsten Termin.
- **Autonomie:** Schriftgröße, Bewegung, Satzaufgaben und Tempo sind einstellbar. Die App trifft keine Annahmen über das Alter.
- **Kognitive Entlastung:** Eine Aufgabe pro Bildschirm, klare Beschriftungen, sichtbare nächste Aktion, keine Zeitlimits.

### Grenzen der Satzaufgaben

- Lückensätze werden nur für **bekannte** Wörter erzeugt (nicht für das erste Kennenlernen) und nur dann, wenn die gesuchte Grundform exakt im Beispielsatz vorkommt. Das ist bei **1.633 von 1.817** Karten der Fall (rund 90 %).
- Bei den übrigen Karten bleibt es bei der normalen Schreibaufgabe; es wird nie eine unklare oder falsche Lücke erzeugt.
- Die Aufgabe zählt als Abruf in Richtung Deutsch → Englisch und wird im Lernstand entsprechend geführt.
- In der reinen Auswahl-Einstellung erscheinen keine Lückensätze. Über „Satzaufgaben“ in den Einstellungen lässt sich die Übungsform komplett abschalten.
- Die Antwortprüfung bleibt tolerant: Schreibvarianten, Akzente und kleine Tippfehler werden wie bei anderen Schreibaufgaben behandelt.

## 3. Kompatibilität

- **Lernstand:** `SCHEMA_VERSION` bleibt `1`; vorhandene Backups und `localStorage`-Stände werden weiter akzeptiert. Fehlende neue Einstellungen werden beim Laden mit Standardwerten ergänzt (`textSize: normal`, `reduceMotion: false`, `sentenceExercises: true`).
- **Bestehende Funktionen:** SRS, Fälligkeiten, Tageskontingent, Auswahl, Import, Backup, Pause/Fortsetzen, Beenden, Theme und Tastaturkürzel bleiben erhalten.
- **Offline:** Das neue Modul `js/core/cloze.js` ist Teil des App-Shell-Caches; die Cache-Version wurde auf `wordwise-v1.2.0` erhöht.
- **Daten:** Der Wortschatz (1.817 Karten, 15 Themen, 1.817 Beispielsätze, 34 Merkhilfen, 17 falsche Freunde, 44 Verwechslungswörter) ist unverändert.

## 4. Prüfung

### Automatisiert

| Prüfung | Ergebnis |
|---|---|
| Unit-Tests (`node --test "tests/*.test.mjs"`) | **75/75 bestanden** (8 neue Tests: Themenstreuung, Aufdecken, Lückensatz, Absicherung) |
| Daten- und PWA-Prüfung (`node scripts/check-data.mjs`) | bestanden: 1.817 Wörter, 15 Themen, 1.817 Beispielsätze, **38 App-Shell-Einträge** |
| Browser-Abläufe (Edge/Playwright, Headless) | **99/99 Prüfungen bestanden** |
| Barrierefreiheit (axe-core 4.14.1, WCAG 2.0/2.1/2.2 A + AA) | **0 Verstöße in 12 Ansichten**; 12 Kontrastgruppen zur manuellen Prüfung markiert |
| PWA/Offline | bestanden: Cache `static-wordwise-v1.2.0`, 38 Einträge, geänderte Dateien im Cache, Offline-Neuladen, Lerneinheit und „Lösung zeigen“ offline |
| Veröffentlichung | Commit `e2972e0` auf `origin/main`; CI, GitHub Pages und Pages-Build erfolgreich. Die Live-App unter `https://wgerst-byte.github.io/wordwise/` bestand die Prüfung mit Cache `v1.2.0`, Schriftgrößen, Themenstreuung, Aufdecken, Lückensatz, Einstellungen und Offline-Neuladen. |

Die Browserprüfung umfasste: Einstieg, Schriftgröße, Speichern/Reload, Themenstreuung, Aufdecken in Auswahl, Schreiben und Lückensatz, Lückensatz-Auswertung, Reload-Fortsetzung, falsche Antwort, Wiederholung, Abschlussauswertung, Pause/Fortsetzen sowie 320 × 568, 360 × 740, 390 × 844, 768 × 1024 und 1366 × 900 px mit Standard-, großer und sehr großer Schrift. Es gab keine Laufzeit-, Konsolen- oder HTTP-Fehler.

### Manuell / visuell

- Sichtprüfung der neuen Ansichten bei 320, 390, 768 und 1366 px: Willkommen, Einstellungen, Lernfrage, Feedback, Lückensatz, Zusammenfassung.
- Geprüft, dass aktive Navigationslabels auch bei „Sehr groß“ nicht in Nachbarspalten laufen und der Start-Button auf schmalen Displays sichtbar bleibt.
- Keine Screens entfernt.

## 5. Offene Punkte

- **Echte Geräte und Screenreader:** Die Prüfung lief in Edge/Chromium (Headless) und in mobiler Emulation. Ein Test auf physischen Android-/iOS-Geräten sowie mit NVDA, VoiceOver oder TalkBack steht weiter aus.
- **Kontrast:** axe meldete keine Verstöße, konnte aber 12 Gruppen (Text auf Farbverläufen) nicht automatisch abschließend bewerten. Diese wurden visuell geprüft, eine manuelle Kontrastmessung bleibt sinnvoll.
- **Kein kinderspezifischer Wortfilter:** Die App ist altersunabhängig bedienbar, enthält aber einen allgemeinen Grundwortschatz mit Themen aus dem Erwachsenenalltag. Für jüngere Kinder kann eine Begleitung bei der Themenauswahl sinnvoll sein; ein separater kindersicherer Filter ist eine mögliche spätere Erweiterung.
- **Keine CEFR-Einstufung:** Die Karten enthalten weiterhin keine Niveauangaben; die App ist kein zertifizierter Sprachkurs.
- **Satzaufgaben bei individuellen Wörtern:** Eigene Wörter ohne passenden Beispielsatz werden weiterhin als normale Schreib- oder Auswahlaufgabe geübt.
