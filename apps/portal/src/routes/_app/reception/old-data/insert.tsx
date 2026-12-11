import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { FilePlus2Icon } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { BackLink, PageTitle } from '../-components/page-bits'
import { OldRecordForm } from '../-components/old-record-form'

export const Route = createFileRoute('/_app/reception/old-data/insert')({
  component: InsertOldDataPage,
})

function InsertOldDataPage() {
  const navigate = useNavigate()

  return (
    <div className="flex h-full w-full flex-col space-y-6">
      <BackLink to="/reception/old-data" label="Back to Old data" />
      <PageTitle icon={FilePlus2Icon} title="Insert data" description="Nothing is mandatory — fill what you have." />

      <Card className="max-w-3xl">
        <CardContent className="pt-6">
          <OldRecordForm onSaved={() => navigate({ to: '/reception/old-data/records' })} />
        </CardContent>
      </Card>
    </div>
  )
}
