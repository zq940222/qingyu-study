const version = "62425b8789b00c51";
const files = ["assets/index-CEIwJj50.js","assets/index-pW5ZS55Q.css","coast.png","icon-180.png","icon-192.png","icon-512.png","index.html","manifest.webmanifest","sail.svg"];
// Precache only this release. A new worker waits until active study sessions close.
const scope = self.registration.scope
const prefix = 'qingyu:' + scope + ':'
const current = prefix + version
// Pages redirects /index.html to /. A redirected response cannot serve a navigation.
const resources = files.map((path) => (path === 'index.html' ? scope : new URL(path, scope).href))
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
  const target = url.href === new URL('index.html', scope).href ? scope : url.href
  if (event.request.method !== 'GET' || !resources.includes(target)) return
  event.respondWith(
    caches
      .open(current)
      .then((cache) => cache.match(target))
      .then((hit) => hit || fetch(event.request)),
  )
})
