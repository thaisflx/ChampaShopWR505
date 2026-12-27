<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const route = useRoute()
const cartStore = useCartStore()
const checkoutStore = useCheckoutStore()
await callOnce('cart-hydrate', () => cartStore.hydrate())

const step = computed(() =>
  resolveStep(
    route.query.etape,
    checkoutStore.maxReachedStep,
    checkoutStore.orderNumber !== null,
  ),
)
const isFirstStep = computed(() => step.value === 1)
const isLastStep = computed(() => step.value === CHECKOUT_STEPS.length)
// Aux étapes 3 et 4, c'est le bouton submit du formulaire qui fait avancer.
const showPageContinue = computed(
  () => !isLastStep.value && step.value !== 3 && step.value !== 4,
)
// Après la confirmation, on ne revient pas en arrière dans le tunnel.
const showPageBack = computed(() => !isFirstStep.value && !isLastStep.value)
const showEmptyCart = computed(
  () => cartStore.items.length === 0 && checkoutStore.orderNumber === null,
)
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

function goToConfirmation(): Promise<void> {
  return goToStep(CHECKOUT_STEPS.length)
}

// Commande terminée : en quittant la page, le tunnel repart de zéro pour
// la prochaine commande (les changements de ?etape= ne déclenchent pas ceci).
onBeforeRouteLeave(() => {
  if (checkoutStore.orderNumber !== null) checkoutStore.reset()
})
</script>

<template>
  <section class="checkout">
    <div v-if="showEmptyCart" class="checkout__empty">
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
            <img
              v-if="item.thumbnail"
              :src="item.thumbnail"
              alt=""
              width="64"
              height="64"
            />
            <div class="checkout__item-info">
              <p class="checkout__item-title">{{ item.title }}</p>
              <p class="checkout__item-price">
                {{ formatPrice(item.unitPriceCents / 100) }}
              </p>
            </div>

            <div class="checkout__item-qty">
              <label :for="`checkout-qty-${item.productId}`">
                Quantité de {{ item.title }}
              </label>
              <input
                :id="`checkout-qty-${item.productId}`"
                type="number"
                min="1"
                :max="item.stock"
                :value="item.quantity"
                @change="
                  cartStore.updateQuantity(
                    item.productId,
                    Number(($event.target as HTMLInputElement).value),
                  )
                "
              />
            </div>

            <button
              type="button"
              :aria-label="`Retirer ${item.title} du panier`"
              @click="cartStore.removeItem(item.productId)"
            >
              Retirer
            </button>
          </li>
        </ul>

        <dl class="checkout__summary">
          <dt>Sous-total</dt>
          <dd>{{ formatPrice(cartStore.summary.grossCents / 100) }}</dd>

          <template
            v-for="discount in cartStore.summary.discounts"
            :key="discount.id"
          >
            <dt>{{ discount.label }}</dt>
            <dd>−{{ formatPrice(discount.amountCents / 100) }}</dd>
          </template>

          <dt>Livraison</dt>
          <dd>
            {{
              cartStore.summary.shippingCents === 0
                ? 'Offerte'
                : formatPrice(cartStore.summary.shippingCents / 100)
            }}
          </dd>

          <dt class="checkout__total-label">Total</dt>
          <dd class="checkout__total-value">
            {{ formatPrice(cartStore.summary.totalCents / 100) }}
          </dd>
        </dl>
      </div>

      <CheckoutShippingForm v-else-if="step === 3" @valide="goNext" />
      <CheckoutPaymentStep
        v-else-if="step === 4"
        @confirmee="goToConfirmation"
      />

      <div v-else class="checkout__confirmation">
        <p class="checkout__confirmation-message">
          Merci, votre commande est enregistrée
        </p>
        <p>
          Numéro de commande :
          <strong>{{ checkoutStore.orderNumber }}</strong>
        </p>
        <NuxtLink to="/produits">Continuer mes achats</NuxtLink>
      </div>

      <div class="checkout__actions">
        <button v-if="showPageBack" type="button" @click="goBack">
          Retour
        </button>
        <button v-if="showPageContinue" type="button" @click="goNext">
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
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
  padding: 0.75rem 0;
  border-bottom: 1px solid #e0e0e0;
}

.checkout__item-info {
  flex: 1;
}

.checkout__item-title,
.checkout__item-price {
  margin: 0;
}

.checkout__item-qty {
  display: grid;
  gap: 0.25rem;
}

.checkout__item-qty input {
  width: 4rem;
}

.checkout__summary {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0.25rem 1rem;
  margin-top: 1.5rem;
}

.checkout__total-label,
.checkout__total-value {
  font-weight: 700;
  font-size: 1.25rem;
}

.checkout__confirmation-message {
  font-weight: 700;
  font-size: 1.25rem;
}

.checkout__actions {
  display: flex;
  gap: 1rem;
  margin-top: 1.5rem;
}
</style>
