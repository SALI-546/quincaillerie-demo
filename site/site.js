// Le site : ce que voient les clients. Ils cherchent, calculent, font leur liste, et la boutique répond sur WhatsApp.
import { $, argent, dateLongue, ecrireNombre, esc, garder, lireGarde, lireQuantite, majuscule, pluriel } from '../commun/outils.js'
import { REGLAGES } from '../commun/reglages.js'
import { GESTES, aCompleter, annoncer, boutique, enseigne, fermer, habiller, icone, lienCarte, lieuDe, lier, lierPonctuation, logo, nomAffiche, nomsDesLieux, numero, ouvrir, photo, rayonsOuverts, whatsapp } from '../commun/identite.js'
import { articleDe, articlesVendus, chercher, combienDeTailles, combienEnClair, construireProduits, enVente, leLa, motDemande, nomLigne, prixDe, produitDe, unitesDe, venduPar } from '../commun/produits.js'
import { choisir, prixEnClair, totalLigne } from '../commun/choisir.js'
import { CALCULS, calculsOuverts, enPaquets } from '../commun/calculs.js'
import { lireListe, reunir } from '../commun/liste.js'
import { lireReglagesDuSite, serveur, unique } from '../commun/memoire.js'

const CLES = { liste: 'demo-liste-v6', devis: 'demo-devis-v6', moi: 'demo-client-v6', attente: 'demo-attente-v6', lieu: 'demo-lieu-v6', ecrite: 'demo-ecrite-v6', autres: 'demo-autres-v6' }
const PAR_PAGE = 24
const filtre = { rayon: null, texte: '', combien: PAR_PAGE }
const deux = boutique.lieux.length > 1
let liste = []
const reglages = { avant: [], prixSurLeSite: REGLAGES.prixSurLeSite, exemples: true }
const calculs = {}

const lieuChoisi = () => (deux ? lieuDe(lireGarde(CLES.lieu, null)) : boutique.lieux[0])
const ouverts = () => enVente(boutique.eteints)
const prixVisible = (a, u = 0) => reglages.prixSurLeSite && !a.exemple && prixDe(a, u) !== null
const phrasePrix = (p) => { const avec = articlesVendus(p).filter((a) => prixVisible(a)); if (!avec.length) return 'Prix sur WhatsApp'; const min = Math.min(...avec.map((a) => a.detail)); return `${avec.length > 1 ? 'À partir de ' : ''}${argent(min)} ${leLa(unitesDe(avec[0])[0])}` }
// en démonstration, le total se voit avec des prix inventés, et le site le dit
const prixDExemple = (a, u) => reglages.exemples && REGLAGES.totalExemple && a.exemple && prixDe(a, u) !== null
const montantDe = (l) => { const a = articleDe(l.a); return prixVisible(a, l.u) || prixDExemple(a, l.u) ? totalLigne(a, l.u, l.q) : null }
function blocTotal(lignes) {
  const montants = lignes.map(montantDe)
  const sans = montants.filter((m) => m === null).length
  if (sans === lignes.length) return '<p class="doux">La boutique vous envoie le montant sur WhatsApp.</p>'
  const exemple = lignes.some((l) => !prixVisible(articleDe(l.a), l.u) && prixDExemple(articleDe(l.a), l.u))
  return `<div class="a-payer"><p class="somme-bon grande"><span>${exemple ? 'Total d’exemple' : 'Total à payer'}</span><b class="chiffre">${argent(montants.reduce((s, m) => s + (m ?? 0), 0))}</b></p>${sans ? `<p class="petit">Sans ${pluriel(sans, 'produit', 'produits')} : la boutique vous dit le prix.</p>` : ''}${exemple ? '<p class="petit">Prix inventés, pour montrer. La boutique envoie les vrais prix.</p>' : ''}</div>`
}
const garderListe = () => { garder(CLES.liste, liste); dessinerCadre() }
const bouton = (geste, texte, classe = '', data = '') => `<button class="b ${classe}" data-a="${geste}" ${data}>${texte}</button>`

/* ---------- le cadre : enseigne, boutique choisie, onglets ---------- */
const ONGLETS = [['accueil', 'Accueil', 'maison'], ['produits', 'Produits', 'loupe'], ['calculer', 'Devis', 'calcul'], ['liste', 'Ma liste', 'panier'], ['boutiques', 'Boutiques', 'lieu']]
function dessinerCadre() {
  const { ecran } = route()
  const ici = lieuChoisi()
  const lien = ([id, nom, ic]) => `<a href="#${id}" ${id === ecran || (ecran === 'devis' && id === 'liste') ? 'aria-current="page"' : ''}>${icone(ic)}<span>${id === 'boutiques' && !deux ? 'La boutique' : nom}</span>${id === 'liste' && liste.length ? `<i class="chiffre">${liste.length}</i>` : ''}</a>`
  $('#haut').innerHTML = `<div class="large-page"><a class="maison" href="#accueil">${logo()}<b>${esc(lier(nomAffiche()))}</b></a>
    <nav aria-label="Principal">${ONGLETS.slice(1).map(lien).join('')}</nav>
    ${deux ? `<button class="ma-boutique" data-a="choisir-boutique">${icone('lieu')}<span><small>${ici ? 'Votre boutique' : 'Quelle boutique ?'}</small><b>${ici ? esc(ici.nom) : 'Choisir'}</b></span></button>` : ''}</div>`
  $('#onglets').innerHTML = ONGLETS.map(lien).join('')
}

/* ---------- morceaux ---------- */
const barreRecherche = () => `<form class="recherche" id="chercher" role="search">${icone('loupe')}<label class="cache" for="recherche">Chercher un produit</label><input id="recherche" type="search" autocomplete="off" enterkeyhint="search" placeholder="Fer de 10, tôle 3 m, pointe…" value="${esc(filtre.texte)}"></form>`
const boutonsRayons = () => `<div class="rayons">${rayonsOuverts().map((r) => `<button data-a="rayon" data-id="${r.id}">${photo(r.photo)}<span>${r.nom}</span></button>`).join('')}</div>`
const carteProduit = ({ p, choisies }) => {
  const dedans = liste.some((l) => articleDe(l.a).p === p)
  const tailles = articlesVendus(p).length
  return `<article class="produit"><button data-a="voir" data-id="${p.id}" data-v="${esc(choisies.join('|'))}">${photo(p.photo)}<span class="dit"><b>${p.nom}${choisies.length ? `, ${choisies.join(', ')}` : ''}</b><small>${tailles > 1 && !choisies.length ? combienDeTailles(p) : `Vendu ${venduPar(p)}`}</small><small class="prix">${phrasePrix(p)}</small></span><span class="faux-bouton ${dedans ? 'dans-liste' : ''}">${dedans ? `${icone('coche')}Dans ma liste` : 'Choisir'}</span></button></article>`
}
const blocCalculs = (titre) => { const l = calculsOuverts(boutique.eteints); return l.length ? `<section class="bloc"><h2>${titre}</h2><p class="doux">Choisissez un travail et donnez les mesures. Faites-en plusieurs : tout va dans la même liste.</p><div class="calculs clairs">${l.map(([id, c]) => `<a href="#calculer/${id}">${icone(c.icone)}<b>${c.nom}</b><span>${c.dit}</span></a>`).join('')}</div></section>` : '' }
const tuile = (attributs, ic, nom, dit, balise = 'a') => `<${balise} ${attributs}>${icone(ic)}<b>${nom}</b><span>${dit}</span></${balise}>`
const blocChantier = () => `<section class="bloc"><h2>Un devis pour votre chantier</h2><div class="calculs">${tuile('href="#calculer/liste"', 'page', 'J’ai déjà la liste', 'Du carreleur, du plombier, du ferrailleur…')}${tuile('href="#calculer"', 'calcul', 'Je n’ai pas de liste', 'Je donne les mesures, le site compte')}${tuile('data-a="plan"', 'maison', 'J’ai un plan', 'Je l’envoie en photo sur WhatsApp', 'button')}</div></section>`
const aSavoir = (texte) => (aCompleter(texte) ? `<em class="a-completer">${esc(texte)}</em>` : esc(texte))
function carteBoutique(b) {
  const choisie = lieuChoisi()?.id === b.id
  return `<article class="boutique ${choisie && deux ? 'choisie' : ''}"><h3>${esc(b.nom)}</h3><ul><li>${icone('lieu')}<span>${aSavoir(b.adresse)}</span></li><li>${icone('horloge')}<span>${aSavoir(b.heures)}</span></li><li>${icone('telephone')}<span>${b.tel ? esc(b.tel) : aSavoir('Numéro à compléter')}</span></li></ul>
    <div class="rang">${b.tel ? `<a class="b" href="tel:+${numero(b.tel)}">${icone('telephone')}Appeler</a>` : ''}${bouton('ecrire', 'WhatsApp', 'or', `data-id="${b.id}"`)}</div><a class="b large" href="${lienCarte(b)}" target="_blank" rel="noopener">${icone('lieu')}Voir sur Google Maps</a>
    ${deux ? (choisie ? `<p class="bien">${icone('coche')}C’est votre boutique</p>` : bouton('prendre-boutique', 'Choisir cette boutique', 'large', `data-id="${b.id}"`)) : ''}</article>`
}

// les mots du comptoir, sur une seule ligne chacun
const EXEMPLE_DE_LISTE = ['20 fer de 10', '30 m² carreaux 60x60', '8 sacs colle carrelage', 'tuyau 100 : 6', '2 lavabos', '2 WC']
/* ---------- les écrans ---------- */
const ECRANS = {
  accueil() {
    const avant = reglages.avant.map(produitDe).filter((p) => p?.vendu && ouverts().includes(p))
    return `<section class="entree">${photo('fond').replace('loading="lazy"', 'fetchpriority="high"').replace('width="240" height="240"', '')}<div class="large-page"><div>${enseigne(nomsDesLieux())}</div><div><h1>Que cherchez-vous ?</h1>${barreRecherche()}<div id="trouves" class="trouves"></div>
        <p class="promesse">Faites votre liste. Nous répondons avec le montant à payer sur WhatsApp.</p></div></div></section>
      <div class="large-page">${blocChantier()}
      <section class="bloc"><h2>Nos rayons</h2>${boutonsRayons()}</section>
      ${avant.length ? `<section class="bloc"><h2>Les plus demandés</h2><div class="produits">${avant.map((p) => carteProduit({ p, choisies: [] })).join('')}</div></section>` : `<section class="bloc a-choisir"><h2>Les plus demandés</h2><p>Cette place est vide. Le patron y mettra ses produits, dans le logiciel : « Réglages », puis « Choisir les plus demandés ».</p></section>`}
      <section class="bloc"><h2>Comment commander</h2><ol class="etapes"><li><h3>Faites votre liste</h3><p>Au mètre, au kilo, à la barre ou au carton.</p></li><li><h3>Envoyez-la sur WhatsApp</h3><p>Nous répondons avec le prix et ce qui est là.</p></li><li><h3>${boutique.livre ? 'Recevez ou passez prendre' : 'Passez prendre'}</h3><p>${boutique.livre ? 'Livré sur votre chantier, ou prêt à la boutique.' : 'Votre commande est prête quand vous arrivez.'}</p></li></ol></section>
      <section class="bloc"><h2>${deux ? 'Nos deux boutiques' : 'Nous trouver'}</h2><div class="boutiques">${boutique.lieux.map(carteBoutique).join('')}</div></section></div>`
  },

  produits() {
    const puce = (id, nom) => `<button class="puce" data-a="rayon" data-id="${id}" aria-pressed="${(filtre.rayon ?? '') === id}">${nom}</button>`
    return `<div class="large-page page"><h1>Nos produits</h1>${barreRecherche()}<div class="puces" role="group" aria-label="Rayons">${puce('', 'Tout')}${rayonsOuverts().map((r) => puce(r.id, r.nom)).join('')}</div><div id="resultats"></div></div>`
  },

  calculer(id) {
    if (id === 'liste') {
      return `<div class="large-page page calcul"><a class="lien" href="#calculer">${icone('retour')}Les devis</a><h1>J’ai déjà la liste</h1><div class="deux-colonnes"><div><label class="etiquette" for="liste-ecrite">Écrivez ce qu’il faut, un produit par ligne</label><textarea id="liste-ecrite" class="saisie" rows="5" autocomplete="off" spellcheck="false" placeholder="${EXEMPLE_DE_LISTE.join('&#10;')}">${esc(lireGarde(CLES.ecrite, ''))}</textarea>
        <p class="doux petit">Vous pouvez aussi parler : touchez le micro de votre clavier.</p>${bouton('liste-exemple', 'Voir un exemple', 'large')}</div><section class="resultat" id="resultat" aria-live="polite"></section></div></div>`
    }
    const c = CALCULS[id]
    if (!c || !calculsOuverts(boutique.eteints).some(([x]) => x === id)) return `<div class="large-page page"><h1>Un devis pour votre chantier</h1><p class="doux">Pour toute une maison ou pour un seul travail. La boutique vous répond avec le montant à payer.</p><div class="calculs">${tuile('href="#calculer/liste"', 'page', 'J’ai déjà la liste', 'Du carreleur, du plombier, du ferrailleur…')}${tuile('data-a="plan"', 'maison', 'J’ai un plan', 'Je l’envoie en photo sur WhatsApp', 'button')}</div>${blocCalculs('Je n’ai pas de liste')}</div>`
    calculs[id] ??= Object.fromEntries(c.champs().map((x) => [x.cle, x.defaut]))
    const v = calculs[id]
    return `<div class="large-page page calcul"><a class="lien" href="#calculer">${icone('retour')}Les devis</a><h1>${c.nom}</h1><div class="deux-colonnes"><form id="calcul" data-id="${id}">${c.champs().map((x) => x.choix
      ? `<fieldset><legend class="etiquette">${x.nom}</legend><div class="tailles">${x.choix.map(([val, nom]) => `<button type="button" data-a="choix-calcul" data-cle="${x.cle}" data-v="${val}" aria-pressed="${String(v[x.cle]) === String(val)}">${nom}</button>`).join('')}</div></fieldset>`
      : `<div><label class="etiquette" for="c-${x.cle}">${x.nom}</label><div class="combien mesure"><button type="button" data-a="pas-calcul" data-cle="${x.cle}" data-n="-1" aria-label="Moins">${icone('moins')}</button><span><input id="c-${x.cle}" data-cle="${x.cle}" inputmode="decimal" autocomplete="off" value="${ecrireNombre(v[x.cle])}"><small>${x.unite}</small></span><button type="button" data-a="pas-calcul" data-cle="${x.cle}" data-n="1" aria-label="Plus">${icone('plus')}</button></div></div>`).join('')}</form>
      <section class="resultat" id="resultat" aria-live="polite"></section></div></div>`
  },

  liste() {
    const moi = lireGarde(CLES.moi, { nom: '', tel: '', ou: '' })
    const ici = lieuChoisi()
    const total = liste.map(montantDe)
    const autres = lireGarde(CLES.autres, [])
    const anciens = lireGarde(CLES.devis, []).length
    return `<div class="large-page page"><h1>Ma liste</h1>${liste.length || autres.length ? `<div class="deux-colonnes"><div><ul class="lignes">${liste.map((l, i) => `<li>${photo(articleDe(l.a).p.photo)}<span><b>${esc(nomLigne(l))}</b><small>${combienEnClair(l)}${total[i] === null ? '' : `, ${argent(total[i])}`}</small><button class="lien" data-a="changer" data-id="${i}">Changer</button></span><button class="oter" data-a="oter" data-id="${i}" aria-label="Enlever ${esc(nomLigne(l))}">${icone('corbeille')}</button></li>`).join('')}</ul>
      ${autres.length ? `<div class="autres"><p class="etiquette">À demander aussi</p><ul class="simple">${autres.map((x, i) => `<li><span>${esc(x)}</span><button class="oter" data-a="oter-autre" data-id="${i}" aria-label="Enlever ${esc(x)}">${icone('corbeille')}</button></li>`).join('')}</ul></div>` : ''}${liste.length ? blocTotal(liste) : ''}<div class="rang"><a class="b" href="#produits">${icone('plus')}Ajouter un produit</a><a class="b" href="#calculer">${icone('calcul')}Un autre travail</a></div></div>
      <form id="demande" class="demande" novalidate><h2>Demander le devis</h2>
        ${deux ? `<div><p class="etiquette" id="pour-qui">À quelle boutique ?</p><div class="choix" role="group" aria-labelledby="pour-qui">${boutique.lieux.map((b) => `<button type="button" data-a="prendre-boutique" data-id="${b.id}" aria-pressed="${ici?.id === b.id}"><b>${esc(b.nom)}</b></button>`).join('')}</div></div>` : ''}
        <label class="champ"><span>Votre nom</span><input id="client" autocomplete="name" maxlength="40" value="${esc(moi.nom)}"></label>
        <label class="champ"><span>Votre numéro (pour vous retrouver)</span><input id="tel" type="tel" autocomplete="tel" maxlength="20" placeholder="01 …" value="${esc(moi.tel)}"></label>
        <label class="champ"><span>Pour quel chantier ? Laissez vide si vous voulez</span><input id="chantier" autocomplete="off" maxlength="60" placeholder="Maison de mon client, école…" value="${esc(moi.chantier ?? '')}"></label>
        ${boutique.livre ? `<label class="champ"><span>Où livrer ? Laissez vide si vous passez</span><input id="ou" autocomplete="off" maxlength="60" placeholder="Quartier, repère" value="${esc(moi.ou)}"></label>` : ''}
        <label class="coche"><input type="checkbox" id="plan"><span>J’ai un plan : je l’envoie en photo sur WhatsApp</span></label>
        <p class="alerte" id="demande-erreur" hidden></p><button class="b or large" type="submit">Demander le devis sur WhatsApp</button></form></div>` : `<div class="vide"><p>Votre liste est vide.</p><a class="b or" href="#produits">Chercher un produit</a><a class="b" href="#calculer">Faire un devis</a></div>`}
      ${anciens ? `<a class="b large devis-lien" href="#devis">${icone('bon')}Mes devis (${anciens})</a>` : ''}</div>`
  },

  devis() {
    const devis = lireGarde(CLES.devis, [])
    return `<div class="large-page page"><a class="lien" href="#liste">${icone('retour')}Ma liste</a><h1>Mes devis</h1><p class="doux">Les listes envoyées avec ce téléphone. Vous pouvez redemander la même chose.</p>
      <div class="boutiques">${devis.map((d, i) => `<article class="boutique"><h3>${majuscule(dateLongue(d.t))}</h3><p class="doux">${d.chantier ? `${esc(d.chantier)}, ` : ''}${d.n}${lieuDe(d.boutique) ? `, ${esc(lieuDe(d.boutique).nom)}` : ''}</p><ul class="simple">${d.lignes.filter((l) => articleDe(l.a)).map((l) => `<li><b>${esc(nomLigne(l))}</b> : ${combienEnClair(l)}</li>`).join('')}${(d.autres ?? []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${bouton('meme-chose', 'Demander la même chose', 'or large', `data-id="${i}"`)}</article>`).join('') || '<div class="vide"><p>Vous n’avez encore rien envoyé.</p></div>'}</div></div>`
  },

  boutiques: () => `<div class="large-page page"><h1>${deux ? 'Nos deux boutiques' : 'Nous trouver'}</h1><div class="boutiques">${boutique.lieux.map(carteBoutique).join('')}</div></div>`,
}
function route() { const [ecran, suite] = (location.hash.slice(1) || 'accueil').split('/'); return { ecran: ECRANS[ecran] ? ecran : 'accueil', suite } }

/* ---------- chercher ---------- */
const MOTS_DU_CHANTIER = ['maison', 'villa', 'construire', 'construction', 'batir', 'chantier', 'devis', 'plan']
function reponseRecherche(combien) {
  const texte = filtre.texte
  const base = ouverts().filter((p) => !filtre.rayon || p.rayon === filtre.rayon)
  const nonVendu = texte && motDemande(texte, REGLAGES.nonVendu)
  const calcul = texte && calculsOuverts(boutique.eteints).findLast(([, c]) => motDemande(texte, c.mots))
  const chantier = texte && !calcul && motDemande(texte, MOTS_DU_CHANTIER)
  const trouves = nonVendu && !calcul ? [] : chercher(base, texte)
  const bandeaux = `${nonVendu ? `<p class="bandeau">Nous ne vendons pas de ${esc(REGLAGES.nonVendu.find((m) => motDemande(texte, [m])))}.</p>` : ''}${calcul ? `<a class="bandeau calcul-lien" href="#calculer/${calcul[0]}">${icone(calcul[1].icone)}<span><b>Devis : ${calcul[1].nom.toLowerCase()}</b>Donnez les mesures, le site compte</span>${icone('fleche')}</a>` : ''}${chantier ? `<a class="bandeau calcul-lien" href="#calculer">${icone('maison')}<span><b>Un devis pour votre chantier</b>Avec une liste, des mesures ou un plan</span>${icone('fleche')}</a>` : ''}`
  const produits = trouves.slice(0, combien)
  const rien = !trouves.length && !calcul && !chantier ? `<div class="vide">${nonVendu ? '' : `<p>Vous ne trouvez pas « ${esc(texte)} » ? Demandez-nous, nous l’avons peut-être au magasin.</p>`}${bouton('question', nonVendu ? 'Demander autre chose' : 'Demander sur WhatsApp', 'or')}</div>` : ''
  return { bandeaux, produits, rien, total: trouves.length }
}
function dessinerRecherche() {
  if ($('#resultats')) {
    const r = reponseRecherche(filtre.combien)
    $('#resultats').innerHTML = `${r.bandeaux}<p class="compte doux">${r.total ? pluriel(r.total, 'produit', 'produits') : ''}</p><div class="produits">${r.produits.map(carteProduit).join('')}</div>${r.rien}${r.total > r.produits.length ? bouton('plus', `Voir les ${r.total - r.produits.length} autres`, 'large') : ''}`
  }
  if ($('#trouves')) {
    const r = filtre.texte ? reponseRecherche(5) : null
    $('#trouves').innerHTML = r ? `${r.bandeaux}${r.produits.map(({ p, choisies }) => `<button data-a="voir" data-id="${p.id}" data-v="${esc(choisies.join('|'))}">${photo(p.photo)}<span><b>${p.nom}${choisies.length ? `, ${choisies.join(', ')}` : ''}</b><small>${phrasePrix(p)}</small></span>${icone('fleche')}</button>`).join('')}${r.rien}${r.total > 5 ? `<a class="b large" href="#produits">Voir les ${r.total} produits</a>` : ''}` : ''
  }
}

/* ---------- calculer ---------- */
// un rayon que la boutique a fermé ne se propose pas non plus dans un calcul
const resultatDe = (id) => CALCULS[id].calculer(calculs[id]).filter((l) => !boutique.eteints.includes(articleDe(l.a).p.rayon))
function dessinerCalcul() {
  const boite = $('#resultat')
  if (!boite) return
  const { suite: id } = route()
  if (id === 'liste') return dessinerLecture(boite)
  const c = CALCULS[id]
  const v = calculs[id]
  const faux = c.champs().find((x) => !x.choix && !((Number(v[x.cle]) > 0 || x.min === Number(v[x.cle])) && Number(v[x.cle]) <= 500))
  if (faux) { boite.innerHTML = `<p class="alerte">${faux.nom} : écrivez un nombre entre ${faux.min ?? 1} et 500.</p>`; return }
  const lignes = resultatDe(id)
  if (!lignes.length) { boite.innerHTML = '<p class="alerte">Écrivez au moins un nombre.</p>'; return }
  // une tôle plus longue évite parfois de mettre deux tôles l'une après l'autre
  const tailles = id === 'toit' ? ['2 m', '3 m', '3,6 m'].map((t) => ({ t, q: c.calculer({ ...v, taille: t })[0].q, m: Number(t.replace(',', '.').replace(' m', '')) })) : []
  const ici = tailles.find((x) => x.t === v.taille)
  const mieux = tailles.filter((x) => x.q * x.m < ici.q * ici.m * 0.95).sort((x, y) => x.q * x.m - y.q * y.m)[0]
  const enListe = (l) => { const a = articleDe(l.a); const u = enPaquets(l); return `<li>${photo(a.p.photo)}<span><b>${esc(nomLigne(l))}</b><small>${l.pourquoi}</small></span><b class="combien-calcul">${combienEnClair(l)}${u ? `<small>1 ${u.nom} = ${ecrireNombre(u.facteur)}</small>` : ''}</b></li>` }
  boite.innerHTML = `<h2>Il vous faut à peu près</h2><ul class="lignes">${lignes.map(enListe).join('')}</ul>
    ${blocTotal(lignes)}
    ${mieux ? `<p class="conseil">Avec des tôles de ${mieux.t}, il en faut ${mieux.q}. Vous perdez moins. <button class="lien" data-a="choix-calcul" data-cle="taille" data-v="${mieux.t}">Prendre ${mieux.t}</button></p>` : ''}
    <p class="attention">${icone('alerte')}<span><b>Ce n’est pas un chiffre exact.</b> Montrez-le à celui qui fait le travail avant d’acheter. ${c.oubli}</span></p>${bouton('calcul-liste', 'Mettre dans ma liste', 'or large')}`
}

// la liste écrite se lit pendant la frappe : chaque ligne dit ce qui a été compris
const lireEcrite = () => lireListe(lireGarde(CLES.ecrite, ''), ouverts())
function dessinerLecture(boite) {
  const lues = lireEcrite()
  if (!lues.length) { boite.innerHTML = '<h2>Ce que la boutique a compris</h2><p class="doux">Écrivez votre liste. Les produits et le total s’affichent ici.</p>'; return }
  const lignes = reunir(lues)
  const reconnu = (x) => `<li>${photo(articleDe(x.ligne.a).p.photo)}<span><b>${esc(nomLigne(x.ligne))}</b>${x.dit ? `<small class="manque">${esc(x.dit)}</small>` : ''}</span><b class="combien-calcul">${combienEnClair(x.ligne)}${montantDe(x.ligne) === null ? '' : `<small>${argent(montantDe(x.ligne))}</small>`}</b></li>`
  const inconnu = (x) => `<li class="inconnu">${icone('alerte')}<span><b>${esc(x.texte)}</b><small class="manque">${esc(x.dit)}${x.refuse ? '' : '. Nous le demandons à la boutique'}</small></span></li>`
  boite.innerHTML = `<h2>Ce que la boutique a compris</h2><ul class="lignes">${lues.map((x) => (x.ligne ? reconnu(x) : inconnu(x))).join('')}</ul>${lignes.length ? blocTotal(lignes) : ''}${lues.some((x) => !x.refuse) ? bouton('calcul-liste', 'Mettre dans ma liste', 'or large') : ''}<p class="doux petit">Ensuite, vous pouvez changer une taille ou un nombre avant d’envoyer.</p>`
}

/* ---------- gestes ---------- */
function ajouter(l) {
  const deja = liste.find((x) => x.a === l.a && x.u === l.u && (x.note ?? '') === (l.note ?? ''))
  if (deja) deja.q = l.q
  else liste.push(l)
}
// la même question pour chaque boutique : le client sait tout de suite où aller
const aLAvez = (p) => `<div class="avez-vous"><p class="etiquette">Est-ce que vous l’avez ?</p><div class="rang">${boutique.lieux.map((b) => bouton('avez-vous', deux ? esc(b.nom) : 'Demander sur WhatsApp', '', `data-id="${b.id}" data-p="${p.id}"`)).join('')}</div></div>`
function demanderBoutique(suite) {
  if (lieuChoisi()) return suite(lieuChoisi())
  GESTES['choisir-boutique']()
  apresChoix = suite
}
let apresChoix = null
function envoyerDemande() {
  const client = $('#client').value.trim()
  const tel = $('#tel').value.trim()
  const ou = $('#ou')?.value.trim() ?? ''
  const chantier = $('#chantier').value.trim()
  const plan = $('#plan').checked
  const autres = lireGarde(CLES.autres, [])
  const ici = lieuChoisi()
  const erreur = !ici ? 'Choisissez une boutique.' : !client ? 'Écrivez votre nom, pour que nous sachions qui demande.' : ''
  $('#demande-erreur').hidden = !erreur
  $('#demande-erreur').textContent = erreur
  if (erreur) return ici ? $('#client').focus() : null
  garder(CLES.moi, { nom: client, tel, ou, chantier })
  const n = `S-${unique().slice(0, 5).toUpperCase()}`
  const d = { n, boutique: ici.id, client, tel, ou, livraison: ou !== '', chantier, plan, autres, lignes: liste }
  garder(CLES.devis, [{ ...d, t: Date.now() }, ...lireGarde(CLES.devis, [])].slice(0, 20))
  // la même liste arrive dans le logiciel de la boutique, parmi les ventes à préparer
  garder(CLES.attente, [...lireGarde(CLES.attente, []), { id: `site-${unique()}`, type: 'demande', qui: 'site', t: Date.now(), d }])
  passerAttente()
  whatsapp(`Bonjour ${nomAffiche()}, ${ici.nom}.\nJe suis ${client}${tel ? ` (${tel})` : ''}. Je voudrais un devis${chantier ? ` pour : ${chantier}` : ''}.\n\n${[...liste.map((l) => `• ${nomLigne(l)} : ${combienEnClair(l)}`), ...autres.map((x) => `• ${x}`)].join('\n')}${ou ? `\n\nÀ livrer : ${ou}` : '\n\nJe passe prendre.'}${plan ? '\n\nJ’ai un plan, je l’envoie en photo ici.' : ''}\n\nMa demande : ${n}. Merci.`, ici.tel)
  liste = []
  garder(CLES.autres, [])
  garder(CLES.ecrite, '')
  garderListe()
  afficher(true)
  ouvrir('Votre message est prêt', `<p>WhatsApp s’ouvre avec votre liste déjà écrite. <b>Appuyez sur « envoyer » dans WhatsApp.</b>${plan ? ' Puis envoyez la photo du plan.' : ''} ${esc(ici.nom)} répond avec le montant à payer.</p><p class="doux petit">Exemple : sur ce site de démonstration, votre liste arrive aussi dans le logiciel, dans « Ventes ».</p><button class="b or large" data-a="fermer">C’est bon</button>`)
}
async function passerAttente() {
  const attente = lireGarde(CLES.attente, [])
  if (!attente.length) return
  try {
    const recues = new Set(await serveur.recevoir(attente))
    garder(CLES.attente, lireGarde(CLES.attente, []).filter((l) => !recues.has(l.id)))
  } catch (erreur) { console.warn('la liste partira au retour du réseau', erreur.message) }
}

Object.assign(GESTES, {
  rayon(d) { Object.assign(filtre, { rayon: d.id || null, texte: '', combien: PAR_PAGE }); if (location.hash === '#produits') afficher(); else location.hash = '#produits' },
  plus() { filtre.combien += 48; dessinerRecherche() },
  voir(d) {
    const p = produitDe(d.id)
    const deja = liste.find((l) => articleDe(l.a).p === p)
    choisir({
      p, valeurs: d.v ? d.v.split('|') : deja ? articleDe(deja.a).valeurs : [], u: deja?.u ?? 0, q: deja?.q ?? 1, note: deja?.note ?? '', bouton: deja ? 'Garder dans ma liste' : 'Ajouter à ma liste', plus: aLAvez(p),
      prix: (a, u, q) => `<p class="somme-bon"><span>Prix</span><b class="chiffre">${prixVisible(a, u) ? prixEnClair(a, u, q) : 'sur WhatsApp'}</b></p>`,
      geste(l) { ajouter(l); garderListe(); fermer(); dessinerRecherche(); annoncer(`${nomLigne(l)} : ${combienEnClair(l)} dans votre liste.`) },
    })
  },
  changer(d) {
    const i = Number(d.id)
    const l = liste[i]
    choisir({ p: articleDe(l.a).p, valeurs: articleDe(l.a).valeurs, u: l.u, q: l.q, note: l.note ?? '', bouton: 'C’est bon', prix: (a, u, q) => (prixVisible(a, u) ? `<p class="somme-bon"><span>Prix</span><b class="chiffre">${prixEnClair(a, u, q)}</b></p>` : ''), geste(neuve) { liste[i] = neuve; garderListe(); fermer(); afficher() } })
  },
  oter(d) { liste.splice(Number(d.id), 1); garderListe(); afficher() },
  'choisir-boutique': () => ouvrir('Quelle boutique ?', `<div class="choix">${boutique.lieux.map((b) => `<button data-a="prendre-boutique" data-id="${b.id}" aria-pressed="${lieuChoisi()?.id === b.id}"><b>${esc(b.nom)}</b>${esc(b.adresse)}</button>`).join('')}</div>`),
  'prendre-boutique'(d) {
    garder(CLES.lieu, d.id)
    const avecPlan = $('#plan')?.checked
    const saisie = ['client', 'tel', 'ou', 'chantier'].map((id) => [id, $(`#${id}`)?.value])
    fermer()
    afficher()
    for (const [id, v] of saisie) if ($(`#${id}`) && v) $(`#${id}`).value = v
    if ($('#plan') && avecPlan) $('#plan').checked = true
    const suite = apresChoix
    apresChoix = null
    if (suite) suite(lieuDe(d.id)); else annoncer(`Votre boutique : ${lieuDe(d.id).nom}.`)
  },
  ecrire(d) { const b = lieuDe(d.id); whatsapp(`Bonjour ${nomAffiche()}, ${b.nom}. `, b.tel) },
  'avez-vous'(d) { const b = lieuDe(d.id); const p = produitDe(d.p); const taille = $('#feuille .tailles [aria-pressed="true"]') ? [...document.querySelectorAll('#feuille .tailles [aria-pressed="true"]')].map((x) => x.dataset.v).join(', ') : $('#precision')?.value.trim(); whatsapp(`Bonjour ${nomAffiche()}, ${b.nom}. Est-ce que vous avez : ${p.nom}${taille ? `, ${taille}` : ''} ?`, b.tel) },
  question: () => demanderBoutique((b) => whatsapp(`Bonjour ${nomAffiche()}, ${b.nom}. Est-ce que vous avez : ${filtre.texte || '…'} ?`, b.tel)),
  plan: () => demanderBoutique((b) => whatsapp(`Bonjour ${nomAffiche()}, ${b.nom}. J’ai le plan d’un chantier, je vous l’envoie en photo ici. Vous pouvez me faire le devis de ce qu’il faut acheter chez vous ?`, b.tel)),
  'liste-exemple'() { garder(CLES.ecrite, EXEMPLE_DE_LISTE.join('\n')); $('#liste-ecrite').value = EXEMPLE_DE_LISTE.join('\n'); dessinerCalcul() },
  'oter-autre'(d) { garder(CLES.autres, lireGarde(CLES.autres, []).filter((_, i) => i !== Number(d.id))); afficher() },
  'choix-calcul'(d) {
    const v = calculs[route().suite]
    v[d.cle] = typeof v[d.cle] === 'number' ? Number(d.v) : d.v
    document.querySelectorAll(`#calcul [data-cle="${d.cle}"]`).forEach((x) => x.setAttribute('aria-pressed', String(v[d.cle]) === x.dataset.v))
    dessinerCalcul()
  },
  'pas-calcul'(d) { const { suite: id } = route(); const v = Math.max(CALCULS[id].champs().find((x) => x.cle === d.cle).min ?? 1, Math.round(((lireQuantite(calculs[id][d.cle]) ?? 0) + Number(d.n)) * 100) / 100); calculs[id][d.cle] = v; $(`#c-${d.cle}`).value = ecrireNombre(v); dessinerCalcul() },
  'calcul-liste'() {
    const { suite: id } = route()
    if (id === 'liste') { const lues = lireEcrite(); reunir(lues).forEach(ajouter); garder(CLES.autres, [...new Set([...lireGarde(CLES.autres, []), ...lues.filter((x) => !x.ligne && !x.refuse).map((x) => x.texte.slice(0, 80))])]) }
    else resultatDe(id).forEach(({ pourquoi, ...l }) => ajouter(l))
    garderListe(); location.hash = '#liste'; annoncer('C’est dans votre liste. Vous pouvez changer les nombres.')
  },
  'meme-chose'(d) { const devis = lireGarde(CLES.devis, [])[Number(d.id)]; liste = devis.lignes.filter((l) => articleDe(l.a)?.vendu && articleDe(l.a).p.vendu); garder(CLES.autres, devis.autres ?? []); garderListe(); location.hash = '#liste'; annoncer('La même liste est prête. Vérifiez puis envoyez.') },
})
document.addEventListener('input', (e) => {
  if (e.target.id === 'recherche') { Object.assign(filtre, { texte: e.target.value.trim(), combien: PAR_PAGE }); if (filtre.texte && filtre.rayon) { filtre.rayon = null; document.querySelectorAll('[data-a="rayon"].puce').forEach((x) => x.setAttribute('aria-pressed', x.dataset.id === '')) } dessinerRecherche() }
  else if (e.target.dataset.cle && $('#calcul')?.contains(e.target)) { const { suite: id } = route(); const champ = CALCULS[id].champs().find((x) => x.cle === e.target.dataset.cle); const n = lireQuantite(e.target.value) ?? 0; calculs[id][champ.cle] = champ.entier ? Math.round(n) : n; dessinerCalcul() }
  else if (e.target.id === 'liste-ecrite') { garder(CLES.ecrite, e.target.value); dessinerCalcul() }
  else if (e.target.id === 'client') $('#demande-erreur').hidden = true
})
document.addEventListener('submit', (e) => {
  e.preventDefault()
  if (e.target.id === 'chercher') { $('#recherche').blur(); if (route().ecran === 'accueil' && filtre.texte) location.hash = '#produits' }
  if (e.target.id === 'demande') envoyerDemande()
})

/* ---------- affichage ---------- */
function afficher(enHaut = false) {
  const { ecran, suite } = route()
  if (ecran === 'accueil') Object.assign(filtre, { rayon: null, texte: '', combien: PAR_PAGE })
  habiller()
  document.title = `${nomAffiche()}, ${nomsDesLieux()}`
  dessinerCadre()
  $('#vue').innerHTML = ECRANS[ecran](suite)
  dessinerRecherche()
  dessinerCalcul()
  lierPonctuation($('#vue'))
  if (enHaut) scrollTo({ top: 0, behavior: 'instant' })
}
$('#pied').innerHTML = `<p>Exemple de site. Les photos et les informations seront les vôtres.</p><p><a class="lien" href="../credits.html">Auteurs des photos</a></p>`
const relire = async () => {
  const lignes = await lireReglagesDuSite()
  construireProduits(lignes)
  for (const { d } of lignes.filter((l) => l.type === 'reglage')) if (d.cle in reglages) reglages[d.cle] = d.valeur
}
await relire()
liste = lireGarde(CLES.liste, []).filter((l) => articleDe(l.a)?.vendu && articleDe(l.a).p.vendu && ouverts().includes(articleDe(l.a).p))
afficher()
passerAttente()
addEventListener('online', passerAttente)
addEventListener('hashchange', () => { fermer(); afficher(true) })
