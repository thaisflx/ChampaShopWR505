<script setup lang="ts">
const cartStore = useCartStore()
await callOnce('cart-hydrate', () => cartStore.hydrate())
const promoCodeInput = ref('')

useSeoMeta({
  title: 'Mon panier | ChampaShop',
})

function applyPromoCode(): void {
  cartStore.applyPromoCode(promoCodeInput.value.trim() || undefined)
}

// Après la mise à jour (ou le refus d'une saisie invalide), le champ affiche
// la quantité du store : sans cela, une valeur refusée comme 1.5 resterait
// affichée, car :value ne change pas quand le store ne change pas.
function onQuantityChange(productId: number, event: Event): void {
  const input = event.target as HTMLInputElement
  cartStore.updateQuantity(productId, Number(input.value))
  const item = cartStore.items.find((entry) => entry.productId === productId)
  if (item) input.value = String(item.quantity)
}
</script>

<template>
  <section class="cart">
    <h1>Mon panier</h1>

    <div v-if="cartStore.items.length === 0" class="cart__empty">
      <p>Votre panier est vide.</p>
      <NuxtLink to="/produits">Voir le catalogue</NuxtLink>
    </div>

    <template v-else>
      <ul class="cart__list">
        <li
          v-for="item in cartStore.items"
          :key="item.productId"
          class="cart__item"
        >
          <img
            v-if="item.thumbnail"
            :src="item.thumbnail"
            alt=""
            width="64"
            height="64"
          />
          <div class="cart__item-info">
            <p class="cart__item-title">{{ item.title }}</p>
            <p class="cart__item-price">
              {{ formatPrice(item.unitPriceCents / 100) }}
            </p>
          </div>

          <label class="cart__item-qty">
            <span>
              Quantité<span class="visually-hidden"> de {{ item.title }}</span>
            </span>
            <input
              type="number"
              min="1"
              :max="item.stock"
              :value="item.quantity"
              @change="onQuantityChange(item.productId, $event)"
            />
          </label>
          <p v-if="item.quantity >= item.stock" class="cart__item-stock-limit">
            Quantité maximale en stock ({{ item.stock }})
          </p>

          <button
            type="button"
            :aria-label="`Retirer ${item.title} du panier`"
            @click="cartStore.removeItem(item.productId)"
          >
            Retirer
          </button>
        </li>
      </ul>

      <form class="cart__promo" @submit.prevent="applyPromoCode">
        <label for="promo">Code promo</label>
        <input
          id="promo"
          v-model="promoCodeInput"
          type="text"
          placeholder="TROYES10"
        />
        <button type="submit">Appliquer</button>
      </form>

      <ul
        v-if="cartStore.summary.messages.length"
        class="cart__messages"
        role="alert"
      >
        <li v-for="message in cartStore.summary.messages" :key="message">
          {{ message }}
        </li>
      </ul>

      <dl class="cart__summary">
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

        <dt class="cart__total-label">Total</dt>
        <dd class="cart__total-value">
          {{ formatPrice(cartStore.summary.totalCents / 100) }}
        </dd>
      </dl>

      <NuxtLink to="/commande" class="cart__checkout">
        Passer la commande
      </NuxtLink>
    </template>
  </section>
</template>

<style scoped>
.cart__item {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.75rem 0;
  border-bottom: 1px solid #e0e0e0;
}

.cart__item-info {
  flex: 1;
}

.cart__item-qty input {
  width: 4rem;
}

.cart__item-stock-limit {
  margin: 0;
  color: #8a4b00;
  font-size: 0.875rem;
}

.cart__summary {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0.25rem 1rem;
  margin-top: 1.5rem;
}

.cart__total-label,
.cart__total-value {
  font-weight: 700;
  font-size: 1.25rem;
}
</style>
