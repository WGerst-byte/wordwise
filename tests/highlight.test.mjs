import test from 'node:test';
import assert from 'node:assert/strict';

import { highlightTerm } from '../js/ui.js';

function marked(result) {
  return [...result.matchAll(/<mark class="term-mark">(.*?)<\/mark>/g)].map((m) => m[1]);
}

test('highlightTerm markiert exakte Vorkommen und escaped den Rest', () => {
  const result = highlightTerm('Keep the receipt <script>alert(1)</script>.', 'receipt');
  assert.deepEqual(marked(result), ['receipt']);
  assert.match(result, /&lt;script&gt;/);
  assert.doesNotMatch(result, /<script>/);
  assert.match(result, /<mark class="term-mark">receipt<\/mark>/);
  assert.equal(highlightTerm('A simple test.', 'zebra'), 'A simple test.');
});

test('highlightTerm erkennt regelmäßige Plural-, Verb- und Steigerungsformen', () => {
  assert.deepEqual(marked(highlightTerm('We moved here three years ago.', 'year')), ['years']);
  assert.deepEqual(marked(highlightTerm('My father drives me to school.', 'drive')), ['drives']);
  assert.deepEqual(marked(highlightTerm('My brother collects stamps.', 'collect')), ['collects']);
  assert.deepEqual(marked(highlightTerm('The children are playing in the garden.', 'play')), ['playing']);
  assert.deepEqual(marked(highlightTerm('He carried the heavy box.', 'carry')), ['carried']);
  assert.deepEqual(marked(highlightTerm('The car stopped in front of the hotel.', 'stop')), ['stopped']);
  assert.deepEqual(marked(highlightTerm('Strawberries are sweet.', 'strawberry')), ['Strawberries']);
});

test('highlightTerm erkennt unregelmäßige Formen und Wortzusammensetzungen', () => {
  assert.deepEqual(marked(highlightTerm('She said goodbye and left the room.', 'say')), ['said']);
  assert.deepEqual(marked(highlightTerm('My grandmother taught me how to make bread.', 'teach')), ['taught']);
  assert.deepEqual(marked(highlightTerm('The keys are on the kitchen table.', 'be')), ['are']);
  assert.deepEqual(marked(highlightTerm('Our team won the match yesterday.', 'win')), ['won']);
  assert.deepEqual(marked(highlightTerm('The baby slept all night.', 'sleep')), ['slept']);
});

test('highlightTerm markiert mehrteilige Wendungen auch mit flektierten Bestandteilen', () => {
  assert.deepEqual(marked(highlightTerm('She gets dressed in five minutes.', 'get dressed')), ['gets dressed']);
  assert.deepEqual(marked(highlightTerm('I was born in a small town.', 'be born')), ['was born']);
  assert.deepEqual(marked(highlightTerm('They got married last year.', 'get married')), ['got married']);
  assert.deepEqual(marked(highlightTerm('She went out into the garden.', 'go out')), ['went out']);
  assert.deepEqual(marked(highlightTerm('She looks after her elderly mother.', 'look after')), ['looks after']);
});

test('highlightTerm fällt bei eingeschobenen Wörtern auf den ersten passenden Bestandteil zurück', () => {
  const result = highlightTerm('She put on some make-up before the party.', 'put on make-up');
  assert.deepEqual(marked(result), ['put']);
  assert.equal(highlightTerm('No matching words here.', 'go out'), 'No matching words here.');
});
