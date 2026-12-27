#!/usr/bin/env node
/**
 * Prüft Datenkonsistenz, PWA-Dateien und den Service-Worker-Precache.
 * Läuft ohne Abhängigkeiten: node scripts/check-data.mjs
 */

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const failures = [];
const notes = [];

function fail(message) {
  failures.push(message);
}

function readJson(relative) {
  try {
    return JSON.parse(readFileSync(join(ROOT, relative), 'utf8'));
  } catch (error) {
    fail(`${relative}: kein gültiges JSON (${error.message})`);
    return null;
  }
}

const vocab = readJson('data/vocab.json');
const manifest = readJson('manifest.webmanifest');
const words = vocab?.words || [];
const topics = vocab?.topics || [];

if (vocab) {
  if (words.length < 300) fail(`Nur ${words.length} Wörter – erwartet mindestens 300.`);
  if (words.length !== vocab.meta.wordCount) fail('meta.wordCount passt nicht zur Wörterzahl.');
  if (words.length !== vocab.meta.exampleCoverage) fail('Nicht für jedes Wort ist ein Beispielsatz erfasst.');
  if (new Set(words.map((word) => word.id)).size !== words.length) fail('Doppelte Wort-IDs gefunden.');
  const topicNames = new Set(topics.map((topic) => topic.name));
  for (const word of words) {
    if (!word.id || !word.en || !word.de || !word.topic) fail(`Unvollständiger Eintrag: ${JSON.stringify(word).slice(0, 120)}`);
    if (!word.exampleEn || !word.exampleDe) fail(`Beispielsatz fehlt bei ${word.id}.`);
    if (!topicNames.has(word.topic)) fail(`Unbekanntes Thema bei ${word.id}: ${word.topic}`);
    if (word.exampleEn && word.exampleEn === word.exampleDe) fail(`Beispielsatz identisch bei ${word.id}.`);
    if (Array.isArray(word.acceptEn) && word.acceptEn.some((value) => typeof value !== 'string' || !value.trim())) {
      fail(`Ungültige acceptEn-Liste bei ${word.id}.`);
    }
  }
  const exampleEn = new Map();
  for (const word of words) {
    if (exampleEn.has(word.exampleEn)) fail(`Doppelter englischer Beispielsatz bei ${word.id} und ${exampleEn.get(word.exampleEn)}.`);
    exampleEn.set(word.exampleEn, word.id);
  }
  const exampleDe = new Map();
  for (const word of words) {
    if (exampleDe.has(word.exampleDe)) fail(`Doppelter deutscher Beispielsatz bei ${word.id} und ${exampleDe.get(word.exampleDe)}.`);
    exampleDe.set(word.exampleDe, word.id);
  }
  const builtKeys = new Set(words.map((word) => `${word.en.toLowerCase()}|${word.de.toLowerCase()}`));
  if (builtKeys.size !== words.length) fail('Doppelte Paare aus en + de gefunden.');
  const withExamples = words.filter((word) => word.exampleEn && word.exampleDe).length;
  if (withExamples !== words.length) fail(`Nur ${withExamples} von ${words.length} Wörtern haben Beispiele.`);
}

// JS-Spiegel von vocab.json muss inhaltlich identisch sein.
try {
  const module = await import('../data/vocab.js');
  if (JSON.stringify(module.VOCAB) !== JSON.stringify(vocab)) {
    fail('data/vocab.js und data/vocab.json sind nicht identisch – bitte scripts/build_vocab.py ausführen.');
  }
} catch (error) {
  fail(`data/vocab.js konnte nicht importiert werden: ${error.message}`);
}

if (manifest) {
  const required = ['name', 'short_name', 'start_url', 'display', 'icons'];
  for (const key of required) if (!manifest[key]) fail(`manifest.webmanifest: Feld ${key} fehlt.`);
  if (manifest.display !== 'standalone') fail('Manifest: display sollte standalone sein.');
  const iconSizes = new Set();
  for (const icon of manifest.icons || []) {
    const path = join(ROOT, icon.src.replace(/^\.\//, ''));
    if (!existsSync(path)) fail(`Manifest-Icon fehlt: ${icon.src}`);
    else iconSizes.add(icon.sizes);
  }
  if (!iconSizes.has('192x192') || !iconSizes.has('512x512')) fail('Manifest: 192er- und 512er-Icon werden benötigt.');
  for (const shot of manifest.screenshots || []) {
    const path = join(ROOT, shot.src.replace(/^\.\//, ''));
    if (!existsSync(path)) fail(`Manifest-Screenshot fehlt: ${shot.src}`);
  }
}

// Service Worker: alle Precaches müssen existieren.
try {
  const sw = readFileSync(join(ROOT, 'sw.js'), 'utf8');
  const match = sw.match(/const APP_SHELL = \[([\s\S]*?)\];/);
  if (!match) fail('sw.js: APP_SHELL-Liste nicht gefunden.');
  else {
    const list = [...match[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
    if (list.length < 10) fail('sw.js: APP_SHELL wirkt unvollständig.');
    for (const item of list) {
      if (item === './') continue;
      const relative = item.replace(/^\.\//, '');
      if (!existsSync(join(ROOT, relative))) fail(`sw.js: Precached Datei fehlt: ${item}`);
    }
    notes.push(`Service Worker: ${list.length} Einträge im App-Shell-Cache.`);
  }
} catch (error) {
  fail(`sw.js nicht lesbar: ${error.message}`);
}

// Jede JS-Datei im js-Ordner sollte im SW-Precache stehen (Offline-Grundsatz).
try {
  const sw = readFileSync(join(ROOT, 'sw.js'), 'utf8');
  const jsFiles = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.js')) jsFiles.push(full);
    }
  };
  walk(join(ROOT, 'js'));
  for (const file of jsFiles) {
    const relative = './' + file.replace(ROOT, '').replaceAll('\\', '/').replace(/^\//, '');
    if (!sw.includes(`'${relative}'`)) fail(`JS-Datei nicht im Service-Worker-Precache: ${relative}`);
  }
  const cssFiles = readdirSync(join(ROOT, 'css')).filter((name) => name.endsWith('.css'));
  for (const file of cssFiles) {
    const relative = `./css/${file}`;
    if (!sw.includes(`'${relative}'`)) fail(`CSS-Datei nicht im Service-Worker-Precache: ${relative}`);
  }
  for (const font of readdirSync(join(ROOT, 'assets/fonts')).filter((name) => name.endsWith('.woff2'))) {
    const relative = `./assets/fonts/${font}`;
    if (!sw.includes(`'${relative}'`)) fail(`Font nicht im Service-Worker-Precache: ${relative}`);
  }
} catch (error) {
  fail(`Precache-Prüfung fehlgeschlagen: ${error.message}`);
}

// Pflichtdateien für GitHub Pages / PWA
for (const relative of [
  'index.html',
  'manifest.webmanifest',
  'sw.js',
  '.nojekyll',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/apple-touch-icon.png',
  'assets/icons/favicon.svg',
  '.github/workflows/pages.yml',
  'LICENSE',
  'README.md',
]) {
  if (!existsSync(join(ROOT, relative))) fail(`Pflichtdatei fehlt: ${relative}`);
}

if (failures.length > 0) {
  console.error(`Datenprüfung fehlgeschlagen (${failures.length}):`);
  for (const failure of failures) console.error('  ✖ ' + failure);
  process.exitCode = 1;
} else {
  console.log('Datenprüfung bestanden.');
  if (vocab) {
    console.log(`  ${vocab.meta.wordCount} Wörter · ${vocab.meta.topicCount} Themen · ${vocab.meta.exampleCoverage} Beispielsätze`);
    console.log(`  ${vocab.meta.mnemonicCount} Merkhilfen · ${vocab.meta.falseFriendCount} falsche Freunde · ${vocab.meta.confusableWordCount} Verwechslungswörter`);
  }
  for (const note of notes) console.log('  ' + note);
}
