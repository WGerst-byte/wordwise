import test from 'node:test';
import assert from 'node:assert/strict';

import { createLexicon } from '../js/core/matching.js';
import { buildSession } from '../js/core/selection.js';
import { createDefaultState, normalizeSettings } from '../js/core/state.js';
import {
  advanceSession,
  createSessionFromPlan,
  ensureCurrentExercise,
  getSessionProgress,
  submitAnswer,
} from '../js/session.js';

const TODAY = '2026-12-21';
const lessonWords = [
  {
    id: 'w1',
    en: 'house',
    de: 'Haus',
    topic: 'Wohnen',
    exampleEn: 'Our house has a small garden.',
    exampleDe: 'Unser Haus hat einen kleinen Garten.',
  },
  {
    id: 'w2',
    en: 'book',
    de: 'Buch',
    topic: 'Schule',
    exampleEn: 'I read a book every evening.',
    exampleDe: 'Ich lese jeden Abend ein Buch.',
  },
  {
    id: 'w3',
    en: 'water',
    de: 'Wasser',
    topic: 'Alltag',
    exampleEn: 'Please bring some water.',
    exampleDe: 'Bitte bring etwas Wasser mit.',
  },
];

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

function makeState(settings = {}) {
  const state = createDefaultState();
  state.settings = normalizeSettings({ ...state.settings, ...settings });
  return state;
}

function startSession({ state, words = lessonWords, random = () => 0.2 }) {
  const plan = buildSession({
    words,
    reviews: state.reviews,
    settings: state.settings,
    today: TODAY,
  });
  const session = createSessionFromPlan(plan, TODAY, 1_000);
  const lexicon = createLexicon(words);
  ensureCurrentExercise(session, { state, words, lexicon, random });
  return { plan, session, lexicon };
}

test('Einheitenfortschritt zählt Wiederholungen und endet nicht vor der letzten Karte bei 100 %', () => {
  const queue = Array.from({ length: 6 }, (_, index) => ({ wordId: `w${index + 1}` }));
  assert.deepEqual(getSessionProgress({ queue, currentIndex: 0, phase: 'question' }), {
    completed: 0,
    total: 6,
    remaining: 6,
    percent: 0,
  });

  // Falsche Antwort auf Karte 1: Die Karte wird hinten erneut eingereiht.
  const withRetry = [...queue, { wordId: 'w1', retryCount: 1 }];
  assert.deepEqual(getSessionProgress({ queue: withRetry, currentIndex: 0, phase: 'feedback' }), {
    completed: 1,
    total: 7,
    remaining: 6,
    percent: 14,
  });
  assert.deepEqual(getSessionProgress({ queue: withRetry, currentIndex: 6, phase: 'question' }), {
    completed: 6,
    total: 7,
    remaining: 1,
    percent: 86,
  });
  assert.deepEqual(getSessionProgress({ queue: withRetry, currentIndex: 6, phase: 'feedback' }), {
    completed: 7,
    total: 7,
    remaining: 0,
    percent: 100,
  });
  assert.deepEqual(getSessionProgress(null), { completed: 0, total: 0, remaining: 0, percent: 0 });
});

test('„Lösung zeigen“ zählt als nicht gewusst und plant die Karte für dieselbe Runde neu ein', () => {
  const state = makeState({ sessionMinutes: 5, newWordsPerDay: 3, answerMode: 'choice' });
  const { plan, session, lexicon } = startSession({ state });
  const first = session.queue[0];
  const initialQueueLength = session.queue.length;
  const before = JSON.stringify(state);

  const result = submitAnswer({
    session,
    state,
    input: 'ignorierte Eingabe',
    optionIndex: 1,
    reveal: true,
    today: TODAY,
    words: lessonWords,
    lexicon,
    now: 2_000,
  });

  assert.equal(result.feedback.status, 'incorrect');
  assert.equal(result.feedback.reason, 'revealed');
  assert.equal(result.feedback.revealed, true);
  assert.equal(result.feedback.requeued, true);
  assert.equal(result.feedback.input, '');
  assert.equal(result.feedback.selectedIndex, null);
  assert.equal(session.phase, 'feedback');
  assert.equal(session.queue.length, initialQueueLength + 1);
  assert.ok(
    session.queue.some((item) => item.wordId === first.wordId && item.retryCount === 1),
    'die aufgedeckte Karte wird erneut eingereiht',
  );
  const review = result.state.reviews[first.wordId];
  assert.equal(review.lapses, 1);
  assert.equal(review.reps, 0);
  assert.equal(review.interval, 0);
  assert.equal(review.mastery, 0);
  assert.equal(review.due, TODAY);
  assert.equal(JSON.stringify(state), before, 'der Ausgangszustand bleibt unverändert');
  assert.equal(plan.items.length, 3);
});

test('nach dem Aufdecken geht die Einheit mit der nächsten Karte weiter', () => {
  const state = makeState({ sessionMinutes: 5, newWordsPerDay: 3, answerMode: 'choice' });
  const { session, lexicon } = startSession({ state });
  const first = session.queue[0];
  const result = submitAnswer({
    session,
    state,
    reveal: true,
    today: TODAY,
    words: lessonWords,
    lexicon,
    now: 2_000,
  });
  const advanced = advanceSession({ session, state: result.state, today: TODAY, now: 3_000 });

  assert.equal(advanced.completed, false);
  assert.equal(session.phase, 'question');
  assert.equal(session.currentIndex, 1);
  assert.equal(session.feedback, null);
  assert.notEqual(session.queue[session.currentIndex].wordId, first.wordId);
  assert.equal(advanced.state.reviews[first.wordId].lapses, 1, 'der Lapse bleibt gespeichert');
});

test('Satzaufgaben ersetzen bekannte Schreibaufgaben durch einen Lückensatz', () => {
  const state = makeState({
    sessionMinutes: 5,
    newWordsPerDay: 0,
    answerMode: 'typing',
    sentenceExercises: true,
  });
  state.reviews = { w1: makeReview('w1') };
  const { session, lexicon } = startSession({ state, random: () => 0.1 });

  assert.equal(session.queue.length, 1);
  assert.equal(session.queue[0].exercise, 'cloze');
  assert.equal(session.queue[0].direction, 'de-en');
  assert.equal(session.queue[0].options, null);

  const result = submitAnswer({
    session,
    state,
    input: 'house',
    today: TODAY,
    words: lessonWords,
    lexicon,
    now: 2_000,
  });
  assert.equal(result.feedback.exercise, 'cloze');
  assert.equal(result.feedback.status, 'correct');
  assert.equal(result.feedback.expected, 'house');
});

test('Satzaufgaben lassen sich abschalten und greifen nicht bei neuen Wörtern oder flektierten Formen', () => {
  const disabledState = makeState({
    sessionMinutes: 5,
    newWordsPerDay: 0,
    answerMode: 'typing',
    sentenceExercises: false,
  });
  disabledState.reviews = { w1: makeReview('w1') };
  const disabled = startSession({ state: disabledState, random: () => 0.1 });
  assert.equal(disabled.session.queue[0].exercise, 'typing');

  const newState = makeState({ sessionMinutes: 5, newWordsPerDay: 3, answerMode: 'typing' });
  const fresh = startSession({ state: newState, random: () => 0.1 });
  assert.equal(fresh.session.queue[0].exercise, 'typing', 'neue Wörter werden nicht als Lückensatz abgefragt');

  const inflectedWord = [
    {
      id: 'w4',
      en: 'year',
      de: 'Jahr',
      topic: 'Zeit',
      exampleEn: 'We moved here three years ago.',
      exampleDe: 'Wir sind vor drei Jahren hierher gezogen.',
    },
  ];
  const inflectedState = makeState({
    sessionMinutes: 5,
    newWordsPerDay: 0,
    answerMode: 'typing',
    sentenceExercises: true,
  });
  inflectedState.reviews = { w4: makeReview('w4') };
  const inflected = startSession({
    state: inflectedState,
    words: inflectedWord,
    random: () => 0.1,
  });
  assert.equal(inflected.session.queue[0].exercise, 'typing');
});
