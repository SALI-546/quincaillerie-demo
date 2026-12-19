// La copie gardée d'abord, le réseau ensuite : tout s'ouvre sans internet, et toujours avec des fichiers de la même version.
// VERSION est calculée à partir des fichiers : « npm run version » avant chaque mise en ligne (un test le vérifie).
const VERSION = 'a8fab1d6fda0'
const GARDE = `demo-quincaillerie-v6-${VERSION}`
const FICHIERS = [
  './', 'accueil.css', 'accueil.js', 'site/', 'site/site.css', 'site/site.js', 'logiciel/', 'logiciel/logiciel.css', 'presentation/', 'presentation/presentation.css', 'presentation/presentation.js',
  'logiciel/logiciel.js', 'logiciel/ajouter.js', 'logiciel/ecrans.js', 'logiciel/etat.js', 'logiciel/exemple.js', 'logiciel/feuilles.js', 'logiciel/gestes.js', 'logiciel/importer.js',
  'commun/base.css', 'commun/calculs.js', 'commun/catalogue.js', 'commun/choisir.js', 'commun/clients.js', 'commun/identite.js', 'commun/liste.js', 'commun/memoire.js', 'commun/outils.js', 'commun/produits.js', 'commun/reglages.js',
  'credits.html', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png', 'photos/liste.json',
  'outils/jspdf.umd.min.js', 'outils/jspdf.plugin.autotable.min.js',
  'polices/Barlow-500.woff2', 'polices/Barlow-600.woff2', 'polices/Barlow-700.woff2', 'polices/BarlowCondensed-600.woff2', 'polices/BarlowCondensed-700.woff2',
]
const neuf = (fichier) => new Request(fichier, { cache: 'reload' })

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const garde = await caches.open(GARDE)
  await garde.addAll(FICHIERS.map(neuf))
  // une photo qui manque n'empêche pas de travailler
  const photos = await (await garde.match('photos/liste.json')).json()
  await Promise.allSettled(photos.map((id) => garde.add(neuf(`photos/petites/${id}.webp`))))
  await self.skipWaiting()
})()))
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const nom of await caches.keys()) if (nom.startsWith('demo-quincaillerie-') && nom !== GARDE) await caches.delete(nom)
  await self.clients.claim()
})()))
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return
  e.respondWith((async () => {
    const garde = await caches.open(GARDE)
    const copie = await garde.match(e.request, { ignoreSearch: true })
    if (copie) return copie
    const reponse = await fetch(e.request)
    if (reponse.ok && reponse.type === 'basic') e.waitUntil(garde.put(e.request, reponse.clone()))
    return reponse
  })())
})
