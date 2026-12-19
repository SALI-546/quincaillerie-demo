// L'état de la boutique se recalcule en relisant toutes les lignes du journal, dans l'ordre.
import { REGLAGES } from '../commun/reglages.js'
import { boutique, lieuDe } from '../commun/identite.js'
import { articleDe, articles, articlesVendus, construireProduits, enBase, enVente, nomLigne, combienEnClair, produitDe } from '../commun/produits.js'
import { argent, ensemble, memeJour } from '../commun/outils.js'

export const DROITS = [
  ['bon', 'Faire une vente', 'Écrire ce que prend le client'],
  ['encaisser', 'Recevoir l’argent', 'Ce que le client paie'],
  ['sortir', 'Donner la marchandise', 'À la boutique ou dans la cour'],
  ['livrer', 'Livrer', 'En tricycle ou en véhicule'],
  ['recevoir', 'Ajouter et compter le stock', 'Quand la marchandise arrive'],
  ['commander', 'Commander', 'Envoyer la liste au fournisseur'],
  ['quantites', 'Voir le stock', 'Ce qui reste'],
  ['credit', 'Vendre à crédit', 'Le client paiera plus tard'],
  ['feuilles', 'Voir les feuilles du jour', 'Ventes, stock, caisse'],
  ['prix', 'Changer les prix', 'Et ajouter des produits'],
  ['argent', 'Voir tout l’argent', 'Caisse, coffre, banque, crédits'],
]
export const ROLES = {
  patron: { nom: 'Patron', droits: DROITS.map(([d]) => d) },
  gerant: { nom: 'Gérant', droits: ['bon', 'encaisser', 'sortir', 'livrer', 'recevoir', 'commander', 'quantites', 'credit', 'feuilles'] },
  secretaire: { nom: 'Secrétaire', droits: ['bon', 'encaisser', 'quantites', 'feuilles'] },
  caisse: { nom: 'Caisse', droits: ['encaisser'] },
  vendeur: { nom: 'Vendeur', droits: ['bon', 'quantites'] },
  magasinier: { nom: 'Magasinier', droits: ['sortir', 'recevoir', 'quantites'] },
  livreur: { nom: 'Livreur', droits: ['livrer'] },
  gardien: { nom: 'Gardien', droits: [] },
}
export const MODES = { especes: 'Espèces', momo: 'MoMo', credit: 'À crédit' }
export const VERS = { patron: 'Au patron', coffre: 'Au coffre', banque: 'À la banque' }
export const MOYENS = { tricycle: 'Tricycle', vehicule: 'Véhicule' }

export const app = { etat: null, journal: null, appareil: 'A', local: { vue: null, panier: null, combien: 24, rayonCompte: null, rayon: null, texte: '', texteVente: '', filtreStock: 'tout', colonne: null, feuille: 'ventes', jour: 'jour', qui: '', lieu: null } }
const { local } = app

const nouvelEtat = () => ({
  personnes: new Map(), clients: new Map(), fournisseurs: new Map(), bons: new Map(), commandes: new Map(), envois: new Map(), versements: new Map(), anciennes: [], credits: [], regles: [], mouvements: [], stock: {}, brouillon: {}, evenements: [],
  reglages: { qui: 'vendeurs', plafond: { gas: 100000, kandi: 100000 }, avant: [], prixSurLeSite: REGLAGES.prixSurLeSite, exemples: true },
})
// ce qui crée une chose passe avant ce qui la change : l'horloge de deux téléphones n'est jamais la même
const CREE = new Set(['personne', 'client', 'fournisseur', 'bon', 'demande', 'commande', 'envoi', 'versement', 'reglage'])
const FIXES = new Set(['personne', 'fournisseur'])
export const ferme = (id) => !boutique.lieux.some((b) => b.id === id)

export function rejouer(lignes) {
  const etat = nouvelEtat()
  const triees = [...lignes].sort((x, y) => x.t - y.t || (x.id < y.id ? -1 : 1))
  const sansExemple = triees.some((l) => l.type === 'reglage' && l.d.cle === 'exemples' && l.d.valeur === false)
  const gardees = triees.filter((l) => !(sansExemple && l.id.startsWith('EX-') && !FIXES.has(l.type)) && !(l.d.boutique && l.d.boutique !== 'tout' && ferme(l.d.boutique)) && !(l.d.lieu && ferme(boutiqueDuLieu(l.d.lieu))) && !(l.type === 'envoi' && (ferme(boutiqueDuLieu(l.d.de)) || ferme(boutiqueDuLieu(l.d.vers)))))
  construireProduits(gardees.filter((l) => ['produit', 'article', 'import'].includes(l.type)))
  for (const l of gardees) if (CREE.has(l.type)) REJOUE[l.type]?.(etat, l)
  for (const l of gardees) (CREE.has(l.type) ? ENSUITE : REJOUE)[l.type]?.(etat, l)
  app.etat = etat
}
const dire = (etat, l, ic, texte, boutiqueDe) => etat.evenements.push({ t: l.t, qui: l.qui, ic, texte, boutique: boutiqueDe ?? l.d.boutique ?? null })
function bouger(etat, l, lieu, a, q, texte) {
  if (!articleDe(a)) return
  const case_ = ((etat.stock[lieu] ??= {})[a] ??= { q: 0, compte: false })
  case_.q = ensemble(case_.q + q)
  etat.mouvements.push({ t: l.t, qui: l.qui, lieu, a, q, texte, apres: case_.q, compte: case_.compte })
}
const lire = (carte, cle) => carte.get(cle) ?? null

// ce qu'une création change au stock et aux brouillons se rejoue à son heure, entre les comptages
const ENSUITE = {
  envoi(etat, l) { for (const x of l.d.lignes) bouger(etat, l, l.d.de, x.a, -enBase(x), `Envoi ${l.d.n} vers ${lieuNu(l.d.vers)}`) },
  commande(etat, l) { for (const x of l.d.lignes) delete etat.brouillon[`${l.d.boutique}|${x.a}`] },
}
const REJOUE = {
  personne(etat, l) { const p = etat.personnes.get(l.d.id); etat.personnes.set(l.d.id, { actif: true, boutique: 'gas', droits: [], ...p, ...l.d }); if (l.d.dit) dire(etat, l, 'gens', l.d.dit, 'tout') },
  client(etat, l) { etat.clients.set(l.d.id, { tel: '', genre: 'normal', ...etat.clients.get(l.d.id), ...l.d }) },
  fournisseur(etat, l) { etat.fournisseurs.set(l.d.id, { tel: '', ...etat.fournisseurs.get(l.d.id), ...l.d }) },
  reglage(etat, l) { if (l.d.cle === 'plafond') etat.reglages.plafond = { ...etat.reglages.plafond, ...l.d.valeur }; else etat.reglages[l.d.cle] = l.d.valeur; if (l.d.dit) dire(etat, l, 'reglage', l.d.dit, 'tout') },
  bon(etat, l) {
    const lignes = l.d.lignes.filter((x) => articleDe(x.a))
    etat.bons.set(l.d.n, { genre: 'normal', tel: '', ou: '', livraison: false, ...l.d, lignes, fait: [l.qui, l.t], paye: null, donnes: {}, route: null, livre: null, annule: null, repondu: null, doubles: [], avances: [] })
    dire(etat, l, 'bon', `A écrit ${l.d.devis ? 'le devis' : 'la vente'} ${l.d.n} pour ${l.d.client}`)
  },
  // une liste venue du site : une vente sans prix, que la boutique complète
  demande(etat, l) {
    REJOUE.bon({ ...etat, evenements: [] }, { ...l, d: { ...l.d, lignes: l.d.lignes.map((x) => ({ ...x, lieu: lieuParDefaut(x.a, l.d.boutique), pu: null })) } })
    dire(etat, l, 'panier', `Liste reçue de ${l.d.client}, vente ${l.d.n}`)
  },
  prix(etat, l) { const b = lire(etat.bons, l.d.n); if (!b || b.paye || b.avances.length) return; b.lignes = l.d.lignes.filter((x) => articleDe(x.a)); b.genre = l.d.genre ?? b.genre; if (l.d.devis) b.repondu = [l.qui, l.t]; dire(etat, l, 'bon', l.d.devis ? `A envoyé le devis ${b.n} à ${b.client}` : `A mis les prix sur la vente ${b.n}`, b.boutique) },
  // le client qui construit paie petit à petit : le prix ne bouge plus, et la vente est payée quand la dernière somme arrive
  avance(etat, l) {
    const b = lire(etat.bons, l.d.n)
    if (!b) return
    if (b.paye) { b.doubles.push({ qui: l.qui, t: l.t, montant: l.d.montant, mode: l.d.mode }); return dire(etat, l, 'alerte', `Attention : ${argent(l.d.montant)} reçus sur la vente ${b.n}, déjà toute payée`, b.boutique) }
    if (b.annule) { b.annule = null; dire(etat, l, 'alerte', `Attention : la vente ${b.n} a été annulée, mais le client a donné ${argent(l.d.montant)}`, b.boutique) }
    b.avances.push({ montant: l.d.montant, mode: l.d.mode, qui: l.qui, t: l.t })
    dire(etat, l, 'argent', `A reçu ${argent(l.d.montant)} en ${l.d.mode === 'momo' ? 'MoMo' : 'espèces'} de ${b.client}, une partie de la vente ${b.n}`, b.boutique)
    const reste = totalBon(b) - dejaDonne(b)
    if (reste < 0) dire(etat, l, 'alerte', `Attention : ${b.client} a donné ${argent(-reste)} de trop sur la vente ${b.n}`, b.boutique)
    if (reste <= 0) Object.assign(b, { paye: [l.qui, l.t], mode: l.d.mode, montant: totalBon(b), dernier: 0 })
  },
  paye(etat, l) {
    const b = lire(etat.bons, l.d.n)
    if (!b) return
    if (b.paye) { b.doubles.push({ qui: l.qui, t: l.t, montant: l.d.montant, mode: l.d.mode }); return dire(etat, l, 'alerte', `Attention : la vente ${b.n} a été encaissée deux fois (${argent(l.d.montant)})`, b.boutique) }
    // annulée sur un téléphone, payée sur l'autre pendant une coupure : l'argent est là, donc la vente revient
    if (b.annule) { b.annule = null; dire(etat, l, 'alerte', `Attention : la vente ${b.n} a été annulée, mais le client l’a payée (${argent(l.d.montant)})`, b.boutique) }
    // « dernier » : l'argent de ce jour-là, sans ce que le client avait déjà donné
    const dernier = Math.max(0, l.d.recu ?? l.d.montant)
    if (dejaDonne(b) + dernier > l.d.montant) dire(etat, l, 'alerte', `Attention : ${b.client} a donné ${argent(dejaDonne(b) + dernier - l.d.montant)} de trop sur la vente ${b.n}`, b.boutique)
    Object.assign(b, { paye: [l.qui, l.t], mode: l.d.mode, montant: l.d.montant, dernier })
    if (l.d.mode === 'credit') etat.credits.push({ id: `c-${b.n}`, nom: b.client, tel: b.tel, client: b.cid ?? null, montant: dernier, paye: 0, t: l.t, par: l.qui, n: b.n, boutique: b.boutique })
    dire(etat, l, l.d.mode === 'credit' ? 'cahier' : 'argent', l.d.mode === 'credit' ? `A vendu à crédit à ${b.client} : ${argent(dernier)}, vente ${b.n}` : `A reçu ${argent(dernier)} en ${l.d.mode === 'momo' ? 'MoMo' : 'espèces'}, vente ${b.n}`, b.boutique)
  },
  donne(etat, l) {
    const b = lire(etat.bons, l.d.n)
    if (!b || b.donnes[l.d.ou]) return
    b.donnes[l.d.ou] = [l.qui, l.t]
    for (const x of b.lignes.filter((y) => y.lieu === l.d.ou)) bouger(etat, l, l.d.ou, x.a, -enBase(x), `Vente ${b.n}, ${b.client}`)
    dire(etat, l, 'sortie', `A donné la marchandise de la vente ${b.n} (${lieuEnPhrase(l.d.ou)})`, b.boutique)
  },
  route(etat, l) { const b = lire(etat.bons, l.d.n); if (!b || b.route) return; b.route = [l.qui, l.t]; b.moyen = l.d.moyen; dire(etat, l, 'camion', `Est parti livrer la vente ${b.n} en ${MOYENS[l.d.moyen].toLowerCase()}`, b.boutique) },
  livre(etat, l) { const b = lire(etat.bons, l.d.n); if (!b || b.livre) return; b.livre = [l.qui, l.t]; dire(etat, l, 'coche', `A livré la vente ${b.n} à ${b.client}`, b.boutique) },
  annule(etat, l) { const b = lire(etat.bons, l.d.n); if (!b || b.paye || b.avances.length) return; b.annule = [l.qui, l.t]; dire(etat, l, 'fermer', `A annulé la vente ${b.n} de ${b.client}`, b.boutique) },
  entree(etat, l) { l.d.lignes.forEach((x) => bouger(etat, l, l.d.lieu, x.a, enBase(x), 'Marchandise arrivée')); dire(etat, l, 'plus', `A ajouté au stock (${lieuEnPhrase(l.d.lieu)}) : ${enListe(l.d.lignes)}`, boutiqueDuLieu(l.d.lieu)) },
  compte(etat, l) {
    for (const x of l.d.lignes) {
      if (!articleDe(x.a)) continue
      const case_ = ((etat.stock[l.d.lieu] ??= {})[x.a] ??= { q: 0, compte: false })
      const ecart = ensemble(x.q - case_.q)
      etat.mouvements.push({ t: l.t, qui: l.qui, lieu: l.d.lieu, a: x.a, q: case_.compte ? ecart : 0, texte: case_.compte ? 'Compté de nouveau' : 'Compté la première fois', apres: x.q, compte: true, premier: !case_.compte, comptage: true })
      Object.assign(case_, { q: x.q, compte: true })
    }
    if (!l.d.muet) dire(etat, l, 'compter', l.d.lignes.length === 1 && articleDe(l.d.lignes[0].a) ? `A compté ${nomLigne(l.d.lignes[0])} (${lieuEnPhrase(l.d.lieu)})` : `A compté ${l.d.lignes.length} produits (${lieuEnPhrase(l.d.lieu)})`, boutiqueDuLieu(l.d.lieu))
  },
  // un fichier rempli peut porter des quantités : elles valent un comptage
  import(etat, l) {
    for (const lieu of LIEUX()) { const lignes = l.d.lignes.filter((x) => x.stock?.[lieu] !== undefined && x.a).map((x) => ({ a: x.a, q: x.stock[lieu] })); if (lignes.length) REJOUE.compte(etat, { ...l, d: { lieu, lignes, muet: true } }) }
    dire(etat, l, 'page', l.d.dit ?? `A rempli la liste des produits avec un fichier : ${l.d.lignes.length} lignes`, 'tout')
  },
  produit(etat, l) { const p = produitDe(l.d.p); if (p) dire(etat, l, 'reglage', l.d.dit ?? `A changé ${p.nom}`, 'tout') },
  article(etat, l) { const a = articleDe(l.d.a); if (a) dire(etat, l, 'reglage', `A changé ${a.p.nom}${a.taille ? `, ${a.taille}` : ''}`, 'tout') },
  envoi(etat, l) { etat.envois.set(l.d.n, { ...l.d, fait: [l.qui, l.t], recu: null }); dire(etat, l, 'echange', `A envoyé de ${lieuNu(l.d.de)} vers ${lieuNu(l.d.vers)} : ${enListe(l.d.lignes)}`, 'tout') },
  'envoi-recu'(etat, l) {
    const e = lire(etat.envois, l.d.n)
    if (!e || e.recu) return
    e.recu = { qui: l.qui, t: l.t, q: l.d.q }
    e.lignes.forEach((x, i) => { if (l.d.q[i]) bouger(etat, l, e.vers, x.a, enBase({ ...x, q: l.d.q[i] }), `Envoi ${e.n} de ${lieuNu(e.de)}`) })
    dire(etat, l, 'coche', `A reçu l’envoi ${e.n}${manques(e).length ? `, il manque ${enListe(manques(e))}` : ', rien ne manque'}`, 'tout')
  },
  commande(etat, l) { etat.commandes.set(l.d.n, { ...l.d, qui: l.qui, t: l.t, recu: null }); dire(etat, l, 'camion', `A envoyé la commande ${l.d.n} à ${etat.fournisseurs.get(l.d.f)?.nom ?? 'un fournisseur'}`) },
  'commande-recue'(etat, l) {
    const c = lire(etat.commandes, l.d.n)
    if (!c || c.recu) return
    c.recu = { qui: l.qui, t: l.t, q: l.d.q }
    c.lignes.forEach((x, i) => { if (l.d.q[i]) bouger(etat, l, l.d.ou[i], x.a, enBase({ ...x, q: l.d.q[i] }), `Commande ${c.n}`) })
    dire(etat, l, 'coche', `A reçu la commande ${c.n}${manques(c).length ? `, il manque ${enListe(manques(c))}` : ', rien ne manque'}`, c.boutique)
  },
  'commande-annulee'(etat, l) { const c = lire(etat.commandes, l.d.n); if (!c || c.recu) return; etat.commandes.delete(l.d.n); dire(etat, l, 'fermer', `A annulé la commande ${l.d.n}`, c.boutique) },
  brouillon(etat, l) { etat.brouillon[`${l.d.boutique}|${l.d.a}`] = l.d.q },
  ancienne(etat, l) { etat.anciennes.push({ ...l.d, qui: l.qui, t: l.t }); dire(etat, l, 'page', `A noté une ancienne commande de ${etat.fournisseurs.get(l.d.f)?.nom ?? 'fournisseur'}`, l.d.boutique) },
  versement(etat, l) { etat.versements.set(l.d.id, { ...l.d, de: l.qui, t: l.t, recu: l.d.direct ? l.t : null }); dire(etat, l, 'argent', `A remis ${argent(l.d.montant)} ${VERS[l.d.vers].toLowerCase()}`) },
  'versement-recu'(etat, l) { const v = lire(etat.versements, l.d.id); if (!v || v.recu) return; v.recu = l.t; dire(etat, l, 'coche', `A bien reçu ${argent(v.montant)} de ${nomDe(v.de, etat)}`, v.boutique) },
  regle(etat, l) { const c = etat.credits.find((x) => x.id === l.d.credit); if (!c) return; c.paye += l.d.montant; etat.regles.push({ ...l.d, nom: c.nom, boutique: c.boutique, t: l.t, par: l.qui }); dire(etat, l, 'argent', `${c.nom} a payé ${argent(l.d.montant)} sur son crédit`, c.boutique) },
  'ancien-credit'(etat, l) { etat.credits.push({ paye: 0, ...l.d, t: l.t, par: l.qui }) },
}

/* ---------- qui, et où ---------- */
export const personne = (id, etat = app.etat) => etat.personnes.get(id)
export const nomDe = (id, etat = app.etat) => (id === 'site' ? 'Le site' : (personne(id, etat)?.nom ?? 'Ancien employé'))
export const moi = () => personne(sessionStorage.getItem('demo-moi') ?? '')
export const peut = (...droits) => droits.some((d) => moi()?.droits.includes(d))
export const deuxLieux = () => boutique.lieux.length > 1
const aUneCour = () => !ferme(REGLAGES.cour.boutique)
export const LIEUX = () => [...boutique.lieux.map((b) => b.id), ...(aUneCour() ? ['cour'] : [])]
// « 4 kilos, dans la cour » ; « de la cour vers Kandi »
export const lieuEnPhrase = (id) => (id === 'cour' ? 'dans la cour' : deuxLieux() ? nomLieu(id) : 'à la boutique')
export const lieuNu = (id) => (id === 'cour' ? 'la cour' : deuxLieux() ? nomLieu(id) : 'la boutique')
export const nomLieu = (id) => (id === 'cour' ? 'Dans la cour' : deuxLieux() ? (lieuDe(id)?.nom ?? id) : 'À la boutique')
export function boutiqueDuLieu(lieu) { return lieu === 'cour' ? REGLAGES.cour.boutique : lieu }
export const lieuxDe = (vue) => (vue === 'tout' ? LIEUX() : LIEUX().filter((l) => boutiqueDuLieu(l) === vue))
export const lieuParDefaut = (a, vue) => (articleDe(a)?.p.cour && lieuxDe(vue).includes('cour') ? 'cour' : vue)
export const vue = () => local.vue ?? boutique.lieux[0].id
// pour écrire, il faut une seule boutique ; « les deux » sert à regarder
export const boutiqueActive = () => (vue() === 'tout' ? boutique.lieux[0].id : vue())
export const dansLaVue = (b) => vue() === 'tout' || b === vue() || b === 'tout' || b === null

/* ---------- stock ---------- */
export const caseDe = (lieu, a) => app.etat.stock[lieu]?.[a] ?? { q: 0, compte: false }
export function reste(a, lieux = lieuxDe(vue())) {
  const cases = lieux.map((l) => caseDe(l, a))
  return { q: ensemble(cases.filter((c) => c.compte).reduce((s, c) => s + c.q, 0)), compte: cases.some((c) => c.compte) }
}
const bonsOuverts = () => [...app.etat.bons.values()].filter((b) => !b.annule)
// un devis ne réserve rien tant que le client n'a pas donné d'argent
export const estDevis = (b) => (b.fait[0] === 'site' || Boolean(b.devis)) && !b.paye && !b.avances.length
// ce qui est promis sur une vente pas encore sortie n'est plus à vendre
export const promis = (a, lieu) => ensemble([...bonsOuverts().filter((b) => !estDevis(b)).flatMap((b) => b.lignes.filter((x) => !b.donnes[x.lieu])), ...(local.panier?.genre === 'bon' || local.panier?.genre === 'envoi' ? local.panier.lignes : [])].filter((x) => x.a === a && x.lieu === lieu).reduce((s, x) => s + enBase(x), 0))
export const libre = (a, lieu) => ensemble(caseDe(lieu, a).q - promis(a, lieu))
export const estBas = (a, lieux = lieuxDe(vue())) => { const r = reste(a.id, lieux); return a.seuil !== null && r.compte && r.q <= a.seuil }
const jourMs = 86400000
export const minuit = (jour) => new Date(jour).setHours(0, 0, 0, 0)
export const mouvementsDe = (a, lieux = lieuxDe(vue())) => app.etat.mouvements.filter((m) => m.a === a && lieux.includes(m.lieu)).reverse()
// le stock du matin se relit en remontant les mouvements
export function journeeDe(a, jour = Date.now(), lieux = lieuxDe(vue())) {
  const debut = minuit(jour)
  const fin = debut + jourMs
  const tous = mouvementsDe(a, lieux)
  const duJour = tous.filter((m) => m.t >= debut && m.t < fin && !m.premier)
  const valeurA = (t) => lieux.reduce((s, l) => s + (tous.find((m) => m.lieu === l && m.t < t && m.compte)?.apres ?? 0), 0)
  const somme = (garde) => ensemble(Math.abs(duJour.filter((m) => garde(m.q)).reduce((s, m) => s + m.q, 0)))
  return { matin: ensemble(valeurA(debut)), entre: somme((q) => q > 0), sorti: somme((q) => q < 0), reste: ensemble(valeurA(fin)), compte: tous.some((m) => m.t < fin && m.compte) }
}
export const plein = (a, lieux = lieuxDe(vue())) => Math.max(1, (a.seuil ?? 0) * 2, ...app.etat.mouvements.filter((m) => m.a === a.id && lieux.includes(m.lieu) && m.compte).map((m) => m.apres))
export const articlesEnVente = () => enVente(boutique.eteints).flatMap(articlesVendus)
export const progresComptage = (lieu, rayon = null) => {
  const liste = articlesEnVente().filter((a) => (!rayon || a.p.rayon === rayon) && concerne(a, lieu))
  return { faits: liste.filter((a) => caseDe(lieu, a.id).compte).length, total: liste.length }
}
export const concerne = (a, lieu) => (lieu === 'cour' ? a.p.cour || caseDe('cour', a.id).compte : true)

/* ---------- ventes et caisse ---------- */
export const lieuxDuBon = (b) => [...new Set(b.lignes.map((l) => l.lieu))]
export const toutDonne = (b) => lieuxDuBon(b).every((l) => b.donnes[l])
export const etape = (b) => (!b.paye ? 'payer' : !toutDonne(b) ? 'donner' : b.livraison && !b.livre ? 'livrer' : 'fini')
export const totalBon = (b) => (b.lignes.some((l) => l.pu === null || l.pu === undefined) ? null : Math.round(b.lignes.reduce((s, l) => s + l.pu * l.q, 0)))
export const dejaDonne = (b) => b.avances.reduce((s, x) => s + x.montant, 0)
export const resteAPayer = (b) => (totalBon(b) === null ? null : totalBon(b) - dejaDonne(b))
// chaque somme reçue, avec son jour et sa manière ; un crédit n'est pas de l'argent reçu
export const sommesRecues = (b) => [...b.avances, ...(b.paye && b.dernier > 0 ? [{ montant: b.dernier, mode: b.mode, qui: b.paye[0], t: b.paye[1], fin: true }] : [])]
const toucheAujourdhui = (b) => [b.fait, b.paye, b.livre, ...b.avances.map((x) => [x.qui, x.t]), ...Object.values(b.donnes)].some((x) => x && memeJour(x[1], Date.now()))
// un vendeur ne voit que ses ventes ; les autres voient tout
export const bonsPermis = () => bonsOuverts().filter((b) => dansLaVue(b.boutique) && (peut('encaisser', 'sortir', 'livrer', 'argent') || b.fait[0] === moi()?.id)).sort((x, y) => y.fait[1] - x.fait[1])
export const bonsVisibles = () => bonsPermis().filter((b) => toucheAujourdhui(b) || etape(b) !== 'fini')
export const tousLesBons = () => bonsOuverts().filter((b) => dansLaVue(b.boutique))
export const unBon = (n) => app.etat.bons.get(n)
export const pasAssez = (b, lieu) => b.lignes.filter((l) => l.lieu === lieu && caseDe(lieu, l.a).compte && b.lignes.filter((x) => x.a === l.a && x.lieu === lieu).reduce((s, x) => s + enBase(x), 0) > caseDe(lieu, l.a).q)
export function caisseDu(jour = Date.now(), ou = vue()) {
  const ici = (b) => ou === 'tout' || b === ou
  const sommes = bonsOuverts().filter((b) => ici(b.boutique)).flatMap(sommesRecues).filter((x) => memeJour(x.t, jour))
  const regles = app.etat.regles.filter((r) => memeJour(r.t, jour) && ici(r.boutique))
  const recu = (mode) => sommes.filter((x) => x.mode === mode).reduce((s, x) => s + x.montant, 0) + regles.filter((r) => r.mode === mode).reduce((s, r) => s + r.montant, 0)
  const versements = [...app.etat.versements.values()].filter((v) => memeJour(v.t, jour) && ici(v.boutique))
  const remis = versements.reduce((s, v) => s + v.montant, 0)
  return { especes: recu('especes'), momo: recu('momo'), credit: recu('credit'), remis, reste: recu('especes') - remis }
}
export const plafondDe = (ou = vue()) => (ou === 'tout' ? boutique.lieux.reduce((s, b) => s + app.etat.reglages.plafond[b.id], 0) : app.etat.reglages.plafond[ou])
export const creditsOuverts = () => app.etat.credits.filter((c) => c.paye < c.montant && dansLaVue(c.boutique))
export const doit = () => creditsOuverts().reduce((s, c) => s + c.montant - c.paye, 0)

/* ---------- commandes et envois ---------- */
export const manques = (c) => (c.recu ? c.lignes.map((l, i) => ({ ...l, q: ensemble(l.q - c.recu.q[i]) })).filter((l) => l.q > 0) : [])
export const enListe = (lignes) => lignes.filter((l) => articleDe(l.a)).map((l) => `${nomLigne(l)} : ${combienEnClair(l)}`).join(', ')
export const fournisseurs = () => [...app.etat.fournisseurs.values()]
export const fournisseurDe = (a) => fournisseurs().find((f) => f.rayons.includes(a.p.rayon)) ?? fournisseurs()[0]
export const attendues = () => [...app.etat.commandes.values()].filter((c) => !c.recu && dansLaVue(c.boutique)).sort((x, y) => x.t - y.t)
export const enRoute = (a) => attendues().some((c) => c.lignes.some((l) => l.a === a))
export const envoisAttendus = () => [...app.etat.envois.values()].filter((e) => !e.recu && (vue() === 'tout' || [e.de, e.vers].map(boutiqueDuLieu).includes(vue())))
// de quoi remplir le magasin, compté en grande unité : on commande des cartons, pas des pièces
export function proposition(a) {
  const u = a.contenance ? 1 : 0
  const lieux = lieuxDe(boutiqueActive())
  const voulu = app.etat.brouillon[`${boutiqueActive()}|${a.id}`]
  return { a: a.id, u, q: voulu ?? Math.max(1, Math.ceil((plein(a, lieux) - reste(a.id, lieux).q) / (u ? a.contenance : 1))) }
}
export const aCommander = () => [...articles.values()].filter((a) => a.vendu && a.p.vendu && (app.etat.brouillon[`${boutiqueActive()}|${a.id}`] ?? (estBas(a, lieuxDe(boutiqueActive())) && !enRoute(a.id) ? 1 : 0)) > 0).map(proposition)
