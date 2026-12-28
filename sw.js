const version = "e5c05867bf034e69";
const files = ["assets/index-BCKhCReH.css","assets/index-nqH6R6nv.js","assets/pdfReader-Db-MDlS6.js","coast.png","icon-180.png","icon-192.png","icon-512.png","index.html","manifest.webmanifest","pdf-notices.txt","sail.svg"];
const checksums = ["7d3a76079dcd46a11faa7edfa4e75b02b6ac8cf8c17ff93c1ac7cc1be10325fe","3e18b2a0fbafa208aead93aa799bd4e2912b22e966c7067a5e6f94b7ce2c84d4","4113bb8cf07676a6766f1a278f79fff40aec7070a35ba60272ca98c6c8914348","0abf3f10ddc94ab9d32f4072a1c1df64bccb7c1ccfc2167e6ea4c62201b6a73a","16b52aa0f527bca51c2c26cadec410e85dea02c1535a57adbc29ae9f0845caea","7f88d82a8c2963260bb49c5796141cb92a175f4fa4f148fc4ea7f3cfeefa2136","5da251037dcb733e9fee3799b3d08a2b64ae532d201f98d286272ae8956e8759","bba7a03a0aad06e912621444a7acbbc911546aa53e68b0663a6e77db8ae4e1f8","1228039b6efea8b61cf217d98dc98a38afeb2814ea5782d4af5ec572cd183d3f","4888a6691613033ecc63685119ba4be422cf73f1f231a2b9fed317d314e96e0d","684f0308dce470767ab816ae7883195a76a05e883bdef3182244e3d9a236636b"];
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

// Only restore an exact copy of a resource in this release; never cache API responses.
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'qingyu-audit' || !event.ports[0]) return
  const port = event.ports[0]
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(current)
        let missing = 0,
          repaired = 0
        for (const [i, url] of resources.entries()) {
          if (await cache.match(url)) continue
          if (event.data.repair === true) {
            try {
              const response = await fetch(url, {
                cache: 'reload',
                credentials: 'omit',
                redirect: 'error',
              })
              if (response.ok) {
                const hash = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer())
                const hex = Array.from(new Uint8Array(hash), (n) =>
                  n.toString(16).padStart(2, '0'),
                ).join('')
                if (hex === checksums[i]) {
                  await cache.put(url, response)
                  repaired++
                  continue
                }
              }
            } catch {
              /* Stay on this release if offline or the next one is already published. */
            }
          }
          missing++
        }
        port.postMessage({ total: resources.length, missing, repaired })
      } catch {
        port.postMessage({ error: true })
      }
    })(),
  )
})
