import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { DatabaseIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import dayjs from '@/lib/dayjs'
import { deskKeys, fetchDeskSummary } from './-lib/desk'
import { WebsiteWarning } from './-components/website-warning'
import { StatTile } from './-components/page-bits'
import { billingApi, billingKeys, formatINR, METHOD_LABELS, PAYMENT_METHODS } from './-lib/billing'

export const Route = createFileRoute('/_app/reception/dashboard')({
  component: ReceptionDashboard,
  loader: ({ context: { user } }) => {
    return { user }
  },
})

function ReceptionDashboard() {
  const { user } = Route.useLoaderData()
  const deskQuery = useQuery({ queryKey: deskKeys.summary(), queryFn: fetchDeskSummary, refetchInterval: 30_000 })
  const billingQuery = useQuery({
    queryKey: billingKeys.summary(),
    queryFn: billingApi.summary,
    refetchInterval: 30_000,
  })
  const desk = deskQuery.data
  const billing = billingQuery.data

  return (
    <div className="flex h-full w-full flex-col space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Welcome{user.name ? `, ${user.name}` : ''}</h1>
        <p className="mt-1 text-muted-foreground">{dayjs().format('dddd, D MMMM YYYY')} · Reception dashboard</p>
      </div>

      <div>
        <Button asChild size="lg">
          <Link to="/reception/old-data">
            <DatabaseIcon /> Old data
          </Link>
        </Button>
      </div>

      <WebsiteWarning message={desk?.websiteError} />
      {(deskQuery.isError || billingQuery.isError) && (
        <div className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive">
          {(deskQuery.error ?? billingQuery.error)?.message}
        </div>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Today at the counter</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatTile
            label="Collected today"
            value={billing ? formatINR(billing.today.collected) : undefined}
            tone="success"
            foot={
              billing
                ? PAYMENT_METHODS.filter((method) => billing.today.collectedByMethod[method] > 0)
                    .map((method) => `${METHOD_LABELS[method]} ${formatINR(billing.today.collectedByMethod[method])}`)
                    .join(' · ') || 'Nothing collected yet'
                : undefined
            }
          />
          <StatTile
            label="Patients in clinic"
            value={billing?.today.patientsInClinic}
            foot={billing ? `${billing.today.newPatients} new · ${billing.totalPatients} registered` : undefined}
          />
          <StatTile
            label="Bills today"
            value={billing?.today.bills}
            foot={billing ? `${formatINR(billing.today.billed)} billed` : undefined}
          />
          <StatTile
            label="Outstanding dues"
            value={billing ? formatINR(billing.outstanding) : undefined}
            tone={billing && billing.outstanding > 0 ? 'danger' : undefined}
            foot={billing ? `${billing.pendingBills} pending bills` : undefined}
          />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatTile label="New bookings (24h)" value={desk?.totals.newLast24h} tone="accent" />
          <StatTile label="Sessions today" value={desk?.totals.todaySessions} />
          <StatTile
            label="Follow-ups due"
            value={desk?.totals.followUpsDue}
            tone={(desk?.totals.followUpsDue ?? 0) > 0 ? 'danger' : undefined}
          />
          <StatTile
            label="Open bookings"
            value={desk?.totals.open}
            foot={desk ? `${desk.totals.online} online · ${desk.totals.offline} offline` : undefined}
          />
        </div>
      </section>
    </div>
  )
}
