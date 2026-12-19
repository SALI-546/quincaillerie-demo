import { test as base, expect } from '@playwright/test'

export { expect }
// une erreur dans la page fait échouer l'essai, même si l'écran a l'air bon
export const test = base.extend({
  page: async ({ page }, utiliser) => {
    const erreurs = surveiller(page)
    await page.addInitScript(() => { window.messages = []; window.open = (u) => { window.messages.push(String(u)); return null } })
    await utiliser(page)
    expect(erreurs).toEqual([])
  },
})
export function surveiller(page) {
  const erreurs = []
  page.on('pageerror', (e) => erreurs.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_INTERNET_DISCONNECTED/.test(m.text())) erreurs.push(m.text()) })
  return erreurs
}
export async function entrer(page, qui, appareil = 'A') {
  if (!page.url().includes(`/logiciel/?appareil=${appareil}`)) await page.goto(`/logiciel/?appareil=${appareil}`)
  await page.evaluate(() => sessionStorage.removeItem('demo-moi'))
  await page.reload()
  await page.locator(`[data-a="entrer"][data-id="${qui}"]`).click()
  await page.waitForSelector('#menu nav')
}
export const aller = async (page, ecran) => { await page.evaluate((e) => { location.hash = `#${e}` }, ecran); await page.waitForTimeout(80) }
export const geste = (page, nom, id) => page.locator(`[data-a="${nom}"]${id ? `[data-id="${id}"]` : ''}:visible`).first()
export const dernierMessage = (page) => page.evaluate(() => decodeURIComponent(window.messages.at(-1) ?? ''))
export const stock = (page, lieu, a) => page.evaluate(async ([l, x]) => (await import('/logiciel/etat.js')).caseDe(l, x).q, [lieu, a])
export const unBon = (page, n) => page.evaluate(async (x) => { const b = (await import('/logiciel/etat.js')).unBon(x); return b && JSON.parse(JSON.stringify(b)) }, n)
export const lignesDuServeur = (page, type) => page.evaluate(async (t) => (await (await import('/commun/memoire.js')).serveur.depuis(0, true)).lignes.filter((l) => l.type === t && !l.id.startsWith('EX-')), type)
// la liste se redessine un instant après la frappe : on attend la nouvelle
export async function chercher(page, texte) {
  await page.waitForSelector('#panneau', { state: 'attached' })
  await page.evaluate(() => { document.querySelector('#liste').firstElementChild.dataset.vieux = '1' })
  await page.fill('#recherche', texte)
  await expect(page.locator('#liste > [data-vieux]')).toHaveCount(0)
}
// un bon fait comme au comptoir : chercher, choisir, quantité, finir
export async function faireUnBon(page, { client = '', produits, livrer = '' }) {
  await aller(page, 'bons')
  await geste(page, 'nouveau-bon').click()
  for (const [cherche, q] of produits) {
    await chercher(page, cherche)
    await page.locator('#liste [data-a="prendre"]').first().click()
    await page.fill('#quantite', String(q))
    await page.locator('#valider-choix').click()
    await expect(page.locator('#feuille')).not.toHaveAttribute('open', '')
  }
  await geste(page, 'voir-panier').click()
  const panier = page.locator('#feuille')
  if (client) await panier.locator('.client').fill(client)
  if (livrer) { await panier.locator('#a-livrer').check(); await page.locator('#feuille .ou-livrer').fill(livrer) }
  await page.locator('#feuille [data-a="finir-panier"]').click()
}
export const largeurEnTrop = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
export const petitsBoutons = (page) => page.evaluate(() => [...document.querySelectorAll('button, a, input:not(.cache), select')].filter((x) => { const r = x.getBoundingClientRect(); const cible = x.type === 'checkbox' ? x.closest('label') ?? x : x; return r.width > 0 && cible.getBoundingClientRect().height < 43.5 }).map((x) => `${x.className || x.tagName} « ${x.textContent.trim().slice(0, 20)} » ${Math.round(x.getBoundingClientRect().height)}`))
