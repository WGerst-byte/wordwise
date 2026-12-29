import test from 'node:test';
import assert from 'node:assert/strict';

import {
  APP_ID,
  DEFAULT_SETTINGS,
  ONBOARDING_PRESETS,
  SCHEMA_VERSION,
  applyAnswerToState,
  createBackup,
  createDefaultState,
  dailyGoalProgress,
  normalizeState,
  normalizeSettings,
  pruneStateToWords,
  registerSessionFinished,
  statusLabel,
  validateBackup,
} from '../js/core/state.js';
import { MASTERY_THRESHOLD, getStatus, reviewWord } from '../js/core/srs.js';
import { buildSession } from '../js/core/selection.js';

const TODAY = '2026-12-21';
const WORDS = [
  { id: 'w0001', en: 'house', de: 'Haus', topic: 'Wohnen' },
  { id: 'w0002', en: 'dog', de: 'Hund', topic: 'Tiere' },
];

test('Standardzustand und Onboarding-Presets sind konsistent', () => {
  const state = createDefaultState();
  assert.equal(state.schemaVersion, SCHEMA_VERSION);
  assert.deepEqual(state.settings, DEFAULT_SETTINGS);
  assert.equal(state.meta.onboarded, false);
  assert.deepEqual(state.reviews, {});
  assert.deepEqual(state.activity, {});
  assert.deepEqual(state.favorites, []);
  assert.deepEqual(state.customWords, []);
  assert.ok(!Number.isNaN(Date.parse(state.meta.createdAt)));
  assert.equal(ONBOARDING_PRESETS.length, 3);
  assert.equal(ONBOARDING_PRESETS.filter((preset) => preset.recommended).length, 1);
  for (const preset of ONBOARDING_PRESETS) {
    const next = normalizeSettings({
      dailyGoal: preset.dailyGoal,
      sessionMinutes: preset.minutes,
      newWordsPerDay: preset.newWordsPerDay,
    });
    assert.equal(next.dailyGoal, preset.dailyGoal);
    assert.equal(next.sessionMinutes, preset.minutes);
    assert.equal(next.newWordsPerDay, preset.newWordsPerDay);
  }
});

test('Einstellungen werden begrenzt und unbekannte Werte sicher ersetzt', () => {
  const normalized = normalizeSettings({
    dailyGoal: 999,
    sessionMinutes: 13,
    newWordsPerDay: -4,
    showHints: 'nein',
    audioEnabled: false,
    variantTolerance: false,
    typoTolerance: 'ja',
    direction: 'quer',
    answerMode: 'typing',
    theme: 'dark',
    textSize: 'riesig',
    reduceMotion: 'ja',
    sentenceExercises: 0,
  });
  assert.equal(normalized.dailyGoal, 100);
  assert.equal(normalized.sessionMinutes, DEFAULT_SETTINGS.sessionMinutes);
  assert.equal(normalized.newWordsPerDay, 0);
  assert.equal(normalized.showHints, DEFAULT_SETTINGS.showHints);
  assert.equal(normalized.audioEnabled, false);
  assert.equal(normalized.variantTolerance, false);
  assert.equal(normalized.typoTolerance, true);
  assert.equal(normalized.direction, 'mixed');
  assert.equal(normalized.answerMode, 'typing');
  assert.equal(normalized.theme, 'dark');
  assert.equal(normalized.textSize, DEFAULT_SETTINGS.textSize);
  assert.equal(normalized.reduceMotion, DEFAULT_SETTINGS.reduceMotion);
  assert.equal(normalized.sentenceExercises, DEFAULT_SETTINGS.sentenceExercises);

  const more = normalizeSettings({
    dailyGoal: 30,
    sessionMinutes: 20,
    newWordsPerDay: 12,
    textSize: 'xlarge',
    reduceMotion: true,
    sentenceExercises: false,
  });
  assert.equal(more.dailyGoal, 30);
  assert.equal(more.sessionMinutes, 20);
  assert.equal(more.newWordsPerDay, 12);
  assert.equal(more.textSize, 'xlarge');
  assert.equal(more.reduceMotion, true);
  assert.equal(more.sentenceExercises, false);
});

test('Tagesziele sind am ersten Tag in einer Einheit erreichbar', () => {
  const words = Array.from({ length: 200 }, (_, index) => ({
    id: `w${String(index + 1).padStart(4, '0')}`,
    en: `word${index + 1}`,
    de: `Wort ${index + 1}`,
    topic: index % 15 === 0 ? 'Alltag' : 'Reisen',
  }));
  const settingsList = [
    { ...DEFAULT_SETTINGS },
    ...ONBOARDING_PRESETS.map((preset) => ({
      ...DEFAULT_SETTINGS,
      dailyGoal: preset.dailyGoal,
      sessionMinutes: preset.minutes,
      newWordsPerDay: preset.newWordsPerDay,
    })),
  ];
  for (const settings of settingsList) {
    const plan = buildSession({ words, reviews: {}, settings, today: TODAY });
    assert.ok(
      settings.dailyGoal <= plan.items.length,
      `Tagesziel ${settings.dailyGoal} ist mit ${plan.items.length} Karten am ersten Tag nicht erreichbar.`,
    );
    assert.ok(settings.dailyGoal <= settings.newWordsPerDay);
  }
});

test('normalizeState bereinigt beschädigte Einträge statt abzustürzen', () => {
  const raw = {
    settings: { dailyGoal: 40, sessionMinutes: 5 },
    reviews: {
      w0001: {
        wordId: 'w0001',
        direction: 'en-de',
        ease: 99,
        interval: 9999,
        due: '2026-12-24',
        reps: -3,
        lapses: 1,
        lastRating: 'good',
        mastery: 2,
        firstSeenAt: '2026-12-01',
        lastReviewedAt: '2026-12-20',
        directions: { 'en-de': { seen: 3, correct: 8 }, 'de-en': { seen: 1, correct: 1 } },
      },
      bad1: { wordId: 'bad1', due: 'kein Datum', firstSeenAt: TODAY },
      bad2: { wordId: 'bad2', due: TODAY },
      bad3: 'nope',
    },
    activity: {
      [TODAY]: { answered: 5, correct: 9, seconds: 120, sessions: 1 },
      'falsch': { answered: 1 },
      '2026-12-20': { answered: 0, correct: 0, seconds: 0, sessions: 0 },
    },
    favorites: ['w0001', 'w0001', 5, 'w0002'],
    customWords: [
      { id: 'c-1', en: 'cat', de: 'Katze', topic: 'Tiere', exampleEn: 'The cat is sleeping.' },
      { id: 'c-1', en: 'double', de: 'doppelt' },
      { id: '', en: 'x', de: 'y' },
    ],
    meta: { onboarded: true, createdAt: '2026-12-01T10:00:00.000Z' },
  };
  const state = normalizeState(raw);
  assert.equal(state.settings.dailyGoal, 40);
  assert.equal(state.settings.sessionMinutes, 5);
  assert.deepEqual(Object.keys(state.reviews), ['w0001']);
  const review = state.reviews.w0001;
  assert.equal(review.ease, 3, 'Ease wird begrenzt');
  assert.equal(review.interval, 365);
  assert.equal(review.reps, 0);
  assert.equal(review.mastery, 1);
  assert.deepEqual(review.directions['en-de'], { seen: 3, correct: 3 });
  assert.deepEqual(state.activity[TODAY], { answered: 5, correct: 5, seconds: 120, sessions: 1 });
  assert.equal(state.activity['2026-12-20'], undefined);
  assert.deepEqual(state.favorites, ['w0001', 'w0002']);
  assert.equal(state.customWords.length, 1);
  assert.equal(state.customWords[0].id, 'c-1');
  assert.equal(state.meta.onboarded, true);
  assert.equal(state.meta.createdAt, '2026-12-01T10:00:00.000Z');
  assert.deepEqual(normalizeState(null).settings, DEFAULT_SETTINGS);
  assert.deepEqual(normalizeState('kaputt').reviews, {});
});

test('applyAnswerToState plant SRS und Aktivität, ohne den alten Zustand zu verändern', () => {
  const initial = createDefaultState();
  const snapshot = JSON.stringify(initial);
  const first = applyAnswerToState(initial, {
    wordId: 'w0001',
    direction: 'en-de',
    grade: 'good',
    today: TODAY,
    seconds: 8.4,
  });
  assert.equal(JSON.stringify(initial), snapshot, 'alter Zustand bleibt unverändert');
  assert.equal(first.previousReview, null);
  assert.equal(first.review.reps, 1);
  assert.equal(first.state.reviews.w0001.due, '2026-12-22');
  assert.deepEqual(first.state.activity[TODAY], { answered: 1, correct: 1, seconds: 8, sessions: 0 });
  assert.equal(initial.reviews.w0001, undefined);

  const second = applyAnswerToState(first.state, {
    wordId: 'w0002',
    direction: 'de-en',
    grade: 'again',
    today: TODAY,
    seconds: 5,
  });
  assert.equal(second.review.due, TODAY);
  assert.equal(second.review.lapses, 1);
  assert.equal(second.review.firstSeenAt, TODAY);
  assert.deepEqual(second.state.activity[TODAY], { answered: 2, correct: 1, seconds: 13, sessions: 0 });
  assert.equal(first.state.reviews.w0002, undefined, 'vorheriger Zustand bleibt unverändert');

  const finished = registerSessionFinished(second.state, TODAY, 12);
  assert.deepEqual(finished.activity[TODAY], { answered: 2, correct: 1, seconds: 25, sessions: 1 });
  assert.equal(second.state.activity[TODAY].sessions, 0);
});

test('Tagesziel, Statuslabel und Meisterschaftsschwelle passen zusammen', () => {
  let state = createDefaultState();
  state = { ...state, settings: { ...state.settings, dailyGoal: 3 } };
  assert.deepEqual(dailyGoalProgress(state, TODAY), {
    answered: 0,
    goal: 3,
    remaining: 3,
    ratio: 0,
    percent: 0,
    reached: false,
  });
  state = { ...state, activity: { [TODAY]: { answered: 2, correct: 2, seconds: 20, sessions: 0 } } };
  assert.equal(dailyGoalProgress(state, TODAY).remaining, 1);
  assert.equal(dailyGoalProgress(state, TODAY).percent, 67);
  state = { ...state, activity: { [TODAY]: { answered: 5, correct: 3, seconds: 20, sessions: 1 } } };
  const progress = dailyGoalProgress(state, TODAY);
  assert.equal(progress.reached, true);
  assert.equal(progress.remaining, 0);
  assert.equal(progress.percent, 100);
  assert.equal(progress.ratio, 1);

  assert.equal(statusLabel(null), 'Neu');
  assert.equal(statusLabel({ firstSeenAt: TODAY, mastery: 0.2 }), 'Im Lernen');
  assert.equal(statusLabel({ firstSeenAt: TODAY, mastery: 0.5 }), 'Gefestigt');
  assert.equal(statusLabel({ firstSeenAt: TODAY, mastery: MASTERY_THRESHOLD }), 'Gemeistert');
  assert.equal(getStatus({ firstSeenAt: TODAY, mastery: MASTERY_THRESHOLD }), 'mastered');
});

test('Backup erstellen, validieren und verlustfrei wiederherstellen', () => {
  let state = createDefaultState();
  state = { ...state, settings: { ...state.settings, dailyGoal: 25, theme: 'dark' }, meta: { ...state.meta, onboarded: true } };
  state = applyAnswerToState(state, {
    wordId: 'w0001',
    direction: 'en-de',
    grade: 'good',
    today: TODAY,
    seconds: 9,
  }).state;
  state = registerSessionFinished(state, TODAY, 3);
  state.favorites = ['w0001'];
  state.customWords = [
    {
      id: 'c-abc',
      en: 'cat',
      de: 'Katze',
      topic: 'Tiere',
      topics: ['Tiere'],
      exampleEn: 'The cat is sleeping.',
      exampleDe: 'Die Katze schläft.',
      mnemonic: null,
      falseFriend: false,
      confusables: [],
      wordClass: null,
      level: null,
      source: 'custom',
    },
  ];
  const frozen = new Date('2026-12-21T18:00:00.000Z');
  const backup = createBackup(state, frozen);
  assert.equal(backup.app, APP_ID);
  assert.equal(backup.schemaVersion, SCHEMA_VERSION);
  assert.equal(backup.exportedAt, '2026-12-21T18:00:00.000Z');
  assert.equal(backup.settings.dailyGoal, 25);
  assert.equal(backup.reviews.w0001.reps, 1);
  assert.deepEqual(backup.customWords, state.customWords);

  const roundTrip = validateBackup(JSON.parse(JSON.stringify(backup)));
  assert.equal(roundTrip.ok, true);
  assert.deepEqual(roundTrip.state.reviews, state.reviews);
  assert.deepEqual(roundTrip.state.activity, state.activity);
  assert.equal(roundTrip.state.settings.theme, 'dark');
  assert.equal(roundTrip.state.settings.dailyGoal, 25);
  assert.deepEqual(roundTrip.state.customWords, state.customWords);
  assert.equal(roundTrip.state.meta.onboarded, true);
  assert.deepEqual(roundTrip.state.favorites, ['w0001']);
});

test('ungültige Backups werden mit klarer Meldung abgelehnt', () => {
  const good = createBackup(createDefaultState());
  assert.equal(validateBackup({ ...good, app: 'andere-app' }).ok, false);
  assert.match(validateBackup({ ...good, app: 'andere-app' }).error, /kein Wordwise-Backup/i);
  assert.equal(validateBackup({ ...good, schemaVersion: 99 }).ok, false);
  assert.match(validateBackup({ ...good, schemaVersion: 99 }).error, /Version/);
  assert.equal(validateBackup({ ...good, settings: null }).ok, false);
  assert.equal(validateBackup({ ...good, reviews: [] }).ok, false);
  assert.equal(validateBackup(null).ok, false);
  assert.equal(validateBackup([]).ok, false);
  assert.equal(validateBackup('text').ok, false);
});

test('pruneStateToWords entfernt Waisen und behält gültige Daten', () => {
  let state = createDefaultState();
  state = applyAnswerToState(state, {
    wordId: 'w0001',
    grade: 'good',
    direction: 'en-de',
    today: TODAY,
  }).state;
  state.reviews.ghost = reviewWord(null, 'good', { wordId: 'ghost', today: TODAY, direction: 'en-de' });
  state.favorites = ['w0001', 'ghost'];
  const pruned = pruneStateToWords(state, WORDS);
  assert.deepEqual(Object.keys(pruned.reviews), ['w0001']);
  assert.deepEqual(pruned.favorites, ['w0001']);
  assert.equal(state.reviews.ghost.wordId, 'ghost', 'Original bleibt unverändert');
});
