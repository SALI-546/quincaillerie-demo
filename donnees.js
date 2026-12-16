// Prix d'exemple, à remplacer par les siens. Repères : prix affichés à Parakou sur amdabtp.com (câble, tuyaux,
// robinet, outils, serrures, fer, ciment) et sur emateriau.ahonankpon.com (pointes 80, vinylique, tôles), décembre 2026.
const RAYONS = [
  { id: 'visserie', mot: 'pointes', nom: 'Pointes et vis', icone: 'vis' },
  { id: 'outils', mot: 'outils', nom: 'Outils', icone: 'marteau' },
  { id: 'plomberie', mot: 'tuyaux', nom: 'Plomberie', icone: 'robinet' },
  { id: 'electricite', mot: 'câble', nom: 'Électricité', icone: 'prise' },
  { id: 'peinture', mot: 'peinture', nom: 'Peinture', icone: 'pinceau' },
  { id: 'serrurerie', mot: 'serrures', nom: 'Serrures', icone: 'cadenas' },
  // éteints au départ : on les allume devant lui s'il en vend
  { id: 'toles', mot: 'tôles', nom: 'Tôles et fer', icone: 'tole', eteint: true },
  { id: 'ciment', mot: 'ciment', nom: 'Ciment', icone: 'sac', eteint: true },
]

// unité : [nom, pluriel, combien d'unités de base, prix de vente]. La première est l'unité de base.
const PIECE = (prix) => ['pièce', 'pièces', 1, prix]
const METRE = (prix) => ['mètre', 'mètres', 1, prix]
const KILO = (prix) => ['kilo', 'kilos', 1, prix]

// id, nom, rayon, unités, stock, magasin plein, seuil d'alerte, prix d'achat de l'unité de base
const PRODUITS = [
  ['pointe80', 'Pointes 80 mm', 'visserie', [KILO(850), ['carton', 'cartons', 25, 20000]], 190, 250, 50, 680],
  ['pointe60', 'Pointes 60 mm', 'visserie', [KILO(900), ['carton', 'cartons', 25, 21000]], 32, 250, 50, 720],
  ['pointetole', 'Pointes à tôle', 'visserie', [KILO(1500), ['carton', 'cartons', 20, 28000]], 64, 100, 20, 1150],
  ['vis40', 'Vis à bois 4 × 40', 'visserie', [PIECE(25), ['boîte', 'boîtes', 200, 4000]], 1460, 2000, 400, 14],
  ['visauto', 'Vis autoforeuses', 'visserie', [PIECE(50), ['boîte', 'boîtes', 100, 4000]], 820, 1000, 200, 29],
  ['boulon12', 'Boulons 12 × 100', 'visserie', [PIECE(250), ['boîte', 'boîtes', 50, 10000]], 230, 300, 50, 150],
  ['cheville8', 'Chevilles 8 mm', 'visserie', [PIECE(25), ['sachet', 'sachets', 100, 1800]], 640, 1000, 200, 12],
  ['ligature', 'Fil de ligature', 'visserie', [KILO(1200), ['rouleau', 'rouleaux', 25, 27000]], 81, 125, 25, 900],

  ['marteau', 'Marteau de menuisier', 'outils', [PIECE(3500)], 14, 20, 4, 2300],
  ['metre5', 'Mètre ruban', 'outils', [PIECE(500)], 22, 30, 6, 300],
  ['pelle', 'Pelle', 'outils', [PIECE(3000)], 17, 24, 5, 2050],
  ['truelle', 'Truelle de maçon', 'outils', [PIECE(1500)], 3, 24, 5, 900],
  ['brouette', 'Brouette', 'outils', [PIECE(28000)], 6, 8, 2, 21500],
  ['niveau', 'Niveau à bulle', 'outils', [PIECE(7000)], 9, 12, 3, 4900],
  ['pince', 'Pince universelle', 'outils', [PIECE(2500)], 11, 15, 4, 1600],
  ['disque', 'Disque à couper 230', 'outils', [PIECE(1500), ['boîte', 'boîtes', 25, 32000]], 88, 125, 25, 980],

  ['pvc100', 'Tuyau PVC 100', 'plomberie', [METRE(1250), ['barre de 4 m', 'barres de 4 m', 4, 4500]], 147, 240, 48, 820],
  ['pvc40', 'Tuyau PVC 40', 'plomberie', [METRE(850), ['barre de 4 m', 'barres de 4 m', 4, 3000]], 204, 300, 60, 540],
  ['coude100', 'Coude PVC 100', 'plomberie', [PIECE(1000)], 46, 60, 12, 600],
  ['te40', 'Té PVC 40', 'plomberie', [PIECE(600)], 38, 60, 12, 340],
  ['collepvc', 'Colle PVC', 'plomberie', [['pot', 'pots', 1, 2500]], 4, 24, 6, 1700],
  ['robinet', 'Robinet d’arrêt 1/2', 'plomberie', [PIECE(2500)], 19, 30, 6, 1650],
  ['vanne', 'Vanne PPR 1/2', 'plomberie', [PIECE(7500)], 10, 16, 4, 5300],
  ['mastic', 'Mastic 280 ml', 'plomberie', [['tube', 'tubes', 1, 3500]], 23, 36, 8, 2400],
  ['flexible', 'Flexible de lavabo', 'plomberie', [PIECE(1500)], 27, 40, 8, 850],
  ['wc', 'WC complet', 'plomberie', [PIECE(65000)], 3, 5, 1, 51000],

  ['cable25', 'Câble électrique 2,5 mm²', 'electricite', [METRE(250), ['rouleau', 'rouleaux', 100, 18000]], 900, 1200, 200, 142],
  ['cable15', 'Câble électrique 1,5 mm²', 'electricite', [METRE(150), ['rouleau', 'rouleaux', 100, 11000]], 465, 1200, 200, 86],
  ['gaine20', 'Gaine électrique 20 mm', 'electricite', [METRE(250), ['rouleau', 'rouleaux', 100, 18000]], 310, 500, 100, 142],
  ['inter', 'Interrupteur', 'electricite', [PIECE(1000), ['boîte', 'boîtes', 10, 9000]], 54, 80, 20, 620],
  ['prise', 'Prise de courant', 'electricite', [PIECE(1000), ['boîte', 'boîtes', 10, 9000]], 47, 80, 20, 640],
  ['douille', 'Douille', 'electricite', [PIECE(500)], 58, 80, 20, 290],
  ['led9', 'Ampoule LED 9 W', 'electricite', [PIECE(1000), ['carton', 'cartons', 50, 42000]], 136, 200, 50, 640],
  ['disj25', 'Disjoncteur différentiel 25 A', 'electricite', [PIECE(6000)], 12, 20, 4, 4300],
  ['isolant', 'Ruban isolant', 'electricite', [PIECE(300), ['paquet', 'paquets', 10, 2500]], 15, 100, 20, 160],

  ['vinylique', 'Peinture vinylique 25 kg', 'peinture', [['seau', 'seaux', 1, 28000]], 18, 30, 6, 22500],
  ['huile4', 'Peinture à huile 4 L', 'peinture', [['pot', 'pots', 1, 7200]], 33, 48, 10, 5300],
  ['diluant', 'Diluant', 'peinture', [['litre', 'litres', 1, 1500], ['bidon', 'bidons', 20, 26000]], 72, 100, 20, 1020],
  ['enduit', 'Enduit 25 kg', 'peinture', [['sac', 'sacs', 1, 9000]], 21, 30, 6, 6800],
  ['pinceau', 'Pinceau 3 pouces', 'peinture', [PIECE(700)], 41, 60, 12, 380],
  ['rouleau', 'Rouleau à peinture', 'peinture', [PIECE(2000)], 5, 30, 6, 1200],

  ['cadenas50', 'Cadenas 50 mm', 'serrurerie', [PIECE(3000)], 26, 36, 8, 1900],
  ['cylindre', 'Cylindre de serrure, 3 clés', 'serrurerie', [PIECE(4500)], 13, 20, 4, 3000],
  ['poignee', 'Poignée de porte', 'serrurerie', [PIECE(9000)], 16, 24, 5, 6300],
  ['charniere', 'Charnière inox', 'serrurerie', [PIECE(1500)], 62, 80, 16, 950],
  ['verrou', 'Verrou', 'serrurerie', [PIECE(1200)], 29, 40, 8, 720],
  ['chaine', 'Chaîne 6 mm', 'serrurerie', [METRE(1200), ['rouleau', 'rouleaux', 30, 30000]], 74, 90, 15, 790],

  ['tole28', 'Tôle ondulée BG28', 'toles', [['feuille', 'feuilles', 1, 5500]], 140, 200, 40, 4600],
  ['bacalu', 'Tôle bac alu', 'toles', [['feuille', 'feuilles', 1, 5000]], 96, 150, 30, 4100],
  ['fer8', 'Fer à béton 8', 'toles', [['barre', 'barres', 1, 4500]], 210, 300, 60, 3900],
  ['fer10', 'Fer à béton 10', 'toles', [['barre', 'barres', 1, 5800]], 48, 200, 50, 5050],
  ['ciment50', 'Ciment 50 kg', 'ciment', [['sac', 'sacs', 1, 4500], ['tonne', 'tonnes', 20, 88000]], 260, 400, 80, 4050],
].map(([id, nom, rayon, unites, stock, plein, seuil, achat]) => ({
  id,
  nom,
  rayon,
  unites: unites.map(([n, pluriel, facteur, prix]) => ({ nom: n, pluriel, facteur, prix })),
  stock,
  plein,
  seuil,
  achat,
}))

// la journée d'exemple : des gens inventés, pour qu'aucun écran ne soit vide devant lui
const VENTES_EXEMPLE = [
  { ilya: 22, mode: 'especes', lignes: [['pointe80', 0, 3], ['marteau', 0, 1]] },
  { ilya: 48, mode: 'momo', lignes: [['cable25', 1, 1], ['inter', 0, 6], ['prise', 0, 4]] },
  { ilya: 75, mode: 'especes', lignes: [['vinylique', 0, 2], ['rouleau', 0, 2], ['pinceau', 0, 3]] },
  { ilya: 110, mode: 'credit', client: 'Moussa, maçon', lignes: [['brouette', 0, 1], ['truelle', 0, 2]] },
  { ilya: 140, mode: 'especes', lignes: [['pvc40', 1, 3], ['collepvc', 0, 1], ['te40', 0, 5]] },
  { ilya: 170, mode: 'momo', lignes: [['cadenas50', 0, 2]] },
]

const CREDITS_EXEMPLE = [
  { nom: 'Chantier de Rachidi', jours: 34, montant: 186000, paye: 50000, promesse: 'fin du chantier', quoi: 'Tuyaux, câble, interrupteurs' },
  { nom: 'Moussa, maçon', jours: 0, montant: 31000, paye: 0, promesse: 'cette semaine', quoi: 'Brouette, truelles' },
  { nom: 'Awa, électricienne', jours: 12, montant: 48500, paye: 20000, promesse: 'fin du mois', quoi: 'Câble 1,5 mm², disjoncteurs' },
]

const DEVIS_EXEMPLE = [
  { client: 'Villa de M. Bio', jours: 1, lignes: [['cable25', 1, 4], ['cable15', 1, 3], ['inter', 1, 2], ['prise', 1, 3], ['disj25', 0, 2]] },
]
