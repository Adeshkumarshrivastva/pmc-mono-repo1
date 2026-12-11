import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { honoClient } from '@/lib/hono-client'
import { queryClient } from '@/lib/query-client'
import {
  billingKeys,
  downscaleImage,
  OLD_GENDER_LABELS,
  OLD_ID_PROOF_LABELS,
  OLD_REPORT_LABELS,
  OLD_SERVICE_LABELS,
  toISODay,
  unwrap,
  type OldRecord,
  type OldRecordInput,
} from '../-lib/billing'

type FormState = {
  pmcId: string
  recordDate: string
  name: string
  age: string
  gender: string
  mobile: string
  email: string
  idProof: string
  idFront: string
  idBack: string
  service: string
  report: string
  prescriptionImages: string[]
}

const initialState = (record?: OldRecord | null): FormState => ({
  pmcId: record?.pmcId ?? '',
  recordDate: toISODay(record?.recordDate),
  name: record?.name ?? '',
  age: record?.age != null ? String(record.age) : '',
  gender: record?.gender ?? '',
  mobile: record?.mobile ?? '',
  email: record?.email ?? '',
  idProof: record?.idProof ?? '',
  idFront: record?.idFront ?? '',
  idBack: record?.idBack ?? '',
  service: record?.service ?? '',
  report: record?.report ?? '',
  prescriptionImages: record?.prescriptionImages ?? [],
})

// Nothing here is mandatory, so "no choice" needs its own value in each dropdown
const NONE = '__none'
const MAX_PRESCRIPTION_IMAGES = 6

function Choice({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string
  label: string
  value: string
  options: Record<string, string>
  onChange: (value: string) => void
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value || NONE} onValueChange={(next) => onChange(next === NONE ? '' : next)}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>Select…</SelectItem>
          {Object.entries(options).map(([key, text]) => (
            <SelectItem key={key} value={key}>
              {text}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function IdImage({
  id,
  label,
  value,
  onChange,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {value ? (
        <div className="flex items-center gap-3">
          <img src={value} alt={label} className="h-20 rounded-md border object-cover" />
          <Button type="button" variant="outline" size="sm" onClick={() => onChange('')}>
            Remove
          </Button>
        </div>
      ) : (
        <Input
          id={id}
          type="file"
          accept="image/*"
          onChange={async (event) => {
            const file = event.target.files?.[0]
            if (!file) return
            try {
              onChange(await downscaleImage(file))
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Could not read the image')
            }
          }}
        />
      )}
    </div>
  )
}

// Adds a new old record, or edits one when `record` is given. The parent remounts it (via `key`) to reset.
export function OldRecordForm({
  record,
  onSaved,
  onCancel,
}: {
  record?: OldRecord | null
  onSaved: () => void
  onCancel?: () => void
}) {
  const [form, setForm] = useState(() => initialState(record))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const update = (patch: Partial<FormState>) => setForm((prev) => ({ ...prev, ...patch }))
  const text = (key: keyof FormState) => ({
    value: form[key],
    onChange: (event: { target: { value: string } }) => update({ [key]: event.target.value }),
  })

  const save = async () => {
    setError('')
    // Blank fields reach the server as '' and are stored as empty
    const json = { ...form, email: form.email.trim() } as OldRecordInput
    setSaving(true)
    try {
      const result = record
        ? await unwrap<{ record: unknown }>(
            honoClient.server.billing['old-records'][':id'].$patch({ param: { id: record.id }, json }),
          )
        : await unwrap<{ record: unknown }>(honoClient.server.billing['old-records'].$post({ json }))
      await queryClient.invalidateQueries({ queryKey: billingKeys.all })
      toast.success(record ? 'Record updated' : 'Record saved')
      void result
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this record')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
      className="space-y-4"
    >
      {error && <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="or-pmc">PMC ID</Label>
          <Input id="or-pmc" {...text('pmcId')} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="or-date">Date</Label>
          <Input id="or-date" type="date" {...text('recordDate')} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="or-name">Name</Label>
          <Input id="or-name" {...text('name')} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="or-age">Age</Label>
            <Input
              id="or-age"
              inputMode="numeric"
              value={form.age}
              onChange={(event) => update({ age: event.target.value.replace(/\D/g, '').slice(0, 3) })}
            />
          </div>
          <Choice
            id="or-gender"
            label="Gender"
            value={form.gender}
            options={OLD_GENDER_LABELS}
            onChange={(gender) => update({ gender })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="or-mobile">Mobile number</Label>
          <Input id="or-mobile" inputMode="tel" {...text('mobile')} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="or-email">Email ID</Label>
          <Input id="or-email" type="email" {...text('email')} />
        </div>
        <Choice
          id="or-id"
          label="ID proof"
          value={form.idProof}
          options={OLD_ID_PROOF_LABELS}
          onChange={(idProof) => update(idProof ? { idProof } : { idProof, idFront: '', idBack: '' })}
        />
        {form.idProof && (
          <>
            <IdImage
              id="or-idfront"
              label="ID front image"
              value={form.idFront}
              onChange={(idFront) => update({ idFront })}
            />
            <IdImage
              id="or-idback"
              label="ID back image"
              value={form.idBack}
              onChange={(idBack) => update({ idBack })}
            />
          </>
        )}
        <Choice
          id="or-service"
          label="Service"
          value={form.service}
          options={OLD_SERVICE_LABELS}
          onChange={(service) => update({ service })}
        />
        <Choice
          id="or-report"
          label="Report"
          value={form.report}
          options={OLD_REPORT_LABELS}
          onChange={(report) => update({ report })}
        />
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="or-rx">Prescription images</Label>
          <div className="flex flex-wrap gap-3">
            {form.prescriptionImages.map((src, index) => (
              <div key={index} className="space-y-1">
                <img src={src} alt={`Prescription ${index + 1}`} className="h-24 rounded-md border object-cover" />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    update({ prescriptionImages: form.prescriptionImages.filter((_, i) => i !== index) })
                  }
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>
          {form.prescriptionImages.length < MAX_PRESCRIPTION_IMAGES && (
            <Input
              id="or-rx"
              type="file"
              accept="image/*"
              multiple
              onChange={async (event) => {
                const input = event.target
                const files = Array.from(input.files ?? []).slice(
                  0,
                  MAX_PRESCRIPTION_IMAGES - form.prescriptionImages.length,
                )
                input.value = ''
                try {
                  const added = await Promise.all(files.map(downscaleImage))
                  setForm((prev) => ({
                    ...prev,
                    prescriptionImages: [...prev.prescriptionImages, ...added].slice(0, MAX_PRESCRIPTION_IMAGES),
                  }))
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : 'Could not read the image')
                }
              }}
            />
          )}
        </div>
      </div>

      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={saving} disabled={saving}>
          {record ? 'Save changes' : 'Insert record'}
        </Button>
      </div>
    </form>
  )
}
