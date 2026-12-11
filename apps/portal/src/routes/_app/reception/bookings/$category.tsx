import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { ChevronLeft } from 'lucide-react'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { TablePagination } from '@/components/ui/table-pagination'
import { CATEGORY_CONFIG, categoryFromSlug, deskKeys, fetchDeskBookings, type ListFilters } from '../-lib/desk'
import { BookingList } from '../-components/booking-list'
import { BookingFilters } from '../-components/booking-filters'
import { WebsiteWarning } from '../-components/website-warning'

export const Route = createFileRoute('/_app/reception/bookings/$category')({
  beforeLoad: ({ params }) => {
    const category = categoryFromSlug(params.category)
    if (!category) {
      throw redirect({ to: '/reception/bookings' })
    }
    return { category }
  },
  component: CategoryBookingsPage,
})

type FollowUpTab = 'ALL' | 'OPEN' | 'NEW' | 'DUE' | 'CONTACTED' | 'FOLLOW_UP' | 'SCHEDULED' | 'NOT_REACHABLE' | 'CLOSED'

const FOLLOW_UP_TABS: { value: FollowUpTab; label: string }[] = [
  { value: 'OPEN', label: 'Open' },
  { value: 'NEW', label: 'New' },
  { value: 'DUE', label: 'Follow-up due' },
  { value: 'CONTACTED', label: 'Contacted' },
  { value: 'FOLLOW_UP', label: 'Follow-up' },
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'NOT_REACHABLE', label: 'Not reachable' },
  { value: 'CLOSED', label: 'Closed' },
  { value: 'ALL', label: 'All' },
]

function CategoryBookingsPage() {
  const { category } = Route.useRouteContext()
  const { label, description, icon: Icon } = CATEGORY_CONFIG[category]

  // Academy purchases are a completed, self-serve transaction, not a lead — there's nothing
  // to follow up on, so this category skips the New/Contacted/Scheduled… tabs entirely and
  // just lists every purchase.
  const hasFollowUp = category !== 'ACADEMY'

  const [tab, setTab] = useState<FollowUpTab>('OPEN')
  const [filters, setFilters] = useState<ListFilters>({ page: 1, pageSize: 20, period: 'all' })
  const updateFilters = useCallback((next: Partial<ListFilters>) => setFilters((prev) => ({ ...prev, ...next })), [])

  const queryFilters: ListFilters = {
    ...filters,
    category,
    followUp: hasFollowUp && tab !== 'ALL' ? tab : undefined,
  }
  const bookingsQuery = useQuery({
    queryKey: deskKeys.list(queryFilters),
    queryFn: () => fetchDeskBookings(queryFilters),
    refetchInterval: 60_000,
    placeholderData: keepPreviousData,
  })
  const data = bookingsQuery.data
  const tabCounts = data?.counts.byFollowUp

  return (
    <div className="flex h-full w-full flex-col space-y-6">
      <Link
        to="/reception/bookings"
        className="inline-flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" />
        Back to Manage Bookings
      </Link>

      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
          <Icon className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">{label}</h1>
          <p className="text-muted-foreground">{description}</p>
        </div>
      </div>

      <WebsiteWarning message={data?.websiteError} />

      {hasFollowUp && (
        <Tabs
          value={tab}
          onValueChange={(value) => {
            setTab(value as FollowUpTab)
            updateFilters({ page: 1 })
          }}
        >
          <div className="overflow-x-auto">
            <TabsList>
              {FOLLOW_UP_TABS.map((item) => (
                <TabsTrigger key={item.value} value={item.value} className="gap-1.5">
                  {item.label}
                  {tabCounts && (
                    <span
                      className={
                        item.value === 'DUE' && tabCounts.DUE > 0
                          ? 'rounded-full bg-red-600 px-1.5 text-[10px] text-white'
                          : 'text-xs text-muted-foreground'
                      }
                    >
                      {tabCounts[item.value]}
                    </span>
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
        </Tabs>
      )}

      <BookingFilters filters={filters} onChange={updateFilters} showCategory={false} />

      {bookingsQuery.isError ? (
        <div className="flex h-40 items-center justify-center rounded-lg border text-sm text-destructive">
          {bookingsQuery.error.message}
        </div>
      ) : (
        <>
          <BookingList
            bookings={data?.data}
            isLoading={bookingsQuery.isPending}
            emptyMessage={`No ${label.toLowerCase()} bookings here`}
            hideFollowUp={!hasFollowUp}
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
