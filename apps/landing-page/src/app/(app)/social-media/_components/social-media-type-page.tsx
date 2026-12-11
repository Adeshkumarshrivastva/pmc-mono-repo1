import { getPayloadClient } from '@/lib/payload'
import type { SocialMedia } from '@/payload/types'
import NewsletterCard from './newsletter-card'
import SocialMediaCard from './social-media-card'

type PostType = NonNullable<SocialMedia['type']>

export default async function SocialMediaTypePage({ type, heading }: { type: PostType; heading: string }) {
  const payload = await getPayloadClient()
  const posts = await payload.find({
    collection: 'social-media',
    where: { type: { equals: type } },
    sort: '-publishedAt',
    limit: 100,
    depth: 1,
  })

  return (
    <section className="w-full bg-accent">
      <div className="max-w-7xl mx-auto px-4 py-10 sm:py-14 md:py-20 lg:py-24">
        <div className="mb-10 text-center sm:mb-12 md:mb-16">
          <p className="mb-2 text-sm font-medium uppercase tracking-[0.2em] text-card">Social Media</p>
          <h1 className="page-title text-primary">{heading}</h1>
          <div className="mx-auto mt-4 h-1 w-16 rounded-full bg-card" />
        </div>
        {posts.docs.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground">
            No {heading.toLowerCase()} to show yet. Check back soon!
          </div>
        ) : (
          // Max 3 per row, filled left to right; items-start lets each card keep
          // its media's own height rather than stretching to the tallest in the row.
          <div className="grid grid-cols-1 items-start gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.docs.map((post) =>
              post.type === 'newsletter' ? (
                <NewsletterCard key={post.id} post={post} />
              ) : (
                <SocialMediaCard key={post.id} post={post} />
              ),
            )}
          </div>
        )}
      </div>
    </section>
  )
}
