import { z } from 'zod'

export const sendOtpInput = z.object({
  mobileNumber: z.string().length(10),
})

export type SendOtpInput = z.infer<typeof sendOtpInput>

export const verifyOtpInput = z.object({
  mobileNumber: z.string().length(10),
  otp: z.string().length(6),
})

export type VerifyOtpInput = z.infer<typeof verifyOtpInput>
