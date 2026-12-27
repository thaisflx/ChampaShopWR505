<script setup lang="ts">
import type { ShippingErrors, ShippingField } from '~/types/checkout'

const emit = defineEmits<{
  valide: []
}>()

interface FieldConfig {
  field: ShippingField
  label: string
  autocomplete: string
  type: 'text' | 'tel'
  inputmode?: 'numeric'
}

const FIELDS: readonly FieldConfig[] = [
  {
    field: 'fullName',
    label: 'Nom complet',
    autocomplete: 'name',
    type: 'text',
  },
  {
    field: 'address',
    label: 'Adresse',
    autocomplete: 'street-address',
    type: 'text',
  },
  {
    field: 'postalCode',
    label: 'Code postal',
    autocomplete: 'postal-code',
    type: 'text',
    inputmode: 'numeric',
  },
  {
    field: 'city',
    label: 'Ville',
    autocomplete: 'address-level2',
    type: 'text',
  },
  {
    field: 'phone',
    label: 'Téléphone',
    autocomplete: 'tel',
    type: 'tel',
  },
]

const checkoutStore = useCheckoutStore()
const authStore = useAuthStore()

// Les valeurs saisies vivent dans le store : elles sont conservées quand on
// revient sur cette étape. Le pré-remplissage n'écrase rien de déjà saisi.
checkoutStore.shipping = prefillShipping(checkoutStore.shipping, authStore.user)

const errors = ref<ShippingErrors>({})
const errorItems = computed(() => listShippingErrors(errors.value))
const summary = ref<HTMLDivElement | null>(null)

function inputId(field: ShippingField): string {
  return `shipping-${field}`
}

function errorId(field: ShippingField): string {
  return `shipping-${field}-error`
}

function focusField(field: ShippingField): void {
  document.getElementById(inputId(field))?.focus()
}

async function onSubmit(): Promise<void> {
  const result = validateShipping(checkoutStore.shipping)
  if (!result.success) {
    errors.value = result.errors
    await nextTick()
    summary.value?.focus()
    return
  }
  errors.value = {}
  checkoutStore.shipping = result.data
  emit('valide')
}
</script>

<template>
  <form class="shipping-form" novalidate @submit.prevent="onSubmit">
    <div
      v-if="errorItems.length > 0"
      ref="summary"
      class="shipping-form__summary"
      role="alert"
      tabindex="-1"
    >
      <h2 class="shipping-form__summary-title">
        Le formulaire contient {{ errorItems.length }}
        {{ errorItems.length > 1 ? 'erreurs' : 'erreur' }}
      </h2>
      <ul>
        <li v-for="item in errorItems" :key="item.field">
          <a
            :href="`#${inputId(item.field)}`"
            @click.prevent="focusField(item.field)"
          >
            {{ item.message }}
          </a>
        </li>
      </ul>
    </div>

    <div
      v-for="config in FIELDS"
      :key="config.field"
      class="shipping-form__field"
    >
      <label :for="inputId(config.field)">
        {{ config.label }}
        <span class="shipping-form__required">(obligatoire)</span>
      </label>
      <input
        :id="inputId(config.field)"
        v-model="checkoutStore.shipping[config.field]"
        :type="config.type"
        :name="config.field"
        :autocomplete="config.autocomplete"
        :inputmode="config.inputmode"
        :aria-invalid="errors[config.field] ? 'true' : undefined"
        :aria-describedby="
          errors[config.field] ? errorId(config.field) : undefined
        "
      />
      <p
        v-if="errors[config.field]"
        :id="errorId(config.field)"
        class="shipping-form__error"
      >
        {{ errors[config.field] }}
      </p>
    </div>

    <button type="submit" class="shipping-form__submit">Continuer</button>
  </form>
</template>

<style scoped>
.shipping-form {
  display: grid;
  gap: 1rem;
  max-width: 32rem;
}

.shipping-form__summary {
  padding: 1rem;
  border: 2px solid #b3261e;
  border-radius: 0.5rem;
  background: #fdecea;
}

.shipping-form__summary:focus-visible {
  outline: 3px solid #1a4fd8;
  outline-offset: 2px;
}

.shipping-form__summary-title {
  margin: 0 0 0.5rem;
  font-size: 1.125rem;
}

.shipping-form__field {
  display: grid;
  gap: 0.25rem;
}

.shipping-form__required {
  font-weight: 400;
  color: #555;
}

.shipping-form__field input[aria-invalid='true'] {
  border: 2px solid #b3261e;
}

.shipping-form__error {
  margin: 0;
  color: #b3261e;
}

.shipping-form__submit {
  justify-self: start;
}
</style>
