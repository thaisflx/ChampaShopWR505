// Types des avis (F8).

import type { Product, Review } from './dummyjson'

// Un avis tel qu'on l'envoie au navigateur : sans l'adresse e-mail (RGPD).
// Construit par `toPublicReview` (utils/reviews.ts).
export type PublicReview = Omit<Review, 'reviewerEmail'>

// La fiche produit telle que la page la garde dans son payload SSR :
// les avis ont été nettoyés côté serveur (option `transform` de useFetch).
export type PublicProduct = Omit<Product, 'reviews'> & {
  reviews: PublicReview[]
}

// Une note entière, de 1 à 5 étoiles.
export type Rating = 1 | 2 | 3 | 4 | 5

// Ordre d'affichage : de 5★ à 1★, comme l'histogramme.
export const RATINGS: readonly Rating[] = [5, 4, 3, 2, 1]

// Valeurs du paramètre d'URL `?avis_tri=`.
export const REVIEW_SORTS = [
  'date_desc',
  'date_asc',
  'note_desc',
  'note_asc',
] as const
export type ReviewSort = (typeof REVIEW_SORTS)[number]

// Tri par défaut : les plus récents d'abord. Absent de l'URL.
export const DEFAULT_REVIEW_SORT: ReviewSort = 'date_desc'

// Une barre de l'histogramme.
export interface RatingShare {
  count: number
  percent: number // entier, la somme des 5 vaut 100 (ou 0 s'il n'y a aucun avis)
}

export type RatingDistribution = Record<Rating, RatingShare>
