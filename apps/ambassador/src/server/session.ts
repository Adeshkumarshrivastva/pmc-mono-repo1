import 'server-only'
import { SignJWT, jwtVerify } from 'jose'
const secretKey = process.env.AUTH_SECRET!
const encodedKey = new TextEncoder().encode(secretKey)

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function encrypt(payload: any) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(encodedKey)
}

export async function decrypt(session: string | undefined = '') {
  const { payload } = await jwtVerify(session, encodedKey, {
    algorithms: ['HS256'],
  })
  return payload
}
