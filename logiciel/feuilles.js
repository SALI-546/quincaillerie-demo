'use strict'
// Les feuilles : le même contenu sert à l'aperçu sur l'écran et au PDF.
const MODES = { especes: 'Espèces', momo: 'MoMo', credit: 'À crédit' }
const VERS = { patron: 'Au patron', coffre: 'Au coffre', banque: 'À la banque' }

const FEUILLES = {
  ventes: {
    nom: 'Ventes du jour',
    paysage: true,
    construire(jour) {
      const bons = etat.bons.filter((b) => b.paye && memeJour(b.paye[1], jour))
      const somme = (mode) => bons.filter((b) => !mode || b.mode === mode).reduce((s, b) => s + b.montant, 0)
      return {
        colonnes: ['N°', 'Heure', 'Client', 'Marchandise', 'Écrit par', 'Caisse', 'Donné par', 'Paiement', 'Montant'],
        droite: [8],
        unie: 3,
        lignes: bons.map((b) => [b.n, heure(b.paye[1]), b.client, b.lignes.map((l) => `${produit(l.id).nom}, ${quantiteEnClair(l)}`).join('\n'), nomDe(b.fait[0]), nomDe(b.paye[0]), b.sorti ? nomDe(b.sorti[0]) : 'Pas encore', MODES[b.mode], argent(b.montant)]),
        totaux: [['Espèces', argent(somme('especes'))], ['MoMo', argent(somme('momo'))], ['À crédit', argent(somme('credit'))], ['Argent reçu', argent(somme('especes') + somme('momo'))]],
        vide: 'Aucune vente ce jour-là.',
      }
    },
  },
  caisse: {
    nom: 'Argent de la caisse',
    construire(jour) {
      const c = caisseDu(jour)
      const liste = etat.versements.filter((v) => memeJour(v.t, jour))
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
      const releve = (p) => { const j = journeeDe(p.id, jour); return [p.nom, enMots(p, j.matin), j.entre ? enMots(p, j.entre) : '', j.sorti ? enMots(p, j.sorti) : '', enMots(p, j.reste), j.reste <= p.seuil ? (enRoute(p.id) ? 'Commandé' : 'À commander') : ''] }
      const bas = enVente().filter((p) => journeeDe(p.id, jour).reste <= p.seuil)
      return {
        colonnes: ['Produit', 'Le matin', 'Entré', 'Sorti', 'Il reste', 'À faire'],
        lignes: rayonsOuverts().flatMap((r) => [{ groupe: r.nom }, ...PRODUITS.filter((p) => p.rayon === r.id).map(releve)]),
        totaux: [['Produits', nombre(enVente().length)], ['Presque finis', nombre(bas.length)]],
      }
    },
  },
  equipe: {
    nom: 'Qui a fait quoi',
    construire(jour) {
      const lignes = etat.personnes
        .map((p) => {
          const de = (etape) => etat.bons.filter((b) => b[etape]?.[0] === p.id && memeJour(b[etape][1], jour))
          const encaisse = de('paye')
          return [p.nom, ROLES[p.role].nom, de('fait').length, encaisse.length, encaisse.filter((b) => b.mode !== 'credit').reduce((s, b) => s + b.montant, 0), de('sorti').length]
        })
        .filter((l) => l[2] || l[3] || l[5])
      return {
        colonnes: ['Nom', 'Rôle', 'Bons écrits', 'Passés à la caisse', 'Argent reçu', 'Marchandises données'],
        droite: [2, 3, 4, 5],
        lignes: lignes.map((l) => l.map((x, i) => (i === 4 ? (x ? argent(x) : '') : i > 1 ? x || '' : x))),
        totaux: [['Personnes au travail', nombre(lignes.length)]],
        vide: 'Personne n’a rien noté ce jour-là.',
      }
    },
  },
}
// le bon qui part chez le fournisseur : la dernière colonne se remplit à la main, à l'arrivée
const feuilleCommande = (c) => ({
  nom: `Bon de commande ${c.n}`,
  pour: fournisseur(c.f).nom,
  construire: () => ({ colonnes: ['Produit', 'Quantité', 'Reçu'], lignes: c.lignes.map((l) => [produit(l.id).nom, quantiteEnClair(l), '']), totaux: [['Produits', nombre(c.lignes.length)]] }),
})
const A_SIGNALER = ['À commander', 'Pas encore', 'Pas encore confirmé', 'À crédit']
const dateLongue = (t) => new Date(t).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const jourDe = (cle) => (cle === 'hier' ? Date.now() - 86400000 : Date.now())

// jsPDF n'est chargé que lorsqu'on sort une feuille : le reste du logiciel s'ouvre plus vite
let outilsPdf
const chargerPdf = () =>
  (outilsPdf ??= ['jspdf.umd.min.js', 'jspdf.plugin.autotable.min.js'].reduce(
    (avant, fichier) => avant.then(() => new Promise((bon, rate) => document.head.append(Object.assign(document.createElement('script'), { src: `${RACINE}outils/${fichier}`, onload: bon, onerror: () => rate(new Error(`${fichier} introuvable`)) })))),
    Promise.resolve(),
  ))
// la police du PDF ne connaît ni l'espace insécable ni l'apostrophe courbe
const pourPdf = (texte) => String(texte).replace(/[  ]/g, ' ').replace(/’/g, "'").replace(/−/g, '-')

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
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(70, 90, 98).text(pourPdf([lieu(), boutique.tel].filter(Boolean).join(' - ')), 37, 24)
  doc.setFont('helvetica', 'bold').setFontSize(14).setTextColor(20, 36, 43).text(pourPdf(f.nom), largeur - 14, 18, { align: 'right' })
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(70, 90, 98).text(pourPdf(dateLongue(jour)), largeur - 14, 24, { align: 'right' })
  if (f.pour) doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(20, 36, 43).text(pourPdf(`Pour : ${f.pour}`), 14, 39)
  const options = {
    startY: f.pour ? 45 : 35,
    head: [contenu.colonnes.map(pourPdf)],
    body: contenu.lignes.length ? contenu.lignes.map((l) => l.groupe ? [{ content: pourPdf(l.groupe), colSpan: contenu.colonnes.length, styles: { fontStyle: 'bold', fillColor: [233, 237, 236] } }] : l.map(pourPdf)) : [[{ content: pourPdf(contenu.vide), colSpan: contenu.colonnes.length, styles: { halign: 'center' } }]],
    theme: 'plain',
    margin: { left: 14, right: 14, bottom: 22 },
    styles: { font: 'helvetica', fontSize: 9, cellPadding: { top: 2, bottom: 2, left: 2, right: 2 }, textColor: [20, 36, 43], lineColor: [201, 211, 211], lineWidth: { bottom: 0.2 }, valign: 'top' },
    headStyles: { fillColor: [20, 36, 43], textColor: 255, fontStyle: 'bold' },
    columnStyles: Object.fromEntries((contenu.droite ?? []).map((i) => [i, { halign: 'right' }])),
    didParseCell: (d) => {
      if (d.section === 'head' && contenu.droite?.includes(d.column.index)) d.cell.styles.halign = 'right'
      if (d.section === 'body' && A_SIGNALER.includes(String(d.cell.raw))) d.cell.styles.textColor = [179, 38, 30]
    },
  }
  if (typeof doc.autoTable === 'function') doc.autoTable(options)
  else window.autoTable(doc, options)
  let y = doc.lastAutoTable.finalY + 8
  // totaux à droite et signatures à gauche, côte à côte : la feuille tient sur une page
  if (y + Math.max(contenu.totaux.length * 7, 14) > hauteur - 14) { doc.addPage(); y = 18 }
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(70, 90, 98).setDrawColor(150, 165, 170)
  doc.text('Fait par', 14, y).line(14, y + 12, 58, y + 12)
  doc.text('Vu par le patron', 66, y).line(66, y + 12, 110, y + 12)
  for (const [nom, valeur] of contenu.totaux) {
    doc.setFont('helvetica', 'normal').setFontSize(11).setTextColor(70, 90, 98).text(pourPdf(nom), largeur - 72, y)
    doc.setFont('helvetica', 'bold').setTextColor(20, 36, 43).text(pourPdf(valeur), largeur - 14, y, { align: 'right' })
    y += 7
  }
  const pages = doc.getNumberOfPages()
  for (let i = 1; i <= pages; i += 1) {
    doc.setPage(i).setFont('helvetica', 'normal').setFontSize(8).setTextColor(110, 125, 132)
    doc.text(pourPdf(`Exemple. Sorti par ${moi().nom} le ${new Date().toLocaleDateString('fr-FR')} à ${heure(Date.now())}`), 14, hauteur - 8)
    doc.text(`Page ${i} sur ${pages}`, largeur - 14, hauteur - 8, { align: 'right' })
  }
  return { doc, nom: `${nomDeFichier(f.nom)}-${new Date(jour).toLocaleDateString('fr-CA')}.pdf` }
}
