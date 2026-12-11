import { getPayloadClient } from '@/lib/payload'
import type { Offer } from '@/payload/types'
import OffersClient from './_components/offers-client'

export default async function OffersPage() {
  let offers: Offer[] = []

  try {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: 'offers',
      depth: 1,
      limit: 100,
      where: { isActive: { equals: true } },
      sort: ['order', '-createdAt'],
    })
    offers = result.docs as Offer[]
  } catch (error) {
    console.error('[OffersPage] Failed to load offers:', error)
  }

  return (
    <section className="w-full bg-accent">
      <div className="max-w-7xl mx-auto px-4 py-6 sm:py-8">
        <div className="mb-6 text-center sm:mb-8">
          <h1 className="page-title text-primary">Offers</h1>
          <div className="mx-auto mt-3 h-1 w-16 rounded-full bg-card" />
          <p className="mt-3 text-base text-muted-foreground">
            Our latest offers and deals — tap any offer to view it full screen
          </p>
        </div>
        <OffersClient offers={offers} />
      </div>
    </section>
  )
}
