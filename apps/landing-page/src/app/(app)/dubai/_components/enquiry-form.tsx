'use client'

import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { createLead } from '@/payload/actions'
import { leadFormInput, type LeadFormInput } from '@/payload/actions/leads/leads.input'
import { DUBAI_SERVICES } from './content'

const SERVICE_URDU: Record<string, string> = {
  Anxiety: 'القلق',
  Depression: 'الاكتئاب',
  OCD: 'الوسواس القهري',
  ADHD: 'فرط الحركة وتشتت الانتباه',
  'Stress & Burnout': 'التوتر والإرهاق',
  'Sleep Problems': 'اضطرابات النوم',
  'Relationship Counselling': 'الإرشاد الأسري والزوجي',
  'Child & Adolescent Support': 'دعم الأطفال والمراهقين',
}

const FIELD =
  'w-full rounded-lg border border-border p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary text-foreground'

export default function DubaiEnquiryForm() {
  const form = useForm<LeadFormInput>({
    defaultValues: { fullName: '', phone: '', email: '', service: '', message: '' },
    resolver: zodResolver(leadFormInput),
  })

  const mutation = useMutation({
    // The "Dubai" prefix is how staff tell these leads apart from India ones.
    mutationFn: (values: LeadFormInput) =>
      createLead({ ...values, service: `Dubai - ${values.service || 'General enquiry'}` }),
    onSuccess: () => {
      toast('Thank you! · شكراً لك', { description: 'سنتواصل معك قريباً.' })
      form.reset()
    },
    onError: () => {
      toast('Failed to submit the form. Please try again later.')
    },
  })

  const { errors } = form.formState

  return (
    <form
      onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
      className="grid gap-4 rounded-xl bg-primary-foreground p-4 sm:grid-cols-2 sm:p-8"
    >
      <div>
        <input {...form.register('fullName')} aria-label="Full name" placeholder="Full name · الاسم الكامل *" className={FIELD} />
        {errors.fullName ? <p className="mt-1 text-sm text-error">Please enter your name · يرجى إدخال اسمك</p> : null}
      </div>
      <div>
        <input
          {...form.register('phone')}
          type="tel"
          aria-label="Phone number"
          placeholder="Phone · رقم الهاتف (+971) *"
          className={FIELD}
        />
        {errors.phone ? <p className="mt-1 text-sm text-error">Please enter your phone number · يرجى إدخال رقم هاتفك</p> : null}
      </div>
      <div>
        <input {...form.register('email')} type="email" aria-label="Email" placeholder="Email · البريد الإلكتروني" className={FIELD} />
        {errors.email ? <p className="mt-1 text-sm text-error">{errors.email.message}</p> : null}
      </div>
      <select {...form.register('service')} aria-label="Concern" className={FIELD}>
        <option value="">Select concern · اختر المشكلة</option>
        {DUBAI_SERVICES.map((service) => (
          <option key={service} value={service}>
            {service} · {SERVICE_URDU[service]}
          </option>
        ))}
      </select>
      <textarea
        {...form.register('message')}
        rows={4}
        aria-label="Message"
        placeholder="Preferred day and time · اليوم والوقت المفضلان"
        className={`${FIELD} sm:col-span-2`}
      />
      <Button type="submit" disabled={mutation.isPending} className="h-12 w-full sm:col-span-2">
        {mutation.isPending ? 'Sending… · جارٍ الإرسال' : 'Send Enquiry · أرسل الطلب'}
      </Button>
    </form>
  )
}
