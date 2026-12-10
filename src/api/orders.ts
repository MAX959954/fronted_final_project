import { ApiError } from './products'
import type { CartItem, Customer, DeliveryMethod, Order, PaymentMethod } from '@/types'

const API = import.meta.env.VITE_API_URL

/** True when a backend is configured. Without one, orders stay in the browser. */
export const hasOrderApi = Boolean(API)

export interface NewOrder {
  customer: Customer
  delivery: DeliveryMethod
  payment: PaymentMethod
  comment: string
  /** no prices: the server decides them */
  items: CartItem[]
}

/** Sends an order to the backend. Throws ApiError with status 409 when something is out of stock. */
export async function createOrder(order: NewOrder): Promise<Order> {
  let response: Response
  try {
    response = await fetch(`${String(API).replace(/\/$/, '')}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(order),
    })
  } catch (cause) {
    throw new ApiError('Network error while placing the order', undefined, { cause })
  }
  if (!response.ok) throw new ApiError(`Placing the order failed with HTTP ${response.status}`, response.status)
  return (await response.json()) as Order
}
