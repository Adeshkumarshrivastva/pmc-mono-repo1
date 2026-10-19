'use client'

import { Separator } from '@/components/ui/separator'
import { useDataContext } from './_components/data-provider'
import Profile from './_components/profile'

export default function EnrollmentIdPage() {
  const enrollmentData = useDataContext()
  return (
    <div className="space-y-6">
      <div>
        <div className="text-lg font-medium">Profile</div>
        <div className="text-sm text-muted-foreground">
          Profile of the Ambassador applicant
        </div>
      </div>
      <Separator />
      <Profile data={enrollmentData} />
    </div>
  )
}
