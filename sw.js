/*
 * Wordwise Service Worker – Offline-App-Shell.
 *
 * Strategie:
 *  - App-Shell, Skripte, Daten, Fonts, Icons und Screenshots werden vorab gecacht
 *    und anschließend cache-first ausgeliefert (schnell, offline, versioniert).
 *  - Navigationen laufen network-first mit Fallback auf die gecachte index.html,
 *    damit ein Update im Online-Betrieb sofort ankommt.
 *  - Neue Worker warten, bis die Seite das Update bestätigt (SKIP_WAITING).
 *
 * Bei Änderungen an gecachten Dateien VERSION erhöhen.
 */

const VERSION = 'wordwise-v1.2.0';
const CACHE_NAME = `static-${VERSION}`;

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './assets/fonts/fonts.css',
  './assets/fonts/dm-sans-normal-latin.woff2',
  './assets/fonts/fraunces-normal-latin.woff2',
  './assets/fonts/fraunces-italic-latin.woff2',
  './assets/icons/favicon.svg',
  './assets/icons/favicon-32.png',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/screenshots/desktop-heute.png',
  './assets/screenshots/mobile-lernen.png',
  './data/vocab.js',
  './js/app.js',
  './js/store.js',
  './js/session.js',
  './js/data.js',
  './js/icons.js',
  './js/ui.js',
  './js/core/dates.js',
  './js/core/srs.js',
  './js/core/matching.js',
  './js/core/variants.js',
  './js/core/cloze.js',
  './js/core/selection.js',
  './js/core/importer.js',
  './js/core/state.js',
  './js/views/welcome.js',
  './js/views/dashboard.js',
  './js/views/learn.js',
  './js/views/library.js',
  './js/views/progress.js',
  './js/views/data.js',
  './js/views/settings.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .catch((error) => {
        // Ein fehlender Eintrag darf die Installation nicht stillschweigend
        // halbfertig machen; der Fehler ist in den DevTools sichtbar.
        console.error('[Wordwise SW] Precaching fehlgeschlagen:', error);
        throw error;
      }),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith('static-wordwise-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response && response.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put('./index.html', response.clone()).catch(() => {});
          }
          return response;
        } catch {
          const cached = (await caches.match('./index.html')) || (await caches.match('./'));
          return (
            cached ||
            new Response(
              '<!doctype html><html lang="de"><meta charset="utf-8"><title>Wordwise – offline</title><p style="font-family:system-ui;padding:2rem">Wordwise ist gerade offline und die App-Shell wurde noch nicht gespeichert. Bitte verbinde dich einmal mit dem Internet und lade die Seite neu.</p></html>',
              { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
            )
          );
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response && response.ok && response.type === 'basic') {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, response.clone()).catch(() => {});
        }
        return response;
      } catch {
        return new Response('Diese Datei ist offline nicht verfügbar.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      }
    })(),
  );
});
