import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { InferResponseType } from 'hono'
import { match } from 'ts-pattern'
import { toast } from 'sonner'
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
import { restrictToParentElement } from '@dnd-kit/modifiers'
import { SortableContext, arrayMove, rectSortingStrategy } from '@dnd-kit/sortable'
import { Spinner } from '@/components/ui/spinner'
import { honoClient, type HonoClient } from '@/lib/hono-client'
import { SortableImage } from './-components/sortable-image'

type GalleryResponse = InferResponseType<HonoClient['server']['admin']['events-gallery']['$get'], 200>
type GalleryImage = GalleryResponse['images'][number]

export const Route = createFileRoute('/_app/admin/events-gallery/')({
  component: EventsGalleryPage,
})

function EventsGalleryPage() {
  const queryClient = useQueryClient()
  const [images, setImages] = useState<GalleryImage[]>([])

  const galleryQuery = useQuery({
    queryKey: ['admin-events-gallery'],
    queryFn: async () => {
      const response = await honoClient.server.admin['events-gallery'].$get()
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        throw new Error((body as { error?: string } | null)?.error ?? 'Failed to load gallery')
      }
      return (await response.json()) as GalleryResponse
    },
  })

  useEffect(() => {
    if (galleryQuery.data) setImages(galleryQuery.data.images)
  }, [galleryQuery.data])

  const reorderMutation = useMutation({
    mutationFn: async (order: string[]) => {
      const response = await honoClient.server.admin['events-gallery'].reorder.$post({ json: { order } })
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        throw new Error((body as { error?: string } | null)?.error ?? 'Failed to save order')
      }
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Failed to save order')
      queryClient.invalidateQueries({ queryKey: ['admin-events-gallery'] })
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

    const oldIndex = images.findIndex((image) => image.id === active.id)
    const newIndex = images.findIndex((image) => image.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return

    const newOrder = arrayMove(images, oldIndex, newIndex)
    setImages(newOrder)
    reorderMutation.mutate(newOrder.map((image) => image.id))
  }

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Events & Camps Gallery</h1>
        <p className="text-muted-foreground mt-2">
          Drag any photo to a new spot — the order updates on positivemindcare.com/events as soon as you drop it.
        </p>
      </div>

      {match(galleryQuery)
        .returnType<React.ReactNode>()
        .with({ status: 'pending' }, () => (
          <div className="flex h-40 items-center justify-center gap-2">
            <Spinner />
            <span className="text-muted-foreground text-sm">Loading gallery...</span>
          </div>
        ))
        .with({ status: 'error' }, ({ error }) => (
          <div className="flex h-40 items-center justify-center rounded-lg border text-sm text-destructive">
            {error instanceof Error ? error.message : 'Failed to load gallery'}
          </div>
        ))
        .with({ status: 'success' }, () =>
          images.length === 0 ? (
            <div className="flex h-40 items-center justify-center rounded-lg border text-sm text-muted-foreground">
              No images yet — add some from the Events & Camps page in the CMS.
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              onDragEnd={handleDragEnd}
              collisionDetection={closestCenter}
              modifiers={[restrictToParentElement]}
            >
              <SortableContext items={images.map((image) => image.id)} strategy={rectSortingStrategy}>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {images.map((image) => (
                    <SortableImage key={image.id} id={image.id} url={image.url} caption={image.caption} />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          ),
        )
        .otherwise(() => null)}
    </div>
  )
}
