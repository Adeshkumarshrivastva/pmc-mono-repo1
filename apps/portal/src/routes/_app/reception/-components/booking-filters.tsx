import { useEffect, useState } from 'react'
import { SearchIcon } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CATEGORIES, CATEGORY_CONFIG, SOURCE_LABELS, type ListFilters } from '../-lib/desk'

const ALL = 'all'

const PERIOD_LABELS: Record<NonNullable<ListFilters['period']>, string> = {
  all: 'Any session date',
  today: 'Session today',
  upcoming: 'Upcoming sessions',
  past: 'Past sessions',
}

type BookingFiltersProps = {
  filters: ListFilters
  onChange: (next: Partial<ListFilters>) => void
  showCategory?: boolean
}

export function BookingFilters({ filters, onChange, showCategory = true }: BookingFiltersProps) {
  const [search, setSearch] = useState(filters.search ?? '')

  useEffect(() => {
    if (search === (filters.search ?? '')) return
    const timeout = setTimeout(() => onChange({ search, page: 1 }), 300)
    return () => clearTimeout(timeout)
  }, [search, filters.search, onChange])

  return (
    <div className="flex flex-col gap-2 md:flex-row md:items-center">
      <div className="relative md:w-72">
        <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search name, phone, email…"
          className="pl-8"
        />
      </div>

      <Select
        value={filters.channel ?? ALL}
        onValueChange={(value) =>
          onChange({ channel: value === ALL ? undefined : (value as ListFilters['channel']), page: 1 })
        }
      >
        <SelectTrigger className="md:w-52">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Online + offline</SelectItem>
          <SelectItem value="ONLINE">Online (portal & website)</SelectItem>
          <SelectItem value="OFFLINE">Offline (booked at clinic)</SelectItem>
        </SelectContent>
      </Select>

      {showCategory && (
        <Select
          value={filters.category ?? ALL}
          onValueChange={(value) =>
            onChange({ category: value === ALL ? undefined : (value as ListFilters['category']), page: 1 })
          }
        >
          <SelectTrigger className="md:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All categories</SelectItem>
            {CATEGORIES.map((category) => (
              <SelectItem key={category} value={category}>
                {CATEGORY_CONFIG[category].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <Select
        value={filters.source ?? ALL}
        onValueChange={(value) =>
          onChange({ source: value === ALL ? undefined : (value as ListFilters['source']), page: 1 })
        }
      >
        <SelectTrigger className="md:w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All sources</SelectItem>
          {Object.entries(SOURCE_LABELS).map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filters.period ?? 'all'}
        onValueChange={(value) => onChange({ period: value as ListFilters['period'], page: 1 })}
      >
        <SelectTrigger className="md:w-48">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(PERIOD_LABELS).map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
