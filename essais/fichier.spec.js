import { readFileSync } from 'node:fs'
import path from 'node:path'
import { aller, entrer, expect, stock, test } from './aides.js'

const donner = (page, nom, contenu) => page.locator('#fichier').setInputFiles({ name: nom, mimeType: 'text/csv', buffer: Buffer.isBuffer(contenu) ? contenu : Buffer.from(contenu) })
const article = (page, id) => page.evaluate(async (x) => { const { articleDe } = await import('/commun/produits.js'); const a = articleDe(x); return a && { detail: a.detail, gros: a.gros, contenance: a.contenance, exemple: a.exemple, vendu: a.vendu && a.p.vendu } }, id)

test('le fichier rempli met les prix, les contenances et le stock, et dit ce qu’il n’a pas compris', async ({ page }) => {
  await entrer(page, 'patron')
  await aller(page, 'prix')
  const entete = 'Rayon;Produit;Taille;Vendu au détail par;Vendu en gros par;Combien dans 1 unité de gros;Prix détail (F);Prix gros (F);Stock Gas (au détail);Stock Kandi (au détail);Stock cour (au détail);On le vend ? (oui/non)'
  await donner(page, 'rempli.csv', [entete,
    'Fer et acier;Fer à béton;10 mm;barre;botte;12;4 250;48 000;;;240;oui',
    'Pointes et fixations;Pointes (clous);8 cm;kilo;carton;;1 100 F;;12,5;30;;',
    'Outils à main;Brouettes;;pièce;;;;;;;;non',
    'Divers;Lampe solaire;;pièce;carton;12;3500;38000;6;;;oui',
    'Fer et acier;Fer à béton;12 mm;barre;botte;beaucoup;;;;;;',
  ].join('\r\n'))
  const feuille = page.locator('#feuille')
  await expect(feuille).toContainText('5 lignes lues')
  await expect(feuille).toContainText('1 ligne à corriger')
  await expect(feuille).toContainText('« beaucoup » n’est pas un nombre')
  await page.locator('[data-a="fichier-ok"]').click()
  await expect.poll(async () => (await article(page, 'fer-a-beton:10-mm')).detail).toBe(4250)
  expect(await article(page, 'fer-a-beton:10-mm')).toMatchObject({ gros: 48000, contenance: 12, exemple: false })
  expect(await stock(page, 'cour', 'fer-a-beton:10-mm')).toBe(240)
  expect(await stock(page, 'gas', 'pointes:8-cm')).toBe(12.5)
  expect((await article(page, 'brouettes')).vendu).toBe(false)
  expect(await article(page, 'plus-lampe-solaire')).toMatchObject({ detail: 3500, contenance: 12 })
})

test('le premier modèle de fichier du client et un fichier Excel ancien sont compris aussi', async ({ page }) => {
  await entrer(page, 'patron')
  await aller(page, 'prix')
  const entete = 'Rayon;Produit;Variantes (exemples, à confirmer);Vendu au détail par;Vendu en gros par;Combien dans 1 unité de gros;Prix détail (F);Prix gros (F);Stock Gas;Stock Kandi;On le vend ? (oui/non)'
  const texte = [entete, 'Pointes et fixations;Pointes à tôle (tête parapluie);;kilo;carton;20;1300;25000;40;15;oui'].join('\r\n')
  await donner(page, 'windows.csv', Buffer.from(texte, 'latin1'))
  await expect(page.locator('#feuille')).toContainText('1 ligne lue')
  await page.locator('[data-a="fichier-ok"]').click()
  await expect.poll(async () => (await article(page, 'pointes-tole')).contenance).toBe(20)
  expect([await stock(page, 'gas', 'pointes-tole'), await stock(page, 'kandi', 'pointes-tole')]).toEqual([40, 15])
})

test('le fichier à remplir rangé dans le projet est celui que donne le logiciel', async ({ page }) => {
  await entrer(page, 'patron')
  const donne = await page.evaluate(async () => (await import('/logiciel/importer.js')).fichierARemplir(false))
  const range = readFileSync(path.join(import.meta.dirname, '../catalogue-a-remplir.csv'), 'utf8')
  expect(range === donne).toBe(true)
  await aller(page, 'prix')
  await donner(page, 'vide.csv', range)
  await expect(page.locator('#feuille')).toContainText('sont vides')
  await expect(page.locator('#feuille')).not.toContainText('à corriger')
})
