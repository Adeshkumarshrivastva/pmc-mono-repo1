import { Hono } from 'hono'
import type { HonoContext } from '../../lib/context'
import { academyPurchaseConfirmation, paymentConfirmation } from './webhooks.service'
import { academyPurchaseConfirmationInput, paymentConfirmationInput } from './webhooks.input'
import { verifyWebhookSignature } from '../../lib/razorpay'
import { RECEPTION_ORDER_KIND } from '../billing/billing.lib'

// Every Razorpay webhook receives every order's events. Reception billing confirms its own
// orders at checkout, so acknowledge those here instead of failing validation (Razorpay
// retries, and eventually disables, webhooks that keep failing).
function isReceptionOrder(json: unknown) {
  const notes = (json as { payload?: { order?: { entity?: { notes?: { kind?: unknown } } } } })?.payload?.order?.entity
    ?.notes
  return notes?.kind === RECEPTION_ORDER_KIND
}

export const webhooksApp = new Hono<{ Variables: HonoContext }>()
  .post('/razorpay/payment-confirmation', async (c) => {
    // Read the raw body first: the signature is computed over the exact bytes Razorpay sent.
    const rawBody = await c.req.text()

    if (!verifyWebhookSignature(rawBody, c.req.header('x-razorpay-signature'))) {
      return c.json({ error: 'Invalid webhook signature' }, 401)
    }

    let json: unknown
    try {
      json = JSON.parse(rawBody)
    } catch {
      return c.json({ error: 'Invalid JSON' }, 400)
    }

    if (isReceptionOrder(json)) return c.json({ success: true, ignored: true })

    const parsed = paymentConfirmationInput.safeParse(json)
    if (!parsed.success) {
      return c.json({ error: 'Invalid payload' }, 400)
    }

    return paymentConfirmation(c, parsed.data)
  })
  .post('/razorpay/academy-purchase-confirmation', async (c) => {
    const rawBody = await c.req.text()

    if (!verifyWebhookSignature(rawBody, c.req.header('x-razorpay-signature'))) {
      return c.json({ error: 'Invalid webhook signature' }, 401)
    }

    let json: unknown
    try {
      json = JSON.parse(rawBody)
    } catch {
      return c.json({ error: 'Invalid JSON' }, 400)
    }

    if (isReceptionOrder(json)) return c.json({ success: true, ignored: true })

    const parsed = academyPurchaseConfirmationInput.safeParse(json)
    if (!parsed.success) {
      return c.json({ error: 'Invalid payload' }, 400)
    }

    return academyPurchaseConfirmation(c, parsed.data)
  })
