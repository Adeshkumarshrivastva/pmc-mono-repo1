import z from 'zod'

// The CMS takes a number as typed (9876543210, +91 98765 43210, …); the portal login stores
// PhoneInput's shape: "91" + 10 digits.
export const receptionPhoneNumber = z
  .string()
  .transform((value) => value.replace(/\D/g, ''))
  .transform((digits) => (digits.length > 10 ? digits.slice(-10) : digits))
  .pipe(z.string().regex(/^\d{10}$/, 'Enter a valid 10-digit mobile number'))
  .transform((digits) => `91${digits}`)

export const grantReceptionAccessInput = z.object({
  phoneNumber: receptionPhoneNumber,
  name: z.string().trim().min(1, 'Name is required'),
  // MAIN sees all of reception; ASSISTANT can only create bills
  level: z.enum(['MAIN', 'ASSISTANT']).default('MAIN'),
  // Set when the CMS phone number was changed, so the same portal user is updated
  previousPhoneNumber: receptionPhoneNumber.optional(),
})

export type GrantReceptionAccessInput = z.infer<typeof grantReceptionAccessInput>

// Sent by the landing page after a package/card purchase is verified, so the confirmation
// email can go out from apps/server's mailbox without landing-page needing its own.
export const purchaseEmailInput = z.object({
  to: z.string().email(),
  name: z.string().trim().min(1),
  itemTitle: z.string().trim().min(1),
  amount: z.number().positive(),
  kind: z.string(),
})

export type PurchaseEmailInput = z.infer<typeof purchaseEmailInput>
