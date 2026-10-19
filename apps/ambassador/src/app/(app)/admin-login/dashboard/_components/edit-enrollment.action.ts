'use server'

import { prisma } from '@/server/db'
import { getUserSession } from '@/lib/auth'

type FileData = {
  url: string
  mimeType: string
  fileName: string
  bucket: string
}

type EditEnrollmentData = {
  name: string
  email: string
  mobileNumber: string
  educationalQualification: string
  currentProfession: string
  designation: string
  governmentDocument?: FileData
  educationalDocument?: FileData
}

export async function editEnrollmentAction(id: string, data: EditEnrollmentData) {
  const session = await getUserSession()
  if (!session?.user || session.user.type !== 'ADMIN') {
    throw new Error('Unauthorized')
  }

  const { governmentDocument, educationalDocument, ...textFields } = data

  const enrollment = await prisma.enrollment.findUnique({
    where: { id },
    select: { governmentDocumentId: true, educationalDocumentId: true },
  })

  if (!enrollment) throw new Error('Enrollment not found')

  if (governmentDocument) {
    await prisma.file.update({
      where: { id: enrollment.governmentDocumentId },
      data: governmentDocument,
    })
  }

  if (educationalDocument) {
    await prisma.file.update({
      where: { id: enrollment.educationalDocumentId },
      data: educationalDocument,
    })
  }

  return prisma.enrollment.update({
    where: { id },
    data: textFields,
  })
}
