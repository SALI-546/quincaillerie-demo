export const $ = (selecteur, racine = document) => racine.querySelector(selecteur)
export const $$ = (selecteur, racine = document) => [...racine.querySelectorAll(selecteur)]
export const esc = (texte) => String(texte ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const milliers = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
// l'espace fine du français disparaît sur un petit écran : on met une vraie espace insécable
export const nombre = (n) => milliers.format(n).replace(/\u202f/g, '\u00a0')
export const argent = (n) => `${nombre(Math.round(n))}\u00a0F`
export const pluriel = (n, un, plusieurs) => `${nombre(n)} ${Math.abs(n) >= 2 ? plusieurs : un}`
export const sansAccent = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’]/g, "'").toLowerCase()
export const ensemble = (n) => Math.round(n * 100) / 100
// < > et " casseraient l'affichage, et le nom d'un produit sert partout
export const propre = (texte) => texte.replace(/[<>"]/g, '').replace(/&/g, 'et').replace(/\s+/g, ' ').trim()
export const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1)
export const lireQuantite = (texte) => {
  const n = Number(String(texte).trim().replace(/\s/g, '').replace(',', '.'))
  return Number.isFinite(n) && n > 0 ? ensemble(n) : null
}
// un stock compté peut être zéro, jamais vide
export const lireCompte = (texte) => (/^0+([.,]0+)?$/.test(String(texte).trim()) ? 0 : lireQuantite(texte))
export const lireMontant = (texte) => Number(String(texte).replace(/\D/g, '')) || 0
export const ecrireNombre = (n) => String(n).replace('.', ',')
export const nomDeFichier = (texte) => sansAccent(texte).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const heure = (t) => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ')
export const memeJour = (t, jour) => new Date(t).toDateString() === new Date(jour).toDateString()
export const jourCourt = (t) => (memeJour(t, Date.now()) ? 'aujourd’hui' : memeJour(t, Date.now() - 86400000) ? 'hier' : `le ${new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`)
export const dateLongue = (t) => new Date(t).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

export function lireGarde(cle, defaut) {
  try {
    return JSON.parse(localStorage.getItem(cle)) ?? defaut
  } catch (erreur) {
    console.warn('mémoire du navigateur illisible', cle, erreur)
    return defaut
  }
}
export function garder(cle, valeur) {
  try {
    localStorage.setItem(cle, JSON.stringify(valeur))
  } catch (erreur) {
    console.warn('rien ne sera gardé dans ce navigateur', cle, erreur)
  }
}
export function telecharger(fichier, nom) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(fichier), download: nom })
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 8000)
}
