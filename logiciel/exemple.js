// Deux boutiques d'exemple : des personnes inventées, hier et ce matin, pour qu'aucun écran ne soit vide.
// Tout sort d'ici avec un identifiant « EX- » : le patron peut l'enlever d'un bouton et garder ses vrais réglages.
import { ROLES } from './etat.js'
import { articleDe, prixDe } from '../commun/produits.js'

const PERSONNES = [
  ['patron', 'Le patron', 'patron', 'tout'], ['issa', 'Issa', 'gerant', 'gas'], ['mariam', 'Mariam', 'secretaire', 'gas'], ['clarisse', 'Clarisse', 'caisse', 'gas'],
  ['bio', 'Bio', 'vendeur', 'gas'], ['fatou', 'Fatou', 'vendeur', 'gas'], ['seraphin', 'Séraphin', 'vendeur', 'gas'],
  ['yacoubou', 'Yacoubou', 'magasinier', 'gas'], ['paul', 'Paul', 'magasinier', 'gas'], ['kader', 'Kader', 'livreur', 'gas'], ['orou', 'Orou', 'gardien', 'gas'],
  ['ganiou', 'Ganiou', 'gerant', 'kandi'], ['prisca', 'Prisca', 'caisse', 'kandi'], ['innocent', 'Innocent', 'vendeur', 'kandi'], ['razak', 'Razak', 'magasinier', 'kandi'],
]
// des noms neutres : les vrais fournisseurs viendront du patron
const FOURNISSEURS = [
  ['f1', 'Fournisseur de fer et de tôles', ['fer', 'toiture', 'bois']],
  ['f2', 'Fournisseur de pointes et d’outils', ['fixations', 'outils', 'machines', 'serrures', 'protection', 'divers', 'colles']],
  ['f3', 'Fournisseur eau, électricité et peinture', ['plomberie', 'electricite', 'peinture', 'carrelage']],
]
const CLIENTS = [
  ['k1', 'Rachidi, ferrailleur', '', 'normal'], ['k2', 'Codjo, soudeur', '', 'normal'], ['k3', 'Boutique Alafia', '', 'revendeur'], ['k4', 'École Les Étoiles', '', 'normal'],
]
// ce qui a déjà été compté : [article, quantité en unité de détail]
const COMPTES = {
  cour: [['fer-a-beton:6-mm', 340], ['fer-a-beton:8-mm', 212], ['fer-a-beton:10-mm', 186], ['fer-a-beton:12-mm', 96], ['fer-a-beton:14-mm', 18], ['fer-a-beton:16-mm', 25], ['fil-recuit', 18], ['corniere', 42],
    ['tole-ondulee:0,20-mm/2-m', 130], ['tole-ondulee:0,20-mm/3-m', 264], ['tole-ondulee:0,30-mm/3-m', 88], ['tole-ondulee:0,20-mm/3,6-m', 15], ['tole-bac:verte/0,40-mm/3-m', 74], ['tole-bac:rouge/0,40-mm/3-m', 52], ['tole-coloree:verte/0,30-mm/3-m', 46], ['faitiere:galvanisee', 37], ['faitiere:verte', 8]],
  gas: [['pointes:4-cm', 61], ['pointes:6-cm', 118], ['pointes:8-cm', 143], ['pointes:10-cm', 81], ['pointes:12-cm', 34], ['pointes-tole', 79], ['vis-autoforeuses', 640], ['marteaux', 14], ['truelles', 22], ['pelles', 17], ['brouettes', 5], ['cadenas', 31],
    ['cable:1,5-mm2', 380], ['cable:2,5-mm2', 245], ['interrupteurs:simple', 46], ['tuyau-pvc:32-mm', 28], ['tuyau-pvc:100-mm', 12], ['peinture-eau', 19], ['grillage:1,5-m', 87], ['grillage:2-m', 20], ['barbele', 310]],
  kandi: [['pointes:6-cm', 72], ['pointes:8-cm', 94], ['pointes:10-cm', 41], ['pointes-tole', 22], ['fer-a-beton:8-mm', 45], ['fer-a-beton:10-mm', 60], ['tole-ondulee:0,20-mm/3-m', 40]],
}
// minutes avant maintenant pour : la vente, la caisse, la sortie, le départ, l'arrivée (vide : pas encore fait)
const BONS_DU_JOUR = [
  ['gas', 'Client de passage', null, 'bio', [['pointes:8-cm', 0, 5], ['marteaux', 0, 1]], 196, ['clarisse', 192, 'especes'], { gas: ['yacoubou', 187] }],
  ['gas', 'Rachidi, ferrailleur', 'k1', 'fatou', [['fer-a-beton:10-mm', 0, 36], ['fer-a-beton:6-mm', 1, 2], ['fil-recuit', 0, 4], ['pointes:6-cm', 0, 10]], 143, ['issa', 139, 'credit'], { cour: ['paul', 121], gas: ['yacoubou', 124] }],
  ['gas', 'Boutique Alafia', 'k3', 'bio', [['tole-ondulee:0,20-mm/3-m', 1, 3], ['pointes-tole', 1, 1]], 98, ['clarisse', 93, 'momo'], { cour: ['paul', 80], gas: ['yacoubou', 84] }, 'Marché, boutique Alafia', ['vehicule', 'kader', 70], null],
  ['gas', 'Mama Zénabou', null, 'seraphin', [['tole-bac:verte/0,40-mm/3-m', 0, 14], ['faitiere:verte', 0, 2], ['vis-autoforeuses', 1, 1]], 41, ['clarisse', 37, 'especes'], null, 'Derrière l’école', null, null],
  ['gas', 'École Les Étoiles', 'k4', 'fatou', [['cadenas', 0, 4], ['cable:2,5-mm2', 0, 30]], 11, null, null],
  ['gas', 'Salami, plombier', null, 'bio', [['tuyau-pvc:100-mm', 0, 2], ['tuyau-pvc:32-mm', 0, 6], ['coudes', 0, 12], ['colle-pvc', 0, 1]], 5, null, null],
  ['kandi', 'Client de passage', null, 'innocent', [['pointes:10-cm', 0, 6]], 152, ['prisca', 149, 'especes'], { kandi: ['razak', 146] }],
  ['kandi', 'Aliou, charpentier', null, 'innocent', [['tole-ondulee:0,20-mm/3-m', 0, 16], ['pointes-tole', 0, 3]], 30, ['prisca', 26, 'especes'], null],
]
// hier : heure de la vente, puis cinq minutes par étape
const BONS_D_HIER = [
  ['gas', 'Client de passage', null, 'seraphin', [['cable:1,5-mm2', 0, 25], ['interrupteurs:simple', 0, 3]], 8.4, ['clarisse', 'especes'], { gas: 'paul' }],
  ['gas', 'Codjo, soudeur', 'k2', 'bio', [['corniere', 0, 12], ['fil-recuit', 0, 2]], 10.6, ['clarisse', 'especes'], { cour: 'paul' }],
  ['gas', 'Boutique Alafia', 'k3', 'fatou', [['pointes:8-cm', 1, 2], ['pointes:10-cm', 1, 1]], 12.1, ['clarisse', 'momo'], { gas: 'yacoubou' }],
  ['gas', 'Rachidi, ferrailleur', 'k1', 'fatou', [['fer-a-beton:12-mm', 0, 10], ['fer-a-beton:8-mm', 1, 2]], 15.3, ['clarisse', 'especes'], { cour: 'paul' }],
  ['kandi', 'Aliou, charpentier', null, 'innocent', [['pointes:8-cm', 0, 8], ['pointes-tole', 0, 4]], 11.2, ['prisca', 'especes'], { kandi: 'razak' }],
]
const JOUR = 86400000

export function lignesDExemple() {
  const maintenant = Date.now()
  const minuit = new Date().setHours(0, 0, 0, 0)
  const ilya = (min) => Math.max(minuit + 1000, maintenant - min * 60000)
  const hier = (h) => minuit - JOUR + h * 3600000
  const lignes = []
  const poser = (t, qui, type, d) => lignes.push({ id: `EX-${String(lignes.length).padStart(4, '0')}-${type}`, t, qui, type, d })
  const debut = minuit - 40 * JOUR

  for (const [id, nom, role, boutique] of PERSONNES) poser(debut, 'patron', 'personne', { id, nom, role, boutique, droits: [...ROLES[role].droits], actif: role !== 'gardien' })
  for (const [id, nom, rayons] of FOURNISSEURS) poser(debut, 'patron', 'fournisseur', { id, nom, rayons, tel: '' })
  for (const [id, nom, tel, genre] of CLIENTS) poser(debut, 'patron', 'client', { id, nom, tel, genre })
  for (const [lieu, liste] of Object.entries(COMPTES)) poser(debut + 3600000, lieu === 'kandi' ? 'razak' : 'yacoubou', 'compte', { lieu, lignes: liste.map(([a, q]) => ({ a, q })) })

  let n = 0
  const bon = (boutique, client, cid, vendeur, liste, t, livraison) => {
    n += 1
    const genre = CLIENTS.find(([id]) => id === cid)?.[3] ?? 'normal'
    const marchandise = liste.map(([a, u, q]) => ({ a, u, q, pu: prixDe(articleDe(a), u, genre), lieu: boutique === 'gas' && articleDe(a).p.cour ? 'cour' : boutique }))
    poser(t, vendeur, 'bon', { n: `E-${n}`, boutique, client, cid, tel: '', genre, ou: livraison ?? '', livraison: Boolean(livraison), lignes: marchandise })
    return { n: `E-${n}`, montant: Math.round(marchandise.reduce((s, l) => s + (l.pu ?? 0) * l.q, 0)) }
  }
  for (const [boutique, client, cid, vendeur, liste, h, [caisse, mode], donnes] of BONS_D_HIER) {
    const b = bon(boutique, client, cid, vendeur, liste, hier(h))
    poser(hier(h + 0.08), caisse, 'paye', { n: b.n, mode, montant: b.montant })
    for (const [ou, qui] of Object.entries(donnes)) poser(hier(h + 0.2), qui, 'donne', { n: b.n, ou })
  }
  for (const [boutique, client, cid, vendeur, liste, t, paye, donnes, livraison, route, livre] of BONS_DU_JOUR) {
    const b = bon(boutique, client, cid, vendeur, liste, ilya(t), livraison)
    if (paye) poser(ilya(paye[1]), paye[0], 'paye', { n: b.n, mode: paye[2], montant: b.montant })
    for (const [ou, [qui, quand]] of Object.entries(donnes ?? {})) poser(ilya(quand), qui, 'donne', { n: b.n, ou })
    if (route) poser(ilya(route[2]), route[1], 'route', { n: b.n, moyen: route[0] })
    if (livre) poser(ilya(livre[1]), livre[0], 'livre', { n: b.n })
  }
  // un carreleur paie petit à petit ; un ferrailleur a demandé un devis sur le site
  const petit = bon('gas', 'Bachirou, carreleur', null, 'fatou', [['carreaux-sol', 0, 60], ['faience', 0, 12], ['colle-carrelage', 0, 18], ['croisillons', 0, 7]], hier(9) - 6 * JOUR)
  poser(hier(9.2) - 6 * JOUR, 'clarisse', 'avance', { n: petit.n, montant: 100000, mode: 'especes' })
  poser(hier(13), 'clarisse', 'avance', { n: petit.n, montant: 75000, mode: 'momo' })
  poser(ilya(22), 'site', 'demande', { n: 'S-EXEMP', boutique: 'gas', client: 'Dossou, ferrailleur', tel: '', ou: '', livraison: false, chantier: 'Maison de son client', plan: true, autres: [], lignes: [{ a: 'fer-a-beton:12-mm', u: 0, q: 120 }, { a: 'fer-a-beton:6-mm', u: 1, q: 6 }, { a: 'fil-recuit', u: 0, q: 12 }, { a: 'tole-bac:rouge/0,40-mm/3-m', u: 0, q: 48 }] })
  poser(hier(10) - 33 * JOUR, 'issa', 'ancien-credit', { id: 'c-ancien', nom: 'Entreprise Alafia Bâtiment', tel: '', montant: 310000, paye: 120000, n: 'ancien', boutique: 'gas' })

  // une commande arrivée incomplète, une encore en route, une marchandise partie à Kandi
  poser(hier(16) - 2 * JOUR, 'issa', 'commande', { n: 'CE-1', boutique: 'gas', f: 'f2', lignes: [{ a: 'pointes:6-cm', u: 1, q: 3 }] })
  poser(hier(11), 'yacoubou', 'commande-recue', { n: 'CE-1', q: [2], ou: ['gas'] })
  poser(hier(17), 'issa', 'commande', { n: 'CE-2', boutique: 'gas', f: 'f1', lignes: [{ a: 'fer-a-beton:14-mm', u: 1, q: 10 }, { a: 'tole-ondulee:0,20-mm/3,6-m', u: 1, q: 4 }] })
  poser(ilya(75), 'yacoubou', 'envoi', { n: 'TE-1', de: 'gas', vers: 'kandi', lignes: [{ a: 'pointes-tole', u: 1, q: 1 }] })
  poser(ilya(55), 'razak', 'entree', { lieu: 'kandi', lignes: [{ a: 'pointes:6-cm', u: 1, q: 1 }] })
  poser(hier(9) - 20 * JOUR, 'issa', 'ancienne', { f: 'f1', boutique: 'gas', date: new Date(hier(9) - 60 * JOUR).toLocaleDateString('fr-CA'), lignes: [{ a: 'tole-ondulee:0,20-mm/3-m', u: 1, q: 15 }, { a: 'fer-a-beton:10-mm', u: 1, q: 20 }] })

  poser(hier(18.2), 'clarisse', 'versement', { id: 'v-hier', boutique: 'gas', montant: 100000, vers: 'banque' })
  poser(hier(18.5), 'patron', 'versement-recu', { id: 'v-hier' })
  poser(ilya(60), 'clarisse', 'versement', { id: 'v-jour', boutique: 'gas', montant: 5000, vers: 'patron' })
  return lignes
}

// ce que le patron a réglé reste d'un jour à l'autre ; les essais de vente, non
const DURABLES = new Set(['article', 'import', 'produit', 'reglage', 'personne', 'client', 'fournisseur', 'compte', 'ancienne'])
// une liste envoyée ce matin depuis le site attend que le logiciel s'ouvre : elle reste aussi
export const estDurable = (l) => !l.id.startsWith('EX-') && (DURABLES.has(l.type) || (l.type === 'demande' && l.t >= new Date().setHours(0, 0, 0, 0)))
