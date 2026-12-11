'use client'

import { usePrice } from '@/lib/price'

// Formats an INR amount for the visitor's chosen country (₹ for India, AED for Dubai) —
// usable inside a server component page since this one piece is 'use client'.
export function Price({ amount, className }: { amount: number; className?: string }) {
  const formatPrice = usePrice()
  return <span className={className}>{formatPrice(amount)}</span>
}
