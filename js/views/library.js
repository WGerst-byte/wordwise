/**
 * Wortschatz: durchsuchen, filtern, favorisieren und Details ansehen.
 * Alle dynamischen Texte (auch importierte Wörter) werden escaped.
 */

import {
  getConfusableEntries,
  getTopicsForWords,
  getTopicWordCount,
} from '../data.js';
import { getStatus, masteryPercent } from '../core/srs.js';
import { icon } from '../icons.js';
import {
  audioButton,
  emptyState,
  escapeHtml,
  exampleBlock,
  formatDate,
  formatNumber,
  relativeDate,
  statusBadge,
  statusMeta,
  topicPill,
  wordCountLabel,
} from '../ui.js';

const PAGE_SIZE = 24;

const STATUS_FILTERS = [
  { id: 'all', label: 'Alle' },
  { id: 'due', label: 'Fällig' },
  { id: 'new', label: 'Neu' },
  { id: 'learning', label: 'Im Lernen' },
  { id: 'solid', label: 'Gefestigt' },
  { id: 'mastered', label: 'Gemeistert' },
  { id: 'favorites', label: 'Favoriten' },
  { id: 'custom', label: 'Eigene' },
];

const SORT_OPTIONS = [
  { id: 'source', label: 'Standard' },
  { id: 'az', label: 'Englisch A–Z' },
  { id: 'de', label: 'Deutsch A–Z' },
  { id: 'due', label: 'Fällig zuerst' },
];

function fold(value) {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '');
}

function activeFiltersLabel(active) {
  if (!active) return '';
  return ' · gefiltert';
}

export default function renderLibrary(container, ctx, info = {}) {
  const query = info.query || new URLSearchParams();
  const allowedFilters = new Set(STATUS_FILTERS.map((entry) => entry.id));
  let filterStatus = allowedFilters.has(query.get('filter')) ? query.get('filter') : 'all';
  let filterTopic = query.get('topic') || 'all';
  let search = query.get('q') || '';
  let sort = 'source';
  let visibleCount = PAGE_SIZE;

  container.innerHTML = `
    <section class="page library-page">
      <header class="page-heading page-heading--split">
        <div>
          <p class="eyebrow">${icon('words', { size: 15 })} Wortschatz</p>
          <h1>Deine Wörter</h1>
          <p class="lead">Englisch erkennen, Deutsch abrufen – und bei Bedarf in Beispielen und Merkhilfen stöbern.</p>
        </div>
        <div class="heading-actions">
          <a class="btn btn-secondary" href="#/daten">${icon('upload', { size: 17 })} Import &amp; Backup</a>
        </div>
      </header>

      <div class="library-toolbar card">
        <div class="search-field">
          ${icon('search', { size: 19 })}
          <label class="sr-only" for="word-search">Wortschatz durchsuchen</label>
          <input id="word-search" type="search" placeholder="Englisch oder Deutsch suchen …" value="${escapeHtml(search)}" autocomplete="off" spellcheck="false" enterkeyhint="search">
        </div>
        <div class="select-row">
          <label class="select-wrap">
            <span class="select-label">Thema</span>
            <select id="topic-filter" aria-label="Nach Thema filtern"></select>
            ${icon('chevronDown', { size: 15 })}
          </label>
          <label class="select-wrap">
            <span class="select-label">Sortierung</span>
            <select id="sort-filter" aria-label="Sortierung wählen">
              ${SORT_OPTIONS.map(
                (option) =>
                  `<option value="${option.id}" ${option.id === sort ? 'selected' : ''}>${escapeHtml(option.label)}</option>`,
              ).join('')}
            </select>
            ${icon('chevronDown', { size: 15 })}
          </label>
        </div>
        <div class="filter-chips" role="group" aria-label="Nach Lernstand filtern">
          ${STATUS_FILTERS.map(
            (entry) =>
              `<button type="button" class="filter-chip" data-action="status-filter" data-filter="${entry.id}" aria-pressed="${entry.id === filterStatus}">${escapeHtml(entry.label)}</button>`,
          ).join('')}
        </div>
      </div>

      <div class="library-summary">
        <p id="result-count" class="result-count" aria-live="polite"></p>
        <button type="button" id="clear-filters" class="link-btn" data-action="clear-filters" hidden>Filter zurücksetzen</button>
      </div>

      <div id="word-list" class="word-grid"></div>

      <div class="load-more-wrap">
        <button type="button" id="load-more" class="btn btn-secondary" data-action="load-more" hidden></button>
      </div>
    </section>
  `;

  const listEl = container.querySelector('#word-list');
  const countEl = container.querySelector('#result-count');
  const clearEl = container.querySelector('#clear-filters');
  const loadMoreEl = container.querySelector('#load-more');
  const searchEl = container.querySelector('#word-search');
  const topicEl = container.querySelector('#topic-filter');
  const sortEl = container.querySelector('#sort-filter');
  const chipsEl = container.querySelector('.filter-chips');

  const topicNames = getTopicsForWords(ctx.getWords());
  topicEl.innerHTML = [
    `<option value="all">Alle Themen (${formatNumber(ctx.getWords().length)})</option>`,
    ...topicNames.map((topic) => {
      const count = getTopicWordCount(topic.name, ctx.getWords());
      return `<option value="${escapeHtml(topic.name)}">${escapeHtml(topic.name)} (${formatNumber(count)})</option>`;
    }),
  ].join('');
  if (filterTopic !== 'all' && !topicNames.some((topic) => topic.name === filterTopic)) {
    filterTopic = 'all';
  }
  topicEl.value = filterTopic;

  function getFilteredWords() {
    const state = ctx.getState();
    const today = ctx.today();
    const allWords = ctx.getWords();
    const favoriteSet = new Set(state.favorites || []);
    const customSet = new Set((state.customWords || []).map((word) => word.id));
    const tokens = fold(search).split(/\s+/).filter(Boolean);

    const filtered = allWords.filter((word) => {
      if (filterTopic !== 'all' && word.topic !== filterTopic) return false;
      const review = state.reviews[word.id];
      if (filterStatus === 'due') {
        if (!review?.firstSeenAt || review.due > today) return false;
      } else if (filterStatus === 'new') {
        if (review?.firstSeenAt) return false;
      } else if (['learning', 'solid', 'mastered'].includes(filterStatus)) {
        if (getStatus(review) !== filterStatus) return false;
      } else if (filterStatus === 'favorites') {
        if (!favoriteSet.has(word.id)) return false;
      } else if (filterStatus === 'custom') {
        if (!customSet.has(word.id)) return false;
      }
      if (tokens.length > 0) {
        // Gesucht wird in Lemma, Übersetzung und Thema – nicht in Beispielsätzen.
        // So liefert „house“ zuerst das Wort selbst und nicht jedes Beispiel, in
        // dem „house“ zufällig vorkommt.
        const haystack = fold(`${word.en} ${word.de} ${word.topic}`);
        if (!tokens.every((token) => haystack.includes(token))) return false;
      }
      return true;
    });

    const statusOrder = { learning: 0, solid: 1, mastered: 2, new: 3 };
    filtered.sort((a, b) => {
      if (sort === 'az') return a.en.localeCompare(b.en, 'en', { sensitivity: 'base' }) || a.id.localeCompare(b.id);
      if (sort === 'de') return a.de.localeCompare(b.de, 'de', { sensitivity: 'base' }) || a.id.localeCompare(b.id);
      if (sort === 'due') {
        const ra = state.reviews[a.id];
        const rb = state.reviews[b.id];
        const da = ra?.firstSeenAt ? ra.due : '9999-12-31';
        const db = rb?.firstSeenAt ? rb.due : '9999-12-31';
        if (da !== db) return da < db ? -1 : 1;
        return (statusOrder[getStatus(ra)] ?? 9) - (statusOrder[getStatus(rb)] ?? 9);
      }
      return a.id.localeCompare(b.id);
    });
    return filtered;
  }

  function cardTemplate(word) {
    const state = ctx.getState();
    const review = state.reviews[word.id] || null;
    const isFavorite = (state.favorites || []).includes(word.id);
    const isCustom = word.source === 'custom';
    const audioOn = ctx.canSpeak() && state.settings.audioEnabled;
    const dueInfo = review?.firstSeenAt
      ? `Nächste Wiederholung ${relativeDate(review.due, ctx.today())}${review.due < ctx.today() ? ' · fällig' : ''}`
      : 'Noch nicht gesehen';
    return `<article class="word-card card" data-word-id="${escapeHtml(word.id)}">
      <div class="word-card__top">
        <div class="word-card__badges">
          ${topicPill(word.topic)}
          ${statusBadge(review)}
          ${isCustom ? '<span class="badge badge--custom">Eigenes Wort</span>' : ''}
        </div>
        <button type="button" class="icon-btn favorite-btn ${isFavorite ? 'is-active' : ''}" data-action="favorite" data-word-id="${escapeHtml(word.id)}" aria-pressed="${isFavorite}" aria-label="${isFavorite ? 'Aus Favoriten entfernen' : 'Zu Favoriten hinzufügen'}: ${escapeHtml(word.en)}" title="${isFavorite ? 'Favorit entfernen' : 'Als Favorit merken'}">${icon('star', { size: 18 })}</button>
      </div>
      <button type="button" class="word-card__main" data-action="open-word" data-word-id="${escapeHtml(word.id)}" aria-label="Details zu ${escapeHtml(word.en)} – ${escapeHtml(word.de)} öffnen">
        <span class="word-card__en" lang="en">${escapeHtml(word.en)}</span>
        <span class="word-card__de">${escapeHtml(word.de)}</span>
      </button>
      <div class="word-card__foot">
        ${audioOn ? audioButton(word.en, { label: 'Wort anhören' }) : ''}
        <span class="word-card__meta">${escapeHtml(dueInfo)}</span>
        <span class="word-card__open" aria-hidden="true">${icon('arrowRight', { size: 16 })}</span>
      </div>
    </article>`;
  }

  function renderList() {
    const filtered = getFilteredWords();
    const active = search.trim() !== '' || filterTopic !== 'all' || filterStatus !== 'all';
    const allCount = ctx.getWords().length;
    if (filtered.length === 0) {
      listEl.innerHTML = emptyState({
        iconName: 'search',
        title: 'Keine Wörter gefunden',
        text: active
          ? 'Probier einen anderen Suchbegriff oder setze die Filter zurück.'
          : 'In deinem Wortschatz ist noch nichts vorhanden.',
        action: active
          ? '<button type="button" class="btn btn-primary" data-action="clear-filters">Filter zurücksetzen</button>'
          : '<a class="btn btn-primary" href="#/daten">Wörter importieren</a>',
      });
      countEl.textContent = 'Keine Wörter gefunden';
    } else {
      const slice = filtered.slice(0, visibleCount);
      listEl.innerHTML = slice.map(cardTemplate).join('');
      countEl.textContent = `${wordCountLabel(filtered.length)}${activeFiltersLabel(active)}${active ? ` von ${formatNumber(allCount)}` : ' im Überblick'}`;
    }
    clearEl.hidden = !active;
    const remaining = filtered.length - visibleCount;
    if (remaining > 0) {
      loadMoreEl.hidden = false;
      loadMoreEl.textContent = `Weitere ${Math.min(PAGE_SIZE, remaining)} von ${formatNumber(remaining)} anzeigen`;
    } else {
      loadMoreEl.hidden = true;
    }
  }

  function syncChips() {
    chipsEl.querySelectorAll('[data-filter]').forEach((chip) => {
      chip.setAttribute('aria-pressed', String(chip.dataset.filter === filterStatus));
    });
    topicEl.value = filterTopic;
    sortEl.value = sort;
  }

  function resetFilters() {
    filterStatus = 'all';
    filterTopic = 'all';
    search = '';
    sort = 'source';
    visibleCount = PAGE_SIZE;
    searchEl.value = '';
    syncChips();
    renderList();
  }

  function toggleFavorite(wordId) {
    const state = ctx.getState();
    const has = (state.favorites || []).includes(wordId);
    const favorites = has
      ? state.favorites.filter((id) => id !== wordId)
      : [...(state.favorites || []), wordId];
    ctx.setState({ ...state, favorites });
    const isFavorite = !has;
    container.querySelectorAll(`[data-action="favorite"][data-word-id="${wordId}"]`).forEach((button) => {
      button.classList.toggle('is-active', isFavorite);
      button.setAttribute('aria-pressed', String(isFavorite));
      const word = ctx.getWord(wordId);
      const name = word ? word.en : '';
      button.setAttribute('aria-label', `${isFavorite ? 'Aus Favoriten entfernen' : 'Zu Favoriten hinzufügen'}: ${name}`);
      button.setAttribute('title', isFavorite ? 'Favorit entfernen' : 'Als Favorit merken');
    });
    if (filterStatus === 'favorites' && !isFavorite) renderList();
    return isFavorite;
  }

  function openWordDetail(wordId) {
    const words = ctx.getWords();
    const word = words.find((candidate) => candidate.id === wordId);
    if (!word) return;
    const state = ctx.getState();
    const review = state.reviews[word.id] || null;
    const isFavorite = (state.favorites || []).includes(word.id);
    const audioOn = ctx.canSpeak() && state.settings.audioEnabled;
    const confusables = getConfusableEntries(word, words);
    const otherMeanings = words.filter(
      (candidate) => candidate.en === word.en && candidate.id !== word.id,
    );
    const noteText = word.note ? word.note.replace(/^Falscher Freund:\s*/i, '') : '';
    const status = statusMeta(review);
    const progress = masteryPercent(review);
    const recognition = review?.directions?.['en-de'] || { seen: 0, correct: 0 };
    const production = review?.directions?.['de-en'] || { seen: 0, correct: 0 };

    const content = `
      <div class="word-detail">
        <div class="word-detail__hero">
          <div class="word-detail__meaning">
            <p class="word-detail__de" lang="de">${escapeHtml(word.de)}</p>
            ${word.falseFriend ? `<span class="badge badge--warning">${icon('alert', { size: 13 })} Falscher Freund</span>` : ''}
            ${word.source === 'custom' ? '<span class="badge badge--custom">Eigenes Wort</span>' : ''}
          </div>
          ${audioOn ? audioButton(word.en, { label: 'Wort anhören' }) : ''}
        </div>

        ${exampleBlock(word, { audio: audioOn })}

        ${
          word.falseFriend && noteText
            ? `<div class="callout callout--warn"><p class="callout__label">${icon('alert', { size: 15 })} Gut zu wissen</p><p>${escapeHtml(noteText)}</p></div>`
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
            ? `<div class="detail-section">
                <h3 class="detail-title">${icon('alert', { size: 15 })} Nicht verwechseln</h3>
                <div class="related-chips">
                  ${confusables
                    .map(
                      (other) =>
                        `<button type="button" class="related-chip" data-open-related="${escapeHtml(other.id)}"><span lang="en">${escapeHtml(other.en)}</span> = ${escapeHtml(other.de)}</button>`,
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }

        ${
          otherMeanings.length > 0
            ? `<div class="detail-section">
                <h3 class="detail-title">${icon('book', { size: 15 })} Weitere Bedeutungen</h3>
                <div class="related-chips">
                  ${otherMeanings
                    .map(
                      (other) =>
                        `<button type="button" class="related-chip" data-open-related="${escapeHtml(other.id)}"><span lang="en">${escapeHtml(other.en)}</span> – ${escapeHtml(other.de)}</button>`,
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }

        <div class="detail-section">
          <div class="detail-status-row">
            ${statusBadge(review)}
            <span class="detail-topic">${topicPill(word.topic)}</span>
          </div>
          ${
            review?.firstSeenAt
              ? `<div class="mastery-line"><div class="mastery-line__label"><span>Wortschatz-Sicherheit</span><strong>${progress} %</strong></div><div class="meter" role="progressbar" aria-label="Wortschatz-Sicherheit" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}"><span style="width:${progress}%"></span></div></div>
                 <dl class="detail-stats">
                   <div><dt>Nächste Wiederholung</dt><dd>${escapeHtml(formatDate(review.due, { weekday: true }))}<span class="detail-sub"> · ${escapeHtml(relativeDate(review.due, ctx.today()))}</span></dd></div>
                   <div><dt>Erkennen (EN → DE)</dt><dd>${recognition.seen > 0 ? `${recognition.correct} von ${recognition.seen} richtig` : 'noch nicht geübt'}</dd></div>
                   <div><dt>Abrufen (DE → EN)</dt><dd>${production.seen > 0 ? `${production.correct} von ${production.seen} richtig` : 'noch nicht geübt'}</dd></div>
                   <div><dt>Wiederholungen</dt><dd>${formatNumber(review.reps)} · ${review.lapses} ${review.lapses === 1 ? 'Hänger' : 'Hänger'}</dd></div>
                 </dl>`
              : `<p class="detail-new">${icon('sparkles', { size: 16 })} Dieses Wort wartet noch auf seinen ersten Einsatz. Beim Lernen wird es automatisch eingeführt.</p>`
          }
        </div>

        <div class="detail-actions">
          <button type="button" class="btn btn-secondary ${isFavorite ? 'is-active' : ''}" data-modal-favorite aria-pressed="${isFavorite}">${icon('star', { size: 17 })} <span>${isFavorite ? 'Favorit gespeichert' : 'Als Favorit merken'}</span></button>
          <button type="button" class="btn btn-primary" data-modal-close>Schließen</button>
        </div>
      </div>
    `;

    ctx.openModal({
      eyebrow: word.topic,
      title: word.en,
      size: 'md',
      className: 'word-modal',
      content,
      onMount(modalEl, close) {
        const favBtn = modalEl.querySelector('[data-modal-favorite]');
        favBtn?.addEventListener('click', () => {
          const nowFavorite = toggleFavorite(word.id);
          favBtn.classList.toggle('is-active', nowFavorite);
          favBtn.setAttribute('aria-pressed', String(nowFavorite));
          const label = favBtn.querySelector('span');
          if (label) label.textContent = nowFavorite ? 'Favorit gespeichert' : 'Als Favorit merken';
          if (filterStatus === 'favorites' && !nowFavorite) {
            // Der Eintrag ist aus der aktuellen Favoritenansicht verschwunden.
            close();
          }
        });
        modalEl.addEventListener('click', (event) => {
          const related = event.target.closest('[data-open-related]');
          if (!related) return;
          const relatedId = related.getAttribute('data-open-related');
          close(undefined, { restoreFocus: false });
          openWordDetail(relatedId);
        });
      },
    });
  }

  container.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target || !container.contains(target)) return;
    const action = target.getAttribute('data-action');
    if (action === 'open-word') {
      openWordDetail(target.getAttribute('data-word-id'));
    } else if (action === 'favorite') {
      toggleFavorite(target.getAttribute('data-word-id'));
    } else if (action === 'status-filter') {
      filterStatus = target.getAttribute('data-filter') || 'all';
      visibleCount = PAGE_SIZE;
      syncChips();
      renderList();
    } else if (action === 'load-more') {
      visibleCount += PAGE_SIZE;
      renderList();
    } else if (action === 'clear-filters') {
      resetFilters();
      searchEl.focus();
    }
  });

  searchEl.addEventListener('input', () => {
    search = searchEl.value;
    visibleCount = PAGE_SIZE;
    renderList();
  });

  topicEl.addEventListener('change', () => {
    filterTopic = topicEl.value;
    visibleCount = PAGE_SIZE;
    renderList();
  });

  sortEl.addEventListener('change', () => {
    sort = sortEl.value;
    visibleCount = PAGE_SIZE;
    renderList();
  });

  renderList();

  const initialWordId = query.get('word');
  if (initialWordId) {
    // Direktlink aus dem Dashboard (z. B. Thema des Tages).
    queueMicrotask(() => openWordDetail(initialWordId));
  }

  return () => {
    // Container und Listener werden mit der Ansicht entfernt; nichts globales zu bereinigen.
  };
}
