import Link from 'next/link'
import { getPayloadClient } from '@/lib/payload'
import { ReviewCard } from '../reviews/all/_components/review-card'
import { RatingStars } from '../reviews/_components/rating-stars'
import { getGoogleReviews, GOOGLE_REVIEWS_URL, GOOGLE_WRITE_REVIEW_URL } from '@/lib/google-reviews'

function timeAgo(date: string) {
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86_400_000)
  if (days < 1) return 'Today'
  if (days < 7) return `${days} day${days > 1 ? 's' : ''} ago`
  if (days < 30) return `${Math.floor(days / 7)} week${days >= 14 ? 's' : ''} ago`
  if (days < 365) return `${Math.floor(days / 30)} month${days >= 60 ? 's' : ''} ago`
  return `${Math.floor(days / 365)} year${days >= 730 ? 's' : ''} ago`
}

export default async function HomeReviewsSection() {
  const google = await getGoogleReviews()
  if (google) {
    return (
      <section className="w-full bg-accent">
        <div className="max-w-5xl mx-auto px-4 section-y">
          <div className="mb-6 text-center sm:mb-6">
            <h2 className="section-title text-primary">What Our Patients Say on Google</h2>
            <div className="mt-3 flex items-center justify-center gap-3">
              <span className="text-2xl font-semibold text-primary">{google.rating.toFixed(1)}</span>
              <RatingStars rating={google.rating} className="size-5" />
              <span className="text-sm text-muted-foreground">({google.total} Google reviews)</span>
            </div>
          </div>
          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {google.reviews.map((r, i) => (
              <ReviewCard key={i} name={r.name} rating={r.rating} message={r.text} timeAgo={r.relativeTime} photoUrl={r.photoUrl} profileUrl={r.authorUrl} source="google" />
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-center">
            <a href={GOOGLE_REVIEWS_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline">
              See all reviews on Google →
            </a>
            <a href={GOOGLE_WRITE_REVIEW_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline">
              Write a Google review
            </a>
          </div>
        </div>
      </section>
    )
  }

  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'reviews',
    where: { status: { equals: 'approved' } },
    sort: '-createdAt',
    limit: 6,
    depth: 0,
  })

  if (docs.length === 0) return null

  return (
    <section className="w-full bg-accent">
      <div className="max-w-5xl mx-auto px-4 section-y">
        <div className="mb-6 text-center sm:mb-6">
          <h2 className="section-title text-primary">
            Real Stories, Real Change
          </h2>
          <p className="mt-3 text-muted-foreground sm:text-lg">Honest words from real persons, in their own voice.</p>
        </div>

        <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {docs.map((review) => (
            <ReviewCard
              key={review.id}
              name={review.name}
              rating={review.rating}
              message={review.message}
              timeAgo={timeAgo(review.createdAt)}
            />
          ))}
        </ul>

        <div className="mt-8 text-center">
          <Link href="/reviews/all" className="font-medium text-primary hover:underline">
            See all reviews →
          </Link>
        </div>
      </div>
    </section>
  )
}
