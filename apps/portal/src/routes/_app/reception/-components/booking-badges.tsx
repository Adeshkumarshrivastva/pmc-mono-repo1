import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import {
  CATEGORY_CONFIG,
  FOLLOW_UP_CONFIG,
  PAYMENT_CONFIG,
  type BookingCategory,
  type FollowUpStatus,
  type PaymentState,
} from '../-lib/desk'

export function CategoryBadge({ category }: { category: BookingCategory }) {
  const { label, icon: Icon } = CATEGORY_CONFIG[category]
  return (
    <Badge variant="outline" className="gap-1 font-normal">
      <Icon className="h-3 w-3" />
      {label}
    </Badge>
  )
}

export function FollowUpBadge({ status }: { status: FollowUpStatus }) {
  const { label, className } = FOLLOW_UP_CONFIG[status]
  return (
    <Badge variant="outline" className={cn('font-medium', className)}>
      {label}
    </Badge>
  )
}

export function PaymentBadge({ status }: { status: PaymentState | null }) {
  if (!status) return <span className="text-muted-foreground text-xs">—</span>
  const { label, className } = PAYMENT_CONFIG[status]
  return (
    <Badge variant="outline" className={cn('font-normal', className)}>
      {label}
    </Badge>
  )
}

export function NewBadge() {
  return <Badge className="bg-blue-600 px-1.5 py-0 text-[10px] uppercase tracking-wide text-white">New</Badge>
}
