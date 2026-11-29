/* BA Prep — service worker (офлайн-режим).

   Что он делает: при первом открытии сайта с интернетом складывает все файлы
   в кеш браузера и потом отдаёт их из кеша, даже если сети нет.

   ВАЖНО: если вы изменили index.html, sveta/*, шрифты или добавили новый файл —
   поменяйте VERSION ниже (ba-prep-v1 -> ba-prep-v2 -> ...). Иначе у тех, кто уже
   добавил сайт на рабочий стол, останется старая закешированная копия.
*/

const VERSION = 'ba-prep-v1';
const CACHE = VERSION;

/* Список файлов, которые сохраняются на устройство сразу при установке. */
const PRECACHE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'manifest-iphone.webmanifest',
  'ba_interview_hub_middle_business_analyst_it%20(iphone).html',
  'sveta/module.js',
  'sveta/module.css',
  'sveta/material.js',
  'fonts/fonts.css',
  'fonts/inter-mono.css',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'vendor/tailwind-3.4.17.js',
  'vendor/marked-12.0.1.min.js',
  'vendor/confetti-1.9.2.min.js',
  'fonts/golos-q5uCsoe9Lv5t7Meb31EcEx18hK5SAMqbpw.woff2',
  'fonts/golos-q5uCsoe9Lv5t7Meb31EcEx58hK5SAMqbpw.woff2',
  'fonts/golos-q5uCsoe9Lv5t7Meb31EcExN8hK5SAMo.woff2',
  'fonts/golos-q5uCsoe9Lv5t7Meb31EcExd8hK5SAMqbpw.woff2',
  'fonts/inter-UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa0ZL7W0Q5n-wU.woff2',
  'fonts/inter-UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7W0Q5nw.woff2',
  'fonts/inter-UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1pL7W0Q5n-wU.woff2',
  'fonts/inter-UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa25L7W0Q5n-wU.woff2',
  'fonts/inter-UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa2JL7W0Q5n-wU.woff2',
  'fonts/inter-UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa2ZL7W0Q5n-wU.woff2',
  'fonts/inter-UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa2pL7W0Q5n-wU.woff2',
  'fonts/jetbrainsmono-tDbv2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKwBNntkaToggR7BYRbKPx3cwgknk-6nFg.woff2',
  'fonts/jetbrainsmono-tDbv2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKwBNntkaToggR7BYRbKPx7cwgknk-6nFg.woff2',
  'fonts/jetbrainsmono-tDbv2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKwBNntkaToggR7BYRbKPxDcwgknk-4.woff2',
  'fonts/jetbrainsmono-tDbv2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKwBNntkaToggR7BYRbKPxPcwgknk-6nFg.woff2',
  'fonts/jetbrainsmono-tDbv2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKwBNntkaToggR7BYRbKPxTcwgknk-6nFg.woff2',
  'fonts/jetbrainsmono-tDbv2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKwBNntkaToggR7BYRbKPx_cwgknk-6nFg.woff2',
  'fonts/unbounded-Yq6W-LOTXCb04q32xlpwtMZfvRIkSYZH.woff2',
  'fonts/unbounded-Yq6W-LOTXCb04q32xlpwtcZfvRIkSYZH.woff2',
  'fonts/unbounded-Yq6W-LOTXCb04q32xlpwtsZfvRIkSYZH.woff2',
  'fonts/unbounded-Yq6W-LOTXCb04q32xlpwu8ZfvRIkSQ.woff2',
  'fonts/unbounded-Yq6W-LOTXCb04q32xlpwv8ZfvRIkSYZH.woff2',
];

/* Установка: скачиваем всё в кеш и сразу активируем новую версию. */
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // addAll падает целиком, если хотя бы один файл недоступен,
    // поэтому кешируем по одному и не ломаем установку из-за одного промаха.
    await Promise.all(PRECACHE.map(url =>
      cache.add(url).catch(err => console.warn('[sw] не удалось закешировать', url, err))
    ));
    await self.skipWaiting();
  })());
});

/* Активация: удаляем кеши прошлых версий. */
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

const NETWORK_TIMEOUT = 4000; // если сеть «задумалась», через 4 c отдаём копию из кеша

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;                 // запросы к ИИ (POST) — только сеть
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;  // внешние адреса (API ИИ) — только сеть

  if (req.mode === 'navigate') { event.respondWith(handleNavigate(req)); return; }
  event.respondWith(cacheFirst(req));
});

/* Открытие страницы: сначала пробуем сеть (чтобы подтянуть обновления),
   при ошибке или таймауте отдаём сохранённую копию. */
async function handleNavigate(req) {
  const cache = await caches.open(CACHE);
  try {
    const fresh = await withTimeout(fetch(req), NETWORK_TIMEOUT);
    if (fresh && fresh.ok) cache.put(req, fresh.clone());
    return fresh;
  } catch (e) {
    const cached = (await cache.match(req)) || (await cache.match('index.html')) || (await cache.match('./'));
    return cached || offlineFallback();
  }
}

/* Статика (скрипты, стили, шрифты, иконки): кеш в приоритете. */
async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(req);
  if (cached) return cached;
  try {
    const fresh = await fetch(req);
    if (fresh && (fresh.ok || fresh.type === 'opaque')) cache.put(req, fresh.clone());
    return fresh;
  } catch (e) {
    return offlineFallback();
  }
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      value => { clearTimeout(timer); resolve(value); },
      error => { clearTimeout(timer); reject(error); }
    );
  });
}

/* Крайний случай: сайт ещё ни разу не открывался с интернетом. */
function offlineFallback() {
  return new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>BA Prep</title><body style="font:16px/1.5 system-ui;padding:24px;max-width:520px;margin:auto">' +
    '<h1 style="font-size:20px">Нет интернета</h1>' +
    '<p>BA Prep ещё не сохранён на этом устройстве. Откройте сайт один раз с интернетом — ' +
    'после этого все вопросы, план и прогресс будут доступны офлайн.</p></body>',
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}
