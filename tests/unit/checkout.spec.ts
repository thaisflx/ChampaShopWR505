import { describe, it, expect } from 'vitest'
import {
  CHECKOUT_STEPS,
  buildCartAddBody,
  formatOrderNumber,
  SHIPPING_FIELDS,
  getNextStep,
  getPreviousStep,
  getStepTitle,
  listShippingErrors,
  parseStep,
  prefillShipping,
  resolveStep,
  validateShipping,
} from '../../utils/checkout'
import type { ShippingFormData } from '../../types/checkout'
import type { CartItem } from '../../utils/cart'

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

describe('parseStep', () => {
  it("lit l'étape demandée", () => {
    expect(parseStep('4', 5)).toBe(4)
    expect(parseStep('1', 5)).toBe(1)
  })

  it.each([undefined, null, '', 'abc', '0', '-2', '1.5', 3.5])(
    'renvoie 1 pour la valeur invalide %j',
    (raw) => {
      expect(parseStep(raw, 5)).toBe(1)
    },
  )

  it("prend la première valeur d'un paramètre répété", () => {
    expect(parseStep(['4', '1'], 5)).toBe(4)
  })

  it("plafonne à l'étape la plus avancée atteinte", () => {
    expect(parseStep('5', 3)).toBe(3)
    expect(parseStep('4', 1)).toBe(1)
  })

  it('ne dépasse jamais la dernière étape et vaut au moins 1', () => {
    expect(parseStep('9', 99)).toBe(5)
    expect(parseStep('3', 0)).toBe(1)
  })

  it("remplace l'étape Connexion (2) par Coordonnées (3)", () => {
    expect(parseStep('2', 5)).toBe(3)
  })
})

describe('getNextStep', () => {
  it.each([
    [1, 3],
    [3, 4],
    [4, 5],
    [5, 5],
  ])('après %i vient %i', (step, expected) => {
    expect(getNextStep(step)).toBe(expected)
  })
})

describe('getPreviousStep', () => {
  it.each([
    [5, 4],
    [4, 3],
    [3, 1],
    [1, 1],
  ])('avant %i vient %i', (step, expected) => {
    expect(getPreviousStep(step)).toBe(expected)
  })
})

describe('prefillShipping', () => {
  const empty: ShippingFormData = {
    fullName: '',
    address: '',
    postalCode: '',
    city: '',
    phone: '',
  }
  const user = { firstName: 'Emily', lastName: 'Johnson' }

  it('remplit le nom complet avec le prénom et le nom', () => {
    expect(prefillShipping(empty, user)).toEqual({
      ...empty,
      fullName: 'Emily Johnson',
    })
  })

  it("n'écrase pas un nom déjà saisi", () => {
    const current = { ...empty, fullName: 'Marie Curie' }
    expect(prefillShipping(current, user).fullName).toBe('Marie Curie')
  })

  it('considère un nom fait d’espaces comme vide', () => {
    const current = { ...empty, fullName: '   ' }
    expect(prefillShipping(current, user).fullName).toBe('Emily Johnson')
  })

  it('garde les autres champs saisis', () => {
    expect(prefillShipping(validInput, user)).toEqual(validInput)
  })

  it('ignore une partie vide du nom', () => {
    expect(
      prefillShipping(empty, { firstName: ' Emily ', lastName: '' }).fullName,
    ).toBe('Emily')
  })

  it('renvoie une copie inchangée sans utilisateur', () => {
    const result = prefillShipping(validInput, null)
    expect(result).toEqual(validInput)
    expect(result).not.toBe(validInput)
  })
})

describe('resolveStep', () => {
  it("affiche la confirmation dès qu'une commande existe", () => {
    expect(resolveStep('4', 5, true)).toBe(5)
    expect(resolveStep(undefined, 1, true)).toBe(5)
  })

  it('renvoie à l’étape 1 si la confirmation est demandée sans commande', () => {
    expect(resolveStep('5', 5, false)).toBe(1)
  })

  it('se comporte comme parseStep pour les autres étapes', () => {
    expect(resolveStep('4', 5, false)).toBe(4)
    expect(resolveStep('2', 5, false)).toBe(3)
    expect(resolveStep('4', 1, false)).toBe(1)
  })
})

describe('buildCartAddBody', () => {
  it('construit le corps de POST /carts/add', () => {
    expect(
      buildCartAddBody(7, [
        { productId: 12, quantity: 2 },
        { productId: 30, quantity: 1 },
      ]),
    ).toEqual({
      userId: 7,
      products: [
        { id: 12, quantity: 2 },
        { id: 30, quantity: 1 },
      ],
    })
  })

  it("n'envoie que l'id et la quantité", () => {
    const item: CartItem = {
      productId: 5,
      quantity: 3,
      title: 'Champagne',
      category: 'groceries',
      unitPriceCents: 4500,
      stock: 10,
    }
    expect(buildCartAddBody(1, [item]).products).toEqual([
      { id: 5, quantity: 3 },
    ])
  })

  it('accepte un panier vide', () => {
    expect(buildCartAddBody(1, [])).toEqual({ userId: 1, products: [] })
  })
})

describe('formatOrderNumber', () => {
  it('préfixe l’id par CMD-', () => {
    expect(formatOrderNumber(51)).toBe('CMD-51')
    expect(formatOrderNumber(1)).toBe('CMD-1')
  })
})
