/**
 * Ablauf einer Lerneinheit (ohne DOM): Frage vorbereiten, Antwort auswerten,
 * SRS/Activity fortschreiben, Fehler erneut einplanen, Abschluss erfassen.
 *
 * Die Session ist ein serialisierbares Objekt und wird von der App im
 * localStorage gespeichert, damit eine angefangene Einheit nicht verloren geht.
 */

import { DIRECTIONS } from './core/srs.js';
import {
  buildOptions,
  chooseExercise,
  requeueAfterMiss,
} from './core/selection.js';
import { buildCloze } from './core/cloze.js';
import { checkAnswer, getAcceptedAnswers, getExpectedAnswer } from './core/matching.js';
import {
  applyAnswerToState,
  registerSessionFinished,
} from './core/state.js';
import { reviewWord } from './core/srs.js';

export function createSessionFromPlan(plan, today, now = Date.now()) {
  return {
    id: `s-${now}`,
    status: 'active',
    dayKey: today,
    queue: plan.items.map((item) => ({
      ...item,
      retryCount: 0,
      exercise: null,
      options: null,
      hintUsed: false,
    })),
    currentIndex: 0,
    totalInitial: plan.items.length,
    firstTryAttempts: 0,
    firstTryCorrect: 0,
    answers: 0,
    newLearned: [],
    startedAt: now,
    lastTick: now,
    phase: 'question',
    feedback: null,
  };
}

/**
 * Sichtbarer Fortschritt einer Einheit. Gezählt werden bearbeitete Karten in
 * der aktuellen Warteschlange – inklusive Wiederholungen, die nach einem
 * Fehlversuch hinten angehängt wurden. So steht die Anzeige nie auf 100 %,
 * solange noch eine Karte zu bearbeiten ist.
 */
export function getSessionProgress(session) {
  const total = Array.isArray(session?.queue) ? session.queue.length : 0;
  const currentIndex = Math.max(0, Math.min(total, Number(session?.currentIndex) || 0));
  const completed = Math.min(total, currentIndex + (session?.phase === 'feedback' ? 1 : 0));
  return {
    completed,
    total,
    remaining: Math.max(0, total - completed),
    percent: total > 0 ? Math.round((completed / total) * 100) : 0,
  };
}

/**
 * Stellt sicher, dass die aktuelle Karte Übungsform und Optionen hat.
 * Mutiert die Session (die App speichert sie danach).
 */
export function ensureCurrentExercise(session, { state, words, lexicon = null, random = Math.random }) {
  if (!session || session.status !== 'active') return session;
  const item = session.queue[session.currentIndex];
  if (!item) return session;
  if (item.exercise === 'choice' || item.exercise === 'typing' || item.exercise === 'cloze') return session;
  const word = words.find((candidate) => candidate.id === item.wordId);
  if (!word) return session;
  const review = state.reviews?.[item.wordId] || null;
  let exercise = chooseExercise({
    review,
    direction: item.direction,
    settings: state.settings,
    random,
  });
  // Aus einer Schreibaufgabe kann gelegentlich eine Satzaufgabe werden – aber
  // nur für bereits bekannte Wörter, nicht für den ersten Kontakt und nicht
  // im reinen Auswahlmodus. So bleibt die erste Begegnung geschützt.
  if (
    exercise === 'typing' &&
    state.settings?.sentenceExercises !== false &&
    (Number(item.retryCount) || 0) === 0 &&
    review?.firstSeenAt &&
    buildCloze(word) &&
    Number(random()) < 0.4
  ) {
    exercise = 'cloze';
    item.direction = 'de-en';
  }
  item.exercise = exercise;
  item.hintUsed = false;
  item.options =
    exercise === 'choice'
      ? buildOptions({
          word,
          direction: item.direction,
          words,
          count: 4,
          random,
          lexicon,
        })
      : null;
  return session;
}

function currentWordAndItem(session, words) {
  const item = session?.queue?.[session.currentIndex];
  if (!item) return { item: null, word: null };
  const word = words.find((candidate) => candidate.id === item.wordId) || null;
  return { item, word };
}

/**
 * Wertet die aktuelle Antwort aus und schreibt den Lernstand fort.
 * Gibt `{ state, feedback }` zurück; die Session wird mutiert.
 * Bei Eingabefehlern (leere Antwort) kommt `{ error }` ohne Zustandsänderung.
 */
export function submitAnswer({
  session,
  state,
  input = '',
  optionIndex = null,
  reveal = false,
  today,
  words,
  lexicon = null,
  now = Date.now(),
}) {
  ensureCurrentExercise(session, { state, words, lexicon });
  const { item, word } = currentWordAndItem(session, words);
  if (!item || !word) return { error: 'Diese Karte ist nicht mehr verfügbar.' };
  if (session.phase !== 'question') return { error: 'Diese Antwort wurde bereits geprüft.' };

  const expected = getExpectedAnswer(word, item.direction);
  let result;

  if (reveal) {
    // Wer nicht weiterweiß, darf die Lösung aufdecken. Das zählt bewusst als
    // „noch nicht gewusst“ und plant die Karte für dieselbe Runde neu ein.
    result = {
      status: 'incorrect',
      reason: 'revealed',
      expected,
      accepted: getAcceptedAnswers(word, item.direction, words, lexicon),
      matched: null,
      input: '',
    };
    input = '';
    optionIndex = null;
  } else if (item.exercise === 'choice') {
    if (!Number.isInteger(optionIndex) || !item.options?.[optionIndex]) {
      return { error: 'Bitte wähle eine Antwort aus.' };
    }
    const selected = item.options[optionIndex];
    if (selected.isCorrect) {
      result = {
        status: 'correct',
        reason: 'exact',
        expected,
        accepted: [expected],
        matched: expected,
        input: selected.text,
      };
    } else {
      const checked = checkAnswer(selected.text, word, item.direction, words, {
        lexicon,
        variantTolerance: state.settings.variantTolerance,
        typoTolerance: state.settings.typoTolerance,
      });
      result = {
        ...checked,
        status: 'incorrect',
        reason: checked.reason === 'empty' ? 'mismatch' : checked.reason,
        matched: null,
        input: selected.text,
      };
    }
    input = selected.text;
  } else {
    const raw = String(input ?? '').trim();
    if (!raw) return { error: 'Bitte gib eine Antwort ein.' };
    result = checkAnswer(raw, word, item.direction, words, {
      lexicon,
      variantTolerance: state.settings.variantTolerance,
      typoTolerance: state.settings.typoTolerance,
    });
    input = raw;
  }

  const grade =
    result.status === 'incorrect'
      ? 'again'
      : result.status === 'almost' || item.hintUsed
        ? 'hard'
        : 'good';
  const elapsedSeconds = Math.min(600, Math.max(0, (now - (session.lastTick || now)) / 1000));
  const applied = applyAnswerToState(state, {
    wordId: item.wordId,
    direction: item.direction,
    grade,
    today,
    seconds: elapsedSeconds,
  });
  const nextState = applied.state;
  const wasNew = !applied.previousReview?.firstSeenAt;
  const isFirstAttempt = (Number(item.retryCount) || 0) === 0;

  if (isFirstAttempt) {
    session.firstTryAttempts = (Number(session.firstTryAttempts) || 0) + 1;
    if (result.status !== 'incorrect') {
      session.firstTryCorrect = (Number(session.firstTryCorrect) || 0) + 1;
    }
  }
  if (wasNew && !session.newLearned.includes(item.wordId)) {
    session.newLearned.push(item.wordId);
  }
  session.answers = (Number(session.answers) || 0) + 1;

  let requeued = false;
  if (result.status === 'incorrect' && (Number(item.retryCount) || 0) < 1) {
    // Beim erneuten Versuch darf die Übungsform neu gewählt werden.
    const retrySeed = { ...item, exercise: null, options: null, hintUsed: false };
    session.queue = requeueAfterMiss(session.queue, session.currentIndex, retrySeed, { gap: 3 });
    requeued = true;
  }

  const feedback = {
    wordId: item.wordId,
    direction: item.direction,
    exercise: item.exercise,
    status: result.status,
    reason: result.reason,
    expected,
    accepted: result.accepted || [expected],
    matched: result.matched || null,
    input,
    grade,
    hintUsed: Boolean(item.hintUsed),
    selectedIndex: optionIndex,
    retryCount: Number(item.retryCount) || 0,
    isFirstAttempt,
    wasNew,
    revealed: Boolean(reveal),
    requeued,
    easyApplied: false,
    previousReview: applied.previousReview,
    gradedToday: today,
  };
  session.phase = 'feedback';
  session.feedback = feedback;
  session.lastTick = now;

  return { state: nextState, feedback };
}

/**
 * Übernimmt die freiwillige Bewertung „Leicht“ für eine gerade richtig
 * beantwortete Karte. Aktivität und Tageszähler bleiben unverändert.
 */
export function applyEasyGrade({ session, state }) {
  const feedback = session?.feedback;
  if (!feedback || feedback.grade !== 'good' || feedback.status !== 'correct' || feedback.hintUsed) {
    return { state, changed: false };
  }
  const review = reviewWord(feedback.previousReview, 'easy', {
    wordId: feedback.wordId,
    today: feedback.gradedToday,
    direction: feedback.direction,
  });
  feedback.grade = 'easy';
  feedback.easyApplied = true;
  return {
    state: { ...state, reviews: { ...state.reviews, [feedback.wordId]: review } },
    changed: true,
  };
}

/** Wechselt zur nächsten Karte oder schließt die Einheit ab. */
export function advanceSession({ session, state, today, now = Date.now() }) {
  if (!session || session.status !== 'active' || session.phase !== 'feedback') {
    return { state, completed: false };
  }
  session.currentIndex += 1;
  session.phase = 'question';
  session.feedback = null;
  session.lastTick = now;
  if (session.currentIndex >= session.queue.length) {
    session.status = 'done';
    session.completedAt = now;
    return { state: registerSessionFinished(state, today, 0), completed: true };
  }
  return { state, completed: false };
}

/**
 * Prüft, ob eine gespeicherte Session weiterverwendet werden darf.
 * Tageswechsel, abgeschlossene Einheiten und fehlende Wörter werden verworfen.
 */
export function isResumableSession(session, { today, wordIds }) {
  if (!session || typeof session !== 'object') return false;
  if (session.status !== 'active' || session.dayKey !== today) return false;
  if (!Array.isArray(session.queue) || session.queue.length === 0) return false;
  if (!Number.isInteger(session.currentIndex) || session.currentIndex < 0) return false;
  if (session.currentIndex >= session.queue.length) return false;
  if (session.phase !== 'question' && session.phase !== 'feedback') return false;
  if (session.phase === 'feedback' && !session.feedback) return false;
  const validDirections = new Set(DIRECTIONS);
  for (const item of session.queue) {
    if (!item || typeof item.wordId !== 'string' || !wordIds.has(item.wordId)) return false;
    if (!validDirections.has(item.direction)) return false;
  }
  return true;
}

/** Kompakte Auswertung für den Abschlussbildschirm. */
export function summarizeSession(session, now = Date.now()) {
  const attempted = Number(session.firstTryAttempts) || 0;
  const correct = Number(session.firstTryCorrect) || 0;
  return {
    total: session.totalInitial,
    firstTryAttempts: attempted,
    firstTryCorrect: correct,
    firstTryPercent: attempted > 0 ? Math.round((correct / attempted) * 100) : 0,
    answers: session.answers,
    newLearned: session.newLearned.length,
    durationSeconds: Math.max(0, Math.round(((session.completedAt || now) - session.startedAt) / 1000)),
  };
}
