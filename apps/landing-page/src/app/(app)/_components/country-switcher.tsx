'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { COUNTRIES, useCountry, type Country } from '@/lib/country'
import Flag from './flag'

export default function CountrySwitcher() {
  const router = useRouter()
  const country = useCountry()
  const [open, setOpen] = useState(false)

  function select(next: Country) {
    setOpen(false)
    router.push(COUNTRIES[next].home)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={`Select country, current: ${COUNTRIES[country].label}`}
        className="flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-primary-foreground/40 px-2 py-1.5 text-sm font-semibold"
      >
        <Flag country={country} />
        {COUNTRIES[country].label}
        <ChevronDown className="size-4" />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-40 p-1">
        {(Object.keys(COUNTRIES) as Country[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => select(key)}
            className="flex w-full cursor-pointer items-center gap-2 rounded px-3 py-2 text-left text-sm hover:bg-accent"
          >
            <Flag country={key} />
            {COUNTRIES[key].label}
            {key === country ? <Check className="ml-auto size-4" /> : null}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  )
}
