'use client'

import { trpc } from '@/client/trpc/client'
import { Spinner } from '@/components/ui/spinner'
import { match } from 'ts-pattern'

export default function AllAmbassadors() {
  const ambassadorsQuery = trpc.enrollment.getApprovedAmbassadors.useQuery()

  return (
    <div className="container mx-auto py-12 px-4">
      <h1 className="text-3xl font-bold mb-8 text-center">All Ambassadors</h1>
      
      {match(ambassadorsQuery)
        .with({ status: 'pending' }, () => (
          <div className="flex justify-center py-12">
            <Spinner />
          </div>
        ))
        .with({ status: 'error' }, (error) => (
          <div className="text-center text-red-500 py-12">
            Error loading ambassadors: {error.error.message}
          </div>
        ))
        .with({ status: 'success', data: [] }, () => (
          <div className="text-center py-12 text-muted-foreground">
            No ambassadors yet!
          </div>
        ))
        .with({ status: 'success' }, ({ data }) => (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.map((ambassador) => (
              <div
                key={ambassador.id}
                className="border-b-2 border-gray-200 pb-4 hover:border-primary transition-colors"
              >
                <h2 className="text-xl font-semibold mb-2">
                  {ambassador.name}
                </h2>
                <p className="text-muted-foreground mb-1">
                  📧 {ambassador.email}
                </p>
                <p className="text-muted-foreground mb-1">
                  📱 {ambassador.mobileNumber}
                </p>
                <p className="text-muted-foreground mb-1">
                  🎓 {ambassador.designation}
                </p>
                <p className="text-muted-foreground mb-1">
                  📚 Education: {ambassador.educationalQualification}
                </p>
                <p className="text-muted-foreground">
                  💼 Profession: {ambassador.currentProfession}
                </p>
              </div>
            ))}
          </div>
        ))
        .otherwise(() => null)}
    </div>
  )
}
