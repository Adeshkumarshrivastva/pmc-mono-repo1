'use server'

import { getPayloadClient } from '@/lib/payload'
import { reviewFormInput, type ReviewFormInput } from './reviews.input'

export async function createReview(input: ReviewFormInput) {
  const { website, ...data } = reviewFormInput.parse(input)
  // Pretend success to bots without storing anything.
  if (website) return { success: true }

  const payload = await getPayloadClient()
  await payload.create({
    collection: 'reviews',
    data: { ...data, status: 'pending' },
  })

  return { success: true }
}
