import { getPayloadClient } from '@/lib/payload'
import { getURLFromMedia, getWebinarImage } from '@/payload/utils'
import type { Webinar } from '@/payload/types'
import WebinarCard, { type WebinarCardData } from '../_components/webinar-card'

export default async function WebinarsPage() {
  return (
    <section className="w-full bg-accent">
      <div className="max-w-7xl mx-auto px-4 py-10 sm:py-14 md:py-20 lg:py-24">
        <div className="mb-10 text-center sm:mb-12 md:mb-16">
          <h1 className="page-title text-primary">
            Explore Our Webinars
          </h1>
        </div>
        <WebinarGrid />
      </div>
    </section>
  )
}

async function WebinarGrid() {
  const payload = await getPayloadClient()
  const webinars = await payload.find({ collection: 'webinars', sort: '-date' })

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {webinars.docs.map((webinar) => (
        <WebinarCard key={webinar.id} webinar={toCardData(webinar)} />
      ))}
    </div>
  )
}

// Only plain, serializable fields go to the client card; the date is formatted here to avoid hydration mismatch
function toCardData(webinar: Webinar): WebinarCardData {
  const image = getWebinarImage(webinar)
  return {
    title: webinar.title,
    slug: webinar.slug,
    imageUrl: image ? getURLFromMedia(image) : null,
    speakerName: webinar.speaker?.name,
    speakerProfession: webinar.speaker?.profession,
    date: new Date(webinar.date).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
  }
}
