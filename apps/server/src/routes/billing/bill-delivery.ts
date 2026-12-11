import { createHmac, timingSafeEqual } from 'node:crypto'
import type { Bill } from '../../generated/prisma'
import type { BillPdfData } from '../../lib/bill-pdf'
import type { C } from '../../lib/context'
import { prisma } from '../../lib/db'
import { env } from '../../lib/env'
import { getClinicProfile, phoneDigitsOf } from './billing.lib'

export async function loadBillPdfData(bill: Bill): Promise<BillPdfData> {
  const [payments, patient, profile] = await Promise.all([
    prisma.billPayment.findMany({ where: { billId: bill.id }, orderBy: { createdAt: 'asc' } }),
    prisma.clinicPatient.findUnique({ where: { id: bill.patientId } }),
    getClinicProfile(),
  ])
  return { bill, payments, patient, profile }
}

export function billPdfFilename(bill: Pick<Bill, 'number'>) {
  return `${bill.number.replace(/[^\w-]+/g, '_')}.pdf`
}

export type ShareKind = 'bill' | 'rx' | 'rxh'

const shareSignature = (kind: ShareKind, id: string) =>
  createHmac('sha256', env.INTERNAL_API_SECRET || env.BETTER_AUTH_SECRET)
    .update(`${kind}:${id}`)
    .digest('base64url')

export const isValidShareSignature = (kind: ShareKind, id: string, signature: string) => {
  const expected = Buffer.from(shareSignature(kind, id))
  const actual = Buffer.from(signature)
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}

// Public, unguessable (signed) link to a PDF that the API draws on the fly when it is opened — no file
// storage involved. Uses PUBLIC_API_BASE_URL when set, otherwise the address this request came in on.
export function buildShareUrl(c: C, kind: ShareKind, id: string, filename: string) {
  const host = c.req.header('x-forwarded-host') ?? c.req.header('host')
  const proto = c.req.header('x-forwarded-proto') ?? new URL(c.req.url).protocol.replace(':', '')
  const base = env.PUBLIC_API_BASE_URL || (host ? `${proto}://${host}` : new URL(c.req.url).origin)
  return `${base.replace(/\/+$/, '')}/server/share/${kind}/${id}/${shareSignature(kind, id)}/${filename}`
}

export class ShareError extends Error {}

// Reception sends the bill from their own WhatsApp: the portal opens wa.me with this message.
// Here we only make the PDF link and the text, addressed to the number the bill was raised for.
export async function prepareBillShare(c: C, bill: Bill) {
  const data = await loadBillPdfData(bill)
  const phone = phoneDigitsOf(bill.patientPhone) ?? phoneDigitsOf(data.patient?.phone)
  if (!phone || phone.length < 10) throw new ShareError('No mobile number on file for this patient')

  const link = buildShareUrl(c, 'bill', bill.id, billPdfFilename(bill))
  const message =
    `Hi ${bill.patientName}, thank you for visiting ${data.profile.name}. ` +
    `Your bill ${bill.number} for ₹${bill.amount} is ready. Download it here: ${link}`

  await prisma.bill.update({ where: { id: bill.id }, data: { whatsappSentAt: new Date() } })
  return { phone: `91${phone}`, link, message }
}
