'use client'

import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { lexicalToPlainText, renderSafe } from '@/lib/utils'

export type Task = {
  id: string
  title: unknown
  ambassadorName?: string | null
  ambassadorEmail: string
  dueDate?: string | null
  description?: unknown
  status?: string | null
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

const fmtDate = (d: string, opts?: Intl.DateTimeFormatOptions) =>
  new Date(d).toLocaleDateString('en-IN', opts ?? { day: 'numeric', month: 'short', year: 'numeric' })

export default function TaskReportsClient({ tasks }: { tasks: Task[] }) {
  const [selected, setSelected] = useState<Task | null>(null)

  return (
    <div className="m-4 space-y-4">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold">Task Reports</h1>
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
                <tr key={task.id} className="transition-colors hover:bg-muted/40">
                  <td className="px-4 py-3 text-muted-foreground">{i + 1}</td>
                  <td className="px-4 py-3 font-medium">{task.ambassadorName ?? '—'}</td>
                  <td className="px-4 py-3 text-muted-foreground">{task.ambassadorEmail}</td>
                  <td className="px-4 py-3">{renderSafe(task.title)}</td>
                  <td className="px-4 py-3">{task.dueDate ? fmtDate(task.dueDate) : '—'}</td>
                  <td className="px-4 py-3">
                    <Button size="sm" variant="outline" onClick={() => setSelected(task)}>
                      View
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={!!selected} onOpenChange={(open) => { if (!open) setSelected(null) }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Task Details</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-[150px_1fr] items-start gap-x-4 gap-y-3">
                <DetailRow label="Task Title" value={renderSafe(selected.title)} />
                <DetailRow label="Ambassador Name" value={selected.ambassadorName} />
                <DetailRow label="Ambassador Email" value={selected.ambassadorEmail} />
                <DetailRow
                  label="Due Date"
                  value={selected.dueDate ? fmtDate(selected.dueDate, { day: 'numeric', month: 'long', year: 'numeric' }) : undefined}
                />
                <DetailRow label="Status" value={selected.status} />
              </div>
              {lexicalToPlainText(selected.description) && (
                <div className="space-y-1">
                  <p className="font-medium text-muted-foreground">Description</p>
                  <p className="rounded-md bg-muted p-3 leading-relaxed whitespace-pre-wrap">
                    {lexicalToPlainText(selected.description)}
                  </p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
