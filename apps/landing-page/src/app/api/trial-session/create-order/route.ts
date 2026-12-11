import { NextResponse } from 'next/server'
import { createTrialSessionOrder } from '@/payload/actions/payments/payments.action'

// POST /api/trial-session/create-order — the "Book Trial Session" payment for the mobile app,
// which cannot call the website's server actions. Same order as the website's form: a fixed
// TRIAL_SESSION_AMOUNT, raised on the server, with the key of the account that created it.
export async function POST(): Promise<NextResponse> {
  try {
    const { orderId, keyId, amount } = await createTrialSessionOrder()
    return NextResponse.json({ orderId, keyId, amount, currency: 'INR' })
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Could not start payment. Please try again.' },
      { status: 500 },
    )
  }
}
