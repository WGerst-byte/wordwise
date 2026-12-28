/**
 * Heute-Ansicht: Tagesziel, nächste Einheit, Serie und ein Thema zum Stöbern.
 */

import { buildSession } from '../core/selection.js';
import {
  calculateStreak,
  countDue,
  getNextDueDate,
} from '../core/srs.js';
import { dailyGoalProgress } from '../core/state.js';
import {
  countByStatus,
  getDailyTopic,
  getTopicWords,
} from '../data.js';
import { icon, topicIcon, topicTone } from '../icons.js';
import { getSessionProgress } from '../session.js';
import {
  escapeHtml,
  formatDate,
  formatNumber,
  greeting,
  relativeDate,
  ringSvg,
  todayLabel,
  topicPill,
  wordCountLabel,
} from '../ui.js';

export default function renderDashboard(container, ctx) {
  const state = ctx.getState();
  const today = ctx.today();
  const words = ctx.getWords();
  const activeSession = ctx.getActiveSession();
  const activeProgress = activeSession ? getSessionProgress(activeSession) : null;
  const plan = buildSession({
    words,
    reviews: state.reviews,
    settings: state.settings,
    today,
  });
  const goal = dailyGoalProgress(state, today);
  const streak = calculateStreak(state.activity, today);
  const due = countDue(state.reviews, today);
  const counts = countByStatus(words, state.reviews);
  const learned = counts.learning + counts.solid + counts.mastered;
  const learnedPercent = words.length ? Math.round((learned / words.length) * 100) : 0;
  const greet = greeting();
  const dailyTopic = getDailyTopic(today);
  const topicWords = getTopicWords(dailyTopic.name, words);
  const sampleWords = topicWords.slice(0, 3);
  const planCount = plan.items.length;
  const nextDue = getNextDueDate(state.reviews, today);
  const nextDueLabel = nextDue ? relativeDate(nextDue, today) : null;

  let headline;
  let lead;
  if (goal.reached) {
    headline = 'Tagesziel geschafft.';
    lead = 'Das war deine Portion Englisch für heute. Alles Weitere ist ein Angebot – kein Muss.';
  } else if (planCount === 0 && !activeSession) {
    headline = `${greet.de}!`;
    lead = `Für heute ist alles geplant erledigt: Du hast ${formatNumber(goal.answered)} von ${formatNumber(goal.goal)} Karten geschafft. Alles Weitere kommt, wenn es wieder dran ist – ganz ohne Eile.`;
  } else if (goal.answered > 0) {
    headline = `${greet.de}!`;
    lead = `Noch ${formatNumber(goal.remaining)} ${goal.remaining === 1 ? 'Karte' : 'Karten'} bis zu deinem Tagesziel. Du bist schon unterwegs.`;
  } else if (activeSession) {
    headline = `${greet.de}!`;
    lead = 'Deine Einheit ist gespeichert – mach dort weiter, wo du aufgehört hast.';
  } else {
    headline = `${greet.de}!`;
    lead = `Deine nächste Runde ist vorbereitet – ca. ${state.settings.sessionMinutes} Minuten, ganz in deinem Tempo.`;
  }

  let heroTitle;
  let heroCopy;
  let heroCta = '';
  let heroSecondary = '';
  if (activeSession) {
    heroTitle = 'Weiter, wo du aufgehört hast.';
    heroCopy = `Deine Einheit ist gespeichert: ${formatNumber(activeProgress.completed)} von ${formatNumber(activeProgress.total)} Karten bearbeitet.`;
    heroCta = `<button type="button" class="btn btn-primary btn-lg" data-action="go-learn">${icon('play', { size: 17 })} Einheit fortsetzen</button>`;
  } else if (planCount > 0) {
    if (goal.reached) {
      heroTitle = 'Lust auf ein bisschen mehr?';
      heroCopy = 'Dein Tagesziel ist erreicht. Wenn du magst, ist die nächste Runde schon vorbereitet.';
    } else if (plan.meta.dueSelected > 0 && plan.meta.newSelected > 0) {
      heroTitle = 'Bereit für deine nächste Runde?';
      heroCopy = 'Wiederholungen und neue Wörter, schön durchmischt – eine kurze Runde, die sich lohnt.';
    } else if (plan.meta.dueSelected > 0) {
      heroTitle = 'Deine Wiederholungen sind dran.';
      heroCopy = 'Wordwise fragt genau die Wörter ab, die gerade dran sind.';
    } else {
      heroTitle = 'Bereit für ein paar neue Wörter?';
      heroCopy = 'Mit Beispielsatz und in einem Tempo, das sich gut anfühlt.';
    }
    heroCta = `<button type="button" class="btn btn-primary btn-lg" data-action="go-learn">${icon('play', { size: 17 })} ${goal.reached ? 'Weiterlernen' : 'Jetzt lernen'}</button>`;
  } else {
    heroTitle = goal.reached ? 'Tagesziel geschafft.' : 'Für jetzt ist alles erledigt.';
    heroCopy = nextDue
      ? `Keine Karten mehr fällig und dein Tageskontingent für neue Wörter ist genutzt. Die nächste Wiederholung wartet ${nextDueLabel} (${formatDate(nextDue, { weekday: true })}).`
      : 'Keine Karten fällig und dein Tageskontingent für neue Wörter ist ausgeschöpft. Du kannst in Ruhe im Wortschatz stöbern oder deinen Rhythmus anpassen.';
    heroCta = `<a class="btn btn-primary btn-lg" href="#/wortschatz">${icon('words', { size: 17 })} Wortschatz entdecken</a>`;
    heroSecondary = `<a class="btn btn-ghost btn-lg" href="#/einstellungen">${icon('settings', { size: 16 })} Rhythmus anpassen</a>`;
  }

  const heroChips = [];
  if (planCount > 0 && !activeSession) {
    if (plan.meta.dueSelected > 0) heroChips.push(`${icon('rotate', { size: 14 })} ${plan.meta.dueSelected} ${plan.meta.dueSelected === 1 ? 'Wiederholung' : 'Wiederholungen'} jetzt`);
    if (plan.meta.newSelected > 0) heroChips.push(`${icon('sparkles', { size: 14 })} ${plan.meta.newSelected} neue ${plan.meta.newSelected === 1 ? 'Wort' : 'Wörter'} jetzt`);
    heroChips.push(`${icon('clock', { size: 14 })} ca. ${state.settings.sessionMinutes} Min.`);
  } else if (activeSession) {
    heroChips.push(`${icon('rotate', { size: 14 })} ${formatNumber(activeProgress.remaining)} ${activeProgress.remaining === 1 ? 'Karte' : 'Karten'} übrig`);
    heroChips.push(`${icon('clock', { size: 14 })} gespeichert`);
  }

  const masterySegments = [
    { key: 'mastered', label: 'Gemeistert', tone: 'mastered', count: counts.mastered },
    { key: 'solid', label: 'Gefestigt', tone: 'solid', count: counts.solid },
    { key: 'learning', label: 'Im Lernen', tone: 'learning', count: counts.learning },
    { key: 'new', label: 'Noch neu', tone: 'new', count: counts.new },
  ];
  const stackLabel = masterySegments.map((segment) => `${segment.label}: ${segment.count}`).join(', ');
  const topicToneIndex = dailyTopic.id === 'custom' ? 5 : topicTone(dailyTopic.id);
  const topicGlyph = dailyTopic.id === 'custom' ? 'sparkles' : topicIcon(dailyTopic.id);
  const newToday = plan.meta.introducedToday;
  const dailyNewLimit = state.settings.newWordsPerDay;

  container.innerHTML = `
    <section class="page dashboard-page">
      <header class="page-heading dashboard__hello">
        <p class="eyebrow">${escapeHtml(greet.en)} · ${escapeHtml(todayLabel(today))}</p>
        <h1>${escapeHtml(headline)}</h1>
        <p class="lead">${escapeHtml(lead)}</p>
      </header>

      <div class="dashboard-grid">
        <section class="hero-card" aria-labelledby="hero-title">
          <div class="hero-card__sun" aria-hidden="true"></div>
          <div class="hero-card__content">
            <p class="eyebrow eyebrow--light">${icon('sparkles', { size: 15 })} Deine nächste Runde</p>
            <h2 id="hero-title">${escapeHtml(heroTitle)}</h2>
            <p class="hero-card__copy">${escapeHtml(heroCopy)}</p>
            ${heroChips.length ? `<div class="hero-chips">${heroChips.map((chip) => `<span class="hero-chip">${chip}</span>`).join('')}</div>` : ''}
            <div class="hero-mobile-goal">
              <div class="hero-mobile-goal__head"><span>Tagesziel</span><strong>${formatNumber(goal.answered)} von ${formatNumber(goal.goal)} Karten</strong></div>
              <div class="meter meter--hero" role="progressbar" aria-label="Tagesziel" aria-valuemin="0" aria-valuemax="${Math.max(goal.goal, goal.answered)}" aria-valuenow="${goal.answered}" aria-valuetext="${goal.answered} von ${goal.goal} Karten"><span style="width:${goal.percent}%"></span></div>
            </div>
            <div class="hero-actions">${heroCta}${heroSecondary}</div>
          </div>
          <div class="hero-card__goal">
            <div class="hero-goal">
              ${ringSvg({ percent: goal.percent, size: 136, stroke: 9, label: `Tagesziel: ${goal.answered} von ${goal.goal} Karten` })}
              <p class="hero-goal__label">Tagesziel</p>
              <p class="hero-goal__value"><strong>${formatNumber(goal.answered)}</strong> / ${formatNumber(goal.goal)} Karten</p>
              <p class="hero-goal__hint">${goal.reached ? 'Erreicht – schön gemacht.' : goal.answered === 0 ? 'Der erste Schritt zählt.' : `Noch ${formatNumber(goal.remaining)} bis zum Ziel.`}</p>
            </div>
          </div>
        </section>

        <div class="dashboard-side">
          <section class="card streak-card" aria-label="Deine Lernserie">
            <div class="streak-card__icon">${icon('flame', { size: 25 })}</div>
            <div class="streak-card__body">
              <p class="eyebrow">Deine Serie</p>
              <p class="streak-card__value"><strong>${formatNumber(streak)}</strong> ${streak === 1 ? 'Tag' : 'Tage'}</p>
              <p class="streak-card__copy">${streak > 0 ? 'Schön, dass du dranbleibst.' : 'Heute ist ein guter Tag für den ersten Schritt.'}</p>
            </div>
          </section>

          <section class="card today-facts" aria-label="Heute auf einen Blick">
            <div class="today-fact">
              <span class="today-fact__icon today-fact__icon--due">${icon('rotate', { size: 17 })}</span>
              <span class="today-fact__label">Fällig</span>
              <strong class="today-fact__value">${formatNumber(due)}</strong>
            </div>
            <div class="today-fact">
              <span class="today-fact__icon today-fact__icon--new">${icon('sparkles', { size: 17 })}</span>
              <span class="today-fact__label">Heute neu begonnen</span>
              <strong class="today-fact__value">${formatNumber(newToday)}${dailyNewLimit > 0 ? ` / ${formatNumber(dailyNewLimit)}` : ''}</strong>
            </div>
            <div class="today-fact">
              <span class="today-fact__icon today-fact__icon--mastered">${icon('star', { size: 17 })}</span>
              <span class="today-fact__label">Gemeistert</span>
              <strong class="today-fact__value">${formatNumber(counts.mastered)}</strong>
            </div>
          </section>
        </div>
      </div>

      <div class="dashboard-lower">
        <section class="card progress-overview" aria-labelledby="progress-title">
          <div class="card-heading">
            <div>
              <p class="eyebrow">${icon('progress', { size: 15 })} Wortschatz</p>
              <h2 id="progress-title">Dein Weg durch ${formatNumber(words.length)} Wörter</h2>
            </div>
            <a class="text-link" href="#/fortschritt">Fortschritt ansehen ${icon('arrowRight', { size: 15 })}</a>
          </div>
          <div class="progress-overview__top">
            <div>
              <p class="big-number">${formatNumber(learned)} <span>von ${formatNumber(words.length)} Wörtern gesehen</span></p>
              <p class="muted-copy">${learned === 0 ? 'Dein erster Lernschritt wartet – ganz ohne Eile.' : learned >= words.length ? 'Du hast alle Wörter kennengelernt. Jetzt werden sie gefestigt.' : 'Jede Begegnung zählt. Wordwise merkt sich, wo du gerade stehst.'}</p>
            </div>
            <span class="progress-overview__percent">${learnedPercent}<small>%</small></span>
          </div>
          <div class="stacked-bar" role="img" aria-label="${escapeHtml(stackLabel)}">
            ${masterySegments
              .filter((segment) => segment.count > 0)
              .map(
                (segment) =>
                  `<span class="stacked-bar__seg stacked-bar__seg--${segment.tone}" style="width:${((segment.count / Math.max(1, words.length)) * 100).toFixed(2)}%" title="${escapeHtml(segment.label)}: ${segment.count}"></span>`,
              )
              .join('')}
          </div>
          <ul class="mastery-legend">
            ${masterySegments
              .map(
                (segment) => `<li><span class="legend-dot legend-dot--${segment.tone}" aria-hidden="true"></span><span class="legend-label">${escapeHtml(segment.label)}</span><strong>${formatNumber(segment.count)}</strong></li>`,
              )
              .join('')}
          </ul>
        </section>

        <details class="card dashboard-more">
          <summary class="dashboard-more__summary">
            <span class="dashboard-more__icon">${icon('sparkles', { size: 19 })}</span>
            <span class="dashboard-more__text">
              <span class="eyebrow">Mehr entdecken</span>
              <strong>Thema des Tages &amp; Lernmethode</strong>
            </span>
            <span class="dashboard-more__chevron" aria-hidden="true">${icon('chevronDown', { size: 18 })}</span>
          </summary>
          <div class="dashboard-more__body">
            <section class="topic-day" aria-labelledby="topic-day-title">
              <div class="topic-day__head">
                <div class="topic-day__icon tone-${topicToneIndex}">${icon(topicGlyph, { size: 24 })}</div>
                <div>
                  <p class="eyebrow">Thema des Tages</p>
                  <h2 id="topic-day-title">${escapeHtml(dailyTopic.name)}</h2>
                </div>
              </div>
              <p class="topic-day__desc">${escapeHtml(dailyTopic.description)} · ${wordCountLabel(topicWords.length)}</p>
              <ul class="topic-day__words">
                ${sampleWords
                  .map(
                    (word) => `<li><a class="topic-word" href="#/wortschatz?word=${encodeURIComponent(word.id)}">
                      <span class="topic-word__en" lang="en">${escapeHtml(word.en)}</span>
                      <span class="topic-word__de">${escapeHtml(word.de)}</span>
                      ${icon('arrowRight', { size: 15 })}
                    </a></li>`,
                  )
                  .join('')}
              </ul>
              <div class="topic-day__actions">
                <a class="btn btn-secondary" href="#/wortschatz?topic=${encodeURIComponent(dailyTopic.name)}">Thema öffnen ${icon('arrowRight', { size: 16 })}</a>
                <span class="topic-day__more">+ ${formatNumber(Math.max(0, topicWords.length - sampleWords.length))} weitere</span>
              </div>
            </section>

            <section class="learning-method" aria-label="So lernst du mit Wordwise">
              <div class="learning-method__item">
                <span class="learning-method__icon">${icon('learn', { size: 19 })}</span>
                <div><strong>Erkennen</strong><span>Du siehst das englische Wort und wählst die passende Bedeutung.</span></div>
              </div>
              <div class="learning-method__item">
                <span class="learning-method__icon">${icon('sparkles', { size: 19 })}</span>
                <div><strong>Abrufen</strong><span>Mit wachsender Sicherheit schreibst du selbst – vom Deutschen ins Englische.</span></div>
              </div>
              <div class="learning-method__item">
                <span class="learning-method__icon">${icon('rotate', { size: 19 })}</span>
                <div><strong>Wiederholen</strong><span>Wordwise plant die nächste Begegnung, bevor du das Wort vergisst.</span></div>
              </div>
            </section>
          </div>
        </details>
      </div>
    </section>
  `;

  container.querySelector('[data-action="go-learn"]')?.addEventListener('click', () => {
    if (ctx.getActiveSession()) {
      ctx.navigate('/lernen');
    } else {
      ctx.startSession({ fresh: true });
      ctx.navigate('/lernen');
    }
  });

  return () => {};
}
