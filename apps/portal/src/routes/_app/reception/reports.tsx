import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { BarChart3Icon } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import dayjs from '@/lib/dayjs'
import { billingApi, billingKeys, CATEGORY_LABELS, formatINR, METHOD_LABELS, PAYMENT_METHODS } from './-lib/billing'
import { BackLink, EmptyState, PageTitle, StatTile } from './-components/page-bits'

export const Route = createFileRoute('/_app/reception/reports')({
  component: ReportsPage,
})

const FULL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function ReportsPage() {
  const currentYear = dayjs().year()
  const [year, setYear] = useState(currentYear)
  const reportsQuery = useQuery({ queryKey: billingKeys.reports(year), queryFn: () => billingApi.reports(year) })
  const data = reportsQuery.data

  const maxMonth = Math.max(1, ...(data?.monthlyBilled ?? []), ...(data?.monthlyCollected ?? []))
  const maxService = Math.max(1, ...(data?.topServices.map((service) => service.revenue) ?? []))
  // The current year reports the running month; a past year reports the whole year
  const isCurrentYear = year === currentYear
  const methodTotals = data ? (isCurrentYear ? data.collectedThisMonthByMethod : data.collectedInYearByMethod) : null
  const methodTotal = methodTotals ? PAYMENT_METHODS.reduce((sum, method) => sum + methodTotals[method], 0) : 0
  const noData = Boolean(data && !data.hasData)
  const NOT_PROVIDED = 'Not provided'

  return (
    <div className="flex h-full w-full flex-col space-y-6">
      <BackLink to="/reception/dashboard" label="Back to Dashboard" />
      <PageTitle
        icon={BarChart3Icon}
        title="Reports"
        description="A clear view of the money moving through the clinic."
        actions={
          <Select value={String(year)} onValueChange={(value) => setYear(Number(value))}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[0, 1, 2, 3].map((offset) => (
                <SelectItem key={offset} value={String(currentYear - offset)}>
                  {currentYear - offset}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      {reportsQuery.isError && <EmptyState>{reportsQuery.error.message}</EmptyState>}
      {noData && <EmptyState>No billing data was provided for {year}.</EmptyState>}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label={isCurrentYear ? `Collected in ${dayjs().format('MMMM')}` : `Collected in ${year}`}
          value={data ? (noData ? NOT_PROVIDED : formatINR(isCurrentYear ? data.collectedThisMonth : data.collectedInYear)) : undefined}
          tone={noData ? undefined : 'success'}
          foot={data && !noData ? `${data.paidCount} bills fully paid` : undefined}
        />
        <StatTile
          label="Outstanding dues"
          value={data ? (noData ? NOT_PROVIDED : formatINR(data.outstanding)) : undefined}
          tone={data && !noData && data.outstanding > 0 ? 'danger' : undefined}
          foot={data && !noData ? `${data.pendingCount} bills unsettled` : undefined}
        />
        <StatTile
          label="Patients billed"
          value={noData ? NOT_PROVIDED : data?.patientsBilled}
          foot={data && !noData ? `of ${data.totalPatients} registered` : undefined}
        />
        <StatTile
          label="Collection rate"
          value={data ? (noData ? NOT_PROVIDED : `${data.collectionRate.toFixed(1)}%`) : undefined}
          foot={noData ? undefined : `collected vs. billed in ${year}`}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Billing overview</CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-4">
              <span>Jan–Dec {year}</span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-primary" /> Billed
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Collected
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            {noData ? (
              <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
                {NOT_PROVIDED} for {year}
              </div>
            ) : data ? (
              <div className="flex h-64 items-end gap-2 border-b">
                {MONTHS.map((month, index) => (
                  <div
                    key={month}
                    className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1 rounded-t hover:bg-muted/60"
                  >
                    {/* Hovering anywhere in the month's column shows its figures */}
                    <div
                      className={cn(
                        'pointer-events-none absolute top-0 z-10 hidden w-44 rounded-md border bg-popover p-2.5 text-xs shadow-md group-hover:block',
                        index < 2 ? 'left-0' : index > 9 ? 'right-0' : 'left-1/2 -translate-x-1/2',
                      )}
                    >
                      <div className="mb-1.5 font-semibold">
                        {FULL_MONTHS[index]} {year}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-sm bg-primary" /> Billed
                        </span>
                        <strong>{formatINR(data.monthlyBilled[index])}</strong>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-sm bg-emerald-500" /> Collected
                        </span>
                        <strong>{formatINR(data.monthlyCollected[index])}</strong>
                      </div>
                    </div>
                    <div className="flex h-full w-full items-end justify-center gap-0.5">
                      <div
                        className="w-1/2 max-w-4 rounded-t bg-primary"
                        style={{ height: `${(data.monthlyBilled[index] / maxMonth) * 100}%`, minHeight: 2 }}
                      />
                      <div
                        className="w-1/2 max-w-4 rounded-t bg-emerald-500"
                        style={{ height: `${(data.monthlyCollected[index] / maxMonth) * 100}%`, minHeight: 2 }}
                      />
                    </div>
                    <span className="text-[10px] text-muted-foreground">{month}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-64 animate-pulse rounded-md bg-muted" />
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Top services</CardTitle>
              <CardDescription>By revenue, {year}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {data && data.topServices.length === 0 && <EmptyState>{NOT_PROVIDED} for {year}</EmptyState>}
              {data?.topServices.map((service) => (
                <div key={service.name} className="space-y-1">
                  <div className="flex justify-between gap-2 text-sm">
                    <span className="truncate font-medium" title={service.name}>
                      {service.name}
                    </span>
                    <span>{formatINR(service.revenue)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted">
                    <div
                      className="h-2 rounded-full bg-primary"
                      style={{ width: `${(service.revenue / maxService) * 100}%` }}
                    />
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {CATEGORY_LABELS[service.category as keyof typeof CATEGORY_LABELS] ?? service.category} ·{' '}
                    {service.quantity} billed
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{isCurrentYear ? 'This month by method' : `${year} by method`}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {PAYMENT_METHODS.map((method) => (
                <div key={method} className="flex justify-between">
                  <span>{METHOD_LABELS[method]}</span>
                  <strong>{methodTotals ? (noData ? '—' : formatINR(methodTotals[method])) : '–'}</strong>
                </div>
              ))}
              <div className="flex justify-between border-t pt-2">
                <span>Total</span>
                <strong>{data ? (noData ? '—' : formatINR(methodTotal)) : '–'}</strong>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
