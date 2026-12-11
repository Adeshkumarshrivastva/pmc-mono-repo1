import { createFileRoute, Link } from '@tanstack/react-router'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { ChevronLeft, RefreshCwIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { TablePagination } from '@/components/ui/table-pagination'
import dayjs from '@/lib/dayjs'
import { deskKeys, fetchDeskBookings, type ListFilters } from './-lib/desk'
import { BookingList } from './-components/booking-list'
import { BookingFilters } from './-components/booking-filters'
import { WebsiteWarning } from './-components/website-warning'
import { ClinicBookingButton } from './-components/clinic-booking-dialog'

export const Route = createFileRoute('/_app/reception/new-bookings')({
  component: NewBookingsPage,
})

const REFRESH_INTERVAL_MS = 30_000

function NewBookingsPage() {
  const [filters, setFilters] = useState<ListFilters>({ page: 1, pageSize: 20, period: 'all' })
  const updateFilters = useCallback((next: Partial<ListFilters>) => setFilters((prev) => ({ ...prev, ...next })), [])

  const bookingsQuery = useQuery({
    queryKey: deskKeys.list(filters),
    queryFn: () => fetchDeskBookings(filters),
    refetchInterval: REFRESH_INTERVAL_MS,
    placeholderData: keepPreviousData,
  })

  // Newest createdAt seen for the current filters; anything newer on a refresh just arrived.
  const newestSeen = useRef<string | null>(null)
  const [arrivedKeys, setArrivedKeys] = useState<Set<string>>(new Set())
  const { page } = filters
  const filtersKey = JSON.stringify([filters.category, filters.source, filters.period, filters.search])

  useEffect(() => {
    newestSeen.current = null
  }, [filtersKey])

  useEffect(() => {
    const rows = bookingsQuery.data?.data
    if (page !== 1 || !rows || rows.length === 0 || bookingsQuery.isPlaceholderData) return
    const newest = rows[0].createdAt
    if (newestSeen.current === null) {
      newestSeen.current = newest
      return
    }
    const fresh = rows.filter((booking) => booking.createdAt > newestSeen.current!)
    if (fresh.length > 0) {
      toast.success(`${fresh.length} new booking${fresh.length > 1 ? 's' : ''} received`, {
        description: fresh.map((booking) => `${booking.patientName} — ${booking.title}`).join(', '),
      })
      setArrivedKeys((prev) => new Set([...prev, ...fresh.map((booking) => booking.key)]))
      newestSeen.current = newest
    }
  }, [bookingsQuery.data, bookingsQuery.isPlaceholderData, page])

  const data = bookingsQuery.data

  return (
    <div className="flex h-full w-full flex-col space-y-6">
      <Link
        to="/reception/dashboard"
        className="inline-flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>

      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-bold">New Bookings</h1>
          <p className="mt-1 text-muted-foreground">
            Online bookings (portal and website) and offline ones booked at the clinic, newest first. New bookings appear automatically.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <ClinicBookingButton />
          {bookingsQuery.dataUpdatedAt > 0 && (
            <span>Updated {dayjs(bookingsQuery.dataUpdatedAt).format('h:mm:ss A')}</span>
          )}
          <Button
            variant="outline"
            size="sm"
            loading={bookingsQuery.isFetching}
            icon={<RefreshCwIcon />}
            onClick={() => bookingsQuery.refetch()}
          >
            Refresh
          </Button>
        </div>
      </div>

      <WebsiteWarning message={data?.websiteError} />

      <BookingFilters filters={filters} onChange={updateFilters} />

      {bookingsQuery.isError ? (
        <div className="flex h-40 items-center justify-center rounded-lg border text-sm text-destructive">
          {bookingsQuery.error.message}
        </div>
      ) : (
        <>
          {data && <div className="text-sm text-muted-foreground">{data.pagination.total} bookings</div>}
          <BookingList
            bookings={data?.data}
            isLoading={bookingsQuery.isPending}
            highlightKeys={arrivedKeys}
            emptyMessage="No bookings match these filters"
          />
          {data && data.pagination.totalPages > 1 && (
            <TablePagination
              page={filters.page}
              onPageChange={(nextPage) => updateFilters({ page: nextPage })}
              pageSize={filters.pageSize}
              onPageSizeChange={(nextSize) => updateFilters({ pageSize: nextSize, page: 1 })}
              totalPages={data.pagination.totalPages}
            />
          )}
        </>
      )}
    </div>
  )
}
