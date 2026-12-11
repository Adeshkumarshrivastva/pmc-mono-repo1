import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { FileTextIcon, MessageCircleIcon, PencilIcon, PhoneIcon, ReceiptIcon, UserXIcon } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Spinner } from '@/components/ui/spinner'
import { honoClient } from '@/lib/hono-client'
import { queryClient } from '@/lib/query-client'
import {
  billingApi,
  billingKeys,
  formatDay,
  formatINR,
  GENDER_LABELS,
  unwrap,
  whatsAppLink,
  type Bill,
} from '../-lib/billing'
import { formatDateTime, SOURCE_LABELS } from '../-lib/desk'
import { BackLink, EmptyState, StatTile } from '../-components/page-bits'
import { PatientFormDialog } from '../-components/patient-form-dialog'
import { RecordPaymentDialog } from '../-components/record-payment-dialog'
import { BillStatusBadge } from '../-components/bill-status-badge'

export const Route = createFileRoute('/_app/reception/patients/$patientId')({
  component: PatientDetailPage,
})

function PatientDetailPage() {
  const { patientId } = Route.useParams()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [deactivating, setDeactivating] = useState(false)
  const [paying, setPaying] = useState<Bill | null>(null)

  const detailQuery = useQuery({
    queryKey: billingKeys.patient(patientId),
    queryFn: () => billingApi.patient(patientId),
  })
  const bookingsQuery = useQuery({
    queryKey: billingKeys.patientBookings(patientId),
    queryFn: () => billingApi.patientBookings(patientId),
  })

  const deactivate = useMutation({
    mutationFn: () =>
      unwrap(
        honoClient.server.billing.patients[':id'].$patch({ param: { id: patientId }, json: { status: 'INACTIVE' } }),
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: billingKeys.all })
      setDeactivating(false)
      toast.success('Patient marked inactive')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  if (detailQuery.isPending) {
    return (
      <div className="flex h-[400px] items-center justify-center gap-2">
        <Spinner />
        <span className="text-xs text-muted-foreground">Loading patient…</span>
      </div>
    )
  }
  if (detailQuery.isError) {
    return (
      <div className="space-y-4">
        <BackLink to="/reception/patients" label="Back to Patients" />
        <EmptyState>{detailQuery.error.message}</EmptyState>
      </div>
    )
  }

  const { patient, bills, prescriptions, stats } = detailQuery.data
  const whatsapp = whatsAppLink(patient.phone, `Hello ${patient.name}, this is Positive Mind Care.`)
  const dialable = patient.phone?.replace(/\D/g, '')

  return (
    <div className="flex h-full w-full flex-col space-y-6">
      <BackLink to="/reception/patients" label="Back to Patients" />

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-3xl font-bold">{patient.name}</h1>
            <Badge variant="outline">{patient.code}</Badge>
            {patient.status === 'INACTIVE' && <Badge variant="destructive">Inactive</Badge>}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {[
              patient.age != null ? `${patient.age} yrs` : null,
              patient.gender ? GENDER_LABELS[patient.gender] : null,
              `registered ${formatDay(patient.registeredOn)}`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<ReceiptIcon />}
            onClick={() => navigate({ to: '/reception/billing/new', search: { patientId: patient.id } })}
          >
            New bill
          </Button>
          <Button
            variant="outline"
            icon={<FileTextIcon />}
            onClick={() => navigate({ to: '/reception/prescriptions', search: { patientId: patient.id } })}
          >
            New prescription
          </Button>
          <Button variant="outline" icon={<PencilIcon />} onClick={() => setEditing(true)}>
            Edit
          </Button>
          {patient.status === 'ACTIVE' && (
            <Button variant="destructive-outline" icon={<UserXIcon />} onClick={() => setDeactivating(true)}>
              Deactivate
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Visits billed" value={stats.billCount} />
        <StatTile label="Total billed" value={formatINR(stats.totalBilled)} />
        <StatTile label="Paid" value={formatINR(stats.totalPaid)} tone="success" />
        <StatTile label="Dues" value={formatINR(stats.dues)} tone={stats.dues > 0 ? 'danger' : undefined} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Bills</CardTitle>
              <CardDescription>Every bill raised for this patient</CardDescription>
            </CardHeader>
            <CardContent>
              {bills.length === 0 ? (
                <EmptyState>No bills yet.</EmptyState>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Bill</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Doctor</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bills.map((bill) => (
                      <TableRow key={bill.id}>
                        <TableCell>
                          <Link
                            to="/reception/billing/$billId"
                            params={{ billId: bill.id }}
                            className="font-medium text-primary hover:underline"
                          >
                            {bill.number}
                          </Link>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">{formatDay(bill.billDate)}</TableCell>
                        <TableCell>{bill.doctor || '—'}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          {formatINR(bill.amount)}
                          {bill.status === 'PENDING' && (
                            <div className="text-xs text-amber-700">{formatINR(bill.amount - bill.paidAmount)} due</div>
                          )}
                        </TableCell>
                        <TableCell>
                          <BillStatusBadge status={bill.status} />
                        </TableCell>
                        <TableCell className="text-right">
                          {bill.status === 'PENDING' && (
                            <Button size="sm" variant="outline" onClick={() => setPaying(bill)}>
                              Record payment
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Prescriptions</CardTitle>
            </CardHeader>
            <CardContent>
              {prescriptions.length === 0 ? (
                <EmptyState>No prescriptions yet.</EmptyState>
              ) : (
                <ul className="divide-y">
                  {prescriptions.map((rx) => (
                    <li key={rx.id}>
                      <Link
                        to="/reception/prescriptions"
                        search={{ rx: rx.id }}
                        className="flex items-center justify-between gap-3 py-3 hover:bg-accent/40"
                      >
                        <div className="min-w-0">
                          <div className="font-medium">
                            {rx.number} · {formatDay(rx.prescribedOn)}
                          </div>
                          <div className="truncate text-xs text-muted-foreground">
                            {[rx.diagnosis, rx.doctor].filter(Boolean).join(' · ') || 'No diagnosis noted'}
                          </div>
                        </div>
                        {rx.photoCount > 0 && <Badge variant="outline">{rx.photoCount} photos</Badge>}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Bookings</CardTitle>
              <CardDescription>Portal and website bookings made with this phone number</CardDescription>
            </CardHeader>
            <CardContent>
              {bookingsQuery.isPending ? (
                <div className="h-16 animate-pulse rounded-md bg-muted" />
              ) : bookingsQuery.isError ? (
                <EmptyState>{bookingsQuery.error.message}</EmptyState>
              ) : bookingsQuery.data.bookings.length === 0 ? (
                <EmptyState>{bookingsQuery.data.websiteError ?? 'No bookings found for this phone number.'}</EmptyState>
              ) : (
                <ul className="divide-y">
                  {bookingsQuery.data.bookings.map((booking) => (
                    <li key={`${booking.source}:${booking.externalId}`}>
                      <Link
                        to="/reception/booking/$source/$externalId"
                        params={{ source: booking.source, externalId: booking.externalId }}
                        className="flex items-center justify-between gap-3 py-3 hover:bg-accent/40"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium">{booking.title}</div>
                          <div className="text-xs text-muted-foreground">
                            {SOURCE_LABELS[booking.source]} · session {formatDateTime(booking.sessionAt)}
                          </div>
                        </div>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {booking.amount != null ? formatINR(booking.amount) : ''}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Contact</CardTitle>
              <CardDescription>{patient.phone || 'No phone number'}</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2">
              {dialable ? (
                <a href={`tel:${dialable}`} className={buttonVariants({ variant: 'outline' })}>
                  <PhoneIcon /> Call
                </a>
              ) : null}
              {whatsapp ? (
                <a href={whatsapp} target="_blank" rel="noreferrer" className={buttonVariants({ variant: 'outline' })}>
                  <MessageCircleIcon /> WhatsApp
                </a>
              ) : null}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <Detail label="Email" value={patient.email} />
              <Detail label="Guardian" value={patient.guardianName} />
              <Detail label="Address" value={patient.address} />
              <Detail label="Registered" value={formatDay(patient.registeredOn)} />
            </CardContent>
          </Card>
        </div>
      </div>

      <PatientFormDialog open={editing} patient={patient} onClose={() => setEditing(false)} />
      <RecordPaymentDialog bill={paying} onClose={() => setPaying(null)} />

      <Dialog open={deactivating} onOpenChange={setDeactivating}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deactivate {patient.name}?</DialogTitle>
            <DialogDescription>
              The patient will be marked Inactive. This can't be undone — a deactivated patient can't be made active
              again. Their bills and prescriptions stay on record.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeactivating(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              loading={deactivate.isPending}
              disabled={deactivate.isPending}
              onClick={() => deactivate.mutate()}
            >
              Deactivate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Detail({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      <span className="text-muted-foreground">{label}</span>
      <span className="col-span-2 break-words">{value || '—'}</span>
    </div>
  )
}
