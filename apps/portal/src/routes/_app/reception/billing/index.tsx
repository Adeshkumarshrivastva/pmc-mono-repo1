import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useDebounce } from 'use-debounce'
import { toast } from 'sonner'
import { DownloadIcon, MessageCircleIcon, PencilIcon, PlusIcon, ReceiptIcon, SearchIcon, Trash2Icon } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { TableSkeleton } from '@/components/ui/table-skeleton'
import { TablePagination } from '@/components/ui/table-pagination'
import {
  billingApi,
  billingKeys,
  downloadCsv,
  dueReminderMessage,
  formatDay,
  formatINR,
  METHOD_LABELS,
  whatsAppLink,
  type Bill,
} from '../-lib/billing'
import { BackLink, EmptyState, PageTitle, StatTile } from '../-components/page-bits'
import { BillStatusBadge } from '../-components/bill-status-badge'
import { RecordPaymentDialog } from '../-components/record-payment-dialog'
import { DeleteBillDialog, EditBillDialog } from '../-components/bill-actions'

export const Route = createFileRoute('/_app/reception/billing/')({
  component: BillsPage,
})

type StatusTab = 'ALL' | 'PENDING' | 'PAID'

function BillsPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [debounced] = useDebounce(search.trim(), 300)
  const [status, setStatus] = useState<StatusTab>('ALL')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [paying, setPaying] = useState<Bill | null>(null)
  const [editing, setEditing] = useState<Bill | null>(null)
  const [deleting, setDeleting] = useState<Bill | null>(null)
  const [exporting, setExporting] = useState(false)

  const params = { search: debounced, status: status === 'ALL' ? undefined : status, page, pageSize }
  const billsQuery = useQuery({
    queryKey: billingKeys.bills(params),
    queryFn: () => billingApi.bills(params),
    placeholderData: keepPreviousData,
  })
  const profileQuery = useQuery({ queryKey: billingKeys.profile(), queryFn: billingApi.profile })
  const data = billsQuery.data
  const clinicName = profileQuery.data?.name ?? 'Positive Mind Care'

  const exportCsv = async () => {
    setExporting(true)
    try {
      const rows: Bill[] = []
      for (let next = 1; next <= 50; next++) {
        const result = await billingApi.bills({ ...params, page: next, pageSize: 100 })
        rows.push(...result.data)
        if (next >= result.pagination.totalPages) break
      }
      downloadCsv(
        `bills-${status.toLowerCase()}.csv`,
        ['Bill', 'Patient', 'Phone', 'Date', 'Doctor', 'Status', 'Mode', 'Amount', 'Paid', 'Due'],
        rows.map((bill) => [
          bill.number,
          bill.patientName,
          bill.patientPhone,
          formatDay(bill.billDate),
          bill.doctor,
          bill.status === 'PAID' ? 'Paid' : 'Pending',
          METHOD_LABELS[bill.paymentMode],
          bill.amount,
          bill.paidAmount,
          bill.amount - bill.paidAmount,
        ]),
      )
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not export bills')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="flex h-full w-full flex-col space-y-6">
      <BackLink to="/reception/dashboard" label="Back to Dashboard" />
      <PageTitle
        icon={ReceiptIcon}
        title="Bills"
        description="Every patient bill, its dues, and the payments collected."
        actions={
          <>
            <Button
              variant="outline"
              icon={<DownloadIcon />}
              loading={exporting}
              disabled={exporting}
              onClick={exportCsv}
            >
              Export CSV
            </Button>
            <Button icon={<PlusIcon />} onClick={() => navigate({ to: '/reception/billing/new', search: {} })}>
              New bill
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Total bills" value={data?.stats.totalBills} foot="All time" />
        <StatTile label="Collected" value={data ? formatINR(data.stats.collected) : undefined} tone="success" />
        <StatTile
          label="Outstanding dues"
          value={data ? formatINR(data.stats.outstanding) : undefined}
          tone={data && data.stats.outstanding > 0 ? 'danger' : undefined}
          foot={data ? `${data.counts.PENDING} pending in this view` : undefined}
        />
        <StatTile label="Total billed" value={data ? formatINR(data.stats.billed) : undefined} />
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative md:w-80">
          <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
            placeholder="Search bill number, patient, phone, doctor…"
            className="pl-8"
          />
        </div>
        <Tabs
          value={status}
          onValueChange={(value) => {
            setStatus(value as StatusTab)
            setPage(1)
          }}
        >
          <TabsList>
            {(['ALL', 'PENDING', 'PAID'] as const).map((value) => (
              <TabsTrigger key={value} value={value} className="gap-1.5">
                {value === 'ALL' ? 'All' : value === 'PENDING' ? 'Pending' : 'Paid'}
                {data && <span className="text-xs text-muted-foreground">{data.counts[value]}</span>}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {billsQuery.isError ? (
        <EmptyState>{billsQuery.error.message}</EmptyState>
      ) : !data ? (
        <TableSkeleton rows={8} columns={7} />
      ) : data.data.length === 0 ? (
        <EmptyState>
          {debounced || status !== 'ALL' ? 'No bills match this view.' : 'No bills yet — raise the first one.'}
        </EmptyState>
      ) : (
        <>
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Bill</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Doctor</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((bill) => {
                  const reminder =
                    bill.status === 'PENDING'
                      ? whatsAppLink(bill.patientPhone, dueReminderMessage(bill, clinicName))
                      : null
                  return (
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
                      <TableCell>
                        <Link
                          to="/reception/patients/$patientId"
                          params={{ patientId: bill.patientId }}
                          className="font-medium hover:underline"
                        >
                          {bill.patientName}
                        </Link>
                        <div className="text-xs text-muted-foreground">{bill.patientPhone || '—'}</div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{formatDay(bill.billDate)}</TableCell>
                      <TableCell>{bill.doctor || '—'}</TableCell>
                      <TableCell>
                        <BillStatusBadge status={bill.status} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <div className="font-medium">{formatINR(bill.amount)}</div>
                        {bill.status === 'PENDING' && (
                          <div className="text-xs text-amber-700">{formatINR(bill.amount - bill.paidAmount)} due</div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          {reminder && (
                            <a
                              href={reminder}
                              target="_blank"
                              rel="noreferrer"
                              title="Send WhatsApp reminder"
                              className={buttonVariants({ variant: 'ghost', size: 'icon' })}
                            >
                              <MessageCircleIcon />
                            </a>
                          )}
                          {bill.status === 'PENDING' && (
                            <Button size="sm" variant="outline" onClick={() => setPaying(bill)}>
                              Record payment
                            </Button>
                          )}
                          <Button size="icon" variant="ghost" title="Edit bill" onClick={() => setEditing(bill)}>
                            <PencilIcon />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Delete bill"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => setDeleting(bill)}
                          >
                            <Trash2Icon />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
          {data.pagination.totalPages > 1 && (
            <TablePagination
              page={page}
              onPageChange={setPage}
              pageSize={pageSize}
              onPageSizeChange={(size) => {
                setPageSize(size)
                setPage(1)
              }}
              totalPages={data.pagination.totalPages}
            />
          )}
        </>
      )}

      <RecordPaymentDialog bill={paying} onClose={() => setPaying(null)} />
      <EditBillDialog bill={editing} onClose={() => setEditing(null)} />
      <DeleteBillDialog bill={deleting} onClose={() => setDeleting(null)} />
    </div>
  )
}
