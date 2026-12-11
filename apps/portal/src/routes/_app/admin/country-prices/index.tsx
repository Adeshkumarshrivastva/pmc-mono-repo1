import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Trash2Icon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { COUNTRY_PRICES_QUERY_KEY, SUGGESTED_COUNTRIES, useCountryPrices } from '@/lib/country-price'
import { honoClient } from '@/lib/hono-client'
import { getErrorMessage } from '@/lib/utils'

export const Route = createFileRoute('/_app/admin/country-prices/')({
  component: CountryPricesPage,
})

type Row = { country: string; currency: string; rate: string }

const CURRENCIES = ['INR', 'USD', 'GBP', 'EUR', 'CAD', 'AUD', 'AED'] as const

function CountryPricesPage() {
  const { data, isPending, isError } = useCountryPrices()

  if (isPending) return <div className="p-6">Loading...</div>
  if (isError) return <div className="p-6 text-destructive">Failed to load country prices</div>

  const initialRows = (data.length ? data : SUGGESTED_COUNTRIES).map((row) => ({
    country: row.country,
    currency: row.currency,
    rate: row.ratePer100?.toString() ?? '',
  }))

  return <CountryPricesForm initialRows={initialRows} />
}

function CountryPricesForm({ initialRows }: { initialRows: Row[] }) {
  const queryClient = useQueryClient()
  const [rows, setRows] = useState(initialRows)

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await honoClient.server['country-prices'].$put({
        json: {
          countryPrices: rows
            .filter((row) => row.country.trim())
            .map((row) => ({
              country: row.country.trim(),
              currency: row.currency as (typeof CURRENCIES)[number],
              ratePer100: row.rate ? Number(row.rate) : null,
            })),
        },
      })
      if (!res.ok) {
        throw new Error('Failed to save. Check for duplicate countries or invalid rates.')
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: COUNTRY_PRICES_QUERY_KEY })
      toast.success('Country prices saved')
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })

  const updateRow = (index: number, change: Partial<Row>) => {
    setRows(rows.map((row, i) => (i === index ? { ...row, ...change } : row)))
  }

  return (
    <form
      className="p-6 max-w-xl space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        saveMutation.mutate()
      }}
    >
      <div>
        <h1 className="text-2xl font-bold">Country Prices</h1>
        <p className="text-sm text-muted-foreground">
          Enter what ₹100 of a service price becomes in each currency. Example: USD with 1 turns ₹1500 into $15. Leave it empty to charge the service's own ₹ price.
        </p>
      </div>

      {rows.map((row, index) => (
        <div key={index} className="flex gap-2">
          <Input
            aria-label="Country"
            placeholder="Country"
            value={row.country}
            onChange={(event) => updateRow(index, { country: event.target.value })}
          />
          <select
            aria-label="Currency"
            className="border rounded-md bg-background px-2 text-sm"
            value={row.currency}
            onChange={(event) => updateRow(index, { currency: event.target.value })}
          >
            {CURRENCIES.map((currency) => (
              <option key={currency}>{currency}</option>
            ))}
          </select>
          <Input
            aria-label="Amount for every 100 rupees"
            type="number"
            min="0"
            step="any"
            placeholder="₹100 = ?"
            value={row.rate}
            onChange={(event) => updateRow(index, { rate: event.target.value })}
          />
          <Button
            type="button"
            variant="ghost"
            aria-label="Remove country"
            icon={<Trash2Icon className="size-4" />}
            onClick={() => setRows(rows.filter((_, i) => i !== index))}
          />
        </div>
      ))}

      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={() => setRows([...rows, { country: '', currency: 'USD', rate: '' }])}>
          Add country
        </Button>
        <Button type="submit" loading={saveMutation.isPending} disabled={saveMutation.isPending}>
          Save
        </Button>
      </div>
    </form>
  )
}
