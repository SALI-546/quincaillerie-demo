'use strict'
// Le pitch : une question de la boutique par page, et la réponse montrée avec les vrais morceaux du logiciel.
const ruban = (q, avant = 0, bas = false) => `<span class="ruban ${bas ? 'bas' : ''}">${avant ? `<b style="--l:${avant}%"></b>` : ''}<i style="--l:${avant || q}%" data-vers="${q}"></i></span>`
const rond = (role, lettre) => `<span class="avatar role-${role}">${lettre}</span>`
const etape = (titre, nom, t) => `<li class="fait"><i>${icone('coche')}</i><b>${titre}</b><span>${nom}<br>${t}</span></li>`
const page = (question, probleme, solution, image, avec = 'Avec le logiciel') =>
  `<section><div><h2>${question}</h2><p class="probleme">${probleme}</p><div class="solution"><b>${avec}</b><p>${solution}</p></div></div><div class="image" aria-hidden="true">${image}</div></section>`

habiller()
document.title = `${nomAffiche()}, la présentation`
$('#vue').innerHTML = [
  `<section class="ouverture"><div class="enseigne">${logo(undefined, boutique.logo === 0)}<div><strong style="--t:${tailleNom(nomAffiche(), 2.75, 1.375)}">${esc(lier(nomAffiche()))}</strong><em>${esc(lieu())}</em></div></div><div><h1>Savoir ce qui sort, ce qui entre, et où est l’argent.</h1><p>Un site pour vos clients. Un logiciel pour vous et votre équipe.</p><p class="petit">Les noms et les montants qui suivent sont des exemples.</p></div></section>`,

  page('Quand il manque quelque chose, qui sait où ça s’est arrêté ?',
    'Un client passe par le vendeur, la caisse et le magasin. Avec quinze personnes, chacun dit : « ce n’est pas moi ».',
    'Chaque vente garde trois noms et trois heures. Personne ne peut les effacer.',
    `<article class="bon"><header><h3>Villa de M. Bani</h3><span class="doux petit">Bon 1050</span></header><ul class="marchandise"><li>${photo('peinture')}<span><b>Peinture</b><small>6 pots</small></span></li><li>${photo('pinceau')}<span><b>Pinceaux</b><small>4 pièces</small></span></li></ul><ol class="trajet">${etape('Écrit', 'Prisca', '10 h 12')}${etape('Payé', 'Clarisse', '10 h 17')}${etape('Donné', 'Yacoubou', '10 h 22')}</ol></article>`),

  page('Là, maintenant, combien d’argent <span class="uni">y a-t-il</span> dans la boutique ?',
    'On le sait le soir, en comptant. Et toute la journée, l’argent reste sur place.',
    'Vous voyez la caisse depuis votre téléphone. Il vous prévient quand il y en a trop. Et quand on dit « j’ai remis l’argent », c’est vous qui confirmez.',
    `<div class="trop">${icone('alerte')}<div><b>Il y a trop d’argent dans la boutique</b><p>321 500 F dans la caisse. Vous avez dit : pas plus de 300 000 F.</p></div></div><div class="confirmer">${rond('caisse', 'C')}<p><b>Clarisse dit avoir remis 60 000 F au patron</b></p><span class="b or">Oui, c’est reçu</span></div>`),

  page('Combien il en reste, sans aller au magasin ?',
    'Souvent on découvre que c’est fini quand le client est déjà devant nous. Il part acheter ailleurs.',
    'Dès qu’on donne la marchandise, le stock baisse tout seul. Vous touchez un produit et vous voyez qui l’a donné, et quand.',
    `<ul class="baisses">${[['cable', 'Câble 3 fils', '2 rouleaux', '9 rouleaux', 75, 92], ['tole', 'Tôle ondulée', '12 feuilles', '140 feuilles', 70, 78], ['fer', 'Fer à béton', '15 barres', '48 barres', 16, 26, true]].map(([id, nom, moins, reste, q, avant, bas]) => `<li><div class="ligne">${photo(id)}<span><span class="deux-bouts"><b>${nom}</b><em>${moins} en moins</em></span>${ruban(q, avant, bas)}<small>Il reste ${reste}</small></span></div></li>`).join('')}</ul>`),

  page('Que faut-il commander, et à qui ?',
    'On commande de mémoire. On oublie un produit qui part vite, ou on achète encore ce qu’on a déjà.',
    'La commande est déjà prête : ce qui est presque fini, avec la quantité. Vous corrigez, elle part au fournisseur sur WhatsApp. À l’arrivée, on compte, et il dit ce qui manque.',
    `<div class="message"><b>Commande 33</b><ul><li>Chevilles : 9 sachets</li><li>Truelle de maçon : 21 pièces</li><li>Rouleau et bac : 25 pièces</li></ul><p>Vous avez tout ? Dites-nous le prix et le jour de livraison. Merci.</p></div><div class="recue"><b>À l’arrivée</b><p class="bien">${icone('coche')}Chevilles, 9 sachets</p><p class="bien">${icone('coche')}Truelle de maçon, 21 pièces</p><p class="manque">Rouleau et bac : il en manque 3</p></div>`),

  page('Qui vous doit de l’argent, et depuis quand ?',
    'Le cahier se remplit, les pages se tournent, et on n’ose plus demander.',
    'Chaque crédit garde le nom du client, la date, et qui a donné le crédit. Un bouton prépare le message WhatsApp pour lui demander de payer.',
    `<article class="bon"><header><h3>Entreprise Alafia</h3><b class="chiffre manque">190 000 F</b></header><p class="doux">Il y a 33 jours<br>Crédit donné par Issa<br>Déjà payé : 120 000 F</p><div class="rang"><span class="b">Lui écrire</span><span class="b or">Il a payé</span></div></article>`),

  page('Un client cherche du ciment à Parakou. <span class="uni">Est-ce</span> qu’il vous trouve ?',
    'D’autres boutiques montrent déjà leurs produits sur Internet. Celui qui ne vous connaît pas va chez elles.',
    'Votre site montre vos produits avec photos. Le client fait sa liste et vous demande le prix. Sa liste arrive directement à la caisse.',
    `<div class="rayons-vus">${rayonsOuverts().slice(0, 4).map((r) => `<div>${photo(r.photo)}<b>${r.nom}</b></div>`).join('')}</div>`, 'Avec votre site'),

  `<section class="fin"><div><h2>Pour commencer, il nous faut quatre choses</h2><ol class="besoins"><li><b>La liste de vos produits</b>Vos cahiers suffisent, même en photo.</li><li><b>Vos prix</b>Vous décidez qui les voit.</li><li><b>Votre logo</b>Si vous n’en avez pas, choisissez-en un ici.</li><li><b>Qui fait quoi dans l’équipe</b>Chacun aura son compte et son code.</li></ol><p class="doux">On peut commencer par un seul rayon, et ajouter les autres ensuite. Il y a une condition : que chacun note ce qu’il fait, au moment où il le fait.</p><div class="rang"><a class="b or" href="../logiciel/">Essayer le logiciel</a><a class="b" href="../site/">Voir le site</a></div></div></section>`,
].join('').replaceAll(' loading="lazy"', '')

const pages = $$('#vue > section')
let courante = 0
// une seule page à la fois : rien ne glisse de travers sous le doigt
function aller(n) {
  courante = Math.max(0, Math.min(pages.length - 1, n))
  pages.forEach((p, i) => { p.hidden = i !== courante })
  scrollTo({ top: 0, behavior: 'instant' })
  $('.avance .ruban i').style.setProperty('--l', `${((courante + 1) / pages.length) * 100}%`)
  $('#ou').textContent = `${courante + 1} sur ${pages.length}`
  $('#avant').disabled = courante === 0
  $('#apres').disabled = courante === pages.length - 1
  // le stock baisse au moment où la page arrive sous les yeux
  setTimeout(() => $$('[data-vers]', pages[courante]).forEach((i) => i.style.setProperty('--l', `${i.dataset.vers}%`)), 600)
}
$('#avant').innerHTML = icone('retour')
$('#apres').innerHTML = `Suite${icone('fleche')}`
$('#avant').addEventListener('click', () => aller(courante - 1))
$('#apres').addEventListener('click', () => aller(courante + 1))
addEventListener('keydown', (e) => {
  const pas = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key]
  if (!pas) return
  e.preventDefault()
  aller(courante + pas)
})
let depart = null
addEventListener('touchstart', (e) => { depart = e.touches.length === 1 ? e.touches[0] : null }, { passive: true })
addEventListener('touchend', (e) => {
  if (!depart) return
  const dx = e.changedTouches[0].clientX - depart.clientX
  const dy = e.changedTouches[0].clientY - depart.clientY
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) aller(courante + (dx < 0 ? 1 : -1))
}, { passive: true })
aller(0)
