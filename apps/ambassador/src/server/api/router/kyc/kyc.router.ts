import { publicProcedure, router } from '../../trpc'
import { generateKYCCode } from './kyc.service'
import { generateKYCCodeInput } from './kyc.input'

export const kycRouter = router({
  generateKYCCode: publicProcedure
    .input(generateKYCCodeInput)
    .query(() => generateKYCCode()),
})
