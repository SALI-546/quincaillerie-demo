// Les feuilles : le même contenu sert à l'aperçu, au PDF, au ticket imprimé et au message WhatsApp.
import { $, argent, dateLongue, esc, heure, memeJour, nomDeFichier, nombre, telecharger } from '../commun/outils.js'
import { COULEURS, RACINE, annoncer, boutique, lieuDe, logo, logoEnImage, nomAffiche, rayonsOuverts } from '../commun/identite.js'
import { articleDe, combienEnClair, enMots, leLa, nomArticle, nomLigne, unitesDe } from '../commun/produits.js'
import { MODES, ROLES, VERS, app, articlesEnVente, boutiqueActive, caisseDu, dansLaVue, estDevis, deuxLieux, enRoute, estBas, journeeDe, lieuxDuBon, moi, resteAPayer, sommesRecues, nomDe, nomLieu, totalBon, tousLesBons, vue } from './etat.js'

const OU_DONNE = (b) => { const faits = lieuxDuBon(b).filter((l) => b.donnes[l]).map((l) => nomDe(b.donnes[l][0])); return faits.length === lieuxDuBon(b).length ? [...new Set(faits)].join('\n') : 'Pas encore' }
export const FEUILLES = {
  ventes: {
    nom: 'Ventes du jour',
    paysage: true,
    construire(jour) {
      // une vente payée petit à petit a une ligne par somme reçue : la feuille tombe juste avec la caisse
      const recus = tousLesBons().flatMap((b) => sommesRecues(b).map((x) => ({ b, ...x }))).filter((x) => memeJour(x.t, jour)).sort((x, y) => x.t - y.t)
      const somme = (mode) => recus.filter((x) => x.mode === mode).reduce((s, x) => s + x.montant, 0)
      return {
        colonnes: ['Numéro', 'Heure', 'Client', 'Marchandise', 'Écrit par', 'Caisse', 'Donné par', 'Paiement', 'Montant'],
        droite: [8],
        unie: 3,
        lignes: recus.map(({ b, ...x }) => [b.n, heure(x.t), b.client, b.lignes.map((l) => `${nomLigne(l)} : ${combienEnClair(l)}`).join('\n') + (b.avances.length ? `\n${x.fin ? 'Fin du paiement' : 'Une partie du paiement'}, total ${argent(totalBon(b))}` : ''), nomDe(b.fait[0]), nomDe(x.qui), OU_DONNE(b), MODES[x.mode], argent(x.montant)]),
        totaux: [['Espèces', argent(somme('especes'))], ['MoMo', argent(somme('momo'))], ['À crédit', argent(somme('credit'))], ['Argent reçu', argent(somme('especes') + somme('momo'))]],
        vide: 'Aucune vente ce jour-là.',
      }
    },
  },
  caisse: {
    nom: 'Argent de la caisse',
    construire(jour) {
      const c = caisseDu(jour)
      const liste = [...app.etat.versements.values()].filter((v) => memeJour(v.t, jour) && dansLaVue(v.boutique))
      return {
        colonnes: ['Heure', 'Qui remet', 'Où va l’argent', 'Montant', 'Bien reçu ?'],
        droite: [3],
        lignes: liste.map((v) => [heure(v.t), nomDe(v.de), VERS[v.vers], argent(v.montant), v.recu ? `Oui, à ${heure(v.recu)}` : 'Pas encore confirmé']),
        totaux: [['Espèces reçues', argent(c.especes)], ['Argent remis', argent(c.remis)], ['Reste dans la caisse', argent(c.reste)], ['MoMo reçu', argent(c.momo)]],
        vide: 'Personne n’a remis d’argent ce jour-là.',
      }
    },
  },
  stock: {
    nom: 'Stock du jour',
    construire(jour) {
      const liste = articlesEnVente().map((a) => ({ a, j: journeeDe(a.id, jour) }))
      const comptes = liste.filter((x) => x.j.compte)
      const bas = comptes.filter(({ a }) => estBas(a))
      const releve = ({ a, j }) => [nomArticle(a), enMots(a, j.matin), j.entre ? enMots(a, j.entre) : '', j.sorti ? enMots(a, j.sorti) : '', enMots(a, j.reste), estBas(a) ? (enRoute(a.id) ? 'Commandé' : 'À commander') : '']
      return {
        colonnes: ['Produit', 'Le matin', 'Entré', 'Sorti', 'Il reste', 'À faire'],
        lignes: rayonsOuverts().flatMap((r) => { const ici = comptes.filter(({ a }) => a.p.rayon === r.id); return ici.length ? [{ groupe: r.nom }, ...ici.map(releve)] : [] }),
        totaux: [['Produits comptés', nombre(comptes.length)], ['Pas encore comptés', nombre(liste.length - comptes.length)], ['Presque finis', nombre(bas.length)]],
        vide: 'Aucun produit compté pour l’instant.',
      }
    },
  },
  equipe: {
    nom: 'Qui a fait quoi',
    construire(jour) {
      const bons = tousLesBons()
      const ce = (x, id) => x && x[0] === id && memeJour(x[1], jour)
      const lignes = [...app.etat.personnes.values()]
        .map((p) => {
          const encaisse = bons.flatMap(sommesRecues).filter((x) => ce([x.qui, x.t], p.id))
          return [p.nom, ROLES[p.role].nom, bons.filter((b) => ce(b.fait, p.id)).length, encaisse.length, encaisse.filter((x) => x.mode !== 'credit').reduce((s, x) => s + x.montant, 0), bons.flatMap((b) => Object.values(b.donnes)).filter((x) => ce(x, p.id)).length, bons.filter((b) => ce(b.livre, p.id) || ce(b.route, p.id)).length]
        })
        .filter((l) => l.slice(2).some(Boolean))
      return {
        colonnes: ['Nom', 'Rôle', 'Ventes écrites', 'Passées à la caisse', 'Argent reçu', 'Marchandises données', 'Livraisons'],
        droite: [2, 3, 4, 5, 6],
        lignes: lignes.map((l) => l.map((x, i) => (i === 4 ? (x ? argent(x) : '') : i > 1 ? x || '' : x))),
        totaux: [['Personnes au travail', nombre(lignes.length)]],
        vide: 'Personne n’a rien noté ce jour-là.',
      }
    },
  },
}
// la commande qui part chez le fournisseur : la dernière colonne se remplit à la main, à l'arrivée
export const feuilleCommande = (c) => ({
  nom: `Commande ${c.n}`,
  pour: app.etat.fournisseurs.get(c.f)?.nom ?? '',
  construire: () => ({ colonnes: ['Produit', 'Quantité', 'Reçu'], lignes: c.lignes.map((l) => [nomLigne(l), combienEnClair(l), '']), totaux: [['Produits', nombre(c.lignes.length)]] }),
})
const jourCourtPapier = (t) => `le ${new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`
const prixLigne = (l) => (l.pu === null || l.pu === undefined ? 'Prix à voir' : argent(l.pu * l.q))
// « Reçu » seulement quand l'argent est là ; jamais « facture », mot réservé au papier des impôts
const titrePapier = (b) => `${b.paye && b.mode !== 'credit' ? 'Reçu' : estDevis(b) ? 'Devis' : b.avances.length && !b.paye ? 'Reçu d’avance' : 'Vente'} ${b.n}`
// ce que le client a donné, jour par jour : sa preuve quand il paie petit à petit
const versements = (b) => (b.avances.length ? [...sommesRecues(b).filter((x) => x.mode !== 'credit').map((x) => [`Payé ${jourCourtPapier(x.t)}`, `${argent(x.montant)} en ${x.mode === 'momo' ? 'MoMo' : 'espèces'}`]), ...(b.paye ? [] : [['Reste à payer', argent(resteAPayer(b))]])] : [])
const totalDit = (b) => { const connus = b.lignes.filter((l) => l.pu !== null && l.pu !== undefined); return totalBon(b) !== null ? argent(totalBon(b)) : connus.length ? `${argent(connus.reduce((s, l) => s + l.pu * l.q, 0))}, sans les prix à voir` : 'Prix à voir' }
export const feuilleBon = (b) => ({
  nom: titrePapier(b),
  pour: b.chantier ? `${b.client}, ${b.chantier}` : b.client,
  construire: () => ({
    colonnes: ['Produit', 'Quantité', 'Prix', 'Total'], droite: [2, 3],
    lignes: b.lignes.map((l) => [nomLigne(l), combienEnClair(l), l.pu === null ? '' : argent(l.pu), prixLigne(l)]),
    totaux: [...(b.livraison ? [['À livrer', b.ou || 'oui']] : []), ['Total', totalDit(b)], ...versements(b), ...(estDevis(b) ? [] : [['Paiement', b.paye ? (b.avances.length && b.mode !== 'credit' ? 'Tout est payé' : MODES[b.mode]) : b.avances.length ? 'Petit à petit' : 'Pas encore payé']])],
  }),
})
export const A_SIGNALER = ['À commander', 'Pas encore', 'Pas encore confirmé', 'À crédit', 'Prix à voir', 'Pas encore payé']
export const jourDe = (cle) => (cle === 'hier' ? Date.now() - 86400000 : Date.now())
const lieuSurFeuille = () => (vue() === 'tout' && deuxLieux() ? 'Les deux boutiques' : lieuDe(boutiqueActive()).nom)
const coordonnees = (b) => [b.nom, b.adresse, b.tel].filter((x) => x && !/compléter/.test(x)).join(' - ')

/* ---------- la vente en message et sur le papier ---------- */
export const texteBon = (b) =>
  `${nomAffiche()}, ${lieuDe(b.boutique).nom}\n${titrePapier(b)} pour ${b.client}\n\n${b.lignes.map((l) => `• ${nomLigne(l)} : ${combienEnClair(l)}, ${prixLigne(l)}`).join('\n')}\n\n${totalBon(b) === null ? '' : `Total : ${argent(totalBon(b))}\n`}${versements(b).map(([x, y]) => `${x} : ${y}\n`).join('')}${b.paye ? `${b.mode === 'credit' ? 'Pris à crédit' : b.avances.length ? 'Tout est payé' : `Payé en ${b.mode === 'momo' ? 'MoMo' : 'espèces'}`}, merci.` : b.avances.length ? 'Merci.' : 'À payer à la caisse.'}${b.livraison ? `\nÀ livrer : ${b.ou}` : ''}`
export const texteDevis = (b) =>
  `Bonjour ${b.client}, c’est ${nomAffiche()}, ${lieuDe(b.boutique).nom}.\nVotre devis ${b.n}${b.chantier ? ` pour ${b.chantier}` : ''} :\n\n${b.lignes.map((l) => `• ${nomLigne(l)} : ${combienEnClair(l)}, ${l.pu === null ? 'prix à voir' : `${argent(l.pu)} ${leLa(unitesDe(articleDe(l.a))[l.u])}, ${argent(l.pu * l.q)}`}`).join('\n')}\n\nTotal : ${totalDit(b)}${b.autres?.length ? `\nÀ voir ensemble : ${b.autres.join(', ')}` : ''}${b.livraison ? `\nÀ livrer : ${b.ou}` : ''}\n\nÇa vous va ? Répondez « oui » et nous préparons. Merci.`
export function imprimerBon(b) {
  $('#ticket').innerHTML = `<header>${logo(undefined, true)}<b>${esc(nomAffiche())}</b><span>${esc(coordonnees(lieuDe(b.boutique)))}</span></header>
    <h2>${titrePapier(b)}</h2><p>${esc(b.client)}<br>${dateLongue(b.fait[1])}, ${heure(b.fait[1])}${b.chantier ? `<br>Pour : ${esc(b.chantier)}` : ''}<br>Écrit par ${esc(nomDe(b.fait[0]))}</p>
    <table><tbody>${b.lignes.map((l) => `<tr><td>${esc(nomLigne(l))}<br>${combienEnClair(l)}${l.pu === null ? '' : ` à ${argent(l.pu)}`}</td><td>${prixLigne(l)}</td></tr>`).join('')}</tbody><tfoot><tr><th>Total</th><th>${totalBon(b) === null ? 'Prix à voir' : argent(totalBon(b))}</th></tr>${versements(b).map(([x, y]) => `<tr><td>${x}</td><td>${y}</td></tr>`).join('')}</tfoot></table>
    <p>${b.avances.length && b.mode !== 'credit' ? (b.paye ? 'Tout est payé' : 'Payé petit à petit') : b.paye ? `${MODES[b.mode]}, reçu par ${esc(nomDe(b.paye[0]))}` : 'Pas encore payé'}${b.livraison ? `<br>À livrer : ${esc(b.ou)}` : ''}</p>${lieuxDuBon(b).map((l) => `<p>${nomLieu(l)} : ${b.donnes[l] ? `donné par ${esc(nomDe(b.donnes[l][0]))}` : '☐ pas encore donné'}</p>`).join('')}<p>${app.etat.reglages.exemples ? 'Exemple, pas un vrai reçu. ' : ''}Merci.</p>`
  window.print()
}

/* ---------- le PDF ---------- */
// jsPDF n'est chargé que lorsqu'on sort une feuille : le reste du logiciel s'ouvre plus vite
let outilsPdf
const charger = (fichier) => new Promise((bon, rate) => document.head.append(Object.assign(document.createElement('script'), { src: `${RACINE}outils/${fichier}`, onload: bon, onerror: () => rate(new Error(`${fichier} introuvable`)) })))
const chargerPdf = () => (outilsPdf ??= charger('jspdf.umd.min.js').then(() => charger('jspdf.plugin.autotable.min.js')))
// la police du PDF ne connaît ni l'espace insécable ni l'apostrophe courbe
const pourPdf = (texte) => String(texte).replace(/[\u00a0\u202f]/g, ' ').replace(/’/g, "'").replace(/−/g, '-').replace(/œ/g, 'oe')

async function fabriquerPdf(f, jour) {
  await chargerPdf()
  const contenu = f.construire(jour)
  const doc = new window.jspdf.jsPDF({ compress: true, unit: 'mm', format: 'a4', orientation: f.paysage ? 'landscape' : 'portrait' })
  const largeur = doc.internal.pageSize.getWidth()
  const hauteur = doc.internal.pageSize.getHeight()
  const image = (await logoEnImage(false, 480)).toDataURL('image/png')
  const marque = COULEURS[boutique.couleur][1].match(/\w\w/g).map((x) => parseInt(x, 16))
  doc.setFillColor(...marque).rect(0, 0, largeur, 3, 'F')
  doc.addImage(image, 'PNG', 14, 10, 19, 18.4, undefined, 'FAST')
  doc.setTextColor(20, 36, 43).setFont('helvetica', 'bold').setFontSize(16).text(pourPdf(nomAffiche()), 37, 18)
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(70, 90, 98).text(pourPdf(lieuSurFeuille()), 37, 24)
  doc.setFont('helvetica', 'bold').setFontSize(14).setTextColor(20, 36, 43).text(pourPdf(f.nom), largeur - 14, 18, { align: 'right' })
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(70, 90, 98).text(pourPdf(dateLongue(jour)), largeur - 14, 24, { align: 'right' })
  if (f.pour) doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(20, 36, 43).text(pourPdf(`Pour : ${f.pour}`), 14, 39)
  window.autoTable(doc, {
    startY: f.pour ? 45 : 35,
    head: [contenu.colonnes.map(pourPdf)],
    body: contenu.lignes.length ? contenu.lignes.map((l) => l.groupe ? [{ content: pourPdf(l.groupe), colSpan: contenu.colonnes.length, styles: { fontStyle: 'bold', fillColor: [233, 237, 236] } }] : l.map(pourPdf)) : [[{ content: pourPdf(contenu.vide), colSpan: contenu.colonnes.length, styles: { halign: 'center' } }]],
    theme: 'plain',
    margin: { left: 14, right: 14, bottom: 22 },
    styles: { font: 'helvetica', fontSize: 9, cellPadding: 2, textColor: [20, 36, 43], lineColor: [201, 211, 211], lineWidth: { bottom: 0.2 }, valign: 'top' },
    headStyles: { fillColor: [20, 36, 43], textColor: 255, fontStyle: 'bold' },
    columnStyles: Object.fromEntries((contenu.droite ?? []).map((i) => [i, { halign: 'right' }])),
    didParseCell: (d) => {
      if (d.section === 'head' && contenu.droite?.includes(d.column.index)) d.cell.styles.halign = 'right'
      if (d.section === 'body' && A_SIGNALER.includes(String(d.cell.raw))) d.cell.styles.textColor = [179, 38, 30]
    },
  })
  let y = doc.lastAutoTable.finalY + 8
  // totaux à droite et signatures à gauche, côte à côte : la feuille tient sur une page
  if (y + Math.max(contenu.totaux.length * 7, 14) > hauteur - 14) { doc.addPage(); y = 18 }
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(70, 90, 98).setDrawColor(150, 165, 170)
  doc.text('Fait par', 14, y).line(14, y + 12, 58, y + 12)
  doc.text('Vu par le patron', 66, y).line(66, y + 12, 110, y + 12)
  for (const [nom, valeur] of contenu.totaux) {
    doc.setFont('helvetica', 'normal').setFontSize(11).setTextColor(70, 90, 98).text(pourPdf(nom), largeur - 76, y)
    doc.setFont('helvetica', 'bold').setTextColor(20, 36, 43).text(pourPdf(valeur), largeur - 14, y, { align: 'right' })
    y += 7
  }
  const pages = doc.getNumberOfPages()
  for (let i = 1; i <= pages; i += 1) {
    doc.setPage(i).setFont('helvetica', 'normal').setFontSize(8).setTextColor(110, 125, 132)
    doc.text(pourPdf(`${app.etat.reglages.exemples ? 'Exemple. ' : ''}Sorti par ${moi().nom} le ${new Date().toLocaleDateString('fr-FR')} à ${heure(Date.now())}`), 14, hauteur - 8)
    doc.text(`Page ${i} sur ${pages}`, largeur - 14, hauteur - 8, { align: 'right' })
  }
  return { doc, nom: `${nomDeFichier(f.nom)}-${new Date(jour).toLocaleDateString('fr-CA')}.pdf` }
}
export async function sortirPdf(feuille, jour) {
  try {
    const { doc, nom } = await fabriquerPdf(feuille, jour)
    telecharger(doc.output('blob'), nom)
    annoncer('Le PDF est dans vos téléchargements.')
  } catch (erreur) { console.error('PDF non fabriqué', erreur); annoncer('Le PDF n’a pas pu sortir. Réessayez.') }
}
export async function partagerPdf(feuille, jour) {
  try {
    const { doc, nom } = await fabriquerPdf(feuille, jour)
    const fichier = new File([doc.output('blob')], nom, { type: 'application/pdf' })
    if (navigator.canShare?.({ files: [fichier] })) await navigator.share({ files: [fichier], title: feuille.nom })
    else { telecharger(fichier, nom); annoncer('PDF téléchargé. Joignez-le à votre message WhatsApp.') }
  } catch (erreur) { if (erreur.name !== 'AbortError') { console.error('PDF non envoyé', erreur); annoncer('Le PDF n’a pas pu partir. Réessayez.') } }
}
