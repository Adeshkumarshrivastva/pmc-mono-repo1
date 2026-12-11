'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

export type Country = 'india' | 'dubai'

export const COUNTRIES: Record<Country, { label: string; home: string }> = {
  india: { label: 'India', home: '/' },
  dubai: { label: 'Dubai', home: '/dubai' },
}

const STORAGE_KEY = 'pmc-country'

/*
 * India is the default. The two home pages decide the country by themselves; every
 * other page is shared, so it keeps whatever the visitor picked last.
 */
export function useCountry(): Country {
  const pathname = usePathname()
  const fromPath: Country | null = pathname.startsWith('/dubai') ? 'dubai' : pathname === '/' ? 'india' : null
  const [stored, setStored] = useState<Country>('india')

  useEffect(() => {
    try {
      if (fromPath) window.localStorage.setItem(STORAGE_KEY, fromPath)
      else setStored(window.localStorage.getItem(STORAGE_KEY) === 'dubai' ? 'dubai' : 'india')
    } catch {
      // storage blocked — fall back to the path / India
    }
  }, [fromPath, pathname])

  return fromPath ?? stored
}

/* Adds the Arabic wording next to an English label for Dubai visitors only. */
export function useArabicLabel() {
  const country = useCountry()

  return (en: string, ar: string) => (country === 'dubai' ? `${en} · ⁧${ar}⁩` : en) // isolates keep the Arabic from reordering nearby English
}
