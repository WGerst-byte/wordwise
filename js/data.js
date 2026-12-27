/**
 * Zugriff auf den eingebetteten Wortschatz und die eigenen Wörter.
 * Der Startwortschatz wird als EN-Modul geladen – das funktioniert offline
 * und auf jedem statischen HTTP-Server (lokal oder GitHub Pages).
 */

import VOCAB from '../data/vocab.js';

export const DECK = VOCAB;
export const BASE_WORDS = VOCAB.words;
export const TOPICS = VOCAB.topics;
export const META = VOCAB.meta;
export const BASE_WORD_COUNT = BASE_WORDS.length;

export const TOPIC_BY_NAME = new Map(TOPICS.map((topic) => [topic.name, topic]));

export function getAllWords(state = null) {
  const custom = state?.customWords;
  if (!Array.isArray(custom) || custom.length === 0) return BASE_WORDS;
  return [...BASE_WORDS, ...custom];
}

export function createWordLookup(words) {
  return new Map(words.map((word) => [word.id, word]));
}

export function getTopicByName(name) {
  return (
    TOPIC_BY_NAME.get(name) || {
      id: 'custom',
      name: name || 'Eigene Wörter',
      description: 'Deine eigenen Wörter',
      wordCount: 0,
    }
  );
}

export function getTopicWords(topicName, words) {
  return words.filter((word) => word.topic === topicName);
}

/** Tages-Thema: deterministic, ohne Zufall – jeden Tag ein anderes Thema. */
export function getDailyTopic(today) {
  const digits = Number(String(today).replace(/\D/g, '')) || 0;
  return TOPICS[digits % TOPICS.length];
}

/** Liefert zu Verwechslungswörtern die passenden Einträge für Hinweise. */
export function getConfusableEntries(word, words) {
  if (!word?.confusables?.length && !word?.confusableIds?.length) return [];
  const result = [];
  const seen = new Set();
  // Bevorzugt exakte IDs: So bleibt bei gleicher englischer Form (listen –
  // hören/zuhören) die im Datensatz gemeinte Karte eindeutig.
  if (Array.isArray(word.confusableIds) && word.confusableIds.length > 0) {
    for (const id of word.confusableIds) {
      if (seen.has(id)) continue;
      const match = words.find((candidate) => candidate.id === id);
      if (match) {
        seen.add(id);
        result.push(match);
      }
    }
    return result;
  }
  for (const target of word.confusables || []) {
    if (seen.has(target)) continue;
    const match = words.find(
      (candidate) =>
        candidate.en === target &&
        !(candidate.id === word.id && candidate.de === word.de),
    );
    if (match) {
      seen.add(target);
      result.push(match);
    }
  }
  return result;
}

/** Themen mit mindestens einem eigenen Wort (für Filter). */
export function getTopicsForWords(words) {
  const names = new Set(words.map((word) => word.topic));
  const known = TOPICS.filter((topic) => names.has(topic.name));
  const customNames = [...names].filter((name) => !TOPIC_BY_NAME.has(name));
  return [
    ...known,
    ...customNames.sort((a, b) => a.localeCompare(b, 'de')).map((name) => ({
      id: 'custom',
      name,
      description: 'Eigene Wörter',
      wordCount: 0,
    })),
  ];
}

export function getTopicWordCount(topicName, words) {
  let count = 0;
  for (const word of words) if (word.topic === topicName) count += 1;
  return count;
}

export function countByStatus(words, reviews) {
  const counts = { new: 0, learning: 0, solid: 0, mastered: 0 };
  for (const word of words) {
    const review = reviews[word.id];
    if (!review?.firstSeenAt) counts.new += 1;
    else if (review.mastery >= 0.8) counts.mastered += 1;
    else if (review.mastery >= 0.45) counts.solid += 1;
    else counts.learning += 1;
  }
  return counts;
}
