# Démo quincaillerie

Un exemple pour une quincaillerie de Parakou : on tape le nom de la boutique, et l'enseigne, le logo, le site, le logiciel et les feuilles PDF se mettent à son nom. Aucun prix n'est affiché.

- `index.html` : préparer la démo (nom, logo, couleur, rayons)
- `site/` : le site pour les clients, avec une liste à envoyer par WhatsApp
- `presentation/` : le pitch en 8 pages, au nom de la boutique
- `logiciel/` : le logiciel de la boutique (bons, caisse, stock, commandes aux fournisseurs, crédits, équipe, feuilles du jour)
- `commun/` : l'identité de la boutique, les produits et le style partagé
- `credits.html` : auteurs et licences des photos

Tout reste dans le navigateur : aucun serveur, aucune donnée envoyée. Les personnes, les ventes et les montants sont inventés.

Préparer un lien au nom d'une boutique : `?nom=Quincaillerie+La+Solidarité&quartier=Banikanni&tel=01…&logo=0&couleur=0`

Outils : jsPDF et jspdf-autotable (licence MIT), polices Barlow (licence OFL).
