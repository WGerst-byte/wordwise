/**
 * Dünner localStorage-Wrapper. Fehler (z. B. voller Speicher, privater Modus)
 * werden abgefangen und an die UI zurückgemeldet, statt die App abzubrechen.
 */

import {
  SESSION_STORAGE_KEY,
  STORAGE_KEY,
  createDefaultState,
  normalizeState,
} from './core/state.js';

function resolveStorage(storage) {
  return storage || globalThis.localStorage;
}

/**
 * @returns {{state: object, isNew: boolean, error: string|null}}
 */
export function readState(storage = null) {
  try {
    const target = resolveStorage(storage);
    const raw = target.getItem(STORAGE_KEY);
    if (!raw) return { state: createDefaultState(), isNew: true, error: null };
    const parsed = JSON.parse(raw);
    return { state: normalizeState(parsed), isNew: false, error: null };
  } catch {
    try {
      const target = resolveStorage(storage);
      const corrupt = target.getItem(STORAGE_KEY);
      if (corrupt) target.setItem(`${STORAGE_KEY}.corrupt`, corrupt);
    } catch {
      // Auch das Sichern der beschädigten Daten darf die App nicht stoppen.
    }
    return {
      state: createDefaultState(),
      isNew: true,
      error: 'Die lokalen Daten konnten nicht gelesen werden. Es wurde sicher neu gestartet.',
    };
  }
}

export function writeState(state, storage = null) {
  try {
    const target = resolveStorage(storage);
    target.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearStoredState(storage = null) {
  try {
    resolveStorage(storage).removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function readSession(storage = null) {
  try {
    const raw = resolveStorage(storage).getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw);
    if (
      !session ||
      typeof session !== 'object' ||
      session.status !== 'active' ||
      !Array.isArray(session.queue) ||
      !Number.isInteger(session.currentIndex) ||
      session.currentIndex < 0 ||
      session.currentIndex >= session.queue.length
    ) {
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function writeSession(session, storage = null) {
  try {
    const target = resolveStorage(storage);
    if (!session) {
      target.removeItem(SESSION_STORAGE_KEY);
      return true;
    }
    target.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    return true;
  } catch {
    return false;
  }
}

export function clearSession(storage = null) {
  return writeSession(null, storage);
}
