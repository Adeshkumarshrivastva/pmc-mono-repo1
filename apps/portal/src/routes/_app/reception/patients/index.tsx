import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useDebounce } from 'use-debounce'
import { z } from 'zod'
import { PlusIcon, SearchIcon, UsersIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { TableSkeleton } from '@/components/ui/table-skeleton'
import { TablePagination } from '@/components/ui/table-pagination'
import { billingApi, billingKeys, formatDay, formatINR, GENDER_LABELS, initialsFor } from '../-lib/billing'
import { BackLink, EmptyState, PageTitle } from '../-components/page-bits'
import { PatientFormDialog } from '../-components/patient-form-dialog'

export const Route = createFileRoute('/_app/reception/patients/')({
  validateSearch: z.object({ new: z.boolean().optional() }),
  component: PatientManagementPage,
})

type StatusTab = 'ALL' | 'ACTIVE' | 'INACTIVE'

function PatientManagementPage() {
  const navigate = useNavigate()
  const { new: openNew } = Route.useSearch()
  const [search, setSearch] = useState('')
  const [debounced] = useDebounce(search.trim(), 300)
  const [status, setStatus] = useState<StatusTab>('ACTIVE')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const params = { search: debounced, status: status === 'ALL' ? undefined : status, page, pageSize }
  const patientsQuery = useQuery({
    queryKey: billingKeys.patients(params),
    queryFn: () => billingApi.patients(params),
    placeholderData: keepPreviousData,
  })
  const data = patientsQuery.data

  const closeRegister = () => navigate({ to: '/reception/patients', search: {}, replace: true })

  return (
    <div className="flex h-full w-full flex-col space-y-6">
      <BackLink to="/reception/dashboard" label="Back to Dashboard" />
      <PageTitle
        icon={UsersIcon}
        title="Patient Management"
        description="The clinic's patient register — every walk-in, with their bills, prescriptions and bookings."
        actions={
          <Button icon={<PlusIcon />} onClick={() => navigate({ to: '/reception/patients', search: { new: true } })}>
            Register patient
          </Button>
        }
      />

      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative md:w-80">
          <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
            placeholder="Search name, phone, PAT number…"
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
            <TabsTrigger value="ACTIVE">
              Active {data && <span className="text-xs text-muted-foreground">{data.counts.active}</span>}
            </TabsTrigger>
            <TabsTrigger value="INACTIVE">
              Inactive {data && <span className="text-xs text-muted-foreground">{data.counts.inactive}</span>}
            </TabsTrigger>
            <TabsTrigger value="ALL">
              All {data && <span className="text-xs text-muted-foreground">{data.counts.all}</span>}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {patientsQuery.isError ? (
        <EmptyState>{patientsQuery.error.message}</EmptyState>
      ) : !data ? (
        <TableSkeleton rows={8} columns={6} />
      ) : data.data.length === 0 ? (
        <EmptyState>{debounced ? 'No patients match that search.' : 'No patients registered yet.'}</EmptyState>
      ) : (
        <>
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Age / Gender</TableHead>
                  <TableHead>Registered</TableHead>
                  <TableHead>Visits</TableHead>
                  <TableHead>Billed</TableHead>
                  <TableHead>Dues</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((patient) => (
                  <TableRow
                    key={patient.id}
                    tabIndex={0}
                    className="cursor-pointer"
                    onClick={() =>
                      navigate({ to: '/reception/patients/$patientId', params: { patientId: patient.id } })
                    }
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        navigate({ to: '/reception/patients/$patientId', params: { patientId: patient.id } })
                      }
                    }}
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                          {initialsFor(patient.name)}
                        </span>
                        <div>
                          <div className="font-medium">{patient.name}</div>
                          <div className="text-xs text-muted-foreground">{patient.code}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>{patient.phone || '—'}</div>
                      {patient.email && <div className="text-xs text-muted-foreground">{patient.email}</div>}
                    </TableCell>
                    <TableCell>
                      {patient.age ?? '—'}
                      {patient.gender && (
                        <span className="text-muted-foreground"> · {GENDER_LABELS[patient.gender]}</span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{formatDay(patient.registeredOn)}</TableCell>
                    <TableCell>
                      {patient.stats.billCount}
                      {patient.stats.lastVisit && (
                        <div className="text-xs text-muted-foreground">last {formatDay(patient.stats.lastVisit)}</div>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{formatINR(patient.stats.totalBilled)}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {patient.stats.dues > 0 ? (
                        <span className="font-medium text-amber-700">{formatINR(patient.stats.dues)}</span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={patient.status === 'ACTIVE' ? 'outline' : 'destructive'}>
                        {patient.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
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

      <PatientFormDialog
        open={Boolean(openNew)}
        onClose={closeRegister}
        onSaved={(patient) => navigate({ to: '/reception/patients/$patientId', params: { patientId: patient.id } })}
      />
    </div>
  )
}
