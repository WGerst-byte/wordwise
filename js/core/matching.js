/**
 * Tolerante Antwortprüfung für Englisch ↔ Deutsch.
 *
 * Grundsätze:
 *  - Groß-/Kleinschreibung, Satzzeichen und einfache Artikel sind egal;
 *    bei englischen Verben ist ein vorangestelltes „to“ ebenfalls erlaubt.
 *  - Britische und amerikanische Schreibweisen (colour/color, centre/center,
 *    organise/organize, travelling/traveling …) werden als „fast richtig“
 *    akzeptiert und mit einem Hinweis auf die Hauptform gewürdigt.
 *  - Umlaut-Umschreibungen (ue/oe/ae/ss) und fehlende Apostrophe werden
 *    tolerant behandelt; Kurzformen (don't) und Langformen (do not) gelten
 *    als gleichwertig.
 *  - Ein echter Tippfehler (Damerau-Levenshtein 1) wird ab fünf Zeichen
 *    akzeptiert; bei vier Zeichen nur ein benachbartes Buchstabenpaar.
 *    Bekannte Wörter und Verwechslungspaare werden nicht als Tippfehler
 *    verziehen (z. B. „quiet“ ≠ „quite“, „form“ ≠ „from“).
 *  - Mehrere Übersetzungen, Synonyme und ausdrücklich hinterlegte
 *    englische Alternativen (`acceptEn`) werden berücksichtigt.
 */

import { contractionVariants, spellingVariants } from './variants.js';

const ENGLISH_ARTICLES = new Set(['the', 'a', 'an']);
const GERMAN_ARTICLES = new Set([
  'der',
  'die',
  'das',
  'den',
  'dem',
  'des',
  'ein',
  'eine',
  'einen',
  'einem',
  'einer',
  'eines',
]);

const PUNCTUATION_RE = /[.,;:!?"«»„“”()\[\]{}…¡¿]/g;

export function normalizeSpaces(value) {
  return String(value ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
}

/**
 * Normalform für den Vergleich: Kleinbuchstaben, ohne Satzzeichen und
 * Bindestriche, Apostrophe bleiben als Teil von Kurzformen erhalten.
 */
export function normalizeText(value) {
  return normalizeSpaces(value)
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(PUNCTUATION_RE, ' ')
    .replace(/[-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripDiacritics(text) {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/ß/g, 'ss')
    .replace(/æ/g, 'ae')
    .replace(/œ/g, 'oe');
}

/**
 * Vergleichsformen für Rechtschreib- und Schreibvarianten. Enthält die
 * normalisierte Form, akzent-/umlauttolerante Formen, deutsche
 * Umschreibungen (ü → ue usw.) und britisch/amerikanische Schreibweisen.
 * Apostrophe werden hier absichtlich nicht entfernt; das geschieht nur
 * auf der Seite der erwarteten Antwort (fehlender Apostroph ist verzeihlich,
 * ein zusätzlicher Apostroph bei „its“ dagegen nicht).
 */
export function looseForms(text) {
  const normalized = normalizeText(text);
  if (!normalized) return [];
  const result = new Set();
  const add = (value) => {
    if (!value) return;
    result.add(value);
    for (const spelling of spellingVariants(value)) result.add(spelling);
  };
  add(normalized);
  add(stripDiacritics(normalized));
  add(
    stripDiacritics(
      normalized
        .replace(/ä/g, 'ae')
        .replace(/ö/g, 'oe')
        .replace(/ü/g, 'ue')
        .replace(/ß/g, 'ss'),
    ),
  );
  return [...result];
}

/** Vergleichsformen der erwarteten Antwort – inklusive verzeihlicher Apostrophe. */
function acceptedLooseForms(text) {
  const forms = new Set(looseForms(text));
  if (String(text).includes("'")) {
    const stripped = normalizeText(text).replaceAll("'", '');
    for (const form of looseForms(stripped)) forms.add(form);
  }
  return forms;
}

/**
 * Zerlegt eine Übersetzung in prüfbare Varianten.
 * „Partner/in“ → Partner, Partnerin; „bike/bicycle“ → bike, bicycle.
 */
export function expandAliases(text) {
  const raw = normalizeSpaces(text);
  if (!raw) return [];
  const gendered = raw.match(/^(.+)\/in$/i);
  if (gendered) {
    const base = gendered[1].trim();
    return [...new Set([base, `${base}in`])];
  }
  return [...new Set(raw.split('/').map((part) => part.trim()).filter(Boolean))];
}

function englishAnswers(word) {
  const result = [];
  const seen = new Set();
  const add = (value) => {
    const key = normalizeText(value);
    if (!key || seen.has(key)) return;
    seen.add(key);
    result.push(value);
  };
  for (const value of expandAliases(word?.en)) add(value);
  if (Array.isArray(word?.acceptEn)) {
    for (const alternative of word.acceptEn) {
      for (const value of expandAliases(alternative)) add(value);
    }
  }
  return result;
}

export function createLexicon(words) {
  const byEn = new Map();
  const byDe = new Map();
  const knownEn = new Set();
  const knownDe = new Set();
  const push = (map, key, word) => {
    if (!key) return;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(word);
  };
  for (const word of words || []) {
    // Für die EN→DE-Richtung gruppiert nur die kanonische englische Form.
    // `acceptEn` sind Alternativen für DE→EN und dürfen deutsche Bedeutungen
    // verschiedener Karten nicht miteinander verknüpfen.
    for (const value of expandAliases(word?.en)) {
      push(byEn, normalizeText(value), word);
    }
    for (const value of englishAnswers(word)) {
      knownEn.add(normalizeText(value));
    }
    for (const alias of expandAliases(word?.de)) {
      const key = normalizeText(alias);
      knownDe.add(key);
      push(byDe, key, word);
    }
  }
  return { byEn, byDe, knownEn, knownDe };
}

export function getExpectedAnswer(word, direction) {
  return direction === 'en-de' ? word.de : word.en;
}

/**
 * Liefert alle akzeptierten Antworten – inklusive sinnverwandter Einträge
 * und ausdrücklich hinterlegter Alternativen.
 *
 * Beispiel: Für „Film“ (DE→EN) sind sowohl „film“ als auch „movie“ gültig.
 * Für die englische Eingabe „bank“ (EN→DE) sind „Bank“ und „Ufer“ gültig.
 */
export function getAcceptedAnswers(word, direction, words, suppliedLexicon = null) {
  const lexicon = suppliedLexicon || createLexicon(words);
  const own = getExpectedAnswer(word, direction);
  const ownKey = normalizeText(own);
  let raw = [];

  if (direction === 'en-de') {
    const ownEnglish = expandAliases(word.en);
    const group = [];
    for (const form of ownEnglish) {
      for (const entry of lexicon.byEn.get(normalizeText(form)) || []) group.push(entry);
    }
    const entries = group.length ? group : [word];
    raw = entries.flatMap((entry) => expandAliases(entry.de));
    raw.push(...expandAliases(word.de));
  } else {
    const collected = [];
    const seenIds = new Set();
    for (const alias of expandAliases(word.de)) {
      for (const entry of lexicon.byDe.get(normalizeText(alias)) || []) {
        if (seenIds.has(entry.id)) continue;
        seenIds.add(entry.id);
        collected.push(entry);
      }
    }
    raw = collected.flatMap((entry) => englishAnswers(entry));
    for (const value of englishAnswers(word)) raw.push(value);
  }

  const ownExpanded = direction === 'en-de' ? expandAliases(own) : englishAnswers(word);
  const seen = new Set();
  const result = [];
  const candidates = [...ownExpanded, ...raw];
  if (direction === 'en-de') {
    // Disambiguierende Klammerzusätze sind optional: „Fisch“ und
    // „Fisch (Speise)“ sind beide richtige Antworten auf „fish“.
    for (const value of candidates) {
      const base = stripParenthetical(value);
      if (base) candidates.push(base);
    }
  }
  for (const value of candidates) {
    const key = normalizeText(value);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(value);
  }
  if (!result.some((value) => normalizeText(value) === ownKey)) result.unshift(own);
  return result;
}

/**
 * Entfernt erläuternde Klammerzusätze aus deutschen Antworten.
 * „Fisch (Speise)“ → „Fisch“; die Langform bleibt ebenfalls gültig.
 */
function stripParenthetical(text) {
  const raw = normalizeSpaces(text);
  if (!raw.includes('(')) return '';
  const without = normalizeSpaces(raw.replace(/\s*\([^)]*\)/g, ' '));
  return without && normalizeText(without) !== normalizeText(raw) ? without : '';
}

function stripLeadingArticle(text, lang) {
  const tokens = text.split(' ').filter(Boolean);
  if (tokens.length < 2) return '';
  const articles = lang === 'en' ? ENGLISH_ARTICLES : GERMAN_ARTICLES;
  if (!articles.has(tokens[0])) return '';
  // Im Englischen nur bei „Artikel + Einzelwort“ (the house, a table) –
  // feste Wendungen wie „the day after tomorrow“ bleiben vollständig.
  if (lang === 'en' && tokens.length !== 2) return '';
  return tokens.slice(1).join(' ');
}

function stripEnglishInfinitive(text) {
  const tokens = text.split(' ').filter(Boolean);
  if (tokens.length >= 2 && tokens[0] === 'to' && !ENGLISH_ARTICLES.has(tokens[1])) {
    return tokens.slice(1).join(' ');
  }
  return '';
}

function stripGermanReflexive(text) {
  return text.startsWith('sich ') ? text.slice(5).trim() : '';
}

/**
 * Erzeugt Vergleichsformen eines Textes.
 * Flags: article = Artikel entfernt; infinitive = „to“ entfernt;
 * reflexive = deutsches „sich“ fehlt; contraction = Kurz-/Langform.
 */
function buildVariants(text, lang) {
  const base = normalizeText(text);
  const variants = [];
  const seen = new Set();
  const add = (value, flags = {}) => {
    if (!value || seen.has(value)) return;
    seen.add(value);
    variants.push({
      text: value,
      reflexive: Boolean(flags.reflexive),
      article: Boolean(flags.article),
      infinitive: Boolean(flags.infinitive),
      contraction: Boolean(flags.contraction),
    });
  };

  add(base);
  const withoutArticle = stripLeadingArticle(base, lang);
  if (withoutArticle) add(withoutArticle, { article: true });

  const structural = [...variants];
  if (lang === 'en') {
    for (const variant of structural) {
      const withoutTo = stripEnglishInfinitive(variant.text);
      if (withoutTo) {
        add(withoutTo, {
          article: variant.article,
          infinitive: true,
        });
      }
    }
    for (const variant of [...variants]) {
      for (const expanded of contractionVariants(variant.text)) {
        if (expanded !== variant.text) {
          add(expanded, {
            article: variant.article,
            infinitive: variant.infinitive,
            contraction: true,
          });
        }
      }
    }
  } else {
    for (const variant of structural) {
      const withoutReflexive = stripGermanReflexive(variant.text);
      if (withoutReflexive) {
        add(withoutReflexive, {
          reflexive: true,
          article: variant.article,
        });
      }
    }
  }
  return variants;
}

/** Optimal-String-Alignment-Distanz (Damerau-Levenshtein, Transposition = 1). */
export function damerauLevenshtein(a, b) {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const matrix = Array.from({ length: rows }, () => new Array(cols).fill(0));
  for (let i = 0; i < rows; i += 1) matrix[i][0] = i;
  for (let j = 0; j < cols; j += 1) matrix[0][j] = j;
  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, matrix[i - 2][j - 2] + 1);
      }
      matrix[i][j] = value;
    }
  }
  return matrix[a.length][b.length];
}

function isAdjacentTransposition(a, b) {
  if (a.length !== b.length) return false;
  if ([...a].sort().join('') !== [...b].sort().join('')) return false;
  return damerauLevenshtein(a, b) === 1;
}

function qualifiesAsTypo(inputText, acceptedText) {
  if (!inputText || !acceptedText) return false;
  if (inputText === acceptedText) return false;
  if (looseForms(inputText).some((form) => acceptedLooseForms(acceptedText).has(form))) {
    return false;
  }
  for (const inputForm of looseForms(inputText)) {
    for (const acceptedForm of looseForms(acceptedText)) {
      if (inputForm === acceptedForm) continue;
      if (acceptedForm.length < 5 || inputForm.length < 5) {
        // Bei kurzen Wörtern nur ein vertauschtes Buchstabenpaar zulassen,
        // damit z. B. „form“ und „from“ getrennt bleiben.
        if (
          acceptedForm.length === 4 &&
          inputForm.length === 4 &&
          isAdjacentTransposition(inputForm, acceptedForm)
        ) {
          return true;
        }
        continue;
      }
      if (damerauLevenshtein(inputForm, acceptedForm) === 1) return true;
    }
  }
  return false;
}

function inputLanguageFor(direction) {
  return direction === 'en-de' ? 'de' : 'en';
}

/**
 * Prüft eine Eingabe gegen alle akzeptierten Antworten.
 *
 * @param {string} input
 * @param {object} word
 * @param {'en-de'|'de-en'} direction
 * @param {object[]} words
 * @param {{lexicon?: object, variantTolerance?: boolean, typoTolerance?: boolean}} [options]
 */
export function checkAnswer(input, word, direction, words, options = {}) {
  const {
    lexicon = null,
    variantTolerance = true,
    typoTolerance = true,
  } = options;
  const lang = inputLanguageFor(direction);
  const expected = getExpectedAnswer(word, direction);
  const accepted = getAcceptedAnswers(word, direction, words, lexicon);
  const rawInput = String(input ?? '').trim();
  const baseResult = { status: 'incorrect', input: rawInput, expected, accepted, matched: null };

  if (!rawInput) return { ...baseResult, reason: 'empty' };

  const activeLexicon = lexicon || createLexicon(words);
  const acceptedVariants = accepted.flatMap((raw) =>
    buildVariants(raw, lang).map((variant) => ({ ...variant, raw })),
  );
  const inputVariants = buildVariants(rawInput, lang);
  if (inputVariants.length === 0) return { ...baseResult, reason: 'empty' };

  const byPriority = (candidate, best) => !best || candidate.priority < best.priority;

  // 1. Exakte Übereinstimmung (ohne Artikel/Infinitiv-to, ohne Groß/Klein,
  //    mit gleichwertigen Kurz-/Langformen).
  let best = null;
  for (const inputVariant of inputVariants) {
    for (const acceptedVariant of acceptedVariants) {
      if (inputVariant.text !== acceptedVariant.text) continue;
      const reflexive = inputVariant.reflexive || acceptedVariant.reflexive;
      const contraction = inputVariant.contraction || acceptedVariant.contraction;
      const candidate = {
        priority: reflexive ? 1 : 0,
        status: reflexive ? 'almost' : 'correct',
        reason: reflexive ? 'reflexive' : contraction ? 'contraction' : 'exact',
        matched: acceptedVariant.raw,
      };
      if (byPriority(candidate, best)) best = candidate;
    }
  }
  if (best) return { ...baseResult, ...best };

  // 2. Schreibvarianten: britisch/amerikanisch, Akzente/Umlaute, Apostroph.
  if (variantTolerance) {
    for (const inputVariant of inputVariants) {
      const inputLoose = looseForms(inputVariant.text);
      for (const acceptedVariant of acceptedVariants) {
        const acceptedLoose = acceptedLooseForms(acceptedVariant.text);
        if (!inputLoose.some((value) => acceptedLoose.has(value))) continue;
        const reflexive = inputVariant.reflexive || acceptedVariant.reflexive;
        const candidate = {
          priority: reflexive ? 3 : 2,
          status: 'almost',
          reason: reflexive ? 'reflexive' : 'variant',
          matched: acceptedVariant.raw,
        };
        if (byPriority(candidate, best)) best = candidate;
      }
    }
  }
  if (best) return { ...baseResult, ...best };

  // 3. Kleiner Tippfehler – aber nie für bekannte Wörter oder Verwechslungen.
  if (typoTolerance) {
    const knownAnswers = lang === 'de' ? activeLexicon.knownDe : activeLexicon.knownEn;
    const confusableKeys = new Set(
      (Array.isArray(word.confusables) ? word.confusables : [])
        .map((value) => normalizeText(value))
        .filter(Boolean),
    );
    const inputIsKnown = inputVariants.some(
      (variant) => knownAnswers.has(variant.text) || confusableKeys.has(variant.text),
    );
    if (!inputIsKnown) {
      for (const inputVariant of inputVariants) {
        for (const acceptedVariant of acceptedVariants) {
          if (!qualifiesAsTypo(inputVariant.text, acceptedVariant.text)) continue;
          const reflexive = inputVariant.reflexive || acceptedVariant.reflexive;
          const candidate = {
            priority: reflexive ? 5 : 4,
            status: 'almost',
            reason: reflexive ? 'reflexive' : 'typo',
            matched: acceptedVariant.raw,
          };
          if (byPriority(candidate, best)) best = candidate;
        }
      }
    }
  }
  if (best) return { ...baseResult, ...best };

  return { ...baseResult, reason: 'mismatch' };
}

/**
 * Freundlicher Tipp für Schreibaufgaben: erster Buchstabe, Länge und Wortzahl.
 * Es werden keine weiteren Buchstaben verraten.
 */
export function buildHint(expectedText) {
  const full = expandAliases(expectedText)[0] || normalizeSpaces(expectedText);
  const first = stripParenthetical(full) || full;
  const rawWords = normalizeSpaces(first).split(' ').filter(Boolean);
  const words = normalizeText(first).split(' ').filter(Boolean);
  const letters = (rawWords[0] || '').replace(/[^\p{L}\p{N}]/gu, '');
  const characterCount = first.replace(/[^\p{L}\p{N}]/gu, '').length;
  const firstCharacter = letters[0] || first[0] || '';
  const parts = [`Beginnt mit „${firstCharacter}“`, `${characterCount} Zeichen`];
  if (words.length > 1) parts.push(`${words.length} Wörter`);
  return {
    first: firstCharacter,
    letterCount: characterCount,
    firstWordLength: letters.length,
    wordCount: words.length,
    text: parts.join(' · '),
  };
}
