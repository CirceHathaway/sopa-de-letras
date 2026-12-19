const CACHE_NAME = 'sopa-letras-v22';

// Archivos estáticos que viven en public/ (raíz en Netlify)
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/palabras.json',
  '/icon-192.png',
  '/icon-512.png'
];

async function precacheApp() {
  const cache = await caches.open(CACHE_NAME);

  // Fuerza descarga fresca al cambiar CACHE_NAME (evita agarrar copias viejas del caché HTTP)
  await Promise.all(
    ASSETS_TO_CACHE.map((url) =>
      cache.add(new Request(url, { cache: 'reload' }))
    )
  );

  // Detecta y precachea también los bundles JS/CSS con hash de Vite listados en index.html
  // Así el juego funciona offline desde la primera visita, sin necesitar recargar
  const cachedIndex = await cache.match('/index.html');
  if (!cachedIndex) return;

  const html = await cachedIndex.text();
  const assetUrls = new Set();
  const regex = /(?:src|href)=["'](\.?\/assets\/[^"']+)["']/g;
  let match;
  while ((match = regex.exec(html)) !== null) {
    assetUrls.add(match[1].startsWith('./') ? match[1].slice(1) : match[1]);
  }

  await Promise.allSettled(
    Array.from(assetUrls).map((assetUrl) => cache.add(assetUrl))
  );
}

// 1. INSTALACIÓN: precachear archivos base + bundles actuales de Vite
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(precacheApp());
});

// 2. ACTIVACIÓN: borrar cachés viejos y tomar control inmediato
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keyList) =>
        Promise.all(
          keyList
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// 3. FETCH: estrategia según el tipo de recurso
self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Ignorar peticiones que no sean GET (ej. escrituras a Firebase)
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Ignorar extensiones y dominios externos (Firebase, gstatic, Google Fonts, etc.)
  // Así firebaseService.js detecta si no hay red y usa localStorage sin trabarse
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (url.origin !== self.location.origin) return;

  // A) Navegación HTML: Network-First (evita quedar atrapado en un index.html viejo tras un build)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy));
          }
          return response;
        })
        .catch(() =>
          caches
            .match('/index.html')
            .then((r) => r || caches.match(request) || caches.match('/'))
        )
    );
    return;
  }

  // B) Bundles con hash de Vite (/assets/): Cache-First (son inmutables)
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((response) => {
            if (
              response &&
              response.status === 200 &&
              (response.type === 'basic' || response.type === 'cors')
            ) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => Response.error());
      })
    );
    return;
  }

  // C) Resto de archivos locales (palabras.json, manifest.json, íconos): Stale-While-Revalidate
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached || Response.error());

      return cached || networkFetch;
    })
  );
});
