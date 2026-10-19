'use client'

import { trpc } from '@/client/trpc/client'
import { EnrollmentDataTable } from '../_components/enrollment-data-table'
import { Spinner } from '@/components/ui/spinner'
import { match } from 'ts-pattern'
import { enrollmentsColumns } from '../_components/enrollment-columns'

export default function Ambassadors() {
  const ambassadors = trpc.enrollment.getApprovedAmbassadors.useQuery()

  return match(ambassadors)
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
        No ambassadors available
      </div>
    ))
    .with({ status: 'success' }, (result) => (
      <div className="min-w-0 flex-1">
        <div className="m-4 h-full overflow-auto">
          <div className="max-w-6xl">
            <h1 className="text-2xl font-bold mb-4">Approved Ambassadors</h1>
            <EnrollmentDataTable
              columns={enrollmentsColumns}
              data={result.data}
            />
          </div>
        </div>
      </div>
    ))
    .otherwise(() => null)
}
