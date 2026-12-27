import { describe, it, expect } from 'vitest'
import {
  CHECKOUT_STEPS,
  SHIPPING_FIELDS,
  getStepTitle,
  listShippingErrors,
  validateShipping,
} from '../../utils/checkout'
import type { ShippingFormData } from '../../types/checkout'

const validInput: ShippingFormData = {
  fullName: 'Marie Curie',
  address: '12 rue des Vignes',
  postalCode: '51100',
  city: 'Reims',
  phone: '06 12 34 56 78',
}

describe('validateShipping', () => {
  it('accepte un formulaire valide', () => {
    const result = validateShipping(validInput)
    expect(result).toEqual({ success: true, data: validInput })
  })

  it('trime toutes les chaînes', () => {
    const result = validateShipping({
      fullName: '  Marie Curie  ',
      address: ' 12 rue des Vignes ',
      postalCode: ' 51100 ',
      city: '  Reims ',
      phone: ' 06 12 34 56 78 ',
    })
    expect(result).toEqual({ success: true, data: validInput })
  })

  it.each(['1000', '100000', '1000a', '10 000', ''])(
    'refuse le code postal %j',
    (postalCode) => {
      const result = validateShipping({ ...validInput, postalCode })
      expect(result.success).toBe(false)
      if (result.success) return
      expect(result.errors.postalCode).toBe(
        'Le code postal doit contenir exactement 5 chiffres.',
      )
    },
  )

  it.each(['0612345678', '06 12 34 56 78', '+33612345678', '06.12.34.56.78'])(
    'accepte le téléphone %j',
    (phone) => {
      expect(validateShipping({ ...validInput, phone }).success).toBe(true)
    },
  )

  it.each(['12345', '0012345678', '06 12 34', 'abc'])(
    'refuse le téléphone %j',
    (phone) => {
      const result = validateShipping({ ...validInput, phone })
      expect(result.success).toBe(false)
      if (result.success) return
      expect(result.errors.phone).toBe(
        'Indiquez un numéro de téléphone français valide (ex. 06 12 34 56 78).',
      )
    },
  )

  it('renvoie 5 erreurs en français pour un objet vide', () => {
    const result = validateShipping({})
    expect(result.success).toBe(false)
    if (result.success) return
    const messages = Object.values(result.errors)
    expect(Object.keys(result.errors).sort()).toEqual(
      [...SHIPPING_FIELDS].sort(),
    )
    expect(messages).toHaveLength(5)
    for (const message of messages) {
      expect(message).not.toMatch(/Invalid/i)
      expect(message).not.toMatch(/expected/i)
    }
  })

  it.each([null, 'pas un objet'])(
    'traite %j comme un formulaire vide',
    (input) => {
      const result = validateShipping(input)
      expect(result.success).toBe(false)
      if (result.success) return
      expect(listShippingErrors(result.errors)).toHaveLength(5)
    },
  )

  it('traite un postalCode numérique comme une valeur vide', () => {
    const result = validateShipping({ ...validInput, postalCode: 51100 })
    expect(result.success).toBe(false)
    if (result.success) return
    expect(result.errors).toEqual({
      postalCode: 'Le code postal doit contenir exactement 5 chiffres.',
    })
  })
})

describe('listShippingErrors', () => {
  it("respecte l'ordre de SHIPPING_FIELDS", () => {
    const items = listShippingErrors({
      phone: 'Téléphone',
      city: 'Ville',
      fullName: 'Nom',
    })
    expect(items).toEqual([
      { field: 'fullName', message: 'Nom' },
      { field: 'city', message: 'Ville' },
      { field: 'phone', message: 'Téléphone' },
    ])
  })

  it("renvoie une liste vide s'il n'y a pas d'erreur", () => {
    expect(listShippingErrors({})).toEqual([])
  })
})

describe('getStepTitle', () => {
  it('formate le titre de chaque étape', () => {
    expect(getStepTitle(3)).toBe('Étape 3 sur 5 – Coordonnées · ChampaShop')
    expect(getStepTitle(1)).toBe('Étape 1 sur 5 – Panier · ChampaShop')
    expect(getStepTitle(5)).toBe('Étape 5 sur 5 – Confirmation · ChampaShop')
    expect(CHECKOUT_STEPS).toHaveLength(5)
  })

  it.each([0, 6, -1, 2.5, Number.NaN])(
    'renvoie le titre générique pour l’étape inconnue %j',
    (step) => {
      expect(getStepTitle(step)).toBe('Commande · ChampaShop')
    },
  )
})
