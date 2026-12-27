import { describe, expect, it } from 'vitest'
import { countAddedItems, mergeNotice, type CartItem } from '../../utils/cart'

function item(productId: number, quantity: number): CartItem {
  return {
    productId,
    title: `Produit ${productId}`,
    category: 'beauty',
    unitPriceCents: 1000,
    stock: 10,
    quantity,
  }
}

describe('countAddedItems', () => {
  it('compte les articles apportés par le compte (scénario du sujet : 2)', () => {
    const guest = [item(1, 2), item(2, 1)]
    const merged = [item(1, 3), item(2, 1), item(3, 1)]
    expect(countAddedItems(guest, merged)).toBe(2)
  })

  it('renvoie 0 si le compte n’apporte rien', () => {
    const guest = [item(1, 2)]
    expect(countAddedItems(guest, [item(1, 2)])).toBe(0)
  })

  it('ne compte pas en négatif une quantité réduite par le stock', () => {
    expect(countAddedItems([item(1, 5)], [item(1, 3)])).toBe(0)
  })
})

describe('mergeNotice', () => {
  it('ne renvoie rien quand aucun article n’est ajouté', () => {
    expect(mergeNotice(0)).toBeNull()
  })

  it('accorde au singulier', () => {
    expect(mergeNotice(1)).toBe(
      '1 article de votre compte a été ajouté à votre panier',
    )
  })

  it('accorde au pluriel', () => {
    expect(mergeNotice(2)).toBe(
      '2 articles de votre compte ont été ajoutés à votre panier',
    )
  })
})
