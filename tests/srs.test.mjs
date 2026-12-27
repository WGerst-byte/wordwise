import test from 'node:test';
import assert from 'node:assert/strict';

import {
  addDays,
  diffDays,
  formatDateDe,
  isValidDateKey,
  relativeDayLabel,
  toDateKey,
} from '../js/core/dates.js';
import {
  DEFAULT_EASE,
  MAX_EASE,
  MIN_EASE,
  calculateLongestStreak,
  calculateStreak,
  countDue,
  countIntroducedOn,
  createInitialReview,
  getForecast,
  getNextDueDate,
  getStatus,
  isDue,
  reviewWord,
} from '../js/core/srs.js';

const TODAY = '2026-12-21';

test('Datumshelfer rechnen mit lokalen Kalendertagen', () => {
  assert.equal(toDateKey(new Date(2026, 11, 21, 0, 30)), TODAY);
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(diffDays('2026-12-21', '2026-12-24'), 3);
  assert.equal(diffDays('2026-12-24', '2026-12-21'), -3);
  assert.equal(isValidDateKey('2026-02-29'), false);
  assert.equal(isValidDateKey('2028-02-29'), true);
  assert.match(formatDateDe(TODAY, { weekday: true }), /Dezember/);
  assert.equal(relativeDayLabel(TODAY, TODAY), 'heute');
  assert.equal(relativeDayLabel('2026-12-22', TODAY), 'morgen');
});

test('neuer Lernstand startet fällig, aber noch ohne ersten Kontakt', () => {
  const initial = createInitialReview('w0001', TODAY);
  assert.equal(initial.ease, DEFAULT_EASE);
  assert.equal(initial.interval, 0);
  assert.equal(initial.due, TODAY);
  assert.equal(initial.reps, 0);
  assert.equal(initial.lapses, 0);
  assert.equal(initial.firstSeenAt, null);
  assert.equal(initial.mastery, 0);
  assert.equal(getStatus(null), 'new');
  assert.equal(getStatus(initial), 'new');
  assert.equal(isDue(initial, TODAY), false, 'ohne ersten Kontakt ist ein Wort neu, nicht fällig');
});

test('gute Antworten bauen Intervalle und Meisterschaft schrittweise auf', () => {
  const first = reviewWord(null, 'good', { wordId: 'w1', today: TODAY, direction: 'en-de' });
  assert.equal(first.interval, 1);
  assert.equal(first.due, '2026-12-22');
  assert.equal(first.reps, 1);
  assert.equal(first.lapses, 0);
  assert.equal(first.ease, 2.52);
  assert.equal(first.mastery, 0.34);
  assert.equal(first.firstSeenAt, TODAY);
  assert.equal(first.lastReviewedAt, TODAY);
  assert.equal(first.lastRating, 'good');
  assert.deepEqual(first.directions['en-de'], { seen: 1, correct: 1 });
  assert.equal(getStatus(first), 'learning');

  const second = reviewWord(first, 'good', { wordId: 'w1', today: '2026-12-22', direction: 'de-en' });
  assert.equal(second.interval, 3);
  assert.equal(second.due, '2026-12-25');
  assert.equal(second.reps, 2);
  assert.equal(second.ease, 2.54);
  assert.equal(second.mastery, 0.55);
  assert.equal(second.firstSeenAt, TODAY, 'erster Kontakt bleibt erhalten');
  assert.equal(getStatus(second), 'solid');
  assert.deepEqual(second.directions['de-en'], { seen: 1, correct: 1 });

  const third = reviewWord(second, 'good', { wordId: 'w1', today: '2026-12-25', direction: 'en-de' });
  assert.equal(third.interval, 8, '3 Tage × Ease 2,54 → 8');
  assert.equal(third.due, '2027-01-02');
  assert.equal(third.reps, 3);
  assert.equal(third.mastery, 0.68);

  const fourth = reviewWord(third, 'good', { wordId: 'w1', today: '2027-01-02', direction: 'en-de' });
  const fifth = reviewWord(fourth, 'good', { wordId: 'w1', today: '2027-01-22', direction: 'en-de' });
  assert.equal(fifth.mastery, 0.81);
  assert.equal(getStatus(fifth), 'mastered');
  assert.ok(fifth.interval > fourth.interval);
});

test('hard und easy verändern Intervall, Ease und Meisterschaft unterschiedlich', () => {
  const hard = reviewWord(null, 'hard', { wordId: 'w1', today: TODAY, direction: 'en-de' });
  assert.equal(hard.interval, 1);
  assert.equal(hard.ease, 2.35);
  assert.equal(hard.mastery, 0.13);
  assert.equal(getStatus(hard), 'learning');
  assert.equal(hard.lapses, 0);

  const hard2 = reviewWord(hard, 'hard', { wordId: 'w1', today: '2026-12-22', direction: 'en-de' });
  assert.equal(hard2.interval, 2);
  assert.equal(hard2.ease, 2.2);
  assert.equal(hard2.reps, 2);

  const easy = reviewWord(null, 'easy', { wordId: 'w2', today: TODAY, direction: 'en-de' });
  assert.equal(easy.interval, 3);
  assert.equal(easy.ease, 2.62);
  assert.equal(easy.mastery, 0.5);
  assert.equal(getStatus(easy), 'solid');
  const easy2 = reviewWord(easy, 'easy', { wordId: 'w2', today: '2026-12-24', direction: 'de-en' });
  assert.equal(easy2.interval, 10);
  assert.equal(easy2.reps, 2);
  assert.equal(easy2.mastery, 0.75);
  assert.equal(easy2.ease, 2.74);
});

test('again setzt den Rhythmus zurück, senkt Ease und Meisterschaft und ist heute fällig', () => {
  let mature = reviewWord(null, 'good', { wordId: 'w1', today: '2026-12-01', direction: 'en-de' });
  mature = reviewWord(mature, 'good', { wordId: 'w1', today: '2026-12-02', direction: 'de-en' });
  mature = reviewWord(mature, 'good', { wordId: 'w1', today: '2026-12-05', direction: 'en-de' });
  mature = reviewWord(mature, 'good', { wordId: 'w1', today: '2026-12-13', direction: 'de-en' });
  assert.equal(mature.interval, 20);
  assert.equal(getStatus(mature), 'solid');

  const lapsed = reviewWord(mature, 'again', { wordId: 'w1', today: '2027-01-02', direction: 'en-de' });
  assert.equal(lapsed.interval, 0);
  assert.equal(lapsed.due, '2027-01-02');
  assert.equal(lapsed.reps, 0);
  assert.equal(lapsed.lapses, 1);
  assert.equal(lapsed.ease, 2.38);
  assert.equal(lapsed.mastery, 0.34);
  assert.equal(lapsed.firstSeenAt, '2026-12-01');
  assert.equal(getStatus(lapsed), 'learning');
  assert.equal(isDue(lapsed, '2027-01-02'), true);
  assert.equal(lapsed.lastRating, 'again');
  assert.deepEqual(lapsed.directions['en-de'], { seen: 3, correct: 2 });
  assert.deepEqual(lapsed.directions['de-en'], { seen: 2, correct: 2 });
});

test('Ease bleibt innerhalb der Grenzen und Eingaben werden nicht mutiert', () => {
  const initial = createInitialReview('w1', TODAY);
  const snapshot = JSON.stringify(initial);
  reviewWord(initial, 'again', { wordId: 'w1', today: TODAY, direction: 'en-de' });
  assert.equal(JSON.stringify(initial), snapshot, 'Eingabe bleibt unverändert');

  let low = initial;
  for (let i = 0; i < 30; i += 1) {
    low = reviewWord(low, 'again', { wordId: 'w1', today: TODAY, direction: 'en-de' });
  }
  assert.equal(low.ease, MIN_EASE);

  let high = initial;
  for (let i = 0; i < 30; i += 1) {
    high = reviewWord(high, 'easy', { wordId: 'w1', today: TODAY, direction: 'en-de' });
  }
  assert.equal(high.ease, MAX_EASE);
  assert.equal(high.mastery, 1);
  assert.ok(high.interval <= 365);
});

test('ungültige Bewertungen und Tage werden abgelehnt', () => {
  assert.throws(() => reviewWord(null, 'perfect', { wordId: 'w1', today: TODAY }), /Unbekannte Bewertung/);
  assert.throws(() => reviewWord(null, 'good', { wordId: 'w1', today: '2026-13-01' }), /Ungültiger Kalendertag/);
  assert.throws(() => reviewWord(null, 'good', { wordId: '', today: TODAY }), /wordId/);
});

test('Fälligkeiten, Tagesneuzugänge und Prognose stimmen', () => {
  const reviews = {
    a: { wordId: 'a', firstSeenAt: '2026-12-10', due: '2026-12-20' },
    b: { wordId: 'b', firstSeenAt: TODAY, due: TODAY },
    c: { wordId: 'c', firstSeenAt: '2026-12-01', due: '2026-12-22' },
    d: { wordId: 'd', firstSeenAt: '2026-12-01', due: '2026-12-24' },
    e: { wordId: 'e', firstSeenAt: '2026-12-01', due: '2027-02-01' },
    f: { wordId: 'f', firstSeenAt: null, due: TODAY },
  };
  assert.equal(countDue(reviews, TODAY), 2);
  assert.equal(countIntroducedOn(reviews, TODAY), 1);
  const forecast = getForecast(reviews, TODAY, 7);
  assert.equal(forecast.length, 7);
  assert.equal(forecast[0].count, 2, 'überfällig + heute');
  assert.equal(forecast[1].count, 1);
  assert.equal(forecast[3].count, 1);
  assert.equal(forecast[0].date, TODAY);
  assert.equal(forecast[6].date, '2026-12-27');
  assert.equal(getNextDueDate(reviews, TODAY), '2026-12-22');
  assert.equal(getNextDueDate({}, TODAY), null);
});

test('Streak zählt heute oder den Vortag und ignoriert Lücken', () => {
  const activity = {
    '2026-12-18': { answered: 5 },
    '2026-12-19': { answered: 2 },
    '2026-12-20': { answered: 3 },
  };
  assert.equal(calculateStreak(activity, TODAY), 3, 'heute noch nichts gelernt: gestern zählt weiter');
  assert.equal(calculateStreak({ ...activity, [TODAY]: { answered: 1 } }, TODAY), 4);
  assert.equal(calculateStreak({ '2026-12-19': { answered: 1 } }, TODAY), 0);
  assert.equal(calculateLongestStreak(activity), 3);
  assert.equal(calculateLongestStreak({ ...activity, '2026-12-22': { answered: 1 } }), 3);
});
