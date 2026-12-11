'use client'

import { useState } from 'react'
import { Loader2, Star, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { createReview } from '@/payload/actions/reviews/reviews.actions'
import { reviewFormInput } from '@/payload/actions/reviews/reviews.input'

const RATING_LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent']

export default function ReviewForm() {
  const [name, setName] = useState('')
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [message, setMessage] = useState('')
  const [website, setWebsite] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [thanksOpen, setThanksOpen] = useState(false)

  const active = hover || rating

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    const parsed = reviewFormInput.safeParse({ name, rating, message, website })
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? 'Please check the form')
      return
    }

    setIsSubmitting(true)
    try {
      await createReview(parsed.data)
      setThanksOpen(true)
      setName('')
      setRating(0)
      setMessage('')
    } catch {
      toast.error('Could not submit your review. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <form onSubmit={onSubmit} className="space-y-6 rounded-2xl border bg-background p-6 shadow-sm sm:p-8">
        <div className="text-center">
          <h1 className="page-title text-primary">Rate your experience</h1>
          <p className="mt-1 text-sm text-muted-foreground">Your feedback helps us improve.</p>
        </div>

        <div className="flex flex-col items-center gap-2">
          <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`${n} star${n > 1 ? 's' : ''}`}
                onMouseEnter={() => setHover(n)}
                onClick={() => setRating(n)}
                className="p-1 transition-transform hover:scale-110"
              >
                <Star
                  className={`size-9 sm:size-10 ${
                    n <= active ? 'fill-amber-400 text-amber-400' : 'fill-transparent text-muted-foreground/40'
                  }`}
                />
              </button>
            ))}
          </div>
          <span className="h-5 text-sm font-medium text-amber-600">{RATING_LABELS[active]}</span>
        </div>

        <div className="space-y-2">
          <label htmlFor="review-name" className="text-sm font-medium">
            Your name
          </label>
          <Input
            id="review-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            placeholder="Enter your name"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="review-message" className="text-sm font-medium">
            Your review
          </label>
          <Textarea
            id="review-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={1000}
            rows={5}
            placeholder="Share details of your own experience"
          />
          <p className="text-right text-xs text-muted-foreground">{message.length}/1000</p>
        </div>

        {/* Honeypot, hidden from real users */}
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          className="hidden"
          aria-hidden
        />

        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
          Submit Review
        </Button>
      </form>

      <Dialog open={thanksOpen} onOpenChange={setThanksOpen}>
        <DialogContent className="bg-primary-foreground text-center sm:max-w-sm">
          <DialogHeader className="items-center">
            <CheckCircle2 className="mb-2 size-14 text-green-600" />
            <DialogTitle className="text-xl">Thanks for your review!</DialogTitle>
            <DialogDescription>It will appear on the website once our team approves it.</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </>
  )
}
