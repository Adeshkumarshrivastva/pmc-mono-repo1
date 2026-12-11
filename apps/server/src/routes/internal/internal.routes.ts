import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import z from 'zod'
import type { HonoContext } from '../../lib/context'
import { requireInternalSecret } from '../../middleware/internal.middleware'
import { grantReceptionAccessInput, purchaseEmailInput, receptionPhoneNumber } from './internal.input'
import { grantReceptionAccess, revokeReceptionAccess, sendPurchaseEmail } from './internal.service'

// Server-to-server only (called by the landing page's Payload CMS hooks).
export const internalApp = new Hono<{ Variables: HonoContext }>()
  .use(requireInternalSecret)
  .put('/receptionists', zValidator('json', grantReceptionAccessInput), (c) =>
    grantReceptionAccess(c, c.req.valid('json')),
  )
  .delete('/receptionists/:phoneNumber', zValidator('param', z.object({ phoneNumber: receptionPhoneNumber })), (c) =>
    revokeReceptionAccess(c, c.req.valid('param').phoneNumber),
  )
  .post('/purchase-email', zValidator('json', purchaseEmailInput), (c) => sendPurchaseEmail(c, c.req.valid('json')))
