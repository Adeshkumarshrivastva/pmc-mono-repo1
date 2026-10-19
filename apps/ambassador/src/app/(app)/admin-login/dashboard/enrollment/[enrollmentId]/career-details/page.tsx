'use client'
import { Separator } from '@/components/ui/separator'
import CareerDetails from '../_components/career-details'
import { useDataContext } from '../_components/data-provider'

export default function CareerDetailsPage() {
  const enrollmentData = useDataContext()
  return (
    <div className="space-y-6">
      <div>
        <div className="text-lg font-medium">Career</div>
        <div className="text-sm text-muted-foreground">
          Career of the Ambassador applicant
        </div>
      </div>
      <Separator />
      <CareerDetails data={enrollmentData} />
    </div>
  )
}
