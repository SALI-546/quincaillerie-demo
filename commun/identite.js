// Le nom, le logo, la couleur et les boutiques : partagés par le site et le logiciel, gardés dans ce navigateur.
import { REGLAGES } from './reglages.js'
import { RAYONS } from './catalogue.js'
import { CLIENTS } from './clients.js'
import { prendreSaListe } from './produits.js'
import { $, esc, garder, lireGarde, sansAccent } from './outils.js'

export const RACINE = new URL('..', import.meta.url).href

const TRACES = {
  loupe: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500 21 21',
  photo: 'M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7',
  plus: 'M12 5v14M5 12h14', moins: 'M5 12h14', fermer: 'M6 6l12 12M18 6 6 18', coche: 'M4 12.500 9.500 18 20 6.500',
  corbeille: 'M4 7h16M9 7V4h6v3M6.500 7l1 14h9l1-14', fleche: 'M5 12h14M13 6l6 6-6 6', retour: 'M19 12H5M11 6l-6 6 6 6',
  panier: 'M3 4h3l2.500 11h10L21 7H7M9.500 20h.01M17 20h.01', lieu: 'M12 21c5-5.500 7-9 7-11.500a7 7 0 0 0-14 0C5 12 7 15.500 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  horloge: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3.500 2', telephone: 'M6 3h4l1.500 5-2.500 1.500a12 12 0 0 0 5.500 5.500L16 12.500l5 1.500v4a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z',
  camion: 'M2 6h12v10H2zM14 10h4l3 3v3h-7zM6.500 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  maison: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z', bon: 'M5 3h14v18l-3.500-2-3.500 2-3.500-2L5 21zM9 8h6M9 12h6', etagere: 'M4 3v18M20 3v18M4 10h16M4 18h16M7 5.500h4V10H7zM13 13.500h4V18h-4z',
  cahier: 'M5 3h14v18H5zM9 3v18M12.500 8h3.500M12.500 12h3.500', argent: 'M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 9.500h.01M18 14.500h.01', yeux: 'M2 12c3-5 6.500-7 10-7s7 2 10 7c-3 5-6.500 7-10 7s-7-2-10-7zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  gens: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c.5-4 3-6 6.500-6s6 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .8 3.200 2.600 3.500 5.500', page: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  points: 'M5 12h.01M12 12h.01M19 12h.01', sortie: 'M14 4H5v16h9M10 12h11M17 8l4 4-4 4', alerte: 'M12 4 2.500 20h19zM12 10v4.500M12 17.500h.01', telecharger: 'M12 4v11M7 11l5 5 5-5M4 20h16', envoyer: 'M12 20V9M7 13l5-5 5 5M4 4h16', cadenas: 'M5 11h14v10H5zM8 11V7.500a4 4 0 0 1 8 0V11',
  carreaux: 'M3 3h18v18H3zM3 12h18M12 3v18', goutte: 'M12 3s6.500 7 6.500 11.500a6.500 6.500 0 0 1-13 0C5.500 10 12 3 12 3z', eclair: 'M13 2 4 14h7l-1 8 9-12h-7z', pinceau: 'M4 4h14v6H4zM18 7h3v5h-9v3M10 15h4v6h-4z',
  calcul: 'M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01', toit: 'M2 12 12 4l10 8M5 10v10h14V10', chambre: 'M4 20V5h16v15M4 20h16M9 20v-8h6v8', cloture: 'M3 8h18M3 15h18M6 4v16M12 4v16M18 4v16',
  coupure: 'M3 3l18 18M8.500 16a5 5 0 0 1 7 0M5 12.500a10 10 0 0 1 4-2.400M14.500 10a10 10 0 0 1 4.500 2.500M2 9a15 15 0 0 1 4.500-2.900M11 5a15 15 0 0 1 11 4M12 20h.01',
  reseau: 'M8.500 16a5 5 0 0 1 7 0M5 12.500a10 10 0 0 1 14 0M2 9a15 15 0 0 1 20 0M12 20h.01', echange: 'M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4', compter: 'M5 4h14v17H5zM9 3h6v3H9zM8.500 11l1.500 1.500 2.500-2.500M8.500 16.500 10 18l2.500-2.500M15 11.500h1.500M15 17h1.500',
  imprimer: 'M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z', reglage: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4.500v5M8 14.500v5', etoile: 'm12 4 2.500 5.200 5.500.8-4 4 1 5.700-5-2.800-5 2.800 1-5.700-4-4 5.500-.8z', question: 'M4 4h16v13H11l-4 4v-4H4zM10 8.500a2 2 0 1 1 2.800 2c-.6.3-.8.600-.8 1.200M12 14h.01', moto: 'M5.500 18a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM18.500 18a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM8 15.500h8L13 7h3M3 10h9',
}
export const icone = (nom) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${TRACES[nom]}"/></svg>`
// une photo prise par le patron voyage dans le journal, en « data: »
const adresse = (id, fichier) => (id.startsWith('data:image/') ? id : `${RACINE}photos/${fichier}`)
export const photo = (id, texte = '') => `<img src="${adresse(id, `petites/${id}.webp`)}" alt="${esc(texte)}" loading="lazy" decoding="async" width="240" height="240">`
export const grandePhoto = (id, texte = '') => `<img src="${adresse(id, `${id}.jpg`)}" alt="${esc(texte)}" width="560" height="560">`

export const COULEURS = [
  ['Jaune', '#ffc800', '#14242b'],
  ['Orange', '#f26b1d', '#14242b'],
  ['Vert', '#17784a', '#ffffff'],
  ['Bleu', '#1b5fae', '#ffffff'],
  ['Rouge', '#b92a20', '#ffffff'],
]
export const LOGOS = ['L’écrou', 'Le toit', 'Les fers']

const CLE_BOUTIQUE = 'demo-boutique-v6'
const deuxBoutiques = () => REGLAGES.boutiques.map((b) => ({ ...b }))
// un rayon « en option » est fermé tant que le patron ne l'ouvre pas
const OPTIONS = RAYONS.filter((r) => r.option).map((r) => r.id)
const boutiqueVide = () => ({ chez: null, nom: '', livre: true, logo: 0, couleur: 0, eteints: [...OPTIONS], options: OPTIONS, lieux: deuxBoutiques() })
const gardee = lireGarde(CLE_BOUTIQUE, {})
export const boutique = { ...boutiqueVide(), ...gardee }
// un téléphone qui a déjà ouvert la démo ne connaît pas les rayons ajoutés depuis
if (gardee.eteints) Object.assign(boutique, { eteints: [...new Set([...gardee.eteints, ...OPTIONS.filter((id) => !gardee.options?.includes(id))])], options: OPTIONS })
export const garderBoutique = () => garder(CLE_BOUTIQUE, boutique)

// la boutique telle que nous l'avons préparée, avant que le patron y touche
function boutiquePreparee(chez) {
  const { edition, nom, couleur, options, lieux } = CLIENTS[chez]
  return { ...boutiqueVide(), chez, edition, nom, couleur, logo: LOGOS.length, eteints: OPTIONS.filter((id) => !options.includes(id)), lieux: lieux.map((l) => ({ ...l })) }
}
export const modeleDeLieu = (i) => (CLIENTS[boutique.chez]?.lieux ?? REGLAGES.boutiques)[i]

// un lien préparé porte déjà le nom de la boutique
const lien = new URLSearchParams(location.search)
const chez = Object.hasOwn(CLIENTS, lien.get('chez') ?? '') ? lien.get('chez') : null
// rouvrir le même lien ne défait pas ce que le patron a changé
if (chez && (boutique.chez !== chez || boutique.edition !== CLIENTS[chez].edition)) Object.assign(boutique, boutiquePreparee(chez))
if (lien.has('nom')) {
  const entier = (cle, max) => Math.min(max, Math.max(0, Number(lien.get(cle)) || 0))
  const mot = (cle, taille) => (lien.get(cle) ?? '').slice(0, taille)
  const tel = (cle) => (lien.get(cle) ?? '').replace(/\D/g, '').slice(0, 15)
  const [premiere, seconde] = deuxBoutiques()
  // les liens déjà envoyés parlent d'une seule boutique, à Parakou : ils continuent de marcher
  const lieux = lien.has('b1')
    ? [[premiere, '1'], [seconde, '2']].filter(([, n]) => lien.get(`b${n}`)).map(([b, n]) => ({ ...b, nom: mot(`b${n}`, 40), tel: tel(`t${n}`), adresse: mot(`a${n}`, 80) || b.adresse, heures: mot(`h${n}`, 60) || b.heures, carte: mot(`c${n}`, 120) || `${mot(`b${n}`, 40)}, Bénin` }))
    : [{ ...premiere, nom: [mot('quartier', 40).trim(), 'Parakou'].filter(Boolean).join(', '), tel: tel('tel'), heures: mot('heures', 60) || premiere.heures, carte: [mot('quartier', 40).trim(), 'Parakou, Bénin'].filter(Boolean).join(', ') }]
  const rayons = (cle) => (lien.get(cle) ?? '').split('.').filter((id) => RAYONS.some((r) => r.id === id))
  const [sans, avec] = [rayons('sans'), rayons('avec')]
  Object.assign(boutique, {
    chez, nom: mot('nom', 60), livre: lien.get('livre') !== '0', logo: entier('logo', LOGOS.length - (chez ? 0 : 1)), couleur: entier('couleur', COULEURS.length - 1),
    eteints: [...new Set([...sans, ...OPTIONS.filter((id) => !avec.includes(id))])], lieux,
  })
}
if (chez || lien.has('nom')) {
  garderBoutique()
  history.replaceState(null, '', location.pathname + location.hash)
}
if (CLIENTS[boutique.chez]) prendreSaListe(CLIENTS[boutique.chez])

const pareil = (a, b) => Object.keys(b).every((cle) => JSON.stringify(a[cle]) === JSON.stringify(b[cle]))
export function lienVers(dossier) {
  if (boutique.chez && pareil(boutique, boutiquePreparee(boutique.chez))) return `${RACINE}${dossier}?chez=${boutique.chez}`
  const q = { ...(boutique.chez ? { chez: boutique.chez } : {}), nom: boutique.nom.trim() || 'Votre quincaillerie', livre: boutique.livre ? '1' : '0', logo: boutique.logo, couleur: boutique.couleur, sans: boutique.eteints.join('.'), avec: OPTIONS.filter((id) => !boutique.eteints.includes(id)).join('.') }
  boutique.lieux.forEach((b, i) => Object.assign(q, { [`b${i + 1}`]: b.nom, [`t${i + 1}`]: b.tel, [`a${i + 1}`]: b.adresse, [`h${i + 1}`]: b.heures, [`c${i + 1}`]: b.carte }))
  return `${RACINE}${dossier}?${new URLSearchParams(q)}`
}

export const nomAffiche = () => boutique.nom.trim() || 'Votre quincaillerie'
export const lieuDe = (id) => boutique.lieux.find((b) => b.id === id)
export const nomsDesLieux = () => boutique.lieux.map((b) => b.nom).join(' et ')
export const rayonsOuverts = () => RAYONS.filter((r) => !boutique.eteints.includes(r.id))
export const lienCarte = (b) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.carte)}`
export const aCompleter = (texte) => /compléter/.test(texte)

// « La Solidarité » ne se coupe pas en deux sur l'enseigne
export const lier = (nom) => nom.replace(/(^|\s)(la|le|les|l|de|du|des|et|au|aux|chez)\s+/gi, '$1$2\u00a0')
const PETITS_MOTS = new Set(['quincaillerie', 'ets', 'etablissement', 'etablissements', 'et', 'de', 'du', 'des', 'chez', 'sarl'])
function initiales(nom) {
  const mots = nom.split(/[\s'’.-]+/).filter(Boolean)
  const utiles = mots.filter((mot) => !PETITS_MOTS.has(sansAccent(mot)))
  return (utiles.length ? utiles : mots).slice(0, 2).map((mot) => mot[0].toUpperCase()).join('') || 'Q'
}
// la lettre rétrécit quand le nom s'allonge, et un mot ne se coupe jamais en deux (--mot sert au calcul en CSS)
export function tailleNom(nom, grand, petit) {
  const plusLong = Math.max(...nom.split(/[^\S\u00a0]+/).map((mot) => mot.length))
  const taille = Math.max(petit, Math.min(grand, (grand * 20) / Math.max(nom.length, 20), (grand * 10.5) / Math.max(plusLong, 10.5)))
  return `--t:${taille.toFixed(2)}rem;--mot:${Math.max(plusLong, 6)}`
}

const ENCRE = '#14242b'
const lettres = (texte, x, y, taille, couleur) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="'Barlow Condensed',sans-serif" font-weight="700" font-size="${texte.length > 1 ? taille : taille * 1.15}" fill="${couleur}">${esc(texte)}</text>`
const sonVraiLogo = (modele = boutique.logo) => (modele === LOGOS.length ? CLIENTS[boutique.chez] : null)
const HEXAGONE = 'M62 4 111 32v56l-49 28-49-28V32z'
// trois marques dans le même panneau à six côtés : l'écrou, le toit en tôle ondulée, la botte de fers vue du bout
export function dessinLogo(modele, nom, fond) {
  if (sonVraiLogo(modele)) return sonVraiLogo(modele).dessin(false, true)
  const ini = initiales(nom)
  const panneau = `<path d="${HEXAGONE}" fill="${fond}" stroke="${ENCRE}" stroke-width="5" stroke-linejoin="round"/>`
  if (modele === 1) {
    const nervures = [[39, 48], [47, 41], [55, 34], [69, 34], [77, 41], [85, 48]].map(([x, haut]) => `M${x} ${haut}V60`).join('')
    return `${panneau}<path d="M25 61 62 28l37 33z" fill="#fff"/><path d="${nervures}" stroke="${ENCRE}" stroke-width="3"/><path d="M62 32V60" stroke="${ENCRE}" stroke-width="3"/><path d="M25 61 62 28l37 33z" fill="none" stroke="${ENCRE}" stroke-width="5.5" stroke-linejoin="round"/>${lettres(ini, 62, 96, 36, ['#ffffff', '#ffc800', '#f26b1d'].includes(fond) ? ENCRE : '#ffffff')}`
  }
  if (modele === 2) {
    const ronds = [[62, 60], [62, 34], [84.5, 47], [84.5, 73], [62, 86], [39.5, 73], [39.5, 47]]
    return `${panneau}${ronds.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="11.5" fill="${i ? ENCRE : '#fff'}" stroke="${ENCRE}" stroke-width="3"/>${i ? `<circle cx="${x}" cy="${y}" r="5" fill="none" stroke="${fond}" stroke-width="2"/>` : ''}`).join('')}${lettres(ini.slice(0, 1), 62, 66, 14, ENCRE)}`
  }
  return `${panneau}<circle cx="62" cy="60" r="35" fill="#fff" stroke="${ENCRE}" stroke-width="4"/>${lettres(ini, 62, 76, 46, ENCRE)}`
}
// posé sur sa propre couleur, le panneau disparaîtrait : il devient blanc
export const logo = (modele = boutique.logo, surMarque = false) => `<svg viewBox="0 0 124 120" aria-hidden="true">${surMarque && sonVraiLogo(modele) ? sonVraiLogo(modele).dessin(true, true) : dessinLogo(modele, nomAffiche(), surMarque ? '#ffffff' : COULEURS[boutique.couleur][1])}</svg>`
export const enseigne = (dessous) => `<div class="enseigne">${logo(undefined, true)}<div><strong style="${tailleNom(nomAffiche(), 2.75, 1.375)}">${esc(lier(nomAffiche()))}</strong><em>${esc(dessous)}</em></div></div>`

function couperEnLignes(texte, largeur) {
  const lignes = ['']
  for (const mot of lier(texte).split(/ +/)) {
    const suite = `${lignes.at(-1)} ${mot}`.trimStart()
    if (suite.length > largeur && lignes.at(-1)) lignes.push(mot)
    else lignes[lignes.length - 1] = suite
  }
  return lignes.slice(0, 3)
}
// le logo en image, pour le garder ou le poser en haut d'un PDF
export async function logoEnImage(avecNom, cote = 1200) {
  const police = await fetch(`${RACINE}polices/BarlowCondensed-700.woff2`).then((r) => r.arrayBuffer())
  const code = btoa(Array.from(new Uint8Array(police), (o) => String.fromCharCode(o)).join(''))
  const client = sonVraiLogo()
  const dessin = client ? client.rond() : dessinLogo(boutique.logo, nomAffiche(), COULEURS[boutique.couleur][1])
  // son vrai logo porte déjà le nom
  const lignes = client ? [] : couperEnLignes(nomAffiche().toUpperCase(), 18)
  const corps = lignes.length > 2 ? 12 : 14
  const texte = lignes.map((l, i) => `<text x="100" y="${163 + i * corps * 1.05}" text-anchor="middle" font-family="'Barlow Condensed'" font-weight="700" font-size="${corps}" fill="${ENCRE}">${esc(l)}</text>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${avecNom ? '0 0 200 200' : '0 0 124 120'}" width="${cote}" height="${cote}"><defs><style>@font-face{font-family:'Barlow Condensed';font-weight:700;src:url(data:font/woff2;base64,${code})}</style></defs>${avecNom ? `<rect width="200" height="200" fill="#fff"/><g transform="${client ? 'translate(7 10) scale(1.5)' : 'translate(38 24)'}">${dessin}</g>${texte}` : dessin}</svg>`
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await image.decode()
  const toile = Object.assign(document.createElement('canvas'), { width: cote, height: cote })
  toile.getContext('2d').drawImage(image, 0, 0, cote, cote)
  return toile
}

export function numero(tel) {
  const chiffres = String(tel ?? '').replace(/\D/g, '')
  return /^01\d{8}$/.test(chiffres) ? `229${chiffres}` : chiffres
}
export const whatsapp = (texte, tel = '') => window.open(`https://wa.me/${numero(tel)}?text=${encodeURIComponent(texte)}`, '_blank', 'noopener')

export function habiller() {
  const [, fond, sur] = COULEURS[boutique.couleur]
  document.documentElement.style.setProperty('--marque', fond)
  document.documentElement.style.setProperty('--sur-marque', sur)
}

// ni « ? » seul au début d'une ligne, ni « 3 » séparé de « m »
export function lierPonctuation(racine) {
  const textes = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT)
  while (textes.nextNode()) {
    const t = textes.currentNode
    const lie = t.data.replace(/« /g, '«\u00a0').replace(/ ([»?!:;])/g, '\u00a0$1').replace(/(\d) (?=(?:mm|cm|m²|m|kg|F)(?![\p{L}\d]))/gu, '$1\u00a0')
    if (lie !== t.data) t.data = lie
  }
}

/* ---------- la feuille qui monte, et l'annonce ---------- */
export const GESTES = { fermer: () => $('#feuille').close() }
export function ouvrir(titre, contenu, large = false) {
  const f = $('#feuille')
  f.className = large ? 'large' : ''
  f.innerHTML = `<div class="dans"><div class="titre"><h2 id="feuille-titre" tabindex="-1">${titre}</h2><button class="fermer" data-a="fermer" aria-label="Fermer">${icone('fermer')}</button></div>${contenu}</div>`
  lierPonctuation(f)
  if (!f.open) { f.showModal(); $('#feuille-titre').focus() }
  f.scrollTop = 0
}
export const fermer = () => { if ($('#feuille').open) $('#feuille').close() }
let minuterie
export function annoncer(texte) {
  const a = $('#annonce')
  a.textContent = texte
  lierPonctuation(a)
  a.classList.add('vu')
  clearTimeout(minuterie)
  minuterie = setTimeout(() => a.classList.remove('vu'), 3200)
}
document.addEventListener('click', (e) => {
  if (e.target.id === 'feuille') return e.target.close()
  const bouton = e.target.closest('[data-a]')
  if (bouton) GESTES[bouton.dataset.a]?.(bouton.dataset, bouton)
})

// une photo qui ne s'ouvre pas laisse un hexagone gris, pas une image cassée
document.addEventListener('error', (e) => {
  if (!e.target.matches?.('img:not(.sans-photo)')) return
  e.target.classList.add('sans-photo')
  e.target.src = `${RACINE}icone-192.png`
}, true)

// une fois ouverte, la démo marche même si le réseau tombe. Sur « localhost » rien n'est gardé, pour pouvoir travailler dessus.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1')) {
  const dejaInstalle = navigator.serviceWorker.controller !== null
  navigator.serviceWorker.register(`${RACINE}sw.js`).catch((e) => console.warn('hors connexion indisponible', e))
  // nouvelle version : on recharge, sauf si quelqu'un est en train d'écrire
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (dejaInstalle && !$('#feuille')?.open && !document.activeElement?.matches('input, textarea, select')) location.reload()
  })
}
