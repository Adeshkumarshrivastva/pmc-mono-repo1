import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import { cn } from '@/lib/utils'

type SortableImageProps = {
  id: string
  url: string
  caption: string | null
}

export function SortableImage({ id, url, caption }: SortableImageProps) {
  const { attributes, listeners, transform, transition, setNodeRef, isDragging } = useSortable({ id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition: isDragging ? undefined : transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'group relative overflow-hidden rounded-lg border bg-card',
        isDragging && 'opacity-50 shadow-lg',
      )}
    >
      <img src={url} alt={caption ?? ''} className="aspect-square w-full object-cover" />
      <div
        {...attributes}
        {...listeners}
        className="absolute top-1.5 right-1.5 flex size-7 cursor-grab items-center justify-center rounded-md bg-background/80 text-foreground opacity-0 backdrop-blur-sm transition-opacity touch-none active:cursor-grabbing group-hover:opacity-100"
      >
        <GripVertical className="size-4" />
      </div>
      {caption && (
        <p className="truncate border-t bg-card px-2 py-1.5 text-xs text-muted-foreground">{caption}</p>
      )}
    </div>
  )
}
