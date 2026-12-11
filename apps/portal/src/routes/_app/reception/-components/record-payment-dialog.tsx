import { useState } from 'react'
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
import { cn } from '@/lib/utils'
import {
  billingKeys,
  COUNTER_METHODS,
  isCounterMethod,
  formatINR,
  METHOD_LABELS,
  unwrap,
  type Bill,
  type CounterMethod,
} from '../-lib/billing'
import { CardPayModal, UpiPayModal } from './collect-payment-modals'


type RecordPaymentDialogProps = {
  bill: Pick<Bill, 'id' | 'number' | 'patientName' | 'amount' | 'paidAmount' | 'paymentMode'> | null
  onClose: () => void
}

export function RecordPaymentDialog({ bill, onClose }: RecordPaymentDialogProps) {
  if (!bill) return null
  return <RecordPaymentFlow key={bill.id} bill={bill} onClose={onClose} />
}

// Reception types in what they received at the counter (cash, UPI or card) against the balance
function RecordPaymentFlow({
  bill,
  onClose,
}: {
  bill: NonNullable<RecordPaymentDialogProps['bill']>
  onClose: () => void
}) {
  const due = bill.amount - bill.paidAmount
  const [amount, setAmount] = useState(due)
  const [method, setMethod] = useState<CounterMethod>(isCounterMethod(bill.paymentMode) ? bill.paymentMode : 'CASH')
  const [busy, setBusy] = useState(false)
  const [collecting, setCollecting] = useState(false)
  const [error, setError] = useState('')

  const submit = async () => {
    if (!Number.isFinite(amount) || amount <= 0) return setError('Enter a valid amount')
    if (amount > due) return setError('That is more than the balance due')
    setError('')
    if (method === 'UPI' || method === 'CARD') {
      setCollecting(true)
      return
    }
    setBusy(true)
    try {
      const { payment } = await unwrap<{ payment: { code: string } }>(
        honoClient.server.billing.bills[':id'].payments.manual.$post({
          param: { id: bill.id },
          json: { method, amount },
        }),
      )
      await queryClient.invalidateQueries({ queryKey: billingKeys.all })
      toast.success(`Payment recorded · ${payment.code}`)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not record this payment')
    } finally {
      setBusy(false)
    }
  }

  const onCollected = async () => {
    await queryClient.invalidateQueries({ queryKey: billingKeys.all })
    toast.success('Payment received')
    onClose()
  }

  if (collecting) {
    const Modal = method === 'UPI' ? UpiPayModal : CardPayModal
    return (
      <Modal
        amount={amount}
        billId={bill.id}
        billNumber={bill.number}
        patientName={bill.patientName}
        onCancel={() => setCollecting(false)}
        onPaid={() => void onCollected()}
      />
    )
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record payment</DialogTitle>
          <DialogDescription>
            {bill.number} · {bill.patientName}
          </DialogDescription>
        </DialogHeader>

        {error && <p className="rounded-md bg-red-50 p-2.5 text-sm text-red-700">{error}</p>}

        <div className="space-y-1 rounded-lg bg-muted/50 p-3 text-sm">
          <div className="flex justify-between">
            <span>Bill total</span>
            <strong>{formatINR(bill.amount)}</strong>
          </div>
          <div className="flex justify-between">
            <span>Already paid</span>
            <strong>{formatINR(bill.paidAmount)}</strong>
          </div>
          <div className="flex justify-between border-t pt-1">
            <span>Balance due</span>
            <strong>{formatINR(due)}</strong>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Quick amount</Label>
          <div className="grid grid-cols-4 gap-2">
            {[0.25, 0.5, 0.75, 1].map((fraction) => {
              const value = Math.round(due * fraction)
              return (
                <Button
                  key={fraction}
                  type="button"
                  size="sm"
                  variant={amount === value ? 'default' : 'outline'}
                  onClick={() => setAmount(value)}
                >
                  {fraction === 1 ? 'Full' : `${fraction * 100}%`}
                </Button>
              )
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="record-amount">Amount received (₹)</Label>
            <Input
              id="record-amount"
              type="number"
              min={1}
              max={due}
              step={1}
              value={Number.isFinite(amount) ? amount : ''}
              onChange={(event) => setAmount(Math.round(Number(event.target.value)))}
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label>Payment mode</Label>
            <Select value={method} onValueChange={(value) => setMethod(value as CounterMethod)}>
              <SelectTrigger className="w-full">
                <SelectValue />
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

        <div
          className={cn(
            'flex justify-between rounded-lg p-3 text-sm',
            due - amount <= 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900',
          )}
        >
          <span>Balance after this payment</span>
          <strong>{formatINR(Math.max(0, due - (Number.isFinite(amount) ? amount : 0)))}</strong>
        </div>

        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button loading={busy} disabled={busy} onClick={submit}>
            {method === 'UPI' || method === 'CARD'
                ? `Collect ${formatINR(Number.isFinite(amount) ? amount : 0)}`
                : `Mark ${formatINR(Number.isFinite(amount) ? amount : 0)} received`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
