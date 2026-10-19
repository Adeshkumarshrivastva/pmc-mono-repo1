import { z } from 'zod'
import { publicProcedure, router } from '../../trpc'
import { sendOtpInput, verifyOtpInput } from './otp.input'
import {
  getUserTypeByMobile,
  resendOtp,
  sendOtp,
  verifyEnrollmentOtp,
  verifyOtp,
} from './otp.service'

export const otpRouter = router({
  sendOtp: publicProcedure
    .input(sendOtpInput)
    .mutation(({ input }) => sendOtp(input)),
  resendOtp: publicProcedure
    .input(sendOtpInput)
    .mutation(({ input }) => resendOtp(input)),
  verifyOtp: publicProcedure
    .input(verifyOtpInput)
    .mutation(({ input }) => verifyOtp(input)),
  verifyEnrollmentOtp: publicProcedure
    .input(verifyOtpInput)
    .mutation(({ input }) => verifyEnrollmentOtp(input)),
  getUserType: publicProcedure
    .input(z.object({ mobileNumber: z.string() }))
    .query(({ input }) => getUserTypeByMobile(input.mobileNumber)),
})
