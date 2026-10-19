import { file } from '@/types/enrollment-schema'
import { z } from 'zod'

export const getEnrollmentInput = z.object({
  id: z.string(),
})
export type GetEnrollmentInput = z.infer<typeof getEnrollmentInput>

export const createEnrollmentInput = z.object({
  name: z.string().min(3, { message: 'Minimum 3 characters required' }),
  mobileNumber: z
    .string()
    .regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format')
    .min(10, 'Phone number must be at least 10 digits'),
  email: z.string().email({ message: 'Valid email is required' }),
  educationalQualification: z
    .string()
    .min(3, { message: 'Minimum 3 characters required' }),
  currentProfession: z
    .string()
    .min(3, { message: 'Minimum 3 characters required' }),
  designation: z.string().min(3, { message: 'Minimum 3 characters required' }),
  educationalDocument: file,
  governmentId: file,
})

export type CreateEnrollmentInput = z.infer<typeof createEnrollmentInput>

export const updateEnrollmentInput = z.object({
  id: z.string(),
  name: z.string().min(3, { message: 'Minimum 3 characters required' }),
  mobileNumber: z
    .string()
    .regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format')
    .min(10, 'Phone number must be at least 10 digits'),
  email: z.string().email({ message: 'Valid email is required' }),
  educationalQualification: z
    .string()
    .min(3, { message: 'Minimum 3 characters required' }),
  currentProfession: z
    .string()
    .min(3, { message: 'Minimum 3 characters required' }),
  designation: z.string().min(3, { message: 'Minimum 3 characters required' }),
  educationalDocument: file,
  governmentDocument: file,
})

export type UpdateEnrollmentInput = z.infer<typeof updateEnrollmentInput>

export const approveEnrollmentInput = z.object({
  id: z.string(),
})

export type ApproveEnrollmentInput = z.infer<typeof approveEnrollmentInput>

export const rejectEnrollmentInput = z.object({
  id: z.string(),
})

export type RejectEnrollmentInput = z.infer<typeof rejectEnrollmentInput>

export const queryResponseInput = z.object({
  id: z.string(),
  response: z.string(),
  file: file.optional(),
})

export type QueryResponseInput = z.infer<typeof queryResponseInput>

export const queryInput = z.object({
  from: z.string(),
  to: z.string(),
  query: z.string(),
})

export type QueryInput = z.infer<typeof queryInput>

export const fetchEnrollmentFormByIdInput = z.object({
  Id: z.string(),
})

export type FetchEnrollmentFormByIdInput = z.infer<
  typeof fetchEnrollmentFormByIdInput
>

export const approvePatientInput = z.object({
  id: z.string(),
})

export type ApprovePatientInput = z.infer<typeof approvePatientInput>

export const rejectPatientInput = z.object({
  id: z.string(),
})

export type RejectPatientInput = z.infer<typeof rejectPatientInput>
