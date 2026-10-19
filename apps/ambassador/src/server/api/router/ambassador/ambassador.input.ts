import { scoreSchema } from '@/lib/types'
import * as z from 'zod'

export const patientFormSchema = z.object({
  name: z.string().min(3, { message: 'Minimum 3 characters required' }),
  mobileNumber: z
    .string()
    .regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format')
    .min(10, 'Phone number must be at least 10 digits'),
  email: z.string().email().optional(),
  age: z
    .string()
    .min(1, 'Age is required')
    .refine((value) => !isNaN(Number(value)) && Number(value) > 0, {
      message: 'Age must be a valid number',
    }),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER'], {
    message: 'Please select a valid gender',
  }),
  ambassadorId: z.string(),
})

export type PatientFormSchema = z.infer<typeof patientFormSchema>

export const getPatientsInput = z.object({
  id: z.string(),
})

const qnaSchema = z.object({
  question: z.string(),
  answer: z.string(),
  score: z.number(),
})

export const createResultInput = z.object({
  patientId: z.string(),
  grades: z.array(scoreSchema),
  qna: z.array(qnaSchema),
})

export type CreateResultInput = z.infer<typeof createResultInput>
