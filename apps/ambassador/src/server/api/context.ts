import { Session } from 'next-auth'
import { getUserSession } from '@/lib/auth'
import type { FetchCreateContextFnOptions } from '@trpc/server/adapters/fetch'
import { cookies } from 'next/headers'
import { z } from 'zod'
import { decrypt } from '../session'

export type CreateContextOptions = {
  session: Session | null
  enrollmentId: string | null
  captchaHeaders?: {
    problem?: string
    solution?: string
  }
}

export async function createTRPCContext(
  opts?: FetchCreateContextFnOptions,
): Promise<CreateContextOptions> {
  const session = await getUserSession()

  const headers = opts?.req.headers

  const cookieStore = await cookies()
  const cookieEnrollmentId = cookieStore.get('enrollment')?.value
  let enrollmentId: string | null = null
  if (cookieEnrollmentId) {
    try {
      enrollmentId = z
        .object({ enrollmentId: z.string() })
        .parse(await decrypt(cookieEnrollmentId)).enrollmentId
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (error) {}
  }

  return {
    session,
    enrollmentId,
    captchaHeaders: {
      problem: headers ? String(headers.get('captcha-problem')) : undefined,
      solution: headers ? String(headers.get('captcha-solution')) : undefined,
    },
  }
}
