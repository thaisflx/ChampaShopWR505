<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const route = useRoute()
const cartStore = useCartStore()
const checkoutStore = useCheckoutStore()
await callOnce('cart-hydrate', () => cartStore.hydrate())

const step = computed(() =>
  parseStep(route.query.etape, checkoutStore.maxReachedStep),
)
const isFirstStep = computed(() => step.value === 1)
const isLastStep = computed(() => step.value === CHECKOUT_STEPS.length)
const stepLabel = computed(
  () => CHECKOUT_STEPS.find((item) => item.id === step.value)?.label ?? '',
)

useHead({ title: () => getStepTitle(step.value) })

// À chaque changement d'étape, le focus va sur le titre : un lecteur
// d'écran annonce ainsi la nouvelle étape.
const heading = ref<HTMLHeadingElement | null>(null)
watch(step, async () => {
  await nextTick()
  heading.value?.focus()
})

async function goToStep(target: number): Promise<void> {
  checkoutStore.maxReachedStep = Math.max(checkoutStore.maxReachedStep, target)
  // Nouvelle entrée d'historique : le bouton Précédent du navigateur
  // ramène à l'étape précédente.
  await navigateTo({ query: { etape: target } })
}

function goNext(): Promise<void> {
  return goToStep(getNextStep(step.value))
}

function goBack(): Promise<void> {
  return goToStep(getPreviousStep(step.value))
}
</script>

<template>
  <section class="checkout">
    <div v-if="cartStore.items.length === 0" class="checkout__empty">
      <h1>Commande</h1>
      <p>Votre panier est vide : ajoutez des produits pour passer commande.</p>
      <NuxtLink to="/produits">Voir le catalogue</NuxtLink>
    </div>

    <template v-else>
      <CheckoutSteps :current="step" />

      <h1 ref="heading" tabindex="-1" class="checkout__title">
        {{ stepLabel }}
      </h1>

      <div v-if="step === 1" class="checkout__cart">
        <ul class="checkout__list">
          <li
            v-for="item in cartStore.items"
            :key="item.productId"
            class="checkout__item"
          >
            <span>{{ item.title }} × {{ item.quantity }}</span>
            <span>
              {{ formatPrice((item.unitPriceCents * item.quantity) / 100) }}
            </span>
          </li>
        </ul>
        <p class="checkout__total">
          Total :
          {{ formatPrice(cartStore.summary.totalCents / 100) }}
        </p>
      </div>

      <p v-else-if="step === 3">
        Le formulaire de coordonnées arrive prochainement.
      </p>
      <p v-else-if="step === 4">
        Le choix de la livraison et du paiement arrive prochainement.
      </p>
      <p v-else>La confirmation de commande arrive prochainement.</p>

      <div class="checkout__actions">
        <button v-if="!isFirstStep" type="button" @click="goBack">
          Retour
        </button>
        <button v-if="!isLastStep" type="button" @click="goNext">
          Continuer
        </button>
      </div>
    </template>
  </section>
</template>

<style scoped>
.checkout__title:focus {
  outline: none;
}

.checkout__title:focus-visible {
  outline: 3px solid #1a4fd8;
  outline-offset: 4px;
}

.checkout__list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.checkout__item {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.5rem 0;
  border-bottom: 1px solid #e0e0e0;
}

.checkout__total {
  font-weight: 700;
  font-size: 1.25rem;
  text-align: right;
}

.checkout__actions {
  display: flex;
  gap: 1rem;
  margin-top: 1.5rem;
}
</style>
