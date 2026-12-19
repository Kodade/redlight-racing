const prefix = 'redlight.shell.'
const name = prefix + version
const urls = files.map(file => new URL(file, self.registration.scope).href)
self.addEventListener('install', event => {
  event.waitUntil(caches.open(name)
    .then(cache => cache.addAll(urls.map((url, i) => new Request(url, {
      cache: 'reload', integrity: integrity[i],
    }))))
    .then(() => self.skipWaiting())
    .catch(async error => {
      await caches.delete(name)
      throw error
    }))
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== name) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('message', event => {
  if (event.data === 'build') event.ports[0].postMessage(version)
})
self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  url.search = ''
  const target = url.href === self.registration.scope ? urls[0] : url.href
  if (!urls.includes(target)) return
  // Revalidate HTML on every online visit, including while a new worker installs.
  event.respondWith(fetch(request, { cache: 'no-cache' }).catch(async () => {
    const cache = await caches.open(name)
    return await cache.match(target) || Response.error()
  }))
})
