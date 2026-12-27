export interface ShippingFormData {
  fullName: string
  address: string
  postalCode: string
  city: string
  phone: string
}

export type ShippingField = keyof ShippingFormData

export type ShippingErrors = Partial<Record<ShippingField, string>>

export interface ShippingErrorItem {
  field: ShippingField
  message: string
}

export type ShippingValidation =
  | { success: true; data: ShippingFormData }
  | { success: false; errors: ShippingErrors }

export type PaymentMethod = 'card' | 'transfer'

export interface CheckoutStep {
  id: number
  label: string
}

// ---------- POST /carts/add (DummyJSON) ----------

export interface CartAddProduct {
  id: number
  quantity: number
}

export interface CartAddBody {
  userId: number
  products: CartAddProduct[]
}

// DummyJSON renvoie le panier simulé ; seul l'id nous sert (numéro de commande).
export interface CartAddResponse {
  id: number
  userId?: number
  total?: number
  totalProducts?: number
  totalQuantity?: number
}
