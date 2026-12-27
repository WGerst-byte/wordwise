/**
 * Import von Markdown- und CSV-Wortlisten sowie Zusammenführung mit dem Deck.
 * Reine Funktionen ohne DOM – dadurch leicht testbar und im Browser wie in Node nutzbar.
 */

import { normalizeSpaces, normalizeText } from './matching.js';

export const DEFAULT_TOPIC = 'Eigene Wörter';
export const FIELD_LIMITS = Object.freeze({
  en: 160,
  de: 200,
  topic: 80,
  exampleEn: 500,
  exampleDe: 500,
});

function cleanField(value) {
  return normalizeSpaces(String(value ?? '').replace(/\u0000/g, ''));
}

/** Entfernt Diakritika und Trennzeichen für den Kopfzeilenvergleich. */
function headerKey(value) {
  return cleanField(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[\s_.-]/g, '');
}

const HEADER_ALIASES = new Map([
  ['en', 'en'],
  ['englisch', 'en'],
  ['english', 'en'],
  ['wort', 'en'],
  ['vokabel', 'en'],
  ['begriff', 'en'],
  ['de', 'de'],
  ['deutsch', 'de'],
  ['german', 'de'],
  ['ubersetzung', 'de'],
  ['uebersetzung', 'de'],
  ['bedeutung', 'de'],
  ['translation', 'de'],
  ['topic', 'topic'],
  ['thema', 'topic'],
  ['kategorie', 'topic'],
  ['category', 'topic'],
  ['bereich', 'topic'],
  ['exampleen', 'exampleEn'],
  ['beispielen', 'exampleEn'],
  ['beispielsatzenglisch', 'exampleEn'],
  ['beispielsatzenglish', 'exampleEn'],
  ['beispielenglisch', 'exampleEn'],
  ['englischbeispiel', 'exampleEn'],
  ['satzenglisch', 'exampleEn'],
  ['examplede', 'exampleDe'],
  ['beispielde', 'exampleDe'],
  ['beispielsatzdeutsch', 'exampleDe'],
  ['beispielsatzde', 'exampleDe'],
  ['beispieldeutsch', 'exampleDe'],
  ['deutschbeispiel', 'exampleDe'],
  ['satzdeutsch', 'exampleDe'],
]);

function mapHeaderCell(value) {
  return HEADER_ALIASES.get(headerKey(value)) || null;
}

function parseCsvRows(text, delimiter) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  let line = 1;
  let rowStartLine = 1;
  let i = 0;

  const finishRow = () => {
    if (row.length > 0 || cell.length > 0) {
      row.push(cell);
      rows.push({ cells: row, line: rowStartLine });
    }
    row = [];
    cell = '';
  };

  while (i < text.length) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      if (char === '\n') line += 1;
      cell += char;
      i += 1;
      continue;
    }
    if (char === '"' && cell.trim() === '') {
      inQuotes = true;
      cell = '';
      i += 1;
      continue;
    }
    if (char === delimiter) {
      row.push(cell);
      cell = '';
      i += 1;
      continue;
    }
    if (char === '\r' || char === '\n') {
      if (char === '\r' && text[i + 1] === '\n') i += 1;
      finishRow();
      line += 1;
      rowStartLine = line;
      i += 1;
      continue;
    }
    cell += char;
    i += 1;
  }
  if (inQuotes) {
    rows.push({ cells: ['__UNTERMINATED_QUOTE__'], line: rowStartLine });
    return rows;
  }
  finishRow();
  return rows;
}

function detectDelimiter(firstLine) {
  const counts = { '\t': 0, ';': 0, ',': 0 };
  let inQuotes = false;
  for (let i = 0; i < firstLine.length; i += 1) {
    const char = firstLine[i];
    if (char === '"') {
      if (inQuotes && firstLine[i + 1] === '"') i += 1;
      else inQuotes = !inQuotes;
    } else if (!inQuotes && Object.hasOwn(counts, char)) {
      counts[char] += 1;
    }
  }
  let best = ',';
  let bestCount = 0;
  for (const delimiter of ['\t', ';', ',']) {
    if (counts[delimiter] > bestCount) {
      best = delimiter;
      bestCount = counts[delimiter];
    }
  }
  return bestCount > 0 ? best : ',';
}

function addFieldError(errors, line, message) {
  errors.push({ line, message });
}

function normalizeEntry(raw, topic, line, errors) {
  const en = cleanField(raw.en);
  const de = cleanField(raw.de);
  const cleanedTopic = cleanField(raw.topic) || topic || DEFAULT_TOPIC;
  const exampleEn = cleanField(raw.exampleEn);
  const exampleDe = cleanField(raw.exampleDe);

  if (!en) {
    addFieldError(errors, line, 'Der englische Eintrag fehlt.');
    return null;
  }
  if (!de) {
    addFieldError(errors, line, `Die deutsche Übersetzung für „${en}“ fehlt.`);
    return null;
  }
  let valid = true;
  for (const [field, value] of Object.entries({ en, de, topic: cleanedTopic, exampleEn, exampleDe })) {
    if (value.length > FIELD_LIMITS[field]) {
      addFieldError(
        errors,
        line,
        `Feld „${field}“ ist zu lang (${value.length} Zeichen; maximal ${FIELD_LIMITS[field]}).`,
      );
      valid = false;
    }
  }
  if (!valid) return null;
  return { en, de, topic: cleanedTopic, exampleEn, exampleDe };
}

function parseCsv(text, defaultTopic) {
  const normalized = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const firstLine = normalized.split('\n').find((line) => line.trim().length > 0) || '';
  const delimiter = detectDelimiter(firstLine);
  const rawRows = parseCsvRows(normalized, delimiter);
  const errors = [];
  const entries = [];

  if (rawRows.some((row) => row.cells[0] === '__UNTERMINATED_QUOTE__')) {
    const line = rawRows.find((row) => row.cells[0] === '__UNTERMINATED_QUOTE__').line;
    return {
      format: 'csv',
      entries: [],
      errors: [{ line, message: 'Ein Anführungszeichen wird nicht geschlossen.' }],
    };
  }

  const nonEmptyRows = rawRows.filter((row) => row.cells.some((cell) => cell.trim() !== ''));
  if (nonEmptyRows.length === 0) {
    return {
      format: 'csv',
      entries: [],
      errors: [{ line: 0, message: 'Die Eingabe ist leer.' }],
    };
  }

  const mappedHeader = nonEmptyRows[0].cells.map(mapHeaderCell);
  const knownHeaderCount = mappedHeader.filter(Boolean).length;
  const firstRowLooksLikeHeader =
    knownHeaderCount >= 2 || mappedHeader.includes('en') || mappedHeader.includes('de');

  let columns = { en: 0, de: 1, topic: 2, exampleEn: 3, exampleDe: 4 };
  let dataRows = nonEmptyRows;

  if (firstRowLooksLikeHeader) {
    const positions = {};
    mappedHeader.forEach((name, index) => {
      if (name && positions[name] === undefined) positions[name] = index;
    });
    if (positions.en === undefined || positions.de === undefined) {
      return {
        format: 'csv',
        entries: [],
        errors: [
          {
            line: nonEmptyRows[0].line,
            message: 'Die Kopfzeile braucht die Spalten „en“ und „de“ (z. B. en;de;topic;exampleEn;exampleDe).',
          },
        ],
      };
    }
    columns = {
      en: positions.en,
      de: positions.de,
      topic: positions.topic,
      exampleEn: positions.exampleEn,
      exampleDe: positions.exampleDe,
    };
    dataRows = nonEmptyRows.slice(1);
  }

  for (const row of dataRows) {
    const get = (index) => (index === undefined ? '' : row.cells[index] ?? '');
    const raw = {
      en: get(columns.en),
      de: get(columns.de),
      topic: get(columns.topic),
      exampleEn: get(columns.exampleEn),
      exampleDe: get(columns.exampleDe),
    };
    if (!cleanField(raw.en) && !cleanField(raw.de) && !cleanField(raw.topic)) continue;
    const entry = normalizeEntry(raw, defaultTopic, row.line, errors);
    if (entry) entries.push({ ...entry, line: row.line });
  }

  if (entries.length === 0 && errors.length === 0) {
    errors.push({ line: 0, message: 'Keine gültigen Einträge gefunden.' });
  }
  return { format: 'csv', entries, errors };
}

function matchPair(chunk) {
  const patterns = [
    /^(.+?)\s+[–—]\s+(.+)$/,
    /^(.+?)\s*[–—]\s*(.+)$/,
    /^(.+?)\s+-\s+(.+)$/,
    /^(.+?)\s*\|\s*(.+)$/,
    /^(.+?)\t+(.+)$/,
  ];
  for (const pattern of patterns) {
    const match = chunk.match(pattern);
    if (match) {
      return { en: match[1].trim(), de: match[2].trim() };
    }
  }
  return null;
}

function cleanTopicHeading(text) {
  return cleanField(text)
    .replace(/^\d+[.)]\s*/, '')
    .replace(/\s+#+$/, '')
    .trim();
}

function parseMarkdown(text, defaultTopic) {
  const lines = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n');
  const entries = [];
  const errors = [];
  let currentTopic = defaultTopic || DEFAULT_TOPIC;
  let headingSeen = false;
  let titleConsumed = false;

  for (let index = 0; index < lines.length; index += 1) {
    const lineNo = index + 1;
    const rawLine = lines[index];
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    if (/^(?:>|```|---+$|\*\*\*+$)/.test(trimmed)) continue;

    const heading = trimmed.match(/^(#{1,6})\s+(.+?)\s*#*$/);
    if (heading) {
      const level = heading[1].length;
      const textValue = cleanTopicHeading(heading[2]);
      if (!textValue) continue;
      // Die erste H1 ist in der Regel der Dokumenttitel, kein Thema.
      if (!headingSeen && level === 1 && entries.length === 0 && !titleConsumed) {
        headingSeen = true;
        titleConsumed = true;
        continue;
      }
      headingSeen = true;
      currentTopic = textValue;
      continue;
    }

    const bulletMatch = rawLine.match(/^\s*(?:[-*+]|\d+[.)])\s+(.+)$/);
    const body = bulletMatch ? bulletMatch[1].trim() : trimmed;
    if (!body) continue;

    const chunks = body.split(';');
    let foundPairOnLine = false;
    for (const chunkRaw of chunks) {
      const chunk = chunkRaw.trim();
      if (!chunk) continue;
      const pair = matchPair(chunk);
      if (!pair) {
        addFieldError(
          errors,
          lineNo,
          `Paar nicht erkannt: „${chunk.slice(0, 80)}“. Erwartet: englisch – deutsch.`,
        );
        continue;
      }
      foundPairOnLine = true;
      const entry = normalizeEntry(
        { en: pair.en, de: pair.de, topic: currentTopic },
        currentTopic,
        lineNo,
        errors,
      );
      if (entry) entries.push({ ...entry, line: lineNo });
    }
    if (!foundPairOnLine && !bulletMatch) {
      // Nicht-Bullet-Text ohne Paar ist meist eine Einleitung; nur einmal pro Zeile melden.
      // Die detaillierte Meldung stammt bereits aus der Schleife oben.
    }
  }

  if (entries.length === 0 && errors.length === 0) {
    errors.push({ line: 0, message: 'Keine gültigen Einträge gefunden.' });
  }
  return { format: 'markdown', entries, errors };
}

function detectFormat(text, filename = '') {
  const lowerName = String(filename).toLowerCase();
  if (lowerName.endsWith('.csv')) return 'csv';
  if (lowerName.endsWith('.md') || lowerName.endsWith('.markdown')) return 'markdown';
  const cleaned = text.replace(/^\uFEFF/, '');
  const firstLine = cleaned.split(/\r?\n/).find((line) => line.trim().length > 0) || '';
  const trimmed = firstLine.trim();
  if (/^(?:[-*+]|\d+[.)])\s+/.test(trimmed) || /^#{1,6}\s/.test(trimmed)) return 'markdown';
  if (trimmed.includes('–') || trimmed.includes('—')) return 'markdown';
  if (/^en\s*[,;\t]/i.test(trimmed) || /^englisch\s*[,;\t]/i.test(trimmed)) return 'csv';
  if (trimmed.includes('\t') || trimmed.includes(';') || trimmed.includes(',')) return 'csv';
  return 'markdown';
}

/**
 * Erkennt das Format und parst eine Wortliste.
 *
 * @param {string} text
 * @param {{filename?: string, defaultTopic?: string}} [options]
 * @returns {{format: 'csv'|'markdown'|'unknown', entries: object[], errors: {line:number,message:string}[]}}
 */
export function parseImport(text, { filename = '', defaultTopic = DEFAULT_TOPIC } = {}) {
  if (typeof text !== 'string' || text.trim() === '') {
    return {
      format: 'unknown',
      entries: [],
      errors: [{ line: 0, message: 'Die Eingabe ist leer.' }],
    };
  }
  const format = detectFormat(text, filename);
  const result = format === 'csv' ? parseCsv(text, defaultTopic) : parseMarkdown(text, defaultTopic);
  return { ...result, format };
}

export function importKey(en, de) {
  return `${normalizeText(en)}|${normalizeText(de)}`;
}

/** Stabile, kurze ID für ein eigenes Wort (FNV-1a). */
export function hashText(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36).padStart(6, '0');
}

export function customWordId(en, de, existingIds = new Set()) {
  const base = `c-${hashText(importKey(en, de))}`;
  let candidate = base;
  let suffix = 2;
  while (existingIds.has(candidate)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

function createCustomWord(entry, id) {
  const topic = cleanField(entry.topic) || DEFAULT_TOPIC;
  return {
    id,
    en: cleanField(entry.en),
    de: cleanField(entry.de),
    topic,
    topics: [topic],
    exampleEn: cleanField(entry.exampleEn),
    exampleDe: cleanField(entry.exampleDe),
    mnemonic: null,
    falseFriend: false,
    confusables: [],
    wordClass: null,
    level: null,
    source: 'custom',
  };
}

/**
 * Führt geparste Einträge mit dem vorhandenen Deck zusammen.
 * Eingebaute Wörter werden nie überschrieben; eigene Wörter können auf Wunsch
 * aktualisiert werden. Doppelte Schlüssel (en + de) werden erkannt.
 */
export function mergeImportedWords(entries, baseWords, customWords, { mode = 'skip' } = {}) {
  const normalizedMode = mode === 'update' ? 'update' : 'skip';
  const builtInKeys = new Set((baseWords || []).map((word) => importKey(word.en, word.de)));
  const custom = [...(customWords || [])];
  const customByKey = new Map(custom.map((word, index) => [importKey(word.en, word.de), index]));
  const usedIds = new Set([...(baseWords || []), ...custom].map((word) => word.id));

  let added = 0;
  let updated = 0;
  let skipped = 0;
  let builtInSkipped = 0;

  for (const entry of entries || []) {
    const key = importKey(entry.en, entry.de);
    if (builtInKeys.has(key)) {
      skipped += 1;
      builtInSkipped += 1;
      continue;
    }
    if (customByKey.has(key)) {
      if (normalizedMode === 'update') {
        const index = customByKey.get(key);
        const previous = custom[index];
        const next = {
          ...previous,
          en: cleanField(entry.en),
          de: cleanField(entry.de),
          topic: cleanField(entry.topic) || previous.topic || DEFAULT_TOPIC,
          topics: [cleanField(entry.topic) || previous.topic || DEFAULT_TOPIC],
          exampleEn: cleanField(entry.exampleEn) || previous.exampleEn || '',
          exampleDe: cleanField(entry.exampleDe) || previous.exampleDe || '',
        };
        custom[index] = next;
        updated += 1;
      } else {
        skipped += 1;
      }
      continue;
    }

    const id = customWordId(entry.en, entry.de, usedIds);
    usedIds.add(id);
    const word = createCustomWord(entry, id);
    custom.push(word);
    customByKey.set(key, custom.length - 1);
    added += 1;
  }

  return { customWords: custom, added, updated, skipped, builtInSkipped };
}
