/**
 * Spaced-Repetition-Planer (SM-2-inspiriert, bewusst schlank und testbar).
 *
 * Vier Bewertungen:
 *   again – nicht gewusst (Fälligkeit heute, Ease sinkt)
 *   hard  – richtig, aber mit Tipp/kleiner Korrektur
 *   good  – frei richtig
 *   easy  – mühelos richtig (freiwillig)
 *
 * Die Funktionen sind rein: Sie verändern weder Eingaben noch globale Zustände.
 */

import { addDays, diffDays, isValidDateKey, toDateKey } from './dates.js';

export const GRADES = Object.freeze(['again', 'hard', 'good', 'easy']);
export const DEFAULT_EASE = 2.5;
export const MIN_EASE = 1.3;
export const MAX_EASE = 3.0;
export const MAX_INTERVAL = 365;
export const DIRECTIONS = Object.freeze(['en-de', 'de-en']);
export const MASTERY_THRESHOLD = 0.8;
export const SOLID_THRESHOLD = 0.45;

const MASTERY_TARGET = { again: 0, hard: 0.6, good: 0.9, easy: 1 };
const MASTERY_RATE = { again: 0.55, hard: 0.22, good: 0.38, easy: 0.5 };
const EASE_DELTA = { again: -0.2, hard: -0.15, good: 0.02, easy: 0.12 };

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function round2(value) {
  return Math.round(value * 100) / 100;
}

export function assertGrade(grade) {
  if (!GRADES.includes(grade)) {
    throw new TypeError(`Unbekannte Bewertung: ${grade}`);
  }
  return grade;
}

export function assertDirection(direction) {
  if (!DIRECTIONS.includes(direction)) {
    throw new TypeError(`Unbekannte Richtung: ${direction}`);
  }
  return direction;
}

export function createDirectionStats() {
  return {
    'en-de': { seen: 0, correct: 0 },
    'de-en': { seen: 0, correct: 0 },
  };
}

export function createInitialReview(wordId, today) {
  return {
    wordId,
    direction: 'en-de',
    ease: DEFAULT_EASE,
    interval: 0,
    due: today,
    reps: 0,
    lapses: 0,
    lastRating: null,
    mastery: 0,
    firstSeenAt: null,
    lastReviewedAt: null,
    directions: createDirectionStats(),
  };
}

function cloneStats(stats) {
  const base = createDirectionStats();
  for (const direction of DIRECTIONS) {
    const value = stats?.[direction];
    if (value && typeof value === 'object') {
      base[direction] = {
        seen: Number.isFinite(value.seen) ? Math.max(0, Math.floor(value.seen)) : 0,
        correct: Number.isFinite(value.correct) ? Math.max(0, Math.floor(value.correct)) : 0,
      };
    }
  }
  return base;
}

/**
 * Wendet eine Bewertung auf einen (optional neuen) Lernstand an.
 *
 * @param {object|null} previous bisheriger Review-Eintrag
 * @param {'again'|'hard'|'good'|'easy'} grade Bewertung
 * @param {{wordId: string, today: string, direction?: 'en-de'|'de-en'}} context
 * @returns {object} neuer Review-Eintrag
 */
export function reviewWord(previous, grade, { wordId, today, direction = 'en-de' }) {
  assertGrade(grade);
  assertDirection(direction);
  if (typeof wordId !== 'string' || wordId.length === 0) {
    throw new TypeError('wordId fehlt.');
  }
  if (!isValidDateKey(today)) {
    throw new RangeError(`Ungültiger Kalendertag: ${today}`);
  }

  const base = previous
    ? {
        ...createInitialReview(wordId, today),
        ...previous,
        wordId,
        directions: cloneStats(previous.directions),
      }
    : createInitialReview(wordId, today);

  const isNew = !base.firstSeenAt;
  const previousInterval = clamp(Math.floor(Number(base.interval) || 0), 0, MAX_INTERVAL);
  const previousEase = clamp(Number(base.ease) || DEFAULT_EASE, MIN_EASE, MAX_EASE);
  const previousReps = Math.max(0, Math.floor(Number(base.reps) || 0));
  const previousMastery = clamp(Number(base.mastery) || 0, 0, 1);
  const firstSeenAt = base.firstSeenAt || today;

  const ease = round2(clamp(previousEase + EASE_DELTA[grade], MIN_EASE, MAX_EASE));
  const mastery = clamp(
    previousMastery + (MASTERY_TARGET[grade] - previousMastery) * MASTERY_RATE[grade],
    0,
    1,
  );

  let reps;
  let interval;
  let lapses = Math.max(0, Math.floor(Number(base.lapses) || 0));

  if (grade === 'again') {
    reps = 0;
    interval = 0;
    lapses += 1;
  } else {
    reps = previousReps + 1;
    if (grade === 'hard') {
      interval =
        previousInterval < 1
          ? 1
          : Math.max(previousInterval + 1, Math.round(previousInterval * 1.2));
    } else if (grade === 'good') {
      if (previousReps === 0 || previousInterval < 1) interval = 1;
      else if (previousInterval === 1) interval = 3;
      else interval = Math.max(previousInterval + 1, Math.round(previousInterval * previousEase));
    } else {
      // easy
      if (previousReps === 0 || previousInterval < 1) interval = 3;
      else interval = Math.max(previousInterval + 2, Math.round(previousInterval * previousEase * 1.3));
    }
    interval = clamp(interval, 1, MAX_INTERVAL);
  }

  const directionStats = cloneStats(base.directions);
  directionStats[direction].seen += 1;
  if (grade !== 'again') directionStats[direction].correct += 1;

  return {
    ...base,
    wordId,
    direction,
    ease,
    interval,
    due: addDays(today, interval),
    reps,
    lapses,
    lastRating: grade,
    mastery: round2(mastery),
    firstSeenAt,
    lastReviewedAt: today,
    directions: directionStats,
  };
}

/** Anzeigezustand eines Wortes. */
export function getStatus(review) {
  if (!review || !review.firstSeenAt) return 'new';
  const mastery = Number(review.mastery) || 0;
  if (mastery >= MASTERY_THRESHOLD) return 'mastered';
  if (mastery >= SOLID_THRESHOLD) return 'solid';
  return 'learning';
}

export function isDue(review, today) {
  return Boolean(review?.firstSeenAt && review.due && review.due <= today);
}

export function countDue(reviews, today) {
  return Object.values(reviews || {}).filter((review) => isDue(review, today)).length;
}

export function countIntroducedOn(reviews, today) {
  const ids = new Set();
  for (const review of Object.values(reviews || {})) {
    if (review?.firstSeenAt === today && review.wordId) ids.add(review.wordId);
  }
  return ids.size;
}

/**
 * Fälligkeitsvorschau für die nächsten `days` Tage.
 * Überfällige Karten werden dem heutigen Balken zugerechnet.
 */
export function getForecast(reviews, today, days = 7) {
  const result = Array.from({ length: days }, (_, index) => ({
    date: addDays(today, index),
    count: 0,
  }));
  for (const review of Object.values(reviews || {})) {
    if (!review?.firstSeenAt || !isValidDateKey(review.due)) continue;
    const delta = diffDays(today, review.due);
    if (delta <= 0) result[0].count += 1;
    else if (delta < days) result[delta].count += 1;
  }
  return result;
}

export function getNextDueDate(reviews, today) {
  let next = null;
  for (const review of Object.values(reviews || {})) {
    if (!review?.firstSeenAt || !isValidDateKey(review.due)) continue;
    if (review.due > today && (next === null || review.due < next)) next = review.due;
  }
  return next;
}

/** Streak: heute zählt, sobald mindestens eine Karte beantwortet wurde. */
export function calculateStreak(activity, today) {
  let cursor = today;
  if (!(Number(activity?.[cursor]?.answered) > 0)) cursor = addDays(cursor, -1);
  let streak = 0;
  while (Number(activity?.[cursor]?.answered) > 0) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function calculateLongestStreak(activity) {
  const days = Object.keys(activity || {})
    .filter((key) => Number(activity[key]?.answered) > 0)
    .sort();
  let best = 0;
  let current = 0;
  let previous = null;
  for (const day of days) {
    if (previous !== null && diffDays(previous, day) === 1) current += 1;
    else current = 1;
    best = Math.max(best, current);
    previous = day;
  }
  return best;
}

/** Fortschritt als Prozentwert (0–100) für Ringe und Balken. */
export function masteryPercent(review) {
  if (!review?.firstSeenAt) return 0;
  return Math.round(clamp(Number(review.mastery) || 0, 0, 1) * 100);
}

export function todayKey(date = new Date()) {
  return toDateKey(date);
}
