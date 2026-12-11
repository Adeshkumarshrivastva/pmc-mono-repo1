import { createFileRoute, Link } from '@tanstack/react-router'
import { DatabaseIcon, EyeIcon, FilePlus2Icon } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { BackLink, PageTitle } from '../-components/page-bits'

export const Route = createFileRoute('/_app/reception/old-data/')({
  component: OldDataPage,
})

function OldDataPage() {
  return (
    <div className="flex h-full w-full flex-col space-y-6">
      <BackLink to="/reception/dashboard" label="Back to Dashboard" />
      <PageTitle icon={DatabaseIcon} title="Old data" description="Keep the clinic's earlier patient records here." />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Link to="/reception/old-data/insert">
          <Card className="h-full transition-colors hover:border-primary">
            <CardContent className="flex items-center gap-4 pt-6">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <FilePlus2Icon className="h-7 w-7 text-primary" />
              </div>
              <div>
                <div className="text-xl font-semibold">Insert data</div>
                <div className="text-sm text-muted-foreground">Add a new old record.</div>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link to="/reception/old-data/records">
          <Card className="h-full transition-colors hover:border-primary">
            <CardContent className="flex items-center gap-4 pt-6">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <EyeIcon className="h-7 w-7 text-primary" />
              </div>
              <div>
                <div className="text-xl font-semibold">See data</div>
                <div className="text-sm text-muted-foreground">View the records and edit them.</div>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  )
}
