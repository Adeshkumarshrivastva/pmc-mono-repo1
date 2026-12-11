import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { PlusIcon, Trash2Icon } from 'lucide-react'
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
import { Textarea } from '@/components/ui/textarea'
import { honoClient } from '@/lib/hono-client'
import { queryClient } from '@/lib/query-client'
import {
  billingKeys,
  COUNTER_METHODS,
  formatINR,
  isCounterMethod,
  METHOD_LABELS,
  toISODay,
  unwrap,
  type Bill,
  type CounterMethod,
} from '../-lib/billing'
import { DoctorField } from './page-bits'

type EditBillDialogProps = {
  bill: Bill | null
  onClose: () => void
}

export function EditBillDialog({ bill, onClose }: EditBillDialogProps) {
  if (!bill) return null
  return <EditBillForm key={bill.id} bill={bill} onClose={onClose} />
}

type Line = { key: number; name: string; quantity: string; price: string }

let nextLineKey = 0
const toNumber = (value: string) => {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? Math.round(number) : 0
}

function EditBillForm({ bill, onClose }: { bill: Bill; onClose: () => void }) {
  const [lines, setLines] = useState<Line[]>(() =>
    bill.items.map((item) => ({
      key: nextLineKey++,
      name: item.name,
      quantity: String(item.quantity),
      price: String(item.price),
    })),
  )
  const [doctor, setDoctor] = useState(bill.doctor ?? '')
  const [billDate, setBillDate] = useState(toISODay(bill.billDate))
  const [discountInput, setDiscountInput] = useState(bill.discount ? String(bill.discount) : '')
  const [receivedInput, setReceivedInput] = useState(String(bill.paidAmount))
  const [mode, setMode] = useState<CounterMethod | undefined>(
    isCounterMethod(bill.paymentMode) ? bill.paymentMode : undefined,
  )
  const [notes, setNotes] = useState(bill.notes ?? '')
  const [error, setError] = useState('')

  const items = lines.map((line) => ({
    name: line.name.trim(),
    quantity: Math.max(1, toNumber(line.quantity)),
    price: toNumber(line.price),
  }))
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.price, 0)
  const discount = Math.min(subtotal, toNumber(discountInput))
  const amount = subtotal - discount
  const received = toNumber(receivedInput)

  const updateLine = (key: number, patch: Partial<Line>) =>
    setLines((prev) => prev.map((line) => (line.key === key ? { ...line, ...patch } : line)))

  const save = useMutation({
    mutationFn: () =>
      unwrap(
        honoClient.server.billing.bills[':id'].$patch({
          param: { id: bill.id },
          json: {
            items,
            discount,
            billDate,
            doctor: doctor.trim(),
            notes: notes.trim(),
            amountReceived: received,
            paymentMode: mode,
          },
        }),
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: billingKeys.all })
      toast.success(`Bill ${bill.number} updated`)
      onClose()
    },
    onError: (err: Error) => setError(err.message),
  })

  const submit = () => {
    if (items.some((item) => !item.name)) return setError('Enter the service name on every line')
    if (lines.some((line) => !line.price.trim())) return setError('Enter the rate on every line')
    if (!billDate) return setError('Choose the visit date')
    if (received > amount) return setError(`Amount received can’t be more than the total (${formatINR(amount)})`)
    setError('')
    save.mutate()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !save.isPending && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit bill</DialogTitle>
          <DialogDescription>
            {bill.number} · {bill.patientName}
          </DialogDescription>
        </DialogHeader>

        {error && <p className="rounded-md bg-red-50 p-2.5 text-sm text-red-700">{error}</p>}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="edit-doctor">Doctor</Label>
            <DoctorField id="edit-doctor" value={doctor} onChange={setDoctor} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-date">Visit date</Label>
            <Input id="edit-date" type="date" value={billDate} onChange={(event) => setBillDate(event.target.value)} />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Services (name · qty · rate)</Label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={<PlusIcon />}
              onClick={() => setLines((prev) => [...prev, { key: nextLineKey++, name: '', quantity: '1', price: '' }])}
            >
              Add line
            </Button>
          </div>
          {lines.map((line) => (
            <div key={line.key} className="flex items-center gap-2">
              <Input
                value={line.name}
                maxLength={120}
                placeholder="Service name"
                aria-label="Service"
                className="min-w-0 flex-1"
                onChange={(event) => updateLine(line.key, { name: event.target.value })}
              />
              <Input
                type="number"
                min={1}
                value={line.quantity}
                aria-label="Quantity"
                className="w-16"
                onChange={(event) => updateLine(line.key, { quantity: event.target.value })}
              />
              <Input
                type="number"
                min={0}
                value={line.price}
                placeholder="Rate"
                aria-label="Rate"
                className="w-28"
                onChange={(event) => updateLine(line.key, { price: event.target.value })}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Remove line"
                disabled={lines.length === 1}
                onClick={() => setLines((prev) => prev.filter((entry) => entry.key !== line.key))}
              >
                <Trash2Icon />
              </Button>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="edit-discount">Discount (₹)</Label>
            <Input
              id="edit-discount"
              type="number"
              min={0}
              placeholder="0"
              value={discountInput}
              onChange={(event) => setDiscountInput(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-received">Amount received (₹)</Label>
            <Input
              id="edit-received"
              type="number"
              min={0}
              value={receivedInput}
              onChange={(event) => setReceivedInput(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Payment mode</Label>
            <Select value={mode ?? ''} onValueChange={(value) => setMode(value as CounterMethod)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={METHOD_LABELS[bill.paymentMode]} />
              </SelectTrigger>
              <SelectContent>
                {COUNTER_METHODS.map((value) => (
                  <SelectItem key={value} value={value}>
                    {METHOD_LABELS[value]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="edit-notes">Notes</Label>
          <Textarea id="edit-notes" rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} />
        </div>

        <div className="space-y-1 rounded-lg bg-muted/50 p-3 text-sm">
          <div className="flex justify-between">
            <span>Total</span>
            <strong>{formatINR(amount)}</strong>
          </div>
          <div className="flex justify-between">
            <span>Balance due</span>
            <strong>{formatINR(Math.max(0, amount - received))}</strong>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" disabled={save.isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button loading={save.isPending} disabled={save.isPending} onClick={submit}>
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

type DeleteBillDialogProps = {
  bill: Bill | null
  onClose: () => void
  // Runs before the lists refresh, e.g. to leave the deleted bill's own page
  onDeleted?: () => Promise<void> | void
}

export function DeleteBillDialog({ bill, onClose, onDeleted }: DeleteBillDialogProps) {
  const remove = useMutation({
    mutationFn: (id: string) => unwrap(honoClient.server.billing.bills[':id'].$delete({ param: { id } })),
    onSuccess: async (_, id) => {
      toast.success('Bill deleted')
      onClose()
      await onDeleted?.()
      queryClient.removeQueries({ queryKey: billingKeys.bill(id) })
      await queryClient.invalidateQueries({ queryKey: billingKeys.all })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  if (!bill) return null
  return (
    <Dialog open onOpenChange={(open) => !open && !remove.isPending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete bill {bill.number}?</DialogTitle>
          <DialogDescription>
            {bill.patientName} · {formatINR(bill.amount)}. The bill and its payment entries
            {bill.paidAmount > 0 ? ` (${formatINR(bill.paidAmount)} received)` : ''} will be removed for good. This
            can’t be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" disabled={remove.isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            loading={remove.isPending}
            disabled={remove.isPending}
            onClick={() => remove.mutate(bill.id)}
          >
            Delete bill
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
