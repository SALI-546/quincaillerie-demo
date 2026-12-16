'use strict'
// Le logiciel : chaque bon passe de main en main, et chaque étape garde un nom et une heure.
const CLE = 'demo-logiciel-v4'
const argent = (n) => `${nombre(Math.round(n))} F`
const heure = (t) => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ')
const memeJour = (t, jour) => new Date(t).toDateString() === new Date(jour).toDateString()
const jourCourt = (t) => (memeJour(t, Date.now()) ? 'aujourd’hui' : memeJour(t, Date.now() - 86400000) ? 'hier' : `le ${new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`)

const etat = { ...boutiqueDExemple(), ...lireGarde(CLE, {}) }
if (etat.jour !== new Date().toDateString()) {
  // un nouveau matin repart avec une journée d'exemple, mais l'équipe et ses droits restent
  const { personnes, qui, plafond, moi, fournisseurs } = etat
  Object.assign(etat, boutiqueDExemple(), { personnes, qui, plafond, moi, fournisseurs })
}
const sauver = () => garder(CLE, etat)
const personne = (id) => etat.personnes.find((p) => p.id === id)
const nomDe = (id) => (id === 'site' ? 'Le site' : (personne(id)?.nom ?? 'Ancien employé'))
const moi = () => personne(etat.moi)
const peut = (...droits) => droits.some((d) => moi()?.droits.includes(d))
const local = { bon: { client: '', lignes: [] }, rayon: null, texte: '', filtreStock: 'tout', colonne: null, feuille: 'ventes', jour: 'jour', qui: '' }

/* ---------- stock, caisse, bons ---------- */
const enBase = (l) => ensemble(produit(l.id).unites[l.u].facteur * l.q)
const quantiteEnClair = (l) => { const u = produit(l.id).unites[l.u]; return pluriel(l.q, u.nom, u.pluriel) }
const estBas = (p) => etat.stock[p.id] <= p.seuil
// ce qui est promis sur un bon pas encore sorti n'est plus à vendre
const promis = (id) => [...etat.bons.filter((b) => !b.sorti).flatMap((b) => b.lignes), ...local.bon.lignes].filter((l) => l.id === id).reduce((s, l) => s + enBase(l), 0)
const libre = (p) => ensemble(etat.stock[p.id] - promis(p.id))
function enMots(p, quantite) {
  const [petite, ...grandes] = p.unites
  const grande = grandes.at(-1)
  if (quantite <= 0) return 'plus rien'
  if (!grande || quantite < grande.facteur) return pluriel(quantite, petite.nom, petite.pluriel)
  const entiers = Math.floor(quantite / grande.facteur)
  const bout = ensemble(quantite - entiers * grande.facteur)
  return pluriel(entiers, grande.nom, grande.pluriel) + (bout ? ` et ${pluriel(bout, petite.nom, petite.pluriel)}` : '')
}
const minuit = (jour) => new Date(jour).setHours(0, 0, 0, 0)
// tout ce qui est entré et sorti d'un produit : le stock d'hier ou de ce matin se relit en remontant
const mouvements = (id) =>
  [
    ...etat.bons.filter((b) => b.sorti).flatMap((b) => b.lignes.filter((l) => l.id === id).map((l) => ({ t: b.sorti[1], qui: b.sorti[0], q: -enBase(l), texte: `Bon ${b.n}, ${b.client}` }))),
    ...etat.entrees.filter((e) => e.id === id).map((e) => ({ t: e.t, qui: e.qui, q: enBase(e), texte: e.commande ? `Commande ${e.commande}` : 'Ajouté au stock' })),
  ].sort((x, y) => y.t - x.t)
const stockAvant = (id, t) => ensemble(etat.stock[id] - mouvements(id).filter((m) => m.t >= t).reduce((s, m) => s + m.q, 0))
function journeeDe(id, jour = Date.now()) {
  const debut = minuit(jour)
  const fin = debut + 86400000
  const liste = mouvements(id).filter((m) => m.t >= debut && m.t < fin)
  const somme = (garde) => ensemble(Math.abs(liste.filter((m) => garde(m.q)).reduce((s, m) => s + m.q, 0)))
  return { matin: stockAvant(id, debut), entre: somme((q) => q > 0), sorti: somme((q) => q < 0), reste: stockAvant(id, fin) }
}

/* ---------- les commandes aux fournisseurs ---------- */
const fournisseur = (id) => etat.fournisseurs.find((f) => f.id === id)
const fournisseurDe = (p) => etat.fournisseurs.find((f) => f.rayons.includes(p.rayon))
const attendues = () => etat.commandes.filter((c) => !c.recu)
const enRoute = (id) => attendues().some((c) => c.lignes.some((l) => l.id === id))
// de quoi remplir le magasin, compté en grande unité : on commande des cartons, pas des pièces
function proposition(p) {
  const u = p.unites.length - 1
  return { id: p.id, u, q: etat.brouillon[p.id] ?? Math.max(1, Math.ceil((p.plein - etat.stock[p.id]) / p.unites[u].facteur)) }
}
const aCommander = () => enVente().filter((p) => (etat.brouillon[p.id] ?? (estBas(p) && !enRoute(p.id) ? 1 : 0)) > 0).map(proposition)
const messageCommande = (c) =>
  `Bonjour, c’est ${nomAffiche()}, à ${lieu()}.\n\nCommande ${c.n} :\n${c.lignes.map((l) => `• ${produit(l.id).nom} : ${quantiteEnClair(l)}`).join('\n')}\n\nVous avez tout ? Dites-nous le prix et le jour de livraison. Merci.`
const manques = (c) => (c.recu ? c.lignes.map((l, i) => ({ ...l, q: ensemble(l.q - c.recu.q[i]) })).filter((l) => l.q > 0) : [])
const part = (p, q) => `${Math.max(0, Math.min(100, (q / p.plein) * 100)).toFixed(1)}%`
// la partie rayée dit d'où on est parti le matin
const ruban = (p, q = etat.stock[p.id], avant = 0) => `<span class="ruban ${q <= p.seuil ? 'bas' : ''}" aria-hidden="true">${avant > q ? `<b style="--l:${part(p, avant)}"></b>` : ''}<i style="--l:${part(p, q)}"></i></span>`
function caisseDu(jour = Date.now()) {
  const bons = etat.bons.filter((b) => b.paye && memeJour(b.paye[1], jour))
  const regles = etat.regles.filter((r) => memeJour(r.t, jour))
  const recu = (mode) => bons.filter((b) => b.mode === mode).reduce((s, b) => s + b.montant, 0) + regles.filter((r) => r.mode === mode).reduce((s, r) => s + r.montant, 0)
  const versements = etat.versements.filter((v) => memeJour(v.t, jour))
  const remis = versements.reduce((s, v) => s + v.montant, 0)
  return { especes: recu('especes'), momo: recu('momo'), remis, reste: recu('especes') - remis, attente: versements.filter((v) => !v.recu).reduce((s, v) => s + v.montant, 0) }
}
const doit = () => etat.credits.reduce((s, c) => s + c.montant - c.paye, 0)
const etape = (b) => (b.sorti ? 'fini' : b.paye ? 'sortir' : 'payer')
const bonsVisibles = () => etat.bons.filter((b) => (memeJour(b.fait[1], Date.now()) || !b.sorti) && (peut('encaisser', 'sortir', 'argent') || b.fait[0] === etat.moi)).sort((x, y) => y.fait[1] - x.fait[1])

// les listes envoyées depuis le site arrivent ici, comme des bons à payer
function recevoirDemandes() {
  const demandes = lireGarde('demo-demandes-v3', [])
  if (!demandes.length) return 0
  for (const d of demandes) etat.bons.push({ n: etat.suivant++, client: d.client, ou: d.ou, lignes: d.lignes, fait: ['site', d.t], paye: null, sorti: null })
  garder('demo-demandes-v3', [])
  sauver()
  return demandes.length
}

/* ---------- tout ce qui s'est passé ---------- */
function evenements(jour) {
  const liste = etat.bons.flatMap((b) => [
    { t: b.fait[1], qui: b.fait[0], ic: 'bon', texte: b.fait[0] === 'site' ? `Liste reçue de ${b.client}, bon ${b.n}` : `A écrit le bon ${b.n} pour ${b.client}` },
    b.paye && { t: b.paye[1], qui: b.paye[0], ic: b.mode === 'credit' ? 'cahier' : 'argent', texte: b.mode === 'credit' ? `A vendu à crédit à ${b.client} : ${argent(b.montant)}, bon ${b.n}` : `A reçu ${argent(b.montant)} en ${b.mode === 'momo' ? 'MoMo' : 'espèces'}, bon ${b.n}` },
    b.sorti && { t: b.sorti[1], qui: b.sorti[0], ic: 'sortie', texte: `A donné la marchandise du bon ${b.n}` },
  ])
  liste.push(
    ...etat.versements.flatMap((v) => [{ t: v.t, qui: v.de, ic: 'argent', texte: `A remis ${argent(v.montant)} ${VERS[v.vers].toLowerCase()}` }, v.recu && v.recu !== v.t && { t: v.recu, qui: 'patron', ic: 'coche', texte: `A bien reçu ${argent(v.montant)} de ${nomDe(v.de)}` }]),
    ...etat.entrees.filter((e) => !e.commande).map((e) => ({ t: e.t, qui: e.qui, ic: 'plus', texte: `A ajouté au stock : ${produit(e.id).nom}, ${quantiteEnClair(e)}` })),
    ...etat.commandes.flatMap((c) => [{ t: c.t, qui: c.qui, texte: `A envoyé la commande ${c.n} à ${fournisseur(c.f).nom}` }, c.recu && { t: c.recu.t, qui: c.recu.qui, texte: `A reçu la commande ${c.n}${manques(c).length ? `, il manque ${manques(c).map((l) => `${produit(l.id).nom} : ${quantiteEnClair(l)}`).join(', ')}` : ', rien ne manque'}` }]),
    ...etat.regles.map((r) => ({ t: r.t, qui: r.par, ic: 'argent', texte: `${r.nom} a payé ${argent(r.montant)} sur son crédit` })),
    ...etat.divers,
  )
  return liste.filter((e) => e && memeJour(e.t, jour)).sort((x, y) => y.t - x.t)
}
const noter = (ic, texte) => etat.divers.push({ t: Date.now(), qui: etat.moi, ic, texte })

/* ---------- morceaux d'écran ---------- */
const avatar = (id) => `<span class="avatar role-${personne(id)?.role ?? 'site'}" aria-hidden="true">${id === 'site' ? 'S' : esc(nomDe(id).replace(/^Le /, '')[0].toUpperCase())}</span>`
const station = (titre, fait, attente) =>
  `<li class="${fait ? 'fait' : ''}"><i>${fait ? icone('coche') : ''}</i><b>${titre}</b><span>${fait ? `${esc(nomDe(fait[0]))}<br>${heure(fait[1])}` : attente}</span></li>`
const trajet = (b) => `<ol class="trajet">${station(b.fait[0] === 'site' ? 'Demandé' : 'Écrit', b.fait, '')}${station(b.mode === 'credit' ? 'À crédit' : 'Payé', b.paye, 'à la caisse')}${station('Donné', b.sorti, 'au magasin')}</ol>`
function carteBon(b) {
  const e = etape(b)
  const action =
    e === 'payer' && peut('encaisser') ? `<button class="b or large" data-a="encaisser" data-id="${b.n}">Le client paie</button>`
    : e === 'sortir' && peut('sortir') ? `<button class="b or large" data-a="sortir" data-id="${b.n}">Donner la marchandise</button>` : ''
  return `<article class="bon"><header><h3>${esc(b.client)}</h3><span class="doux petit">Bon ${b.n}</span></header>
    ${b.ou ? `<p class="petit livrer">${icone('camion')}À livrer : ${esc(b.ou)}</p>` : ''}
    <ul class="marchandise">${b.lignes.map((l) => `<li>${photo(l.id)}<span><b>${produit(l.id).nom}</b><small>${quantiteEnClair(l)}</small></span></li>`).join('')}</ul>
    ${b.paye && peut('encaisser', 'argent') ? `<p class="somme-bon"><span>${MODES[b.mode]}</span><b class="chiffre">${argent(b.montant)}</b></p>` : ''}${trajet(b)}${action}</article>`
}
const COLONNES = [['payer', 'À payer'], ['sortir', 'À donner'], ['fini', 'Finis']]
const tete = (titre, actions = '') => `<div class="tete-page"><h1>${titre}</h1>${actions}</div>`
const boutonNouveau = () => (peut('bon') ? `<a class="b or" href="#nouveau">${icone('plus')}Faire un bon</a>` : '')

/* ---------- les écrans ---------- */
const ECRANS = {
  entrer() {
    const groupes = Object.entries(ROLES).map(([role, r]) => [r.nom, etat.personnes.filter((p) => p.role === role)]).filter(([, l]) => l.length)
    return `<div class="porte-entree"><div class="enseigne">${logo(undefined, boutique.logo === 0)}<div><strong style="--t:${tailleNom(nomAffiche(), 2.5, 1.375)}">${esc(lier(nomAffiche()))}</strong><em>Le logiciel de la boutique</em></div></div>
      <div><h1>Qui êtes-vous ?</h1><p class="doux">Chacun a son compte, et ne voit que son travail. Dans le vrai logiciel, chacun entre aussi son code secret.</p></div>
      <div class="equipe">${groupes.map(([nom, gens]) => `<section><h2>${nom}</h2><div>${gens.map((p) => `<button class="personne" data-a="entrer" data-id="${p.id}" ${p.actif ? '' : 'disabled'}>${avatar(p.id)}<span><b>${esc(p.nom)}</b>${p.actif ? '' : '<small>Pas d’accès</small>'}</span></button>`).join('')}</div></section>`).join('')}</div></div>`
  },

  accueil() {
    const bons = bonsVisibles()
    const combien = (e) => bons.filter((b) => etape(b) === e).length
    const suite = COLONNES.map(([id, nom]) => `<a class="pas" href="#bons" data-a="vers-bons" data-id="${id}"><b class="chiffre">${combien(id)}</b><span>${nom}</span></a>`).join('')
    const prete = aCommander()
    const commande = peut('commander') && prete.length ? `<section class="bloc"><h2>La commande est prête</h2><a class="prete" href="#commander"><span class="vignettes">${prete.slice(0, 5).map((l) => photo(l.id)).join('')}</span><span><b>${pluriel(prete.length, 'produit presque fini', 'produits presque finis')}</b>Vérifiez et envoyez au fournisseur</span>${icone('fleche')}</a></section>` : ''
    const baisses = enVente().map((p) => ({ p, ...journeeDe(p.id) })).filter((x) => x.sorti > 0).sort((x, y) => x.reste / x.p.plein - y.reste / y.p.plein)
    const stockDuJour = baisses.length ? `<section class="bloc"><h2>Ce qui a baissé aujourd’hui</h2><ul class="baisses">${baisses.slice(0, 5).map(({ p, matin, sorti, reste }) => `<li><button data-a="mouvement" data-id="${p.id}">${photo(p.id)}<span><span class="deux-bouts"><b>${p.nom}</b><em>${enMots(p, sorti)} en moins</em></span>${ruban(p, reste, matin)}<small>Il reste ${enMots(p, reste)}</small></span></button></li>`).join('')}</ul><a class="lien" href="#stock" data-a="vers-baisse">Voir tout le stock</a></section>` : ''
    if (!peut('argent')) {
      const aFaire = [...(peut('encaisser') ? bons.filter((b) => etape(b) === 'payer') : []), ...(peut('sortir') ? bons.filter((b) => etape(b) === 'sortir') : [])]
      const miens = peut('bon') && !peut('encaisser', 'sortir')
      return `${tete(`Bonjour ${esc(moi().nom)}`, boutonNouveau())}
        ${!peut('bon', 'encaisser', 'sortir') ? `<div class="vide"><p>${moi().role === 'vendeur' ? 'Les bons sont écrits par la secrétaire. Envoyez-lui le client avec ce qu’il veut.' : 'Vous n’avez rien à faire ici pour l’instant. Le patron choisit ce que vous pouvez faire.'}</p></div>` : `<div class="suite">${suite}</div>
        <section class="bloc"><h2>${miens ? 'Mes bons' : 'À faire maintenant'}</h2>${(miens ? bons : aFaire).length ? `<div class="cartes">${(miens ? bons : aFaire).map(carteBon).join('')}</div>` : '<div class="vide"><p>Rien en attente. Tout est à jour.</p></div>'}</section>`}${commande}`
    }
    const c = caisseDu()
    const trop = c.reste - etat.plafond
    const aConfirmer = etat.versements.filter((v) => !v.recu)
    const passe = evenements(Date.now()).slice(0, 7)
    return `${tete('Aujourd’hui', boutonNouveau())}
      ${trop > 0 ? `<div class="trop">${icone('alerte')}<div><b>Il y a trop d’argent dans la boutique</b><p>${argent(c.reste)} dans la caisse. Vous avez dit : pas plus de ${argent(etat.plafond)}.</p></div><button class="b" data-a="remettre">Remettre l’argent</button></div>` : ''}
      ${aConfirmer.map((v) => `<div class="confirmer">${avatar(v.de)}<p><b>${esc(nomDe(v.de))} dit avoir remis ${argent(v.montant)} ${VERS[v.vers].toLowerCase()}</b><br><span class="doux">${jourCourt(v.t)} à ${heure(v.t)}</span></p><button class="b or" data-a="recu" data-id="${v.id}">Oui, c’est reçu</button></div>`).join('')}
      <section class="bloc"><h2>Où est l’argent</h2><div class="argent">
        <a href="#argent" class="tuile grande ${trop > 0 ? 'rouge' : ''}">Dans la caisse<b class="chiffre">${argent(c.reste)}</b></a>
        <a href="#argent" class="tuile">Argent remis aujourd’hui<b class="chiffre">${argent(c.remis)}</b></a>
        <a href="#argent" class="tuile">Reçu par MoMo<b class="chiffre">${argent(c.momo)}</b></a>
        <a href="#credits" class="tuile">Les clients vous doivent<b class="chiffre">${argent(doit())}</b></a></div></section>
      <section class="bloc"><h2>Les bons</h2><div class="suite">${suite}</div></section>
      <div class="moities"><section class="bloc"><h2>Ce qui vient de se passer</h2><ul class="fil">${passe.map(ligneFil).join('')}</ul><a class="lien" href="#journal">Voir toute la journée</a></section><div>${commande}${stockDuJour}</div></div>`
  },

  bons() {
    const bons = bonsVisibles()
    local.colonne ??= COLONNES.find(([id]) => bons.some((b) => etape(b) === id) && ((id === 'payer' && peut('encaisser')) || (id === 'sortir' && peut('sortir'))))?.[0] ?? 'payer'
    const liste = (id) => bons.filter((b) => etape(b) === id)
    return `${tete('Les bons', boutonNouveau())}
      <div class="bascule" role="group" aria-label="Étape">${COLONNES.map(([id, nom]) => `<button data-a="colonne" data-id="${id}" aria-pressed="${local.colonne === id}">${nom} <b class="chiffre">${liste(id).length}</b></button>`).join('')}</div>
      <div class="colonnes">${COLONNES.map(([id, nom]) => `<section class="${local.colonne === id ? 'montree' : ''}"><h2>${nom} <span class="chiffre">${liste(id).length}</span></h2>${liste(id).map(carteBon).join('') || `<div class="vide"><p>${{ payer: 'Aucun client à la caisse.', sortir: 'Aucune marchandise à donner.', fini: 'Aucun bon fini aujourd’hui.' }[id]}</p></div>`}</section>`).join('')}</div>`
  },

  nouveau() {
    return `${tete('Que prend le client ?')}<div class="comptoir"><div>
      <div class="recherche">${icone('loupe')}<label class="cache" for="recherche">Chercher un produit</label><input id="recherche" type="search" autocomplete="off" enterkeyhint="search" placeholder="Câble, pointe, robinet…" value="${esc(local.texte)}"></div>
      <div class="puces" role="group" aria-label="Rayons"><button class="puce" data-a="rayon" data-id="" aria-pressed="${!local.rayon}">Tout</button>${rayonsOuverts().map((r) => `<button class="puce" data-a="rayon" data-id="${r.id}" aria-pressed="${local.rayon === r.id}">${r.nom}</button>`).join('')}</div>
      <div class="grille-produits" id="liste"></div></div><aside id="panneau" aria-label="Le bon"></aside></div>`
  },

  stock() {
    const bas = enVente().filter(estBas).length
    const baisses = enVente().filter((p) => journeeDe(p.id).sorti > 0).length
    return `${tete('Ce qui reste au magasin')}${peut('recevoir') && !peut('commander') ? livraisons() : ''}<div class="puces" role="group" aria-label="Filtrer"><button class="puce" data-a="filtre" data-id="tout" aria-pressed="${local.filtreStock === 'tout'}">Tout</button><button class="puce alerte-puce" data-a="filtre" data-id="bas" aria-pressed="${local.filtreStock === 'bas'}">Presque finis (${bas})</button><button class="puce" data-a="filtre" data-id="baisse" aria-pressed="${local.filtreStock === 'baisse'}">A baissé aujourd’hui (${baisses})</button>${rayonsOuverts().map((r) => `<button class="puce" data-a="filtre" data-id="${r.id}" aria-pressed="${local.filtreStock === r.id}">${r.nom}</button>`).join('')}</div><div class="stock" id="liste"></div>`
  },

  commander() {
    const lignes = aCommander()
    const groupes = etat.fournisseurs.map((f) => [f, lignes.filter((l) => fournisseurDe(produit(l.id)) === f)]).filter(([, l]) => l.length)
    const passees = etat.commandes.filter((c) => c.recu).sort((x, y) => y.recu.t - x.recu.t)
    return `${tete('À commander', `<button class="b" data-a="autre-produit">${icone('plus')}Autre produit</button>`)}
      <p class="doux">Ces produits sont presque finis. Le logiciel propose combien en acheter. Changez le nombre si vous voulez, puis envoyez au fournisseur.</p>
      <div class="commandes">${groupes.map(([f, l]) => `<article class="bon"><header><h3>${esc(f.nom)}</h3><button class="lien" data-a="fournisseur" data-id="${f.id}">${f.tel ? esc(f.tel) : 'Mettre son numéro'}</button></header>
        <ul class="a-commander">${l.map((x) => { const p = produit(x.id); return `<li>${photo(x.id)}<span><b>${p.nom}</b><small class="${estBas(p) ? 'manque' : ''}">Il reste ${enMots(p, etat.stock[x.id])}</small></span><span class="compteur"><button data-a="moins-un" data-id="${x.id}" aria-label="Moins de ${p.nom}">${icone('moins')}</button><span><b class="chiffre">${nombre(x.q)}</b>${x.q < 2 ? p.unites[x.u].nom : p.unites[x.u].pluriel}</span><button data-a="plus-un" data-id="${x.id}" aria-label="Plus de ${p.nom}">${icone('plus')}</button></span></li>` }).join('')}</ul>
        <div class="rang"><button class="b or" data-a="commander-whatsapp" data-id="${f.id}">Envoyer sur WhatsApp</button><button class="b" data-a="commander-pdf" data-id="${f.id}">Envoyer en PDF</button></div></article>`).join('')}</div>
      ${groupes.length ? '' : '<div class="vide" style="margin-top:.875rem"><p>Rien à commander. Il reste assez de tout.</p></div>'}${livraisons()}
      ${passees.length ? `<section class="bloc"><h2>Commandes arrivées</h2><ul class="fil">${passees.map((c) => `<li>${avatar(c.recu.qui)}<span><b>Commande ${c.n}, ${esc(fournisseur(c.f).nom)}</b><small>Arrivée ${jourCourt(c.recu.t)} à ${heure(c.recu.t)}, comptée par ${esc(nomDe(c.recu.qui))}</small></span>${manques(c).length ? `<span class="manque">Il manque : ${manques(c).map((l) => `${produit(l.id).nom}, ${quantiteEnClair(l)}`).join('. ')}</span>` : `<span class="bien">${icone('coche')}Rien ne manque</span>`}</li>`).join('')}</ul></section>` : ''}`
  },

  argent() {
    const c = caisseDu()
    const trop = c.reste - etat.plafond
    const liste = etat.versements.filter((v) => peut('argent') || v.de === etat.moi).sort((x, y) => y.t - x.t)
    return `${tete('La caisse', c.reste > 0 ? `<button class="b or" data-a="remettre">Remettre l’argent</button>` : '')}
      <div class="argent"><div class="tuile grande ${trop > 0 ? 'rouge' : ''}">Il doit y avoir dans la caisse<b class="chiffre">${argent(c.reste)}</b><span class="petit">${argent(c.especes)} reçus, ${argent(c.remis)} remis</span></div><div class="tuile">MoMo reçu<b class="chiffre">${argent(c.momo)}</b></div>
      ${peut('argent') ? `<label class="tuile limite" for="plafond">Pas plus que ça dans la caisse<input id="plafond" inputmode="numeric" autocomplete="off" value="${nombre(etat.plafond)}"><span class="petit">Au-dessus, le logiciel vous prévient.</span></label>` : ''}</div>
      ${trop > 0 ? `<p class="alerte" style="margin-top:.875rem">${argent(trop)} de trop dans la caisse. Remettez l’argent maintenant.</p>` : ''}
      <section class="bloc"><h2>L’argent remis</h2><ul class="fil">${liste.map((v) => `<li>${avatar(v.de)}<span><b>${argent(v.montant)} ${VERS[v.vers].toLowerCase()}</b><small>${esc(nomDe(v.de))}, ${jourCourt(v.t)} à ${heure(v.t)}</small></span>${v.recu ? `<span class="bien">${icone('coche')}Reçu à ${heure(v.recu)}</span>` : peut('argent') ? `<button class="b or court" data-a="recu" data-id="${v.id}">C’est reçu</button>` : '<span class="manque">Le patron doit confirmer</span>'}</li>`).join('')}</ul></section>`
  },

  credits() {
    const liste = etat.credits.filter((c) => c.paye < c.montant).sort((x, y) => x.t - y.t)
    return `${tete('Les crédits')}${peut('argent') ? `<div class="argent"><div class="tuile grande">Les clients vous doivent<b class="chiffre">${argent(doit())}</b></div></div>` : ''}
      <div class="cartes" style="margin-top:.875rem">${liste.map((c) => { const jours = Math.floor((Date.now() - c.t) / 86400000); return `<article class="bon"><header><h3>${esc(c.nom)}</h3><b class="chiffre manque">${argent(c.montant - c.paye)}</b></header><p class="doux">Bon ${c.n}, ${jours < 2 ? `pris ${jourCourt(c.t)}` : `il y a ${pluriel(jours, 'jour', 'jours')}`}<br>Crédit donné par ${esc(nomDe(c.par))}${c.paye ? `<br>Déjà payé : ${argent(c.paye)}` : ''}</p><div class="rang"><button class="b" data-a="rappeler" data-id="${c.id}">Lui écrire</button><button class="b or" data-a="a-paye" data-id="${c.id}">Il a payé</button></div></article>` }).join('')}</div>${liste.length ? '' : '<div class="vide"><p>Personne ne vous doit rien.</p></div>'}`
  },

  journal() {
    const liste = evenements(jourDe(local.jour)).filter((e) => !local.qui || e.qui === local.qui)
    return `${tete('Qui a fait quoi')}<div class="reglages">${choixJour()}<label class="champ"><span>Qui</span><select id="qui"><option value="">Toute l’équipe</option>${etat.personnes.filter((p) => p.droits.length).map((p) => `<option value="${p.id}" ${local.qui === p.id ? 'selected' : ''}>${esc(p.nom)}, ${ROLES[p.role].nom.toLowerCase()}</option>`).join('')}</select></label></div>
      <p class="doux" style="margin:.875rem 0 .5rem">${pluriel(liste.length, 'ligne', 'lignes')}. Personne ne peut effacer.</p>${liste.length ? `<ul class="fil">${liste.map(ligneFil).join('')}</ul>` : '<div class="vide"><p>Rien ce jour-là.</p></div>'}`
  },

  feuilles() {
    const f = FEUILLES[local.feuille]
    const jour = jourDe(local.jour)
    const c = f.construire(jour)
    return `${tete('Les feuilles du jour')}<div class="puces" role="group" aria-label="Feuille">${Object.entries(FEUILLES).map(([id, x]) => `<button class="puce" data-a="feuille" data-id="${id}" aria-pressed="${local.feuille === id}">${x.nom}</button>`).join('')}</div>
      <div class="reglages">${choixJour()}<div class="rang"><button class="b or" data-a="pdf">${icone('telecharger')}Télécharger le PDF</button><button class="b" data-a="partager">Envoyer</button></div></div>
      <div class="papier"><header>${logo()}<div><b>${esc(nomAffiche())}</b><span>${esc(lieu())}</span></div><div><b>${f.nom}</b><span>${dateLongue(jour)}</span></div></header>
      <div class="defile" tabindex="0" role="region" aria-label="${f.nom}"><table><thead><tr>${c.colonnes.map((x, i) => `<th class="${c.droite?.includes(i) ? 'd' : ''}">${x}</th>`).join('')}</tr></thead><tbody>${c.lignes.map((l) => l.groupe ? `<tr class="groupe"><th colspan="${c.colonnes.length}" scope="rowgroup">${l.groupe}</th></tr>` : `<tr>${l.map((x, i) => `<td class="${c.droite?.includes(i) ? 'd chiffre' : ''} ${c.unie === i ? 'unie' : ''} ${A_SIGNALER.includes(x) ? 'manque' : ''}">${esc(x).replace(/&#10;|\n/g, '<br>')}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${c.colonnes.length}">${c.vide}</td></tr>`}</tbody></table></div>
      <dl>${c.totaux.map(([nom, v]) => `<div><dt>${nom}</dt><dd class="chiffre">${v}</dd></div>`).join('')}</dl></div>`
  },

  comptes() {
    return `${tete('Votre équipe', `<button class="b or" data-a="ajouter">${icone('plus')}Ajouter</button>`)}
      <section><h2 class="question">Qui écrit les bons ?</h2><div class="choix deux-choix"><button data-a="qui-ecrit" data-id="vendeurs" aria-pressed="${etat.qui === 'vendeurs'}"><b>Chaque vendeur</b>Il écrit, le client paie à la caisse</button><button data-a="qui-ecrit" data-id="secretaire" aria-pressed="${etat.qui === 'secretaire'}"><b>La secrétaire</b>Elle écrit et elle reçoit l’argent</button></div></section>
      <section class="bloc"><h2>${pluriel(etat.personnes.length, 'personne', 'personnes')}</h2><ul class="gens">${etat.personnes.map((p) => `<li class="${p.actif ? '' : 'ferme'}">${avatar(p.id)}<span><b>${esc(p.nom)}</b><small>${ROLES[p.role].nom}</small></span><p>${!p.actif ? 'Pas d’accès au logiciel' : p.droits.length === DROITS.length ? 'Peut tout faire' : p.droits.map((d) => DROITS.find(([x]) => x === d)[1]).join(', ') || 'Ne peut rien faire'}</p>${p.id === 'patron' ? '<span></span>' : `<button class="b court" data-a="regler" data-id="${p.id}">Changer</button>`}</li>`).join('')}</ul></section>`
  },
}
const livraisons = () => {
  const liste = attendues().sort((x, y) => x.t - y.t)
  return liste.length ? `<section class="bloc attendues"><h2>Commandé, pas encore arrivé</h2><div class="commandes">${liste.map((c) => `<article class="bon"><header><h3>${esc(fournisseur(c.f).nom)}</h3><span class="doux petit">Commande ${c.n}</span></header><ul class="marchandise">${c.lignes.map((l) => `<li>${photo(l.id)}<span><b>${produit(l.id).nom}</b><small>${quantiteEnClair(l)}</small></span></li>`).join('')}</ul><p class="doux petit">Envoyée ${jourCourt(c.t)} par ${esc(nomDe(c.qui))}</p>${peut('recevoir') ? `<button class="b or large" data-a="arrivee" data-id="${c.n}">La marchandise est arrivée</button>` : ''}${peut('commander') ? `<button class="lien" data-a="annuler-commande" data-id="${c.n}">Annuler la commande</button>` : ''}</article>`).join('')}</div></section>` : ''
}
const ligneFil = (e) => `<li>${avatar(e.qui)}<span><b>${esc(nomDe(e.qui))}</b><small>${esc(e.texte)}</small></span><time class="chiffre">${heure(e.t)}</time></li>`
const choixJour = () => `<div class="bascule toujours" role="group" aria-label="Jour">${[['jour', 'Aujourd’hui'], ['hier', 'Hier']].map(([id, nom]) => `<button data-a="jour" data-id="${id}" aria-pressed="${local.jour === id}">${nom}</button>`).join('')}</div>`

const MENU = [
  ['accueil', 'Accueil', 'maison', () => true],
  ['bons', 'Bons', 'bon', () => peut('bon', 'encaisser', 'sortir')],
  ['stock', 'Stock', 'etagere', () => peut('quantites', 'recevoir')],
  ['commander', 'Commander', 'camion', () => peut('commander')],
  ['argent', 'Caisse', 'argent', () => peut('encaisser', 'argent')],
  ['credits', 'Crédits', 'cahier', () => peut('credit', 'argent')],
  ['journal', 'Qui a fait quoi', 'yeux', () => peut('argent')],
  ['feuilles', 'Feuilles du jour', 'page', () => peut('feuilles')],
  ['comptes', 'Équipe', 'gens', () => moi()?.role === 'patron'],
]

/* ---------- affichage ---------- */
function ecranCourant() {
  if (!moi()?.actif) return 'entrer'
  const voulu = location.hash.slice(1) || 'accueil'
  if (voulu === 'nouveau') return peut('bon') ? voulu : 'accueil'
  return MENU.find(([id, , , ouvert]) => id === voulu && ouvert())?.[0] ?? 'accueil'
}
function dessinerListe() {
  const boite = $('#liste')
  if (!boite) return
  if (ecranCourant() === 'stock') {
    const f = local.filtreStock
    const garde = { tout: () => true, bas: estBas, baisse: (p) => journeeDe(p.id).sorti > 0 }[f] ?? ((p) => p.rayon === f)
    boite.innerHTML = enVente().filter(garde).map((p) => { const { matin, sorti, reste } = journeeDe(p.id); return `<article><button class="voir" data-a="mouvement" data-id="${p.id}">${photo(p.id)}<span><b>${p.nom}</b>${ruban(p, reste, matin)}<small class="${estBas(p) ? 'manque' : ''}">Il reste ${enMots(p, reste)}${estBas(p) ? (enRoute(p.id) ? ', commandé' : ', à commander') : ''}</small>${sorti ? `<small>Sorti aujourd’hui : ${enMots(p, sorti)}</small>` : ''}</span></button>${peut('recevoir') ? `<button class="b court" data-a="arrivage" data-id="${p.id}">${icone('plus')}Ajouter au stock</button>` : ''}</article>` }).join('') || `<div class="vide"><p>${f === 'bas' ? 'Rien à commander. Il reste assez de tout.' : 'Rien n’est encore sorti aujourd’hui.'}</p></div>`
    return
  }
  boite.innerHTML = chercherProduits(enVente().filter((p) => !local.rayon || p.rayon === local.rayon), local.texte).map((p) => `<button data-a="prendre" data-id="${p.id}" ${libre(p) <= 0 ? 'disabled' : ''}>${photo(p.id)}<b>${p.nom}</b><small class="${libre(p) <= p.seuil ? 'manque' : ''}">${enMots(p, libre(p))}</small></button>`).join('') || `<div class="vide" style="grid-column:1/-1"><p>Aucun produit pour « ${esc(local.texte)} ».</p></div>`
}
const lignesDuBon = () => `<ul class="lignes">${local.bon.lignes.map((l, i) => `<li>${photo(l.id)}<span><b>${produit(l.id).nom}</b><small>${quantiteEnClair(l)}</small></span><button class="oter" data-a="oter" data-id="${i}" aria-label="Enlever ${produit(l.id).nom}">${icone('corbeille')}</button></li>`).join('')}</ul>`
function finDuBon() {
  return `<label class="champ"><span>Le nom du client</span><input class="client" autocomplete="off" autocapitalize="words" maxlength="40" placeholder="Client de passage" value="${esc(local.bon.client)}"></label><button class="b or large" data-a="finir-bon">${peut('encaisser') ? 'Passer à la caisse' : 'Envoyer à la caisse'}</button>`
}
function dessinerBon() {
  const panneau = $('#panneau')
  const plein = local.bon.lignes.length > 0
  if (panneau) panneau.innerHTML = `<h2>Le bon</h2>${plein ? lignesDuBon() + finDuBon() : '<p class="doux">Touchez un produit pour l’ajouter.</p>'}`
  const voir = plein && ecranCourant() === 'nouveau'
  $('#barre').innerHTML = voir ? `<button class="barre" data-a="voir-bon">${icone('bon')}Le bon, ${pluriel(local.bon.lignes.length, 'produit', 'produits')}${icone('fleche')}</button>` : ''
  document.body.classList.toggle('a-barre', voir)
}
function afficher(enHaut = false) {
  const ecran = ecranCourant()
  habiller()
  document.title = `${nomAffiche()}, le logiciel`
  document.body.className = ecran === 'entrer' ? 'dehors' : 'dedans'
  const menu = MENU.filter(([, , , ouvert]) => moi() && ouvert())
  const courant = ecran === 'nouveau' ? 'bons' : ecran
  const attente = moi() ? bonsVisibles().filter((b) => (etape(b) === 'payer' && peut('encaisser')) || (etape(b) === 'sortir' && peut('sortir'))).length : 0
  const pastille = { bons: attente, commander: peut('commander') ? aCommander().length : 0 }
  const entree = ([id, nom, ic], classe = '') => `<a class="${classe}" href="#${id}" ${id === courant ? 'aria-current="page"' : ''}>${icone(ic)}<span>${nom}</span>${pastille[id] ? `<i class="chiffre">${pastille[id]}</i>` : ''}</a>`
  $('#menu').innerHTML = ecran === 'entrer' ? '' : `<div class="marque">${logo()}<b>${esc(lier(nomAffiche()))}</b></div>
    <nav aria-label="Le logiciel">${menu.map((m, i) => entree(m, menu.length > 5 && i > 3 ? 'en-plus' : '')).join('')}${menu.length > 5 ? `<button class="plus-menu" data-a="plus" ${menu.findIndex(([id]) => id === courant) > 3 ? 'aria-current="page"' : ''}>${icone('points')}<span>Plus</span></button>` : ''}</nav>
    <button class="moi" data-a="sortir-compte">${avatar(etat.moi)}<span><b>${esc(moi().nom)}</b><small>${ROLES[moi().role].nom}, changer</small></span></button>`
  $('#vue').innerHTML = ECRANS[ecran]()
  dessinerListe()
  dessinerBon()
  if (enHaut) scrollTo({ top: 0, behavior: 'instant' })
}
const bonNumero = (n) => etat.bons.find((b) => b.n === Number(n))
const lireMontant = (champ) => Number(champ.value.replace(/\D/g, '')) || 0
const presser = (geste, id) => $$(`[data-a="${geste}"]`).forEach((x) => x.setAttribute('aria-pressed', x.dataset.id === id))

/* ---------- les gestes ---------- */
// une liste venue du site peut demander plus que ce qui reste
const pasAssez = (b) => b.lignes.filter((l) => b.lignes.filter((x) => x.id === l.id).reduce((s, x) => s + enBase(x), 0) > etat.stock[l.id])
const alerteManque = (court) => (court.length ? `<p class="alerte">Il n’y en a pas assez au magasin : ${court.map((l) => `${produit(l.id).nom}, il reste ${enMots(produit(l.id), etat.stock[l.id])}`).join('. ')}.</p>` : '')
function encaisser(b) {
  local.encaisse = b.n
  ouvrir(`${esc(b.client)}, bon ${b.n}`, `${alerteManque(pasAssez(b))}<ul class="lignes">${b.lignes.map((l) => `<li>${photo(l.id)}<span><b>${produit(l.id).nom}</b><small>${quantiteEnClair(l)}</small></span></li>`).join('')}</ul>
    <label class="champ"><span>Le client paie combien ?</span><input id="montant" class="gros-montant" inputmode="numeric" autocomplete="off" placeholder="0"></label><p class="doux petit">Dans le vrai logiciel, vos prix seront déjà là. Ici, écrivez ce que le client donne.</p>
    <p class="alerte" id="montant-erreur" hidden>Écrivez le montant que le client paie.</p>
    <div class="choix"><button data-a="paye" data-id="especes"><b>Espèces</b>dans la caisse</button><button data-a="paye" data-id="momo"><b>MoMo</b>sur le numéro du patron</button>${peut('credit') ? '<button data-a="paye" data-id="credit"><b>À crédit</b>il paiera plus tard</button>' : ''}</div>`)
  $('#montant').focus()
}
// le ruban part d'où il était et bouge sous les yeux : c'est le moment à montrer
function montrerStock(titre, avant, suite) {
  const ids = Object.keys(avant)
  ouvrir(titre, `<div class="baisse">${ids.map((id) => `<div>${photo(id)}<div><b>${produit(id).nom}</b><div data-vers="${id}">${ruban(produit(id), avant[id])}</div>${peut('quantites') ? `<small>Avant : ${enMots(produit(id), avant[id])}<br><strong>Maintenant : ${enMots(produit(id), etat.stock[id])}</strong></small>` : ''}</div></div>`).join('')}</div>${suite}<button class="b or large" data-a="fermer">C’est bon</button>`)
  setTimeout(() => ids.forEach((id) => { const r = $(`[data-vers="${id}"] .ruban`); if (!r) return; r.classList.toggle('bas', estBas(produit(id))); $('i', r).style.setProperty('--l', part(produit(id), etat.stock[id])) }), 600)
}
function changerCommande(id, pas) {
  const p = produit(id)
  const q = Math.max(0, proposition(p).q + pas)
  etat.brouillon[id] = q
  sauver()
  afficher()
  $(`[data-a="${pas > 0 ? 'plus-un' : 'moins-un'}"][data-id="${id}"]`)?.focus()
  if (!q) annoncer(`${p.nom} enlevé de la commande.`)
}
function envoyerCommande(f) {
  const lignes = aCommander().filter((l) => fournisseurDe(produit(l.id)).id === f)
  const c = { n: etat.commandeSuivante++, f, t: Date.now(), qui: etat.moi, lignes, recu: null }
  etat.commandes.push(c)
  for (const l of lignes) delete etat.brouillon[l.id]
  sauver()
  afficher()
  return c
}
async function partagerPdf(feuille, jour) {
  try {
    const { doc, nom } = await fabriquerPdf(feuille, jour)
    const fichier = new File([doc.output('blob')], nom, { type: 'application/pdf' })
    if (navigator.canShare?.({ files: [fichier] })) await navigator.share({ files: [fichier], title: feuille.nom })
    else { telecharger(fichier, nom); annoncer('PDF téléchargé. Joignez-le à votre message WhatsApp.') }
  } catch (erreur) { if (erreur.name !== 'AbortError') { console.error('PDF non envoyé', erreur); annoncer('Le PDF n’a pas pu partir. Réessayez.') } }
}
Object.assign(GESTES, {
  entrer(d) { etat.moi = d.id; sauver(); location.hash = '#accueil'; afficher(true); const n = peut('encaisser') ? recevoirDemandes() : 0; if (n) { afficher(); annoncer(`${pluriel(n, 'liste reçue', 'listes reçues')} du site.`) } },
  'sortir-compte'() { $('#annonce').classList.remove('vu'); etat.moi = null; local.bon = { client: '', lignes: [] }; local.colonne = null; sauver(); if ($('#feuille').open) $('#feuille').close(); afficher(true) },
  plus: () => ouvrir('Plus', `<nav class="liste-plus">${MENU.filter(([, , , ouvert]) => ouvert()).slice(4).map(([id, nom, ic]) => `<a href="#${id}">${icone(ic)}${nom}</a>`).join('')}</nav><button class="b large" data-a="sortir-compte">Changer de personne</button>`),
  'vers-bons'(d) { local.colonne = d.id },
  'vers-baisse'() { local.filtreStock = 'baisse' },
  colonne(d) { local.colonne = d.id; afficher() },
  rayon(d) { local.rayon = d.id || null; local.texte = ''; $('#recherche').value = ''; presser('rayon', d.id); dessinerListe() },
  filtre(d) { local.filtreStock = d.id; presser('filtre', d.id); dessinerListe() },
  jour(d) { local.jour = d.id; afficher() },
  feuille(d) { local.feuille = d.id; afficher() },

  prendre: (d) => demanderQuantite({ id: d.id, bouton: 'Mettre sur le bon', bloque: (base) => base > libre(produit(d.id)),
    effet: (base) => { const p = produit(d.id); const apres = ensemble(libre(p) - base); return apres < 0 ? `<p class="alerte">Il n’en reste que ${enMots(p, libre(p))}.</p>` : `${ruban(p, apres)}<p class="doux petit" style="margin-top:.375rem;font-weight:600">Il restera ${enMots(p, apres)}</p>` },
    geste: (l) => { const deja = local.bon.lignes.find((x) => x.id === l.id && x.u === l.u); if (deja) deja.q = ensemble(deja.q + l.q); else local.bon.lignes.push(l); $('#feuille').close(); dessinerListe(); dessinerBon() } }),
  oter(d) { local.bon.lignes.splice(Number(d.id), 1); dessinerListe(); dessinerBon(); if ($('#feuille').open) { if (local.bon.lignes.length) GESTES['voir-bon'](); else $('#feuille').close() } },
  'voir-bon': () => ouvrir('Le bon', lignesDuBon() + finDuBon()),
  'finir-bon'() {
    const b = { n: etat.suivant++, client: local.bon.client.trim() || 'Client de passage', lignes: local.bon.lignes, fait: [etat.moi, Date.now()], paye: null, sorti: null }
    etat.bons.push(b)
    local.bon = { client: '', lignes: [] }
    local.colonne = 'payer'
    sauver()
    if ($('#feuille').open) $('#feuille').close()
    location.hash = '#bons'
    afficher(true)
    if (peut('encaisser')) setTimeout(() => encaisser(b), 60)
    else annoncer(`Bon ${b.n} envoyé à la caisse.`)
  },
  encaisser: (d) => encaisser(bonNumero(d.id)),
  paye(d) {
    const montant = lireMontant($('#montant'))
    $('#montant-erreur').hidden = montant > 0
    if (!montant) return $('#montant').focus()
    const b = bonNumero(local.encaisse)
    Object.assign(b, { paye: [etat.moi, Date.now()], mode: d.id, montant })
    if (d.id === 'credit') etat.credits.push({ id: `c${b.n}`, nom: b.client, montant, paye: 0, t: Date.now(), par: etat.moi, n: b.n })
    local.colonne = 'sortir'
    sauver()
    $('#feuille').close()
    afficher()
    annoncer(`Bon ${b.n} ${d.id === 'credit' ? 'parti à crédit' : 'payé'}. Le magasin peut donner la marchandise.`)
  },
  sortir(d) {
    const b = bonNumero(d.id)
    local.sort = b.n
    const court = pasAssez(b)
    ouvrir(`Bon ${b.n} : donnez la marchandise`, `${alerteManque(court) || '<p class="doux">Cochez chaque produit quand vous le donnez.</p>'}<ul class="a-cocher">${b.lignes.map((l) => `<li><label><input type="checkbox" class="donne" ${court.length ? 'disabled' : ''}>${photo(l.id)}<span><b>${produit(l.id).nom}</b><small>${quantiteEnClair(l)}</small></span></label></li>`).join('')}</ul><button class="b or large" id="tout-donne" data-a="sorti" disabled>${b.ou ? 'Tout est chargé' : 'Tout est donné'}</button>`)
  },
  sorti() {
    const b = bonNumero(local.sort)
    const avant = Object.fromEntries(b.lignes.map((l) => [l.id, etat.stock[l.id]]))
    for (const l of b.lignes) etat.stock[l.id] = ensemble(etat.stock[l.id] - enBase(l))
    b.sorti = [etat.moi, Date.now()]
    sauver()
    afficher()
    montrerStock('Le stock a baissé tout seul', avant, trajet(b))
  },
  mouvement(d) {
    const p = produit(d.id)
    const { matin, entre, sorti, reste } = journeeDe(p.id)
    let apres = etat.stock[p.id]
    const liste = mouvements(p.id).map((m) => { const ligne = { ...m, apres }; apres = ensemble(apres - m.q); return ligne })
    ouvrir(p.nom, `<div class="releve">${photo(p.id)}<div>${ruban(p, reste, matin)}<p class="gros">Il reste ${enMots(p, reste)}</p></div></div>
      <dl class="journee"><div><dt>Ce matin</dt><dd>${enMots(p, matin)}</dd></div><div><dt>Entré</dt><dd>${entre ? enMots(p, entre) : 'rien'}</dd></div><div><dt>Sorti</dt><dd>${sorti ? enMots(p, sorti) : 'rien'}</dd></div></dl>
      ${liste.length ? `<ul class="fil serre">${liste.map((m) => `<li>${avatar(m.qui)}<span><b class="${m.q < 0 ? 'manque' : 'plus'}">${m.q < 0 ? 'Sorti' : 'Entré'} : ${enMots(p, Math.abs(m.q))}</b><small>${esc(m.texte)}, par ${esc(nomDe(m.qui))}<br>${jourCourt(m.t)} à ${heure(m.t)}, il en restait ${enMots(p, m.apres)}</small></span></li>`).join('')}</ul>` : '<p class="doux">Rien n’est sorti ni entré hier et aujourd’hui.</p>'}
      ${peut('recevoir') ? `<button class="b large" data-a="arrivage" data-id="${p.id}">${icone('plus')}Ajouter au stock</button>` : ''}`)
  },
  arrivage: (d) => demanderQuantite({ id: d.id, u: produit(d.id).unites.length - 1, titre: `${produit(d.id).nom} : combien sont arrivés ?`, bouton: 'Ajouter au stock',
    effet: (base) => { const p = produit(d.id); return `${ruban(p, etat.stock[p.id] + base)}<p class="doux petit" style="margin-top:.375rem;font-weight:600">Il y aura ${enMots(p, ensemble(etat.stock[p.id] + base))}</p>` },
    geste: (l) => { etat.stock[l.id] = ensemble(etat.stock[l.id] + enBase(l)); etat.entrees.push({ ...l, qui: etat.moi, t: Date.now() }); sauver(); $('#feuille').close(); afficher(); annoncer(`${produit(l.id).nom} : ${enMots(produit(l.id), etat.stock[l.id])} au magasin.`) } }),

  'moins-un': (d) => changerCommande(d.id, -1),
  'plus-un': (d) => changerCommande(d.id, 1),
  'autre-produit'() {
    const deja = new Set(aCommander().map((l) => l.id))
    ouvrir('Commander un autre produit', `<div class="recherche">${icone('loupe')}<label class="cache" for="chercher-produit">Chercher un produit</label><input id="chercher-produit" type="search" autocomplete="off" placeholder="Câble, pointe, robinet…"></div><ul class="choisir">${enVente().filter((p) => !deja.has(p.id)).map((p) => `<li data-nom="${esc(sansAccent(p.nom))}"><button data-a="ajouter-commande" data-id="${p.id}">${photo(p.id)}<span><b>${p.nom}</b><small>Il reste ${enMots(p, etat.stock[p.id])}${enRoute(p.id) ? ', déjà commandé' : ''}</small></span>${icone('plus')}</button></li>`).join('')}</ul>`)
  },
  'ajouter-commande'(d) { delete etat.brouillon[d.id]; etat.brouillon[d.id] = proposition(produit(d.id)).q; sauver(); $('#feuille').close(); afficher() },
  fournisseur(d) {
    const f = fournisseur(d.id)
    local.fournisseur = f.id
    ouvrir('Le fournisseur', `<label class="champ"><span>Son nom</span><input id="f-nom" autocomplete="off" maxlength="40" value="${esc(f.nom)}"></label><label class="champ"><span>Son numéro WhatsApp</span><input id="f-tel" type="tel" autocomplete="off" maxlength="20" placeholder="01 …" value="${esc(f.tel)}"></label><button class="b or large" data-a="fournisseur-ok">C’est bon</button>`)
  },
  'fournisseur-ok'() { const f = fournisseur(local.fournisseur); f.nom = $('#f-nom').value.trim() || f.nom; f.tel = $('#f-tel').value.trim(); sauver(); $('#feuille').close(); afficher() },
  'commander-whatsapp'(d) { const c = envoyerCommande(d.id); whatsapp(messageCommande(c), fournisseur(c.f).tel); annoncer(`Commande ${c.n} notée. Envoyez le message dans WhatsApp.`) },
  async 'commander-pdf'(d) { const c = envoyerCommande(d.id); annoncer(`Commande ${c.n} notée.`); await partagerPdf(feuilleCommande(c), c.t) },
  'annuler-commande'(d) { const c = etat.commandes.find((x) => x.n === Number(d.id)); etat.commandes = etat.commandes.filter((x) => x !== c); noter('fermer', `A annulé la commande ${c.n} à ${fournisseur(c.f).nom}`); sauver(); afficher(); annoncer(`Commande ${c.n} annulée. Prévenez le fournisseur.`) },
  arrivee(d) {
    const c = etat.commandes.find((x) => x.n === Number(d.id))
    local.arrivee = c.n
    ouvrir(`Commande ${c.n} : comptez`, `<p class="doux">Écrivez ce qui est vraiment arrivé. S’il en manque, ce sera noté.</p><ul class="compter">${c.lignes.map((l, i) => { const p = produit(l.id); return `<li>${photo(l.id)}<label for="recu-${i}"><b>${p.nom}</b><small>Commandé : ${quantiteEnClair(l)}</small></label><input id="recu-${i}" class="recu" inputmode="decimal" autocomplete="off" value="${String(l.q).replace('.', ',')}"></li>` }).join('')}</ul><p class="alerte" id="recu-erreur" hidden>Écrivez un nombre pour chaque produit, ou 0 si rien n’est arrivé.</p><button class="b or large" data-a="arrivee-ok">Ajouter au stock</button>`)
  },
  'arrivee-ok'() {
    const c = etat.commandes.find((x) => x.n === local.arrivee)
    const q = $$('.recu').map((x) => (/^0+$/.test(x.value.trim()) ? 0 : lireQuantite(x.value)))
    if (q.some((x) => x === null || Number.isNaN(x) || x === undefined)) { $('#recu-erreur').hidden = false; return }
    const avant = Object.fromEntries(c.lignes.map((l) => [l.id, etat.stock[l.id]]))
    const t = Date.now()
    c.recu = { t, qui: etat.moi, q }
    c.lignes.forEach((l, i) => { if (!q[i]) return; const e = { id: l.id, u: l.u, q: q[i], qui: etat.moi, t, commande: c.n }; etat.entrees.push(e); etat.stock[l.id] = ensemble(etat.stock[l.id] + enBase(e)) })
    sauver()
    afficher()
    const m = manques(c)
    montrerStock(q.some((x) => x > 0) ? 'Le stock a monté' : 'Rien n’est arrivé', avant, m.length ? `<p class="alerte">Il manque : ${m.map((l) => `${produit(l.id).nom}, ${quantiteEnClair(l)}`).join('. ')}. Vous le retrouvez dans « Commandes arrivées ».</p>` : '<p class="bien">Rien ne manque.</p>')
  },

  remettre() {
    const c = caisseDu()
    ouvrir('Remettre l’argent', `<p class="doux">Il y a ${argent(c.reste)} dans la caisse.</p><label class="champ"><span>Combien vous remettez ?</span><input id="montant" class="gros-montant" inputmode="numeric" autocomplete="off" value="${nombre(c.reste)}"></label><p class="alerte" id="montant-erreur" hidden></p><p class="etiquette" style="margin:0">Où va l’argent ?</p><div class="choix">${Object.entries(VERS).map(([id, nom]) => `<button data-a="remis" data-id="${id}"><b>${nom}</b>${{ patron: 'en main propre', coffre: 'à la boutique', banque: 'sur le compte' }[id]}</button>`).join('')}</div>`)
  },
  remis(d) {
    const montant = lireMontant($('#montant'))
    const { reste } = caisseDu()
    if (!montant || montant > reste) { $('#montant-erreur').hidden = false; $('#montant-erreur').textContent = `Écrivez un montant entre 1 et ${argent(reste)}.`; return }
    const t = Date.now()
    etat.versements.push({ id: `v${t}`, t, montant, de: etat.moi, vers: d.id, recu: peut('argent') ? t : null })
    sauver()
    $('#feuille').close()
    afficher()
    annoncer(peut('argent') ? `${argent(montant)} remis.` : `${argent(montant)} remis. Le patron doit confirmer.`)
  },
  recu(d) { const v = etat.versements.find((x) => x.id === d.id); v.recu = Date.now(); sauver(); afficher(); annoncer(`${argent(v.montant)} confirmés.`) },
  rappeler(d) { const c = etat.credits.find((x) => x.id === d.id); whatsapp(`Bonjour ${c.nom}, c’est ${nomAffiche()}. Il reste ${argent(c.montant - c.paye)} à payer sur votre bon ${c.n}. Vous passez quand ? Merci.`) },
  'a-paye'(d) {
    const c = etat.credits.find((x) => x.id === d.id)
    local.credit = c.id
    ouvrir(`${esc(c.nom)} a donné combien ?`, `<p class="doux">Il doit ${argent(c.montant - c.paye)}.</p><label class="champ"><span>Montant reçu</span><input id="montant" class="gros-montant" inputmode="numeric" autocomplete="off" value="${nombre(c.montant - c.paye)}"></label><p class="alerte" id="montant-erreur" hidden></p><div class="choix"><button data-a="regle" data-id="especes"><b>Espèces</b>dans la caisse</button><button data-a="regle" data-id="momo"><b>MoMo</b>sur le numéro du patron</button></div>`)
  },
  regle(d) {
    const c = etat.credits.find((x) => x.id === local.credit)
    const montant = lireMontant($('#montant'))
    if (!montant || montant > c.montant - c.paye) { $('#montant-erreur').hidden = false; $('#montant-erreur').textContent = `Écrivez un montant entre 1 et ${argent(c.montant - c.paye)}.`; return }
    c.paye += montant
    etat.regles.push({ t: Date.now(), nom: c.nom, montant, mode: d.id, par: etat.moi })
    sauver()
    $('#feuille').close()
    afficher()
    annoncer(c.paye === c.montant ? `${c.nom} ne doit plus rien.` : `${c.nom} doit encore ${argent(c.montant - c.paye)}.`)
  },

  async pdf() {
    try {
      const { doc, nom } = await fabriquerPdf(FEUILLES[local.feuille], jourDe(local.jour))
      telecharger(doc.output('blob'), nom)
      annoncer('Le PDF est dans vos téléchargements.')
    } catch (erreur) { console.error('PDF non fabriqué', erreur); annoncer('Le PDF n’a pas pu sortir. Réessayez.') }
  },
  partager: () => partagerPdf(FEUILLES[local.feuille], jourDe(local.jour)),

  'qui-ecrit'(d) {
    if (etat.qui === d.id) return
    etat.qui = d.id
    for (const p of etat.personnes.filter((x) => x.role === 'vendeur')) p.droits = d.id === 'vendeurs' ? [...new Set(['bon', ...p.droits])] : p.droits.filter((x) => x !== 'bon')
    noter('gens', d.id === 'vendeurs' ? 'A décidé : chaque vendeur écrit ses bons' : 'A décidé : la secrétaire écrit tous les bons')
    sauver()
    afficher()
  },
  regler(d) {
    const p = personne(d.id)
    local.regle = p.id
    ouvrir(esc(p.nom), `<label class="champ"><span>Son rôle</span><select id="role">${Object.entries(ROLES).filter(([id]) => id !== 'patron').map(([id, r]) => `<option value="${id}" ${p.role === id ? 'selected' : ''}>${r.nom}</option>`).join('')}</select></label>
      <div><p class="etiquette">Ce que ${esc(p.nom)} peut faire</p><ul class="droits">${DROITS.map(([id, nom, dit]) => `<li><label><span><b>${nom}</b><small>${dit}</small></span><input type="checkbox" class="droit" data-droit="${id}" ${p.droits.includes(id) ? 'checked' : ''}></label></li>`).join('')}</ul></div>
      <button class="b large ${p.actif ? 'rouge' : ''}" data-a="bloquer">${p.actif ? 'Bloquer son compte' : 'Ouvrir son compte'}</button><button class="b or large" data-a="regler-fini">C’est bon</button>`)
  },
  bloquer() { const p = personne(local.regle); p.actif = !p.actif; noter('cadenas', `${p.actif ? 'A ouvert' : 'A bloqué'} le compte de ${p.nom}`); sauver(); $('#feuille').close(); afficher(); annoncer(`Le compte de ${p.nom} est ${p.actif ? 'ouvert' : 'bloqué'}.`) },
  'regler-fini'() { noter('gens', `A changé ce que ${personne(local.regle).nom} peut faire`); sauver(); $('#feuille').close(); afficher() },
  ajouter: () => ouvrir('Ajouter quelqu’un', `<label class="champ"><span>Son nom</span><input id="nouveau-nom" autocomplete="off" autocapitalize="words" maxlength="30"></label><p class="alerte" id="nouveau-erreur" hidden>Écrivez son nom.</p><label class="champ"><span>Son rôle</span><select id="nouveau-role">${Object.entries(ROLES).filter(([id]) => id !== 'patron').map(([id, r]) => `<option value="${id}" ${id === 'vendeur' ? 'selected' : ''}>${r.nom}</option>`).join('')}</select></label><button class="b or large" data-a="ajouter-ok">Créer son compte</button>`),
  'ajouter-ok'() {
    const nom = $('#nouveau-nom').value.trim()
    $('#nouveau-erreur').hidden = nom !== ''
    if (!nom) return
    const role = $('#nouveau-role').value
    const droits = ROLES[role].droits.filter((d) => !(d === 'bon' && role === 'vendeur' && etat.qui === 'secretaire'))
    etat.personnes.push({ id: `p${Date.now()}`, nom, role, droits, actif: role !== 'gardien' })
    noter('gens', `A créé le compte de ${nom}, ${ROLES[role].nom.toLowerCase()}`)
    sauver()
    $('#feuille').close()
    afficher()
  },
})
document.addEventListener('input', (e) => {
  const c = e.target
  if (c.id === 'chercher-produit') { const mot = sansAccent(c.value.trim()); $$('.choisir li').forEach((l) => { l.hidden = !l.dataset.nom.includes(mot) }) }
  else if (c.id === 'recherche') { local.texte = c.value.trim(); dessinerListe() }
  else if (c.classList.contains('client')) local.bon.client = c.value
  else if (c.matches('.gros-montant, #plafond')) {
    const n = c.value.replace(/\D/g, '')
    c.value = n ? nombre(Number(n)) : ''
    if ($('#montant-erreur')) $('#montant-erreur').hidden = true
    if (c.id === 'plafond') { etat.plafond = Number(n) || 0; sauver() }
  }
})
document.addEventListener('change', (e) => {
  const c = e.target
  if (c.classList.contains('donne')) $('#tout-donne').disabled = $$('.donne').some((x) => !x.checked)
  else if (c.classList.contains('droit')) { const p = personne(local.regle); p.droits = c.checked ? [...p.droits, c.dataset.droit] : p.droits.filter((d) => d !== c.dataset.droit); sauver() }
  else if (c.id === 'role') { const p = personne(local.regle); p.role = c.value; p.droits = ROLES[c.value].droits.filter((d) => !(d === 'bon' && c.value === 'vendeur' && etat.qui === 'secretaire')); p.actif = c.value !== 'gardien'; sauver(); GESTES.regler({ id: p.id }) }
  else if (c.id === 'qui') { local.qui = c.value; afficher() }
  else if (c.id === 'plafond') afficher()
})
addEventListener('hashchange', () => { if ($('#feuille').open) $('#feuille').close(); local.texte = ''; local.rayon = null; afficher(true) })
addEventListener('storage', (e) => { if (e.key === 'demo-demandes-v3' && moi() && peut('encaisser')) { const n = recevoirDemandes(); if (n) { afficher(); annoncer(`${pluriel(n, 'liste reçue', 'listes reçues')} du site.`) } } })
if (moi() && peut('encaisser')) recevoirDemandes()
afficher()
