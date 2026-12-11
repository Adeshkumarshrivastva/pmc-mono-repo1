import type { InferRequestType, InferResponseType } from 'hono'
import { honoClient, type HonoClient } from '@/lib/hono-client'
import dayjs from '@/lib/dayjs'

type Billing = HonoClient['server']['billing']

export type BillingSummary = InferResponseType<Billing['summary']['$get'], 200>
export type BillingReports = InferResponseType<Billing['reports']['$get'], 200>
export type DayLog = InferResponseType<Billing['day-log']['$get'], 200>
export type PatientsResponse = InferResponseType<Billing['patients']['$get'], 200>
export type PatientRow = PatientsResponse['data'][number]
export type PatientDetail = InferResponseType<Billing['patients'][':id']['$get'], 200>
export type ClinicPatient = PatientDetail['patient']
export type PatientBookings = InferResponseType<Billing['patients'][':id']['bookings']['$get'], 200>
export type NewPatient = NonNullable<InferRequestType<Billing['bills']['$post']>['json']['newPatient']>
export type ServicesResponse = InferResponseType<Billing['services']['$get'], 200>
export type BillingService = ServicesResponse['services'][number]
export type ClinicProfile = InferResponseType<Billing['profile']['$get'], 200>['profile']
export type Doctor = InferResponseType<Billing['doctors']['$get'], 200>['doctors'][number]
export type BillsResponse = InferResponseType<Billing['bills']['$get'], 200>
export type Bill = BillsResponse['data'][number]
export type BillDetail = InferResponseType<Billing['bills'][':id']['$get'], 200>
export type BillPayment = BillDetail['payments'][number]
export type BillShareResult = InferResponseType<Billing['bills'][':id']['share']['$post'], 200>
export type PrescriptionsResponse = InferResponseType<Billing['prescriptions']['$get'], 200>
export type Prescription = PrescriptionsResponse['data'][number]
export type PrescriptionDetail = InferResponseType<Billing['prescriptions'][':id']['$get'], 200>
export type OldRecordsResponse = InferResponseType<Billing['old-records']['$get'], 200>
export type OldRecord = OldRecordsResponse['data'][number]
export type OldRecordInput = InferRequestType<Billing['old-records']['$post']>['json']

export type Gender = NonNullable<ClinicPatient['gender']>
export type ServiceCategory = BillingService['category']
export type PaymentMethod = Bill['paymentMode']

export const GENDER_LABELS: Record<Gender, string> = { MALE: 'Male', FEMALE: 'Female', OTHER: 'Other' }
export const GENDERS = Object.keys(GENDER_LABELS) as Gender[]

export const CATEGORY_LABELS: Record<ServiceCategory, string> = {
  CONSULTATION: 'Consultation',
  LAB_TEST: 'Lab Test',
  PROCEDURE: 'Procedure',
  ROOM_CHARGES: 'Room Charges',
  PHARMACY: 'Pharmacy',
  PACKAGE: 'Package',
  OTHER: 'Other',
}
export const SERVICE_CATEGORIES = Object.keys(CATEGORY_LABELS) as ServiceCategory[]

// Packages are sold at fixed prices — picking one fills the name and price
export const PACKAGE_OPTIONS = [
  { name: 'Essential', price: 3000 },
  { name: 'Growth', price: 4000 },
  { name: 'Advanced', price: 7000 },
] as const

export const METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: 'Cash',
  UPI: 'UPI',
  CARD: 'Card',
  ONLINE: 'Online (Razorpay)',
  INSURANCE: 'Insurance',
}
export const PAYMENT_METHODS = Object.keys(METHOD_LABELS) as PaymentMethod[]

// What reception picks when typing in a payment received at the counter.
// ONLINE / INSURANCE only appear on older payments.
export const COUNTER_METHODS = ['CASH', 'UPI', 'CARD'] as const satisfies readonly PaymentMethod[]
export type CounterMethod = (typeof COUNTER_METHODS)[number]
export const isCounterMethod = (method: PaymentMethod): method is CounterMethod =>
  (COUNTER_METHODS as readonly PaymentMethod[]).includes(method)

export const UPI_APPS = ['PhonePe', 'Google Pay', 'Paytm', 'BHIM'] as const
export type UpiApp = (typeof UPI_APPS)[number]

// Old data register — dropdown options (keys match the server's enums)
export const OLD_GENDER_LABELS = { MALE: 'Male', FEMALE: 'Female', CUSTOM: 'Custom' }
export const OLD_ID_PROOF_LABELS = { AADHAAR: 'Aadhaar Card', PAN: 'PAN Card', DRIVING_LICENCE: 'Driving Licence' }
export const OLD_SERVICE_LABELS = {
  TESTING: 'Testing',
  COUNSELLING: 'Counselling',
  CONSULTATION: 'Consultation',
  DEEP_TMS: 'Deep TMS',
}
export const OLD_REPORT_LABELS = { DEEP_TMS: 'Deep TMS', COUNSELLING: 'Counselling', CONSULTATION: 'Consultation' }

export const billingKeys = {
  all: ['reception-billing'] as const,
  summary: () => [...billingKeys.all, 'summary'] as const,
  reports: (year: number) => [...billingKeys.all, 'reports', year] as const,
  dayLog: (days: number) => [...billingKeys.all, 'day-log', days] as const,
  patients: (params: object) => [...billingKeys.all, 'patients', params] as const,
  patient: (id: string) => [...billingKeys.all, 'patient', id] as const,
  patientBookings: (id: string) => [...billingKeys.all, 'patient-bookings', id] as const,
  services: () => [...billingKeys.all, 'services'] as const,
  profile: () => [...billingKeys.all, 'profile'] as const,
  doctors: () => [...billingKeys.all, 'doctors'] as const,
  bills: (params: object) => [...billingKeys.all, 'bills', params] as const,
  bill: (id: string) => [...billingKeys.all, 'bill', id] as const,
  prescriptions: (params: object) => [...billingKeys.all, 'prescriptions', params] as const,
  prescription: (id: string) => [...billingKeys.all, 'prescription', id] as const,
  oldRecords: (params: object) => [...billingKeys.all, 'old-records', params] as const,
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body: Record<string, unknown> | null,
  ) {
    super(message)
  }
}

// Unwraps a hono client response: JSON on success, ApiError (server's message) otherwise
export async function unwrap<T>(
  responsePromise: Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>,
) {
  const response = await responsePromise
  const body = (await response.json().catch(() => null)) as Record<string, unknown> | null
  if (!response.ok) {
    throw new ApiError(typeof body?.error === 'string' ? body.error : 'Something went wrong', response.status, body)
  }
  return body as T
}

export const billingApi = {
  summary: () => unwrap<BillingSummary>(honoClient.server.billing.summary.$get()),
  reports: (year: number) =>
    unwrap<BillingReports>(honoClient.server.billing.reports.$get({ query: { year: String(year) } })),
  dayLog: (days: number) =>
    unwrap<DayLog>(honoClient.server.billing['day-log'].$get({ query: { days: String(days) } })),
  profile: () => unwrap<{ profile: ClinicProfile }>(honoClient.server.billing.profile.$get()).then((r) => r.profile),
  doctors: () => unwrap<{ doctors: Doctor[] }>(honoClient.server.billing.doctors.$get()).then((r) => r.doctors),
  services: () =>
    unwrap<ServicesResponse>(honoClient.server.billing.services.$get({ query: {} })).then((r) => r.services),
  patients: (params: { search?: string; status?: 'ACTIVE' | 'INACTIVE'; page: number; pageSize: number }) =>
    unwrap<PatientsResponse>(
      honoClient.server.billing.patients.$get({
        query: {
          ...(params.search && { search: params.search }),
          ...(params.status && { status: params.status }),
          page: String(params.page),
          pageSize: String(params.pageSize),
        },
      }),
    ),
  createPatient: (json: NewPatient) =>
    unwrap<{ patient: PatientRow }>(honoClient.server.billing.patients.$post({ json })).then((r) => r.patient),
  patient: (id: string) => unwrap<PatientDetail>(honoClient.server.billing.patients[':id'].$get({ param: { id } })),
  patientBookings: (id: string) =>
    unwrap<PatientBookings>(honoClient.server.billing.patients[':id'].bookings.$get({ param: { id } })),
  bills: (params: {
    search?: string
    status?: 'PENDING' | 'PAID'
    patientId?: string
    page: number
    pageSize: number
  }) =>
    unwrap<BillsResponse>(
      honoClient.server.billing.bills.$get({
        query: {
          ...(params.search && { search: params.search }),
          ...(params.status && { status: params.status }),
          ...(params.patientId && { patientId: params.patientId }),
          page: String(params.page),
          pageSize: String(params.pageSize),
        },
      }),
    ),
  bill: (id: string) => unwrap<BillDetail>(honoClient.server.billing.bills[':id'].$get({ param: { id } })),
  prescriptions: (params: { search?: string; withPhotos?: boolean; page: number; pageSize: number }) =>
    unwrap<PrescriptionsResponse>(
      honoClient.server.billing.prescriptions.$get({
        query: {
          ...(params.search && { search: params.search }),
          ...(params.withPhotos && { withPhotos: 'true' as const }),
          page: String(params.page),
          pageSize: String(params.pageSize),
        },
      }),
    ),
  oldRecords: (params: { search?: string; page: number; pageSize: number }) =>
    unwrap<OldRecordsResponse>(
      honoClient.server.billing['old-records'].$get({
        query: {
          ...(params.search && { search: params.search }),
          page: String(params.page),
          pageSize: String(params.pageSize),
        },
      }),
    ),
  prescription: (id: string) =>
    unwrap<PrescriptionDetail>(honoClient.server.billing.prescriptions[':id'].$get({ param: { id } })),
  reorderOldRecords: (params: { page: number; pageSize: number; ids: string[] }) =>
    unwrap<{ success: true }>(honoClient.server.billing['old-records'].reorder.$post({ json: params })),
}

// Short reference for a ledger row, e.g. "TXN-7K2M9QX4 · Visa ••4242 · pay_Nx…"
export function paymentReference(payment: BillPayment) {
  return [
    payment.code,
    payment.onlineDetail,
    payment.razorpayPaymentId,
    payment.reference && payment.reference !== 'CASH' && payment.reference !== payment.razorpayPaymentId
      ? payment.reference
      : null,
  ]
    .filter(Boolean)
    .join(' · ')
}

// Photos travel inline with their record, so each is downscaled (long edge <= 1400px, JPEG) first
export function downscaleImage(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the image'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Could not decode the image'))
      img.onload = () => {
        const scale = Math.min(1, 1400 / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(img.width * scale))
        canvas.height = Math.max(1, Math.round(img.height * scale))
        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('Canvas unavailable'))
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.72))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

export const formatINR = (value: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)

export const formatDay = (value: string | null | undefined) => (value ? dayjs(value).format('DD-MM-YYYY') : '—')

export const formatDayTime = (value: string | null | undefined) =>
  value ? dayjs(value).format('DD-MM-YYYY, h:mm A') : '—'

export const todayISO = () => dayjs().format('YYYY-MM-DD')

export const toISODay = (value: string | null | undefined) => (value ? dayjs(value).format('YYYY-MM-DD') : '')

export function initialsFor(name: string) {
  return name
    .split(' ')
    .map((word) => word[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

// A bare 10-digit number is taken as Indian; returns null without a usable number
export function whatsAppLink(phone: string | null | undefined, message: string) {
  const digits = phone?.replace(/\D/g, '') ?? ''
  if (!digits) return null
  return `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}?text=${encodeURIComponent(message)}`
}

export function dueReminderMessage(
  bill: Pick<Bill, 'patientName' | 'number' | 'amount' | 'paidAmount'>,
  clinicName: string,
) {
  return `Hi ${bill.patientName}, this is a reminder from ${clinicName} — your bill ${bill.number} has a pending balance of ${formatINR(bill.amount - bill.paidAmount)}. Please pay at your earliest convenience. Thank you!`
}

export function downloadCsv(filename: string, header: string[], rows: (string | number | null | undefined)[][]) {
  const escape = (value: string | number | null | undefined) => `"${String(value ?? '').replace(/"/g, '""')}"`
  const csv = [header.map(escape).join(','), ...rows.map((row) => row.map(escape).join(','))].join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

// True when the portal is shown inside the PMC mobile app (React Native WebView)
export const isInsideMobileApp = () => typeof window !== 'undefined' && 'ReactNativeWebView' in window

// Opens the receptionist's own WhatsApp (app or web) with the message ready to send to the patient.
// The tab is opened inside the click so the browser doesn't treat it as a blocked popup.
export async function openWhatsapp<T extends { phone: string; message: string }>(prepare: () => Promise<T>) {
  // Inside the mobile app's WebView there are no tabs: the app hands wa.me links to the WhatsApp app itself
  const tab = isInsideMobileApp() ? null : window.open('', '_blank')
  try {
    const result = await prepare()
    const url = `https://wa.me/${result.phone}?text=${encodeURIComponent(result.message)}`
    if (tab) tab.location.href = url
    else window.location.href = url
    return result
  } catch (error) {
    tab?.close()
    throw error
  }
}
