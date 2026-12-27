import { z } from 'zod'
import { parsePositiveInt } from './params'
import type { CartItem } from './cart'
import type {
  CartAddBody,
  CheckoutStep,
  ShippingErrorItem,
  ShippingErrors,
  ShippingField,
  ShippingFormData,
  ShippingValidation,
} from '../types/checkout'
import type { User } from '../types/dummyjson'

export const CHECKOUT_STEPS: readonly CheckoutStep[] = [
  { id: 1, label: 'Panier' },
  { id: 2, label: 'Connexion' },
  { id: 3, label: 'Coordonnées' },
  { id: 4, label: 'Livraison et paiement' },
  { id: 5, label: 'Confirmation' },
]

export const SHIPPING_FIELDS = [
  'fullName',
  'address',
  'postalCode',
  'city',
  'phone',
] as const satisfies readonly ShippingField[]

const POSTAL_CODE_PATTERN = /^\d{5}$/
const FRENCH_PHONE_PATTERN = /^(?:(?:\+|00)33|0)[1-9](?:[ .-]?\d{2}){4}$/

export const shippingSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, { error: 'Le nom complet doit contenir au moins 2 caractères.' }),
  address: z
    .string()
    .trim()
    .min(5, { error: 'L’adresse doit contenir au moins 5 caractères.' }),
  postalCode: z.string().trim().regex(POSTAL_CODE_PATTERN, {
    error: 'Le code postal doit contenir exactement 5 chiffres.',
  }),
  city: z.string().trim().min(1, { error: 'La ville est obligatoire.' }),
  phone: z.string().trim().regex(FRENCH_PHONE_PATTERN, {
    error:
      'Indiquez un numéro de téléphone français valide (ex. 06 12 34 56 78).',
  }),
})

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isShippingField(value: unknown): value is ShippingField {
  return (
    typeof value === 'string' &&
    (SHIPPING_FIELDS as readonly string[]).includes(value)
  )
}

/**
 * Ramène l'entrée à un objet dont chaque champ est une chaîne :
 * une valeur absente ou non textuelle devient '', pour que Zod
 * produise toujours un message français et jamais un message technique.
 */
function normalizeShippingInput(input: unknown): ShippingFormData {
  const source = isRecord(input) ? input : {}
  const read = (field: ShippingField): string => {
    const value = source[field]
    return typeof value === 'string' ? value : ''
  }
  return {
    fullName: read('fullName'),
    address: read('address'),
    postalCode: read('postalCode'),
    city: read('city'),
    phone: read('phone'),
  }
}

export function validateShipping(input: unknown): ShippingValidation {
  const result = shippingSchema.safeParse(normalizeShippingInput(input))
  if (result.success) {
    return { success: true, data: result.data }
  }

  const errors: ShippingErrors = {}
  for (const issue of result.error.issues) {
    const field = issue.path[0]
    if (isShippingField(field) && errors[field] === undefined) {
      errors[field] = issue.message
    }
  }
  return { success: false, errors }
}

export function listShippingErrors(
  errors: ShippingErrors,
): ShippingErrorItem[] {
  const items: ShippingErrorItem[] = []
  for (const field of SHIPPING_FIELDS) {
    const message = errors[field]
    if (message !== undefined) items.push({ field, message })
  }
  return items
}

export function getStepTitle(step: number): string {
  const current = CHECKOUT_STEPS.find((item) => item.id === step)
  if (!current) return 'Commande · ChampaShop'
  return `Étape ${current.id} sur ${CHECKOUT_STEPS.length} – ${current.label} · ChampaShop`
}

const FIRST_STEP = 1
const LOGIN_STEP = 2
const DETAILS_STEP = 3
const LAST_STEP = CHECKOUT_STEPS.length

/**
 * Lit l'étape demandée dans `?etape=`. Renvoie 1 si la valeur est invalide,
 * plafonne à l'étape la plus avancée déjà atteinte et saute l'étape
 * Connexion (2), déjà couverte par le middleware auth.
 */
export function parseStep(raw: unknown, maxReached: number): number {
  const requested = parsePositiveInt(raw) ?? FIRST_STEP
  const ceiling = Math.min(Math.max(maxReached, FIRST_STEP), LAST_STEP)
  const step = Math.min(requested, ceiling)
  return step === LOGIN_STEP ? DETAILS_STEP : step
}

export function getNextStep(step: number): number {
  if (step === FIRST_STEP) return DETAILS_STEP
  return Math.min(step + 1, LAST_STEP)
}

export function getPreviousStep(step: number): number {
  if (step === DETAILS_STEP) return FIRST_STEP
  return Math.max(step - 1, FIRST_STEP)
}

/**
 * Pré-remplit les coordonnées à partir du profil connecté, sans jamais
 * écraser un champ que l'utilisateur a déjà saisi (non vide).
 * Le profil DummyJSON ne fournit que le prénom et le nom.
 */
export function prefillShipping(
  current: ShippingFormData,
  user: Pick<User, 'firstName' | 'lastName'> | null,
): ShippingFormData {
  if (!user) return { ...current }
  const fullName = [user.firstName, user.lastName]
    .map((part) => part.trim())
    .filter((part) => part !== '')
    .join(' ')
  return {
    ...current,
    fullName: current.fullName.trim() === '' ? fullName : current.fullName,
  }
}

/**
 * Étape réellement affichée. Avec un numéro de commande, on reste sur la
 * confirmation (le panier vient d'être vidé, rien ne doit être renvoyé) ;
 * sans numéro, la confirmation est inaccessible et on repart à l'étape 1.
 */
export function resolveStep(
  raw: unknown,
  maxReached: number,
  hasOrder: boolean,
): number {
  if (hasOrder) return LAST_STEP
  const step = parseStep(raw, maxReached)
  return step === LAST_STEP ? FIRST_STEP : step
}

export function buildCartAddBody(
  userId: number,
  items: readonly Pick<CartItem, 'productId' | 'quantity'>[],
): CartAddBody {
  return {
    userId,
    products: items.map((item) => ({
      id: item.productId,
      quantity: item.quantity,
    })),
  }
}

export function formatOrderNumber(id: number): string {
  return `CMD-${id}`
}
