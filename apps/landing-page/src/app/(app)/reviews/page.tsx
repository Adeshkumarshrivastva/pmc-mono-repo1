import Link from 'next/link'
import { PenLine, Star, Users } from 'lucide-react'
import { pageMeta } from '@/lib/seo/meta'

export const metadata = pageMeta('/reviews', 'Patient Reviews & Testimonials | Positive Mind Care', 'Read real patient reviews and testimonials for Positive Mind Care psychiatrists, psychologists and Deep TMS treatment in Gurugram. Share your own experience.')

export default function ReviewsPage() {
  return (
    <section className="w-full bg-accent min-h-[70vh]">
      <div className="max-w-3xl mx-auto px-4 py-10 sm:py-16">
        <div className="mb-10 text-center sm:mb-14">
          <h1 className="page-title text-primary">Reviews</h1>
          <p className="mt-3 text-muted-foreground sm:text-lg">Read what our patients have to say, or share your own experience.</p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Link
            href="/reviews/all"
            className="group flex flex-col items-center gap-4 rounded-2xl border border-border bg-white p-8 text-center shadow-md ring-1 ring-primary/10 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
          >
            <span className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Users className="size-7" />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-primary">See Reviews</h2>
              <p className="mt-1 flex items-center justify-center gap-1 text-sm text-muted-foreground">
                <Star className="size-4 fill-current text-amber-500" />
                Read patient experiences
              </p>
            </div>
          </Link>

          <Link
            href="/reviews/write"
            className="group flex flex-col items-center gap-4 rounded-2xl border border-border bg-white p-8 text-center shadow-md ring-1 ring-primary/10 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
          >
            <span className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <PenLine className="size-7" />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-primary">Write a Review</h2>
              <p className="mt-1 text-sm text-muted-foreground">Share your experience with us</p>
            </div>
          </Link>
        </div>
      </div>
    </section>
  )
}
