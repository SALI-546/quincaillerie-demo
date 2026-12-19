// Les calculs du site : de simples estimations. Tous les chiffres viennent de reglages.js, à valider avec les gens du métier.
import { REGLAGES } from './reglages.js'
import { articleDe, articles, articlesVendus, idArticle, produitDe, unitesDe } from './produits.js'

const haut = (n) => Math.ceil(Math.round(n * 1000) / 1000)
// on propose en paquets entiers quand il en faut beaucoup, sinon au détail
function ligne(id, valeurs, q, pourquoi, note) {
  const p = produitDe(id)
  if (!p?.vendu || !(q > 0)) return null
  const a = articles.get(idArticle(p, valeurs)) ?? articlesVendus(p)[0]
  return a?.vendu ? { a: a.id, u: 0, q: haut(q), pourquoi, ...(note ? { note } : {}) } : null
}
const propre = (lignes) => lignes.filter(Boolean)

export function calculerToit({ longueur, largeur, tole, taille, pans }) {
  const c = REGLAGES.calculs.toit
  const p = produitDe(tole)
  const longueurTole = Number(/([\d,]+) m$/.exec(taille)?.[1].replace(',', '.') ?? 3)
  const pente = (largeur * c.pente) / pans
  const enLargeur = haut(longueur / c.largeurUtile)
  const enHauteur = pente <= longueurTole ? 1 : haut((pente - c.recouvrement) / (longueurTole - c.recouvrement))
  const toles = enLargeur * enHauteur * pans
  const modele = articlesVendus(p).find((a) => a.valeurs.includes(taille) && !a.valeurs.includes('0,12 mm')) ?? articlesVendus(p)[0]
  const couleur = modele.valeurs.find((v) => /^(Blanche|Verte|Rouge|Bleue)$/.test(v)) ?? 'Galvanisée'
  return propre([
    { a: modele.id, u: 0, q: toles, pourquoi: `${enLargeur} tôles côte à côte${enHauteur > 1 ? `, ${enHauteur} l’une après l’autre` : ''}${pans === 2 ? ', sur 2 pentes' : ''}` },
    pans === 2 ? ligne('faitiere', [couleur], longueur / c.faitiereUtile, 'le haut du toit') : null,
    tole === 'tole-ondulee' ? ligne('pointes-tole', [], (toles * c.pointesParTole) / c.pointesParKilo, `${c.pointesParTole} pointes par tôle`) : ligne('vis-autoforeuses', [], toles * c.visParTole, `${c.visParTole} vis par tôle`),
  ])
}
function ferDesMurs(tour, hauteur, poteaux, fer) {
  const c = REGLAGES.calculs.chambre
  const long = tour * c.ceintures * c.fersParCeinture + poteaux * (hauteur + c.ancrage) * c.fersParPoteau
  const cadres = haut((tour * c.ceintures + poteaux * hauteur) / c.ecartCadres)
  const barresLongues = haut((long * c.chutes) / c.barre)
  const barresCadres = haut((cadres * c.tourCadre * c.chutes) / c.barre)
  return propre([
    ligne('fer-a-beton', [fer ?? c.ferLong], barresLongues, `${poteaux} poteaux et ${c.ceintures} ceintures`),
    ligne('fer-a-beton', [c.ferCadre], barresCadres, `environ ${cadres} cadres`),
    ligne('fil-recuit', [], (barresLongues + barresCadres) / c.barresParKiloDeFil, 'pour attacher le fer'),
  ])
}
// chaque pièce en plus ajoute un mur à l'intérieur
export function calculerChambre({ longueur, largeur, hauteur, poteaux, pieces = 1, fer }) {
  return ferDesMurs(2 * (longueur + largeur) + (pieces - 1) * largeur * REGLAGES.calculs.chambre.murParPiece, hauteur, poteaux, fer)
}
export function calculerCarreaux({ longueur, largeur, pieces, mur }) {
  const c = REGLAGES.calculs.carreaux
  const sol = longueur * largeur * pieces * c.chutes
  const murs = mur * c.chutes
  return propre([
    ligne('carreaux-sol', [], sol, 'le sol, avec 10 % en plus pour les coupes'), ligne('faience', [], murs, 'les murs, avec 10 % en plus'),
    ligne('colle-carrelage', [], (sol + murs) / c.metresParSacDeColle, `un sac pour ${c.metresParSacDeColle} mètres carrés`), ligne('joint-carrelage', [], (sol + murs) / c.metresParSacDeJoint, `un sac pour ${c.metresParSacDeJoint} mètres carrés`),
    ligne('croisillons', [], (sol + murs) / c.metresParSachet, 'pour garder le même écart'),
  ])
}
export function calculerPlomberie({ douches, wc, lavabos }) {
  const c = REGLAGES.calculs.plomberie
  const points = douches + wc + lavabos
  return propre([
    ligne('douche', [], douches, 'une par douche'), ligne('wc', [], wc, 'WC complets'), ligne('lavabo', [], lavabos, 'lavabos et éviers'), ligne('mitigeurs', [], lavabos, 'un robinet par lavabo'),
    ligne('siphon', [], lavabos + douches, 'un par lavabo et par douche'), ligne('flexibles', [], wc + lavabos * 2, 'un par WC, deux par lavabo'), ligne('vannes', [], Math.max(douches, wc), 'pour couper l’eau'),
    ligne('tuyau-pvc', ['100 mm'], wc * c.grosTuyauxParWc, `${c.grosTuyauxParWc} barres par WC`), ligne('tuyau-pvc', ['32 mm'], (lavabos + douches) * c.petitsTuyaux, `${c.petitsTuyaux} barres par lavabo et par douche`),
    ligne('coudes', [], points * c.coudes, `environ ${c.coudes} par endroit`), ligne('colle-pvc', [], points / c.endroitsParColle, 'pour coller les tuyaux'), ligne('teflon', [], points / 2, 'contre les fuites'),
  ])
}
export function calculerCourant({ pieces, prises, dehors }) {
  const c = REGLAGES.calculs.courant
  const lampes = pieces + dehors
  return propre([
    ligne('cable', ['1,5 mm²'], lampes * c.cableLumiere, 'pour la lumière'), ligne('cable', ['2,5 mm²'], pieces * c.cablePrises, 'pour les prises'), ligne('gaine', [], pieces * c.gaine, 'pour passer les fils'),
    ligne('interrupteurs', ['Simple'], lampes, 'un par lampe'), ligne('prises', [], pieces * prises, `${prises} par pièce`), ligne('boites', [], lampes + pieces * prises, 'une par prise et par interrupteur'),
    ligne('douilles', [], lampes, 'une par lampe'), ligne('ampoules', [], lampes, 'une par lampe'), ligne('disjoncteurs', [], pieces / c.piecesParDisjoncteur, `un pour ${c.piecesParDisjoncteur} pièces`), ligne('coffret', [], 1, 'pour toute la maison'),
  ])
}
export function calculerPeinture({ longueur, largeur, hauteur, pieces, couches }) {
  const c = REGLAGES.calculs.peinture
  const litres = (2 * (longueur + largeur) * hauteur * pieces * c.ouvertures * couches) / c.metresParLitre
  return propre([ligne('peinture-eau', [], litres / c.litresParPot, `environ ${haut(litres)} litres`, `pot de ${c.litresParPot} litres`), ligne('rouleaux', [], 2, 'pour les murs'), ligne('pinceaux', [], 2, 'pour les coins')])
}
export function calculerCloture({ longueur, hauteur }) {
  const c = REGLAGES.calculs.cloture
  const poteaux = haut(longueur / c.ecartPoteaux) + 1
  const hauteurEnNombre = Number(hauteur.replace(/[^\d,]/g, '').replace(',', '.'))
  const parBarre = Math.max(1, Math.floor(c.barrePoteau / (hauteurEnNombre + c.poteauEnterre)))
  return propre([
    ligne('grillage', [hauteur], longueur, 'le tour de la clôture'),
    ligne('corniere', [], poteaux / parBarre, `${poteaux} poteaux, ${parBarre} dans une barre`, 'pour poteaux'),
    ligne('fil-galvanise', [], longueur * c.filsTendus * c.kiloParMetreDeFil, `${c.filsTendus} fils tendus`),
  ])
}
const mesure = (cle, nom, unite, defaut, min) => ({ cle, nom, unite, defaut, ...(min === undefined ? {} : { min }) })
const nombreDe = (...x) => ({ ...mesure(...x), entier: true })
export const CALCULS = {
  toit: {
    nom: 'Le toit', dit: 'Combien de tôles', icone: 'toit', mots: ['toit', 'toiture', 'couvrir', 'charpente'], produit: 'tole-ondulee', calculer: calculerToit,
    champs: () => [
      { cle: 'longueur', nom: 'Longueur de la maison', unite: 'mètres', defaut: 8 }, { cle: 'largeur', nom: 'Largeur de la maison', unite: 'mètres', defaut: 6 },
      { cle: 'pans', nom: 'Le toit a combien de pentes ?', choix: [[1, 'Une'], [2, 'Deux']], defaut: 2 },
      { cle: 'tole', nom: 'Quelle tôle ?', choix: [['tole-ondulee', 'Ondulée'], ['tole-bac', 'Bac alu'], ['tole-coloree', 'Colorée']].filter(([id]) => produitDe(id)?.vendu), defaut: 'tole-ondulee' },
      { cle: 'taille', nom: 'Longueur de la tôle', choix: ['2 m', '3 m', '3,6 m'].map((x) => [x, x]), defaut: '3 m' },
    ],
    oubli: 'Le bois du toit n’est pas compté.',
  },
  chambre: {
    nom: 'Le fer', dit: 'Poteaux et ceintures', icone: 'chambre', mots: ['chambre', 'poteau', 'chainage', 'ferraillage', 'ferrailleur'], produit: 'fer-a-beton', calculer: calculerChambre,
    champs: () => [
      mesure('longueur', 'Longueur de la maison ou de la chambre', 'mètres', 4), mesure('largeur', 'Largeur', 'mètres', 3), mesure('hauteur', 'Hauteur des murs', 'mètres', 3),
      nombreDe('pieces', 'Combien de pièces dedans ?', 'pièces', 1), nombreDe('poteaux', 'Combien de poteaux ? Comptez sur le plan', 'poteaux', 4),
      { cle: 'fer', nom: 'Quel fer pour les poteaux ?', choix: ['8 mm', '10 mm', '12 mm', '14 mm'].map((x) => [x, x]), defaut: REGLAGES.calculs.chambre.ferLong },
    ],
    oubli: 'La dalle et la semelle ne sont pas comptées. Pour une maison à étage, envoyez la liste du ferrailleur.',
  },
  carreaux: {
    nom: 'Les carreaux', dit: 'Sol et murs', icone: 'carreaux', mots: ['carreau', 'carrelage', 'carreler', 'carreleur'], produit: 'carreaux-sol', calculer: calculerCarreaux,
    champs: () => [mesure('longueur', 'Longueur de la pièce', 'mètres', 4), mesure('largeur', 'Largeur de la pièce', 'mètres', 3), nombreDe('pieces', 'Combien de pièces comme ça ?', 'pièces', 1), mesure('mur', 'Carreaux aux murs (douche, cuisine)', 'mètres carrés', 0, 0)],
    oubli: 'Les plinthes ne sont pas comptées. La taille et le modèle se choisissent avec la boutique.',
  },
  plomberie: {
    nom: 'La plomberie', dit: 'Douche, WC, lavabo, tuyaux', icone: 'goutte', mots: ['plomberie', 'plombier', 'sanitaire'], produit: 'tuyau-pvc', calculer: calculerPlomberie,
    champs: () => [nombreDe('douches', 'Combien de douches ?', 'douches', 1, 0), nombreDe('wc', 'Combien de WC ?', 'WC', 1, 0), nombreDe('lavabos', 'Combien de lavabos et d’éviers ?', 'lavabos', 1, 0)],
    oubli: 'La fosse et le branchement au compteur d’eau ne sont pas comptés.',
  },
  courant: {
    nom: 'L’électricité', dit: 'Fils, prises et lampes', icone: 'eclair', mots: ['electricite', 'electricien', 'courant'], produit: 'cable', calculer: calculerCourant,
    champs: () => [nombreDe('pieces', 'Combien de pièces ?', 'pièces', 4), nombreDe('prises', 'Combien de prises par pièce ?', 'prises', 2), nombreDe('dehors', 'Combien de lampes dehors ?', 'lampes', 1, 0)],
    oubli: 'Le compteur et le branchement de la SBEE ne sont pas comptés.',
  },
  peinture: {
    nom: 'La peinture', dit: 'Combien de pots', icone: 'pinceau', mots: ['peindre', 'peintre'], produit: 'peinture-eau', calculer: calculerPeinture,
    champs: () => [mesure('longueur', 'Longueur de la pièce', 'mètres', 4), mesure('largeur', 'Largeur de la pièce', 'mètres', 3), mesure('hauteur', 'Hauteur des murs', 'mètres', 3), nombreDe('pieces', 'Combien de pièces comme ça ?', 'pièces', 1), { cle: 'couches', nom: 'Combien de couches ?', choix: [[1, 'Une'], [2, 'Deux']], defaut: 2 }],
    oubli: 'Le plafond et le dehors ne sont pas comptés.',
  },
  cloture: {
    nom: 'La clôture', dit: 'Combien de grillage', icone: 'cloture', mots: ['cloture', 'cloturer', 'enclos', 'parcelle'], produit: 'grillage', calculer: calculerCloture,
    champs: () => [
      { cle: 'longueur', nom: 'Tour de la clôture', unite: 'mètres', defaut: 40 },
      { cle: 'hauteur', nom: 'Hauteur du grillage', choix: articlesVendus(produitDe('grillage')).map((a) => [a.taille, a.taille]), defaut: '1,5 m' },
    ],
    oubli: 'Le portail n’est pas compté.',
  },
}
export const calculsOuverts = (eteints) => Object.entries(CALCULS).filter(([, c]) => { const p = produitDe(c.produit); return p?.vendu && !eteints.includes(p.rayon) })
// vingt-cinq barres de 10 se disent aussi « 2 bottes et 5 barres » : utile pour le revendeur comme pour le ferrailleur
export const enPaquets = (l) => { const u = unitesDe(articleDe(l.a))[1]; return u && l.q >= u.facteur ? u : null }
