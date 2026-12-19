import { readFileSync } from 'node:fs'
import { aller, entrer, expect, geste, stock, test } from './aides.js'

test('les quatre feuilles du jour et une vente sortent en PDF', async ({ page }) => {
  await entrer(page, 'patron')
  await aller(page, 'feuilles')
  const feuilles = await page.locator('[data-a="feuille"]').evaluateAll((l) => l.map((x) => x.dataset.id))
  expect(feuilles.length).toBeGreaterThanOrEqual(3)
  for (const id of feuilles) {
    await geste(page, 'feuille', id).click()
    const [fichier] = await Promise.all([page.waitForEvent('download'), geste(page, 'pdf').click()])
    const contenu = readFileSync(await fichier.path())
    expect(contenu.subarray(0, 5).toString()).toBe('%PDF-')
    expect(contenu.length).toBeGreaterThan(5000)
  }
})

test('enlever les exemples laisse une boutique vide, avec les vrais réglages', async ({ page }) => {
  await entrer(page, 'patron')
  await page.evaluate(async () => { const { app } = await import('/logiciel/etat.js'); await app.journal.noter('article', { a: 'brouettes', champs: { detail: 27000 } }, 'patron') })
  await aller(page, 'reglages')
  await geste(page, 'sans-exemple').click()
  await page.locator('[data-a="sans-exemple-oui"]').click()
  const combien = () => page.evaluate(async () => { const { app } = await import('/logiciel/etat.js'); return [app.etat.bons.size, app.etat.credits.length, app.etat.personnes.size > 5] })
  await expect.poll(combien).toEqual([0, 0, true])
  await page.reload()
  await page.waitForSelector('#menu nav')
  expect(await combien()).toEqual([0, 0, true])
  expect(await page.evaluate(async () => (await import('/commun/produits.js')).articleDe('brouettes').detail)).toBe(27000)
  expect(await page.evaluate(async () => (await import('/logiciel/etat.js')).caseDe('gas', 'marteaux').compte)).toBe(false)
  expect(await stock(page, 'cour', 'fer-a-beton:10-mm')).toBe(0)
  for (const ecran of ['accueil', 'bons', 'stock', 'commander', 'argent', 'credits', 'journal', 'feuilles']) await aller(page, ecran)
})
