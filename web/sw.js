// Offline shell for the installable phone build. Character packs stay device-local.
const VERSION = 'mfw-shell-0.2.1'
const SHELL = [
  'index.html', 'style.css', 'privacy.html', 'ui.js', 'world.js', 'app.js', 'actor.js', 'motion.js',
  'skin.js', 'puppet.js', 'limbs.js', 'atmosphere.js', 'games.js', 'sound.js', 'chat.js',
  'manifest.webmanifest', 'art/icons.webp', 'art/pond.webp', 'art/lakephone.webp',
  'art/room.webp', 'art/roomphone.webp', 'art/icon-192.png', 'art/icon-512.png',
  'art/icon-maskable-512.png', 'art/apple-touch-icon.png'
]

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(VERSION)
      .then(cache => cache.addAll(SHELL.map(file => new URL('./' + file, self.registration.scope))))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('mfw-shell-') && key !== VERSION).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  // Private character packs are never copied into the cache.
  if (url.pathname.includes('/private/')) return
  if (request.headers.has('range')) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone()
            caches.open(VERSION).then(cache => cache.put(new URL('./index.html', self.registration.scope), copy))
          }
          return response
        })
        .catch(() => caches.match(new URL('./index.html', self.registration.scope)))
    )
    return
  }

  event.respondWith(
    caches.match(request).then(cached => {
      const network = fetch(request)
        .then(response => {
          if (response.ok && response.type === 'basic') {
            const copy = response.clone()
            caches.open(VERSION).then(cache => cache.put(request, copy))
          }
          return response
        })
        .catch(() => cached)
      return cached || network
    })
  )
})
