import * as z from 'zod'

export const signInFormSchema = z.object({
  mobileNumber: z
    .string()
    .regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format')
    .min(10, 'Phone number must be at least 10 digits'),
  otp: z.string().min(6, 'OTP must be 6 digits'),
})

export type SignInFormSchema = z.infer<typeof signInFormSchema>
