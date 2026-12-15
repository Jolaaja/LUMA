const CACHE_NAME = 'luma-shell-v3'
const SHELL_URLS = ['/', '/manifest.webmanifest', '/luma-icon.svg', '/luma-symbol.svg']

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(SHELL_URLS))
      .then(async () => {
        const cache = await caches.open(CACHE_NAME)
        const shell = await cache.match('/')
        if (!shell) return
        const html = await shell.text()
        const assets = [...html.matchAll(/(?:src|href)=["'](\/app\/assets\/[^"']+)["']/g)].map(match => match[1])
        if (assets.length) await cache.addAll([...new Set(assets)])
      })
      .catch(() => undefined)
  )
  self.skipWaiting()
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('luma-shell-') && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)

  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) {
    return
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(response => {
        if (url.pathname === '/' && response.ok) {
          const copy = response.clone()
          void caches.open(CACHE_NAME).then(cache => cache.put('/', copy))
        }
        return response
      }).catch(async () => (await caches.match('/')) || Response.error())
    )
    return
  }

  if (url.pathname.startsWith('/app/assets/') || url.pathname === '/luma-icon.svg' || url.pathname === '/luma-symbol.svg' || url.pathname === '/manifest.webmanifest') {
    event.respondWith(
      caches.match(request).then(cached => {
        const fresh = fetch(request).then(response => {
          if (response.ok) {
            const copy = response.clone()
            void caches.open(CACHE_NAME).then(cache => cache.put(request, copy))
          }
          return response
        })
        return cached || fresh.catch(() => Response.error())
      })
    )
  }
})

self.addEventListener('push', event => {
  let payload = {}
  try {
    payload = event.data ? event.data.json() : {}
  } catch {
    payload = { body: event.data ? event.data.text() : '' }
  }

  const title = payload.title || 'LUMA reminder'
  const options = {
    body: payload.body || 'You have something planned.',
    icon: '/luma-icon.svg',
    badge: '/luma-icon.svg',
    tag: payload.tag || 'luma-reminder',
    data: { url: payload.url || '/' },
    silent: false,
    vibrate: [120, 70, 120],
    renotify: false,
  }

  event.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener('notificationclick', event => {
  event.notification.close()
  const destination = new URL(event.notification.data?.url || '/', self.location.origin).href
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clients => {
      const existing = clients.find(client => client.url.startsWith(self.location.origin))
      if (existing) {
        return existing.navigate(destination).then(client => client?.focus())
      }
      return self.clients.openWindow(destination)
    })
  )
})
