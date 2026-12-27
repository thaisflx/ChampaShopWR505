import { describe, expect, it } from 'vitest'
import { mergeCarts, type CartItem } from '../../utils/cart'

// Fabrique un article de panier : seuls l'id, la quantité et le stock changent.
function item(productId: number, quantity: number, stock = 10): CartItem {
  return {
    productId,
    title: `Produit ${productId}`,
    category: 'beauty',
    unitPriceCents: 1000,
    stock,
    quantity,
  }
}

describe('mergeCarts', () => {
  it('garde la plus grande quantité pour un produit présent des deux côtés', () => {
    const result = mergeCarts([item(1, 2)], [item(1, 3)], {})
    expect(result).toEqual([item(1, 3)])
  })

  it('plafonne la quantité au stock', () => {
    const result = mergeCarts([item(1, 2)], [item(1, 8)], { 1: 5 })
    expect(result).toEqual([item(1, 5, 5)])
  })

  it('conserve un produit présent d’un seul côté', () => {
    const result = mergeCarts([item(2, 1)], [item(3, 1)], {})
    expect(result.map((i) => i.productId)).toEqual([2, 3])
  })

  it('reproduit le scénario du sujet : A × 3, B × 1, C × 1', () => {
    const guest = [item(1, 2), item(2, 1)]
    const account = [item(1, 3), item(3, 1)]
    const result = mergeCarts(guest, account, {})
    expect(result.map((i) => [i.productId, i.quantity])).toEqual([
      [1, 3],
      [2, 1],
      [3, 1],
    ])
  })

  it('retire un produit dont le stock est tombé à 0', () => {
    expect(mergeCarts([item(1, 2)], [], { 1: 0 })).toEqual([])
  })

  it('fonctionne avec des paniers vides', () => {
    expect(mergeCarts([], [], {})).toEqual([])
    expect(mergeCarts([item(1, 1)], [], {})).toEqual([item(1, 1)])
    expect(mergeCarts([], [item(1, 1)], {})).toEqual([item(1, 1)])
  })

  it('ne modifie pas les paniers reçus', () => {
    const guest = [item(1, 2)]
    const account = [item(1, 3)]
    mergeCarts(guest, account, { 1: 1 })
    expect(guest).toEqual([item(1, 2)])
    expect(account).toEqual([item(1, 3)])
  })
})
