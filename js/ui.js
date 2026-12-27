/**
 * Kleine, sichere UI-Bausteine. Dynamische Texte werden grundsätzlich über
 * escapeHtml() eingesetzt; Icons und statisches Markup sind vertrauenswürdig.
 */

import { formatDateDe, relativeDayLabel } from './core/dates.js';
import { getStatus } from './core/srs.js';
import { getTopicByName, TOPICS } from './data.js';
import { icon, topicIcon, topicTone } from './icons.js';

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatNumber(value) {
  return new Intl.NumberFormat('de-DE').format(Number(value) || 0);
}

export function formatDuration(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  if (total < 60) return `${total} Sek.`;
  const minutes = Math.round(total / 60);
  if (minutes < 60) return `${minutes} Min.`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} Std. ${rest} Min.` : `${hours} Std.`;
}

export function formatStudyTime(seconds) {
  const total = Math.max(0, Number(seconds) || 0);
  if (total < 60) return 'unter 1 Min.';
  return formatDuration(total);
}

export function formatDate(dateKey, options = {}) {
  try {
    return formatDateDe(dateKey, options);
  } catch {
    return dateKey;
  }
}

export function relativeDate(dateKey, today) {
  try {
    return relativeDayLabel(dateKey, today);
  } catch {
    return dateKey;
  }
}

export function wordCountLabel(count) {
  return `${formatNumber(count)} ${Number(count) === 1 ? 'Wort' : 'Wörter'}`;
}

export function cardCountLabel(count) {
  return `${formatNumber(count)} ${Number(count) === 1 ? 'Karte' : 'Karten'}`;
}

export function statusMeta(statusOrReview) {
  const status = typeof statusOrReview === 'string' ? statusOrReview : getStatus(statusOrReview);
  return (
    {
      new: { label: 'Neu', tone: 'new', icon: 'sparkles' },
      learning: { label: 'Im Lernen', tone: 'learning', icon: 'rotate' },
      solid: { label: 'Gefestigt', tone: 'solid', icon: 'check' },
      mastered: { label: 'Gemeistert', tone: 'mastered', icon: 'star' },
    }[status] || { label: 'Neu', tone: 'new', icon: 'sparkles' }
  );
}

export function statusBadge(reviewOrStatus) {
  const status = typeof reviewOrStatus === 'string' ? reviewOrStatus : getStatus(reviewOrStatus);
  const meta = statusMeta(status);
  return `<span class="badge status-badge status-${meta.tone}">${icon(meta.icon, { size: 13 })}${escapeHtml(meta.label)}</span>`;
}

export function topicPill(topicName, { size = 'sm', interactive = false } = {}) {
  const topic = getTopicByName(topicName);
  const tone = topic.id === 'custom' ? 5 : topicTone(topic.id);
  const glyph = topic.id === 'custom' ? 'sparkles' : topicIcon(topic.id);
  return `<span class="topic-pill topic-pill--${size} tone-${tone}" data-topic-tone="${tone}">${icon(glyph, { size: size === 'sm' ? 13 : 15 })}<span>${escapeHtml(topicName || 'Eigene Wörter')}</span></span>`;
}

export function ringSvg({ percent = 0, size = 116, stroke = 9, label = '', className = '' } = {}) {
  const value = Math.max(0, Math.min(100, Number(percent) || 0));
  const radius = (100 - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - value / 100);
  return `<svg class="ring ${className}" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="${escapeHtml(label || `${value} Prozent`)}">
    <circle cx="50" cy="50" r="${radius}" fill="none" stroke="var(--ring-track)" stroke-width="${stroke}"/>
    <circle cx="50" cy="50" r="${radius}" fill="none" stroke="var(--ring-value)" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" transform="rotate(-90 50 50)"/>
    <text x="50" y="50" text-anchor="middle" dominant-baseline="central" class="ring-value">${value}<tspan class="ring-percent">%</tspan></text>
  </svg>`;
}

export function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Unregelmäßige Formen, damit das Zielwort auch in natürlichen Beispielsätzen
// hervorgehoben wird (z. B. „go“ → „went“, „child“ → „children“).
const IRREGULAR_FORMS = {
  be: ['am', 'is', 'are', 'was', 'were', 'been', 'being'],
  have: ['has', 'had', 'having'],
  do: ['does', 'did', 'done', 'doing'],
  go: ['goes', 'went', 'gone', 'going'],
  say: ['said', 'saying'],
  get: ['got', 'gotten', 'getting'],
  make: ['made', 'making'],
  know: ['knew', 'known', 'knowing'],
  think: ['thought', 'thinking'],
  take: ['took', 'taken', 'taking'],
  see: ['saw', 'seen', 'seeing'],
  come: ['came', 'coming'],
  give: ['gave', 'given', 'giving'],
  find: ['found', 'finding'],
  tell: ['told', 'telling'],
  become: ['became', 'becoming'],
  leave: ['left', 'leaving'],
  feel: ['felt', 'feeling'],
  put: ['putting'],
  bring: ['brought', 'bringing'],
  begin: ['began', 'begun', 'beginning'],
  keep: ['kept', 'keeping'],
  hold: ['held', 'holding'],
  write: ['wrote', 'written', 'writing'],
  stand: ['stood', 'standing'],
  hear: ['heard', 'hearing'],
  let: ['letting'],
  mean: ['meant', 'meaning'],
  set: ['setting'],
  meet: ['met', 'meeting'],
  run: ['ran', 'running'],
  pay: ['paid', 'paying'],
  sit: ['sat', 'sitting'],
  speak: ['spoke', 'spoken', 'speaking'],
  lie: ['lay', 'lain', 'lied', 'lying'],
  lead: ['led', 'leading'],
  read: ['reads', 'reading'],
  grow: ['grew', 'grown', 'growing'],
  lose: ['lost', 'losing'],
  fall: ['fell', 'fallen', 'falling'],
  send: ['sent', 'sending'],
  build: ['built', 'building'],
  understand: ['understood', 'understanding'],
  draw: ['drew', 'drawn', 'drawing'],
  break: ['broke', 'broken', 'breaking'],
  spend: ['spent', 'spending'],
  cut: ['cutting'],
  rise: ['rose', 'risen', 'rising'],
  drive: ['drove', 'driven', 'driving'],
  buy: ['bought', 'buying'],
  wear: ['wore', 'worn', 'wearing'],
  choose: ['chose', 'chosen', 'choosing'],
  seek: ['sought', 'seeking'],
  throw: ['threw', 'thrown', 'throwing'],
  catch: ['caught', 'catching'],
  deal: ['dealt', 'dealing'],
  win: ['won', 'winning'],
  forget: ['forgot', 'forgotten', 'forgetting'],
  sell: ['sold', 'selling'],
  fight: ['fought', 'fighting'],
  teach: ['taught', 'teaching'],
  eat: ['ate', 'eaten', 'eating'],
  drink: ['drank', 'drunk', 'drinking'],
  sleep: ['slept', 'sleeping'],
  swim: ['swam', 'swum', 'swimming'],
  sing: ['sang', 'sung', 'singing'],
  ring: ['rang', 'rung', 'ringing'],
  fly: ['flew', 'flown', 'flying'],
  ride: ['rode', 'ridden', 'riding'],
  wake: ['woke', 'woken', 'waking'],
  flee: ['fled', 'fleeing'],
  forbid: ['forbade', 'forbidden', 'forbidding'],
  hurt: ['hurting'],
  shut: ['shutting'],
  cost: ['costing'],
  hit: ['hitting'],
  quit: ['quitting'],
  hang: ['hung', 'hanging'],
  shine: ['shone', 'shining'],
  shoot: ['shot', 'shooting'],
  show: ['showed', 'shown', 'showing'],
  overcome: ['overcame', 'overcoming'],
  blow: ['blew', 'blown', 'blowing'],
  steal: ['stole', 'stolen', 'stealing'],
  freeze: ['froze', 'frozen', 'freezing'],
  beat: ['beaten', 'beating'],
  bite: ['bit', 'bitten', 'biting'],
  hide: ['hid', 'hidden', 'hiding'],
  child: ['children'],
  person: ['people'],
  man: ['men'],
  woman: ['women'],
  foot: ['feet'],
  tooth: ['teeth'],
  mouse: ['mice'],
  goose: ['geese'],
  ox: ['oxen'],
  leaf: ['leaves'],
  life: ['lives'],
  wife: ['wives'],
  knife: ['knives'],
  shelf: ['shelves'],
  half: ['halves'],
  loaf: ['loaves'],
  thief: ['thieves'],
  wolf: ['wolves'],
  scarf: ['scarves'],
  fish: ['fish'],
  sheep: ['sheep'],
  deer: ['deer'],
  aircraft: ['aircraft'],
  series: ['series'],
  species: ['species'],
  tomato: ['tomatoes'],
  potato: ['potatoes'],
  hero: ['heroes'],
  echo: ['echoes'],
  good: ['better', 'best'],
  bad: ['worse', 'worst'],
  far: ['farther', 'further', 'farthest', 'furthest'],
  little: ['less', 'least'],
  much: ['more', 'most'],
  many: ['more', 'most'],
  old: ['older', 'elder', 'oldest', 'eldest'],
};

function doubledConsonant(base) {
  return /^[a-z]*[aeiou][bcdfghjklmnpqrstvwxz]$/.test(base) && !/[wxy]$/.test(base);
}

/** Regelmäßige Flexionen für eine rein englische Einwortform. */
function regularForms(base) {
  const forms = new Set([base]);
  if (!/^[a-z]+$/.test(base)) return forms;
  const add = (value) => forms.add(value);
  if (/(?:s|x|z|ch|sh)$/.test(base)) add(`${base}es`);
  else if (/[^aeiou]y$/.test(base)) add(`${base.slice(0, -1)}ies`);
  else add(`${base}s`);
  if (base.endsWith('e')) add(`${base}d`);
  else if (/[^aeiou]y$/.test(base)) add(`${base.slice(0, -1)}ied`);
  else add(`${base}ed`);
  if (base.endsWith('ie')) add(`${base.slice(0, -2)}ying`);
  else if (base.endsWith('e') && !base.endsWith('ee') && base.length > 2) add(`${base.slice(0, -1)}ing`);
  else add(`${base}ing`);
  if (base.endsWith('e')) {
    add(`${base}r`);
    add(`${base}st`);
  } else if (/[^aeiou]y$/.test(base)) {
    add(`${base.slice(0, -1)}ier`);
    add(`${base.slice(0, -1)}iest`);
  } else {
    add(`${base}er`);
    add(`${base}est`);
  }
  if (doubledConsonant(base)) {
    const doubled = `${base}${base.slice(-1)}`;
    add(`${doubled}ed`);
    add(`${doubled}ing`);
    add(`${doubled}er`);
    add(`${doubled}est`);
  }
  return forms;
}

function highlightFormsFor(token) {
  const base = token.toLowerCase();
  const forms = new Set(regularForms(base));
  for (const form of IRREGULAR_FORMS[base] || []) forms.add(form);
  if (base.includes('-')) {
    for (const form of [...forms]) {
      forms.add(form.replaceAll('-', ' '));
      forms.add(form.replaceAll('-', ''));
    }
  }
  return [...forms].filter(Boolean);
}

function boundaryRegex(forms) {
  const alternatives = [...new Set(forms)]
    .sort((a, b) => b.length - a.length)
    .map((form) => escapeRegExp(form))
    .join('|');
  return new RegExp(`(?<![\\p{L}\\p{N}])(${alternatives})(?![\\p{L}\\p{N}])`, 'iu');
}

function markRange(raw, match) {
  return `${escapeHtml(raw.slice(0, match.index))}<mark class="term-mark">${escapeHtml(match[0])}</mark>${escapeHtml(raw.slice(match.index + match[0].length))}`;
}

/**
 * Hebt das Zielwort im Beispielsatz hervor – zuerst exakt, dann in gängigen
 * flektierten Formen (years, taught, got married …). Die Anzeige ist rein
 * visuell; die Antwortprüfung bleibt davon unberührt.
 */
export function highlightTerm(text, term) {
  const raw = String(text ?? '');
  const target = String(term ?? '').trim();
  if (!target) return escapeHtml(raw);
  let match = null;
  try {
    const regex = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(target)}(?![\\p{L}\\p{N}])`, 'iu');
    match = regex.exec(raw);
    if (match) return markRange(raw, match);
    const tokens = target.split(/\s+/).filter(Boolean);
    if (tokens.length > 1) {
      // Ganze Wendung mit flektierten Bestandteilen („went out“, „got married“).
      const pattern = tokens.map((token) => boundaryRegex(highlightFormsFor(token)).source).join('\\s+');
      match = new RegExp(pattern, 'iu').exec(raw);
      if (match) return markRange(raw, match);
      // Sonst den ersten passenden Bestandteil markieren (z. B. bei Einschub:
      // „put on some make-up“).
      for (const token of tokens) {
        match = boundaryRegex(highlightFormsFor(token)).exec(raw);
        if (match) return markRange(raw, match);
      }
    } else {
      match = boundaryRegex(highlightFormsFor(tokens[0])).exec(raw);
      if (match) return markRange(raw, match);
    }
  } catch {
    match = null;
  }
  return escapeHtml(raw);
}

export function exampleBlock(word, { audio = false } = {}) {
  if (!word.exampleEn && !word.exampleDe) {
    return `<div class="example-box example-box--empty">
      <p class="example-empty">Für dieses eigene Wort ist noch kein Beispielsatz hinterlegt. Du kannst ihn beim nächsten CSV-Import ergänzen.</p>
    </div>`;
  }
  return `<div class="example-box">
    <div class="example-box__head">
      <span class="eyebrow">${icon('message', { size: 14 })} Im Satz</span>
      ${audio ? audioButton(word.exampleEn, { label: 'Beispielsatz anhören', small: true }) : ''}
    </div>
    <p class="example-en" lang="en">${highlightTerm(word.exampleEn, word.en)}</p>
    <p class="example-de">${escapeHtml(word.exampleDe)}</p>
  </div>`;
}

/**
 * Audio-Button: nutzt die lokale Browser-Sprachsynthese. Der Klick wird zentral
 * in app.js über [data-speak] behandelt.
 */
export function audioButton(text, { label = 'Englisch anhören', small = false, className = '' } = {}) {
  const safeText = escapeHtml(text);
  return `<button type="button" class="audio-btn ${small ? 'audio-btn--small' : ''} ${className}" data-speak="${safeText}" aria-label="${escapeHtml(label)}: ${safeText}" title="${escapeHtml(label)}">${icon('volume', { size: small ? 15 : 18 })}</button>`;
}

export function keyHint(key) {
  return `<kbd class="kbd">${escapeHtml(key)}</kbd>`;
}

export function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 11) return { de: 'Guten Morgen', en: 'Good morning' };
  if (hour < 18) return { de: 'Guten Tag', en: 'Good afternoon' };
  return { de: 'Guten Abend', en: 'Good evening' };
}

export function todayLabel(dateKey) {
  try {
    const formatted = formatDateDe(dateKey, { weekday: true });
    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  } catch {
    return dateKey;
  }
}

export function topicOptions(words, selected = '') {
  const names = [...new Set(words.map((word) => word.topic))];
  const known = TOPICS.map((topic) => topic.name).filter((name) => names.includes(name));
  const unknown = names.filter((name) => !known.includes(name)).sort((a, b) => a.localeCompare(b, 'de'));
  return [...known, ...unknown]
    .map(
      (name) =>
        `<option value="${escapeHtml(name)}" ${name === selected ? 'selected' : ''}>${escapeHtml(name)}</option>`,
    )
    .join('');
}

export function emptyState({ iconName = 'sparkles', title, text = '', action = '' }) {
  return `<div class="empty-state">
    <div class="empty-state__icon">${icon(iconName, { size: 28 })}</div>
    <h2>${escapeHtml(title)}</h2>
    ${text ? `<p>${escapeHtml(text)}</p>` : ''}
    ${action}
  </div>`;
}

export function topicLabel(topicName) {
  return getTopicByName(topicName);
}

export function clampPercent(value) {
  return Math.max(0, Math.min(100, Number(value) || 0));
}
