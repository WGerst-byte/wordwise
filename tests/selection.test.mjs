import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildOptions,
  buildSession,
  chooseExercise,
  requeueAfterMiss,
  selectDirection,
  sessionCardLimit,
} from '../js/core/selection.js';
import { reviewWord } from '../js/core/srs.js';
import { getAcceptedAnswers } from '../js/core/matching.js';

const TODAY = '2026-12-21';
const TOPICS = ['Tierwelt', 'Küche', 'Reisen', 'Alltag', 'Natur', 'Kultur'];
const words = Array.from({ length: 42 }, (_, index) => ({
  id: `w${String(index + 1).padStart(2, '0')}`,
  en: `en${index + 1}`,
  de: `de${index + 1}`,
  topic: TOPICS[index % TOPICS.length],
}));

function makeReview(wordId, overrides = {}) {
  return {
    wordId,
    direction: 'en-de',
    ease: 2.5,
    interval: 1,
    due: TODAY,
    reps: 1,
    lapses: 0,
    lastRating: 'good',
    mastery: 0.5,
    firstSeenAt: '2026-12-01',
    lastReviewedAt: '2026-12-01',
    directions: {
      'en-de': { seen: 1, correct: 1 },
      'de-en': { seen: 0, correct: 0 },
    },
    ...overrides,
  };
}

function settings(overrides = {}) {
  return {
    dailyGoal: 20,
    sessionMinutes: 10,
    newWordsPerDay: 10,
    showHints: true,
    audioEnabled: true,
    variantTolerance: true,
    typoTolerance: true,
    direction: 'mixed',
    answerMode: 'mixed',
    theme: 'system',
    ...overrides,
  };
}

test('Kartengrenze folgt der Einheitendauer', () => {
  assert.equal(sessionCardLimit({ sessionMinutes: 5 }), 6);
  assert.equal(sessionCardLimit({ sessionMinutes: 10 }), 12);
  assert.equal(sessionCardLimit({ sessionMinutes: 15 }), 18);
  assert.equal(sessionCardLimit({ sessionMinutes: 30 }), 30);
  assert.equal(sessionCardLimit({}), 12);
});

test('Richtung: neu zuerst erkennen, dann abwechselnd und nach Schwäche', () => {
  assert.equal(selectDirection(null, 'mixed'), 'en-de');
  assert.equal(selectDirection(null, 'de-en'), 'de-en');

  const first = reviewWord(null, 'good', { wordId: 'w01', today: TODAY, direction: 'en-de' });
  assert.equal(selectDirection(first, 'mixed'), 'de-en');
  assert.equal(selectDirection(first, 'en-de'), 'en-de');
  assert.equal(selectDirection(first, 'de-en'), 'de-en');

  const bothSeen = makeReview('w01', {
    direction: 'de-en',
    directions: {
      'en-de': { seen: 1, correct: 1 },
      'de-en': { seen: 1, correct: 1 },
    },
  });
  assert.equal(selectDirection(bothSeen, 'mixed'), 'en-de', 'bei Gleichstand wird gewechselt');
  const weakerProduction = makeReview('w01', {
    direction: 'en-de',
    directions: {
      'en-de': { seen: 2, correct: 2 },
      'de-en': { seen: 2, correct: 0 },
    },
  });
  assert.equal(selectDirection(weakerProduction, 'mixed'), 'de-en');
  const weakerRecognition = makeReview('w01', {
    direction: 'de-en',
    directions: {
      'en-de': { seen: 2, correct: 0 },
      'de-en': { seen: 2, correct: 2 },
    },
  });
  assert.equal(selectDirection(weakerRecognition, 'mixed'), 'en-de');
});

test('Übungsform: neue Wörter immer als Auswahl, danach adaptiv', () => {
  assert.equal(chooseExercise({ review: null, direction: 'en-de', settings: settings() }), 'choice');
  assert.equal(
    chooseExercise({ review: null, direction: 'de-en', settings: settings({ answerMode: 'typing' }) }),
    'typing',
  );
  assert.equal(
    chooseExercise({ review: null, direction: 'en-de', settings: settings({ answerMode: 'choice' }) }),
    'choice',
  );

  const firstReview = reviewWord(null, 'good', { wordId: 'w01', today: TODAY, direction: 'en-de' });
  assert.equal(
    chooseExercise({ review: firstReview, direction: 'de-en', settings: settings(), random: () => 0 }),
    'choice',
    'erste Begegnung in einer Richtung bleibt Auswahl',
  );
  assert.equal(
    chooseExercise({ review: firstReview, direction: 'en-de', settings: settings(), random: () => 0 }),
    'typing',
  );
  assert.equal(
    chooseExercise({ review: firstReview, direction: 'en-de', settings: settings(), random: () => 0.999 }),
    'choice',
  );

  const strong = makeReview('w01', {
    mastery: 0.9,
    directions: {
      'en-de': { seen: 4, correct: 4 },
      'de-en': { seen: 4, correct: 4 },
    },
  });
  assert.equal(
    chooseExercise({ review: strong, direction: 'de-en', settings: settings(), random: () => 0.2 }),
    'typing',
  );
  assert.equal(
    chooseExercise({ review: strong, direction: 'de-en', settings: settings(), random: () => 0.95 }),
    'choice',
  );
});

test('Standardplan: begrenzt neue Wörter auf das Tageskontingent und mischt Themen', () => {
  const before = JSON.stringify(words);
  const plan = buildSession({ words, reviews: {}, settings: settings(), today: TODAY });
  assert.equal(plan.items.length, 10, '10 neue Wörter erlaubt; 12 Karten wären möglich');
  assert.equal(plan.meta.newSelected, 10);
  assert.equal(plan.meta.dueSelected, 0);
  assert.equal(plan.meta.newAllowance, 10);
  assert.equal(new Set(plan.items.map((item) => item.wordId)).size, plan.items.length);
  assert.ok(plan.items.every((item) => item.isNew && item.reason === 'new' && item.direction === 'en-de'));
  assert.equal(JSON.stringify(words), before, 'Wortliste bleibt unverändert');

  for (let i = 1; i < plan.items.length; i += 1) {
    assert.notEqual(plan.items[i].topic, plan.items[i - 1].topic, 'Themen sollen sich abwechseln');
  }
});

test('Tageskontingent berücksichtigt heute eingeführte Wörter', () => {
  const reviews = {};
  for (let i = 1; i <= 7; i += 1) {
    reviews[`w${String(i).padStart(2, '0')}`] = makeReview(`w${String(i).padStart(2, '0')}`, {
      firstSeenAt: TODAY,
      due: '2026-12-25',
    });
  }
  const plan = buildSession({ words, reviews, settings: settings(), today: TODAY });
  assert.equal(plan.meta.introducedToday, 7);
  assert.equal(plan.meta.newAllowance, 3);
  assert.equal(plan.items.length, 3);
  assert.equal(plan.meta.newSelected, 3);
  assert.ok(plan.items.every((item) => item.isNew && !reviews[item.wordId]));

  const noNew = buildSession({
    words,
    reviews,
    settings: settings({ newWordsPerDay: 7 }),
    today: TODAY,
  });
  assert.equal(noNew.items.length, 0);
  assert.equal(noNew.meta.newAllowance, 0);
});

test('Fällige Karten haben Vorrang und werden auf das Einheitenlimit begrenzt', () => {
  const reviews = {};
  for (let i = 1; i <= 40; i += 1) {
    const id = `w${String(i).padStart(2, '0')}`;
    reviews[id] = makeReview(id, {
      due: `2026-12-${String(Math.max(1, i - 20)).padStart(2, '0')}`,
      mastery: i <= 5 ? 0.2 : 0.7,
    });
  }
  const plan = buildSession({
    words,
    reviews,
    settings: settings({ newWordsPerDay: 10 }),
    today: TODAY,
  });
  assert.equal(plan.items.length, 12);
  assert.equal(plan.meta.dueSelected, 12);
  assert.equal(plan.meta.newSelected, 0, 'volle Einheit ist mit Wiederholungen gefüllt');
  assert.ok(plan.items.every((item) => item.reason === 'due' && !item.isNew));
  const ids = plan.items.map((item) => item.wordId);
  assert.ok(ids.every((id) => reviews[id]));
  assert.equal(new Set(ids).size, ids.length);
  for (let i = 1; i < plan.items.length; i += 1) {
    assert.notEqual(plan.items[i].topic, plan.items[i - 1].topic);
  }
});

test('Mischung aus fälligen und neuen Karten sowie feste Richtung', () => {
  const reviews = {};
  for (const id of ['w01', 'w02', 'w03']) {
    reviews[id] = makeReview(id);
  }
  const plan = buildSession({
    words,
    reviews,
    settings: settings({ direction: 'de-en', answerMode: 'choice' }),
    today: TODAY,
  });
  assert.equal(plan.items.length, 12);
  assert.equal(plan.meta.dueSelected, 3);
  assert.equal(plan.meta.newSelected, 9);
  assert.equal(plan.items.filter((item) => item.reason === 'due').length, 3);
  assert.equal(plan.items.filter((item) => item.reason === 'new').length, 9);
  assert.ok(plan.items.every((item) => item.direction === 'de-en'));
  assert.equal(new Set(plan.items.map((item) => item.wordId)).size, 12);
  assert.ok(plan.items.some((item) => item.reason === 'new'));
  assert.ok(plan.items.some((item) => item.reason === 'due'));
});

test('keine neuen Wörter und keine Fälligkeiten ergibt eine leere Einheit', () => {
  const plan = buildSession({
    words,
    reviews: {},
    settings: settings({ newWordsPerDay: 0 }),
    today: TODAY,
  });
  assert.equal(plan.items.length, 0);
  assert.equal(plan.meta.dueAvailable, 0);
  assert.equal(plan.meta.newAllowance, 0);
  assert.equal(plan.items.length, 0);
});

test('Richtung bestehender fälliger Karten folgt dem Übungsstand', () => {
  const id = 'w01';
  const reviews = {
    [id]: makeReview(id, {
      directions: {
        'en-de': { seen: 2, correct: 2 },
        'de-en': { seen: 2, correct: 0 },
      },
    }),
  };
  const plan = buildSession({
    words,
    reviews,
    settings: settings({ newWordsPerDay: 0 }),
    today: TODAY,
  });
  assert.equal(plan.items.length, 1);
  assert.equal(plan.items[0].direction, 'de-en');
  assert.equal(plan.items[0].overdueDays, 0);
});

test('requeueAfterMiss fügt die Karte unverändert später wieder ein', () => {
  const queue = [
    { wordId: 'a', retryCount: 0 },
    { wordId: 'b', retryCount: 0 },
    { wordId: 'c', retryCount: 0 },
    { wordId: 'd', retryCount: 0 },
    { wordId: 'e', retryCount: 0 },
  ];
  const snapshot = JSON.stringify(queue);
  const next = requeueAfterMiss(queue, 1, queue[1], { gap: 2 });
  assert.equal(JSON.stringify(queue), snapshot, 'Original bleibt unverändert');
  assert.deepEqual(next.map((item) => item.wordId), ['a', 'b', 'c', 'd', 'b', 'e']);
  assert.equal(next[4].retryCount, 1);
  assert.equal(next[4].isRetry, true);
  assert.equal(next[1].retryCount, 0, 'Originalkarte wird nicht mutiert');
  const atEnd = requeueAfterMiss(queue, 1, queue[1], { gap: 99 });
  assert.deepEqual(atEnd.map((item) => item.wordId), ['a', 'b', 'c', 'd', 'e', 'b']);
});

const optionWords = [
  { id: 'o1', en: 'house', de: 'Haus', topic: 'Wohnen' },
  { id: 'o2', en: 'table', de: 'Tisch', topic: 'Wohnen' },
  { id: 'o3', en: 'chair', de: 'Stuhl', topic: 'Wohnen' },
  { id: 'o4', en: 'window', de: 'Fenster', topic: 'Wohnen' },
  { id: 'o5', en: 'dog', de: 'Hund', topic: 'Tiere' },
  { id: 'o6', en: 'cat', de: 'Katze', topic: 'Tiere' },
  { id: 'o7', en: 'afternoon', de: 'Nachmittag', topic: 'Zeit' },
  { id: 'o8', en: 'late', de: 'spät', topic: 'Zeit' },
  { id: 'o9', en: 'film', de: 'Film', topic: 'Freizeit' },
  { id: 'o10', en: 'movie', de: 'Film', topic: 'Freizeit', acceptEn: ['film'] },
  { id: 'o11', en: 'eat', de: 'essen', topic: 'Verben' },
  { id: 'o12', en: 'drink', de: 'trinken', topic: 'Verben' },
  { id: 'o13', en: 'bank', de: 'Bank', topic: 'Stadt' },
  { id: 'o14', en: 'bank', de: 'Ufer', topic: 'Natur' },
  { id: 'o15', en: 'colour', de: 'Farbe', topic: 'Farben', acceptEn: ['color'] },
];

test('Multiple Choice: vier eindeutige Optionen, sinnvolle Ablenker', () => {
  const options = buildOptions({
    word: optionWords[0],
    direction: 'en-de',
    words: optionWords,
    random: () => 0.1,
  });
  assert.equal(options.length, 4);
  assert.equal(options.filter((option) => option.isCorrect).length, 1);
  assert.equal(options.find((option) => option.isCorrect).text, 'Haus');
  assert.equal(new Set(options.map((option) => option.text)).size, 4);
  const wrongTopics = options.filter((option) => !option.isCorrect && ['Tisch', 'Stuhl', 'Fenster'].includes(option.text));
  assert.equal(wrongTopics.length, 2, 'zwei Ablenker aus demselben Thema');
  assert.ok(options.every((option) => typeof option.text === 'string' && option.text.length > 0));
});

test('Multiple Choice schließt gültige Alternativübersetzungen als Ablenker aus', () => {
  const bank = buildOptions({ word: optionWords[12], direction: 'en-de', words: optionWords, random: () => 0.2 });
  assert.equal(bank.find((option) => option.isCorrect).text, 'Bank');
  assert.ok(!bank.some((option) => option.text === 'Ufer'), 'Ufer ist ebenfalls richtig → kein Ablenker');
  const acceptedDe = getAcceptedAnswers(optionWords[12], 'en-de', optionWords);
  assert.deepEqual(acceptedDe, ['Bank', 'Ufer']);

  const film = buildOptions({ word: optionWords[8], direction: 'de-en', words: optionWords, random: () => 0.2 });
  assert.equal(film.find((option) => option.isCorrect).text, 'film');
  assert.ok(!film.some((option) => option.text === 'movie'), 'movie ist ebenfalls richtig → kein Ablenker');
  assert.equal(film.length, 4);
  assert.equal(new Set(film.map((option) => option.text)).size, 4);

  const colour = buildOptions({ word: optionWords[14], direction: 'de-en', words: optionWords, random: () => 0.2 });
  assert.equal(colour.find((option) => option.isCorrect).text, 'colour');
  assert.ok(!colour.some((option) => option.text === 'color'), 'color ist als Variante ebenfalls richtig → kein Ablenker');
});

test('Multiple Choice verkraftet sehr kleine Decks und liefert nur gültige Optionen', () => {
  const tiny = [optionWords[0]];
  const options = buildOptions({ word: tiny[0], direction: 'en-de', words: tiny, random: () => 0.5 });
  assert.equal(options.length, 1);
  assert.equal(options[0].text, 'Haus');
  assert.equal(options[0].isCorrect, true);

  const two = [optionWords[0], optionWords[1]];
  const twoOptions = buildOptions({ word: two[0], direction: 'en-de', words: two });
  assert.equal(twoOptions.length, 2);
  assert.equal(twoOptions.filter((option) => option.isCorrect).length, 1);
});

test('buildOptions mutiert weder Wörter noch Einstellungen', () => {
  const before = JSON.stringify(optionWords);
  const cfg = settings({ answerMode: 'mixed', direction: 'mixed' });
  const cfgBefore = JSON.stringify(cfg);
  buildOptions({ word: optionWords[2], direction: 'de-en', words: optionWords });
  buildSession({ words: optionWords, reviews: {}, settings: cfg, today: TODAY });
  assert.equal(JSON.stringify(optionWords), before);
  assert.equal(JSON.stringify(cfg), cfgBefore);
});

test('neue Wörter werden beim Einstieg über die Themen gestreut', () => {
  const blocked = [
    ...Array.from({ length: 12 }, (_, index) => ({
      id: `z${index + 1}`,
      en: `number${index + 1}`,
      de: `Zahl ${index + 1}`,
      topic: 'Zahlen',
    })),
    ...Array.from({ length: 12 }, (_, index) => ({
      id: `e${index + 1}`,
      en: `food${index + 1}`,
      de: `Essen ${index + 1}`,
      topic: 'Essen',
    })),
    ...Array.from({ length: 12 }, (_, index) => ({
      id: `r${index + 1}`,
      en: `trip${index + 1}`,
      de: `Reise ${index + 1}`,
      topic: 'Reisen',
    })),
  ];
  const plan = buildSession({
    words: blocked,
    reviews: {},
    settings: settings({ sessionMinutes: 10, newWordsPerDay: 12 }),
    today: TODAY,
  });
  assert.equal(plan.items.length, 12);
  assert.deepEqual(
    [...new Set(plan.items.map((item) => item.topic))].sort(),
    ['Essen', 'Reisen', 'Zahlen'],
    'die erste Lektion enthält alle verfügbaren Themen',
  );
  assert.equal(plan.items.filter((item) => item.topic === 'Zahlen').length, 4);
  assert.equal(plan.items.filter((item) => item.topic === 'Essen').length, 4);
  assert.equal(plan.items.filter((item) => item.topic === 'Reisen').length, 4);
  for (let i = 1; i < plan.items.length; i += 1) {
    assert.notEqual(plan.items[i].topic, plan.items[i - 1].topic);
  }
  assert.ok(
    plan.items.slice(0, 3).some((item) => item.wordId.startsWith('e')),
    'nicht nur Wörter des ersten Themas',
  );
});
