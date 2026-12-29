/**
 * Baut aus einem Beispielsatz eine Lückenaufgabe.
 *
 * Bewusst konservativ: Es wird nur die exakte Grundform (Groß-/
 * Kleinschreibung egal) ersetzt. So bleibt die Lücke eindeutig und die
 * erwartete Antwort ist exakt das gespeicherte Wort. Beispiele mit
 * flektierter Form fallen zurück auf die normale Schreibaufgabe.
 */

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function buildCloze(word) {
  const sentence = String(word?.exampleEn ?? '');
  const target = String(word?.en ?? '').trim();
  if (!sentence || !target) return null;

  let match;
  try {
    const pattern = new RegExp(
      `(?<![\\p{L}\\p{N}])(${escapeRegExp(target)})(?![\\p{L}\\p{N}])`,
      'iu',
    );
    match = pattern.exec(sentence);
  } catch {
    return null;
  }
  if (!match) return null;

  return {
    before: sentence.slice(0, match.index),
    after: sentence.slice(match.index + match[0].length),
    answer: target,
  };
}
