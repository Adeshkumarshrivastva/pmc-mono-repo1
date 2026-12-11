import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { Fragment, useState } from 'react'
import { CalendarDaysIcon, ChevronDownIcon, ChevronRightIcon } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { TableSkeleton } from '@/components/ui/table-skeleton'
import dayjs from '@/lib/dayjs'
import { billingApi, billingKeys, formatDay, formatINR } from './-lib/billing'
import { BackLink, EmptyState, PageTitle, StatTile } from './-components/page-bits'
import { BillStatusBadge } from './-components/bill-status-badge'

export const Route = createFileRoute('/_app/reception/day-log')({
  component: DayLogPage,
})

function DayLogPage() {
  const [days, setDays] = useState(30)
  const [open, setOpen] = useState<Set<string>>(new Set())
  const logQuery = useQuery({ queryKey: billingKeys.dayLog(days), queryFn: () => billingApi.dayLog(days) })
  const data = logQuery.data

  const toggle = (date: string) =>
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(date)) next.delete(date)
      else next.add(date)
      return next
    })

  return (
    <div className="flex h-full w-full flex-col space-y-6">
      <BackLink to="/reception/dashboard" label="Back to Dashboard" />
      <PageTitle
        icon={CalendarDaysIcon}
        title="Day log"
        description="Every day at a glance — bills raised, money collected and patients registered."
        actions={
          <Select value={String(days)} onValueChange={(value) => setDays(Number(value))}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[7, 30, 90, 365].map((value) => (
                <SelectItem key={value} value={String(value)}>
                  Last {value} days
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Active days" value={data?.totals.activeDays} />
        <StatTile
          label="Bills raised"
          value={data?.totals.bills}
          foot={data ? `${formatINR(data.totals.billed)} billed` : undefined}
        />
        <StatTile label="Collected" value={data ? formatINR(data.totals.collected) : undefined} tone="success" />
        <StatTile label="Patients added" value={data?.totals.patientsAdded} />
      </div>

      {logQuery.isError ? (
        <EmptyState>{logQuery.error.message}</EmptyState>
      ) : !data ? (
        <TableSkeleton rows={8} columns={6} />
      ) : data.days.length === 0 ? (
        <EmptyState>No activity in this period.</EmptyState>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Bills</TableHead>
                <TableHead>Billed</TableHead>
                <TableHead>Collected</TableHead>
                <TableHead>Dues</TableHead>
                <TableHead>Patients added</TableHead>
                <TableHead className="w-8" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.days.map((day) => {
                const isOpen = open.has(day.date)
                return (
                  <Fragment key={day.date}>
                    <TableRow className="cursor-pointer" onClick={() => toggle(day.date)}>
                      <TableCell>
                        <div className="font-medium">{formatDay(day.date)}</div>
                        <div className="text-xs text-muted-foreground">{dayjs(day.date).format('dddd')}</div>
                      </TableCell>
                      <TableCell className="font-medium">{day.bills.length}</TableCell>
                      <TableCell>{formatINR(day.billed)}</TableCell>
                      <TableCell>{formatINR(day.collected)}</TableCell>
                      <TableCell>
                        {day.dues > 0 ? <span className="font-medium text-amber-700">{formatINR(day.dues)}</span> : '—'}
                      </TableCell>
                      <TableCell>{day.patients.length || '—'}</TableCell>
                      <TableCell>
                        {isOpen ? <ChevronDownIcon className="h-4 w-4" /> : <ChevronRightIcon className="h-4 w-4" />}
                      </TableCell>
                    </TableRow>
                    {isOpen && (
                      <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableCell colSpan={7}>
                          <div className="grid grid-cols-1 gap-6 py-2 md:grid-cols-2">
                            <div>
                              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                Bills ({day.bills.length})
                              </h4>
                              {day.bills.length === 0 ? (
                                <p className="text-sm text-muted-foreground">No bills raised this day.</p>
                              ) : (
                                <ul className="space-y-2">
                                  {day.bills.map((bill) => (
                                    <li key={bill.id} className="flex items-center gap-3 text-sm">
                                      <Link
                                        to="/reception/billing/$billId"
                                        params={{ billId: bill.id }}
                                        className="font-medium text-primary hover:underline"
                                      >
                                        {bill.number}
                                      </Link>
                                      <span className="truncate">{bill.patientName}</span>
                                      <BillStatusBadge status={bill.status} />
                                      <strong className="ml-auto">{formatINR(bill.amount)}</strong>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                            <div>
                              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                Patients registered ({day.patients.length})
                              </h4>
                              {day.patients.length === 0 ? (
                                <p className="text-sm text-muted-foreground">No new patients this day.</p>
                              ) : (
                                <ul className="space-y-2">
                                  {day.patients.map((patient) => (
                                    <li key={patient.id} className="text-sm">
                                      <Link
                                        to="/reception/patients/$patientId"
                                        params={{ patientId: patient.id }}
                                        className="hover:underline"
                                      >
                                        {patient.name}
                                      </Link>{' '}
                                      <span className="text-xs text-muted-foreground">{patient.code}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
