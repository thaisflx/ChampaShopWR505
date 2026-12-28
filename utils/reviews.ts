// Logique des avis produits (F8) : fonctions pures, testées dans
// tests/unit/reviews.spec.ts.

import type { Review } from '../types/dummyjson'
import {
  DEFAULT_REVIEW_SORT,
  type PublicReview,
  RATINGS,
  REVIEW_SORTS,
  type Rating,
  type RatingDistribution,
  type ReviewSort,
} from '../types/reviews'

/**
 * Retire l'adresse e-mail d'un avis (RGPD).
 * Liste blanche : on recopie seulement les champs affichés. Si l'API
 * ajoute un jour un champ sensible, il ne sera pas envoyé par accident.
 */
export function toPublicReview(review: Review): PublicReview {
  return {
    rating: review.rating,
    comment: review.comment,
    date: review.date,
    reviewerName: review.reviewerName,
  }
}

/**
 * La fiche produit sans les e-mails des avis : appliquée côté serveur,
 * avant que les données partent dans le payload SSR (pages/produits/[id].vue).
 */
export function toPublicProduct<T extends { reviews: Review[] }>(
  product: T,
): Omit<T, 'reviews'> & { reviews: PublicReview[] } {
  return { ...product, reviews: product.reviews.map(toPublicReview) }
}

/** Libellés des options de tri, dans l'ordre du menu. */
export const REVIEW_SORT_LABELS: Record<ReviewSort, string> = {
  date_desc: 'Plus récents',
  date_asc: 'Plus anciens',
  note_desc: 'Meilleure note',
  note_asc: 'Moins bonne note',
}

/**
 * 4 → « ★★★★☆ ». Note arrondie et bornée entre 0 et 5 : repeat() lève une
 * erreur sur un nombre négatif, une note inattendue ne casse pas la page.
 */
export function formatStars(rating: number): string {
  const full = Math.min(5, Math.max(0, Math.round(rating)))
  return '★'.repeat(full) + '☆'.repeat(5 - full)
}

export function isRating(value: unknown): value is Rating {
  return RATINGS.some((rating) => rating === value)
}

/**
 * Note moyenne, non arrondie (l'arrondi à 1 décimale est fait à l'affichage
 * par formatRating). null s'il n'y a aucun avis : pas de « 0 sur 5 ».
 */
export function averageRating(reviews: PublicReview[]): number | null {
  if (reviews.length === 0) return null
  const sum = reviews.reduce((total, review) => total + review.rating, 0)
  return sum / reviews.length
}

/**
 * Nombre et pourcentage d'avis pour chaque note, pour l'histogramme.
 *
 * Les pourcentages sont des entiers qui totalisent toujours 100 %
 * (méthode du plus fort reste, documentée dans le README) :
 * 1. on arrondit chaque pourcentage à l'entier inférieur ;
 * 2. il manque alors quelques points pour atteindre 100 ;
 * 3. on les donne, un par un, aux notes qui ont perdu le plus à l'arrondi
 *    (plus grande partie décimale). À égalité, la meilleure note d'abord.
 *
 * Une note hors de 1 à 5 est ignorée. Sans aucun avis : tout à 0.
 */
export function computeRatingDistribution(
  reviews: PublicReview[],
): RatingDistribution {
  const distribution: RatingDistribution = {
    1: { count: 0, percent: 0 },
    2: { count: 0, percent: 0 },
    3: { count: 0, percent: 0 },
    4: { count: 0, percent: 0 },
    5: { count: 0, percent: 0 },
  }

  for (const review of reviews) {
    if (isRating(review.rating)) distribution[review.rating].count++
  }

  const total = RATINGS.reduce(
    (sum, rating) => sum + distribution[rating].count,
    0,
  )
  if (total === 0) return distribution

  // Calcul en nombres entiers : (count * 100) / total en flottants donne
  // parfois 28,999999999999996 au lieu de 29, ce qui fausse l'arrondi et
  // l'ordre des restes. Avec Math.floor et %, tout reste exact.
  const exact = RATINGS.map((rating) => {
    const scaled = distribution[rating].count * 100
    return {
      rating,
      floor: Math.floor(scaled / total),
      remainder: scaled % total,
    }
  })
  for (const { rating, floor } of exact) {
    distribution[rating].percent = floor
  }

  const assigned = RATINGS.reduce(
    (sum, rating) => sum + distribution[rating].percent,
    0,
  )
  // RATINGS va de 5 à 1 et sort() est stable : à reste égal, la meilleure note reste devant.
  const byRemainder = [...exact].sort((a, b) => b.remainder - a.remainder)
  for (let i = 0; i < 100 - assigned; i++) {
    distribution[byRemainder[i]!.rating].percent++
  }

  return distribution
}

// Date d'un avis en millisecondes ; une date invalide compte comme la plus ancienne.
function timeOf(review: PublicReview): number {
  const time = Date.parse(review.date)
  return Number.isNaN(time) ? 0 : time
}

/**
 * Trie les avis. Renvoie un nouveau tableau : l'original n'est pas modifié
 * (sort() modifie le tableau sur place, d'où la copie avec [...reviews]).
 * Tri par note : à note égale, le plus récent passe en premier.
 */
export function sortReviews(
  reviews: PublicReview[],
  sort: ReviewSort,
): PublicReview[] {
  const byDateDesc = (a: PublicReview, b: PublicReview): number =>
    timeOf(b) - timeOf(a)

  return [...reviews].sort((a, b) => {
    switch (sort) {
      case 'date_desc':
        return byDateDesc(a, b)
      case 'date_asc':
        return timeOf(a) - timeOf(b)
      case 'note_desc':
        return b.rating - a.rating || byDateDesc(a, b)
      case 'note_asc':
        return a.rating - b.rating || byDateDesc(a, b)
    }
  })
}

/**
 * Garde les avis dont la note est dans `ratings`. Liste vide : aucun filtre.
 * Renvoie toujours un nouveau tableau, comme sortReviews.
 */
export function filterReviews(
  reviews: PublicReview[],
  ratings: number[],
): PublicReview[] {
  if (ratings.length === 0) return [...reviews]
  return reviews.filter((review) => ratings.includes(review.rating))
}

// ---------- Lecture et écriture de l'URL ----------

function isReviewSort(value: unknown): value is ReviewSort {
  return REVIEW_SORTS.some((sort) => sort === value)
}

/** `?avis_tri=note_desc` → 'note_desc'. Valeur absente ou inconnue : tri par défaut. */
export function parseReviewSort(value: unknown): ReviewSort {
  const raw = Array.isArray(value) ? value[0] : value
  return isReviewSort(raw) ? raw : DEFAULT_REVIEW_SORT
}

/**
 * `?avis_notes=4,5` → [5, 4].
 * Valeurs invalides ignorées (`4,abc,9` → [4]), sans doublon,
 * dans l'ordre de l'histogramme (5 → 1).
 */
export function parseReviewRatings(value: unknown): Rating[] {
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string') return []
  const wanted = raw.split(',').map((part) => Number(part.trim()))
  return RATINGS.filter((rating) => wanted.includes(rating))
}

/**
 * Coche ou décoche une note du filtre (clic sur une barre de l'histogramme).
 * Renvoie un nouveau tableau, trié de 5 à 1.
 */
export function toggleRating(selected: Rating[], rating: Rating): Rating[] {
  const next = selected.includes(rating)
    ? selected.filter((r) => r !== rating)
    : [...selected, rating]
  return RATINGS.filter((r) => next.includes(r))
}

export type QueryValue = string | null | undefined | (string | null)[]

/**
 * Nouvelle query d'URL avec le tri et le filtre des avis.
 * Les autres paramètres sont conservés. Les valeurs par défaut sont retirées
 * (undefined) pour garder une URL propre : /produits/1 plutôt que
 * /produits/1?avis_tri=date_desc.
 */
export function buildReviewQuery(
  current: Record<string, QueryValue>,
  sort: ReviewSort,
  ratings: Rating[],
): Record<string, QueryValue> {
  return {
    ...current,
    avis_tri: sort === DEFAULT_REVIEW_SORT ? undefined : sort,
    avis_notes: ratings.length > 0 ? ratings.join(',') : undefined,
  }
}
