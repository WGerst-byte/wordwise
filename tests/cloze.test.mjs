import test from 'node:test';
import assert from 'node:assert/strict';

import { buildCloze } from '../js/core/cloze.js';

test('buildCloze setzt die exakte Grundform in eine Lücke', () => {
  const cloze = buildCloze({
    en: 'house',
    exampleEn: 'Our house has a small garden.',
  });
  assert.deepEqual(cloze, {
    before: 'Our ',
    after: ' has a small garden.',
    answer: 'house',
  });
});

test('buildCloze beachtet Satzanfang, Wortgrenzen und Sonderzeichen', () => {
  assert.deepEqual(buildCloze({ en: 'house', exampleEn: 'House prices are rising.' }), {
    before: '',
    after: ' prices are rising.',
    answer: 'house',
  });
  assert.equal(buildCloze({ en: 'house', exampleEn: 'The household is large.' }), null, 'kein Treffer innerhalb eines längeren Wortes');
  assert.deepEqual(buildCloze({ en: 'look after', exampleEn: 'Please look after the cat.' }), {
    before: 'Please ',
    after: ' the cat.',
    answer: 'look after',
  });
  assert.deepEqual(buildCloze({ en: 'café', exampleEn: 'We met at the café.' }), {
    before: 'We met at the ',
    after: '.',
    answer: 'café',
  });
});

test('buildCloze fällt bei fehlender oder flektierter Form sicher zurück', () => {
  assert.equal(buildCloze({ en: 'year', exampleEn: 'We moved here three years ago.' }), null);
  assert.equal(buildCloze({ en: '', exampleEn: 'A sentence without target.' }), null);
  assert.equal(buildCloze({ en: 'house', exampleEn: '' }), null);
  assert.equal(buildCloze(null), null);
});
