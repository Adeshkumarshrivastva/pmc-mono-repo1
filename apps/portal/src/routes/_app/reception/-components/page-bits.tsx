import { Link, type LinkProps } from '@tanstack/react-router'
import { ChevronLeft, type LucideIcon } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { billingApi, billingKeys } from '../-lib/billing'

export function BackLink({ label, ...link }: LinkProps & { label: string }) {
  return (
    <Link
      {...link}
      className="no-print inline-flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
    >
      <ChevronLeft className="h-4 w-4" />
      {label}
    </Link>
  )
}

export function PageTitle({
  title,
  description,
  icon: Icon,
  actions,
}: {
  title: string
  description?: string
  icon?: LucideIcon
  actions?: React.ReactNode
}) {
  return (
    <div className="no-print flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div className="flex items-center gap-4">
        {Icon && (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10">
            <Icon className="h-6 w-6 text-primary" />
          </div>
        )}
        <div>
          <h1 className="text-3xl font-bold">{title}</h1>
          {description && <p className="mt-1 text-muted-foreground">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function StatTile({
  label,
  value,
  foot,
  tone,
  className,
}: {
  label: string
  value: React.ReactNode
  foot?: React.ReactNode
  tone?: 'accent' | 'danger' | 'success'
  className?: string
}) {
  return (
    <Card className={cn('h-full gap-2', className)}>
      <CardHeader className="pb-0">
        <CardDescription>{label}</CardDescription>
      </CardHeader>
      <CardContent>
        <div
          className={cn(
            'text-2xl font-bold md:text-3xl',
            tone === 'accent' && 'text-blue-600',
            tone === 'danger' && 'text-red-600',
            tone === 'success' && 'text-emerald-600',
          )}
        >
          {value ?? '–'}
        </div>
        {foot && <div className="mt-1 text-xs text-muted-foreground">{foot}</div>}
      </CardContent>
    </Card>
  )
}

// Free text, with the clinic's experts offered as suggestions
export function DoctorField({ id, value, onChange }: { id: string; value: string; onChange: (value: string) => void }) {
  const doctorsQuery = useQuery({ queryKey: billingKeys.doctors(), queryFn: billingApi.doctors, staleTime: 5 * 60_000 })
  return (
    <>
      <Input
        id={id}
        list={`${id}-options`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Doctor name"
        autoComplete="off"
      />
      <datalist id={`${id}-options`}>
        {doctorsQuery.data?.map((doctor) => <option key={doctor.id} value={doctor.name} />)}
      </datalist>
    </>
  )
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-32 items-center justify-center rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
      {children}
    </div>
  )
}
