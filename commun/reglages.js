// LE SEUL FICHIER À REMPLIR avec le client. Tout ce qui est marqué « Exemple » est inventé et doit être remplacé.
export const REGLAGES = {
  // Les boutiques. « carte » est ce que Google Maps cherche : mettre la vraie position (latitude,longitude) quand on l'a.
  boutiques: [
    { id: 'gas', nom: 'Quartier Gah', adresse: 'Parakou, 3e arrondissement, rue à compléter', carte: 'Quartier Gah, Parakou, Bénin', tel: '', heures: 'Heures à compléter' },
    { id: 'kandi', nom: 'Kandi', adresse: 'Adresse à compléter', carte: 'Kandi, Bénin', tel: '', heures: 'Heures à compléter' },
  ],

  // La cour de la maison. À confirmer : à quelle boutique elle sert, et quels rayons y sont gardés.
  cour: { boutique: 'gas', rayons: ['fer', 'toiture'], saufProduits: ['baguette', 'filasse', 'pentures', 'pointes-tole', 'vis-autoforeuses', 'rondelles-etancheite', 'feutre'] },

  // Qui a le prix de gros ? « revendeurs » : seulement eux. « tous » : aussi le client normal qui prend un carton entier.
  grosPour: 'revendeurs',

  // Montrer les prix sur le site ? Non tant que le client n'a pas donné les siens : le site dit « Prix sur WhatsApp ».
  prixSurLeSite: false,
  // Pour la démonstration : la liste du client montre un total avec les prix inventés, et le dit. Mettre false dès que les vrais prix sont là.
  totalExemple: true,

  // Ce que la boutique ne vend pas : le site le dit tout de suite au lieu de répondre « aucun produit ».
  nonVendu: ['ciment', 'sable', 'gravier', 'agglo', 'parpaing', 'brique'],

  // À confirmer : ce produit fait double emploi avec « Fer à béton ». Il reste dans la liste, mais caché du site.
  caches: ['fer-torsade'],

  // Combien d'unités de détail dans une unité de gros. Sources : 25 kg par carton de pointes et 20 feuilles par paquet
  // chez des fournisseurs chinois. Tout le reste est un exemple.
  contenances: {
    'fer-a-beton': { '6 mm': 20, '8 mm': 15, '10 mm': 10, '12 mm': 8, '14 mm': 6, '16 mm': 5, '20 mm': 3, '25 mm': 2 },
    'fer-torsade': 10, 'fil-recuit': 25, 'fil-galvanise': 25, treillis: 10, 'fer-plat': 10, corniere: 10, 'tube-carre': 10, 'tube-rond': 10, 'fer-t-u': 5, 'tole-plane': 10, baguette: 100, filasse: 10, pentures: 10,
    'tole-ondulee': 20, 'tole-bac': 20, 'tole-coloree': 20, 'tole-transparente': 20, faitiere: 10, rive: 10, 'pointes-tole': 25, 'vis-autoforeuses': 100, 'rondelles-etancheite': 100, feutre: 20, gouttiere: 10,
    pointes: 25, 'pointes-beton': 5, 'vis-bois': 200, 'vis-metaux': 200, boulons: 50, 'tige-filetee': 10, rondelles: 100, chevilles: 100, 'chevilles-metal': 50, rivets: 100, agrafes: 20, crochets: 50,
    adjuvant: 6, 'colle-carrelage': 40, 'joint-carrelage': 10, 'carreaux-sol': 1.5, faience: 1.5, plinthes: 20, croisillons: 50,
    chevrons: 10, madriers: 10, planches: 10, contreplaque: 10, lattes: 20, plafond: 10,
    'tuyau-pvc': 10, 'tuyau-ppr': 10, 'tuyau-galvanise': 10, coudes: 10, 'colle-pvc': 24, teflon: 10, robinets: 20, vannes: 20, mitigeurs: 10, flexibles: 10, douche: 10, siphon: 20, 'tuyau-arrosage': 25,
    cable: 100, 'fil-souple': 100, gaine: 50, boites: 50, interrupteurs: 10, prises: 10, douilles: 20, ampoules: 50, reglettes: 25, disjoncteurs: 10, multiprises: 20, 'ruban-isolant': 10, dominos: 20, projecteurs: 10,
    'peinture-eau': 4, 'peinture-huile': 12, antirouille: 12, vernis: 12, diluant: 20, enduit: 4, pinceaux: 12, rouleaux: 12, 'papier-verre': 50, couteaux: 12,
    serrures: 20, cadenas: 12, cylindres: 10, poignees: 20, charnieres: 20, verrous: 20, meuble: 20,
    marteaux: 12, massettes: 12, truelles: 12, taloches: 12, niveaux: 12, metres: 12, equerres: 12, cordeau: 12, pelles: 12, pioches: 12, seaux: 10, scies: 12, tournevis: 12, pinces: 12, cles: 12, burins: 12, cisailles: 12,
    disques: 25, forets: 10, gants: 12, casques: 20, bottes: 10, lunettes: 12, baches: 10,
    cordes: 100, chaines: 30, grillage: 25, barbele: 100, colliers: 50, silicone: 24, colle: 24, sangles: 10,
  },

  // Exemples de prix, en francs : [détail, gros pour l'unité entière]. INVENTÉS, seulement pour montrer le calcul.
  // Le logiciel les marque « prix d'exemple ». Les produits absents n'ont pas de prix : le vendeur l'écrit.
  prix: {
    'fer-a-beton': { '6 mm': [1500, 28000], '8 mm': [2500, 35000], '10 mm': [4000, 37000], '12 mm': [6000, 45000], '14 mm': [8000, 45000], '16 mm': [10000, 47000] },
    'fil-recuit': [1000, 22500],
    'tole-ondulee': { '2 m': [2000, 37000], '3 m': [3000, 56000], '3,6 m': [3500, 65000] },
    'tole-bac': { '2 m': [5000, 94000], '3 m': [7500, 140000], '3,6 m': [9000, 170000] },
    'tole-coloree': { '2 m': [4000, 75000], '3 m': [6000, 113000], '3,6 m': [7000, 132000] },
    faitiere: [2000, 18000],
    'pointes-tole': [1200, 27000],
    pointes: [1000, 22500],
    'vis-autoforeuses': [50, 4000],
    grillage: { '1 m': [1000, 22500], '1,5 m': [1500, 34000], '2 m': [2000, 45000] },
    barbele: [150, 12500],
    corniere: [5000, 45000],
    marteaux: [3000, 33000], brouettes: [25000, null], truelles: [1500, 16500], pelles: [3500, 39000], cadenas: [2500, 27000],
    cable: { '1,5 mm²': [400, 36000], '2,5 mm²': [600, 54000], '4 mm²': [900, 82000] },
    interrupteurs: [800, 7000], 'tuyau-pvc': { '32 mm': [1500, 13500], '100 mm': [4500, 41000] }, 'peinture-eau': [12000, 45000],
    'carreaux-sol': [4500, 6300], faience: [4000, 5700], 'colle-carrelage': [4000, 150000], 'joint-carrelage': [2000, 18000], croisillons: [1000, 40000],
    wc: [45000, null], lavabo: [20000, null], douche: [12000, 110000], siphon: [2000, 36000], mitigeurs: [10000, 92000], robinets: [3500, 62000], flexibles: [1500, 13500], vannes: [3000, 54000], coudes: [300, 2700], 'colle-pvc': [1500, 33000], teflon: [300, 2700],
    prises: [900, 8200], boites: [200, 9000], douilles: [400, 7200], ampoules: [1000, 45000], disjoncteurs: [3000, 27000], coffret: [12000, null], gaine: [200, 9000],
    rouleaux: [2500, 27000], pinceaux: [800, 8800], serrures: [6000, 110000], portes: [60000, null], fenetres: [35000, null],
  },

  // Prévenir quand il reste moins que ça (en unité de détail, par lieu). Exemples.
  seuils: { 'fer-a-beton': 20, 'tole-ondulee': 20, 'tole-bac': 20, 'tole-coloree': 20, pointes: 50, 'pointes-tole': 25, 'fil-recuit': 25, grillage: 25, faitiere: 10, cable: 100 },

  // Les calculs du site. TOUS CES CHIFFRES SONT À VALIDER AVEC LE CLIENT, UN FERRAILLEUR, UN CARRELEUR, UN PLOMBIER ET UN ÉLECTRICIEN.
  calculs: {
    toit: {
      largeurUtile: 0.8, // mètres couverts par une tôle posée, une fois les bords croisés
      recouvrement: 0.2, // mètres perdus quand deux tôles se suivent dans la pente
      pente: 1.1, // un toit en pente est plus long que la maison : on ajoute 10 %
      faitiereUtile: 1.8, // mètres couverts par une faîtière
      pointesParTole: 12,
      pointesParKilo: 150,
      visParTole: 8,
    },
    chambre: {
      barre: 12, // longueur d'une barre, en mètres
      chutes: 1.1, // 10 % de fer perdu en coupant
      ceintures: 2, // un chaînage en bas, un en haut
      fersParCeinture: 4,
      fersParPoteau: 4,
      ancrage: 1, // mètre de fer en plus par poteau, en bas et en haut
      ecartCadres: 0.2, // un cadre tous les 20 cm
      tourCadre: 0.7, // mètres de fer pour un cadre
      ferLong: '10 mm',
      ferCadre: '6 mm',
      barresParKiloDeFil: 8,
      murParPiece: 0.8, // un mur de plus dans la maison mesure 0,8 fois sa largeur
    },
    carreaux: { chutes: 1.1, metresParSacDeColle: 4, metresParSacDeJoint: 10, metresParSachet: 10 }, // 1.1 : 10 % de carreaux cassés ou coupés
    plomberie: { grosTuyauxParWc: 2, petitsTuyaux: 2, coudes: 4, endroitsParColle: 4 }, // en barres ; un « endroit » est une douche, un WC ou un lavabo
    courant: { cableLumiere: 15, cablePrises: 20, gaine: 20, piecesParDisjoncteur: 2 }, // en mètres par lampe ou par pièce
    peinture: { ouvertures: 0.9, metresParLitre: 8, litresParPot: 20 }, // 0.9 : portes et fenêtres ne se peignent pas
    cloture: {
      ecartPoteaux: 2.5,
      poteauEnterre: 0.5,
      barrePoteau: 6, // longueur d'une barre de cornière, en mètres
      filsTendus: 3,
      kiloParMetreDeFil: 0.05,
    },
  },
}
