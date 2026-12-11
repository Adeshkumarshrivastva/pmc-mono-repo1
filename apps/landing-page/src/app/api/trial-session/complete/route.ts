import { NextRequest, NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { TRIAL_SESSION_AMOUNT } from '@/lib/constants'
import { completeTrialSessionAppointment } from '@/payload/actions/appointments/appointments.actions'

// POST /api/trial-session/complete — saves a paid trial session booked from the mobile app.
// Runs the website's own completeTrialSessionAppointment: the Razorpay signature and the
// captured amount are verified on the server before anything is saved, then the appointment,
// lead, Zoho lead and WhatsApp acknowledgement go out exactly as for a website booking.
// body: { appointment: { fullName, phone, email?, dateTime, message?, category? }, orderId, paymentId, signature }
export async function POST(request: NextRequest): Promise<NextResponse> {
  const body = await request.json().catch(() => null)
  const { appointment, orderId, paymentId, signature } = body ?? {}
  if (!appointment || typeof orderId !== 'string' || typeof paymentId !== 'string' || typeof signature !== 'string') {
    return NextResponse.json({ message: 'Missing booking or payment details.' }, { status: 400 })
  }

  try {
    const saved = await completeTrialSessionAppointment({
      appointment: {
        fullName: String(appointment.fullName ?? ''),
        email: appointment.email ? String(appointment.email) : '',
        phone: String(appointment.phone ?? ''),
        dateTime: String(appointment.dateTime ?? ''),
        message: appointment.message ? String(appointment.message) : undefined,
        category: appointment.category === 'deep-tms' ? 'deep-tms' : 'general',
        serviceId: '',
        subServiceId: '',
        amount: String(TRIAL_SESSION_AMOUNT),
      },
      orderId,
      paymentId,
      signature,
    })
    return NextResponse.json({ ok: true, id: saved.id })
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ message: 'Please check your details and try again.' }, { status: 400 })
    }
    console.error('Trial session (app) completion failed:', error)
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'The booking could not be confirmed. Please contact us.' },
      { status: 400 },
    )
  }
}
