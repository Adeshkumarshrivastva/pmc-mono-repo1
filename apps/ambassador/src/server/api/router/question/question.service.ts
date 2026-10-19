import { getPayloadClient } from '@/payload/client'
import { GetQuestionsInput, GetScoresInput } from './question.input'
import { TRPCError } from '@trpc/server'
import invariant from 'tiny-invariant'
import { Where } from 'payload'

async function getPayload() {
  const payload = await getPayloadClient()
  invariant(payload, 'Payload client is not defined')
  return payload
}

export async function getQuestions(input: GetQuestionsInput) {
  try {
    const payload = await getPayload()
    const where: Where = {
      'age.slug': { equals: input.age },
      'gender.slug': { equals: input.gender },
    }

    if (input.category) {
      where['questionCategory.slug'] = { equals: input.category }
    }

    const { docs: questions } = await payload.find({
      collection: 'question',
      where,
      depth: 2,
      limit: 1000,
    })
    return questions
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

export async function getAges() {
  try {
    const payload = await getPayload()
    const { docs: ages } = await payload.find({ collection: 'age' })
    return ages
  } catch (error) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        error instanceof Error
          ? error.message
          : 'Something went wrong while fetching ages.',
    })
  }
}

export async function getGenders() {
  try {
    const payload = await getPayload()
    const { docs: genders } = await payload.find({ collection: 'gender' })
    return genders
  } catch (error) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        error instanceof Error
          ? error.message
          : 'Something went wrong while fetching genders.',
    })
  }
}

export async function getCategories() {
  try {
    const payload = await getPayload()
    const { docs: categories } = await payload.find({
      collection: 'questionCategory',
    })
    return categories
  } catch (error) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        error instanceof Error
          ? error.message
          : 'Something went wrong while fetching categories.',
    })
  }
}

export async function getAllQuestions() {
  try {
    const payload = await getPayload()
    const { docs: questions } = await payload.find({
      collection: 'question',
      limit: 1000,
    })
    return questions
  } catch (error) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        error instanceof Error
          ? error.message
          : 'Something went wrong while fetching categories.',
    })
  }
}

export async function getScores(input: GetScoresInput) {
  try {
    const payload = await getPayload()
    const { docs: scores } = await payload.find({
      collection: 'score',
      limit: 1000,
      where: {
        'age.slug': { equals: input.age },
        'gender.slug': { equals: input.gender },
      },
      depth: 2,
    })
    return scores
  } catch (error) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        error instanceof Error
          ? error.message
          : 'Something went wrong while fetching categories.',
    })
  }
}
