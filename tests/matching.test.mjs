import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildHint,
  checkAnswer,
  createLexicon,
  damerauLevenshtein,
  expandAliases,
  getAcceptedAnswers,
  looseForms,
  normalizeText,
} from '../js/core/matching.js';

const words = [
  { id: 'w1', en: 'house', de: 'Haus', topic: 'Wohnen' },
  { id: 'w2', en: 'form', de: 'Form', topic: 'Alltag', confusables: ['from'] },
  { id: 'w3', en: 'from', de: 'aus', topic: 'Alltag' },
  { id: 'w4', en: 'quiet', de: 'leise', topic: 'Adjektive', confusables: ['quite'] },
  { id: 'w5', en: 'quite', de: 'ziemlich', topic: 'Adverbien' },
  { id: 'w6', en: 'go', de: 'gehen', topic: 'Verben' },
  { id: 'w7', en: 'apple', de: 'Apfel', topic: 'Essen' },
  { id: 'w8', en: 'colour', de: 'Farbe', topic: 'Farben' },
  { id: 'w9', en: 'centre', de: 'Zentrum', topic: 'Stadt' },
  { id: 'w10', en: 'organise', de: 'organisieren', topic: 'Verben' },
  { id: 'w11', en: 'travelling', de: 'das Reisen', topic: 'Freizeit' },
  { id: 'w12', en: 'five', de: 'fünf', topic: 'Zahlen' },
  { id: 'w13', en: "don't", de: 'tue nicht', topic: 'Verben' },
  { id: 'w14', en: "it's", de: 'es ist', topic: 'Alltag' },
  { id: 'w15', en: 'its', de: 'sein', topic: 'Alltag' },
  { id: 'w16', en: 'make an effort', de: 'sich anstrengen', topic: 'Verben' },
  { id: 'w17', en: 'bank', de: 'Bank', topic: 'Stadt' },
  { id: 'w18', en: 'bank', de: 'Ufer', topic: 'Natur' },
  { id: 'w19', en: 'film', de: 'Film', topic: 'Freizeit', acceptEn: ['movie'] },
  { id: 'w20', en: 'teacher', de: 'Lehrer/in', topic: 'Personen' },
  { id: 'w21', en: 'colleague', de: 'Kollege/Gefährte', topic: 'Personen' },
  { id: 'w22', en: 'book', de: 'Buch', topic: 'Alltag' },
  { id: 'w23', en: 'to the', de: 'zum', topic: 'Funktionswörter' },
  { id: 'w24', en: 'the day after tomorrow', de: 'übermorgen', topic: 'Zeit' },
  { id: 'w25', en: 'fish', de: 'Fisch (Speise)', topic: 'Essen' },
  { id: 'w26', en: 'get on', de: 'einsteigen', topic: 'Verkehr', acceptEn: ['board'] },
  { id: 'w27', en: 'blackboard', de: 'Tafel', topic: 'Schule', acceptEn: ['board'] },
];
const lexicon = createLexicon(words);

test('Normalisierung, Aliasse und Vergleichsformen', () => {
  assert.equal(normalizeText('  The House!  '), 'the house');
  assert.equal(normalizeText("Don’t  stop."), "don't stop");
  assert.equal(normalizeText('A  WELL-KNOWN   fact'), 'a well known fact');
  assert.deepEqual(expandAliases('Kollege/Gefährte'), ['Kollege', 'Gefährte']);
  assert.deepEqual(expandAliases('Lehrer/in'), ['Lehrer', 'Lehrerin']);
  assert.deepEqual(expandAliases('bike/bicycle'), ['bike', 'bicycle']);
  assert.deepEqual(expandAliases('sein/ihr/Ihr'), ['sein', 'ihr', 'Ihr']);
  assert.ok(looseForms('fünf').includes('fuenf'));
  assert.ok(looseForms('Straße').includes('strasse'));
  assert.ok(looseForms('colour').includes('color'));
  assert.ok(looseForms('center').includes('centre'));
  assert.ok(looseForms('travelling').includes('traveling'));
  assert.ok(looseForms('organize').includes('organise'));
  assert.ok(looseForms('cosy').includes('cozy'));
  assert.ok(!looseForms('four').includes('for'), 'four darf nicht zu for werden');
});

test('Damerau-Levenshtein erkennt Vertauschungen als einen Fehler', () => {
  assert.equal(damerauLevenshtein('house', 'house'), 0);
  assert.equal(damerauLevenshtein('form', 'from'), 1);
  assert.equal(damerauLevenshtein('house', 'hosue'), 1);
  assert.equal(damerauLevenshtein('house', 'hous'), 1);
  assert.equal(damerauLevenshtein('house', 'housee'), 1);
  assert.equal(damerauLevenshtein('kitten', 'sitting'), 3);
});

test('Groß/Klein, Satzzeichen, Artikel und Infinitiv-to werden tolerant behandelt', () => {
  assert.equal(checkAnswer('  HAUS! ', words[0], 'en-de', words, { lexicon }).status, 'correct');
  assert.equal(checkAnswer('das Haus', words[0], 'en-de', words, { lexicon }).status, 'correct');
  assert.equal(checkAnswer('The house', words[0], 'de-en', words, { lexicon }).status, 'correct');
  assert.equal(checkAnswer('a house', words[0], 'de-en', words, { lexicon }).status, 'correct');
  assert.equal(checkAnswer('HOUSE', words[0], 'de-en', words, { lexicon }).reason, 'exact');
  assert.equal(checkAnswer('to go', words[5], 'de-en', words, { lexicon }).status, 'correct');
  assert.equal(checkAnswer('an apple', words[6], 'de-en', words, { lexicon }).status, 'correct');
});

test('Feste Wendungen mit Artikel oder to werden nicht unzulässig verkürzt', () => {
  assert.equal(checkAnswer('to the', words[22], 'de-en', words, { lexicon }).status, 'correct');
  assert.equal(checkAnswer('the', words[22], 'de-en', words, { lexicon }).status, 'incorrect');
  assert.equal(checkAnswer('the day after tomorrow', words[23], 'de-en', words, { lexicon }).status, 'correct');
  assert.equal(checkAnswer('day after tomorrow', words[23], 'de-en', words, { lexicon }).status, 'incorrect');
});

test('Klammerzusätze in deutschen Antworten sind optional', () => {
  const accepted = getAcceptedAnswers(words[24], 'en-de', words, lexicon);
  assert.deepEqual(accepted, ['Fisch (Speise)', 'Fisch']);
  const short = checkAnswer('Fisch', words[24], 'en-de', words, { lexicon });
  assert.equal(short.status, 'correct');
  assert.equal(short.matched, 'Fisch');
  assert.equal(short.expected, 'Fisch (Speise)');
  assert.equal(checkAnswer('Fisch (Speise)', words[24], 'en-de', words, { lexicon }).status, 'correct');
  assert.equal(checkAnswer('Speise', words[24], 'en-de', words, { lexicon }).status, 'incorrect');
  const hint = buildHint('Fisch (Speise)');
  assert.equal(hint.wordCount, 1);
  assert.equal(hint.letterCount, 5);
});

test('acceptEn gilt nur für DE→EN und verknüpft keine deutschen Bedeutungen', () => {
  assert.deepEqual(getAcceptedAnswers(words[25], 'en-de', words, lexicon), ['einsteigen']);
  assert.equal(checkAnswer('Tafel', words[25], 'en-de', words, { lexicon }).status, 'incorrect');
  assert.equal(checkAnswer('board', words[25], 'de-en', words, { lexicon }).status, 'correct');
  assert.equal(checkAnswer('board', words[26], 'de-en', words, { lexicon }).status, 'correct');
  assert.equal(checkAnswer('get on', words[25], 'de-en', words, { lexicon }).status, 'correct');
});

test('Kurz- und Langformen gelten als gleichwertig', () => {
  const short = checkAnswer('do not', words[12], 'de-en', words, { lexicon });
  assert.equal(short.status, 'correct');
  assert.equal(short.reason, 'contraction');
  assert.equal(short.matched, "don't");
  assert.equal(checkAnswer("don't", words[12], 'de-en', words, { lexicon }).status, 'correct');
  assert.equal(checkAnswer('dont', words[12], 'de-en', words, { lexicon }).status, 'almost');
  assert.equal(checkAnswer('dont', words[12], 'de-en', words, { lexicon }).reason, 'variant');
});

test('Apostroph: fehlender Apostroph wird verziehen, ein falscher nicht', () => {
  const missing = checkAnswer('its', words[13], 'de-en', words, { lexicon });
  assert.equal(missing.status, 'almost');
  assert.equal(missing.reason, 'variant');
  assert.equal(missing.matched, "it's");
  const extra = checkAnswer("it's", words[14], 'de-en', words, { lexicon });
  assert.equal(extra.status, 'incorrect');
  assert.equal(extra.reason, 'mismatch');
});

test('Britische und amerikanische Schreibweisen werden als fast richtig akzeptiert', () => {
  for (const [id, typed, expected] of [
    ['w8', 'color', 'colour'],
    ['w9', 'center', 'centre'],
    ['w10', 'organize', 'organise'],
    ['w11', 'traveling', 'travelling'],
  ]) {
    const result = checkAnswer(typed, words.find((word) => word.id === id), 'de-en', words, { lexicon });
    assert.equal(result.status, 'almost', `${typed} sollte als Variante zählen`);
    assert.equal(result.reason, 'variant');
    assert.equal(result.matched, expected);
  }
  const usWord = { id: 'u1', en: 'color', de: 'Farbe', topic: 'Farben' };
  const reversed = checkAnswer('colour', usWord, 'de-en', [usWord]);
  assert.equal(reversed.status, 'almost');
  assert.equal(reversed.reason, 'variant');
});

test('Umlaut-Umschreibungen bleiben tolerant, auf Wunsch aber streng', () => {
  assert.equal(checkAnswer('fuenf', words[11], 'en-de', words, { lexicon }).status, 'almost');
  assert.equal(checkAnswer('fuenf', words[11], 'en-de', words, { lexicon }).reason, 'variant');
  assert.equal(checkAnswer('funf', words[11], 'en-de', words, { lexicon }).status, 'almost');
  assert.equal(checkAnswer('fünf', words[11], 'en-de', words, { lexicon }).status, 'correct');
  assert.equal(
    checkAnswer('color', words[7], 'de-en', words, { lexicon, variantTolerance: false }).status,
    'incorrect',
  );
  assert.equal(
    checkAnswer('fuenf', words[11], 'en-de', words, { lexicon, variantTolerance: false }).status,
    'incorrect',
  );
});

test('Akzeptierte Alternativen aus acceptEn und Synonymgruppen', () => {
  const accepted = getAcceptedAnswers(words[18], 'de-en', words, lexicon);
  assert.deepEqual(accepted, ['film', 'movie']);
  const movie = checkAnswer('movie', words[18], 'de-en', words, { lexicon });
  assert.equal(movie.status, 'correct');
  assert.equal(movie.matched, 'movie');
  assert.equal(movie.expected, 'film');

  const bank = getAcceptedAnswers(words[16], 'en-de', words, lexicon);
  assert.deepEqual(bank, ['Bank', 'Ufer']);
  const otherMeaning = checkAnswer('Ufer', words[16], 'en-de', words, { lexicon });
  assert.equal(otherMeaning.status, 'correct');
  assert.equal(otherMeaning.matched, 'Ufer');
  assert.equal(otherMeaning.expected, 'Bank');
  assert.equal(checkAnswer('Ufer', words[17], 'en-de', words, { lexicon }).status, 'correct');
});

test('Schrägstrich-Aliasse sind einzeln gültig', () => {
  assert.equal(checkAnswer('Gefährte', words[20], 'en-de', words, { lexicon }).status, 'correct');
  assert.equal(checkAnswer('Kollege', words[20], 'en-de', words, { lexicon }).status, 'correct');
  assert.equal(checkAnswer('Lehrerin', words[19], 'en-de', words, { lexicon }).status, 'correct');
  assert.equal(checkAnswer('Lehrer', words[19], 'en-de', words, { lexicon }).status, 'correct');
  assert.equal(checkAnswer('Geschwister', words[20], 'en-de', words, { lexicon }).status, 'incorrect');
});

test('Deutsches Reflexivpronomen darf fehlen – zählt aber als fast richtig', () => {
  const missing = checkAnswer('anstrengen', words[15], 'en-de', words, { lexicon });
  assert.equal(missing.status, 'almost');
  assert.equal(missing.reason, 'reflexive');
  assert.equal(missing.matched, 'sich anstrengen');
  assert.equal(checkAnswer('sich anstrengen', words[15], 'en-de', words, { lexicon }).status, 'correct');
});

test('Tippfehler werden nur bei eindeutigen Fällen als fast richtig gewertet', () => {
  const swapped = checkAnswer('hosue', words[0], 'de-en', words, { lexicon });
  assert.equal(swapped.status, 'almost');
  assert.equal(swapped.reason, 'typo');
  assert.equal(swapped.matched, 'house');

  const longer = checkAnswer('housse', words[0], 'de-en', words, { lexicon });
  assert.equal(longer.status, 'almost');
  assert.equal(longer.reason, 'typo');

  assert.equal(checkAnswer('from', words[1], 'de-en', words, { lexicon }).status, 'incorrect', 'from ist ein anderes Wort als form');
  assert.equal(checkAnswer('quite', words[3], 'de-en', words, { lexicon }).status, 'incorrect', 'quite ist ein anderes Wort als quiet');
  assert.equal(
    checkAnswer('hosue', words[0], 'de-en', words, { lexicon, typoTolerance: false }).status,
    'incorrect',
  );
  assert.equal(checkAnswer('theeu', words[0], 'de-en', words, { lexicon }).status, 'incorrect');
});

test('leere und falsche Antworten liefern klare Ergebnisse', () => {
  const empty = checkAnswer('   ', words[0], 'en-de', words, { lexicon });
  assert.equal(empty.status, 'incorrect');
  assert.equal(empty.reason, 'empty');
  assert.equal(empty.expected, 'Haus');
  const wrong = checkAnswer('Katze', words[0], 'en-de', words, { lexicon });
  assert.equal(wrong.status, 'incorrect');
  assert.equal(wrong.reason, 'mismatch');
  assert.equal(wrong.matched, null);
  assert.deepEqual(wrong.accepted, ['Haus']);
});

test('Tipp gibt nur ersten Buchstaben, Länge und Wortzahl preis', () => {
  const hint = buildHint('house');
  assert.equal(hint.first, 'h');
  assert.equal(hint.letterCount, 5);
  assert.equal(hint.wordCount, 1);
  assert.match(hint.text, /Beginnt mit „h“/);
  assert.match(hint.text, /5 Zeichen/);
  assert.equal(buildHint('Lehrer/in').first, 'L');
  const phrase = buildHint('get up');
  assert.equal(phrase.first, 'g');
  assert.equal(phrase.wordCount, 2);
  assert.equal(phrase.letterCount, 5);
  assert.equal(buildHint('ice cream').letterCount, 8);
});
