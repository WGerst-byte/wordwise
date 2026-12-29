/**
 * Adaptive Auswahl und Übungsaufbau.
 *
 * Leitideen:
 *  - Fällige Karten haben Vorrang, werden aber thematisch durchmischt.
 *  - Neue Wörter werden nur im Tagesrahmen eingeführt und mit Wiederholungen
 *    gemischt – nie als reine Liste.
 *  - Die Richtung wechselt je nach Übungserfahrung; erkannt wird zuerst,
 *    abgerufen (DE→EN) danach.
 *  - Multiple Choice bleibt für neue/unsichere Wörter; Schreiben kommt mit
 *    wachsender Sicherheit hinzu. Der Modus ist in den Einstellungen wählbar.
 *  - Alle Zufallsentscheidungen sind über `random` injizierbar und damit testbar.
 */

import { addDays, diffDays } from './dates.js';
import {
  DIRECTIONS,
  countIntroducedOn,
  createDirectionStats,
  isDue,
} from './srs.js';
import {
  expandAliases,
  getAcceptedAnswers,
  getExpectedAnswer,
  looseForms,
  normalizeText,
} from './matching.js';

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function safeRandom(random) {
  const value = Number(random());
  if (!Number.isFinite(value)) return 0;
  return clamp(value, 0, 0.999999999);
}

export function shuffleCopy(list, random = Math.random) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(safeRandom(random) * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Kartenzahl einer Einheit, abgeleitet aus der gewünschten Dauer. */
export function sessionCardLimit(settings = {}) {
  const minutes = Number(settings.sessionMinutes) || 10;
  return clamp(Math.round(minutes * 1.2), 4, 30);
}

/**
 * Wählt die Übungsrichtung.
 * Bei „mixed“ wird zuerst erkannt (EN→DE); danach wird die Richtung mit
 * weniger Erfahrung bzw. schwächerer Trefferquote bevorzugt.
 */
export function selectDirection(review, preference = 'mixed') {
  if (preference === 'en-de' || preference === 'de-en') return preference;
  if (!review || !review.firstSeenAt) return 'en-de';

  const stats = review.directions || createDirectionStats();
  const recognition = stats['en-de'] || { seen: 0, correct: 0 };
  const production = stats['de-en'] || { seen: 0, correct: 0 };
  if (recognition.seen !== production.seen) {
    return recognition.seen < production.seen ? 'en-de' : 'de-en';
  }

  const recognitionRate = (recognition.correct + 0.5) / (recognition.seen + 1);
  const productionRate = (production.correct + 0.5) / (production.seen + 1);
  if (Math.abs(recognitionRate - productionRate) > 0.02) {
    return recognitionRate < productionRate ? 'en-de' : 'de-en';
  }
  return review.direction === 'en-de' ? 'de-en' : 'en-de';
}

/**
 * Wählt zwischen Multiple Choice und Schreiben.
 * Neue Wörter und die erste Begegnung in einer Richtung bleiben Multiple Choice.
 */
export function chooseExercise({ review, direction, settings = {}, random = Math.random }) {
  const mode = settings.answerMode || 'mixed';
  if (mode === 'choice' || mode === 'typing') return mode;
  if (!review || !review.firstSeenAt) return 'choice';
  const directionSeen = Number(review.directions?.[direction]?.seen) || 0;
  if (directionSeen === 0) return 'choice';
  const mastery = clamp(Number(review.mastery) || 0, 0, 1);
  const typingChance =
    direction === 'en-de' ? 0.32 + mastery * 0.38 : 0.52 + mastery * 0.38;
  return safeRandom(random) < Math.min(0.86, typingChance) ? 'typing' : 'choice';
}

/** Mischt thematisch: bevorzugt beim nächsten Schritt ein anderes Thema. */
function interleaveByTopic(sortedItems) {
  const remaining = [...sortedItems];
  const result = [];
  let lastTopic = null;
  while (remaining.length > 0) {
    let index = remaining.findIndex((item) => item.topic !== lastTopic);
    if (index < 0) index = 0;
    const [next] = remaining.splice(index, 1);
    result.push(next);
    lastTopic = next.topic;
  }
  return result;
}

/**
 * Wählt `count` Einträge reihum über die vorhandenen Themen aus. So besteht
 * schon die erste Lektion aus einer Mischung und nicht aus einem einzigen
 * Themenblock. Innerhalb eines Themas bleibt die Quellreihenfolge erhalten.
 */
function pickDiverseByTopic(sortedItems, count) {
  if (count <= 0) return [];
  const topicQueues = new Map();
  for (const item of sortedItems) {
    const topic = item.word.topic;
    if (!topicQueues.has(topic)) topicQueues.set(topic, []);
    topicQueues.get(topic).push(item);
  }
  const queues = [...topicQueues.values()];
  const result = [];
  let round = 0;
  while (result.length < count) {
    let addedInRound = false;
    for (const queue of queues) {
      if (result.length >= count) break;
      if (round < queue.length) {
        result.push(queue[round]);
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
    round += 1;
  }
  return result;
}

/** Proportionale Mischung zweier Listen, die ihre interne Reihenfolge wahrt. */
function mixProportionally(first, second) {
  const result = [];
  let i = 0;
  let j = 0;
  while (i < first.length || j < second.length) {
    if (
      j >= second.length ||
      (i < first.length && i * second.length <= j * first.length)
    ) {
      result.push(first[i]);
      i += 1;
    } else {
      result.push(second[j]);
      j += 1;
    }
  }
  return result;
}

/** Tauscht einzelne Einträge, damit nicht zweimal dasselbe Thema folgt. */
function smoothTopicAdjacency(items) {
  const result = [...items];
  for (let i = 1; i < result.length; i += 1) {
    if (result[i].topic !== result[i - 1].topic) continue;
    const swapIndex = result.findIndex(
      (candidate, index) =>
        index > i &&
        candidate.topic !== result[i - 1].topic &&
        (index + 1 >= result.length || result[index + 1].topic !== result[i].topic),
    );
    if (swapIndex > i) {
      [result[i], result[swapIndex]] = [result[swapIndex], result[i]];
    }
  }
  return result;
}

/**
 * Plant eine Lerneinheit.
 *
 * @param {object} input
 * @param {object[]} input.words alle Wörter (Startwortschatz + eigene)
 * @param {Record<string, object>} input.reviews
 * @param {object} input.settings
 * @param {string} input.today Kalendertag YYYY-MM-DD
 * @param {() => number} [input.random]
 */
export function buildSession({ words, reviews = {}, settings = {}, today, random = Math.random }) {
  if (!Array.isArray(words)) throw new TypeError('words muss ein Array sein.');
  if (typeof today !== 'string') throw new TypeError('today fehlt.');

  const limit = sessionCardLimit(settings);
  const preference = settings.direction || 'mixed';
  const newWordsPerDay = Math.max(0, Math.floor(Number(settings.newWordsPerDay) || 0));
  const introducedToday = countIntroducedOn(reviews, today);
  const newAllowance = Math.max(0, newWordsPerDay - introducedToday);

  const wrapped = words.map((word, order) => ({ word, order, review: reviews[word.id] || null }));

  const duePool = wrapped
    .filter((entry) => isDue(entry.review, today))
    .sort((a, b) => {
      if (a.review.due !== b.review.due) return a.review.due < b.review.due ? -1 : 1;
      const masteryA = Number(a.review.mastery) || 0;
      const masteryB = Number(b.review.mastery) || 0;
      if (masteryA !== masteryB) return masteryA - masteryB;
      return a.order - b.order;
    });

  const unseenPool = wrapped
    .filter((entry) => !entry.review || !entry.review.firstSeenAt)
    .sort((a, b) => a.order - b.order);

  // Fällige Wiederholungen zuerst. Nur freie Plätze werden mit neuen Wörtern
  // gefüllt – so bleibt der Rückstand überschaubar und das Tageskontingent wird
  // nie überschritten.
  const dueTake = Math.min(duePool.length, limit);
  const remainingSlots = limit - dueTake;
  const newTake = Math.min(unseenPool.length, newAllowance, remainingSlots);

  const selectedDue = duePool.slice(0, dueTake).map((entry) => ({
    word: entry.word,
    order: entry.order,
    review: entry.review,
    isNew: false,
    reason: 'due',
    overdueDays: Math.max(0, diffDays(entry.review.due, today)),
  }));
  const selectedNew = pickDiverseByTopic(unseenPool, newTake).map((entry) => ({
    word: entry.word,
    order: entry.order,
    review: null,
    isNew: true,
    reason: 'new',
    overdueDays: 0,
  }));

  const dueInterleaved = interleaveByTopic(selectedDue);
  const newInterleaved = interleaveByTopic(selectedNew);
  const mixed = smoothTopicAdjacency(mixProportionally(dueInterleaved, newInterleaved));

  const items = mixed.map((entry) => ({
    wordId: entry.word.id,
    direction: selectDirection(entry.review, preference),
    isNew: entry.isNew,
    reason: entry.reason,
    topic: entry.word.topic,
    overdueDays: entry.overdueDays,
  }));

  return {
    items,
    meta: {
      limit,
      dueAvailable: duePool.length,
      dueSelected: dueTake,
      unseenAvailable: unseenPool.length,
      newAllowance,
      newSelected: newTake,
      introducedToday,
      newWordsPerDay,
    },
  };
}

/**
 * Fügt eine nicht gewusste Karte später erneut in die Warteschlange ein.
 * Die Funktion gibt eine neue Liste zurück und verändert die Eingabe nicht.
 */
export function requeueAfterMiss(queue, currentIndex, item, { gap = 3 } = {}) {
  const remaining = queue.slice(currentIndex + 1);
  const insertAt = Math.min(Math.max(0, Math.floor(gap)), remaining.length);
  const retry = {
    ...item,
    retryCount: (Number(item.retryCount) || 0) + 1,
    isRetry: true,
  };
  return [
    ...queue.slice(0, currentIndex + 1),
    ...remaining.slice(0, insertAt),
    retry,
    ...remaining.slice(insertAt),
  ];
}

function conflictsWithAccepted(candidateRaw, acceptedLooseKeys) {
  for (const alias of expandAliases(candidateRaw)) {
    for (const form of looseForms(alias)) {
      if (acceptedLooseKeys.has(form)) return true;
    }
  }
  return false;
}

/**
 * Baut vier Antwortmöglichkeiten für Multiple Choice.
 * Falsche Optionen sind garantiert keine gültigen Alternativübersetzungen.
 * Bevorzugt werden zwei Ablenker aus demselben Thema, danach andere Themen.
 */
export function buildOptions({ word, direction, words, count = 4, random = Math.random, lexicon = null }) {
  if (!word) throw new TypeError('word fehlt.');
  if (!DIRECTIONS.includes(direction)) throw new TypeError(`Unbekannte Richtung: ${direction}`);
  const optionCount = clamp(Math.floor(Number(count) || 4), 2, 6);
  const correctText = getExpectedAnswer(word, direction);
  const acceptedRaw = getAcceptedAnswers(word, direction, words, lexicon);
  const acceptedLooseKeys = new Set();
  for (const raw of acceptedRaw) {
    for (const alias of expandAliases(raw)) {
      for (const form of looseForms(alias)) acceptedLooseKeys.add(form);
      // Ein fehlender Apostroph ist verzeihlich („its“ für „it’s“).
      if (alias.includes("'")) {
        for (const form of looseForms(alias.replaceAll("'", ''))) acceptedLooseKeys.add(form);
      }
    }
  }

  const seenTexts = new Set([normalizeText(correctText)]);
  const candidates = [];
  for (const candidate of words) {
    if (!candidate || candidate.id === word.id) continue;
    const raw = direction === 'en-de' ? candidate.de : candidate.en;
    const key = normalizeText(raw);
    if (!key || seenTexts.has(key)) continue;
    if (conflictsWithAccepted(raw, acceptedLooseKeys)) continue;
    seenTexts.add(key);
    candidates.push({ id: candidate.id, text: raw, topic: candidate.topic });
  }

  const distractorCount = optionCount - 1;
  const sameTopic = shuffleCopy(
    candidates.filter((candidate) => candidate.topic === word.topic),
    random,
  );
  const otherTopics = shuffleCopy(
    candidates.filter((candidate) => candidate.topic !== word.topic),
    random,
  );
  const chosen = [];
  const chosenIds = new Set();
  const addFrom = (pool, maxTotal) => {
    for (const candidate of pool) {
      if (chosen.length >= maxTotal) break;
      if (chosenIds.has(candidate.id)) continue;
      chosenIds.add(candidate.id);
      chosen.push(candidate);
    }
  };
  addFrom(sameTopic, Math.min(distractorCount, Math.ceil(distractorCount / 2)));
  addFrom(otherTopics, distractorCount);
  addFrom(sameTopic, distractorCount);
  addFrom(otherTopics, distractorCount);

  const options = [
    { text: correctText, isCorrect: true },
    ...chosen.slice(0, distractorCount).map((candidate) => ({
      text: candidate.text,
      isCorrect: false,
    })),
  ];
  return shuffleCopy(options, random);
}

/** Nützliche Kennzahl für Fortschritt und Abschlussbildschirm. */
export function nextReviewSummary(reviews, today, wordCount) {
  let nextDue = null;
  let learned = 0;
  for (const review of Object.values(reviews || {})) {
    if (!review?.firstSeenAt) continue;
    learned += 1;
    if (review.due > today && (nextDue === null || review.due < nextDue)) nextDue = review.due;
  }
  return {
    learned,
    remaining: Math.max(0, wordCount - learned),
    nextDue,
    tomorrow: addDays(today, 1),
  };
}
