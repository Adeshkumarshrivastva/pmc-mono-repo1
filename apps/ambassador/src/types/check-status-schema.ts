import { Prisma } from '@prisma/client'
import { z } from 'zod'
import { file, videoKyc } from './enrollment-schema'

export type EnrollmentWithQuery = Prisma.EnrollmentGetPayload<{
  include: {
    enrollmentQuery: true
    educationalDocument: true
    governmentDocument: true
  }
}>

export const enrollmentQueryForm = z.object({
  enrollmentQuery: z.array(
    z.object({
      id: z.string(),
      query: z
        .string()
        .min(3, { message: 'Query must have at least 3 characters' }),
      status: z.enum(['OPEN', 'RESOLVED', 'CLOSED']),
      response: z.string().nullable(),
      file: z.string().url().nullable(),
      createdAt: z.date(),
      updatedAt: z.date(),
      fromAdminId: z.string(),
      enrollmentId: z.string(),
    }),
  ),
})

export type EnrollmentQueryForm = z.infer<typeof enrollmentQueryForm>

export const checkStatusFromSchema = z.object({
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
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']),
  educationalDocument: file,
  governmentDocument: file,
  videoKyc: videoKyc.optional(),
  enrollmentQuery: z
    .array(
      z.object({
        id: z.string(),
        query: z
          .string()
          .min(3, { message: 'Query must have at least 3 characters' }),
        status: z.enum(['OPEN', 'RESOLVED', 'CLOSED']),
        response: z.string().nullable(),
        file: z.string().url().nullable(),
        createdAt: z.date(),
        updatedAt: z.date(),
        fromAdminId: z.string(),
        enrollmentId: z.string(),
      }),
    )
    .optional(),
})

export type CheckStatusFromSchema = z.infer<typeof checkStatusFromSchema>

export const queryResponseSchema = z.object({
  id: z.string(),
  response: z.string(),
  file: file.optional(),
})

export type QueryResponseSchema = z.infer<typeof queryResponseSchema>
