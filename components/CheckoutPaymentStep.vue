<script setup lang="ts">
import type { CartAddResponse, PaymentMethod } from '~/types/checkout'

const emit = defineEmits<{
  confirmee: []
}>()

interface PaymentOption {
  value: PaymentMethod
  label: string
}

// Aucun champ de numéro de carte : le paiement est simulé.
const PAYMENT_OPTIONS: readonly PaymentOption[] = [
  { value: 'card', label: 'Carte' },
  { value: 'transfer', label: 'Virement' },
]

const PAYMENT_ERROR_ID = 'checkout-payment-error'

const checkoutStore = useCheckoutStore()
const cartStore = useCartStore()
const authStore = useAuthStore()

const showPaymentError = ref(false)
const submitting = ref(false)
const submitError = ref('')

const shippingLabel = computed(() =>
  cartStore.summary.shippingCents === 0
    ? 'Offerte'
    : formatPrice(cartStore.summary.shippingCents / 100),
)

watch(
  () => checkoutStore.payment,
  (value) => {
    if (value !== null) showPaymentError.value = false
  },
)

async function onSubmit(): Promise<void> {
  // Pas de double envoi : clic répété pendant l'envoi ou commande déjà passée.
  if (submitting.value || checkoutStore.orderNumber !== null) return

  if (checkoutStore.payment === null) {
    showPaymentError.value = true
    return
  }

  const user = authStore.user
  if (!user) {
    submitError.value =
      'Votre session a expiré. Reconnectez-vous pour confirmer la commande.'
    return
  }

  submitting.value = true
  submitError.value = ''
  try {
    const response = await $fetch<CartAddResponse>('/carts/add', {
      baseURL: API_BASE,
      method: 'POST',
      body: buildCartAddBody(user.id, cartStore.items),
    })
    checkoutStore.orderNumber = formatOrderNumber(response.id)
    cartStore.clearCart()
    emit('confirmee')
  } catch {
    submitError.value =
      "La commande n'a pas pu être enregistrée. Vérifiez votre connexion puis réessayez."
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <form class="payment-step" novalidate @submit.prevent="onSubmit">
    <fieldset
      class="payment-step__methods"
      :aria-describedby="showPaymentError ? PAYMENT_ERROR_ID : undefined"
    >
      <legend>Mode de paiement</legend>
      <label
        v-for="option in PAYMENT_OPTIONS"
        :key="option.value"
        class="payment-step__option"
      >
        <input
          v-model="checkoutStore.payment"
          type="radio"
          name="payment"
          :value="option.value"
        />
        {{ option.label }}
      </label>
      <p
        v-if="showPaymentError"
        :id="PAYMENT_ERROR_ID"
        class="payment-step__error"
        role="alert"
      >
        Choisissez un mode de paiement.
      </p>
    </fieldset>

    <dl class="payment-step__summary">
      <dt>Livraison standard</dt>
      <dd>{{ shippingLabel }}</dd>

      <dt class="payment-step__total">Total</dt>
      <dd class="payment-step__total">
        {{ formatPrice(cartStore.summary.totalCents / 100) }}
      </dd>
    </dl>

    <p class="payment-step__status" aria-live="polite">{{ submitError }}</p>

    <button
      type="submit"
      class="payment-step__submit"
      :disabled="submitting"
      :aria-busy="submitting ? 'true' : undefined"
    >
      {{ submitting ? 'Envoi en cours…' : 'Confirmer la commande' }}
    </button>
  </form>
</template>

<style scoped>
.payment-step {
  display: grid;
  gap: 1.25rem;
  max-width: 32rem;
}

.payment-step__methods {
  display: grid;
  gap: 0.5rem;
  padding: 1rem;
  border: 1px solid #d0d0d0;
  border-radius: 0.5rem;
}

.payment-step__option {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.payment-step__error,
.payment-step__status {
  margin: 0;
  color: #b3261e;
}

.payment-step__summary {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0.25rem 1rem;
  margin: 0;
}

.payment-step__total {
  font-weight: 700;
  font-size: 1.25rem;
}

.payment-step__submit {
  justify-self: start;
}
</style>
