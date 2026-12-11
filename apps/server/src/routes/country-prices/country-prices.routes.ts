import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import z from 'zod'
import type { HonoContext } from '../../lib/context'
import { prisma } from '../../lib/db'
import { authMiddleware, requirePermission } from '../../middleware/auth.middleware'

const saveCountryPricesInput = z.object({
  countryPrices: z
    .array(
      z.object({
        country: z.string().trim().min(2).max(60),
        // only currencies with two decimal places, as the Razorpay amount is sent in hundredths
        currency: z.enum(['INR', 'USD', 'GBP', 'EUR', 'CAD', 'AUD', 'AED']),
        ratePer100: z.number().positive().nullable(),
      }),
    )
    .max(250)
    .refine((rows) => new Set(rows.map((row) => row.country.toLowerCase())).size === rows.length, {
      message: 'Each country can be listed only once',
    }),
})

function listCountryPrices() {
  return prisma.countryPrice.findMany({ select: { country: true, currency: true, ratePer100: true } })
}

export const countryPricesApp = new Hono<{ Variables: HonoContext }>()
  .get('/', async (c) => c.json({ countryPrices: await listCountryPrices() }))
  .put('/', authMiddleware, requirePermission(['ADMIN']), zValidator('json', saveCountryPricesInput), async (c) => {
    const { countryPrices } = c.req.valid('json')

    await prisma.$transaction([
      prisma.countryPrice.deleteMany(),
      ...countryPrices.map((data) => prisma.countryPrice.create({ data })),
    ])

    return c.json({ countryPrices: await listCountryPrices() })
  })
