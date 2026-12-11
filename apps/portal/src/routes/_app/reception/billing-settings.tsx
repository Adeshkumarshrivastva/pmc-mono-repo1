import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { SettingsIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { honoClient } from '@/lib/hono-client'
import { queryClient } from '@/lib/query-client'
import { billingApi, billingKeys, unwrap, type ClinicProfile } from './-lib/billing'
import { BackLink, EmptyState, PageTitle } from './-components/page-bits'

export const Route = createFileRoute('/_app/reception/billing-settings')({
  component: BillingSettingsPage,
})

function BillingSettingsPage() {
  const profileQuery = useQuery({ queryKey: billingKeys.profile(), queryFn: billingApi.profile })

  return (
    <div className="flex h-full w-full flex-col space-y-6">
      <BackLink to="/reception/dashboard" label="Back to Dashboard" />
      <PageTitle
        icon={SettingsIcon}
        title="Billing settings"
        description="Clinic details printed on bills, and bill numbering."
      />
      {profileQuery.isError ? (
        <EmptyState>{profileQuery.error.message}</EmptyState>
      ) : profileQuery.isPending ? (
        <div className="h-64 animate-pulse rounded-lg bg-muted" />
      ) : (
        <ProfileForm key={profileQuery.data.updatedAt} profile={profileQuery.data} />
      )}
    </div>
  )
}

const FIELDS: { key: keyof ClinicProfile; label: string; placeholder?: string; hint?: string }[] = [
  { key: 'name', label: 'Clinic name' },
  { key: 'tagline', label: 'Tagline', placeholder: 'Shown under the name on bills' },
  { key: 'phone', label: 'Phone number' },
  { key: 'email', label: 'Clinic email' },
  { key: 'registrationNo', label: 'Registration / licence no.' },
  { key: 'billPrefix', label: 'Bill number prefix', hint: 'e.g. BILL- → BILL-1001' },
  { key: 'nextBillSeq', label: 'Next bill number', hint: 'Bills continue from this number automatically' },
  { key: 'nextPatientSeq', label: 'Next patient ID number', hint: 'New patients continue from this, e.g. 25 → PAT-0025' },
  {
    key: 'upiVpa',
    label: 'Clinic UPI ID',
    placeholder: 'pmccare@hdfcbank',
    hint: 'The UPI QR shown while taking a UPI payment is made from this',
  },
  { key: 'upiName', label: 'UPI payee name', placeholder: 'PMC Care Clinic', hint: 'Shown in the patient’s UPI app' },
]

function ProfileForm({ profile }: { profile: ClinicProfile }) {
  const [form, setForm] = useState({
    name: profile.name,
    tagline: profile.tagline,
    phone: profile.phone,
    email: profile.email,
    registrationNo: profile.registrationNo,
    billPrefix: profile.billPrefix,
    nextBillSeq: String(profile.nextBillSeq),
    nextPatientSeq: String(profile.nextPatientSeq),
    upiVpa: profile.upiVpa,
    upiName: profile.upiName,
    address: profile.address,
  })
  const [error, setError] = useState('')

  const save = useMutation({
    mutationFn: () =>
      unwrap(honoClient.server.billing.profile.$patch({ json: {
          ...form,
          billPrefix: form.billPrefix || 'BILL-',
          nextBillSeq: Number(form.nextBillSeq) || undefined,
          nextPatientSeq: Number(form.nextPatientSeq) || undefined,
        },
      })),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: billingKeys.all })
      setError('')
      toast.success('Billing settings saved')
    },
    onError: (err: Error) => setError(err.message),
  })

  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle>Clinic profile</CardTitle>
        <CardDescription>
          The next bill will be numbered <strong>{`${form.billPrefix || 'BILL-'}${form.nextBillSeq}`}</strong> and the next patient <strong>{`PAT-${String(form.nextPatientSeq).padStart(4, '0')}`}</strong>.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            save.mutate()
          }}
        >
          {error && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {FIELDS.map((field) => (
              <div key={field.key} className="space-y-2">
                <Label htmlFor={`cp-${field.key}`}>{field.label}</Label>
                <Input
                  id={`cp-${field.key}`}
                  value={String(form[field.key as keyof typeof form] ?? '')}
                  placeholder={field.placeholder}
                  onChange={(event) => setForm((prev) => ({ ...prev, [field.key]: event.target.value }))}
                />
                {field.hint && <p className="text-xs text-muted-foreground">{field.hint}</p>}
              </div>
            ))}
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="cp-address">Clinic address</Label>
              <Textarea
                id="cp-address"
                rows={2}
                value={form.address}
                onChange={(event) => setForm((prev) => ({ ...prev, address: event.target.value }))}
              />
            </div>
          </div>
          <Button type="submit" loading={save.isPending} disabled={save.isPending}>
            Save changes
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
