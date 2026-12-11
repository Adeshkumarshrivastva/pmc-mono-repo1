import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { auth } from './lib/auth'
import { userApp } from './routes/user'
import { type HonoContext } from './lib/context'
import { config } from './config'
import { invariant } from './lib/utils'
import { expertsApp } from './routes/experts/experts.routes'
import { verificationApp } from './routes/verification/verification.routes'
import { countryPricesApp } from './routes/country-prices/country-prices.routes'
import { bookingApp } from './routes/booking/booking.routes'
import { webhooksApp } from './routes/webhooks/webhooks.routes'
import { servicesApp } from './routes/services/services.routes'
import { fileApp } from './routes/file/file.routes'
import { shareApp } from './routes/billing/share.routes'
import { paymentApp } from './routes/payment/payment.routes'
import { patientApp } from './routes/patient/patient.routes'
import { adminApp } from './routes/admin/admin.routes'
import { academyApp } from './routes/academy/academy.routes'
import { internalApp } from './routes/internal/internal.routes'
import { receptionApp } from './routes/reception/reception.routes'
import { billingApp } from './routes/billing/billing.routes'
import { reviewsApp } from './routes/reviews/reviews.routes'
import { eventsGalleryApp } from './routes/events-gallery/events-gallery.routes'

invariant(config, 'config must be present')

const app = new Hono<{ Variables: HonoContext }>()
  .basePath('/server')
  .use(
    cors({
      origin: config.cors.origin,
      credentials: true,
      exposeHeaders: ['Content-Length'],
      allowMethods: ['POST', 'GET', 'PATCH', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization'],
    }),
  )
  .get('/', (c) => {
    return c.json({ message: 'Hello World' })
  })
  .on(['POST', 'GET', 'PATCH', 'DELETE', 'OPTIONS'], '/auth/*', (c) => {
    return auth.handler(c.req.raw)
  })
  .route('/experts', expertsApp)
  .route('/verification', verificationApp)
  .route('/webhooks', webhooksApp)
  .route('/user', userApp)
  .route('/booking', bookingApp)
  .route('/country-prices', countryPricesApp)
  .route('/service', servicesApp)
  .route('/file', fileApp)
  .route('/share', shareApp)
  .route('/payment', paymentApp)
  .route('/patient', patientApp)
  .route('/admin', adminApp)
  .route('/academy', academyApp)
  .route('/internal', internalApp)
  .route('/reception', receptionApp)
  .route('/billing', billingApp)
  .route('/admin/reviews', reviewsApp)
  .route('/admin/events-gallery', eventsGalleryApp)

export { app }
export type App = typeof app
