import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { honoClient } from '@/lib/hono-client'
import { queryClient } from '@/lib/query-client'
import {
  ApiError,
  billingKeys,
  GENDER_LABELS,
  GENDERS,
  todayISO,
  toISODay,
  unwrap,
  type ClinicPatient,
  type Gender,
} from '../-lib/billing'

type FormState = {
  name: string
  age: string
  gender: Gender
  registeredOn: string
  phone: string
  email: string
  guardianName: string
  address: string
}

function initialState(patient?: ClinicPatient | null): FormState {
  return {
    name: patient?.name ?? '',
    age: patient?.age != null ? String(patient.age) : '',
    gender: patient?.gender ?? 'FEMALE',
    registeredOn: patient ? toISODay(patient.registeredOn) : todayISO(),
    phone: patient?.phone ?? '',
    email: patient?.email ?? '',
    guardianName: patient?.guardianName ?? '',
    address: patient?.address ?? '',
  }
}

type PatientFormDialogProps = {
  open: boolean
  // Editing when a patient is given, registering otherwise
  patient?: ClinicPatient | null
  onClose: () => void
  onSaved?: (patient: ClinicPatient) => void
}

export function PatientFormDialog(props: PatientFormDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={(open) => !open && props.onClose()}>
      <DialogContent className="sm:max-w-2xl">
        {props.open && <PatientForm key={props.patient?.id ?? 'new'} {...props} />}
      </DialogContent>
    </Dialog>
  )
}

function PatientForm({ patient, onClose, onSaved }: PatientFormDialogProps) {
  const navigate = useNavigate()
  const [form, setForm] = useState(() => initialState(patient))
  const [error, setError] = useState('')
  const [duplicate, setDuplicate] = useState<{ id: string; code: string; name: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const update = (patch: Partial<FormState>) => setForm((prev) => ({ ...prev, ...patch }))

  const save = async (allowDuplicate = false) => {
    setError('')
    if (!form.name.trim() || !form.phone.trim() || !form.age.trim()) {
      setError('Name, age and phone are required')
      return
    }
    const payload = {
      name: form.name.trim(),
      age: Number(form.age),
      gender: form.gender,
      registeredOn: form.registeredOn || undefined,
      phone: form.phone.trim(),
      email: form.email.trim(),
      guardianName: form.guardianName.trim(),
      address: form.address.trim(),
    }
    setSaving(true)
    try {
      const result = patient
        ? await unwrap<{ patient: ClinicPatient }>(
            honoClient.server.billing.patients[':id'].$patch({ param: { id: patient.id }, json: payload }),
          )
        : await unwrap<{ patient: ClinicPatient }>(
            honoClient.server.billing.patients.$post({ json: { ...payload, allowDuplicate } }),
          )
      await queryClient.invalidateQueries({ queryKey: billingKeys.all })
      toast.success(patient ? 'Patient details updated' : `Patient registered as ${result.patient.code}`)
      // Close first: onSaved may navigate away, and that navigation must win
      onClose()
      onSaved?.(result.patient)
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.body?.existing) {
        setDuplicate(err.body.existing as { id: string; code: string; name: string })
      }
      setError(err instanceof Error ? err.message : 'Could not save this patient')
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
      <DialogHeader>
        <DialogTitle>{patient ? `Edit ${patient.code}` : 'Register patient'}</DialogTitle>
        <DialogDescription>
          {patient ? 'Update the patient record.' : 'Name, age and phone are required. The patient gets a PAT number.'}
        </DialogDescription>
      </DialogHeader>

      {error && (
        <div className="space-y-2 rounded-md bg-red-50 p-3 text-sm text-red-700">
          <p>{error}</p>
          {duplicate && (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  onClose()
                  navigate({ to: '/reception/patients/$patientId', params: { patientId: duplicate.id } })
                }}
              >
                Open {duplicate.code}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => save(true)}>
                It's a different person — register anyway
              </Button>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="pf-name">Full name</Label>
          <Input id="pf-name" value={form.name} onChange={(event) => update({ name: event.target.value })} autoFocus />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="pf-age">Age</Label>
            <Input
              id="pf-age"
              value={form.age}
              onChange={(event) => update({ age: event.target.value.replace(/\D/g, '').slice(0, 3) })}
              inputMode="numeric"
            />
          </div>
          <div className="space-y-2">
            <Label>Gender</Label>
            <Select value={form.gender} onValueChange={(gender) => update({ gender: gender as Gender })}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GENDERS.map((gender) => (
                  <SelectItem key={gender} value={gender}>
                    {GENDER_LABELS[gender]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="pf-phone">Phone</Label>
          <Input
            id="pf-phone"
            value={form.phone}
            onChange={(event) => update({ phone: event.target.value })}
            placeholder="10-digit mobile"
            inputMode="tel"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pf-date">Registration date</Label>
          <Input
            id="pf-date"
            type="date"
            value={form.registeredOn}
            onChange={(event) => update({ registeredOn: event.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pf-email">Email (optional)</Label>
          <Input
            id="pf-email"
            type="email"
            value={form.email}
            onChange={(event) => update({ email: event.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pf-guardian">Guardian (if minor)</Label>
          <Input
            id="pf-guardian"
            value={form.guardianName}
            onChange={(event) => update({ guardianName: event.target.value })}
            placeholder="Parent / guardian name"
          />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="pf-address">Address</Label>
          <Input id="pf-address" value={form.address} onChange={(event) => update({ address: event.target.value })} />
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={saving} disabled={saving}>
          {patient ? 'Save changes' : 'Save patient'}
        </Button>
      </DialogFooter>
    </form>
  )
}
