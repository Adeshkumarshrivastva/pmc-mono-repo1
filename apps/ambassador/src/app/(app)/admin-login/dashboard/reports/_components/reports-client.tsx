'use client'

import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { lexicalToPlainText, renderSafe } from '@/lib/utils'

export type TaskReport = {
  id: string
  title: object | string | null
  ambassadorName?: string | null
  ambassadorEmail: string
  dueDate?: string | null
  description?: object | string | null
}

export type TaskRef = { id: string; title: string }

export type DailyUpdateReport = {
  id: string
  ambassadorEmail: string
  date: string
  personName: string
  personMobile: string
  personEmail?: string | null
  description: object | string | null
  status: string
  task?: TaskRef | string | null
}

type Props = {
  tasks: TaskReport[]
  dailyUpdates: DailyUpdateReport[]
}

function DetailRow({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null
  return (
    <>
      <span className="font-medium text-muted-foreground">{label}</span>
      <span className="break-words">{value}</span>
    </>
  )
}

export default function ReportsClient({ tasks, dailyUpdates }: Props) {
  const [viewTask, setViewTask] = useState<TaskReport | null>(null)
  const [viewUpdate, setViewUpdate] = useState<DailyUpdateReport | null>(null)

  const fmtDate = (d: string, opts?: Intl.DateTimeFormatOptions) =>
    new Date(d).toLocaleDateString('en-IN', opts ?? { day: 'numeric', month: 'short', year: 'numeric' })

  return (
    <div className="m-4 space-y-10">
      <h1 className="text-2xl font-bold">Ambassador Reports</h1>

      {/* ── TABLE 1: Task Reports ── */}
      <section className="space-y-3">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-semibold">Task Reports</h2>
          <Badge variant="secondary">{tasks.length}</Badge>
        </div>

        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/60">
                <th className="px-4 py-3 text-left font-medium">#</th>
                <th className="px-4 py-3 text-left font-medium">Ambassador Name</th>
                <th className="px-4 py-3 text-left font-medium">Email</th>
                <th className="px-4 py-3 text-left font-medium">Task Title</th>
                <th className="px-4 py-3 text-left font-medium">Due Date</th>
                <th className="px-4 py-3 text-left font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {tasks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                    No tasks assigned yet
                  </td>
                </tr>
              ) : (
                tasks.map((task, i) => (
                  <tr key={task.id} className="hover:bg-muted/40 transition-colors">
                    <td className="px-4 py-3 text-muted-foreground">{i + 1}</td>
                    <td className="px-4 py-3 font-medium">{task.ambassadorName ?? '—'}</td>
                    <td className="px-4 py-3 text-muted-foreground">{task.ambassadorEmail}</td>
                    <td className="px-4 py-3">{renderSafe(task.title)}</td>
                    <td className="px-4 py-3">
                      {task.dueDate ? fmtDate(task.dueDate) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <Button size="sm" variant="outline" onClick={() => setViewTask(task)}>
                        View
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── TABLE 2: Daily Update Reports ── */}
      <section className="space-y-3">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-semibold">Daily Update Reports</h2>
          <Badge variant="secondary">{dailyUpdates.length}</Badge>
        </div>

        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/60">
                <th className="px-4 py-3 text-left font-medium">#</th>
                <th className="px-4 py-3 text-left font-medium">Ambassador Email</th>
                <th className="px-4 py-3 text-left font-medium">Date</th>
                <th className="px-4 py-3 text-left font-medium">Person Met</th>
                <th className="px-4 py-3 text-left font-medium">Mobile</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
                <th className="px-4 py-3 text-left font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {dailyUpdates.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                    No daily updates submitted yet
                  </td>
                </tr>
              ) : (
                dailyUpdates.map((update, i) => (
                  <tr key={update.id} className="hover:bg-muted/40 transition-colors">
                    <td className="px-4 py-3 text-muted-foreground">{i + 1}</td>
                    <td className="px-4 py-3">{update.ambassadorEmail}</td>
                    <td className="px-4 py-3">{fmtDate(update.date)}</td>
                    <td className="px-4 py-3 font-medium">{update.personName}</td>
                    <td className="px-4 py-3">{update.personMobile}</td>
                    <td className="px-4 py-3">
                      <Badge variant={update.status === 'submitted' ? 'default' : 'outline'}>
                        {update.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Button size="sm" variant="outline" onClick={() => setViewUpdate(update)}>
                        View
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── Task View Dialog ── */}
      <Dialog open={!!viewTask} onOpenChange={(open) => { if (!open) setViewTask(null) }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Task Details</DialogTitle>
          </DialogHeader>
          {viewTask && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-[150px_1fr] items-start gap-x-4 gap-y-3">
                <DetailRow label="Task Title" value={renderSafe(viewTask.title)} />
                <DetailRow label="Ambassador Name" value={viewTask.ambassadorName} />
                <DetailRow label="Ambassador Email" value={viewTask.ambassadorEmail} />
                <DetailRow
                  label="Due Date"
                  value={
                    viewTask.dueDate
                      ? fmtDate(viewTask.dueDate, { day: 'numeric', month: 'long', year: 'numeric' })
                      : undefined
                  }
                />
              </div>
              {viewTask.description && lexicalToPlainText(viewTask.description) && (
                <div className="space-y-1">
                  <p className="font-medium text-muted-foreground">Description</p>
                  <p className="rounded-md bg-muted p-3 leading-relaxed">
                    {lexicalToPlainText(viewTask.description)}
                  </p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Daily Update View Dialog ── */}
      <Dialog open={!!viewUpdate} onOpenChange={(open) => { if (!open) setViewUpdate(null) }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Daily Update Details</DialogTitle>
          </DialogHeader>
          {viewUpdate && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-[150px_1fr] items-start gap-x-4 gap-y-3">
                <DetailRow
                  label="Date"
                  value={fmtDate(viewUpdate.date, {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                />
                <DetailRow label="Ambassador Email" value={viewUpdate.ambassadorEmail} />
                {viewUpdate.task && typeof viewUpdate.task === 'object' && 'title' in viewUpdate.task && (
                  <DetailRow label="Related Task" value={String((viewUpdate.task as TaskRef).title)} />
                )}
                <DetailRow label="Person Met" value={viewUpdate.personName} />
                <DetailRow label="Mobile" value={viewUpdate.personMobile} />
                <DetailRow label="Person Email" value={viewUpdate.personEmail} />
                <DetailRow label="Status" value={viewUpdate.status} />
              </div>
              {lexicalToPlainText(viewUpdate.description) && (
                <div className="space-y-1">
                  <p className="font-medium text-muted-foreground">Description</p>
                  <p className="rounded-md bg-muted p-3 leading-relaxed">{lexicalToPlainText(viewUpdate.description)}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
