// Ce que l'appareil garde, et comment il l'envoie. Chaque geste est une ligne de journal avec un identifiant unique :
// la renvoyer deux fois ne change rien, donc pas de doublon quand le réseau coupe au mauvais moment.
const NOM = 'demo-quincaillerie-v6'
const attendre = (demande) => new Promise((bon, rate) => { demande.onsuccess = () => bon(demande.result); demande.onerror = () => rate(demande.error) })
const finir = (tx) => new Promise((bon, rate) => { tx.oncomplete = () => bon(); tx.onabort = () => rate(tx.error); tx.onerror = () => rate(tx.error) })

let base = null
const ouvrirBase = () =>
  (base ??= (() => {
    const d = indexedDB.open(NOM, 1)
    d.onupgradeneeded = () => {
      d.result.createObjectStore('serveur', { keyPath: 'rang', autoIncrement: true }).createIndex('id', 'id', { unique: true })
      d.result.createObjectStore('journal', { keyPath: ['pour', 'id'] }).createIndex('pour', 'pour')
      d.result.createObjectStore('divers')
    }
    return attendre(d)
  })())
// « strict » : la ligne est sur le disque avant de dire « c'est bon », même si le courant coupe juste après
const transaction = async (magasins, mode = 'readonly') => (await ouvrirBase()).transaction(magasins, mode, { durability: 'strict' })

export const unique = () => {
  const o = crypto.getRandomValues(new Uint8Array(12))
  return Array.from(o, (x) => x.toString(16).padStart(2, '0')).join('')
}

/* ---------- le réseau, vrai ou coupé pour l'essai ---------- */
const CLE_COUPURE = 'demo-coupure'
let reponsesPerdues = 0
export const reseau = {
  get essai() { return sessionStorage.getItem(CLE_COUPURE) === '1' },
  couper(oui) { sessionStorage.setItem(CLE_COUPURE, oui ? '1' : '0'); dispatchEvent(new Event(oui ? 'offline' : 'online')) },
  get ouvert() { return navigator.onLine && !this.essai },
  // pour les tests : le serveur reçoit, mais sa réponse se perd en route
  perdreLaReponse(fois = 1) { reponsesPerdues = fois },
}
const passer = async () => {
  await new Promise((r) => setTimeout(r, 120))
  if (!reseau.ouvert) throw new Error('pas de réseau')
}

/* ---------- le serveur d'exemple : à remplacer par une vraie base commune, rien d'autre ne change ---------- */
const appel = 'BroadcastChannel' in window ? new BroadcastChannel(NOM) : null
export const serveur = {
  async recevoir(lignes) {
    await passer()
    const tx = await transaction(['serveur'], 'readwrite')
    const index = tx.objectStore('serveur').index('id')
    let nouvelles = 0
    for (const l of lignes) {
      if (await attendre(index.getKey(l.id))) continue
      tx.objectStore('serveur').add(l)
      nouvelles += 1
    }
    await finir(tx)
    if (nouvelles) appel?.postMessage('du nouveau')
    if (reponsesPerdues > 0) { reponsesPerdues -= 1; throw new Error('réponse perdue') }
    return lignes.map((l) => l.id)
  },
  async depuis(rang, premiereFois = false) {
    if (!premiereFois) await passer()
    const tx = await transaction(['serveur', 'divers'])
    const [lignes, jour] = await Promise.all([attendre(tx.objectStore('serveur').getAll(IDBKeyRange.lowerBound(rang, true))), attendre(tx.objectStore('divers').get('jour'))])
    return { lignes, jour }
  },
  // chaque matin, la journée d'exemple repart ; les réglages du patron restent
  async preparer(jour, exemples, aGarder) {
    const tx = await transaction(['serveur', 'divers'], 'readwrite')
    const divers = tx.objectStore('divers')
    const magasin = tx.objectStore('serveur')
    if ((await attendre(divers.get('jour'))) === jour || (await attendre(divers.get('sans-exemple')))) return finir(tx)
    for (const l of await attendre(magasin.getAll())) if (!aGarder(l)) magasin.delete(l.rang)
    exemples().forEach((l) => magasin.add(l))
    divers.put(jour, 'jour')
    return finir(tx)
  },
  async sansExemple() {
    const tx = await transaction(['divers'], 'readwrite')
    tx.objectStore('divers').put(true, 'sans-exemple')
    return finir(tx)
  },
}

/* ---------- le journal d'un appareil ---------- */
export async function ouvrirJournal(pour, quandCaChange) {
  const lire = async () => {
    const tx = await transaction(['journal', 'divers'])
    const [lignes, etat] = await Promise.all([attendre(tx.objectStore('journal').index('pour').getAll(pour)), attendre(tx.objectStore('divers').get(`appareil-${pour}`))])
    // dans l'ordre où les gestes ont été faits : ils partent aussi dans cet ordre
    return { lignes: lignes.sort((x, y) => x.t - y.t), etat: { rang: 0, jour: null, numero: 0, ...etat } }
  }
  let { lignes, etat } = await lire()
  let enCours = null

  const journal = {
    get lignes() { return lignes },
    get aEnvoyer() { return lignes.filter((l) => !l.envoye) },
    async noter(type, d, qui) {
      const tx = await transaction(['journal', 'divers'], 'readwrite')
      const garde = { rang: 0, jour: null, numero: 0, ...(await attendre(tx.objectStore('divers').get(`appareil-${pour}`))) }
      const donnees = { ...d }
      // le numéro porte la lettre de l'appareil : deux téléphones sans réseau ne font jamais le même
      if (type === 'bon') { garde.numero += 1; donnees.n = `${pour}-${garde.numero}` }
      const ligne = { id: `${pour}-${unique()}`, type, d: donnees, qui, t: Date.now() }
      tx.objectStore('journal').add({ ...ligne, pour, envoye: false })
      tx.objectStore('divers').put(garde, `appareil-${pour}`)
      await finir(tx)
      lignes.push({ ...ligne, pour, envoye: false })
      appel?.postMessage(`appareil ${pour}`)
      quandCaChange('noté')
      journal.synchroniser()
      return donnees
    },
    synchroniser() {
      return (enCours ??= echanger().finally(() => { enCours = null }))
    },
  }
  async function ranger({ lignes: nouvelles, jour }) {
    const autreJour = jour !== etat.jour
    if (!nouvelles.length && !autreJour) return false
    const toutes = autreJour && etat.rang ? (await serveur.depuis(0)).lignes : nouvelles
    const tx = await transaction(['journal', 'divers'], 'readwrite')
    const magasin = tx.objectStore('journal')
    if (autreJour) for (const l of await attendre(magasin.index('pour').getAll(pour))) if (l.envoye) magasin.delete([pour, l.id])
    let rang = etat.rang
    for (const { rang: r, ...l } of toutes) { magasin.put({ ...l, pour, envoye: true }); rang = Math.max(rang, r) }
    const garde = (await attendre(tx.objectStore('divers').get(`appareil-${pour}`))) ?? {}
    etat = { ...garde, numero: garde.numero ?? 0, rang, jour }
    tx.objectStore('divers').put(etat, `appareil-${pour}`)
    await finir(tx)
    lignes = (await lire()).lignes
    return true
  }
  async function echanger() {
    if (!reseau.ouvert) return quandCaChange('coupé')
    try {
      const partent = lignes.filter((l) => !l.envoye)
      if (partent.length) {
        const recues = new Set(await serveur.recevoir(partent.map(({ id, type, d, qui, t }) => ({ id, type, d, qui, t }))))
        const tx = await transaction(['journal'], 'readwrite')
        for (const l of partent) if (recues.has(l.id)) tx.objectStore('journal').put({ ...l, envoye: true })
        await finir(tx)
        partent.forEach((l) => { l.envoye = recues.has(l.id) })
      }
      const duNouveau = await ranger(await serveur.depuis(etat.rang))
      quandCaChange(partent.length ? 'envoyé' : duNouveau ? 'reçu' : 'à jour', partent)
      if (lignes.some((l) => !l.envoye)) setTimeout(() => journal.synchroniser(), 50)
    } catch (erreur) {
      console.warn('envoi remis à plus tard', erreur.message)
      quandCaChange('coupé')
    }
  }
  // la toute première ouverture marche aussi sans réseau, tant que le serveur d'exemple est dans ce navigateur
  if (!etat.rang) await ranger(await serveur.depuis(0, true))
  addEventListener('online', () => journal.synchroniser())
  addEventListener('offline', () => quandCaChange('coupé'))
  document.addEventListener('visibilitychange', () => { if (!document.hidden) journal.synchroniser() })
  // le réseau peut revenir sans que le téléphone le dise : on réessaie tout seul
  setInterval(() => journal.synchroniser(), 15000)
  appel?.addEventListener('message', async (e) => {
    if (e.data === `appareil ${pour}`) { lignes = (await lire()).lignes; quandCaChange('reçu') } else if (e.data === 'du nouveau') journal.synchroniser()
  })
  navigator.storage?.persist?.()
  return journal
}

// le site lit seulement les réglages de la boutique (produits, prix, mis en avant)
export async function lireReglagesDuSite() {
  try {
    const tx = await transaction(['serveur'])
    const lignes = await attendre(tx.objectStore('serveur').getAll())
    return lignes.filter((l) => ['produit', 'article', 'import', 'reglage'].includes(l.type)).sort((x, y) => x.t - y.t)
  } catch (erreur) {
    console.warn('réglages illisibles, on garde le catalogue de départ', erreur)
    return []
  }
}
export async function toutEffacer() {
  (await ouvrirBase()).close()
  base = null
  await attendre(indexedDB.deleteDatabase(NOM))
}
