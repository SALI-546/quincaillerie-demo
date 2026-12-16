'use strict'
// Une boutique d'exemple : quinze personnes inventées et deux journées, pour qu'aucun écran ne soit vide.
// Les montants sont des exemples de ce que paient des clients, jamais le prix d'un produit.
const DROITS = [
  ['bon', 'Faire un bon', 'Écrire ce que prend le client'],
  ['encaisser', 'Prendre l’argent', 'Encaisser et remettre la caisse'],
  ['sortir', 'Sortir la marchandise', 'Donner au client ce qui est payé'],
  ['recevoir', 'Ajouter au stock', 'Quand la marchandise arrive'],
  ['commander', 'Commander', 'Envoyer la commande au fournisseur'],
  ['quantites', 'Voir le stock', 'Ce qui reste au magasin'],
  ['credit', 'Accorder un crédit', 'Laisser partir sans être payé'],
  ['feuilles', 'Sortir les feuilles PDF', 'Ventes, stock, caisse'],
  ['argent', 'Voir tout l’argent', 'Caisse, coffre, banque, crédits'],
]
const ROLES = {
  patron: { nom: 'Patron', droits: DROITS.map(([d]) => d) },
  gerant: { nom: 'Gérant', droits: ['bon', 'encaisser', 'sortir', 'recevoir', 'commander', 'quantites', 'credit', 'feuilles'] },
  secretaire: { nom: 'Secrétaire', droits: ['bon', 'encaisser', 'quantites', 'feuilles'] },
  caisse: { nom: 'Caisse', droits: ['encaisser'] },
  vendeur: { nom: 'Vendeur', droits: ['bon', 'quantites'] },
  magasinier: { nom: 'Magasinier', droits: ['sortir', 'recevoir', 'quantites'] },
  livreur: { nom: 'Livreur', droits: ['sortir'] },
  gardien: { nom: 'Gardien', droits: [] },
}
const PERSONNES = [
  ['patron', 'Le patron', 'patron'], ['issa', 'Issa', 'gerant'], ['mariam', 'Mariam', 'secretaire'], ['clarisse', 'Clarisse', 'caisse'],
  ['bio', 'Bio', 'vendeur'], ['fatou', 'Fatou', 'vendeur'], ['seraphin', 'Séraphin', 'vendeur'], ['ganiou', 'Ganiou', 'vendeur'], ['prisca', 'Prisca', 'vendeur'],
  ['yacoubou', 'Yacoubou', 'magasinier'], ['paul', 'Paul', 'magasinier'], ['razak', 'Razak', 'magasinier'],
  ['kader', 'Kader', 'livreur'], ['innocent', 'Innocent', 'livreur'], ['orou', 'Orou', 'gardien'],
]

// des noms neutres : les vrais fournisseurs viendront du patron
const FOURNISSEURS = [
  ['f1', 'Fournisseur quincaillerie', ['visserie', 'outils', 'peinture', 'serrurerie']],
  ['f2', 'Fournisseur eau et électricité', ['plomberie', 'electricite']],
  ['f3', 'Fournisseur fer et ciment', ['toles', 'ciment']],
]

// minutes avant maintenant pour : le bon, la caisse, la sortie (vide : pas encore fait)
const BONS_DU_JOUR = [
  ['Client de passage', 'bio', [['pointes', 0, 5], ['marteau', 0, 1]], 196, ['clarisse', 192, 'especes', 18500], ['yacoubou', 187]],
  ['Awa, électricienne', 'fatou', [['cable', 1, 2], ['interrupteur', 0, 6], ['ampoule', 0, 8]], 171, ['clarisse', 166, 'momo', 96000], ['paul', 158]],
  ['Chantier de Rachidi', 'ganiou', [['tole', 0, 12], ['fer', 0, 15], ['ligature', 0, 4]], 143, ['issa', 139, 'credit', 184000], ['razak', 121]],
  ['Villa de M. Bani', 'prisca', [['peinture', 0, 6], ['rouleau', 0, 2], ['pinceau', 0, 4]], 98, ['clarisse', 93, 'especes', 148000], ['yacoubou', 88]],
  ['Moussa, plombier', 'bio', [['pvc', 1, 6], ['raccord', 0, 10], ['teflon', 0, 4]], 41, ['clarisse', 37, 'especes', 215000], null],
  ['École Les Étoiles', 'fatou', [['disjoncteur', 0, 2], ['multiprise', 0, 5]], 24, ['clarisse', 19, 'momo', 52000], null],
  ['Client de passage', 'seraphin', [['cadenas', 0, 2], ['cylindre', 0, 1]], 11, null, null],
  ['Salami, maçon', 'ganiou', [['brouette', 0, 2], ['pelle', 0, 3], ['truelle', 0, 1]], 5, null, null],
]
// hier : heure du bon, puis cinq minutes par étape
const BONS_D_HIER = [
  ['Client de passage', 'seraphin', [['vis', 1, 2], ['chevilles', 1, 1]], 8.4, ['clarisse', 'especes', 22000], 'paul'],
  ['Chantier de Rachidi', 'bio', [['ciment', 0, 20], ['agglo', 0, 100]], 9.2, ['clarisse', 'momo', 240000], 'razak'],
  ['Codjo, soudeur', 'prisca', [['meuleuse', 0, 1], ['gants', 0, 2]], 10.6, ['clarisse', 'especes', 64000], 'yacoubou'],
  ['Mama Zénabou', 'fatou', [['lavabo', 0, 1], ['robinet', 0, 2], ['mastic', 0, 2]], 12.1, ['clarisse', 'especes', 87500], 'paul'],
  ['Awa, électricienne', 'ganiou', [['cable', 0, 60], ['isolant', 0, 5]], 15.3, ['issa', 'credit', 38500], 'yacoubou'],
  ['Villa de M. Bani', 'prisca', [['wc', 0, 1], ['douche', 0, 1], ['carrelage', 0, 18]], 16.8, ['clarisse', 'especes', 196000], 'razak'],
]

function boutiqueDExemple() {
  const maintenant = Date.now()
  const minuit = new Date().setHours(0, 0, 0, 0)
  const ilya = (min) => Math.max(minuit, maintenant - min * 60000)
  const hier = (h) => minuit - 86400000 + h * 3600000
  const lignes = (l) => l.map(([id, u, q]) => ({ id, u, q }))
  let n = 1041
  const bons = []
  for (const [client, vendeur, l, h, [caisse, mode, montant], magasin] of BONS_D_HIER) {
    bons.push({ n: n++, client, lignes: lignes(l), fait: [vendeur, hier(h)], paye: [caisse, hier(h + 0.08)], mode, montant, sorti: [magasin, hier(h + 0.2)] })
  }
  for (const [client, vendeur, l, t, paye, sorti] of BONS_DU_JOUR) {
    bons.push({ n: n++, client, lignes: lignes(l), fait: [vendeur, ilya(t)], paye: paye && [paye[0], ilya(paye[1])], mode: paye?.[2], montant: paye?.[3], sorti: sorti && [sorti[0], ilya(sorti[1])] })
  }
  const credits = bons.filter((b) => b.mode === 'credit').map((b) => ({ id: `c${b.n}`, nom: b.client, montant: b.montant, paye: 0, t: b.paye[1], par: b.paye[0], n: b.n }))
  credits.push({ id: 'ancien', nom: 'Entreprise Alafia', montant: 310000, paye: 120000, t: hier(10) - 33 * 86400000, par: 'issa', n: 874 })
  const entrees = [['razak', ilya(75), 'ampoule', 1, 2], ['yacoubou', hier(11), 'peinture', 0, 12, 31]]
  // une commande arrivée incomplète, et une encore en route
  const commandes = [
    { n: 31, f: 'f1', t: hier(16) - 2 * 86400000, qui: 'issa', lignes: lignes([['peinture', 0, 15]]), recu: { t: hier(11), qui: 'yacoubou', q: [12] } },
    { n: 32, f: 'f3', t: hier(17), qui: 'issa', lignes: lignes([['fer', 0, 250]]), recu: null },
  ]
  return {
    jour: new Date().toDateString(),
    personnes: PERSONNES.map(([id, nom, role]) => ({ id, nom, role, droits: [...ROLES[role].droits], actif: role !== 'gardien' })),
    qui: 'vendeurs',
    plafond: 300000,
    stock: Object.fromEntries(PRODUITS.map((p) => [p.id, p.stock])),
    bons,
    credits,
    regles: [],
    versements: [
      { id: 'vh', t: hier(18.2), montant: 369500, de: 'clarisse', vers: 'banque', recu: hier(18.5) },
      { id: 'vj', t: ilya(60), montant: 60000, de: 'clarisse', vers: 'patron', recu: null },
    ],
    entrees: entrees.map(([qui, t, id, u, q, commande]) => ({ qui, t, id, u, q, commande })),
    divers: [],
    fournisseurs: FOURNISSEURS.map(([id, nom, rayons]) => ({ id, nom, rayons, tel: '' })),
    commandes,
    brouillon: {},
    moi: null,
    suivant: n,
    commandeSuivante: 33,
  }
}
