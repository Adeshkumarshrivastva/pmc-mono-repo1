import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { getAssignedTasks } from './tasks.actions'
import { CalendarDays, FileText, ClipboardList } from 'lucide-react'
import { lexicalToPlainText, renderSafe } from '@/lib/utils'

function StatusBadge({ status }: { status?: string | null }) {
  if (!status) return null
  const variants: Record<string, 'default' | 'secondary' | 'outline'> = {
    completed: 'default',
    'in-progress': 'secondary',
    pending: 'outline',
  }
  return (
    <Badge variant={variants[status] ?? 'outline'} className="capitalize">
      {status}
    </Badge>
  )
}

export default async function AllTasks() {
  const tasks = await getAssignedTasks()

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold">My Tasks</h1>
        <Badge variant="secondary">{tasks.length}</Badge>
      </div>

      {tasks.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {tasks.map((task) => (
            <Card key={task.id} className="flex flex-col">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-lg leading-snug">{renderSafe(task.title)}</CardTitle>
                  <StatusBadge status={String(task.status ?? '')} />
                </div>
              </CardHeader>

              <CardContent className="flex flex-1 flex-col gap-4 text-sm">
                {/* Due Date */}
                {task.dueDate && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <CalendarDays className="size-4 shrink-0" />
                    <span>
                      Due:{' '}
                      {new Date(String(task.dueDate)).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                )}

                {/* Description */}
                {lexicalToPlainText(task.description) && (
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <FileText className="size-4 shrink-0" />
                      <span className="font-medium">Description</span>
                    </div>
                    <p className="rounded-md bg-muted px-3 py-2 leading-relaxed text-foreground whitespace-pre-wrap">
                      {lexicalToPlainText(task.description)}
                    </p>
                  </div>
                )}

                {/* No description placeholder */}
                {!lexicalToPlainText(task.description) && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <ClipboardList className="size-4 shrink-0" />
                    <span>No description provided</span>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>No Tasks Yet</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Your assigned tasks will appear here once an admin assigns them to you.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
