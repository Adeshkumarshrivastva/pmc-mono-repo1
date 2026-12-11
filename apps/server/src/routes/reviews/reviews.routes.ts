import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import type { HonoContext } from '../../lib/context'
import { authMiddleware, requirePermission } from '../../middleware/auth.middleware'
import { listReviews, moderateReview } from './reviews.service'
import { moderateReviewInput } from './reviews.input'

export const reviewsApp = new Hono<{ Variables: HonoContext }>()
  .get('/', authMiddleware, requirePermission(['ADMIN']), (c) => listReviews(c))
  .patch('/:reviewId', authMiddleware, requirePermission(['ADMIN']), zValidator('json', moderateReviewInput), (c) =>
    moderateReview(c, c.req.param('reviewId'), c.req.valid('json')),
  )
