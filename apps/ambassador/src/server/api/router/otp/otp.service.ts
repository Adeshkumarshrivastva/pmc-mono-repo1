import { prisma } from '@/server/db'
import { getPayloadClient } from '@/payload/client'
import dayjs from 'dayjs'
import { SendOtpInput, VerifyOtpInput } from './otp.input'
import { Otp } from '@prisma/client'
import { TRPCError } from '@trpc/server'
import { generateOtp } from '@/lib/utils'
import { cookies } from 'next/headers'
import { encrypt } from '@/server/session'
import { sendSms } from '@/server/sms'
import { sendWhatsappOtp } from '@/server/whatsapp'
import { withBasePath } from '@/lib/base-path'

export async function sendOtp(input: SendOtpInput) {
  let otp = await prisma.otp.findUnique({
    where: {
      mobileNumber: input.mobileNumber,
    },
  })

  // if otp is present and is not valid
  if (otp && !isOtpValid(otp)) {
    await prisma.otp.delete({
      where: {
        mobileNumber: input.mobileNumber,
      },
    })
    otp = null
  }

  // if otp is not present, which means, there was no otp for the mobile number
  // or the otp was expired, then create a new one

  if (!otp) {
    const otpCode = generateOtp()
    otp = await prisma.otp.create({
      data: {
        mobileNumber: input.mobileNumber,
        otp: otpCode,
        expiresAt: dayjs().add(30, 'minute').toDate(),
      },
    })
  }

  const otpSendSuccess = await deliverOtp({
    mobileNumber: input.mobileNumber,
    otp: otp.otp,
  })

  // const otpSendSuccess = true

  if (!otpSendSuccess) {
    throw new TRPCError({
      code: 'BAD_GATEWAY',
      message: 'Could not send OTP. Please try again later',
    })
  }

  return { success: true }
}

export async function resendOtp(input: SendOtpInput) {
  const otp = await prisma.otp.findUnique({
    where: {
      mobileNumber: input.mobileNumber,
    },
  })

  if (!otp || !isOtpValid(otp)) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Please use sendOtp procedure. To send an OTP',
    })
  }

  const otpSendSuccess = await deliverOtp({
    mobileNumber: input.mobileNumber,
    otp: otp.otp,
  })

  if (!otpSendSuccess) {
    throw new TRPCError({
      code: 'BAD_GATEWAY',
      message: 'Could not send OTP. Please try again later',
    })
  }

  return prisma.otp.update({
    where: {
      mobileNumber: input.mobileNumber,
    },
    data: {
      retries: {
        increment: 1,
      },
    },
  })
}

export async function verifyOtp(input: VerifyOtpInput) {
  const otp = await prisma.otp.findUnique({
    where: {
      mobileNumber: input.mobileNumber,
    },
  })

  if (!otp || !isOtpValid(otp)) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Invalid OTP',
    })
  }

  if (otp.otp !== input.otp) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Invalid OTP',
    })
  }

  return otp
}

export async function verifyEnrollmentOtp(input: VerifyOtpInput) {
  const otp = await prisma.otp.findUnique({
    where: {
      mobileNumber: input.mobileNumber,
    },
  })

  if (!otp || !isOtpValid(otp)) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Invalid OTP',
    })
  }

  if (otp.otp !== input.otp) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Invalid OTP',
    })
  }

  const enrollment = await prisma.enrollment.findUnique({
    where: {
      mobileNumber: otp.mobileNumber,
    },
  })

  if (!enrollment) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'No enrollment found with this mobile number',
    })
  }

  // set the enrollment id (with encryption) in the cookie
  const expiresAt = new Date(Date.now() + 1 * 60 * 60 * 1000)
  const session = await encrypt({ enrollmentId: enrollment.id, expiresAt })
  const cookieStore = await cookies()
  cookieStore.set('enrollment', session, {
    httpOnly: true,
    secure: true,
    expires: expiresAt,
    sameSite: 'lax',
    // The domain is shared with the landing page and academy — keep this
    // cookie to the ambassador app's own paths.
    path: withBasePath('/'),
  })

  return true
}

const MAX_RETRIES = 3

function isOtpValid(otp: Otp) {
  return dayjs().isBefore(otp.expiresAt) && otp.retries < MAX_RETRIES
}

// Do not change the wording: it is the sender ID's DLT-registered template, and
// carriers silently drop messages that don't match it.
const OTP_TEMPLATE = `Dear customer, your OTP for registration is {otp} Use this OTP to validate your login.
PSTVMC`

// SMS and WhatsApp go out together, the same as apps/server's phone OTP —
// the user only needs one of them to arrive.
async function deliverOtp({
  mobileNumber,
  otp,
}: {
  mobileNumber: string
  otp: string
}) {
  const isProduction = process.env.NODE_ENV === 'production'
  if (!isProduction) {
    console.log(`[OTP] ${mobileNumber} → ${otp}`)
  }

  const [smsSent, whatsappSent] = await Promise.all([
    sendSms({ to: mobileNumber, message: OTP_TEMPLATE.replace('{otp}', otp) }),
    sendWhatsappOtp({ to: mobileNumber, otp }),
  ])

  // Outside production the code is in the log above, so a missing or rejected
  // gateway shouldn't block local testing of the login flow.
  return smsSent || whatsappSent || !isProduction
}

export async function getUserTypeByMobile(mobileNumber: string) {
  // Fast path: check Prisma first (already synced via afterChange hook or previous logins)
  const prismaUser = await prisma.user.findFirst({
    where: { mobileNumber },
    select: { type: true, email: true },
  })
  if (prismaUser) return prismaUser.type

  // Slow path: check Payload CMS for admin users with this mobile number
  try {
    const payloadPromise = getPayloadClient().then((payload) =>
      payload.find({
        collection: 'users',
        where: { mobileNumber: { equals: mobileNumber } },
        limit: 1,
      }),
    )
    const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000))
    const result = await Promise.race([payloadPromise, timeoutPromise])

    if (result && result.docs.length > 0) {
      const cmsUser = result.docs[0]
      await prisma.user.upsert({
        where: { email: cmsUser.email },
        create: {
          email: cmsUser.email,
          mobileNumber: cmsUser.mobileNumber ?? null,
          type: 'ADMIN',
        },
        update: {
          mobileNumber: cmsUser.mobileNumber ?? null,
          type: 'ADMIN',
        },
      })
      return 'ADMIN' as const
    }
  } catch (err) {
    console.error('[getUserTypeByMobile] Payload query failed:', err)
  }

  return null
}

export async function verifyMobileNumberAndOtp(
  mobileNumber: string,
  otp: string,
) {
  const otpModel = await prisma.otp.findUnique({
    where: {
      mobileNumber,
    },
  })
  if (!otpModel) {
    return false
  }

  const otpValid = isOtpValid(otpModel)

  if (!otpValid) {
    return false
  }

  return otpModel.otp === otp
}
