// Le réseau d'abord, la copie gardée ensuite : la démo s'ouvre même sans connexion dans la boutique.
const GARDE = 'demo-quincaillerie-v2'
const FICHIERS = ['./', 'index.html', 'style.css?v=2', 'donnees.js?v=2', 'app.js?v=2', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png',
  'polices/Barlow-500.woff2', 'polices/Barlow-600.woff2', 'polices/Barlow-700.woff2', 'polices/BarlowCondensed-600.woff2', 'polices/BarlowCondensed-700.woff2']
self.addEventListener('install', (e) => e.waitUntil(caches.open(GARDE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting())))
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((noms) => Promise.all(noms.filter((nom) => nom !== GARDE).map((nom) => caches.delete(nom)))).then(() => self.clients.claim())))
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return
  e.respondWith(
    fetch(e.request)
      .then((reponse) => {
        const copie = reponse.clone()
        if (reponse.ok) caches.open(GARDE).then((c) => c.put(e.request, copie))
        return reponse
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true })),
  )
})
