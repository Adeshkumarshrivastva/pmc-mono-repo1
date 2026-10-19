'use client'
import { Separator } from '@/components/ui/separator'
import { useDataContext } from '../_components/data-provider'
import Identity from '../_components/identity'

export default function IdentityPage() {
  const enrollmentData = useDataContext()
  return (
    <div className="space-y-6">
      <div>
        <div className="text-lg font-medium">Identity</div>
        <div className="text-sm text-muted-foreground">
          Identity of the Ambassador applicant
        </div>
      </div>
      <Separator />
      <Identity data={enrollmentData} />
    </div>
  )
}
