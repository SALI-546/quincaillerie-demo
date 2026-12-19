import { aller, entrer, expect, largeurEnTrop, petitsBoutons, test } from './aides.js'

const TEXTE_CASSE = /undefined|NaN|\[object|null/
async function verifier(page, ou) {
  expect.soft(await largeurEnTrop(page), `${ou} : déborde`).toBeLessThanOrEqual(0)
  expect.soft(await petitsBoutons(page), `${ou} : trop petit pour un doigt`).toEqual([])
  expect.soft(await page.locator('#vue').innerText(), `${ou} : texte cassé`).not.toMatch(TEXTE_CASSE)
  expect.soft((await page.locator('#vue').innerText()).toLowerCase().replace(/vendons pas (de|le) ciment/g, ''), `${ou} : ciment`).not.toMatch(/ciment/)
  // « bon » n'est pas clair pour tout le monde : on dit « vente »
  expect.soft((await page.locator('body').innerText()).replace(/c’est bon/gi, ''), `${ou} : le mot « bon »`).not.toMatch(/\bbons?\b/i)
}
for (const [largeur, hauteur] of [[360, 740], [390, 844], [768, 1024], [1280, 800]]) {
  test.describe(`${largeur} px`, () => {
    test.use({ viewport: { width: largeur, height: hauteur } })
    test('la première page, la présentation et le site', async ({ page }) => {
      await page.goto('/')
      await page.waitForSelector('#logos svg')
      await verifier(page, 'première page')
      await page.goto('/presentation/')
      for (let i = 0; i < 9; i += 1) { await verifier(page, `présentation ${i + 1}`); if (i < 8) await page.locator('#apres').click() }
      await page.goto('/site/')
      for (const ecran of ['accueil', 'produits', 'calculer', 'calculer/toit', 'calculer/liste', 'calculer/chambre', 'calculer/carreaux', 'calculer/plomberie', 'calculer/courant', 'calculer/peinture', 'calculer/cloture', 'liste', 'devis', 'boutiques']) { await aller(page, ecran); await verifier(page, `site ${ecran}`) }
      await aller(page, 'calculer/liste')
      await page.locator('[data-a="liste-exemple"]').click()
      await page.locator('#liste-ecrite').press('End')
      await page.locator('#liste-ecrite').pressSequentially('\nune chose inconnue')
      await verifier(page, 'site, liste écrite')
      await page.locator('[data-a="calcul-liste"]').click()
      await aller(page, 'calculer/toit')
      await page.locator('[data-a="calcul-liste"]').click()
      await aller(page, 'liste')
      await verifier(page, 'site, liste pleine')
      await page.goto('/credits.html')
      expect.soft(await largeurEnTrop(page), 'crédits').toBeLessThanOrEqual(0)
    })
    test('le logiciel, pour chaque personne', async ({ page }) => {
      for (const qui of ['patron', 'issa', 'clarisse', 'bio', 'paul', 'kader', 'innocent']) {
        await entrer(page, qui)
        const ecrans = await page.evaluate(async () => (await import('/logiciel/ecrans.js')).monMenu().map(([id]) => id))
        for (const ecran of [...ecrans, ...(ecrans.includes('stock') ? ['compter'] : [])]) { await aller(page, ecran); await verifier(page, `${qui}, ${ecran}`) }
      }
    })
  })
}
