import { NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/payload'
import { isInternalRequest } from '@/lib/internal-auth'

export const dynamic = 'force-dynamic'

// All reviews (any status), for the portal admin dashboard's moderation queue
// (server-to-server only — the public site only ever sees approved reviews).
export async function GET(request: Request) {
  if (!isInternalRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'reviews',
    sort: '-createdAt',
    limit: 500,
    pagination: false,
    overrideAccess: true,
  })

  return NextResponse.json({
    reviews: docs.map((doc) => ({
      id: doc.id,
      name: doc.name,
      rating: doc.rating,
      message: doc.message,
      status: doc.status,
      createdAt: doc.createdAt,
    })),
  })
}
