'use client'

import { trpc } from '@/client/trpc/client'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { EnrollmentWithQuery } from '@/types/check-status-schema'
import { useParams } from 'next/navigation'
import { createContext, ReactNode, useContext } from 'react'
import invariant from 'tiny-invariant'
import { match } from 'ts-pattern'

const DataContext = createContext<EnrollmentWithQuery | null>(null)

export function useDataContext() {
  const context = useContext(DataContext)
  if (context === null) {
    throw new Error('useDataContext must be used within a DataProvider')
  }
  return context
}

type DataProviderProps = {
  children: ReactNode
}

export default function DataProvider({ children }: DataProviderProps) {
  const { enrollmentId } = useParams()
  invariant(enrollmentId, 'Expected enrollmentId to be defined')

  const fetchEnrollmentQuery = trpc.enrollment.fetchEnrollmentFormById.useQuery(
    {
      Id: enrollmentId.toString(),
    },
  )

  const renderContent = match(fetchEnrollmentQuery)
    .with({ status: 'pending' }, () => (
      <div className="flex h-screen items-center justify-center">
        <Spinner />
      </div>
    ))
    .with({ status: 'error' }, () => (
      <div className="flex h-screen items-center justify-center text-2xl font-bold text-red-500">
        Error occurred.
        <Button
          className="ml-2 underline"
          onClick={() => fetchEnrollmentQuery.refetch()}
        >
          Retry
        </Button>
      </div>
    ))
    .with({ status: 'success', data: undefined }, () => (
      <div className="flex h-screen items-center justify-center text-2xl font-bold text-gray-500">
        No enrollment data found for ID: {enrollmentId}
      </div>
    ))
    .with({ status: 'success' }, ({ data }) => (
      <DataContext.Provider value={data}>{children}</DataContext.Provider>
    ))
    .otherwise(() => (
      <div className="flex h-screen items-center justify-center text-2xl font-bold text-red-500">
        Unknown error occurred!
      </div>
    ))

  return <>{renderContent}</>
}
