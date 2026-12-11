import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { DownloadIcon, MessageCircleIcon, PencilIcon, PrinterIcon, SendIcon, Trash2Icon, WalletIcon } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Spinner } from '@/components/ui/spinner'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { honoClient } from '@/lib/hono-client'
import { queryClient } from '@/lib/query-client'
import { cn, downloadBlobAsFile } from '@/lib/utils'
import pmcLogo from '@/assets/billing/pmc-logo.svg'
import {
  billingApi,
  billingKeys,
  CATEGORY_LABELS,
  dueReminderMessage,
  formatDay,
  formatDayTime,
  formatINR,
  METHOD_LABELS,
  paymentReference,
  unwrap,
  whatsAppLink,
  type BillDetail,
  type BillPayment,
  openWhatsapp,
} from '../-lib/billing'
import { BackLink, EmptyState } from '../-components/page-bits'
import { BillStatusBadge } from '../-components/bill-status-badge'
import { RecordPaymentDialog } from '../-components/record-payment-dialog'
import { DeleteBillDialog, EditBillDialog } from '../-components/bill-actions'

export const Route = createFileRoute('/_app/reception/billing/$billId')({
  component: BillReceiptPage,
})

// A Razorpay payment left pending (e.g. the tab closed mid-payment): ask Razorpay what happened
function CheckStatusButton({ payment }: { payment: BillPayment }) {
  const check = useMutation({
    mutationFn: () =>
      unwrap<{ payment: BillPayment }>(
        honoClient.server.billing.payments[':id']['razorpay-sync'].$post({ param: { id: payment.id } }),
      ),
    onSuccess: async ({ payment: checked }) => {
      await queryClient.invalidateQueries({ queryKey: billingKeys.all })
      if (checked.status === 'SUCCESS') toast.success('Payment received')
      else if (checked.status === 'FAILED') toast.info('The payment was not completed')
      else toast.info('Razorpay is still processing this payment')
    },
    onError: (error: Error) => toast.error(error.message),
  })
  return (
    <Button
      size="sm"
      variant="link"
      className="h-auto p-0 text-xs"
      loading={check.isPending}
      onClick={() => check.mutate()}
    >
      Check status
    </Button>
  )
}

function DownloadPdfButton({ billId, number }: { billId: string; number: string }) {
  const download = useMutation({
    mutationFn: async () => {
      const response = await honoClient.server.billing.bills[':id'].pdf.$get({ param: { id: billId } })
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null
        throw new Error(body?.error ?? 'Could not download the PDF')
      }
      return response.blob()
    },
    onSuccess: (blob) => downloadBlobAsFile(blob, `${number}.pdf`),
    onError: (error: Error) => toast.error(error.message),
  })
  return (
    <Button variant="outline" icon={<DownloadIcon />} loading={download.isPending} onClick={() => download.mutate()}>
      Download
    </Button>
  )
}

function BillReceiptPage() {
  const { billId } = Route.useParams()
  const navigate = useNavigate()
  const [paying, setPaying] = useState(false)
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const billQuery = useQuery({
    queryKey: billingKeys.bill(billId),
    queryFn: () => billingApi.bill(billId),
  })
  const profileQuery = useQuery({ queryKey: billingKeys.profile(), queryFn: billingApi.profile })

  if (billQuery.isPending || profileQuery.isPending) {
    return (
      <div className="flex h-[400px] items-center justify-center gap-2">
        <Spinner />
        <span className="text-xs text-muted-foreground">Loading bill…</span>
      </div>
    )
  }
  if (billQuery.isError || profileQuery.isError) {
    return (
      <div className="space-y-4">
        <BackLink to="/reception/billing" label="Back to Bills" />
        <EmptyState>{(billQuery.error ?? profileQuery.error)?.message}</EmptyState>
      </div>
    )
  }

  const { bill, payments, patient } = billQuery.data
  const profile = profileQuery.data
  const due = bill.amount - bill.paidAmount
  const successful = payments.filter((payment) => payment.status === 'SUCCESS')
  // Hand-typed lines carry no category, so the column only shows on older price-list bills
  const showCategory = bill.items.some((item) => item.serviceId)
  const reminder = due > 0 ? whatsAppLink(bill.patientPhone, dueReminderMessage(bill, profile.name)) : null
  return (
    <div className="flex h-full w-full flex-col space-y-6">
      <BackLink to="/reception/billing" label="Back to Bills" />
      <div className="no-print flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-bold">{bill.number}</h1>
          <p className="mt-1 text-muted-foreground">
            Issued {formatDay(bill.billDate)} to{' '}
            <Link to="/reception/patients/$patientId" params={{ patientId: bill.patientId }} className="underline">
              {bill.patientName}
            </Link>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {reminder && (
            <a href={reminder} target="_blank" rel="noreferrer" className={buttonVariants({ variant: 'outline' })}>
              <MessageCircleIcon /> WhatsApp reminder
            </a>
          )}
          {due > 0 && (
            <Button variant="outline" icon={<WalletIcon />} onClick={() => setPaying(true)}>
              Record payment
            </Button>
          )}
          <Button variant="outline" icon={<PencilIcon />} onClick={() => setEditing(true)}>
            Edit
          </Button>
          <Button
            variant="outline"
            icon={<Trash2Icon />}
            className="text-red-600 hover:text-red-700"
            onClick={() => setDeleting(true)}
          >
            Delete
          </Button>
          <DownloadPdfButton billId={bill.id} number={bill.number} />
          <Button icon={<PrinterIcon />} onClick={() => window.print()}>
            Print
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <div className="print-area mx-auto max-w-3xl space-y-6 rounded-xl border bg-white p-6 text-sm text-gray-900 md:p-10">
            <div className="flex flex-col justify-between gap-4 border-b pb-6 sm:flex-row">
              <div className="flex items-center gap-3">
                <img src={pmcLogo} alt={profile.name} className="h-12 w-12 rounded-full object-cover" />
                <div>
                  <div className="text-lg font-bold">{profile.name}</div>
                  {profile.tagline && <div className="text-xs text-gray-500">{profile.tagline}</div>}
                  {profile.registrationNo && <div className="text-xs text-gray-500">Reg. {profile.registrationNo}</div>}
                </div>
              </div>
              <div className="space-y-1 text-right text-xs">
                <div>
                  <span className="text-gray-500">Bill No. </span>
                  <strong>{bill.number}</strong>
                </div>
                <div>
                  <span className="text-gray-500">Date </span>
                  <strong>{formatDay(bill.billDate)}</strong>
                </div>
                <div>
                  <BillStatusBadge status={bill.status} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <div className="text-xs uppercase tracking-wide text-gray-500">Billed to</div>
                <div className="font-semibold">{bill.patientName}</div>
                {patient && <div className="text-xs text-gray-500">{patient.code}</div>}
                {bill.patientPhone && <div className="text-xs text-gray-500">{bill.patientPhone}</div>}
                {bill.doctor && <div className="mt-1 text-xs">Doctor: {bill.doctor}</div>}
              </div>
              <div className="sm:text-right">
                <div className="text-xs uppercase tracking-wide text-gray-500">Clinic</div>
                <div className="font-semibold">{profile.name}</div>
                {profile.address && <div className="text-xs text-gray-500">{profile.address}</div>}
                {profile.phone && <div className="text-xs text-gray-500">{profile.phone}</div>}
                {profile.email && <div className="text-xs text-gray-500">{profile.email}</div>}
              </div>
            </div>

            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b text-xs uppercase tracking-wide text-gray-500">
                  <th className="py-2">Service</th>
                  {showCategory && <th className="py-2">Category</th>}
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2 text-right">Unit price</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {bill.items.map((item, index) => (
                  <tr key={index} className="border-b">
                    <td className="py-2">{item.name}</td>
                    {showCategory && <td className="py-2 text-gray-500">{CATEGORY_LABELS[item.category]}</td>}
                    <td className="py-2 text-right">{item.quantity}</td>
                    <td className="py-2 text-right">{formatINR(item.price)}</td>
                    <td className="py-2 text-right">{formatINR(item.price * item.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="ml-auto max-w-xs space-y-2">
              <Row label="Subtotal" value={formatINR(bill.subtotal)} />
              {bill.discount > 0 && <Row label="Discount" value={`− ${formatINR(bill.discount)}`} />}
              <Row label="Total amount" value={formatINR(bill.amount)} strong />
              {successful.length === 0 ? (
                <Row label="Paid" value={formatINR(bill.paidAmount)} />
              ) : (
                successful.map((payment) => (
                  <div key={payment.id}>
                    <Row label={`Paid (${METHOD_LABELS[payment.method]})`} value={formatINR(payment.amount)} />
                    <div className="text-right text-[11px] text-gray-500">{paymentReference(payment)}</div>
                  </div>
                ))
              )}
              <Row
                label="Balance due"
                value={formatINR(due)}
                strong
                className={due > 0 ? 'text-amber-700' : 'text-emerald-700'}
              />
            </div>

            {bill.notes && <p className="rounded-md bg-gray-50 p-3 text-xs text-gray-600">{bill.notes}</p>}
            <p className="border-t pt-4 text-center text-xs text-gray-500">Thank you for visiting {profile.name}</p>
          </div>
        </div>

        <div className="no-print space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Payments</CardTitle>
              <CardDescription>Every collection attempt on this bill</CardDescription>
            </CardHeader>
            <CardContent>
              {payments.length === 0 ? (
                <EmptyState>No payments yet.</EmptyState>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>When</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell className="text-xs">
                          {formatDayTime(payment.createdAt)}
                          <div className="text-muted-foreground">{payment.collectedByName ?? ''}</div>
                        </TableCell>
                        <TableCell>
                          {METHOD_LABELS[payment.method]}
                          <div className="text-xs text-muted-foreground">{paymentReference(payment)}</div>
                        </TableCell>
                        <TableCell className="text-right">
                          {formatINR(payment.amount)}
                          {payment.status !== 'SUCCESS' && (
                            <Badge variant="outline" className="ml-1 text-[10px]">
                              {payment.status.toLowerCase()}
                            </Badge>
                          )}
                          {payment.status === 'PENDING' && payment.method === 'ONLINE' && (
                            <div>
                              <CheckStatusButton payment={payment} />
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
          <SentToPatientCard bill={bill} patient={patient} />
          <NotesCard key={bill.notes ?? ''} billId={bill.id} notes={bill.notes ?? ''} />
          <p className="text-xs text-muted-foreground">
            Created by {bill.createdByName ?? 'reception'} on {formatDayTime(bill.createdAt)}
          </p>
        </div>
      </div>

      <RecordPaymentDialog bill={paying ? bill : null} onClose={() => setPaying(false)} />
      <EditBillDialog bill={editing ? bill : null} onClose={() => setEditing(false)} />
      <DeleteBillDialog
        bill={deleting ? bill : null}
        onClose={() => setDeleting(false)}
        onDeleted={() => navigate({ to: '/reception/billing' })}
      />
    </div>
  )
}

function Row({
  label,
  value,
  strong,
  className,
}: {
  label: string
  value: string
  strong?: boolean
  className?: string
}) {
  return (
    <div className={cn('flex justify-between gap-4', strong && 'border-t pt-2 text-base font-semibold', className)}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  )
}

// The bill goes out from reception's own WhatsApp: the button opens a chat with the patient's number,
// the PDF link already typed in — reception just presses send.
function SentToPatientCard({ bill }: { bill: BillDetail['bill']; patient: BillDetail['patient'] }) {
  const share = useMutation({
    mutationFn: () =>
      openWhatsapp(() =>
        unwrap<{ phone: string; message: string }>(
          honoClient.server.billing.bills[':id'].share.$post({ param: { id: bill.id } }),
        ),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: billingKeys.all }),
    onError: (error: Error) => toast.error(error.message),
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Send to patient</CardTitle>
        <CardDescription>Opens your WhatsApp with the bill link ready for the patient’s number</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="flex items-start justify-between gap-3">
          <span className="font-medium">WhatsApp</span>
          <span className="min-w-0 text-right text-muted-foreground">
            {bill.whatsappSentAt ? `Opened ${formatDayTime(bill.whatsappSentAt)}` : 'Not sent yet'}
            {bill.patientPhone && <div className="text-xs">{bill.patientPhone}</div>}
          </span>
        </div>
        <Button
          size="sm"
          variant="outline"
          icon={<SendIcon />}
          loading={share.isPending}
          disabled={share.isPending || !bill.patientPhone}
          onClick={() => share.mutate()}
        >
          {bill.whatsappSentAt ? 'Send again on WhatsApp' : 'Send on WhatsApp'}
        </Button>
        {!bill.patientPhone && <p className="text-xs text-muted-foreground">No phone number on file for this patient</p>}
      </CardContent>
    </Card>
  )
}

function NotesCard({ billId, notes }: { billId: string; notes: string }) {
  const [value, setValue] = useState(notes)
  const save = useMutation({
    mutationFn: () =>
      unwrap(honoClient.server.billing.bills[':id'].$patch({ param: { id: billId }, json: { notes: value } })),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: billingKeys.all })
      toast.success('Notes saved')
    },
    onError: (error: Error) => toast.error(error.message),
  })
  return (
    <Card>
      <CardHeader>
        <CardTitle>Notes</CardTitle>
        <CardDescription>Printed at the foot of the bill</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <Textarea rows={3} value={value} onChange={(event) => setValue(event.target.value)} />
        <Button
          size="sm"
          loading={save.isPending}
          disabled={save.isPending || value === notes}
          onClick={() => save.mutate()}
        >
          Save notes
        </Button>
      </CardContent>
    </Card>
  )
}
