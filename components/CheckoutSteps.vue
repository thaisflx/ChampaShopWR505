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
