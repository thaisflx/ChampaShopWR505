# ChampaShop

Vitrine en ligne de la boutique fictive **ChampaShop** : catalogue, fiche produit avec avis clients, comparateur, produits vus récemment, panier avec moteur de promotions, authentification et tunnel de commande accessible. Projet fil rouge du cours de développement front avancé (WR505), construit sur trois semaines par itérations.

## Liens

- **Site déployé** : https://champa-shop-wr-505.vercel.app
- **Dépôt** : https://github.com/thaisflx/ChampaShopWR505
- **API** : [DummyJSON](https://dummyjson.com) (produits, authentification, paniers)
- **Rapports Lighthouse** (mode mobile) : [`docs/lighthouse/`](docs/lighthouse/). Ce sont des fichiers HTML : les télécharger puis les ouvrir dans un navigateur.
- **Compte rendu d'accessibilité** : [`docs/accessibilite.md`](docs/accessibilite.md)
- **Historique des versions** : [`CHANGELOG.md`](CHANGELOG.md)
- **Usage de l'IA** : [`docs/ai-usage/`](docs/ai-usage/)
- **Démonstration des avis** (jeu de test de 60 avis) : `/demo/avis`, hors navigation

## Stack

| Outil                             | Rôle                                  |
| --------------------------------- | ------------------------------------- |
| Nuxt 3 / Vue 3 (`<script setup>`) | Framework, rendu côté serveur (SSR)   |
| TypeScript (mode strict)          | Typage, vérifié par `nuxi typecheck`  |
| Pinia                             | Gestion d'état (panier, utilisateur)  |
| Zod                               | Validation typée des formulaires      |
| Vitest + `@vitest/coverage-v8`    | Tests unitaires et couverture         |
| Playwright                        | Tests de bout en bout (navigateur)    |
| ESLint (`@nuxt/eslint`)           | Qualité du code, `any` interdit       |
| Prettier                          | Formatage automatique                 |
| GitHub Actions                    | Intégration continue sur chaque PR    |
| Vercel                            | Déploiement automatique depuis `main` |

## Installation

Prérequis : **Node.js 22** et **npm 10**.

```bash
git clone https://github.com/thaisflx/ChampaShopWR505.git
cd ChampaShopWR505
npm ci
npm run dev
```

Le site est alors disponible sur http://localhost:3000.

> Utilisez `npm ci` et non `npm install` : `npm ci` installe exactement les versions du `package-lock.json` sans le modifier, comme la CI.

## Scripts

| Commande                | Rôle                                            |
| ----------------------- | ----------------------------------------------- |
| `npm run dev`           | Serveur de développement                        |
| `npm run build`         | Build de production                             |
| `npm run preview`       | Prévisualisation du build de production         |
| `npm run lint`          | Analyse ESLint                                  |
| `npm run format`        | Formate tout le projet avec Prettier            |
| `npm run format:check`  | Vérifie le formatage sans modifier les fichiers |
| `npm run typecheck`     | Vérification des types TypeScript               |
| `npm run test`          | Tests unitaires Vitest                          |
| `npm run test:coverage` | Tests avec rapport de couverture                |
| `npm run test:e2e`      | Tests Playwright (après `npm run build`)        |

Avant d'ouvrir une PR, lancez les mêmes vérifications que la CI :

```bash
npm run format:check && npm run lint && npm run typecheck && npm run test
```

## Architecture

```
pages/          Pages (routage par fichiers) : catalogue, fiche produit, comparateur,
                panier, connexion, compte, commande, démo des avis
components/     Composants d'affichage (cartes produit, histogramme, tableau comparatif…)
composables/    useApi (appels authentifiés), useAuth (connexion, déconnexion)
stores/         Stores Pinia : auth, panier, comparateur, vus récemment, tunnel de commande
middleware/     auth : redirige vers /connexion?redirect=… si l'utilisateur n'est pas connecté
plugins/        auth.server : charge l'utilisateur avant le rendu serveur
utils/          Logique métier en fonctions pures (promotions, catalogue, avis, panier…)
types/          Types TypeScript : réponses DummyJSON, avis, tunnel de commande
tests/unit/     Tests Vitest des fonctions de utils/
tests/e2e/      Tests Playwright sur le build de production
tests/fixtures/ Jeu de données de test (60 avis)
docs/           Accessibilité, rapports Lighthouse, usage de l'IA
```

Principes :

- **Logique dans `utils/`, affichage dans les composants.** Les règles métier (prix, promotions, tri, filtres, répartition des notes, fusion des paniers, validation) sont des fonctions pures TypeScript, indépendantes de Vue, donc testées avec Vitest sans monter de composant.
- **Rendu côté serveur (SSR).** Les pages chargent leurs données avec `useFetch` ou `useAsyncData` : le HTML arrive complet, lisible sans JavaScript et par les moteurs de recherche.
- **L'URL comme source de vérité** pour tout ce qui doit pouvoir se partager ou survivre à un rechargement : page, recherche, filtres et tri du catalogue, produits comparés, tri et filtre des avis, étape du tunnel.
- **Cookies plutôt que `localStorage`** pour le panier, le comparateur, les produits vus récemment et les jetons d'authentification : le serveur peut les lire, donc le premier rendu est déjà correct. Les données du tunnel de commande (adresse, téléphone) restent en mémoire uniquement.

## Conventions Git (GitFlow)

### Branches

| Branche               | Créée depuis | Mergée dans        | Règle                                                                        |
| --------------------- | ------------ | ------------------ | ---------------------------------------------------------------------------- |
| `main`                | —            | —                  | Production, protégée. Merge uniquement depuis `release/*` ou `hotfix/*`      |
| `develop`             | `main`       | —                  | Intégration, protégée, branche par défaut. Merge uniquement par PR approuvée |
| `feature/<n°>-<desc>` | `develop`    | `develop`          | Une issue = une branche = une PR. Ex. : `feature/14-filtres-url`             |
| `release/vX.Y.Z`      | `develop`    | `main` + `develop` | Gel des fonctionnalités : corrections, version, CHANGELOG. Tag annoté        |
| `hotfix/<desc>`       | `main`       | `main` + `develop` | Correction urgente de production, incrémente le patch                        |

Le numéro dans le nom d'une branche `feature/` est celui de l'**issue GitHub** correspondante.

### Commits

Format [Conventional Commits](https://www.conventionalcommits.org/fr/) :

- `feat:` nouvelle fonctionnalité
- `fix:` correction de bug
- `refactor:` réécriture sans changement de comportement
- `test:` ajout ou modification de tests
- `docs:` documentation
- `chore:` configuration, outillage, maintenance

### Workflow

1. Chaque fonctionnalité a une **issue** assignée à une seule personne, avec des critères d'acceptation, un label et la milestone de la semaine.
2. Créer la branche depuis `develop` à jour :

   ```bash
   git checkout develop
   git pull origin develop
   git checkout -b feature/<n°>-<desc>
   ```

3. Ouvrir la PR vers `develop` en remplissant le template (`Closes #<n°>`). La CI doit être verte.
4. Au moins **une review approuvée** d'un coéquipier, avec des commentaires argumentés.
5. Merge avec **« Create a merge commit »** (équivalent de `--no-ff`) pour garder la trace de la branche, puis suppression de la branche.
6. En fin de semaine : branche `release/vX.Y.Z`, merge dans `main` et `develop`, tag et GitHub Release.

### Labels

`feature`, `bug`, `bug-prod`, `a11y`, `test`, `docs`

## Intégration continue

Le workflow `.github/workflows/ci.yml` s'exécute sur chaque PR et chaque push vers `develop` et `main` :

1. Installation (`npm ci`) et préparation Nuxt
2. Vérification du formatage (Prettier)
3. Lint (ESLint)
4. Typecheck
5. Tests avec couverture (seuil bloquant de 90 % sur `utils/promotions.ts`)
6. Build

Un second job, `e2e (Playwright)`, construit le site et lance les tests de bout en bout sur le build de production (`node .output/server/index.mjs`) : parcours invité → connexion → fusion du panier → commande, erreur de connexion, avis sans adresse e-mail dans le HTML.

Une PR ne peut pas être mergée si une étape échoue.

## Équipe et répartition

| Membre    | Semaine 1                                                               | Semaine 2                                                                                          | Semaine 3 (trinôme)                                                                                                                                                    |
| --------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Houroiti  | F1 Catalogue (pagination, états, recherche, filtres, tri, prix)         | F6 Page `/comparer` (URL source de vérité, tableau accessible, meilleures valeurs, copier le lien) | Étudiant A : F8 Avis (tri, filtre, répartition à 100 %, histogramme SVG, section sur la fiche produit, aucun e-mail dans le HTML), tests Vitest et Playwright des avis |
| Thaïs     | F3 Panier, F4 Moteur de promotions, mise en place du projet et de la CI | F6 Sélection du comparateur (bouton, barre, cookie `compare`), release v0.2.0                      | Étudiante B : F9 Tunnel de commande (validation Zod, 5 étapes, accessibilité des formulaires, `docs/accessibilite.md`), hotfix v0.2.1, release v1.0.0                  |
| Sherazade | F2 Fiche produit, F5 Authentification DummyJSON                         | F7 Vus récemment, thème global du site                                                             | Étudiante C : fusion du panier à la connexion, tests Playwright et job CI, rapports Lighthouse, couverture Vitest sur `utils/`                                         |

Chaque PR a été relue et approuvée par au moins un autre membre avant son merge.

## Choix techniques

### Filtre prix min/max

**Problème.** DummyJSON ne propose aucun filtre par prix : `/products`, `/products/search` et `/products/category/<slug>` ne connaissent que `limit`, `skip`, `select`, `sortBy` et `order`. L'API ne sait pas non plus combiner une recherche et une catégorie.

**Stratégie retenue : deux modes, choisis par `buildCatalogRequest` (`utils/catalog.ts`).**

- **Mode `server`** (cas courant : aucun filtre, recherche seule ou catégorie seule) : l'API filtre, trie et pagine elle-même. On demande uniquement la page affichée (`limit=12&skip=…`).
- **Mode `client`** (fourchette de prix, ou recherche + catégorie) : on fait **un seul appel** à l'endpoint le plus restrictif possible (`/products/search` s'il y a une recherche, sinon `/products/category/<slug>`, sinon `/products`) avec `limit=0` pour obtenir **tous** les candidats, déjà triés par l'API grâce à `sortBy` / `order`. La fonction pure `paginateLocally` garde ensuite ceux qui respectent la catégorie et le prix, recalcule le total et découpe la page de 12.

**Appels.** Un seul appel par changement de filtre, quel que soit le mode. Le filtrage est fait dans l'option `transform` de `useFetch`, qui s'exécute là où la requête a lieu : **sur le serveur** au premier rendu. Le serveur reçoit tous les candidats, mais **seuls les 12 produits de la page** sont envoyés au navigateur dans le HTML et le payload. Le rendu reste SSR, et l'URL (`?minPrice=…&maxPrice=…`) reproduit exactement la même vue.

**Performance.** Le catalogue compte 194 produits. Grâce à `select`, on ne télécharge que 7 champs par produit (dont l'URL de la miniature) : la réponse complète reste de l'ordre de quelques dizaines de ko. Partir de l'endpoint le plus restrictif (catégorie ou recherche) réduit encore ce volume.

**Pagination.** Le total et le nombre de pages sont calculés **après** le filtrage : chaque page contient bien 12 produits (sauf la dernière) et « Page X sur Y » est exact.

**Alternatives écartées.**

- _Filtrer seulement la page renvoyée par l'API_ : un appel léger, mais des pages incomplètes (voire vides alors qu'il existe des résultats plus loin) et un total faux.
- _Charger les pages une par une jusqu'à en avoir 12 qui correspondent_ : plusieurs appels successifs, donc plus lent, et le total reste inconnu, ce qui rend la pagination impossible à afficher.
- _Tout charger une fois dans le navigateur et tout filtrer côté client_ : perd le rendu côté serveur et envoie tout le catalogue au navigateur à chaque visite.

**Limite.** Cette stratégie suppose un catalogue de taille modeste. Avec des dizaines de milliers de produits, il faudrait un filtre prix côté serveur : une route serveur Nuxt (`server/api/`) qui mettrait en cache le catalogue, ou une API qui supporte le filtre.

### Avis : pourcentages qui totalisent 100 %

L'histogramme des avis affiche un pourcentage entier par note. En arrondissant chaque pourcentage séparément, la somme peut donner 99 % ou 101 % (trois notes à 33,33 % donnent 33 + 33 + 33 = 99).

`computeRatingDistribution` (`utils/reviews.ts`) utilise la **méthode du plus fort reste** :

1. chaque pourcentage est arrondi à l'entier inférieur ;
2. on calcule combien de points manquent pour atteindre 100 ;
3. ces points sont donnés un par un aux notes dont la partie décimale perdue est la plus grande. À égalité, la meilleure note passe en premier, pour un résultat toujours identique.

Exemple avec le jeu de test (`tests/fixtures/reviews.json`, 60 avis) : 36,67 / 28,33 / 15 / 11,67 / 8,33 donnent 36 / 28 / 15 / 11 / 8 = 98 %. Les deux points manquants vont aux restes de 0,67 (5★ et 2★), soit 37 / 28 / 15 / 12 / 8 = 100 %. Sans aucun avis, tous les pourcentages valent 0.

### Avis : aucune adresse e-mail dans le HTML

DummyJSON renvoie l'adresse e-mail des auteurs d'avis. La masquer dans le template ne suffit pas : avec le SSR, les données chargées par `useAsyncData` sont aussi recopiées dans le HTML (le payload qui sert à l'hydratation). La fiche produit passe donc par `toPublicProduct` **dans la fonction de chargement**, qui tourne côté serveur au premier affichage : l'adresse n'entre jamais dans le payload. `toPublicReview` recopie une liste blanche de champs plutôt que de supprimer `reviewerEmail`, pour qu'un futur champ sensible ne fuite pas par accident. Un test Playwright vérifie que le HTML de `/produits/1` ne contient aucune adresse.

Limite : lors d'une navigation côté client (depuis le catalogue), c'est le navigateur qui interroge DummyJSON et reçoit sa réponse brute. Seul un proxy côté serveur (`server/api/`) l'éviterait ; nous ne l'avons pas fait, car il active les routes typées de Nitro et casse le typage générique de `$fetch<T>` dans `useApi`.

### Avis : tri et filtre dans l'URL, sans appel réseau

Le tri et le filtre sont lus dans l'URL (`?avis_tri=note_desc&avis_notes=4,5`) et modifiés avec `router.replace` : un lien partagé garde la sélection, et chaque clic ne crée pas d'entrée d'historique. Les avis sont déjà chargés avec le produit, donc trier et filtrer se fait en mémoire. La clé de la page produit est `route.path` (et non `route.fullPath`, qui contient la query) : changer `?avis_tri=` ne recrée pas la page, ce qui évite un nouvel appel à l'API et le retour en haut de page.

La page `/demo/avis` (hors navigation) affiche la même section avec le jeu de test de 60 avis, chargé uniquement côté serveur.

## Limites connues

Le numéro de commande peut se répéter d'une commande à l'autre : POST /carts/add est simulé par DummyJSON et ne stocke rien.

## Utilisation de l'IA

L'usage de l'IA est autorisé et documenté par chaque membre dans `docs/ai-usage/<prenom>.md`.
