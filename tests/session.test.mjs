import test from 'node:test';
import assert from 'node:assert/strict';

import { getSessionProgress } from '../js/session.js';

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
