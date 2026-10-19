import { TRPCError } from '@trpc/server'
import axios from 'axios'
import { z } from 'zod'
import { withBasePath } from '@/lib/base-path'

export async function uploadFile(file: File) {
  try {
    const formData = new FormData()
    formData.append('file', file)
    const { data } = await axios.post(withBasePath('/api/upload'), formData)
    const validatedData = z.object({
      url: z.string().url(),
      mimeType: z.string(),
      fileName: z.string(),
      bucket: z.string(),
    })
    return validatedData.parse(data)
  } catch (error) {
    throw new Error(
      error instanceof TRPCError ? error.message : 'Failed to upload file',
    )
  }
}
