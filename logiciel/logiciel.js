// Le logiciel : on ouvre le journal de l'appareil, on rejoue les lignes, on affiche.
import { $, esc } from '../commun/outils.js'
import { annoncer, enseigne, fermer, habiller, icone, lier, lierPonctuation, logo, nomAffiche } from '../commun/identite.js'
import { ouvrirJournal, reseau, serveur } from '../commun/memoire.js'
import { estDurable, lignesDExemple } from './exemple.js'
import { ROLES, aCommander, app, moi, rejouer } from './etat.js'
import { ECRANS, avatar, banniere, choixBoutique, ecranCourant, enAttente, monMenu, resteAEnvoyer } from './ecrans.js'
import './ajouter.js'
import { brancher, dessinerListe, dessinerPanier, dessinerVentes } from './gestes.js'

const { local } = app
app.appareil = (/^[A-Z]$/.exec(new URLSearchParams(location.search).get('appareil') ?? '') ?? ['A'])[0]

function afficherMenu(ecran) {
  const menu = monMenu()
  const courant = { nouveau: 'bons', compter: 'stock' }[ecran] ?? ecran
  const pastille = { bons: enAttente().length, commander: menu.some(([id]) => id === 'commander') ? aCommander().length : 0 }
  const entree = ([id, nom, ic], classe = '') => `<a class="${classe}" href="#${id}" ${id === courant ? 'aria-current="page"' : ''}>${icone(ic)}<span>${nom}</span>${pastille[id] ? `<i class="chiffre">${pastille[id]}</i>` : ''}</a>`
  $('#menu').innerHTML = ecran === 'entrer' ? '' : `<div class="marque">${logo()}<b>${esc(lier(nomAffiche()))}</b></div>
    <nav aria-label="Le logiciel">${menu.map((m, i) => entree(m, menu.length > 5 && i > 3 ? 'en-plus' : '')).join('')}${menu.length > 5 ? `<button class="plus-menu" data-a="plus" ${menu.findIndex(([id]) => id === courant) > 3 ? 'aria-current="page"' : ''}>${icone('points')}<span>Plus</span></button>` : ''}</nav>
    <button class="moi" data-a="sortir-compte">${avatar(moi().id)}<span><b>${esc(moi().nom)}</b><small>${ROLES[moi().role].nom}, changer</small></span></button>`
}
function afficher(enHaut = false) {
  local.enRetard = false
  const ecran = ecranCourant()
  habiller()
  document.title = `${nomAffiche()}, le logiciel`
  document.body.className = ecran === 'entrer' ? 'dehors' : 'dedans'
  afficherMenu(ecran)
  $('#etat-reseau').innerHTML = banniere()
  $('#vue').innerHTML = (ecran === 'entrer' ? '' : choixBoutique(ecran)) + ECRANS[ecran]()
  dessinerListe()
  dessinerPanier()
  dessinerVentes()
  lierPonctuation($('#vue'))
  if (enHaut) scrollTo({ top: 0, behavior: 'instant' })
}
// ce qui arrive du réseau ne doit jamais effacer ce qu'on est en train d'écrire
const occupe = () => $('#feuille').open || $('#vue').contains(document.activeElement) && document.activeElement.matches('input, select')
function rafraichir() {
  $('#etat-reseau').innerHTML = banniere()
  if (ecranCourant() !== 'entrer') afficherMenu(ecranCourant())
  if (occupe()) local.enRetard = true
  else afficher()
}
const rattraper = () => setTimeout(() => { if (local.enRetard && !occupe()) afficher() }, 60)

let ouvertAvant = true
function quandCaChange(quoi, lignes = []) {
  if (!app.journal) return
  if (quoi !== 'à jour' && quoi !== 'coupé') rejouer(app.journal.lignes)
  if (quoi === 'noté') return local.sansRedessin ? ($('#etat-reseau').innerHTML = banniere()) : afficher()
  if (quoi === 'envoyé' && !ouvertAvant) annoncer(`Internet est revenu. Envoyé : ${resteAEnvoyer(lignes)}.`)
  const bouge = quoi === 'reçu' || ouvertAvant !== reseau.ouvert
  if (quoi !== 'coupé' || !reseau.ouvert) ouvertAvant = reseau.ouvert
  if (bouge || quoi === 'envoyé') rafraichir()
}

async function ouvrirLogiciel() {
  await serveur.preparer(new Date().toDateString(), lignesDExemple, estDurable)
  app.journal = await ouvrirJournal(app.appareil, quandCaChange)
  ouvertAvant = reseau.ouvert
  rejouer(app.journal.lignes)
  const p = moi()
  if (p) local.vue = p.boutique
  brancher(afficher)
  addEventListener('hashchange', () => { fermer(); Object.assign(local, { texte: '', texteVente: '', rayon: null, rayonCompte: null, combien: 24 }); afficher(true) })
  $('#feuille').addEventListener('close', rattraper)
  document.addEventListener('focusout', rattraper)
  // le jour a changé pendant que l'écran était ouvert : la journée d'exemple repart
  document.addEventListener('visibilitychange', () => { if (!document.hidden) serveur.preparer(new Date().toDateString(), lignesDExemple, estDurable) })
  afficher()
  app.journal.synchroniser()
}
habiller()
ouvrirLogiciel().catch((erreur) => {
  console.error('le logiciel ne s’ouvre pas', erreur)
  document.body.className = 'dehors'
  $('#vue').innerHTML = `<div class="porte-entree">${enseigne('Le logiciel de la boutique')}<div class="vide"><h1>Le logiciel ne peut rien garder ici</h1><p>Ce navigateur bloque la mémoire du téléphone (navigation privée, ou plus de place). Ouvrez le lien dans Chrome, hors navigation privée.</p><button class="b or" onclick="location.reload()">Réessayer</button></div></div>`
})
