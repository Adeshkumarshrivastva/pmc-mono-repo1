import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getPayloadClient } from '@/lib/payload'
import { isInternalRequest } from '@/lib/internal-auth'

export const dynamic = 'force-dynamic'

const moderateInput = z.object({
  status: z.enum(['approved', 'rejected', 'pending']),
})

// Approve/reject a review from the portal admin dashboard (server-to-server only).
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isInternalRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const body = await request.json().catch(() => null)
  const parsed = moderateInput.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
  }

  const payload = await getPayloadClient()
  try {
    await payload.update({
      collection: 'reviews',
      id,
      data: { status: parsed.data.status },
      overrideAccess: true,
    })
  } catch {
    return NextResponse.json({ error: 'Review not found' }, { status: 404 })
  }

  return NextResponse.json({ success: true })
}
