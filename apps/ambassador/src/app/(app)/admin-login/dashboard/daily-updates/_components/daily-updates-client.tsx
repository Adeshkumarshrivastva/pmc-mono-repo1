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
import { CalendarDays, Mail, Phone, User, FileText, Tag, CheckCircle2, ImageIcon, FileTextIcon } from 'lucide-react'
import { lexicalToPlainText, renderSafe } from '@/lib/utils'

export type TaskRef = { id: string; title: string }

export type DailyUpdate = {
  id: string
  ambassadorEmail: string
  date: string
  personName: string
  personMobile: string
  personEmail?: string | null
  description: unknown
  status?: string | null
  task?: TaskRef | string | null
  photo?: string | null
  pdfUrl?: string | null
}

const fmtDate = (d: string, opts?: Intl.DateTimeFormatOptions) =>
  new Date(d).toLocaleDateString('en-IN', opts ?? { day: 'numeric', month: 'short', year: 'numeric' })

export default function DailyUpdatesClient({ dailyUpdates }: { dailyUpdates: DailyUpdate[] }) {
  const [selected, setSelected] = useState<DailyUpdate | null>(null)

  return (
    <div className="m-4 space-y-4">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold">Daily Updates</h1>
        <Badge variant="secondary">{dailyUpdates.length}</Badge>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/60">
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">#</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Ambassador Email</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Date</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Person Met</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Mobile</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Description</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {dailyUpdates.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">
                  No daily updates submitted yet
                </td>
              </tr>
            ) : (
              dailyUpdates.map((update, i) => (
                <tr key={update.id} className="transition-colors hover:bg-muted/40">
                  <td className="px-4 py-3 text-muted-foreground">{i + 1}</td>
                  <td className="px-4 py-3">{update.ambassadorEmail}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{fmtDate(update.date)}</td>
                  <td className="px-4 py-3 font-medium">{update.personName}</td>
                  <td className="px-4 py-3">{update.personMobile}</td>
                  <td className="max-w-[220px] px-4 py-3">
                    <p className="truncate text-muted-foreground" title={lexicalToPlainText(update.description)}>
                      {lexicalToPlainText(update.description) || <span className="italic">—</span>}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={update.status === 'submitted' ? 'default' : 'outline'}
                      className={update.status === 'submitted' ? 'bg-emerald-600 hover:bg-emerald-700' : ''}
                    >
                      {update.status ?? 'draft'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 border-slate-300 px-3 text-xs font-medium hover:bg-slate-50"
                      onClick={() => setSelected(update)}
                    >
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
        <DialogContent className="max-w-lg p-0 overflow-hidden">
          {selected && (
            <>
              {/* Header */}
              <div className="bg-gradient-to-r from-slate-800 to-slate-700 px-6 py-4">
                <DialogHeader>
                  <DialogTitle className="text-white text-base font-semibold">Daily Update</DialogTitle>
                  <p className="text-slate-300 text-xs mt-0.5">
                    {fmtDate(selected.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                  </p>
                </DialogHeader>
              </div>

              <div className="px-6 py-5 space-y-5">
                {/* Status badge */}
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <Badge
                    className={selected.status === 'submitted' ? 'bg-emerald-600 hover:bg-emerald-700' : ''}
                    variant={selected.status === 'submitted' ? 'default' : 'outline'}
                  >
                    {selected.status ?? 'draft'}
                  </Badge>
                </div>

                {/* Ambassador info */}
                <div className="rounded-lg border bg-slate-50 p-4 space-y-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Ambassador</p>
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                    <span>{selected.ambassadorEmail}</span>
                  </div>
                  {selected.task && typeof selected.task === 'object' && 'title' in selected.task && (
                    <div className="flex items-center gap-2 text-sm">
                      <Tag className="h-4 w-4 shrink-0 text-slate-400" />
                      <span className="text-muted-foreground">Task:</span>
                      <span>{renderSafe((selected.task as TaskRef).title)}</span>
                    </div>
                  )}
                </div>

                {/* Person met */}
                <div className="rounded-lg border bg-slate-50 p-4 space-y-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Person Met</p>
                  <div className="flex items-center gap-2 text-sm">
                    <User className="h-4 w-4 shrink-0 text-slate-400" />
                    <span className="font-medium">{selected.personName}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                    <span>{selected.personMobile}</span>
                  </div>
                  {selected.personEmail && (
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                      <span>{selected.personEmail}</span>
                    </div>
                  )}
                </div>

                {/* Description */}
                {lexicalToPlainText(selected.description) && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-slate-400" />
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Description</p>
                    </div>
                    <p className="rounded-lg border bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                      {lexicalToPlainText(selected.description)}
                    </p>
                  </div>
                )}

                {/* Photo */}
                {selected.photo && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <ImageIcon className="h-4 w-4 text-slate-400" />
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Photo</p>
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={selected.photo}
                      alt="Daily update photo"
                      className="rounded-lg border w-full max-h-64 object-contain bg-slate-50"
                    />
                  </div>
                )}

                {/* PDF */}
                {selected.pdfUrl && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <FileTextIcon className="h-4 w-4 text-slate-400" />
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">PDF Document</p>
                    </div>
                    <a
                      href={selected.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 rounded-lg border bg-slate-50 p-3 text-sm text-blue-600 hover:bg-slate-100 transition-colors"
                    >
                      <FileTextIcon className="h-4 w-4 text-red-500 shrink-0" />
                      <span className="truncate">View PDF Document</span>
                    </a>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
