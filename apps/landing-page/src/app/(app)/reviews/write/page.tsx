import ReviewForm from './_components/review-form'
import { pageMeta } from '@/lib/seo/meta'

export const metadata = {
  ...pageMeta('/reviews/write', 'Write a Review | Positive Mind Care Gurugram Psychiatrists', 'Share your experience with Positive Mind Care. Review your psychiatrist, therapist or Deep TMS treatment to help others find the right mental health care.'),
  robots: { index: false, follow: true },
}

export default function WriteReviewPage() {
  return (
    <section className="w-full bg-accent min-h-[70vh]">
      <div className="max-w-xl mx-auto px-4 py-10 sm:py-16">
        <ReviewForm />
      </div>
    </section>
  )
}
