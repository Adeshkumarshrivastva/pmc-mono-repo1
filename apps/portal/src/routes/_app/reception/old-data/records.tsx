import { createFileRoute } from '@tanstack/react-router'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useDebounce } from 'use-debounce'
import { EyeIcon, PencilIcon, SearchIcon } from 'lucide-react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { restrictToVerticalAxis } from '@dnd-kit/modifiers'
import { SortableContext, arrayMove, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { TableSkeleton } from '@/components/ui/table-skeleton'
import { TablePagination } from '@/components/ui/table-pagination'
import {
  billingApi,
  billingKeys,
  formatDay,
  OLD_GENDER_LABELS,
  OLD_ID_PROOF_LABELS,
  OLD_REPORT_LABELS,
  OLD_SERVICE_LABELS,
  type OldRecord,
} from '../-lib/billing'
import { BackLink, EmptyState, PageTitle } from '../-components/page-bits'
import { OldRecordForm } from '../-components/old-record-form'
import { SortableRecordRow } from './-components/sortable-record-row'

export const Route = createFileRoute('/_app/reception/old-data/records')({
  component: OldRecordsPage,
})

type Shot = { src: string | null; title: string }

// Small clickable previews; click opens the full image
function Thumbs({ images, onOpen }: { images: Shot[]; onOpen: (shot: { src: string; title: string }) => void }) {
  const shown = images.filter((image): image is { src: string; title: string } => Boolean(image.src))
  if (shown.length === 0) return <span className="text-muted-foreground">—</span>
  return (
    <div className="mt-1 flex gap-1">
      {shown.map((image) => (
        <button key={image.title} type="button" title={image.title} onClick={() => onOpen(image)}>
          <img src={image.src} alt={image.title} className="h-10 w-10 rounded border object-cover" />
        </button>
      ))}
    </div>
  )
}

const label = (map: Record<string, string>, key: string | null) => (key ? (map[key] ?? key) : '—')

function OldRecordsPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [debounced] = useDebounce(search.trim(), 300)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [editing, setEditing] = useState<OldRecord | null>(null)
  const [viewing, setViewing] = useState<{ src: string; title: string } | null>(null)

  const params = { search: debounced, page, pageSize }
  const recordsQuery = useQuery({
    queryKey: billingKeys.oldRecords(params),
    queryFn: () => billingApi.oldRecords(params),
    placeholderData: keepPreviousData,
  })
  const data = recordsQuery.data

  // Local copy so a drag updates instantly; reconciled with the server once the list refetches
  const [rows, setRows] = useState<OldRecord[]>([])
  useEffect(() => {
    if (data) setRows(data.data)
  }, [data])

  // Dragging only makes sense on the plain, unsearched list — search results aren't a
  // contiguous slice of the manual order, so there's nothing sensible to reorder them into
  const dragDisabled = Boolean(debounced)

  const reorderMutation = useMutation({
    mutationFn: (ids: string[]) => billingApi.reorderOldRecords({ page, pageSize, ids }),
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Failed to save the new order')
      queryClient.invalidateQueries({ queryKey: billingKeys.oldRecords(params) })
    },
  })

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, {}),
  )

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = rows.findIndex((record) => record.id === active.id)
    const newIndex = rows.findIndex((record) => record.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return
    const newOrder = arrayMove(rows, oldIndex, newIndex)
    setRows(newOrder)
    reorderMutation.mutate(newOrder.map((record) => record.id))
  }

  return (
    <div className="flex h-full w-full flex-col space-y-6">
      <BackLink to="/reception/old-data" label="Back to Old data" />
      <PageTitle
        icon={EyeIcon}
        title="See data"
        description={data ? `${data.pagination.total} record${data.pagination.total === 1 ? '' : 's'}` : undefined}
      />

      <div className="relative md:w-80">
        <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(1)
          }}
          placeholder="Search name, mobile, PMC ID…"
          className="pl-8"
        />
      </div>

      {recordsQuery.isError ? (
        <EmptyState>{recordsQuery.error.message}</EmptyState>
      ) : !data ? (
        <TableSkeleton rows={8} columns={10} />
      ) : data.data.length === 0 ? (
        <EmptyState>{debounced ? 'No records match that search.' : 'No records inserted yet.'}</EmptyState>
      ) : (
        <>
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8" />
                  <TableHead>PMC ID</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Age / Gender</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>ID proof</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Report</TableHead>
                  <TableHead>Prescription</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <DndContext
                sensors={sensors}
                onDragEnd={handleDragEnd}
                collisionDetection={closestCenter}
                modifiers={[restrictToVerticalAxis]}
              >
                <SortableContext items={rows.map((record) => record.id)} strategy={verticalListSortingStrategy}>
                  <TableBody>
                    {rows.map((record) => (
                      <SortableRecordRow key={record.id} id={record.id} disabled={dragDisabled}>
                        <TableCell className="font-medium">{record.pmcId || '—'}</TableCell>
                        <TableCell className="whitespace-nowrap">{formatDay(record.recordDate)}</TableCell>
                        <TableCell>{record.name || '—'}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          {record.age ?? '—'}
                          {record.gender && (
                            <span className="text-muted-foreground">
                              {' '}
                              · {label(OLD_GENDER_LABELS, record.gender)}
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div>{record.mobile || '—'}</div>
                          {record.email && <div className="text-xs text-muted-foreground">{record.email}</div>}
                        </TableCell>
                        <TableCell>
                          <div>{label(OLD_ID_PROOF_LABELS, record.idProof)}</div>
                          <Thumbs
                            images={[
                              { src: record.idFront, title: 'ID front' },
                              { src: record.idBack, title: 'ID back' },
                            ]}
                            onOpen={setViewing}
                          />
                        </TableCell>
                        <TableCell>{label(OLD_SERVICE_LABELS, record.service)}</TableCell>
                        <TableCell>{label(OLD_REPORT_LABELS, record.report)}</TableCell>
                        <TableCell>
                          <Thumbs
                            images={record.prescriptionImages.map((src, i) => ({
                              src,
                              title: `Prescription ${i + 1}`,
                            }))}
                            onOpen={setViewing}
                          />
                        </TableCell>
                        <TableCell>
                          <Button size="icon" variant="ghost" aria-label="Edit record" onClick={() => setEditing(record)}>
                            <PencilIcon />
                          </Button>
                        </TableCell>
                      </SortableRecordRow>
                    ))}
                  </TableBody>
                </SortableContext>
              </DndContext>
            </Table>
          </div>
          {dragDisabled === false && (
            <p className="text-xs text-muted-foreground">Drag the handle on the left to reorder records.</p>
          )}
          {data.pagination.totalPages > 1 && (
            <TablePagination
              page={page}
              onPageChange={setPage}
              pageSize={pageSize}
              onPageSizeChange={(size) => {
                setPageSize(size)
                setPage(1)
              }}
              totalPages={data.pagination.totalPages}
            />
          )}
        </>
      )}

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit record</DialogTitle>
            <DialogDescription>Change anything and save.</DialogDescription>
          </DialogHeader>
          {editing && (
            <OldRecordForm
              key={editing.id}
              record={editing}
              onSaved={() => setEditing(null)}
              onCancel={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(viewing)} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{viewing?.title}</DialogTitle>
            <DialogDescription className="sr-only">Full size image</DialogDescription>
          </DialogHeader>
          {viewing && <img src={viewing.src} alt={viewing.title} className="max-h-[75vh] w-full object-contain" />}
        </DialogContent>
      </Dialog>
    </div>
  )
}
