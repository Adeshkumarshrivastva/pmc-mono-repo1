import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { getDailyReports } from '../reports.actions'
import { lexicalToPlainText, renderSafe } from '@/lib/utils'

export default async function Reports() {
  const reports = await getDailyReports()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">My Daily Reports</h1>
        <span className="text-sm text-muted-foreground">{reports.length} total</span>
      </div>

      {reports.length > 0 ? (
        <div className="space-y-4">
          {reports.map((report) => {
            const task = report.task && typeof report.task === 'object' ? report.task : null

            return (
              <Card key={report.id}>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <CardTitle className="text-base">
                      {new Date(String(report.date)).toLocaleDateString('en-IN', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </CardTitle>
                    <Badge variant={report.status === 'submitted' ? 'default' : 'outline'}>
                      {String(report.status)}
                    </Badge>
                  </div>
                  {task && 'title' in task && renderSafe(task.title) && (
                    <CardDescription className="mt-1">
                      Task: <span className="font-medium text-foreground">{renderSafe(task.title)}</span>
                    </CardDescription>
                  )}
                </CardHeader>

                <CardContent className="space-y-3 text-sm">
                  <div className="flex flex-wrap gap-x-6 gap-y-1">
                    {report.personName && (
                      <div>
                        <span className="font-medium">Person Met:</span>{' '}
                        {String(report.personName)}
                      </div>
                    )}
                    {report.personMobile && (
                      <div>
                        <span className="font-medium">Mobile:</span>{' '}
                        {String(report.personMobile)}
                      </div>
                    )}
                    {report.personEmail && (
                      <div>
                        <span className="font-medium">Email:</span>{' '}
                        {String(report.personEmail)}
                      </div>
                    )}
                  </div>

                  {lexicalToPlainText(report.description) && (
                    <p className="text-muted-foreground">{lexicalToPlainText(report.description)}</p>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>No Reports Yet</CardTitle>
            <CardDescription>Your daily updates will appear here once you submit them.</CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  )
}
