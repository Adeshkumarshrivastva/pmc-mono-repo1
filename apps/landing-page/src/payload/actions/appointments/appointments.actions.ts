'use server'

import { getPayloadClient } from '@/lib/payload'
import type { AppointmentFormInput, AppointmentFormUpdateInput, DeleteAppointmentInput } from './appointments.input'
import { zohoAPI } from '@/lib/zoho'
import { sendWhatsappMessageByTemplate } from '@/lib/whatsapp'
import { appointmentFormInput } from './appointments.input'
import { verifyTrialSessionPayment } from '../payments/payments.action'

async function saveAppointment(
  { serviceId, subServiceId, dateTime, ...rest }: AppointmentFormInput,
  orderId: string,
  currency: 'INR' | 'AED',
) {
  const payload = await getPayloadClient()
  const amount = rest?.amount ? Number(rest.amount) : 0

  const formattedDate = new Date(dateTime).toLocaleString()

  const appointment = await payload.create({
    collection: 'appointments',
    data: {
      ...rest,
      amount,
      currency,
      service: serviceId,
      subService: subServiceId,
      paymentStatus: 'paid',
      orderId,
      dateTime: formattedDate,
    },
  })

  await Promise.allSettled([
    payload.create({
      collection: 'leads',
      data: {
        fullName: rest.fullName,
        email: rest.email,
        phone: rest.phone,
      },
    }),

    zohoAPI.createLead({
      firstName: rest.fullName.split(' ')[0],
      lastName: rest.fullName.split(' ')[1] ?? rest.fullName,
      phone: rest.phone,
      email: rest.email,
      leadSource: 'Website',
      // What was booked, so the team sees it on the lead (website and mobile app bookings alike).
      service: rest.category === 'deep-tms' ? 'Deep TMS' : undefined,
      description: [
        `Paid trial session booking — ${currency === 'AED' ? 'AED ' : '₹'}${amount} (Razorpay order ${orderId}).`,
        `Preferred date & time: ${formattedDate}`,
        rest.category === 'deep-tms' ? 'Booked from: Deep TMS page' : null,
        rest.message ? `Message: ${rest.message}` : null,
      ]
        .filter(Boolean)
        .join('\n'),
    }),

    sendWhatsappMessageByTemplate({
      to: rest.phone,
      templateName: 'leads_trigger',
      templateValues: [rest.fullName],
    }),
  ])

  return appointment
}

type CompleteTrialSessionInput = {
  appointment: AppointmentFormInput
  orderId: string
  paymentId: string
  signature: string
}

export async function completeTrialSessionAppointment({
  appointment,
  orderId,
  paymentId,
  signature,
}: CompleteTrialSessionInput) {
  const validatedAppointment = appointmentFormInput.parse(appointment)

  // Amount and currency come from the verified payment, not from the client.
  const paid = await verifyTrialSessionPayment({ orderId, paymentId, signature })

  return saveAppointment({ ...validatedAppointment, amount: String(paid.amount) }, orderId, paid.currency)
}

export async function getAppointmentById(id: string) {
  const payload = await getPayloadClient()

  return await payload.findByID({
    collection: 'appointments',
    id,
  })
}

export async function updateAppointment({ id, ...rest }: AppointmentFormUpdateInput) {
  const payload = await getPayloadClient()

  return await payload.update({
    collection: 'appointments',
    where: {
      id: {
        equals: id,
      },
    },
    data: {
      ...rest,
    },
  })
}

export async function deleteAppointment({ id }: DeleteAppointmentInput) {
  const payload = await getPayloadClient()

  return await payload.delete({
    collection: 'appointments',
    id,
  })
}
