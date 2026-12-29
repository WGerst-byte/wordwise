/**
 * Zustandsmodell, Normalisierung und Backup-Validierung.
 * Der Zustand wird vollständig lokal gehalten und enthält keine personenbezogenen Daten.
 */

import { DEFAULT_TOPIC } from './importer.js';
import { isValidDateKey, toDateKey } from './dates.js';
import {
  DEFAULT_EASE,
  DIRECTIONS,
  GRADES,
  MASTERY_THRESHOLD,
  MAX_EASE,
  MAX_INTERVAL,
  MIN_EASE,
  createDirectionStats,
  getStatus,
  reviewWord,
} from './srs.js';

export const APP_ID = 'wordwise';
export const SCHEMA_VERSION = 1;
export const STORAGE_KEY = 'wordwise.state.v1';
export const SESSION_STORAGE_KEY = 'wordwise.session.v1';

export const ALLOWED_SESSION_MINUTES = Object.freeze([5, 10, 15, 20, 30]);
export const ALLOWED_DIRECTIONS = Object.freeze(['mixed', ...DIRECTIONS]);
export const ALLOWED_ANSWER_MODES = Object.freeze(['mixed', 'choice', 'typing']);
export const ALLOWED_THEMES = Object.freeze(['system', 'light', 'dark']);
export const ALLOWED_TEXT_SIZES = Object.freeze(['normal', 'large', 'xlarge']);

export const DEFAULT_SETTINGS = Object.freeze({
  dailyGoal: 10,
  sessionMinutes: 10,
  newWordsPerDay: 10,
  showHints: true,
  audioEnabled: true,
  variantTolerance: true,
  typoTolerance: true,
  direction: 'mixed',
  answerMode: 'mixed',
  theme: 'system',
  textSize: 'normal',
  reduceMotion: false,
  sentenceExercises: true,
});

export const ONBOARDING_PRESETS = Object.freeze([
  {
    id: 'gentle',
    title: 'Sanfter Start',
    minutes: 5,
    dailyGoal: 5,
    newWordsPerDay: 5,
    description: 'Fünf ruhige Minuten am Tag – gut für den Einstieg.',
  },
  {
    id: 'regular',
    title: 'Regelmäßig',
    minutes: 10,
    dailyGoal: 10,
    newWordsPerDay: 10,
    description: 'Zehn Minuten, die sich gut in den Alltag einfügen.',
    recommended: true,
  },
  {
    id: 'steady',
    title: 'Mit Schwung',
    minutes: 15,
    dailyGoal: 15,
    newWordsPerDay: 15,
    description: 'Etwas mehr Tempo für alle, die dranbleiben möchten.',
  },
]);

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function toInt(value, fallback, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return clamp(Math.round(number), min, max);
}

function toBool(value, fallback) {
  return typeof value === 'boolean' ? value : fallback;
}

function pick(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback;
}

export function createDefaultState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    reviews: {},
    activity: {},
    favorites: [],
    customWords: [],
    meta: {
      onboarded: false,
      createdAt: new Date().toISOString(),
    },
  };
}

export function normalizeSettings(raw = {}) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const minutes = Number(source.sessionMinutes);
  return {
    dailyGoal: toInt(source.dailyGoal, DEFAULT_SETTINGS.dailyGoal, 5, 100),
    sessionMinutes: ALLOWED_SESSION_MINUTES.includes(minutes)
      ? minutes
      : DEFAULT_SETTINGS.sessionMinutes,
    newWordsPerDay: toInt(source.newWordsPerDay, DEFAULT_SETTINGS.newWordsPerDay, 0, 50),
    showHints: toBool(source.showHints, DEFAULT_SETTINGS.showHints),
    audioEnabled: toBool(source.audioEnabled, DEFAULT_SETTINGS.audioEnabled),
    variantTolerance: toBool(source.variantTolerance, DEFAULT_SETTINGS.variantTolerance),
    typoTolerance: toBool(source.typoTolerance, DEFAULT_SETTINGS.typoTolerance),
    direction: pick(source.direction, ALLOWED_DIRECTIONS, DEFAULT_SETTINGS.direction),
    answerMode: pick(source.answerMode, ALLOWED_ANSWER_MODES, DEFAULT_SETTINGS.answerMode),
    theme: pick(source.theme, ALLOWED_THEMES, DEFAULT_SETTINGS.theme),
    textSize: pick(source.textSize, ALLOWED_TEXT_SIZES, DEFAULT_SETTINGS.textSize),
    reduceMotion: toBool(source.reduceMotion, DEFAULT_SETTINGS.reduceMotion),
    sentenceExercises: toBool(source.sentenceExercises, DEFAULT_SETTINGS.sentenceExercises),
  };
}

function normalizeDirections(raw) {
  const base = createDirectionStats();
  for (const direction of DIRECTIONS) {
    const value = raw?.[direction];
    if (!value || typeof value !== 'object') continue;
    const seen = toInt(value.seen, 0, 0, 1_000_000);
    base[direction] = {
      seen,
      correct: toInt(value.correct, 0, 0, seen),
    };
  }
  return base;
}

function normalizeReview(raw, fallbackWordId) {
  if (!raw || typeof raw !== 'object') return null;
  const wordId = typeof raw.wordId === 'string' && raw.wordId.trim() ? raw.wordId : fallbackWordId;
  if (!wordId || !isValidDateKey(raw.due) || !isValidDateKey(raw.firstSeenAt)) return null;
  const ease = Number.isFinite(Number(raw.ease))
    ? clamp(Number(raw.ease), MIN_EASE, MAX_EASE)
    : DEFAULT_EASE;
  return {
    wordId,
    direction: pick(raw.direction, DIRECTIONS, 'en-de'),
    ease: Math.round(ease * 100) / 100,
    interval: toInt(raw.interval, 0, 0, MAX_INTERVAL),
    due: raw.due,
    reps: toInt(raw.reps, 0, 0, 100_000),
    lapses: toInt(raw.lapses, 0, 0, 100_000),
    lastRating: pick(raw.lastRating, GRADES, null),
    mastery: Number.isFinite(Number(raw.mastery))
      ? Math.round(clamp(Number(raw.mastery), 0, 1) * 100) / 100
      : 0,
    firstSeenAt: raw.firstSeenAt,
    lastReviewedAt: isValidDateKey(raw.lastReviewedAt) ? raw.lastReviewedAt : null,
    directions: normalizeDirections(raw.directions),
  };
}

export function normalizeReviews(raw) {
  const result = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return result;
  for (const [key, value] of Object.entries(raw)) {
    const review = normalizeReview(value, key);
    if (review) result[review.wordId] = review;
  }
  return result;
}

export function normalizeActivity(raw) {
  const result = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return result;
  for (const [dateKey, value] of Object.entries(raw)) {
    if (!isValidDateKey(dateKey) || !value || typeof value !== 'object') continue;
    const answered = toInt(value.answered, 0, 0, 1_000_000);
    const correct = toInt(value.correct, 0, 0, answered);
    const seconds = toInt(value.seconds, 0, 0, 100_000_000);
    const sessions = toInt(value.sessions, 0, 0, 100_000);
    if (answered === 0 && seconds === 0 && sessions === 0) continue;
    result[dateKey] = { answered, correct, seconds, sessions };
  }
  return result;
}

export function normalizeCustomWords(raw) {
  if (!Array.isArray(raw)) return [];
  const result = [];
  const seenIds = new Set();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    const en = typeof item.en === 'string' ? item.en.normalize('NFC').replace(/\s+/g, ' ').trim() : '';
    const de = typeof item.de === 'string' ? item.de.normalize('NFC').replace(/\s+/g, ' ').trim() : '';
    if (!id || !en || !de || seenIds.has(id)) continue;
    seenIds.add(id);
    const topic =
      typeof item.topic === 'string' && item.topic.trim() ? item.topic.trim() : DEFAULT_TOPIC;
    const exampleEn = typeof item.exampleEn === 'string' ? item.exampleEn.trim() : '';
    const exampleDe = typeof item.exampleDe === 'string' ? item.exampleDe.trim() : '';
    result.push({
      id,
      en,
      de,
      topic,
      topics: [topic],
      exampleEn,
      exampleDe,
      mnemonic: typeof item.mnemonic === 'string' && item.mnemonic.trim() ? item.mnemonic.trim() : null,
      falseFriend: Boolean(item.falseFriend),
      confusables: Array.isArray(item.confusables)
        ? item.confusables.filter((value) => typeof value === 'string')
        : [],
      wordClass: typeof item.wordClass === 'string' ? item.wordClass : null,
      level: typeof item.level === 'string' ? item.level : null,
      source: 'custom',
    });
  }
  return result;
}

export function normalizeState(raw) {
  const defaults = createDefaultState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaults;
  const favorites = Array.isArray(raw.favorites)
    ? [...new Set(raw.favorites.filter((id) => typeof id === 'string' && id))]
    : [];
  const createdAt =
    raw.meta && typeof raw.meta.createdAt === 'string' && !Number.isNaN(Date.parse(raw.meta.createdAt))
      ? raw.meta.createdAt
      : defaults.meta.createdAt;
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: normalizeSettings(raw.settings),
    reviews: normalizeReviews(raw.reviews),
    activity: normalizeActivity(raw.activity),
    favorites,
    customWords: normalizeCustomWords(raw.customWords),
    meta: {
      onboarded: Boolean(raw.meta?.onboarded),
      createdAt,
    },
  };
}

/** Entfernt Lernstände, die zu keinem vorhandenen Wort mehr gehören. */
export function pruneStateToWords(state, words) {
  const ids = new Set((words || []).map((word) => word.id));
  const reviews = {};
  for (const [wordId, review] of Object.entries(state.reviews || {})) {
    if (ids.has(wordId)) reviews[wordId] = review;
  }
  return {
    ...state,
    reviews,
    favorites: (state.favorites || []).filter((id) => ids.has(id)),
  };
}

export function createBackup(state, now = new Date()) {
  return {
    app: APP_ID,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    settings: { ...state.settings },
    reviews: { ...state.reviews },
    activity: { ...state.activity },
    favorites: [...(state.favorites || [])],
    customWords: [...(state.customWords || [])],
    meta: { ...state.meta },
  };
}

/**
 * Prüft ein Wordwise-Backup. Gibt eine verständliche Fehlermeldung statt zu werfen.
 */
export function validateBackup(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, error: 'Die Datei enthält kein Wordwise-Backup.' };
  }
  if (data.app !== APP_ID) {
    return { ok: false, error: 'Das ist kein Wordwise-Backup (Kennung fehlt oder ist unbekannt).' };
  }
  if (data.schemaVersion !== SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Diese Backup-Version (${data.schemaVersion ?? 'unbekannt'}) wird nicht unterstützt. Erwartet wird Version ${SCHEMA_VERSION}.`,
    };
  }
  if (!data.settings || typeof data.settings !== 'object' || Array.isArray(data.settings)) {
    return { ok: false, error: 'Im Backup fehlen die Einstellungen.' };
  }
  if (!data.reviews || typeof data.reviews !== 'object' || Array.isArray(data.reviews)) {
    return { ok: false, error: 'Im Backup fehlt der Lernfortschritt.' };
  }
  return { ok: true, state: normalizeState(data) };
}

/**
 * Wendet eine Antwort auf den Zustand an (SRS + Tagesaktivität).
 * Rein und ohne Seiteneffekte; die View speichert das Ergebnis.
 */
export function applyAnswerToState(
  state,
  { wordId, direction, grade, today, seconds = 0 },
) {
  if (!isValidDateKey(today)) throw new RangeError(`Ungültiger Kalendertag: ${today}`);
  const previousReview = state.reviews?.[wordId] || null;
  const review = reviewWord(previousReview, grade, { wordId, direction, today });
  const reviews = { ...state.reviews, [wordId]: review };

  const previousActivity = state.activity?.[today] || {
    answered: 0,
    correct: 0,
    seconds: 0,
    sessions: 0,
  };
  const isCorrect = grade !== 'again';
  const activity = {
    ...state.activity,
    [today]: {
      ...previousActivity,
      answered: previousActivity.answered + 1,
      correct: previousActivity.correct + (isCorrect ? 1 : 0),
      seconds: previousActivity.seconds + Math.max(0, Math.round(Number(seconds) || 0)),
    },
  };
  return {
    state: { ...state, reviews, activity },
    previousReview,
    review,
  };
}

export function registerSessionFinished(state, today, extraSeconds = 0) {
  const previousActivity = state.activity?.[today] || {
    answered: 0,
    correct: 0,
    seconds: 0,
    sessions: 0,
  };
  return {
    ...state,
    activity: {
      ...state.activity,
      [today]: {
        ...previousActivity,
        seconds: previousActivity.seconds + Math.max(0, Math.round(Number(extraSeconds) || 0)),
        sessions: previousActivity.sessions + 1,
      },
    },
  };
}

export function dailyGoalProgress(state, today) {
  const answered = Number(state.activity?.[today]?.answered) || 0;
  const goal = Math.max(1, Number(state.settings?.dailyGoal) || 1);
  return {
    answered,
    goal,
    remaining: Math.max(0, goal - answered),
    ratio: Math.min(1, answered / goal),
    percent: Math.min(100, Math.round((answered / goal) * 100)),
    reached: answered >= goal,
  };
}

export function statusLabel(review) {
  return { new: 'Neu', learning: 'Im Lernen', solid: 'Gefestigt', mastered: 'Gemeistert' }[
    getStatus(review)
  ];
}

export function todayLocal(date = new Date()) {
  return toDateKey(date);
}

export { MASTERY_THRESHOLD };
