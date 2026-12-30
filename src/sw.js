const V = 'magpie-__V__', PHOTOS = 'magpie-photos', FILES = __FILES__
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(['./', ...FILES])).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V && x !== PHOTOS).map(x => caches.delete(x)))).then(() => self.clients.claim())))
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return
  if (e.request.mode === 'navigate') return e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put('./', c)) } return r }).catch(() => caches.match('./')))
  const photo = u.pathname.includes('/photos/') || (e.request.destination === 'image' && u.hostname.endsWith('wikimedia.org'))
  if (u.origin === location.origin && !photo) return e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)))
  if (photo) e.respondWith(caches.open(PHOTOS).then(async c => { const hit = await c.match(e.request); if (hit) return hit; const r = await fetch(e.request); c.put(e.request, r.clone()); const k = await c.keys(); if (k.length > 150) c.delete(k[0]); return r }))
})
