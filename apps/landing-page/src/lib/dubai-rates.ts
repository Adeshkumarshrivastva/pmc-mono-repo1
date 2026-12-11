import type { PackageId } from '@/lib/mind-check/catalog'

/*
 * Fixed AED rates for Dubai visitors: what is shown is exactly what is charged.
 * The session rate is repeated in apps/server booking.service.ts and apps/portal
 * lib/country-price.ts — change all three together.
 */
export const DUBAI_SESSION_AED = 100
export const formatAed = (amount: number) => `AED ${amount.toLocaleString('en-US')}`
export const DUBAI_SESSION_RATE = formatAed(DUBAI_SESSION_AED)

export const DUBAI_PACKAGES: Partial<Record<PackageId, { name: string; nameAr: string; aed: number }>> = {
  essential: { name: 'Essentials', nameAr: 'الأساسية', aed: 150 },
  growth: { name: 'Growth', nameAr: 'النمو', aed: 249 },
  advanced: { name: 'Advanced', nameAr: 'المتقدمة', aed: 450 },
  elite: { name: 'Elite Wellness Club', nameAr: 'نادي العافية المميز', aed: 1400 },
}
