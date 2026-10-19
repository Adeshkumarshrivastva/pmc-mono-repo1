'use server'

import { prisma } from '@/server/db'
import { getUserSession } from '@/lib/auth'

export async function deleteEnrollmentAction(id: string) {
  const session = await getUserSession()
  if (!session?.user || session.user.type !== 'ADMIN') {
    throw new Error('Unauthorized')
  }

  try {
    await prisma.videoKyc.deleteMany({ where: { enrollmentId: id } })
  } catch {}

  await prisma.enrollment.delete({ where: { id } })
}
