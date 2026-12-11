import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getPayloadClient } from '@/lib/payload'
import { isInternalRequest } from '@/lib/internal-auth'
import { getURLFromMedia } from '@/payload/utils'

export const dynamic = 'force-dynamic'

// Events & Camps gallery images (the `events` Payload global's imagesSection.images array) —
// lets the portal admin dashboard list and reorder them without needing the Payload admin panel.
export async function GET(request: Request) {
  if (!isInternalRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const payload = await getPayloadClient()
  const events = await payload.findGlobal({ slug: 'events' })
  const images = events.imagesSection?.images ?? []

  return NextResponse.json({
    images: images.map((item) => ({
      id: item.id,
      url: getURLFromMedia(item.image),
      caption: item.caption ?? null,
    })),
  })
}

const reorderInput = z.object({
  order: z.array(z.string()).min(1),
})

// Rewrites imagesSection.images in the given order — `order` is every row's Payload-assigned id,
// in the new display order (server-to-server only).
export async function PATCH(request: Request) {
  if (!isInternalRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  const parsed = reorderInput.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid order' }, { status: 400 })
  }

  const payload = await getPayloadClient()
  const events = await payload.findGlobal({ slug: 'events' })
  const images = events.imagesSection?.images ?? []
  const byId = new Map(images.map((item) => [item.id, item]))

  if (parsed.data.order.length !== images.length || parsed.data.order.some((id) => !byId.has(id))) {
    return NextResponse.json({ error: 'Order does not match the current images' }, { status: 400 })
  }

  const reordered = parsed.data.order.map((id) => byId.get(id)!)

  await payload.updateGlobal({
    slug: 'events',
    data: { imagesSection: { ...events.imagesSection, images: reordered } },
    overrideAccess: true,
  })

  return NextResponse.json({ success: true })
}
