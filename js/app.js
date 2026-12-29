/**
 * Wordwise – Application Shell, Router, Speicher, Dialoge und PWA-Logik.
 */

import { toDateKey } from './core/dates.js';
import { calculateStreak, countDue } from './core/srs.js';
import {
  SCHEMA_VERSION,
  createBackup,
  createDefaultState,
  dailyGoalProgress,
  normalizeState,
  pruneStateToWords,
  validateBackup,
} from './core/state.js';
import { buildSession } from './core/selection.js';
import { createLexicon } from './core/matching.js';
import { clearSession, readSession, readState, writeSession, writeState } from './store.js';
import { BASE_WORDS, META, createWordLookup, getAllWords } from './data.js';
import { icon, logoSvg } from './icons.js';
import { escapeHtml } from './ui.js';
import {
  createSessionFromPlan,
  ensureCurrentExercise,
  isResumableSession,
  submitAnswer,
  applyEasyGrade,
  advanceSession,
} from './session.js';

import renderWelcome from './views/welcome.js';
import renderDashboard from './views/dashboard.js';
import renderLearn from './views/learn.js';
import renderLibrary from './views/library.js';
import renderProgress from './views/progress.js';
import renderData from './views/data.js';
import renderSettings from './views/settings.js';

const ROUTES = {
  '/willkommen': { title: 'Willkommen', render: renderWelcome },
  '/heute': { title: 'Heute', render: renderDashboard },
  '/lernen': { title: 'Lernen', render: renderLearn },
  '/wortschatz': { title: 'Wortschatz', render: renderLibrary },
  '/fortschritt': { title: 'Fortschritt', render: renderProgress },
  '/daten': { title: 'Import & Daten', render: renderData },
  '/einstellungen': { title: 'Einstellungen', render: renderSettings },
};

const PRIMARY_NAV = [
  { path: '/heute', label: 'Heute', icon: 'home' },
  { path: '/lernen', label: 'Lernen', icon: 'learn', badge: true },
  { path: '/wortschatz', label: 'Wortschatz', icon: 'words' },
  { path: '/fortschritt', label: 'Fortschritt', icon: 'progress' },
];

const SECONDARY_NAV = [
  { path: '/daten', label: 'Import & Daten', icon: 'upload' },
  { path: '/einstellungen', label: 'Einstellungen', icon: 'settings' },
];

const MOBILE_NAV = [
  { path: '/heute', label: 'Heute', icon: 'home' },
  { path: '/lernen', label: 'Lernen', icon: 'learn', badge: true },
  { path: '/wortschatz', label: 'Wortschatz', icon: 'words' },
  { path: '/fortschritt', label: 'Fortschritt', icon: 'progress' },
  { path: '/einstellungen', label: 'Mehr', icon: 'settings', match: ['/daten'], ariaLabel: 'Mehr – Einstellungen, Import und Backup' },
];

const appEl = document.getElementById('app');
let mainEl = document.getElementById('main');
const toastRegion = document.getElementById('toast-region');
const modalRoot = document.getElementById('modal-root');
const announcer = document.getElementById('sr-announcer');

let state;
let stateLoadError = null;
let derived = null;
let session = null;
let currentPath = '/heute';
let currentCleanup = null;
let renderToken = 0;
let currentModal = null;
let deferredInstallPrompt = null;
let updateWorker = null;
let updateRequested = false;
let updateReloading = false;
let updateNotified = false;
let storageErrorShown = false;
let audioSupported = false;
let speechVoices = [];
let leaveGuard = null;
let lastRenderedHash = '#/heute';

const systemTheme = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
const reducedMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

// ---------------------------------------------------------------------------
// Startzustand
// ---------------------------------------------------------------------------

const initialRead = readState();
state = initialRead.state;
stateLoadError = initialRead.error;

function refreshDerived() {
  const words = getAllWords(state);
  derived = {
    state,
    words,
    wordMap: createWordLookup(words),
    lexicon: createLexicon(words),
  };
  return derived;
}

function getDerived() {
  if (!derived || derived.state !== state) refreshDerived();
  return derived;
}

function getToday() {
  return toDateKey(new Date());
}

// ---------------------------------------------------------------------------
// Theme & Audio
// ---------------------------------------------------------------------------

function applyTheme() {
  const preference = state?.settings?.theme || 'system';
  const resolved = preference === 'dark' || (preference === 'system' && systemTheme?.matches) ? 'dark' : 'light';
  document.documentElement.dataset.theme = resolved;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', resolved === 'dark' ? '#101B17' : '#F5EFE4');
}

function applyTextPreferences() {
  const size = state?.settings?.textSize || 'normal';
  if (size === 'normal') delete document.documentElement.dataset.textSize;
  else document.documentElement.dataset.textSize = size;
  if (state?.settings?.reduceMotion) document.documentElement.dataset.reduceMotion = 'true';
  else delete document.documentElement.dataset.reduceMotion;
}

function prefersReducedMotion() {
  return Boolean(reducedMotion?.matches) || Boolean(state?.settings?.reduceMotion);
}

function loadVoices() {
  if (!audioSupported) return;
  try {
    speechVoices = window.speechSynthesis.getVoices() || [];
  } catch {
    speechVoices = [];
  }
}

function setupAudio() {
  audioSupported = typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance !== 'undefined';
  if (!audioSupported) return;
  loadVoices();
  try {
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
  } catch {
    // Ältere Browser kennen das Event nicht; dann bleibt die Stimmenliste leer.
  }
}

function speakEnglish(text) {
  const value = String(text ?? '').trim();
  if (!value) return;
  if (!audioSupported) {
    toast('Dein Browser bietet keine Sprachausgabe. Die Lerninhalte funktionieren auch ohne Audio.', { type: 'info' });
    return;
  }
  if (!state.settings.audioEnabled) {
    toast('Audio ist in den Einstellungen ausgeschaltet.', { type: 'info' });
    return;
  }
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    if (speechVoices.length === 0) loadVoices();
    const utterance = new SpeechSynthesisUtterance(value);
    utterance.lang = 'en-GB';
    utterance.rate = 0.88;
    utterance.pitch = 1;
    const englishVoice =
      speechVoices.find((voice) => voice.lang?.toLowerCase() === 'en-gb') ||
      speechVoices.find((voice) => voice.lang?.toLowerCase().startsWith('en'));
    if (englishVoice) utterance.voice = englishVoice;
    synth.speak(utterance);
  } catch {
    toast('Die Sprachausgabe konnte nicht gestartet werden.', { type: 'error' });
  }
}

// ---------------------------------------------------------------------------
// Toast & Ansagen
// ---------------------------------------------------------------------------

function toast(message, { type = 'info', duration = 4500, actionLabel = null, onAction = null } = {}) {
  if (!toastRegion) return () => {};
  while (toastRegion.children.length >= 4) {
    toastRegion.firstElementChild?.remove();
  }
  const iconName = type === 'success' ? 'check' : type === 'error' ? 'alert' : type === 'warning' ? 'alert' : 'info';
  const element = document.createElement('div');
  element.className = `toast toast--${type}`;
  element.setAttribute('role', type === 'error' ? 'alert' : 'status');
  element.innerHTML = `
    <span class="toast__icon">${icon(iconName, { size: 18 })}</span>
    <p class="toast__text">${escapeHtml(message)}</p>
    ${actionLabel ? '<button type="button" class="toast__action"></button>' : ''}
    <button type="button" class="toast__close" aria-label="Hinweis schließen">${icon('x', { size: 15 })}</button>
  `;
  const text = element.querySelector('.toast__text');
  if (text) text.textContent = message;
  let timer = null;
  let remaining = duration;
  let startedAt = 0;
  const dismiss = () => {
    if (!element.isConnected) return;
    if (timer) window.clearTimeout(timer);
    element.classList.add('is-leaving');
    window.setTimeout(() => element.remove(), 180);
  };
  const startTimer = () => {
    if (duration <= 0) return;
    startedAt = Date.now();
    timer = window.setTimeout(dismiss, remaining);
  };
  const pauseTimer = () => {
    if (duration <= 0 || !timer) return;
    window.clearTimeout(timer);
    timer = null;
    remaining = Math.max(1000, remaining - (Date.now() - startedAt));
  };
  const actionButton = element.querySelector('.toast__action');
  if (actionButton && actionLabel) {
    actionButton.textContent = actionLabel;
    actionButton.addEventListener('click', () => {
      dismiss();
      if (typeof onAction === 'function') onAction();
    });
  }
  element.querySelector('.toast__close')?.addEventListener('click', dismiss);
  element.addEventListener('mouseenter', pauseTimer);
  element.addEventListener('focusin', pauseTimer);
  element.addEventListener('mouseleave', () => {
    if (!timer) startTimer();
  });
  toastRegion.appendChild(element);
  window.requestAnimationFrame(() => element.classList.add('is-visible'));
  startTimer();
  return dismiss;
}

function announce(message) {
  if (!announcer) return;
  announcer.textContent = '';
  window.setTimeout(() => {
    announcer.textContent = String(message ?? '');
  }, 40);
}

function showStorageError() {
  if (storageErrorShown) return;
  storageErrorShown = true;
  toast(
    'Speichern im Browser war nicht möglich (z. B. privater Modus oder voller Speicher). Deine Änderungen bleiben nur in dieser Sitzung.',
    { type: 'error', duration: 9000 },
  );
}

// ---------------------------------------------------------------------------
// Modal-System
// ---------------------------------------------------------------------------

function closeModal(result, { restoreFocus = true } = {}) {
  if (!currentModal) return;
  const modal = currentModal;
  currentModal = null;
  document.removeEventListener('keydown', modal.keyHandler, true);
  modal.backdrop.remove();
  document.documentElement.classList.remove('modal-open');
  if (appEl) appEl.inert = false;
  if (restoreFocus && modal.previousFocus && document.contains(modal.previousFocus)) {
    queueMicrotask(() => {
      try {
        modal.previousFocus.focus({ preventScroll: true });
      } catch {
        // Fokusziel kann inzwischen verschwunden sein.
      }
    });
  }
  if (typeof modal.onClose === 'function') {
    try {
      modal.onClose(result);
    } catch {
      // Ein onClose-Fehler darf die Oberfläche nicht blockieren.
    }
  }
}

function openModal({
  eyebrow = '',
  title = '',
  subtitle = '',
  content = '',
  size = 'md',
  className = '',
  dismissible = true,
  onMount = null,
  onClose = null,
} = {}) {
  if (currentModal) closeModal(undefined, { restoreFocus: false });
  const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.dataset.modalBackdrop = '';
  backdrop.innerHTML = `
    <section class="modal modal--${escapeHtml(size)} ${escapeHtml(className)}" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1">
      <header class="modal__head">
        <div class="modal__heading">
          ${eyebrow ? `<p class="eyebrow">${escapeHtml(eyebrow)}</p>` : ''}
          <h2 id="modal-title" class="modal__title">${escapeHtml(title)}</h2>
          ${subtitle ? `<p class="modal__subtitle">${escapeHtml(subtitle)}</p>` : ''}
        </div>
        ${dismissible ? `<button type="button" class="icon-btn modal__close" data-modal-close aria-label="Dialog schließen" title="Schließen">${icon('x', { size: 20 })}</button>` : ''}
      </header>
      <div class="modal__body"></div>
    </section>
  `;
  const modalEl = backdrop.querySelector('.modal');
  const bodyEl = backdrop.querySelector('.modal__body');
  if (content instanceof Node) bodyEl.appendChild(content);
  else bodyEl.innerHTML = String(content ?? '');

  const keyHandler = (event) => {
    if (!currentModal || currentModal.modalEl !== modalEl) return;
    if (event.key === 'Escape') {
      if (dismissible) {
        event.preventDefault();
        event.stopPropagation();
        currentModal.close();
      }
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = [...modalEl.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(
      (element) => !element.hasAttribute('hidden') && element.getClientRects().length > 0,
    );
    if (focusable.length === 0) {
      event.preventDefault();
      modalEl.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || !modalEl.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !modalEl.contains(active))) {
      event.preventDefault();
      first.focus();
    }
  };

  const close = (result, options = {}) => {
    if (!currentModal || currentModal.modalEl !== modalEl) return;
    closeModal(result, options);
  };
  currentModal = { backdrop, modalEl, previousFocus, onClose, keyHandler, close, dismissible };

  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop && dismissible) close();
  });
  modalEl.addEventListener('click', (event) => {
    const closer = event.target.closest('[data-modal-close]');
    if (closer && modalEl.contains(closer)) close();
  });
  document.addEventListener('keydown', keyHandler, true);
  modalRoot.appendChild(backdrop);
  document.documentElement.classList.add('modal-open');
  if (appEl) appEl.inert = true;
  if (typeof onMount === 'function') {
    try {
      onMount(modalEl, close);
    } catch {
      // Die Ansicht bleibt bedienbar, auch wenn ein Zusatzlistener fehlschlägt.
    }
  }
  window.requestAnimationFrame(() => backdrop.classList.add('is-open'));
  const autofocus = modalEl.querySelector('[data-autofocus]');
  if (autofocus instanceof HTMLElement && autofocus.getClientRects().length > 0) {
    autofocus.focus({ preventScroll: true });
  } else {
    modalEl.focus({ preventScroll: true });
  }
  return { close, modalEl, backdrop };
}

function confirmDialog({
  title,
  message,
  confirmLabel = 'Bestätigen',
  cancelLabel = 'Abbrechen',
  danger = false,
  iconName = danger ? 'alert' : 'info',
} = {}) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      resolve(Boolean(value));
    };
    const safeMessage = escapeHtml(message || '').replace(/\n/g, '<br>');
    openModal({
      title: title || 'Bist du sicher?',
      size: 'sm',
      dismissible: true,
      content: `
        <div class="confirm-dialog">
          <div class="confirm-dialog__icon ${danger ? 'is-danger' : ''}">${icon(iconName, { size: 24 })}</div>
          ${safeMessage ? `<p class="confirm-dialog__text">${safeMessage}</p>` : ''}
          <div class="confirm-dialog__actions">
            <button type="button" class="btn btn-secondary" data-confirm-cancel ${danger ? 'data-autofocus' : ''}>${escapeHtml(cancelLabel)}</button>
            <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-confirm-ok ${danger ? '' : 'data-autofocus'}>${escapeHtml(confirmLabel)}</button>
          </div>
        </div>
      `,
      onMount(modalEl, close) {
        modalEl.querySelector('[data-confirm-cancel]')?.addEventListener('click', () => close(false));
        modalEl.querySelector('[data-confirm-ok]')?.addEventListener('click', () => close(true));
      },
      onClose(result) {
        finish(result);
      },
    });
  });
}

function openShortcuts() {
  openModal({
    eyebrow: 'Schneller unterwegs',
    title: 'Tastenkürzel',
    size: 'md',
    dismissible: true,
    content: `
      <div class="shortcut-groups">
        <section>
          <h3 class="detail-title">In einer Lerneinheit</h3>
          <dl class="shortcut-list">
            <div><dt><kbd class="kbd">1</kbd> – <kbd class="kbd">4</kbd></dt><dd>Antwort in Multiple Choice wählen</dd></div>
            <div><dt><kbd class="kbd">Enter</kbd></dt><dd>Antwort prüfen oder zur nächsten Karte weitergehen</dd></div>
            <div><dt><kbd class="kbd">H</kbd> / <kbd class="kbd">Alt</kbd>+<kbd class="kbd">H</kbd></dt><dd>Tipp einblenden (wenn verfügbar); mit Alt auch im Schreibfeld</dd></div>
            <div><dt><kbd class="kbd">L</kbd> / <kbd class="kbd">Alt</kbd>+<kbd class="kbd">L</kbd></dt><dd>Englisch anhören; mit Alt auch im Schreibfeld</dd></div>
            <div><dt><kbd class="kbd">E</kbd></dt><dd>Nach richtiger Antwort: als „leicht“ bewerten</dd></div>
            <div><dt><kbd class="kbd">Esc</kbd></dt><dd>Offenen Dialog schließen</dd></div>
          </dl>
        </section>
        <section>
          <h3 class="detail-title">Überall</h3>
          <dl class="shortcut-list">
            <div><dt><kbd class="kbd">?</kbd></dt><dd>Diese Übersicht öffnen</dd></div>
            <div><dt><kbd class="kbd">Tab</kbd></dt><dd>Zwischen Bedienelementen wechseln</dd></div>
            <div><dt><kbd class="kbd">Enter</kbd> / <kbd class="kbd">Leertaste</kbd></dt><dd>Schaltflächen und Links auslösen</dd></div>
          </dl>
        </section>
      </div>
      <div class="callout">
        <p class="callout__label">${icon('info', { size: 15 })} Gut zu wissen</p>
        <p>Buchstaben wie <kbd class="kbd">H</kbd> und <kbd class="kbd">L</kbd> bleiben im Schreibfeld deiner Eingabe vorbehalten. Für Tipp und Aussprache nutzt du dort <kbd class="kbd">Alt</kbd>+<kbd class="kbd">H</kbd> bzw. <kbd class="kbd">Alt</kbd>+<kbd class="kbd">L</kbd> – oder einfach die Schaltflächen.</p>
      </div>
    `,
  });
}

// ---------------------------------------------------------------------------
// Installation (PWA)
// ---------------------------------------------------------------------------

function isStandalone() {
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
      window.matchMedia?.('(display-mode: window-controls-overlay)')?.matches ||
      window.navigator.standalone === true,
  );
}

function updateInstallUi() {
  const installed = isStandalone();
  document.querySelectorAll('[data-install]').forEach((button) => {
    button.hidden = installed;
  });
  document.querySelectorAll('[data-install-hint]').forEach((element) => {
    element.hidden = !installed;
  });
}

function installInstructionsHtml() {
  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isFirefox = /Firefox\//i.test(ua);
  const steps = isIos
    ? `<ol class="install-steps">
        <li><strong>In Safari öffnen:</strong> Falls du gerade in einer anderen App bist, kopiere die Adresse und öffne sie in Safari.</li>
        <li><strong>Teilen-Menü antippen:</strong> Tippe unten auf das Teilen-Symbol ${icon('upload', { size: 16 })}.</li>
        <li><strong>„Zum Home-Bildschirm“ wählen</strong> und oben rechts auf „Hinzufügen“ tippen.</li>
        <li><strong>Wordwise starten:</strong> Auf dem Home-Bildschirm erscheint ein eigenes Icon; die App läuft dann im Vollbild.</li>
      </ol>`
    : isAndroid
      ? `<ol class="install-steps">
          <li><strong>In Chrome öffnen:</strong> Die Seite muss über <code>https://</code> geladen sein (z. B. GitHub Pages).</li>
          <li><strong>Menü öffnen:</strong> Tippe oben rechts auf die drei Punkte.</li>
          <li><strong>„App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen</strong> und bestätigen.</li>
          <li><strong>Wordwise starten:</strong> Das Icon liegt danach bei deinen Apps bzw. auf dem Homescreen.</li>
        </ol>`
      : `<ol class="install-steps">
          <li><strong>Browser-Adressleiste ansehen:</strong> In Chrome oder Edge erscheint rechts oft ein Installations-Symbol ${icon('smartphone', { size: 16 })} oder „App installieren“.</li>
          <li><strong>Alternativ das Browsermenü öffnen</strong> (drei Punkte) und „Wordwise installieren“ bzw. „App installieren“ wählen.</li>
          <li><strong>Fertig:</strong> Wordwise startet in einem eigenen Fenster und erscheint in deiner App-Liste.</li>
          ${isFirefox ? '<li><strong>Hinweis für Firefox:</strong> Die Desktop-Installation als PWA ist je nach Version eingeschränkt. Nutze für die Installation am besten Chrome oder Edge.</li>' : ''}
        </ol>`;
  return `
    <div class="install-guide">
      <p class="install-lead">${icon('smartphone', { size: 20 })} Wordwise lässt sich wie eine echte App installieren – mit eigenem Icon, Vollbild und Offline-Zugriff.</p>
      ${steps}
      <div class="callout callout--tip">
        <p class="callout__label">${icon('shield', { size: 15 })} Ohne Konto, ohne Store</p>
        <p>Die Installation ist eine Browser-Funktion (PWA). Es gibt keinen App-Store, keine Anmeldung und keine Kosten. Nach dem ersten Laden funktioniert Wordwise auch ohne Internet.</p>
      </div>
    </div>
  `;
}

async function promptInstall() {
  if (isStandalone()) {
    toast('Wordwise ist auf diesem Gerät bereits als App installiert.', { type: 'success' });
    return;
  }
  if (deferredInstallPrompt) {
    const promptEvent = deferredInstallPrompt;
    deferredInstallPrompt = null;
    try {
      promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice?.outcome === 'accepted') {
        toast('Wordwise wird installiert. Viel Freude damit!', { type: 'success' });
      } else {
        toast('Kein Problem – du kannst Wordwise jederzeit über das Browsermenü installieren.', { type: 'info' });
      }
    } catch {
      openModal({
        eyebrow: 'Installation',
        title: 'Wordwise als App nutzen',
        size: 'md',
        content: installInstructionsHtml(),
      });
    }
    updateInstallUi();
    return;
  }
  openModal({
    eyebrow: 'Installation',
    title: 'Wordwise als App nutzen',
    size: 'md',
    content: installInstructionsHtml(),
  });
}

// ---------------------------------------------------------------------------
// Shell & Router
// ---------------------------------------------------------------------------

function navLink(item, extraClass = '') {
  const badge = item.badge
    ? `<span class="nav-item__count" id="nav-learn-count" hidden></span>`
    : '';
  return `<a href="#${item.path}" class="nav-item ${extraClass}" data-route="${item.path}"${item.match ? ` data-route-match="${escapeHtml(item.match.join(','))}"` : ''}>
    <span class="nav-item__icon">${icon(item.icon, { size: 20 })}</span>
    <span class="nav-item__label">${escapeHtml(item.label)}</span>
    ${badge}
  </a>`;
}

function renderShell() {
  const sidebar = `
    <aside class="sidebar" aria-label="Seitennavigation">
      <div class="sidebar__top">
        <a class="brand" href="#/heute" aria-label="wordwise – Englisch, das bleibt. Zur Übersicht">
          ${logoSvg({ size: 44 })}
          <span class="brand__text">
            <span class="brand__name">wordwise</span>
            <span class="brand__tag">Englisch, das bleibt.</span>
          </span>
        </a>
        <nav class="nav" aria-label="Hauptnavigation">
          <p class="nav__label">Lernen</p>
          ${PRIMARY_NAV.map((item) => navLink(item)).join('')}
          <p class="nav__label nav__label--second">Verwalten</p>
          ${SECONDARY_NAV.map((item) => navLink(item)).join('')}
        </nav>
      </div>
      <div class="sidebar__bottom">
        <button type="button" class="sidebar-install" data-install>
          <span class="sidebar-install__icon">${icon('smartphone', { size: 19 })}</span>
          <span class="sidebar-install__text"><strong>App installieren</strong><small>Auch offline auf dem Homescreen</small></span>
          ${icon('arrowRight', { size: 16 })}
        </button>
        <div class="sidebar-status">
          <span id="connection-pill" class="connection-pill"><span class="connection-dot" aria-hidden="true"></span><span class="connection-text">Offline bereit</span></span>
          <button type="button" class="sidebar-help" data-action="shortcuts">${icon('info', { size: 15 })}<span>Tastenkürzel</span></button>
        </div>
        <p class="sidebar-version">Wordwise 1.0 · ${new Intl.NumberFormat('de-DE').format(META.wordCount)} Wörter</p>
      </div>
    </aside>
  `;
  const topbar = `
    <header class="topbar">
      <a class="topbar__brand" href="#/heute" aria-label="wordwise – Startseite">
        ${logoSvg({ size: 34 })}
        <span>wordwise</span>
      </a>
      <div class="topbar__right">
        <span id="topbar-offline" class="topbar-offline" hidden>${icon('wifiOff', { size: 15 })}<span>Offline</span></span>
        <a class="streak-chip" id="streak-link" href="#/fortschritt" aria-label="Lernserie ansehen">
          <span class="streak-chip__flame">${icon('flame', { size: 17 })}</span>
          <span class="streak-chip__text"><strong id="streak-count">0</strong> <span id="streak-unit">Tage</span></span>
        </a>
        <button type="button" class="icon-btn topbar__install" data-install aria-label="App installieren" title="App installieren">${icon('smartphone', { size: 19 })}</button>
      </div>
    </header>
  `;
  const bottomNav = `
    <nav class="bottom-nav" aria-label="Mobile Navigation">
      ${MOBILE_NAV.map(
        (item) => `<a href="#${item.path}" class="bottom-nav__item" data-route="${item.path}"${item.match ? ` data-route-match="${escapeHtml(item.match.join(','))}"` : ''}${item.ariaLabel ? ` aria-label="${escapeHtml(item.ariaLabel)}"` : ''}>
          <span class="bottom-nav__icon">${icon(item.icon, { size: 21 })}${item.badge ? '<span class="bottom-nav__count" data-learn-count hidden></span>' : ''}</span>
          <span class="bottom-nav__label">${escapeHtml(item.label)}</span>
        </a>`,
      ).join('')}
    </nav>
  `;
  appEl.classList.remove('is-booting');
  appEl.removeAttribute('aria-busy');
  appEl.innerHTML = `
    ${sidebar}
    <div class="workspace">
      ${topbar}
      <main id="main" tabindex="-1" class="main"></main>
    </div>
    ${bottomNav}
  `;
  // mainEl-Referenz nach Neuaufbau aktualisieren.
  mainEl = document.getElementById('main');
}

function updateShell() {
  const today = getToday();
  document.querySelectorAll('[data-route]').forEach((link) => {
    const aliases = (link.getAttribute('data-route-match') || '').split(',').filter(Boolean);
    const active = link.getAttribute('data-route') === currentPath || aliases.includes(currentPath);
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  appEl.classList.toggle('is-onboarding', currentPath === '/willkommen');
  const streak = calculateStreak(state.activity, today);
  const streakCount = document.getElementById('streak-count');
  const streakUnit = document.getElementById('streak-unit');
  if (streakCount) streakCount.textContent = String(streak);
  if (streakUnit) streakUnit.textContent = streak === 1 ? 'Tag' : 'Tage';
  const streakLink = document.getElementById('streak-link');
  if (streakLink) {
    streakLink.setAttribute(
      'aria-label',
      streak === 1 ? '1 Tag in Folge gelernt – zum Fortschritt' : `${streak} Tage in Folge gelernt – zum Fortschritt`,
    );
  }
  const dueCount = countDue(state.reviews, today);
  document.querySelectorAll('#nav-learn-count, [data-learn-count]').forEach((dueBadge) => {
    dueBadge.hidden = dueCount === 0;
    dueBadge.textContent = dueCount > 99 ? '99+' : String(dueCount);
    dueBadge.setAttribute('aria-label', `${dueCount} fällige Karten`);
  });
  updateInstallUi();
  updateOnlineUi();
}

function updateOnlineUi() {
  const online = navigator.onLine !== false;
  const topbarOffline = document.getElementById('topbar-offline');
  if (topbarOffline) topbarOffline.hidden = online;
  const pill = document.getElementById('connection-pill');
  if (pill) {
    pill.classList.toggle('is-offline', !online);
    const text = pill.querySelector('.connection-text');
    if (text) text.textContent = online ? 'Offline bereit' : 'Offline – du kannst weiterlernen';
  }
}

function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/heute';
  const [pathPart, queryPart = ''] = raw.split('?');
  let path = pathPart || '/heute';
  if (!path.startsWith('/')) path = `/${path}`;
  return { path, query: new URLSearchParams(queryPart) };
}

function navigate(path) {
  const target = path.startsWith('/') ? path : `/${path}`;
  const nextHash = `#${target}`;
  if (location.hash === nextHash) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    location.hash = nextHash;
  }
}

let shellReady = false;

async function renderRoute({ initial = false } = {}) {
  const token = ++renderToken;
  if (currentModal) closeModal(undefined, { restoreFocus: false });
  if (typeof currentCleanup === 'function') {
    try {
      await currentCleanup();
    } catch {
      // Aufräumfehler werden nicht an die Lernenden weitergereicht.
    }
  }
  currentCleanup = null;

  const { path: rawPath, query } = parseHash();
  let path = rawPath;
  const onboarded = Boolean(state.meta.onboarded);
  if (!onboarded && path !== '/willkommen') {
    history.replaceState(null, '', '#/willkommen');
    path = '/willkommen';
  } else if (onboarded && path === '/willkommen') {
    history.replaceState(null, '', '#/heute');
    path = '/heute';
  }
  if (!ROUTES[path]) {
    history.replaceState(null, '', onboarded ? '#/heute' : '#/willkommen');
    path = onboarded ? '/heute' : '/willkommen';
  }
  lastRenderedHash = location.hash || '#/heute';
  if (currentPath === '/lernen' && path !== '/lernen' && session?.status === 'done') {
    session = null;
  }
  currentPath = path;
  updateShell();

  const route = ROUTES[path];
  document.title = path === '/willkommen' ? 'Wordwise – Englisch, das bleibt.' : `${route.title} · Wordwise`;
  // Frisches <main>-Element pro Ansicht: alte Listener verschwinden mit dem
  // alten Knoten und können in der neuen Ansicht nicht versehentlich greifen.
  const freshMain = document.createElement('main');
  freshMain.id = 'main';
  freshMain.className = 'main';
  freshMain.tabIndex = -1;
  freshMain.dataset.route = path;
  freshMain.setAttribute('aria-label', route.title);
  mainEl.replaceWith(freshMain);
  mainEl = freshMain;
  if (!initial || path !== '/willkommen') {
    window.scrollTo(0, 0);
    mainEl.focus({ preventScroll: true });
  }
  if (token !== renderToken) return;
  try {
    const cleanup = await route.render(mainEl, ctx, { query, path });
    if (token === renderToken) currentCleanup = typeof cleanup === 'function' ? cleanup : null;
  } catch (error) {
    if (token !== renderToken) return;
    mainEl.innerHTML = `
      <section class="page">
        <div class="empty-state">
          <div class="empty-state__icon">${icon('alert', { size: 28 })}</div>
          <h1>Das hat nicht ganz geklappt.</h1>
          <p>Die Ansicht konnte nicht geladen werden. Deine Lernstände sind lokal gespeichert und bleiben erhalten.</p>
          <button type="button" class="btn btn-primary" data-action="retry-route">Erneut versuchen</button>
        </div>
      </section>
    `;
    mainEl.querySelector('[data-action="retry-route"]')?.addEventListener('click', () => renderRoute());
  }
}

// ---------------------------------------------------------------------------
// Session-Steuerung
// ---------------------------------------------------------------------------

function prepareSession() {
  if (!session || session.status !== 'active') return session;
  const { state: current, words, lexicon } = (() => {
    const d = getDerived();
    return { state, words: d.words, lexicon: d.lexicon };
  })();
  ensureCurrentExercise(session, { state: current, words, lexicon });
  writeSession(session);
  return session;
}

function startSession({ fresh = true } = {}) {
  if (!fresh && session?.status === 'active') return { started: false, resumed: true, session };
  const today = getToday();
  const d = getDerived();
  const plan = buildSession({
    words: d.words,
    reviews: state.reviews,
    settings: state.settings,
    today,
  });
  if (plan.items.length === 0) {
    session = null;
    clearSession();
    return { started: false, empty: true, plan };
  }
  session = createSessionFromPlan(plan, today, Date.now());
  ensureCurrentExercise(session, { state, words: d.words, lexicon: d.lexicon });
  writeSession(session);
  return { started: true, empty: false, plan, session };
}

function submitSessionAnswer({ input = '', optionIndex = null, reveal = false } = {}) {
  if (!session || session.status !== 'active') return { error: 'Es läuft gerade keine Einheit.' };
  const today = getToday();
  const d = getDerived();
  const result = submitAnswer({
    session,
    state,
    input,
    optionIndex,
    reveal,
    today,
    words: d.words,
    lexicon: d.lexicon,
    now: Date.now(),
  });
  if (result.error) return result;
  commitState(result.state);
  writeSession(session);
  return { feedback: result.feedback };
}

function advanceSessionFlow() {
  if (!session || session.status !== 'active' || session.phase !== 'feedback') return { completed: false };
  const today = getToday();
  const result = advanceSession({ session, state, today, now: Date.now() });
  commitState(result.state);
  if (result.completed) {
    writeSession(null);
    return { completed: true };
  }
  const d = getDerived();
  ensureCurrentExercise(session, { state, words: d.words, lexicon: d.lexicon });
  writeSession(session);
  return { completed: false };
}

function applyEasyFlow() {
  if (!session || session.status !== 'active') return { changed: false };
  const result = applyEasyGrade({ session, state });
  if (!result.changed) return { changed: false };
  commitState(result.state);
  writeSession(session);
  return { changed: true };
}

function abandonSession() {
  session = null;
  clearSession();
  updateShell();
}

function clearDoneSession() {
  if (session?.status === 'done') session = null;
}

// ---------------------------------------------------------------------------
// Zustands-Commit & Datenwechsel
// ---------------------------------------------------------------------------

function commitState(nextState, { persist = true } = {}) {
  state = nextState;
  derived = null;
  if (persist) {
    const ok = writeState(state);
    if (!ok) showStorageError();
  }
  applyTheme();
  applyTextPreferences();
  if (shellReady) updateShell();
  return state;
}

function replaceAllData(nextState) {
  session = null;
  clearSession();
  commitState(normalizeState(nextState));
}

function backupExportObject() {
  return createBackup(state);
}

const ctx = {
  getState: () => state,
  setState: (nextState, options = {}) => commitState(nextState, options),
  today: getToday,
  getWords: () => getDerived().words,
  getWord: (wordId) => getDerived().wordMap.get(wordId) || null,
  getLexicon: () => getDerived().lexicon,
  navigate,
  toast,
  announce,
  openModal,
  closeModal,
  confirm: confirmDialog,
  openShortcuts,
  promptInstall,
  isStandalone,
  canSpeak: () => audioSupported,
  speak: speakEnglish,
  prepareSession,
  startSession,
  getSession: () => session,
  getActiveSession: () => (session?.status === 'active' ? session : null),
  submitSessionAnswer,
  advanceSession: advanceSessionFlow,
  applyEasy: applyEasyFlow,
  abandonSession,
  clearDoneSession,
  replaceAllData,
  backupExportObject,
  validateBackup,
  pruneStateToWords,
  refreshShell: () => {
    if (shellReady) updateShell();
  },
  setLeaveGuard: (guard) => {
    leaveGuard = typeof guard === 'function' ? guard : null;
  },
  isModalOpen: () => Boolean(currentModal),
  get keys() {
    return { reducedMotion: prefersReducedMotion() };
  },
  schemaVersion: SCHEMA_VERSION,
  baseWords: BASE_WORDS,
};

// ---------------------------------------------------------------------------
// Globale Ereignisse
// ---------------------------------------------------------------------------

document.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  const skipLink = target.closest('.skip-link');
  if (skipLink) {
    event.preventDefault();
    const targetMain = document.getElementById('main');
    if (targetMain) {
      targetMain.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
    return;
  }
  const speakTarget = target.closest('[data-speak]');
  if (speakTarget) {
    event.preventDefault();
    speakEnglish(speakTarget.getAttribute('data-speak'));
    return;
  }
  const installTarget = target.closest('[data-install]');
  if (installTarget) {
    event.preventDefault();
    promptInstall();
    return;
  }
  const shortcutsTarget = target.closest('[data-action="shortcuts"]');
  if (shortcutsTarget) {
    event.preventDefault();
    openShortcuts();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
  if (currentModal) return;
  const active = document.activeElement;
  const typing =
    active instanceof HTMLElement &&
    (active.tagName === 'INPUT' ||
      active.tagName === 'TEXTAREA' ||
      active.tagName === 'SELECT' ||
      active.isContentEditable);
  if (event.key === '?' && !typing) {
    event.preventDefault();
    openShortcuts();
  }
});

window.addEventListener('hashchange', async () => {
  if (leaveGuard) {
    let allow = false;
    try {
      allow = await leaveGuard();
    } catch {
      allow = false;
    }
    if (!allow) {
      // URL und Ansicht bleiben auf dem bisherigen Stand; der Guard bleibt aktiv.
      history.replaceState(null, '', lastRenderedHash);
      return;
    }
    leaveGuard = null;
  }
  renderRoute();
});

window.addEventListener('beforeunload', (event) => {
  if (!leaveGuard) return;
  event.preventDefault();
  event.returnValue = '';
});

window.addEventListener('online', () => {
  updateOnlineUi();
  toast('Wieder online. Wordwise lernt trotzdem am liebsten lokal.', { type: 'info', duration: 3000 });
});

window.addEventListener('offline', () => {
  updateOnlineUi();
  toast('Du bist offline – Wordwise funktioniert weiter und speichert lokal.', { type: 'info', duration: 4000 });
});

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  updateInstallUi();
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  updateInstallUi();
  toast('Wordwise ist installiert. Du findest das Icon auf deinem Gerät.', { type: 'success' });
});

systemTheme?.addEventListener?.('change', () => {
  if (state?.settings?.theme === 'system') applyTheme();
});

// ---------------------------------------------------------------------------
// PWA-Service-Worker
// ---------------------------------------------------------------------------

function notifyUpdate(worker) {
  if (updateNotified) return;
  updateNotified = true;
  updateWorker = worker;
  toast('Eine neue Version von Wordwise ist verfügbar.', {
    type: 'info',
    duration: 0,
    actionLabel: 'Jetzt aktualisieren',
    onAction: () => {
      updateRequested = true;
      updateWorker?.postMessage({ type: 'SKIP_WAITING' });
    },
  });
}

async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (!['http:', 'https:'].includes(location.protocol)) return;
  try {
    const registration = await navigator.serviceWorker.register('./sw.js', { scope: './' });
    if (registration.waiting && navigator.serviceWorker.controller) notifyUpdate(registration.waiting);
    registration.addEventListener('updatefound', () => {
      const installing = registration.installing;
      if (!installing) return;
      installing.addEventListener('statechange', () => {
        if (installing.state === 'installed' && navigator.serviceWorker.controller) {
          notifyUpdate(installing);
        }
      });
    });
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (updateRequested && !updateReloading) {
        updateReloading = true;
        window.location.reload();
      }
    });
  } catch {
    // Installation/Offline-Cache ist eine Zugabe; die App funktioniert auch ohne SW.
  }
}

// ---------------------------------------------------------------------------
// Bootstrap
// ---------------------------------------------------------------------------

async function boot() {
  setupAudio();
  applyTheme();
  applyTextPreferences();

  const today = getToday();
  const d = getDerived();
  const savedSession = readSession();
  if (savedSession && isResumableSession(savedSession, { today, wordIds: new Set(d.words.map((word) => word.id)) })) {
    session = savedSession;
  } else if (savedSession) {
    clearSession();
  }

  // mainEl wird in renderShell neu erzeugt; deshalb hier nicht als const binden.
  renderShell();
  shellReady = true;
  updateShell();

  if (!location.hash || location.hash === '#' || location.hash === '#/') {
    const startPath = state.meta.onboarded ? '#/heute' : '#/willkommen';
    history.replaceState(null, '', startPath);
  }
  await renderRoute({ initial: true });

  if (stateLoadError) {
    toast(stateLoadError, { type: 'warning', duration: 8000 });
  }
  if (initialRead.isNew && state.meta.onboarded === false) {
    // Erster Besuch: kein Fehler, sondern Begrüßung.
  }
  registerServiceWorker();
}

// Hinweis: mainEl wird in renderShell neu zugewiesen. Die globale Variable ist
// deshalb mit `let` deklariert (siehe unten). Diese IIFE startet die App.

boot();
