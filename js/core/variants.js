/**
 * Englische Schreib- und Kurzformen für die tolerante Antwortprüfung.
 *
 * Die App lehrt britische Hauptformen, akzeptiert aber die üblichen
 * amerikanischen Schreibweisen als „fast richtig“ – mit Hinweis auf die
 * gewählte Hauptform. Die Liste ist bewusst kuratiert: Sie enthält nur
 * eindeutige Entsprechungen und keine Wörter, deren Bedeutung sich ändert
 * (z. B. „form“/„from“).
 */

/** Britische und amerikanische Schreibweisen, jeweils in beide Richtungen. */
const SPELLING_GROUPS = [
  ['colour', 'color'],
  ['colours', 'colors'],
  ['coloured', 'colored'],
  ['colouring', 'coloring'],
  ['colourful', 'colorful'],
  ['favourite', 'favorite'],
  ['favourites', 'favorites'],
  ['favour', 'favor'],
  ['favours', 'favors'],
  ['favoured', 'favored'],
  ['behaviour', 'behavior'],
  ['behaviours', 'behaviors'],
  ['neighbour', 'neighbor'],
  ['neighbours', 'neighbors'],
  ['neighbourhood', 'neighborhood'],
  ['neighbouring', 'neighboring'],
  ['labour', 'labor'],
  ['harbour', 'harbor'],
  ['harbours', 'harbors'],
  ['flavour', 'flavor'],
  ['flavours', 'flavors'],
  ['humour', 'humor'],
  ['honour', 'honor'],
  ['honours', 'honors'],
  ['rumour', 'rumor'],
  ['rumours', 'rumors'],
  ['armour', 'armor'],
  ['endeavour', 'endeavor'],
  ['vapour', 'vapor'],
  ['odour', 'odor'],
  ['odours', 'odors'],
  ['savoury', 'savory'],
  ['centre', 'center'],
  ['centres', 'centers'],
  ['metre', 'meter'],
  ['metres', 'meters'],
  ['litre', 'liter'],
  ['litres', 'liters'],
  ['theatre', 'theater'],
  ['theatres', 'theaters'],
  ['fibre', 'fiber'],
  ['fibres', 'fibers'],
  ['sombre', 'somber'],
  ['calibre', 'caliber'],
  ['lustre', 'luster'],
  ['manoeuvre', 'maneuver'],
  ['manoeuvres', 'maneuvers'],
  ['organise', 'organize'],
  ['organises', 'organizes'],
  ['organised', 'organized'],
  ['organising', 'organizing'],
  ['organisation', 'organization'],
  ['organisations', 'organizations'],
  ['realise', 'realize'],
  ['realises', 'realizes'],
  ['realised', 'realized'],
  ['realising', 'realizing'],
  ['recognise', 'recognize'],
  ['recognises', 'recognizes'],
  ['recognised', 'recognized'],
  ['recognising', 'recognizing'],
  ['apologise', 'apologize'],
  ['apologises', 'apologizes'],
  ['apologised', 'apologized'],
  ['criticise', 'criticize'],
  ['criticises', 'criticizes'],
  ['criticised', 'criticized'],
  ['analyse', 'analyze'],
  ['analyses', 'analyzes'],
  ['analysed', 'analyzed'],
  ['analysing', 'analyzing'],
  ['paralyse', 'paralyze'],
  ['specialise', 'specialize'],
  ['specialises', 'specializes'],
  ['specialised', 'specialized'],
  ['memorise', 'memorize'],
  ['memorises', 'memorizes'],
  ['memorised', 'memorized'],
  ['summarise', 'summarize'],
  ['summarises', 'summarizes'],
  ['summarised', 'summarized'],
  ['catalogue', 'catalog'],
  ['catalogues', 'catalogs'],
  ['dialogue', 'dialog'],
  ['dialogues', 'dialogs'],
  ['monologue', 'monolog'],
  ['travelling', 'traveling'],
  ['travelled', 'traveled'],
  ['traveller', 'traveler'],
  ['travellers', 'travelers'],
  ['cancelled', 'canceled'],
  ['cancelling', 'canceling'],
  ['modelling', 'modeling'],
  ['modelled', 'modeled'],
  ['labelling', 'labeling'],
  ['labelled', 'labeled'],
  ['fuelled', 'fueled'],
  ['jewellery', 'jewelry'],
  ['programme', 'program'],
  ['programmes', 'programs'],
  ['grey', 'gray'],
  ['tyre', 'tire'],
  ['tyres', 'tires'],
  ['kerb', 'curb'],
  ['plough', 'plow'],
  ['mould', 'mold'],
  ['smoulder', 'smolder'],
  ['cheque', 'check'],
  ['cheques', 'checks'],
  ['storey', 'story'],
  ['storeys', 'stories'],
  ['pyjamas', 'pajamas'],
  ['aluminium', 'aluminum'],
  ['aeroplane', 'airplane'],
  ['aeroplanes', 'airplanes'],
  ['maths', 'math'],
  ['towards', 'toward'],
  ['amongst', 'among'],
  ['whilst', 'while'],
  ['learnt', 'learned'],
  ['spelt', 'spelled'],
  ['dreamt', 'dreamed'],
  ['burnt', 'burned'],
  ['spoilt', 'spoiled'],
  ['leapt', 'leaped'],
  ['cosy', 'cozy'],
  ['cosier', 'cozier'],
  ['cosiest', 'coziest'],
  ['moustache', 'mustache'],
  ['draught', 'draft'],
  ['defence', 'defense'],
  ['offence', 'offense'],
  ['licence', 'license'],
  ['practise', 'practice'],
  ['pretence', 'pretense'],
  ['sceptical', 'skeptical'],
  ['sceptic', 'skeptic'],
];

const SPELLING_LOOKUP = new Map();
for (const [british, american] of SPELLING_GROUPS) {
  if (!SPELLING_LOOKUP.has(british)) SPELLING_LOOKUP.set(british, new Set());
  if (!SPELLING_LOOKUP.has(american)) SPELLING_LOOKUP.set(american, new Set());
  SPELLING_LOOKUP.get(british).add(american);
  SPELLING_LOOKUP.get(american).add(british);
}

/** Häufige Kurzformen und ihre ausgeschriebenen Formen. */
const CONTRACTION_GROUPS = [
  ["i'm", 'i am'],
  ["you're", 'you are'],
  ['he is', "he's"],
  ['she is', "she's"],
  ['it is', "it's"],
  ["we're", 'we are'],
  ["they're", 'they are'],
  ["i've", 'i have'],
  ["you've", 'you have'],
  ["we've", 'we have'],
  ["they've", 'they have'],
  ["i'll", 'i will'],
  ["you'll", 'you will'],
  ['he will', "he'll"],
  ['she will', "she'll"],
  ['it will', "it'll"],
  ["we'll", 'we will'],
  ["they'll", 'they will'],
  ["isn't", 'is not'],
  ["aren't", 'are not'],
  ["wasn't", 'was not'],
  ["weren't", 'were not'],
  ["don't", 'do not'],
  ["doesn't", 'does not'],
  ["didn't", 'did not'],
  ["can't", 'cannot', 'can not'],
  ["couldn't", 'could not'],
  ["shouldn't", 'should not'],
  ["wouldn't", 'would not'],
  ["haven't", 'have not'],
  ["hasn't", 'has not'],
  ["hadn't", 'had not'],
  ["won't", 'will not'],
  ["mustn't", 'must not'],
  ["let's", 'let us'],
  ["there's", 'there is'],
  ["that's", 'that is'],
  ["what's", 'what is'],
];

const CONTRACTION_LOOKUP = new Map();
for (const group of CONTRACTION_GROUPS) {
  for (const form of group) {
    if (!CONTRACTION_LOOKUP.has(form)) CONTRACTION_LOOKUP.set(form, new Set());
    for (const other of group) CONTRACTION_LOOKUP.get(form).add(other);
  }
}

/**
 * Liefert alle Schreibvarianten eines normalisierten Textes.
 * Es werden nur ganze Wörter ersetzt, damit aus „four“ kein „for“ wird.
 */
export function spellingVariants(normalized) {
  const text = String(normalized ?? '');
  if (!text) return [];
  const tokens = text.split(' ');
  let forms = [''];
  const alternatives = tokens.map((token) => {
    const mapped = SPELLING_LOOKUP.get(token);
    return mapped ? [token, ...mapped] : [token];
  });
  // Begrenzte Expansion; bei sehr langen Sätzen bleibt die Zahl der Formen klein.
  for (const choices of alternatives) {
    const next = [];
    for (const prefix of forms) {
      for (const choice of choices) {
        next.push(prefix ? `${prefix} ${choice}` : choice);
        if (next.length >= 24) break;
      }
      if (next.length >= 24) break;
    }
    forms = next;
  }
  return forms;
}

/**
 * Liefert eine Kurzform plus ihre üblichen ausgeschriebenen Varianten.
 * Ersetzt nur ganze Wörter, auch mitten im Satz („I don't know“ → „I do not know“).
 */
export function contractionVariants(normalized) {
  const text = String(normalized ?? '');
  if (!text) return [];
  const tokens = text.split(' ').filter(Boolean);
  let forms = [''];
  for (const token of tokens) {
    const alternatives = CONTRACTION_LOOKUP.get(token);
    const choices = alternatives ? [...alternatives] : [token];
    const next = [];
    for (const prefix of forms) {
      for (const choice of choices) {
        next.push(prefix ? `${prefix} ${choice}` : choice);
        if (next.length >= 16) break;
      }
      if (next.length >= 16) break;
    }
    forms = next;
  }
  return [...new Set([text, ...forms])];
}

export const _SPELLING_GROUP_COUNT = SPELLING_GROUPS.length;
