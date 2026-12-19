import { aller, entrer, expect, geste, lignesDuServeur, test } from './aides.js'

const chercherSurLeSite = async (page, texte) => { await aller(page, 'accueil'); await page.fill('#recherche', texte); return page.locator('#trouves') }
const dernierMessage = (page) => page.evaluate(() => decodeURIComponent(window.messages.at(-1) ?? ''))

test('la recherche comprend les mots du chantier', async ({ page }) => {
  await page.goto('/site/')
  await expect((await chercherSurLeSite(page, 'fer de 10')).locator('button').first()).toContainText('Fer à béton, 10 mm')
  await expect((await chercherSurLeSite(page, 'construire une chambre')).locator('a')).toHaveAttribute('href', '#calculer/chambre')
  await expect(await chercherSurLeSite(page, 'ciment')).toContainText('Nous ne vendons pas de ciment')
  await expect((await chercherSurLeSite(page, 'clou 8')).locator('button').first()).toContainText('Pointes (clous), 8 cm')
  await expect((await chercherSurLeSite(page, 'tole de 3m')).locator('button').first()).toContainText('3 m')
  await expect(await chercherSurLeSite(page, 'licorne')).toContainText('Demandez-nous')
})

test('aucun prix, aucun produit mis en avant, aucun crédit sur le site', async ({ page }) => {
  await page.goto('/site/')
  await expect(page.locator('.a-choisir')).toContainText('Cette place est vide')
  await aller(page, 'produits')
  expect(await page.locator('#vue').textContent()).not.toMatch(/\d\sF\b/)
  for (const ecran of ['accueil', 'produits', 'liste', 'boutiques']) { await aller(page, ecran); expect((await page.locator('#vue').textContent()).toLowerCase()).not.toMatch(/crédit|ciment/) }
})

test('du calcul du toit jusqu’à la vente dans le logiciel, pour la boutique choisie', async ({ page }) => {
  await page.goto('/site/#calculer/toit')
  await expect(page.locator('#resultat')).toContainText('40 feuilles')
  await expect(page.locator('#resultat')).toContainText('Ce n’est pas un chiffre exact')
  await page.fill('#c-longueur', '')
  await expect(page.locator('#resultat')).toContainText('écrivez un nombre')
  await page.fill('#c-longueur', '8')
  await geste(page, 'calcul-liste').click()
  await expect(page.locator('#vue .lignes li')).toHaveCount(3)
  await page.locator('#demande button[type="submit"]').click()
  await expect(page.locator('#demande-erreur')).toContainText('Choisissez une boutique')
  await page.fill('#client', 'Adjara')
  await page.locator('#demande [data-a="prendre-boutique"][data-id="kandi"]').click()
  await expect(page.locator('#client')).toHaveValue('Adjara')
  await page.fill('#tel', '0197000000')
  await page.locator('#demande button[type="submit"]').click()
  const message = await dernierMessage(page)
  expect(message).toContain('Kandi')
  expect(message).toContain('Tôle ondulée galvanisée, 0,20 mm, 3 m : 40 feuilles')
  await expect.poll(async () => (await lignesDuServeur(page, 'demande')).length).toBe(1)

  // la boutique est retenue, et le client redemande la même chose
  await page.reload()
  await expect(page.locator('.ma-boutique')).toContainText('Kandi')
  await aller(page, 'devis')
  await geste(page, 'meme-chose').click()
  await expect(page.locator('#vue .lignes li')).toHaveCount(3)
  await expect(page.locator('#client')).toHaveValue('Adjara')

  await entrer(page, 'prisca')
  await aller(page, 'bons')
  const bon = page.locator('.bon:visible', { hasText: 'Adjara' })
  await expect(bon).toContainText('Tôle ondulée')
  await bon.locator('[data-a="encaisser"]').click()
  await expect(page.locator('#total-caisse')).not.toHaveText('0 F')
})

test('« Est-ce que vous l’avez ? » écrit à la bonne boutique, avec la taille', async ({ page }) => {
  await page.goto('/site/')
  await (await chercherSurLeSite(page, 'fer de 12')).locator('button').first().click()
  await page.locator('.avez-vous [data-id="gas"]').click()
  expect(await dernierMessage(page)).toContain('Quartier Gah. Est-ce que vous avez : Fer à béton, 12 mm')
})

test('le patron choisit « Les plus demandés » et son vrai prix : le site les montre', async ({ page }) => {
  await entrer(page, 'patron')
  await aller(page, 'prix')
  await page.fill('#recherche', 'brouette')
  await expect(page.locator('#liste [data-a="prix-produit"]')).toHaveCount(1)
  await geste(page, 'prix-produit', 'brouettes').click()
  await page.locator('#p-avant').check()
  await page.locator('.prix-articles input[data-cle="detail"]').fill('27000')
  await page.locator('[data-a="prix-ok"]').click()
  await aller(page, 'reglages')
  await page.locator('#prix-site').check()
  await expect.poll(async () => (await lignesDuServeur(page, 'reglage')).length).toBe(2)
  await page.goto('/site/')
  await expect(page.locator('.produits')).toContainText('Brouette')
  await expect(page.locator('.produits')).toContainText(/27\s000\sF/)
})

test('un ancien lien, pour une seule boutique à Parakou, marche toujours', async ({ page }) => {
  await page.goto('/site/?nom=Quincaillerie+La+Solidarité&quartier=Banikanni&tel=0197000001&logo=1&couleur=3')
  await expect(page.locator('.maison')).toContainText('La Solidarité')
  await expect(page.locator('.ma-boutique')).toHaveCount(0)
  await aller(page, 'boutiques')
  await expect(page.locator('.boutique')).toHaveCount(1)
  await expect(page.locator('.boutique')).toContainText('Banikanni, Parakou')
  await expect(page.locator('.boutique a[href*="google.com/maps/search"]')).toBeVisible()
  await page.goto('/logiciel/')
  await expect(page.locator('[data-a="entrer"][data-id="prisca"]')).toHaveCount(0)
  await page.locator('[data-a="entrer"][data-id="patron"]').click()
  await expect(page.locator('#vue')).not.toContainText('Kandi')
})
