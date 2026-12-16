// Le réseau d'abord, la copie gardée ensuite : la démo s'ouvre même sans connexion dans la boutique.
importScripts('commun/produits.js?v=5')
const GARDE = 'demo-quincaillerie-v5'
const FICHIERS = [
  './', 'site/', 'logiciel/', 'presentation/', 'credits.html', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png',
  'commun/base.css?v=5', 'commun/produits.js?v=5', 'commun/identite.js?v=5', 'site/site.css?v=5', 'site/site.js?v=5',
  'logiciel/logiciel.css?v=5', 'logiciel/exemple.js?v=5', 'logiciel/feuilles.js?v=5', 'logiciel/logiciel.js?v=5',
  'presentation/presentation.css?v=5', 'presentation/presentation.js?v=5',
  'outils/jspdf.umd.min.js', 'outils/jspdf.plugin.autotable.min.js',
  'polices/Barlow-500.woff2', 'polices/Barlow-600.woff2', 'polices/Barlow-700.woff2', 'polices/BarlowCondensed-600.woff2', 'polices/BarlowCondensed-700.woff2',
]
const PHOTOS = ['fond', ...PRODUITS.map((p) => p.id)].map((id) => `photos/${id}.jpg`)
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches.open(GARDE)
      .then((c) => c.addAll(FICHIERS).then(() => Promise.allSettled(PHOTOS.map((p) => c.add(p)))))
      .then(() => self.skipWaiting()),
  ),
)
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((noms) => Promise.all(noms.filter((nom) => nom !== GARDE).map((nom) => caches.delete(nom)))).then(() => self.clients.claim())))
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return
  e.respondWith(
    // une page rouverte est toujours la dernière : GitHub la garderait dix minutes dans le navigateur
    (e.request.mode === 'navigate' ? fetch(e.request, { cache: 'no-cache' }) : fetch(e.request))
      .then((reponse) => {
        const copie = reponse.clone()
        if (reponse.ok) caches.open(GARDE).then((c) => c.put(e.request, copie))
        return reponse
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true })),
  )
})
