import { useState } from 'react'
import { CheckCircle2Icon, CreditCardIcon, QrCodeIcon, XCircleIcon } from 'lucide-react'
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
import { honoClient } from '@/lib/hono-client'
import { formatINR, unwrap, UPI_APPS, type UpiApp } from '../-lib/billing'

// Both popups collect one payment at the counter and hand back the finished BillPayment id.
// UPI: the clinic QR is shown, the patient pays from any app, staff press "Payment received".
// Card: the amount is keyed into the kiosk machine; staff then enter what its slip shows.
// No card number, expiry or CVV is ever typed into this app.

type CollectProps = {
  amount: number
  // Collecting against a saved bill (omit while the bill is still being created)
  billId?: string
  billNumber?: string
  patientName: string
  onCancel: () => void
  onPaid: (paymentId: string) => void
}

type StartedPayment = { id: string; code: string }

const cancelPending = (payment: StartedPayment | null) =>
  payment
    ? unwrap(honoClient.server.billing.payments[':id'].cancel.$post({ param: { id: payment.id } })).catch(() => null)
    : Promise.resolve(null)

export function UpiPayModal({ amount, billId, billNumber, patientName, onCancel, onPaid }: CollectProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [payment, setPayment] = useState<StartedPayment | null>(null)
  const [qr, setQr] = useState('')
  const [pickedApp, setPickedApp] = useState<UpiApp | null>(null)

  const showQr = async (app: UpiApp | null) => {
    setBusy(true)
    setError('')
    try {
      const result = await unwrap<{ payment: StartedPayment; qr: string }>(
        honoClient.server.billing.payments['upi-qr'].$post({
          json: { amount, billId, billNumber, patientName, app: app ?? undefined },
        }),
      )
      setPayment(result.payment)
      setQr(result.qr)
      setPickedApp(app)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate the QR')
    } finally {
      setBusy(false)
    }
  }

  const confirm = async () => {
    if (!payment) return
    setBusy(true)
    setError('')
    try {
      await unwrap(honoClient.server.billing.payments[':id'].confirm.$post({ param: { id: payment.id } }))
      onPaid(payment.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not confirm this payment')
      setBusy(false)
    }
  }

  const chooseAnother = async () => {
    await cancelPending(payment)
    setPayment(null)
    setQr('')
    setPickedApp(null)
  }

  const close = async () => {
    await cancelPending(payment)
    onCancel()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && void close()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Collect payment · UPI</DialogTitle>
          <DialogDescription>
            {billNumber ? `${billNumber} · ` : ''}
            {patientName}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between rounded-lg bg-muted/50 p-3 text-sm">
          <span>Amount to collect</span>
          <strong className="text-base">{formatINR(amount)}</strong>
        </div>

        {error && <p className="rounded-md bg-red-50 p-2.5 text-sm text-red-700">{error}</p>}

        {payment ? (
          <div className="flex flex-col items-center gap-3 text-center">
            {qr && <img src={qr} alt="Scan to pay by UPI" width={220} height={220} className="rounded-lg border" />}
            <p className="text-sm text-muted-foreground">
              Scan with {pickedApp ?? 'any UPI app'}
              {pickedApp ? ' or any UPI app' : ''}, then confirm once it&apos;s paid.
            </p>
            <Button className="w-full" loading={busy} disabled={busy} onClick={confirm}>
              {busy ? 'Confirming…' : 'Payment received'}
            </Button>
            <Button type="button" variant="link" disabled={busy} onClick={chooseAnother}>
              Choose another way
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Pick the app the patient will pay with to show the clinic QR.</p>
            <div className="grid grid-cols-2 gap-2">
              {UPI_APPS.map((app) => (
                <Button key={app} type="button" variant="outline" disabled={busy} onClick={() => showQr(app)}>
                  {app}
                </Button>
              ))}
            </div>
            <Button
              type="button"
              variant="link"
              className="w-full"
              icon={<QrCodeIcon />}
              disabled={busy}
              onClick={() => showQr(null)}
            >
              Show clinic QR
            </Button>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={() => void close()}>
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

type CardStage = 'idle' | 'waiting' | 'approved' | 'declined'

export function CardPayModal({ amount, billId, billNumber, patientName, onCancel, onPaid }: CollectProps) {
  const [stage, setStage] = useState<CardStage>('idle')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [payment, setPayment] = useState<StartedPayment | null>(null)
  const [approvalCode, setApprovalCode] = useState('')
  const [last4, setLast4] = useState('')

  const sendToKiosk = async () => {
    setBusy(true)
    setError('')
    try {
      const result = await unwrap<{ payment: StartedPayment }>(
        honoClient.server.billing.payments.card.$post({ json: { amount, billId, billNumber, patientName } }),
      )
      setPayment(result.payment)
      setStage('waiting')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start the card payment')
    } finally {
      setBusy(false)
    }
  }

  const settle = async (outcome: 'approved' | 'declined') => {
    if (!payment) return
    setBusy(true)
    setError('')
    try {
      await unwrap(
        honoClient.server.billing.payments[':id']['card-settle'].$post({
          param: { id: payment.id },
          json: { outcome, approvalCode: approvalCode.trim() || undefined, last4: last4 || undefined },
        }),
      )
      if (outcome === 'approved') {
        setStage('approved')
        // Let the confirmation land before the popup closes
        setTimeout(() => onPaid(payment.id), 800)
      } else {
        setStage('declined')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not settle this payment')
    } finally {
      setBusy(false)
    }
  }

  const retry = () => {
    setPayment(null)
    setStage('idle')
    setError('')
    setApprovalCode('')
    setLast4('')
  }

  const close = async () => {
    if (stage === 'waiting') await cancelPending(payment)
    onCancel()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && void close()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Card — kiosk machine</DialogTitle>
          <DialogDescription>
            {billNumber ? `${billNumber} · ` : ''}
            {patientName} · {formatINR(amount)}
          </DialogDescription>
        </DialogHeader>

        {error && <p className="rounded-md bg-red-50 p-2.5 text-sm text-red-700">{error}</p>}

        {stage === 'idle' && (
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <CreditCardIcon className="size-7" />
            </span>
            <p className="text-sm">
              Key <strong>{formatINR(amount)}</strong> into the kiosk machine, then ask the patient to tap, swipe or
              insert their card on it.
            </p>
            <Button className="w-full" loading={busy} disabled={busy} onClick={sendToKiosk}>
              {busy ? 'Starting…' : `Start ${formatINR(amount)} card payment`}
            </Button>
          </div>
        )}

        {stage === 'waiting' && (
          <div className="space-y-3">
            <p className="text-center text-sm text-muted-foreground">
              Once the machine approves and the slip prints, enter it here.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="card-approval">Approval code</Label>
                <Input
                  id="card-approval"
                  value={approvalCode}
                  onChange={(event) => setApprovalCode(event.target.value.toUpperCase().slice(0, 12))}
                  placeholder="From the slip"
                  autoComplete="off"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="card-last4">Card last 4</Label>
                <Input
                  id="card-last4"
                  value={last4}
                  onChange={(event) => setLast4(event.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="1234"
                  inputMode="numeric"
                />
              </div>
            </div>
            <Button className="w-full" loading={busy} disabled={busy} onClick={() => void settle('approved')}>
              Approved on the machine
            </Button>
            <Button
              type="button"
              variant="link"
              className="w-full text-red-700"
              disabled={busy}
              onClick={() => void settle('declined')}
            >
              Card was declined
            </Button>
          </div>
        )}

        {stage === 'approved' && (
          <div className="flex flex-col items-center gap-2 text-center">
            <CheckCircle2Icon className="size-10 text-emerald-600" />
            <p className="text-sm">
              <strong>Approved</strong> · {formatINR(amount)}
              {last4 ? ` · card ••${last4}` : ''}
              {approvalCode ? ` · auth ${approvalCode}` : ''}
            </p>
          </div>
        )}

        {stage === 'declined' && (
          <div className="flex flex-col items-center gap-3 text-center">
            <XCircleIcon className="size-10 text-red-600" />
            <p className="text-sm">
              <strong>Declined</strong> — nothing was collected.
            </p>
            <Button className="w-full" onClick={retry}>
              Try the card again
            </Button>
          </div>
        )}

        {(stage === 'idle' || stage === 'waiting') && (
          <p className="border-t pt-3 text-center text-xs text-muted-foreground">
            The card is read by the machine — no card number or CVV is entered here.
          </p>
        )}

        {stage !== 'approved' && (
          <DialogFooter>
            <Button variant="outline" disabled={busy} onClick={() => void close()}>
              Cancel
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}
