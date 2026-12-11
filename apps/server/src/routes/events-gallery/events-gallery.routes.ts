import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import type { HonoContext } from '../../lib/context'
import { authMiddleware, requirePermission } from '../../middleware/auth.middleware'
import { listEventsGalleryImages, reorderEventsGallery } from './events-gallery.service'
import { reorderEventsGalleryInput } from './events-gallery.input'

export const eventsGalleryApp = new Hono<{ Variables: HonoContext }>()
  .get('/', authMiddleware, requirePermission(['ADMIN']), (c) => listEventsGalleryImages(c))
  .post('/reorder', authMiddleware, requirePermission(['ADMIN']), zValidator('json', reorderEventsGalleryInput), (c) =>
    reorderEventsGallery(c, c.req.valid('json')),
  )
