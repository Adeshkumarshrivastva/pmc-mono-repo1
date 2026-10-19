'use server'

import { getPayloadClient } from '@/payload/client'
import { getUserSession } from '@/lib/auth'
import { redirect } from 'next/navigation'

export async function getDailyReports() {
  const session = await getUserSession()

  if (!session) {
    redirect('/signin')
  }

  const email = session.user.email
  if (!email) {
    redirect('/signin')
  }

  const payload = await getPayloadClient()
  const updates = await payload.find({
    collection: 'daily-updates',
    where: {
      ambassadorEmail: {
        equals: email,
      },
    },
    depth: 1,
    sort: '-date',
    limit: 100,
  })

  return updates.docs
}
