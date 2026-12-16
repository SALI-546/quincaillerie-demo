'use strict'
// Le nom, le logo et la couleur de la boutique : partagés par le site et le logiciel, gardés dans ce navigateur.
const RACINE = new URL('..', document.currentScript.src).href

const $ = (selecteur, racine = document) => racine.querySelector(selecteur)
const $$ = (selecteur, racine = document) => [...racine.querySelectorAll(selecteur)]
const esc = (texte) => String(texte ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const milliers = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
// l'espace fine du français disparaît sur un petit écran : on met une vraie espace
const nombre = (n) => milliers.format(n).replace(/ /g, ' ')
const pluriel = (n, un, plusieurs) => `${nombre(n)} ${n > 1 ? plusieurs : un}`
const sansAccent = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const ensemble = (n) => Math.round(n * 100) / 100
const lireQuantite = (texte) => {
  const n = Number(String(texte).trim().replace(',', '.'))
  return Number.isFinite(n) && n > 0 ? ensemble(n) : null
}
const chercherProduits = (liste, texte) => {
  const mots = sansAccent(texte).split(/\s+/).filter(Boolean)
  return liste.filter((p) => mots.every((mot) => sansAccent(`${p.nom} ${p.dit} ${RAYONS.find((r) => r.id === p.rayon).nom}`).includes(mot)))
}

const TRACES = {
  loupe: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500 21 21',
  plus: 'M12 5v14M5 12h14', moins: 'M5 12h14', fermer: 'M6 6l12 12M18 6 6 18', coche: 'M4 12.500 9.500 18 20 6.500',
  corbeille: 'M4 7h16M9 7V4h6v3M6.500 7l1 14h9l1-14', fleche: 'M5 12h14M13 6l6 6-6 6', retour: 'M19 12H5M11 6l-6 6 6 6',
  panier: 'M3 4h3l2.500 11h10L21 7H7M9.500 20h.01M17 20h.01', lieu: 'M12 21c5-5.500 7-9 7-11.500a7 7 0 0 0-14 0C5 12 7 15.500 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  horloge: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3.500 2', telephone: 'M6 3h4l1.500 5-2.500 1.500a12 12 0 0 0 5.500 5.500L16 12.500l5 1.500v4a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z',
  camion: 'M2 6h12v10H2zM14 10h4l3 3v3h-7zM6.500 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  maison: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z', bon: 'M5 3h14v18l-3.500-2-3.500 2-3.500-2L5 21zM9 8h6M9 12h6', etagere: 'M4 3v18M20 3v18M4 10h16M4 18h16M7 5.500h4V10H7zM13 13.500h4V18h-4z',
  cahier: 'M5 3h14v18H5zM9 3v18M12.500 8h3.500M12.500 12h3.500', argent: 'M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 9.500h.01M18 14.500h.01', yeux: 'M2 12c3-5 6.500-7 10-7s7 2 10 7c-3 5-6.500 7-10 7s-7-2-10-7zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  gens: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c.5-4 3-6 6.500-6s6 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .8 3.200 2.600 3.500 5.500', page: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  points: 'M5 12h.01M12 12h.01M19 12h.01', sortie: 'M14 4H5v16h9M10 12h11M17 8l4 4-4 4', alerte: 'M12 4 2.500 20h19zM12 10v4.500M12 17.500h.01', telecharger: 'M12 4v11M7 11l5 5 5-5M4 20h16', cadenas: 'M5 11h14v10H5zM8 11V7.500a4 4 0 0 1 8 0V11',
}
const icone = (nom) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${TRACES[nom]}"/></svg>`
const photo = (id, texte = '') => `<img src="${RACINE}photos/${id}.jpg" alt="${esc(texte)}" loading="lazy" width="560" height="560">`

const COULEURS = [
  ['Jaune', '#ffc800', '#14242b'],
  ['Orange', '#f26b1d', '#14242b'],
  ['Vert', '#17784a', '#ffffff'],
  ['Bleu', '#1b5fae', '#ffffff'],
  ['Rouge', '#b92a20', '#ffffff'],
]
const CLE_BOUTIQUE = 'demo-boutique-v3'
const boutiqueVide = () => ({ nom: '', quartier: '', tel: '', heures: '', livre: true, logo: 0, couleur: 0, eteints: [] })
function lireGarde(cle, defaut) {
  try {
    return JSON.parse(localStorage.getItem(cle)) ?? defaut
  } catch (erreur) {
    console.warn('mémoire du navigateur illisible', cle, erreur)
    return defaut
  }
}
function garder(cle, valeur) {
  try {
    localStorage.setItem(cle, JSON.stringify(valeur))
  } catch (erreur) {
    console.warn('rien ne sera gardé dans ce navigateur', cle, erreur)
  }
}
const boutique = { ...boutiqueVide(), ...lireGarde(CLE_BOUTIQUE, {}) }
const garderBoutique = () => garder(CLE_BOUTIQUE, boutique)

// un lien préparé porte déjà le nom de la boutique
const lien = new URLSearchParams(location.search)
if (lien.has('nom')) {
  const entier = (cle, max) => Math.min(max, Math.max(0, Number(lien.get(cle)) || 0))
  Object.assign(boutique, {
    nom: lien.get('nom').slice(0, 60),
    quartier: (lien.get('quartier') ?? '').slice(0, 40),
    tel: (lien.get('tel') ?? '').replace(/\D/g, '').slice(0, 15),
    heures: (lien.get('heures') ?? '').slice(0, 60),
    livre: lien.get('livre') !== '0',
    logo: entier('logo', 2),
    couleur: entier('couleur', COULEURS.length - 1),
    eteints: (lien.get('sans') ?? '').split('.').filter((id) => RAYONS.some((r) => r.id === id)),
  })
  garderBoutique()
  history.replaceState(null, '', location.pathname + location.hash)
}
const lienVers = (dossier) =>
  `${RACINE}${dossier}?${new URLSearchParams({ nom: boutique.nom.trim() || 'Votre quincaillerie', quartier: boutique.quartier, tel: boutique.tel, heures: boutique.heures, livre: boutique.livre ? '1' : '0', logo: boutique.logo, couleur: boutique.couleur, sans: boutique.eteints.join('.') })}`

const nomAffiche = () => boutique.nom.trim() || 'Votre quincaillerie'
const lieu = () => [boutique.quartier.trim(), 'Parakou'].filter(Boolean).join(', ')
const rayonsOuverts = () => RAYONS.filter((r) => !boutique.eteints.includes(r.id))
const enVente = () => PRODUITS.filter((p) => !boutique.eteints.includes(p.rayon))
// « La Solidarité » ne se coupe pas en deux sur l'enseigne
const lier = (nom) => nom.replace(/(^|\s)(la|le|les|l|de|du|des|et|au|aux|chez)\s+/gi, '$1$2 ')
const PETITS_MOTS = new Set(['quincaillerie', 'ets', 'etablissement', 'etablissements', 'et', 'de', 'du', 'des', 'chez', 'sarl'])
function initiales(nom) {
  const mots = nom.split(/[\s'’.-]+/).filter(Boolean)
  const utiles = mots.filter((mot) => !PETITS_MOTS.has(sansAccent(mot)))
  return (utiles.length ? utiles : mots).slice(0, 2).map((mot) => mot[0].toUpperCase()).join('') || 'Q'
}
// la lettre rétrécit quand le nom s'allonge
function tailleNom(nom, grand, petit) {
  const plusLong = Math.max(...nom.split(/\s+/).map((mot) => mot.length))
  return `${Math.max(petit, Math.min(grand, (grand * 20) / Math.max(nom.length, 20), (grand * 10.5) / Math.max(plusLong, 10.5))).toFixed(2)}rem`
}

const lettres = (texte, x, y, taille, couleur) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="'Barlow Condensed',sans-serif" font-weight="700" font-size="${texte.length > 1 ? taille : taille * 1.15}" fill="${couleur}">${esc(texte)}</text>`
// trois marques dessinées à partir du nom : l'écrou, le mètre ruban, le marteau
function dessinLogo(modele, nom, fond) {
  const encre = '#14242b'
  const ini = initiales(nom)
  if (modele === 1) {
    const traits = [0, 1, 2, 3, 4].map((i) => `<path d="M${97 + i * 5} 90v${i % 2 ? 5 : 8}" stroke="${encre}" stroke-width="2"/>`).join('')
    return `<path d="M60 90h60v15H60z" fill="#fff" stroke="${encre}" stroke-width="3"/>${traits}<path d="M116 88v22h4V88z" fill="${encre}"/><path d="M34 12h34a30 30 0 0 1 30 30v48a16 16 0 0 1-16 16H22A16 16 0 0 1 6 90V40a28 28 0 0 1 28-28z" fill="${fond}" stroke="${encre}" stroke-width="5"/><circle cx="52" cy="59" r="33" fill="#fff" stroke="${encre}" stroke-width="4"/>${lettres(ini, 52, 74, 42, encre)}`
  }
  if (modele === 2) {
    const clair = fond === '#ffc800' || fond === '#f26b1d' || fond === '#ffffff'
    return `<circle cx="60" cy="60" r="55" fill="${encre}" stroke="#fff" stroke-width="4"/><g transform="rotate(-38 60 60)"><rect x="54" y="38" width="12" height="62" rx="5" fill="#fff"/><path d="M28 18h44c12 0 20 5 24 17-8-4-16-5-24-3v10H28z" fill="${fond}"/></g><path d="M62 72h52v34H62z" fill="${fond}" stroke="${encre}" stroke-width="4"/>${lettres(ini, 88, 99, 32, clair ? encre : '#ffffff')}`
  }
  return `<path d="M60 4 109 32v56l-49 28-49-28V32z" fill="${fond}" stroke="${encre}" stroke-width="5" stroke-linejoin="round"/><circle cx="60" cy="60" r="35" fill="#fff" stroke="${encre}" stroke-width="4"/>${lettres(ini, 60, 76, 46, encre)}`
}
// posé sur sa propre couleur, l'écrou disparaîtrait : il devient blanc
const logo = (modele = boutique.logo, surMarque = false) => `<svg viewBox="0 0 124 120" aria-hidden="true">${dessinLogo(modele, nomAffiche(), surMarque ? '#ffffff' : COULEURS[boutique.couleur][1])}</svg>`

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
async function logoEnImage(avecNom, cote = 1200) {
  const police = await fetch(`${RACINE}polices/BarlowCondensed-700.woff2`).then((r) => r.arrayBuffer())
  const code = btoa(Array.from(new Uint8Array(police), (o) => String.fromCharCode(o)).join(''))
  const dessin = dessinLogo(boutique.logo, nomAffiche(), COULEURS[boutique.couleur][1])
  const lignes = couperEnLignes(nomAffiche().toUpperCase(), 18)
  const corps = lignes.length > 2 ? 12 : 14
  const texte = lignes.map((l, i) => `<text x="100" y="${163 + i * corps * 1.05}" text-anchor="middle" font-family="'Barlow Condensed'" font-weight="700" font-size="${corps}" fill="#14242b">${esc(l)}</text>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${avecNom ? '0 0 200 200' : '0 0 124 120'}" width="${cote}" height="${cote}"><defs><style>@font-face{font-family:'Barlow Condensed';font-weight:700;src:url(data:font/woff2;base64,${code})}</style></defs>${avecNom ? `<rect width="200" height="200" fill="#fff"/><g transform="translate(40 24)">${dessin}</g>${texte}` : dessin}</svg>`
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await image.decode()
  const toile = Object.assign(document.createElement('canvas'), { width: cote, height: cote })
  toile.getContext('2d').drawImage(image, 0, 0, cote, cote)
  return toile
}
function telecharger(fichier, nom) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(fichier), download: nom })
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 8000)
}
const nomDeFichier = (texte) => sansAccent(texte).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function numero(tel) {
  const chiffres = String(tel ?? '').replace(/\D/g, '')
  return /^01\d{8}$/.test(chiffres) ? `229${chiffres}` : chiffres
}
const whatsapp = (texte, tel = '') => window.open(`https://wa.me/${numero(tel)}?text=${encodeURIComponent(texte)}`, '_blank', 'noopener')

function habiller() {
  const [, fond, sur] = COULEURS[boutique.couleur]
  document.documentElement.style.setProperty('--marque', fond)
  document.documentElement.style.setProperty('--sur-marque', sur)
}

/* ---------- la feuille qui monte, et l'annonce ---------- */
const GESTES = { fermer: () => $('#feuille').close() }
function ouvrir(titre, contenu, large = false) {
  const f = $('#feuille')
  f.className = large ? 'large' : ''
  f.innerHTML = `<div class="dans"><div class="titre"><h2 id="feuille-titre">${titre}</h2><button class="fermer" data-a="fermer" aria-label="Fermer">${icone('fermer')}</button></div>${contenu}</div>`
  if (!f.open) f.showModal()
  f.scrollTop = 0
}
let minuterie
function annoncer(texte) {
  const a = $('#annonce')
  a.textContent = texte
  a.classList.add('vu')
  clearTimeout(minuterie)
  minuterie = setTimeout(() => a.classList.remove('vu'), 2800)
}
document.addEventListener('click', (e) => {
  if (e.target.id === 'feuille') return e.target.close()
  const bouton = e.target.closest('[data-a]')
  if (bouton) GESTES[bouton.dataset.a]?.(bouton.dataset, bouton)
})

// choisir une unité et une quantité : la même boîte sur le site et au comptoir
let choix = null
function demanderQuantite({ id, u = 0, q = 1, titre, bouton, geste, effet = () => '', bloque = () => false }) {
  choix = { id, u, q, titre, bouton, geste, effet, bloque }
  dessinerChoix()
}
function dessinerChoix() {
  const p = produit(choix.id)
  ouvrir(
    choix.titre ?? p.nom,
    `<div class="fiche"><div class="fiche-photo">${photo(p.id, p.nom)}</div><div class="fiche-dit"><p class="doux">${p.dit}</p>
    ${p.unites.length > 1 ? `<div class="choix" role="group" aria-label="Vendu">${p.unites.map((x, i) => `<button data-a="unite" data-id="${i}" aria-pressed="${choix.u === i}"><b>${leLa(x)[0].toUpperCase()}${leLa(x).slice(1)}</b>${x.facteur > 1 ? pluriel(x.facteur, p.unites[0].nom, p.unites[0].pluriel) : 'au détail'}</button>`).join('')}</div>` : ''}
    <div><label for="quantite" class="etiquette">Combien ?</label><div class="combien"><button data-a="quantite" data-n="-1" aria-label="Moins">${icone('moins')}</button><input id="quantite" inputmode="decimal" autocomplete="off" value="${esc(String(choix.q).replace('.', ','))}"><button data-a="quantite" data-n="1" aria-label="Plus">${icone('plus')}</button></div></div>
    <div id="effet"></div><button class="b or large" id="valider-choix" data-a="choix-ok">${choix.bouton}</button></div></div>`,
    true,
  )
  dessinerEffet()
}
function dessinerEffet() {
  const q = lireQuantite(choix.q)
  const arret = !q || choix.bloque(q * produit(choix.id).unites[choix.u].facteur)
  $('#valider-choix').disabled = arret
  $('#effet').innerHTML = q ? choix.effet(ensemble(q * produit(choix.id).unites[choix.u].facteur), q) : '<p class="alerte">Écrivez un nombre, par exemple 3 ou 2,5.</p>'
}
Object.assign(GESTES, {
  unite(d) { choix.u = Number(d.id); dessinerChoix(); $(`#feuille [data-a="unite"][data-id="${d.id}"]`).focus() },
  quantite(d) { choix.q = Math.max(1, ensemble((lireQuantite(choix.q) ?? 0) + Number(d.n))); $('#quantite').value = String(choix.q).replace('.', ','); dessinerEffet() },
  'choix-ok'() { const { geste, id, u } = choix; const q = lireQuantite(choix.q); if (q) geste({ id, u, q }) },
})
document.addEventListener('input', (e) => { if (e.target.id === 'quantite') { choix.q = e.target.value; dessinerEffet() } })

// une fois ouverte, la démo marche même si le réseau tombe dans la boutique
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register(`${RACINE}sw.js`).catch((e) => console.warn('hors connexion indisponible', e))
