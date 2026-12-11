import { Hono } from 'hono';
import { authMiddleware, requirePermission } from '../../middleware/auth.middleware';
import { getPayments } from './payment.service';
export const paymentApp = new Hono().get('/payments', authMiddleware, requirePermission(['ADMIN']), (c) => getPayments(c));
