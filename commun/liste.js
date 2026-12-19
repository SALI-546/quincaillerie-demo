// Lire la liste du carreleur, du plombier ou du ferrailleur comme il l'écrit : « 20 fer de 10 », « pointe 8 : 5 kg », « 30 m² carreaux ».
import { UNITES } from './catalogue.js'
import { REGLAGES } from './reglages.js'
import { articlesVendus, chercher, motDemande, motsDe, unitesDe, venduPar } from './produits.js'
import { ensemble, sansAccent } from './outils.js'

const AUTRES_NOMS = { kg: 'kilo', kgs: 'kilo', m: 'mètre', ml: 'mètre', m2: 'mètre carré', l: 'litre', pcs: 'pièce', pce: 'pièce', tonne: 'tonne', tonnes: 'tonne' }
const NOMS = new Map([...Object.entries(UNITES).flatMap(([nom, [un, des]]) => [[sansAccent(un), nom], [sansAccent(des), nom]]), ...Object.entries(AUTRES_NOMS)])
// « mètres carrés » se lit avant « mètres »
const UNITE = [...NOMS.keys()].sort((a, b) => b.length - a.length).join('|')
const NOMBRE = '\\d+(?:[.,]\\d+)?'
const AU_DEBUT = new RegExp(`^(${NOMBRE})\\s*(?:x\\s+)?(?:(${UNITE})\\b\\.?)?\\s*(?:de |d'|des |du )?(.*)$`)
const A_LA_FIN = new RegExp(`^(.*?[a-z].*?)\\s*(?:[:=]|\\bx|\\s-)\\s*(${NOMBRE})\\s*(?:(${UNITE})\\b)?\\.?$`)
// sans signe, « tôle 3 m » est une taille ; « pointe 8 5 kg » est bien une quantité
const FIN_AVEC_UNITE = new RegExp(`^(.*?[a-z].*?)\\s+(${NOMBRE})\\s*(${UNITE.split('|').filter((u) => u !== 'm' && !/^metres?$/.test(u)).join('|')})\\.?$`)
const enNombre = (t) => ensemble(Number(t.replace(',', '.')))

function decouper(ligne) {
  const texte = sansAccent(ligne).replace(/²/g, '2').replace(/\b1\/2\b/g, '0.5').replace(/\s+/g, ' ').replace(/^\s*(?:[-•*·]|\d+\s*[).])\s+/, '').trim()
  const debut = AU_DEBUT.exec(texte)
  if (debut) return { q: enNombre(debut[1]), unite: debut[2], reste: debut[3].trim(), texte }
  const fin = A_LA_FIN.exec(texte) ?? FIN_AVEC_UNITE.exec(texte)
  return fin ? { q: enNombre(fin[2]), unite: fin[3], reste: fin[1].trim(), texte } : { q: null, unite: undefined, reste: texte, texte }
}
// un mot inconnu (« fer 10 turc ») n'empêche pas de trouver : il devient une précision
function trouver(vendus, texte) {
  const mots = texte.split(' ').filter(Boolean)
  for (let k = mots.length; k > 0; k -= 1) {
    const essai = mots.slice(0, k).join(' ')
    if (!motsDe(essai).length) continue
    const [premier] = chercher(vendus, essai)
    if (premier) return { ...premier, enPlus: mots.slice(k), lus: mots.slice(0, k) }
  }
  return null
}
function lireLigne(ligne, vendus) {
  const { q, unite, reste } = decouper(ligne)
  const refuse = motDemande(reste, REGLAGES.nonVendu)
  if (refuse) return { texte: ligne, ligne: null, refuse: true, dit: `Nous ne vendons pas de ${refuse}` }
  // « 20 barres de 10 » : chez nous, c'est du fer ; « 2 rouleaux » : c'est le produit lui-même
  const demande = motsDe(reste).length ? reste : unite && /^barres?$/.test(unite) ? `fer ${reste}` : `${unite ?? ''} ${reste}`.trim()
  const trouve = trouver(vendus, demande)
  if (!trouve) return { texte: ligne, ligne: null, dit: 'Nous n’avons pas reconnu ce produit' }
  const { p, choisies, enPlus, lus } = trouve
  const accord = (a) => choisies.filter((v) => a.valeurs.includes(v)).length - (a.valeurs.includes('0,12 mm') ? 0.5 : 0)
  const a = articlesVendus(p).reduce((mieux, x) => (accord(x) > accord(mieux) ? x : mieux))
  const unites = unitesDe(a)
  const u = unite && motsDe(reste).length ? unites.findIndex((x) => x.nom === NOMS.get(unite)) : 0
  const tailles = Object.keys(p.dims ?? {}).filter((_, i) => !choisies.includes(a.valeurs[i]))
  const note = p.dims ? '' : [...lus.filter((m) => /^\d/.test(m)), ...enPlus].join(' ').slice(0, 40)
  const dit = q === null ? 'Combien ? Nous avons mis 1' : u < 0 ? `Vendu ${venduPar(p)} : vérifiez le nombre` : tailles.length ? `Vérifiez : ${tailles.join(' et ').toLowerCase()}` : p.dims && enPlus.length ? `Vérifiez : « ${enPlus.join(' ')} »` : ''
  return { texte: ligne, ligne: { a: a.id, u: Math.max(0, u), q: q || 1, ...(note ? { note } : {}) }, dit }
}
export const lireListe = (texte, vendus) => texte.split(/\n|;|,\s+(?=\d+(?:[.,]\d+)?\s+\S*[a-zà-ÿ]{3,})/i).map((l) => l.trim()).filter((l) => /[a-zà-ÿ0-9]/i.test(l)).map((l) => lireLigne(l, vendus))
// le même produit écrit deux fois s'additionne
export function reunir(lues) {
  const lignes = []
  for (const { ligne } of lues.filter((x) => x.ligne)) {
    const deja = lignes.find((x) => x.a === ligne.a && x.u === ligne.u && (x.note ?? '') === (ligne.note ?? ''))
    if (deja) deja.q = ensemble(deja.q + ligne.q); else lignes.push({ ...ligne })
  }
  return lignes
}
