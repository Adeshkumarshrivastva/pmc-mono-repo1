'use client'

import { PatientsDataTable } from '@/app/(app)/ambassador/dashboard/patients/_components/patient-data-table'
import { patientsColumns } from '../_components/patient-columns'
import { trpc } from '@/client/trpc/client'
import { Spinner } from '@/components/ui/spinner'
import { match } from 'ts-pattern'

export default function Patients() {
  const getAllPatientsQuery = trpc.ambassador.getAllPatients.useQuery()

  return match(getAllPatientsQuery)
    .with({ status: 'pending' }, () => (
      <div className="flex h-screen items-center justify-center">
        <Spinner />
      </div>
    ))
    .with({ status: 'error' }, () => (
      <div className="flex h-full items-center justify-center text-destructive">
        Error please try again
      </div>
    ))
    .with({ status: 'success', data: undefined }, () => (
      <div className="flex h-full items-center justify-center text-destructive">
        No enrollment data available
      </div>
    ))
    .with({ status: 'success' }, (result) => (
      <div className="m-4 max-h-full">
        <PatientsDataTable columns={patientsColumns} data={result.data} />
      </div>
    ))
    .otherwise(() => null)
}
