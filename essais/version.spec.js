import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { RAYONS } from '../commun/catalogue.js'
import { CLIENTS } from '../commun/clients.js'
import { avecSaListe, produits } from '../commun/produits.js'
import { empreinte } from './version.mjs'

test('tout ce qui sert sans internet est gardé, et la version est à jour (npm run version)', () => {
  const { version, ecrite, fichiers } = empreinte()
  const racine = path.resolve(import.meta.dirname, '..')
  for (const dossier of ['commun', 'logiciel', 'site', 'presentation']) for (const f of readdirSync(path.join(racine, dossier))) if (f !== 'index.html') expect(fichiers).toContain(`${dossier}/${f}`)
  expect(ecrite).toBe(version)
})

test('chaque produit et chaque rayon a sa photo, et aucune photo ne sert à rien', () => {
  const racine = path.resolve(import.meta.dirname, '../photos')
  const liste = JSON.parse(readFileSync(path.join(racine, 'liste.json'), 'utf8'))
  const voulues = new Set([...produits, ...RAYONS, ...Object.values(CLIENTS).flatMap(avecSaListe)].map((x) => x.photo).concat('fond', Object.values(CLIENTS).flatMap((c) => Object.values(c.rayons))))
  expect(liste.toSorted()).toEqual([...voulues].toSorted())
  for (const id of liste) for (const f of [`${id}.jpg`, `petites/${id}.webp`]) expect(existsSync(path.join(racine, f)), f).toBe(true)
})
