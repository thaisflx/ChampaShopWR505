# Changelog

## v1.0.0 — Semaine 3

### Tunnel de commande (F9)

- Page /commande en 5 étapes (panier, connexion, coordonnées, livraison et paiement, confirmation), étape dans l'URL (?etape=N), données gardées en mémoire seulement (pas de cookie).
- Validation Zod en français des coordonnées (nom, adresse, code postal à 5 chiffres, ville, téléphone français).
- Paiement fictif (carte ou virement, aucun numéro saisi), envoi par POST /carts/add, numéro de commande de la forme CMD-n.
- Lien « Passer la commande » depuis le panier.

### Accessibilité

- Focus sur le titre et titre de page « Étape N sur 5 – … » à chaque étape, indicateur d'étapes avec aria-current, récapitulatif d'erreurs focalisé, aria-invalid et aria-describedby, région aria-live pour les erreurs réseau.
- Lien d'évitement « Aller au contenu », un seul <main> par page, aria sur le formulaire de connexion.
- Panier : images décoratives, libellés « Quantité de … » et « Retirer … du panier » explicites, mode de paiement rappelé dans le récapitulatif.
- Parcours clavier, test VoiceOver et problèmes corrigés dans docs/accessibilite.md.
- Style du tunnel aligné sur le thème du site.

### Panier

- Fusion du panier invité et du panier du compte à la connexion, avec message annoncé (#72).
- Une quantité décimale ou vide est ignorée au lieu de retirer le produit (#89).

### Avis clients (F8)

- Section « Avis clients » sur la fiche produit avec tri et filtre dans l'URL (avis_tri, avis_notes).
- Histogramme SVG accessible (un bouton par note, aria-pressed).
- Répartition en pourcentages entiers qui totalisent 100 % (plus fort reste).
- Adresse e-mail retirée des avis côté serveur.

### Qualité

- Couverture Vitest sur utils/ avec seuil sur promotions.ts.
- Test Playwright du parcours complet invité, connexion, fusion, commande, joué en CI.
- Rapports Lighthouse (docs/lighthouse/) pour l'accueil, le catalogue, la fiche produit, le comparateur et les 5 étapes du tunnel.
- README final (architecture, rôles, liens).

## v0.2.1 — Hotfix

### Corrigé

- Cartes produit : le nom du produit n'est plus lu deux fois par les lecteurs d'écran, l'image est décorative (`alt=""`) (#64).

## v0.2.0 — Semaine 2

### Comparateur (F6)

- Bouton « Comparer » sur les cartes du catalogue et la fiche produit, jusqu'à 3 produits, avec message annoncé au 4e.
- Barre de comparaison fixe avec retrait par produit et lien vers /comparer.
- Sélection conservée dans le cookie `compare` (30 jours), tolérant à un cookie corrompu.
- Page /comparer?ids=… rendue côté serveur : tableau accessible, meilleures valeurs mises en avant, filtre « différences seulement », normalisation de l'URL, bouton « Copier le lien ».
- Fonctions pures testées (parseCompareIds, toggleCompare, construction du tableau).

### Produits vus récemment (F7)

- Section « Vus récemment » sur l'accueil et la fiche produit, rendue côté serveur.
- Cookie `recently_viewed` (30 jours), 10 produits maximum, sans doublon, réparé s'il est corrompu.

### Correctifs et interface

- Navigation avec accès à la page panier et compteur d'articles (#50).
- Thème global inspiré de la maquette éditoriale.
- Lecture des identifiants numériques du cookie `compare`.

## v0.1.0 — Semaine 1

### Catalogue (F1)

- Liste paginée de 12 produits par page (image, titre, prix, note, badge de réduction).
- Recherche plein texte avec debounce de 300 ms, sans course entre réponses.
- Filtre par catégorie, tri par prix/note/titre, filtre prix min/max (stratégie client documentée dans le README).
- URL comme source de vérité (page, recherche, catégorie, tri, prix), SSR, fonctionne sans JavaScript.
- États chargement, aucun résultat, erreur réseau avec « Réessayer ».

### Fiche produit (F2)

- Galerie d'images, description, marque, note, stock, garantie, livraison.
- Gestion du stock (« Plus que X en stock », rupture de stock).
- SEO (useSeoMeta, Open Graph), 404 réelle pour un produit inexistant.

### Panier (F3)

- Ajout, suppression, modification de quantité, plafonnée au stock disponible.
- Persistance par cookie minimal (productId + quantité), sous la limite de 4 Ko.
- Page /panier avec récapitulatif, code promo, détail des remises, hydratation SSR sans flash.

### Moteur de promotions (F4)

- Fonction pure computeCart : remise beauté, code TROYES10, plafond 25 %, livraison.
- 8 scénarios d'acceptation couverts, 100 % lignes / 95 % branches sur utils/promotions.ts.

### Authentification (F5)

- Connexion DummyJSON, cookies accessToken/refreshToken, chargement SSR sans flash.
- Middleware de protection de route, rafraîchissement du token en single-flight.
- Déconnexion.

### Infrastructure

- Projet Nuxt 3 / Vue 3 / TypeScript strict, Pinia, Vitest, ESLint, Prettier.
- CI GitHub Actions (format, lint, typecheck, test, build) sur chaque PR.
- Déploiement Vercel automatique depuis main.
