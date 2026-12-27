import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_TOPIC,
  customWordId,
  hashText,
  importKey,
  mergeImportedWords,
  parseImport,
} from '../js/core/importer.js';

test('Markdown: Titel, Themen, Semikolon-Paare und verschiedene Trennzeichen', () => {
  const markdown = [
    '# Mein eigener Wortschatz',
    '',
    '> Kurze Einführung, die ignoriert wird.',
    '',
    '## 1. Essen & Trinken',
    '- house – Haus; dog – Hund',
    '- table - Tisch',
    '',
    '## Reisen',
    '- trip | Reise',
    '- ticket — Fahrkarte',
    '',
    'Diese Zeile ist kein gültiges Paar.',
  ].join('\n');
  const result = parseImport(markdown);
  assert.equal(result.format, 'markdown');
  assert.equal(result.entries.length, 5);
  assert.deepEqual(
    result.entries.map((entry) => [entry.en, entry.de, entry.topic]),
    [
      ['house', 'Haus', 'Essen & Trinken'],
      ['dog', 'Hund', 'Essen & Trinken'],
      ['table', 'Tisch', 'Essen & Trinken'],
      ['trip', 'Reise', 'Reisen'],
      ['ticket', 'Fahrkarte', 'Reisen'],
    ],
  );
  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0].line, 13);
  assert.match(result.errors[0].message, /Paar nicht erkannt/);
});

test('Markdown: Originalformat mit H1 und H2 sowie Standardthema', () => {
  const markdown = '# Englischer Grundwortschatz\n\n## 1. Zahlen\n- zero – null; one – eins\n\n## 2. Farben\n- red – rot\n';
  const result = parseImport(markdown);
  assert.equal(result.errors.length, 0);
  assert.equal(result.entries.length, 3);
  assert.equal(result.entries[0].en, 'zero');
  assert.equal(result.entries[0].topic, 'Zahlen');
  assert.equal(result.entries[2].topic, 'Farben');

  const noTopic = parseImport('- house – Haus\n- table – Tisch', { defaultTopic: 'Meine Liste' });
  assert.ok(noTopic.entries.every((entry) => entry.topic === 'Meine Liste'));
  const fallback = parseImport('- house – Haus');
  assert.equal(fallback.entries[0].topic, DEFAULT_TOPIC);
});

test('Markdown: Fehlerzeilen werden gemeldet, gültige Zeilen bleiben erhalten', () => {
  const markdown = '- house – Haus\n- nur ein Wort\n- dog – Hund; – fehlt\n- – fehlt auch\n';
  const result = parseImport(markdown);
  assert.equal(result.format, 'markdown');
  assert.equal(result.entries.length, 2);
  assert.ok(result.errors.length >= 2);
  assert.ok(result.errors.every((error) => typeof error.line === 'number'));
  const empty = parseImport('   ');
  assert.equal(empty.format, 'unknown');
  assert.equal(empty.entries.length, 0);
  assert.ok(empty.errors.length > 0);
  const noPairs = parseImport('# Nur eine Überschrift\nKein Eintrag.');
  assert.equal(noPairs.entries.length, 0);
  assert.ok(noPairs.errors.length > 0);
});

test('CSV mit Semikolon, Kopfzeile, Anführungszeichen und Beispielsätzen', () => {
  const csv = '\uFEFFen;de;topic;exampleEn;exampleDe\r\nhouse;Haus;Wohnen;"Our house is big; and bright.";"Unser Haus ist groß; und hell."\r\ndog;Hund;Tiere;The dog runs.;Der Hund läuft.\r\n';
  const result = parseImport(csv);
  assert.equal(result.format, 'csv');
  assert.equal(result.errors.length, 0);
  assert.equal(result.entries.length, 2);
  assert.deepEqual(result.entries[0], {
    en: 'house',
    de: 'Haus',
    topic: 'Wohnen',
    exampleEn: 'Our house is big; and bright.',
    exampleDe: 'Unser Haus ist groß; und hell.',
    line: 2,
  });
  assert.equal(result.entries[1].exampleDe, 'Der Hund läuft.');
});

test('CSV mit Komma, deutschen Kopfzeilen und Synonymen', () => {
  const csv =
    'englisch,deutsch,thema,beispiel_en,beispiel_de\n' +
    '"house, big","Haus, groß",Wohnen,"Our house, big.","Unser Haus, groß."\n' +
    'dog,Hund,Tiere,,';
  const result = parseImport(csv);
  assert.equal(result.format, 'csv');
  assert.equal(result.errors.length, 0);
  assert.equal(result.entries.length, 2);
  assert.equal(result.entries[0].en, 'house, big');
  assert.equal(result.entries[0].de, 'Haus, groß');
  assert.equal(result.entries[0].exampleEn, 'Our house, big.');
  assert.equal(result.entries[1].exampleEn, '');
  assert.equal(result.entries[1].exampleDe, '');
});

test('CSV ohne Kopfzeile nutzt die feste Spaltenreihenfolge', () => {
  const csv = 'house;Haus;Wohnen;Our house.;Unser Haus.\ndog;Hund\n';
  const result = parseImport(csv);
  assert.equal(result.format, 'csv');
  assert.equal(result.errors.length, 0);
  assert.equal(result.entries.length, 2);
  assert.equal(result.entries[0].topic, 'Wohnen');
  assert.equal(result.entries[0].exampleEn, 'Our house.');
  assert.equal(result.entries[1].topic, DEFAULT_TOPIC);
  assert.equal(result.entries[1].exampleDe, '');
});

test('CSV: fehlende Spalten, leere Felder und offene Anführungszeichen', () => {
  const headerMissing = parseImport('en;thema\nhouse;Wohnen\n');
  assert.equal(headerMissing.format, 'csv');
  assert.equal(headerMissing.entries.length, 0);
  assert.match(headerMissing.errors[0].message, /Kopfzeile/);

  const rowErrors = parseImport('en;de;topic\nhouse;Haus;Wohnen\ndog;;Tiere\n;Hund;Tiere\n');
  assert.equal(rowErrors.entries.length, 1);
  assert.equal(rowErrors.errors.length, 2);
  assert.ok(rowErrors.errors.every((error) => error.line >= 3));

  const unclosed = parseImport('en;de\n"house;Haus');
  assert.equal(unclosed.entries.length, 0);
  assert.match(unclosed.errors[0].message, /Anführungszeichen/);
});

test('Dateiendung steuert die Formaterkennung', () => {
  assert.equal(parseImport('house;Haus', { filename: 'liste.csv' }).format, 'csv');
  assert.equal(parseImport('- house – Haus', { filename: 'liste.md' }).format, 'markdown');
  assert.equal(parseImport('house;Haus').format, 'csv');
  assert.equal(parseImport('house – Haus').format, 'markdown');
  assert.equal(parseImport('house\tHaus').format, 'csv');
});

test('zu lange Felder werden verständlich abgelehnt', () => {
  const result = parseImport(`en;de\n${'a'.repeat(161)};Haus\nhouse;${'b'.repeat(201)}\n`);
  assert.equal(result.entries.length, 0);
  assert.equal(result.errors.length, 2);
  assert.match(result.errors[0].message, /zu lang/);
});

test('Import-Schlüssel, Hashes und stabile eigene IDs', () => {
  assert.equal(importKey('House', 'HAUS'), importKey(' house ', 'Haus '));
  assert.notEqual(importKey("it's", 'es ist'), importKey('its', 'es ist'));
  assert.equal(hashText('house|Haus'), hashText('house|Haus'));
  assert.notEqual(hashText('house|Haus'), hashText('dog|Hund'));
  const existing = new Set([customWordId('cat', 'Katze')]);
  const collisionFree = customWordId('cat', 'Katze', existing);
  assert.notEqual(collisionFree, [...existing][0]);
  assert.match(collisionFree, /^c-[a-z0-9]+-2$/);
  const id = customWordId('cat', 'Katze');
  assert.match(id, /^c-[a-z0-9]+$/);
  assert.equal(customWordId('cat', 'Katze'), id, 'IDs sind deterministisch');
});

const baseWords = [
  { id: 'w0001', en: 'house', de: 'Haus', topic: 'Wohnen', exampleEn: 'Original', exampleDe: 'Original' },
];
const customWords = [
  {
    id: 'c-alt',
    en: 'dog',
    de: 'Hund',
    topic: 'Tiere',
    topics: ['Tiere'],
    exampleEn: 'Alter Satz.',
    exampleDe: 'Alter Satz.',
    mnemonic: null,
    falseFriend: false,
    confusables: [],
    wordClass: null,
    level: null,
    source: 'custom',
  },
];
const incoming = [
  { en: 'house', de: 'Haus', topic: 'Wohnen', exampleEn: 'Neu', exampleDe: 'Neu', line: 1 },
  { en: 'cat', de: 'Katze', topic: 'Tiere', exampleEn: 'The cat is sleeping.', exampleDe: 'Die Katze schläft.', line: 2 },
  { en: 'cat', de: 'Katze', topic: 'Tiere', exampleEn: 'Zweite Fassung.', exampleDe: 'Zweite Fassung.', line: 3 },
  { en: 'dog', de: 'Hund', topic: 'Haustiere', exampleEn: '', exampleDe: '', line: 4 },
];

test('mergeImportedWords: Standard überspringt Duplikate und legt neue Wörter an', () => {
  const beforeBase = JSON.stringify(baseWords);
  const beforeCustom = JSON.stringify(customWords);
  const result = mergeImportedWords(incoming, baseWords, customWords, { mode: 'skip' });
  assert.equal(result.added, 1);
  assert.equal(result.updated, 0);
  assert.equal(result.skipped, 3, 'eingebautes Duplikat, doppelter Import, vorhandenes eigenes Wort');
  assert.equal(result.builtInSkipped, 1);
  assert.equal(result.customWords.length, 2);
  assert.equal(JSON.stringify(baseWords), beforeBase);
  assert.equal(JSON.stringify(customWords), beforeCustom);

  const added = result.customWords.find((word) => word.en === 'cat');
  assert.equal(added.de, 'Katze');
  assert.equal(added.topic, 'Tiere');
  assert.equal(added.exampleEn, 'The cat is sleeping.');
  assert.equal(added.source, 'custom');
  assert.match(added.id, /^c-/);
  assert.deepEqual(added.topics, ['Tiere']);
  const existing = result.customWords.find((word) => word.id === 'c-alt');
  assert.equal(existing.topic, 'Tiere');
  assert.equal(existing.exampleEn, 'Alter Satz.');
});

test('mergeImportedWords: Aktualisieren ändert nur eigene Wörter', () => {
  const result = mergeImportedWords(incoming, baseWords, customWords, { mode: 'update' });
  assert.equal(result.added, 1);
  assert.equal(result.updated, 2, 'cat (zweite Fassung) und dog');
  assert.equal(result.skipped, 1);
  assert.equal(result.builtInSkipped, 1);
  assert.equal(result.customWords.length, 2);

  const cat = result.customWords.find((word) => word.en === 'cat');
  assert.equal(cat.exampleEn, 'Zweite Fassung.');
  const dog = result.customWords.find((word) => word.id === 'c-alt');
  assert.equal(dog.topic, 'Haustiere');
  assert.equal(dog.exampleDe, 'Alter Satz.', 'vorhandener Beispielsatz bleibt erhalten, wenn keiner mitkommt');
  assert.equal(baseWords[0].exampleEn, 'Original', 'eingebautes Wort bleibt unverändert');
  assert.equal(baseWords[0].topic, 'Wohnen');
});

test('mergeImportedWords kommt mit leeren Listen zurecht', () => {
  const result = mergeImportedWords([], baseWords, []);
  assert.deepEqual(result, {
    customWords: [],
    added: 0,
    updated: 0,
    skipped: 0,
    builtInSkipped: 0,
  });
});
