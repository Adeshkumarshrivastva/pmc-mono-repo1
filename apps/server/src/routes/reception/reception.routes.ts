import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import z from 'zod'
import type { HonoContext } from '../../lib/context'
import { authMiddleware, blockAssistantReception, requirePermission } from '../../middleware/auth.middleware'
import {
  addNoteInput,
  createClinicBookingInput,
  bookingKeyParams,
  listBookingsQuery,
  updateFollowUpInput,
  updatePortalBookingStatusInput,
} from './reception.input'
import {
  addFollowUpNote,
  createClinicBooking,
  deleteClinicBooking,
  getDeskBooking,
  getDeskSummary,
  getHrmsLink,
  listDeskBookings,
  updateFollowUp,
  updateClinicBookingStatus,
  updatePortalBookingStatus,
} from './reception.service'

export const receptionApp = new Hono<{ Variables: HonoContext }>()
  .use(authMiddleware, requirePermission(['RECEPTION', 'ADMIN']), blockAssistantReception)
  .get('/summary', (c) => getDeskSummary(c))
  .get('/hrms-link', (c) => getHrmsLink(c))
  .get('/bookings', zValidator('query', listBookingsQuery), (c) => listDeskBookings(c, c.req.valid('query')))
  .get('/bookings/:source/:externalId', zValidator('param', bookingKeyParams), (c) => {
    const { source, externalId } = c.req.valid('param')
    return getDeskBooking(c, source, externalId)
  })
  .patch(
    '/bookings/:source/:externalId/follow-up',
    zValidator('param', bookingKeyParams),
    zValidator('json', updateFollowUpInput),
    (c) => {
      const { source, externalId } = c.req.valid('param')
      return updateFollowUp(c, source, externalId, c.req.valid('json'))
    },
  )
  .post(
    '/bookings/:source/:externalId/notes',
    zValidator('param', bookingKeyParams),
    zValidator('json', addNoteInput),
    (c) => {
      const { source, externalId } = c.req.valid('param')
      return addFollowUpNote(c, source, externalId, c.req.valid('json'))
    },
  )
  .patch(
    '/portal-bookings/:bookingId/status',
    zValidator('param', z.object({ bookingId: z.string().min(1) })),
    zValidator('json', updatePortalBookingStatusInput),
    (c) => updatePortalBookingStatus(c, c.req.valid('param').bookingId, c.req.valid('json')),
  )
  .post('/clinic-bookings', zValidator('json', createClinicBookingInput), (c) =>
    createClinicBooking(c, c.req.valid('json')),
  )
  .patch(
    '/clinic-bookings/:bookingId/status',
    zValidator('param', z.object({ bookingId: z.string().min(1) })),
    zValidator('json', updatePortalBookingStatusInput),
    (c) => updateClinicBookingStatus(c, c.req.valid('param').bookingId, c.req.valid('json')),
  )
  .delete('/clinic-bookings/:bookingId', zValidator('param', z.object({ bookingId: z.string().min(1) })), (c) =>
    deleteClinicBooking(c, c.req.valid('param').bookingId),
  )
