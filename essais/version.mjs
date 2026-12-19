// Écrit dans sw.js une empreinte des fichiers gardés : si un fichier change, les téléphones prennent la nouvelle version.
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const racine = path.resolve(import.meta.dirname, '..')
export function empreinte() {
  const sw = readFileSync(path.join(racine, 'sw.js'), 'utf8')
  const fichiers = [...sw.slice(sw.indexOf('const FICHIERS'), sw.indexOf(']')).matchAll(/'([^']+)'/g)].map((m) => m[1])
  const photos = JSON.parse(readFileSync(path.join(racine, 'photos/liste.json'), 'utf8')).map((id) => `photos/petites/${id}.webp`)
  const calcul = createHash('sha256').update(sw.replace(/const VERSION = '[^']*'/, ''))
  for (const f of [...fichiers, ...photos]) calcul.update(f).update(readFileSync(path.join(racine, f.endsWith('/') ? `${f}index.html` : f)))
  return { version: calcul.digest('hex').slice(0, 12), ecrite: /const VERSION = '([^']*)'/.exec(sw)[1], fichiers }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { version } = empreinte()
  const fichier = path.join(racine, 'sw.js')
  writeFileSync(fichier, readFileSync(fichier, 'utf8').replace(/const VERSION = '[^']*'/, `const VERSION = '${version}'`))
  console.log(`version ${version}`)
}
