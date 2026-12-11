import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { Bill } from '../-lib/billing'

export function BillStatusBadge({ status }: { status: Bill['status'] }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        status === 'PAID'
          ? 'border-emerald-200 bg-emerald-100 text-emerald-800'
          : 'border-amber-200 bg-amber-100 text-amber-800',
      )}
    >
      {status === 'PAID' ? 'Paid' : 'Pending'}
    </Badge>
  )
}
