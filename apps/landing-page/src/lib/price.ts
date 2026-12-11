'use client'

import { useQuery } from '@tanstack/react-query'
import { apiUrl } from '@/lib/api'
import { useCountry } from '@/lib/country'

// Must match the country name in Admin → Country prices (and in apps/portal)
const DUBAI_COUNTRY = 'United Arab Emirates (Dubai)'

/* Used only while the admin has not set a Dubai rate: ₹100 ≈ AED 4. */
const FALLBACK_AED_PER_100_INR = 4

type CountryPrice = { country: string; currency: string; ratePer100: number | null }

/* Formats a rupee amount for the selected country: ₹ for India, AED for Dubai. */
export function usePrice() {
  const country = useCountry()

  const { data: rate } = useQuery({
    queryKey: ['country-prices', 'dubai'],
    enabled: country === 'dubai',
    queryFn: async () => {
      const res = await fetch(apiUrl('/server/country-prices'))
      if (!res.ok) throw new Error(`country-prices failed with ${res.status}`)
      const { countryPrices } = (await res.json()) as { countryPrices: CountryPrice[] }
      const row = countryPrices.find((item) => item.country === DUBAI_COUNTRY && item.currency === 'AED')
      return row?.ratePer100 ?? null
    },
  })

  return (inr: number) => {
    if (country !== 'dubai') return `₹${inr.toLocaleString('en-IN')}`
    // Same rounding as the server's createBooking
    const aed = Math.round(inr * (rate ?? FALLBACK_AED_PER_100_INR)) / 100
    return `AED ${aed.toLocaleString('en-AE')}`
  }
}
