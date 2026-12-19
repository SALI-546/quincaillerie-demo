import { aller, chercher, dernierMessage, entrer, expect, geste, test } from './aides.js'

const RAYON = 'Pneus et pièces de camion'

test('le lien du client met son nom, son logo et son rayon partout', async ({ page }) => {
  await page.goto('/?chez=ina-suda')
  await expect(page).toHaveTitle('Société INA SUDA Sarl')
  await expect(page.locator('#logos button')).toHaveCount(4)
  await expect(page.locator('#logos [aria-pressed="true"]')).toHaveText('Le vôtre')
  await expect(page.locator('.vend [data-id="auto"]')).toHaveAttribute('aria-pressed', 'true')
  await page.locator('[data-a="envoyer"]').click()
  expect(await dernierMessage(page)).toContain('/site/?chez=ina-suda')

  await page.goto('/site/')
  await expect(page.locator('#haut')).toContainText('INA SUDA')
  await expect(page.locator('.rayons')).toContainText(RAYON)
  await page.locator('.rayons [data-id="serrures"]').click()
  await expect(page.locator('.produit').first()).toContainText('7 modèles')
  await aller(page, 'accueil')
  for (const [mot, nom] of [['pneu hifly', 'Pneus de camion neufs, Hifly HH709'], ['citrol', 'Huile à moteur'], ['laperche', 'Serrures, Laperche'], ['sika', 'Hydrofuge'], ['tole militaire', 'couleur militaire'], ['pneu occasion', 'Pneus d’occasion']]) {
    await page.fill('#recherche', mot)
    await expect(page.locator('#trouves button').first()).toContainText(nom)
  }
  await page.goto('/presentation/')
  await expect(page.locator('.ouverture')).toContainText('INA SUDA')
  await entrer(page, 'bio')
  await expect(page.locator('#menu')).toContainText('INA SUDA')
  await aller(page, 'bons')
  await geste(page, 'nouveau-bon').click()
  await chercher(page, 'batterie')
  await expect(page.locator('#liste')).toContainText('Batteries')
})

test('ce que le patron change reste, même s’il rouvre son lien', async ({ page }) => {
  await page.goto('/?chez=ina-suda')
  await page.fill('[data-lieu="0"][data-cle="heures"]', 'Lundi à samedi, 8 h à 19 h')
  await page.goto('/site/?chez=ina-suda')
  await expect(page.locator('body')).toContainText('Lundi à samedi, 8\u00a0h à 19\u00a0h')
  await page.goto('/')
  await page.locator('[data-a="envoyer"]').click()
  const lien = new URL((await dernierMessage(page)).match(/http\S+site\S+/)[0])
  expect([lien.searchParams.get('chez'), lien.searchParams.get('avec'), lien.searchParams.get('h1')]).toEqual(['ina-suda', 'auto', 'Lundi à samedi, 8 h à 19 h'])
  // ce lien, ouvert sur un autre téléphone, montre la même boutique
  await page.evaluate(() => localStorage.clear())
  await page.goto(lien.pathname + lien.search)
  await expect(page.locator('#haut')).toContainText('INA SUDA')
  expect(await page.evaluate(async () => { const { boutique: b } = await import('/commun/identite.js'); return [b.logo, b.eteints, b.lieux[0].heures] })).toEqual([3, [], 'Lundi à samedi, 8 h à 19 h'])
})

test('la démo des autres reste neutre, et le rayon en option s’ouvre d’un geste', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('body')).not.toContainText('INA SUDA')
  await expect(page.locator('#logos button')).toHaveCount(3)
  expect(await page.evaluate(async () => (await import('/commun/produits.js')).produits.filter((p) => p.photo.startsWith('ina-suda') || /Laperche|Longmarch|Citrol|Sikalite/.test(JSON.stringify(p.dims) + p.nom + p.dit)).length)).toBe(0)
  const auto = page.locator('.vend [data-id="auto"]')
  await expect(auto).toHaveAttribute('aria-pressed', 'false')
  await page.goto('/site/')
  await expect(page.locator('.rayons')).not.toContainText(RAYON)
  await page.goto('/')
  await auto.click()
  await page.goto('/site/')
  await expect(page.locator('.rayons')).toContainText(RAYON)
})

test('un téléphone qui avait déjà la démo ne voit pas le nouveau rayon s’ouvrir seul', async ({ page }) => {
  await page.addInitScript(() => { if (!localStorage.getItem('demo-boutique-v6')) localStorage.setItem('demo-boutique-v6', JSON.stringify({ nom: 'Ma boutique', eteints: ['bois'] })) })
  await page.goto('/')
  expect(await page.evaluate(async () => (await import('/commun/identite.js')).boutique.eteints)).toEqual(['bois', 'auto'])
})

test('le fichier à remplir suit la boutique : son rayon et le nom de ses lieux, dans les deux sens', async ({ page }) => {
  await page.goto('/logiciel/?chez=ina-suda')
  await entrer(page, 'patron')
  const [tete, pneus, lu] = await page.evaluate(async () => {
    const { comprendre, fichierARemplir } = await import('/logiciel/importer.js')
    const lignes = fichierARemplir().split('\r\n')
    const pneu = lignes.find((l) => l.includes('Pneus de camion neufs'))
    const cases = pneu.split(';')
    cases[6] = '185000'; cases[8] = '12'
    return [lignes[0], pneu, comprendre([lignes[0], cases.join(';')].join('\r\n'))]
  })
  expect(tete).toContain('Stock Parakou (au détail);Stock Kandi (au détail)')
  expect(pneus).toContain(RAYON)
  expect(lu.erreurs).toEqual([])
  expect(lu.lignes).toEqual([expect.objectContaining({ p: 'pneus', valeurs: ['Longmarch LM216, 315/80 R22.5'], champs: { detail: 185000 }, stock: { gas: 12 } })])
})
