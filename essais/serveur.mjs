// Petit serveur local : http://localhost:4310 pour travailler (rien n'est gardé), http://127.0.0.1:4310 pour essayer sans internet.
import http from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'

const racine = path.resolve(import.meta.dirname, '..')
const port = Number(process.argv[2]) || 4310
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.csv': 'text/csv; charset=utf-8', '.webmanifest': 'application/manifest+json' }
http.createServer(async (demande, reponse) => {
  try {
    const { pathname } = new URL(demande.url, 'http://local')
    let fichier = path.join(racine, decodeURIComponent(pathname))
    if (fichier !== racine && !fichier.startsWith(racine + path.sep)) throw new Error('hors du dossier')
    if ((await stat(fichier)).isDirectory()) {
      if (!pathname.endsWith('/')) return reponse.writeHead(301, { location: `${pathname}/` }).end()
      fichier = path.join(fichier, 'index.html')
    }
    const contenu = await readFile(fichier)
    reponse.writeHead(200, { 'content-type': types[path.extname(fichier)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(contenu)
  } catch {
    reponse.writeHead(404).end('introuvable')
  }
}).listen(port, () => console.log(`http://localhost:${port}`))
