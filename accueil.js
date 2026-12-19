// La première page : on écrit le nom de la boutique, et tout se met à son nom.
import { $, $$, esc, nomDeFichier, telecharger } from './commun/outils.js'
import { REGLAGES } from './commun/reglages.js'
import { RAYONS } from './commun/catalogue.js'
import { COULEURS, GESTES, LOGOS, aCompleter, annoncer, boutique as b, enseigne, fermer, garderBoutique, habiller, icone, lienCarte, lienVers, lierPonctuation, logo, logoEnImage, nomAffiche, nomsDesLieux, ouvrir, photo, rayonsOuverts, whatsapp } from './commun/identite.js'
import { toutEffacer } from './commun/memoire.js'

const presser = (geste, id) => $$(`[data-a="${geste}"]`).forEach((x) => x.setAttribute('aria-pressed', x.dataset.id === id))
const champ = (b, i, cle, nom, exemple, plus = '') => `<label class="champ"><span>${nom}</span><input data-lieu="${i}" data-cle="${cle}" autocomplete="off" maxlength="80" placeholder="${exemple}" value="${esc(aCompleter(b[cle]) ? '' : b[cle])}" ${plus}></label>`
const carteLieu = (l, i) => `<div class="lieu">${champ(l, i, 'nom', b.lieux.length > 1 ? `Boutique ${i + 1}` : 'Quartier et ville', 'Ex. : Kandi')}${champ(l, i, 'adresse', 'Adresse ou repère', 'Ex. : en face du marché')}${champ(l, i, 'heures', 'Heures d’ouverture', 'Ex. : lundi à samedi, 8 h à 19 h')}${champ(l, i, 'tel', 'Numéro WhatsApp', '01 …', 'type="tel"')}${champ(l, i, 'carte', 'Ce que Google Maps cherche', 'Ex. : 11.13, 2.94')}<a class="lien" id="carte-${i}" href="${lienCarte(l)}" target="_blank" rel="noopener">Vérifier sur Google Maps</a></div>`
const dessinerLieux = () => { $('#lieux').innerHTML = b.lieux.map(carteLieu).join('') }

$('#vue').innerHTML = `<div class="tout"><div>
  <h1><label for="nom">Comment s’appelle votre quincaillerie ?</label></h1>
  <input class="nom-geant" id="nom" maxlength="60" autocomplete="off" autocapitalize="words" placeholder="Écrivez le nom ici" value="${esc(b.nom)}">
  <div id="enseigne"></div>
  <section class="bloc"><h2>Votre logo</h2><div class="logos" id="logos"></div>
    <div class="couleurs" role="group" aria-label="Couleur">${COULEURS.map(([nom, fond], i) => `<button data-a="couleur" data-id="${i}" style="--c:${fond}" aria-label="${nom}" aria-pressed="${b.couleur === i}"></button>`).join('')}</div></section>
  <section class="bloc"><h2>Où vous trouver</h2>
    <div class="rang" role="group" aria-label="Combien de boutiques"><button class="b" data-a="combien-de-lieux" data-id="1" aria-pressed="${b.lieux.length === 1}">Une boutique</button><button class="b" data-a="combien-de-lieux" data-id="2" aria-pressed="${b.lieux.length > 1}">Deux boutiques</button></div>
    <div class="lieux" id="lieux"></div>
    <div class="champ bloc"><span id="livre">Vous livrez ?</span><div class="rang" role="group" aria-labelledby="livre"><button class="b" data-a="livre" data-id="1" aria-pressed="${b.livre}">Oui</button><button class="b" data-a="livre" data-id="" aria-pressed="${!b.livre}">Non</button></div></div></section>
  </div><div>
  <section class="bloc portes">
    <a class="porte basse" href="presentation/"><b>La présentation ${icone('fleche')}</b><span>Ce que ça change pour votre boutique, en 9 pages</span></a>
    <a class="porte" href="site/">${photo('fond')}<b>Votre site ${icone('fleche')}</b><span>Ce que voient vos clients</span></a>
    <a class="porte" href="logiciel/">${photo('metre')}<b>Votre logiciel ${icone('fleche')}</b><span>Ce que vous et votre équipe utilisez</span></a></section>
  <section class="bloc"><h2>Que vendez-vous ?</h2><p class="doux">Touchez un rayon pour l’enlever.</p><div class="vend">${RAYONS.map((r) => `<button data-a="eteindre" data-id="${r.id}" aria-pressed="${!b.eteints.includes(r.id)}">${photo(r.photo)}<span>${r.nom}</span></button>`).join('')}</div></section>
  <section class="bloc rang"><button class="b" data-a="logo-image">Télécharger le logo</button><button class="b" data-a="envoyer">Envoyer cette démo</button></section>
  <p class="doux petit bloc">Exemple : les personnes, les ventes et les prix sont inventés. Rien ne part d’ici, tout reste dans ce téléphone.</p>
  <button class="lien" data-a="effacer">Tout remettre à zéro</button></div></div>`

function dessiner() {
  habiller()
  document.title = nomAffiche()
  $('#enseigne').innerHTML = enseigne(nomsDesLieux())
  $('#logos').innerHTML = LOGOS.map((t, i) => `<button data-a="logo" data-id="${i}" aria-pressed="${b.logo === i}">${logo(i)}<span>${t}</span></button>`).join('')
}
Object.assign(GESTES, {
  logo(d) { b.logo = Number(d.id); garderBoutique(); dessiner(); $(`#logos [data-id="${d.id}"]`).focus() },
  couleur(d) { b.couleur = Number(d.id); garderBoutique(); presser('couleur', d.id); dessiner() },
  livre(d) { b.livre = d.id === '1'; garderBoutique(); presser('livre', d.id) },
  'combien-de-lieux'(d) {
    const seconde = REGLAGES.boutiques[1]
    b.lieux = d.id === '1' ? b.lieux.slice(0, 1) : [b.lieux[0], b.lieux[1] ?? { ...seconde }]
    garderBoutique(); presser('combien-de-lieux', d.id); dessinerLieux(); dessiner()
  },
  eteindre(d, bouton) {
    const ouvert = !b.eteints.includes(d.id)
    if (ouvert && rayonsOuverts().length === 1) return annoncer('Gardez au moins un rayon.')
    b.eteints = ouvert ? [...b.eteints, d.id] : b.eteints.filter((id) => id !== d.id)
    bouton.setAttribute('aria-pressed', !ouvert)
    garderBoutique()
  },
  async 'logo-image'() {
    try {
      const toile = await logoEnImage(true)
      toile.toBlob((f) => telecharger(f, `logo-${nomDeFichier(nomAffiche())}.png`), 'image/png')
      annoncer('Logo enregistré dans vos téléchargements.')
    } catch (erreur) {
      console.error('logo non enregistré', erreur)
      annoncer('Le logo n’a pas pu être enregistré. Faites une capture d’écran.')
    }
  },
  envoyer: () => whatsapp(`${nomAffiche()}, voici votre exemple.\n\nVotre site : ${lienVers('site/')}\n\nVotre logiciel : ${lienVers('logiciel/')}`),
  effacer: () => ouvrir('Tout remettre à zéro ?', '<p>Le nom, le logo et tous les essais du logiciel s’effacent dans ce téléphone.</p><div class="rang"><button class="b" data-a="fermer">Non</button><button class="b rouge" data-a="effacer-oui">Oui, effacer</button></div>'),
  async 'effacer-oui'() {
    Object.keys(localStorage).filter((cle) => cle.startsWith('demo-')).forEach((cle) => localStorage.removeItem(cle))
    fermer()
    // un autre onglet ouvert sur le logiciel retient la base : on le dit au lieu d'attendre sans fin
    const fini = await Promise.race([toutEffacer().then(() => true, () => false), new Promise((z) => setTimeout(() => z(false), 4000))])
    if (fini) location.reload()
    else ouvrir('Pas encore effacé', '<p>Le logiciel est ouvert dans un autre onglet. Fermez-le, puis recommencez.</p><button class="b or large" data-a="fermer">C’est bon</button>')
  },
})
document.addEventListener('input', (e) => {
  const { lieu, cle } = e.target.dataset
  if (e.target.id === 'nom') b.nom = e.target.value
  else if (cle) {
    const l = b.lieux[Number(lieu)]
    const modele = REGLAGES.boutiques[Number(lieu)]
    const automatique = l.carte === modele.carte || l.carte === [l.adresse, l.nom, 'Bénin'].filter((x) => x && !aCompleter(x)).join(', ')
    l[cle] = e.target.value.trim() || (cle === 'tel' ? '' : modele[cle])
    if (cle !== 'carte' && automatique && (cle === 'nom' || cle === 'adresse')) {
      l.carte = [l.adresse, l.nom, 'Bénin'].filter((x) => x && !aCompleter(x)).join(', ')
      $(`[data-lieu="${lieu}"][data-cle="carte"]`).value = l.carte
    }
    $(`#carte-${lieu}`).href = lienCarte(l)
  } else return
  garderBoutique()
  dessiner()
})
dessinerLieux()
dessiner()
lierPonctuation($('#vue'))
