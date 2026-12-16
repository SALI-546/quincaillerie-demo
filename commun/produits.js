// Aucun prix ici : chaque quincaillerie a les siens, le patron les donnera.
const RAYONS = [
  { id: 'visserie', nom: 'Pointes et fixations', mot: 'pointes', photo: 'pointes' },
  { id: 'outils', nom: 'Outils', mot: 'outils', photo: 'marteau' },
  { id: 'plomberie', nom: 'Plomberie et sanitaire', mot: 'plomberie', photo: 'robinet' },
  { id: 'electricite', nom: 'Électricité', mot: 'électricité', photo: 'cable' },
  { id: 'peinture', nom: 'Peinture', mot: 'peinture', photo: 'peinture' },
  { id: 'serrurerie', nom: 'Serrures et portes', mot: 'serrures', photo: 'cylindre' },
  { id: 'toles', nom: 'Tôles et fer', mot: 'tôles', photo: 'tole' },
  { id: 'ciment', nom: 'Ciment et carrelage', mot: 'ciment', photo: 'ciment' },
]

const PIECE = ['pièce', 'pièces', 1]
const METRE = ['mètre', 'mètres', 1]
const KILO = ['kilo', 'kilos', 1]
const boite = (n) => ['boîte', 'boîtes', n]
const rouleauDe = (n) => ['rouleau', 'rouleaux', n]

// identifiant (c'est aussi le nom de la photo), nom, rayon, à quoi ça sert, unités de vente, stock d'exemple, magasin plein, seuil d'alerte
const PRODUITS = [
  ['pointes', 'Pointes', 'visserie', 'Pour le bois, la charpente et le coffrage. Toutes les longueurs.', [KILO, ['carton', 'cartons', 25]], 190, 250, 50],
  ['vis', 'Vis à bois', 'visserie', 'Pour les meubles, les portes et les plafonds.', [PIECE, boite(200)], 1460, 2000, 400],
  ['boulons', 'Boulons et écrous', 'visserie', 'Pour le fer et les gros assemblages, avec rondelles.', [PIECE, boite(50)], 230, 300, 50],
  ['chevilles', 'Chevilles', 'visserie', 'Pour fixer dans le mur ou le béton.', [PIECE, ['sachet', 'sachets', 100]], 140, 1000, 200],
  ['ligature', 'Fil de ligature', 'visserie', 'Pour attacher les fers avant de couler le béton.', [KILO, rouleauDe(25)], 81, 125, 25],
  ['chaine', 'Chaîne', 'visserie', 'Pour fermer, attacher ou soulever. Coupée à la longueur.', [METRE, rouleauDe(30)], 74, 90, 15],
  ['collier', 'Colliers de serrage', 'visserie', 'Pour serrer un tuyau sans fuite.', [PIECE, boite(50)], 180, 250, 50],
  ['corde', 'Corde', 'visserie', 'Pour lever, tendre et attacher.', [METRE, rouleauDe(100)], 260, 400, 80],

  ['marteau', 'Marteau', 'outils', 'Manche solide, pour le maçon et le menuisier.', [PIECE], 14, 20, 4],
  ['metre', 'Mètre ruban', 'outils', 'De 3 à 8 mètres.', [PIECE], 22, 30, 6],
  ['pelle', 'Pelle', 'outils', 'Pour le sable, le gravier et le béton.', [PIECE], 17, 24, 5],
  ['truelle', 'Truelle de maçon', 'outils', 'Pour poser et lisser.', [PIECE], 3, 24, 5],
  ['brouette', 'Brouette', 'outils', 'Cuve en acier, roue gonflée.', [PIECE], 6, 8, 2],
  ['niveau', 'Niveau à bulle', 'outils', 'Pour poser droit.', [PIECE], 9, 12, 3],
  ['pince', 'Pinces', 'outils', 'Universelle, coupante ou à bec.', [PIECE], 11, 15, 4],
  ['meuleuse', 'Meuleuse et disques', 'outils', 'Pour couper le fer, le carrelage et le béton.', [PIECE], 5, 8, 2],
  ['scie', 'Scie à métaux', 'outils', 'Avec ses lames de rechange.', [PIECE], 8, 12, 3],
  ['tournevis', 'Jeu de tournevis', 'outils', 'Plats et cruciformes.', [PIECE], 13, 20, 4],
  ['perceuse', 'Perceuse visseuse', 'outils', 'Avec batterie et mèches.', [PIECE], 4, 6, 2],
  ['gants', 'Gants de travail', 'outils', 'Pour protéger les mains sur le chantier.', [['paire', 'paires', 1]], 34, 60, 12],

  ['pvc', 'Tuyaux PVC', 'plomberie', 'Pour l’eau et l’évacuation. Tous les diamètres.', [METRE, ['barre de 4 m', 'barres de 4 m', 4]], 148, 240, 48],
  ['raccord', 'Coudes et raccords PVC', 'plomberie', 'Coudes, tés, manchons et réductions.', [PIECE], 96, 150, 30],
  ['robinet', 'Robinet', 'plomberie', 'Pour la cour, le jardin ou le compteur.', [PIECE], 19, 30, 6],
  ['vanne', 'Vanne à bille', 'plomberie', 'Pour ouvrir et couper l’eau d’un quart de tour.', [PIECE], 10, 16, 4],
  ['wc', 'WC complet', 'plomberie', 'Cuvette, réservoir et abattant.', [PIECE], 3, 5, 1],
  ['lavabo', 'Lavabo sur colonne', 'plomberie', 'Avec sa colonne et son vidage.', [PIECE], 4, 6, 2],
  ['douche', 'Pomme de douche', 'plomberie', 'Avec ou sans flexible.', [PIECE], 16, 24, 5],
  ['mastic', 'Silicone et mastic', 'plomberie', 'Pour les joints des sanitaires et des fenêtres.', [['tube', 'tubes', 1]], 23, 36, 8],
  ['teflon', 'Téflon', 'plomberie', 'Pour un filetage qui ne fuit pas.', [PIECE, boite(10)], 72, 100, 20],
  ['arrosage', 'Tuyau d’arrosage', 'plomberie', 'Coupé au mètre ou en rouleau.', [METRE, rouleauDe(25)], 110, 150, 25],

  ['cable', 'Câble 3 fils', 'electricite', 'Pour les prises et la lumière. 1,5 ou 2,5 mm².', [METRE, rouleauDe(100)], 900, 1200, 200],
  ['bobine', 'Câble souple noir', 'electricite', 'Pour les rallonges et l’extérieur.', [METRE, rouleauDe(100)], 165, 800, 200],
  ['interrupteur', 'Interrupteur', 'electricite', 'Simple, double ou va-et-vient.', [PIECE, boite(10)], 54, 80, 20],
  ['prise', 'Prise télé encastrée', 'electricite', 'Avec sa boîte et ses vis.', [PIECE, boite(10)], 27, 40, 10],
  ['ampoule', 'Ampoule LED', 'electricite', 'Éclaire fort, consomme peu.', [PIECE, ['carton', 'cartons', 50]], 136, 200, 50],
  ['disjoncteur', 'Disjoncteurs', 'electricite', 'Pour protéger la maison et les appareils.', [PIECE], 32, 50, 10],
  ['isolant', 'Ruban isolant', 'electricite', 'Pour protéger un raccord.', [PIECE, ['paquet', 'paquets', 10]], 15, 100, 20],
  ['multiprise', 'Multiprise', 'electricite', 'Plusieurs appareils sur une seule prise.', [PIECE], 18, 30, 6],

  ['peinture', 'Peinture', 'peinture', 'À eau ou à huile. Toutes les couleurs.', [['pot', 'pots', 1]], 41, 60, 12],
  ['pinceau', 'Pinceaux', 'peinture', 'Pour les angles, les portes et les grilles.', [PIECE], 41, 60, 12],
  ['rouleau', 'Rouleau et bac', 'peinture', 'Pour peindre vite un grand mur.', [PIECE], 5, 30, 6],
  ['papierverre', 'Papier de verre', 'peinture', 'Gros grain ou grain fin.', [['feuille', 'feuilles', 1], ['paquet', 'paquets', 50]], 310, 400, 100],

  ['cadenas', 'Cadenas', 'serrurerie', 'Plusieurs tailles, deux ou trois clés.', [PIECE], 26, 36, 8],
  ['cylindre', 'Cylindre et clés', 'serrurerie', 'Pour changer la serrure sans changer la porte.', [PIECE], 13, 20, 4],
  ['poignee', 'Poignée de porte', 'serrurerie', 'Avec plaque et vis.', [PIECE], 16, 24, 5],
  ['charniere', 'Charnières', 'serrurerie', 'Pour portes, fenêtres et placards.', [PIECE], 62, 80, 16],

  ['tole', 'Tôle ondulée', 'toles', 'Pour le toit et la clôture.', [['feuille', 'feuilles', 1]], 140, 200, 40],
  ['fer', 'Fer à béton', 'toles', 'Du 6 au 16. Vendu à la barre.', [['barre', 'barres', 1]], 48, 300, 60],
  ['grillage', 'Grillage', 'toles', 'Pour la clôture et l’élevage.', [METRE, rouleauDe(25)], 85, 125, 25],

  ['ciment', 'Ciment', 'ciment', 'Sac de 50 kg.', [['sac', 'sacs', 1], ['tonne', 'tonnes', 20]], 260, 400, 80],
  ['agglo', 'Agglos', 'ciment', 'Pour les murs. Creux ou pleins.', [PIECE], 620, 1000, 200],
  ['carrelage', 'Carrelage', 'ciment', 'Sol et mur. Vendu au carton.', [['carton', 'cartons', 1]], 74, 120, 24],
].map(([id, nom, rayon, dit, unites, stock, plein, seuil]) => ({ id, nom, rayon, dit, unites: unites.map(([n, pluriel, facteur]) => ({ nom: n, pluriel, facteur })), stock, plein, seuil }))

const produit = (id) => PRODUITS.find((p) => p.id === id)
const FEMININ = /^(pièce|boîte|barre|paire|feuille|tonne)/
const leLa = (u) => `${FEMININ.test(u.nom) ? 'à la' : 'au'} ${u.nom}`
const venduPar = (p) => p.unites.map(leLa).join(' ou ')
