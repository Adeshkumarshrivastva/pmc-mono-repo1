import { z } from 'zod'

export const getQuestionsInput = z.object({
  age: z.string(),
  gender: z.string(),
  category: z.string().optional(),
})

export type GetQuestionsInput = z.infer<typeof getQuestionsInput>

export const getScoresInput = z.object({
  age: z.string(),
  gender: z.string(),
})

export type GetScoresInput = z.infer<typeof getScoresInput>
