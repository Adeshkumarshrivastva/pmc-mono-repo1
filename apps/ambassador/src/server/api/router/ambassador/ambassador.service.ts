import { Prisma } from '@prisma/client'
import { CreateResultInput, PatientFormSchema } from './ambassador.input'
import { TRPCError } from '@trpc/server'
import { prisma } from '@/server/db'
import { getErrorMessage } from '@/lib/utils'
import SuperJSON from 'superjson'

export function createPatient(input: PatientFormSchema) {
  try {
    return prisma.patient.create({
      data: {
        name: input.name,
        age: input.age,
        gender: input.gender,
        mobileNumber: input.mobileNumber,
        email: input.email,
        ambassadorId: input.ambassadorId,
      },
    })
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new TRPCError({
        code: 'CONFLICT',
        message: 'Patient already exists',
      })
    }
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: getErrorMessage(error),
    })
  }
}
export function getPatients(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    include: { patients: true },
  })
}

export function getAllPatients() {
  return prisma.patient.findMany({
    include: {
      ambassador: true,
    },
  })
}

export function createResult(input: CreateResultInput) {
  return prisma.patient.update({
    where: { id: input.patientId },
    data: {
      grades: SuperJSON.stringify(input.grades),
      qna: SuperJSON.stringify(input.qna),
    },
  })
}
