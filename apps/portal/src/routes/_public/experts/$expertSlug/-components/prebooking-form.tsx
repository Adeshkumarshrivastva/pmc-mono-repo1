import z from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useNavigate } from '@tanstack/react-router'
import type { InferResponseType } from 'hono'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { BOOKING_LOCATION } from '@/lib/booking'
import { honoClient, type HonoClient } from '@/lib/hono-client'
import { getErrorMessage, invariant } from '@/lib/utils'
import { useBooking } from '../-hooks/use-booking'
import { env } from '@/lib/env'
import { loadRazorpayScript } from '@/lib/razorpay'
import { SERVICE_MODE_CONFIG } from '@/lib/service'
import { CURRENCY_CONFIG } from '@/lib/booking'
import { DEFAULT_COUNTRY, DUBAI_COUNTRY, convertForCountry, useCountryPrices } from '@/lib/country-price'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

type PrebookingFormProps = {
  service: InferResponseType<HonoClient['server']['experts'][':expertSlug']['service'][':serviceSlug']['$get'], 200>
  phoneNumber: string
  patientName?: string
  patientEmail?: string
}

const prebookingFormSchema = z.object({
  patientName: z.string({ message: 'Patient Name is required' }).min(3).max(100),
  patientEmail: z.email().optional().or(z.literal('')),
  serviceMode: z.enum(BOOKING_LOCATION),
})

export default function PrebookingForm({ service, phoneNumber, patientName, patientEmail }: PrebookingFormProps) {
  invariant(service.id, 'service id must be present')
  invariant(service.expertId, 'expert Id must be present')

  const navigate = useNavigate()
  const { getSelectedSlot, getSelectedMode, country, setCountry } = useBooking()
  const countryPricesQuery = useCountryPrices()
  const countryPrices = countryPricesQuery.data ?? []
  // India stays selectable even if the admin removed its row
  const countryNames = [...new Set([DEFAULT_COUNTRY, ...countryPrices.map((row) => row.country)])]
  // a country typed into the URL that isn't in the list falls back to the default
  const selectedCountry = countryNames.includes(country) ? country : DEFAULT_COUNTRY

  const selectedSlot = getSelectedSlot()
  invariant(selectedSlot, 'selectedSlot must be present')

  // mode was already chosen on the slot-selection step (when more than one mode is available),
  // since available slots differ by mode - it must stay fixed here to match what was fetched
  const selectedMode = getSelectedMode() ?? service.availableModes[0]

  const form = useForm({
    defaultValues: {
      serviceMode: selectedMode,
      patientName: patientName || '',
      patientEmail: patientEmail || '',
    },
    resolver: zodResolver(prebookingFormSchema),
  })

  const createBookingMutation = useMutation({
    mutationFn: createBooking,
    onSuccess: async (data) => {
      if (data.paymentMode === 'ONLINE' && data.razorpayOrder) {
        const scriptLoaded = await loadRazorpayScript()
        if (!scriptLoaded) {
          toast.error('Failed to load payment gateway')
          return
        }

        const { patientName, patientEmail } = form.getValues()
        const options = {
          key: env.VITE_PUBLIC_RAZORPAY_KEY_ID,
          amount: Number(data.razorpayOrder.amount),
          currency: data.razorpayOrder.currency,
          name: 'Positive Mind Care',
          prefill: { name: patientName, email: patientEmail, contact: phoneNumber },
          order_id: data.razorpayOrder.id,
          modal: {
            escape: false,
            ondismiss: () => {
              toast.error('Payment was not completed. Please try again.')
              window.location.reload()
            },
          },
          handler: () => {
            navigate({
              to: '/bookings/$bookingId',
              params: {
                bookingId: data.bookingId,
              },
              replace: true,
              reloadDocument: true,
            })
          },
          description: 'Payment for service booking',
          theme: {
            color: '#385246',
          },
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const razorpay = new (window as any).Razorpay(options)
        razorpay.open()
      } else {
        toast.success('Booking created successfully!')
        navigate({
          to: '/bookings/$bookingId',
          params: {
            bookingId: data.bookingId,
          },
          replace: true,
          reloadDocument: true,
        })
      }
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })

  const selectedDate = new Date(selectedSlot)
  const selectedMinutes = selectedDate.getUTCHours() * 60 + selectedDate.getUTCMinutes()

  // Dubai pays a flat rate, so time-of-day charges don't apply there
  const applicableCharges =
    (selectedCountry === DUBAI_COUNTRY ? [] : service.additionalCharges)?.filter((charge) => {
      const chargeStart = new Date(charge.startTime)
      const chargeEnd = new Date(charge.endTime)

      const chargeStartMinutes = chargeStart.getUTCHours() * 60 + chargeStart.getUTCMinutes()
      const chargeEndMinutes = chargeEnd.getUTCHours() * 60 + chargeEnd.getUTCMinutes()

      return selectedMinutes >= chargeStartMinutes && selectedMinutes < chargeEndMinutes
    }) || []

  const additionalAmount = applicableCharges.reduce((sum, charge) => sum + charge.price, 0)
  const convert = (amount: number) => convertForCountry(amount, service.currency, selectedCountry, countryPrices)
  const { amount: totalAmount, currency } = convert(service.price + additionalAmount)

  return (
    <Form {...form}>
      <form
        className="space-y-6"
        onSubmit={form.handleSubmit((values: z.infer<typeof prebookingFormSchema>) => {
          createBookingMutation.mutate({
            formInput: values,
            serviceId: service.id,
            expertId: service.expertId,
            startDateTime: `${selectedSlot.toJSON()}`,
            patientCountry: countryPrices.length > 0 ? selectedCountry : undefined,
          })
        })}
      >
        <FormField
          name="patientName"
          render={({ field }) => {
            return (
              <FormItem>
                <FormLabel>Patient Name*</FormLabel>
                <FormControl>
                  <Input autoFocus placeholder="" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )
          }}
        />
        <FormField
          name="patientEmail"
          render={({ field }) => {
            return (
              <FormItem>
                <FormLabel>Patient Email (booking details and meeting link are sent here)</FormLabel>
                <FormControl>
                  <Input placeholder="" {...field} />
                </FormControl>
              </FormItem>
            )
          }}
        />
        {service.availableModes.length > 1 &&
          (() => {
            const Icon = SERVICE_MODE_CONFIG[selectedMode].icon
            return (
              <div>
                <div className="text-sm font-medium mb-2">Mode</div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  {Icon && <Icon className="size-4" />}
                  {SERVICE_MODE_CONFIG[selectedMode].label}
                </div>
              </div>
            )
          })()}

        {countryPrices.length > 0 && (
          <div className="space-y-2">
            <Label htmlFor="patient-country">Country*</Label>
            <Select value={selectedCountry} onValueChange={(value) => setCountry(value)}>
              <SelectTrigger id="patient-country" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {countryNames.map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* TODO: Render Custom Form Fields of Service */}

        <div className="p-4 bg-accent border rounded-md text-sm text-primary">
          <p className="font-medium">Payment Information:</p>
          <div className="mt-2 space-y-1">
            <div className="flex justify-between">
              <span>Service Price:</span>
              <span>
                {CURRENCY_CONFIG[currency].symbol}
                {convert(service.price).amount}
              </span>
            </div>
            {applicableCharges.length > 0 && (
              <>
                {applicableCharges.map((charge, idx) => (
                  <div key={idx} className="flex justify-between text-muted-foreground">
                    <span>{charge.description}:</span>
                    <span>
                      +{CURRENCY_CONFIG[currency].symbol}
                      {convert(charge.price).amount}
                    </span>
                  </div>
                ))}
              </>
            )}
            <div className="flex justify-between font-semibold border-t pt-1.5">
              <span>Total Amount:</span>
              <span>
                {CURRENCY_CONFIG[currency].symbol}
                {totalAmount}
              </span>
            </div>
          </div>
          {service.paymentMode === 'OFFLINE' ? (
            <p className="mt-1">The payment will be made on-site at the appointment location.</p>
          ) : (
            <p className="mt-1">You will be redirected to a secure payment gateway to complete your booking.</p>
          )}
        </div>

        <Button
          loading={createBookingMutation.isPending}
          disabled={createBookingMutation.isPending || countryPricesQuery.isPending}
          type="submit"
          className="mt-4"
        >
          {service.paymentMode === 'ONLINE' ? 'Pay & Schedule' : 'Book Now'}
        </Button>
      </form>
    </Form>
  )
}

type CreateBookingInput = {
  formInput: z.infer<typeof prebookingFormSchema>
  expertId: string
  serviceId: string
  startDateTime: string
  patientCountry?: string
}

async function createBooking({ formInput, expertId, serviceId, startDateTime, patientCountry }: CreateBookingInput) {
  const res = await honoClient.server.booking.create.$post({
    json: {
      patientName: formInput.patientName,
      patientEmail: formInput.patientEmail || undefined,
      mode: formInput.serviceMode,
      expertId,
      serviceId,
      startDateTime,
      patientCountry,
    },
  })

  if (!res.ok) {
    // Show the server's reason (e.g. slot unavailable) instead of a generic message.
    const body = (await res.json().catch(() => null)) as { error?: string } | null
    throw new Error(body?.error || 'Failed to create booking')
  }

  return res.json()
}
