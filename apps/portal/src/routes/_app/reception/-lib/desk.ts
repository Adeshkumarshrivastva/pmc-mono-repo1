import type { InferResponseType } from 'hono'
import { BrainIcon, GraduationCapIcon, LayoutGridIcon, MessagesSquareIcon, PackageIcon, type LucideIcon } from 'lucide-react'
import { honoClient, type HonoClient } from '@/lib/hono-client'
import dayjs from '@/lib/dayjs'

export type DeskBookingsResponse = InferResponseType<HonoClient['server']['reception']['bookings']['$get'], 200>
export type DeskBooking = DeskBookingsResponse['data'][number]
export type DeskSummary = InferResponseType<HonoClient['server']['reception']['summary']['$get'], 200>
export type DeskBookingDetail = InferResponseType<
  HonoClient['server']['reception']['bookings'][':source'][':externalId']['$get'],
  200
>
export type DeskNote = DeskBookingDetail['notes'][number]

export type BookingCategory = DeskBooking['category']
export type BookingSource = DeskBooking['source']
export type FollowUpStatus = DeskBooking['followUp']['status']
export type BookingChannel = DeskBooking['channel']
export type PaymentState = NonNullable<DeskBooking['paymentStatus']>

export const CATEGORY_CONFIG: Record<
  BookingCategory,
  { label: string; slug: string; description: string; icon: LucideIcon }
> = {
  DEEP_TMS: {
    label: 'Deep TMS Session',
    slug: 'deep-tms',
    description: 'Deep TMS trial sessions and TMS bookings',
    icon: BrainIcon,
  },
  COUNSELLING: {
    label: 'Counselling Session',
    slug: 'counselling',
    description: 'Expert consultations booked on the portal',
    icon: MessagesSquareIcon,
  },
  PACKAGE: {
    label: 'Package',
    slug: 'package',
    description: 'Wellness packages bought on the website',
    icon: PackageIcon,
  },
  ACADEMY: {
    label: 'Academy Purchase',
    slug: 'academy',
    description: 'Paid course materials bought on PMC Academy',
    icon: GraduationCapIcon,
  },
  OTHERS: {
    label: 'Others',
    slug: 'others',
    description: 'Trial sessions, outings and everything else',
    icon: LayoutGridIcon,
  },
}

export const CATEGORIES = Object.keys(CATEGORY_CONFIG) as BookingCategory[]

export function categoryFromSlug(slug: string): BookingCategory | null {
  return CATEGORIES.find((category) => CATEGORY_CONFIG[category].slug === slug) ?? null
}

export const SOURCE_LABELS: Record<BookingSource, string> = {
  PORTAL_BOOKING: 'Portal',
  TRIAL_SESSION: 'Website trial',
  PACKAGE_ORDER: 'Website package',
  OUTING: 'Outing request',
  CLINIC_BOOKING: 'Clinic (offline)',
  ACADEMY_PURCHASE: 'Academy purchase',
}

export const FOLLOW_UP_CONFIG: Record<FollowUpStatus, { label: string; className: string }> = {
  NEW: { label: 'New', className: 'bg-blue-100 text-blue-800 border-blue-200' },
  CONTACTED: { label: 'Contacted', className: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  FOLLOW_UP: { label: 'Follow-up', className: 'bg-amber-100 text-amber-800 border-amber-200' },
  SCHEDULED: { label: 'Scheduled', className: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  NOT_REACHABLE: { label: 'Not reachable', className: 'bg-orange-100 text-orange-800 border-orange-200' },
  NOT_INTERESTED: { label: 'Not interested', className: 'bg-gray-100 text-gray-700 border-gray-200' },
  CLOSED: { label: 'Closed', className: 'bg-gray-100 text-gray-700 border-gray-200' },
}

export const FOLLOW_UP_STATUSES = Object.keys(FOLLOW_UP_CONFIG) as FollowUpStatus[]

export const PAYMENT_CONFIG: Record<PaymentState, { label: string; className: string }> = {
  PAID: { label: 'Paid', className: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  PENDING: { label: 'Payment pending', className: 'bg-amber-100 text-amber-800 border-amber-200' },
  UNPAID: { label: 'Unpaid', className: 'bg-gray-100 text-gray-700 border-gray-200' },
  FAILED: { label: 'Payment failed', className: 'bg-red-100 text-red-800 border-red-200' },
  REFUNDED: { label: 'Refunded', className: 'bg-gray-100 text-gray-700 border-gray-200' },
}

export const BOOKING_STATUS_LABELS: Record<NonNullable<DeskBooking['bookingStatus']>, string> = {
  DRAFT: 'Awaiting payment',
  BOOKED: 'Booked',
  CANCELLED: 'Cancelled',
  RESCHEDULED: 'Rescheduled',
  COMPLETED: 'Completed',
  NOSHOW: 'No-show',
}

export const NEW_BOOKING_WINDOW_HOURS = 24

export function isRecent(booking: Pick<DeskBooking, 'createdAt'>) {
  return dayjs().diff(dayjs(booking.createdAt), 'hour') < NEW_BOOKING_WINDOW_HOURS
}

export function formatDateTime(value: string | null | undefined) {
  return value ? dayjs(value).format('D MMM YYYY, h:mm A') : '—'
}

export function timeAgo(value: string) {
  const minutes = dayjs().diff(dayjs(value), 'minute')
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days} d ago`
  return dayjs(value).format('D MMM YYYY')
}

export function formatAmount(amount: number | null, currency: string) {
  if (amount === null) return '—'
  return `${currency === 'INR' ? '₹' : `${currency} `}${amount.toLocaleString('en-IN')}`
}

// Website forms store whatever was typed; portal numbers are "91XXXXXXXXXX".
export function toDialableNumber(phone: string | null) {
  if (!phone) return null
  const digits = phone.replace(/\D/g, '')
  if (digits.length === 10) return `91${digits}`
  return digits || null
}

export function formatPhone(phone: string | null) {
  const digits = toDialableNumber(phone)
  if (!digits) return '—'
  return digits.length === 12 && digits.startsWith('91') ? `+91 ${digits.slice(2, 7)} ${digits.slice(7)}` : `+${digits}`
}

// <input type="datetime-local"> works in local time without a zone suffix.
export function toDateTimeInput(value: string | null | undefined) {
  return value ? dayjs(value).format('YYYY-MM-DDTHH:mm') : ''
}

export function fromDateTimeInput(value: string) {
  return value ? dayjs(value).toISOString() : null
}

export type ListFilters = {
  category?: BookingCategory
  source?: BookingSource
  channel?: BookingChannel
  followUp?: FollowUpStatus | 'DUE' | 'OPEN'
  period?: 'all' | 'today' | 'upcoming' | 'past'
  search?: string
  page: number
  pageSize: number
}

export const deskKeys = {
  all: ['reception-desk'] as const,
  summary: () => [...deskKeys.all, 'summary'] as const,
  list: (filters: ListFilters) => [...deskKeys.all, 'list', filters] as const,
  detail: (source: string, externalId: string) => [...deskKeys.all, 'detail', source, externalId] as const,
}

async function readError(response: Response, fallback: string) {
  const body = (await response.json().catch(() => null)) as { error?: string } | null
  return new Error(body?.error ?? fallback)
}

export async function fetchDeskSummary() {
  const response = await honoClient.server.reception.summary.$get()
  if (!response.ok) throw await readError(response, 'Failed to load reception summary')
  return (await response.json()) as DeskSummary
}

export async function fetchDeskBookings(filters: ListFilters) {
  const response = await honoClient.server.reception.bookings.$get({
    query: {
      ...(filters.category && { category: filters.category }),
      ...(filters.source && { source: filters.source }),
      ...(filters.channel && { channel: filters.channel }),
      ...(filters.followUp && { followUp: filters.followUp }),
      ...(filters.period && { period: filters.period }),
      ...(filters.search?.trim() && { search: filters.search.trim() }),
      page: String(filters.page),
      pageSize: String(filters.pageSize),
    },
  })
  if (!response.ok) throw await readError(response, 'Failed to load bookings')
  return (await response.json()) as DeskBookingsResponse
}

export async function fetchDeskBooking(source: BookingSource, externalId: string) {
  const response = await honoClient.server.reception.bookings[':source'][':externalId'].$get({
    param: { source, externalId },
  })
  if (!response.ok) throw await readError(response, 'Failed to load booking')
  return (await response.json()) as DeskBookingDetail
}

export type FollowUpUpdate = {
  status?: FollowUpStatus
  category?: BookingCategory | null
  nextFollowUpAt?: string | null
  scheduledAt?: string | null
  scheduleNote?: string | null
}

export async function updateDeskFollowUp(source: BookingSource, externalId: string, update: FollowUpUpdate) {
  const response = await honoClient.server.reception.bookings[':source'][':externalId']['follow-up'].$patch({
    param: { source, externalId },
    json: update,
  })
  if (!response.ok) throw await readError(response, 'Failed to update follow-up')
}

export async function addDeskNote(
  source: BookingSource,
  externalId: string,
  note: { type: 'NOTE' | 'CALL' | 'WHATSAPP'; text: string },
) {
  const response = await honoClient.server.reception.bookings[':source'][':externalId'].notes.$post({
    param: { source, externalId },
    json: note,
  })
  if (!response.ok) throw await readError(response, 'Failed to add note')
}

export async function updatePortalBookingStatus(
  bookingId: string,
  status: 'BOOKED' | 'COMPLETED' | 'CANCELLED' | 'NOSHOW',
) {
  const response = await honoClient.server.reception['portal-bookings'][':bookingId'].status.$patch({
    param: { bookingId },
    json: { status },
  })
  if (!response.ok) throw await readError(response, 'Failed to update booking status')
}

export type ClinicBookingInput = {
  patientName: string
  phone: string
  email?: string
  title: string
  category: BookingCategory
  sessionAt: string
  doctor?: string
  amount?: number
  paid: boolean
  details?: string
}

export async function createClinicBooking(input: ClinicBookingInput) {
  const response = await honoClient.server.reception['clinic-bookings'].$post({ json: input })
  if (!response.ok) throw await readError(response, 'Failed to save the booking')
}

export async function updateClinicBookingStatus(
  bookingId: string,
  status: 'BOOKED' | 'COMPLETED' | 'CANCELLED' | 'NOSHOW',
) {
  const response = await honoClient.server.reception['clinic-bookings'][':bookingId'].status.$patch({
    param: { bookingId },
    json: { status },
  })
  if (!response.ok) throw await readError(response, 'Failed to update booking status')
}

export async function deleteClinicBooking(bookingId: string) {
  const response = await honoClient.server.reception['clinic-bookings'][':bookingId'].$delete({ param: { bookingId } })
  if (!response.ok) throw await readError(response, 'Failed to delete the booking')
}
