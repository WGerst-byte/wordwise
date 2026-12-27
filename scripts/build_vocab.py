#!/usr/bin/env python3
"""Baut data/vocab.json + data/vocab.js + data/source/words.json.

Reproduzierbar, ohne externe Abhängigkeiten:
    python3 scripts/build_vocab.py

Eingaben (data/source/):
  - source-entries.json        1940 thematische Quelleneinträge (ID, es, de, topic)
  - cards/cards-01..08.json    englische Karten je Arbeitspaket: en, Beispiele, Merges
  - enrichment.json            kuratierte Merkhilfen, falsche Freunde, Verwechslungen

Ausgaben:
  - data/source/words.json     normalisierte, finale Wortliste (ID → en, de, topic)
  - data/vocab.json            eingebetteter Startwortschatz (kanonisch)
  - data/vocab.js              ES-Modul-Spiegel für den Offline-Betrieb der PWA
"""

from __future__ import annotations

import json
import sys
from collections import Counter, OrderedDict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "data" / "source"
CARDS = SOURCE / "cards"
OUT_JSON = ROOT / "data" / "vocab.json"
OUT_JS = ROOT / "data" / "vocab.js"
OUT_WORDS = SOURCE / "words.json"

TOPIC_DESCRIPTIONS = {
    "Zahlen, Mengen und Zeit": "Zahlen, Zeitangaben und Mengenwörter",
    "Farben und Aussehen": "Farben, Oberflächen und Aussehen",
    "Familie und Personen": "Familie, Berufe und Menschen",
    "Körper und Gesundheit": "Körper, Krankheit und Wohlbefinden",
    "Kleidung und Accessoires": "Kleidung, Stoffe und Accessoires",
    "Essen und Lebensmittel": "Lebensmittel, Gerichte und Küche",
    "Getränke": "Getränke, Gefäße und Bestellungen",
    "Haus und Wohnen": "Zuhause, Möbel und Alltag",
    "Stadt, Verkehr und Wege": "Stadtleben, Reisen und Orientierung",
    "Natur, Wetter und Tiere": "Natur, Wetter, Pflanzen und Tiere",
    "Schule, Bildung und Arbeit": "Lernen, Beruf und Büro",
    "Freizeit, Medien und Kultur": "Hobbys, Medien, Feste und Kultur",
    "Wichtige Adjektive": "Eigenschaften, Gegensätze und Beschreibungen",
    "Wichtige Verben": "Alltagshandlungen und wichtige Verben",
    "Pronomen, Präpositionen, Konjunktionen und Adverbien": "Kleine Wörter, große Wirkung",
}

ALLOWED_CARD_KEYS = {
    "en",
    "de",
    "exampleEn",
    "exampleDe",
    "acceptEn",
    "mergeInto",
    "skip",
    "skipReason",
}


def fail(message: str) -> None:
    print(f"FEHLER: {message}", file=sys.stderr)
    raise SystemExit(1)


def load_json(path: Path) -> object:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        fail(f"Datei fehlt: {path.relative_to(ROOT)}")
    except json.JSONDecodeError as exc:
        fail(f"{path.relative_to(ROOT)} ist kein gültiges JSON: {exc}")


def main() -> None:
    source_entries = load_json(SOURCE / "source-entries.json")
    if not isinstance(source_entries, list) or not source_entries:
        fail("source-entries.json muss eine nichtleere Liste sein.")
    by_id: OrderedDict[str, dict] = OrderedDict()
    for entry in source_entries:
        if not isinstance(entry, dict) or not all(entry.get(k) for k in ("id", "es", "de", "topic")):
            fail(f"Unvollständiger Quelleneintrag: {entry!r}")
        if entry["id"] in by_id:
            fail(f"Doppelte Quell-ID: {entry['id']}")
        by_id[entry["id"]] = entry

    card_files = sorted(CARDS.glob("cards-*.json"))
    if not card_files:
        fail("Keine Kartendateien unter data/source/cards/ gefunden.")
    cards: dict[str, tuple[str, dict]] = {}
    for path in card_files:
        data = load_json(path)
        if not isinstance(data, dict):
            fail(f"{path.name} muss ein JSON-Objekt (ID → Karte) sein.")
        for word_id, rec in data.items():
            if word_id in cards:
                fail(f"ID {word_id} kommt in mehreren Kartendateien vor.")
            if not isinstance(rec, dict):
                fail(f"{path.name}: Wert für {word_id} ist kein Objekt.")
            cards[word_id] = (path.name, rec)
    missing = [wid for wid in by_id if wid not in cards]
    extra = [wid for wid in cards if wid not in by_id]
    if missing:
        fail(f"Karten fehlen für {len(missing)} IDs: {missing[:12]}")
    if extra:
        fail(f"Karten für unbekannte IDs: {extra[:12]}")

    merged_ids: set[str] = set()
    skipped_ids: set[str] = set()
    resolved: list[dict] = []
    seen_cards: set[str] = set()
    for word_id, source in by_id.items():
        file_name, rec = cards[word_id]
        unknown_keys = set(rec) - ALLOWED_CARD_KEYS
        if unknown_keys:
            fail(f"{word_id} ({file_name}): unerlaubte Felder {sorted(unknown_keys)}")
        if "mergeInto" in rec:
            target = rec["mergeInto"]
            if set(rec) != {"mergeInto"}:
                fail(f"{word_id}: Merge-Eintrag darf nur mergeInto enthalten.")
            if not isinstance(target, str) or target not in by_id:
                fail(f"{word_id}: Merge-Ziel {target!r} existiert nicht.")
            if target not in seen_cards or target in merged_ids or target in skipped_ids:
                fail(f"{word_id}: Merge-Ziel {target!r} muss eine frühere, behaltene Karte sein.")
            merged_ids.add(word_id)
            continue
        if rec.get("skip") is True:
            if not rec.get("skipReason"):
                fail(f"{word_id}: skip ohne skipReason.")
            skipped_ids.add(word_id)
            continue

        en = str(rec.get("en", "")).strip()
        de = str(rec.get("de", source["de"])).strip()
        example_en = str(rec.get("exampleEn", "")).strip()
        example_de = str(rec.get("exampleDe", "")).strip()
        if not en or not de or not example_en or not example_de:
            fail(f"{word_id}: en, de, exampleEn und exampleDe müssen gefüllt sein.")
        for value, limit, field in (
            (en, 160, "en"),
            (de, 200, "de"),
            (example_en, 500, "exampleEn"),
            (example_de, 500, "exampleDe"),
        ):
            if len(value) > limit:
                fail(f"{word_id}: {field} ist zu lang ({len(value)} > {limit}).")
        if example_en == example_de:
            fail(f"{word_id}: exampleEn und exampleDe sind identisch.")
        if not example_en[-1] in ".!?\"'”’" or not example_de[-1] in ".!?\"'”’":
            fail(f"{word_id}: Beide Beispielsätze müssen mit Satzzeichen enden.")

        accept_en: list[str] = []
        if "acceptEn" in rec:
            raw_accept = rec["acceptEn"]
            if not isinstance(raw_accept, list) or any(not isinstance(v, str) or not v.strip() for v in raw_accept):
                fail(f"{word_id}: acceptEn muss eine Liste nichtleerer Strings sein.")
            for value in raw_accept:
                cleaned = " ".join(value.split())
                if cleaned.casefold() == en.casefold():
                    continue
                if cleaned.casefold() not in {v.casefold() for v in accept_en}:
                    accept_en.append(cleaned)

        word = {
            "id": word_id,
            "en": en,
            "de": de,
            "topic": source["topic"],
            "topics": [source["topic"]],
            "sourceEs": source["es"],
            "exampleEn": example_en,
            "exampleDe": example_de,
        }
        if accept_en:
            word["acceptEn"] = accept_en
        resolved.append(word)
        seen_cards.add(word_id)

    # Doppelte Paare und doppelte Beispielsätze verhindern.
    by_pair: dict[tuple[str, str], str] = {}
    en_sentences: dict[str, str] = {}
    de_sentences: dict[str, str] = {}
    for word in resolved:
        pair = (word["en"].casefold(), word["de"].casefold())
        if pair in by_pair:
            fail(f"Doppeltes Paar en+de: {word['en']} – {word['de']} ({by_pair[pair]} und {word['id']}).")
        by_pair[pair] = word["id"]
        if word["exampleEn"] in en_sentences:
            fail(f"Doppelter englischer Beispielsatz bei {word['id']} und {en_sentences[word['exampleEn']]}.")
        en_sentences[word["exampleEn"]] = word["id"]
        if word["exampleDe"] in de_sentences:
            fail(f"Doppelter deutscher Beispielsatz bei {word['id']} und {de_sentences[word['exampleDe']]}.")
        de_sentences[word["exampleDe"]] = word["id"]

    enrichment_path = SOURCE / "enrichment.json"
    enrichment = load_json(enrichment_path)
    for section in ("mnemonics", "notes", "confusables"):
        if not isinstance(enrichment.get(section), dict):
            fail(f"enrichment.json: Abschnitt {section} fehlt oder ist kein Objekt.")
    if not isinstance(enrichment.get("falseFriends"), list):
        fail("enrichment.json: Abschnitt falseFriends fehlt oder ist keine Liste.")
    by_key = {f"{word['en']}|{word['de']}": word for word in resolved}

    def require_key(section: str, key: str) -> dict:
        if key not in by_key:
            fail(f"enrichment.json → {section}: Schlüssel „{key}“ existiert nicht im Wortschatz.")
        return by_key[key]

    warnings: list[str] = []
    for word in resolved:
        key = f"{word['en']}|{word['de']}"
        mnemonic = enrichment["mnemonics"].get(key)
        note = enrichment["notes"].get(key)
        false_friend = key in enrichment["falseFriends"]
        if false_friend and not note:
            fail(f"Falscher Freund ohne Erklärung: {key}")
        target_keys = enrichment["confusables"].get(key, [])
        confusables: list[str] = []
        confusable_ids: list[str] = []
        for target_key in target_keys:
            target = require_key("confusables", target_key)
            if target_key == key:
                fail(f"Verwechslungshinweis zeigt auf sich selbst: {key}")
            if target["en"] not in confusables:
                confusables.append(target["en"])
            if target["id"] not in confusable_ids:
                confusable_ids.append(target["id"])
        word.update(
            {
                "mnemonic": mnemonic,
                "note": note,
                "falseFriend": false_friend,
                "confusables": confusables,
                "confusableIds": confusable_ids,
                "level": None,
                "wordClass": None,
                "gender": None,
                "plural": None,
                "verbForms": None,
            }
        )

    for section in ("mnemonics", "notes", "falseFriends", "confusables"):
        for key in enrichment[section]:
            require_key(section, key)

    topic_counts = Counter(word["topic"] for word in resolved)
    topics_order = list(TOPIC_DESCRIPTIONS)
    unknown_topics = [topic for topic in topic_counts if topic not in TOPIC_DESCRIPTIONS]
    if unknown_topics:
        fail(f"Themen ohne Beschreibung: {unknown_topics}")
    empty_topics = [topic for topic in topics_order if topic_counts[topic] == 0]
    if empty_topics:
        fail(f"Themen ohne Wörter: {empty_topics}")

    topics = [
        {
            "id": f"topic-{index:02d}",
            "name": name,
            "description": TOPIC_DESCRIPTIONS[name],
            "wordCount": topic_counts[name],
        }
        for index, name in enumerate(topics_order, 1)
    ]

    # words.json: kompakte, stabile Projektion der Karten für Werkzeuge.
    compact_words = [
        {
            "id": word["id"],
            "en": word["en"],
            "de": word["de"],
            "topic": word["topic"],
            **({"acceptEn": word["acceptEn"]} if word.get("acceptEn") else {}),
        }
        for word in resolved
    ]
    OUT_WORDS.write_text(json.dumps(compact_words, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")

    deck = {
        "meta": {
            "version": "1.0.0",
            "title": "Wordwise Grundwortschatz",
            "language": "en",
            "translationLanguage": "de",
            "source": "source-entries.json + cards/cards-*.json",
            "sourceEntryCount": len(source_entries),
            "wordCount": len(resolved),
            "uniqueEnglishLemmas": len({word["en"].casefold() for word in resolved}),
            "duplicateEntriesMerged": len(merged_ids),
            "skippedEntries": len(skipped_ids),
            "topicCount": len(topics),
            "exampleCoverage": len({word["id"] for word in resolved if word["exampleEn"] and word["exampleDe"]}),
            "mnemonicCount": sum(1 for word in resolved if word["mnemonic"]),
            "falseFriendCount": sum(1 for word in resolved if word["falseFriend"]),
            "confusableWordCount": sum(1 for word in resolved if word["confusables"]),
            "note": "Die englischen Karten wurden entlang der 15 Themen der Spanisch-Vorlage neu erstellt. Genus- und echte Synonympaare teilen sich eine Karte; die spanische Ausgangs-ID bleibt erhalten.",
            "generatedAt": "2026-12-27",
        },
        "topics": topics,
        "words": resolved,
    }
    if len(deck["words"]) < 300:
        fail(f"Nur {len(deck['words'])} Wörter – erwartet mindestens 300.")

    OUT_JSON.write_text(json.dumps(deck, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    js_payload = json.dumps(deck, ensure_ascii=False).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
    js_header = (
        "/* AUTO-GENERIERT von scripts/build_vocab.py – nicht direkt bearbeiten.\n"
        "   Kanonische Quelle: data/vocab.json; Inhalt: data/source/. */\n"
    )
    OUT_JS.write_text(f"{js_header}export const VOCAB = {js_payload};\nexport default VOCAB;\n", encoding="utf-8", newline="\n")

    print(f"Wörter: {len(resolved)} (aus {len(source_entries)} Quelleneinträgen; {len(merged_ids)} zusammengeführt, {len(skipped_ids)} übersprungen)")
    print(f"Themen: {len(topics)} · einzigartige englische Lemmata: {deck['meta']['uniqueEnglishLemmas']}")
    print(f"Beispielsätze: {deck['meta']['exampleCoverage']}/{len(resolved)}")
    print(
        "Anreicherung: "
        f"{deck['meta']['mnemonicCount']} Merkhilfen, "
        f"{deck['meta']['falseFriendCount']} falsche Freunde, "
        f"{deck['meta']['confusableWordCount']} Wörter mit Verwechslungsgefahr"
    )
    if warnings:
        print(f"Hinweise ({len(warnings)}):")
        for warning in warnings:
            print("  -", warning)
    print(f"Geschrieben: {OUT_WORDS.relative_to(ROOT)} ({OUT_WORDS.stat().st_size:,} Bytes)")
    print(f"Geschrieben: {OUT_JSON.relative_to(ROOT)} ({OUT_JSON.stat().st_size:,} Bytes)")
    print(f"Geschrieben: {OUT_JS.relative_to(ROOT)} ({OUT_JS.stat().st_size:,} Bytes)")


if __name__ == "__main__":
    main()
