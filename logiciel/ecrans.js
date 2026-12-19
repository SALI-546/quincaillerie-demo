// Les écrans du logiciel. Ils lisent l'état et ne le changent jamais : les changements sont dans gestes.js.
import { RAYONS } from '../commun/catalogue.js'
import { REGLAGES } from '../commun/reglages.js'
import { argent, dateLongue, ecrireNombre, esc, majuscule, heure, jourCourt, memeJour, nombre, pluriel, sansAccent } from '../commun/outils.js'
import { boutique, enseigne, icone, logo, nomAffiche, photo, rayonsOuverts } from '../commun/identite.js'
import { articleDe, articlesVendus, chercher, combienEnClair, enBase, enMots, enVente, nomArticle, nomLigne, prixDe, produitDe, produits, unitesDe, venduPar } from '../commun/produits.js'
import { reseau } from '../commun/memoire.js'
import { A_SIGNALER, FEUILLES, jourDe } from './feuilles.js'
import {
  dejaDonne, resteAPayer,
  DROITS, LIEUX, MODES, ROLES, VERS, aCommander, app, articlesEnVente, attendues, bonsPermis, bonsVisibles, estDevis, boutiqueActive, boutiqueDuLieu, caisseDu, caseDe, concerne, creditsOuverts, dansLaVue, deuxLieux, doit, enRoute, envoisAttendus, estBas, etape, fournisseurDe, fournisseurs,
  journeeDe, libre, lieuxDe, lieuxDuBon, manques, moi, nomDe, nomLieu, lieuNu, lieuEnPhrase, personne, peut, plafondDe, plein, progresComptage, reste, totalBon, tousLesBons, vue,
} from './etat.js'

const { local } = app

/* ---------- morceaux ---------- */
export const avatar = (id) => `<span class="avatar role-${personne(id)?.role ?? 'site'}" aria-hidden="true">${id === 'site' ? 'S' : esc(nomDe(id).replace(/^Le /, '')[0].toUpperCase())}</span>`
const part = (a, q, lieux) => `${Math.max(0, Math.min(100, (q / plein(a, lieux)) * 100)).toFixed(1)}%`
// la partie rayée dit d'où on est parti le matin
export const ruban = (a, q, avant = 0, lieux = lieuxDe(vue())) => `<span class="ruban ${a.seuil !== null && q <= a.seuil ? 'bas' : ''}" aria-hidden="true">${avant > q ? `<b style="--l:${part(a, avant, lieux)}"></b>` : ''}<i style="--l:${part(a, q, lieux)}"></i></span>`
export const resteEnMots = (a, lieux) => { const r = reste(a.id, lieux); return r.compte ? enMots(a, r.q) : 'pas encore compté' }
const tete = (titre, actions = '') => `<div class="tete-page"><h1>${titre}</h1>${actions}</div>`
const vide = (texte, plus = '') => `<div class="vide"><p>${texte}</p>${plus}</div>`
const bouton = (geste, texte, classe = '', data = '') => `<button class="b ${classe}" data-a="${geste}" ${data}>${texte}</button>`
const boutonNouveau = () => (peut('bon') ? bouton('nouveau-bon', `${icone('plus')}Faire une vente`, 'or') : '')
const prixBon = (l) => (l.pu === null || l.pu === undefined ? '<span class="manque">prix à mettre</span>' : `<span class="chiffre">${argent(l.pu * l.q)}</span>`)
export const choisirPhoto = (id, texte) => `<div class="photo-a-choisir"><div id="${id}-vue">${photo(texte.photo)}</div><label class="b" for="${id}">${icone('photo')}${texte.bouton}</label><input class="cache" id="${id}" type="file" accept="image/*"></div>`
export const ligneMarchandise = (l, plus = '') => `<li>${photo(articleDe(l.a).p.photo)}<span><b>${esc(nomLigne(l))}</b><small>${combienEnClair(l)}</small></span>${plus}</li>`

const station = (titre, fait, attente) => `<li class="${fait ? 'fait' : ''}"><i>${fait ? icone('coche') : ''}</i><b>${titre}</b><span>${fait ? `${esc(nomDe(fait[0]))}<br>${heure(fait[1])}` : attente}</span></li>`
export function trajet(b) {
  const lieux = lieuxDuBon(b)
  const donnes = lieux.map((l) => station(lieux.length > 1 ? (l === 'cour' ? 'Donné, cour' : 'Donné, boutique') : 'Donné', b.donnes[l], lieux.length > 1 ? 'pas encore' : l === 'cour' ? 'dans la cour' : 'à la boutique'))
  const livre = b.livraison ? [b.livre ? station('Livré', b.livre, '') : b.route ? `<li class="fait route"><i>${icone('camion')}</i><b>En route</b><span>${esc(nomDe(b.route[0]))}<br>${heure(b.route[1])}</span></li>` : station('Livré', null, 'à livrer')] : []
  const stations = [station(b.repondu ? 'Prix donné' : b.fait[0] === 'site' ? 'Demandé' : b.devis ? 'Devis' : 'Écrit', b.repondu ?? b.fait, ''), station(b.mode === 'credit' ? 'À crédit' : 'Payé', b.paye, b.avances.length ? 'une partie' : 'à la caisse'), ...donnes, ...livre]
  return `<ol class="trajet" style="--n:${stations.length}">${stations.join('')}</ol>`
}
function actionBon(b) {
  const e = etape(b)
  if (e === 'payer') {
    const payer = (classe) => (peut('encaisser') ? bouton('encaisser', b.avances.length ? 'Il donne encore de l’argent' : 'Le client paie', classe, `data-id="${b.n}"`) : '')
    if (!estDevis(b)) return payer('or large')
    if (!peut('bon', 'encaisser')) return ''
    return b.repondu ? payer('or large') + bouton('repondre', 'Changer les prix', 'large', `data-id="${b.n}"`) : bouton('repondre', 'Mettre les prix et répondre', 'or large', `data-id="${b.n}"`) + payer('large')
  }
  if (e === 'donner' && peut('sortir')) return lieuxDuBon(b).filter((l) => !b.donnes[l]).map((l) => bouton('sortir', lieuxDuBon(b).length > 1 ? `Donner : ${lieuEnPhrase(l)}` : 'Donner la marchandise', 'or large', `data-id="${b.n}" data-ou="${l}"`)).join('')
  if (e === 'livrer' && peut('livrer', 'sortir')) return b.route ? bouton('livre', 'C’est livré', 'or large', `data-id="${b.n}"`) : bouton('partir', `${icone('camion')}Partir livrer`, 'or large', `data-id="${b.n}"`)
  return ''
}
// un devis de maison a trente lignes : on en montre six, le reste s'ouvre
const VISIBLES = 6
function lignesDuBon(b) {
  const lignes = b.lignes.map((l) => ligneMarchandise(l, peut('bon', 'encaisser', 'argent') ? prixBon(l) : ''))
  const suite = lignes.slice(VISIBLES)
  return `<ul class="marchandise">${lignes.slice(0, suite.length > 1 ? VISIBLES : undefined).join('')}</ul>${suite.length > 1 ? `<details class="suite-lignes"><summary>Voir les ${suite.length} autres produits</summary><ul class="marchandise">${suite.join('')}</ul></details>` : ''}`
}
// la barre montre d'un coup d'œil où en est le client qui paie petit à petit
const petitAPetit = (b) => (b.avances.length && !b.paye && peut('bon', 'encaisser', 'argent') ? `<div class="petit-a-petit"><span class="ruban" aria-hidden="true"><i style="--l:${Math.min(100, (dejaDonne(b) / totalBon(b)) * 100).toFixed(1)}%"></i></span><p><span>Déjà payé <b class="chiffre">${argent(dejaDonne(b))}</b></span><span>Reste <b class="chiffre manque">${argent(resteAPayer(b))}</b></span></p></div>` : '')
export const aussiDemande = (b) => (b.autres?.length ? `<p class="petit autres"><b>Demandé aussi, à voir avec lui :</b> ${b.autres.map(esc).join(', ')}</p>` : '')
export function carteBon(b) {
  const total = totalBon(b)
  return `<article class="bon"><header><h3>${esc(b.client)}</h3><button class="lien petit" data-a="voir-bon" data-id="${b.n}">${estDevis(b) ? 'Devis' : 'Vente'} ${b.n}</button></header>
    ${b.chantier ? `<p class="petit ou">${icone('maison')}Pour : ${esc(b.chantier)}</p>` : ''}${b.plan ? `<p class="petit ou">${icone('page')}Il envoie son plan sur WhatsApp</p>` : ''}
    ${vue() === 'tout' && deuxLieux() ? `<p class="petit ou">${icone('maison')}${esc(nomLieu(b.boutique))}</p>` : ''}${b.livraison ? `<p class="petit livrer">${icone('camion')}À livrer : ${esc(b.ou || 'demander où')}</p>` : ''}
    ${lignesDuBon(b)}${aussiDemande(b)}
    ${peut('bon', 'encaisser', 'argent') ? `<p class="somme-bon"><span>${b.paye ? MODES[b.mode] : b.genre === 'revendeur' ? 'Total, prix revendeur' : 'Total'}</span><b class="chiffre">${b.paye ? argent(b.montant) : total === null ? 'à voir' : argent(total)}</b></p>` : ''}${petitAPetit(b)}
    ${b.doubles.length ? `<p class="alerte">Cette vente a été encaissée deux fois pendant la coupure. Voyez avec ${b.doubles.map((x) => esc(nomDe(x.qui))).join(', ')}.</p>` : ''}${trajet(b)}${actionBon(b)}</article>`
}
// toutes les ventes gardées, même anciennes : par client, numéro, téléphone, produit ou jour
export function ventesTrouvees(texte) {
  const mots = sansAccent(texte).split(/\s+/)
  const trouvees = bonsPermis().filter((b) => { const dit = sansAccent([b.n, b.client, b.chantier, b.tel, jourCourt(b.fait[1]), ...b.lignes.map(nomLigne)].join(' ')); return mots.every((m) => dit.includes(m)) })
  const nom = { payer: 'à payer', donner: 'à donner', livrer: 'à livrer', fini: 'finie' }
  return trouvees.length ? `<p class="doux">${pluriel(trouvees.length, 'vente', 'ventes')}</p><ul class="fil">${trouvees.slice(0, 30).map((b) => `<li>${avatar(b.fait[0])}<span><b>${esc(b.client)}, ${b.n}</b><small>${majuscule(jourCourt(b.fait[1]))} à ${heure(b.fait[1])}, ${nom[etape(b)]}${totalBon(b) === null || !peut('bon', 'encaisser', 'argent') ? '' : `, ${argent(totalBon(b))}`}</small></span><button class="b court" data-a="voir-bon" data-id="${b.n}">Voir</button></li>`).join('')}</ul>${trouvees.length > 30 ? '<p class="doux">Écrivez un mot de plus pour en voir moins.</p>' : ''}` : vide('Aucune vente avec ces mots. Essayez le nom du client ou le numéro.')
}
export const COLONNES = [['payer', 'À payer'], ['donner', 'À donner'], ['livrer', 'À livrer'], ['fini', 'Finies']]
const RIEN = { payer: 'Aucun client à la caisse.', donner: 'Aucune marchandise à donner.', livrer: 'Rien à livrer.', fini: 'Aucune vente finie aujourd’hui.' }
export const enAttente = () => (moi() ? bonsVisibles().filter((b) => ({ payer: peut('encaisser'), donner: peut('sortir'), livrer: peut('livrer'), fini: false })[etape(b)]) : [])
const suiteDesBons = (bons) => `<div class="suite">${COLONNES.map(([id, nom]) => `<a class="pas" href="#bons" data-a="vers-bons" data-id="${id}"><b class="chiffre">${bons.filter((b) => etape(b) === id).length}</b><span>${nom}</span></a>`).join('')}</div>`
const ligneFil = (e) => `<li>${avatar(e.qui)}<span><b>${esc(nomDe(e.qui))}</b><small>${esc(e.texte)}</small></span><time class="chiffre">${heure(e.t)}</time></li>`
const evenementsDu = (jour) => app.etat.evenements.filter((e) => memeJour(e.t, jour) && dansLaVue(e.boutique)).sort((x, y) => y.t - x.t)
const choixJour = () => `<div class="bascule toujours" role="group" aria-label="Jour">${[['jour', 'Aujourd’hui'], ['hier', 'Hier']].map(([id, nom]) => `<button data-a="jour" data-id="${id}" aria-pressed="${local.jour === id}">${nom}</button>`).join('')}</div>`
const puce = (geste, id, nom, actif, classe = '') => `<button class="puce ${classe}" data-a="${geste}" data-id="${id}" aria-pressed="${actif}">${nom}</button>`
const barreRecherche = (id, exemple) => `<div class="recherche">${icone('loupe')}<label class="cache" for="${id}">Chercher un produit</label><input id="${id}" type="search" autocomplete="off" enterkeyhint="search" placeholder="${exemple}" value="${esc(local.texte)}"></div>`

// ce qui attend d'être envoyé, dit avec les mots du comptoir
export function resteAEnvoyer(lignes) {
  const compte = (types) => lignes.filter((l) => types.includes(l.type)).length
  const bons = compte(['bon'])
  const payes = compte(['paye', 'avance', 'regle', 'versement'])
  const autres = lignes.length - bons - payes
  return [bons && pluriel(bons, 'vente', 'ventes'), payes && pluriel(payes, 'paiement', 'paiements'), autres && pluriel(autres, 'autre action', 'autres actions')].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' et $1')
}
export function banniere() {
  const attend = app.journal?.aEnvoyer ?? []
  if (reseau.ouvert) return ''
  return `<div class="coupure" role="status">${icone('coupure')}<p><b>Pas d’internet${attend.length ? ` : ${resteAEnvoyer(attend)} à envoyer` : ''}</b><span>Continuez à travailler. Tout est gardé ici et partira tout seul.</span></p>${reseau.essai ? '<button class="b court" data-a="reseau" data-id="1">Remettre internet</button>' : ''}</div>`
}
// commander et compter se font pour une seule boutique à la fois
const UNE_SEULE = ['commander', 'compter']
export function choixBoutique(ecran) {
  if (!deuxLieux() || moi()?.boutique !== 'tout' || ['nouveau', 'comptes', 'prix', 'reglages'].includes(ecran)) return ''
  const une = UNE_SEULE.includes(ecran)
  const choisie = une ? boutiqueActive() : vue()
  return `<div class="bascule toujours boutiques" role="group" aria-label="Boutique">${[...boutique.lieux.map((b) => [b.id, b.nom]), ...(une ? [] : [['tout', 'Les deux']])].map(([id, nom]) => `<button data-a="boutique" data-id="${id}" aria-pressed="${choisie === id}">${esc(nom)}</button>`).join('')}</div>`
}

/* ---------- stock ---------- */
function carteStock(p, garde) {
  const tous = articlesVendus(p)
  const liste = tous.filter((a) => garde(a) && reste(a.id).compte)
  const attente = tous.filter((a) => !reste(a.id).compte).length
  const ligne = (a) => { const { matin, sorti, reste: q } = journeeDe(a.id); return `<button class="voir" data-a="mouvement" data-id="${a.id}"><span>${a.taille ? `<b>${a.taille}</b>` : ''}${ruban(a, q, matin)}<small class="${estBas(a) ? 'manque' : ''}">Il reste ${enMots(a, q)}${estBas(a) ? (enRoute(a.id) ? ', commandé' : ', à commander') : ''}</small>${sorti ? `<small>Sorti aujourd’hui : ${enMots(a, sorti)}</small>` : ''}</span></button>` }
  return `<article><header>${photo(p.photo)}<h3>${p.nom}</h3></header>${liste.map(ligne).join('')}${attente ? `<p class="petit doux attente">${tous.length === 1 ? 'Pas encore compté' : liste.length ? `${pluriel(attente, 'autre taille', 'autres tailles')} pas encore ${attente > 1 ? 'comptées' : 'comptée'}` : `${pluriel(tous.length, 'taille', 'tailles')}, pas encore ${tous.length > 1 ? 'comptées' : 'comptée'}`}</p>` : ''}</article>`
}
export function listeStock() {
  const f = local.filtreStock
  const garde = { tout: () => true, bas: (a) => estBas(a), baisse: (a) => journeeDe(a.id).sorti > 0, attente: () => true }[f] ?? (() => true)
  const dans = { tout: () => true, bas: (p) => articlesVendus(p).some(garde), baisse: (p) => articlesVendus(p).some(garde), attente: (p) => articlesVendus(p).some((a) => !reste(a.id).compte) }[f] ?? ((p) => p.rayon === f)
  const liste = chercher(enVente(boutique.eteints).filter(dans), local.texte).map((x) => x.p)
  // ce qui est compté d'abord : c'est ce qu'on vient regarder
  liste.sort((x, y) => Number(articlesVendus(y).some((a) => reste(a.id).compte)) - Number(articlesVendus(x).some((a) => reste(a.id).compte)))
  const montres = liste.slice(0, local.combien)
  return (montres.map((p) => carteStock(p, garde)).join('') || vide({ bas: 'Rien à commander. Il reste assez de tout.', baisse: 'Rien n’est encore sorti aujourd’hui.', attente: 'Tout est compté.' }[f] ?? `Aucun produit pour « ${esc(local.texte)} ».`)) + (liste.length > montres.length ? `<button class="b" data-a="voir-plus">Voir les ${liste.length - montres.length} autres produits</button>` : '')
}

/* ---------- le comptoir : choisir des produits pour une vente, un envoi, une arrivée, une ancienne commande ---------- */
export const USAGES = {
  bon: { titre: 'Que prend le client ?', nom: 'La vente', fin: () => (peut('encaisser') ? 'Passer à la caisse' : 'Envoyer à la caisse') },
  envoi: { titre: 'Qu’est-ce qui part ?', nom: 'L’envoi', fin: () => 'Envoyer la marchandise' },
  entree: { titre: 'Qu’est-ce qui est arrivé ?', nom: 'L’arrivée', fin: () => 'Ajouter au stock' },
  ancienne: { titre: 'Qu’y avait-il dans l’ancienne commande ?', nom: 'L’ancienne commande', fin: () => 'Garder l’ancienne commande' },
}
export function listeComptoir() {
  const base = enVente(boutique.eteints).filter((p) => (!local.rayon || p.rayon === local.rayon) && (local.panier.genre !== 'envoi' || articlesVendus(p).some((a) => caseDe(local.panier.de, a.id).compte && libre(a.id, local.panier.de) > 0)))
  const trouves = chercher(base, local.texte)
  const montres = trouves.slice(0, local.combien)
  return (montres.map(({ p, choisies }) => {
    const a = articlesVendus(p).find((x) => choisies.length && choisies.every((v) => x.valeurs.includes(v))) ?? articlesVendus(p)[0]
    const seul = articlesVendus(p).length === 1 || choisies.length
    const prix = local.panier.genre === 'bon' && seul ? prixDe(a, 0, local.panier.prix) : null
    const r = reste(a.id, lieuxDe(boutiqueActive()))
    return `<button data-a="prendre" data-id="${p.id}" data-v="${esc(choisies.join('|'))}">${photo(p.photo)}<b>${p.nom}${choisies.length ? `, ${choisies.join(', ')}` : ''}</b>${prix !== null ? `<small class="chiffre">${argent(prix)} ${unitesDe(a)[0].nom === 'pièce' ? 'la pièce' : `le ${unitesDe(a)[0].nom}`.replace(/^le (barre|feuille|paire|boîte)/, 'la $1')}</small>` : ''}<small class="${seul && estBas(a, lieuxDe(boutiqueActive())) ? 'manque' : ''}">${seul ? (r.compte ? `Il reste ${enMots(a, r.q)}` : 'Pas encore compté') : `${articlesVendus(p).length} tailles`}</small></button>`
  }).join('') || `<div class="vide" style="grid-column:1/-1"><p>Aucun produit pour « ${esc(local.texte)} ».</p></div>`) + (trouves.length > montres.length ? `<button class="b" style="grid-column:1/-1" data-a="voir-plus">Voir les ${trouves.length - montres.length} autres</button>` : '')
}
export const totalPanier = () => local.panier.lignes.reduce((s, l) => s + (l.pu ?? 0) * l.q, 0)
const lignesPanier = () => {
  const p = local.panier
  const plusieurs = lieuxDe(boutiqueActive()).length > 1
  return `<ul class="lignes">${p.lignes.map((l, i) => `<li>${photo(articleDe(l.a).p.photo)}<span><b>${esc(nomLigne(l))}</b><small>${combienEnClair(l)}${p.genre === 'bon' && plusieurs ? `, ${lieuEnPhrase(l.lieu)}` : ''}</small>${l.dit ? `<small class="manque">${esc(l.dit)}</small>` : ''}${p.genre === 'bon' ? tropDemande(l) : ''}${p.genre === 'bon' ? `<button class="prix-ligne" data-a="changer-prix" data-id="${i}">${l.pu === null ? '<span class="manque">Mettre le prix</span>' : `<span class="chiffre">${argent(l.pu * l.q)}</span>`}</button>` : ''}</span><button class="oter" data-a="oter" data-id="${i}" aria-label="Enlever ${esc(nomLigne(l))}">${icone('corbeille')}</button></li>`).join('')}</ul>`
}
// on peut quand même vendre : le patron sait ce qui arrive, mais le vendeur est prévenu
function tropDemande(l) {
  if (!caseDe(l.lieu, l.a).compte || !peut('quantites', 'argent')) return ''
  const dispo = Math.max(0, libre(l.a, l.lieu))
  return dispo < enBase(l) ? `<small class="manque">Il reste seulement : ${enMots(articleDe(l.a), dispo)}</small>` : ''
}
export function panneau() {
  const p = local.panier
  const u = USAGES[p.genre]
  const sansPrix = p.lignes.some((l) => l.pu === null)
  const total = p.genre === 'bon' ? `<p class="somme-bon"><span>Total${sansPrix ? ', sans les prix à mettre' : ''}</span><b class="chiffre">${argent(totalPanier())}</b></p>${p.lignes.some((l) => articleDe(l.a).exemple && l.pu !== null) ? '<p class="doux petit">Prix d’exemple. Le patron met les vrais dans « Produits et prix ».</p>' : ''}` : ''
  const champs = p.genre === 'bon'
    ? `<label class="champ"><span>Le nom du client</span><input class="client" list="clients" autocomplete="off" autocapitalize="words" maxlength="40" placeholder="Client de passage" value="${esc(p.client)}"></label><datalist id="clients">${[...app.etat.clients.values()].map((c) => `<option value="${esc(c.nom)}">`).join('')}</datalist>
      <div class="choix deux-choix"><button data-a="genre-client" data-id="normal" aria-pressed="${p.prix !== 'revendeur'}"><b>Client</b>prix détail</button><button data-a="genre-client" data-id="revendeur" aria-pressed="${p.prix === 'revendeur'}"><b>Revendeur</b>prix de gros</button></div>
      <label class="coche"><input type="checkbox" id="a-livrer" ${p.livraison ? 'checked' : ''}><span>À livrer</span></label>${p.livraison ? `<label class="champ"><span>Livrer où ?</span><input class="ou-livrer" autocomplete="off" maxlength="60" placeholder="Quartier, repère" value="${esc(p.ou)}"></label>` : ''}`
    : p.genre === 'entree' ? `<p class="petit doux">Va dans : ${esc(lieuEnPhrase(p.lieu))}</p>` : p.genre === 'envoi' ? `<p class="petit doux">De ${esc(lieuNu(p.de))} vers ${esc(lieuNu(p.vers))}</p>` : `<p class="petit doux">${esc(app.etat.fournisseurs.get(p.f)?.nom)}, ${dateLongue(p.date)}</p>`
  const ici = deuxLieux() && p.genre === 'bon' ? `<p class="petit ou">${icone('maison')}${esc(nomLieu(boutiqueActive()))}</p>` : ''
  return p.lignes.length ? `${ici}${lignesPanier()}${total}${p.autres?.length ? aussiDemande(p) : ''}${champs}${bouton('finir-panier', u.fin(), 'or large')}${p.genre === 'bon' ? bouton('finir-devis', 'Faire seulement un devis', 'large') : ''}` : `${ici}<p class="doux">Touchez un produit pour l’ajouter.</p>`
}

/* ---------- les écrans ---------- */
export const ECRANS = {
  entrer() {
    const gens = [...app.etat.personnes.values()]
    const lieux = deuxLieux() ? [['tout', 'Tout voir'], ...boutique.lieux.map((b) => [b.id, b.nom])] : [['tout', 'Tout voir'], [boutique.lieux[0].id, 'La boutique']]
    return `<div class="porte-entree">${enseigne('Le logiciel de la boutique')}
      <div><h1>Qui êtes-vous ?</h1><p class="doux">Chacun a son compte, et ne voit que son travail. Dans le vrai logiciel, chacun entre aussi son code secret.</p></div>
      ${lieux.map(([id, nom]) => [nom, gens.filter((p) => p.boutique === id)]).filter(([, l]) => l.length).map(([nom, l]) => `<section class="equipe"><h2>${esc(nom)}</h2><div>${l.map((p) => `<button class="personne" data-a="entrer" data-id="${p.id}" ${p.actif ? '' : 'disabled'}>${avatar(p.id)}<span><b>${esc(p.nom)}</b><small>${p.actif ? ROLES[p.role].nom : 'Pas d’accès'}</small></span></button>`).join('')}</div></section>`).join('')}</div>`
  },

  accueil() {
    const bons = bonsVisibles()
    const prete = aCommander()
    const commande = peut('commander') && prete.length ? `<section class="bloc"><h2>La commande est prête</h2><a class="prete" href="#commander"><span class="vignettes">${prete.slice(0, 5).map((l) => photo(articleDe(l.a).p.photo)).join('')}</span><span><b>${pluriel(prete.length, 'produit presque fini', 'produits presque finis')}</b>Vérifiez et envoyez au fournisseur</span>${icone('fleche')}</a></section>` : ''
    const essai = `<p class="essai"><button class="lien" data-a="reseau" data-id="${reseau.essai ? 1 : 0}">${reseau.essai ? 'Remettre internet' : 'Couper internet pour essayer'}</button></p>`
    if (!peut('argent')) {
      const miens = peut('bon') && !peut('encaisser', 'sortir', 'livrer')
      const liste = miens ? bons : enAttente()
      return `${tete(`Bonjour ${esc(moi().nom)}`, boutonNouveau())}
        ${!peut('bon', 'encaisser', 'sortir', 'livrer') ? vide(moi().role === 'vendeur' ? 'La secrétaire écrit les ventes. Envoyez-lui le client avec ce qu’il veut.' : 'Vous n’avez rien à faire ici pour l’instant. Le patron choisit ce que vous pouvez faire.') : `${suiteDesBons(bons)}
        <section class="bloc"><h2>${miens ? 'Mes ventes' : 'À faire maintenant'}</h2>${liste.length ? `<div class="cartes">${liste.map(carteBon).join('')}</div>` : vide('Rien en attente. Tout est à jour.')}</section>`}${peut('recevoir') ? arrivages() : ''}${commande}${essai}`
    }
    const c = caisseDu()
    const trop = boutique.lieux.filter((b) => dansLaVue(b.id) && caisseDu(Date.now(), b.id).reste > plafondDe(b.id))
    const aConfirmer = [...app.etat.versements.values()].filter((v) => !v.recu && dansLaVue(v.boutique))
    const doubles = tousLesBons().filter((b) => b.doubles.length && memeJour(b.paye[1], Date.now()))
    const baisses = articlesEnVente().map((a) => ({ a, ...journeeDe(a.id) })).filter((x) => x.compte && x.sorti > 0).sort((x, y) => x.reste / plein(x.a) - y.reste / plein(y.a))
    const { faits, total } = LIEUX().filter((l) => lieuxDe(vue()).includes(l)).map((l) => progresComptage(l)).reduce((s, x) => ({ faits: s.faits + x.faits, total: s.total + x.total }), { faits: 0, total: 0 })
    return `${tete('Aujourd’hui', boutonNouveau())}
      ${trop.map((b) => `<div class="trop">${icone('alerte')}<div><b>Trop d’argent dans la caisse${deuxLieux() ? `, ${esc(b.nom)}` : ''}</b><p>${argent(caisseDu(Date.now(), b.id).reste)}. Vous avez dit : pas plus de ${argent(plafondDe(b.id))}.</p></div><button class="b" data-a="remettre" data-id="${b.id}">Remettre l’argent</button></div>`).join('')}
      ${doubles.map((b) => `<div class="confirmer">${icone('alerte')}<p><b>La vente ${b.n} a été encaissée deux fois</b><br><span class="doux">Deux téléphones sans internet. Voyez avec ${esc(nomDe(b.paye[0]))} et ${esc(nomDe(b.doubles[0].qui))}.</span></p></div>`).join('')}
      ${aConfirmer.map((v) => `<div class="confirmer">${avatar(v.de)}<p><b>${esc(nomDe(v.de))} dit avoir remis ${argent(v.montant)} ${VERS[v.vers].toLowerCase()}</b><br><span class="doux">${jourCourt(v.t)} à ${heure(v.t)}</span></p><button class="b or" data-a="recu" data-id="${v.id}">Oui, c’est reçu</button></div>`).join('')}
      <section class="bloc"><h2>Où est l’argent</h2><div class="argent">
        <a href="#argent" class="tuile grande ${trop.length ? 'rouge' : ''}">${vue() === 'tout' && deuxLieux() ? 'Dans les deux caisses' : 'Dans la caisse'}<b class="chiffre">${argent(c.reste)}</b>${vue() === 'tout' && deuxLieux() ? `<span class="petit">${boutique.lieux.map((b) => `${esc(b.nom)} : ${argent(caisseDu(Date.now(), b.id).reste)}`).join('<br>')}</span>` : ''}</a>
        <a href="#argent" class="tuile">Argent remis aujourd’hui<b class="chiffre">${argent(c.remis)}</b></a>
        <a href="#argent" class="tuile">Reçu par MoMo<b class="chiffre">${argent(c.momo)}</b></a>
        <a href="#credits" class="tuile">Les clients vous doivent<b class="chiffre">${argent(doit())}</b></a></div></section>
      <section class="bloc"><h2>Les ventes</h2>${suiteDesBons(bons)}</section>${arrivages()}
      <div class="moities"><section class="bloc"><h2>Ce qui vient de se passer</h2><ul class="fil">${evenementsDu(Date.now()).slice(0, 7).map(ligneFil).join('')}</ul><a class="lien" href="#journal">Voir toute la journée</a></section><div>${commande}
      ${baisses.length ? `<section class="bloc"><h2>Ce qui a baissé aujourd’hui</h2><ul class="baisses">${baisses.slice(0, 4).map(({ a, matin, sorti, reste: q }) => `<li><button data-a="mouvement" data-id="${a.id}">${photo(a.p.photo)}<span><b>${nomArticle(a)}</b>${ruban(a, q, matin)}<small>${enMots(a, sorti)} en moins, il reste ${enMots(a, q)}</small></span></button></li>`).join('')}</ul><a class="lien" href="#stock" data-a="vers-baisse">Voir tout le stock</a></section>` : ''}
      ${faits < total ? `<section class="bloc"><h2>Le stock à compter</h2><a class="prete claire" href="#compter"><span><b>${nombre(total - faits)} produits et tailles pas encore comptés</b>Comptez un rayon par jour, avec le téléphone</span>${icone('fleche')}</a></section>` : ''}</div></div>${essai}`
  },

  bons() {
    const bons = bonsVisibles()
    const pour = { payer: peut('encaisser'), donner: peut('sortir'), livrer: peut('livrer') }
    local.colonne ??= COLONNES.find(([id]) => pour[id] && bons.some((b) => etape(b) === id))?.[0] ?? 'payer'
    const liste = (id) => bons.filter((b) => etape(b) === id)
    return `${tete('Les ventes', boutonNouveau())}
      <div class="recherche retrouver">${icone('loupe')}<label class="cache" for="chercher-vente">Retrouver une vente</label><input id="chercher-vente" type="search" autocomplete="off" enterkeyhint="search" placeholder="Retrouver : client, chantier, numéro" value="${esc(local.texteVente)}"></div><div id="ventes-trouvees"></div>
      <div class="bascule etapes" role="group" aria-label="Étape">${COLONNES.map(([id, nom]) => `<button data-a="colonne" data-id="${id}" aria-pressed="${local.colonne === id}">${nom} <b class="chiffre">${liste(id).length}</b></button>`).join('')}</div>
      <div class="colonnes">${COLONNES.map(([id, nom]) => `<section class="${local.colonne === id ? 'montree' : ''}"><h2>${nom} <span class="chiffre">${liste(id).length}</span></h2>${liste(id).map(carteBon).join('') || vide(RIEN[id])}</section>`).join('')}</div>`
  },

  nouveau() {
    return `${tete(USAGES[local.panier.genre].titre, local.panier.genre === 'bon' ? bouton('liste-ecrite', `${icone('page')}Il a une liste`) : '')}<div class="comptoir"><div>${barreRecherche('recherche', 'Fer de 10, tôle 3 m, pointe 8…')}
      <div class="puces" role="group" aria-label="Rayons">${puce('rayon', '', 'Tout', !local.rayon)}${rayonsOuverts().map((r) => puce('rayon', r.id, r.nom, local.rayon === r.id)).join('')}</div>
      <div class="grille-produits" id="liste"></div></div><aside id="panneau" aria-label="${USAGES[local.panier.genre].nom}"></aside></div>`
  },

  stock() {
    const tous = articlesEnVente()
    const f = (id, nom, classe) => puce('filtre', id, nom, local.filtreStock === id, classe)
    return `${tete('Ce qui reste', peut('recevoir') ? `<a class="b" href="#compter">${icone('compter')}Compter</a>` : '')}${peut('recevoir') ? `<div class="rang actions-stock">${bouton('arrivee-libre', `${icone('plus')}Marchandise arrivée`)}${LIEUX().length > 1 ? bouton('envoyer-ailleurs', `${icone('echange')}Envoyer ailleurs`) : ''}</div>` : ''}${arrivages()}
      ${barreRecherche('recherche', 'Chercher dans le stock')}<div class="puces" role="group" aria-label="Filtrer">${f('tout', 'Tout')}${f('bas', `Presque finis (${tous.filter((a) => estBas(a)).length})`, 'alerte-puce')}${f('baisse', `A baissé (${tous.filter((a) => journeeDe(a.id).sorti > 0).length})`)}${f('attente', `Pas comptés (${tous.filter((a) => !reste(a.id).compte).length})`)}${rayonsOuverts().map((r) => f(r.id, r.nom)).join('')}</div><div class="stock" id="liste"></div>`
  },

  compter() {
    const lieux = lieuxDe(boutiqueActive())
    if (!lieux.includes(local.lieu)) local.lieu = lieux[0]
    const choixLieu = lieux.length > 1 ? `<div class="bascule toujours" role="group" aria-label="Lieu">${lieux.map((l) => `<button data-a="lieu" data-id="${l}" aria-pressed="${local.lieu === l}">${l === 'cour' ? 'La cour' : 'La boutique'}</button>`).join('')}</div>` : ''
    if (!local.rayonCompte) {
      return `${tete('Compter le stock')}<p class="doux">Choisissez un rayon et comptez devant l’étagère. Ce que vous écrivez est gardé tout de suite, même sans internet.</p>${choixLieu}
        <div class="rayons-compte">${rayonsOuverts().map((r) => ({ r, ...progresComptage(local.lieu, r.id) })).filter((x) => x.total).map(({ r, faits, total }) => `<button data-a="rayon-compte" data-id="${r.id}">${photo(r.photo)}<span><b>${r.nom}</b><small>${faits === total ? 'Tout est compté' : `${faits} sur ${total} comptés`}</small><span class="avance"><i style="--l:${((faits / total) * 100).toFixed(0)}%"></i></span></span>${icone(faits === total ? 'coche' : 'fleche')}</button>`).join('')}</div>`
    }
    const rayon = RAYONS.find((r) => r.id === local.rayonCompte)
    const { faits, total } = progresComptage(local.lieu, rayon.id)
    const liste = enVente(boutique.eteints).filter((p) => p.rayon === rayon.id).map((p) => [p, articlesVendus(p).filter((a) => concerne(a, local.lieu))]).filter(([, l]) => l.length)
    return `<button class="lien retour" data-a="rayon-compte" data-id="">${icone('retour')}Les rayons</button>${tete(rayon.nom)}<p class="doux" id="avance-rayon">${faits} sur ${total} comptés, ${local.lieu === 'cour' ? 'dans la cour' : 'à la boutique'}</p>${choixLieu}
      <div class="a-compter">${liste.map(([p, l]) => `<section><header>${photo(p.photo)}<h2>${p.nom}</h2></header>${l.map((a) => ligneCompte(a)).join('')}</section>`).join('')}</div>`
  },

  commander() {
    const lignes = aCommander()
    const groupes = fournisseurs().map((f) => [f, lignes.filter((l) => fournisseurDe(articleDe(l.a)).id === f.id)]).filter(([, l]) => l.length)
    const passees = [...app.etat.commandes.values()].filter((c) => c.recu && dansLaVue(c.boutique)).sort((x, y) => y.recu.t - x.recu.t)
    const anciennes = app.etat.anciennes.filter((x) => dansLaVue(x.boutique)).sort((x, y) => (x.date < y.date ? 1 : -1))
    return `${tete('À commander', bouton('autre-produit', `${icone('plus')}Autre produit`))}
      <p class="doux">Ces produits sont presque finis${deuxLieux() ? ` (${esc(nomLieu(boutiqueActive()))})` : ''}. Changez le nombre si vous voulez, puis envoyez au fournisseur.</p>
      <div class="commandes">${groupes.map(([f, l]) => `<article class="bon"><header><h3>${esc(f.nom)}</h3><button class="lien" data-a="fournisseur" data-id="${f.id}">${f.tel ? esc(f.tel) : 'Mettre son numéro'}</button></header>
        <ul class="a-commander">${l.map((x) => { const a = articleDe(x.a); const u = unitesDe(a)[x.u]; const nom = nomArticle(a); return `<li>${photo(a.p.photo)}<span><b>${nom}</b><small class="${estBas(a) ? 'manque' : ''}">Il reste ${resteEnMots(a, lieuxDe(boutiqueActive()))}</small></span><span class="compteur"><button data-a="moins-un" data-id="${x.a}" aria-label="Moins de ${nom}">${icone('moins')}</button><span><b class="chiffre">${nombre(x.q)}</b>${x.q < 2 ? u.nom : u.pluriel}</span><button data-a="plus-un" data-id="${x.a}" aria-label="Plus de ${nom}">${icone('plus')}</button></span></li>` }).join('')}</ul>
        <div class="rang">${bouton('commander-whatsapp', 'Envoyer sur WhatsApp', 'or', `data-id="${f.id}"`)}${bouton('commander-pdf', 'Envoyer en PDF', '', `data-id="${f.id}"`)}</div></article>`).join('')}</div>
      ${groupes.length ? '' : vide('Rien à commander. Il reste assez de tout ce qui est compté.')}${arrivages()}
      ${passees.length ? `<section class="bloc"><h2>Commandes arrivées</h2><ul class="fil">${passees.map((c) => `<li>${avatar(c.recu.qui)}<span><b>Commande ${c.n}, ${esc(app.etat.fournisseurs.get(c.f)?.nom)}</b><small>Arrivée ${jourCourt(c.recu.t)} à ${heure(c.recu.t)}, comptée par ${esc(nomDe(c.recu.qui))}</small></span>${manques(c).length ? `<span class="manque">Il manque : ${manques(c).map((l) => `${esc(nomLigne(l))}, ${combienEnClair(l)}`).join('. ')}</span>` : `<span class="bien">${icone('coche')}Rien ne manque</span>`}</li>`).join('')}</ul></section>` : ''}
      <section class="bloc"><h2>Les anciennes commandes</h2><p class="doux">Écrivez ici ce que vous avez acheté avant le logiciel, avec les papiers du fournisseur. Le stock ne change pas.</p><div class="rang" style="margin:.75rem 0">${bouton('ancien-bon', `${icone('plus')}Noter une ancienne commande`)}</div>
      ${anciennes.length ? `<ul class="fil">${anciennes.map((x) => `<li>${avatar(x.qui)}<span><b>${esc(app.etat.fournisseurs.get(x.f)?.nom ?? 'Fournisseur')}</b><small>${dateLongue(`${x.date}T12:00`)}<br>${x.lignes.filter((l) => articleDe(l.a)).map((l) => `${esc(nomLigne(l))} : ${combienEnClair(l)}`).join(', ')}</small></span></li>`).join('')}</ul>` : ''}</section>`
  },

  argent() {
    const c = caisseDu()
    const seule = vue() !== 'tout' || !deuxLieux()
    const trop = c.reste - plafondDe()
    const liste = [...app.etat.versements.values()].filter((v) => dansLaVue(v.boutique) && (peut('argent') || v.de === moi().id)).sort((x, y) => y.t - x.t)
    return `${tete('La caisse', c.reste > 0 && seule ? bouton('remettre', 'Remettre l’argent', 'or', `data-id="${boutiqueActive()}"`) : '')}
      <div class="argent"><div class="tuile grande ${trop > 0 ? 'rouge' : ''}">${seule ? 'Il doit y avoir dans la caisse' : 'Il doit y avoir dans les deux caisses'}<b class="chiffre">${argent(c.reste)}</b><span class="petit">${argent(c.especes)} reçus, ${argent(c.remis)} remis</span></div><div class="tuile">MoMo reçu<b class="chiffre">${argent(c.momo)}</b></div>
      ${seule ? (peut('argent') ? `<label class="tuile limite" for="plafond">Pas plus que ça dans la caisse<input id="plafond" inputmode="numeric" autocomplete="off" value="${nombre(plafondDe())}"><span class="petit">Au-dessus, le logiciel vous prévient.</span></label>` : '') : boutique.lieux.map((b) => { const x = caisseDu(Date.now(), b.id); return `<button class="tuile" data-a="boutique" data-id="${b.id}">${esc(b.nom)}<b class="chiffre">${argent(x.reste)}</b><span class="petit">MoMo : ${argent(x.momo)}</span></button>` }).join('')}</div>
      ${trop > 0 && seule ? `<p class="alerte" style="margin-top:.875rem">${argent(trop)} de trop dans la caisse. Remettez l’argent maintenant.</p>` : ''}
      <section class="bloc"><h2>L’argent remis</h2>${liste.length ? `<ul class="fil">${liste.map((v) => `<li>${avatar(v.de)}<span><b>${argent(v.montant)} ${VERS[v.vers].toLowerCase()}</b><small>${esc(nomDe(v.de))}${deuxLieux() ? `, ${esc(nomLieu(v.boutique))}` : ''}, ${jourCourt(v.t)} à ${heure(v.t)}</small></span>${v.recu ? `<span class="bien">${icone('coche')}Reçu à ${heure(v.recu)}</span>` : peut('argent') ? `<button class="b or court" data-a="recu" data-id="${v.id}">C’est reçu</button>` : '<span class="manque">Le patron doit confirmer</span>'}</li>`).join('')}</ul>` : vide('Personne n’a encore remis d’argent.')}</section>`
  },

  clients() {
    const dernier = (c) => [...app.etat.bons.values()].filter((b) => b.cid === c.id && !b.annule).sort((x, y) => y.fait[1] - x.fait[1])[0]
    const liste = [...app.etat.clients.values()].sort((x, y) => x.nom.localeCompare(y.nom, 'fr'))
    return `${tete('Les clients', bouton('client', `${icone('plus')}Ajouter`, 'or', 'data-id=""'))}<p class="doux">Le revendeur a le prix de gros. Le client qui revient peut reprendre la même chose en un bouton.</p>
      <div class="cartes" style="margin-top:.875rem">${liste.map((c) => { const b = dernier(c); const du = creditsOuverts().filter((x) => x.client === c.id).reduce((s, x) => s + x.montant - x.paye, 0); return `<article class="bon"><header><h3>${esc(c.nom)}</h3><button class="lien petit" data-a="client" data-id="${c.id}">Changer</button></header><p class="doux">${c.genre === 'revendeur' ? 'Revendeur, prix de gros' : 'Client, prix détail'}<br>${c.tel ? esc(c.tel) : 'Pas de numéro'}${du && peut('credit', 'argent') ? `<br><span class="manque">Doit ${argent(du)}</span>` : ''}</p>${b ? `<p class="petit">Dernière fois, ${jourCourt(b.fait[1])} : ${b.lignes.map((l) => `${esc(nomLigne(l))} (${combienEnClair(l)})`).join(', ')}</p>` : ''}${peut('bon') ? `<div class="rang">${b ? bouton('meme-chose', 'La même chose', 'or', `data-id="${b.n}"`) : ''}${bouton('nouveau-bon', 'Autre chose', '', `data-id="${c.id}"`)}</div>` : ''}</article>` }).join('')}</div>${liste.length ? '' : vide('Aucun client noté.')}`
  },

  credits() {
    const liste = creditsOuverts().sort((x, y) => x.t - y.t)
    return `${tete('Les crédits')}${peut('argent') ? `<div class="argent"><div class="tuile grande">Les clients vous doivent<b class="chiffre">${argent(doit())}</b></div></div>` : ''}
      <div class="cartes" style="margin-top:.875rem">${liste.map((c) => { const jours = Math.floor((Date.now() - c.t) / 86400000); return `<article class="bon"><header><h3>${esc(c.nom)}</h3><b class="chiffre manque">${argent(c.montant - c.paye)}</b></header><p class="doux">${c.n === 'ancien' ? 'Ancien crédit' : `Vente ${c.n}`}, ${jours < 2 ? `pris ${jourCourt(c.t)}` : `il y a ${pluriel(jours, 'jour', 'jours')}`}<br>Crédit donné par ${esc(nomDe(c.par))}${c.paye ? `<br>Déjà payé : ${argent(c.paye)}` : ''}</p><div class="rang">${bouton('rappeler', 'Lui écrire', '', `data-id="${c.id}"`)}${bouton('a-paye', 'Il a payé', 'or', `data-id="${c.id}"`)}</div></article>` }).join('')}</div>${liste.length ? '' : vide('Personne ne vous doit rien.')}`
  },

  journal() {
    const liste = evenementsDu(jourDe(local.jour)).filter((e) => !local.qui || e.qui === local.qui)
    return `${tete('Qui a fait quoi')}<div class="reglages">${choixJour()}<label class="champ"><span>Qui</span><select id="qui"><option value="">Toute l’équipe</option>${[...app.etat.personnes.values()].filter((p) => p.droits.length).map((p) => `<option value="${p.id}" ${local.qui === p.id ? 'selected' : ''}>${esc(p.nom)}, ${ROLES[p.role].nom.toLowerCase()}</option>`).join('')}</select></label></div>
      <p class="doux" style="margin:.875rem 0 .5rem">${pluriel(liste.length, 'ligne', 'lignes')}. Personne ne peut effacer.</p>${liste.length ? `<ul class="fil">${liste.map(ligneFil).join('')}</ul>` : vide('Rien ce jour-là.')}`
  },

  feuilles() {
    const f = FEUILLES[local.feuille]
    const jour = jourDe(local.jour)
    const c = f.construire(jour)
    return `${tete('Les feuilles du jour')}<div class="puces" role="group" aria-label="Feuille">${Object.entries(FEUILLES).map(([id, x]) => puce('feuille', id, x.nom, local.feuille === id)).join('')}</div>
      <div class="reglages">${choixJour()}<div class="rang">${bouton('pdf', `${icone('telecharger')}Télécharger le PDF`, 'or')}${bouton('partager', 'Envoyer')}</div></div>
      <div class="papier"><header>${logo()}<div><b>${esc(nomAffiche())}</b><span>${esc(vue() === 'tout' && deuxLieux() ? 'Les deux boutiques' : nomLieu(boutiqueActive()))}</span></div><div><b>${f.nom}</b><span>${dateLongue(jour)}</span></div></header>
      <div class="defile" tabindex="0" role="region" aria-label="${f.nom}"><table><thead><tr>${c.colonnes.map((x, i) => `<th class="${c.droite?.includes(i) ? 'd' : ''}">${x}</th>`).join('')}</tr></thead><tbody>${c.lignes.map((l) => l.groupe ? `<tr class="groupe"><th colspan="${c.colonnes.length}" scope="rowgroup">${l.groupe}</th></tr>` : `<tr>${l.map((x, i) => `<td class="${c.droite?.includes(i) ? 'd chiffre' : ''} ${c.unie === i ? 'unie' : ''} ${A_SIGNALER.includes(x) ? 'manque' : ''}">${esc(x).replace(/&#10;|\n/g, '<br>')}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${c.colonnes.length}">${c.vide}</td></tr>`}</tbody></table></div>
      <dl>${c.totaux.map(([nom, v]) => `<div><dt>${nom}</dt><dd class="chiffre">${v}</dd></div>`).join('')}</dl></div>`
  },

  prix() {
    return `${tete('Produits et prix', bouton('ajouter-produit', `${icone('plus')}Ajouter un produit`, 'or'))}<p class="doux">Touchez un produit pour changer son prix, sa photo ou ses tailles, ou pour l’enlever.</p>
      <section class="bloc fichier"><h2>Remplir tout d’un coup</h2><p>Prenez le fichier, remplissez-le dans Excel, puis donnez-le au logiciel. Une case vide ne change rien.</p><div class="rang">${bouton('donner-fichier', `${icone('telecharger')}Prendre le fichier à remplir`)}<label class="b or" for="fichier">${icone('page')}Donner le fichier rempli</label><input class="cache" id="fichier" type="file" accept=".csv,text/csv"></div></section>
      ${barreRecherche('recherche', 'Chercher un produit')}<div class="puces" role="group" aria-label="Rayons">${puce('rayon', '', 'Tout', !local.rayon)}${rayonsOuverts().map((r) => puce('rayon', r.id, r.nom, local.rayon === r.id)).join('')}</div><div class="stock" id="liste"></div>`
  },

  comptes() {
    const gens = [...app.etat.personnes.values()]
    return `${tete('Votre équipe', bouton('ajouter', `${icone('plus')}Ajouter`, 'or'))}
      <section><h2 class="question">Qui écrit les ventes ?</h2><div class="choix deux-choix"><button data-a="qui-ecrit" data-id="vendeurs" aria-pressed="${app.etat.reglages.qui === 'vendeurs'}"><b>Chaque vendeur</b>Il écrit, le client paie à la caisse</button><button data-a="qui-ecrit" data-id="secretaire" aria-pressed="${app.etat.reglages.qui === 'secretaire'}"><b>La secrétaire</b>Elle écrit et elle reçoit l’argent</button></div></section>
      <section class="bloc"><h2>${pluriel(gens.length, 'personne', 'personnes')}</h2><ul class="gens">${gens.map((p) => `<li class="${p.actif ? '' : 'ferme'}">${avatar(p.id)}<span><b>${esc(p.nom)}</b><small>${ROLES[p.role].nom}${deuxLieux() ? `, ${p.boutique === 'tout' ? 'les deux boutiques' : esc(nomLieu(p.boutique))}` : ''}</small></span><p>${!p.actif ? 'Pas d’accès au logiciel' : p.droits.length === DROITS.length ? 'Peut tout faire' : p.droits.map((d) => DROITS.find(([x]) => x === d)[1]).join(', ') || 'Ne peut rien faire'}</p>${p.id === 'patron' ? '<span></span>' : `<button class="b court" data-a="regler" data-id="${p.id}">Changer</button>`}</li>`).join('')}</ul></section>`
  },

  reglages() {
    const r = app.etat.reglages
    const avant = r.avant.map(produitDe).filter((p) => p?.vendu)
    const prix = [...app.etat.personnes.values()].filter((p) => p.actif && p.droits.includes('prix')).map((p) => esc(p.nom))
    return `${tete('Réglages')}
      <section class="bloc carte-reglage"><h2>Les prix et les produits</h2><p>Un prix change, un nouveau produit arrive : vous le faites ici, tout seul, sans nous appeler.</p><p>Peut le faire : <b>${prix.join(', ')}</b>. Les autres ne peuvent pas changer les prix.</p><div class="rang"><a class="b or" href="#prix">Changer les prix</a>${bouton('ajouter-produit', 'Ajouter un produit')}<a class="b" href="#comptes">Donner ce droit à quelqu’un</a></div></section>
      <section class="bloc carte-reglage"><h2>Le site</h2><p>Les plus demandés : ${avant.length ? avant.map((p) => p.nom).join(', ') : 'vous n’avez encore rien choisi. Le site ne met aucun produit en avant.'}</p><div class="rang">${bouton('choisir-avant', 'Choisir les plus demandés')}</div>
        <label class="coche"><input type="checkbox" id="prix-site" ${r.prixSurLeSite ? 'checked' : ''}><span>Montrer les prix sur le site<small>Sinon le site dit « Prix sur WhatsApp ». Un prix d’exemple n’est jamais montré.</small></span></label></section>
      <section class="bloc carte-reglage"><h2>Les boutiques</h2>${boutique.lieux.map((b) => `<p><b>${esc(b.nom)}</b><br>${esc(b.adresse)}<br>${esc(b.heures)}<br>WhatsApp : ${esc(b.tel) || 'à compléter'}</p>`).join('')}${LIEUX().includes('cour') ? `<p class="doux">La cour compte avec : ${esc(nomLieu(REGLAGES.cour.boutique))}. À confirmer.</p>` : ''}<div class="rang"><a class="b" href="../">Changer le nom, le numéro, l’adresse</a></div></section>
      <section class="bloc carte-reglage"><h2>Cet appareil</h2><p>Lettre de l’appareil : <b>${app.appareil}</b>. Ses ventes s’appellent ${app.appareil}-1, ${app.appareil}-2… Deux appareils sans internet ne font donc jamais le même numéro.</p><div class="rang">${bouton('reseau', reseau.essai ? 'Remettre internet' : 'Couper internet pour essayer', '', `data-id="${reseau.essai ? 1 : 0}"`)}<a class="b" href="?appareil=${app.appareil === 'A' ? 'B' : 'A'}" target="_blank" rel="noopener">Ouvrir un deuxième appareil</a></div></section>
      <section class="bloc carte-reglage"><h2>Les exemples</h2><p>${r.exemples ? 'Les ventes, l’argent et le stock que vous voyez sont inventés. Ils repartent à zéro chaque matin, avec vos essais. Vos prix, votre équipe et ce que vous avez compté restent.' : 'Les exemples sont enlevés. Il ne reste que ce que vous avez écrit.'}</p>${r.exemples ? `<div class="rang">${bouton('sans-exemple', 'Enlever les exemples', 'rouge')}</div>` : ''}</section>`
  },
}
export function listePrix() {
  const liste = chercher(produits.filter((p) => !boutique.eteints.includes(p.rayon) && (!local.rayon || p.rayon === local.rayon)), local.texte).map((x) => x.p)
  const montres = liste.slice(0, local.combien)
  const dit = (p) => { const avec = p.articles.filter((a) => a.vendu && a.detail !== null); const vrais = avec.filter((a) => !a.exemple); return !p.vendu ? '<span class="manque">Vous ne le vendez pas</span>' : vrais.length ? pluriel(vrais.length, 'prix mis', 'prix mis') : avec.length ? 'Prix d’exemple' : 'Pas de prix' }
  return (montres.map((p) => `<article><button class="voir avec-photo" data-a="prix-produit" data-id="${p.id}">${photo(p.photo)}<span><b>${p.nom}</b><small>${dit(p)}</small><small>Vendu ${venduPar(p)}${articlesVendus(p).length > 1 ? `, ${articlesVendus(p).length} tailles` : ''}</small></span></button></article>`).join('') || vide(`Aucun produit pour « ${esc(local.texte)} ».`)) + (liste.length > montres.length ? `<button class="b" data-a="voir-plus">Voir les ${liste.length - montres.length} autres produits</button>` : '')
}
export function ligneCompte(a) {
  const c = caseDe(local.lieu, a.id)
  const u = unitesDe(a)
  const [entiers, bout] = !c.compte ? ['', ''] : u[1] ? [Math.floor(c.q / u[1].facteur), ecrireNombre(Math.round((c.q - Math.floor(c.q / u[1].facteur) * u[1].facteur) * 100) / 100)] : ['', ecrireNombre(c.q)]
  const champ = (i, v) => `<label><input data-u="${i}" inputmode="decimal" autocomplete="off" value="${v}"><span>${u[i].pluriel}${u[i].facteur > 1 ? ` de ${nombre(u[i].facteur)}` : ''}</span></label>`
  return `<div class="ligne-compte ${c.compte ? 'fait' : ''}" data-article="${a.id}" role="group" aria-label="${esc(nomArticle(a))}"><b>${a.taille || 'Combien ?'}</b><div>${u[1] ? champ(1, entiers) : ''}${champ(0, bout)}</div><small role="status">${c.compte ? `${icone('coche')}Compté : ${enMots(a, c.q)}` : 'Pas encore compté'}</small></div>`
}

// les arrivées à compter : commandes du fournisseur et marchandise de l'autre boutique
export function arrivages() {
  const commandes = attendues().map((c) => `<article class="bon"><header><h3>${esc(app.etat.fournisseurs.get(c.f)?.nom)}</h3><span class="doux petit">Commande ${c.n}</span></header><ul class="marchandise">${c.lignes.map((l) => ligneMarchandise(l)).join('')}</ul><p class="doux petit">Envoyée ${jourCourt(c.t)} par ${esc(nomDe(c.qui))}</p>${peut('recevoir') ? bouton('arrivee', 'La marchandise est arrivée', 'or large', `data-id="${c.n}"`) : ''}${peut('commander') ? `<button class="lien" data-a="annuler-commande" data-id="${c.n}">Annuler la commande</button>` : ''}</article>`)
  const envois = envoisAttendus().map((e) => `<article class="bon"><header><h3>${esc(majuscule(lieuNu(e.de)))} vers ${esc(lieuNu(e.vers))}</h3><span class="doux petit">Envoi ${e.n}</span></header><ul class="marchandise">${e.lignes.map((l) => ligneMarchandise(l)).join('')}</ul><p class="doux petit">Parti ${jourCourt(e.fait[1])} à ${heure(e.fait[1])}, ${esc(nomDe(e.fait[0]))}</p>${peut('recevoir') && (vue() === 'tout' || boutiqueDuLieu(e.vers) === vue()) ? bouton('envoi-arrive', 'C’est arrivé, je compte', 'or large', `data-id="${e.n}"`) : ''}</article>`)
  return commandes.length + envois.length ? `<section class="bloc attendues"><h2>En route, pas encore arrivé</h2><div class="commandes">${[...envois, ...commandes].join('')}</div></section>` : ''
}

export const MENU = [
  ['accueil', 'Accueil', 'maison', () => true],
  ['bons', 'Ventes', 'bon', () => peut('bon', 'encaisser', 'sortir', 'livrer')],
  ['stock', 'Stock', 'etagere', () => peut('quantites', 'recevoir')],
  ['argent', 'Caisse', 'argent', () => peut('encaisser', 'argent')],
  ['commander', 'Commander', 'camion', () => peut('commander')],
  ['clients', 'Clients', 'gens', () => peut('bon')],
  ['credits', 'Crédits', 'cahier', () => peut('credit', 'argent')],
  ['journal', 'Qui a fait quoi', 'yeux', () => peut('argent')],
  ['feuilles', 'Feuilles du jour', 'page', () => peut('feuilles')],
  ['prix', 'Produits et prix', 'panier', () => peut('prix')],
  ['comptes', 'Équipe', 'gens', () => moi()?.role === 'patron'],
  ['reglages', 'Réglages', 'reglage', () => moi()?.role === 'patron'],
]
export const monMenu = () => MENU.filter(([, , , ouvert]) => moi() && ouvert())
// « nouveau » et « compter » s'ouvrent depuis un autre écran, sans place dans le menu
export function ecranCourant() {
  if (!moi()?.actif) return 'entrer'
  const voulu = location.hash.slice(1) || 'accueil'
  if (voulu === 'nouveau') return local.panier ? voulu : 'accueil'
  if (voulu === 'compter') return peut('recevoir') ? voulu : 'accueil'
  return monMenu().find(([id]) => id === voulu)?.[0] ?? 'accueil'
}
