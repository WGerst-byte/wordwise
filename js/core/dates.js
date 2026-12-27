/**
 * Datumshelfer für lokale Kalendertage (YYYY-MM-DD).
 *
 * Alle geplanten Wiederholungen werden bewusst als lokaler Kalendertag
 * gespeichert – nicht als UTC-Zeitstempel. So erscheint eine Karte nicht
 * wegen einer Zeitzonenverschiebung am falschen Tag.
 */

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function toDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isValidDateKey(value) {
  if (typeof value !== 'string' || !DATE_KEY_PATTERN.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day, 12);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

/** Liefert ein lokales Datum zur Mittagszeit (DST-sicher für Tagesarithmetik). */
export function parseDateKey(dateKey) {
  if (!isValidDateKey(dateKey)) {
    throw new RangeError(`Ungültiger Kalendertag: ${dateKey}`);
  }
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

export function addDays(dateKey, amount) {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + amount);
  return toDateKey(date);
}

/** Ganzzahlige Kalendertage von `fromKey` bis `toKey` (positiv = Zukunft). */
export function diffDays(fromKey, toKey) {
  const from = parseDateKey(fromKey);
  const to = parseDateKey(toKey);
  const fromUtc = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const toUtc = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

export function formatDateDe(dateKey, options = {}) {
  const { weekday = false, year = false } = options;
  return new Intl.DateTimeFormat('de-DE', {
    ...(weekday ? { weekday: 'short' } : {}),
    day: 'numeric',
    month: 'long',
    ...(year ? { year: 'numeric' } : {}),
  }).format(parseDateKey(dateKey));
}

export function formatShortDateDe(dateKey) {
  return new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: '2-digit',
  }).format(parseDateKey(dateKey));
}

export function relativeDayLabel(dateKey, today) {
  const delta = diffDays(today, dateKey);
  if (delta === 0) return 'heute';
  if (delta === 1) return 'morgen';
  if (delta === -1) return 'gestern';
  if (delta > 1) return `in ${delta} Tagen`;
  return `vor ${Math.abs(delta)} Tagen`;
}

export function weekdayShortDe(dateKey) {
  return new Intl.DateTimeFormat('de-DE', { weekday: 'short' })
    .format(parseDateKey(dateKey))
    .replace('.', '');
}
