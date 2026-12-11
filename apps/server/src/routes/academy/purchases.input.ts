import z from 'zod'

export const createPurchaseOrderInput = z.object({
  materialId: z.string().min(1, 'Material id is required'),
  name: z.string().trim().min(1, 'Name is required'),
  email: z.email('A valid email is required'),
  phone: z.string().trim().min(1, 'Phone is required'),
  reason: z.string().trim().min(1, 'Reason is required'),
})

export type CreatePurchaseOrderInput = z.infer<typeof createPurchaseOrderInput>

export const confirmPurchaseInput = z.object({
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
})

export type ConfirmPurchaseInput = z.infer<typeof confirmPurchaseInput>

export const claimAmbassadorInput = z.object({
  materialId: z.string().min(1),
  name: z.string().trim().min(1),
  email: z.email().optional(),
  phone: z.string().trim().min(10),
})

export type ClaimAmbassadorInput = z.infer<typeof claimAmbassadorInput>
