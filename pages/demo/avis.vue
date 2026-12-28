<script setup lang="ts">
import type { PublicReview, Rating } from '~/types/reviews'

// Page de démonstration (hors navigation) : DummyJSON ne renvoie que
// 3 avis par produit, trop peu pour juger l'histogramme. On affiche ici
// le jeu de test de 60 avis (tests/fixtures/reviews.json).
useSeoMeta({ title: 'Démo des avis | ChampaShop', robots: 'noindex' })

// Le fichier JSON contient des adresses e-mail. Il n'est chargé que côté
// serveur : `import.meta.server` vaut false dans le build du navigateur,
// donc Vite retire cet import du JavaScript envoyé au client. Les avis
// passent par toPublicReview avant d'aller dans le payload SSR.
// À ouvrir directement (rechargement) : en navigation côté client,
// la liste serait vide.
const { data: reviews } = await useAsyncData<PublicReview[]>(
  'demo-reviews',
  async () => {
    if (!import.meta.server) return []
    const { default: fixture } = await import('~/tests/fixtures/reviews.json')
    return fixture.map(toPublicReview)
  },
  { default: () => [] },
)

const distribution = computed(() => computeRatingDistribution(reviews.value))
const selected = ref<Rating[]>([])

function onToggle(rating: Rating): void {
  selected.value = toggleRating(selected.value, rating)
}
</script>

<template>
  <section class="demo-reviews">
    <h1>Démo des avis</h1>
    <p>
      Jeu de test de {{ reviews.length }} avis
      (<code>tests/fixtures/reviews.json</code>).
    </p>

    <ReviewHistogram
      :distribution="distribution"
      :selected="selected"
      @toggle="onToggle"
    />

    <p>
      Notes sélectionnées :
      {{
        selected.length > 0
          ? selected.map(formatRatingLabel).join(', ')
          : 'aucune (tous les avis)'
      }}
    </p>
  </section>
</template>

<style scoped>
.demo-reviews {
  max-width: 40rem;
}
</style>
