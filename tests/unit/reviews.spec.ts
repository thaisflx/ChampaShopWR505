import { describe, expect, it } from 'vitest'
import type { Review } from '../../types/dummyjson'
import type { PublicReview, Rating } from '../../types/reviews'
import {
  averageRating,
  buildReviewQuery,
  computeRatingDistribution,
  filterReviews,
  formatStars,
  parseReviewRatings,
  parseReviewSort,
  sortReviews,
  toPublicProduct,
  toPublicReview,
  toggleRating,
} from '../../utils/reviews'
import fixture from '../fixtures/reviews.json'

// Le jeu de test (60 avis) a la même forme que la réponse de l'API.
const fixtureReviews: Review[] = fixture

// Fabrique un avis : seuls la note et la date changent d'un test à l'autre.
function review(rating: number, date: string, name = 'Anonyme'): PublicReview {
  return { rating, comment: 'Commentaire', date, reviewerName: name }
}

const RATINGS: Rating[] = [5, 4, 3, 2, 1]
const sumOfPercents = (reviews: PublicReview[]): number => {
  const distribution = computeRatingDistribution(reviews)
  return RATINGS.reduce((sum, r) => sum + distribution[r].percent, 0)
}

describe('jeu de données de test', () => {
  it('contient au moins 50 avis, avec toutes les notes', () => {
    expect(fixtureReviews.length).toBeGreaterThanOrEqual(50)
    for (const rating of RATINGS) {
      expect(fixtureReviews.some((r) => r.rating === rating)).toBe(true)
    }
  })
})

describe('toPublicReview', () => {
  it("retire l'adresse e-mail et garde les champs affichés", () => {
    const original: Review = {
      rating: 5,
      comment: 'Parfait',
      date: '2025-03-12T08:56:21.618Z',
      reviewerName: 'Lucas Martin',
      reviewerEmail: 'lucas.martin@x.dummyjson.com',
    }
    expect(toPublicReview(original)).toEqual({
      rating: 5,
      comment: 'Parfait',
      date: '2025-03-12T08:56:21.618Z',
      reviewerName: 'Lucas Martin',
    })
  })

  it('ne laisse aucune adresse e-mail dans tout le jeu de test', () => {
    const serialized = JSON.stringify(fixtureReviews.map(toPublicReview))
    expect(serialized).not.toContain('@')
    expect(serialized).not.toContain('reviewerEmail')
  })
})

describe('toPublicProduct', () => {
  const product = { id: 1, title: 'Essence Mascara', reviews: fixtureReviews }

  it('garde les champs du produit et tous les avis', () => {
    const result = toPublicProduct(product)
    expect(result.id).toBe(1)
    expect(result.title).toBe('Essence Mascara')
    expect(result.reviews).toHaveLength(fixtureReviews.length)
  })

  it('ne laisse aucune adresse e-mail dans les données envoyées au navigateur', () => {
    // Ce qui part dans le payload SSR, c'est cet objet sérialisé en JSON.
    const payload = JSON.stringify(toPublicProduct(product))
    expect(payload).not.toContain('reviewerEmail')
    expect(payload).not.toContain('@')
  })

  it('ne modifie pas le produit d’origine', () => {
    toPublicProduct(product)
    expect(product.reviews[0]).toHaveProperty('reviewerEmail')
  })
})

describe('formatStars', () => {
  it('affiche 5 étoiles, pleines puis vides', () => {
    expect(formatStars(4)).toBe('★★★★☆')
    expect(formatStars(5)).toBe('★★★★★')
  })

  it('borne une note inattendue entre 0 et 5', () => {
    expect(formatStars(7)).toBe('★★★★★')
    expect(formatStars(-1)).toBe('☆☆☆☆☆')
    expect(formatStars(3.6)).toBe('★★★★☆')
  })
})

describe('averageRating', () => {
  it('calcule la moyenne sans arrondir', () => {
    expect(averageRating([review(5, ''), review(4, ''), review(4, '')])).toBe(
      13 / 3,
    )
  })

  it("renvoie null s'il n'y a aucun avis", () => {
    expect(averageRating([])).toBeNull()
  })
})

describe('computeRatingDistribution', () => {
  it('compte les avis par note', () => {
    const d = computeRatingDistribution([
      review(5, ''),
      review(5, ''),
      review(3, ''),
      review(1, ''),
    ])
    expect(d[5]).toEqual({ count: 2, percent: 50 })
    expect(d[4]).toEqual({ count: 0, percent: 0 })
    expect(d[3]).toEqual({ count: 1, percent: 25 })
    expect(d[2]).toEqual({ count: 0, percent: 0 })
    expect(d[1]).toEqual({ count: 1, percent: 25 })
  })

  it('totalise 100 % quand les arrondis simples donneraient 99 %', () => {
    // 3 notes à 33,33 % : arrondies chacune, on obtiendrait 33 + 33 + 33 = 99.
    const reviews = [review(5, ''), review(4, ''), review(3, '')]
    const d = computeRatingDistribution(reviews)
    expect(sumOfPercents(reviews)).toBe(100)
    // Le point manquant va à la meilleure note (restes égaux).
    expect([d[5].percent, d[4].percent, d[3].percent]).toEqual([34, 33, 33])
  })

  it('totalise 100 % quand les arrondis simples donneraient 101 %', () => {
    // 1/6 ≈ 16,67 % (×3) et 1/2 = 50 % : Math.round donnerait 17 × 3 + 50 = 101.
    const reviews = [review(5, ''), review(5, ''), review(5, '')]
    reviews.push(review(4, ''), review(3, ''), review(2, ''))
    const d = computeRatingDistribution(reviews)
    expect(sumOfPercents(reviews)).toBe(100)
    expect(d[5].percent).toBe(50)
    expect([d[4].percent, d[3].percent, d[2].percent]).toEqual([17, 17, 16])
  })

  it('donne les points manquants aux plus grands restes', () => {
    // Jeu de test : 22/17/9/7/5 avis sur 60.
    // Exacts : 36,67 / 28,33 / 15 / 11,67 / 8,33 → planchers 36/28/15/11/8 = 98.
    // Les 2 points vont aux restes de 0,67 : 5★ et 2★.
    const d = computeRatingDistribution(fixtureReviews)
    expect(RATINGS.map((r) => d[r].count)).toEqual([22, 17, 9, 7, 5])
    expect(RATINGS.map((r) => d[r].percent)).toEqual([37, 28, 15, 12, 8])
  })

  it('respecte la règle d’égalité malgré les erreurs des flottants', () => {
    // 23 avis 2★ et 17 avis 1★ sur 40 : 57,5 % et 42,5 %, restes égaux.
    // Le point manquant doit aller à la meilleure note (2★).
    // En flottants, 23/40*100 = 57,49999… : la règle était faussée (57/43).
    const reviews = [
      ...Array.from({ length: 23 }, () => review(2, '')),
      ...Array.from({ length: 17 }, () => review(1, '')),
    ]
    const d = computeRatingDistribution(reviews)
    expect([d[2].percent, d[1].percent]).toEqual([58, 42])
  })

  it('calcule 29 % exactement pour 29 avis sur 100', () => {
    // En flottants, 29/100*100 = 28,999999999999996.
    const reviews = [
      ...Array.from({ length: 29 }, () => review(5, '')),
      ...Array.from({ length: 71 }, () => review(4, '')),
    ]
    const d = computeRatingDistribution(reviews)
    expect([d[5].percent, d[4].percent]).toEqual([29, 71])
  })

  it('met tout à 0 sans avis (pas de division par zéro)', () => {
    const d = computeRatingDistribution([])
    for (const rating of RATINGS) {
      expect(d[rating]).toEqual({ count: 0, percent: 0 })
    }
  })

  it('ignore une note hors de 1 à 5', () => {
    const d = computeRatingDistribution([
      review(5, ''),
      review(0, ''),
      review(4.5, ''),
    ])
    expect(d[5]).toEqual({ count: 1, percent: 100 })
  })
})

describe('sortReviews', () => {
  const old = review(5, '2024-01-01T10:00:00.000Z', 'Ancien')
  const recent = review(5, '2025-06-01T10:00:00.000Z', 'Récent')
  const middle = review(2, '2024-09-01T10:00:00.000Z', 'Milieu')
  const reviews = [old, middle, recent]
  const names = (list: PublicReview[]): string[] =>
    list.map((r) => r.reviewerName)

  it('plus récents d’abord', () => {
    expect(names(sortReviews(reviews, 'date_desc'))).toEqual([
      'Récent',
      'Milieu',
      'Ancien',
    ])
  })

  it('plus anciens d’abord', () => {
    expect(names(sortReviews(reviews, 'date_asc'))).toEqual([
      'Ancien',
      'Milieu',
      'Récent',
    ])
  })

  it('meilleure note d’abord, et à note égale le plus récent', () => {
    expect(names(sortReviews(reviews, 'note_desc'))).toEqual([
      'Récent',
      'Ancien',
      'Milieu',
    ])
  })

  it('moins bonne note d’abord, et à note égale le plus récent', () => {
    expect(names(sortReviews(reviews, 'note_asc'))).toEqual([
      'Milieu',
      'Récent',
      'Ancien',
    ])
  })

  it('ne modifie pas le tableau d’origine', () => {
    const copy = [...reviews]
    const sorted = sortReviews(reviews, 'date_desc')
    expect(reviews).toEqual(copy)
    expect(sorted).not.toBe(reviews)
  })

  it('place une date invalide en dernier dans le tri « plus récents »', () => {
    const broken = review(5, 'pas une date', 'Cassé')
    expect(names(sortReviews([broken, old], 'date_desc'))).toEqual([
      'Ancien',
      'Cassé',
    ])
  })

  it('trie tout le jeu de test sans casser l’ordre des notes', () => {
    const sorted = sortReviews(fixtureReviews, 'note_desc')
    for (let i = 1; i < sorted.length; i++) {
      expect(sorted[i - 1]!.rating).toBeGreaterThanOrEqual(sorted[i]!.rating)
    }
  })
})

describe('filterReviews', () => {
  const reviews = [review(5, ''), review(4, ''), review(2, ''), review(5, '')]

  it('garde plusieurs notes à la fois', () => {
    expect(filterReviews(reviews, [4, 5]).map((r) => r.rating)).toEqual([
      5, 4, 5,
    ])
  })

  it('renvoie tout si aucune note n’est choisie, dans un nouveau tableau', () => {
    const result = filterReviews(reviews, [])
    expect(result).toEqual(reviews)
    expect(result).not.toBe(reviews)
  })

  it('renvoie une liste vide si aucun avis ne correspond', () => {
    expect(filterReviews(reviews, [1])).toEqual([])
  })
})

describe('parseReviewSort', () => {
  it('lit une valeur connue', () => {
    expect(parseReviewSort('note_desc')).toBe('note_desc')
  })

  it('revient au tri par défaut si la valeur est absente ou inconnue', () => {
    expect(parseReviewSort(undefined)).toBe('date_desc')
    expect(parseReviewSort('prix')).toBe('date_desc')
    expect(parseReviewSort(['date_asc', 'note_asc'])).toBe('date_asc')
  })
})

describe('parseReviewRatings', () => {
  it('lit une liste de notes, de 5 à 1', () => {
    expect(parseReviewRatings('4,5')).toEqual([5, 4])
  })

  it('ignore les valeurs invalides et les doublons', () => {
    expect(parseReviewRatings('4,abc,9,4, 2,0,3.5')).toEqual([4, 2])
  })

  it('renvoie une liste vide si le paramètre est absent', () => {
    expect(parseReviewRatings(undefined)).toEqual([])
    expect(parseReviewRatings('')).toEqual([])
  })
})

describe('toggleRating', () => {
  it('ajoute une note absente, en gardant l’ordre 5 → 1', () => {
    expect(toggleRating([5], 4)).toEqual([5, 4])
    expect(toggleRating([2], 5)).toEqual([5, 2])
  })

  it('retire une note déjà cochée', () => {
    expect(toggleRating([5, 4], 5)).toEqual([4])
  })
})

describe('buildReviewQuery', () => {
  it('écrit le tri et les notes, en gardant les autres paramètres', () => {
    expect(buildReviewQuery({ ref: 'mail' }, 'note_desc', [5, 4])).toEqual({
      ref: 'mail',
      avis_tri: 'note_desc',
      avis_notes: '5,4',
    })
  })

  it('retire les valeurs par défaut pour garder une URL propre', () => {
    expect(
      buildReviewQuery(
        { avis_tri: 'note_asc', avis_notes: '1' },
        'date_desc',
        [],
      ),
    ).toEqual({ avis_tri: undefined, avis_notes: undefined })
  })
})
