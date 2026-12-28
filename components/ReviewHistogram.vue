<script setup lang="ts">
import type { Rating, RatingDistribution } from '~/types/reviews'

// Histogramme des notes en SVG « fait main ».
// Chaque ligne est un vrai <button> : focus clavier, Entrée/Espace,
// et aria-pressed pour dire si la note est dans le filtre.
// Un <button> ne peut pas vivre à l'intérieur d'un <svg> : chaque bouton
// contient donc son propre petit SVG (la barre), décoratif, car le texte
// du bouton donne déjà les valeurs (« liste accessible des valeurs »).

const props = defineProps<{
  distribution: RatingDistribution
  selected: Rating[]
}>()

const emit = defineEmits<{
  toggle: [rating: Rating]
}>()

const bars = computed(() =>
  buildHistogramBars(props.distribution, props.selected),
)

// Un id unique par instance, au cas où le composant serait affiché deux fois.
const titleId = useId()
</script>

<template>
  <figure class="review-histogram">
    <figcaption :id="titleId" class="review-histogram__title">
      Répartition des notes
    </figcaption>

    <ul class="review-histogram__list" :aria-labelledby="titleId">
      <li v-for="bar in bars" :key="bar.rating">
        <button
          type="button"
          class="review-histogram__button"
          :aria-pressed="bar.selected ? 'true' : 'false'"
          @click="emit('toggle', bar.rating)"
        >
          <span class="review-histogram__label">{{ bar.label }}</span>
          <!--
            viewBox de 0 à 100 : la largeur de la barre EST le pourcentage.
            preserveAspectRatio="none" : la barre s'étire sur toute la
            largeur disponible, sans largeur fixe en pixels (responsive).
          -->
          <svg
            class="review-histogram__bar"
            viewBox="0 0 100 10"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <rect class="review-histogram__track" width="100" height="10" />
            <rect
              class="review-histogram__fill"
              :width="bar.percent"
              height="10"
            />
          </svg>
          <span class="review-histogram__value">{{ bar.valueText }}</span>
        </button>
      </li>
    </ul>
  </figure>
</template>

<!--
  Pas « scoped » : les styles globaux des boutons sont préfixés par #__nuxt
  (assets/css/style.css). Pour passer devant, nos sélecteurs le sont aussi.
  Les couleurs viennent de currentColor : la barre prend la couleur du
  texte, donc elle reste lisible en thème clair comme sombre.
-->
<style>
#__nuxt .review-histogram {
  margin: 0;
}

#__nuxt .review-histogram__title {
  margin-bottom: 0.75rem;
  font-weight: 600;
}

#__nuxt .review-histogram__list {
  display: grid;
  gap: 0.25rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

#__nuxt .review-histogram__button {
  display: grid;
  grid-template-columns: 5.5rem 1fr 7.5rem;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid transparent;
  background: transparent;
  color: var(--ink);
  font-size: 0.875rem;
  letter-spacing: normal;
  text-align: left;
  text-transform: none;
}

#__nuxt .review-histogram__button:hover:not(:disabled) {
  border-color: var(--ink);
  background: transparent;
  color: var(--ink);
}

/* Note sélectionnée : couleurs inversées, pas seulement une teinte. */
#__nuxt .review-histogram__button[aria-pressed='true'],
#__nuxt .review-histogram__button[aria-pressed='true']:hover {
  border-color: var(--ink);
  background: var(--ink);
  color: var(--surface);
}

#__nuxt .review-histogram__bar {
  display: block;
  width: 100%;
  height: 0.75rem;
}

#__nuxt .review-histogram__track {
  fill: currentColor;
  opacity: 0.15;
}

#__nuxt .review-histogram__fill {
  fill: currentColor;
}

#__nuxt .review-histogram__value {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

/* Écran étroit : le libellé et les valeurs passent au-dessus de la barre. */
@media (max-width: 30rem) {
  #__nuxt .review-histogram__button {
    grid-template-columns: 1fr auto;
  }

  #__nuxt .review-histogram__bar {
    grid-column: 1 / -1;
    grid-row: 2;
  }
}
</style>
