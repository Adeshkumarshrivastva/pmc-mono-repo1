import z from 'zod'

const optionalText = (max = 500) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => value || undefined)

const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a yyyy-mm-dd date')

export const clinicGender = z.enum(['MALE', 'FEMALE', 'OTHER'])
export const serviceCategory = z.enum([
  'CONSULTATION',
  'LAB_TEST',
  'PROCEDURE',
  'ROOM_CHARGES',
  'PHARMACY',
  'PACKAGE',
  'OTHER',
])
// UPI ID shape: name@bank
const UPI_VPA = /^[a-z0-9][a-z0-9._-]{1,255}@[a-z]{2,64}$/i

export const paymentMethod = z.enum(['CASH', 'UPI', 'CARD', 'ONLINE', 'INSURANCE'])
// What reception records by hand at the counter (ONLINE is only ever a Razorpay payment)
export const counterPaymentMethod = z.enum(['CASH', 'UPI', 'CARD', 'INSURANCE'])

const pageQuery = {
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
}

// ── patients ─────────────────────────────────────────────────────────────────

export const newPatientInput = z.object({
  name: z.string().trim().min(1, 'Patient name is required').max(120),
  age: z.coerce.number().int().min(0).max(130).optional(),
  gender: clinicGender.optional(),
  phone: optionalText(30),
  email: z
    .union([z.email(), z.literal('')])
    .optional()
    .transform((value) => value || undefined),
  address: optionalText(300),
  guardianName: optionalText(120),
  registeredOn: isoDay.optional(),
})

export type NewPatientInput = z.infer<typeof newPatientInput>

export const createPatientInput = newPatientInput.extend({
  // Same name + phone already registered → 409 unless the counter confirms it's a different person
  allowDuplicate: z.boolean().optional(),
})

export const updatePatientInput = newPatientInput.partial().extend({
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
})

export type UpdatePatientInput = z.infer<typeof updatePatientInput>

export const listPatientsQuery = z.object({
  search: z.string().trim().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  ...pageQuery,
})

export type ListPatientsQuery = z.infer<typeof listPatientsQuery>

// ── catalog ──────────────────────────────────────────────────────────────────

export const serviceInput = z.object({
  name: z.string().trim().min(1, 'Service name is required').max(120),
  category: serviceCategory,
  price: z.coerce
    .number()
    .min(0)
    .transform((value) => Math.round(value)),
})

export const updateServiceInput = serviceInput.partial()

// ── profile ──────────────────────────────────────────────────────────────────

export const updateProfileInput = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  tagline: z.string().trim().max(160).optional(),
  email: z.string().trim().max(160).optional(),
  phone: z.string().trim().max(40).optional(),
  registrationNo: z.string().trim().max(80).optional(),
  address: z.string().trim().max(400).optional(),
  currency: z.enum(['INR', 'USD']).optional(),
  billPrefix: z.string().trim().min(1).max(20).optional(),
  // Where numbering continues: the next bill / patient created gets this number
  nextBillSeq: z.coerce.number().int().min(1).max(99_999_999).optional(),
  nextPatientSeq: z.coerce.number().int().min(1).max(99_999_999).optional(),
  // Empty clears it; otherwise a UPI ID like name@bank
  upiVpa: z
    .string()
    .trim()
    .max(120)
    .refine((value) => value === '' || UPI_VPA.test(value), 'Enter a valid UPI ID, e.g. name@bank')
    .optional(),
  upiName: z.string().trim().max(80).optional(),
})

export type UpdateProfileInput = z.infer<typeof updateProfileInput>

// ── payments ─────────────────────────────────────────────────────────────────

const rupees = z.coerce
  .number()
  .positive('Enter a valid amount')
  .transform((value) => Math.round(value))

// Counter payments only ever happen against a bill, in one step (no unattached "paid" rows)
export const billManualPaymentInput = z.object({
  method: counterPaymentMethod,
  reference: optionalText(80),
  amount: rupees,
})

export const UPI_APPS = ['PhonePe', 'Google Pay', 'Paytm', 'BHIM'] as const

// What a QR / kiosk payment popup needs: how much, and (when collecting on a saved bill) which one
export const counterCollectInput = z.object({
  amount: rupees,
  billId: z.string().optional(),
  billNumber: optionalText(40),
  patientName: optionalText(120),
})

export const upiQrInput = counterCollectInput.extend({ app: z.enum(UPI_APPS).optional() })

// Read off the printed slip once the kiosk machine has answered
export const cardSettleInput = z.object({
  outcome: z.enum(['approved', 'declined']),
  approvalCode: optionalText(24),
  last4: z
    .string()
    .trim()
    .transform((value) => value.replace(/\D/g, '').slice(-4))
    .optional(),
})

export const razorpayOrderInput = z.object({
  amount: rupees,
  // Collecting against an existing bill: the amount is checked against its balance up front
  billId: z.string().optional(),
  billNumber: optionalText(40),
  patientName: optionalText(120),
})

// What Razorpay checkout hands back to its success handler
export const razorpayVerifyInput = z.object({
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
})

// ── bills ────────────────────────────────────────────────────────────────────

// Typed in by reception at the counter — name, quantity and rate are all manual
const billItems = z
  .array(
    z.object({
      name: z.string().trim().min(1, 'Enter the service name').max(120),
      quantity: z.coerce.number().int().min(1).max(999),
      price: z.coerce
        .number()
        .min(0, 'Enter a valid rate')
        .transform((value) => Math.round(value)),
    }),
  )
  .min(1, 'Add at least one service')

export const createBillInput = z
  .object({
    patientId: z.string().optional(),
    newPatient: newPatientInput.optional(),
    number: optionalText(40),
    doctor: optionalText(120),
    billDate: isoDay,
    items: billItems,
    // Flat rupees (the form works in % and converts)
    discount: z.coerce.number().min(0).default(0),
    paymentMode: paymentMethod,
    // Rupees reception received at the counter right now (0 = all of it goes to dues)
    amountReceived: z.coerce
      .number()
      .min(0, 'Enter a valid amount')
      .default(0)
      .transform((value) => Math.round(value)),
    // A Razorpay payment that already succeeded
    paymentId: z.string().optional(),
    notes: optionalText(1000),
  })
  .refine((input) => input.patientId || input.newPatient, { message: 'Choose a patient or register a new one' })

export type CreateBillInput = z.infer<typeof createBillInput>

export const attachPaymentInput = z.object({ paymentId: z.string().min(1) })

// Correcting a wrongly made bill: only the fields that are sent change
export const updateBillInput = z.object({
  // Empty string clears it
  doctor: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(1000).optional(),
  billDate: isoDay.optional(),
  items: billItems.optional(),
  // Flat rupees
  discount: z.coerce.number().min(0).optional(),
  // Total rupees received so far, when it was typed in wrong
  amountReceived: z.coerce
    .number()
    .min(0, 'Enter a valid amount')
    .transform((value) => Math.round(value))
    .optional(),
  paymentMode: counterPaymentMethod.optional(),
})

export const listBillsQuery = z.object({
  search: z.string().trim().optional(),
  status: z.enum(['PENDING', 'PAID']).optional(),
  patientId: z.string().optional(),
  from: isoDay.optional(),
  to: isoDay.optional(),
  ...pageQuery,
})

export type ListBillsQuery = z.infer<typeof listBillsQuery>

// ── prescriptions ────────────────────────────────────────────────────────────

const MAX_PHOTO_CHARS = 2_500_000

export const createPrescriptionInput = z
  .object({
    patientId: z.string().optional(),
    newPatient: newPatientInput.optional(),
    number: optionalText(40),
    patientAge: z.coerce.number().int().min(0).max(130).optional(),
    patientGender: clinicGender.optional(),
    patientPhone: optionalText(30),
    patientAddress: optionalText(300),
    doctor: optionalText(120),
    prescribedOn: isoDay,
    complaint: optionalText(1000),
    investigation: optionalText(1000),
    diagnosis: optionalText(1000),
    advice: optionalText(2000),
    note: optionalText(2000),
    followUpDate: isoDay.optional(),
    photos: z
      .array(
        z
          .string()
          .startsWith('data:image/', 'Photos must be images')
          .max(MAX_PHOTO_CHARS, 'A photo is too large — attach a smaller image'),
      )
      .max(6, 'Up to 6 photos per prescription')
      .default([]),
  })
  .refine((input) => input.patientId || input.newPatient, { message: 'Choose a patient or register a new one' })

export type CreatePrescriptionInput = z.infer<typeof createPrescriptionInput>

// The handwritten copy (signed by the doctor) is uploaded after the printed form was already saved
export const addPrescriptionPhotosInput = z.object({
  photos: z
    .array(
      z
        .string()
        .startsWith('data:image/', 'Photos must be images')
        .max(MAX_PHOTO_CHARS, 'A photo is too large — attach a smaller image'),
    )
    .min(1, 'Choose at least one photo')
    .max(6, 'Up to 6 photos per prescription'),
})

export const listPrescriptionsQuery = z.object({
  search: z.string().trim().optional(),
  patientId: z.string().optional(),
  withPhotos: z.enum(['true', 'false']).optional(),
  ...pageQuery,
})

export type ListPrescriptionsQuery = z.infer<typeof listPrescriptionsQuery>

// ── reports ──────────────────────────────────────────────────────────────────

export const reportsQuery = z.object({
  year: z.coerce.number().int().min(2000).max(2100).optional(),
})

export const dayLogQuery = z.object({
  days: z.coerce.number().int().min(1).max(366).default(60),
})

export type AddPrescriptionPhotosInput = z.infer<typeof addPrescriptionPhotosInput>

// Which copy goes to the patient: the handwritten photo(s) when uploaded, else the printed form
export const sendPrescriptionInput = z.object({
  copy: z.enum(['auto', 'printed', 'handwritten']).default('auto'),
})

export type SendPrescriptionInput = z.infer<typeof sendPrescriptionInput>

// ── old data register ────────────────────────────────────────────────────────

export const OLD_RECORD_GENDERS = ['MALE', 'FEMALE', 'CUSTOM'] as const
export const OLD_RECORD_ID_PROOFS = ['AADHAAR', 'PAN', 'DRIVING_LICENCE'] as const
export const OLD_RECORD_SERVICES = ['TESTING', 'COUNSELLING', 'CONSULTATION', 'DEEP_TMS'] as const
export const OLD_RECORD_REPORTS = ['DEEP_TMS', 'COUNSELLING', 'CONSULTATION'] as const

// Blank means "not filled" — nothing on an old record is mandatory
const blankable = <T extends z.ZodTypeAny>(schema: T) =>
  z.union([schema, z.literal('')]).optional().transform((value) => (value === '' ? undefined : value))

export const oldRecordInput = z.object({
  pmcId: optionalText(40),
  recordDate: blankable(isoDay),
  name: optionalText(120),
  age: blankable(z.coerce.number().int().min(0).max(130)),
  gender: blankable(z.enum(OLD_RECORD_GENDERS)),
  mobile: optionalText(30),
  email: blankable(z.email()),
  idProof: blankable(z.enum(OLD_RECORD_ID_PROOFS)),
  idFront: blankable(
    z
      .string()
      .startsWith('data:image/', 'The ID photo must be an image')
      .max(MAX_PHOTO_CHARS, 'The ID photo is too large — attach a smaller image'),
  ),
  service: blankable(z.enum(OLD_RECORD_SERVICES)),
  report: blankable(z.enum(OLD_RECORD_REPORTS)),
  idBack: blankable(
    z
      .string()
      .startsWith('data:image/', 'The ID photo must be an image')
      .max(MAX_PHOTO_CHARS, 'The ID photo is too large — attach a smaller image'),
  ),
  prescriptionImages: z
    .array(
      z
        .string()
        .startsWith('data:image/', 'Prescription photos must be images')
        .max(MAX_PHOTO_CHARS, 'A photo is too large — attach a smaller image'),
    )
    .max(6, 'Up to 6 prescription photos')
    .default([]),
})

export type OldRecordInput = z.infer<typeof oldRecordInput>

export const listOldRecordsQuery = z.object({
  search: z.string().trim().optional(),
  ...pageQuery,
})

export type ListOldRecordsQuery = z.infer<typeof listOldRecordsQuery>

export const reorderOldRecordsInput = z.object({
  page: z.coerce.number().int().min(1),
  pageSize: z.coerce.number().int().min(1).max(100),
  ids: z.array(z.string().min(1)).min(1).max(100),
})

export type ReorderOldRecordsInput = z.infer<typeof reorderOldRecordsInput>
