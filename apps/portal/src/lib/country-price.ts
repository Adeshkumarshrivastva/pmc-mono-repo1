import { useQuery } from '@tanstack/react-query'
import { honoClient } from '@/lib/hono-client'

export const DEFAULT_COUNTRY = 'India'

export const SUGGESTED_COUNTRIES: { country: string; currency: string; ratePer100: number | null }[] = [
  { country: DEFAULT_COUNTRY, currency: 'INR', ratePer100: null },
  { country: 'United States', currency: 'USD', ratePer100: 1 },
  { country: 'United Kingdom', currency: 'GBP', ratePer100: 0.75 },
  { country: 'Canada', currency: 'CAD', ratePer100: 1.4 },
  { country: 'Australia', currency: 'AUD', ratePer100: 1.5 },
  { country: 'United Arab Emirates (Dubai)', currency: 'AED', ratePer100: 3.67 },
  { country: 'Germany', currency: 'EUR', ratePer100: 0.9 },
]

export const DUBAI_COUNTRY = 'United Arab Emirates (Dubai)'
// Flat price of one session for Dubai. Keep in step with the server's createBooking.
const DUBAI_SESSION_AED = 100

// Used for Dubai while the admin has not set a rate. Same as the website and the server.
const FALLBACK_DUBAI_PRICE = { country: DUBAI_COUNTRY, currency: 'AED', ratePer100: 4 }

// The website's India / Dubai switcher saves this on the same domain
export function preferredCountry() {
  try {
    return window.localStorage.getItem('pmc-country') === 'dubai' ? DUBAI_COUNTRY : DEFAULT_COUNTRY
  } catch {
    return DEFAULT_COUNTRY
  }
}

export const COUNTRY_PRICES_QUERY_KEY = ['country-prices']

export function useCountryPrices() {
  return useQuery({
    queryKey: COUNTRY_PRICES_QUERY_KEY,
    queryFn: async () => {
      const res = await honoClient.server['country-prices'].$get()
      if (!res.ok) {
        throw new Error('Failed to load country prices')
      }
      const { countryPrices } = await res.json()
      // India visitors get the list exactly as the admin saved it
      if (preferredCountry() !== DUBAI_COUNTRY || countryPrices.some((row) => row.country === DUBAI_COUNTRY && row.ratePer100)) {
        return countryPrices
      }
      return [...countryPrices.filter((row) => row.country !== DUBAI_COUNTRY), FALLBACK_DUBAI_PRICE]
    },
  })
}

// Mirrors the server's rule in createBooking, for display only
export function convertForCountry(
  amount: number,
  serviceCurrency: string,
  country: string,
  countryPrices: { country: string; currency: string; ratePer100: number | null }[] = [],
) {
  if (country === DUBAI_COUNTRY) {
    return { amount: DUBAI_SESSION_AED, currency: 'AED' }
  }
  const row = countryPrices.find((countryPrice) => countryPrice.country === country)
  if (serviceCurrency !== 'INR' || !row?.ratePer100) {
    return { amount, currency: serviceCurrency }
  }
  return { amount: Math.round(amount * row.ratePer100) / 100, currency: row.currency }
}
