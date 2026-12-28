/* EmploStart Phase 5: Zero-Dependency Offline Service Worker */
const CACHE_NAME = 'emplostart-offline-v2026-12-29-v0.05';
const PRECACHE_URLS = [
  './',
  './index.html',
  './what-is-emplostart.html',
  './privacy.html',
  './terms.html',
  './more.html',
  './manifest.webmanifest',
  './css/tokens.css',
  './css/fonts.css',
  './css/theme.css',
  './css/app.css',
  './css/v4-shell.css',
  './css/v005-overhaul.css',
  './js/theme-init.js',
  './js/theme.js',
  './js/engines/ats.js',
  './js/engines/interview.js',
  './js/engines/profile.js',
  './js/engines/pivot.js',
  './js/engines/reimagine.js',
  './js/engines/market.js',
  './js/vault-crypto.js',
  './js/auth-sync.js',
  './js/candidate-vault.js',
  './js/docx-extract.js',
  './js/pdf-extract.js',
  './js/csv-extract.js',
  './js/profile-ingestor.js',
  './js/intake-engine.js',
  './js/intake-ui.js',
  './js/prompt-compiler.js',
  './js/engine-bridge.js',
  './js/prompt-library.js',
  './js/challenge-30.js',
  './js/guided-chat.js',
  './js/personas.js',
  './js/story-parser.js',
  './js/pilot-v1.js',
  './js/context-manager.js',
  './js/ai.js',
  './js/ai-grounding.js',
  './js/ai-router.js',
  './js/emplobot-v4.js',
  './js/app-shell.js',
  './js/app.js',
  './js/guided-app.js',
  './js/typed-question.js',
  './data/challenge-30.json',
  './data/coach-knowledge.json',
  './data/emplobot-offline.json',
  './data/prompt-library.json',
  './data/resources.json',
  './data/toolkit.json',
  './docs/EmploStart-User-Manual.pdf'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
