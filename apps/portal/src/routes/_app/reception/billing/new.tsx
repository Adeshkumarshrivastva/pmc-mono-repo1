import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { z } from 'zod'
import { toast } from 'sonner'
import { PlusIcon, ReceiptIcon, Trash2Icon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { honoClient } from '@/lib/hono-client'
import { queryClient } from '@/lib/query-client'
import {
  billingApi,
  billingKeys,
  CATEGORY_LABELS,
  COUNTER_METHODS,
  formatINR,
  METHOD_LABELS,
  todayISO,
  unwrap,
  type Bill,
  type BillingService,
  type PaymentMethod,
} from '../-lib/billing'
import { BackLink, DoctorField, PageTitle } from '../-components/page-bits'
import { PatientPicker, newPatientPayload, type PatientSelection } from '../-components/patient-picker'

export const Route = createFileRoute('/_app/reception/billing/new')({
  validateSearch: z.object({ patientId: z.string().optional() }),
  component: NewBillPage,
})

// Kept as typed text so the fields can be cleared and retyped freely
type Line = { key: number; name: string; quantity: string; price: string }

let nextLineKey = 0
const emptyLine = (): Line => ({ key: nextLineKey++, name: '', quantity: '1', price: '' })

const patientCode = (seq: number) => `PAT-${String(seq).padStart(4, '0')}`
const lastPatientId = (nextSeq: number) => (nextSeq > 1 ? patientCode(nextSeq - 1) : '—')
const toNumber = (value: string) => {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? number : 0
}

const priceLine = (line: Line) => ({
  name: line.name.trim(),
  quantity: Math.max(1, Math.round(toNumber(line.quantity))),
  price: Math.round(toNumber(line.price)),
})

function NewBillPage() {
  const { user } = Route.useRouteContext()
  const isAssistant = user.receptionLevel === 'ASSISTANT'
  // An assistant stays on this page: after a bill is saved the form starts over for the next patient
  const [formKey, setFormKey] = useState(0)
  return <NewBillForm key={formKey} isAssistant={isAssistant} onSavedAsAssistant={() => setFormKey((key) => key + 1)} />
}

function NewBillForm({ isAssistant, onSavedAsAssistant }: { isAssistant: boolean; onSavedAsAssistant: () => void }) {
  const navigate = useNavigate()
  const { patientId } = Route.useSearch()

  const profileQuery = useQuery({ queryKey: billingKeys.profile(), queryFn: billingApi.profile })
  const servicesQuery = useQuery({ queryKey: billingKeys.services(), queryFn: billingApi.services })
  const services = servicesQuery.data ?? []
  const presetQuery = useQuery({
    queryKey: billingKeys.patient(patientId ?? ''),
    queryFn: () => billingApi.patient(patientId!),
    enabled: Boolean(patientId),
  })

  const [patient, setPatient] = useState<PatientSelection>(null)
  const [doctor, setDoctor] = useState('')
  const [billDate, setBillDate] = useState(todayISO())
  const [paymentMode, setPaymentMode] = useState<PaymentMethod>('CASH')
  // null = follow the bill total (the usual case: paid in full)
  const [receivedInput, setReceivedInput] = useState<string | null>(null)
  const [discountPct, setDiscountPct] = useState(0)
  const [notes, setNotes] = useState('')
  const [lines, setLines] = useState<Line[]>(() => [emptyLine()])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (presetQuery.data && patient === null) setPatient({ kind: 'existing', patient: presetQuery.data.patient })
    // Only seed once, when the linked patient first loads
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetQuery.data])

  // Rows left completely blank are ignored
  const filled = lines.filter((line) => line.name.trim() || line.price.trim())
  const items = filled.map(priceLine)
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.price, 0)
  const discount = Math.round((subtotal * discountPct) / 100)
  const amount = Math.max(0, subtotal - discount)
  const received = receivedInput === null ? amount : Math.round(toNumber(receivedInput))
  const due = Math.max(0, amount - received)
  const nextNumber = profileQuery.data ? `${profileQuery.data.billPrefix}${profileQuery.data.nextBillSeq}` : 'auto'
  const patientName =
    patient?.kind === 'existing' ? patient.patient.name : patient?.kind === 'new' ? patient.draft.name.trim() : ''

  const updateLine = (index: number, patch: Partial<Line>) =>
    setLines((prev) => prev.map((line, i) => (i === index ? { ...line, ...patch } : line)))

  const pickService = (index: number, service: BillingService) =>
    updateLine(index, { name: service.name, price: String(service.price) })

  const validate = () => {
    if (!patient) return 'Choose a patient or register a new one'
    if (patient.kind === 'new' && !patient.draft.name.trim()) return 'Enter the new patient’s name'
    if (patient.kind === 'new' && patient.draft.email.trim() && !/^\S+@\S+\.\S+$/.test(patient.draft.email.trim())) {
      return 'Enter a valid email address, or leave it blank'
    }
    if (filled.length === 0) return 'Add at least one service'
    if (filled.some((line) => !line.name.trim())) return 'Enter the service name on every line'
    const unpriced = filled.find((line) => !line.price.trim() || !(Number(line.price) >= 0))
    if (unpriced) return `Enter the rate for ${unpriced.name.trim()}`
    if (received > amount) return `Amount received can’t be more than the total (${formatINR(amount)})`
    return ''
  }

  const save = () => {
    const problem = validate()
    setError(problem)
    if (problem) return
    void submit()
  }

  const submit = async () => {
    if (!patient) return
    setSaving(true)
    setError('')
    try {
      const { bill } = await unwrap<{ bill: Bill }>(
        honoClient.server.billing.bills.$post({
          json: {
            ...(patient.kind === 'existing'
              ? { patientId: patient.patient.id }
              : { newPatient: newPatientPayload(patient.draft) }),
            doctor: doctor.trim() || undefined,
            billDate,
            items,
            discount,
            paymentMode,
            amountReceived: received,
            notes: notes.trim() || undefined,
          },
        }),
      )
      await queryClient.invalidateQueries({ queryKey: billingKeys.all })
      toast.success(`Bill ${bill.number} saved — open it to send it on WhatsApp`)
      if (isAssistant) onSavedAsAssistant()
      else navigate({ to: '/reception/billing/$billId', params: { billId: bill.id } })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the bill')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex h-full w-full flex-col space-y-6">
      {!isAssistant && <BackLink to="/reception/billing" label="Back to Bills" />}
      <PageTitle
        icon={ReceiptIcon}
        title="New bill"
        description="Healthcare services are GST-exempt — a bill is just services and an optional discount."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="space-y-6 pt-6">
            {error && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <Label>Patient</Label>
                {profileQuery.data && (
                  <span className="text-xs text-muted-foreground">
                    Last patient ID: {lastPatientId(profileQuery.data.nextPatientSeq)} · next new patient:{' '}
                    <strong>{patientCode(profileQuery.data.nextPatientSeq)}</strong>
                  </span>
                )}
              </div>
              <PatientPicker value={patient} onChange={setPatient} />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="bill-number">Bill number</Label>
                <Input id="bill-number" value={nextNumber} readOnly disabled />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bill-doctor">Doctor</Label>
                <DoctorField id="bill-doctor" value={doctor} onChange={setDoctor} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bill-date">Visit date</Label>
                <Input
                  id="bill-date"
                  type="date"
                  value={billDate}
                  onChange={(event) => setBillDate(event.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Services</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={<PlusIcon />}
                  onClick={() => setLines((prev) => [...prev, emptyLine()])}
                >
                  Add line
                </Button>
              </div>
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Service</TableHead>
                      <TableHead className="w-20">Qty</TableHead>
                      <TableHead className="w-32">Rate (₹)</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead className="w-10" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lines.map((line, index) => {
                      const priced = priceLine(line)
                      return (
                        <TableRow key={line.key}>
                          <TableCell className="min-w-56">
                            <Select
                              value=""
                              onValueChange={(id) => {
                                const service = services.find((entry) => entry.id === id)
                                if (service) pickService(index, service)
                              }}
                            >
                              <SelectTrigger className="mb-1.5 w-full" aria-label="Pick from price list">
                                <SelectValue placeholder="Pick from price list (optional)" />
                              </SelectTrigger>
                              <SelectContent>
                                {services.map((service) => (
                                  <SelectItem key={service.id} value={service.id}>
                                    {service.name} · {CATEGORY_LABELS[service.category]} · {formatINR(service.price)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Input
                              value={line.name}
                              onChange={(event) => updateLine(index, { name: event.target.value })}
                              placeholder="Service name, e.g. Consultation"
                              maxLength={120}
                              aria-label="Service"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min={1}
                              inputMode="numeric"
                              value={line.quantity}
                              onChange={(event) => updateLine(index, { quantity: event.target.value })}
                              onBlur={() => updateLine(index, { quantity: String(priced.quantity) })}
                              aria-label="Quantity"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min={0}
                              inputMode="decimal"
                              value={line.price}
                              onChange={(event) => updateLine(index, { price: event.target.value })}
                              placeholder="0"
                              aria-label="Rate"
                            />
                          </TableCell>
                          <TableCell className="whitespace-nowrap font-medium">
                            {formatINR(priced.quantity * priced.price)}
                          </TableCell>
                          <TableCell>
                            {lines.length > 1 && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label="Remove line"
                                onClick={() => setLines((prev) => prev.filter((_, i) => i !== index))}
                              >
                                <Trash2Icon />
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="bill-discount">Discount % (optional)</Label>
                <Input
                  id="bill-discount"
                  type="number"
                  min={0}
                  max={100}
                  placeholder="0"
                  value={discountPct === 0 ? '' : discountPct}
                  onChange={(event) =>
                    setDiscountPct(Math.min(100, Math.max(0, Math.round(Number(event.target.value)) || 0)))
                  }
                />
                {discountPct > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {discountPct}% of {formatINR(subtotal)} = −{formatINR(discount)}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="bill-received">Amount received (₹)</Label>
                <Input
                  id="bill-received"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  placeholder="0"
                  value={receivedInput ?? (amount > 0 ? String(amount) : '')}
                  onChange={(event) => setReceivedInput(event.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  {amount === 0
                    ? 'Fills in the total once services are added'
                    : due > 0
                      ? `${formatINR(due)} goes to dues`
                      : 'Paid in full'}
                  {receivedInput !== null && received !== amount && amount > 0 && (
                    <>
                      {' · '}
                      <button type="button" className="underline" onClick={() => setReceivedInput(null)}>
                        Full amount
                      </button>
                    </>
                  )}
                </p>
              </div>
              <div className="space-y-2">
                <Label>Payment mode</Label>
                <Select value={paymentMode} onValueChange={(value) => setPaymentMode(value as PaymentMethod)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COUNTER_METHODS.map((method) => (
                      <SelectItem key={method} value={method}>
                        {METHOD_LABELS[method]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="bill-notes">Notes (optional)</Label>
              <Textarea id="bill-notes" rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} />
            </div>
          </CardContent>
        </Card>

        <Card className="h-max lg:sticky lg:top-20">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Summary
              <Badge variant="outline">
                {amount === 0 ? '—' : due === 0 ? 'PAID' : received > 0 ? 'PART PAID' : 'DUE'}
              </Badge>
            </CardTitle>
            <CardDescription>{patientName || 'No patient chosen yet'}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <strong>{formatINR(subtotal)}</strong>
            </div>
            <div className="flex justify-between">
              <span>Discount{discountPct > 0 ? ` (${discountPct}%)` : ''}</span>
              <span>− {formatINR(discount)}</span>
            </div>
            <div className="flex justify-between border-t pt-3 text-base">
              <span>Total</span>
              <strong>{formatINR(amount)}</strong>
            </div>
            <div className="flex justify-between">
              <span>Received ({METHOD_LABELS[paymentMode]})</span>
              <span>{formatINR(Math.min(received, amount))}</span>
            </div>
            <div className="flex justify-between">
              <span>Balance due</span>
              <strong className={due > 0 ? 'text-amber-700' : undefined}>{formatINR(due)}</strong>
            </div>
            <Button className="w-full" loading={saving} disabled={saving} onClick={save}>
              Save bill
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
