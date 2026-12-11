import { Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { BellIcon } from 'lucide-react'
import { Button } from '../../ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../ui/dropdown-menu'
import { billingApi, billingKeys, formatINR } from '@/routes/_app/reception/-lib/billing'

// Reception's top bar: bills still owing money
export default function ReceptionTopbarActions() {
  const params = { status: 'PENDING', page: 1, pageSize: 8 } as const
  const pendingQuery = useQuery({
    queryKey: billingKeys.bills(params),
    queryFn: () => billingApi.bills(params),
    refetchInterval: 60_000,
  })
  const pending = pendingQuery.data?.data ?? []
  const pendingCount = pendingQuery.data?.pagination.total ?? 0

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" className="relative" aria-label="Pending bills">
            <BellIcon />
            {pendingCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-4 text-white">
                {pendingCount > 99 ? '99+' : pendingCount}
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80">
          <DropdownMenuLabel>Notifications</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {pending.length === 0 ? (
            <div className="p-4 text-center text-xs text-muted-foreground">All bills are settled — nothing pending.</div>
          ) : (
            pending.map((bill) => (
              <DropdownMenuItem key={bill.id} asChild>
                <Link to="/reception/billing/$billId" params={{ billId: bill.id }}>
                  <div>
                    <div className="text-sm font-medium">{bill.patientName}</div>
                    <div className="text-xs text-muted-foreground">
                      {bill.number} · {formatINR(bill.amount - bill.paidAmount)} due
                    </div>
                  </div>
                </Link>
              </DropdownMenuItem>
            ))
          )}
          {pendingCount > pending.length && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/reception/billing" className="justify-center text-xs font-semibold text-primary">
                  View all {pendingCount} pending bills →
                </Link>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}
