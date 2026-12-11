import { createHmac } from 'node:crypto'
import type { C } from '../../lib/context'
import { prisma } from '../../lib/db'
import { env } from '../../lib/env'
import dayjs from '../../lib/dayjs'
import { getErrorMessage } from '../../lib/utils'
import type { BookingCategory, BookingSource, FollowUpStatus } from '../../generated/prisma'
import { loadSourceBookings, type SourceBooking } from './reception.sources'
import type {
  AddNoteInput,
  CreateClinicBookingInput,
  ListBookingsQuery,
  UpdateFollowUpInput,
  UpdatePortalBookingStatusInput,
} from './reception.input'

const CLINIC_TIMEZONE = 'Asia/Kolkata'
const CLOSED_STATUSES: FollowUpStatus[] = ['CLOSED', 'NOT_INTERESTED']

const CATEGORY_LABELS: Record<BookingCategory, string> = {
  DEEP_TMS: 'Deep TMS Session',
  COUNSELLING: 'Counselling Session',
  PACKAGE: 'Package',
  ACADEMY: 'Academy Purchase',
  OTHERS: 'Others',
}

const STATUS_LABELS: Record<FollowUpStatus, string> = {
  NEW: 'New',
  CONTACTED: 'Contacted',
  FOLLOW_UP: 'Follow-up',
  SCHEDULED: 'Scheduled',
  NOT_REACHABLE: 'Not reachable',
  NOT_INTERESTED: 'Not interested',
  CLOSED: 'Closed',
}

type FollowUpSummary = {
  status: FollowUpStatus
  nextFollowUpAt: Date | null
  scheduledAt: Date | null
  scheduleNote: string | null
  notesCount: number
  updatedAt: Date | null
}

export type DeskBooking = SourceBooking & {
  key: string
  // ONLINE = portal + website bookings, OFFLINE = written in by hand at the clinic desk
  channel: 'ONLINE' | 'OFFLINE'
  category: BookingCategory
  // Reception's scheduled time wins over the time the patient originally asked for
  effectiveSessionAt: Date | null
  followUp: FollowUpSummary
}

const keyOf = (source: BookingSource, externalId: string) => `${source}:${externalId}`

const formatClinicTime = (date: Date) => dayjs(date).tz(CLINIC_TIMEZONE).format('D MMM YYYY, h:mm A')

async function loadDeskBookings() {
  const [{ bookings, websiteError }, followUps] = await Promise.all([
    loadSourceBookings(),
    prisma.bookingFollowUp.findMany({ include: { _count: { select: { notes: true } } } }),
  ])

  const followUpByKey = new Map(followUps.map((followUp) => [keyOf(followUp.source, followUp.externalId), followUp]))

  const deskBookings: DeskBooking[] = bookings.map((booking) => {
    const key = keyOf(booking.source, booking.externalId)
    const followUp = followUpByKey.get(key)
    return {
      ...booking,
      key,
      channel: booking.source === 'CLINIC_BOOKING' ? 'OFFLINE' : 'ONLINE',
      category: followUp?.category ?? booking.defaultCategory,
      effectiveSessionAt: followUp?.scheduledAt ?? booking.sessionAt,
      followUp: {
        status: followUp?.status ?? 'NEW',
        nextFollowUpAt: followUp?.nextFollowUpAt ?? null,
        scheduledAt: followUp?.scheduledAt ?? null,
        scheduleNote: followUp?.scheduleNote ?? null,
        notesCount: followUp?._count.notes ?? 0,
        updatedAt: followUp?.updatedAt ?? null,
      },
    }
  })

  deskBookings.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
  return { bookings: deskBookings, websiteError }
}

function isFollowUpDue(booking: DeskBooking, now: Date) {
  const { nextFollowUpAt, status } = booking.followUp
  return Boolean(nextFollowUpAt && nextFollowUpAt <= now && !CLOSED_STATUSES.includes(status))
}

function isToday(date: Date | null) {
  return Boolean(date && dayjs(date).tz(CLINIC_TIMEZONE).isSame(dayjs().tz(CLINIC_TIMEZONE), 'day'))
}

function matchesSearch(booking: DeskBooking, search: string) {
  const term = search.toLowerCase()
  const digits = search.replace(/\D/g, '')
  return (
    booking.patientName.toLowerCase().includes(term) ||
    booking.title.toLowerCase().includes(term) ||
    (booking.email?.toLowerCase().includes(term) ?? false) ||
    (digits.length >= 3 && (booking.phone?.replace(/\D/g, '').includes(digits) ?? false))
  )
}

function matchesPeriod(booking: DeskBooking, period: ListBookingsQuery['period'], now: Date) {
  if (period === 'all') return true
  const sessionAt = booking.effectiveSessionAt
  if (period === 'today') return isToday(sessionAt)
  if (!sessionAt) return false
  return period === 'upcoming' ? sessionAt >= now : sessionAt < now
}

function matchesFollowUp(booking: DeskBooking, followUp: NonNullable<ListBookingsQuery['followUp']>, now: Date) {
  if (followUp === 'DUE') return isFollowUpDue(booking, now)
  if (followUp === 'OPEN') return !CLOSED_STATUSES.includes(booking.followUp.status)
  return booking.followUp.status === followUp
}

function countBy<T extends string>(items: DeskBooking[], keys: readonly T[], pick: (booking: DeskBooking) => T) {
  const counts = Object.fromEntries(keys.map((key) => [key, 0])) as Record<T, number>
  for (const item of items) counts[pick(item)] += 1
  return counts
}

export async function listDeskBookings(c: C, query: ListBookingsQuery) {
  try {
    const now = new Date()
    const { bookings, websiteError } = await loadDeskBookings()

    // Everything except the follow-up filter, so the follow-up tabs can show counts.
    const scoped = bookings.filter(
      (booking) =>
        (!query.category || booking.category === query.category) &&
        (!query.source || booking.source === query.source) &&
        (!query.channel || booking.channel === query.channel) &&
        (!query.search || matchesSearch(booking, query.search)) &&
        matchesPeriod(booking, query.period, now),
    )
    const filtered = query.followUp
      ? scoped.filter((booking) => matchesFollowUp(booking, query.followUp!, now))
      : scoped

    const followUpCounts = {
      ...countBy(scoped, Object.keys(STATUS_LABELS) as FollowUpStatus[], (booking) => booking.followUp.status),
      DUE: scoped.filter((booking) => isFollowUpDue(booking, now)).length,
      OPEN: scoped.filter((booking) => !CLOSED_STATUSES.includes(booking.followUp.status)).length,
      ALL: scoped.length,
    }

    const start = (query.page - 1) * query.pageSize
    return c.json({
      data: filtered.slice(start, start + query.pageSize),
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total: filtered.length,
        totalPages: Math.max(1, Math.ceil(filtered.length / query.pageSize)),
      },
      counts: {
        byCategory: countBy(bookings, Object.keys(CATEGORY_LABELS) as BookingCategory[], (booking) => booking.category),
        byFollowUp: followUpCounts,
        byChannel: countBy(bookings, ['ONLINE', 'OFFLINE'] as const, (booking) => booking.channel),
      },
      websiteError,
    })
  } catch (error) {
    return c.json({ error: `Failed to load bookings - ${getErrorMessage(error)}` }, 500)
  }
}

export async function getDeskSummary(c: C) {
  try {
    const now = new Date()
    const dayAgo = dayjs(now).subtract(24, 'hour').toDate()
    const { bookings, websiteError } = await loadDeskBookings()

    const todaySchedule = bookings
      .filter((booking) => isToday(booking.effectiveSessionAt))
      .sort((a, b) => a.effectiveSessionAt!.getTime() - b.effectiveSessionAt!.getTime())
    const dueFollowUps = bookings
      .filter((booking) => isFollowUpDue(booking, now))
      .sort((a, b) => a.followUp.nextFollowUpAt!.getTime() - b.followUp.nextFollowUpAt!.getTime())

    return c.json({
      totals: {
        all: bookings.length,
        online: bookings.filter((booking) => booking.channel === 'ONLINE').length,
        offline: bookings.filter((booking) => booking.channel === 'OFFLINE').length,
        newLast24h: bookings.filter((booking) => booking.createdAt >= dayAgo).length,
        todaySessions: todaySchedule.length,
        followUpsDue: dueFollowUps.length,
        open: bookings.filter((booking) => !CLOSED_STATUSES.includes(booking.followUp.status)).length,
      },
      byCategory: Object.fromEntries(
        (Object.keys(CATEGORY_LABELS) as BookingCategory[]).map((category) => {
          const items = bookings.filter((booking) => booking.category === category)
          return [
            category,
            {
              total: items.length,
              open: items.filter((booking) => !CLOSED_STATUSES.includes(booking.followUp.status)).length,
              due: items.filter((booking) => isFollowUpDue(booking, now)).length,
            },
          ]
        }),
      ) as Record<BookingCategory, { total: number; open: number; due: number }>,
      todaySchedule: todaySchedule.slice(0, 20),
      dueFollowUps: dueFollowUps.slice(0, 20),
      recent: bookings.slice(0, 5),
      websiteError,
    })
  } catch (error) {
    return c.json({ error: `Failed to load reception summary - ${getErrorMessage(error)}` }, 500)
  }
}

async function findDeskBooking(source: BookingSource, externalId: string) {
  const { bookings, websiteError } = await loadDeskBookings()
  return { booking: bookings.find((item) => item.key === keyOf(source, externalId)) ?? null, websiteError }
}

export async function getDeskBooking(c: C, source: BookingSource, externalId: string) {
  try {
    const { booking, websiteError } = await findDeskBooking(source, externalId)
    if (!booking) {
      return c.json({ error: websiteError ?? 'Booking not found' }, 404)
    }

    const notes = await prisma.bookingFollowUpNote.findMany({
      where: { followUp: { source, externalId } },
      orderBy: { createdAt: 'desc' },
    })

    return c.json({ booking, notes })
  } catch (error) {
    return c.json({ error: `Failed to load booking - ${getErrorMessage(error)}` }, 500)
  }
}

function author(c: C) {
  const user = c.var.user!
  return { authorId: user.id, authorName: user.name || null }
}

export async function updateFollowUp(c: C, source: BookingSource, externalId: string, input: UpdateFollowUpInput) {
  try {
    const { booking } = await findDeskBooking(source, externalId)
    if (!booking) {
      return c.json({ error: 'Booking not found' }, 404)
    }

    const previous = await prisma.bookingFollowUp.findUnique({
      where: { source_externalId: { source, externalId } },
    })

    // Scheduling a session implies the follow-up is now "Scheduled" unless told otherwise.
    const status = input.status ?? (input.scheduledAt ? 'SCHEDULED' : undefined)

    const data = {
      ...(status !== undefined && { status }),
      ...(input.category !== undefined && { category: input.category }),
      ...(input.nextFollowUpAt !== undefined && { nextFollowUpAt: input.nextFollowUpAt }),
      ...(input.scheduledAt !== undefined && { scheduledAt: input.scheduledAt }),
      ...(input.scheduleNote !== undefined && { scheduleNote: input.scheduleNote || null }),
    }

    const followUp = await prisma.bookingFollowUp.upsert({
      where: { source_externalId: { source, externalId } },
      create: { source, externalId, ...data },
      update: data,
    })

    const changes: string[] = []
    const previousStatus = previous?.status ?? 'NEW'
    if (status !== undefined && status !== previousStatus) {
      changes.push(`Status: ${STATUS_LABELS[previousStatus]} → ${STATUS_LABELS[status]}`)
    }
    if (input.category !== undefined && (previous?.category ?? null) !== input.category) {
      changes.push(`Category: ${CATEGORY_LABELS[input.category ?? booking.defaultCategory]}`)
    }
    if (input.nextFollowUpAt !== undefined && previous?.nextFollowUpAt?.getTime() !== input.nextFollowUpAt?.getTime()) {
      changes.push(
        input.nextFollowUpAt ? `Next follow-up: ${formatClinicTime(input.nextFollowUpAt)}` : 'Next follow-up cleared',
      )
    }
    if (input.scheduledAt !== undefined && previous?.scheduledAt?.getTime() !== input.scheduledAt?.getTime()) {
      changes.push(
        input.scheduledAt
          ? `Session scheduled: ${formatClinicTime(input.scheduledAt)}${input.scheduleNote ? ` (${input.scheduleNote})` : ''}`
          : 'Scheduled session cleared',
      )
    }

    if (changes.length > 0) {
      await prisma.bookingFollowUpNote.create({
        data: { followUpId: followUp.id, type: 'SYSTEM', text: changes.join(' · '), ...author(c) },
      })
    }

    return c.json({ success: true })
  } catch (error) {
    return c.json({ error: `Failed to update follow-up - ${getErrorMessage(error)}` }, 500)
  }
}

export async function addFollowUpNote(c: C, source: BookingSource, externalId: string, input: AddNoteInput) {
  try {
    const { booking } = await findDeskBooking(source, externalId)
    if (!booking) {
      return c.json({ error: 'Booking not found' }, 404)
    }

    const followUp = await prisma.bookingFollowUp.upsert({
      where: { source_externalId: { source, externalId } },
      create: { source, externalId },
      update: {},
    })

    await prisma.bookingFollowUpNote.create({
      data: { followUpId: followUp.id, type: input.type, text: input.text, ...author(c) },
    })

    // Logging a call/WhatsApp on a fresh booking means the patient has now been contacted.
    if (input.type !== 'NOTE' && followUp.status === 'NEW') {
      await prisma.bookingFollowUp.update({ where: { id: followUp.id }, data: { status: 'CONTACTED' } })
      await prisma.bookingFollowUpNote.create({
        data: { followUpId: followUp.id, type: 'SYSTEM', text: 'Status: New → Contacted', ...author(c) },
      })
    }

    return c.json({ success: true })
  } catch (error) {
    return c.json({ error: `Failed to add note - ${getErrorMessage(error)}` }, 500)
  }
}

const BOOKING_STATUS_LABELS: Record<UpdatePortalBookingStatusInput['status'], string> = {
  BOOKED: 'Booked',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  NOSHOW: 'No-show',
}

export async function updatePortalBookingStatus(c: C, bookingId: string, input: UpdatePortalBookingStatusInput) {
  try {
    const booking = await prisma.booking.findUnique({ where: { id: bookingId }, select: { id: true, status: true } })
    if (!booking) {
      return c.json({ error: 'Booking not found' }, 404)
    }

    await prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: input.status,
        isNoShow: input.status === 'NOSHOW',
        noShowBy: input.status === 'NOSHOW' ? 'PATIENT' : null,
      },
    })

    const followUp = await prisma.bookingFollowUp.upsert({
      where: { source_externalId: { source: 'PORTAL_BOOKING', externalId: bookingId } },
      create: { source: 'PORTAL_BOOKING', externalId: bookingId },
      update: {},
    })
    await prisma.bookingFollowUpNote.create({
      data: {
        followUpId: followUp.id,
        type: 'SYSTEM',
        text: `Booking marked ${BOOKING_STATUS_LABELS[input.status]}`,
        ...author(c),
      },
    })

    return c.json({ success: true })
  } catch (error) {
    return c.json({ error: `Failed to update booking status - ${getErrorMessage(error)}` }, 500)
  }
}

// Offline bookings: written in by reception for walk-ins and phone calls (pay-at-clinic, so they go
// straight to BOOKED). They are managed with the same follow-up / notes tools as the online ones.
export async function createClinicBooking(c: C, input: CreateClinicBookingInput) {
  try {
    const user = author(c)
    const booking = await prisma.clinicBooking.create({
      data: {
        patientName: input.patientName,
        phone: input.phone,
        email: input.email,
        title: input.title,
        category: input.category,
        sessionAt: input.sessionAt,
        doctor: input.doctor || null,
        amount: input.amount ?? null,
        paid: input.paid,
        details: input.details || null,
        createdById: user.authorId,
        createdByName: user.authorName,
      },
    })
    return c.json({ booking }, 201)
  } catch (error) {
    return c.json({ error: `Failed to save the booking - ${getErrorMessage(error)}` }, 500)
  }
}

export async function updateClinicBookingStatus(c: C, bookingId: string, input: UpdatePortalBookingStatusInput) {
  try {
    const booking = await prisma.clinicBooking.findUnique({ where: { id: bookingId }, select: { id: true } })
    if (!booking) return c.json({ error: 'Booking not found' }, 404)

    await prisma.clinicBooking.update({ where: { id: bookingId }, data: { status: input.status } })

    const followUp = await prisma.bookingFollowUp.upsert({
      where: { source_externalId: { source: 'CLINIC_BOOKING', externalId: bookingId } },
      create: { source: 'CLINIC_BOOKING', externalId: bookingId },
      update: {},
    })
    await prisma.bookingFollowUpNote.create({
      data: {
        followUpId: followUp.id,
        type: 'SYSTEM',
        text: `Booking marked ${BOOKING_STATUS_LABELS[input.status]}`,
        ...author(c),
      },
    })
    return c.json({ success: true })
  } catch (error) {
    return c.json({ error: `Failed to update booking status - ${getErrorMessage(error)}` }, 500)
  }
}

export async function deleteClinicBooking(c: C, bookingId: string) {
  try {
    const booking = await prisma.clinicBooking.findUnique({ where: { id: bookingId }, select: { id: true } })
    if (!booking) return c.json({ error: 'Booking not found' }, 404)
    await prisma.bookingFollowUp.deleteMany({ where: { source: 'CLINIC_BOOKING', externalId: bookingId } })
    await prisma.clinicBooking.delete({ where: { id: bookingId } })
    return c.json({ success: true })
  } catch (error) {
    return c.json({ error: `Failed to delete the booking - ${getErrorMessage(error)}` }, 500)
  }
}

// One-click sign-in to the HRMS module: a short-lived HMAC-signed token (same format as apps/hrms
// `verifySsoToken`) that the HRMS `/sso` route exchanges for its own session.
export async function getHrmsLink(c: C) {
  const secret = env.HRMS_SSO_SECRET || env.INTERNAL_API_SECRET
  if (!secret) return c.json({ error: 'HRMS is not connected yet - set HRMS_SSO_SECRET on the server' }, 503)

  // HRMS lives at /hrms-app on whichever domain the portal is opened from (mindsai.tech and
  // positivemindcare.com both work); HRMS_URL overrides that, e.g. in local development.
  const host = c.req.header('x-forwarded-host') ?? c.req.header('host')
  const proto = c.req.header('x-forwarded-proto') ?? 'https'
  const base = env.HRMS_URL ?? (host ? `${proto}://${host}/hrms-app` : null)
  if (!base) return c.json({ error: 'Could not work out the HRMS address - set HRMS_URL on the server' }, 503)

  const user = c.get('user')
  const payload = Buffer.from(JSON.stringify({ sub: user?.id, name: user?.name, exp: Date.now() + 2 * 60 * 1000 })).toString(
    'base64url',
  )
  const sig = createHmac('sha256', secret).update(payload).digest('base64url')
  return c.json({ url: `${base.replace(/\/+$/, '')}/sso?token=${payload}.${sig}` })
}
