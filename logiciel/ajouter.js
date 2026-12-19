// Le patron fait vivre sa liste tout seul : un nouveau produit, une taille de plus, une vraie photo.
import { RAYONS, UNITES } from '../commun/catalogue.js'
import { $, $$, esc, majuscule, propre, sansAccent } from '../commun/outils.js'
import { GESTES, annoncer, boutique, fermer, ouvrir, photo, rayonsOuverts } from '../commun/identite.js'
import { articleDe, produitDe, produits } from '../commun/produits.js'
import { app, peut } from './etat.js'
import { choisirPhoto } from './ecrans.js'
import { noter } from './gestes.js'

const { local } = app
const DETAIL = ['pièce', 'barre', 'kilo', 'mètre', 'feuille', 'mètre carré', 'litre', 'pot', 'sac', 'bidon', 'sachet', 'tube', 'paire', 'rouleau', 'panneau', 'boîte']
const GROS = ['carton', 'paquet', 'botte', 'boîte', 'sac', 'rouleau', 'palette']
const meme = (a, b) => sansAccent(a).trim() === sansAccent(b).trim()
const choix = (liste, choisi) => liste.map(([id, nom]) => `<option value="${id}" ${id === choisi ? 'selected' : ''}>${nom}</option>`).join('')
const unites = (liste) => liste.map((u) => [u, majuscule(UNITES[u][0])])

// une photo de téléphone pèse 3 Mo : on la coupe au carré, en petit, pour qu'elle parte même avec un réseau lent
async function lirePhoto(fichier) {
  const image = await createImageBitmap(fichier)
  const cote = Math.min(image.width, image.height)
  const toile = Object.assign(document.createElement('canvas'), { width: 400, height: 400 })
  const trait = toile.getContext('2d')
  trait.fillStyle = '#fff'
  trait.fillRect(0, 0, 400, 400)
  trait.drawImage(image, (image.width - cote) / 2, (image.height - cote) / 2, cote, cote, 0, 0, 400, 400)
  image.close()
  return toile.toDataURL('image/jpeg', 0.75)
}

Object.assign(GESTES, {
  'ajouter-produit'() {
    if (!peut('prix')) return
    local.photo = null
    const rayons = rayonsOuverts()
    const rayon = local.rayon ?? rayons[0].id
    ouvrir('Ajouter un produit', `${choisirPhoto('photo-neuve', { photo: RAYONS.find((r) => r.id === rayon).photo, bouton: 'Prendre sa photo' })}
      <label class="champ"><span>Son nom</span><input id="neuf-nom" autocomplete="off" autocapitalize="sentences" maxlength="50" placeholder="Lampe solaire"></label><p class="alerte" id="neuf-erreur" role="alert" hidden></p>
      <label class="champ"><span>Son rayon</span><select id="neuf-rayon">${choix(rayons.map((r) => [r.id, r.nom]), rayon)}</select></label>
      <label class="champ"><span>Au détail, il se vend</span><select id="neuf-petite">${choix(unites(DETAIL), 'pièce')}</select></label>
      <label class="champ"><span>En gros, il se vend</span><select id="neuf-grande">${choix([['', 'Pas en gros'], ...unites(GROS)], '')}</select></label>
      <label class="champ"><span>Ses tailles, une par ligne</span><textarea class="saisie" id="neuf-tailles" rows="3" autocomplete="off" aria-describedby="neuf-aide"></textarea></label><p class="doux petit" id="neuf-aide">Par exemple 10 mm, puis 12 mm en dessous. Laissez vide s’il n’a pas de taille.</p>
      <button class="b or large" data-a="ajouter-produit-ok">Ajouter, puis mettre le prix</button>`)
  },
  async 'ajouter-produit-ok'() {
    const nom = majuscule(propre($('#neuf-nom').value))
    const deja = produits.find((p) => !boutique.eteints.includes(p.rayon) && meme(p.nom, nom))
    const id = `plus-${sansAccent(nom).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`
    const erreur = !/[\p{L}\d]/u.test(nom) ? 'Écrivez son nom.' : deja || produitDe(id) ? `« ${nom} » est déjà dans la liste. Cherchez-le pour changer son prix.` : ''
    $('#neuf-erreur').textContent = erreur
    $('#neuf-erreur').hidden = !erreur
    if (erreur) return $('#neuf-nom').focus()
    const nouveau = { nom, rayon: $('#neuf-rayon').value, petite: $('#neuf-petite').value, grande: $('#neuf-grande').value || null, ...(local.photo ? { photo: local.photo } : {}) }
    if (nouveau.grande === nouveau.petite) nouveau.grande = null
    const tailles = $('#neuf-tailles').value.split('\n').map(propre).filter((t, i, toutes) => t && toutes.findIndex((x) => meme(x, t)) === i)
    local.photo = null
    fermer()
    await noter('import', { lignes: (tailles.length ? tailles : [null]).map((t) => ({ p: id, ...(t ? { valeurs: [t] } : {}), nouveau, champs: { vendu: true } })), dit: `A ajouté un produit : ${nom}` })
    annoncer(`${nom} est dans la liste. Mettez son prix.`)
    GESTES['prix-produit']({ id })
  },

  'ajouter-taille'() {
    const p = produitDe(local.produit)
    ouvrir(`${p.nom} : une taille de plus`, `${Object.keys(p.dims ?? { Taille: [] }).map((dim, i) => `<label class="champ"><span>${dim}</span><input class="taille-neuve" autocomplete="off" maxlength="30" list="tailles-${i}"><datalist id="tailles-${i}">${[...new Set(p.articles.map((a) => a.valeurs[i]).filter(Boolean))].map((v) => `<option value="${esc(v)}">`).join('')}</datalist></label>`).join('')}<p class="alerte" id="taille-erreur" role="alert" hidden></p><button class="b or large" data-a="ajouter-taille-ok">Ajouter, puis mettre le prix</button>`)
  },
  async 'ajouter-taille-ok'() {
    const p = produitDe(local.produit)
    const champs = $$('.taille-neuve')
    const vide = champs.find((c) => !propre(c.value))
    // « 10 MM » et « 10 mm » sont la même taille
    const valeurs = champs.map((c, i) => p.articles.map((a) => a.valeurs[i]).find((v) => v && meme(v, propre(c.value))) ?? propre(c.value))
    const deja = p.articles.some((a) => a.vendu && a.valeurs.length && a.valeurs.every((v, i) => v === valeurs[i]))
    $('#taille-erreur').textContent = vide ? 'Écrivez la taille.' : 'Cette taille est déjà dans la liste.'
    $('#taille-erreur').hidden = !vide && !deja
    if (vide || deja) return (vide ?? champs[0]).focus()
    fermer()
    await noter('import', { lignes: [{ p: p.id, valeurs, champs: { vendu: true } }], dit: `A ajouté une taille : ${p.nom}, ${valeurs.join(', ')}` })
    GESTES['prix-produit']({ id: p.id })
  },
  async 'enlever-taille'(d) {
    const a = articleDe(d.id)
    fermer()
    await noter('article', { a: a.id, champs: { vendu: false } })
    annoncer(`${a.p.nom}, ${a.taille} : enlevé. Pour le remettre, ajoutez cette taille.`)
  },
})

document.addEventListener('change', async (e) => {
  const c = e.target
  if (!['photo-neuve', 'photo-produit'].includes(c.id) || !c.files[0]) return
  const fichier = c.files[0]
  c.value = ''
  const p = produitDe(local.produit)
  try {
    const image = await lirePhoto(fichier)
    if (!$(`#${c.id}-vue`)) return
    $(`#${c.id}-vue`).innerHTML = photo(image)
    if (c.id === 'photo-neuve') { local.photo = image; return }
    await noter('produit', { p: p.id, champs: { photo: image }, dit: `A changé la photo : ${p.nom}` })
    annoncer('La photo est changée.')
  } catch (erreur) { console.warn('photo illisible', erreur); annoncer('Cette photo ne s’ouvre pas. Essayez une autre.') }
})
