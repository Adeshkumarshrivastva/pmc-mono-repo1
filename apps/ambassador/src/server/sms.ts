import 'server-only'

// SMS through the bulksmsadmin gateway — the same account apps/server
// (src/lib/sms.ts) and apps/academy (server/utils/otp.js) use.
//
// The provider retired the old `/API/SendMsg.aspx` path this app used to call;
// this is the endpoint the rest of the repo moved to. It answers HTTP 200 even
// when it rejects a message (a JSON `{ isSuccess: false, ... }` or a bare error
// string such as "incorrect username or password"), so success has to be read
// from the body — `response.ok` on its own says nothing.
const SEND_PATH = '/BulkSMSapi/keyApiSendSMS/SendMsg'
const TIMEOUT_MS = 10_000

export async function sendSms({
  to,
  message,
}: {
  to: string
  message: string
}): Promise<boolean> {
  const { SMS_API_BASE_URL, SMS_UNAME, SMS_PASS, SMS_SENDER_ID } = process.env
  if (!SMS_API_BASE_URL || !SMS_UNAME || !SMS_PASS || !SMS_SENDER_ID) {
    console.warn(
      '[sms] Gateway not configured (SMS_API_BASE_URL, SMS_UNAME, SMS_PASS, SMS_SENDER_ID)',
    )
    return false
  }

  const params = new URLSearchParams({
    uname: SMS_UNAME,
    pass: SMS_PASS,
    send: SMS_SENDER_ID,
    dest: toTenDigitMobileNumber(to),
    msg: message,
  })

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const response = await fetch(
      `${SMS_API_BASE_URL.replace(/\/$/, '')}${SEND_PATH}?${params}`,
      { signal: controller.signal },
    )
    const body = await response.text()
    if (!parseJson(body)?.isSuccess) {
      console.error(
        `[sms] Gateway rejected message to ${to} (http ${response.status}): ${body}`,
      )
      return false
    }
    return true
  } catch (error) {
    console.error(`[sms] Failed to send message to ${to}:`, error)
    return false
  } finally {
    clearTimeout(timeoutId)
  }
}

// The gateway expects a plain 10-digit Indian mobile number.
export function toTenDigitMobileNumber(mobileNumber: string) {
  const digits = mobileNumber.replace(/\D/g, '')
  return digits.length > 10 ? digits.slice(-10) : digits
}

function parseJson(body: string): { isSuccess?: boolean } | null {
  try {
    return JSON.parse(body)
  } catch {
    return null
  }
}
