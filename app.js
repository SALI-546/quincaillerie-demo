'use strict'

/* ---------- petits outils ---------- */
const $ = (selecteur, racine = document) => racine.querySelector(selecteur)
const esc = (texte) => String(texte ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const milliers = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
// l'espace fine du français disparaît sur un petit écran : « 35000 » ; on met une vraie espace
const nombre = { format: (n) => milliers.format(n).replace(/\u202f/g, '\u00a0') }
const argent = (montant) => `${nombre.format(Math.round(montant))} F`
const heure = (t) => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
const jourCourt = (t) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
const cleDuJour = (t = Date.now()) => new Date(t).toDateString()
const ensemble = (n) => Math.round(n * 100) / 100
const sansAccent = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const pluriel = (n, un, plusieurs) => `${nombre.format(n)} ${n > 1 ? plusieurs : un}`

const TRACES = {
  vis: 'M8 3h8v3.5H8zM12 6.5V21M9 10l6 1.5M9 13.5l6 1.5M9.5 17l5 1.3',
  marteau: 'M3 4.5h11.5c3 0 5 1.2 6 4-2-.9-4-1-6-.5V10H3zM8 10v11h3.5V10',
  robinet: 'M3 9.5h9.5a6 6 0 0 1 6 6V18h-4v-2.5a2 2 0 0 0-2-2H3zM8.5 9.5V5M5 5h7M16.5 21v.5',
  prise: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 10.5v3M15 10.5v3',
  pinceau: 'M14.5 3 21 9.5 14.5 13 11 9.5zM11 9.5l3.5 3.5-2.3 2.3c.3 3.200-2.200 5.700-9.200 5.700 2-2 1.700-6 4.500-7.200z',
  cadenas: 'M5 11h14v10H5zM8 11V7.500a4 4 0 0 1 8 0V11M12 15v2.500',
  tole: 'M2 8c1.700-3 3.300-3 5 0s3.300 3 5 0 3.300-3 5 0 3.300 3 5 0M2 16c1.700-3 3.300-3 5 0s3.300 3 5 0 3.300-3 5 0 3.300 3 5 0',
  sac: 'M7 3h10l-1.500 4.500C18 10 19 13 19 16.500V21H5v-4.500C5 13 6 10 8.500 7.500zM8.500 7.500h7M9 14h6',
  ticket: 'M5 3h14v18l-3.500-2-3.500 2-3.500-2L5 21zM9 8h6M9 12h6',
  etagere: 'M4 3v18M20 3v18M4 10h16M4 18h16M7 5.500h4V10H7zM13 13.500h4V18h-4z',
  devis: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h4',
  cahier: 'M5 3h14v18H5zM9 3v18M12.500 8h3.500M12.500 12h3.500',
  soir: 'M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z',
  loupe: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500 21 21',
  plus: 'M12 5v14M5 12h14',
  moins: 'M5 12h14',
  fermer: 'M6 6l12 12M18 6 6 18',
  coche: 'M4 12.500 9.500 18 20 6.500',
  corbeille: 'M4 7h16M9 7V4h6v3M6.500 7l1 14h9l1-14',
}
const icone = (nom) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${TRACES[nom]}"/></svg>`

/* ---------- l'état, gardé dans le téléphone ---------- */
const CLE = 'demo-quincaillerie-v2'
const COULEURS = [
  ['Jaune', '#ffc800', '#14242b'],
  ['Orange', '#f26b1d', '#14242b'],
  ['Vert', '#17784a', '#ffffff'],
  ['Bleu', '#1b5fae', '#ffffff'],
  ['Rouge', '#b92a20', '#ffffff'],
]

function journeeDExemple() {
  const maintenant = Date.now()
  const minuit = new Date().setHours(0, 0, 0, 0)
  return {
    jour: cleDuJour(),
    ventes: VENTES_EXEMPLE.map((v, i) => {
      const lignes = v.lignes.map(([id, u, q]) => ({ id, u, q }))
      return { id: `ex${i}`, t: Math.max(minuit, maintenant - v.ilya * 60000), mode: v.mode, client: v.client, lignes, remise: 0, total: sommeDe(lignes) }
    }),
    paiements: [],
    credits: CREDITS_EXEMPLE.map((c, i) => ({ ...c, id: `cr${i}`, t: maintenant - c.jours * 86400000 })),
    devis: DEVIS_EXEMPLE.map((d, i) => ({ id: `dv${i}`, client: d.client, t: maintenant - d.jours * 86400000, lignes: d.lignes.map(([id, u, q]) => ({ id, u, q })) })),
    stock: Object.fromEntries(PRODUITS.map((p) => [p.id, p.stock])),
    ticket: [],
  }
}
const boutiqueVide = () => ({ nom: '', quartier: '', tel: '', heures: '', livre: false, logo: 0, couleur: 0, eteints: RAYONS.filter((r) => r.eteint).map((r) => r.id) })

const produit = (id) => PRODUITS.find((p) => p.id === id)
const prixLigne = (l) => produit(l.id).unites[l.u].prix * l.q
const baseLigne = (l) => ensemble(produit(l.id).unites[l.u].facteur * l.q)
function sommeDe(lignes) {
  return lignes.reduce((somme, l) => somme + prixLigne(l), 0)
}

function charger() {
  let garde = null
  try {
    garde = JSON.parse(localStorage.getItem(CLE))
  } catch (erreur) {
    console.warn('mémoire du téléphone illisible', erreur)
  }
  const etat = { boutique: boutiqueVide(), ...journeeDExemple(), ...garde }
  // un nouveau matin repart avec une journée d'exemple : « Ce soir » n'est jamais vide devant lui
  if (etat.jour !== cleDuJour()) Object.assign(etat, journeeDExemple())
  // un lien préparé porte déjà le nom de la boutique
  const lien = new URLSearchParams(location.search)
  if (lien.has('nom')) {
    const eteints = lien.has('sans') ? lien.get('sans').split('.').filter(Boolean) : etat.boutique.eteints
    etat.boutique = {
      nom: lien.get('nom').slice(0, 60),
      quartier: (lien.get('quartier') ?? '').slice(0, 40),
      tel: (lien.get('tel') ?? '').replace(/\D/g, '').slice(0, 15),
      heures: (lien.get('heures') ?? '').slice(0, 60),
      livre: lien.get('livre') === '1',
      logo: Math.min(2, Math.max(0, Number(lien.get('logo')) || 0)),
      couleur: Math.min(COULEURS.length - 1, Math.max(0, Number(lien.get('couleur')) || 0)),
      eteints,
    }
    history.replaceState(null, '', location.pathname + (location.hash || '#site'))
  }
  return etat
}
const etat = charger()
function garder() {
  try {
    localStorage.setItem(CLE, JSON.stringify(etat))
  } catch (erreur) {
    console.warn('rien ne sera gardé sur ce téléphone', erreur)
  }
}

/* ---------- son nom, son logo ---------- */
const nomAffiche = () => etat.boutique.nom.trim() || 'Votre quincaillerie'
// « La Solidarité » ne se coupe pas en deux sur l'enseigne
const lier = (nom) => nom.replace(/(^|\s)(la|le|les|l|de|du|des|et|au|aux|chez)\s+/gi, '$1$2\u00a0')
const lieu = () => [etat.boutique.quartier.trim(), 'Parakou'].filter(Boolean).join(', ')
const PETITS_MOTS = new Set(['quincaillerie', 'ets', 'etablissement', 'etablissements', 'et', 'de', 'du', 'des', 'chez', 'sarl'])
function initiales(nom) {
  const mots = nom.split(/[\s'’.-]+/).filter(Boolean)
  const utiles = mots.filter((mot) => !PETITS_MOTS.has(sansAccent(mot)))
  const retenus = (utiles.length ? utiles : mots).slice(0, 2)
  return retenus.map((mot) => mot[0].toUpperCase()).join('') || 'Q'
}
// la lettre rétrécit quand le nom s'allonge : l'enseigne garde trois lignes au plus
function tailleNom(nom, grand, petit) {
  const plusLong = Math.max(...nom.split(/\s+/).map((mot) => mot.length))
  const t = Math.min(grand, grand * (15 / Math.max(nom.length, 15)) * 1.35, grand * (9 / Math.max(plusLong, 9)) * 1.15)
  return `${Math.max(petit, t).toFixed(2)}rem`
}

const lettres = (texte, x, y, taille, couleur) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="'Barlow Condensed',sans-serif" font-weight="700" font-size="${texte.length > 1 ? taille : taille * 1.15}" fill="${couleur}">${esc(texte)}</text>`

// trois marques dessinées à partir du nom : l'écrou, le mètre ruban, le marteau
function dessinLogo(modele, nom, fond, encre, vide) {
  const ini = initiales(nom)
  if (modele === 1) {
    const traits = [0, 1, 2, 3, 4].map((i) => `<path d="M${97 + i * 5} 90v${i % 2 ? 5 : 8}" stroke="${encre}" stroke-width="2"/>`).join('')
    return `<path d="M60 90h60v15H60z" fill="${vide}" stroke="${encre}" stroke-width="3"/>${traits}<path d="M116 88v22h4V88z" fill="${encre}"/><path d="M34 12h34a30 30 0 0 1 30 30v48a16 16 0 0 1-16 16H22A16 16 0 0 1 6 90V40a28 28 0 0 1 28-28z" fill="${fond}" stroke="${encre}" stroke-width="5"/><circle cx="52" cy="59" r="33" fill="${vide}" stroke="${encre}" stroke-width="4"/>${lettres(ini, 52, 74, 42, encre)}`
  }
  if (modele === 2) {
    return `<circle cx="60" cy="60" r="55" fill="${encre}" stroke="#fff" stroke-width="4"/><g transform="rotate(-38 60 60)"><rect x="54" y="38" width="12" height="62" rx="5" fill="${vide}"/><path d="M28 18h44c12 0 20 5 24 17-8-4-16-5-24-3v10H28z" fill="${fond}"/></g><path d="M62 72h52v34H62z" fill="${fond}" stroke="${encre}" stroke-width="4"/>${lettres(ini, 88, 99, 32, fond === '#ffc800' || fond === '#f26b1d' ? encre : '#ffffff')}`
  }
  return `<path d="M60 4 109 32v56l-49 28-49-28V32z" fill="${fond}" stroke="${encre}" stroke-width="5" stroke-linejoin="round"/><circle cx="60" cy="60" r="35" fill="${vide}" stroke="${encre}" stroke-width="4"/>${lettres(ini, 60, 76, 46, encre)}`
}
function logo(modele = etat.boutique.logo, fondSombre = false) {
  const [, fond] = COULEURS[etat.boutique.couleur]
  // posé sur sa propre couleur, l'écrou disparaîtrait : il devient blanc
  return `<svg viewBox="0 0 124 120" aria-hidden="true">${dessinLogo(modele, nomAffiche(), fondSombre ? '#ffffff' : fond, '#14242b', '#ffffff')}</svg>`
}

async function telechargerLogo() {
  const [, fond] = COULEURS[etat.boutique.couleur]
  const police = await fetch('polices/BarlowCondensed-700.woff2').then((r) => r.arrayBuffer())
  const code = btoa(Array.from(new Uint8Array(police), (o) => String.fromCharCode(o)).join(''))
  const nom = nomAffiche().toUpperCase()
  const lignes = couperEnLignes(nom, 18)
  const corps = lignes.length > 2 ? 12 : 14
  const texte = lignes.map((l, i) => `<text x="100" y="${163 + i * corps * 1.05}" text-anchor="middle" font-family="'Barlow Condensed'" font-weight="700" font-size="${corps}" fill="#14242b">${esc(l)}</text>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="1200" height="1200"><defs><style>@font-face{font-family:'Barlow Condensed';font-weight:700;src:url(data:font/woff2;base64,${code})}</style></defs><rect width="200" height="200" fill="#fff"/><g transform="translate(40 24)">${dessinLogo(etat.boutique.logo, nomAffiche(), fond, '#14242b', '#ffffff')}</g>${texte}</svg>`
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await image.decode()
  const toile = Object.assign(document.createElement('canvas'), { width: 1200, height: 1200 })
  toile.getContext('2d').drawImage(image, 0, 0, 1200, 1200)
  const fichier = await new Promise((fini) => toile.toBlob(fini, 'image/png'))
  const lien = Object.assign(document.createElement('a'), { href: URL.createObjectURL(fichier), download: `logo-${sansAccent(nomAffiche()).replace(/[^a-z0-9]+/g, '-')}.png` })
  lien.click()
  setTimeout(() => URL.revokeObjectURL(lien.href), 5000)
}
function couperEnLignes(texte, largeur) {
  const lignes = ['']
  for (const mot of lier(texte).split(/ +/)) {
    const suite = `${lignes.at(-1)} ${mot}`.trimStart()
    if (suite.length > largeur && lignes.at(-1)) lignes.push(mot)
    else lignes[lignes.length - 1] = suite
  }
  return lignes.slice(0, 3)
}

/* ---------- stock ---------- */
const enVente = () => PRODUITS.filter((p) => !etat.boutique.eteints.includes(p.rayon))
const motsRayons = () => { const t = rayonsOuverts().map((r) => r.mot).join(', '); return t[0].toUpperCase() + t.slice(1) }
const rayonsOuverts = () => RAYONS.filter((r) => !etat.boutique.eteints.includes(r.id))
const reserve = (id) => ensemble(etat.ticket.filter((l) => l.id === id).reduce((s, l) => s + baseLigne(l), 0))
const reste = (p) => ensemble(etat.stock[p.id] - reserve(p.id))
const estBas = (p) => etat.stock[p.id] <= p.seuil

// « 8 rouleaux et 97 mètres » : on compte comme au magasin, pas en une seule unité
function enMots(p, quantite) {
  const [petite, ...grandes] = p.unites
  const grande = grandes.at(-1)
  if (quantite <= 0) return 'plus rien'
  if (!grande || quantite < grande.facteur) return pluriel(quantite, petite.nom, petite.pluriel)
  const entiers = Math.floor(quantite / grande.facteur)
  const bout = ensemble(quantite - entiers * grande.facteur)
  return pluriel(entiers, grande.nom, grande.pluriel) + (bout ? ` et ${pluriel(bout, petite.nom, petite.pluriel)}` : '')
}
const FEMININ = /^(pièce|boîte|barre|paire|feuille|tonne)/
const leLa = (u) => `${FEMININ.test(u.nom) ? 'la' : 'le'} ${u.nom}`
// sur le site, on prend deux ampoules, pas deux cartons ; mais les vis et le câble partent en gros
const uniteSite = (p) => (p.unites[0].nom === 'pièce' && p.unites[0].prix >= 200 ? 0 : p.unites.length - 1)
const ruban = (p, quantite = etat.stock[p.id]) =>
  `<div class="ruban ${quantite <= p.seuil ? 'bas' : ''}" aria-hidden="true"><i style="--l:${Math.max(0, Math.min(100, (quantite / p.plein) * 100)).toFixed(1)}%"></i></div>`
const chercher = (liste, texte) => {
  const mots = sansAccent(texte).split(/\s+/).filter(Boolean)
  return liste.filter((p) => mots.every((mot) => sansAccent(`${p.nom} ${RAYONS.find((r) => r.id === p.rayon).nom}`).includes(mot)))
}

/* ---------- WhatsApp ---------- */
function numero(tel) {
  const chiffres = String(tel ?? '').replace(/\D/g, '')
  return /^01\d{8}$/.test(chiffres) ? `229${chiffres}` : chiffres
}
const whatsapp = (texte, tel = '') => window.open(`https://wa.me/${numero(tel)}?text=${encodeURIComponent(texte)}`, '_blank', 'noopener')
const ligneTexte = (l) => {
  const p = produit(l.id)
  const u = p.unites[l.u]
  return `• ${pluriel(l.q, u.nom, u.pluriel)} — ${p.nom} : ${argent(prixLigne(l))}`
}

/* ---------- les écrans ---------- */
const vue = $('#vue')
const local = { recherche: '', rayon: null, filtreStock: 'tout', panier: {} }

const champRecherche = (texte) =>
  `<div class="recherche">${icone('loupe')}<label class="cache" for="recherche">Chercher un produit</label><input id="recherche" type="search" autocomplete="off" enterkeyhint="search" placeholder="${texte}" value="${esc(local.recherche)}"></div>`
const pucesRayons = () =>
  `<div class="puces" role="group" aria-label="Rayons"><button class="puce" data-a="rayon" data-id="" aria-pressed="${!local.rayon}">Tout</button>${rayonsOuverts()
    .map((r) => `<button class="puce" data-a="rayon" data-id="${r.id}" aria-pressed="${local.rayon === r.id}">${r.nom}</button>`)
    .join('')}</div>`
const filtres = () => chercher(enVente().filter((p) => !local.rayon || p.rayon === local.rayon), local.recherche)

const ECRANS = {
  boutique() {
    const b = etat.boutique
    return `<div class="depart"><div>
      <h1><label for="nom">Comment s’appelle votre quincaillerie ?</label></h1>
      <input class="nom-geant" id="nom" data-champ="nom" maxlength="60" autocomplete="off" autocapitalize="words" placeholder="Écrivez le nom ici" value="${esc(b.nom)}">
      <div id="enseigne"></div>
      <section class="bloc"><h2>Votre logo</h2>
        <div class="logos" id="logos"></div>
        <div class="couleurs" role="group" aria-label="Couleur">${COULEURS.map(([nom, fond], i) => `<button data-a="couleur" data-id="${i}" style="--c:${fond}" aria-label="${nom}" aria-pressed="${b.couleur === i}"></button>`).join('')}</div>
      </section></div>
      <div>
      <section class="bloc"><h2>Que vendez-vous ?</h2>
        <div class="vend">${RAYONS.map((r) => `<button data-a="eteindre" data-id="${r.id}" aria-pressed="${!b.eteints.includes(r.id)}">${icone(r.icone)}<span>${r.nom}</span><span class="coche">${icone('coche')}</span></button>`).join('')}</div>
      </section>
      <section class="bloc"><h2>Où vous trouver</h2><div class="deux">
        <label class="champ"><span>Quartier</span><input data-champ="quartier" autocomplete="off" maxlength="40" placeholder="Ex. : Banikanni" value="${esc(b.quartier)}"></label>
        <label class="champ"><span>Numéro WhatsApp</span><input data-champ="tel" type="tel" autocomplete="off" maxlength="20" placeholder="01 …" value="${esc(b.tel)}"></label>
        <label class="champ"><span>Heures d’ouverture</span><input data-champ="heures" autocomplete="off" maxlength="60" placeholder="Ex. : lundi à samedi, 8 h à 19 h" value="${esc(b.heures)}"></label>
        <div class="champ"><span id="titre-livre">Vous livrez à Parakou ?</span><div class="rang" role="group" aria-labelledby="titre-livre"><button class="b oui-non" data-a="livre" data-id="1" aria-pressed="${b.livre}">Oui</button><button class="b oui-non" data-a="livre" data-id="" aria-pressed="${!b.livre}">Non</button></div></div></div>
      </section>
      <section class="bloc rang"><a class="b or" href="#site">Voir mon site</a><a class="b plein" href="#vendre">Voir ma caisse</a></section>
      <section class="bloc"><h2>À garder</h2><div class="rang">
        <button class="b" data-a="telecharger-logo">Télécharger le logo</button>
        <button class="b" data-a="envoyer-demo">Envoyer cette démo</button></div>
        <button class="lien" data-a="effacer">Tout remettre à zéro</button>
      </section></div></div>`
  },

  site() {
    const nom = nomAffiche()
    return `<section class="vitrine"><div class="signe">${logo(undefined, etat.boutique.logo === 0)}<h1 style="--t:${tailleNom(nom, 2.75, 1.5)}">${esc(lier(nom))}</h1></div>
      <p class="phrase">${motsRayons()}. Commandez d’ici, ${etat.boutique.livre ? 'nous livrons à Parakou' : `passez chercher à ${esc(lieu())}`}.</p>
      ${champRecherche('Que cherchez-vous ?')}</section>
      <section class="bloc"><h2>Nos rayons</h2><div class="rayons">${rayonsOuverts()
        .map((r) => `<button data-a="rayon-site" data-id="${r.id}" aria-pressed="${local.rayon === r.id}">${icone(r.icone)}${r.nom}</button>`)
        .join('')}</div></section>
      <section class="bloc" id="produits"><h2 id="titre-produits"></h2><div class="produits" id="liste"></div></section>
      <section class="bloc venir"><h2>Venez nous voir</h2><p>${esc(nom)}<br>${esc(lieu())}${etat.boutique.heures.trim() ? `<br>${esc(etat.boutique.heures.trim())}` : ''}${etat.boutique.livre ? '<br>Livraison à Parakou' : ''}</p>
        <button class="b or large" data-a="question">Poser une question sur WhatsApp</button></section>
      <p class="exemple-note">Exemple de site. Les produits, les photos et les prix seront les vôtres.</p>`
  },

  vendre() {
    return `<h1>Que prend le client ?</h1><div style="margin-top:.875rem">${champRecherche('Câble, pointe, robinet…')}</div>
      <div style="margin-top:.5rem">${pucesRayons()}</div><div class="grille" id="liste"></div>`
  },

  stock() {
    const bas = enVente().filter(estBas)
    const valeur = enVente().reduce((s, p) => s + etat.stock[p.id] * p.achat, 0)
    return `<h1>Ce qui reste au magasin</h1>
      <div class="gros"><p class="doux">Votre marchandise vaut</p><p class="somme chiffre">${argent(valeur)}</p><p class="doux">au prix d’achat, en ce moment</p></div>
      <div class="puces" style="margin-top:.75rem" role="group" aria-label="Filtrer"><button class="puce" data-a="filtre-stock" data-id="tout" aria-pressed="${local.filtreStock === 'tout'}">Tout</button>
      <button class="puce alerte" data-a="filtre-stock" data-id="bas" aria-pressed="${local.filtreStock === 'bas'}">À racheter (${bas.length})</button>
      ${rayonsOuverts().map((r) => `<button class="puce" data-a="filtre-stock" data-id="${r.id}" aria-pressed="${local.filtreStock === r.id}">${r.nom}</button>`).join('')}</div>
      <div class="grille" id="liste"></div>`
  },

  devis() {
    const liste = etat.devis.slice().sort((x, y) => y.t - x.t)
    return `<h1>Les devis</h1><p class="doux" style="margin-top:.375rem">Le client demande un prix : le devis est prêt tout de suite, avec votre logo.</p>
      <div class="grille">${liste
        .map((d) => `<article class="carte"><div class="tete"><h2>${esc(d.client)}</h2><span class="doux petit">${jourCourt(d.t)}</span></div>
          <p class="doux">${d.lignes.map((l) => esc(produit(l.id).nom)).join(', ')}</p>
          <div class="total"><span>Total</span><b class="chiffre">${argent(sommeDe(d.lignes))}</b></div>
          <div class="rang"><button class="b" data-a="devis-whatsapp" data-id="${d.id}">Envoyer</button><button class="b or" data-a="devis-vendre" data-id="${d.id}">Le client achète</button></div></article>`)
        .join('')}</div>
      ${liste.length ? '' : `<div class="vide" style="margin-top:.875rem"><p>Aucun devis. Préparez un ticket, puis touchez « Faire un devis ».</p><a class="b or" href="#vendre">Préparer un ticket</a></div>`}`
  },

  credits() {
    const ouverts = etat.credits.filter((c) => c.paye < c.montant).sort((x, y) => x.t - y.t)
    const total = ouverts.reduce((s, c) => s + c.montant - c.paye, 0)
    return `<h1>Qui vous doit de l’argent</h1>
      <div class="gros"><p class="doux">${ouverts.length ? `${pluriel(ouverts.length, 'client vous doit', 'clients vous doivent')}` : 'Personne ne vous doit rien'}</p><p class="somme chiffre">${argent(total)}</p></div>
      <div class="grille">${ouverts
        .map((c) => {
          const jours = Math.floor((Date.now() - c.t) / 86400000)
          return `<article class="carte"><div class="tete"><h2>${esc(c.nom)}</h2><b class="chiffre manque">${argent(c.montant - c.paye)}</b></div>
          <p class="doux">${esc(c.quoi)}<br>${jours < 1 ? 'Pris aujourd’hui' : `Pris il y a ${pluriel(jours, 'jour', 'jours')}`}<br>Doit payer : ${esc(c.promesse)}${c.paye ? `<br>Déjà payé : ${argent(c.paye)} sur ${argent(c.montant)}` : ''}</p>
          <div class="rang"><button class="b" data-a="rappeler" data-id="${c.id}">Rappeler</button><button class="b or" data-a="a-paye" data-id="${c.id}">Il a payé</button></div></article>`
        })
        .join('')}</div>`
  },

  soir() {
    const j = bilan()
    return `<h1>Votre journée</h1>
      <div class="gros"><p class="doux">Argent reçu aujourd’hui</p><p class="somme chiffre">${argent(j.especes + j.momo)}</p><p class="doux">${pluriel(etat.ventes.length, 'vente', 'ventes')}, la dernière à ${etat.ventes.length ? heure(Math.max(...etat.ventes.map((v) => v.t))) : '—'}</p></div>
      <div class="trois"><div class="tuile">À trouver dans le tiroir<b class="chiffre">${argent(j.especes)}</b></div><div class="tuile">Reçu par MoMo<b class="chiffre">${argent(j.momo)}</b></div>
      <div class="tuile vert">Votre bénéfice<b class="chiffre">${argent(j.benefice)}</b></div><div class="tuile rouge">Parti à crédit<b class="chiffre">${argent(j.credit)}</b></div></div>
      <button class="b or large" style="margin-top:.875rem" data-a="resume">Recevoir ce résumé sur WhatsApp</button>
      <section class="bloc"><h2>Les ventes du jour</h2><div class="grille" style="margin-top:0">${etat.ventes
        .slice()
        .sort((x, y) => y.t - x.t)
        .map((v) => `<div class="ligne"><div class="tete"><strong>${v.lignes.map((l) => esc(produit(l.id).nom)).join(', ')}</strong><span class="prix chiffre">${argent(v.total)}</span></div>
          <div class="reste"><span>${heure(v.t)}${v.client ? `, ${esc(v.client)}` : ''}</span><span class="${v.mode === 'credit' ? 'manque' : ''}">${MODES[v.mode]}</span></div></div>`)
        .join('')}</div></section>`
  },
}
const MODES = { especes: 'Espèces', momo: 'MoMo', credit: 'À crédit' }
const ONGLETS = [
  ['vendre', 'Vendre', 'ticket'],
  ['stock', 'Stock', 'etagere'],
  ['devis', 'Devis', 'devis'],
  ['credits', 'Crédits', 'cahier'],
  ['soir', 'Ce soir', 'soir'],
]

function bilan() {
  const somme = (mode) => etat.ventes.filter((v) => v.mode === mode).reduce((s, v) => s + v.total, 0)
  const regle = (mode) => etat.paiements.filter((p) => p.mode === mode).reduce((s, p) => s + p.montant, 0)
  const cout = etat.ventes.flatMap((v) => v.lignes).reduce((s, l) => s + produit(l.id).achat * baseLigne(l), 0)
  return {
    especes: somme('especes') + regle('especes'),
    momo: somme('momo') + regle('momo'),
    credit: somme('credit'),
    benefice: etat.ventes.reduce((s, v) => s + v.total, 0) - cout,
  }
}

/* ---------- affichage ---------- */
const ecranCourant = () => (ECRANS[location.hash.slice(1)] ? location.hash.slice(1) : 'boutique')

function habiller() {
  const [, fond, sur] = COULEURS[etat.boutique.couleur]
  document.documentElement.style.setProperty('--marque', fond)
  document.documentElement.style.setProperty('--sur-marque', sur)
  document.title = nomAffiche()
  $('#maison').innerHTML = `${logo()}<b>${esc(lier(nomAffiche()))}</b><span class="cache">, changer le nom et le logo</span>`
}

function dessinerEnseigne() {
  const nom = nomAffiche()
  $('#enseigne').innerHTML = `<div class="enseigne">${logo(undefined, etat.boutique.logo === 0)}<div><strong style="--t:${tailleNom(nom, 2.5, 1.375)}">${esc(lier(nom))}</strong><em>${esc(lieu())}</em></div></div>`
  $('#logos').innerHTML = ['Écrou', 'Mètre ruban', 'Marteau']
    .map((titre, i) => `<button data-a="logo" data-id="${i}" aria-label="${titre}" aria-pressed="${etat.boutique.logo === i}">${logo(i)}</button>`)
    .join('')
}

function dessinerListe() {
  const ecran = ecranCourant()
  const liste = $('#liste')
  if (!liste) return
  if (ecran === 'stock') {
    const f = local.filtreStock
    const produits = enVente().filter((p) => f === 'tout' || (f === 'bas' ? estBas(p) : p.rayon === f))
    liste.innerHTML =
      produits
        .map((p) => `<article class="ligne"><div class="tete"><h3>${p.nom}</h3>${estBas(p) ? '<span class="manque petit"><b>À racheter</b></span>' : ''}</div>${ruban(p)}
        <div class="reste"><span class="${estBas(p) ? 'manque' : ''}">${enMots(p, etat.stock[p.id])}</span></div>
        <button class="b large" style="margin-top:.75rem" data-a="arrivage" data-id="${p.id}">J’en ai reçu</button></article>`)
        .join('') || '<div class="vide"><p>Rien à racheter. Le magasin est bien garni.</p></div>'
    return
  }
  const produits = filtres()
  if (ecran === 'site') {
    const rayon = RAYONS.find((r) => r.id === local.rayon)
    $('#titre-produits').textContent = local.recherche ? `Pour « ${local.recherche} »` : (rayon?.nom ?? 'Les plus demandés')
    const montres = local.recherche || rayon ? produits : ['cable25', 'pointe80', 'pvc100', 'vinylique', 'cadenas50', 'marteau'].map(produit).filter((p) => enVente().includes(p))
    liste.innerHTML =
      montres
        .map((p) => {
          const u = uniteSite(p)
          const autre = p.unites.length > 1 ? p.unites[u ? 0 : 1] : null
          const dans = local.panier[p.id] ?? 0
          return `<article class="produit"><span class="vignette">${icone(RAYONS.find((r) => r.id === p.rayon).icone)}</span><div class="dit"><h3>${p.nom}</h3><p class="prix chiffre">${argent(p.unites[u].prix)} <span class="doux petit">${leLa(p.unites[u])}</span></p>${autre ? `<p class="doux petit">ou ${argent(autre.prix)} ${leLa(autre)}</p>` : ''}</div>
          ${dans ? `<span class="compteur"><button data-a="panier" data-id="${p.id}" data-n="-1" aria-label="Un ${p.nom} de moins">${icone('moins')}</button><b class="chiffre">${dans}</b><button data-a="panier" data-id="${p.id}" data-n="1" aria-label="Un ${p.nom} de plus">${icone('plus')}</button></span>` : `<button class="ajout" data-a="panier" data-id="${p.id}" data-n="1" aria-label="Ajouter ${p.nom}">${icone('plus')}</button>`}</article>`
        })
        .join('') || `<div class="vide"><p>Nous n’avons rien trouvé pour « ${esc(local.recherche)} ».</p><button class="b" data-a="question">Demander sur WhatsApp</button></div>`
    return
  }
  liste.innerHTML =
    produits
      .map((p) => `<button class="ligne" data-a="choisir" data-id="${p.id}"><span class="tete"><strong>${p.nom}</strong><span class="prix chiffre">${argent(p.unites[0].prix)}</span></span>${ruban(p, reste(p))}
      <span class="reste"><span class="${reste(p) <= p.seuil ? 'manque' : ''}">${enMots(p, reste(p))}</span><span>${leLa(p.unites[0])}</span></span></button>`)
      .join('') || `<div class="vide"><p>Aucun produit pour « ${esc(local.recherche)} ».</p></div>`
}

function dessinerBarre() {
  const ecran = ecranCourant()
  const barre = $('#barre-ticket')
  const lignesPanier = Object.entries(local.panier)
  if (ecran === 'vendre' && etat.ticket.length) {
    barre.innerHTML = `<button class="barre" data-a="ticket">${icone('ticket')}<span>Ticket, ${pluriel(etat.ticket.length, 'article', 'articles')}</span><b class="chiffre">${argent(sommeDe(etat.ticket))}</b></button>`
  } else if (ecran === 'site' && lignesPanier.length) {
    const total = lignesPanier.reduce((s, [id, n]) => s + produit(id).unites[uniteSite(produit(id))].prix * n, 0)
    barre.innerHTML = `<button class="barre" style="bottom:0;padding-bottom:calc(.5rem + env(safe-area-inset-bottom))" data-a="commander"><span>Commander sur WhatsApp</span><b class="chiffre">${argent(total)}</b></button>`
  } else barre.innerHTML = ''
  document.body.classList.toggle('a-ticket', barre.innerHTML !== '')
}

function afficher(enHaut = false) {
  const ecran = ecranCourant()
  const caisse = ONGLETS.some(([id]) => id === ecran)
  document.body.className = caisse ? 'caisse' : ecran
  habiller()
  for (const lien of document.querySelectorAll('.bascule a')) {
    if (lien.dataset.pour === (caisse ? 'caisse' : ecran)) lien.setAttribute('aria-current', 'page')
    else lien.removeAttribute('aria-current')
  }
  $('#onglets').innerHTML = ONGLETS.map(([id, nom, ic]) => `<a href="#${id}" ${id === ecran ? 'aria-current="page"' : ''}>${icone(ic)}${nom}</a>`).join('')
  vue.innerHTML = ECRANS[ecran]()
  if (ecran === 'boutique') dessinerEnseigne()
  dessinerListe()
  dessinerBarre()
  if (enHaut) scrollTo(0, 0)
}

let minuterie
function annoncer(texte) {
  const a = $('#annonce')
  a.textContent = texte
  a.classList.add('vu')
  clearTimeout(minuterie)
  minuterie = setTimeout(() => a.classList.remove('vu'), 2600)
}

/* ---------- la feuille ---------- */
const feuille = $('#feuille')
function ouvrir(titre, contenu) {
  feuille.innerHTML = `<div class="dans"><div class="titre"><h2 id="feuille-titre">${titre}</h2><button class="fermer" data-a="fermer" aria-label="Fermer">${icone('fermer')}</button></div>${contenu}</div>`
  if (!feuille.open) feuille.showModal()
}
feuille.addEventListener('click', (e) => e.target === feuille && feuille.close())

const lireQuantite = (texte) => {
  const n = Number(String(texte).trim().replace(',', '.'))
  return Number.isFinite(n) && n > 0 ? ensemble(n) : null
}
let choix = null // ce qu'on est en train de vendre, ou de recevoir

function dessinerChoix() {
  const p = produit(choix.id)
  const u = p.unites[choix.u]
  const entree = choix.geste === 'arrivage'
  ouvrir(
    entree ? `${p.nom} : combien reçus ?` : p.nom,
    `${p.unites.length > 1 ? `<div class="choix" role="group" aria-label="Vendu par">${p.unites.map((x, i) => `<button data-a="unite" data-id="${i}" aria-pressed="${choix.u === i}">Par ${x.nom}<b class="chiffre">${entree ? `= ${pluriel(x.facteur, p.unites[0].nom, p.unites[0].pluriel)}` : argent(x.prix)}</b></button>`).join('')}</div>` : ''}
    <div><label for="quantite" style="font-weight:600">Combien de ${u.pluriel} ?</label><div class="combien" style="margin-top:.375rem"><button data-a="quantite" data-n="-1" aria-label="Moins">${icone('moins')}</button><input id="quantite" inputmode="decimal" autocomplete="off" value="${esc(String(choix.q).replace('.', ','))}"><button data-a="quantite" data-n="1" aria-label="Plus">${icone('plus')}</button></div></div>
    <div id="effet"></div>
    <button class="b or large" id="valider-choix" data-a="${entree ? 'recevoir' : 'ajouter'}">${entree ? 'Ajouter au stock' : 'Mettre sur le ticket'}</button>`,
  )
  dessinerEffet()
}
function dessinerEffet() {
  const p = produit(choix.id)
  const q = lireQuantite(choix.q)
  const mouvement = q ? ensemble(q * p.unites[choix.u].facteur) : 0
  const entree = choix.geste === 'arrivage'
  const apres = ensemble(entree ? etat.stock[p.id] + mouvement : reste(p) - mouvement)
  const trop = apres < 0
  $('#valider-choix').disabled = !q || trop
  $('#valider-choix').style.opacity = !q || trop ? 0.5 : 1
  $('#effet').innerHTML = !q
    ? '<p class="alerte">Écrivez un nombre, par exemple 3 ou 2,5.</p>'
    : trop
      ? `<p class="alerte">Il n’en reste que ${enMots(p, reste(p))}.</p>`
      : `${entree ? '' : `<div class="total" style="border:0;padding:0"><span>À payer</span><b class="chiffre">${argent(q * p.unites[choix.u].prix)}</b></div>`}<div style="margin-top:.5rem">${ruban(p, apres)}<p class="doux petit" style="margin-top:.375rem;font-weight:600">Il restera ${enMots(p, apres)}</p></div>`
}

function dessinerTicket() {
  if (!etat.ticket.length) {
    feuille.close()
    return
  }
  const brut = sommeDe(etat.ticket)
  ouvrir(
    'Le ticket',
    `<ul class="lignes">${etat.ticket
      .map((l, i) => {
        const p = produit(l.id)
        const u = p.unites[l.u]
        return `<li><span><b>${p.nom}</b><small>${pluriel(l.q, u.nom, u.pluriel)} à ${argent(u.prix)}</small></span><b class="chiffre">${argent(prixLigne(l))}</b><button class="oter" data-a="oter" data-id="${i}" aria-label="Enlever ${p.nom}">${icone('corbeille')}</button></li>`
      })
      .join('')}</ul>
    <label class="champ"><span>Vous lui enlevez combien ?</span><input id="remise" inputmode="numeric" autocomplete="off" placeholder="0" value="${local.remise || ''}"></label>
    <div class="total"><span>Le client paie</span><b class="chiffre" id="a-payer">${argent(brut - (local.remise || 0))}</b></div>
    <div class="choix"><button data-a="encaisser" data-id="especes"><b>Espèces</b>dans le tiroir</button><button data-a="encaisser" data-id="momo"><b>MoMo</b>sur votre numéro</button><button data-a="a-credit"><b>À crédit</b>il paiera plus tard</button><button data-a="faire-devis"><b>Faire un devis</b>il réfléchit encore</button></div>`,
  )
}

function demanderNom(titre, action, bouton, avecPromesse) {
  ouvrir(
    titre,
    `<label class="champ"><span>Son nom</span><input id="client" autocomplete="off" autocapitalize="words" maxlength="40" placeholder="Ex. : Moussa, maçon"></label>
    ${avecPromesse ? `<div><p style="font-weight:600;margin-bottom:.375rem">Il paie quand ?</p><div class="rang">${['cette semaine', 'fin du mois', 'fin du chantier'].map((x, i) => `<button class="puce" data-a="promesse" data-id="${x}" aria-pressed="${i === 0}">${x[0].toUpperCase() + x.slice(1)}</button>`).join('')}</div></div>` : ''}
    <p id="client-erreur" class="alerte" hidden>Écrivez son nom pour savoir qui doit.</p><button class="b or large" data-a="${action}">${bouton}</button>`,
  )
  local.promesse = 'cette semaine'
  $('#client').focus()
}
function nomClient() {
  const nom = $('#client').value.trim()
  $('#client-erreur').hidden = nom !== ''
  return nom
}

function encaisser(mode, client) {
  const lignes = etat.ticket
  const avant = Object.fromEntries(lignes.map((l) => [l.id, etat.stock[l.id]]))
  for (const l of lignes) etat.stock[l.id] = Math.max(0, ensemble(etat.stock[l.id] - baseLigne(l)))
  const vente = { id: crypto.randomUUID?.() ?? String(Date.now()), t: Date.now(), mode, client, lignes, remise: local.remise || 0, total: Math.max(0, sommeDe(lignes) - (local.remise || 0)) }
  etat.ventes.push(vente)
  if (mode === 'credit') etat.credits.push({ id: vente.id, t: vente.t, nom: client, montant: vente.total, paye: 0, promesse: local.promesse, quoi: lignes.map((l) => produit(l.id).nom).join(', ') })
  etat.ticket = []
  local.remise = 0
  local.recu = vente
  garder()
  afficher()
  montrerRecu(vente, avant)
}
function montrerRecu(vente, avant) {
  const ids = Object.keys(avant)
  ouvrir(
    vente.mode === 'credit' ? 'C’est noté dans les crédits' : 'C’est vendu',
    `<div class="recu"><div class="signe">${logo()}<div><b>${esc(nomAffiche())}</b><p class="doux petit">${esc(lieu())}, ${jourCourt(vente.t)} à ${heure(vente.t)}</p></div></div>
    <ul class="lignes">${vente.lignes.map((l) => { const u = produit(l.id).unites[l.u]; return `<li><span>${produit(l.id).nom}<small>${pluriel(l.q, u.nom, u.pluriel)}</small></span><b class="chiffre">${argent(prixLigne(l))}</b></li>` }).join('')}${vente.remise ? `<li><span>Remise</span><b class="chiffre">−${argent(vente.remise)}</b></li>` : ''}</ul>
    <div class="total" style="border:0"><span>${vente.mode === 'credit' ? `${esc(vente.client)} doit` : `Payé, ${MODES[vente.mode]}`}</span><b class="chiffre">${argent(vente.total)}</b></div></div>
    <div class="baisse"><h3>Le stock a baissé tout seul</h3>${ids.map((id) => `<div><p class="petit" style="font-weight:600;margin-bottom:.25rem">${produit(id).nom} : ${enMots(produit(id), etat.stock[id])}</p><div data-vers="${id}">${ruban(produit(id), avant[id])}</div></div>`).join('')}</div>
    <div class="rang"><button class="b" data-a="recu-whatsapp">Envoyer le reçu</button><button class="b or" data-a="fermer">Nouvelle vente</button></div>`,
  )
  feuille.scrollTop = 0
  // le ruban part d'où il était et se rétracte : c'est le moment à montrer
  setTimeout(() => {
    for (const id of ids) {
      const boite = $(`[data-vers="${id}"] .ruban`, feuille)
      if (!boite) continue
      boite.classList.toggle('bas', etat.stock[id] <= produit(id).seuil)
      $('i', boite).style.setProperty('--l', `${((etat.stock[id] / produit(id).plein) * 100).toFixed(1)}%`)
    }
  }, 500)
}

/* ---------- les gestes ---------- */
function lienDemo() {
  const b = etat.boutique
  const parametres = new URLSearchParams({ nom: b.nom.trim() || 'Votre quincaillerie', quartier: b.quartier, tel: b.tel, heures: b.heures, livre: b.livre ? '1' : '', logo: b.logo, couleur: b.couleur, sans: b.eteints.join('.') })
  return `${location.origin}${location.pathname}?${parametres}`
}
const texteDevis = (d) => `*${nomAffiche()}* — ${lieu()}\nDevis pour ${d.client}, ${jourCourt(d.t)}\n\n${d.lignes.map(ligneTexte).join('\n')}\n\n*Total : ${argent(sommeDe(d.lignes))}*`

const GESTES = {
  fermer: () => feuille.close(),
  logo: (d) => { etat.boutique.logo = Number(d.id); garder(); habiller(); dessinerEnseigne(); $(`#logos [data-id="${d.id}"]`).focus() },
  couleur: (d) => { etat.boutique.couleur = Number(d.id); garder(); habiller(); dessinerEnseigne(); document.querySelectorAll('.couleurs button').forEach((b, i) => b.setAttribute('aria-pressed', i === Number(d.id))) },
  livre(d) { etat.boutique.livre = d.id === '1'; garder(); document.querySelectorAll('[data-a="livre"]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === d.id)) },
  eteindre(d, bouton) {
    const { eteints } = etat.boutique
    const ouvert = !eteints.includes(d.id)
    if (ouvert && rayonsOuverts().length === 1) return annoncer('Gardez au moins un rayon.')
    etat.boutique.eteints = ouvert ? [...eteints, d.id] : eteints.filter((id) => id !== d.id)
    etat.ticket = etat.ticket.filter((l) => !etat.boutique.eteints.includes(produit(l.id).rayon))
    local.rayon = null
    local.filtreStock = 'tout'
    bouton.setAttribute('aria-pressed', !ouvert)
    garder()
  },
  async 'telecharger-logo'() {
    try {
      await telechargerLogo()
      annoncer('Logo enregistré dans vos téléchargements.')
    } catch (erreur) {
      console.error('logo non enregistré', erreur)
      annoncer('Le logo n’a pas pu être enregistré. Faites une capture d’écran.')
    }
  },
  'envoyer-demo': () => whatsapp(`Voici votre exemple de site et de caisse, ${nomAffiche()} : ${lienDemo()}`),
  effacer() {
    ouvrir('Tout remettre à zéro ?', '<p>Le nom, le logo et les ventes d’essai s’effacent.</p><div class="rang"><button class="b" data-a="fermer">Non</button><button class="b rouge" data-a="effacer-oui">Oui, effacer</button></div>')
  },
  'effacer-oui'() {
    Object.assign(etat, { boutique: boutiqueVide(), ...journeeDExemple() })
    local.panier = {}
    garder()
    feuille.close()
    afficher(true)
  },

  rayon(d) { local.rayon = d.id || null; local.recherche = ''; afficher() },
  'rayon-site'(d) {
    local.rayon = local.rayon === d.id ? null : d.id
    local.recherche = ''
    $('#recherche').value = ''
    document.querySelectorAll('.rayons button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === local.rayon))
    dessinerListe()
    $('#produits').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  },
  panier(d) {
    const n = (local.panier[d.id] ?? 0) + Number(d.n)
    if (n > 0) local.panier[d.id] = n
    else delete local.panier[d.id]
    dessinerListe()
    dessinerBarre()
    $(`#liste [data-a="panier"][data-id="${d.id}"][data-n="1"]`)?.focus({ preventScroll: true })
  },
  commander() {
    const lignes = Object.entries(local.panier).map(([id, q]) => ({ id, u: uniteSite(produit(id)), q }))
    whatsapp(`Bonjour ${nomAffiche()}, je voudrais commander :\n\n${lignes.map(ligneTexte).join('\n')}\n\nTotal : ${argent(sommeDe(lignes))}\n${etat.boutique.livre ? 'À livrer à : ' : 'C’est disponible ?'}`, etat.boutique.tel)
  },
  question: () => whatsapp(`Bonjour ${nomAffiche()}, avez-vous ${local.recherche || '…'} ?`, etat.boutique.tel),

  choisir(d) { choix = { id: d.id, u: 0, q: 1, geste: 'vente' }; dessinerChoix() },
  arrivage(d) { choix = { id: d.id, u: produit(d.id).unites.length - 1, q: 1, geste: 'arrivage' }; dessinerChoix() },
  unite(d) { choix.u = Number(d.id); dessinerChoix(); $(`#feuille [data-a="unite"][data-id="${d.id}"]`).focus() },
  quantite(d) {
    choix.q = Math.max(1, ensemble((lireQuantite(choix.q) ?? 0) + Number(d.n)))
    $('#quantite').value = String(choix.q).replace('.', ',')
    dessinerEffet()
  },
  ajouter() {
    const q = lireQuantite(choix.q)
    const deja = etat.ticket.find((l) => l.id === choix.id && l.u === choix.u)
    if (deja) deja.q = ensemble(deja.q + q)
    else etat.ticket.push({ id: choix.id, u: choix.u, q })
    garder()
    feuille.close()
    dessinerListe()
    dessinerBarre()
  },
  recevoir() {
    const p = produit(choix.id)
    etat.stock[p.id] = ensemble(etat.stock[p.id] + lireQuantite(choix.q) * p.unites[choix.u].facteur)
    garder()
    feuille.close()
    afficher()
    annoncer(`${p.nom} : ${enMots(p, etat.stock[p.id])} au magasin.`)
  },
  'filtre-stock'(d) { local.filtreStock = d.id; document.querySelectorAll('[data-a="filtre-stock"]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === d.id)); dessinerListe() },

  ticket: dessinerTicket,
  oter(d) { etat.ticket.splice(Number(d.id), 1); local.remise = 0; garder(); dessinerListe(); dessinerBarre(); dessinerTicket() },
  encaisser: (d) => encaisser(d.id),
  'a-credit': () => demanderNom('Qui prend à crédit ?', 'credit-ok', 'Noter le crédit', true),
  promesse(d) { local.promesse = d.id; document.querySelectorAll('[data-a="promesse"]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === d.id)) },
  'credit-ok'() { const nom = nomClient(); if (nom) encaisser('credit', nom) },
  'faire-devis': () => demanderNom('Le devis est pour qui ?', 'devis-ok', 'Garder le devis', false),
  'devis-ok'() {
    const nom = nomClient()
    if (!nom) return
    etat.devis.push({ id: String(Date.now()), t: Date.now(), client: nom, lignes: etat.ticket })
    etat.ticket = []
    local.remise = 0
    garder()
    feuille.close()
    location.hash = '#devis'
  },
  'devis-whatsapp': (d) => whatsapp(texteDevis(etat.devis.find((x) => x.id === d.id))),
  'devis-vendre'(d) {
    const devis = etat.devis.find((x) => x.id === d.id)
    const manque = devis.lignes.find((l) => baseLigne(l) > etat.stock[l.id])
    if (manque) return annoncer(`Pas assez de ${produit(manque.id).nom} : il reste ${enMots(produit(manque.id), etat.stock[manque.id])}.`)
    etat.ticket = devis.lignes
    etat.devis = etat.devis.filter((x) => x.id !== d.id)
    garder()
    location.hash = '#vendre'
    setTimeout(dessinerTicket, 60)
  },
  'recu-whatsapp'() {
    const v = local.recu
    whatsapp(`*${nomAffiche()}* — ${lieu()}\nReçu du ${jourCourt(v.t)} à ${heure(v.t)}\n\n${v.lignes.map(ligneTexte).join('\n')}${v.remise ? `\nRemise : −${argent(v.remise)}` : ''}\n\n*Total : ${argent(v.total)}* (${MODES[v.mode]})\nMerci et à bientôt.`)
  },

  rappeler(d) {
    const c = etat.credits.find((x) => x.id === d.id)
    whatsapp(`Bonjour ${c.nom}, c’est ${nomAffiche()}. Il reste ${argent(c.montant - c.paye)} à payer pour : ${c.quoi}. Vous passez quand ? Merci.`)
  },
  'a-paye'(d) {
    const c = etat.credits.find((x) => x.id === d.id)
    local.credit = c
    ouvrir(`${esc(c.nom)} a donné combien ?`, `<p class="doux">Il doit ${argent(c.montant - c.paye)}.</p><label class="champ"><span>Montant reçu</span><input id="recu" inputmode="numeric" autocomplete="off" value="${c.montant - c.paye}"></label><p id="recu-erreur" class="alerte" hidden></p><div class="choix"><button data-a="paye-ok" data-id="especes"><b>Espèces</b>dans le tiroir</button><button data-a="paye-ok" data-id="momo"><b>MoMo</b>sur votre numéro</button></div>`)
  },
  'paye-ok'(d) {
    const c = local.credit
    const montant = Number($('#recu').value.replace(/\D/g, ''))
    const doit = c.montant - c.paye
    if (!montant || montant > doit) {
      $('#recu-erreur').hidden = false
      $('#recu-erreur').textContent = `Écrivez un montant entre 1 et ${argent(doit)}.`
      return
    }
    c.paye += montant
    etat.paiements.push({ t: Date.now(), montant, mode: d.id })
    garder()
    feuille.close()
    afficher()
    annoncer(c.paye === c.montant ? `${c.nom} ne doit plus rien.` : `${c.nom} doit encore ${argent(c.montant - c.paye)}.`)
  },
  resume() {
    const j = bilan()
    const bas = enVente().filter(estBas)
    whatsapp(`*${nomAffiche()}*, ${jourCourt(Date.now())}\n\nReçu : *${argent(j.especes + j.momo)}*\n• Dans le tiroir : ${argent(j.especes)}\n• MoMo : ${argent(j.momo)}\nParti à crédit : ${argent(j.credit)}\nBénéfice : *${argent(j.benefice)}*\n\nÀ racheter : ${bas.map((p) => p.nom).join(', ') || 'rien'}`, etat.boutique.tel)
  },
}

document.addEventListener('click', (e) => {
  const bouton = e.target.closest('[data-a]')
  if (bouton) GESTES[bouton.dataset.a]?.(bouton.dataset, bouton)
})
document.addEventListener('input', (e) => {
  const champ = e.target
  if (champ.dataset.champ) {
    etat.boutique[champ.dataset.champ] = champ.value
    garder()
    habiller()
    dessinerEnseigne()
  } else if (champ.id === 'recherche') {
    local.recherche = champ.value.trim()
    dessinerListe()
  } else if (champ.id === 'quantite') {
    choix.q = champ.value
    dessinerEffet()
  } else if (champ.id === 'remise') {
    const brut = sommeDe(etat.ticket)
    local.remise = Math.min(brut, Number(champ.value.replace(/\D/g, '')) || 0)
    $('#a-payer').textContent = argent(brut - local.remise)
  }
})
addEventListener('hashchange', () => {
  if (feuille.open) feuille.close()
  local.recherche = ''
  local.rayon = null
  afficher(true)
})

afficher()
document.fonts?.ready.then(() => ecranCourant() === 'boutique' && dessinerEnseigne())
// une fois ouverte, la démo marche même si le réseau tombe dans la boutique
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch((e) => console.warn('hors connexion indisponible', e))
