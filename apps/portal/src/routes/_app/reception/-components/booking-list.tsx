import { useNavigate } from '@tanstack/react-router'
import { PhoneIcon } from 'lucide-react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { TableSkeleton } from '@/components/ui/table-skeleton'
import { cn } from '@/lib/utils'
import dayjs from '@/lib/dayjs'
import {
  BOOKING_STATUS_LABELS,
  SOURCE_LABELS,
  formatAmount,
  formatDateTime,
  formatPhone,
  isRecent,
  timeAgo,
  toDialableNumber,
  type DeskBooking,
} from '../-lib/desk'
import { CategoryBadge, FollowUpBadge, NewBadge, PaymentBadge } from './booking-badges'

type BookingListProps = {
  bookings: DeskBooking[] | undefined
  isLoading: boolean
  emptyMessage?: string
  // Rows that arrived while the page was open get a highlight
  highlightKeys?: Set<string>
  // Academy purchases have no follow-up workflow — drop the column entirely rather than show
  // an always-"New" badge that doesn't mean anything for them.
  hideFollowUp?: boolean
}

export function BookingList({
  bookings,
  isLoading,
  emptyMessage = 'No bookings found',
  highlightKeys,
  hideFollowUp = false,
}: BookingListProps) {
  const navigate = useNavigate()

  if (isLoading && !bookings) {
    return <TableSkeleton rows={8} columns={6} />
  }

  if (!bookings || bookings.length === 0) {
    return (
      <div className="flex h-40 items-center justify-center rounded-lg border text-sm text-muted-foreground">
        {emptyMessage}
      </div>
    )
  }

  const openBooking = (booking: DeskBooking) =>
    navigate({
      to: '/reception/booking/$source/$externalId',
      params: { source: booking.source, externalId: booking.externalId },
    })

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Received</TableHead>
            <TableHead>Patient</TableHead>
            <TableHead>Booking</TableHead>
            <TableHead>Session</TableHead>
            <TableHead>Payment</TableHead>
            {!hideFollowUp && <TableHead>Follow-up</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {bookings.map((booking) => {
            const dialable = toDialableNumber(booking.phone)
            const nextFollowUpAt = booking.followUp.nextFollowUpAt
            const isDue = nextFollowUpAt !== null && dayjs(nextFollowUpAt).isBefore(dayjs())
            return (
              <TableRow
                key={booking.key}
                tabIndex={0}
                className={cn(
                  'cursor-pointer',
                  highlightKeys?.has(booking.key) && 'bg-blue-50 hover:bg-blue-100/70 dark:bg-blue-950/30',
                )}
                onClick={() => openBooking(booking)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') openBooking(booking)
                }}
              >
                <TableCell className="whitespace-nowrap align-top" title={formatDateTime(booking.createdAt)}>
                  <div className="flex items-center gap-2">
                    <span>{timeAgo(booking.createdAt)}</span>
                    {isRecent(booking) && <NewBadge />}
                  </div>
                </TableCell>
                <TableCell className="align-top">
                  <div className="font-medium">{booking.patientName}</div>
                  {dialable ? (
                    <a
                      href={`tel:+${dialable}`}
                      onClick={(event) => event.stopPropagation()}
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                    >
                      <PhoneIcon className="h-3 w-3" />
                      {formatPhone(booking.phone)}
                    </a>
                  ) : (
                    <div className="text-xs text-muted-foreground">No phone</div>
                  )}
                </TableCell>
                <TableCell className="align-top">
                  <div className="max-w-[240px] truncate font-medium" title={booking.title}>
                    {booking.title}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1">
                    <CategoryBadge category={booking.category} />
                    <span
                      className={cn(
                        'rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
                        booking.channel === 'OFFLINE'
                          ? 'border-violet-200 bg-violet-100 text-violet-800'
                          : 'border-sky-200 bg-sky-100 text-sky-800',
                      )}
                    >
                      {booking.channel === 'OFFLINE' ? 'Offline' : 'Online'}
                    </span>
                    <span className="text-xs text-muted-foreground">{SOURCE_LABELS[booking.source]}</span>
                  </div>
                </TableCell>
                <TableCell className="whitespace-nowrap align-top">
                  <div>{formatDateTime(booking.effectiveSessionAt)}</div>
                  {booking.followUp.scheduledAt ? (
                    <div className="text-xs text-emerald-700">Scheduled by reception</div>
                  ) : booking.bookingStatus ? (
                    <div className="text-xs text-muted-foreground">{BOOKING_STATUS_LABELS[booking.bookingStatus]}</div>
                  ) : null}
                </TableCell>
                <TableCell className="whitespace-nowrap align-top">
                  <PaymentBadge status={booking.paymentStatus} />
                  <div className="mt-1 text-xs text-muted-foreground">
                    {formatAmount(booking.amount, booking.currency)}
                  </div>
                </TableCell>
                {!hideFollowUp && (
                  <TableCell className="whitespace-nowrap align-top">
                    <FollowUpBadge status={booking.followUp.status} />
                    {nextFollowUpAt && (
                      <div className={cn('mt-1 text-xs', isDue ? 'font-medium text-red-600' : 'text-muted-foreground')}>
                        {isDue ? 'Due ' : 'Next '}
                        {formatDateTime(nextFollowUpAt)}
                      </div>
                    )}
                  </TableCell>
                )}
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
