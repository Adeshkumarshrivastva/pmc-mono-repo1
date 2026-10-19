import 'server-only'
import { toTenDigitMobileNumber } from './sms'

// WhatsApp OTP through Chatboat — the same account and `verify_user_otp`
// template as apps/server (src/lib/whatsapp.ts) and apps/academy
// (server/utils/whatsapp.js). It goes out alongside the SMS because the SMS
// gateway can accept a message that the carrier then silently drops.
const TIMEOUT_MS = 10_000

export async function sendWhatsappOtp({
  to,
  otp,
}: {
  to: string
  otp: string
}): Promise<boolean> {
  const {
    WHATSAPP_API_KEY_SECRET,
    WHATSAPP_LICENCE_NUMBER_SECRET,
    WHATSAPP_TEST_NUMBER_SECRET,
  } = process.env
  if (!WHATSAPP_API_KEY_SECRET || !WHATSAPP_LICENCE_NUMBER_SECRET) {
    return false
  }

  const isDevelopment = process.env.NODE_ENV !== 'production'
  const params = new URLSearchParams({
    LicenseNumber: WHATSAPP_LICENCE_NUMBER_SECRET,
    APIKey: WHATSAPP_API_KEY_SECRET,
    // Same "91XXXXXXXXXX" form the portal sends.
    Contact:
      isDevelopment && WHATSAPP_TEST_NUMBER_SECRET
        ? WHATSAPP_TEST_NUMBER_SECRET
        : `91${toTenDigitMobileNumber(to)}`,
    Template: 'verify_user_otp',
    Param: otp,
    URLParam: otp,
    Button: '',
  })

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const response = await fetch(
      `https://app.chatboat.in/api/sendtemplate.php?${params}`,
      { signal: controller.signal },
    )
    const result = await response.json()
    const sent = looksSent(result)
    if (!sent) {
      console.error(`[whatsapp] OTP to ${to} rejected:`, result)
    }
    return sent
  } catch (error) {
    console.error(`[whatsapp] Failed to send OTP to ${to}:`, error)
    return false
  } finally {
    clearTimeout(timeoutId)
  }
}

// Chatboat's success shape isn't documented, but its failure shape is
// `{ ApiResponse: "<error text>" }`, e.g. "Invalid license number / api key".
function looksSent(result: unknown) {
  if (!result || typeof result !== 'object') return false
  const { isSuccess, ApiResponse } = result as {
    isSuccess?: unknown
    ApiResponse?: unknown
  }
  if (typeof isSuccess === 'boolean') return isSuccess
  if (typeof ApiResponse === 'string' && /invalid|error|fail/i.test(ApiResponse)) {
    return false
  }
  return true
}
