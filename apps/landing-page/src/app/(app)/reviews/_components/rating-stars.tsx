import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'

export function RatingStars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className="flex gap-0.5" aria-label={`${rating.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={cn(
            className,
            Math.round(rating) >= n ? 'fill-amber-400 text-amber-400' : 'fill-muted text-muted',
          )}
        />
      ))}
    </span>
  )
}
