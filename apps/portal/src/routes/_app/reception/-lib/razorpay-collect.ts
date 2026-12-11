import { env } from '@/lib/env'
import { honoClient } from '@/lib/hono-client'
import { loadRazorpayScript } from '@/lib/razorpay'
import { unwrap } from './billing'

type CollectOnlineArgs = {
  amount: number
  patientName: string
  // Collecting against an existing bill; omit for a bill that isn't saved yet
  billId?: string
  billNumber?: string
  contact?: string | null
  email?: string | null
}

// Opens Razorpay checkout for `amount` and resolves with the BillPayment id once the payment is
// verified. Rejects if the checkout is closed without paying, so callers can simply stop.
export async function collectOnline(args: CollectOnlineArgs): Promise<string> {
  const { payment, order } = await unwrap<{ payment: { id: string }; order: { id: string; amount: number } }>(
    honoClient.server.billing.payments['razorpay-order'].$post({
      json: {
        amount: args.amount,
        billId: args.billId,
        billNumber: args.billNumber,
        patientName: args.patientName,
      },
    }),
  )

  if (!(await loadRazorpayScript())) throw new Error('Could not load Razorpay. Check the internet connection.')

  return new Promise<string>((resolve, reject) => {
    let settled = false
    const done = (action: () => void) => {
      if (settled) return
      settled = true
      action()
    }

    const options = {
      key: env.VITE_PUBLIC_RAZORPAY_KEY_ID,
      amount: order.amount,
      currency: 'INR',
      order_id: order.id,
      name: 'PMC',
      description: args.billNumber ? `Bill ${args.billNumber}` : 'Clinic bill',
      prefill: { name: args.patientName, contact: args.contact ?? undefined, email: args.email ?? undefined },
      handler: (response: { razorpay_payment_id: string; razorpay_signature: string }) => {
        unwrap(
          honoClient.server.billing.payments[':id']['razorpay-verify'].$post({
            param: { id: payment.id },
            json: { razorpayPaymentId: response.razorpay_payment_id, razorpaySignature: response.razorpay_signature },
          }),
        ).then(
          () => done(() => resolve(payment.id)),
          (error: Error) => done(() => reject(error)),
        )
      },
      modal: {
        // Closed without paying: let the server settle the pending row (it may still have been paid)
        ondismiss: () => {
          setTimeout(() => {
            if (settled) return
            unwrap<{ payment: { status: string } }>(
              honoClient.server.billing.payments[':id']['razorpay-sync'].$post({ param: { id: payment.id } }),
            ).then(
              (result) =>
                done(() =>
                  result.payment.status === 'SUCCESS'
                    ? resolve(payment.id)
                    : reject(new Error('Payment was not completed')),
                ),
              () => done(() => reject(new Error('Payment was not completed'))),
            )
          }, 300)
        },
      },
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const checkout = new (window as any).Razorpay(options)
    checkout.on('payment.failed', () => {})
    checkout.open()
  })
}
