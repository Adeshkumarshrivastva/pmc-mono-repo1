import { EnrollmentStatus, Prisma } from '@prisma/client'
import {
  ApproveEnrollmentInput,
  ApprovePatientInput,
  CreateEnrollmentInput,
  FetchEnrollmentFormByIdInput,
  GetEnrollmentInput,
  QueryInput,
  QueryResponseInput,
  RejectEnrollmentInput,
  RejectPatientInput,
  UpdateEnrollmentInput,
} from './enrollment.input'
import { TRPCError } from '@trpc/server'
import { prisma } from '@/server/db'
import dayjs from 'dayjs'
import { cookies } from 'next/headers'
import { sendApprovalEmail, sendApprovalSMS, sendUnderReviewEmail } from './email.service'
import { createZohoAmbassadorLead } from './zoho.service'

// Atomically claims the next number for a key (one row per key, $inc so concurrent
// enrollments never collide), retrying the rare race on that row's first-ever creation.
async function nextCounter(key: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const counter = await prisma.counter.upsert({
        where: { key },
        create: { key, seq: 1 },
        update: { seq: { increment: 1 } },
      })
      return counter.seq
    } catch (error) {
      const isUniqueViolation =
        error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'
      if (!isUniqueViolation || attempt === 2) throw error
    }
  }
  throw new Error('Could not allocate a sequence number')
}

// e.g. "PMC/AMB/26/01" — one counter per enrollment year, reset each year
async function nextAmbassadorCode() {
  const year = String(new Date().getFullYear()).slice(-2)
  const seq = await nextCounter(`ambassador-${year}`)
  return `PMC/AMB/${year}/${String(seq).padStart(2, '0')}`
}

export async function getEnrollment(
  input: GetEnrollmentInput,
  enrollmentId: string,
) {
  if (input.id !== enrollmentId) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
    })
  }
  const enrollment = await prisma.enrollment.findUnique({
    where: {
      id: enrollmentId,
    },
  })
  if (!enrollment) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'enrollment not found',
    })
  }
  return enrollment
}

export function getEnrollmentForAdmin(input: GetEnrollmentInput) {
  try {
    return prisma.enrollment.findUnique({
      where: {
        id: input.id,
      },
    })
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P1003'
    ) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Enrollment not found',
      })
    }
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again!',
    })
  }
}

export async function createEnrollment(input: CreateEnrollmentInput) {
  // Delete any existing enrollment matching this mobile or email so the user can re-enroll
  const [byMobile, byEmail] = await Promise.all([
    prisma.enrollment.findUnique({ where: { mobileNumber: input.mobileNumber } }),
    prisma.enrollment.findUnique({ where: { email: input.email } }),
  ])
  const idsToDelete = new Set<string>()
  if (byMobile) idsToDelete.add(byMobile.id)
  if (byEmail) idsToDelete.add(byEmail.id)
  // A person re-enrolling keeps the ID they already had instead of burning a new number.
  const previousCode = byMobile?.ambassadorCode ?? byEmail?.ambassadorCode ?? null
  for (const id of idsToDelete) {
    await prisma.enrollment.delete({ where: { id } })
  }

  try {
    const ambassadorCode = previousCode ?? (await nextAmbassadorCode())
    const enrollment = await prisma.enrollment.create({
      data: {
        name: input.name,
        email: input.email,
        mobileNumber: input.mobileNumber,
        educationalQualification: input.educationalQualification,
        currentProfession: input.currentProfession,
        designation: input.designation,
        ambassadorCode,
        governmentDocument: {
          connectOrCreate: {
            where: { fileName: input.governmentId.fileName },
            create: {
              url: input.governmentId.url,
              mimeType: input.governmentId.mimeType,
              fileName: input.governmentId.fileName,
              bucket: input.governmentId.bucket,
            },
          },
        },
        educationalDocument: {
          connectOrCreate: {
            where: { fileName: input.educationalDocument.fileName },
            create: {
              url: input.educationalDocument.url,
              mimeType: input.educationalDocument.mimeType,
              fileName: input.educationalDocument.fileName,
              bucket: input.educationalDocument.bucket,
            },
          },
        },
        // videoKyc: {
        //   create: {
        //     video: input.videoKYC.video.url,
        //     mimeType: input.videoKYC.video.mimeType,
        //     code: input.videoKYC.code,
        //   },
        // },
        status: EnrollmentStatus.PENDING,
      },
    })

    // Notify applicant that their profile is under review
    await sendUnderReviewEmail({
      email: enrollment.email,
      name: enrollment.name,
    })

    return enrollment
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new TRPCError({
        code: 'CONFLICT',
        message: 'Enrollment already exists',
      })
    }
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again!',
    })
  }
}

export async function updateEnrollment(
  input: UpdateEnrollmentInput,
  enrollmentId: string,
) {
  if (input.id !== enrollmentId) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
    })
  }

  try {
    return prisma.enrollment.update({
      where: { id: enrollmentId },
      data: {
        name: input.name,
        email: input.email,
        mobileNumber: input.mobileNumber,
        governmentDocument: {
          connectOrCreate: {
            where: {
              fileName: input.governmentDocument.fileName,
            },
            create: {
              url: input.governmentDocument.url,
              mimeType: input.governmentDocument.mimeType,
              fileName: input.governmentDocument.fileName,
              bucket: input.governmentDocument.bucket,
            },
          },
        },
        educationalQualification: input.educationalQualification,
        currentProfession: input.currentProfession,
        designation: input.designation,
        educationalDocument: {
          connectOrCreate: {
            where: {
              fileName: input.educationalDocument.fileName,
            },
            create: {
              url: input.educationalDocument.url,
              mimeType: input.educationalDocument.mimeType,
              fileName: input.educationalDocument.fileName,
              bucket: input.educationalDocument.bucket,
            },
          },
        },
      },
    })
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P1003'
    ) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Enrollment not found',
      })
    }
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again!',
    })
  }
}

export async function deleteEnrollment(enrollmentId: string) {
  await prisma.videoKyc.deleteMany({ where: { enrollmentId } })
  return prisma.enrollment.delete({ where: { id: enrollmentId } })
}

export async function approveEnrollment(input: ApproveEnrollmentInput) {
  try {
    // Enrollments created before IDs existed have none — give them one on approval.
    const existing = await prisma.enrollment.findUnique({
      where: { id: input.id },
      select: { ambassadorCode: true },
    })
    const approvedUser = await prisma.enrollment.update({
      where: { id: input.id },
      data: {
        status: EnrollmentStatus.APPROVED,
        approvedAt: dayjs().toISOString(),
        ...(existing && !existing.ambassadorCode
          ? { ambassadorCode: await nextAmbassadorCode() }
          : {}),
      },
    })

    const [smsSent, emailSent] = await Promise.all([
      sendApprovalSMS({
        email: approvedUser.email,
        name: approvedUser.name,
        mobileNumber: approvedUser.mobileNumber,
      }),
      sendApprovalEmail({
        email: approvedUser.email,
        name: approvedUser.name,
        mobileNumber: approvedUser.mobileNumber,
      }),
    ])

    console.log(
      `📋 [approveEnrollment] Notifications for ${approvedUser.email} — SMS: ${
        smsSent ? 'sent ✅' : 'failed ❌'
      }, Welcome email: ${emailSent ? 'sent ✅' : 'failed ❌'}`,
    )

    // Also sync the lead to Zoho CRM for record-keeping/tracking.
    // (Previously the welcome email relied solely on a Zoho CRM workflow
    // triggered here, which is why it silently stopped going out — the
    // email is now sent directly above instead.)
    await createZohoAmbassadorLead({
      name: approvedUser.name,
      email: approvedUser.email,
      mobileNumber: approvedUser.mobileNumber,
      designation: approvedUser.designation,
      educationalQualification: approvedUser.educationalQualification,
      currentProfession: approvedUser.currentProfession,
      leadSource: 'Ambassador Portal - Approved',
    })

    return prisma.user.upsert({
      where: {
        email_type: {
          email: approvedUser.email,
          type: 'AMBASSADOR',
        },
      },
      update: {},
      create: {
        name: approvedUser.name,
        email: approvedUser.email,
        mobileNumber: approvedUser.mobileNumber,
        designation: approvedUser.designation,
        type: 'AMBASSADOR',
      },
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P1003') {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Enrollment not found',
        })
      }
      if (error.code === 'P2002') {
        // Handle unique constraint violation
        throw new Error(`A user with this email already exists for AMBASSADOR.`)
      }
    }
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again!',
    })
  }
}

export function rejectEnrollment(input: RejectEnrollmentInput) {
  try {
    return prisma.enrollment.update({
      where: { id: input.id },
      data: {
        status: EnrollmentStatus.REJECTED,
        rejectedAt: dayjs().toDate(),
      },
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P1003') {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Enrollment not found',
        })
      }
    }
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again!',
    })
  }
}

export function getCurrentEnrollment(enrollmentId: string) {
  try {
    return prisma.enrollment.findUnique({
      where: {
        id: enrollmentId,
      },
      include: {
        enrollmentQuery: true,
        // videoKyc: true,
        educationalDocument: true,
        governmentDocument: true,
      },
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P1003') {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Enrollment not found',
        })
      }
    }
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again!',
    })
  }
}

export function createQueryResponse(input: QueryResponseInput) {
  try {
    return prisma.enrollmentQuery.update({
      where: {
        id: input.id,
      },
      data: {
        response: input.response,
        file: input.file
          ? {
              create: {
                url: input.file.url,
                mimeType: input.file.mimeType,
                fileName: input.file.fileName,
                bucket: input.file.bucket,
              },
            }
          : undefined,
      },
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P1003') {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Enrollment Query not found',
        })
      }
    }
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again!',
    })
  }
}

export function getAllEnrollments() {
  try {
    return prisma.enrollment.findMany({
      include: {
        governmentDocument: true,
        educationalDocument: true,
      },
      orderBy: { createdAt: 'desc' },
    })
  } catch (error) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again!',
    })
  }
}

export async function getEnrollmentStatusByMobile(mobileNumber: string) {
  try {
    return prisma.enrollment.findUnique({
      where: { mobileNumber },
      select: { status: true, name: true },
    })
  } catch (error) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again!',
    })
  }
}

export function getApprovedAmbassadors() {
  try {
    return prisma.enrollment.findMany({
      where: {
        status: EnrollmentStatus.APPROVED,
      },
      include: {
        governmentDocument: true,
        educationalDocument: true,
      },
    })
  } catch (error) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again!',
    })
  }
}

export async function createEnrollmentQueryForm(input: QueryInput) {
  try {
    const exisitngQuery = await prisma.enrollmentQuery.findFirst({
      where: {
        enrollmentId: input.to,
      },
    })

    if (exisitngQuery) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Query already exists for this enrollment',
      })
    }

    return prisma.enrollmentQuery.create({
      data: {
        fromAdminId: input.from,
        enrollmentId: input.to,
        query: input.query,
        status: 'OPEN',
      },
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P1003') {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Enrollment not found',
        })
      }
    }
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again!',
    })
  }
}

export async function fetchEnrollmentFormById(
  input: FetchEnrollmentFormByIdInput,
) {
  try {
    return prisma.enrollment.findUnique({
      where: {
        id: input.Id,
      },
      include: {
        // videoKyc: true,
        governmentDocument: true,
        educationalDocument: true,
        enrollmentQuery: true,
      },
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P1003') {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Enrollment not found',
        })
      }
    }
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again!',
    })
  }
}
export async function enrollmentLogout() {
  try {
    const cookieStore = await cookies()
    cookieStore.delete('enrollment')
    return { success: true }
  } catch (error) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again!',
    })
  }
}

export async function approvePatient(input: ApprovePatientInput) {
  try {
    return await prisma.patient.update({
      where: { id: input.id },
      data: {
        status: 'APPROVED',
        approvedAt: dayjs().toISOString(),
      },
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P1003') {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Patient not found',
        })
      }
    }
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again!',
    })
  }
}

export function rejectPatient(input: RejectPatientInput) {
  try {
    return prisma.patient.update({
      where: { id: input.id },
      data: {
        status: 'REJECTED',
        rejectedAt: dayjs().toDate(),
      },
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P1003') {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Patient not found',
        })
      }
    }
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again!',
    })
  }
}
