import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { getURLFromMedia, getWebinarImage } from '@/payload/utils'
import { getWebinar } from '@/payload/actions'

interface WebinarPageProps {
  params: Promise<{ webinarSlug: string }>
}

export default async function WebinarPage({ params }: WebinarPageProps) {
  const { webinarSlug } = await params
  const webinar = await getWebinar({ webinarSlug })

  if (!webinar) {
    return notFound()
  }

  const image = getWebinarImage(webinar)

  return (
    <main className="w-full bg-accent">
      <div className="max-w-7xl mx-auto py-12 px-4">
        {webinar.videoLink ? (
          <div className="mb-8">
            <iframe
              src={webinar.videoLink}
              title={webinar.title}
              allowFullScreen
              className="w-full rounded-2xl aspect-video"
            />
          </div>
        ) : image ? (
          // Shown whole (not cropped) — webinar images are usually posters with text on them
          <div className="mb-8 flex justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getURLFromMedia(image)}
              alt={webinar.title}
              className="max-h-[75vh] w-auto max-w-full rounded-2xl shadow-lg"
            />
          </div>
        ) : null}
        <h1 className="text-3xl font-bold mb-2">{webinar.title}</h1>
        <p className="text-muted-foreground mb-6">
          {new Date(webinar.date).toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </p>

        {webinar.description && (
          <article className="prose prose-lg max-w-none mb-10">
            <RichText data={webinar.description} disableContainer />
          </article>
        )}

        {/* speaker.image is the webinar's own image (shown above), not a speaker headshot */}
        {(webinar.speaker?.name || webinar.speaker?.profession) && (
          <section aria-labelledby="speaker-title" className="space-y-3">
            <h2 id="speaker-title" className="text-xl font-semibold">
              About the speaker
            </h2>
            <div>
              <p className="font-medium text-lg">{webinar.speaker.name}</p>
              {webinar.speaker.profession && (
                <p className="text-sm text-muted-foreground">{webinar.speaker.profession}</p>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  )
}
