import { Prisma } from '@prisma/client'
import * as z from 'zod'

export const file = z.object({
  url: z.string().url({ message: 'Invalid URL format' }),
  mimeType: z.string().min(1, { message: 'Mime type is required' }),
  fileName: z.string().min(1, { message: 'File name is required' }),
  bucket: z.string().min(1, { message: 'Bucket name is required' }),
})

export type File = z.infer<typeof file>

export const videoKyc = z.object({
  video: z.object({
    url: z.string(),
    mimeType: z.string(),
  }),
  code: z.string(),
})

export type VideoKyc = z.infer<typeof videoKyc>

export const enrollmentFormSchema = z.object({
  name: z.string().min(3, { message: 'Minimum 3 characters required' }),
  mobileNumber: z
    .string()
    .regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format')
    .min(10, 'Phone number must be at least 10 digits'),
  email: z.string().email({ message: 'Valid email is required' }),
  educationalQualification: z
    .string()
    .min(1, { message: 'Educational qualification is required' }),
  currentProfession: z
    .string()
    .min(3, { message: 'Minimum 3 characters required' }),
  designation: z.string().min(3, { message: 'Minimum 3 characters required' }),
  educationalDocument: file,
  governmentId: file,
})

export type EnrollmentFormSchema = z.infer<typeof enrollmentFormSchema>

export const enrollmentDataTableSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  mobileNumber: z.string(),
  governmentId: file,
  educationalQualification: z.string(),
  currentProfession: z.string(),
  designation: z.string(),
  educationalDocument: file,
  status: z.string(),
})

export type EnrollmentDataTableSchema = z.infer<
  typeof enrollmentDataTableSchema
>

export const queryResponseSchema = enrollmentFormSchema.extend({
  id: z.string(),
  response: z.string(),
})

export type QueryResponseSchema = z.infer<typeof queryResponseSchema>

export const mobileNumberInput = z.object({
  mobileNumber: z
    .string()
    .regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format')
    .min(10, 'Phone number must be at least 10 digits'),
})

export type MobileNumberSchema = z.infer<typeof mobileNumberInput>

export type EnrollmentsType = Prisma.EnrollmentGetPayload<{
  include: {
    educationalDocument: true
    governmentDocument: true
  }
}>
