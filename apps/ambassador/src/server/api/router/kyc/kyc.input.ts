import { z } from 'zod'

export const generateKYCCodeInput = z.object({
  id: z.string(),
})
