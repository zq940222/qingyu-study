const version = "806c68fe9e5d7173";
const files = ["assets/index-BFN2188B.css","assets/index-BL30ZV7Q.js","coast.png","icon-180.png","icon-192.png","icon-512.png","index.html","manifest.webmanifest","sail.svg"];
// Precache only this release. A new worker waits until active study sessions close.
const scope = self.registration.scope
const prefix = 'qingyu:' + scope + ':'
const current = prefix + version
const resources = files.map((path) => new URL(path, scope).href)
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(current)
      .then((cache) => cache.addAll(resources.map((url) => new Request(url, { cache: 'reload' })))),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(prefix) && key !== current)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  url.search = ''
  const target = url.href === scope ? new URL('index.html', scope).href : url.href
  if (event.request.method !== 'GET' || !resources.includes(target)) return
  event.respondWith(
    caches
      .open(current)
      .then((cache) => cache.match(target))
      .then((hit) => hit || fetch(event.request)),
  )
})
