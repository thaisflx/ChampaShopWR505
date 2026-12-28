import { defineStore } from 'pinia'
import { computeCart } from '~/utils/promotions'
import {
  addItemToCart,
  removeItemFromCart,
  updateItemQuantity,
  isValidQuantity,
  getItemCount,
  toCartLines,
  toMinimalCartItems,
  productToCartItem,
  mergeCarts,
  countAddedItems,
  mergeNotice as buildMergeNotice,
  type CartItem,
  type MinimalCartItem,
} from '~/utils/cart'
import type { Product, UserCartsResponse } from '~/types/dummyjson'

const CART_COOKIE_NAME = 'champashop_cart'
const CART_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30 // 30 jours

export const useCartStore = defineStore('cart', () => {
  const cartCookie = useCookie<MinimalCartItem[]>(CART_COOKIE_NAME, {
    default: () => [],
    maxAge: CART_COOKIE_MAX_AGE_SECONDS,
    sameSite: 'lax',
  })

  const items = ref<CartItem[]>([])
  const promoCode = ref<string | undefined>(undefined)
  const hydrated = ref(false)

  const mergeNotice = ref<string | null>(null)

  // Télécharge chaque produit (titre, prix, catégorie, stock, image) et le
  // transforme en article de panier. Un produit introuvable est ignoré.
  async function loadCartItems(
    entries: MinimalCartItem[],
  ): Promise<CartItem[]> {
    const results = await Promise.all(
      entries.map(async (entry) => {
        try {
          const product = await $fetch<Product>(
            `/products/${entry.productId}`,
            { baseURL: API_BASE },
          )
          return {
            ...productToCartItem(product),
            quantity: Math.min(entry.quantity, product.stock),
          }
        } catch {
          return null
        }
      }),
    )
    return results.filter((item): item is CartItem => item !== null)
  }

  // Reconstruit le panier affiché à partir du cookie minimal.
  // createSingleFlight : si la fusion demande l'hydratation pendant qu'elle
  // tourne déjà, on attend la même promesse au lieu de la relancer.
  const hydrate = createSingleFlight(async (): Promise<void> => {
    if (hydrated.value) return
    items.value = await loadCartItems(cartCookie.value)
    hydrated.value = true
  })

  // À la connexion : fusionne le panier invité avec le panier du compte.
  // Les paniers DummyJSON n'ont ni catégorie ni stock : on recharge les produits.
  async function mergeWithAccount(userId: number): Promise<void> {
    await hydrate()
    const { carts } = await $fetch<UserCartsResponse>(`/carts/user/${userId}`, {
      baseURL: API_BASE,
    })
    const entries = (carts[0]?.products ?? []).map((product) => ({
      productId: product.id,
      quantity: product.quantity,
    }))
    if (entries.length === 0) return

    const account = await loadCartItems(entries)
    const stockById = Object.fromEntries(
      account.map((item) => [item.productId, item.stock]),
    )
    const merged = mergeCarts(items.value, account, stockById)
    mergeNotice.value = buildMergeNotice(countAddedItems(items.value, merged))
    items.value = merged
  }

  function dismissMergeNotice(): void {
    mergeNotice.value = null
  }

  if (import.meta.client) {
    hydrate()
  }

  watch(
    items,
    (value) => {
      cartCookie.value = toMinimalCartItems(value)
    },
    { deep: true },
  )

  function addItem(product: Omit<CartItem, 'quantity'>, quantity = 1): void {
    items.value = addItemToCart(items.value, product, quantity)
  }

  function removeItem(productId: number): void {
    items.value = removeItemFromCart(items.value, productId)
  }

  // Une saisie invalide (1.5, champ vidé, 0, négatif) est ignorée : le produit
  // reste dans le panier avec sa quantité actuelle. Pour retirer : removeItem.
  function updateQuantity(productId: number, quantity: number): void {
    if (!isValidQuantity(quantity)) return
    items.value = updateItemQuantity(items.value, productId, quantity)
  }

  function applyPromoCode(code: string | undefined): void {
    promoCode.value = code
  }

  function clearCart(): void {
    items.value = []
    promoCode.value = undefined
  }

  const itemCount = computed(() => getItemCount(items.value))
  const summary = computed(() =>
    computeCart(toCartLines(items.value), promoCode.value),
  )

  return {
    items,
    promoCode,
    itemCount,
    summary,
    hydrated,
    hydrate,
    mergeNotice,
    mergeWithAccount,
    dismissMergeNotice,
    addItem,
    removeItem,
    updateQuantity,
    applyPromoCode,
    clearCart,
  }
})
