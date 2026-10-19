import { router } from '../trpc'
import { ambassadorRouter } from './ambassador/ambassador.router'
import { enrollmentRouter } from './enrollment/enrollment.router'
import { kycRouter } from './kyc/kyc.router'
import { otpRouter } from './otp/otp.router'
import { questionRouter } from './question/question.router'
import { scoreRouter } from './score/score.router'

export const appRouter = router({
  otp: otpRouter,
  enrollment: enrollmentRouter,
  kyc: kycRouter,
  question: questionRouter,
  score: scoreRouter,
  ambassador: ambassadorRouter,
})

export type AppRouter = typeof appRouter
