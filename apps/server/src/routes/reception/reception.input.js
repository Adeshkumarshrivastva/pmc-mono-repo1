import z from 'zod';
export const BOOKING_SOURCES = [
    'PORTAL_BOOKING',
    'TRIAL_SESSION',
    'PACKAGE_ORDER',
    'OUTING',
    'CLINIC_BOOKING',
    'ACADEMY_PURCHASE',
];
export const BOOKING_CATEGORIES = ['DEEP_TMS', 'COUNSELLING', 'PACKAGE', 'ACADEMY', 'OTHERS'];
export const FOLLOW_UP_STATUSES = [
    'NEW',
    'CONTACTED',
    'FOLLOW_UP',
    'SCHEDULED',
    'NOT_REACHABLE',
    'NOT_INTERESTED',
    'CLOSED',
];
export const bookingSource = z.enum(BOOKING_SOURCES);
export const bookingCategory = z.enum(BOOKING_CATEGORIES);
export const followUpStatus = z.enum(FOLLOW_UP_STATUSES);
export const bookingKeyParams = z.object({
    source: bookingSource,
    externalId: z.string().min(1),
});
export const listBookingsQuery = z.object({
    category: bookingCategory.optional(),
    source: bookingSource.optional(),
    // online = portal + website, offline = booked by hand at the clinic
    channel: z.enum(['ONLINE', 'OFFLINE']).optional(),
    // 'DUE' = next follow-up is due now or earlier; 'OPEN' = anything not closed
    followUp: z.union([followUpStatus, z.literal('DUE'), z.literal('OPEN')]).optional(),
    period: z.enum(['all', 'today', 'upcoming', 'past']).default('all'),
    search: z.string().trim().optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export const updateFollowUpInput = z.object({
    status: followUpStatus.optional(),
    category: bookingCategory.nullable().optional(),
    nextFollowUpAt: z.coerce.date().nullable().optional(),
    scheduledAt: z.coerce.date().nullable().optional(),
    scheduleNote: z.string().trim().max(500).nullable().optional(),
});
export const addNoteInput = z.object({
    type: z.enum(['NOTE', 'CALL', 'WHATSAPP']),
    text: z.string().trim().min(1, 'Note cannot be empty').max(2000),
});
export const updatePortalBookingStatusInput = z.object({
    status: z.enum(['BOOKED', 'COMPLETED', 'CANCELLED', 'NOSHOW']),
});
export const createClinicBookingInput = z.object({
    patientName: z.string().trim().min(1, 'Enter the patient name').max(120),
    phone: z
        .string()
        .trim()
        .refine((value) => value.replace(/\D/g, '').length >= 10, 'Enter a valid mobile number'),
    email: z.string().trim().email().optional().or(z.literal('').transform(() => undefined)),
    title: z.string().trim().min(1, 'Enter the service').max(160),
    category: bookingCategory.default('OTHERS'),
    sessionAt: z.coerce.date(),
    doctor: z.string().trim().max(120).optional(),
    amount: z.coerce.number().min(0).optional(),
    paid: z.boolean().default(false),
    details: z.string().trim().max(1000).optional(),
});
