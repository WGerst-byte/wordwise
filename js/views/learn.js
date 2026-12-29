/**
 * Lernen: Start, Frage, Feedback und Abschluss einer Einheit.
 * Die Session-Logik liegt in js/session.js; hier wird sie zugänglich gemacht.
 */

import { buildSession } from '../core/selection.js';
import { buildHint } from '../core/matching.js';
import { buildCloze } from '../core/cloze.js';
import { getNextDueDate } from '../core/srs.js';
import { dailyGoalProgress } from '../core/state.js';
import { getConfusableEntries } from '../data.js';
import { icon } from '../icons.js';
import {
  audioButton,
  cardCountLabel,
  emptyState,
  escapeHtml,
  exampleBlock,
  formatDate,
  formatNumber,
  relativeDate,
  ringSvg,
  topicPill,
} from '../ui.js';
import { getSessionProgress, summarizeSession } from '../session.js';

export default function renderLearn(container, ctx) {
  let busy = false;
  let disposed = false;
  let keyHandler = null;

  const getState = () => ctx.getState();
  const getSession = () => ctx.getSession();
  const getActive = () => ctx.getActiveSession();

  function audioReady() {
    return ctx.canSpeak() && getState().settings.audioEnabled;
  }

  function currentWord(session) {
    const item = session.queue?.[session.currentIndex];
    if (!item) return { item: null, word: null };
    return { item, word: ctx.getWord(item.wordId) };
  }

  function clearInlineError() {
    const errorEl = container.querySelector('#answer-error');
    const input = container.querySelector('#answer-input');
    if (errorEl) {
      errorEl.hidden = true;
      errorEl.textContent = '';
    }
    if (input) input.removeAttribute('aria-invalid');
  }

  function showInlineError(message) {
    const errorEl = container.querySelector('#answer-error');
    const input = container.querySelector('#answer-input');
    if (errorEl) {
      errorEl.hidden = false;
      errorEl.textContent = message;
    }
    if (input) {
      input.setAttribute('aria-invalid', 'true');
      input.focus({ preventScroll: true });
    }
    ctx.announce(message);
  }

  function scrollPageTop() {
    window.scrollTo(0, 0);
  }

  // -------------------------------------------------------------------------
  // Einstieg ohne aktive Session
  // -------------------------------------------------------------------------

  function renderLanding() {
    const state = getState();
    const words = ctx.getWords();
    const today = ctx.today();
    const plan = buildSession({ words, reviews: state.reviews, settings: state.settings, today });
    const goal = dailyGoalProgress(state, today);
    const nextDue = getNextDueDate(state.reviews, today);

    if (plan.items.length === 0) {
      const unseen = words.filter((word) => !state.reviews[word.id]?.firstSeenAt).length;
      const newAllowance = plan.meta.newAllowance;
      let explanation;
      if (state.settings.newWordsPerDay === 0) {
        explanation = 'Neue Wörter sind in deinem Rhythmus auf 0 gesetzt. Unter „Einstellungen“ kannst du wieder neue Wörter einplanen.';
      } else if (unseen === 0) {
        explanation = 'Du hast alle Wörter kennengelernt. Jetzt kommen nur noch Wiederholungen – und die sind gerade alle erledigt.';
      } else if (newAllowance === 0) {
        explanation = 'Dein Tageskontingent für neue Wörter ist bereits genutzt. Morgen warten wieder neue Wörter auf dich.';
      } else if (nextDue) {
        explanation = `Die nächste Wiederholung wartet ${relativeDate(nextDue, today)} (${formatDate(nextDue, { weekday: true })}).`;
      } else {
        explanation = 'Gerade ist nichts fällig. Du kannst in Ruhe im Wortschatz stöbern oder deinen Rhythmus anpassen.';
      }
      container.innerHTML = `
        <section class="page learn-page">
          <div class="card empty-learn">
            ${emptyState({
              iconName: 'check',
              title: 'Alles für jetzt erledigt.',
              text: explanation,
              action: `<div class="empty-actions"><a class="btn btn-primary" href="#/heute">Zum Überblick ${icon('arrowRight', { size: 16 })}</a><a class="btn btn-secondary" href="#/einstellungen">${icon('settings', { size: 16 })} Rhythmus anpassen</a></div>`,
            })}
          </div>
        </section>
      `;
      return;
    }

    const hasDue = plan.meta.dueSelected > 0;
    const hasNew = plan.meta.newSelected > 0;
    container.innerHTML = `
      <section class="page learn-page">
        <header class="page-heading">
          <p class="eyebrow">${icon('learn', { size: 15 })} Lernen</p>
          <h1>Deine nächste Runde</h1>
          <p class="lead">${hasDue && hasNew ? 'Wiederholungen und neue Wörter – schön durchmischt, damit dein Kopf wach bleibt.' : hasDue ? 'Deine fälligen Wörter warten. Eine Runde, die sich lohnt.' : 'Ein paar neue Wörter warten auf dich – mit Beispielsatz und ganz ohne Eile.'}</p>
        </header>
        <div class="learn-start-grid">
          <section class="card learn-plan-card" aria-labelledby="plan-title">
            <div class="learn-plan-top">
              <span class="learn-plan-icon">${icon('sparkles', { size: 24 })}</span>
              <span class="topic-pill tone-1">${icon('clock', { size: 13 })} ca. ${state.settings.sessionMinutes} Minuten</span>
            </div>
            <h2 id="plan-title">${cardCountLabel(plan.items.length)} für dich vorbereitet</h2>
            <p class="learn-plan-copy">${hasDue && hasNew ? `${plan.meta.dueSelected} ${plan.meta.dueSelected === 1 ? 'Wiederholung' : 'Wiederholungen'} und ${plan.meta.newSelected} neue ${plan.meta.newSelected === 1 ? 'Wort' : 'Wörter'}.` : hasDue ? `${plan.meta.dueSelected} fällige ${plan.meta.dueSelected === 1 ? 'Karte' : 'Karten'}, die aufgefrischt werden möchten.` : `${plan.meta.newSelected} neue ${plan.meta.newSelected === 1 ? 'Wort' : 'Wörter'} zum Kennenlernen.`} Wordwise wählt die Übungsform passend zu deiner Sicherheit.</p>
            <ul class="plan-points">
              <li>${icon('check', { size: 16 })}<span>Erst erkennen, dann selbst abrufen – Auswahl und Schreiben wechseln sich ab.</span></li>
              <li>${icon('check', { size: 16 })}<span>Jede Antwort wird sofort erklärt, mit Beispielsatz und Merkhilfe.</span></li>
              <li>${icon('check', { size: 16 })}<span>Dein Fortschritt wird nach jeder Karte lokal gespeichert.</span></li>
            </ul>
            <button type="button" class="btn btn-primary btn-lg" data-action="start-session">${icon('play', { size: 17 })} Einheit starten</button>
            <p class="fineprint">${icon('shield', { size: 14 })} Du kannst die Einheit jederzeit verlassen und später fortsetzen.</p>
          </section>

          <aside class="learn-start-aside" aria-label="Heutiger Fortschritt">
            <div class="card mini-goal-card">
              <div class="mini-goal-ring">${ringSvg({ percent: goal.percent, size: 88, stroke: 8, label: `Tagesziel: ${goal.answered} von ${goal.goal} Karten` })}</div>
              <div>
                <p class="eyebrow">Heutiges Ziel</p>
                <p class="mini-goal-value">${formatNumber(goal.answered)} <span>von ${formatNumber(goal.goal)} Karten</span></p>
                <p class="mini-goal-copy">${goal.reached ? 'Geschafft – jeder weitere Schritt ist ein Geschenk.' : goal.remaining === 1 ? 'Nur noch eine Karte bis zum Ziel.' : `Noch ${formatNumber(goal.remaining)} Karten. Du bestimmst das Tempo.`}</p>
              </div>
            </div>
            <div class="card learn-how-card">
              <p class="eyebrow">Gut zu wissen</p>
              <p><strong>Falsch ist Teil des Lernens.</strong> Eine nicht gewusste Karte kommt in derselben Runde noch einmal – in Ruhe und ohne Bestrafung.</p>
              <button type="button" class="link-btn" data-action="show-shortcuts">${icon('info', { size: 15 })} Tastenkürzel ansehen</button>
            </div>
          </aside>
        </div>
      </section>
    `;
    scrollPageTop();
  }

  // -------------------------------------------------------------------------
  // Frage
  // -------------------------------------------------------------------------

  function questionAside(item) {
    let tip;
    if (item.exercise === 'cloze') {
      tip = {
        kicker: 'Wort im Satz',
        title: 'Der Kontext trägt dich.',
        text: 'Lies den Satz und die deutsche Übersetzung. Welches englische Wort passt in die Lücke? Du darfst einen Tipp nehmen.',
        icon: 'message',
      };
    } else if (item.retryCount > 0) {
      tip = {
        kicker: 'Zweiter Anlauf',
        title: 'Kein Problem – noch einmal.',
        text: 'Eine Karte darf mehr als einmal kommen. Nimm dir einen Moment, lies in Ruhe und probier es noch einmal.',
        icon: 'rotate',
      };
    } else if (item.isNew) {
      tip = {
        kicker: 'Neu für dich',
        title: 'Kennenlernen darf leicht sein.',
        text: 'Beim ersten Mal musst du das Wort noch nicht wissen. Wähle, was dir am plausibelsten vorkommt – die Auflösung kommt sofort.',
        icon: 'sparkles',
      };
    } else {
      tip = {
        kicker: 'Wiederholung',
        title: 'Genau der richtige Moment.',
        text: 'Dieses Wort kommt gerade dann zurück, wenn dein Gehirn es fast vergessen hätte. So wird aus Wissen echtes Können.',
        icon: 'rotate',
      };
    }
    const state = getState();
    const shortcutRows = [];
    const isTyped = item.exercise === 'typing' || item.exercise === 'cloze';
    shortcutRows.push(`<div><dt>${item.exercise === 'choice' ? '<kbd class="kbd">1</kbd>–<kbd class="kbd">4</kbd>' : '<kbd class="kbd">Enter</kbd>'}</dt><dd>${item.exercise === 'choice' ? 'Antwort wählen' : item.exercise === 'cloze' ? 'Wort in die Lücke schreiben' : 'Antwort prüfen'}</dd></div>`);
    if (isTyped && state.settings.showHints) shortcutRows.push('<div><dt><kbd class="kbd">Alt</kbd>+<kbd class="kbd">H</kbd></dt><dd>Tipp einblenden</dd></div>');
    if (audioReady() && item.direction === 'en-de') {
      shortcutRows.push(
        `<div><dt>${item.exercise === 'typing' ? '<kbd class="kbd">Alt</kbd>+<kbd class="kbd">L</kbd>' : '<kbd class="kbd">L</kbd>'}</dt><dd>Englisch anhören</dd></div>`,
      );
    }
    shortcutRows.push('<div><dt><kbd class="kbd">?</kbd></dt><dd>Alle Kürzel</dd></div>');
    return `<aside class="learn-aside" aria-label="Lernhinweis">
      <div class="card learn-tip">
        <span class="learn-tip__icon">${icon(tip.icon, { size: 22 })}</span>
        <p class="eyebrow">${escapeHtml(tip.kicker)}</p>
        <h2>${escapeHtml(tip.title)}</h2>
        <p>${escapeHtml(tip.text)}</p>
      </div>
      <div class="learn-shortcuts">
        <p class="eyebrow">Tastenkürzel</p>
        <dl class="mini-shortcuts">${shortcutRows.join('')}</dl>
      </div>
    </aside>`;
  }

  function renderQuestion(session) {
    const { item, word } = currentWord(session);
    if (!item || !word) {
      ctx.toast('Diese Karte ist nicht mehr verfügbar. Die Einheit wird neu vorbereitet.', { type: 'warning' });
      ctx.abandonSession();
      renderLanding();
      return;
    }
    const state = getState();
    const isRecognition = item.direction === 'en-de';
    const cloze = item.exercise === 'cloze' ? buildCloze(word) : null;
    const isCloze = Boolean(cloze);
    const promptText = isRecognition ? word.en : word.de;
    const promptLang = isRecognition ? 'en' : 'de';
    const targetText = isRecognition ? word.de : word.en;
    const hint = buildHint(targetText);
    const promptLabel = isCloze ? 'Welches englische Wort fehlt?' : isRecognition ? 'Was bedeutet das auf Deutsch?' : 'Wie heißt das auf Englisch?';
    const exerciseKind = item.exercise === 'choice' ? 'Auswahl' : isCloze ? 'Satz ergänzen' : 'Schreiben';
    const exerciseLabel = `${isRecognition ? 'Erkennen' : 'Abrufen'} · ${exerciseKind}`;
    const showAudio = audioReady() && isRecognition && !isCloze;
    const progress = getSessionProgress(session);
    const questionHeading = isCloze && cloze
      ? `<h1 class="question-cloze" id="question-heading" tabindex="-1" lang="en">${escapeHtml(cloze.before)}<span class="cloze-blank" aria-hidden="true">_____</span><span class="sr-only">Lücke</span>${escapeHtml(cloze.after)}</h1>
         ${word.exampleDe ? `<p class="question-cloze-de" lang="de">${escapeHtml(word.exampleDe)}</p>` : ''}`
      : `<h1 class="question-word" id="question-heading" tabindex="-1" lang="${promptLang}">${escapeHtml(promptText)}</h1>`;
    const badge = item.retryCount > 0
      ? `<span class="badge badge--retry">${icon('rotate', { size: 13 })} Zweiter Anlauf</span>`
      : item.isNew
        ? `<span class="badge badge--new">${icon('sparkles', { size: 13 })} Neu für dich</span>`
        : `<span class="badge badge--due">${icon('rotate', { size: 13 })} Wiederholung</span>`;
    const revealRow = `
      <div class="question-skip-row">
        <button type="button" class="link-btn question-skip" data-action="reveal">
          ${icon('info', { size: 15 })} <span>Lösung zeigen</span>
          <span class="question-skip__note">zählt als noch nicht gewusst</span>
        </button>
      </div>`;

    let answerArea = '';
    if (item.exercise === 'choice') {
      const optionsLang = isRecognition ? 'de' : 'en';
      answerArea = `
        <div class="answer-options" role="group" aria-labelledby="question-label question-heading" aria-describedby="answer-help">
          ${(item.options || [])
            .map(
              (option, index) => `<button type="button" class="option-btn" data-action="choose-option" data-option-index="${index}">
                <span class="option-key" aria-hidden="true">${index + 1}</span>
                <span class="option-text" lang="${optionsLang}">${escapeHtml(option.text)}</span>
                <span class="option-arrow" aria-hidden="true">${icon('arrowRight', { size: 17 })}</span>
              </button>`,
            )
            .join('')}
        </div>
        <p class="answer-help" id="answer-help">${icon('info', { size: 14 })} Wähle die passende Antwort. <span class="keyboard-hint">Mit den Tasten <kbd class="kbd">1</kbd>–<kbd class="kbd">4</kbd> geht es noch schneller.</span></p>
        ${revealRow}
      `;
    } else {
      const showHints = booleanSetting(state, 'showHints');
      const placeholder = isCloze
        ? 'Fehlendes Wort …'
        : isRecognition
          ? 'Deutsche Übersetzung …'
          : 'Englische Übersetzung …';
      const hintUsed = Boolean(item.hintUsed);
      answerArea = `
        <form id="answer-form" class="answer-form" autocomplete="off" novalidate>
          <label class="sr-only" for="answer-input">Deine Antwort</label>
          <div class="answer-input-row">
            <input id="answer-input" name="answer" class="answer-input" type="text" placeholder="${placeholder}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" maxlength="160" aria-labelledby="question-label question-heading" aria-describedby="answer-help answer-error">
            <button type="submit" class="btn btn-primary btn-lg answer-submit">Prüfen ${icon('arrowRight', { size: 18 })}</button>
          </div>
          <p id="answer-error" class="form-error" hidden></p>
          <p id="answer-help" class="answer-help">${icon('info', { size: 14 })} ${isCloze ? 'Schreib das englische Wort, das in die Lücke passt. Groß-/Kleinschreibung und kleine Tippfehler sind kein Drama.' : isRecognition ? 'Groß-/Kleinschreibung, Artikel und kleine Tippfehler sind kein Drama.' : 'Schreib die englische Entsprechung. Gängige Schreibvarianten und kleine Tippfehler werden tolerant behandelt.'}</p>
          ${
            showHints
              ? `<div class="hint-row">
                  <div id="hint-box" class="hint-box" ${hintUsed ? '' : 'hidden'}>
                    ${icon('bulb', { size: 16 })}<span id="hint-text">${escapeHtml(hint.text)}</span>
                  </div>
                  <button type="button" class="btn btn-ghost btn-small hint-button" data-action="hint" ${hintUsed ? 'hidden' : ''}>${icon('bulb', { size: 16 })} Tipp geben</button>
                </div>`
              : ''
          }
        </form>
        ${revealRow}
      `;
    }

    let mobileTip = '';
    if (isCloze) {
      mobileTip = 'Satzaufgabe: Lies den Satz und die deutsche Übersetzung – welches englische Wort fehlt?';
    } else if (item.retryCount > 0) {
      mobileTip = 'Zweiter Anlauf: Nimm dir einen Moment – die Auflösung kommt sofort.';
    } else if (item.isNew) {
      mobileTip = item.exercise === 'choice'
        ? 'Neu für dich: Wähle, was plausibel klingt – die Auflösung kommt sofort.'
        : 'Neu für dich: Tippe deine beste Vermutung ein – die Auflösung kommt sofort.';
    }

    container.innerHTML = `
      <section class="page learn-page learn-page--active">
        <header class="learn-header">
          <div class="learn-header__left">
            <span class="learn-kicker">${icon('learn', { size: 16 })} Lernen</span>
            <span class="learn-mode">${escapeHtml(exerciseLabel)}</span>
          </div>
          <div class="learn-header__right">
            <span class="learn-counter"><strong>${formatNumber(progress.completed)}</strong> von ${formatNumber(progress.total)} Karten</span>
            <button type="button" class="btn btn-ghost btn-small learn-pause" data-action="pause-session">${icon('pause', { size: 16 })} Pausieren</button>
            <button type="button" class="btn btn-ghost btn-small learn-end" data-action="end-session">${icon('x', { size: 16 })} Beenden</button>
          </div>
        </header>
        <div class="learn-progress" role="progressbar" aria-label="Fortschritt der Einheit" aria-valuemin="0" aria-valuemax="${progress.total}" aria-valuenow="${progress.completed}">
          <span style="width:${progress.percent}%"></span>
        </div>

        <div class="learn-body">
          <div class="learn-main">
            <article class="question-card card" aria-labelledby="question-heading">
              <div class="question-card__top">
                <div class="question-badges">
                  ${topicPill(word.topic)}
                  ${badge}
                  ${item.overdueDays > 0 && item.retryCount === 0 && !item.isNew ? `<span class="badge badge--muted">überfällig</span>` : ''}
                </div>
                ${showAudio ? audioButton(word.en, { label: 'Englisch anhören' }) : ''}
              </div>
              <p class="question-label" id="question-label">${promptLabel}</p>
              ${questionHeading}
              ${mobileTip ? `<p class="question-mobile-tip">${icon(item.retryCount > 0 ? 'rotate' : 'sparkles', { size: 15 })}<span>${escapeHtml(mobileTip)}</span></p>` : ''}
              ${answerArea}
            </article>
            <p class="learn-footnote">${icon('shield', { size: 14 })} Dein Fortschritt wird nach jeder Karte lokal gespeichert.</p>
          </div>
          ${questionAside(item)}
        </div>
      </section>
    `;

    const focusInput = container.querySelector('#answer-input');
    scrollPageTop();
    window.requestAnimationFrame(() => {
      if (focusInput) focusInput.focus({ preventScroll: true });
      else container.querySelector('#question-heading')?.focus({ preventScroll: true });
    });
    const cardKind = item.retryCount > 0 ? 'Zweiter Anlauf' : item.isNew ? 'Neues Wort' : 'Wiederholung';
    const questionText = isCloze && cloze
      ? `Welches englische Wort fehlt? ${cloze.before}Lücke${cloze.after}. ${word.exampleDe || ''}`
      : `${promptLabel} ${promptText}.`;
    ctx.announce(`Frage ${Math.min(progress.completed + 1, progress.total)} von ${progress.total}: ${questionText} ${cardKind}.`);
  }

  function booleanSetting(state, key) {
    return Boolean(state.settings?.[key]);
  }

  // -------------------------------------------------------------------------
  // Feedback
  // -------------------------------------------------------------------------

  function feedbackDetails(feedback, word) {
    const notes = [];
    let title = 'Sehr gut!';
    let kicker = 'Genau richtig';
    let tone = 'correct';
    let iconName = 'check';
    if (feedback.status === 'almost') {
      tone = 'almost';
      iconName = 'sparkles';
      kicker = 'Fast richtig – zählt als geübt';
      title = 'Fast richtig.';
      if (feedback.reason === 'variant') {
        notes.push(`Achte auf die Schreibweise: „${feedback.matched || feedback.expected}“ ist hier die Hauptform.`);
      } else if (feedback.reason === 'typo') {
        notes.push(`Ein kleiner Tippfehler. Richtig geschrieben: „${feedback.matched || feedback.expected}“.`);
      } else if (feedback.reason === 'reflexive') {
        notes.push(`Mit der vollständigen Form „${feedback.matched || feedback.expected}“ ist es perfekt.`);
      }
    } else if (feedback.status === 'incorrect') {
      if (feedback.revealed) {
        tone = 'almost';
        iconName = 'bulb';
        kicker = 'Lösung angezeigt – zählt als noch nicht gewusst';
        title = feedback.requeued ? 'Gleich noch einmal – dann klappt es.' : 'Für die nächste Runde vorgemerkt.';
      } else {
        tone = 'incorrect';
        iconName = 'rotate';
        kicker = feedback.requeued ? 'Noch nicht – wir sehen uns gleich wieder' : 'Noch nicht – das wird später wiederholt';
        title = feedback.requeued ? 'Das üben wir gleich noch einmal.' : 'Noch nicht ganz – kein Problem.';
      }
    } else if (feedback.easyApplied) {
      kicker = 'Als leicht markiert';
      title = 'Perfekt!';
    } else if (feedback.grade === 'hard') {
      kicker = 'Mit Tipp gelöst – zählt als geübt';
      title = 'Gut gelöst.';
    } else {
      kicker = 'Genau richtig';
      title = 'Sehr gut!';
    }

    if (feedback.status === 'incorrect' && feedback.requeued) {
      notes.push('Diese Karte kommt in derselben Runde noch einmal – ohne Druck.');
    } else if (feedback.status === 'incorrect' && !feedback.requeued) {
      notes.push('Diese Karte bleibt für die nächste Runde vorgemerkt.');
    }
    if (
      feedback.status !== 'incorrect' &&
      feedback.matched &&
      feedback.matched.trim().toLowerCase() !== feedback.expected.trim().toLowerCase()
    ) {
      notes.push(
        feedback.direction === 'en-de'
          ? `Auch richtig: „${feedback.matched}“ – hier ist „${feedback.expected}“ gemeint.`
          : `Auch richtig: „${feedback.matched}“.`,
      );
    }
    return { title, kicker, tone, iconName, notes };
  }

  function renderFeedback(session) {
    const feedback = session.feedback;
    const word = feedback ? ctx.getWord(feedback.wordId) : null;
    if (!feedback || !word) {
      renderLanding();
      return;
    }
    const state = getState();
    const progress = getSessionProgress(session);
    const details = feedbackDetails(feedback, word);
    const audioOn = audioReady();
    const wrong = feedback.status === 'incorrect';
    const revealed = Boolean(feedback.revealed);
    const canEasy = feedback.grade === 'good' && feedback.status === 'correct' && !feedback.easyApplied && !feedback.hintUsed;
    const isLast = session.currentIndex + 1 >= session.queue.length;
    const confusables = getConfusableEntries(word, ctx.getWords());
    const noteText = word.note ? word.note.replace(/^Falscher Freund:\s*/i, '') : '';
    const directionLabel = feedback.direction === 'en-de' ? 'EN → DE' : 'DE → EN';
    const exerciseLabel = feedback.exercise === 'choice' ? 'Auswahl' : feedback.exercise === 'cloze' ? 'Satz ergänzen' : 'Schreiben';
    const expectedLang = feedback.direction === 'en-de' ? 'de' : 'en';
    const answerLabel = wrong ? 'Die Lösung' : feedback.status === 'almost' ? 'Richtig ist' : 'Richtig beantwortet';
    const hasExample = Boolean(word.exampleEn || word.exampleDe);
    const hasMnemonic = Boolean(word.mnemonic);
    let wrongTip = '';
    if (wrong) {
      const mention = hasExample && hasMnemonic
        ? 'Lies dir kurz Beispiel und Merkhilfe durch – dann geht es weiter.'
        : hasExample
          ? 'Lies dir kurz den Beispielsatz durch – dann geht es weiter.'
          : hasMnemonic
            ? 'Lies dir kurz die Merkhilfe durch – dann geht es weiter.'
            : 'Dann geht es weiter.';
      wrongTip = revealed
        ? feedback.requeued
          ? `Du hast die Lösung aufgedeckt. Nimm dir kurz das Beispiel mit – gleich versuchst du es selbst noch einmal.`
          : `Du hast die Lösung aufgedeckt. Nimm dir kurz das Beispiel mit – die Karte ist für die nächste Runde vorgemerkt.`
        : feedback.requeued
          ? `Die Karte kommt in derselben Runde noch einmal. ${mention}`
          : `Die Karte bleibt für die nächste Runde vorgemerkt. ${mention}`;
    }
    const rightTip = hasExample
      ? 'Nimm dir einen Moment für das Beispiel. Danach wartet schon die nächste Karte.'
      : hasMnemonic
        ? 'Nimm dir einen Moment für die Merkhilfe. Danach wartet schon die nächste Karte.'
        : 'Danach wartet schon die nächste Karte.';
    const asideTitle = revealed
      ? 'Jetzt kennst du die Lösung.'
      : wrong
        ? feedback.requeued
          ? 'Gleich noch einmal – ganz in Ruhe.'
          : 'Beim nächsten Mal sitzt es.'
        : 'Weiter im Rhythmus.';

    const notesHtml = details.notes.length
      ? `<ul class="feedback-notes">${details.notes.map((note) => `<li>${escapeHtml(note)}</li>`).join('')}</ul>`
      : '';

    container.innerHTML = `
      <section class="page learn-page learn-page--active">
        <header class="learn-header">
          <div class="learn-header__left">
            <span class="learn-kicker">${icon('learn', { size: 16 })} Lernen</span>
            <span class="learn-mode">${directionLabel} · ${exerciseLabel}</span>
          </div>
          <div class="learn-header__right">
            <span class="learn-counter"><strong>${formatNumber(progress.completed)}</strong> von ${formatNumber(progress.total)} Karten</span>
            <button type="button" class="btn btn-ghost btn-small learn-pause" data-action="pause-session">${icon('pause', { size: 16 })} Pausieren</button>
            <button type="button" class="btn btn-ghost btn-small learn-end" data-action="end-session">${icon('x', { size: 16 })} Beenden</button>
          </div>
        </header>
        <div class="learn-progress" role="progressbar" aria-label="Fortschritt der Einheit" aria-valuemin="0" aria-valuemax="${progress.total}" aria-valuenow="${progress.completed}">
          <span style="width:${progress.percent}%"></span>
        </div>

        <div class="learn-body">
          <div class="learn-main">
            <article class="question-card card question-card--feedback" aria-labelledby="question-heading">
              <div class="question-card__top">
                <div class="question-badges">
                  ${topicPill(word.topic)}
                  <span class="badge badge--muted">${directionLabel}</span>
                </div>
                ${audioOn ? audioButton(word.en, { label: 'Englisch anhören' }) : ''}
              </div>
              <p class="question-label">${answerLabel}</p>
              <h1 class="question-word" id="question-heading" tabindex="-1" lang="en">${escapeHtml(word.en)}</h1>
              <p class="question-meaning" lang="de">${escapeHtml(word.de)}</p>
              ${
                wrong
                  ? `<p class="feedback-user-answer feedback-expected">Richtige Antwort: <strong lang="${expectedLang}">${escapeHtml(feedback.expected || '–')}</strong></p>
                     ${revealed ? '' : `<p class="feedback-user-answer">Deine Antwort: <strong>${escapeHtml(feedback.input || '–')}</strong></p>`}`
                  : ''
              }
            </article>

            <section class="feedback feedback--${details.tone}" aria-labelledby="feedback-title">
              <div class="feedback__head">
                <span class="feedback__icon">${icon(details.iconName, { size: 24 })}</span>
                <div>
                  <p class="eyebrow">${escapeHtml(details.kicker)}</p>
                  <h2 id="feedback-title">${escapeHtml(details.title)}</h2>
                </div>
              </div>
              ${notesHtml}
              ${exampleBlock(word, { audio: audioOn })}
              ${
                word.falseFriend && noteText
                  ? `<div class="callout callout--warn"><p class="callout__label">${icon('alert', { size: 15 })} Falscher Freund</p><p>${escapeHtml(noteText)}</p></div>`
                  : word.note
                    ? `<div class="callout"><p class="callout__label">${icon('info', { size: 15 })} Gut zu wissen</p><p>${escapeHtml(noteText)}</p></div>`
                    : ''
              }
              ${
                word.mnemonic
                  ? `<div class="callout callout--tip"><p class="callout__label">${icon('bulb', { size: 15 })} Merkhilfe</p><p>${escapeHtml(word.mnemonic)}</p></div>`
                  : ''
              }
              ${
                confusables.length > 0
                  ? `<p class="feedback-confusables">${icon('alert', { size: 14 })} Nicht verwechseln: ${confusables.map((other) => `<span lang="en">${escapeHtml(other.en)}</span> = ${escapeHtml(other.de)}`).join(' · ')}</p>`
                  : ''
              }
              <div class="feedback__actions">
                ${
                  canEasy
                    ? `<button type="button" class="btn btn-ghost btn-easy" data-action="easy">${icon('zap', { size: 17 })} <span>Das war leicht</span></button>`
                    : feedback.easyApplied
                      ? `<span class="easy-applied">${icon('zap', { size: 15 })} Als leicht markiert</span>`
                      : ''
                }
                <button type="button" class="btn btn-primary btn-lg feedback-next" id="next-button" data-action="next">${isLast ? 'Einheit abschließen' : 'Weiter'} ${icon('arrowRight', { size: 18 })}</button>
              </div>
              <p class="feedback-keyhint keyboard-hint"><kbd class="kbd">Enter</kbd> weiter${canEasy ? ' · <kbd class="kbd">E</kbd> leicht' : ''}${audioOn ? ' · <kbd class="kbd">L</kbd> anhören' : ''}</p>
            </section>
            <p class="learn-footnote">${icon('shield', { size: 14 })} Dein Fortschritt ist gespeichert – auch wenn du die Einheit jetzt verlässt.</p>
          </div>
          <aside class="learn-aside" aria-label="Tastenkürzel">
            <div class="card learn-tip learn-tip--compact">
              <span class="learn-tip__icon">${icon(revealed ? 'bulb' : wrong ? 'rotate' : 'check', { size: 22 })}</span>
              <p class="eyebrow">${revealed ? 'Lösung angesehen' : wrong ? 'Fehler sind Lernstoff' : 'Schön gemacht'}</p>
              <h2>${asideTitle}</h2>
              <p>${escapeHtml(wrong ? wrongTip : rightTip)}</p>
            </div>
            <div class="learn-shortcuts">
              <p class="eyebrow">Tastenkürzel</p>
              <dl class="mini-shortcuts">
                <div><dt><kbd class="kbd">Enter</kbd></dt><dd>Weiter</dd></div>
                ${canEasy ? '<div><dt><kbd class="kbd">E</kbd></dt><dd>Als leicht markieren</dd></div>' : ''}
                ${audioOn ? '<div><dt><kbd class="kbd">L</kbd></dt><dd>Englisch anhören</dd></div>' : ''}
                <div><dt><kbd class="kbd">?</kbd></dt><dd>Alle Kürzel</dd></div>
              </dl>
            </div>
          </aside>
        </div>
      </section>
    `;

    const announcement = wrong
      ? `${details.title} ${word.en} – ${word.de}. Richtige Antwort: ${feedback.expected || '–'}. ${revealed ? '' : `Deine Antwort: ${feedback.input || '–'}. `}${details.notes.join(' ')}`
      : `${details.title} ${word.en} – ${word.de}. ${details.notes.join(' ')}`;
    ctx.announce(announcement);
    window.requestAnimationFrame(() => {
      const feedbackEl = container.querySelector('.feedback');
      const nextBtn = container.querySelector('#next-button');
      const reduce = Boolean(ctx.keys?.reducedMotion);
      feedbackEl?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
      nextBtn?.focus({ preventScroll: true });
    });
  }

  // -------------------------------------------------------------------------
  // Abschluss
  // -------------------------------------------------------------------------

  function renderSummary(session) {
    const state = getState();
    const words = ctx.getWords();
    const summary = summarizeSession(session);
    const goal = dailyGoalProgress(state, ctx.today());
    const nextDue = getNextDueDate(state.reviews, ctx.today());
    const newWords = (session.newLearned || [])
      .map((id) => ctx.getWord(id))
      .filter(Boolean);
    const nextPlan = buildSession({
      words,
      reviews: state.reviews,
      settings: state.settings,
      today: ctx.today(),
    });
    const canContinue = nextPlan.items.length > 0;
    const timeValue = summary.durationSeconds < 60 ? '&lt; 1' : formatNumber(Math.round(summary.durationSeconds / 60));
    let goalTitle;
    let goalCopy;
    if (goal.reached) {
      goalTitle = 'Tagesziel geschafft.';
      goalCopy = `${nextDue ? `Die nächste Wiederholung wartet ${relativeDate(nextDue, ctx.today())}.` : ''} ${canContinue ? 'Eine weitere Runde ist schon vorbereitet.' : 'Für heute ist alles erledigt.'}`.trim();
    } else if (!canContinue) {
      goalTitle = 'Für heute ist alles erledigt.';
      goalCopy = `Du hast ${formatNumber(goal.answered)} von ${formatNumber(goal.goal)} Karten geschafft. ${nextDue ? `Die nächste Wiederholung wartet ${relativeDate(nextDue, ctx.today())}.` : ''} Alles Weitere kommt, wenn es wieder dran ist – ganz ohne Druck.`;
    } else {
      goalTitle = `Noch ${formatNumber(goal.remaining)} ${goal.remaining === 1 ? 'Karte' : 'Karten'} bis zum Tagesziel.`;
      goalCopy = `${nextDue ? `Die nächste Wiederholung wartet ${relativeDate(nextDue, ctx.today())}.` : ''} Eine weitere Runde ist schon vorbereitet.`.trim();
    }
    let title;
    let copy;
    if (summary.firstTryAttempts > 0 && summary.firstTryPercent >= 80) {
      title = 'Stark!';
      copy = 'Das saß! Dein Kopf hat die Wörter heute richtig gut abgerufen.';
    } else if (summary.firstTryAttempts > 0 && summary.firstTryPercent >= 50) {
      title = 'Gut gemacht!';
      copy = 'Jede Runde macht dich sicherer. Die nächsten Wiederholungen kommen genau im richtigen Abstand.';
    } else {
      title = 'Schön, dass du geübt hast.';
      copy = 'Wiederholen ist kein Rückschritt – genau so bleibt Sprache hängen. Beim nächsten Mal wird es leichter.';
    }

    container.innerHTML = `
      <section class="page summary-page">
        <div class="summary-card card" aria-labelledby="summary-title">
          <div class="summary-orbit" aria-hidden="true">
            <span class="summary-orbit__sun"></span>
            <span class="summary-orbit__ring"></span>
          </div>
          <p class="eyebrow">${icon('check', { size: 15 })} Einheit abgeschlossen</p>
          <h1 id="summary-title" tabindex="-1">${escapeHtml(title)}</h1>
          <p class="summary-copy">${escapeHtml(copy)}</p>

          <div class="summary-stats" role="list">
            <div class="summary-stat" role="listitem">
              <span class="summary-stat__label">Karten bearbeitet</span>
              <strong>${formatNumber(summary.total)}</strong>
            </div>
            <div class="summary-stat" role="listitem">
              <span class="summary-stat__label">Auf Anhieb richtig</span>
              <strong>${formatNumber(summary.firstTryCorrect)} <small>von ${formatNumber(summary.firstTryAttempts)}</small></strong>
            </div>
            <div class="summary-stat" role="listitem">
              <span class="summary-stat__label">Neue Wörter</span>
              <strong>${formatNumber(summary.newLearned)}</strong>
            </div>
            <div class="summary-stat" role="listitem">
              <span class="summary-stat__label">Zeit</span>
              <strong>${timeValue} <small>Min.</small></strong>
            </div>
          </div>

          ${
            newWords.length > 0
              ? `<div class="summary-new">
                  <p class="eyebrow">${icon('sparkles', { size: 15 })} Neu kennengelernt</p>
                  <div class="summary-new__chips">
                    ${newWords
                      .slice(0, 8)
                      .map(
                        (word) =>
                          `<a class="summary-word" href="#/wortschatz?word=${encodeURIComponent(word.id)}"><span lang="en">${escapeHtml(word.en)}</span><small>${escapeHtml(word.de)}</small></a>`,
                      )
                      .join('')}
                    ${newWords.length > 8 ? `<span class="summary-word summary-word--more">+ ${formatNumber(newWords.length - 8)} weitere</span>` : ''}
                  </div>
                </div>`
              : ''
          }

          <div class="summary-goal">
            <div class="summary-goal__ring">${ringSvg({ percent: goal.percent, size: 78, stroke: 8, label: `Tagesziel: ${goal.answered} von ${goal.goal} Karten` })}</div>
            <div>
              <p class="summary-goal__title">${escapeHtml(goalTitle)}</p>
              <p class="summary-goal__copy">${escapeHtml(goalCopy)}</p>
            </div>
          </div>

          <div class="summary-actions">
            ${canContinue ? `<button type="button" class="btn btn-secondary btn-lg" data-action="new-session">${icon('rotate', { size: 17 })} Noch eine Runde</button>` : ''}
            <a class="btn btn-primary btn-lg" href="#/heute">Zum Überblick ${icon('arrowRight', { size: 18 })}</a>
          </div>
          <p class="fineprint">${icon('shield', { size: 14 })} Dein Fortschritt ist lokal gespeichert. Nichts davon verlässt dein Gerät.</p>
        </div>
      </section>
    `;
    scrollPageTop();
    ctx.announce(`${title} ${copy}`);
    window.requestAnimationFrame(() => {
      container.querySelector('#summary-title')?.focus({ preventScroll: true });
    });
  }

  // -------------------------------------------------------------------------
  // Aktionen
  // -------------------------------------------------------------------------

  function chooseOption(index) {
    if (busy) return;
    const session = getActive();
    if (!session || session.phase !== 'question') return;
    busy = true;
    const result = ctx.submitSessionAnswer({ optionIndex: index });
    if (result.error) {
      busy = false;
      ctx.toast(result.error, { type: 'info' });
      return;
    }
    busy = false;
    renderAll();
  }

  function submitTyped() {
    if (busy) return;
    const input = container.querySelector('#answer-input');
    if (!input) return;
    const value = input.value.trim();
    if (!value) {
      const showHints = booleanSetting(getState(), 'showHints');
      showInlineError(
        showHints
          ? 'Schreib zuerst deine Antwort – oder hol dir mit „Tipp geben“ einen Hinweis.'
          : 'Schreib zuerst deine Antwort.',
      );
      return;
    }
    busy = true;
    const result = ctx.submitSessionAnswer({ input: value });
    if (result.error) {
      busy = false;
      showInlineError(result.error);
      return;
    }
    busy = false;
    renderAll();
  }

  function revealAnswer() {
    if (busy) return;
    const session = getActive();
    if (!session || session.phase !== 'question') return;
    busy = true;
    const result = ctx.submitSessionAnswer({ reveal: true });
    if (result.error) {
      busy = false;
      ctx.toast(result.error, { type: 'info' });
      return;
    }
    busy = false;
    renderAll();
  }

  function goNext() {
    if (busy) return;
    const session = getActive();
    if (!session || session.phase !== 'feedback') return;
    busy = true;
    ctx.advanceSession();
    busy = false;
    renderAll();
  }

  function markEasy() {
    if (busy) return;
    const session = getActive();
    if (!session || session.phase !== 'feedback') return;
    if (session.feedback?.grade !== 'good' || session.feedback?.hintUsed) return;
    busy = true;
    const result = ctx.applyEasy();
    busy = false;
    if (result.changed) {
      ctx.announce('Als leicht markiert.');
      renderAll();
    }
  }

  function revealHint() {
    const session = getActive();
    if (!session || session.phase !== 'question') return;
    const { item } = currentWord(session);
    const state = getState();
    if (!item || !['typing', 'cloze'].includes(item.exercise) || !state.settings.showHints || item.hintUsed) return;
    item.hintUsed = true;
    ctx.prepareSession();
    const hintBox = container.querySelector('#hint-box');
    const hintButton = container.querySelector('.hint-button');
    if (hintBox) hintBox.hidden = false;
    if (hintButton) hintButton.hidden = true;
    const hint = hintBox?.querySelector('#hint-text')?.textContent || '';
    ctx.announce(`Tipp: ${hint}`);
    container.querySelector('#answer-input')?.focus({ preventScroll: true });
  }

  function speakPrompt() {
    const session = getActive();
    if (!session || session.phase !== 'question') return;
    const { item, word } = currentWord(session);
    if (!item || !word || item.direction !== 'en-de' || !audioReady()) return;
    ctx.speak(word.en);
  }

  function speakCurrentEnglish() {
    const session = getActive();
    if (!session || !audioReady()) return;
    const { item, word } = currentWord(session);
    if (!item || !word) return;
    if (session.phase === 'feedback' || item.direction === 'en-de') ctx.speak(word.en);
  }

  async function endSession() {
    const session = getActive();
    if (!session) {
      ctx.navigate('/heute');
      return;
    }
    if ((Number(session.answers) || 0) === 0) {
      ctx.abandonSession();
      ctx.navigate('/heute');
      return;
    }
    const confirmed = await ctx.confirm({
      title: 'Einheit beenden?',
      message: 'Deine bisherigen Antworten sind gespeichert. Die aktuelle Einheit wird geschlossen; noch offene Karten bleiben für später übrig.',
      confirmLabel: 'Einheit beenden',
      cancelLabel: 'Weiterlernen',
      danger: true,
    });
    if (disposed || !confirmed) return;
    ctx.abandonSession();
    ctx.navigate('/heute');
  }

  function pauseSession() {
    if (!getActive()) {
      ctx.navigate('/heute');
      return;
    }
    ctx.prepareSession();
    ctx.toast('Einheit pausiert. Unter ‚Heute‘ kannst du weitermachen.');
    ctx.navigate('/heute');
  }

  // -------------------------------------------------------------------------
  // Ereignisse
  // -------------------------------------------------------------------------

  function renderAll() {
    busy = false;
    clearInlineError();
    const session = getActive();
    if (session) {
      const prepared = ctx.prepareSession() || session;
      if (prepared.phase === 'feedback' && prepared.feedback) renderFeedback(prepared);
      else renderQuestion(prepared);
      return;
    }
    const finished = getSession();
    if (finished?.status === 'done') {
      renderSummary(finished);
    } else {
      renderLanding();
    }
  }

  function handleClick(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const actionTarget = target.closest('[data-action]');
    if (!actionTarget || !container.contains(actionTarget)) return;
    const action = actionTarget.getAttribute('data-action');
    if (action === 'start-session' || action === 'new-session') {
      event.preventDefault();
      ctx.startSession({ fresh: true });
      renderAll();
    } else if (action === 'choose-option') {
      chooseOption(Number(actionTarget.getAttribute('data-option-index')));
    } else if (action === 'hint') {
      event.preventDefault();
      revealHint();
    } else if (action === 'reveal') {
      event.preventDefault();
      revealAnswer();
    } else if (action === 'next') {
      event.preventDefault();
      goNext();
    } else if (action === 'easy') {
      event.preventDefault();
      markEasy();
    } else if (action === 'pause-session') {
      event.preventDefault();
      pauseSession();
    } else if (action === 'end-session') {
      event.preventDefault();
      endSession();
    } else if (action === 'show-shortcuts') {
      event.preventDefault();
      ctx.openShortcuts();
    }
  }

  function handleSubmit(event) {
    if (event.target instanceof HTMLFormElement && event.target.id === 'answer-form') {
      event.preventDefault();
      submitTyped();
    }
  }

  function handleInput(event) {
    if (event.target instanceof HTMLInputElement && event.target.id === 'answer-input') {
      if (event.target.value.trim()) clearInlineError();
    }
  }

  function handleKeydown(event) {
    if (ctx.isModalOpen() || disposed) return;
    const session = getActive();
    if (!session) return;
    const activeEl = document.activeElement;
    const isTyping =
      activeEl instanceof HTMLElement &&
      (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.isContentEditable);
    // In Schreibaufgaben gehören Buchstaben dem Textfeld. Deshalb gibt es für
    // Tipp und Aussprache dort die bewussten Alternativen Alt+H / Alt+L.
    if (event.altKey && !event.ctrlKey && !event.metaKey) {
      if (event.key === 'h' || event.key === 'H') {
        if (session.phase === 'question') {
          event.preventDefault();
          revealHint();
        }
        return;
      }
      if (event.key === 'l' || event.key === 'L') {
        event.preventDefault();
        if (session.phase === 'feedback') speakCurrentEnglish();
        else speakPrompt();
      }
      return;
    }
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (session.phase === 'question') {
      const { item } = currentWord(session);
      if (!item) return;
      if (item.exercise === 'choice' && /^[1-9]$/.test(event.key)) {
        const index = Number(event.key) - 1;
        if (item.options && index >= 0 && index < item.options.length) {
          event.preventDefault();
          chooseOption(index);
        }
        return;
      }
      if (!isTyping && (event.key === 'h' || event.key === 'H')) {
        event.preventDefault();
        revealHint();
        return;
      }
      if (!isTyping && (event.key === 'l' || event.key === 'L')) {
        event.preventDefault();
        speakPrompt();
      }
    } else if (session.phase === 'feedback') {
      const activeIsNative =
        activeEl instanceof HTMLElement &&
        ['BUTTON', 'A', 'INPUT', 'TEXTAREA', 'SELECT'].includes(activeEl.tagName);
      if (event.key === 'Enter' && !activeIsNative && !event.shiftKey) {
        event.preventDefault();
        goNext();
        return;
      }
      if (event.key === 'e' || event.key === 'E') {
        const feedback = session.feedback;
        if (feedback && feedback.grade === 'good' && feedback.status === 'correct' && !feedback.hintUsed) {
          event.preventDefault();
          markEasy();
        }
        return;
      }
      if (event.key === 'l' || event.key === 'L') {
        event.preventDefault();
        speakCurrentEnglish();
      }
    }
  }

  // Initialer Aufbau: Listener immer binden – auch die Start- und
  // Abschlussansicht braucht sie (z. B. „Einheit starten“, „Noch eine Runde“).
  container.addEventListener('click', handleClick);
  container.addEventListener('submit', handleSubmit);
  container.addEventListener('input', handleInput);
  keyHandler = handleKeydown;
  document.addEventListener('keydown', keyHandler);
  renderAll();

  return () => {
    disposed = true;
    if (keyHandler) document.removeEventListener('keydown', keyHandler);
  };
}
