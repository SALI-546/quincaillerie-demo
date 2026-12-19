// Les gestes : chaque bouton écrit une ligne dans le journal, et l'écran se redessine à partir de là.
import { $, $$, argent, ecrireNombre, ensemble, esc, majuscule, lireCompte, lireMontant, lireQuantite, nombre, pluriel, propre, sansAccent } from '../commun/outils.js'
import { GESTES, annoncer, boutique, fermer, icone, lierPonctuation, nomAffiche, ouvrir, photo, whatsapp } from '../commun/identite.js'
import { articleDe, articlesVendus, combienDeTailles, combienEnClair, enBase, enMots, enVente, leLa, nomArticle, nomLigne, prixDe, produitDe, produits, unitesDe } from '../commun/produits.js'
import { choisir, prixEnClair } from '../commun/choisir.js'
import { reseau, serveur, toutEffacer, unique } from '../commun/memoire.js'
import { lireListe, reunir } from '../commun/liste.js'
import { FEUILLES, feuilleBon, feuilleCommande, imprimerBon, jourDe, partagerPdf, sortirPdf, texteBon, texteDevis } from './feuilles.js'
import { comprendre, donnerFichier, lireTexte } from './importer.js'
import { USAGES, aussiDemande, carteBon, choisirPhoto, ecranCourant, ligneCompte, listeComptoir, listePrix, listeStock, monMenu, panneau, resteEnMots, ruban, totalPanier, trajet, ventesTrouvees } from './ecrans.js'
import {
  dejaDonne,
  DROITS, LIEUX, MOYENS, ROLES, VERS, aCommander, app, boutiqueActive, boutiqueDuLieu, caisseDu, caseDe, creditsOuverts, deuxLieux, etape, fournisseurDe, fournisseurs, journeeDe, libre, lieuParDefaut, lieuxDe, lieuxDuBon, manques, moi, mouvementsDe, nomDe, nomLieu, lieuNu, lieuEnPhrase,
  enRoute, estDevis, pasAssez, personne, peut, progresComptage, proposition, totalBon, toutDonne, unBon, vue,
} from './etat.js'
import { heure, jourCourt } from '../commun/outils.js'

const { local } = app
export const noter = (type, d) => app.journal.noter(type, d, moi()?.id ?? 'patron')
const nouveauNumero = (lettre, carte) => { let i = 1; while (carte.has(`${lettre}${app.appareil}-${i}`)) i += 1; return `${lettre}${app.appareil}-${i}` }
let afficher = () => {}
export const brancher = (f) => { afficher = f }
const presser = (geste, id) => $$(`[data-a="${geste}"]`).forEach((x) => x.setAttribute('aria-pressed', x.dataset.id === id))
export function dessinerListe() {
  const boite = $('#liste')
  if (boite) boite.innerHTML = { stock: listeStock, nouveau: listeComptoir, prix: listePrix }[ecranCourant()]()
}
export function dessinerPanier() {
  const plein = local.panier?.lignes.length > 0 && ecranCourant() === 'nouveau'
  if ($('#panneau') && local.panier) { $('#panneau').innerHTML = `<h2>${USAGES[local.panier.genre].nom}</h2>${panneau()}`; lierPonctuation($('#panneau')) }
  $('#barre').innerHTML = plein ? `<button class="barre" data-a="voir-panier">${icone('bon')}${USAGES[local.panier.genre].nom}, ${pluriel(local.panier.lignes.length, 'produit', 'produits')}${local.panier.genre === 'bon' ? ` <b class="chiffre">${argent(totalPanier())}</b>` : ''}${icone('fleche')}</button>` : ''
  document.body.classList.toggle('a-barre', plein)
}
export function dessinerVentes() {
  if (!$('#ventes-trouvees')) return
  $('#ventes-trouvees').innerHTML = local.texteVente ? ventesTrouvees(local.texteVente) : ''
  for (const x of $$('#vue .etapes, #vue .colonnes')) x.hidden = local.texteVente !== ''
}
const redessinerPanier = () => { dessinerListe(); dessinerPanier(); if ($('#feuille').open && $('#feuille .panier-ouvert')) { if (local.panier.lignes.length) GESTES['voir-panier'](); else fermer() } }
const dansPanier = (d) => { local.panier = { client: '', cid: null, prix: 'normal', livraison: false, ou: '', lignes: [], ...d }; Object.assign(local, { rayon: null, texte: '', combien: 24 }); fermer(); if (location.hash === '#nouveau') afficher(true); else location.hash = '#nouveau' }

// le patron regarde souvent « les deux » : pour écrire, il dit laquelle
function pourUneBoutique(suite) {
  if (vue() !== 'tout' || !deuxLieux()) return suite()
  local.suite = suite
  ouvrir('Pour quelle boutique ?', `<div class="choix">${boutique.lieux.map((b) => `<button data-a="boutique-suite" data-id="${b.id}"><b>${esc(b.nom)}</b></button>`).join('')}</div>`)
}

const alerteManque = (b, lieu) => { const court = pasAssez(b, lieu); return court.length ? `<p class="alerte">Il n’y en a pas assez (${lieuEnPhrase(lieu)}) : ${court.map((l) => `${esc(nomLigne(l))}, il reste ${enMots(articleDe(l.a), caseDe(lieu, l.a).q)}`).join('. ')}.</p>` : '' }
// le ruban part d'où il était et bouge sous les yeux : c'est le moment à montrer
function montrerStock(titre, avant, lieu, suite) {
  const ids = Object.keys(avant).filter((a) => caseDe(lieu, a).compte)
  ouvrir(titre, `<div class="baisse">${ids.map((id) => { const a = articleDe(id); return `<div>${photo(a.p.photo)}<div><b>${nomArticle(a)}</b><div data-vers="${esc(id)}">${ruban(a, avant[id], 0, [lieu])}</div>${peut('quantites') ? `<small>Avant : ${enMots(a, avant[id])}<br><strong>Maintenant : ${enMots(a, caseDe(lieu, id).q)}</strong></small>` : ''}</div></div>` }).join('')}</div>${ids.length < Object.keys(avant).length ? '<p class="doux petit">Les autres produits ne sont pas encore comptés. Leur sortie est notée quand même.</p>' : ''}${suite}<button class="b or large" data-a="fermer">C’est bon</button>`)
  setTimeout(() => ids.forEach((id) => { const r = $(`[data-vers="${CSS.escape(id)}"] .ruban`); if (!r) return; const neuf = document.createElement('div'); neuf.innerHTML = ruban(articleDe(id), caseDe(lieu, id).q, 0, [lieu]); r.className = neuf.firstChild.className; $('i', r).style.cssText = $('i', neuf).style.cssText }), 600)
}
const photoDuStock = (lignes, lieu) => Object.fromEntries(lignes.map((l) => [l.a, caseDe(lieu, l.a).q]))

/* ---------- payer ---------- */
// dans un devis, la boutique voit tout de suite ce qu'elle a et ce qui manque
function enStock(l) {
  const lieu = l.lieu ?? lieuParDefaut(l.a, boutiqueActive())
  if (!caseDe(lieu, l.a).compte) return '<small>Pas encore compté</small>'
  const dispo = Math.max(0, libre(l.a, lieu))
  return dispo >= enBase(l) ? `<small class="bien">Il y en a assez</small>` : `<small class="manque">Il reste seulement : ${enMots(articleDe(l.a), dispo)}</small>`
}
const lignesAPayer = (lignes, aChanger, genre, stock = false) => `<ul class="lignes">${lignes.map((l, i) => `<li>${photo(articleDe(l.a).p.photo)}<span><b>${esc(nomLigne(l))}</b><small>${combienEnClair(l)}</small>${stock && peut('quantites', 'argent') ? enStock(l) : ''}${aChanger ? `<label class="prix-a-mettre"><input class="prix-caisse" data-i="${i}" ${articleDe(l.a).exemple && l.pu !== null && l.pu === prixDe(articleDe(l.a), l.u, genre) ? 'data-exemple' : ''} inputmode="numeric" autocomplete="off" value="${l.pu === null ? '' : nombre(l.pu)}" aria-label="Prix ${leLa(unitesDe(articleDe(l.a))[l.u])}"><span>F ${leLa(unitesDe(articleDe(l.a))[l.u])}</span></label>` : ''}</span>${aChanger ? '' : `<b class="chiffre">${argent(l.pu * l.q)}</b>`}</li>`).join('')}</ul>`
function encaisser(b) {
  const e = { n: b.n, genre: b.genre, deja: dejaDonne(b), lignes: b.lignes.map((l) => ({ ...l, pu: l.pu ?? prixDe(articleDe(l.a), l.u, b.genre) })) }
  local.encaisse = e
  const manque = e.lignes.some((l) => l.pu === null)
  const aChanger = b.lignes.some((l) => l.pu === null || l.pu === undefined)
  ouvrir(`${esc(b.client)}, vente ${b.n}`, `${lieuxDuBon(b).map((l) => (b.donnes[l] ? '' : alerteManque(b, l))).join('')}${lignesAPayer(e.lignes, aChanger, b.genre)}
    ${e.deja ? `<p class="somme-bon"><span>Total</span><b class="chiffre">${argent(totalBon(b))}</b></p><p class="somme-bon"><span>Déjà payé</span><b class="chiffre">${argent(e.deja)}</b></p>` : ''}<p class="somme-bon grande"><span>${e.deja ? 'Reste à payer' : 'Le client paie'}</span><b class="chiffre" id="total-caisse">${manque ? 'à voir' : argent(resteCaisse())}</b></p>
    <label class="champ"><span>Il donne combien ? (pour rendre la monnaie)</span><input id="donne-par-client" class="gros-montant" inputmode="numeric" autocomplete="off" placeholder="0"></label><p class="rendre" id="rendre" aria-live="polite"></p>
    <p class="alerte" id="montant-erreur" hidden>Écrivez le prix de chaque produit.</p>
    <div class="choix"><button data-a="paye" data-id="especes"><b>Espèces</b>dans la caisse</button><button data-a="paye" data-id="momo"><b>MoMo</b>sur le numéro du patron</button>${peut('credit') ? '<button data-a="paye" data-id="credit"><b>À crédit</b>il prend tout, il paiera plus tard</button>' : ''}</div><button class="b large" data-a="une-partie">Il paie seulement une partie</button>`)
}
// la demande du site revient au client avec les prix ; une case vide reste « prix à voir »
function repondre(b) {
  const lignes = b.lignes.map((l) => ({ ...l, pu: l.pu ?? prixDe(articleDe(l.a), l.u, b.genre) }))
  local.encaisse = { n: b.n, genre: b.genre, lignes, devis: true }
  ouvrir(`Les prix pour ${esc(b.client)}`, `<p class="doux">Écrivez le prix de chaque produit. Laissez vide ce que vous ne savez pas encore.${lignes.some((l) => articleDe(l.a).exemple && l.pu !== null) ? ' En gris : prix d’exemple.' : ''}</p>${aussiDemande(b)}${lignesAPayer(lignes, true, b.genre, true)}
    <p class="somme-bon grande"><span id="dit-total"></span><b class="chiffre" id="total-caisse"></b></p>
    <button class="b or large" data-a="devis" data-id="whatsapp">Envoyer le devis sur WhatsApp</button><div class="rang"><button class="b" data-a="devis" data-id="pdf">Envoyer en PDF</button><button class="b" data-a="devis" data-id="garder">Garder sans envoyer</button></div>`)
  suivreCaisse()
}
const totalCaisse = () => (local.encaisse.lignes.some((l) => l.pu === null) ? null : Math.round(local.encaisse.lignes.reduce((s, l) => s + l.pu * l.q, 0)))
const resteCaisse = () => { const total = totalCaisse(); return total === null ? null : total - (local.encaisse.deja ?? 0) }
function suivreCaisse() {
  const total = resteCaisse()
  if (local.encaisse.devis) {
    $('#dit-total').textContent = total === null ? 'Total, sans les prix à voir' : 'Total'
    $('#total-caisse').textContent = argent(local.encaisse.lignes.reduce((s, l) => s + (l.pu ?? 0) * l.q, 0))
    return
  }
  const donne = lireMontant($('#donne-par-client').value)
  $('#total-caisse').textContent = total === null ? 'à voir' : argent(total)
  $('#rendre').textContent = total === null || !donne ? '' : donne >= total ? `Rendez ${argent(donne - total)}` : `Il manque ${argent(total - donne)}`
}

/* ---------- la vente en grand ---------- */
function voirBon(b) {
  ouvrir(`${estDevis(b) ? 'Devis' : 'Vente'} ${b.n}`, `${carteBon(b)}<div class="rang"><button class="b" data-a="imprimer" data-id="${b.n}">${icone('imprimer')}Imprimer</button><button class="b" data-a="bon-whatsapp" data-id="${b.n}">${icone('envoyer')}WhatsApp</button><button class="b" data-a="bon-pdf" data-id="${b.n}">${icone('page')}PDF</button></div>${peut('bon') ? `<button class="b large" data-a="meme-chose" data-id="${b.n}">Refaire la même vente</button>` : ''}${!b.paye && !b.avances.length && peut('bon', 'encaisser') ? `<button class="b rouge large" data-a="annuler-bon" data-id="${b.n}">Annuler cette vente</button>` : ''}`)
}
function reprendre(b) {
  const lignes = b.lignes.filter((l) => articleDe(l.a)?.vendu && articleDe(l.a).p.vendu)
  const client = app.etat.clients.get(b.cid)
  const prix = client?.genre ?? b.genre
  dansPanier({ genre: 'bon', client: b.client, cid: b.cid ?? null, prix, livraison: b.livraison, ou: b.ou, lignes: lignes.map((l) => ({ ...l, lieu: lieuParDefaut(l.a, boutiqueActive()), pu: prixDe(articleDe(l.a), l.u, prix) })) })
  if (lignes.length < b.lignes.length) annoncer('Un produit de l’ancienne vente n’est plus vendu.')
}

/* ---------- choisir un produit selon l'usage ---------- */
function prendre(p, valeurs) {
  const panier = local.panier
  const usage = panier.genre
  const ici = lieuxDe(boutiqueActive())
  let lieu = null
  const ouPrendre = (a) => { if (!lieu) lieu = lieuParDefaut(a.id, boutiqueActive()); return lieu }
  const effet = (a, base) => {
    if (usage === 'ancienne') return ''
    const de = usage === 'bon' ? ouPrendre(a) : usage === 'envoi' ? panier.de : panier.lieu
    const c = caseDe(de, a.id)
    const choixLieu = usage === 'bon' && ici.length > 1 ? `<div class="bascule toujours" role="group" aria-label="Où le prendre">${ici.map((l) => `<button data-a="lieu-ligne" data-id="${l}" aria-pressed="${l === de}">${l === 'cour' ? 'Dans la cour' : 'À la boutique'}</button>`).join('')}</div>` : ''
    if (!c.compte) return `${choixLieu}<p class="doux petit">${usage === 'entree' ? 'Pas encore compté. L’arrivée est notée, comptez ce produit quand vous pouvez.' : 'Ce produit n’est pas encore compté ici. Regardez s’il y en a.'}</p>`
    const apres = usage === 'entree' ? ensemble(c.q + base) : ensemble(libre(a.id, de) - base)
    return `${choixLieu}${apres < 0 ? `<p class="alerte">Il n’en reste que ${enMots(a, Math.max(0, libre(a.id, de)))}.</p>` : `${ruban(a, apres, 0, [de])}<p class="doux petit apres">${usage === 'entree' ? 'Il y aura' : 'Il restera'} ${enMots(a, apres)}</p>`}`
  }
  local.lieuLigne = (l) => { lieu = l }
  choisir({
    p, valeurs, genre: panier.prix, u: usage === 'bon' ? 0 : 1, bouton: { bon: 'Mettre dans la vente', envoi: 'Mettre dans l’envoi', entree: 'C’est arrivé', ancienne: 'Mettre dans l’ancienne commande' }[usage], effet,
    bloque: (a, base) => ['bon', 'envoi'].includes(usage) && caseDe(usage === 'bon' ? ouPrendre(a) : panier.de, a.id).compte && base > libre(a.id, usage === 'bon' ? ouPrendre(a) : panier.de),
    prix: usage === 'bon' ? (a, u, q) => `<p class="somme-bon"><span>${a.exemple ? 'Prix d’exemple' : 'Prix'}</span><b class="chiffre">${prixEnClair(a, u, q, panier.prix) ?? 'à mettre'}</b></p>` : () => '',
    geste: (l) => {
      const de = usage === 'bon' ? ouPrendre(articleDe(l.a)) : usage === 'envoi' ? panier.de : null
      const deja = panier.lignes.find((x) => x.a === l.a && x.u === l.u && x.lieu === de && (x.note ?? '') === (l.note ?? ''))
      if (deja) deja.q = ensemble(deja.q + l.q)
      else panier.lignes.push({ ...l, ...(de ? { lieu: de } : {}), ...(usage === 'bon' ? { pu: prixDe(articleDe(l.a), l.u, panier.prix) } : {}) })
      fermer()
      redessinerPanier()
      annoncer(`${nomLigne(l)} : ${combienEnClair(l)}.`)
    },
  })
}
const FINIR = {
  async bon(p) {
    const client = p.client.trim() || 'Client de passage'
    const connu = p.cid ?? [...app.etat.clients.values()].find((c) => sansAccent(c.nom) === sansAccent(client))?.id ?? null
    const { n } = await noter('bon', { boutique: boutiqueActive(), client, cid: connu, tel: app.etat.clients.get(connu)?.tel ?? '', genre: p.prix, ou: p.livraison ? p.ou.trim() : '', livraison: p.livraison, lignes: p.lignes, ...(p.autres?.length ? { autres: p.autres } : {}), ...(p.devis ? { devis: true } : {}) })
    local.colonne = 'payer'
    location.hash = '#bons'
    if (p.devis) return setTimeout(() => repondre(unBon(n)), 80)
    if (peut('encaisser')) setTimeout(() => encaisser(unBon(n)), 80)
    else annoncer(`Vente ${n} envoyée à la caisse.`)
  },
  async envoi(p) { const n = nouveauNumero('T', app.etat.envois); await noter('envoi', { n, de: p.de, vers: p.vers, lignes: p.lignes }); location.hash = '#stock'; annoncer(`Envoi ${n} noté. ${nomLieu(p.vers)} devra compter à l’arrivée.`) },
  async entree(p) { const avant = photoDuStock(p.lignes, p.lieu); await noter('entree', { lieu: p.lieu, lignes: p.lignes }); location.hash = '#stock'; setTimeout(() => montrerStock('Le stock a monté', avant, p.lieu, ''), 80) },
  async ancienne(p) { await noter('ancienne', { f: p.f, date: p.date, boutique: boutiqueActive(), lignes: p.lignes }); location.hash = '#commander'; annoncer('Ancienne commande gardée.') },
}

// une vente part à la caisse ; un devis ne réserve rien et attend la réponse du client
async function finirPanier(devis) {
  const p = local.panier
  if (!p) return
  if (p.genre === 'bon' && p.livraison && !p.ou.trim()) { annoncer('Écrivez où livrer.'); return ($('#feuille .ou-livrer') ?? $('#panneau .ou-livrer'))?.focus() }
  local.panier = null
  fermer()
  await FINIR[p.genre]({ ...p, devis, lignes: p.lignes.map(({ change, dit, ...l }) => l) })
}

function lireEcrite() {
  const lues = lireListe(local.ecrite ?? '', enVente(boutique.eteints))
  $('#liste-lue').innerHTML = lues.length ? `<ul class="lignes">${lues.map((x) => (x.ligne ? `<li>${photo(articleDe(x.ligne.a).p.photo)}<span><b>${esc(nomLigne(x.ligne))}</b>${x.dit ? `<small class="manque">${esc(x.dit)}</small>` : peut('quantites', 'argent') ? enStock(x.ligne) : ''}</span><b>${combienEnClair(x.ligne)}</b></li>` : `<li class="inconnu">${icone('alerte')}<span><b>${esc(x.texte)}</b><small class="manque">${esc(x.dit)}</small></span></li>`)).join('')}</ul>` : ''
  $('#liste-lue-ok').disabled = !lues.some((x) => x.ligne)
}

/* ---------- commander ---------- */
const messageCommande = (c) => `Bonjour, c’est ${nomAffiche()}, ${nomLieu(c.boutique)}.\n\nCommande ${c.n} :\n${c.lignes.map((l) => `• ${nomLigne(l)} : ${combienEnClair(l)}`).join('\n')}\n\nVous avez tout ? Dites-nous le prix et le jour de livraison. Merci.`
async function changerCommande(id, pas) {
  const a = articleDe(id)
  const q = Math.max(0, proposition(a).q + pas)
  await noter('brouillon', { boutique: boutiqueActive(), a: id, q })
  $(`[data-a="${pas > 0 ? 'plus-un' : 'moins-un'}"][data-id="${CSS.escape(id)}"]`)?.focus()
  if (!q) annoncer(`${nomArticle(a)} enlevé de la commande.`)
}
async function envoyerCommande(f) {
  const lignes = aCommander().filter((l) => fournisseurDe(articleDe(l.a)).id === f)
  const n = nouveauNumero('C', app.etat.commandes)
  await noter('commande', { n, boutique: boutiqueActive(), f, lignes })
  return app.etat.commandes.get(n)
}
// compter ce qui arrive : la commande d'un fournisseur ou l'envoi de l'autre boutique
const champsRecus = (lignes, dit) => `<p class="doux">Écrivez ce qui est vraiment arrivé. S’il en manque, ce sera noté.</p><ul class="compter">${lignes.map((l, i) => `<li>${photo(articleDe(l.a).p.photo)}<label for="recu-${i}"><b>${esc(nomLigne(l))}</b><small>${dit} : ${combienEnClair(l)}</small></label><input id="recu-${i}" class="recu" inputmode="decimal" autocomplete="off" value="${ecrireNombre(l.q)}"></li>`).join('')}</ul><p class="alerte" id="recu-erreur" hidden>Écrivez un nombre pour chaque produit, ou 0 si rien n’est arrivé.</p>`
function lireRecus() {
  const q = $$('.recu').map((x) => lireCompte(x.value))
  $('#recu-erreur').hidden = !q.some((x) => x === null)
  return q.some((x) => x === null) ? null : q
}
const bilanArrivee = (c) => { const m = manques(c); return m.length ? `<p class="alerte">Il manque : ${m.map((l) => `${esc(nomLigne(l))}, ${combienEnClair(l)}`).join('. ')}.</p>` : `<p class="bien">${icone('coche')}Rien ne manque.</p>` }

const montantValide = (max) => {
  const montant = lireMontant($('#montant').value)
  const bon = montant > 0 && montant <= max
  $('#montant-erreur').hidden = bon
  $('#montant-erreur').textContent = `Écrivez un montant entre 1 et ${argent(max)}.`
  return bon ? montant : null
}
const roles = (choisi) => Object.entries(ROLES).filter(([id]) => id !== 'patron').map(([id, r]) => `<option value="${id}" ${choisi === id ? 'selected' : ''}>${r.nom}</option>`).join('')
const choixDeBoutique = (id, choisie) => (deuxLieux() ? `<label class="champ"><span>Sa boutique</span><select id="${id}">${[...boutique.lieux.map((b) => [b.id, b.nom]), ['tout', 'Les deux boutiques']].map(([b, nom]) => `<option value="${b}" ${choisie === b ? 'selected' : ''}>${esc(nom)}</option>`).join('')}</select></label>` : '')
const droitsDuRole = (role) => ROLES[role].droits.filter((d) => !(d === 'bon' && role === 'vendeur' && app.etat.reglages.qui === 'secretaire'))

Object.assign(GESTES, {
  entrer(d) { sessionStorage.setItem('demo-moi', d.id); const p = personne(d.id); Object.assign(local, { vue: p.boutique === 'tout' ? (deuxLieux() ? 'tout' : boutique.lieux[0].id) : p.boutique, colonne: null, panier: null, qui: '' }); if (location.hash !== '#accueil') location.hash = '#accueil'; afficher(true) },
  'sortir-compte'() { $('#annonce').classList.remove('vu'); sessionStorage.removeItem('demo-moi'); Object.assign(local, { panier: null, colonne: null }); fermer(); afficher(true) },
  plus: () => ouvrir('Plus', `<nav class="liste-plus">${monMenu().slice(4).map(([id, nom, ic]) => `<a href="#${id}">${icone(ic)}${nom}</a>`).join('')}</nav><button class="b large" data-a="sortir-compte">Changer de personne</button>`),
  boutique(d) { local.vue = d.id; local.colonne = null; afficher() },
  'boutique-suite'(d) { local.vue = d.id; fermer(); local.suite() },
  reseau(d) { reseau.couper(d.id !== '1'); afficher(); if (d.id !== '1') annoncer('Internet est coupé pour l’essai. Faites une vente, puis remettez internet.') },
  'vers-bons'(d) { local.colonne = d.id },
  'vers-baisse'() { local.filtreStock = 'baisse' },
  colonne(d) { local.colonne = d.id; afficher() },
  rayon(d) { Object.assign(local, { rayon: d.id || null, texte: '', combien: 24 }); $('#recherche').value = ''; presser('rayon', d.id); dessinerListe() },
  filtre(d) { Object.assign(local, { filtreStock: d.id, texte: '', combien: 24 }); $('#recherche').value = ''; presser('filtre', d.id); dessinerListe() },
  'voir-plus'() { local.combien += 48; dessinerListe() },
  jour(d) { local.jour = d.id; afficher() },
  feuille(d) { local.feuille = d.id; afficher() },

  'nouveau-bon': (d) => pourUneBoutique(() => { const c = app.etat.clients.get(d.id); dansPanier({ genre: 'bon', client: c?.nom ?? '', cid: c?.id ?? null, prix: c?.genre ?? 'normal' }) }),
  'meme-chose': (d) => pourUneBoutique(() => reprendre(unBon(d.id))),
  prendre: (d) => prendre(produitDe(d.id), d.v ? d.v.split('|') : []),
  'lieu-ligne'(d) { local.lieuLigne(d.id); $('#quantite').dispatchEvent(new Event('input', { bubbles: true })) },
  oter(d) { local.panier.lignes.splice(Number(d.id), 1); redessinerPanier() },
  'voir-panier': () => ouvrir(USAGES[local.panier.genre].nom, `<div class="panier-ouvert fiche-dit">${panneau()}</div>`),
  'genre-client'(d) { const p = local.panier; p.prix = d.id; for (const l of p.lignes) if (!l.change) l.pu = prixDe(articleDe(l.a), l.u, d.id); redessinerPanier() },
  'changer-prix'(d) {
    const l = local.panier.lignes[Number(d.id)]
    local.ligne = Number(d.id)
    ouvrir('Le prix', `<p>${esc(nomLigne(l))}</p><label class="champ"><span>Prix ${leLa(unitesDe(articleDe(l.a))[l.u])}, en francs</span><input id="montant" class="gros-montant" inputmode="numeric" autocomplete="off" value="${l.pu === null ? '' : nombre(l.pu)}"></label><p class="alerte" id="montant-erreur" hidden></p><button class="b or large" data-a="prix-ligne-ok">C’est bon</button>`)
    $('#montant').focus()
  },
  'prix-ligne-ok'() { const pu = montantValide(99999999); if (!pu) return; Object.assign(local.panier.lignes[local.ligne], { pu, change: true }); fermer(); redessinerPanier() },
  'finir-devis': () => finirPanier(true),
  'finir-panier': () => finirPanier(false),
  'liste-ecrite'() {
    ouvrir('La liste du client', `<div class="panier-ouvert"><label class="etiquette" for="liste-ecrite">Tapez ce qui est écrit, un produit par ligne</label><textarea id="liste-ecrite" class="saisie" rows="6" autocomplete="off" spellcheck="false" placeholder="20 fer de 10&#10;30 m² carreaux&#10;2 lavabos">${esc(local.ecrite ?? '')}</textarea><div id="liste-lue" aria-live="polite"></div><button class="b or large" id="liste-lue-ok" data-a="liste-lue-ok" disabled>Mettre dans la vente</button></div>`)
    lireEcrite()
    $('#liste-ecrite').focus()
  },
  'liste-lue-ok'() {
    const lues = lireListe(local.ecrite, enVente(boutique.eteints))
    const p = local.panier
    for (const l of reunir(lues)) {
      const lieu = lieuParDefaut(l.a, boutiqueActive())
      const deja = p.lignes.find((x) => x.a === l.a && x.u === l.u && x.lieu === lieu && (x.note ?? '') === (l.note ?? ''))
      if (deja) deja.q = ensemble(deja.q + l.q)
      else p.lignes.push({ ...l, lieu, pu: prixDe(articleDe(l.a), l.u, p.prix), dit: lues.find((x) => x.ligne?.a === l.a && x.dit)?.dit ?? '' })
    }
    p.autres = [...(p.autres ?? []), ...lues.filter((x) => !x.ligne).map((x) => x.texte.slice(0, 80))]
    local.ecrite = ''
    fermer()
    redessinerPanier()
    annoncer('La liste est dans la vente. Vérifiez les nombres et les prix.')
  },

  'voir-bon': (d) => voirBon(unBon(d.id)),
  imprimer: (d) => imprimerBon(unBon(d.id)),
  'bon-whatsapp'(d) { const b = unBon(d.id); whatsapp(texteBon(b), b.tel) },
  'bon-pdf'(d) { const b = unBon(d.id); return partagerPdf(feuilleBon(b), b.fait[1]) },
  'annuler-bon': (d) => ouvrir('Annuler cette vente ?', `<p>La vente ${d.id} disparaît des ventes à payer. Le patron voit qui l’a annulée.</p><div class="rang"><button class="b" data-a="fermer">Non</button><button class="b rouge" data-a="annuler-bon-oui" data-id="${d.id}">Oui, annuler</button></div>`),
  async 'annuler-bon-oui'(d) { fermer(); await noter('annule', { n: d.id }); annoncer(`Vente ${d.id} annulée.`) },

  encaisser: (d) => encaisser(unBon(d.id)),
  repondre: (d) => repondre(unBon(d.id)),
  async devis(d) {
    const { n, genre, lignes } = local.encaisse
    fermer()
    await noter('prix', { n, genre, lignes, ...(d.id === 'garder' ? {} : { devis: true }) })
    const b = unBon(n)
    if (d.id === 'whatsapp') whatsapp(texteDevis(b), b.tel)
    annoncer(d.id === 'garder' ? 'Les prix sont gardés.' : `Devis ${n} prêt pour ${b.client}.`)
    if (d.id === 'pdf') await partagerPdf(feuilleBon(b), b.fait[1])
  },
  'une-partie'() {
    const reste = resteCaisse()
    $('#montant-erreur').hidden = reste !== null
    if (reste === null) return $$('.prix-caisse').find((x) => !x.value)?.focus()
    ouvrir('Il donne combien aujourd’hui ?', `<p class="doux">Reste à payer : ${argent(reste)}. La marchandise reste ici jusqu’à ce que tout soit payé.</p><label class="champ"><span>Montant reçu</span><input id="montant" class="gros-montant" inputmode="numeric" autocomplete="off" placeholder="0"></label><p class="alerte" id="montant-erreur" hidden></p><div class="choix"><button data-a="avance" data-id="especes"><b>Espèces</b>dans la caisse</button><button data-a="avance" data-id="momo"><b>MoMo</b>sur le numéro du patron</button></div>${peut('credit') ? '<p class="doux petit">Il doit partir avec la marchandise ? Notez d’abord cette somme, puis mettez le reste « À crédit ».</p>' : ''}`)
    $('#montant').focus()
  },
  async avance(d) {
    const reste = resteCaisse()
    const montant = montantValide(reste)
    if (!montant) return
    const { n, genre, lignes } = local.encaisse
    const b = unBon(n)
    fermer()
    if (b.paye) return annoncer('Cette vente est déjà payée.')
    if (!b.avances.length) await noter('prix', { n, genre, lignes })
    await noter('avance', { n, montant, mode: d.id })
    local.colonne = etape(unBon(n))
    annoncer(montant === reste ? `Vente ${n} toute payée. Le magasin peut donner la marchandise.` : `${argent(montant)} reçus. Il reste ${argent(reste - montant)} à payer.`)
    voirBon(unBon(n))
  },
  async paye(d) {
    const montant = totalCaisse()
    $('#montant-erreur').hidden = Boolean(montant)
    if (!montant) return $$('.prix-caisse').find((x) => !x.value)?.focus()
    const { n, genre, lignes } = local.encaisse
    const b = unBon(n)
    fermer()
    if (b.paye) return annoncer('Cette vente est déjà payée.')
    const recu = montant - dejaDonne(b)
    local.colonne = 'donner'
    if (totalBon(b) !== montant) await noter('prix', { n, genre, lignes })
    await noter('paye', { n, mode: d.id, montant, recu })
    annoncer(`Vente ${n} ${d.id === 'credit' ? 'partie à crédit' : 'payée'}. Le magasin peut donner la marchandise.`)
  },
  sortir(d) {
    const b = unBon(d.id)
    local.sort = { n: b.n, ou: d.ou }
    const court = alerteManque(b, d.ou)
    ouvrir(`Vente ${b.n}, ${lieuEnPhrase(d.ou)}`, `${court || '<p class="doux">Cochez chaque produit quand vous le donnez.</p>'}<ul class="a-cocher">${b.lignes.filter((l) => l.lieu === d.ou).map((l) => `<li><label><input type="checkbox" class="donne" ${court ? 'disabled' : ''}>${photo(articleDe(l.a).p.photo)}<span><b>${esc(nomLigne(l))}</b><small>${combienEnClair(l)}</small></span></label></li>`).join('')}</ul><button class="b or large" id="tout-donne" data-a="sorti" disabled>${b.livraison ? 'Tout est prêt à charger' : 'Tout est donné'}</button>`)
  },
  async sorti() {
    const { n, ou } = local.sort
    const b = unBon(n)
    const avant = photoDuStock(b.lignes.filter((l) => l.lieu === ou), ou)
    await noter('donne', { n, ou })
    const apres = unBon(n)
    if (toutDonne(apres)) local.colonne = etape(apres)
    montrerStock('Le stock a baissé tout seul', avant, ou, trajet(apres))
  },
  partir: (d) => ouvrir('Vous partez avec quoi ?', `<div class="choix">${Object.entries(MOYENS).map(([id, nom]) => `<button data-a="en-route" data-id="${id}" data-n="${d.id}">${icone(id === 'tricycle' ? 'moto' : 'camion')}<b>${nom}</b></button>`).join('')}</div>`),
  async 'en-route'(d) { fermer(); await noter('route', { n: d.n, moyen: d.id }); annoncer(`Vente ${d.n} en route.`) },
  async livre(d) { await noter('livre', { n: d.id }); annoncer(`Vente ${d.id} livrée.`) },

  mouvement(d) {
    const a = articleDe(d.id)
    const { matin, entre, sorti, reste: q } = journeeDe(a.id)
    const liste = mouvementsDe(a.id).slice(0, 25)
    const lieux = lieuxDe(vue())
    ouvrir(nomArticle(a), `<div class="releve">${photo(a.p.photo)}<div>${ruban(a, q, matin)}<p class="gros">Il reste ${resteEnMots(a)}</p></div></div>
      ${lieux.length > 1 ? `<dl class="journee">${lieux.map((l) => `<div><dt>${esc(nomLieu(l))}</dt><dd>${caseDe(l, a.id).compte ? enMots(a, caseDe(l, a.id).q) : 'pas compté'}</dd></div>`).join('')}</dl>` : ''}
      <dl class="journee"><div><dt>Ce matin</dt><dd>${enMots(a, matin)}</dd></div><div><dt>Entré</dt><dd>${entre ? enMots(a, entre) : 'rien'}</dd></div><div><dt>Sorti</dt><dd>${sorti ? enMots(a, sorti) : 'rien'}</dd></div></dl>
      ${liste.length ? `<ul class="fil serre">${liste.map((m) => `<li><span><b class="${m.comptage ? '' : m.q < 0 ? 'manque' : 'plus'}">${m.comptage ? `Compté : ${enMots(a, m.apres)}` : `${m.q < 0 ? 'Sorti' : 'Entré'} : ${enMots(a, Math.abs(m.q))}`}</b><small>${esc(m.texte)}, par ${esc(nomDe(m.qui))}${lieux.length > 1 ? `, ${lieuEnPhrase(m.lieu)}` : ''}<br>${jourCourt(m.t)} à ${heure(m.t)}${m.compte && !m.comptage ? `, il en restait ${enMots(a, m.apres)}` : ''}</small></span></li>`).join('')}</ul>` : ''}`)
  },
  'arrivee-libre': () => pourUneBoutique(() => {
    const lieux = lieuxDe(boutiqueActive())
    if (lieux.length === 1) return dansPanier({ genre: 'entree', lieu: lieux[0] })
    ouvrir('La marchandise va où ?', `<div class="choix">${lieux.map((l) => `<button data-a="arrivee-lieu" data-id="${l}"><b>${l === 'cour' ? 'Dans la cour' : 'À la boutique'}</b>${esc(nomLieu(boutiqueDuLieu(l)))}</button>`).join('')}</div>`)
  }),
  'arrivee-lieu': (d) => dansPanier({ genre: 'entree', lieu: d.id }),
  'envoyer-ailleurs': () => pourUneBoutique(() => {
    const trajets = lieuxDe(boutiqueActive()).flatMap((de) => LIEUX().filter((v) => v !== de).map((vers) => [de, vers]))
    ouvrir('D’où à où ?', `<div class="choix">${trajets.map(([de, vers]) => `<button data-a="envoi-trajet" data-de="${de}" data-vers="${vers}"><b>${esc(majuscule(lieuNu(de)))}</b>vers ${esc(lieuNu(vers))}</button>`).join('')}</div>`)
  }),
  'envoi-trajet': (d) => dansPanier({ genre: 'envoi', de: d.de, vers: d.vers }),
  'envoi-arrive'(d) { const e = app.etat.envois.get(d.id); local.arrivee = e.n; ouvrir(`Envoi ${e.n} : comptez`, `${champsRecus(e.lignes, 'Envoyé')}<button class="b or large" data-a="envoi-arrive-ok">Ajouter au stock</button>`) },
  async 'envoi-arrive-ok'() { const q = lireRecus(); if (!q) return; const e = app.etat.envois.get(local.arrivee); const avant = photoDuStock(e.lignes, e.vers); await noter('envoi-recu', { n: e.n, q }); montrerStock('Le stock a monté', avant, e.vers, bilanArrivee(app.etat.envois.get(e.n))) },

  lieu(d) { local.lieu = d.id; afficher() },
  'rayon-compte'(d) { local.rayonCompte = d.id || null; afficher(true) },

  'moins-un': (d) => changerCommande(d.id, -1),
  'plus-un': (d) => changerCommande(d.id, 1),
  'autre-produit'() {
    ouvrir('Commander un autre produit', `<div class="recherche">${icone('loupe')}<label class="cache" for="chercher-produit">Chercher un produit</label><input id="chercher-produit" type="search" autocomplete="off" placeholder="Câble, pointe, robinet…"></div><ul class="choisir">${enVente(boutique.eteints).map((p) => `<li data-nom="${esc(sansAccent(`${p.nom} ${p.mots}`))}"><button data-a="commander-produit" data-id="${p.id}">${photo(p.photo)}<span><b>${p.nom}</b><small>${articlesVendus(p).length > 1 ? combienDeTailles(p) : `Il reste ${resteEnMots(articlesVendus(p)[0], lieuxDe(boutiqueActive()))}`}</small></span>${icone('plus')}</button></li>`).join('')}</ul>`)
  },
  'commander-produit': (d) => choisir({ p: produitDe(d.id), u: 1, bouton: 'Mettre dans la commande', sansTaille: true, effet: (a) => `<p class="doux petit">Il reste ${resteEnMots(a, lieuxDe(boutiqueActive()))}${enRoute(a.id) ? ', déjà commandé' : ''}</p>`,
    async geste(l) { const a = articleDe(l.a); fermer(); await noter('brouillon', { boutique: boutiqueActive(), a: l.a, q: Math.max(1, Math.ceil(enBase(l) / (a.contenance ?? 1))) }) } }),
  fournisseur(d) {
    const f = app.etat.fournisseurs.get(d.id)
    local.fournisseur = f
    ouvrir('Le fournisseur', `<label class="champ"><span>Son nom</span><input id="f-nom" autocomplete="off" maxlength="40" value="${esc(f.nom)}"></label><label class="champ"><span>Son numéro WhatsApp</span><input id="f-tel" type="tel" autocomplete="off" maxlength="20" placeholder="01 …" value="${esc(f.tel)}"></label><button class="b or large" data-a="fournisseur-ok">C’est bon</button>`)
  },
  async 'fournisseur-ok'() { const { id, nom, rayons } = local.fournisseur; const d = { id, rayons, nom: $('#f-nom').value.trim() || nom, tel: $('#f-tel').value.trim() }; fermer(); await noter('fournisseur', d) },
  async 'commander-whatsapp'(d) { const c = await envoyerCommande(d.id); whatsapp(messageCommande(c), app.etat.fournisseurs.get(c.f).tel); annoncer(`Commande ${c.n} notée. Envoyez le message dans WhatsApp.`) },
  async 'commander-pdf'(d) { const c = await envoyerCommande(d.id); annoncer(`Commande ${c.n} notée.`); await partagerPdf(feuilleCommande(c), c.t) },
  async 'annuler-commande'(d) { await noter('commande-annulee', { n: d.id }); annoncer(`Commande ${d.id} annulée. Prévenez le fournisseur.`) },
  arrivee(d) {
    const c = app.etat.commandes.get(d.id)
    local.arrivee = c.n
    const lieux = lieuxDe(c.boutique)
    ouvrir(`Commande ${c.n} : comptez`, `${champsRecus(c.lignes, 'Commandé')}${lieux.length > 1 ? `<p class="doux petit">Le fer et les tôles vont dans la cour, le reste à la boutique.</p>` : ''}<button class="b or large" data-a="arrivee-ok">Ajouter au stock</button>`)
  },
  async 'arrivee-ok'() {
    const q = lireRecus()
    if (!q) return
    const c = app.etat.commandes.get(local.arrivee)
    const ou = c.lignes.map((l) => lieuParDefaut(l.a, c.boutique))
    const avant = photoDuStock(c.lignes.filter((_, i) => ou[i] === ou[0]), ou[0])
    await noter('commande-recue', { n: c.n, q, ou })
    montrerStock(q.some((x) => x > 0) ? 'Le stock a monté' : 'Rien n’est arrivé', avant, ou[0], bilanArrivee(app.etat.commandes.get(c.n)))
  },
  'ancien-bon': () => ouvrir('Une ancienne commande', `<label class="champ"><span>Quel fournisseur ?</span><select id="ancien-f">${fournisseurs().map((f) => `<option value="${f.id}">${esc(f.nom)}</option>`).join('')}</select></label><label class="champ"><span>La date écrite sur le papier</span><input id="ancien-date" type="date" max="${new Date().toLocaleDateString('fr-CA')}" value="${new Date().toLocaleDateString('fr-CA')}"></label><button class="b or large" data-a="ancien-bon-ok">Choisir les produits</button>`),
  'ancien-bon-ok'() { const date = $('#ancien-date').value; if (!date) return $('#ancien-date').focus(); dansPanier({ genre: 'ancienne', f: $('#ancien-f').value, date }) },

  remettre(d) {
    const c = caisseDu(Date.now(), d.id)
    local.caisse = d.id
    ouvrir('Remettre l’argent', `<p class="doux">Il y a ${argent(c.reste)} dans la caisse${deuxLieux() ? `, ${esc(nomLieu(d.id))}` : ''}.</p><label class="champ"><span>Combien vous remettez ?</span><input id="montant" class="gros-montant" inputmode="numeric" autocomplete="off" value="${nombre(c.reste)}"></label><p class="alerte" id="montant-erreur" hidden></p><p class="etiquette" style="margin:0">Où va l’argent ?</p><div class="choix">${Object.entries(VERS).map(([id, nom]) => `<button data-a="remis" data-id="${id}"><b>${nom}</b>${{ patron: 'en main propre', coffre: 'à la boutique', banque: 'sur le compte' }[id]}</button>`).join('')}</div>`)
  },
  async remis(d) {
    const montant = montantValide(caisseDu(Date.now(), local.caisse).reste)
    if (!montant) return
    fermer()
    await noter('versement', { id: `v-${unique()}`, boutique: local.caisse, montant, vers: d.id, direct: peut('argent') })
    annoncer(peut('argent') ? `${argent(montant)} remis.` : `${argent(montant)} remis. Le patron doit confirmer.`)
  },
  async recu(d) { const { montant } = app.etat.versements.get(d.id); await noter('versement-recu', { id: d.id }); annoncer(`${argent(montant)} confirmés.`) },

  client(d) {
    const c = app.etat.clients.get(d.id) ?? { nom: '', tel: '', genre: 'normal' }
    local.client = c
    ouvrir(c.id ? esc(c.nom) : 'Un nouveau client', `<label class="champ"><span>Son nom</span><input id="c-nom" autocomplete="off" autocapitalize="words" maxlength="40" value="${esc(c.nom)}"></label><p class="alerte" id="c-erreur" hidden>Écrivez son nom.</p><label class="champ"><span>Son numéro WhatsApp</span><input id="c-tel" type="tel" autocomplete="off" maxlength="20" placeholder="01 …" value="${esc(c.tel)}"></label><label class="champ"><span>Quel prix ?</span><select id="c-genre"><option value="normal">Client, prix détail</option><option value="revendeur" ${c.genre === 'revendeur' ? 'selected' : ''}>Revendeur, prix de gros</option></select></label><button class="b or large" data-a="client-ok">C’est bon</button>`)
  },
  async 'client-ok'() {
    const nom = $('#c-nom').value.trim()
    $('#c-erreur').hidden = nom !== ''
    if (!nom) return
    const d = { id: local.client.id ?? `k-${unique()}`, nom, tel: $('#c-tel').value.trim(), genre: $('#c-genre').value }
    fermer()
    await noter('client', d)
  },
  rappeler(d) { const c = creditsOuverts().find((x) => x.id === d.id); whatsapp(`Bonjour ${c.nom}, c’est ${nomAffiche()}. Il reste ${argent(c.montant - c.paye)} à payer${c.n === 'ancien' ? '' : ` sur votre achat ${c.n}`}. Vous passez quand ? Merci.`, c.tel || app.etat.clients.get(c.client)?.tel) },
  'a-paye'(d) {
    const c = creditsOuverts().find((x) => x.id === d.id)
    local.credit = c
    ouvrir(`${esc(c.nom)} a donné combien ?`, `<p class="doux">Il doit ${argent(c.montant - c.paye)}.</p><label class="champ"><span>Montant reçu</span><input id="montant" class="gros-montant" inputmode="numeric" autocomplete="off" value="${nombre(c.montant - c.paye)}"></label><p class="alerte" id="montant-erreur" hidden></p><div class="choix"><button data-a="regle" data-id="especes"><b>Espèces</b>dans la caisse</button><button data-a="regle" data-id="momo"><b>MoMo</b>sur le numéro du patron</button></div>`)
  },
  async regle(d) {
    const { id, nom, montant: total, paye } = local.credit
    const montant = montantValide(total - paye)
    if (!montant) return
    fermer()
    await noter('regle', { credit: id, montant, mode: d.id })
    annoncer(montant === total - paye ? `${nom} ne doit plus rien.` : `${nom} doit encore ${argent(total - paye - montant)}.`)
  },

  pdf: () => sortirPdf(FEUILLES[local.feuille], jourDe(local.jour)),
  partager: () => partagerPdf(FEUILLES[local.feuille], jourDe(local.jour)),

  /* ---------- produits, prix, fichier ---------- */
  'prix-produit'(d) {
    const p = produitDe(d.id)
    local.produit = p.id
    const { grande } = p
    const avant = app.etat.reglages.avant.includes(p.id)
    const champ = (cle, a, nom) => `<label><span>${nom}</span><input data-cle="${cle}" data-article="${esc(a.id)}" inputmode="decimal" autocomplete="off" value="${a[cle] === null ? '' : cle === 'contenance' ? ecrireNombre(a[cle]) : nombre(a[cle])}" ${cle !== 'contenance' && a.exemple && a[cle] !== null ? 'class="exemple"' : ''}></label>`
    ouvrir(p.nom, `${choisirPhoto('photo-produit', { photo: p.photo, bouton: 'Changer la photo' })}${p.ajoute ? `<label class="champ"><span>Son nom</span><input id="p-nom" autocomplete="off" maxlength="50" value="${esc(p.nom)}"></label>` : ''}<label class="coche"><input type="checkbox" id="p-vendu" ${p.vendu ? 'checked' : ''}><span>Nous le vendons</span></label><label class="coche"><input type="checkbox" id="p-avant" ${avant ? 'checked' : ''}><span>Le montrer dans « Les plus demandés » du site</span></label>
      ${articlesVendus(p).some((a) => a.exemple) ? '<p class="doux petit">En gris : prix d’exemple. Écrivez le vôtre à la place.</p>' : ''}<div class="prix-articles">${p.articles.filter((a) => a.vendu).map((a) => `<fieldset><legend>${a.taille || 'Prix'}</legend>${champ('detail', a, `Détail, ${leLa(unitesDe(a)[0])}`)}${grande ? `${champ('contenance', a, `Combien de ${unitesDe({ ...a, contenance: null })[0].pluriel} dans ${/^(botte|boîte|palette)$/.test(grande) ? 'une' : 'un'} ${grande} ?`)}${champ('gros', a, `Gros, ${leLa({ nom: grande })}`)}` : ''}${a.taille && articlesVendus(p).length > 1 ? `<button class="lien" data-a="enlever-taille" data-id="${esc(a.id)}">Enlever ${esc(a.taille)}</button>` : ''}</fieldset>`).join('')}</div><button class="b large" data-a="ajouter-taille">${icone('plus')}Ajouter une taille</button><p class="alerte" id="prix-erreur" role="alert" hidden></p><button class="b or large" data-a="prix-ok">Garder</button>`)
  },
  async 'prix-ok'() {
    const p = produitDe(local.produit)
    const changes = new Map()
    for (const c of $$('.prix-articles input')) {
      const a = articleDe(c.dataset.article)
      const cle = c.dataset.cle
      const texte = c.value.trim()
      const v = !texte ? null : cle === 'contenance' ? lireQuantite(texte) : lireMontant(texte) || NaN
      if (texte && !v) { $('#prix-erreur').textContent = 'Écrivez seulement des chiffres.'; $('#prix-erreur').hidden = false; return c.focus() }
      if (v !== a[cle]) changes.set(a.id, { ...changes.get(a.id), [cle]: v })
    }
    const vendu = $('#p-vendu').checked
    const nom = propre($('#p-nom')?.value ?? p.nom) || p.nom
    if (nom !== p.nom && produits.some((x) => x.id !== p.id && sansAccent(x.nom) === sansAccent(nom))) { $('#prix-erreur').textContent = `« ${nom} » est déjà dans la liste.`; $('#prix-erreur').hidden = false; return $('#p-nom').focus() }
    const enAvant = $('#p-avant').checked
    const avant = app.etat.reglages.avant
    fermer()
    if (vendu !== p.vendu || nom !== p.nom) await noter('produit', { p: p.id, champs: { vendu, nom }, dit: nom !== p.nom ? `A changé le nom ${p.nom} : ${nom}` : `${vendu ? 'A remis' : 'A enlevé'} ${nom} ${vendu ? 'dans' : 'de'} la liste` })
    if (enAvant !== avant.includes(p.id)) await noter('reglage', { cle: 'avant', valeur: enAvant ? [...avant, p.id] : avant.filter((x) => x !== p.id), dit: `${enAvant ? 'A mis' : 'A enlevé'} ${p.nom} ${enAvant ? 'dans' : 'de'} « Les plus demandés »` })
    for (const [a, champs] of changes) {
      // changer un seul des deux prix garde l'autre : il n'est plus un exemple, donc le patron l'a vu
      await noter('article', { a, champs })
    }
    annoncer(changes.size || vendu !== p.vendu || nom !== p.nom ? `${nom} : c’est gardé.` : 'Rien n’a changé.')
  },
  'choisir-avant'() {
    const avant = new Set(app.etat.reglages.avant)
    ouvrir('Les plus demandés', `<p class="doux">Cochez ce que vos clients demandent le plus. Ils le verront en premier sur le site.</p><div class="recherche">${icone('loupe')}<label class="cache" for="chercher-produit">Chercher un produit</label><input id="chercher-produit" type="search" autocomplete="off" placeholder="Fer, tôle, pointe…"></div><ul class="choisir a-cocher">${enVente(boutique.eteints).map((p) => `<li data-nom="${esc(sansAccent(`${p.nom} ${p.mots}`))}"><label><input type="checkbox" class="avant" value="${p.id}" ${avant.has(p.id) ? 'checked' : ''}>${photo(p.photo)}<span><b>${p.nom}</b></span></label></li>`).join('')}</ul><button class="b or large bas" data-a="avant-ok">C’est bon</button>`)
  },
  async 'avant-ok'() { const valeur = $$('.avant:checked').map((x) => x.value); fermer(); await noter('reglage', { cle: 'avant', valeur, dit: `A choisi les plus demandés : ${valeur.map((id) => produitDe(id).nom).join(', ') || 'aucun'}` }); annoncer('Le site est à jour.') },
  'donner-fichier'() { donnerFichier(); annoncer('Fichier « catalogue-a-remplir » dans vos téléchargements.') },
  async 'fichier-ok'() { const { lignes } = local.fichier; fermer(); await noter('import', { lignes }); annoncer(`${pluriel(lignes.length, 'ligne gardée', 'lignes gardées')}. La liste est à jour.`) },

  /* ---------- l'équipe et les réglages ---------- */
  async 'qui-ecrit'(d) {
    if (app.etat.reglages.qui === d.id) return
    await noter('reglage', { cle: 'qui', valeur: d.id, dit: d.id === 'vendeurs' ? 'A décidé : chaque vendeur écrit ses ventes' : 'A décidé : la secrétaire écrit toutes les ventes' })
    for (const p of [...app.etat.personnes.values()].filter((x) => x.role === 'vendeur')) await noter('personne', { id: p.id, nom: p.nom, role: p.role, boutique: p.boutique, droits: d.id === 'vendeurs' ? [...new Set(['bon', ...p.droits])] : p.droits.filter((x) => x !== 'bon') })
  },
  regler(d) {
    const p = personne(d.id)
    local.regle = { ...p }
    ouvrir(esc(p.nom), `<label class="champ"><span>Son rôle</span><select id="role">${roles(p.role)}</select></label>${choixDeBoutique('sa-boutique', p.boutique)}
      <div><p class="etiquette">Ce que ${esc(p.nom)} peut faire</p><ul class="droits">${DROITS.map(([id, nom, dit]) => `<li><label><span><b>${nom}</b><small>${dit}</small></span><input type="checkbox" class="droit" data-droit="${id}" ${p.droits.includes(id) ? 'checked' : ''}></label></li>`).join('')}</ul></div>
      <button class="b large ${p.actif ? 'rouge' : ''}" data-a="bloquer">${p.actif ? 'Bloquer son compte' : 'Ouvrir son compte'}</button><button class="b or large" data-a="regler-fini">C’est bon</button>`)
  },
  async bloquer() { const p = local.regle; fermer(); await noter('personne', { ...p, actif: !p.actif, dit: `${p.actif ? 'A bloqué' : 'A ouvert'} le compte de ${p.nom}` }); annoncer(`Le compte de ${p.nom} est ${p.actif ? 'bloqué' : 'ouvert'}.`) },
  async 'regler-fini'() { const p = { ...local.regle, role: $('#role').value, boutique: $('#sa-boutique')?.value ?? local.regle.boutique, droits: $$('.droit:checked').map((x) => x.dataset.droit) }; fermer(); await noter('personne', { ...p, dit: `A changé ce que ${p.nom} peut faire` }) },
  ajouter: () => ouvrir('Ajouter quelqu’un', `<label class="champ"><span>Son nom</span><input id="nouveau-nom" autocomplete="off" autocapitalize="words" maxlength="30"></label><p class="alerte" id="nouveau-erreur" hidden>Écrivez son nom.</p><label class="champ"><span>Son rôle</span><select id="nouveau-role">${roles('vendeur')}</select></label>${choixDeBoutique('nouvelle-boutique', boutiqueActive())}<button class="b or large" data-a="ajouter-ok">Créer son compte</button>`),
  async 'ajouter-ok'() {
    const nom = $('#nouveau-nom').value.trim()
    $('#nouveau-erreur').hidden = nom !== ''
    if (!nom) return
    const role = $('#nouveau-role').value
    const d = { id: `p-${unique()}`, nom, role, boutique: $('#nouvelle-boutique')?.value ?? boutiqueActive(), droits: droitsDuRole(role), actif: role !== 'gardien', dit: `A créé le compte de ${nom}, ${ROLES[role].nom.toLowerCase()}` }
    fermer()
    await noter('personne', d)
  },
  'sans-exemple': () => ouvrir('Enlever les exemples ?', '<p>Les ventes, l’argent et le stock d’exemple s’en vont. Vos prix, votre équipe et vos comptages restent. Il faut internet pour le faire.</p><div class="rang"><button class="b" data-a="fermer">Non</button><button class="b rouge" data-a="sans-exemple-oui">Oui, enlever</button></div>'),
  async 'sans-exemple-oui'() { fermer(); await serveur.sansExemple(); await noter('reglage', { cle: 'exemples', valeur: false, dit: 'A enlevé les exemples' }); annoncer('Les exemples sont enlevés. Vous commencez à zéro.') },
  async 'effacer-oui'() { await toutEffacer(); location.reload() },
})

/* ---------- ce qu'on écrit ---------- */
async function garderCompte(ligne) {
  const a = articleDe(ligne.dataset.article)
  const champs = $$('input', ligne)
  const lus = champs.map((c) => (c.value.trim() ? lireCompte(c.value) : undefined))
  if (lus.every((x) => x === undefined)) return
  const dit = $('small', ligne)
  if (lus.some((x) => x === null)) { dit.textContent = 'Écrivez un nombre, par exemple 3 ou 2,5.'; return ligne.classList.add('faux') }
  const q = ensemble(champs.reduce((s, c, i) => s + (lus[i] ?? 0) * (unitesDe(a)[Number(c.dataset.u)].facteur), 0))
  const c = caseDe(local.lieu, a.id)
  if (c.compte && c.q === q) return
  // l'écran ne se redessine pas : on est peut-être déjà dans la case suivante
  local.sansRedessin = true
  await noter('compte', { lieu: local.lieu, lignes: [{ a: a.id, q }] })
  local.sansRedessin = false
  const neuf = document.createElement('div')
  neuf.innerHTML = ligneCompte(a)
  if (!ligne.isConnected) return
  ligne.className = neuf.firstChild.className
  dit.innerHTML = $('small', neuf).innerHTML
  const { faits, total } = progresComptage(local.lieu, local.rayonCompte)
  if ($('#avance-rayon')) $('#avance-rayon').textContent = `${faits} sur ${total} comptés, ${local.lieu === 'cour' ? 'dans la cour' : 'à la boutique'}`
}
document.addEventListener('focusout', (e) => {
  const ligne = e.target.closest?.('.ligne-compte')
  if (ligne && !ligne.contains(e.relatedTarget)) garderCompte(ligne)
})
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || !e.target.matches('.ligne-compte input')) return
  const tous = $$('.ligne-compte input')
  const suivant = tous[tous.indexOf(e.target) + 1]
  if (suivant) suivant.focus(); else e.target.blur()
})
let attenteRecherche
document.addEventListener('input', (e) => {
  const c = e.target
  if (c.id === 'chercher-produit') { const mots = sansAccent(c.value.trim()).split(/\s+/); $$('.choisir li').forEach((l) => { l.hidden = !mots.every((m) => l.dataset.nom.includes(m)) }) }
  else if (c.id === 'recherche') { local.texte = c.value.trim(); local.combien = 24; clearTimeout(attenteRecherche); attenteRecherche = setTimeout(dessinerListe, 90) }
  else if (c.id === 'liste-ecrite') { local.ecrite = c.value; lireEcrite() }
  else if (c.id === 'chercher-vente') { local.texteVente = c.value.trim(); dessinerVentes() }
  else if (c.classList.contains('client')) { local.panier.client = c.value; const connu = [...app.etat.clients.values()].find((x) => x.nom === c.value); local.panier.cid = connu?.id ?? null; if (connu && connu.genre !== local.panier.prix) GESTES['genre-client']({ id: connu.genre }) }
  else if (c.classList.contains('ou-livrer')) local.panier.ou = c.value
  else if (c.matches('.gros-montant, #plafond, .prix-caisse')) {
    const n = c.value.replace(/\D/g, '')
    c.value = n ? nombre(Number(n)) : ''
    if ($('#montant-erreur')) $('#montant-erreur').hidden = true
    delete c.dataset.exemple
    if (c.classList.contains('prix-caisse')) local.encaisse.lignes[Number(c.dataset.i)].pu = Number(n) || null
    if (c.classList.contains('prix-caisse') || c.id === 'donne-par-client') suivreCaisse()
  }
})
async function lireFichier(fichier) {
  const r = comprendre(lireTexte(await fichier.arrayBuffer()))
  local.fichier = r
  const { prix, contenances, stocks, nouveaux, retires } = r.bilan
  const dit = [[prix, 'prix', 'prix'], [contenances, 'contenance', 'contenances'], [stocks, 'stock compté', 'stocks comptés'], [nouveaux, 'nouveau produit', 'nouveaux produits'], [retires, 'ligne que vous ne vendez pas', 'lignes que vous ne vendez pas']].filter(([n]) => n)
  ouvrir('Ce que j’ai lu', `<p>${esc(fichier.name)} : ${pluriel(r.lues, 'ligne lue', 'lignes lues')}.</p>${dit.length ? `<ul class="bilan">${dit.map(([n, un, des]) => `<li>${icone('coche')}${pluriel(n, un, des)}</li>`).join('')}</ul>` : '<p class="doux">Les cases de prix, de stock et de « on le vend » sont vides. Remplissez-les puis redonnez le fichier.</p>'}
    ${r.erreurs.length ? `<div class="alerte"><b>${pluriel(r.erreurs.length, 'ligne à corriger', 'lignes à corriger')}</b><ul>${r.erreurs.slice(0, 12).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${r.erreurs.length > 12 ? `et ${r.erreurs.length - 12} autres.` : ''}</div>` : ''}
    ${r.lignes.length ? '<button class="b or large" data-a="fichier-ok">Mettre dans le logiciel</button>' : ''}<button class="b large" data-a="fermer">Ne rien changer</button>`)
}
document.addEventListener('change', async (e) => {
  const c = e.target
  if (c.classList.contains('donne')) $('#tout-donne').disabled = $$('.donne').some((x) => !x.checked)
  else if (c.id === 'role') { const droits = droitsDuRole(c.value); $$('.droit').forEach((x) => { x.checked = droits.includes(x.dataset.droit) }); local.regle.actif = c.value !== 'gardien' }
  else if (c.id === 'qui') { local.qui = c.value; afficher() }
  else if (c.id === 'plafond') await noter('reglage', { cle: 'plafond', valeur: { [boutiqueActive()]: lireMontant(c.value) } })
  else if (c.id === 'prix-site') await noter('reglage', { cle: 'prixSurLeSite', valeur: c.checked, dit: c.checked ? 'A mis les prix sur le site' : 'A enlevé les prix du site' })
  else if (c.id === 'a-livrer') { local.panier.livraison = c.checked; redessinerPanier() }
  else if (c.id === 'fichier' && c.files[0]) { const f = c.files[0]; c.value = ''; try { await lireFichier(f) } catch (erreur) { console.error('fichier illisible', erreur); annoncer('Ce fichier ne s’ouvre pas. Enregistrez-le en CSV dans Excel.') } }
})
