import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { decrypt } from '@/server/session'
import { z } from 'zod'
import { prisma } from '@/server/db'
import UpdateEnrollmentForm from '../_components/update-enrollment-form'
import { EnrollmentWithQuery } from '@/types/check-status-schema'
import { EnrollmentQueryForm } from '../_components/enrollment-query-form'
import dayjs from 'dayjs'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { match } from 'ts-pattern'
import DisplayMedia from '@/components/ui/display-media'

export default async function EnrollmentStatus() {
  const cookieStore = await cookies()
  const cookieEnrollmentId = cookieStore.get('enrollment')?.value
  let enrollmentData: EnrollmentWithQuery | null = null

  if (cookieEnrollmentId) {
    try {
      const enrollmentId = z
        .object({ enrollmentId: z.string() })
        .parse(await decrypt(cookieEnrollmentId)).enrollmentId

      enrollmentData = await prisma.enrollment.findUnique({
        where: {
          id: enrollmentId,
        },
        include: {
          educationalDocument: true,
          enrollmentQuery: true,
          governmentDocument: true,
          // videoKyc: true,
        },
      })

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (error) {
      enrollmentData = null
    }
  }

  if (!enrollmentData) {
    redirect('/enroll/check-status')
  }

  const enrollmentQuery = enrollmentData.enrollmentQuery.find((query) => query)

  return (
    <div>
      {enrollmentQuery && <EnrollmentQueryForm data={enrollmentQuery} />}
      {match(enrollmentData.status)
        .with('PENDING', () => <UpdateEnrollmentForm data={enrollmentData} />)
        .with('REJECTED', () => (
          <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-4">
            <div className="text-lg font-semibold">
              Enrollment Rejected. Please try again after
            </div>
            {enrollmentData?.rejectedAt
              ? dayjs(enrollmentData.rejectedAt)
                  .add(3, 'month')
                  .format('MMMM D, YYYY [at] h:mm A')
              : 'N/A'}
            {enrollmentData?.governmentDocument && (
              <div className="mt-4 w-full max-w-sm text-center">
                <div className="mb-2 text-sm font-medium text-muted-foreground">Submitted Government ID</div>
                <DisplayMedia
                  media={enrollmentData.governmentDocument.url}
                  mimeType={enrollmentData.governmentDocument.mimeType}
                  width={300}
                  height={200}
                  className="mx-auto max-h-48 rounded-lg object-cover"
                  alt="Government ID"
                />
              </div>
            )}
          </div>
        ))
        .with('APPROVED', () => (
          <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-4">
            <div className="text-lg font-semibold">
              Enrollment Approved. Please login as Ambassador
            </div>
            {enrollmentData?.governmentDocument && (
              <div className="w-full max-w-sm text-center">
                <div className="mb-2 text-sm font-medium text-muted-foreground">Submitted Government ID</div>
                <DisplayMedia
                  media={enrollmentData.governmentDocument.url}
                  mimeType={enrollmentData.governmentDocument.mimeType}
                  width={300}
                  height={200}
                  className="mx-auto max-h-48 rounded-lg object-cover"
                  alt="Government ID"
                />
              </div>
            )}
            <Link
              href="/ambassador/dashboard"
              className={buttonVariants({ variant: 'default' })}
            >
              Login
            </Link>
          </div>
        ))
        .otherwise(() => null)}
    </div>
  )
}
