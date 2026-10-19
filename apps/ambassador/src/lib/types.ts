import { z } from 'zod'
import { Prisma } from '@prisma/client'
export type NavigationItem = {
  title: string
  path: string
}
// eslint-disable-next-line  @typescript-eslint/no-empty-object-type
export type PatientsType = Prisma.PatientGetPayload<{}>

export type PatientsAmbassadorType = Prisma.PatientGetPayload<{
  include: { ambassador: true }
}>

const QuestionCategorySchema = z.object({
  id: z.string(),
  questionCategory: z.string(),
  image: z.union([
    z.string(),
    z.object({
      id: z.string(),
      url: z.string().nullable().optional(),
    }),
  ]),
  slug: z.string(),
  updatedAt: z.string(),
  createdAt: z.string(),
})

const GenderSchema = z.object({
  id: z.string(),
  gender: z.string(),
  image: z.union([
    z.string(),
    z.object({
      id: z.string(),
      url: z.string().nullable().optional(),
    }),
  ]),
  slug: z.string(),
  updatedAt: z.string(),
  createdAt: z.string(),
})

const AgeSchema = z.object({
  id: z.string(),
  age: z.string(),
  image: z.union([
    z.string(),
    z.object({
      id: z.string(),
      url: z.string().nullable().optional(),
    }),
  ]),
  slug: z.string(),
  updatedAt: z.string(),
  createdAt: z.string(),
})

const GradeSchema = z.object({
  id: z.string(),
  obtainedGrade: z.string(),
  colorCode: z.string(),
  slug: z.string(),
  updatedAt: z.string(),
  createdAt: z.string(),
})

export const scoreSchema = z.object({
  id: z.string(),
  questionCategory: z.union([
    z.tuple([z.string().nullable(), QuestionCategorySchema]).optional(),
    z.string().nullable().optional(),
    QuestionCategorySchema.optional(),
  ]),
  gender: z.union([
    z.tuple([z.string().nullable(), GenderSchema]).optional(),
    z.string().nullable().optional(),
    GenderSchema.optional(),
  ]),
  age: z.union([
    z.tuple([z.string().nullable(), AgeSchema]).optional(),
    z.string().nullable().optional(),
    AgeSchema.optional(),
  ]),
  grade: z.union([
    z.tuple([z.string().nullable(), GradeSchema]).optional(),
    z.string().nullable().optional(),
    GradeSchema.optional(),
  ]),
  min: z.number(),
  max: z.number(),
  message: z.string(),
  updatedAt: z.string(),
  createdAt: z.string(),
})

export type Score = z.infer<typeof scoreSchema>
