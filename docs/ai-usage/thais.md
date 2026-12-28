# Suivi d'utilisation de l'IA — Thaïs

Ce document retrace l'utilisation de l'assistant IA dans le cadre du projet ChampaShopWR505.

## Semaine 1

| Date | Outil | Ce que j'ai demandé | Ce que j'ai gardé / modifié / rejeté, et pourquoi |

| --- | --- | --- | --- |

| Semaine 1 | Claude | Initialisation du projet (Nuxt, structure de base) et mise en place de la CI (workflow GitHub Actions) | Gardé la structure du workflow, mais plusieurs erreurs ont nécessité des corrections (version de Node, synchronisation du lockfile, `tsconfig.app.json`). |

| Semaine 1 | Claude | Débogage de la CI (build et tests en échec) | Résolu les échecs liés aux dépendances, à Node, à la configuration TypeScript et à la synchronisation du `package-lock.json`. |

| Semaine 1 | opencode (Mimo) | Premier développement du moteur de promotions (squelette + tests) | Gardé comme base de départ, entièrement repris et finalisé ensuite avec Claude. |

| 30/09 | Claude | Finalisation du moteur de promotions (F4, issue #15) : 4 règles métier (remise beauté, code TROYES10, plafond 25%, livraison), arrondi commercial en centimes | Gardé l'architecture en logique pure testable (`utils/promotions.ts`). 8 scénarios imposés + plafond + 3 cas limites = 12 tests Vitest, couverture 100% lignes / 95% branches. |

| 30/09 | Claude | Vérification des règles de protection des branches main/develop | Confirmé via les captures d'écran GitHub que PR obligatoire, 1 approbation, CI verte et blocage du force-push étaient bien actifs. |

| 01/10 | Claude | Tests unitaires du panier | 10 tests dans `cart.spec.ts` sur l'ajout/suppression/quantité/comptage, sans dépendance à Nuxt. |

| 01/10 | Claude | Relecture des PR de l'équipe (#22, #24, #28, #30, #31) | Vérifié chaque diff et la CI avant de commenter, jamais de commentaire inventé. Deux problèmes concrets repérés : un `Closes # 13` cassé par une espace (PR #30) et une CI rouge dès `Format check` (PR #31). |

| 01/10 | Claude | Page `/panier` + branchement du bouton "Ajouter au panier" sur la fiche produit | Converti `Product` (prix décimal DummyJSON) en `CartItem` (centimes) via `eurosToCents`/`productToCartItem`, testés. Ajouté un retour visuel temporaire ("Ajouté ✓") sur le bouton, absent au départ et repéré en testant moi-même. |

## Bilan

- L'IA a servi à proposer, expliquer et diagnostiquer ; chaque changement a été relu et validé par moi avant d'être commité.
- Les résultats annoncés (CI verte, déploiement en production) ont toujours été vérifiés concrètement.
- L'IA a surtout accéléré le débogage et la prise en main des outils (CI, tests, formatage, déploiement), ainsi que l'implémentation des fonctionnalités (promotions, panier) et la relecture des PR de l'équipe.

## Semaine 2

| 07/10 | Claude | Fonctions pures du comparateur (`parseCompareIds`, `toggleCompare`) et leurs tests | Gardé la structure en deux fonctions pures. Remplacé ma validation par `parsePositiveInt` déjà présent dans le projet pour rester cohérente avec `/produits/[id]`. Relu chaque cas de test (doublons, ordre, dépassement du max, entrées invalides). |

| 08/10 | Claude | Vérification de la sélection du comparateur (F6) par rapport au brief, puis barre de comparaison `CompareBar.vue` | Relecture : le message du 4ᵉ produit ne reprenait pas le texte imposé, et la zone `aria-live` en `display: none` risquait de ne pas être annoncée. Corrigé les deux. Barre reprise sur le modèle de « Vus récemment » (appels parallèles + `select`). Vérifié en SSR avec un cookie contenant un produit inexistant (99999) : il reste affiché et retirable, sans bloquer les autres. |

| 27/12 | Claude Code | Corriger l'alt des images des cartes produit (issue #64) et ajouter un test de non-régression | Gardé le correctif `alt=""` : l'image est redondante avec le titre dans le lien. Test : il lit le source du composant, faute de pouvoir le monter sans environnement Nuxt. J'ai vérifié qu'il échoue bien avec l'ancien `:alt`. |

| 27/12 | Claude Code | Écrire la validation des coordonnées de commande avec Zod (schéma, messages en français, liste d'erreurs, titres d'étapes) et ses tests | Gardé le schéma et les tests. Vérifié la version de Zod (v4 : `{ error }` à la place de `message`). Relu `normalizeShippingInput` : une valeur absente devient `''`, pour ne jamais afficher de message technique de Zod. Lockfile : rejeté la version réécrite par mon npm (144 lignes supprimées), régénéré avec npm 10.9.9 pour un diff minimal. |

| 27/12 | Claude Code | Écrire le tunnel de commande /commande : squelette (étapes dans l'URL, indicateur, focus sur le titre), formulaire des coordonnées accessible, étapes livraison/paiement fictif et confirmation | Gardé la structure et les attributs d'accessibilité (récapitulatif d'erreurs focalisé, aria-invalid, aria-describedby, aria-live). Gardé `resolveStep` : sans elle, le panier vidé après la commande affichait « panier vide » à la place de la confirmation. Gardé `onBeforeRouteLeave` + `reset()`, ajouté sans que je l'aie demandé : sinon une 2e commande réaffichait l'ancienne confirmation. Vérifié : aucun champ de numéro de carte (le sujet l'interdit). Le pré-remplissage ne remplit que le nom : le téléphone DummyJSON n'est pas un numéro français et échouerait à la validation. Limite notée : POST /carts/add est simulé, le numéro de commande peut être identique d'une commande à l'autre. |
| 27/12 | Claude (chat) | Planifier la répartition de la semaine 3, découper le tunnel en étapes et rédiger les prompts pour Claude Code | Gardé le découpage, mais regroupé les pièces en moins de PR par manque de temps. Relu chaque diff avant de committer. Refusé le lockfile réécrit par ma version de npm (144 lignes supprimées) : régénéré avec npm 10.9.9, qui donne un diff minimal. |
| 27/12 | Claude Code | Harmoniser le CSS du tunnel avec le thème du site, plus lisible et ergonomique | Gardé après test visuel et au clavier. Les couleurs en dur (bleu, rose) sont remplacées par les variables du thème.
| 28/12 | Claude Code | Corriger le bug des quantités invalides dans le panier et à l'étape 1 du tunnel (issue #89) | Gardé après test à la main (1,5 puis champ vidé : le produit reste et le champ revient à la quantité enregistrée). Je n'ai pas modifié updateItemQuantity, dont les tests attendent le retrait à 0 : la règle est dans isValidQuantity, appelée par le store. Un handler remet la valeur du store dans le champ, sinon « 1.5 » restait affiché. |
