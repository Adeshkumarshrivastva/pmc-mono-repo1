import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { createBookingInput } from './booking.input';
import { createBooking, getAllBookings, getBookingStats, getBookingWithPayments } from './booking.service';
import { authMiddleware, requirePermission } from '../../middleware/auth.middleware';
export const bookingApp = new Hono()
    .use(authMiddleware)
    .get('/all-bookings', authMiddleware, requirePermission(['ADMIN']), async (c) => getAllBookings(c))
    .get('/all-booking-stats', authMiddleware, requirePermission(['ADMIN']), async (c) => getBookingStats(c))
    .get('/:bookingId', async (c) => getBookingWithPayments(c, c.req.param('bookingId')))
    .post('/create', zValidator('json', createBookingInput), async (c) => createBooking(c, c.req.valid('json')))
    .post('/create', authMiddleware, requirePermission(['PATIENT']), zValidator('json', createBookingInput), async (c) => createBooking(c, c.req.valid('json')));
