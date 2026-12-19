# Démo quincaillerie

Un site et un logiciel d'exemple pour une quincaillerie à deux boutiques (quartier Gah à Parakou, et Kandi), avec la cour de la maison comme troisième lieu de stock. On tape le nom de la boutique, et tout se met à son nom.

**Tout ce qui est chiffré ici est inventé** : personnes, ventes, stock et prix. Sur le site, le seul montant affiché est le total d'un devis, marqué « Total d'exemple ». `totalExemple: false` dans `commun/reglages.js` l'enlève.

## Où est quoi

| Dossier | Rôle |
|---|---|
| `index.html` | Préparer la démo : nom, logo, couleur, boutiques, rayons |
| `site/` | Le site des clients : recherche, calculs, liste, devis sur WhatsApp |
| `logiciel/` | Le logiciel : ventes, caisse, stock, livraisons, commandes, crédits, équipe |
| `presentation/` | Le pitch en 9 pages |
| `commun/reglages.js` | **Le seul fichier à remplir avec le client** : adresses, numéros, contenances, prix, chiffres des calculs |
| `commun/catalogue.js` | Les 141 produits et leurs tailles, plus un rayon en option (pneus, batteries, huile, pièces de remorque) |
| `commun/clients.js` | Les boutiques qui ont déjà leur nom et leur logo |
| `catalogue-a-remplir.csv` | Le fichier à donner au client : une ligne par taille. Rempli, il se donne au logiciel dans « Produits et prix » |
| `logos/` | Trois logos en SVG. `logos/ina-suda/` : le logo de la Société INA SUDA Sarl (`logo.pdf` pour l'imprimeur, `logo-tampon` en une couleur, `photo-de-profil.jpg` pour WhatsApp) |
| `credits.html` | Auteurs et licences des photos |
| `essais/` | Les essais automatiques |

## La démo au nom d'un vrai client

`?chez=ina-suda` ouvre la démo avec le nom, le logo, les lieux et les rayons de la Société INA SUDA Sarl. Sans ce mot dans le lien, la démo reste neutre, pour les autres boutiques.

Ses 17 photos sont dans `photos/ina-suda/` et ne se voient que sur son lien. Elles viennent de sa page Facebook, comme les marques et les tailles : il doit tout confirmer. Les autres produits gardent les photos de la démo, en attendant son catalogue.

Les vrais renseignements s'écrivent dans `commun/clients.js`, pas dans `commun/reglages.js`. Après un changement, augmenter `edition`, sinon un téléphone qui a déjà ouvert le lien garde l'ancien. Ce qui manque encore : numéros, heures, adresse de Kandi, position Google Maps.

## Travailler dessus

```
npm install
npm run ouvrir     # http://localhost:4310
npm run lint
npm test
npm run version    # avant chaque mise en ligne
```

Aucune compilation : le navigateur lit les fichiers tels quels. Sur `localhost`, rien n'est gardé hors connexion, pour voir ses changements. Sur `127.0.0.1` et en ligne, le travail hors connexion est actif.

`npm run version` écrit dans `sw.js` une empreinte des fichiers. Si on l'oublie, les téléphones gardent l'ancienne version ; un essai le signale.

À l'écran on dit « vente », jamais « bon » : le mot n'est pas clair pour tout le monde. Dans le code, une vente s'appelle encore `bon`. Sur le papier on écrit « Reçu » quand c'est payé, jamais « facture », qui est au Bénin un papier officiel des impôts.

## Le devis d'un chantier

Un ferrailleur, un carreleur, un plombier, un électricien, un peintre ou un soudeur prépare l'achat d'un client. Trois portes sur le site :

1. **J'ai déjà la liste** : il écrit « 20 fer de 10 », « 5 kg pointe 8 »… `commun/liste.js` reconnaît les produits de la boutique. Une ligne pas reconnue n'est pas perdue : elle part dans « À demander aussi ».
2. **Je n'ai pas de liste** : il donne les mesures, métier par métier, et tout va dans la même liste.
3. **J'ai un plan** : il l'envoie en photo sur WhatsApp. Le logiciel ne lit pas les plans.

La demande arrive dans le logiciel. La boutique voit ce qu'elle a en stock, met ses prix et répond sur WhatsApp. Un devis ne réserve pas la marchandise.

**Payer petit à petit** : chaque somme reçue est notée, avec son reçu et le reste à payer. Après la première somme, les prix ne bougent plus.

## Le patron change sa liste tout seul

Dans « Produits et prix », ou depuis « Réglages » : changer un prix, ajouter un produit (nom, rayon, tailles, photo prise au téléphone), ajouter ou enlever une taille, ne plus vendre un produit. Chaque changement est écrit dans « Qui a fait quoi ».

Seul le patron a ce droit au début. Dans « Équipe », il peut le donner à quelqu'un : « Changer les prix et ajouter des produits ».

## Le travail sans internet

Le logiciel ne garde pas un état, il garde **un journal** : chaque geste (écrire une vente, recevoir l'argent, donner la marchandise, compter) est une ligne avec un identifiant unique. Le stock, la caisse et les crédits se recalculent en relisant les lignes.

1. Le geste est d'abord écrit dans le téléphone (IndexedDB), puis envoyé.
2. Sans réseau, il attend. Le bandeau dit combien de ventes restent à envoyer.
3. Au retour du réseau, tout part. Si la réponse se perd, on renvoie : le serveur reconnaît l'identifiant et ne compte rien deux fois.
4. Le numéro de la vente porte la lettre de l'appareil (`A-12`, `B-7`) : deux téléphones coupés ne font jamais le même.

Pourquoi ces choix, avec la documentation officielle :

- **IndexedDB plutôt que localStorage** : localStorage est limité à 5 Mio et n'a pas de transaction. <https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria>
- **`durability: "strict"`** : la ligne est sur le disque avant de dire « c'est bon », même si le courant coupe. <https://developer.mozilla.org/en-US/docs/Web/API/IDBTransaction/durability>
- **On réessaie toutes les 15 secondes**, car `navigator.onLine` peut dire « en ligne » sans vrai réseau. <https://developer.mozilla.org/en-US/docs/Web/API/Navigator/onLine>
- **Un service worker** garde les pages et les photos. <https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers>
- **`navigator.storage.persist()`** demande au navigateur de ne pas effacer ces données. <https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist>
- **Google Maps par un lien**, sans carte dans la page : rien à payer, rien à charger. <https://developers.google.com/maps/documentation/urls/get-started>

## Ce que cette démo ne fait pas

- **Le serveur est simulé dans le navigateur.** Deux onglets (`logiciel/` et `logiciel/?appareil=B`) jouent deux téléphones ; deux vrais téléphones ne se voient pas. Pour la vraie version, seul l'objet `serveur` de `commun/memoire.js` est à remplacer par une base commune.
- **Pas de code secret** : on choisit son nom. La vraie version en aura un par personne.
- **Pendant une coupure, deux téléphones ne voient pas les gestes l'un de l'autre.** Une vente peut donc être encaissée deux fois, ou annulée d'un côté et payée de l'autre ; le logiciel le signale au patron au retour du réseau, il ne peut pas l'empêcher.
- **Un navigateur peut effacer ses données** si le téléphone est plein ou si on vide son historique. Ce qui n'est pas encore envoyé serait perdu.
- **Les calculs (fer, toit, carreaux, plomberie, électricité, peinture, clôture) sont des estimations.** Leurs chiffres sont à valider avec le client et des gens du métier : ferrailleur, carreleur, plombier, électricien.

## À demander au client

1. Combien de feuilles dans un paquet de tôles, selon l'épaisseur ?
2. Combien de barres dans une botte, pour chaque diamètre ?
3. Combien de kilos dans un carton de pointes ?
4. La tôle bac se vend à la feuille ou au mètre ?
5. Le prix de gros est pour tout le monde, ou seulement pour les revendeurs ?
6. La cour sert à quelle boutique ? Quels produits y sont ?
7. Qui encaisse dans chaque boutique ?
8. Le numéro WhatsApp, l'adresse et les heures de chaque boutique.
9. « Fer torsadé » et « fer à béton » : deux produits ou le même ?
10. Quels produits mettre dans « Les plus demandés » ?
11. Les chiffres des calculs, avec un ferrailleur, un carreleur, un plombier et un électricien.
12. Les vrais prix. Le client doit-il voir le total sur le site, ou seulement après la réponse de la boutique ?
13. Il accepte qu'on paie petit à petit ? La marchandise sort au début, ou quand tout est payé ?
14. Si le fer augmente pendant ce temps, le premier prix est-il gardé ?
15. Un devis est bon pendant combien de jours ?
16. Un client rapporte de la marchandise : on rend l'argent, ou on échange ?
17. Les petites dépenses de la journée sortent-elles de la caisse ?

## Les anciens liens

Un lien déjà envoyé (`?nom=…&quartier=…&tel=…`) ouvre une démo à une seule boutique, comme avant. Les nouveaux liens portent `b1`, `t1`, `a1`, `h1`, `c1` (nom, numéro, adresse, heures, carte) et les mêmes avec `2`.

Outils : jsPDF et jspdf-autotable (licence MIT), polices Barlow (licence OFL).
