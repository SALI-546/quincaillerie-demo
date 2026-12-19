// Choisir une taille, une unité et une quantité : la même feuille sur le site et au comptoir.
import { articlesVendus, leLa, prixDe, unitesDe } from './produits.js'
import { GESTES, grandePhoto, icone, ouvrir } from './identite.js'
import { $, argent, ecrireNombre, ensemble, esc, lireQuantite, majuscule, pluriel } from './outils.js'

let c = null
// on garde ce qui est déjà choisi et on complète avec la première taille qui existe
function trouver(p, voulues) {
  const liste = articlesVendus(p)
  const accord = (a) => voulues.filter((v) => v && a.valeurs.includes(v)).length
  return liste.reduce((mieux, a) => (accord(a) > accord(mieux) ? a : mieux), liste[0])
}
export function choisir({ p, valeurs = [], u = 0, q = 1, note = '', genre = 'normal', bouton, geste, effet = () => '', bloque = () => false, prix = () => '', plus = '', titre, sansTaille = false }) {
  const force = valeurs.length > 0 || !p.dims
  c = { p, u, q, note, genre, bouton, geste, effet, bloque, prix, plus, titre, sansTaille, a: trouver(p, valeurs), touche: force }
  dessiner()
}
function dessiner() {
  const { p, a } = c
  const dims = Object.keys(p.dims ?? {})
  const unites = unitesDe(a)
  c.u = Math.min(c.u, unites.length - 1)
  const rangees = dims.map((dim, i) => {
    const valeurs = [...new Set(articlesVendus(p).map((x) => x.valeurs[i]))]
    return `<div><p class="etiquette" id="dim-${i}">${dim}</p><div class="tailles" role="group" aria-labelledby="dim-${i}">${valeurs.map((v) => `<button data-a="taille" data-i="${i}" data-v="${esc(v)}" aria-pressed="${a.valeurs[i] === v}">${esc(v)}</button>`).join('')}</div></div>`
  }).join('')
  ouvrir(
    c.titre ?? p.nom,
    `<div class="fiche"><div class="fiche-photo">${grandePhoto(p.photo, p.nom)}</div><div class="fiche-dit">${p.dit ? `<p class="doux">${p.dit}</p>` : ''}${rangees}
    ${p.preciser && !c.sansTaille ? `<label class="champ"><span>${p.preciser}</span><input id="precision" autocomplete="off" maxlength="40" placeholder="Écrivez-le ici" value="${esc(c.note)}"></label>` : ''}
    ${unites.length > 1 ? `<div><p class="etiquette">Vous prenez</p><div class="choix" role="group" aria-label="Vendu">${unites.map((x, i) => `<button data-a="unite" data-id="${i}" aria-pressed="${c.u === i}"><b>${majuscule(leLa(x))}</b>${x.facteur > 1 ? pluriel(x.facteur, unites[0].nom, unites[0].pluriel) : 'au détail'}</button>`).join('')}</div></div>` : ''}
    <div><label for="quantite" class="etiquette">Combien de ${unites[c.u].pluriel} ?</label><div class="combien"><button data-a="quantite" data-n="-1" aria-label="Moins">${icone('moins')}</button><input id="quantite" inputmode="decimal" autocomplete="off" value="${esc(ecrireNombre(c.q))}"><button data-a="quantite" data-n="1" aria-label="Plus">${icone('plus')}</button></div></div>
    <div id="prix-choix"></div><div id="effet" aria-live="polite"></div><button class="b or large" id="valider-choix" data-a="choix-ok">${c.bouton}</button>${c.plus}</div></div>`,
    true,
  )
  dessinerEffet()
}
function dessinerEffet() {
  const q = lireQuantite(c.q)
  const base = q ? ensemble(q * unitesDe(c.a)[c.u].facteur) : 0
  $('#valider-choix').disabled = !q || c.bloque(c.a, base)
  $('#prix-choix').innerHTML = q ? c.prix(c.a, c.u, q) : ''
  $('#effet').innerHTML = q ? c.effet(c.a, base) : '<p class="alerte">Écrivez un nombre, par exemple 3 ou 2,5.</p>'
}
export const totalLigne = (a, u, q, genre) => { const prix = prixDe(a, u, genre); return prix === null ? null : Math.round(prix * q) }
export const prixEnClair = (a, u, q, genre) => { const t = totalLigne(a, u, q, genre); return t === null ? null : `${argent(t)}${q > 1 ? ` (${argent(prixDe(a, u, genre))} ${leLa(unitesDe(a)[u])})` : ''}` }

const gardePrecision = () => { if ($('#precision')) c.note = $('#precision').value.trim() }
Object.assign(GESTES, {
  taille(d) {
    gardePrecision()
    const i = Number(d.i)
    const voulues = c.a.valeurs.map((v, k) => (k === i ? d.v : v))
    const avecElle = articlesVendus(c.p).filter((a) => a.valeurs[i] === d.v)
    c.a = avecElle.reduce((mieux, a) => (a.valeurs.filter((v, k) => v === voulues[k]).length > mieux.valeurs.filter((v, k) => v === voulues[k]).length ? a : mieux), avecElle[0])
    dessiner()
    $(`#feuille [data-a="taille"][data-i="${i}"][aria-pressed="true"]`)?.focus()
  },
  unite(d) { gardePrecision(); c.u = Number(d.id); dessiner(); $(`#feuille [data-a="unite"][data-id="${d.id}"]`).focus() },
  quantite(d) { c.q = Math.max(1, ensemble((lireQuantite(c.q) ?? 0) + Number(d.n))); $('#quantite').value = ecrireNombre(c.q); dessinerEffet() },
  'choix-ok'() { gardePrecision(); const q = lireQuantite(c.q); if (q) c.geste({ a: c.a.id, u: c.u, q, ...(c.note ? { note: c.note } : {}) }) },
})
document.addEventListener('input', (e) => { if (e.target.id === 'quantite') { c.q = e.target.value; dessinerEffet() } })
export const choixEnCours = () => { gardePrecision(); return c }
