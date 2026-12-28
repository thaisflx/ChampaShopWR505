// Données d'affichage de l'histogramme des avis (F8), calculées par une
// fonction pure pour être testées sans monter le composant.

import { RATINGS, type Rating, type RatingDistribution } from '../types/reviews'

export interface HistogramBar {
  rating: Rating
  count: number
  percent: number // entier de 0 à 100 : c'est aussi la largeur de la barre
  selected: boolean // la note est dans le filtre → aria-pressed="true"
  label: string // « 5 étoiles », « 1 étoile »
  valueText: string // « 22 avis (37 %) »
}

/** « 1 étoile », « 4 étoiles ». */
export function formatRatingLabel(rating: Rating): string {
  return `${rating} ${rating > 1 ? 'étoiles' : 'étoile'}`
}

/**
 * « 22 avis (37 %) ». Espace insécable avant « % » (typographie française) :
 * le nombre et son signe ne sont jamais séparés par un retour à la ligne.
 */
export function formatShare(count: number, percent: number): string {
  return `${count} avis (${percent}\u00a0%)`
}

/** Les 5 barres, de 5★ à 1★, prêtes à afficher. */
export function buildHistogramBars(
  distribution: RatingDistribution,
  selected: readonly Rating[],
): HistogramBar[] {
  return RATINGS.map((rating) => {
    const { count, percent } = distribution[rating]
    return {
      rating,
      count,
      percent,
      selected: selected.includes(rating),
      label: formatRatingLabel(rating),
      valueText: formatShare(count, percent),
    }
  })
}
