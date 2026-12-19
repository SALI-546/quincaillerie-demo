import { aller, entrer, expect, faireUnBon, geste, lignesDuServeur, stock, surveiller, test, unBon } from './aides.js'

const bandeau = (page) => page.locator('#etat-reseau')
const couper = async (page) => { await aller(page, 'accueil'); await geste(page, 'reseau', '0').click(); await expect(bandeau(page)).toContainText('Pas d’internet') }
const remettre = async (page) => { await bandeau(page).locator('[data-a="reseau"]').click(); await expect(bandeau(page)).toBeEmpty() }
const troisBons = async (page) => {
  await faireUnBon(page, { client: 'Premier', produits: [['pointe 8', 2]] })
  await faireUnBon(page, { client: 'Deuxième', produits: [['marteau', 1]] })
  await faireUnBon(page, { client: 'Troisième', produits: [['fer de 10', 5]] })
}

test('internet coupé : 3 ventes gardées, puis toutes envoyées une seule fois', async ({ page }) => {
  await entrer(page, 'bio')
  await couper(page)
  await troisBons(page)
  await expect(bandeau(page)).toContainText('3 ventes à envoyer')
  expect(await lignesDuServeur(page, 'bon')).toHaveLength(0)
  // le courant coupe : on rouvre, rien n'est perdu
  await page.reload()
  await expect(bandeau(page)).toContainText('3 ventes à envoyer')
  expect((await unBon(page, 'A-3')).client).toBe('Troisième')
  await remettre(page)
  await expect.poll(async () => (await lignesDuServeur(page, 'bon')).map((l) => l.d.n)).toEqual(['A-1', 'A-2', 'A-3'])
  await expect(page.locator('#annonce')).toContainText('Internet est revenu. Envoyé : 3 ventes')
})

test('la réponse du serveur se perd : on renvoie, sans aucun doublon', async ({ page }) => {
  await entrer(page, 'bio')
  await couper(page)
  await troisBons(page)
  await page.evaluate(async () => (await import('/commun/memoire.js')).reseau.perdreLaReponse(2))
  await bandeau(page).locator('[data-a="reseau"]').click()
  // le premier envoi est arrivé, mais le téléphone croit que non : ses bons restent « à envoyer »
  await expect.poll(async () => (await lignesDuServeur(page, 'bon')).length).toBe(3)
  const synchroniser = () => page.evaluate(async () => { const { app } = await import('/logiciel/etat.js'); await app.journal.synchroniser(); return app.journal.aEnvoyer.length })
  await synchroniser()
  await expect.poll(synchroniser).toBe(0)
  const recus = await lignesDuServeur(page, 'bon')
  expect(recus.map((l) => l.d.n)).toEqual(['A-1', 'A-2', 'A-3'])
  expect(new Set(recus.map((l) => l.id)).size).toBe(3)
})

test('deux téléphones sans internet : numéros différents, stock juste au retour', async ({ context, page }) => {
  const autre = await context.newPage()
  const erreurs = surveiller(autre)
  await entrer(page, 'bio', 'A')
  await entrer(autre, 'fatou', 'B')
  const avant = await stock(page, 'gas', 'pointes:8-cm')
  await couper(page)
  await couper(autre)
  await faireUnBon(page, { client: 'Chez A', produits: [['pointe 8', 2]] })
  await faireUnBon(autre, { client: 'Chez B', produits: [['pointe 8', 3]] })
  expect(await unBon(page, 'B-1')).toBeFalsy()
  await remettre(page)
  await remettre(autre)
  await expect.poll(async () => (await unBon(page, 'B-1'))?.client).toBe('Chez B')
  await expect.poll(async () => (await unBon(autre, 'A-1'))?.client).toBe('Chez A')
  for (const [p, n] of [[page, 'A-1'], [autre, 'B-1']]) {
    await p.evaluate(async (x) => { const { app, unBon: b } = await import('/logiciel/etat.js'); const l = b(x); await app.journal.noter('paye', { n: x, mode: 'especes', montant: l.lignes.reduce((s, y) => s + y.pu * y.q, 0) }, 'clarisse'); await app.journal.noter('donne', { n: x, ou: 'gas' }, 'yacoubou') }, n)
  }
  await expect.poll(() => stock(page, 'gas', 'pointes:8-cm')).toBe(avant - 5)
  await expect.poll(() => stock(autre, 'gas', 'pointes:8-cm')).toBe(avant - 5)
  expect(erreurs).toEqual([])
})

test('une vente encaissée deux fois pendant la coupure : le patron est prévenu', async ({ context, page }) => {
  const autre = await context.newPage()
  await entrer(page, 'bio', 'A')
  await faireUnBon(page, { client: 'Payé deux fois', produits: [['pointe 8', 2]] })
  await entrer(autre, 'issa', 'B')
  await entrer(page, 'clarisse', 'A')
  await expect.poll(async () => (await unBon(autre, 'A-1'))?.client).toBe('Payé deux fois')
  for (const p of [page, autre]) {
    await p.evaluate(async () => (await import('/commun/memoire.js')).reseau.couper(true))
    await aller(p, 'bons')
    await geste(p, 'encaisser', 'A-1').click()
    await geste(p, 'paye', 'especes').click()
    await expect.poll(async () => Boolean((await unBon(p, 'A-1')).paye)).toBe(true)
  }
  for (const p of [page, autre]) await p.evaluate(async () => (await import('/commun/memoire.js')).reseau.couper(false))
  await expect.poll(async () => (await unBon(page, 'A-1')).doubles.length).toBe(1)
  await entrer(page, 'patron', 'A')
  await expect(page.locator('#vue')).toContainText('A-1 a été encaissée deux fois')
})

test('une vente annulée ici et payée là-bas pendant la coupure revient, et le patron est prévenu', async ({ context, page }) => {
  const autre = await context.newPage()
  await entrer(page, 'bio', 'A')
  await faireUnBon(page, { client: 'Annulé mais payé', produits: [['pointe 8', 2]] })
  await entrer(autre, 'issa', 'B')
  await expect.poll(async () => (await unBon(autre, 'A-1'))?.client).toBe('Annulé mais payé')
  for (const p of [page, autre]) await p.evaluate(async () => (await import('/commun/memoire.js')).reseau.couper(true))
  await aller(page, 'bons')
  await page.locator('[data-a="voir-bon"][data-id="A-1"]:visible').first().click()
  await geste(page, 'annuler-bon', 'A-1').click()
  await geste(page, 'annuler-bon-oui', 'A-1').click()
  await expect.poll(async () => Boolean((await unBon(page, 'A-1')).annule)).toBe(true)
  await aller(autre, 'bons')
  await geste(autre, 'encaisser', 'A-1').click()
  await geste(autre, 'paye', 'especes').click()
  for (const p of [page, autre]) await p.evaluate(async () => (await import('/commun/memoire.js')).reseau.couper(false))
  await expect.poll(async () => { const b = await unBon(page, 'A-1'); return [Boolean(b.annule), Boolean(b.paye)] }).toEqual([false, true])
  await entrer(page, 'patron', 'A')
  await expect(page.locator('#vue')).toContainText('A-1 a été annulée, mais le client l’a payée')
})

test('vrai mode avion : le site et le logiciel s’ouvrent, et les ventes partent au retour', async ({ browser }) => {
  // 127.0.0.1 : là, le travail hors connexion est installé comme sur le vrai site
  const context = await browser.newContext({ baseURL: 'http://127.0.0.1:4310', viewport: { width: 360, height: 740 } })
  const page = await context.newPage()
  const erreurs = surveiller(page)
  await page.goto('/')
  await page.evaluate(async () => { await navigator.serviceWorker.ready; while (!navigator.serviceWorker.controller) await new Promise((r) => setTimeout(r, 50)) })
  await context.setOffline(true)
  for (const [chemin, preuve] of [['/', '#logos svg'], ['/site/', '.entree'], ['/presentation/', '#vue section'], ['/credits.html', 'main li'], ['/logiciel/', '.personne']]) {
    await page.goto(chemin)
    await expect(page.locator(preuve).first()).toBeVisible()
  }
  await page.locator('[data-a="entrer"][data-id="bio"]').click()
  await troisBons(page)
  await expect(bandeau(page)).toContainText('3 ventes à envoyer')
  // les images du comptoir sont là aussi
  await aller(page, 'stock')
  expect(await page.evaluate(async () => { const i = document.querySelector('#liste img'); await i.decode(); return [i.naturalWidth > 50, i.currentSrc.endsWith('.webp')] })).toEqual([true, true])
  await context.setOffline(false)
  await expect(bandeau(page)).toBeEmpty()
  await expect.poll(async () => (await lignesDuServeur(page, 'bon')).map((l) => l.d.n)).toEqual(['A-1', 'A-2', 'A-3'])
  expect(erreurs).toEqual([])
  await context.close()
})
