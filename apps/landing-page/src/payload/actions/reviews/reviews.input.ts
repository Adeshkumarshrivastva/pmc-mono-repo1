import { z } from 'zod'

export const reviewFormInput = z.object({
  name: z.string().trim().min(1, 'Please enter your name').max(80),
  rating: z.number().int().min(1, 'Please select a rating').max(5),
  message: z.string().trim().min(10, 'Please write at least 10 characters').max(1000),
  // Honeypot: real users never fill this in.
  website: z.string().optional(),
})

export type ReviewFormInput = z.infer<typeof reviewFormInput>
