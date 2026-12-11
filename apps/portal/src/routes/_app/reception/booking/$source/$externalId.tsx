import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import {
  CalendarClockIcon,
  ChevronLeft,
  HistoryIcon,
  MailIcon,
  MessageCircleIcon,
  PhoneIcon,
  StickyNoteIcon,
  type LucideIcon,
} from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/spinner'
import { queryClient } from '@/lib/query-client'
import dayjs from '@/lib/dayjs'
import {
  BOOKING_STATUS_LABELS,
  CATEGORIES,
  CATEGORY_CONFIG,
  FOLLOW_UP_CONFIG,
  FOLLOW_UP_STATUSES,
  SOURCE_LABELS,
  addDeskNote,
  deskKeys,
  fetchDeskBooking,
  formatAmount,
  formatDateTime,
  fromDateTimeInput,
  isRecent,
  timeAgo,
  toDateTimeInput,
  formatPhone,
  toDialableNumber,
  updateDeskFollowUp,
  updateClinicBookingStatus,
  updatePortalBookingStatus,
  type BookingSource,
  type DeskBooking,
  type DeskNote,
  type FollowUpStatus,
  type FollowUpUpdate,
} from '../../-lib/desk'
import { CategoryBadge, FollowUpBadge, NewBadge, PaymentBadge } from '../../-components/booking-badges'

export const Route = createFileRoute('/_app/reception/booking/$source/$externalId')({
  beforeLoad: ({ params }) => {
    if (!(params.source in SOURCE_LABELS)) {
      throw redirect({ to: '/reception/bookings' })
    }
    return { source: params.source as BookingSource }
  },
  component: BookingDetailPage,
})

function BookingDetailPage() {
  const { externalId } = Route.useParams()
  const { source } = Route.useRouteContext()

  const detailQuery = useQuery({
    queryKey: deskKeys.detail(source, externalId),
    queryFn: () => fetchDeskBooking(source, externalId),
  })

  if (detailQuery.isPending) {
    return (
      <div className="flex h-[400px] items-center justify-center gap-2">
        <Spinner />
        <span className="text-xs text-muted-foreground">Loading booking…</span>
      </div>
    )
  }

  if (detailQuery.isError) {
    return (
      <div className="flex h-[400px] flex-col items-center justify-center gap-3 rounded-lg border">
        <p className="text-sm text-destructive">{detailQuery.error.message}</p>
        <Link to="/reception/bookings" className="text-sm underline">
          Back to Manage Bookings
        </Link>
      </div>
    )
  }

  const { booking, notes } = detailQuery.data

  return (
    <div className="flex h-full w-full flex-col space-y-6">
      <Link
        to="/reception/bookings/$category"
        params={{ category: CATEGORY_CONFIG[booking.category].slug }}
        className="inline-flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" />
        Back to {CATEGORY_CONFIG[booking.category].label}
      </Link>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-3xl font-bold">{booking.patientName}</h1>
          {isRecent(booking) && <NewBadge />}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{booking.title}</span>
          <CategoryBadge category={booking.category} />
          <FollowUpBadge status={booking.followUp.status} />
          <PaymentBadge status={booking.paymentStatus} />
          <span>· {booking.channel === 'OFFLINE' ? 'Offline' : 'Online'} · {SOURCE_LABELS[booking.source]}</span>
          <span>· {booking.channel === 'OFFLINE' ? 'added' : 'received'} {timeAgo(booking.createdAt)}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <DetailsCard booking={booking} />
          <NotesCard booking={booking} notes={notes} />
        </div>
        <div className="space-y-6">
          <ContactCard booking={booking} />
          <FollowUpCard key={`follow-up-${booking.followUp.updatedAt}`} booking={booking} />
          <ScheduleCard key={`schedule-${booking.followUp.updatedAt}`} booking={booking} />
          {(booking.source === 'PORTAL_BOOKING' || booking.source === 'CLINIC_BOOKING') && (
            <PortalStatusCard booking={booking} />
          )}
          <CategoryCard key={`category-${booking.category}`} booking={booking} />
        </div>
      </div>
    </div>
  )
}

function invalidateDesk() {
  return queryClient.invalidateQueries({ queryKey: deskKeys.all })
}

function useFollowUpMutation(booking: DeskBooking, successMessage: string) {
  return useMutation({
    mutationFn: (update: FollowUpUpdate) => updateDeskFollowUp(booking.source, booking.externalId, update),
    onSuccess: async () => {
      await invalidateDesk()
      toast.success(successMessage)
    },
    onError: (error: Error) => toast.error(error.message),
  })
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-3 gap-2 py-2 text-sm">
      <div className="text-muted-foreground">{label}</div>
      <div className="col-span-2 break-words">{children}</div>
    </div>
  )
}

function DetailsCard({ booking }: { booking: DeskBooking }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Booking details</CardTitle>
      </CardHeader>
      <CardContent className="divide-y">
        <DetailRow label="Booking">{booking.title}</DetailRow>
        <DetailRow label="Received">{formatDateTime(booking.createdAt)}</DetailRow>
        <DetailRow label={booking.source === 'TRIAL_SESSION' ? 'Requested time' : 'Session time'}>
          {formatDateTime(booking.sessionAt)}
        </DetailRow>
        {booking.followUp.scheduledAt && (
          <DetailRow label="Scheduled by reception">
            <span className="font-medium text-emerald-700">{formatDateTime(booking.followUp.scheduledAt)}</span>
            {booking.followUp.scheduleNote && (
              <span className="text-muted-foreground"> — {booking.followUp.scheduleNote}</span>
            )}
          </DetailRow>
        )}
        {booking.expertName && <DetailRow label="Expert">{booking.expertName}</DetailRow>}
        {booking.mode && <DetailRow label="Mode">{booking.mode === 'VIRTUAL' ? 'Online' : 'In clinic'}</DetailRow>}
        {booking.bookingStatus && (
          <DetailRow label="Booking status">{BOOKING_STATUS_LABELS[booking.bookingStatus]}</DetailRow>
        )}
        <DetailRow label="Amount">{formatAmount(booking.amount, booking.currency)}</DetailRow>
        <DetailRow label="Payment">
          <PaymentBadge status={booking.paymentStatus} />
        </DetailRow>
        {booking.details && <DetailRow label="Message">{booking.details}</DetailRow>}
      </CardContent>
    </Card>
  )
}

function ContactCard({ booking }: { booking: DeskBooking }) {
  const dialable = toDialableNumber(booking.phone)
  const whatsappText = `Hello ${booking.patientName}, this is Positive Mind Care regarding your ${booking.title} booking.`

  return (
    <Card>
      <CardHeader>
        <CardTitle>Contact patient</CardTitle>
        <CardDescription>{formatPhone(booking.phone)}</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-2">
        {dialable ? (
          <>
            <a href={`tel:+${dialable}`} className={buttonVariants({ variant: 'outline' })}>
              <PhoneIcon /> Call
            </a>
            <a
              href={`https://wa.me/${dialable}?text=${encodeURIComponent(whatsappText)}`}
              target="_blank"
              rel="noreferrer"
              className={buttonVariants({ variant: 'outline' })}
            >
              <MessageCircleIcon /> WhatsApp
            </a>
          </>
        ) : (
          <p className="col-span-2 text-sm text-muted-foreground">No phone number on this booking.</p>
        )}
        {booking.email && (
          <a
            href={`mailto:${booking.email}`}
            className={buttonVariants({ variant: 'outline', className: 'col-span-2' })}
          >
            <MailIcon /> <span className="truncate">{booking.email}</span>
          </a>
        )}
      </CardContent>
    </Card>
  )
}

function FollowUpCard({ booking }: { booking: DeskBooking }) {
  const [status, setStatus] = useState<FollowUpStatus>(booking.followUp.status)
  const [nextFollowUp, setNextFollowUp] = useState(
    booking.followUp.nextFollowUpAt ? dayjs(booking.followUp.nextFollowUpAt).format('YYYY-MM-DD') : '',
  )
  const mutation = useFollowUpMutation(booking, 'Follow-up updated')

  const isDue = booking.followUp.nextFollowUpAt && dayjs(booking.followUp.nextFollowUpAt).isBefore(dayjs(), 'day')

  return (
    <Card>
      <CardHeader>
        <CardTitle>Follow-up</CardTitle>
        {booking.followUp.nextFollowUpAt && (
          <CardDescription className={isDue ? 'font-medium text-red-600' : undefined}>
            {isDue ? 'Due since ' : 'Next follow-up '}
            {dayjs(booking.followUp.nextFollowUpAt).format('DD MMM YYYY')}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Status</Label>
          <Select value={status} onValueChange={(value) => setStatus(value as FollowUpStatus)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FOLLOW_UP_STATUSES.map((value) => (
                <SelectItem key={value} value={value}>
                  {FOLLOW_UP_CONFIG[value].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="next-follow-up">Next follow-up</Label>
          <Input
            id="next-follow-up"
            type="date"
            value={nextFollowUp}
            onChange={(event) => setNextFollowUp(event.target.value)}
          />
          <div className="flex flex-wrap gap-1">
            {nextFollowUp && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 text-xs"
                onClick={() => setNextFollowUp('')}
              >
                Clear
              </Button>
            )}
          </div>
        </div>
        <Button
          className="w-full"
          loading={mutation.isPending}
          disabled={mutation.isPending}
          onClick={() => mutation.mutate({ status, nextFollowUpAt: nextFollowUp ? fromDateTimeInput(`${nextFollowUp}T10:00`) : null })}
        >
          Save follow-up
        </Button>
      </CardContent>
    </Card>
  )
}

function ScheduleCard({ booking }: { booking: DeskBooking }) {
  const [scheduledAt, setScheduledAt] = useState(
    toDateTimeInput(booking.followUp.scheduledAt ?? booking.sessionAt ?? null),
  )
  const [note, setNote] = useState(booking.followUp.scheduleNote ?? '')
  const mutation = useFollowUpMutation(booking, 'Session schedule saved')

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarClockIcon className="h-5 w-5" /> Schedule session
        </CardTitle>
        <CardDescription>
          {booking.followUp.scheduledAt
            ? `Scheduled for ${formatDateTime(booking.followUp.scheduledAt)}`
            : 'Confirm a session time with the patient and save it here.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="scheduled-at">Session date & time</Label>
          <Input
            id="scheduled-at"
            type="datetime-local"
            value={scheduledAt}
            onChange={(event) => setScheduledAt(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="schedule-note">Note (optional)</Label>
          <Input
            id="schedule-note"
            placeholder="e.g. Room 2, Dr. Sharma, bring old reports"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <Button
            className="flex-1"
            loading={mutation.isPending}
            disabled={!scheduledAt || mutation.isPending}
            onClick={() => mutation.mutate({ scheduledAt: fromDateTimeInput(scheduledAt), scheduleNote: note || null })}
          >
            Save schedule
          </Button>
          {booking.followUp.scheduledAt && (
            <Button
              variant="outline"
              disabled={mutation.isPending}
              onClick={() => mutation.mutate({ scheduledAt: null, scheduleNote: null })}
            >
              Clear
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function CategoryCard({ booking }: { booking: DeskBooking }) {
  const [category, setCategory] = useState(booking.category)
  const mutation = useFollowUpMutation(booking, 'Category updated')

  return (
    <Card>
      <CardHeader>
        <CardTitle>Category</CardTitle>
        <CardDescription>
          Move this booking if it was filed under the wrong session type. Detected automatically as{' '}
          {CATEGORY_CONFIG[booking.defaultCategory].label}.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex gap-2">
        <Select value={category} onValueChange={(value) => setCategory(value as typeof category)}>
          <SelectTrigger className="flex-1">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((value) => (
              <SelectItem key={value} value={value}>
                {CATEGORY_CONFIG[value].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant="outline"
          loading={mutation.isPending}
          disabled={category === booking.category || mutation.isPending}
          onClick={() => mutation.mutate({ category: category === booking.defaultCategory ? null : category })}
        >
          Move
        </Button>
      </CardContent>
    </Card>
  )
}

type PortalStatus = 'BOOKED' | 'COMPLETED' | 'CANCELLED' | 'NOSHOW'

const PORTAL_STATUS_ACTIONS: { status: PortalStatus; label: string; confirm?: string }[] = [
  { status: 'COMPLETED', label: 'Mark completed' },
  { status: 'NOSHOW', label: 'Mark no-show', confirm: 'Mark this booking as a no-show?' },
  {
    status: 'CANCELLED',
    label: 'Cancel booking',
    confirm: 'Cancel this booking? The patient is not notified automatically.',
  },
  { status: 'BOOKED', label: 'Mark booked', confirm: 'Mark this booking as booked (e.g. paid at the clinic)?' },
]

function PortalStatusCard({ booking }: { booking: DeskBooking }) {
  const [pending, setPending] = useState<(typeof PORTAL_STATUS_ACTIONS)[number] | null>(null)
  const mutation = useMutation({
    mutationFn: (status: PortalStatus) =>
      booking.source === 'CLINIC_BOOKING'
        ? updateClinicBookingStatus(booking.externalId, status)
        : updatePortalBookingStatus(booking.externalId, status),
    onSuccess: async () => {
      setPending(null)
      await invalidateDesk()
      toast.success('Booking status updated')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const actions = PORTAL_STATUS_ACTIONS.filter((action) => action.status !== booking.bookingStatus)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Booking status</CardTitle>
        <CardDescription>
          Currently: {booking.bookingStatus ? BOOKING_STATUS_LABELS[booking.bookingStatus] : 'Unknown'}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-2">
        {actions.map((action) => (
          <Button
            key={action.status}
            variant={action.status === 'CANCELLED' ? 'destructive' : 'outline'}
            size="sm"
            disabled={mutation.isPending}
            onClick={() => (action.confirm ? setPending(action) : mutation.mutate(action.status))}
          >
            {action.label}
          </Button>
        ))}
      </CardContent>

      <Dialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{pending?.label}</DialogTitle>
            <DialogDescription>{pending?.confirm}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(null)}>
              Back
            </Button>
            <Button
              variant={pending?.status === 'CANCELLED' ? 'destructive' : 'default'}
              loading={mutation.isPending}
              disabled={mutation.isPending}
              onClick={() => pending && mutation.mutate(pending.status)}
            >
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

const NOTE_TYPE_CONFIG: Record<DeskNote['type'], { label: string; icon: LucideIcon }> = {
  NOTE: { label: 'Note', icon: StickyNoteIcon },
  CALL: { label: 'Call', icon: PhoneIcon },
  WHATSAPP: { label: 'WhatsApp', icon: MessageCircleIcon },
  SYSTEM: { label: 'Update', icon: HistoryIcon },
}

type NoteType = 'NOTE' | 'CALL' | 'WHATSAPP'

const QUICK_NOTES: { type: NoteType; text: string }[] = [
  { type: 'CALL', text: 'Called — no answer' },
  { type: 'CALL', text: 'Called — patient will confirm a time' },
  { type: 'WHATSAPP', text: 'Shared session details on WhatsApp' },
]

function NotesCard({ booking, notes }: { booking: DeskBooking; notes: DeskNote[] }) {
  const [type, setType] = useState<NoteType>('CALL')
  const [text, setText] = useState('')
  const mutation = useMutation({
    mutationFn: () => addDeskNote(booking.source, booking.externalId, { type, text }),
    onSuccess: async () => {
      setText('')
      await invalidateDesk()
      toast.success('Added to activity')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Activity & notes</CardTitle>
        <CardDescription>
          Log every call, WhatsApp message and note so the whole team can see the history.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <div className="flex gap-2">
            <Select value={type} onValueChange={(value) => setType(value as NoteType)}>
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(['CALL', 'WHATSAPP', 'NOTE'] as const).map((value) => (
                  <SelectItem key={value} value={value}>
                    {NOTE_TYPE_CONFIG[value].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex flex-1 flex-wrap gap-1">
              {QUICK_NOTES.map((quick) => (
                <Button
                  key={quick.text}
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => {
                    setType(quick.type)
                    setText(quick.text)
                  }}
                >
                  {quick.text}
                </Button>
              ))}
            </div>
          </div>
          <Textarea
            rows={3}
            placeholder="What happened? e.g. Patient asked for an evening slot next week"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <div className="flex justify-end">
            <Button
              loading={mutation.isPending}
              disabled={!text.trim() || mutation.isPending}
              onClick={() => mutation.mutate()}
            >
              Add to activity
            </Button>
          </div>
        </div>

        {notes.length === 0 ? (
          <p className="text-sm text-muted-foreground">No activity yet.</p>
        ) : (
          <ol className="space-y-4">
            {notes.map((note) => {
              const { label, icon: Icon } = NOTE_TYPE_CONFIG[note.type]
              return (
                <li key={note.id} className="flex gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">{label}</span>
                      <span>{note.authorName ?? 'Reception'}</span>
                      <span title={formatDateTime(note.createdAt)}>{timeAgo(note.createdAt)}</span>
                    </div>
                    <p className="whitespace-pre-wrap text-sm">{note.text}</p>
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}
