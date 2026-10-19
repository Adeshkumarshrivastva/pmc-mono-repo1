import { publicProcedure, router } from '../../trpc'
import { getQuestionsInput, getScoresInput } from './question.input'
import {
  getAges,
  getAllQuestions,
  getCategories,
  getGenders,
  getQuestions,
  getScores,
} from './question.service'

export const questionRouter = router({
  getQuestions: publicProcedure
    .input(getQuestionsInput)
    .query(({ input }) => getQuestions(input)),
  getAges: publicProcedure.query(() => getAges()),
  getCategories: publicProcedure.query(() => getCategories()),
  getGenders: publicProcedure.query(() => getGenders()),
  getAllQuestions: publicProcedure.query(() => getAllQuestions()),
  getScores: publicProcedure
    .input(getScoresInput)
    .query(({ input }) => getScores(input)),
})
