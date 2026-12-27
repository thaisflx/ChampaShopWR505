<script setup lang="ts">
const props = defineProps<{
  current: number
}>()

function stepStatus(id: number): 'done' | 'current' | 'upcoming' {
  if (id < props.current) return 'done'
  if (id === props.current) return 'current'
  return 'upcoming'
}

const STATUS_LABELS = {
  done: 'terminée',
  current: 'en cours',
  upcoming: 'à venir',
} as const
</script>

<template>
  <nav aria-label="Étapes de la commande" class="checkout-steps">
    <ol class="checkout-steps__list">
      <li
        v-for="step in CHECKOUT_STEPS"
        :key="step.id"
        class="checkout-steps__item"
        :class="`checkout-steps__item--${stepStatus(step.id)}`"
        :aria-current="step.id === current ? 'step' : undefined"
      >
        <span class="checkout-steps__number" aria-hidden="true">
          {{ step.id }}
        </span>
        {{ step.label }}
        <span class="visually-hidden">
          ({{ STATUS_LABELS[stepStatus(step.id)] }})
        </span>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.checkout-steps__list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.5rem;
  margin: 0 0 1.5rem;
  padding: 0;
  list-style: none;
}

.checkout-steps__item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: #555;
}

.checkout-steps__number {
  display: inline-grid;
  place-items: center;
  width: 1.75rem;
  height: 1.75rem;
  border: 2px solid currentColor;
  border-radius: 50%;
  font-weight: 700;
}

.checkout-steps__item--done {
  color: #1d6b34;
}

.checkout-steps__item--current {
  color: #1a4fd8;
  font-weight: 700;
}

.checkout-steps__item--current .checkout-steps__number {
  background: #1a4fd8;
  color: #fff;
  border-color: #1a4fd8;
}
</style>
