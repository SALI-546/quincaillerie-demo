'use strict'
// Le site : ce que voient les clients. Aucun prix : le client envoie sa liste, la boutique répond avec ses prix.
const CLE_PANIER = 'demo-panier-v3'
const CLE_DEMANDES = 'demo-demandes-v3'
let panier = lireGarde(CLE_PANIER, []).filter((l) => enVente().includes(produit(l.id)))
const filtre = { rayon: null, texte: '' }

habiller()
document.title = `${nomAffiche()}, ${lieu()}`
const mots = rayonsOuverts().map((r) => r.mot)
const listeMots = mots.length > 1 ? `${mots.slice(0, -1).join(', ')} et ${mots.at(-1)}` : mots[0]

$('#haut').innerHTML = `<div class="large-page"><a class="maison" href="#entree">${logo()}<b>${esc(lier(nomAffiche()))}</b></a>
  <nav aria-label="Principal"><a href="#rayons">Nos produits</a><a href="#commander">Comment commander</a><a href="#venir">Nous trouver</a></nav>
  <button class="b or demande" data-a="demande">${icone('panier')}Ma liste <i id="combien-dans">0</i></button></div>`

$('#vue').innerHTML = `
  <section class="entree" id="entree">${photo('fond').replace('loading="lazy"', 'fetchpriority="high"')}<div class="large-page">
    <div class="enseigne">${logo(undefined, boutique.logo === 0)}<div><strong style="--t:${tailleNom(nomAffiche(), 2.75, 1.375)}">${esc(lier(nomAffiche()))}</strong><em>${esc(lieu())}</em></div></div>
    <div><h1>Tout pour votre chantier, à Parakou</h1><p>${listeMots[0].toUpperCase()}${listeMots.slice(1)}. Faites votre liste ici, nous vous répondons avec le prix.</p>
      <form class="recherche" id="chercher" role="search">${icone('loupe')}<label class="cache" for="recherche">Chercher un produit</label><input id="recherche" type="search" autocomplete="off" enterkeyhint="search" placeholder="Câble, robinet, peinture…"></form></div></div></section>
  <div class="faits"><ul class="large-page">
    <li>${icone('bon')}Le prix par WhatsApp, sans vous déplacer</li>
    <li>${icone(boutique.livre ? 'camion' : 'panier')}${boutique.livre ? 'Livraison à Parakou' : 'À prendre à la boutique'}</li>
    <li>${icone('horloge')}${esc(boutique.heures.trim() || 'Ouvert du lundi au samedi')}</li></ul></div>
  <div class="large-page">
    <section class="bloc" id="rayons"><h2>Ce que nous vendons</h2><div class="rayons">${rayonsOuverts().map((r) => `<button data-a="rayon" data-id="${r.id}" aria-pressed="false">${photo(r.photo)}<span>${r.nom}</span></button>`).join('')}</div></section>
    <section class="catalogue" id="produits"><aside aria-label="Rayons">${boutonsRayons('')}</aside><div>
      <div class="puces" role="group" aria-label="Rayons">${boutonsRayons('puce')}</div>
      <h2 id="titre-produits"></h2><p class="compte doux" id="compte"></p><div class="produits" id="liste"></div></div></section>
    <section class="bloc" id="commander"><h2>Comment commander</h2><ol class="etapes">
      <li><h3>Faites votre liste</h3><p>Au mètre, au kilo, à la pièce ou au carton.</p></li>
      <li><h3>Envoyez-la sur WhatsApp</h3><p>Nous répondons avec le prix et ce qui est disponible.</p></li>
      <li><h3>${boutique.livre ? 'Recevez ou passez prendre' : 'Passez prendre'}</h3><p>${boutique.livre ? 'Livré sur votre chantier à Parakou, ou prêt à la boutique.' : 'Votre commande est prête quand vous arrivez.'}</p></li></ol></section>
    <section class="bloc venir" id="venir"><h2>${esc(lier(nomAffiche()))}</h2><ul>
      <li>${icone('lieu')}${esc(lieu())}</li><li>${icone('horloge')}${esc(boutique.heures.trim() || 'Du lundi au samedi')}</li>${boutique.tel ? `<li>${icone('telephone')}${esc(boutique.tel)}</li>` : ''}</ul>
      <button class="b" data-a="question">Poser une question</button></section></div>`
$('#pied').innerHTML = `<p>Exemple de site. Les produits et les photos seront les vôtres.</p><p><a href="../credits.html">Auteurs des photos</a></p>`

function boutonsRayons(classe) {
  const bouton = (id, nom, n) => `<button class="${classe}" data-a="rayon" data-id="${id}" aria-pressed="${(filtre.rayon ?? '') === id}">${nom}${classe ? '' : `<span class="chiffre">${n}</span>`}</button>`
  return bouton('', 'Tous les produits', enVente().length) + rayonsOuverts().map((r) => bouton(r.id, r.nom, PRODUITS.filter((p) => p.rayon === r.id).length)).join('')
}
function dessinerListe() {
  const liste = chercherProduits(enVente().filter((p) => !filtre.rayon || p.rayon === filtre.rayon), filtre.texte)
  const rayon = RAYONS.find((r) => r.id === filtre.rayon)
  $('#titre-produits').textContent = filtre.texte ? `« ${filtre.texte} »` : (rayon?.nom ?? 'Tous les produits')
  // pendant une recherche, les résultats remontent juste sous la barre
  document.body.classList.toggle('cherche', filtre.texte !== '')
  $('#compte').textContent = pluriel(liste.length, 'produit', 'produits')
  $$('[data-a="rayon"]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === (filtre.rayon ?? '')))
  $('#liste').innerHTML =
    liste
      .map((p) => {
        const dedans = panier.some((l) => l.id === p.id)
        return `<article class="produit"><button class="image" data-a="voir" data-id="${p.id}" aria-label="Voir ${p.nom}">${photo(p.id, p.nom)}</button><div class="dit"><h3>${p.nom}</h3><p class="doux">Vendu ${venduPar(p)}</p>
        <button class="b court ${dedans ? 'dans-demande' : ''}" data-a="voir" data-id="${p.id}">${dedans ? `${icone('coche')}Dans ma liste` : 'Ajouter'}</button></div></article>`
      })
      .join('') || `<div class="vide" style="grid-column:1/-1"><p>Vous ne trouvez pas « ${esc(filtre.texte)} » ? Demandez-nous, nous l’avons peut-être au magasin.</p><button class="b or" data-a="question">Demander sur WhatsApp</button></div>`
}
function dessinerPanier() {
  garder(CLE_PANIER, panier)
  $('#combien-dans').textContent = panier.length
  document.body.classList.toggle('a-demande', panier.length > 0)
  $('#barre').innerHTML = panier.length ? `<button class="barre" data-a="demande">${icone('panier')}Ma liste, ${pluriel(panier.length, 'produit', 'produits')}${icone('fleche')}</button>` : ''
}
const enClair = (l) => { const u = produit(l.id).unites[l.u]; return pluriel(l.q, u.nom, u.pluriel) }

Object.assign(GESTES, {
  rayon(d) {
    filtre.rayon = d.id || null
    filtre.texte = ''
    $('#recherche').value = ''
    dessinerListe()
    $('#produits').scrollIntoView()
  },
  voir(d) {
    const deja = panier.find((l) => l.id === d.id)
    demanderQuantite({ id: d.id, u: deja?.u ?? 0, q: deja?.q ?? 1, bouton: deja ? 'Changer dans ma liste' : 'Ajouter à ma liste', geste: (l) => {
      panier = [...panier.filter((x) => x.id !== l.id), l]
      $('#feuille').close()
      dessinerPanier()
      dessinerListe()
      annoncer(`${produit(l.id).nom} : ${enClair(l)} dans votre liste.`)
    } })
  },
  oter(d) { panier = panier.filter((l) => l.id !== d.id); dessinerPanier(); dessinerListe(); panier.length ? GESTES.demande() : $('#feuille').close() },
  demande() {
    if (!panier.length) return annoncer('Votre liste est vide. Ajoutez un produit.')
    ouvrir('Ma liste', `<ul class="lignes">${panier.map((l) => `<li>${photo(l.id)}<span><b>${produit(l.id).nom}</b><small>${enClair(l)}</small></span><button class="oter" data-a="oter" data-id="${l.id}" aria-label="Enlever ${produit(l.id).nom}">${icone('corbeille')}</button></li>`).join('')}</ul>
      <label class="champ"><span>Votre nom</span><input id="client" autocomplete="name" maxlength="40"></label>
      ${boutique.livre ? '<label class="champ"><span>Où livrer ? (laissez vide si vous passez)</span><input id="ou" autocomplete="off" maxlength="60" placeholder="Quartier, repère"></label>' : ''}
      <p class="alerte" id="client-erreur" hidden>Écrivez votre nom, pour que nous sachions qui demande.</p>
      <button class="b or large" data-a="envoyer">Demander le prix sur WhatsApp</button>`)
  },
  envoyer() {
    const client = $('#client').value.trim()
    $('#client-erreur').hidden = client !== ''
    if (!client) return $('#client').focus()
    const ou = $('#ou')?.value.trim() ?? ''
    // la même liste arrive dans le logiciel de la boutique, parmi les bons à préparer
    garder(CLE_DEMANDES, [...lireGarde(CLE_DEMANDES, []), { client, ou, lignes: panier, t: Date.now() }])
    whatsapp(`Bonjour ${nomAffiche()}, je suis ${client}. Je voudrais le prix pour :\n\n${panier.map((l) => `• ${enClair(l)} — ${produit(l.id).nom}`).join('\n')}${ou ? `\n\nÀ livrer : ${ou}` : ''}\n\nMerci.`, boutique.tel)
    panier = []
    dessinerPanier()
    dessinerListe()
    ouvrir('Votre liste est partie', `<p>${esc(nomAffiche())} l’a reçue et vous répond avec le prix.</p><button class="b or large" data-a="fermer">Continuer</button>`)
  },
  question: () => whatsapp(`Bonjour ${nomAffiche()}, avez-vous ${filtre.texte || '…'} ?`, boutique.tel),
})
$('#recherche').addEventListener('input', (e) => { filtre.texte = e.target.value.trim(); if (filtre.texte) filtre.rayon = null; dessinerListe() })
document.addEventListener('input', (e) => { if (e.target.id === 'client') $('#client-erreur').hidden = true })
$('#chercher').addEventListener('submit', (e) => { e.preventDefault(); e.target.querySelector('input').blur(); $('#produits').scrollIntoView() })
dessinerListe()
dessinerPanier()
