import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { GULF_CITY_SLUGS, GULF_MAP, gulfMetadata } from '@/lib/seo/gulf'
import DubaiPage from '../_components/dubai-page'

type Props = { params: Promise<{ city: string }> }

export const dynamicParams = false
export const dynamic = 'force-dynamic'

export function generateStaticParams() {
  return GULF_CITY_SLUGS.map((city) => ({ city }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const place = GULF_MAP[(await params).city]
  return place ? gulfMetadata(place) : {}
}

export default async function Page({ params }: Props) {
  const place = GULF_MAP[(await params).city]
  if (!place || place.slug === 'dubai') return notFound()
  return <DubaiPage place={place} />
}
