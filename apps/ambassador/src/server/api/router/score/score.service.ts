import { getPayloadClient } from '@/payload/client'
import { GetQuestionsProps } from './score.input'
import invariant from 'tiny-invariant'
import { TRPCError } from '@trpc/server'

async function getPayload() {
  const payload = await getPayloadClient()
  invariant(payload, 'Payload client is not defined')
  return payload
}

export async function getScore(input: GetQuestionsProps) {
  try {
    const payload = await getPayload()
    const { docs: message } = await payload.find({
      collection: 'score',
      where: {
        'age.slug': { equals: input.age },
        'gender.slug': { equals: input.gender },
        'questionCategory.slug': { equals: input.category },
        min: {
          less_than_equal: input.score,
        },
        max: {
          greater_than_equal: input.score,
        },
      },
    })
    return message
  } catch (error) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again!',
    })
  }
}
