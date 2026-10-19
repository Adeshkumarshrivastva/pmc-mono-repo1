import { publicProcedure, router } from '../../trpc'
import { getScoreProps } from './score.input'
import { getScore } from './score.service'

export const scoreRouter = router({
  getScore: publicProcedure
    .input(getScoreProps)
    .query(({ input }) => getScore(input)),
})
