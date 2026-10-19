'use server'

import { getPayloadClient } from '@/payload/client'
import { getUserSession } from '@/lib/auth'
import { redirect } from 'next/navigation'

export async function getAssignedTasks() {
  const session = await getUserSession()

  if (!session) redirect('/signin')

  const email = session.user.email
  if (!email) redirect('/signin')

  const payload = await getPayloadClient()
  const tasks = await payload.find({
    collection: 'tasks',
    where: { ambassadorEmail: { equals: email } },
    limit: 100,
  })

  return tasks.docs
}
