'use server'

import { getPayloadClient } from '@/payload/client'
import { getUserSession } from '@/lib/auth'
import { prisma } from '@/server/db'
import { redirect } from 'next/navigation'

export async function getAssignedTasks() {
  const session = await getUserSession()

  if (!session) redirect('/signin')

  const email = session.user.email
  if (!email) redirect('/signin')

  // Ambassadors sign in by phone, not email, so match a task by whichever the
  // admin filled in when assigning it.
  const user = await prisma.user.findUnique({ where: { id: session.user.id } })

  const payload = await getPayloadClient()
  const tasks = await payload.find({
    collection: 'tasks',
    where: {
      or: [
        { ambassadorEmail: { equals: email } },
        ...(user?.mobileNumber ? [{ ambassadorPhone: { equals: user.mobileNumber } }] : []),
      ],
    },
    limit: 100,
  })

  return tasks.docs
}
