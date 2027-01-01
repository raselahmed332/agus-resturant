/*
 * AGUS Restaurant offline shell.
 * Scope is the deployment base (e.g. /agus-resturant/ on GitHub Pages);
 * all URLs below are relative to the worker so the same file works at
 * domain root and under the sub-path.
 *
 * Strategy:
 *  - Navigations: network-first, falling back to the cached app shell so
 *    the app (and the localStorage cart/orders) opens offline.
 *  - Same-origin static GETs (JS/CSS/fonts/images): cache-first with
 *    runtime fill — hashed assets are immutable, fonts have stable names
 *    but are versioned by the CACHE_NAME bump below.
 * Bump CACHE_NAME whenever the shell or stable-named assets change.
 */
const CACHE_NAME = 'agus-shell-v1'
const SHELL_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './brand/agus-logo.svg',
  './brand/agus-logo-dark.svg',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME)
      await cache.addAll(SHELL_URLS)
      // Precache the hashed JS/CSS + preloaded fonts referenced by the
      // shell, otherwise the first offline open would have HTML but no app.
      // Lazy route chunks are runtime-cached when first visited.
      try {
        const shell = await (await fetch('./index.html')).text()
        const assetUrls = [...shell.matchAll(/(?:src|href)="([^"]+)"/g)]
          .map((match) => match[1])
          .filter((url) => url.includes('/assets/') || url.startsWith('assets/'))
        await Promise.allSettled(assetUrls.map((url) => cache.add(url)))
      } catch {
        /* shell alone still allows a graceful offline message path */
      }
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  // Never intercept the worker/manifest themselves: updates must be fresh.
  if (url.pathname.endsWith('/sw.js')) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Keep the cached shell current with each successful navigation.
          if (response.ok) {
            const copy = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy))
          }
          return response
        })
        .catch(() =>
          caches
            .match('./index.html', { ignoreSearch: true })
            .then((cached) => cached || caches.match('./')),
        ),
    )
    return
  }

  event.respondWith(
    caches.match(request, { ignoreSearch: false }).then((cached) => {
      if (cached) return cached
      return fetch(request).then((response) => {
        if (response.ok && response.type === 'basic') {
          const copy = response.clone()
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
        }
        return response
      })
    }),
  )
})
