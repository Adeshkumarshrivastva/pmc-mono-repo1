'use client'

import { trpc } from '@/client/trpc/client'
import { EnrollmentDataTable } from './_components/enrollment-data-table'
import { Spinner } from '@/components/ui/spinner'
import { match } from 'ts-pattern'
import { enrollmentsColumns } from './_components/enrollment-columns'
import { useState } from 'react'
import { EnrollmentsType } from '@/types/enrollment-schema'

type StatusFilter = 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'

const STATUS_TABS: { label: string; value: StatusFilter }[] = [
  { label: 'All', value: 'ALL' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Approved', value: 'APPROVED' },
  { label: 'Rejected', value: 'REJECTED' },
]

const tabStyles: Record<StatusFilter, string> = {
  ALL: 'text-gray-700 border-gray-300',
  PENDING: 'text-amber-700 border-amber-400',
  APPROVED: 'text-green-700 border-green-400',
  REJECTED: 'text-red-700 border-red-400',
}

export default function Enrollments() {
  const enrollmentForms = trpc.enrollment.getAllEnrollments.useQuery()
  const [activeFilter, setActiveFilter] = useState<StatusFilter>('ALL')

  const getFilteredData = (data: EnrollmentsType[]) => {
    if (activeFilter === 'ALL') return data
    return data.filter((e) => e.status === activeFilter)
  }

  const getCount = (data: EnrollmentsType[], status: StatusFilter) => {
    if (status === 'ALL') return data.length
    return data.filter((e) => e.status === status).length
  }

  return match(enrollmentForms)
    .with({ status: 'pending' }, () => (
      <div className="flex h-screen items-center justify-center">
        <Spinner />
      </div>
    ))
    .with({ status: 'error' }, () => (
      <div className="flex h-full items-center justify-center text-xl text-destructive">
        Error please try again
      </div>
    ))
    .with({ status: 'success', data: undefined }, () => (
      <div className="flex h-full items-center justify-center text-xl text-destructive">
        No enrollment data available
      </div>
    ))
    .with({ status: 'success' }, (result) => {
      const filtered = getFilteredData(result.data)
      return (
        <div className="min-w-0 flex-1">
          <div className="m-4 h-full overflow-auto">
            <div className="max-w-6xl space-y-4">
              <div>
                <h1 className="text-2xl font-bold">All Enrollments</h1>
                <p className="text-sm text-muted-foreground mt-1">
                  Review and manage ambassador applications
                </p>
              </div>

              {/* Status filter tabs */}
              <div className="flex gap-2 border-b pb-0">
                {STATUS_TABS.map((tab) => (
                  <button
                    key={tab.value}
                    onClick={() => setActiveFilter(tab.value)}
                    className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium border-b-2 transition-colors -mb-px ${
                      activeFilter === tab.value
                        ? `${tabStyles[tab.value]} border-current`
                        : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {tab.label}
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-xs font-semibold ${
                        activeFilter === tab.value
                          ? 'bg-current/10'
                          : 'bg-muted'
                      }`}
                    >
                      {getCount(result.data, tab.value)}
                    </span>
                  </button>
                ))}
              </div>

              <EnrollmentDataTable columns={enrollmentsColumns} data={filtered} />
            </div>
          </div>
        </div>
      )
    })
    .otherwise(() => null)
}
