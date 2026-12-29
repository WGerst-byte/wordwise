/**
 * Erster Start: freundliche Begrüßung, Rhythmus wählen, direkt loslernen.
 */

import { ONBOARDING_PRESETS, normalizeState } from '../core/state.js';
import { BASE_WORD_COUNT } from '../data.js';
import { icon, logoSvg } from '../icons.js';
import { escapeHtml, formatNumber, topicPill } from '../ui.js';

export default function renderWelcome(container, ctx) {
  let selectedId = 'regular';
  let textSize = ctx.getState().settings?.textSize || 'normal';

  const sample = ctx.getWords().find((word) => word.en === 'house' && word.de === 'Haus') || {
    en: 'house',
    de: 'Haus',
    topic: 'Haus und Wohnen',
    exampleEn: 'Our house has a small garden.',
    exampleDe: 'Unser Haus hat einen kleinen Garten.',
  };
  const sampleSentence = sample.exampleEn || 'Our house has a small garden.';
  const selectedPreset = () => ONBOARDING_PRESETS.find((preset) => preset.id === selectedId) || ONBOARDING_PRESETS[1];

  container.innerHTML = `
    <section class="welcome" aria-labelledby="welcome-title">
      <div class="welcome__sun" aria-hidden="true"></div>
      <div class="welcome__grain" aria-hidden="true"></div>
      <header class="welcome__brand">
        <a class="brand brand--welcome" href="#/willkommen" aria-label="wordwise – Englisch, das bleibt.">
          ${logoSvg({ size: 46 })}
          <span class="brand__text">
            <span class="brand__name">wordwise</span>
            <span class="brand__tag">Englisch, das bleibt.</span>
          </span>
        </a>
        <span class="welcome__badge">${icon('shield', { size: 14 })} Offline &amp; ohne Konto</span>
      </header>

      <div class="welcome__grid">
        <div class="welcome__intro">
          <p class="eyebrow">Englisch lernen, ganz bei dir</p>
          <h1 id="welcome-title" tabindex="-1">Englisch,<br><em>das bleibt.</em></h1>
          <p class="welcome__lead">
            Kleine Runden, kluge Wiederholungen, echte Beispielsätze – für jedes Alter und in deinem Tempo.
          </p>
          <ul class="welcome__features">
            <li>${icon('check', { size: 16 })}<span><strong>${formatNumber(BASE_WORD_COUNT)} Grundwörter</strong> aus 15 Themen, alle mit Beispielsatz</span></li>
            <li>${icon('check', { size: 16 })}<span><strong>Kluge Wiederholungen</strong>, die sich deinem Tempo anpassen</span></li>
            <li>${icon('check', { size: 16 })}<span><strong>Für jedes Alter:</strong> große Schrift, ruhige Bewegung, Audio und ein Tempo, das passt</span></li>
            <li>${icon('check', { size: 16 })}<span><strong>Ganz lokal:</strong> kein Konto, keine Werbung, kein Tracking</span></li>
          </ul>

          <div class="welcome__showcase" aria-hidden="true">
            <div class="showcase-card">
              <div class="showcase-card__top">
                ${topicPill(sample.topic)}
                <span class="showcase-card__audio">${icon('volume', { size: 16 })}</span>
              </div>
              <p class="showcase-card__word" lang="en">${escapeHtml(sample.en)}</p>
              <p class="showcase-card__de">${escapeHtml(sample.de)}</p>
              <p class="showcase-card__example" lang="en">${escapeHtml(sampleSentence)}</p>
              <div class="showcase-card__footer">
                <span class="showcase-card__dot"></span> Beispielsatz inklusive
              </div>
            </div>
            <div class="showcase-sticker showcase-sticker--top">${icon('sparkles', { size: 16 })} Merkhilfen</div>
            <div class="showcase-sticker showcase-sticker--bottom">${icon('check', { size: 15 })} Passt sich dir an</div>
          </div>
        </div>

        <div class="welcome__setup">
          <div class="welcome-panel">
            <div class="welcome-panel__head">
              <div class="welcome-panel__meta">
                <p class="eyebrow">Dein Rhythmus</p>
                <div class="textsize-switch" role="group" aria-label="Schriftgröße wählen">
                  ${[
                    ['normal', 'A', 'Standard'],
                    ['large', 'A+', 'Groß'],
                    ['xlarge', 'A++', 'Sehr groß'],
                  ]
                    .map(
                      ([value, label, name]) =>
                        `<button type="button" class="textsize-switch__btn" data-textsize-choice="${value}" aria-pressed="${textSize === value}" title="Schriftgröße ${name}">${label}<span class="sr-only"> – Schriftgröße ${name}</span></button>`,
                    )
                    .join('')}
                </div>
              </div>
              <h2>Wie möchtest du starten?</h2>
              <p>Wähle ein Tempo, das gut in deinen Alltag passt. Du kannst alles später ändern.</p>
            </div>

            <div class="preset-list" role="group" aria-label="Lernrhythmus auswählen">
              ${ONBOARDING_PRESETS.map((preset) => {
                const selected = preset.id === selectedId;
                return `<button type="button" class="preset-card ${selected ? 'is-selected' : ''} ${preset.recommended ? 'is-recommended' : ''}" data-preset="${preset.id}" aria-pressed="${selected}">
                  <span class="preset-card__indicator" aria-hidden="true">${icon('check', { size: 14 })}</span>
                  <span class="preset-card__content">
                    <span class="preset-card__top">
                      <span class="preset-card__title">${escapeHtml(preset.title)}</span>
                      ${preset.recommended ? '<span class="preset-badge">Empfohlen</span>' : ''}
                    </span>
                    <span class="preset-card__desc">${escapeHtml(preset.description)}</span>
                    <span class="preset-card__meta">
                      <span>${preset.minutes} Min. täglich</span>
                      <span>${preset.dailyGoal} Karten Tagesziel</span>
                      <span>${preset.newWordsPerDay} neue Wörter</span>
                    </span>
                  </span>
                  <span class="preset-card__arrow" aria-hidden="true">${icon('arrowRight', { size: 18 })}</span>
                </button>`;
              }).join('')}
            </div>

            <button type="button" class="btn btn-primary btn-lg btn-block welcome-start" id="start-button">
              <span id="start-button-label">Mit „Regelmäßig“ starten</span>
              ${icon('arrowRight', { size: 19 })}
            </button>
            <button type="button" class="link-btn welcome-customize" id="customize-button">Lieber selbst einstellen</button>
            <p class="fineprint">${icon('lock', { size: 14 })} Alles bleibt auf deinem Gerät. Kein Konto, keine E-Mail, keine Cloud.</p>
          </div>
        </div>
      </div>

      <footer class="welcome__foot">
        <span>${formatNumber(BASE_WORD_COUNT)} Wörter</span>
        <span aria-hidden="true">·</span>
        <span>15 Themen</span>
        <span aria-hidden="true">·</span>
        <span>Eigene Wörter importierbar</span>
      </footer>
    </section>
  `;

  const presetButtons = [...container.querySelectorAll('[data-preset]')];
  const startLabel = container.querySelector('#start-button-label');
  const startButton = container.querySelector('#start-button');
  const customizeButton = container.querySelector('#customize-button');
  const textSizeButtons = [...container.querySelectorAll('[data-textsize-choice]')];

  function selectPreset(id) {
    selectedId = id;
    const preset = selectedPreset();
    presetButtons.forEach((button) => {
      const active = button.dataset.preset === id;
      button.classList.toggle('is-selected', active);
      button.setAttribute('aria-pressed', String(active));
    });
    if (startLabel) startLabel.textContent = `Mit „${preset.title}“ starten`;
  }

  function finishOnboarding(customize = false) {
    const preset = selectedPreset();
    const current = ctx.getState();
    const nextState = normalizeState({
      ...current,
      settings: {
        ...current.settings,
        dailyGoal: preset.dailyGoal,
        sessionMinutes: preset.minutes,
        newWordsPerDay: preset.newWordsPerDay,
      },
      meta: { ...current.meta, onboarded: true },
    });
    ctx.setState(nextState);
    if (customize) {
      ctx.navigate('/einstellungen?start=1');
      return;
    }
    ctx.startSession({ fresh: true });
    ctx.navigate('/lernen');
  }

  function selectTextSize(value) {
    textSize = value;
    textSizeButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.textsizeChoice === value));
    });
    const current = ctx.getState();
    ctx.setState(
      normalizeState({ ...current, settings: { ...current.settings, textSize: value } }),
    );
    const name = { normal: 'Standard', large: 'Groß', xlarge: 'Sehr groß' }[value] || value;
    ctx.announce?.(`Schriftgröße: ${name}.`);
  }

  presetButtons.forEach((button) => {
    button.addEventListener('click', () => selectPreset(button.dataset.preset));
  });
  textSizeButtons.forEach((button) => {
    button.addEventListener('click', () => selectTextSize(button.dataset.textsizeChoice));
  });
  startButton?.addEventListener('click', () => finishOnboarding(false));
  customizeButton?.addEventListener('click', () => finishOnboarding(true));

  // Sanfter Start für Screenreader: Überschrift erhält den Fokus.
  window.requestAnimationFrame(() => {
    container.querySelector('#welcome-title')?.focus({ preventScroll: true });
  });
}
