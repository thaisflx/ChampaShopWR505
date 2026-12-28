import type { CartLine } from './promotions'
import type { Product } from '../types/dummyjson'

export interface CartItem {
  productId: number
  title: string
  category: string
  unitPriceCents: number
  thumbnail?: string
  stock: number
  quantity: number
}

// Ce qu'on garde dans le cookie : juste de quoi reconstruire le panier,
// pour rester largement sous la limite de 4 Ko (le titre/l'image sont
// re-téléchargés depuis l'API à chaque visite, pas stockés).
export interface MinimalCartItem {
  productId: number
  quantity: number
}

export function addItemToCart(
  items: CartItem[],
  product: Omit<CartItem, 'quantity'>,
  quantity = 1,
): CartItem[] {
  const existingIndex = items.findIndex(
    (item) => item.productId === product.productId,
  )
  if (existingIndex === -1) {
    const cappedQuantity = Math.min(quantity, product.stock)
    return cappedQuantity > 0
      ? [...items, { ...product, quantity: cappedQuantity }]
      : items
  }
  return items.map((item, index) =>
    index === existingIndex
      ? { ...item, quantity: Math.min(item.quantity + quantity, item.stock) }
      : item,
  )
}

export function removeItemFromCart(
  items: CartItem[],
  productId: number,
): CartItem[] {
  return items.filter((item) => item.productId !== productId)
}

/**
 * Quantité saisie acceptable : un entier supérieur ou égal à 1.
 * Refuse 1.5, NaN, 0 et les négatifs (un champ vidé donne Number('') = 0).
 */
export function isValidQuantity(quantity: number): boolean {
  return Number.isInteger(quantity) && quantity >= 1
}

export function updateItemQuantity(
  items: CartItem[],
  productId: number,
  quantity: number,
): CartItem[] {
  if (quantity <= 0) {
    return removeItemFromCart(items, productId)
  }
  return items.map((item) =>
    item.productId === productId
      ? { ...item, quantity: Math.min(quantity, item.stock) }
      : item,
  )
}

export function getItemCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0)
}

export function toCartLines(items: CartItem[]): CartLine[] {
  return items.map(({ productId, category, unitPriceCents, quantity }) => ({
    productId,
    category,
    unitPriceCents,
    quantity,
  }))
}

export function toMinimalCartItems(items: CartItem[]): MinimalCartItem[] {
  return items.map(({ productId, quantity }) => ({ productId, quantity }))
}

export function eurosToCents(amount: number): number {
  return Math.round(amount * 100)
}

// Seuls ces champs sont lus : la fiche produit, dont les avis ont été
// nettoyés (PublicProduct), peut ainsi être ajoutée au panier.
export function productToCartItem(
  product: Pick<
    Product,
    'id' | 'title' | 'category' | 'price' | 'thumbnail' | 'stock'
  >,
): Omit<CartItem, 'quantity'> {
  return {
    productId: product.id,
    title: product.title,
    category: product.category,
    unitPriceCents: eurosToCents(product.price),
    thumbnail: product.thumbnail,
    stock: product.stock,
  }
}

// Fusion à la connexion : plus grande quantité si le produit est des deux côtés,
// plafonnée au stock ; un produit d'un seul côté est conservé.

export function mergeCarts(
  guest: CartItem[],
  account: CartItem[],
  stockById: Record<number, number>,
): CartItem[] {
  const merged = new Map<number, CartItem>()

  for (const item of [...guest, ...account]) {
    const existing = merged.get(item.productId)
    const quantity = existing
      ? Math.max(existing.quantity, item.quantity)
      : item.quantity
    merged.set(item.productId, { ...(existing ?? item), quantity })
  }

  const result: CartItem[] = []
  for (const item of merged.values()) {
    const stock = stockById[item.productId] ?? item.stock
    const quantity = Math.min(item.quantity, stock)
    if (quantity > 0) result.push({ ...item, stock, quantity })
  }
  return result
}

// Nombre d'articles apportés par le panier du compte : ce que le panier
// fusionné contient en plus du panier invité, produit par produit.
export function countAddedItems(guest: CartItem[], merged: CartItem[]): number {
  return merged.reduce((sum, item) => {
    const before =
      guest.find((g) => g.productId === item.productId)?.quantity ?? 0
    return sum + Math.max(0, item.quantity - before)
  }, 0)
}

// Message annoncé après la fusion (null s'il n'y a rien à annoncer).
export function mergeNotice(added: number): string | null {
  if (added <= 0) return null
  if (added === 1)
    return '1 article de votre compte a été ajouté à votre panier'
  return `${added} articles de votre compte ont été ajoutés à votre panier`
}
