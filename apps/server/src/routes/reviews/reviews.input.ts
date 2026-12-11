import z from 'zod'

export const moderateReviewInput = z.object({
  status: z.enum(['approved', 'rejected', 'pending']),
})

export type ModerateReviewInput = z.infer<typeof moderateReviewInput>
