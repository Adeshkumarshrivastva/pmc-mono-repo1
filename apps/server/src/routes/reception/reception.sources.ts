import z from 'zod'
import { prisma } from '../../lib/db'
import { env } from '../../lib/env'
import { createLogger } from '../../lib/logger'
import { getErrorMessage } from '../../lib/utils'
import { INTERNAL_SECRET_HEADER } from '../../middleware/internal.middleware'
import type { BookingCategory, BookingSource, BookingStatus } from '../../generated/prisma'

const logger = createLogger('reception-sources')

export type PaymentState = 'PAID' | 'PENDING' | 'FAILED' | 'UNPAID' | 'REFUNDED'

// One booking-like record, whatever system it came from.
export type SourceBooking = {
  source: BookingSource
  externalId: string
  defaultCategory: BookingCategory
  title: string
  patientName: string
  phone: string | null
  email: string | null
  createdAt: Date
  sessionAt: Date | null
  amount: number | null
  currency: string
  paymentStatus: PaymentState | null
  bookingStatus: BookingStatus | null
  expertName: string | null
  mode: 'IN_PERSON' | 'VIRTUAL' | null
  details: string | null
}

function toDate(value: string | null | undefined): Date | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function categoryFromText(text: string, fallback: BookingCategory): BookingCategory {
  const lower = text.toLowerCase()
  if (lower.includes('tms')) return 'DEEP_TMS'
  if (lower.includes('package')) return 'PACKAGE'
  return fallback
}

const PORTAL_PAYMENT_STATE: Record<string, PaymentState> = {
  COMPLETED: 'PAID',
  PENDING: 'PENDING',
  FAILED: 'FAILED',
  REFUNDED: 'REFUNDED',
}

async function loadPortalBookings(): Promise<SourceBooking[]> {
  const bookings = await prisma.booking.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      expert: { select: { name: true } },
      patient: { select: { name: true, phoneNumber: true, email: true } },
      payments: { select: { status: true }, orderBy: { createdAt: 'desc' }, take: 1 },
    },
  })

  return bookings.map((booking) => ({
    source: 'PORTAL_BOOKING',
    externalId: booking.id,
    // Only the service decides: experts list many specialities (e.g. "Deep TMS Therapy")
    // even on plain consultations.
    defaultCategory: categoryFromText(booking.serviceName, 'COUNSELLING'),
    title: booking.serviceName,
    patientName: booking.patientName || booking.patient?.name || 'Unknown',
    phone: booking.patient?.phoneNumber ?? null,
    email: booking.patientEmail ?? booking.patient?.email ?? null,
    createdAt: booking.createdAt,
    sessionAt: booking.startDateTime,
    amount: booking.servicePrice,
    currency: booking.serviceCurrency,
    paymentStatus: booking.payments[0] ? (PORTAL_PAYMENT_STATE[booking.payments[0].status] ?? null) : null,
    bookingStatus: booking.status,
    expertName: booking.expert?.name ?? null,
    mode: booking.mode,
    details: null,
  }))
}

// Shape returned by the landing page's /api/internal/reception-bookings route.
const websiteBookingsSchema = z.object({
  trialSessions: z.array(
    z.object({
      id: z.string(),
      fullName: z.string(),
      phone: z.string(),
      email: z.string().nullish(),
      dateTime: z.string().nullish(),
      amount: z.number().nullish(),
      currency: z.string().nullish(),
      paymentStatus: z.string().nullish(),
      category: z.string().nullish(),
      message: z.string().nullish(),
      createdAt: z.string(),
    }),
  ),
  packageOrders: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      phone: z.string(),
      email: z.string().nullish(),
      city: z.string().nullish(),
      items: z.array(z.object({ name: z.string(), price: z.number() })),
      total: z.number(),
      currency: z.string().nullish(),
      status: z.string(),
      createdAt: z.string(),
    }),
  ),
  outings: z.array(
    z.object({
      id: z.string(),
      fullName: z.string(),
      phone: z.string(),
      email: z.string().nullish(),
      message: z.string().nullish(),
      createdAt: z.string(),
    }),
  ),
})

const TRIAL_PAYMENT_STATE: Record<string, PaymentState> = {
  paid: 'PAID',
  pending: 'PENDING',
  failed: 'FAILED',
  unpaid: 'UNPAID',
}

const PACKAGE_PAYMENT_STATE: Record<string, PaymentState> = {
  paid: 'PAID',
  created: 'PENDING',
  failed: 'FAILED',
}

async function loadWebsiteBookings(): Promise<{ bookings: SourceBooking[]; error: string | null }> {
  if (!env.LANDING_PAGE_URL || !env.INTERNAL_API_SECRET) {
    return {
      bookings: [],
      error: 'Website bookings are not connected: set LANDING_PAGE_URL and INTERNAL_API_SECRET on the API server.',
    }
  }

  try {
    const response = await fetch(`${env.LANDING_PAGE_URL.replace(/\/+$/, '')}/api/internal/reception-bookings`, {
      headers: { [INTERNAL_SECRET_HEADER]: env.INTERNAL_API_SECRET },
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }
    const data = websiteBookingsSchema.parse(await response.json())

    const trialSessions: SourceBooking[] = data.trialSessions.map((trial) => {
      const isDeepTms = trial.category === 'deep-tms'
      return {
        source: 'TRIAL_SESSION',
        externalId: trial.id,
        defaultCategory: isDeepTms ? 'DEEP_TMS' : 'OTHERS',
        title: isDeepTms ? 'Deep TMS Trial Session' : 'Trial Session',
        patientName: trial.fullName,
        phone: trial.phone,
        email: trial.email || null,
        createdAt: toDate(trial.createdAt) ?? new Date(0),
        sessionAt: toDate(trial.dateTime),
        amount: trial.amount ?? null,
        currency: trial.currency ?? 'INR',
        paymentStatus: trial.paymentStatus ? (TRIAL_PAYMENT_STATE[trial.paymentStatus] ?? null) : null,
        bookingStatus: null,
        expertName: null,
        mode: null,
        details: trial.message || null,
      }
    })

    const packageOrders: SourceBooking[] = data.packageOrders.map((order) => ({
      source: 'PACKAGE_ORDER',
      externalId: order.id,
      defaultCategory: 'PACKAGE',
      title: order.items.map((item) => item.name).join(', ') || 'Package',
      patientName: order.name,
      phone: order.phone,
      email: order.email || null,
      createdAt: toDate(order.createdAt) ?? new Date(0),
      sessionAt: null,
      amount: order.total,
      currency: order.currency ?? 'INR',
      paymentStatus: PACKAGE_PAYMENT_STATE[order.status] ?? null,
      bookingStatus: null,
      expertName: null,
      mode: null,
      details: order.city ? `City: ${order.city}` : null,
    }))

    const outings: SourceBooking[] = data.outings.map((outing) => ({
      source: 'OUTING',
      externalId: outing.id,
      defaultCategory: 'OTHERS',
      title: 'Outing Booking',
      patientName: outing.fullName,
      phone: outing.phone,
      email: outing.email || null,
      createdAt: toDate(outing.createdAt) ?? new Date(0),
      sessionAt: null,
      amount: null,
      currency: 'INR',
      paymentStatus: null,
      bookingStatus: null,
      expertName: null,
      mode: null,
      details: outing.message || null,
    }))

    return { bookings: [...trialSessions, ...packageOrders, ...outings], error: null }
  } catch (error) {
    logger.error(`Failed to load website bookings: ${getErrorMessage(error)}`)
    return {
      bookings: [],
      error: `Website bookings could not be loaded right now (${getErrorMessage(error)}). Showing portal bookings only.`,
    }
  }
}

// Booked by hand at the clinic desk
async function loadClinicBookings(): Promise<SourceBooking[]> {
  const bookings = await prisma.clinicBooking.findMany({ orderBy: { createdAt: 'desc' } })
  return bookings.map((booking) => ({
    source: 'CLINIC_BOOKING',
    externalId: booking.id,
    defaultCategory: booking.category,
    title: booking.title,
    patientName: booking.patientName,
    phone: booking.phone,
    email: booking.email,
    createdAt: booking.createdAt,
    sessionAt: booking.sessionAt,
    amount: booking.amount,
    currency: 'INR',
    paymentStatus: booking.amount === null ? null : booking.paid ? 'PAID' : 'UNPAID',
    bookingStatus: booking.status,
    expertName: booking.doctor,
    mode: 'IN_PERSON',
    details: booking.details,
  }))
}

// Paid Academy course material purchases (apps/academy, via the Purchase model).
async function loadAcademyPurchases(): Promise<SourceBooking[]> {
  const purchases = await prisma.purchase.findMany({
    where: { status: 'PAID' },
    include: { material: { select: { title: true } } },
    orderBy: { paidAt: 'desc' },
  })

  return purchases.map((purchase) => ({
    source: 'ACADEMY_PURCHASE',
    externalId: purchase.id,
    defaultCategory: 'ACADEMY',
    title: purchase.material.title,
    patientName: purchase.name,
    phone: purchase.phone,
    email: purchase.email,
    createdAt: purchase.paidAt ?? purchase.createdAt,
    sessionAt: null,
    amount: purchase.amount,
    currency: purchase.currency,
    paymentStatus: 'PAID',
    bookingStatus: null,
    expertName: null,
    mode: null,
    details: purchase.reason || null,
  }))
}

export async function loadSourceBookings() {
  const [portal, clinic, website, academy] = await Promise.all([
    loadPortalBookings(),
    loadClinicBookings(),
    loadWebsiteBookings(),
    loadAcademyPurchases(),
  ])
  return { bookings: [...portal, ...clinic, ...website.bookings, ...academy], websiteError: website.error }
}
