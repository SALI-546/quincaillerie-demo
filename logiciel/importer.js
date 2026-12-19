// Le fichier rempli par le patron (Excel, enregistré en CSV) devient la liste, les prix et le stock du logiciel.
import { RAYONS, UNITES } from '../commun/catalogue.js'
import { idArticle, produits, rayonDe } from '../commun/produits.js'
import { ecrireNombre, lireCompte, lireMontant, lireQuantite, sansAccent, telecharger } from '../commun/outils.js'
import { REGLAGES } from '../commun/reglages.js'
import { boutique, lieuDe } from '../commun/identite.js'
import { LIEUX, app, caseDe } from './etat.js'

const net = (t) => sansAccent(String(t ?? '')).replace(/\s+/g, ' ').trim()
// Excel en français enregistre souvent dans l'ancien codage de Windows : on essaie les deux
export function lireTexte(octets) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(octets).replace(/^\ufeff/, '') } catch { return new TextDecoder('windows-1252').decode(octets) }
}
export function lireTableau(texte) {
  const premiere = texte.split('\n', 1)[0]
  const coupe = [';', '\t', ','].reduce((a, b) => (premiere.split(b).length > premiere.split(a).length ? b : a))
  const lignes = [['']]
  let cite = false
  for (let i = 0; i < texte.length; i += 1) {
    const c = texte[i]
    const ligne = lignes.at(-1)
    if (cite) { if (c === '"' && texte[i + 1] === '"') { ligne[ligne.length - 1] += '"'; i += 1 } else if (c === '"') cite = false; else ligne[ligne.length - 1] += c }
    else if (c === '"' && ligne.at(-1) === '') cite = true
    else if (c === coupe) ligne.push('')
    else if (c === '\n') lignes.push([''])
    else if (c !== '\r') ligne[ligne.length - 1] += c
  }
  return lignes.map((l) => l.map((x) => x.trim()))
}
// « 1 500,00 » et « 1500 F » valent 1500 ; un prix à zéro est une faute de frappe
const lirePrix = (t) => lireMontant(t.replace(/[.,]\d{1,2}(?=\D*$)/, '')) || null
const COLONNES = { rayon: /^rayon/, produit: /^produit/, taille: /^(taille|variante)/, petite: /detail par/, grande: /gros par/, contenance: /combien/, detail: /prix.*detail/, gros: /prix.*gros/, gas: /stock.*ga[hs]/, kandi: /stock.*kandi/, cour: /stock.*cour/, vendu: /vend ?\?/ }

const nomCourt = (lieu) => lieuDe(lieu)?.nom.replace(/^quartier /i, '') ?? { gas: 'Gah', kandi: 'Kandi' }[lieu]

// rend ce qui sera changé, et tout ce qui n'a pas été compris : rien n'est deviné en silence
export function comprendre(texte) {
  const [tete, ...corps] = lireTableau(texte)
  const ou = Object.fromEntries(Object.entries(COLONNES).map(([cle, motif]) => [cle, tete.findIndex((t) => motif.test(net(t)))]))
  for (const lieu of ['gas', 'kandi']) if (ou[lieu] < 0) ou[lieu] = tete.findIndex((t) => net(t).startsWith(`stock ${net(nomCourt(lieu))} (`))
  if (ou.produit < 0) return { lignes: [], erreurs: ['Ce fichier n’a pas de colonne « Produit ». Prenez le fichier à remplir donné par le logiciel.'], lues: 0, bilan: {} }
  const parTaille = ou.taille >= 0 && /^taille/.test(net(tete[ou.taille]))
  const lignes = []
  const erreurs = []
  const bilan = { prix: 0, contenances: 0, stocks: 0, nouveaux: 0, retires: 0 }
  let lues = 0
  corps.forEach((l, i) => {
    // < > et " n'ont rien à faire dans un nom de produit, et casseraient l'affichage
    const dit = (cle) => (ou[cle] >= 0 ? (l[ou[cle]] ?? '').replace(/[<>"]/g, '').trim() : '')
    const nom = dit('produit')
    if (!nom) return
    lues += 1
    const refus = (message) => erreurs.push(`Ligne ${i + 2}, ${nom} : ${message}`)
    const p = produits.find((x) => net(x.nom) === net(nom))
    const brut = dit('taille')
    let valeurs = null
    if (brut && p?.dims && Object.keys(p.dims).length > 1) {
      const morceaux = brut.split(/\s+\/\s+/)
      if (morceaux.length === Object.keys(p.dims).length) valeurs = morceaux
      else if (parTaille) return refus(`la taille « ${brut} » n’est pas comprise. Il faut par exemple « ${p.articles[0].valeurs.join(' / ')} ».`)
    } else if (brut && (parTaille || p?.dims && p.articles.some((a) => net(a.taille) === net(brut)))) valeurs = [brut]
    if (valeurs && p?.dims) valeurs = valeurs.map((v) => p.articles.flatMap((a) => a.valeurs).find((x) => net(x) === net(v)) ?? v)

    const champs = {}
    const chiffre = (cle, lire, colonne) => { const t = dit(cle); if (!t) return undefined; const n = lire(t); if (n === null || !/\d/.test(t) || /[a-z]{2,}/i.test(t.replace(/f(cfa)?$/i, ''))) { refus(`« ${t} » n’est pas un nombre dans la colonne ${colonne}.`); return undefined } return n }
    const contenance = chiffre('contenance', lireQuantite, '« Combien »')
    const detail = chiffre('detail', lirePrix, '« Prix détail »')
    const gros = chiffre('gros', lirePrix, '« Prix gros »')
    if (contenance !== undefined) { champs.contenance = contenance; bilan.contenances += 1 }
    if (detail !== undefined) champs.detail = detail
    if (gros !== undefined) champs.gros = gros
    if (detail !== undefined || gros !== undefined) bilan.prix += 1
    const vendu = net(dit('vendu'))
    if (/^(non|n)$/.test(vendu)) { champs.vendu = false; bilan.retires += 1 } else if (/^(oui|o)$/.test(vendu)) champs.vendu = true
    else if (vendu) refus(`écrivez « oui » ou « non », pas « ${dit('vendu')} ».`)

    let nouveau
    if (!p) {
      const rayon = RAYONS.find((r) => net(r.nom) === net(dit('rayon')))
      if (!rayon) return refus(`le rayon « ${dit('rayon')} » n’existe pas.`)
      const unite = (t) => Object.keys(UNITES).find((u) => net(u) === net(t)) ?? t.toLowerCase()
      if (!dit('petite')) return refus('écrivez comment il se vend au détail (pièce, kilo, barre…).')
      nouveau = { nom, rayon: rayon.id, petite: unite(dit('petite')), grande: dit('grande') ? unite(dit('grande')) : null }
      bilan.nouveaux += 1
    }
    const stock = {}
    for (const lieu of LIEUX()) { const q = chiffre(lieu, lireCompte, '« Stock »'); if (q !== undefined) stock[lieu] = q }
    const vise = valeurs ?? (p && p.dims ? null : [])
    if (Object.keys(stock).length && !vise) { refus('ce produit a plusieurs tailles. Écrivez le stock taille par taille (une ligne par taille).'); for (const lieu of Object.keys(stock)) delete stock[lieu] }
    const combien = Object.keys(stock).length
    if (combien) bilan.stocks += 1
    if (!Object.keys(champs).length && !combien && !nouveau) return
    const id = p?.id ?? `plus-${net(nom).replace(/[^a-z0-9]+/g, '-')}`
    lignes.push({ p: id, ...(valeurs ? { valeurs } : {}), ...(nouveau ? { nouveau } : {}), champs, ...(combien ? { stock, a: idArticle({ id }, vise) } : {}) })
  })
  return { lignes, erreurs, lues, bilan }
}

const entete = () => ['Rayon', 'Produit', 'Taille', 'Vendu au détail par', 'Vendu en gros par', 'Combien dans 1 unité de gros', 'Prix détail (F)', 'Prix gros (F)', ...['gas', 'kandi'].map((lieu) => `Stock ${nomCourt(lieu)} (au détail)`), 'Stock cour (au détail)', 'On le vend ? (oui/non)']
const cellule = (x) => { const t = typeof x === 'number' ? ecrireNombre(x) : String(x ?? ''); return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t }
// une ligne par taille ; ce qui n'est qu'un exemple reste vide, pour que le patron mette ses vrais chiffres
export function fichierARemplir(avecStock = false) {
  const ordre = produits.filter((p) => !rayonDe(p.rayon).option || !boutique.eteints.includes(p.rayon)).sort((x, y) => RAYONS.findIndex((r) => r.id === x.rayon) - RAYONS.findIndex((r) => r.id === y.rayon))
  const stock = (lieu, a) => { const c = avecStock && LIEUX().includes(lieu) ? caseDe(lieu, a.id) : null; return c?.compte ? c.q : '' }
  const lignes = ordre.flatMap((p) => p.articles.filter((a) => p.articles.length === 1 || a.valeurs.length).map((a) => [
    RAYONS.find((r) => r.id === p.rayon).nom, p.nom, a.valeurs.join(' / '), p.petite, p.grande ?? '', a.contenanceSure ? a.contenance : '', a.exemple ? '' : a.detail, a.exemple ? '' : a.gros, stock('gas', a), stock('kandi', a), stock('cour', a), (a.vendu && p.vendu) || REGLAGES.caches.includes(p.id) ? '' : 'non',
  ]))
  return `\ufeff${[entete(), ...lignes].map((l) => l.map(cellule).join(';')).join('\r\n')}\r\n`
}
export const donnerFichier = () => telecharger(new Blob([fichierARemplir(app.etat.reglages.exemples === false)], { type: 'text/csv;charset=utf-8' }), 'catalogue-a-remplir.csv')
