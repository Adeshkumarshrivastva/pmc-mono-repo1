import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/server/db'

// Lets the main site's CMS (apps/landing-page) grant/revoke admin-dashboard
// access to this app directly — an alternative to the Google-sign-in path
// (restricted to a few email domains), for people who sign in by mobile + OTP
// instead. Guarded by the same shared secret the other internal routes use.
function assertInternalSecret(req: NextRequest) {
  const secret = process.env.INTERNAL_API_SECRET
  if (!secret || req.headers.get('x-internal-secret') !== secret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  return null
}

const grantInput = z.object({
  name: z.string().trim().min(1),
  email: z.string().trim().email(),
  mobileNumber: z.string().trim().min(10),
})

export async function PUT(req: NextRequest) {
  const unauthorized = assertInternalSecret(req)
  if (unauthorized) return unauthorized

  const parsed = grantInput.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input' }, { status: 400 })
  }
  const { name, email, mobileNumber } = parsed.data

  // One mobile number can only be one admin login, or the newer save would
  // silently take over the older account's number.
  const clash = await prisma.user.findFirst({
    where: { mobileNumber, email: { not: email } },
  })
  if (clash) {
    return NextResponse.json(
      { error: `${mobileNumber} is already used by another admin (${clash.email}).` },
      { status: 409 },
    )
  }

  try {
    await prisma.user.upsert({
      where: { email_type: { email, type: 'ADMIN' } },
      create: { name, email, mobileNumber, type: 'ADMIN' },
      update: { name, mobileNumber },
    })
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not grant admin access' },
      { status: 500 },
    )
  }
}

export async function DELETE(req: NextRequest) {
  const unauthorized = assertInternalSecret(req)
  if (unauthorized) return unauthorized

  const email = new URL(req.url).searchParams.get('email')
  if (!email) return NextResponse.json({ error: 'Missing email' }, { status: 400 })

  await prisma.user.deleteMany({ where: { email, type: 'ADMIN' } })
  return NextResponse.json({ success: true })
}
