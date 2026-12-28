/**
 * Import & Daten: Wortlisten (Markdown/CSV) einlesen, prüfen, übernehmen;
 * JSON-Backup erstellen und wiederherstellen; eigene Wörter sichern;
 * Fortschritt oder alle lokalen Daten zurücksetzen.
 */

import {
  mergeImportedWords,
  parseImport,
  importKey,
  DEFAULT_TOPIC,
} from '../core/importer.js';
import { createDefaultState } from '../core/state.js';
import { icon } from '../icons.js';
import {
  escapeHtml,
  formatNumber,
  todayLabel,
  wordCountLabel,
} from '../ui.js';

const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

const DEMO_MARKDOWN = `## Alltag
- commute – pendeln
- cosy – gemütlich
- keep in touch – in Kontakt bleiben
`;

const CSV_TEMPLATE = [
  'en;de;topic;exampleEn;exampleDe',
  'commute;pendeln;Alltag;I commute to work by train.;Ich pendle mit dem Zug zur Arbeit.',
  'cosy;gemütlich;Alltag;The little café feels very cosy.;Das kleine Café ist sehr gemütlich.',
  'keep in touch;in Kontakt bleiben;Alltag;We keep in touch by email.;Wir bleiben per E-Mail in Kontakt.',
].join('\r\n');

function formatLabel(format) {
  return format === 'csv' ? 'CSV' : format === 'markdown' ? 'Markdown' : 'Unbekannt';
}

function csvEscape(value) {
  const text = String(value ?? '');
  if (/[;"\r\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

function wordsToCsv(words) {
  const lines = ['en;de;topic;exampleEn;exampleDe'];
  for (const word of words) {
    lines.push(
      [word.en, word.de, word.topic, word.exampleEn || '', word.exampleDe || ''].map(csvEscape).join(';'),
    );
  }
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

function downloadTextFile(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export default function renderData(container, ctx) {
  let disposed = false;
  let parsed = null;
  let importMode = 'skip';
  let currentFilename = '';
  let busy = false;

  const state = ctx.getState();
  const today = ctx.today();
  const customWords = state.customWords || [];
  const totalWords = ctx.getWords().length;

  container.innerHTML = `
    <section class="page data-page">
      <header class="page-heading page-heading--split">
        <div>
          <p class="eyebrow">${icon('upload', { size: 15 })} Daten</p>
          <h1>Dein Wortschatz, deine Regeln.</h1>
          <p class="lead">Erweitere Wordwise mit eigenen Wörtern oder sichere deinen Lernstand. Alles bleibt lokal – du entscheidest, was wohin kommt.</p>
        </div>
        <div class="heading-actions">
          <a class="btn btn-secondary" href="#/wortschatz">${icon('words', { size: 17 })} Zum Wortschatz</a>
        </div>
      </header>

      <div class="data-grid">
        <section class="card import-card" aria-labelledby="import-title">
          <div class="card-heading">
            <div>
              <p class="eyebrow">${icon('plus', { size: 15 })} Wortschatz erweitern</p>
              <h2 id="import-title">Wörter importieren</h2>
            </div>
            <span class="badge badge--muted">Markdown &amp; CSV</span>
          </div>

          <div class="import-dropzone" id="import-dropzone" role="button" tabindex="0" aria-labelledby="import-dropzone-title import-dropzone-hint">
            <span class="import-dropzone__icon">${icon('upload', { size: 25 })}</span>
            <span class="import-dropzone__main" id="import-dropzone-title"><strong>Datei hierher ziehen</strong> oder <span class="text-link">vom Gerät auswählen</span></span>
            <span class="import-dropzone__hint" id="import-dropzone-hint">.csv, .md, .markdown, .txt · höchstens 2 MB · wird nicht hochgeladen</span>
          </div>
          <input type="file" id="import-file" hidden accept=".csv,.md,.markdown,.txt,text/csv,text/markdown,text/plain">

          <div class="import-divider"><span>oder Wortliste direkt einfügen</span></div>

          <label class="sr-only" for="import-text">Wortliste als Text</label>
          <textarea id="import-text" class="import-textarea" rows="8" aria-describedby="import-error import-format-help" placeholder="z. B.&#10;## Reisen&#10;- ferry – die Fähre&#10;- luggage – das Gepäck&#10;&#10;oder CSV:&#10;en;de;topic;exampleEn;exampleDe&#10;commute;pendeln;Alltag;I commute to work by train.;Ich pendle mit dem Zug zur Arbeit." spellcheck="false"></textarea>
          <p id="import-error" class="form-error" role="alert" hidden></p>

          <div class="import-actions">
            <button type="button" class="btn btn-primary" data-action="preview-import">${icon('search', { size: 17 })} Vorschau anzeigen</button>
            <button type="button" class="btn btn-ghost" data-action="clear-import">Eingabe leeren</button>
            <button type="button" class="link-btn" data-action="insert-demo">Beispiel einfügen</button>
          </div>

          <details class="format-help" id="import-format-help">
            <summary>${icon('info', { size: 16 })} Welches Format darf es sein?</summary>
            <div class="format-help__body">
              <div class="format-help__col">
                <h3>Markdown</h3>
                <p>Themen als Überschrift <code>## Thema</code>, darunter Paare mit Gedankenstrich, Pipe oder Tabulator. Mehrere Paare pro Zeile trennst du mit Semikolon.</p>
                <pre><code>## Reisen
- ferry – die Fähre; luggage – das Gepäck
- delay | die Verspätung</code></pre>
                <p class="format-note">Eigene Beispielsätze sind im Markdown-Format nicht vorgesehen – nutze dafür CSV.</p>
              </div>
              <div class="format-help__col">
                <h3>CSV</h3>
                <p>Mit Kopfzeile und Semikolon oder Komma. Beispiele sind optional; Anführungszeichen schützen Semikolons, Kommas und Zeilenumbrüche.</p>
                <pre><code>en;de;topic;exampleEn;exampleDe
commute;pendeln;Alltag;I commute to work by train.;Ich pendle mit dem Zug zur Arbeit.</code></pre>
                <p class="format-note">Ohne Kopfzeile gilt die Reihenfolge: en, de, topic, exampleEn, exampleDe. Eingebaute Wörter werden nie überschrieben; eigene Wörter kannst du auf Wunsch aktualisieren.</p>
              </div>
            </div>
          </details>

          <div class="import-template-row">
            <button type="button" class="link-btn" data-action="download-csv-template">${icon('download', { size: 15 })} CSV-Vorlage herunterladen</button>
            <span class="dot-sep" aria-hidden="true">·</span>
            <button type="button" class="link-btn" data-action="download-demo-md">${icon('download', { size: 15 })} Markdown-Beispiel herunterladen</button>
          </div>

          <div id="import-preview" class="import-preview" role="region" aria-live="polite" aria-labelledby="import-preview-title" hidden></div>
        </section>

        <aside class="data-side">
          <section class="card backup-card" aria-labelledby="backup-title">
            <div class="settings-section__head">
              <span class="settings-section__icon">${icon('shield', { size: 20 })}</span>
              <div>
                <h2 id="backup-title">Backup &amp; Umzug</h2>
                <p>Nimm deinen Lernstand mit auf ein anderes Gerät oder sichere ihn für später.</p>
              </div>
            </div>
            <button type="button" class="btn btn-secondary btn-block" data-action="export-backup">${icon('download', { size: 17 })} Backup als JSON herunterladen</button>
            <p class="fineprint">Enthält Lernstände, Tagesaktivität, Einstellungen, Favoriten und eigene Wörter. Keine Kontodaten – es gibt keine.</p>
            <div class="divider"></div>
            <input type="file" id="restore-file" hidden accept=".json,application/json">
            <button type="button" class="btn btn-ghost btn-block" data-action="restore-backup">${icon('upload', { size: 17 })} Backup wiederherstellen</button>
            <p class="fineprint">Ein Backup ersetzt den aktuellen Lernstand auf diesem Gerät – danach fragt Wordwise noch einmal nach.</p>
          </section>

          <section class="card data-status-card" aria-labelledby="status-title">
            <div class="settings-section__head">
              <span class="settings-section__icon">${icon('words', { size: 20 })}</span>
              <div>
                <h2 id="status-title">Dein lokaler Speicher</h2>
                <p>Stand: ${escapeHtml(todayLabel(today))}</p>
              </div>
            </div>
            <dl class="data-facts">
              <div><dt>Wörter insgesamt</dt><dd>${formatNumber(totalWords)}</dd></div>
              <div><dt>Eigene Wörter</dt><dd>${formatNumber(customWords.length)}</dd></div>
              <div><dt>Gelernte Wörter</dt><dd>${formatNumber(Object.values(state.reviews || {}).filter((review) => review?.firstSeenAt).length)}</dd></div>
            </dl>
            ${
              customWords.length > 0
                ? `<button type="button" class="btn btn-ghost btn-block" data-action="export-custom">${icon('download', { size: 16 })} Eigene Wörter als CSV sichern</button>
                   <a class="btn btn-ghost btn-block" href="#/wortschatz?filter=custom">${icon('words', { size: 16 })} Eigene Wörter ansehen</a>`
                : `<div class="callout callout--tip"><p class="callout__label">${icon('bulb', { size: 15 })} Tipp</p><p>Eigene Wörter aus CSV erscheinen mit Beispielsatz im normalen Lernbetrieb – genau wie der Grundwortschatz. Du kannst sie hier später als CSV sichern.</p></div>`
            }
            <p class="fineprint">${icon('lock', { size: 14 })} Gespeichert im localStorage dieses Browsers. Beim Löschen der Websitedaten ist auch dein Lernstand weg – ein Backup schafft Sicherheit.</p>
          </section>

          <section class="card danger-card" aria-labelledby="danger-title">
            <div class="settings-section__head">
              <span class="settings-section__icon settings-section__icon--warn">${icon('alert', { size: 20 })}</span>
              <div>
                <h2 id="danger-title">Aufräumen &amp; Zurücksetzen</h2>
                <p>Beides fragt vorher nach und lässt sich nicht rückgängig machen.</p>
              </div>
            </div>
            <button type="button" class="btn btn-ghost btn-block" data-action="reset-progress">${icon('rotate', { size: 16 })} Fortschritt zurücksetzen</button>
            <p class="fineprint">Löscht Lernstände, Favoriten und Tagesaktivität. Einstellungen und eigene Wörter bleiben erhalten.</p>
            <button type="button" class="btn btn-danger-ghost btn-block" data-action="reset-all">${icon('trash', { size: 16 })} Alle Daten löschen</button>
            <p class="fineprint">Löscht alles von diesem Gerät: Fortschritt, Einstellungen und eigene Wörter. Wordwise startet danach wie beim ersten Besuch.</p>
          </section>
        </aside>
      </div>
    </section>
  `;

  const dropzone = container.querySelector('#import-dropzone');
  const fileInput = container.querySelector('#import-file');
  const textarea = container.querySelector('#import-text');
  const previewEl = container.querySelector('#import-preview');
  const importError = container.querySelector('#import-error');
  const restoreInput = container.querySelector('#restore-file');

  function clearPreview() {
    parsed = null;
    importMode = 'skip';
    previewEl.hidden = true;
    previewEl.innerHTML = '';
  }

  function showImportError(message) {
    if (!importError) return;
    importError.hidden = false;
    importError.textContent = message;
    textarea.setAttribute('aria-invalid', 'true');
    textarea.focus();
  }

  function clearImportError() {
    if (!importError) return;
    importError.hidden = true;
    importError.textContent = '';
    textarea.removeAttribute('aria-invalid');
  }

  function focusPreviewTrigger() {
    const trigger = container.querySelector('[data-action="preview-import"]');
    if (trigger instanceof HTMLElement) {
      trigger.focus();
    } else {
      textarea.focus();
    }
  }

  function focusPreviewHeading() {
    const heading = previewEl.querySelector('#import-preview-title');
    if (!(heading instanceof HTMLElement)) return;
    previewEl.scrollIntoView({
      behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start',
    });
    heading.focus({ preventScroll: true });
  }

  function classifyPreview(entries) {
    const builtInKeys = new Set(ctx.baseWords.map((word) => importKey(word.en, word.de)));
    const customKeys = new Set((ctx.getState().customWords || []).map((word) => importKey(word.en, word.de)));
    let builtIn = 0;
    let custom = 0;
    let fresh = 0;
    for (const entry of entries) {
      const key = importKey(entry.en, entry.de);
      if (builtInKeys.has(key)) builtIn += 1;
      else if (customKeys.has(key)) custom += 1;
      else fresh += 1;
    }
    return { builtIn, custom, fresh };
  }

  function mergePreview(entries, mode) {
    return mergeImportedWords(entries, ctx.baseWords, ctx.getState().customWords || [], { mode });
  }

  function updateImportButton() {
    if (!parsed || parsed.entries.length === 0) return;
    const result = mergePreview(parsed.entries, importMode);
    const actionable = result.added + result.updated;
    const button = previewEl.querySelector('#import-confirm');
    if (button) {
      button.disabled = actionable === 0 || busy;
      let label;
      if (actionable === 0) label = 'Nichts Neues zu übernehmen';
      else if (result.added > 0 && result.updated > 0) label = `${formatNumber(result.added)} hinzufügen, ${formatNumber(result.updated)} aktualisieren`;
      else if (result.updated > 0) label = `${formatNumber(result.updated)} ${result.updated === 1 ? 'Wort' : 'Wörter'} aktualisieren`;
      else label = `${formatNumber(result.added)} ${result.added === 1 ? 'Wort' : 'Wörter'} übernehmen`;
      button.innerHTML = `${icon('check', { size: 17 })} <span>${escapeHtml(label)}</span>`;
    }
    const countsEl = previewEl.querySelector('#preview-actionable');
    if (countsEl) {
      countsEl.textContent = actionable === 0
        ? 'Alle Einträge sind bereits vorhanden. Mit „Eigene Wörter aktualisieren“ kannst du vorhandene eigene Einträge auffrischen.'
        : `${formatNumber(actionable)} ${actionable === 1 ? 'Eintrag wird' : 'Einträge werden'} übernommen. ${result.custom > 0 && importMode === 'skip' ? `${formatNumber(result.custom)} vorhandene eigene ${result.custom === 1 ? 'Eintrag wird' : 'Einträge werden'} übersprungen.` : ''} ${result.builtInSkipped > 0 ? `${formatNumber(result.builtInSkipped)} ${result.builtInSkipped === 1 ? 'Eintrag ist' : 'Einträge sind'} bereits im Startwortschatz.` : ''}`.trim();
    }
  }

  function renderPreview() {
    if (!parsed) return;
    const { entries, errors, format } = parsed;
    if (entries.length === 0) {
      previewEl.hidden = false;
      previewEl.innerHTML = `
        <div class="preview-box preview-box--error">
          <div class="preview-head">
            <div>
              <p class="eyebrow">${icon('alert', { size: 15 })} Vorschau</p>
              <h3 id="import-preview-title" tabindex="-1">Keine gültigen Einträge gefunden</h3>
              <p>Prüfe das Format oder nutze die Beispiele unten. Die Fehlermeldungen zeigen dir, wo es hakt.</p>
            </div>
            <button type="button" class="icon-btn" data-action="close-preview" aria-label="Vorschau schließen">${icon('x', { size: 18 })}</button>
          </div>
          ${renderErrorList(errors)}
        </div>
      `;
      return;
    }
    const counts = classifyPreview(entries);
    const sample = entries.slice(0, 8);
    previewEl.hidden = false;
    previewEl.innerHTML = `
      <div class="preview-box">
        <div class="preview-head">
          <div>
            <p class="eyebrow">${icon('search', { size: 15 })} Vorschau · ${escapeHtml(formatLabel(format))}</p>
            <h3 id="import-preview-title" tabindex="-1">${wordCountLabel(entries.length)} ${entries.length === 1 ? 'erkannt' : 'erkannt'}</h3>
            <p class="preview-summary">
              <span class="badge badge--new">${formatNumber(counts.fresh)} neu</span>
              <span class="badge badge--muted">${formatNumber(counts.builtIn)} bereits im Startwortschatz</span>
              <span class="badge badge--muted">${formatNumber(counts.custom)} eigene vorhanden</span>
            </p>
          </div>
          <button type="button" class="icon-btn" data-action="close-preview" aria-label="Vorschau schließen">${icon('x', { size: 18 })}</button>
        </div>
        ${errors.length > 0 ? `<p class="preview-warning">${icon('alert', { size: 15 })} ${formatNumber(errors.length)} ${errors.length === 1 ? 'Zeile wurde' : 'Zeilen wurden'} nicht übernommen. Die übrigen Einträge kannst du trotzdem importieren.</p>` : ''}
        <ul class="preview-list">
          ${sample
            .map(
              (entry) => `<li>
                <span class="preview-list__main"><strong lang="en">${escapeHtml(entry.en)}</strong><span>${escapeHtml(entry.de)}</span></span>
                <span class="preview-list__meta">${escapeHtml(entry.topic)}${entry.exampleEn || entry.exampleDe ? ` · ${icon('message', { size: 13 })} Beispiel` : ''}</span>
              </li>`,
            )
            .join('')}
        </ul>
        ${entries.length > sample.length ? `<p class="preview-more">… und ${formatNumber(entries.length - sample.length)} weitere ${entries.length - sample.length === 1 ? 'Eintrag' : 'Einträge'}.</p>` : ''}
        ${renderErrorList(errors, true)}
        <fieldset class="import-mode-fieldset">
          <legend class="setting-label">Was soll mit vorhandenen Einträgen passieren?</legend>
          <label class="radio-row">
            <input type="radio" name="import-mode" value="skip" ${importMode === 'skip' ? 'checked' : ''}>
            <span><strong>Vorhandene überspringen</strong><small>Neue Wörter werden hinzugefügt, bestehende bleiben unverändert.</small></span>
          </label>
          <label class="radio-row">
            <input type="radio" name="import-mode" value="update" ${importMode === 'update' ? 'checked' : ''}>
            <span><strong>Eigene Wörter aktualisieren</strong><small>Thema und Beispielsätze vorhandener eigener Wörter werden aufgefrischt. Eingebaute Wörter bleiben unverändert.</small></span>
          </label>
        </fieldset>
        <p class="preview-actionable" id="preview-actionable" aria-live="polite"></p>
        <div class="preview-actions">
          <button type="button" class="btn btn-primary btn-lg" id="import-confirm" data-action="confirm-import">${icon('check', { size: 17 })} Übernehmen</button>
          <button type="button" class="btn btn-ghost" data-action="close-preview">Abbrechen</button>
        </div>
      </div>
    `;
    updateImportButton();
  }

  function renderErrorList(errors, collapsible = false) {
    if (!errors || errors.length === 0) return '';
    const items = errors.slice(0, 8);
    const list = `<ul class="import-errors">
      ${items
        .map(
          (error) =>
            `<li><span class="import-errors__line">${error.line > 0 ? `Zeile ${error.line}` : 'Hinweis'}</span><span>${escapeHtml(error.message)}</span></li>`,
        )
        .join('')}
    </ul>
    ${errors.length > items.length ? `<p class="preview-more">… und ${formatNumber(errors.length - items.length)} weitere Hinweise.</p>` : ''}`;
    if (!collapsible) return list;
    return `<details class="error-details"><summary>${icon('alert', { size: 15 })} ${formatNumber(errors.length)} ${errors.length === 1 ? 'Hinweis' : 'Hinweise'} zu nicht übernommenen Zeilen anzeigen</summary>${list}</details>`;
  }

  function runPreview(filename = '') {
    const text = textarea.value;
    if (!text.trim()) {
      showImportError('Füge zuerst eine Wortliste ein oder wähle eine Datei aus.');
      return;
    }
    clearImportError();
    currentFilename = filename || currentFilename;
    const result = parseImport(text, { filename: currentFilename });
    parsed = result;
    importMode = 'skip';
    previewEl.hidden = false;
    renderPreview();
    focusPreviewHeading();
  }

  async function readImportFile(file) {
    if (!file) return;
    const lower = file.name.toLowerCase();
    const allowed = ['.csv', '.md', '.markdown', '.txt'];
    if (!allowed.some((extension) => lower.endsWith(extension))) {
      ctx.toast('Bitte wähle eine CSV-, Markdown- oder Textdatei aus (.csv, .md, .markdown, .txt).', { type: 'error' });
      return;
    }
    if (file.size > MAX_IMPORT_BYTES) {
      ctx.toast(`Die Datei ist zu groß (${(file.size / 1024 / 1024).toFixed(1)} MB). Erlaubt sind höchstens 2 MB.`, { type: 'error' });
      return;
    }
    try {
      const text = await file.text();
      textarea.value = text;
      currentFilename = file.name;
      runPreview(file.name);
    } catch {
      ctx.toast('Die Datei konnte nicht gelesen werden. Ist sie eine Textdatei?', { type: 'error' });
    }
  }

  async function confirmImport() {
    if (!parsed || parsed.entries.length === 0 || busy) return;
    busy = true;
    updateImportButton();
    try {
      const result = mergeImportedWords(parsed.entries, ctx.baseWords, ctx.getState().customWords || [], {
        mode: importMode,
      });
      if (result.added + result.updated === 0) {
        ctx.toast('Es gab nichts zu übernehmen – alle Einträge waren bereits vorhanden.', { type: 'info' });
        return;
      }
      const current = ctx.getState();
      ctx.setState({ ...current, customWords: result.customWords });
      const parts = [];
      if (result.added > 0) parts.push(`${formatNumber(result.added)} ${result.added === 1 ? 'Wort' : 'Wörter'} hinzugefügt`);
      if (result.updated > 0) parts.push(`${formatNumber(result.updated)} ${result.updated === 1 ? 'Wort' : 'Wörter'} aktualisiert`);
      if (result.skipped > 0) parts.push(`${formatNumber(result.skipped)} übersprungen`);
      ctx.toast(`Import abgeschlossen: ${parts.join(', ')}.`, { type: 'success', duration: 5000 });
      ctx.navigate('/wortschatz?filter=custom');
    } catch {
      ctx.toast('Beim Übernehmen ist etwas schiefgelaufen. Deine bisherigen Wörter sind unverändert.', { type: 'error' });
    } finally {
      busy = false;
      updateImportButton();
    }
  }

  function exportBackup() {
    try {
      const backup = ctx.backupExportObject();
      downloadTextFile(
        `wordwise-backup-${today}.json`,
        `${JSON.stringify(backup, null, 2)}\n`,
        'application/json;charset=utf-8',
      );
      ctx.toast('Backup heruntergeladen. Bewahre die Datei an einem sicheren Ort auf.', { type: 'success' });
    } catch {
      ctx.toast('Das Backup konnte nicht erstellt werden.', { type: 'error' });
    }
  }

  async function handleRestoreFile(file) {
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) {
      ctx.toast('Die Backup-Datei ist zu groß (maximal 5 MB).', { type: 'error' });
      return;
    }
    let data;
    try {
      data = JSON.parse(await file.text());
    } catch {
      await showMessage('Backup nicht lesbar', 'Die gewählte Datei ist keine gültige JSON-Datei. Bitte wähle eine Datei, die Wordwise zuvor als Backup heruntergeladen hat.');
      return;
    }
    const validation = ctx.validateBackup(data);
    if (!validation.ok) {
      await showMessage('Backup nicht verwendbar', validation.error || 'Das Backup hat ein unbekanntes Format.');
      return;
    }
    const backupState = validation.state;
    const backupWords = [...ctx.baseWords, ...backupState.customWords];
    const pruned = ctx.pruneStateToWords(backupState, backupWords);
    const learnedCount = Object.values(pruned.reviews).filter((review) => review?.firstSeenAt).length;
    const confirmed = await ctx.confirm({
      title: 'Backup wiederherstellen?',
      message: `Das Backup enthält ${formatNumber(learnedCount)} gelernte Wörter, ${formatNumber(pruned.customWords.length)} eigene Wörter und ${formatNumber(Object.keys(pruned.activity).length)} aktive Tage. Der aktuelle Lernstand auf diesem Gerät wird dadurch ersetzt.`,
      confirmLabel: 'Backup wiederherstellen',
      cancelLabel: 'Abbrechen',
      danger: true,
      iconName: 'upload',
    });
    if (disposed || !confirmed) return;
    try {
      ctx.replaceAllData(pruned);
      ctx.toast('Backup erfolgreich wiederhergestellt.', { type: 'success' });
      ctx.navigate(ctx.getState().meta.onboarded ? '/heute' : '/willkommen');
    } catch {
      ctx.toast('Das Backup konnte nicht übernommen werden. Dein bisheriger Lernstand ist unverändert.', { type: 'error' });
    }
  }

  function showMessage(title, message) {
    return new Promise((resolve) => {
      ctx.openModal({
        title,
        size: 'sm',
        content: `<div class="confirm-dialog"><div class="confirm-dialog__icon is-danger">${icon('alert', { size: 24 })}</div><p class="confirm-dialog__text">${escapeHtml(message)}</p><div class="confirm-dialog__actions"><button type="button" class="btn btn-primary" data-modal-close data-autofocus>Verstanden</button></div></div>`,
        onClose() {
          resolve();
        },
      });
    });
  }

  async function resetProgress() {
    const confirmed = await ctx.confirm({
      title: 'Fortschritt zurücksetzen?',
      message: 'Alle Lernstände, Favoriten und Tagesaktivitäten werden gelöscht. Deine Einstellungen und eigenen Wörter bleiben erhalten. Das lässt sich nicht rückgängig machen.',
      confirmLabel: 'Fortschritt zurücksetzen',
      cancelLabel: 'Abbrechen',
      danger: true,
    });
    if (disposed || !confirmed) return;
    const current = ctx.getState();
    ctx.replaceAllData({ ...current, reviews: {}, activity: {}, favorites: [] });
    ctx.toast('Dein Lernfortschritt wurde zurückgesetzt.', { type: 'success' });
    ctx.navigate('/daten');
  }

  async function resetEverything() {
    const confirmed = await ctx.confirm({
      title: 'Alle lokalen Daten löschen?',
      message: 'Lernstand, Einstellungen, Favoriten und eigene Wörter werden von diesem Gerät entfernt. Wordwise startet danach wie beim ersten Besuch. Ein vorhandenes Backup bleibt gültig.',
      confirmLabel: 'Alle Daten löschen',
      cancelLabel: 'Abbrechen',
      danger: true,
    });
    if (disposed || !confirmed) return;
    ctx.replaceAllData(createDefaultState());
    ctx.toast('Alle lokalen Daten wurden gelöscht.', { type: 'success' });
    ctx.navigate('/willkommen');
  }

  container.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest('[data-action]') : null;
    if (!target || !container.contains(target)) return;
    const action = target.getAttribute('data-action');
    if (action === 'preview-import') {
      runPreview();
    } else if (action === 'clear-import') {
      textarea.value = '';
      currentFilename = '';
      fileInput.value = '';
      clearImportError();
      clearPreview();
      textarea.focus();
    } else if (action === 'insert-demo') {
      textarea.value = DEMO_MARKDOWN;
      currentFilename = '';
      fileInput.value = '';
      runPreview();
    } else if (action === 'close-preview') {
      clearPreview();
      focusPreviewTrigger();
    } else if (action === 'confirm-import') {
      confirmImport();
    } else if (action === 'export-backup') {
      exportBackup();
    } else if (action === 'restore-backup') {
      restoreInput.click();
    } else if (action === 'export-custom') {
      const own = ctx.getState().customWords || [];
      if (own.length === 0) {
        ctx.toast('Du hast noch keine eigenen Wörter.', { type: 'info' });
        return;
      }
      downloadTextFile(`wordwise-eigene-woerter-${today}.csv`, wordsToCsv(own), 'text/csv;charset=utf-8');
      ctx.toast('Eigene Wörter als CSV gespeichert.', { type: 'success' });
    } else if (action === 'download-csv-template') {
      downloadTextFile('wordwise-import-vorlage.csv', `\uFEFF${CSV_TEMPLATE}\r\n`, 'text/csv;charset=utf-8');
      ctx.toast('CSV-Vorlage heruntergeladen.', { type: 'info' });
    } else if (action === 'download-demo-md') {
      downloadTextFile('wordwise-import-beispiel.md', DEMO_MARKDOWN, 'text/markdown;charset=utf-8');
      ctx.toast('Markdown-Beispiel heruntergeladen.', { type: 'info' });
    } else if (action === 'reset-progress') {
      resetProgress();
    } else if (action === 'reset-all') {
      resetEverything();
    }
  });

  previewEl.addEventListener('change', (event) => {
    if (event.target instanceof HTMLInputElement && event.target.name === 'import-mode') {
      importMode = event.target.value === 'update' ? 'update' : 'skip';
      updateImportButton();
    }
  });

  // Datei-Dropzone
  dropzone.addEventListener('click', (event) => {
    if (event.target === fileInput) return;
    fileInput.click();
  });
  dropzone.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      fileInput.click();
    }
  });
  ['dragenter', 'dragover'].forEach((type) => {
    dropzone.addEventListener(type, (event) => {
      event.preventDefault();
      dropzone.classList.add('is-dragging');
    });
  });
  ['dragleave', 'drop'].forEach((type) => {
    dropzone.addEventListener(type, (event) => {
      event.preventDefault();
      dropzone.classList.remove('is-dragging');
    });
  });
  dropzone.addEventListener('drop', (event) => {
    const file = event.dataTransfer?.files?.[0];
    if (file) readImportFile(file);
  });
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (file) {
      readImportFile(file);
      fileInput.value = '';
    }
  });
  restoreInput.addEventListener('change', () => {
    const file = restoreInput.files?.[0];
    if (file) {
      handleRestoreFile(file);
      restoreInput.value = '';
    }
  });
  textarea.addEventListener('input', () => {
    clearImportError();
    if (parsed) clearPreview();
  });

  return () => {
    disposed = true;
  };
}
