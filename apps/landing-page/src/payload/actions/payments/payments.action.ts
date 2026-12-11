'use server'

import { createHmac, timingSafeEqual } from 'node:crypto'
import Razorpay from 'razorpay'
import { env } from '@/env'
import { TRIAL_SESSION_AMOUNT } from '@/lib/constants'
import { DUBAI_SESSION_AED } from '@/lib/dubai-rates'
import { getPayloadClient } from '@/lib/payload'
import { apiUrl } from '@/lib/api'
import { INTERNAL_SECRET_HEADER } from '@/lib/internal-auth'
import { createOrder, generateId, type OrderRecord } from '@/lib/mind-check/store'
import type { Souvenir } from '@/payload/types'

const razorpay = new Razorpay({
  key_id: env.RAZORPAY_KEY_ID,
  key_secret: env.RAZORPAY_KEY_SECRET,
})

const PAYMENT_FAILED_MESSAGE = 'Payment verification failed. Please contact support before trying again.'

export type CatalogKind = 'package' | 'card' | 'souvenir'

type CatalogOrderInput = {
  kind: CatalogKind
  // package/card: slug, souvenir: product id
  key: string
}

// Price (and display name) is always looked up on the server from the CMS. The client only says which item it wants.
async function resolveCatalogItem({ kind, key }: CatalogOrderInput): Promise<{ name: string; price: number }> {
  const payload = await getPayloadClient()
  let price: unknown
  let name: unknown

  if (kind === 'souvenir') {
    const result = await payload.find({ collection: 'souvenirs', depth: 0, limit: 1 })
    const souvenir = result.docs[0] as Souvenir | undefined
    const product = souvenir?.products?.find((item) => item.id === key)
    price = product?.price
    name = product?.productName
  } else {
    const home = await payload.findGlobal({ slug: 'home' })

    if (kind === 'package') {
      const pkg = home.packagesSection?.availablePackages?.find((item) => item.slug === key)
      price = pkg?.price
      name = pkg?.name
    } else {
      const cards = home.cardSection?.cards?.[0]
      const slots = [
        { slug: cards?.card1Slug, price: cards?.card1Price, name: cards?.card1Name },
        { slug: cards?.card2Slug, price: cards?.card2Price, name: cards?.card2Name },
        { slug: cards?.card3Slug, price: cards?.card3Price, name: cards?.card3Name },
      ]
      const slot = slots.find((item) => item.slug === key)
      price = slot?.price
      name = slot?.name
    }
  }

  const amount = Number(price)
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('This item is not available for online payment right now.')
  }
  return { name: typeof name === 'string' && name ? name : key, price: amount }
}

async function resolveCatalogPrice(input: CatalogOrderInput): Promise<number> {
  return (await resolveCatalogItem(input)).price
}

// Local development only: test-mode checkout without a server order, so the flow can be tried without Razorpay.
const DEV_TEST_KEY_ID = 'rzp_test_JNSOKgtrfEng3Y'
const isProduction = process.env.NODE_ENV === 'production'

// The checkout must open with the key of the account that created the order, so hand the
// browser the server's own runtime key (as the Mind Check checkout does). Reading only
// NEXT_PUBLIC_RAZORPAY_KEY_ID broke production: it is baked in at build time, and the live
// build was made without it, so every checkout said "payment is currently unavailable".
function checkoutKeyId(): string {
  return env.RAZORPAY_KEY_ID || env.NEXT_PUBLIC_RAZORPAY_KEY_ID || (isProduction ? '' : DEV_TEST_KEY_ID)
}

// Creates a Razorpay order for a CMS item. In production it throws on failure; in development it falls back to test mode.
export async function createCatalogOrder(input: CatalogOrderInput) {
  const keyId = checkoutKeyId()
  if (!keyId) {
    throw new Error('Online payment is currently unavailable. Please contact us for assistance.')
  }

  const amount = await resolveCatalogPrice(input)
  const amountPaise = Math.round(amount * 100)

  try {
    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: `${input.kind}_${Date.now()}`,
      notes: { kind: input.kind, key: input.key },
    })

    if (!order) throw new Error('Razorpay did not return an order.')

    return { orderId: order.id as string | null, amount: amountPaise, currency: 'INR', keyId, testMode: false }
  } catch (error) {
    console.error('Error creating catalog order:', error)
    if (!isProduction) {
      return { orderId: null, amount: amountPaise, currency: 'INR', keyId, testMode: true }
    }
    throw new Error('Could not start payment. Please try again.')
  }
}

// Amounts are in the currency's smallest unit (paise / fils).
const TRIAL_SESSION_CHARGES = {
  india: { amount: TRIAL_SESSION_AMOUNT * 100, currency: 'INR' },
  dubai: { amount: DUBAI_SESSION_AED * 100, currency: 'AED' },
}

export async function createTrialSessionOrder(country: 'india' | 'dubai' = 'india') {
  const charge = country === 'dubai' ? TRIAL_SESSION_CHARGES.dubai : TRIAL_SESSION_CHARGES.india
  const keyId = checkoutKeyId()
  if (!keyId) {
    throw new Error('Online payment is currently unavailable. Please contact us for assistance.')
  }
  try {
    const order = await razorpay.orders.create({
      ...charge,
      receipt: `trial_${Date.now()}`,
    })

    if (!order) {
      throw new Error('Razorpay did not return an order.')
    }

    return { orderId: order.id, keyId, ...charge }
  } catch (error) {
    console.error('Error creating trial session order:', error)
    throw new Error('Could not start payment. Please try again.')
  }
}

type VerifyPaymentInput = {
  orderId: string
  paymentId: string
  signature: string
}

// Checks the Razorpay HMAC signature, then asks Razorpay that the payment is captured for this order and amount.
// Without `allowed`, the payment must be in rupees and match its order.
async function assertCapturedPayment(
  { orderId, paymentId, signature }: VerifyPaymentInput,
  allowed?: { amount: number; currency: string }[],
) {
  if (!orderId || !paymentId || !/^[a-f\d]{64}$/i.test(signature)) {
    throw new Error(PAYMENT_FAILED_MESSAGE)
  }

  const expectedSignature = createHmac('sha256', env.RAZORPAY_KEY_SECRET).update(`${orderId}|${paymentId}`).digest()
  const receivedSignature = Buffer.from(signature, 'hex')

  if (receivedSignature.length !== expectedSignature.length || !timingSafeEqual(receivedSignature, expectedSignature)) {
    throw new Error(PAYMENT_FAILED_MESSAGE)
  }

  try {
    const [order, payment] = await Promise.all([razorpay.orders.fetch(orderId), razorpay.payments.fetch(paymentId)])
    const expected = allowed ?? [{ amount: Number(order.amount), currency: 'INR' }]

    if (
      payment.order_id !== orderId ||
      payment.status !== 'captured' ||
      payment.amount !== order.amount ||
      payment.currency !== order.currency ||
      !expected.some((charge) => charge.amount === payment.amount && charge.currency === payment.currency)
    ) {
      throw new Error('Payment is not captured for the expected amount.')
    }

    return { amount: Number(payment.amount) / 100, currency: payment.currency === 'AED' ? ('AED' as const) : ('INR' as const) }
  } catch (error) {
    console.error('Error verifying payment:', error)
    throw new Error(PAYMENT_FAILED_MESSAGE)
  }
}

type VerifyCatalogPaymentInput = VerifyPaymentInput & {
  // Present for package/card bookings only (not souvenir): records the order for the
  // reception desk and sends the customer a confirmation email.
  catalog?: {
    kind: 'package' | 'card'
    key: string
    customer: { name: string; email: string; phone: string }
  }
}

// Writes into the same order store the Mind Check funnel uses, so these purchases show up
// on the reception desk exactly like Mind Check package orders already do (see
// apps/server's reception.sources.ts, which already reads this store).
async function recordCatalogOrder(input: {
  kind: 'package' | 'card'
  key: string
  name: string
  price: number
  customer: { name: string; email: string; phone: string }
}) {
  const orderId = generateId('order')
  const order: OrderRecord = {
    id: orderId,
    receipt: `rcpt_${orderId}`,
    status: 'paid',
    customer: { name: input.customer.name, phone: input.customer.phone, email: input.customer.email, age: 0, gender: '', city: '' },
    items: [{ packageId: input.key, name: input.name, price: input.price }],
    total: input.price,
    createdAt: new Date().toISOString(),
    contacted: false,
    checkIns: [],
    source: `catalog-${input.kind}`,
  }
  await createOrder(order)
}

// Best-effort: the customer's payment has already succeeded, so a notification failure
// here must never surface as a payment failure.
async function notifyPurchase(input: { to: string; name: string; itemTitle: string; amount: number; kind: string }) {
  if (!env.INTERNAL_API_SECRET) return
  try {
    await fetch(apiUrl('/internal/purchase-email'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', [INTERNAL_SECRET_HEADER]: env.INTERNAL_API_SECRET },
      body: JSON.stringify(input),
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    })
  } catch (error) {
    console.error('Purchase confirmation email request failed:', error)
  }
}

// Used by the package, card and souvenir checkout after the Razorpay modal succeeds.
export async function verifyCatalogPayment(input: VerifyCatalogPaymentInput) {
  await assertCapturedPayment(input)

  if (input.catalog) {
    const { kind, key, customer } = input.catalog
    try {
      const { name, price } = await resolveCatalogItem({ kind, key })
      await recordCatalogOrder({ kind, key, name, price, customer })
      await notifyPurchase({ to: customer.email, name: customer.name, itemTitle: name, amount: price, kind })
    } catch (error) {
      // The payment itself already succeeded; never fail the user-facing flow over
      // bookkeeping or the confirmation email.
      console.error('Post-payment bookkeeping failed:', error)
    }
  }

  return { ok: true as const }
}

export async function verifyTrialSessionPayment(input: VerifyPaymentInput) {
  return assertCapturedPayment(input, Object.values(TRIAL_SESSION_CHARGES))
}
