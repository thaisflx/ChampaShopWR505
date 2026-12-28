import { defineStore } from 'pinia'
import type { PaymentMethod, ShippingFormData } from '~/types/checkout'

// Données du tunnel de commande : en mémoire uniquement (aucun cookie ni
// stockage local), car elles contiennent des données personnelles.

export interface CheckoutStore {
  maxReachedStep: Ref<number>
  shipping: Ref<ShippingFormData>
  payment: Ref<PaymentMethod | null>
  orderNumber: Ref<string | null>
  reset: () => void
}

function emptyShipping(): ShippingFormData {
  return { fullName: '', address: '', postalCode: '', city: '', phone: '' }
}

export const useCheckoutStore = defineStore('checkout', (): CheckoutStore => {
  const maxReachedStep = ref(1)
  const shipping = ref<ShippingFormData>(emptyShipping())
  const payment = ref<PaymentMethod | null>(null)
  const orderNumber = ref<string | null>(null)

  function reset(): void {
    maxReachedStep.value = 1
    shipping.value = emptyShipping()
    payment.value = null
    orderNumber.value = null
  }

  return { maxReachedStep, shipping, payment, orderNumber, reset }
})
