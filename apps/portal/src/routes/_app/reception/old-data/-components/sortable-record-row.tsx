import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import { cn } from '@/lib/utils'
import { TableCell, TableRow } from '@/components/ui/table'

export function SortableRecordRow({
  id,
  disabled,
  children,
}: {
  id: string
  disabled?: boolean
  children: React.ReactNode
}) {
  const { attributes, listeners, transform, transition, setNodeRef, isDragging } = useSortable({ id, disabled })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition: isDragging ? undefined : transition,
  }

  return (
    <TableRow ref={setNodeRef} style={style} className={cn(isDragging && 'relative z-10 bg-muted/50 opacity-70')}>
      <TableCell
        className={cn('w-8', disabled ? 'opacity-30' : 'cursor-grab touch-none active:cursor-grabbing')}
        {...(disabled ? {} : { ...attributes, ...listeners })}
      >
        <GripVertical className="size-4 text-muted-foreground" />
      </TableCell>
      {children}
    </TableRow>
  )
}
