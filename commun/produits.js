// Du catalogue aux articles : « Fer à béton, 10 mm » est un article, avec son stock et son prix à lui.
import { CATALOGUE, RAYONS, UNITES } from './catalogue.js'
import { REGLAGES } from './reglages.js'
import { ensemble, pluriel, sansAccent } from './outils.js'

const enId = (texte) => sansAccent(texte).replace(/²/g, '2').replace(/[^a-z0-9,]+/g, '-').replace(/^-|-$/g, '')
export const idArticle = (p, valeurs) => (valeurs.length ? `${p.id}:${valeurs.map(enId).join('/')}` : p.id)
const pourTaille = (table, valeurs) => {
  if (table === undefined || table === null) return null
  if (typeof table !== 'object' || Array.isArray(table)) return table
  return table[valeurs.find((v) => v in table)] ?? null
}
const croiser = (dims) => Object.values(dims).reduce((suites, valeurs) => suites.flatMap((s) => valeurs.map((v) => [...s, v])), [[]])

// un client qui a déjà sa liste : ses photos, ses marques, et ses produits en plus, rangés dans leur rayon
let modeles = CATALOGUE
export function avecSaListe({ produits: siens = {} }) {
  const place = (p) => RAYONS.findIndex((r) => r.id === p.rayon)
  const enPlus = Object.entries(siens).filter(([id]) => !CATALOGUE.some((p) => p.id === id)).map(([id, p]) => ({ id, grande: null, mots: '', dims: null, preciser: null, ...p }))
  return [...CATALOGUE.map((p) => ({ ...p, ...siens[p.id] })), ...enPlus].sort((x, y) => place(x) - place(y))
}
export function prendreSaListe(client) {
  modeles = avecSaListe(client)
  for (const r of RAYONS) r.photo = client.rayons?.[r.id] ?? r.photo
  construireProduits()
}

export let produits = []
export let articles = new Map()

function poserArticle(p, valeurs) {
  const id = idArticle(p, valeurs)
  const [detail = null, gros = null] = pourTaille(REGLAGES.prix[p.id], valeurs) ?? []
  const a = {
    id, p, valeurs, taille: valeurs.join(', '), vendu: true, detail, gros, exemple: detail !== null || gros !== null,
    contenance: p.grande ? pourTaille(REGLAGES.contenances[p.id], valeurs) : null, seuil: REGLAGES.seuils[p.id] ?? null,
  }
  articles.set(id, a)
  p.articles.push(a)
  return a
}

// les réglages faits dans le logiciel (prix, contenance, produit enlevé, fichier rempli) passent par-dessus le catalogue
export function construireProduits(changements = []) {
  articles = new Map()
  const { rayons, saufProduits } = REGLAGES.cour
  produits = modeles.map((modele) => {
    const p = { ...modele, articles: [], vendu: !REGLAGES.caches.includes(modele.id), cour: rayons.includes(modele.rayon) && !saufProduits.includes(modele.id) }
    for (const valeurs of p.dims ? croiser(p.dims) : [[]]) poserArticle(p, valeurs)
    return p
  })
  for (const { type, d } of changements) {
    if (type === 'produit') Object.assign(produitDe(d.p) ?? {}, d.champs)
    if (type === 'article') changerArticle(articles.get(d.a), d.champs)
    if (type === 'import') d.lignes.forEach(appliquerLigne)
  }
  produits = produits.map((p) => Object.assign(p, { vendu: p.vendu && p.articles.some((a) => a.vendu) }))
}
function changerArticle(a, champs) {
  if (!a) return
  Object.assign(a, champs)
  if ('detail' in champs || 'gros' in champs) a.exemple = false
  if ('contenance' in champs) a.contenanceSure = true
}
function appliquerLigne(l) {
  let p = produitDe(l.p)
  if (!p && l.nouveau) {
    p = { id: l.p, dit: '', photo: RAYONS.find((r) => r.id === l.nouveau.rayon).photo, mots: '', dims: null, preciser: null, articles: [], vendu: true, cour: REGLAGES.cour.rayons.includes(l.nouveau.rayon), ajoute: true, ...l.nouveau }
    produits.push(p)
    if (!l.valeurs?.length) poserArticle(p, [])
  }
  if (!p) return
  if ('vendu' in l.champs && l.champs.vendu) p.vendu = true
  const vises = l.valeurs ? [articles.get(idArticle(p, l.valeurs)) ?? poserArticle(p, l.valeurs)] : p.articles
  // un produit qu'on précisait à la main et qui reçoit des tailles : la ligne sans taille ne se vend plus
  if (l.valeurs?.length && !p.dims) { p.articles.filter((a) => !a.valeurs.length).forEach((a) => { a.vendu = false }); Object.assign(p, { dims: { Taille: [] }, preciser: null }) }
  vises.forEach((a) => changerArticle(a, l.champs))
}

export const produitDe = (id) => produits.find((p) => p.id === id)
export const articleDe = (id) => articles.get(id)
export const rayonDe = (id) => RAYONS.find((r) => r.id === id)
export const nomArticle = (a) => (a.taille ? `${a.p.nom}, ${a.taille}` : a.p.nom)
export const articlesVendus = (p) => p.articles.filter((a) => a.vendu)
export const enVente = (eteints = []) => produits.filter((p) => p.vendu && !eteints.includes(p.rayon))

const uniteDe = (nom) => UNITES[nom] ?? [nom, /[sx]$/.test(nom) ? nom : `${nom}s`]
export function unitesDe(a) {
  const [petit, petits] = uniteDe(a.p.petite)
  const liste = [{ nom: petit, pluriel: petits, facteur: 1 }]
  if (a.p.grande && a.contenance) {
    const [grand, grands] = uniteDe(a.p.grande)
    liste.push({ nom: grand, pluriel: grands, facteur: a.contenance })
  }
  return liste
}
const auOuALa = (nom) => `${uniteDe(nom)[2] === 'f' ? 'à la' : 'au'} ${nom}`
// des marques ne sont pas des tailles : « 7 modèles »
export const motTaille = (p) => ('Modèle' in (p.dims ?? {}) ? 'modèle' : 'taille')
export const combienDeTailles = (p) => `${articlesVendus(p).length} ${motTaille(p)}s`
export const venduPar = (p) => [p.petite, p.grande].filter(Boolean).map(auOuALa).join(' ou ')
export const leLa = (u) => auOuALa(u.nom)
export const combienEnClair = (l) => { const u = unitesDe(articleDe(l.a))[l.u] ?? unitesDe(articleDe(l.a))[0]; return pluriel(l.q, u.nom, u.pluriel) }
export const enBase = (l) => ensemble((unitesDe(articleDe(l.a))[l.u]?.facteur ?? 1) * l.q)
export const nomLigne = (l) => `${nomArticle(articleDe(l.a))}${l.note ? `, ${l.note}` : ''}`

// « 3 cartons et 6 kilos »
export function enMots(a, quantite) {
  const [petite, grande] = unitesDe(a)
  if (quantite < 0) return `${enMots(a, -quantite)} de moins que zéro`
  if (quantite === 0) return 'plus rien'
  if (!grande || quantite < grande.facteur) return pluriel(quantite, petite.nom, petite.pluriel)
  const entiers = Math.floor(ensemble(quantite / grande.facteur))
  const bout = ensemble(quantite - entiers * grande.facteur)
  return pluriel(entiers, grande.nom, grande.pluriel) + (bout ? ` et ${pluriel(bout, petite.nom, petite.pluriel)}` : '')
}

// le prix d'une unité : le revendeur a le prix de gros, même quand il prend au détail
export function prixDe(a, u, genre = 'normal') {
  const gros = genre === 'revendeur' || REGLAGES.grosPour === 'tous'
  if (u === 1) return gros && a.gros !== null ? a.gros : a.detail === null ? null : Math.round(a.detail * a.contenance)
  if (genre === 'revendeur' && a.gros !== null && a.contenance) return Math.ceil(a.gros / a.contenance / 5) * 5
  return a.detail
}

/* ---------- chercher comme on parle : « fer de 10 », « tole 3m verte », « clou 8 » ---------- */
const VIDES = new Set('a au aux d de des du en et je l la le les pour prix qu que un une veux voudrais avez vous mm cm m metre metres combien coute est ce'.split(' '))
const racine = (mot) => (mot.length > 3 ? mot.replace(/[sx]$/, '') : mot)
const enMorceaux = (texte) => sansAccent(texte).replace(/²/g, '').split(/[^a-z0-9,.]+/).map((m) => m.replace(/^[,.]+|[,.]+$/g, '')).filter(Boolean)
const enNombre = (mot) => { const n = /^(\d+(?:[.,]\d+)?)(?:mm|cm|m)?$/.exec(mot); return n ? Number(n[1].replace(',', '.')) : null }
export const motsDe = (texte) => enMorceaux(texte).filter((m) => enNombre(m) === null && !VIDES.has(m)).map(racine)
function unePresque(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i += 1
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i)
}
function noter(p, demandes, nombres, large) {
  const nom = motsDe(p.nom)
  const autres = motsDe(p.mots)
  const reste = [...motsDe(p.dit), ...motsDe(rayonDe(p.rayon)?.nom ?? '')]
  const valeurs = p.dims ? [...new Set(articlesVendus(p).flatMap((a) => a.valeurs))] : []
  const choisies = []
  let score = 0
  for (const w of demandes) {
    const couleur = valeurs.find((v) => motsDe(v).some((m) => m.startsWith(w) || w.startsWith(m)))
    const points = nom[0] === w ? 20 : nom.includes(w) ? 12 : autres.includes(w) ? 9 : nom.some((m) => m.startsWith(w)) ? 8 : couleur ? 7 : autres.some((m) => m.startsWith(w)) ? 5 : reste.some((m) => m.startsWith(w)) ? 2
      : large && w.length > 3 && [...nom, ...autres].some((m) => unePresque(m, w)) ? 4 : 0
    if (!points) return null
    if (couleur && points === 7) choisies.push(couleur)
    score += points
  }
  for (const n of nombres) {
    const valeur = valeurs.find((v) => enMorceaux(v).some((m) => enNombre(m) === n))
    if (valeur) { choisies.push(valeur); score += 15 } else if (!demandes.length) return null
  }
  return { p, choisies, score }
}
export function chercher(liste, texte) {
  const demandes = motsDe(texte)
  const nombres = enMorceaux(texte).map(enNombre).filter((n) => n !== null)
  if (!demandes.length && !nombres.length) return liste.map((p) => ({ p, choisies: [], score: 0 }))
  const essai = (large) => liste.map((p) => noter(p, demandes, nombres, large)).filter(Boolean).sort((x, y) => y.score - x.score)
  const exacts = essai(false)
  return exacts.length ? exacts : essai(true)
}
export const motDemande = (texte, listeDeMots) => motsDe(texte).find((w) => listeDeMots.some((m) => racine(sansAccent(m)) === w))
construireProduits()
