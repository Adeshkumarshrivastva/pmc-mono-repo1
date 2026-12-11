import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { PlusIcon } from 'lucide-react'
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
import { queryClient } from '@/lib/query-client'
import dayjs from '@/lib/dayjs'
import {
  CATEGORIES,
  CATEGORY_CONFIG,
  createClinicBooking,
  deskKeys,
  fromDateTimeInput,
  type BookingCategory,
} from '../-lib/desk'

type FormState = {
  patientName: string
  phone: string
  email: string
  title: string
  category: BookingCategory
  sessionAt: string
  doctor: string
  amount: string
  paid: boolean
  details: string
}

const emptyForm = (): FormState => ({
  patientName: '',
  phone: '',
  email: '',
  title: '',
  category: 'COUNSELLING',
  sessionAt: dayjs().add(1, 'hour').startOf('hour').format('YYYY-MM-DDTHH:mm'),
  doctor: '',
  amount: '',
  paid: false,
  details: '',
})

// "Offline booking": a walk-in or phone booking that reception writes in by hand at the clinic
export function ClinicBookingButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button icon={<PlusIcon />} onClick={() => setOpen(true)}>
        Add offline booking
      </Button>
      {open && <ClinicBookingDialog onClose={() => setOpen(false)} />}
    </>
  )
}

function ClinicBookingDialog({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState<FormState>(emptyForm)
  const [error, setError] = useState('')
  const set = (patch: Partial<FormState>) => setForm((prev) => ({ ...prev, ...patch }))

  const save = useMutation({
    mutationFn: () => {
      if (!form.patientName.trim()) throw new Error('Enter the patient name')
      if (form.phone.replace(/\D/g, '').length < 10) throw new Error('Enter a valid mobile number')
      if (!form.title.trim()) throw new Error('Enter the service (e.g. Counselling session)')
      const sessionAt = fromDateTimeInput(form.sessionAt)
      if (!sessionAt) throw new Error('Choose the session date and time')
      const amount = form.amount.trim() ? Number(form.amount) : undefined
      return createClinicBooking({
        patientName: form.patientName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        title: form.title.trim(),
        category: form.category,
        sessionAt,
        doctor: form.doctor.trim() || undefined,
        amount: amount !== undefined && Number.isFinite(amount) ? amount : undefined,
        paid: form.paid,
        details: form.details.trim() || undefined,
      })
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: deskKeys.all })
      toast.success('Offline booking added')
      onClose()
    },
    onError: (err: Error) => setError(err.message),
  })

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Add offline booking</DialogTitle>
          <DialogDescription>
            A walk-in or phone booking made at the clinic. Payment is taken at the desk.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {error && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="cb-name">Patient name</Label>
              <Input id="cb-name" value={form.patientName} onChange={(e) => set({ patientName: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cb-phone">Mobile number</Label>
              <Input
                id="cb-phone"
                inputMode="numeric"
                value={form.phone}
                onChange={(e) => set({ phone: e.target.value.replace(/[^\d+ ]/g, '').slice(0, 15) })}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="cb-email">Email (optional)</Label>
            <Input id="cb-email" type="email" value={form.email} onChange={(e) => set({ email: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="cb-title">Service</Label>
              <Input
                id="cb-title"
                value={form.title}
                onChange={(e) => set({ title: e.target.value })}
                placeholder="e.g. Counselling session"
              />
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={form.category} onValueChange={(value) => set({ category: value as BookingCategory })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {CATEGORY_CONFIG[category].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="cb-when">Session date & time</Label>
              <Input
                id="cb-when"
                type="datetime-local"
                value={form.sessionAt}
                onChange={(e) => set({ sessionAt: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cb-doctor">Doctor / expert (optional)</Label>
              <Input id="cb-doctor" value={form.doctor} onChange={(e) => set({ doctor: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="cb-amount">Amount (₹, optional)</Label>
              <Input
                id="cb-amount"
                inputMode="decimal"
                value={form.amount}
                onChange={(e) => set({ amount: e.target.value.replace(/[^\d.]/g, '') })}
              />
            </div>
            <label className="flex items-center gap-2 pb-2 text-sm">
              <input type="checkbox" checked={form.paid} onChange={(e) => set({ paid: e.target.checked })} />
              Amount received at the clinic
            </label>
          </div>
          <div className="space-y-2">
            <Label htmlFor="cb-details">Notes (optional)</Label>
            <Input id="cb-details" value={form.details} onChange={(e) => set({ details: e.target.value })} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={save.isPending} disabled={save.isPending} onClick={() => save.mutate()}>
            Save booking
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
