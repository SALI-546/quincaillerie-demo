// Les boutiques qui ont déjà leur vrai nom et leur logo. Leur lien : « ?chez=ina-suda ».
// Rien n'est inventé ici : ce qu'on ne sait pas encore s'écrit « à compléter ».
const ENCRE = '#14242b'
const BLEU = ['#1b5fae', '#0f3f7c']
const ROUGE = ['#c22f24', '#8c1c14']
const ACIER = '#44525b'

const rond2 = (n) => Number(n.toFixed(2))
const point = (angle, r) => `${rond2(62 + r * Math.cos((angle * Math.PI) / 180))} ${rond2(60 + r * Math.sin((angle * Math.PI) / 180))}`
// la bande de roulement d'un pneu de camion : des pavés coupés un peu en biais
function pneu(paves, dehors, dedans) {
  const pas = 360 / paves
  const tour = Array.from({ length: paves }, (_, i) => {
    const a = i * pas
    return `${i ? 'L' : 'M'}${point(a, dedans)}L${point(a + pas * 0.07, dehors)}A${dehors} ${dehors} 0 0 1 ${point(a + pas * 0.83, dehors)}L${point(a + pas * 0.76, dedans)}A${dedans} ${dedans} 0 0 1 ${point(a + pas, dedans)}`
  })
  return `<path d="${tour.join('')}Z" fill="${ENCRE}"/>`
}
// une tôle ondulée vue de face : bandes claires et sombres, bords en vague
function tole(ondes, creux, [clair, sombre], pose) {
  const [largeur, hauteur] = [44, 27]
  const pas = largeur / ondes / 2
  const y = (i) => (i % 2 ? creux : 0)
  const rangs = Array.from({ length: ondes * 2 }, (_, i) => i)
  const vague = (i, bas, sens) => { const [de, vers] = sens > 0 ? [i, i + 1] : [i + 1, i]; const milieu = rond2((i + 0.5) * pas); return `C${milieu} ${rond2(bas + y(de))} ${milieu} ${rond2(bas + y(vers))} ${rond2(vers * pas)} ${rond2(bas + y(vers))}` }
  const tour = `M0 0${rangs.map((i) => vague(i, 0, 1)).join('')}V${rond2(hauteur + y(ondes * 2))}${rangs.toReversed().map((i) => vague(i, hauteur, -1)).join('')}Z`
  const bandes = rangs.map((i) => { const c = i % 2 ? sombre : clair; return `<path d="M${rond2(i * pas)} ${y(i)}${vague(i, 0, 1)}V${rond2(hauteur + y(i + 1))}${vague(i, hauteur, -1)}Z" fill="${c}" stroke="${c}" stroke-width=".4"/>` })
  return `<g transform="${pose}"><path d="${tour}" fill="#fff" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>${bandes.join('')}</g>`
}
// un fer à béton, avec ses crans
function fer(x, haut, largeur, crans) {
  const traits = []
  if (crans) for (let y = haut + largeur * 0.7; y < 72 - largeur * 0.3; y += largeur * 0.8) traits.push(`M${rond2(x - largeur * 0.62)} ${rond2(y + largeur * 0.28)}L${rond2(x + largeur * 0.62)} ${rond2(y - largeur * 0.28)}`)
  return `<path d="M${x} 72V${haut}" stroke="${ACIER}" stroke-width="${largeur}"/>${crans ? `<path d="${traits.join('')}" stroke="${ENCRE}" stroke-width="${rond2(largeur * 0.26)}" stroke-linecap="round"/>` : ''}`
}
const marchandise = (detail) => `<g transform="rotate(28 62 60)">${(detail ? [[45, 26], [53.5, 19], [62, 16], [70.5, 19], [79, 26]] : [[48, 26], [62, 16], [76, 26]]).map(([x, haut]) => fer(x, haut, detail ? 5 : 7.5, detail)).join('')}</g>${tole(detail ? 5 : 3, detail ? 3.4 : 5, ROUGE, 'matrix(1.06 -.2 .17 1.04 40 67)')}${tole(detail ? 5 : 3, detail ? 3.4 : 5, BLEU, 'matrix(1.06 -.2 .17 1.04 30.5 59)')}`

// en petit, moins de traits : il reste lisible dans un coin d'écran
function inaSuda(detail, bord) {
  return `${bord ? '<circle cx="62" cy="60" r="60" fill="#fff"/>' : ''}${pneu(detail ? 34 : 22, 57, 53)}<circle cx="62" cy="60" r="53.5" fill="${ENCRE}"/>${detail ? '<circle cx="62" cy="60" r="46.8" fill="none" stroke="#fff" stroke-width="1.3"/>' : ''}<circle cx="62" cy="60" r="${detail ? 41.5 : 43}" fill="#fff"/>${detail ? `<g transform="translate(63.5 61) scale(.91) translate(-62 -60)">${marchandise(true)}</g>` : `<g transform="translate(62 60) scale(1.05) translate(-62 -60)">${marchandise(false)}</g>`}`
}
// le logo complet : le nom est écrit sur le flanc du pneu
const inaSudaRond = () => `${pneu(44, 59, 56)}<circle cx="62" cy="60" r="56.2" fill="${ENCRE}"/><circle cx="62" cy="60" r="53.4" fill="none" stroke="#fff" stroke-width=".7"/><circle cx="62" cy="60" r="35.5" fill="#fff"/><g transform="translate(63.2 61) scale(.78) translate(-62 -60)">${marchandise(true)}</g><defs><path id="flanc-haut" d="M${point(172, 39.8)}A39.8 39.8 0 1 1 ${point(8, 39.8)}"/><path id="flanc-bas" d="M${point(168, 47.6)}A47.6 47.6 0 0 0 ${point(12, 47.6)}"/></defs><g font-family="'Barlow Condensed'" font-weight="700" fill="#fff" text-anchor="middle"><text font-size="15" letter-spacing=".5"><textPath href="#flanc-haut" startOffset="50%">STÉ INA SUDA SARL</textPath></text><text font-size="8.6" letter-spacing=".8"><textPath href="#flanc-bas" startOffset="50%">COMMERCE GÉNÉRAL ET DIVERS</textPath></text></g>`

export const CLIENTS = {
  'ina-suda': {
    // changer ce numéro quand on change ces lignes : sinon un téléphone garde ce qu'il a déjà
    edition: 2,
    nom: 'Société INA\u00a0SUDA Sarl',
    couleur: 3,
    options: ['auto'],
    lieux: [
      { id: 'gas', nom: 'Parakou', adresse: 'Quartier Gah, maison Souleymane Amouda. Dans la von après le premier rond-point, suivez la plaque INA SUDA.', carte: 'Quartier Gah, Parakou, Bénin', tel: '', heures: 'Heures à compléter' },
      { id: 'kandi', nom: 'Kandi', adresse: 'Adresse à compléter', carte: 'Kandi, Bénin', tel: '', heures: 'Heures à compléter' },
    ],
    rayons: { fer: 'ina-suda/fer', toiture: 'ina-suda/tole-bleue', fixations: 'ina-suda/pointes', serrures: 'ina-suda/serrures', auto: 'ina-suda/pneus' },
    // marques et tailles lues sur les photos de leur page Facebook le 19/12/2026 : à confirmer avec eux, comme les prix
    produits: {
      pneus: { nom: 'Pneus de camion neufs', photo: 'ina-suda/pneus', dit: 'La taille est écrite sur le côté du pneu.', preciser: null, dims: { Modèle: ['Longmarch LM216, 315/80 R22.5', 'Longmarch LM519, 315/80 R22.5', 'Hifly HH709, 385/65 R22.5', 'Himitto NL118, 11 R22.5'] } },
      'pneus-occasion': { rayon: 'auto', nom: 'Pneus d’occasion', photo: 'ina-suda/pneus-occasion', dit: 'Déjà utilisés, moins chers qu’un neuf.', petite: 'pièce', preciser: 'Quelle taille ? (écrite sur le pneu)', mots: 'roue camion voiture' },
      'huile-moteur': { photo: 'ina-suda/huile', dit: 'Citrol Diesel SAE 50, en bidon de 5 litres.', preciser: 'Quelle huile ?', mots: 'citrol diesel vidange lubrifiant voiture camion moto' },
      'pieces-remorque': { photo: 'ina-suda/remorque' },
      'tole-ondulee': { photo: 'ina-suda/tole', dit: 'Pour le toit et la clôture. Marque Soleil.', mots: 'toit zinc soleil' },
      'tole-militaire': { rayon: 'toiture', nom: 'Tôle ondulée couleur militaire', photo: 'ina-suda/tole-militaire', dit: 'Marque Soleil, 0,15 mm.', petite: 'feuille', grande: 'paquet', preciser: 'Quelle longueur ?', mots: 'toit camouflage verte soleil' },
      'tole-coloree': { photo: 'ina-suda/tole-bleue' },
      'fer-a-beton': { photo: 'ina-suda/fer' },
      'fer-plat': { photo: 'ina-suda/fer-plat' },
      baguette: { preciser: null, dims: { Modèle: ['Hero E6013', 'E7018'] }, mots: 'souder hero' },
      'fil-soudure': { rayon: 'fer', nom: 'Fil à souder ER70S-6', photo: 'ina-suda/fil-soudure', dit: 'Pour souder avec un poste à fil.', petite: 'carton', dims: { Diamètre: ['1,0 mm', '1,6 mm'] }, mots: 'soudure souder' },
      pointes: { photo: 'ina-suda/pointes', dims: { Longueur: ['2 cm', '3 cm', '4 cm', '5 cm', '6 cm', '7 cm', '8 cm', '10 cm', '12 cm', '15 cm'] } },
      adjuvant: { nom: 'Hydrofuge Super Sikalite', photo: 'ina-suda/hydrofuge', dit: 'Poudre contre l’eau, à mélanger au mortier. Sachet de 1 kg.', petite: 'sachet', mots: 'adjuvant sika humidite mur' },
      serrures: { photo: 'ina-suda/serrures', preciser: null, dims: { Modèle: ['Laperche, avec poignées', 'Evealou, avec poignées', 'Clef d’Or 108, avec poignées', 'MiCC 101', 'MiCC 202', 'Xmecox 202', 'Pacco'] } },
      contreplaque: { photo: 'ina-suda/contreplaque' },
      brouettes: { photo: 'ina-suda/brouette' },
      pelles: { photo: 'ina-suda/pelle', dit: 'Forges de Magne, 29 cm.' },
      cordes: { photo: 'ina-suda/corde' },
    },
    dessin: inaSuda,
    rond: inaSudaRond,
  },
}
