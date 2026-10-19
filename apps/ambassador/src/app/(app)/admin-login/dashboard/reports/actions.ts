'use server'

import { getPayloadClient } from '@/payload/client'

export async function getAdminTaskReports() {
  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: 'tasks',
    limit: 500,
    sort: '-createdAt',
  })
  return result.docs
}

export async function getAdminDailyUpdateReports() {
  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: 'daily-updates',
    depth: 1,
    limit: 500,
    sort: '-date',
  })
  return result.docs
}
