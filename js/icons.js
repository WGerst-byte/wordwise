/**
 * Handgezeichnete Inline-SVG-Icons (Stroke-Stil, currentColor).
 * Keine externen Icon-Pakete oder Fonts nötig.
 */

const paths = {
  home: '<path d="M3 10.8 12 3l9 7.8"/><path d="M5.2 9.4V21h13.6V9.4"/><path d="M9.5 21v-6h5v6"/>',
  learn: '<path d="M2.5 5.5c3.4-1 6.4-.5 9.5 1.4 3.1-1.9 6.1-2.4 9.5-1.4v13c-3.4-1-6.4-.5-9.5 1.4-3.1-1.9-6.1-2.4-9.5-1.4z"/><path d="M12 6.9v13"/>',
  words: '<path d="M6.5 3.5h11v17l-5.5-3.8-5.5 3.8z"/><path d="M9.5 8h5M9.5 11.5h3.5"/>',
  progress: '<path d="M3 20h18"/><path d="M6 20v-7h3v7M10.5 20V7h3v13M15 20V11h3v9"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/>',
  upload: '<path d="M12 16V4"/><path d="m7.5 8.5 4.5-4.5 4.5 4.5"/><path d="M4 16v4.5h16V16"/>',
  download: '<path d="M12 4v12"/><path d="m7.5 11.5 4.5 4.5 4.5-4.5"/><path d="M4 16v4.5h16V16"/>',
  settings: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  flame: '<path d="M12 22c4 0 7-2.8 7-6.8 0-2.8-1.7-4.6-3.4-6.3-.5 1.4-1.3 2.1-2.2 2.4.3-3.3-1.3-6-4.2-8.3.2 3-1.4 4.7-2.6 6.3C5.4 11.1 5 12.9 5 15.2 5 19.2 8 22 12 22Z"/><path d="M12 22c1.8 0 3.1-1.3 3.1-3.1 0-1.7-1.2-2.6-2.2-3.9-.3 1-1 1.5-1.6 2.1-.6.6-.9 1.2-.9 2 0 1.7.8 2.9 1.6 2.9Z"/>',
  check: '<path d="m5 12.5 4.2 4.1L19 6.8"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  arrowRight: '<path d="M4 12h16"/><path d="m14 6 6 6-6 6"/>',
  arrowLeft: '<path d="M20 12H4"/><path d="m10 6-6 6 6 6"/>',
  rotate: '<path d="M20 11a8 8 0 1 0-2.4 6.8"/><path d="M20 4.5V11h-6.5"/>',
  volume: '<path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18.2 6.5a7.8 7.8 0 0 1 0 11"/>',
  star: '<path d="m12 3.6 2.6 5.4 5.9.9-4.3 4.2 1 5.9L12 17.2 6.8 20l1-5.9L3.5 9.9l5.9-.9z"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M8.2 14.5A6.5 6.5 0 1 1 15.8 14.5c-.9.7-1.3 1.4-1.4 2.5h-4.8c-.1-1.1-.5-1.8-1.4-2.5Z"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M7.5 3v4M16.5 3v4M3.5 10h17"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01"/>',
  clock: '<circle cx="12" cy="12" r="8.8"/><path d="M12 7v5.3l3.4 2"/>',
  sparkles: '<path d="m12 3 1.6 4.6L18 9.2l-4.4 1.6L12 15.4l-1.6-4.6L6 9.2l4.4-1.6z"/><path d="m19 14 .8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8z"/><path d="m5 14 .7 1.8L7.5 16.5l-1.8.7L5 19l-.7-1.8-1.8-.7 1.8-.7z"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.7 4.7"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.9 13h9.2l.9-13"/><path d="M10 11v5M14 11v5"/>',
  smartphone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.8"/><path d="M10.5 18.5h3"/><path d="M9.5 5.5h5"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/>',
  moon: '<path d="M20 15.2A8.5 8.5 0 0 1 8.8 4 8.5 8.5 0 1 0 20 15.2Z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 10.5v6M12 7.2h.01"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.3h.01"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  chevronRight: '<path d="m9 6 6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  headphones: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="13.5" width="4.2" height="7" rx="1.8"/><rect x="16.8" y="13.5" width="4.2" height="7" rx="1.8"/>',
  shield: '<path d="M12 3 4.5 6v5.5c0 4.5 3 7.8 7.5 9.5 4.5-1.7 7.5-5 7.5-9.5V6z"/><path d="m8.7 11.8 2.3 2.3 4.3-4.5"/>',
  wifiOff: '<path d="M3 3l18 18"/><path d="M8.5 15.5a5 5 0 0 1 7 0"/><path d="M5.5 12a9 9 0 0 1 2.1-1.5M12 8.5c2.3 0 4.4.9 6 2.3"/><path d="M2.5 8.5a14 14 0 0 1 3-1.9M10.5 4.7A14 14 0 0 1 21.5 8.5"/><path d="M12 19h.01"/>',
  clockRotate: '<path d="M4 5v5h5"/><path d="M4.7 10a8.2 8.2 0 1 1 1.8 7"/><path d="M12 8v4.5l3 1.8"/>',
  hash: '<path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/>',
  heart: '<path d="M12 20.5S3.8 15.7 3.8 9.7A4.7 4.7 0 0 1 12 6.8a4.7 4.7 0 0 1 8.2 2.9c0 6-8.2 10.8-8.2 10.8Z"/>',
  shirt: '<path d="m8.5 4-4.7 2.4 2 4 3-1.2V20h6.4V9.2l3 1.2 2-4L15.5 4a3.5 3.5 0 0 1-7 0Z"/>',
  utensils: '<path d="M6 3v7a2 2 0 0 0 4 0V3M8 3v18M17 3c-2 2.5-2.3 5.3-2.3 7.5H17V3ZM17 10.5V21"/>',
  cup: '<path d="M4 6h12v8a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 8h2a3 3 0 0 1 0 6h-2M7 3.5v1M10.5 3v1.5"/>',
  map: '<path d="m3 6 6-2.5L15 6l6-2.5v15L15 21l-6-2.5L3 21z"/><path d="M9 3.5v15M15 6v15"/>',
  leaf: '<path d="M20 4C10 4 4.5 8.3 4.5 14.5c0 2 .8 3.7 2 5C8 16 10.7 12.5 15 10c-3.6 3.3-6.2 6.2-7.5 9.5C15 21 20 15.5 20 4Z"/>',
  graduation: '<path d="m2.5 9 9.5-4.5L21.5 9 12 13.5z"/><path d="M6.5 11.3V16c0 2 2.8 3.7 5.5 3.7S17.5 18 17.5 16v-4.7M21.5 9v5"/>',
  music: '<path d="M9 18V5.5l11-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  zap: '<path d="M13 2.5 4.5 13.5H11l-1 8 9-12h-6.5z"/>',
  message: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M2.8 20c.3-3.6 2.6-5.8 6.2-5.8s5.9 2.2 6.2 5.8"/><path d="M16 5.2a3.2 3.2 0 0 1 0 6.1M17.5 14.6c2.2.5 3.5 2.3 3.7 5.4"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-.9 2-2 0-1.3-1.1-1.7-1.1-2.6 0-.9.7-1.5 1.8-1.5H17a4 4 0 0 0 4-4c0-4.4-4-7.9-9-7.9Z"/><circle cx="7.5" cy="10" r="1"/><circle cx="10" cy="6.8" r="1"/><circle cx="14.2" cy="6.8" r="1"/><circle cx="17" cy="10" r="1"/>',
  book: '<path d="M4 5.5c2.6-.8 5.3-.5 8 1 2.7-1.5 5.4-1.8 8-1v13c-2.6-.8-5.3-.5-8 1-2.7-1.5-5.4-1.8-8-1z"/><path d="M12 6.5v13"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2.5"/><path d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10"/><path d="M12 14.5v2.5"/>',
  play: '<path d="M8 5.5v13l11-6.5z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
};

const TOPIC_ICON_NAMES = [
  'hash',
  'palette',
  'users',
  'heart',
  'shirt',
  'utensils',
  'cup',
  'home',
  'map',
  'leaf',
  'graduation',
  'music',
  'sparkles',
  'zap',
  'message',
];

export function icon(name, { size = 20, className = '', label = null } = {}) {
  const content = paths[name] || paths.info;
  const a11y = label
    ? `role="img" aria-label="${String(label).replace(/"/g, '&quot;')}"`
    : 'aria-hidden="true" focusable="false"';
  return `<svg class="icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${a11y}>${content}</svg>`;
}

export function topicIcon(topicId) {
  const index = Math.max(0, Number(String(topicId).replace('topic-', '')) - 1);
  return TOPIC_ICON_NAMES[index % TOPIC_ICON_NAMES.length];
}

export function topicTone(topicId) {
  const index = Math.max(0, Number(String(topicId).replace('topic-', '')) - 1);
  return index % 6;
}

export function logoSvg({ size = 40, className = '' } = {}) {
  return `<svg class="brand-mark ${className}" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="Wordwise">
    <rect width="64" height="64" rx="19" fill="var(--brand)"/>
    <circle cx="45" cy="19" r="6.5" fill="var(--gold)"/>
    <path d="M15 21.5h27.5a6.5 6.5 0 0 1 6.5 6.5v9.5a6.5 6.5 0 0 1-6.5 6.5H31l-9.5 7.5v-7.5H21a6 6 0 0 1-6-6V21.5Z" fill="var(--cream)"/>
    <path d="M21.2 28.2 25.3 36.4 29.6 29.1 33.9 36.4 38 28.2" stroke="var(--brand-deep)" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}
