<script setup lang="ts">
import {
  DEFAULT_REVIEW_SORT,
  REVIEW_SORTS,
  type PublicReview,
  type Rating,
  type ReviewSort,
} from '~/types/reviews'

// Section « Avis clients » (F8).
// Le tri et le filtre vivent dans l'URL (?avis_tri=…&avis_notes=…) :
// on les lit avec useRoute, on les change avec router.replace.
// Les avis sont déjà chargés avec le produit : trier et filtrer se fait
// en mémoire, sans aucun nouvel appel réseau.

const props = defineProps<{
  reviews: PublicReview[]
}>()

const route = useRoute()
const router = useRouter()

const sort = computed(() => parseReviewSort(route.query.avis_tri))
const selectedRatings = computed(() =>
  parseReviewRatings(route.query.avis_notes),
)

const distribution = computed(() => computeRatingDistribution(props.reviews))
const average = computed(() => averageRating(props.reviews))
const displayed = computed(() =>
  sortReviews(filterReviews(props.reviews, selectedRatings.value), sort.value),
)
const hasActiveChoice = computed(
  () => selectedRatings.value.length > 0 || sort.value !== DEFAULT_REVIEW_SORT,
)

// Texte lu par les lecteurs d'écran après chaque tri ou filtre.
const statusText = computed(
  () =>
    `${displayed.value.length} avis affichés sur ${props.reviews.length}, ` +
    `tri : ${REVIEW_SORT_LABELS[sort.value].toLowerCase()}.`,
)

// replace et pas push : chaque clic de filtre ne crée pas une entrée
// d'historique, le bouton Précédent ramène à la page d'avant.
// La page n'est pas recréée (sa clé est route.path), donc rien n'est
// rechargé et la position de défilement est conservée.
function updateUrl(nextSort: ReviewSort, nextRatings: Rating[]): void {
  router.replace({
    query: buildReviewQuery(route.query, nextSort, nextRatings),
  })
}

function onSortChange(event: Event): void {
  const value = (event.target as HTMLSelectElement).value
  updateUrl(parseReviewSort(value), selectedRatings.value)
}

function onToggleRating(rating: Rating): void {
  updateUrl(sort.value, toggleRating(selectedRatings.value, rating))
}

function reset(): void {
  updateUrl(DEFAULT_REVIEW_SORT, [])
}

const titleId = useId()
const sortId = useId()
</script>

<template>
  <section class="reviews" :aria-labelledby="titleId">
    <h2 :id="titleId">Avis clients</h2>

    <p v-if="reviews.length === 0">Aucun avis pour ce produit.</p>

    <template v-else>
      <p class="reviews__average">
        <span class="reviews__score">{{ formatRating(average ?? 0) }}</span>
        sur 5 · {{ reviews.length }} avis
      </p>

      <ReviewHistogram
        :distribution="distribution"
        :selected="selectedRatings"
        @toggle="onToggleRating"
      />

      <div class="reviews__controls">
        <div class="reviews__sort">
          <label :for="sortId">Trier les avis</label>
          <select :id="sortId" :value="sort" @change="onSortChange">
            <option
              v-for="option in REVIEW_SORTS"
              :key="option"
              :value="option"
            >
              {{ REVIEW_SORT_LABELS[option] }}
            </option>
          </select>
        </div>

        <button type="button" :disabled="!hasActiveChoice" @click="reset">
          Réinitialiser
        </button>
      </div>

      <p class="reviews__status" role="status">{{ statusText }}</p>

      <p v-if="displayed.length === 0" class="reviews__empty">
        Aucun avis ne correspond aux notes sélectionnées ({{
          selectedRatings.map(formatRatingLabel).join(', ')
        }}). Choisissez d'autres notes ou réinitialisez le filtre.
      </p>

      <ul v-else class="reviews__list">
        <li
          v-for="review in displayed"
          :key="`${review.date}-${review.reviewerName}-${review.rating}`"
          class="reviews__item"
        >
          <p class="reviews__meta">
            <strong>{{ review.reviewerName }}</strong>
            <span class="reviews__stars" aria-hidden="true">
              {{ formatStars(review.rating) }}
            </span>
            <span class="visually-hidden">
              Note : {{ review.rating }} sur 5.
            </span>
            <time :datetime="review.date">
              {{ formatReviewDate(review.date) }}
            </time>
          </p>
          <p class="reviews__comment">{{ review.comment }}</p>
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.reviews {
  margin-top: 3rem;
  padding-top: 2rem;
  border-top: 1px solid var(--line);
}

.reviews__average {
  margin: 0 0 1.5rem;
}

.reviews__score {
  font-size: 2rem;
  font-weight: 500;
}

.reviews__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 1rem 2rem;
  margin: 1.5rem 0 1rem;
}

.reviews__sort {
  display: grid;
  gap: 0.25rem;
}

.reviews__status {
  margin: 0 0 1rem;
  color: var(--muted);
  font-size: 0.875rem;
}

.reviews__list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.reviews__item {
  padding: 1rem 0;
  border-bottom: 1px solid var(--line);
}

.reviews__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
  margin: 0 0 0.5rem;
}

.reviews__stars {
  letter-spacing: 0.1em;
}

.reviews__meta time {
  color: var(--muted);
}

.reviews__comment {
  margin: 0;
}
</style>
