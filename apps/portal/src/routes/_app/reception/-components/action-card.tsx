import { Link, type ToPathOption } from '@tanstack/react-router'
import type { LucideIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export type ReceptionAction = {
  title: string
  description: string
  icon: LucideIcon
  // Without a target the card just announces the feature isn't built yet.
  to?: ToPathOption
  search?: Record<string, unknown>
}

const CARD_WRAPPER_CLASS =
  'block text-left rounded-xl focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'

export function ActionCard({ title, description, icon: Icon, to, search }: ReceptionAction) {
  const card = (
    <Card className="h-full gap-0 py-0 transition-colors hover:bg-accent">
      <CardHeader className="flex flex-row items-center gap-4 py-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10">
          <Icon className="h-5 w-5 text-primary" />
        </div>
        <div className="min-w-0 space-y-1">
          <CardTitle className="text-base">{title}</CardTitle>
          <CardDescription className="text-xs">{description}</CardDescription>
        </div>
      </CardHeader>
    </Card>
  )

  if (to) {
    return (
      <Link to={to} search={search as never} className={CARD_WRAPPER_CLASS}>
        {card}
      </Link>
    )
  }

  return (
    <button type="button" className={CARD_WRAPPER_CLASS} onClick={() => toast.info(`${title} — coming soon`)}>
      {card}
    </button>
  )
}

export function ActionGrid({ actions }: { actions: ReceptionAction[] }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {actions.map((action) => (
        <ActionCard key={action.title} {...action} />
      ))}
    </div>
  )
}
