'use client'

import { trpc } from '@/client/trpc/client'
import { Spinner } from '@/components/ui/spinner'
import { match } from 'ts-pattern'
import { PatientsDataTable } from './_components/patient-data-table'
import { patientColumns } from './_components/patient-columns'

export default function Patients() {
  const getPatientsQuery = trpc.ambassador.getPatients.useQuery()

  return match(getPatientsQuery)
    .returnType<React.ReactNode>()
    .with({ status: 'pending' }, () => (
      <div className="flex h-screen items-center justify-center">
        <Spinner />
      </div>
    ))
    .with({ status: 'error' }, () => (
      <div className="flex h-full items-center justify-center text-2xl font-bold text-red-500">
        Error please try again
      </div>
    ))
    .with({ status: 'success' }, ({ data }) => (
      <div className="m-4 max-h-full">
        {data?.patients.length ? (
          <PatientsDataTable columns={patientColumns} data={data.patients} />
        ) : (
          'No Patients found'
        )}
      </div>
    ))
    .otherwise(() => null)
}
