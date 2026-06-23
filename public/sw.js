// INTEGRAZOO service worker
// Scope: minimal read-only caching for poor-connectivity barn use.
// - App shell + static assets / navigations: stale-while-revalidate
// - GET /api/**: network-first with cache fallback (so loaded herd data stays viewable offline)
// - NON-GET requests (POST/PUT/PATCH/DELETE) are NEVER cached or intercepted.
// Offline WRITE support (queueing mutations) is intentionally NOT implemented here.

const VERSION = 'v1'
const SHELL_CACHE = `integrazoo-shell-${VERSION}`
const RUNTIME_CACHE = `integrazoo-runtime-${VERSION}`
const API_CACHE = `integrazoo-api-${VERSION}`

// Minimal app shell precached on install.
const SHELL_ASSETS = ['/dashboard', '/icon.svg', '/manifest.webmanifest']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        // addAll fails the whole install if any asset 404s; add individually & tolerate misses.
        Promise.allSettled(SHELL_ASSETS.map((url) => cache.add(url)))
      )
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                ![SHELL_CACHE, RUNTIME_CACHE, API_CACHE].includes(key) &&
                key.startsWith('integrazoo-')
            )
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event

  // Only ever handle GET. Mutations and everything else go straight to the network,
  // untouched by the service worker.
  if (request.method !== 'GET') return

  const url = new URL(request.url)

  // Ignore cross-origin requests entirely.
  if (url.origin !== self.location.origin) return

  // Never cache auth endpoints — always let them hit the network.
  if (url.pathname.startsWith('/api/auth')) return

  // GET /api/** -> network-first, fall back to cached copy when offline.
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(networkFirst(request))
    return
  }

  // Navigations + static assets -> stale-while-revalidate.
  event.respondWith(staleWhileRevalidate(request))
})

async function networkFirst(request) {
  const cache = await caches.open(API_CACHE)
  try {
    const response = await fetch(request)
    if (response && response.ok) {
      cache.put(request, response.clone())
    }
    return response
  } catch (err) {
    const cached = await cache.match(request)
    if (cached) return cached
    throw err
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(RUNTIME_CACHE)
  const cached = await cache.match(request)

  const network = fetch(request)
    .then((response) => {
      if (response && response.ok) {
        cache.put(request, response.clone())
      }
      return response
    })
    .catch(() => undefined)

  if (cached) {
    // Background refresh already has its own .catch; serve cached immediately.
    return cached
  }

  const response = await network
  if (response) return response

  // Offline with nothing cached: for navigations, fall back to the app shell.
  if (request.mode === 'navigate') {
    const shell = await caches.open(SHELL_CACHE)
    const fallback = await shell.match('/dashboard')
    if (fallback) return fallback
  }
  return Response.error()
}
