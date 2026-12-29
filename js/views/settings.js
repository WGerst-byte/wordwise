/**
 * Einstellungen: Tagesrhythmus, Lernweise, Darstellung und lokale Daten.
 * Änderungen werden erst mit „Einstellungen speichern“ aktiv.
 */

import {
  ALLOWED_SESSION_MINUTES,
  DEFAULT_SETTINGS,
  normalizeSettings,
  normalizeState,
} from '../core/state.js';
import { sessionCardLimit } from '../core/selection.js';
import { BASE_WORD_COUNT, META } from '../data.js';
import { icon } from '../icons.js';
import { escapeHtml, formatNumber } from '../ui.js';

export default function renderSettings(container, ctx, info = {}) {
  let disposed = false;
  const initial = ctx.getState().settings;
  const startAfterSave = info.query?.get('start') === '1';
  const idleSaveLabel = startAfterSave ? 'Speichern & erste Runde starten' : 'Einstellungen speichern';

  const options = (list, current) =>
    list
      .map(
        ([value, label]) =>
          `<option value="${escapeHtml(value)}" ${value === current ? 'selected' : ''}>${escapeHtml(label)}</option>`,
      )
      .join('');

  const toggleRow = ({ id, name, label, help, checked, disabled = false, iconName = '' }) => `
    <div class="setting-row toggle-row">
      <div class="setting-row__text">
        <label for="${id}" class="setting-label">${iconName ? icon(iconName, { size: 16 }) : ''}${escapeHtml(label)}</label>
        <p class="setting-help" id="${id}-help">${escapeHtml(help)}</p>
      </div>
      <span class="switch">
        <input id="${id}" name="${name}" type="checkbox" role="switch" ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''} aria-describedby="${id}-help">
        <span class="switch__track" aria-hidden="true"></span>
      </span>
    </div>
  `;

  container.innerHTML = `
    <section class="page settings-page">
      <header class="page-heading">
        <p class="eyebrow">${icon('settings', { size: 15 })} Einstellungen</p>
        <h1>Dein Rhythmus, deine Regeln.</h1>
        <p class="lead">Wordwise passt sich dir an – nicht umgekehrt. Alles hier gilt nur auf diesem Gerät und lässt sich jederzeit ändern.</p>
      </header>

      <nav class="settings-quicklinks" aria-label="Mehr: Weitere Bereiche">
        <a class="settings-quicklink" href="#/daten">
          <span class="settings-quicklink__icon">${icon('upload', { size: 18 })}</span>
          <span class="settings-quicklink__text"><strong>Import &amp; Daten</strong><small>Backup, eigene Wörter</small></span>
          ${icon('arrowRight', { size: 16 })}
        </a>
        <button type="button" class="settings-quicklink" data-action="show-shortcuts">
          <span class="settings-quicklink__icon">${icon('info', { size: 18 })}</span>
          <span class="settings-quicklink__text"><strong>Tastenkürzel</strong><small>Alle Kürzel ansehen</small></span>
          ${icon('arrowRight', { size: 16 })}
        </button>
      </nav>

      <form id="settings-form" class="settings-form" novalidate>
        ${
          startAfterSave
            ? `<div class="onboarding-banner" role="status">
                <span class="onboarding-banner__icon">${icon('sparkles', { size: 20 })}</span>
                <div>
                  <p class="eyebrow">Fast geschafft · Schritt 2 von 2</p>
                  <p class="onboarding-banner__title">Deinen Rhythmus wählen und direkt loslegen.</p>
                  <p>Stelle ein, was zu deinem Alltag passt. Mit „Speichern &amp; erste Runde starten“ geht es ohne Umweg zur ersten Karte. Alles bleibt später änderbar.</p>
                </div>
              </div>`
            : ''
        }
        <div class="settings-grid">
          <div class="settings-main">
            <section class="card settings-section" aria-labelledby="rhythm-title">
              <div class="settings-section__head">
                <span class="settings-section__icon">${icon('calendar', { size: 20 })}</span>
                <div>
                  <h2 id="rhythm-title">Tagesrhythmus</h2>
                  <p>Wie viel Zeit und wie viele neue Wörter möchtest du dir pro Tag vornehmen?</p>
                </div>
              </div>

              <div class="setting-row setting-row--stack">
                <div class="setting-row__text">
                  <label for="dailyGoal" class="setting-label">Tagesziel</label>
                  <p class="setting-help" id="dailyGoal-help">So viele Karten möchtest du an einem Tag beantworten. Ein weiches Ziel – kein Muss.</p>
                </div>
                <div class="range-control">
                  <input id="dailyGoal" name="dailyGoal" type="range" min="5" max="100" step="5" value="${initial.dailyGoal}" aria-describedby="dailyGoal-help">
                  <output for="dailyGoal" id="dailyGoal-out" class="range-output">${formatNumber(initial.dailyGoal)} Karten</output>
                </div>
              </div>

              <div class="setting-row">
                <div class="setting-row__text">
                  <label for="sessionMinutes" class="setting-label">Länge einer Einheit</label>
                  <p class="setting-help" id="sessionMinutes-help">Daraus ergibt sich die ungefähre Zahl der Karten pro Runde. <span id="session-estimate" class="inline-hint"></span></p>
                </div>
                <div class="select-wrap select-wrap--field">
                  <select id="sessionMinutes" name="sessionMinutes" aria-describedby="sessionMinutes-help">
                    ${options(
                      ALLOWED_SESSION_MINUTES.map((minutes) => [String(minutes), `${minutes} Minuten`]),
                      String(initial.sessionMinutes),
                    )}
                  </select>
                  ${icon('chevronDown', { size: 15 })}
                </div>
              </div>

              <div class="setting-row setting-row--stack">
                <div class="setting-row__text">
                  <label for="newWordsPerDay" class="setting-label">Neue Wörter pro Tag</label>
                  <p class="setting-help" id="newWordsPerDay-help">Neue Wörter werden nur eingeführt, wenn dein Tageskontingent noch Platz hat. Bei 0 lernst du nur Wiederholungen.</p>
                </div>
                <div class="range-control">
                  <input id="newWordsPerDay" name="newWordsPerDay" type="range" min="0" max="30" step="1" value="${initial.newWordsPerDay}" aria-describedby="newWordsPerDay-help">
                  <output for="newWordsPerDay" id="newWordsPerDay-out" class="range-output">${initial.newWordsPerDay === 0 ? 'Keine neuen Wörter' : `${formatNumber(initial.newWordsPerDay)} neue Wörter`}</output>
                </div>
              </div>
            </section>

            <section class="card settings-section" aria-labelledby="learning-title">
              <div class="settings-section__head">
                <span class="settings-section__icon">${icon('learn', { size: 20 })}</span>
                <div>
                  <h2 id="learning-title">Lernweise</h2>
                  <p>Richtung, Übungsform, Satzaufgaben und Toleranz – so, wie es für dich am angenehmsten ist.</p>
                </div>
              </div>

              <div class="setting-row">
                <div class="setting-row__text">
                  <label for="direction" class="setting-label">Übungsrichtung</label>
                  <p class="setting-help" id="direction-help">„Gemischt“ beginnt mit Erkennen und wechselt später zum Abrufen – passend zu deiner Sicherheit.</p>
                </div>
                <div class="select-wrap select-wrap--field">
                  <select id="direction" name="direction" aria-describedby="direction-help">
                    ${options(
                      [
                        ['mixed', 'Gemischt (empfohlen)'],
                        ['en-de', 'Englisch → Deutsch'],
                        ['de-en', 'Deutsch → Englisch'],
                      ],
                      initial.direction,
                    )}
                  </select>
                  ${icon('chevronDown', { size: 15 })}
                </div>
              </div>

              <div class="setting-row">
                <div class="setting-row__text">
                  <label for="answerMode" class="setting-label">Antwortform</label>
                  <p class="setting-help" id="answerMode-help">Gemischt wechselt zwischen Multiple Choice und Schreiben. Neue Wörter bleiben immer Multiple Choice.</p>
                </div>
                <div class="select-wrap select-wrap--field">
                  <select id="answerMode" name="answerMode" aria-describedby="answerMode-help">
                    ${options(
                      [
                        ['mixed', 'Gemischt (empfohlen)'],
                        ['choice', 'Nur Multiple Choice'],
                        ['typing', 'Nur Schreiben'],
                      ],
                      initial.answerMode,
                    )}
                  </select>
                  ${icon('chevronDown', { size: 15 })}
                </div>
              </div>

              ${toggleRow({
                id: 'sentenceExercises',
                name: 'sentenceExercises',
                label: 'Satzaufgaben',
                help: 'In gemischten Runden und im Schreibmodus wird bei bekannten Wörtern gelegentlich aus einer Schreibaufgabe ein Lückensatz: Du ergänzt das englische Wort in einem echten Beispielsatz. Neue Wörter bleiben geschützt und werden nicht als Lückensatz abgefragt.',
                checked: initial.sentenceExercises,
                iconName: 'message',
              })}

              ${toggleRow({
                id: 'showHints',
                name: 'showHints',
                label: 'Tipps anbieten',
                help: 'Bei Schreibaufgaben kannst du einen Tipp einblenden (erster Buchstabe und Länge). Ein genutzter Tipp zählt als geübt, nicht als frei gewusst.',
                checked: initial.showHints,
                iconName: 'bulb',
              })}
              ${toggleRow({
                id: 'variantTolerance',
                name: 'variantTolerance',
                label: 'Schreibvarianten tolerant behandeln',
                help: 'Britische und amerikanische Schreibweisen wie „colour/color“ oder „centre/center“ werden als fast richtig gewertet – mit Hinweis auf die gewählte Hauptform. Auch „ue“ für „ü“ bleibt erlaubt.',
                checked: initial.variantTolerance,
                iconName: 'sparkles',
              })}
              ${toggleRow({
                id: 'typoTolerance',
                name: 'typoTolerance',
                label: 'Kleine Tippfehler verzeihen',
                help: 'Ein einzelner vertauschter oder fehlender Buchstabe wird bei längeren Wörtern als fast richtig gewertet. Kurze Wörter und Verwechslungspaare wie „quiet“ und „quite“ bleiben getrennt.',
                checked: initial.typoTolerance,
                iconName: 'check',
              })}
              ${toggleRow({
                id: 'audioEnabled',
                name: 'audioEnabled',
                label: 'Englisch anhören',
                help: ctx.canSpeak()
                  ? 'Nutzt die englische Stimme deines Geräts (Browser-Sprachsynthese). Ohne passende Stimme klingt die Aussprache weniger natürlich; die App funktioniert auch ohne Audio vollständig.'
                  : 'Dein Browser unterstützt keine Sprachausgabe. Die Lerninhalte funktionieren auch ohne Audio vollständig.',
                checked: initial.audioEnabled,
                disabled: !ctx.canSpeak(),
                iconName: 'volume',
              })}
              ${
                ctx.canSpeak()
                  ? `<div class="setting-test-row"><button type="button" class="btn btn-ghost btn-small" data-action="test-audio">${icon('volume', { size: 16 })} Stimme testen</button><span>„Hello, how are you?“</span></div>`
                  : ''
              }
            </section>

            <section class="card settings-section" aria-labelledby="appearance-title">
              <div class="settings-section__head">
                <span class="settings-section__icon">${icon('sun', { size: 20 })}</span>
                <div>
                  <h2 id="appearance-title">Darstellung</h2>
                  <p>Farbe, Schriftgröße und Bewegung – passend zu dir.</p>
                </div>
              </div>
              <fieldset class="theme-fieldset">
                <legend class="sr-only">Farbschema</legend>
                <label class="theme-option">
                  <input type="radio" name="theme" value="system" ${initial.theme === 'system' ? 'checked' : ''}>
                  <span class="theme-option__body">${icon('smartphone', { size: 19 })}<span><strong>System</strong><small>Wie dein Gerät</small></span></span>
                </label>
                <label class="theme-option">
                  <input type="radio" name="theme" value="light" ${initial.theme === 'light' ? 'checked' : ''}>
                  <span class="theme-option__body">${icon('sun', { size: 19 })}<span><strong>Hell</strong><small>Papier &amp; Terrakotta</small></span></span>
                </label>
                <label class="theme-option">
                  <input type="radio" name="theme" value="dark" ${initial.theme === 'dark' ? 'checked' : ''}>
                  <span class="theme-option__body">${icon('moon', { size: 19 })}<span><strong>Dunkel</strong><small>Wald &amp; warmes Licht</small></span></span>
                </label>
              </fieldset>

              <div class="textsize-group" role="radiogroup" aria-labelledby="textsize-label">
                <p class="setting-label" id="textsize-label">Schriftgröße</p>
                <div class="theme-fieldset textsize-fieldset">
                  <label class="theme-option">
                    <input type="radio" name="textSize" value="normal" ${initial.textSize === 'normal' ? 'checked' : ''}>
                    <span class="theme-option__body"><span class="textsize-sample textsize-sample--normal" aria-hidden="true">Aa</span><span><strong>Standard</strong><small>Wie bisher</small></span></span>
                  </label>
                  <label class="theme-option">
                    <input type="radio" name="textSize" value="large" ${initial.textSize === 'large' ? 'checked' : ''}>
                    <span class="theme-option__body"><span class="textsize-sample textsize-sample--large" aria-hidden="true">Aa</span><span><strong>Groß</strong><small>Deutlich größer</small></span></span>
                  </label>
                  <label class="theme-option">
                    <input type="radio" name="textSize" value="xlarge" ${initial.textSize === 'xlarge' ? 'checked' : ''}>
                    <span class="theme-option__body"><span class="textsize-sample textsize-sample--xlarge" aria-hidden="true">Aa</span><span><strong>Sehr groß</strong><small>Für entspanntes Lesen</small></span></span>
                  </label>
                </div>
              </div>

              ${toggleRow({
                id: 'reduceMotion',
                name: 'reduceMotion',
                label: 'Ruhige Bewegung',
                help: 'Reduziert Animationen und scrollt ohne Bewegung. Die Systemeinstellung „Bewegung reduzieren“ wird unabhängig davon immer respektiert.',
                checked: initial.reduceMotion,
                iconName: 'pause',
              })}

              <p class="setting-help setting-help--below">${icon('info', { size: 14 })} Schriftgröße, Farbschema und Bewegung gelten für die ganze App auf diesem Gerät.</p>
            </section>
          </div>

          <aside class="settings-aside">
            <div class="card settings-save-card">
              <p class="eyebrow">${icon('check', { size: 15 })} Speichern</p>
              <h2>Alles passend?</h2>
              <p id="save-status" class="save-status" aria-live="polite">Keine ungespeicherten Änderungen.</p>
              <button type="submit" class="btn btn-primary btn-lg btn-block" id="save-settings" data-save-button>${icon('check', { size: 17 })} <span class="save-label">${escapeHtml(idleSaveLabel)}</span></button>
              <button type="button" class="link-btn link-btn--center" data-action="reset-settings">Einstellungen auf Standard setzen</button>
              <p class="fineprint">Dein Lernfortschritt und deine eigenen Wörter bleiben dabei unberührt.</p>
            </div>

            <div class="card settings-side-card">
              <p class="eyebrow">${icon('smartphone', { size: 15 })} App</p>
              <h2>Wordwise auf dem Homescreen</h2>
              ${ctx.isStandalone()
                ? `<p class="installed-note">${icon('check', { size: 16 })} Wordwise läuft bereits als installierte App auf diesem Gerät.</p>`
                : `<p>Installiere Wordwise als PWA – mit eigenem Icon, Vollbild und Offline-Zugriff. Kein App-Store nötig.</p><button type="button" class="btn btn-secondary btn-block" data-install>${icon('download', { size: 17 })} App installieren</button>`}
              <p class="fineprint" data-install-hint hidden>${icon('check', { size: 14 })} Als App installiert.</p>
            </div>

            <div class="card settings-side-card">
              <p class="eyebrow">${icon('shield', { size: 15 })} Deine Daten</p>
              <h2>Alles bleibt bei dir.</h2>
              <p>Kein Konto, kein Tracking, keine Server. Sichere deinen Fortschritt regelmäßig als JSON-Backup.</p>
              <a class="btn btn-ghost btn-block" href="#/daten">${icon('upload', { size: 16 })} Import &amp; Backup öffnen</a>
              <button type="button" class="link-btn link-btn--center" data-action="show-shortcuts">${icon('info', { size: 15 })} Tastenkürzel ansehen</button>
              <p class="settings-version">Wordwise ${escapeHtml(META.version)} · ${formatNumber(BASE_WORD_COUNT)} Grundwörter</p>
            </div>
          </aside>
        </div>
        <div class="settings-sticky-save" id="settings-sticky-save" hidden>
          <span class="settings-sticky-save__status" id="sticky-save-status">Ungespeicherte Änderungen</span>
          <button type="submit" class="btn btn-primary" data-save-button>${icon('check', { size: 17 })} <span class="save-label">${escapeHtml(idleSaveLabel)}</span></button>
        </div>
      </form>
    </section>
  `;

  const form = container.querySelector('#settings-form');
  const saveStatus = container.querySelector('#save-status');
  const dailyGoal = container.querySelector('#dailyGoal');
  const newWords = container.querySelector('#newWordsPerDay');
  const sessionMinutes = container.querySelector('#sessionMinutes');
  const dailyGoalOut = container.querySelector('#dailyGoal-out');
  const newWordsOut = container.querySelector('#newWordsPerDay-out');
  const sessionEstimate = container.querySelector('#session-estimate');
  const stickySave = container.querySelector('#settings-sticky-save');
  const stickySaveStatus = container.querySelector('#sticky-save-status');
  const saveButtons = [...container.querySelectorAll('[data-save-button]')];
  let dirty = false;
  let saveResetTimer = null;

  async function confirmLeave() {
    if (!dirty) return true;
    const confirmed = await ctx.confirm({
      title: 'Änderungen verwerfen?',
      message: 'Deine Einstellungen wurden noch nicht gespeichert. Möchtest du sie verwerfen und die Seite verlassen?',
      confirmLabel: 'Verwerfen und verlassen',
      cancelLabel: 'Weiters bearbeiten',
      danger: true,
    });
    if (disposed) return false;
    return confirmed;
  }

  function updateOutputs() {
    const goalValue = Number(dailyGoal.value);
    const newValue = Number(newWords.value);
    dailyGoalOut.textContent = `${formatNumber(goalValue)} Karten`;
    newWordsOut.textContent = newValue === 0 ? 'Keine neuen Wörter' : `${formatNumber(newValue)} neue Wörter`;
    sessionEstimate.textContent = `Das sind etwa ${sessionCardLimit({ sessionMinutes: Number(sessionMinutes.value) })} Karten pro Einheit.`;
  }

  function updateStickySave() {
    if (!stickySave) return;
    stickySave.hidden = !(dirty || startAfterSave);
    if (stickySaveStatus) {
      stickySaveStatus.textContent = dirty ? 'Ungespeicherte Änderungen' : 'Bereit für deine erste Runde';
    }
  }

  function setSaveButtonsSaved(saved) {
    saveButtons.forEach((button) => {
      button.classList.toggle('is-saved', saved);
      const label = button.querySelector('.save-label');
      if (label) label.textContent = saved ? 'Gespeichert' : idleSaveLabel;
    });
  }

  function setDirty(value) {
    dirty = value;
    ctx.setLeaveGuard(value ? confirmLeave : null);
    if (saveStatus) {
      saveStatus.classList.toggle('is-dirty', value);
      saveStatus.classList.toggle('is-saved', !value);
      saveStatus.textContent = value
        ? 'Ungespeicherte Änderungen – noch nicht gespeichert.'
        : 'Gespeichert. Deine Änderungen sind aktiv.';
    }
    updateStickySave();
  }

  form.addEventListener('input', () => {
    updateOutputs();
    if (!dirty) setDirty(true);
  });

  form.addEventListener('change', () => {
    updateOutputs();
    if (!dirty) setDirty(true);
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const candidateSettings = normalizeSettings({
      dailyGoal: Number(formData.get('dailyGoal') ?? initial.dailyGoal),
      sessionMinutes: Number(formData.get('sessionMinutes') ?? initial.sessionMinutes),
      newWordsPerDay: Number(formData.get('newWordsPerDay') ?? initial.newWordsPerDay),
      direction: formData.get('direction'),
      answerMode: formData.get('answerMode'),
      theme: formData.get('theme'),
      textSize: formData.get('textSize'),
      reduceMotion: form.elements.reduceMotion.checked,
      sentenceExercises: form.elements.sentenceExercises.checked,
      showHints: form.elements.showHints.checked,
      audioEnabled: form.elements.audioEnabled.checked,
      variantTolerance: form.elements.variantTolerance.checked,
      typoTolerance: form.elements.typoTolerance.checked,
    });
    const current = ctx.getState();
    const nextState = normalizeState({ ...current, settings: candidateSettings });
    ctx.setState(nextState);
    dirty = false;
    ctx.setLeaveGuard(null);
    if (saveStatus) {
      saveStatus.classList.remove('is-dirty');
      saveStatus.classList.add('is-saved');
      saveStatus.textContent = 'Gespeichert. Deine Änderungen sind aktiv.';
    }
    setSaveButtonsSaved(true);
    updateStickySave();
    window.clearTimeout(saveResetTimer);
    saveResetTimer = window.setTimeout(() => {
      if (!disposed) setSaveButtonsSaved(false);
    }, 2200);
    updateOutputs();
    ctx.announce('Einstellungen gespeichert.');

    if (startAfterSave) {
      if (!ctx.getActiveSession()) ctx.startSession({ fresh: true });
      if (ctx.getActiveSession()) {
        ctx.toast('Einstellungen gespeichert. Viel Freude mit deiner ersten Runde!', { type: 'success', duration: 3000 });
        ctx.navigate('/lernen');
        return;
      }
      ctx.toast('Einstellungen gespeichert. Mit neuen Wörtern kannst du jederzeit starten.', { type: 'info', duration: 5000 });
      ctx.navigate('/heute');
      return;
    }

    ctx.toast('Einstellungen gespeichert.', { type: 'success', duration: 3000 });
  });

  container.addEventListener('click', async (event) => {
    const target = event.target instanceof Element ? event.target.closest('[data-action]') : null;
    if (!target || !container.contains(target)) return;
    const action = target.getAttribute('data-action');
    if (action === 'test-audio') {
      ctx.speak('Hello, how are you?');
    } else if (action === 'reset-settings') {
      const confirmed = await ctx.confirm({
        title: 'Einstellungen zurücksetzen?',
        message: 'Rhythmus, Lernweise und Darstellung werden auf die Standardwerte gesetzt. Dein Lernfortschritt und deine eigenen Wörter bleiben erhalten.',
        confirmLabel: 'Auf Standard setzen',
        cancelLabel: 'Abbrechen',
        danger: true,
      });
      if (disposed || !confirmed) return;
      dirty = false;
      ctx.setLeaveGuard(null);
      const current = ctx.getState();
      ctx.setState(normalizeState({ ...current, settings: { ...DEFAULT_SETTINGS } }));
      ctx.toast('Einstellungen wurden auf den Standard gesetzt.', { type: 'success' });
      ctx.navigate(startAfterSave ? '/einstellungen?start=1' : '/einstellungen');
    }
  });

  updateOutputs();
  updateStickySave();
  if (saveStatus) saveStatus.classList.add('is-saved');

  return () => {
    disposed = true;
    window.clearTimeout(saveResetTimer);
    ctx.setLeaveGuard(null);
  };
}
