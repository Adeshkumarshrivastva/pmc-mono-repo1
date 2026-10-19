import { z } from 'zod'

export const getScoreProps = z.object({
  age: z.string(),
  category: z.string(),
  gender: z.string(),
  score: z.number(),
})

export type GetQuestionsProps = z.infer<typeof getScoreProps>
