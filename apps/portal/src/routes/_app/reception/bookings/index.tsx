import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CATEGORIES, CATEGORY_CONFIG, deskKeys, fetchDeskSummary } from '../-lib/desk'
import { WebsiteWarning } from '../-components/website-warning'
import { ClinicBookingButton } from '../-components/clinic-booking-dialog'

export const Route = createFileRoute('/_app/reception/bookings/')({
  component: ReceptionManageBookings,
})

function ReceptionManageBookings() {
  const summaryQuery = useQuery({
    queryKey: deskKeys.summary(),
    queryFn: fetchDeskSummary,
    refetchInterval: 60_000,
  })
  const counts = summaryQuery.data?.byCategory

  return (
    <div className="flex h-full w-full flex-col space-y-6">
      <Link
        to="/reception/dashboard"
        className="inline-flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Manage Bookings</h1>
          <p className="mt-1 text-muted-foreground">
            Online (portal & website) and offline (booked at the clinic) — choose a session type to follow up with
            patients and schedule their sessions
          </p>
          {summaryQuery.data && (
            <p className="mt-2 text-sm">
              <span className="font-semibold">{summaryQuery.data.totals.online}</span> online ·{' '}
              <span className="font-semibold">{summaryQuery.data.totals.offline}</span> offline
            </p>
          )}
        </div>
        <ClinicBookingButton />
      </div>

      <WebsiteWarning message={summaryQuery.data?.websiteError} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {CATEGORIES.map((category) => {
          const { label, description, icon: Icon, slug } = CATEGORY_CONFIG[category]
          const count = counts?.[category]
          return (
            <Link
              key={category}
              to="/reception/bookings/$category"
              params={{ category: slug }}
              className="block rounded-xl focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <Card className="h-full transition-colors hover:bg-accent">
                <CardHeader>
                  <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle className="text-xl">{label}</CardTitle>
                  <CardDescription>{description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-6 text-sm">
                    <Stat label="Total" value={count?.total} />
                    <Stat label="Open" value={count?.open} />
                    <Stat label="Follow-ups due" value={count?.due} highlight={(count?.due ?? 0) > 0} />
                  </div>
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

function Stat({ label, value, highlight }: { label: string; value: number | undefined; highlight?: boolean }) {
  return (
    <div>
      <div className={highlight ? 'text-2xl font-bold text-red-600' : 'text-2xl font-bold'}>{value ?? '–'}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  )
}
