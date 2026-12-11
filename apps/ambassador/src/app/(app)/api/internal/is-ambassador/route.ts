import { NextResponse, type NextRequest } from 'next/server'
import { prisma } from '@/server/db'

// Lets the academy (apps/server) ask "is this mobile number an approved
// ambassador?" so ambassadors get academy courses for free. Guarded by the
// same shared secret as the other internal routes.
export async function GET(req: NextRequest) {
  const secret = process.env.INTERNAL_API_SECRET
  if (!secret || req.headers.get('x-internal-secret') !== secret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Numbers are stored with or without a country code, so compare the last 10 digits.
  const last10 = (req.nextUrl.searchParams.get('phone') ?? '').replace(/\D/g, '').slice(-10)
  if (last10.length !== 10) {
    return NextResponse.json({ error: 'Invalid phone' }, { status: 400 })
  }

  const enrollment = await prisma.enrollment.findFirst({
    where: { status: 'APPROVED', mobileNumber: { endsWith: last10 } },
    select: { id: true },
  })
  return NextResponse.json({ isAmbassador: !!enrollment })
}
