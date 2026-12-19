// Le pitch : une question de la boutique par page, et la réponse montrée avec les vrais morceaux du logiciel.
import { $, $$, esc } from '../commun/outils.js'
import { boutique, enseigne, habiller, icone, lierPonctuation, nomAffiche, nomsDesLieux, photo } from '../commun/identite.js'
import { articleDe, produitDe } from '../commun/produits.js'

const deux = boutique.lieux.length > 1
const [ici, la] = boutique.lieux.map((b) => esc(b.nom))
const ruban = (q, avant = 0, bas = false) => `<span class="ruban ${bas ? 'bas' : ''}">${avant ? `<b style="--l:${avant}%"></b>` : ''}<i style="--l:${avant || q}%" data-vers="${q}"></i></span>`
const rond = (role, lettre) => `<span class="avatar role-${role}">${lettre}</span>`
const etape = (titre, nom, t) => `<li class="fait"><i>${icone('coche')}</i><b>${titre}</b><span>${nom}<br>${t}</span></li>`
const image = (a) => photo((articleDe(a)?.p ?? produitDe(a)).photo)
const page = (question, probleme, solution, montre, avec = 'Avec le logiciel') =>
  `<section><div><h2>${question}</h2><p class="probleme">${probleme}</p><div class="solution"><b>${avec}</b><p>${solution}</p></div></div><div class="image" aria-hidden="true"><span class="exemple">Exemple</span>${montre}</div></section>`
const reste = (a, nom, moins, q, avant, total, bas = false) => `<li><div class="ligne">${image(a)}<span><span class="deux-bouts"><b>${nom}</b><em>${moins} en moins</em></span>${ruban(q, avant, bas)}<small>${total}</small></span></div></li>`

habiller()
document.title = `${nomAffiche()}, la présentation`
$('#vue').innerHTML = [
  `<section class="ouverture"><div>${enseigne(nomsDesLieux())}</div><div><h1>Savoir ce qui sort, ce qui entre, et où est l’argent.</h1><p>Un site pour vos clients. Un logiciel pour vous et votre équipe${deux ? ', dans les deux boutiques' : ''}.</p><p class="petit">Les noms et les montants qui suivent sont des exemples.</p></div></section>`,

  page('Quand il manque quelque chose, qui sait où ça s’est arrêté ?',
    'Un client passe par le vendeur, la caisse, le magasin ou la cour, puis le tricycle. Et chacun dit : « ce n’est pas moi ».',
    'Chaque vente garde les noms et les heures, du vendeur jusqu’au livreur. Personne ne peut les effacer.',
    `<article class="bon"><header><h3>Aliou, charpentier</h3><span class="doux petit">Vente A-12</span></header><ul class="marchandise"><li>${image('tole-ondulee')}<span><b>Tôle ondulée, 3 m</b><small>2 paquets</small></span></li><li>${image('pointes-tole')}<span><b>Pointes à tôle</b><small>3 kilos</small></span></li></ul><ol class="trajet" style="--n:4">${etape('Écrit', 'Bio', '10 h 12')}${etape('Payé', 'Clarisse', '10 h 17')}${etape('Donné', 'Paul', '10 h 22')}${etape('Livré', 'Kader', '11 h 05')}</ol></article>`),

  page('Et quand il n’y a plus internet ?',
    'Le réseau coupe, le courant aussi. Si le logiciel s’arrête, tout le monde reprend le cahier, et le cahier se perd.',
    'On continue à vendre. Les ventes et les paiements restent dans le téléphone. Dès que le réseau revient, tout part tout seul, une seule fois.',
    `<div class="coupure">${icone('coupure')}<p><b>Pas d’internet : 3 ventes à envoyer</b><span>Continuez à travailler. Tout est gardé ici et partira tout seul.</span></p></div><ul class="baisses">${[['A-13', 'Salami, plombier'], ['A-14', 'Client de passage'], ['A-15', 'École Les Étoiles']].map(([n, nom]) => `<li><div class="ligne garde"><b class="chiffre">${n}</b><span><b>${nom}</b><small>Gardé dans ce téléphone</small></span></div></li>`).join('')}</ul>`),

  page(`Là, maintenant, combien d’argent <span class="uni">y a-t-il</span> ${deux ? 'dans chaque boutique' : 'dans la boutique'} ?`,
    'On le sait le soir, en comptant. Et toute la journée, l’argent reste sur place.',
    `Vous voyez ${deux ? 'les deux caisses' : 'la caisse'} depuis votre téléphone. Il vous prévient quand il y en a trop. Et quand on dit « j’ai remis l’argent », c’est vous qui confirmez.`,
    `<div class="trop">${icone('alerte')}<div><b>Il y a trop d’argent${deux ? ` à : ${ici}` : ''}</b><p>121 500 F dans la caisse. Vous avez dit : pas plus de 100 000 F.</p></div></div>${deux ? `<div class="ligne caisse-la">${icone('argent')}<span><b>${la}</b><small>48 000 F dans la caisse</small></span></div>` : ''}<div class="confirmer">${rond('caisse', 'C')}<p><b>Clarisse dit avoir remis 60 000 F au patron</b></p><span class="b or">Oui, c’est reçu</span></div>`),

  page(`Combien il en reste${deux ? `, ici, là-bas et dans la cour` : ', sans aller au magasin'} ?`,
    'Souvent on découvre que c’est fini quand le client est déjà devant nous. Il part acheter ailleurs.',
    'Dès qu’on donne la marchandise, le stock baisse tout seul. Il est écrit comme on parle : en paquets et en feuilles, en cartons et en kilos.',
    `<ul class="baisses">${reste('tole-ondulee', 'Tôle ondulée, 3 m', '2 paquets', 70, 82, 'Il reste 11 paquets et 4 feuilles')}${reste('pointes', 'Pointes de 8', '6 kilos', 64, 70, 'Il reste 5 cartons et 18 kilos')}${reste('fer-a-beton', 'Fer de 14', '6 barres', 12, 22, 'Il reste 12 barres', true)}</ul>`),

  page('Que faut-il commander, et à qui ?',
    'On commande de mémoire. On oublie un produit qui part vite, ou on achète encore ce qu’on a déjà.',
    'La commande est déjà prête : ce qui est presque fini, avec la quantité. Vous corrigez, elle part au fournisseur sur WhatsApp. À l’arrivée, on compte, et il dit ce qui manque.',
    '<div class="message"><b>Commande CA-3</b><ul><li>Fer à béton, 14 mm : 4 bottes</li><li>Tôle ondulée, 3 m : 5 paquets</li><li>Pointes de 8 : 6 cartons</li></ul><p>Vous avez tout ? Dites-nous le prix et le jour de livraison. Merci.</p></div>' +
    `<div class="recue"><b>À l’arrivée</b><p class="bien">${icone('coche')}Fer à béton, 4 bottes</p><p class="bien">${icone('coche')}Tôle ondulée, 5 paquets</p><p class="manque">Pointes de 8 : il manque 1 carton</p></div>`),

  page('Qui vous doit de l’argent, et depuis quand ?',
    'Le cahier se remplit, les pages se tournent, et on n’ose plus demander.',
    'Chaque crédit garde le nom du client, la date, et qui a donné le crédit. Un bouton prépare le message WhatsApp pour lui demander de payer.',
    '<article class="bon"><header><h3>Rachidi, ferrailleur</h3><b class="chiffre manque">190 000 F</b></header><p class="doux">Il y a 33 jours<br>Crédit donné par Issa<br>Déjà payé : 120 000 F</p><div class="rang"><span class="b">Lui écrire</span><span class="b or">Il a payé</span></div></article>'),

  page('Un client veut faire son toit. <span class="uni">Est-ce</span> qu’il vous trouve ?',
    'Il ne sait pas combien de tôles il faut. Celui qui l’aide à compter gagne le client.',
    `Votre site compte pour lui : le toit, la chambre, la clôture. Il fait sa liste et demande le prix ${deux ? 'à la boutique qu’il choisit' : 'sur WhatsApp'}. Sa liste arrive aussi dans le logiciel.`,
    `<div class="lignes-vues"><b class="titre-vu">Mon toit : 8 m sur 6 m</b><ul class="marchandise"><li>${image('tole-ondulee')}<span><b>Tôle ondulée, 3 m</b><small>à peu près 40 feuilles</small></span></li><li>${image('faitiere')}<span><b>Faîtière</b><small>à peu près 5 pièces</small></span></li><li>${image('pointes-tole')}<span><b>Pointes à tôle</b><small>à peu près 4 kilos</small></span></li></ul><span class="b or large">Demander le prix</span></div>`, 'Avec votre site'),

  `<section class="fin"><div><h2>Pour commencer, il nous faut quatre choses</h2><ol class="besoins"><li><b>La liste de vos produits</b>Elle est déjà préparée : vous dites oui ou non.</li><li><b>Vos prix</b>Au détail, en gros, et qui les voit.</li><li><b>Votre logo</b>Si vous n’en avez pas, choisissez-en un ici.</li><li><b>Qui fait quoi dans l’équipe</b>Chacun aura son compte et son code.</li></ol><p class="doux">On peut commencer par le fer et les tôles, et ajouter les autres rayons ensuite. Il y a une condition : que chacun note ce qu’il fait, au moment où il le fait.</p><div class="rang"><a class="b or" href="../logiciel/">Essayer le logiciel</a><a class="b" href="../site/">Voir le site</a></div></div></section>`,
].join('').replaceAll(' loading="lazy"', '')

lierPonctuation($('#vue'))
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
