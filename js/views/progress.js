/**
 * Fortschritt: Lernzeit, Serie, Aktivität, Wiederholungsvorschau,
 * Meisterschaft, Themen und Wörter, die noch wachsen dürfen.
 */

import { addDays, weekdayShortDe } from '../core/dates.js';
import {
  calculateLongestStreak,
  calculateStreak,
  getForecast,
  getStatus,
  masteryPercent,
} from '../core/srs.js';
import { dailyGoalProgress } from '../core/state.js';
import {
  countByStatus,
  getTopicsForWords,
  getTopicWordCount,
} from '../data.js';
import { icon, topicIcon, topicTone } from '../icons.js';
import {
  escapeHtml,
  formatDate,
  formatNumber,
  formatStudyTime,
  ringSvg,
  statusBadge,
  topicPill,
} from '../ui.js';

function shortDayLabel(dateKey, today) {
  if (dateKey === today) return 'Heute';
  try {
    return weekdayShortDe(dateKey);
  } catch {
    return '';
  }
}

export default function renderProgress(container, ctx) {
  const state = ctx.getState();
  const today = ctx.today();
  const words = ctx.getWords();
  const reviews = state.reviews;
  const counts = countByStatus(words, reviews);
  const learned = counts.learning + counts.solid + counts.mastered;
  const learnedPercent = words.length ? Math.round((learned / words.length) * 100) : 0;
  const goal = dailyGoalProgress(state, today);
  const streak = calculateStreak(state.activity, today);
  const longest = calculateLongestStreak(state.activity);
  const activityEntries = Object.values(state.activity || {});
  const totalAnswered = activityEntries.reduce((sum, entry) => sum + (Number(entry.answered) || 0), 0);
  const totalCorrect = activityEntries.reduce((sum, entry) => sum + (Number(entry.correct) || 0), 0);
  const totalSeconds = activityEntries.reduce((sum, entry) => sum + (Number(entry.seconds) || 0), 0);
  const totalSessions = activityEntries.reduce((sum, entry) => sum + (Number(entry.sessions) || 0), 0);
  const accuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

  const heading = `
    <header class="page-heading progress-heading">
      <p class="eyebrow">${icon('progress', { size: 15 })} Fortschritt</p>
      <h1>Dein Englisch wächst.</h1>
      <p class="lead">Nicht jede Karte ist ein neuer Rekord – aber jede Begegnung bleibt. Hier siehst du, was du schon aufgebaut hast.</p>
    </header>
  `;

  if (learned === 0) {
    container.innerHTML = `
      <section class="page progress-page">
        ${heading}
        <div class="card progress-empty">
          <div class="progress-empty__ring">${ringSvg({ percent: 0, size: 132, stroke: 10, label: 'Noch keine Wörter gesehen' })}</div>
          <div class="progress-empty__body">
            <p class="eyebrow">Der erste Schritt</p>
            <h2>Dein Fortschritt beginnt mit der ersten Karte.</h2>
            <p>Nach deiner ersten Lernrunde siehst du hier, welche Wörter sicher sitzen, wie sich deine Serie entwickelt und wann die nächste Wiederholung ansteht.</p>
            <ul class="plan-points">
              <li>${icon('check', { size: 16 })}<span>Deine Trefferquote und Lernzeit werden lokal mitgezählt.</span></li>
              <li>${icon('check', { size: 16 })}<span>Jedes Thema zeigt, wie viele Wörter du schon kennst.</span></li>
              <li>${icon('check', { size: 16 })}<span>Wordwise schlägt dir Wörter vor, die noch wachsen dürfen.</span></li>
            </ul>
            <div class="empty-actions">
              <button type="button" class="btn btn-primary btn-lg" data-action="start-first">${icon('play', { size: 17 })} Erste Einheit starten</button>
              <a class="btn btn-secondary btn-lg" href="#/wortschatz">${icon('words', { size: 17 })} Wortschatz ansehen</a>
            </div>
            <p class="fineprint">${icon('shield', { size: 14 })} ${formatNumber(words.length)} Wörter warten auf dich – dein Tempo, dein Weg.</p>
          </div>
        </div>
      </section>
    `;
    container.querySelector('[data-action="start-first"]')?.addEventListener('click', () => {
      ctx.startSession({ fresh: true });
      ctx.navigate('/lernen');
    });
    return () => {};
  }

  // Aktivität der letzten 7 Tage
  const activityWeek = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(today, index - 6);
    const entry = state.activity?.[date] || { answered: 0, correct: 0, seconds: 0, sessions: 0 };
    return {
      date,
      answered: Number(entry.answered) || 0,
      correct: Number(entry.correct) || 0,
      reached: (Number(entry.answered) || 0) >= goal.goal,
    };
  });
  const activityMax = Math.max(1, goal.goal, ...activityWeek.map((day) => day.answered));
  const activityLabel = activityWeek
    .map((day) => `${shortDayLabel(day.date, today)}: ${day.answered} ${day.answered === 1 ? 'Karte' : 'Karten'}`)
    .join('; ');

  // Wiederholungsvorschau
  const forecast = getForecast(reviews, today, 7);
  const forecastMax = Math.max(1, ...forecast.map((day) => day.count));
  const forecastLabel = forecast
    .map((day, index) => `${index === 0 ? 'Heute' : shortDayLabel(day.date, today)}: ${day.count} ${day.count === 1 ? 'Karte' : 'Karten'}`)
    .join('; ');

  // Themen
  const topicRows = getTopicsForWords(words)
    .map((topic) => {
      const topicWords = words.filter((word) => word.topic === topic.name);
      const seen = topicWords.filter((word) => reviews[word.id]?.firstSeenAt).length;
      const mastered = topicWords.filter((word) => getStatus(reviews[word.id]) === 'mastered').length;
      const percent = topicWords.length ? Math.round((seen / topicWords.length) * 100) : 0;
      const tone = topic.id === 'custom' ? 5 : topicTone(topic.id);
      const glyph = topic.id === 'custom' ? 'sparkles' : topicIcon(topic.id);
      return { topic, total: topicWords.length, seen, mastered, percent, tone, glyph };
    })
    .filter((row) => row.total > 0);

  // Wörter, die noch wachsen dürfen
  const growingWords = words
    .map((word) => ({ word, review: reviews[word.id] }))
    .filter(({ review }) => review?.firstSeenAt && getStatus(review) !== 'mastered')
    .map(({ word, review }) => ({
      word,
      review,
      score: (1 - (Number(review.mastery) || 0)) + (Number(review.lapses) || 0) * 0.12,
    }))
    .sort((a, b) => b.score - a.score || a.word.id.localeCompare(b.word.id))
    .slice(0, 5);

  const masterySegments = [
    { label: 'Gemeistert', tone: 'mastered', count: counts.mastered },
    { label: 'Gefestigt', tone: 'solid', count: counts.solid },
    { label: 'Im Lernen', tone: 'learning', count: counts.learning },
    { label: 'Noch neu', tone: 'new', count: counts.new },
  ];
  const stackLabel = masterySegments.map((segment) => `${segment.label}: ${segment.count}`).join(', ');
  const nextDueDate = forecast.slice(1).find((day) => day.count > 0)?.date || null;

  container.innerHTML = `
    <section class="page progress-page">
      ${heading}

      <div class="kpi-grid">
        <section class="card kpi-card kpi-card--learned" aria-label="Gesehene Wörter">
          <div class="kpi-card__head"><span class="kpi-icon kpi-icon--brand">${icon('words', { size: 19 })}</span><span class="kpi-label">Gesehen</span></div>
          <p class="kpi-value">${formatNumber(learned)} <small>von ${formatNumber(words.length)}</small></p>
          <div class="meter" role="progressbar" aria-label="Anteil gesehener Wörter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${learnedPercent}"><span style="width:${learnedPercent}%"></span></div>
          <p class="kpi-sub">${learnedPercent}% deines Wortschatzes kennengelernt</p>
        </section>

        <section class="card kpi-card" aria-label="Lernserie">
          <div class="kpi-card__head"><span class="kpi-icon kpi-icon--flame">${icon('flame', { size: 19 })}</span><span class="kpi-label">Serie</span></div>
          <p class="kpi-value">${formatNumber(streak)} <small>${streak === 1 ? 'Tag' : 'Tage'}</small></p>
          <p class="kpi-sub">${streak > 0 ? `Längste Serie: ${formatNumber(longest)} ${longest === 1 ? 'Tag' : 'Tage'}` : 'Heute zählt jeder erste Schritt.'}</p>
          <div class="kpi-footer">${icon('calendar', { size: 14 })} ${goal.reached ? 'Tagesziel erreicht' : `${formatNumber(goal.remaining)} bis zum Tagesziel`}</div>
        </section>

        <section class="card kpi-card" aria-label="Trefferquote">
          <div class="kpi-card__head"><span class="kpi-icon kpi-icon--success">${icon('target', { size: 19 })}</span><span class="kpi-label">Trefferquote</span></div>
          <p class="kpi-value">${accuracy}<small>%</small></p>
          <p class="kpi-sub">${formatNumber(totalCorrect)} von ${formatNumber(totalAnswered)} Antworten richtig</p>
          <div class="kpi-footer">${icon('info', { size: 14 })} Tipps und kleine Korrekturen zählen als geübt.</div>
        </section>

        <section class="card kpi-card" aria-label="Lernzeit">
          <div class="kpi-card__head"><span class="kpi-icon kpi-icon--gold">${icon('clock', { size: 19 })}</span><span class="kpi-label">Lernzeit</span></div>
          <p class="kpi-value">${formatStudyTime(totalSeconds)}</p>
          <p class="kpi-sub">${totalSessions > 0 ? `${formatNumber(totalSessions)} ${totalSessions === 1 ? 'abgeschlossene Einheit' : 'abgeschlossene Einheiten'}` : 'Deine erste Einheit wartet noch.'}</p>
          <div class="kpi-footer">${icon('sparkles', { size: 14 })} ${formatNumber(totalAnswered)} Antworten insgesamt</div>
        </section>
      </div>

      <div class="progress-charts">
        <section class="card chart-card" aria-labelledby="activity-title">
          <div class="card-heading">
            <div>
              <p class="eyebrow">${icon('calendar', { size: 15 })} Letzte 7 Tage</p>
              <h2 id="activity-title">Deine Lernaktivität</h2>
            </div>
            <span class="chart-legend"><span class="chart-legend__line"></span> Tagesziel ${goal.goal}</span>
          </div>
          <div class="bar-chart bar-chart--activity" role="img" aria-label="${escapeHtml(activityLabel)}">
            <div class="bar-chart__goal-line" style="bottom:${(24 + (goal.goal / activityMax) * 152).toFixed(1)}px"><span>Tagesziel</span></div>
            ${activityWeek
              .map(
                (day) => `<div class="bar-col ${day.date === today ? 'is-today' : ''} ${day.reached ? 'is-reached' : ''}">
                  <div class="bar-col__track">
                    <span class="bar-col__value">${day.answered > 0 ? formatNumber(day.answered) : ''}</span>
                    <span class="bar-col__bar" style="height:${day.answered > 0 ? Math.max(5, (day.answered / activityMax) * 100) : 0}%"></span>
                  </div>
                  <span class="bar-col__label">${escapeHtml(shortDayLabel(day.date, today))}</span>
                </div>`,
              )
              .join('')}
          </div>
          <details class="chart-table">
            <summary>Werte als Tabelle anzeigen</summary>
            <table>
              <caption class="sr-only">Beantwortete Karten der letzten sieben Tage</caption>
              <thead><tr><th scope="col">Tag</th><th scope="col">Karten</th><th scope="col">Tagesziel</th></tr></thead>
              <tbody>
                ${activityWeek
                  .map(
                    (day) =>
                      `<tr><th scope="row">${escapeHtml(shortDayLabel(day.date, today))}, ${escapeHtml(formatDate(day.date))}</th><td>${formatNumber(day.answered)}</td><td>${day.reached ? 'erreicht' : 'offen'}</td></tr>`,
                  )
                  .join('')}
              </tbody>
            </table>
          </details>
        </section>

        <section class="card chart-card" aria-labelledby="forecast-title">
          <div class="card-heading">
            <div>
              <p class="eyebrow">${icon('rotate', { size: 15 })} Nächste 7 Tage</p>
              <h2 id="forecast-title">Wiederholungen im Blick</h2>
            </div>
          </div>
          <div class="bar-chart bar-chart--forecast" role="img" aria-label="${escapeHtml(forecastLabel)}">
            ${forecast
              .map(
                (day, index) => `<div class="bar-col ${index === 0 ? 'is-today' : ''}">
                  <div class="bar-col__track">
                    <span class="bar-col__value">${day.count > 0 ? formatNumber(day.count) : ''}</span>
                    <span class="bar-col__bar bar-col__bar--forecast" style="height:${day.count > 0 ? Math.max(6, (day.count / forecastMax) * 100) : 0}%"></span>
                  </div>
                  <span class="bar-col__label">${escapeHtml(shortDayLabel(day.date, today))}</span>
                </div>`,
              )
              .join('')}
          </div>
          <p class="chart-note">${icon('info', { size: 14 })} ${nextDueDate ? `Die nächste geplante Wiederholung ist ${formatDate(nextDueDate, { weekday: true })}.` : forecast[0].count > 0 ? 'Alles Fällige ist für heute eingeplant.' : 'Aktuell sind keine Wiederholungen geplant.'} Überfällige Karten erscheinen bei „Heute“.</p>
        </section>
      </div>

      <div class="progress-two-col">
        <section class="card mastery-card" aria-labelledby="mastery-title">
          <div class="card-heading">
            <div>
              <p class="eyebrow">${icon('sparkles', { size: 15 })} Meisterschaft</p>
              <h2 id="mastery-title">Wie sicher sitzt dein Wortschatz?</h2>
            </div>
            <span class="mastery-big">${learnedPercent}<small>%</small></span>
          </div>
          <div class="stacked-bar stacked-bar--large" role="img" aria-label="${escapeHtml(stackLabel)}">
            ${masterySegments
              .filter((segment) => segment.count > 0)
              .map(
                (segment) =>
                  `<span class="stacked-bar__seg stacked-bar__seg--${segment.tone}" style="width:${((segment.count / Math.max(1, words.length)) * 100).toFixed(2)}%"></span>`,
              )
              .join('')}
          </div>
          <ul class="mastery-legend mastery-legend--progress">
            ${masterySegments
              .map(
                (segment) => `<li><span class="legend-dot legend-dot--${segment.tone}" aria-hidden="true"></span><span class="legend-label">${escapeHtml(segment.label)}</span><strong>${formatNumber(segment.count)}</strong><small>${Math.round((segment.count / Math.max(1, words.length)) * 100)}%</small></li>`,
              )
              .join('')}
          </ul>
          <p class="chart-note">${icon('info', { size: 14 })} „Gemeistert“ bedeutet: hohe Sicherheit über mehrere richtige Wiederholungen. Neue Wörter werden erst nach und nach gefestigt.</p>
        </section>

        <section class="card growing-card" aria-labelledby="growing-title">
          <div class="card-heading">
            <div>
              <p class="eyebrow">${icon('sparkles', { size: 15 })} Mit Geduld</p>
              <h2 id="growing-title">Wörter, die noch wachsen dürfen</h2>
            </div>
          </div>
          ${
            growingWords.length > 0
              ? `<ul class="growing-list">
                  ${growingWords
                    .map(
                      ({ word, review }) => `<li>
                        <a class="growing-word" href="#/wortschatz?word=${encodeURIComponent(word.id)}">
                          <span class="growing-word__main">
                            <span class="growing-word__en" lang="en">${escapeHtml(word.en)}</span>
                            <span class="growing-word__de">${escapeHtml(word.de)}</span>
                          </span>
                          <span class="growing-word__side">
                            ${statusBadge(review)}
                            <span class="growing-word__pct">${masteryPercent(review)}%</span>
                          </span>
                        </a>
                      </li>`,
                    )
                    .join('')}
                </ul>
                <p class="chart-note">${icon('bulb', { size: 14 })} Diese Wörter hatten es beim Lernen etwas schwerer. Kein Grund zur Sorge – Wiederholungen erledigen den Rest.</p>`
              : `<div class="growing-empty">${icon('check', { size: 22 })}<p>Gerade gibt es keine Wörter, die besonders viel Aufmerksamkeit brauchen. Schön!</p></div>`
          }
        </section>
      </div>

      <section class="card topics-progress" aria-labelledby="topics-title">
        <div class="card-heading">
          <div>
            <p class="eyebrow">${icon('map', { size: 15 })} Deine Lernlandschaft</p>
            <h2 id="topics-title">Themen im Überblick</h2>
          </div>
          <a class="text-link" href="#/wortschatz">Alle Wörter ansehen ${icon('arrowRight', { size: 15 })}</a>
        </div>
        <div class="topic-progress-grid">
          ${topicRows
            .map(
              (row) => `<a class="topic-progress" href="#/wortschatz?topic=${encodeURIComponent(row.topic.name)}">
                <span class="topic-progress__icon tone-${row.tone}">${icon(row.glyph, { size: 18 })}</span>
                <span class="topic-progress__body">
                  <span class="topic-progress__top"><span class="topic-progress__name">${escapeHtml(row.topic.name)}</span><span class="topic-progress__count">${formatNumber(row.seen)} / ${formatNumber(row.total)}</span></span>
                  <span class="meter meter--soft" aria-hidden="true"><span style="width:${row.percent}%"></span></span>
                  <span class="topic-progress__meta">${row.seen === 0 ? 'Noch neu für dich' : `${row.mastered > 0 ? `${formatNumber(row.mastered)} gemeistert · ` : ''}${row.percent}% gesehen`}</span>
                </span>
              </a>`,
            )
            .join('')}
        </div>
      </section>

      <p class="progress-footnote">${icon('shield', { size: 14 })} Alle Zahlen stammen aus deinem lokalen Lernstand. Es gibt keine Vergleiche mit anderen – nur deinen eigenen Weg.</p>
    </section>
  `;

  return () => {};
}
