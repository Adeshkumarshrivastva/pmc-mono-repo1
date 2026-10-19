import { customAlphabet } from 'nanoid'

const nanoid = customAlphabet('1234567890', 6)

export async function generateKYCCode() {
  const code = nanoid()
  return { code }
}
