import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { load, onExternalChange, save } from './persist'
import { useCatalogStore } from './catalog'
import { createOrder, hasOrderApi } from '@/api/orders'
import type { CartItem, CartLine, Customer, DeliveryMethod, Order, PaymentMethod } from '@/types'

export const FREE_SHIPPING_FROM = 300
export const COURIER_FEE = 15
export const MAX_QTY = 20

function isCartItem(v: unknown): v is CartItem {
  if (typeof v !== 'object' || v === null) return false
  const item = v as Partial<CartItem>
  return typeof item.id === 'string' && Number.isInteger(item.qty) && (item.qty ?? 0) > 0
}

const toItems = (saved: unknown): CartItem[] => (Array.isArray(saved) ? saved.filter(isCartItem) : [])
const loadItems = (): CartItem[] => toItems(load('cart', []))

function loadOrders(): Order[] {
  const saved = load('orders', [])
  return Array.isArray(saved) ? (saved as Order[]) : []
}

/**
 * "BL-" + the time in base 36 + four random characters, e.g. BL-MH2K9Q1C-7F3A. Two orders placed in the
 * same millisecond still differ, and the id is checked against the orders already kept in this browser.
 */
function newOrderId(): string {
  const taken = new Set(loadOrders().map((o) => o.id))
  let id: string
  do {
    id = `BL-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 4)}`.toUpperCase()
  } while (taken.has(id))
  return id
}

export interface OrderInput {
  customer: Customer
  delivery: DeliveryMethod
  payment: PaymentMethod
  comment: string
}

export const useCartStore = defineStore('cart', () => {
  const catalog = useCatalogStore()

  // Stored as { id, qty } only, so prices always come from the catalogue.
  const items = ref<CartItem[]>(loadItems())
  watch(items, (value) => save('cart', value), { deep: true })

  // Another tab changed the cart: show the same cart here.
  onExternalChange('cart', (saved) => {
    items.value = toItems(saved).filter((i) => catalog.status !== 'ready' || catalog.productById(i.id))
  })

  // Once the catalogue has arrived, forget lines for products it no longer has.
  watch(
    () => catalog.status,
    (status) => {
      if (status === 'ready') items.value = items.value.filter((i) => catalog.productById(i.id))
    },
    { immediate: true },
  )

  const lines = computed<CartLine[]>(() =>
    items.value.flatMap((i) => {
      const product = catalog.productById(i.id)
      return product ? [{ ...i, product, total: product.price * i.qty }] : []
    }),
  )

  const totalItems = computed(() => items.value.reduce((sum, i) => sum + i.qty, 0))
  const subtotal = computed(() => lines.value.reduce((sum, l) => sum + l.total, 0))
  const leftForFreeShipping = computed(() => Math.max(0, FREE_SHIPPING_FROM - subtotal.value))

  function shipping(method: DeliveryMethod = 'courier'): number {
    if (method === 'pickup' || subtotal.value === 0 || subtotal.value >= FREE_SHIPPING_FROM) return 0
    return COURIER_FEE
  }

  const qtyOf = (id: string): number => items.value.find((i) => i.id === id)?.qty ?? 0

  function add(id: string, qty = 1): void {
    const line = items.value.find((i) => i.id === id)
    if (line) line.qty = Math.min(MAX_QTY, line.qty + qty)
    else items.value.push({ id, qty: Math.min(MAX_QTY, qty) })
  }

  function setQty(id: string, qty: number): void {
    if (qty <= 0) return remove(id)
    const line = items.value.find((i) => i.id === id)
    if (line) line.qty = Math.min(MAX_QTY, qty)
  }

  function remove(id: string): void {
    items.value = items.value.filter((i) => i.id !== id)
  }

  function clear(): void {
    items.value = []
  }

  /** A copy stays in this browser so the confirmation page can show it, and the cart is emptied. */
  function keep(order: Order): Order {
    save('orders', [order, ...loadOrders()].slice(0, 20))
    clear()
    return order
  }

  /** Places the order with the backend if there is one, otherwise only in this browser. */
  async function checkout(input: OrderInput): Promise<Order> {
    if (!hasOrderApi) return placeOrder(input)
    const wanted = lines.value.map((l) => ({ id: l.id, qty: l.qty }))
    // If this throws, the cart is left as it was.
    return keep(await createOrder({ ...input, items: wanted }))
  }

  // No backend: the order is kept in this browser only.
  function placeOrder({ customer, delivery, payment, comment }: OrderInput): Order {
    const subtotalNow = subtotal.value
    const shippingNow = shipping(delivery)
    const order: Order = {
      id: newOrderId(),
      date: new Date().toISOString(),
      items: lines.value.map((l) => ({ id: l.id, qty: l.qty, price: l.product.price })),
      customer,
      delivery,
      payment,
      comment,
      subtotal: subtotalNow,
      shipping: shippingNow,
      total: subtotalNow + shippingNow,
    }
    return keep(order)
  }

  const findOrder = (id: string): Order | undefined => loadOrders().find((o) => o.id === id)

  return {
    items,
    lines,
    totalItems,
    subtotal,
    leftForFreeShipping,
    shipping,
    qtyOf,
    add,
    setQty,
    remove,
    clear,
    checkout,
    placeOrder,
    findOrder,
  }
})
