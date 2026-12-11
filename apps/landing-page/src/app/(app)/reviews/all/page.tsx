import { getPayloadClient } from '@/lib/payload'
import { ReviewCard } from './_components/review-card'
import { pageMeta } from '@/lib/seo/meta'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta('/reviews/all', 'All Patient Reviews | Positive Mind Care Gurugram Clinic', 'Browse every verified patient review of Positive Mind Care psychiatrists, therapists and Deep TMS treatment in Gurugram. Honest feedback from real patients.')

function timeAgo(date: string) {
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86_400_000)
  if (days < 1) return 'Today'
  if (days < 7) return `${days} day${days > 1 ? 's' : ''} ago`
  if (days < 30) return `${Math.floor(days / 7)} week${days >= 14 ? 's' : ''} ago`
  if (days < 365) return `${Math.floor(days / 30)} month${days >= 60 ? 's' : ''} ago`
  return `${Math.floor(days / 365)} year${days >= 730 ? 's' : ''} ago`
}

export default async function AllReviewsPage() {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'reviews',
    where: { status: { equals: 'approved' } },
    sort: '-createdAt',
    limit: 200,
    pagination: false,
  })

  const total = docs.length

  return (
    <section className="w-full bg-accent min-h-[70vh]">
      <div className="max-w-5xl mx-auto px-4 py-10 sm:py-16">
        <div className="mb-10 text-center sm:mb-14">
          <h1 className="page-title text-primary">
            Real Stories, Real Change
          </h1>
          <p className="mt-3 text-muted-foreground sm:text-lg">Honest words from real persons, in their own voice.</p>
        </div>

        {total === 0 ? (
          <p className="py-10 text-center text-muted-foreground">No reviews yet.</p>
        ) : (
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
        )}
      </div>
    </section>
  )
}
