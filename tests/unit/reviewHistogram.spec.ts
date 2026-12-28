import { describe, expect, it } from 'vitest'
import type { RatingDistribution } from '../../types/reviews'
import {
  buildHistogramBars,
  formatRatingLabel,
  formatShare,
} from '../../utils/reviewHistogram'

const distribution: RatingDistribution = {
  5: { count: 22, percent: 37 },
  4: { count: 17, percent: 28 },
  3: { count: 9, percent: 15 },
  2: { count: 7, percent: 12 },
  1: { count: 5, percent: 8 },
}

describe('formatRatingLabel', () => {
  it('accorde « étoile » au singulier et au pluriel', () => {
    expect(formatRatingLabel(1)).toBe('1 étoile')
    expect(formatRatingLabel(4)).toBe('4 étoiles')
  })
})

describe('formatShare', () => {
  it('affiche le nombre et le pourcentage, avec une espace insécable', () => {
    expect(formatShare(22, 37)).toBe('22 avis (37\u00a0%)')
  })
})

describe('buildHistogramBars', () => {
  it('renvoie 5 barres, de 5★ à 1★', () => {
    const bars = buildHistogramBars(distribution, [])
    expect(bars.map((bar) => bar.rating)).toEqual([5, 4, 3, 2, 1])
  })

  it('reprend le nombre et le pourcentage de chaque note', () => {
    const [five] = buildHistogramBars(distribution, [])
    expect(five).toEqual({
      rating: 5,
      count: 22,
      percent: 37,
      selected: false,
      label: '5 étoiles',
      valueText: '22 avis (37\u00a0%)',
    })
  })

  it('marque les notes sélectionnées dans le filtre', () => {
    const bars = buildHistogramBars(distribution, [4, 5])
    expect(bars.map((bar) => bar.selected)).toEqual([
      true,
      true,
      false,
      false,
      false,
    ])
  })

  it('affiche une barre vide pour une note sans avis', () => {
    const empty: RatingDistribution = {
      ...distribution,
      3: { count: 0, percent: 0 },
    }
    const three = buildHistogramBars(empty, [])[2]
    expect(three?.percent).toBe(0)
    expect(three?.valueText).toBe('0 avis (0\u00a0%)')
  })
})
