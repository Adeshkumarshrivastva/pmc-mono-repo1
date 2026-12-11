import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { InferResponseType } from 'hono'
import { CheckIcon, StarIcon, XIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Spinner } from '@/components/ui/spinner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { honoClient, type HonoClient } from '@/lib/hono-client'
import dayjs from '@/lib/dayjs'

type ReviewsResponse = InferResponseType<HonoClient['server']['admin']['reviews']['$get'], 200>
type Review = ReviewsResponse['reviews'][number]
type StatusFilter = 'pending' | 'approved' | 'rejected' | 'all'

const STATUS_CLASSNAME: Record<Review['status'], string> = {
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  approved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  rejected: 'bg-red-100 text-red-800 border-red-200',
}

export const Route = createFileRoute('/_app/admin/reviews/')({
  component: AdminReviewsPage,
})

function AdminReviewsPage() {
  const [tab, setTab] = useState<StatusFilter>('pending')
  const queryClient = useQueryClient()

  const reviewsQuery = useQuery({
    queryKey: ['admin-reviews'],
    queryFn: async () => {
      const response = await honoClient.server.admin.reviews.$get()
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        throw new Error((body as { error?: string } | null)?.error ?? 'Failed to load reviews')
      }
      return (await response.json()) as ReviewsResponse
    },
  })

  const moderateMutation = useMutation({
    mutationFn: async ({ reviewId, status }: { reviewId: string; status: 'approved' | 'rejected' }) => {
      const response = await honoClient.server.admin.reviews[':reviewId'].$patch({
        param: { reviewId },
        json: { status },
      })
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        throw new Error((body as { error?: string } | null)?.error ?? 'Failed to update review')
      }
    },
    onSuccess: (_data, { status }) => {
      toast.success(status === 'approved' ? 'Review approved — now live on the website' : 'Review rejected')
      queryClient.invalidateQueries({ queryKey: ['admin-reviews'] })
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : 'Failed to update review'),
  })

  const reviews = reviewsQuery.data?.reviews ?? []
  const filtered = tab === 'all' ? reviews : reviews.filter((review) => review.status === tab)
  const counts = {
    pending: reviews.filter((r) => r.status === 'pending').length,
    approved: reviews.filter((r) => r.status === 'approved').length,
    rejected: reviews.filter((r) => r.status === 'rejected').length,
    all: reviews.length,
  }

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Reviews</h1>
        <p className="text-muted-foreground mt-2">
          Approve or reject reviews submitted on the website. Approved reviews show up at
          positivemindcare.com/reviews/all.
        </p>
      </div>

      <Tabs value={tab} onValueChange={(value) => setTab(value as StatusFilter)} className="mb-6">
        <TabsList>
          <TabsTrigger value="pending" className="gap-1.5">
            Pending <span className="text-xs text-muted-foreground">{counts.pending}</span>
          </TabsTrigger>
          <TabsTrigger value="approved" className="gap-1.5">
            Approved <span className="text-xs text-muted-foreground">{counts.approved}</span>
          </TabsTrigger>
          <TabsTrigger value="rejected" className="gap-1.5">
            Rejected <span className="text-xs text-muted-foreground">{counts.rejected}</span>
          </TabsTrigger>
          <TabsTrigger value="all" className="gap-1.5">
            All <span className="text-xs text-muted-foreground">{counts.all}</span>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {reviewsQuery.isPending ? (
        <div className="flex h-40 items-center justify-center gap-2">
          <Spinner />
          <span className="text-muted-foreground text-sm">Loading reviews...</span>
        </div>
      ) : reviewsQuery.isError ? (
        <div className="flex h-40 items-center justify-center rounded-lg border text-sm text-destructive">
          {reviewsQuery.error instanceof Error ? reviewsQuery.error.message : 'Failed to load reviews'}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex h-40 items-center justify-center rounded-lg border text-sm text-muted-foreground">
          No {tab === 'all' ? '' : tab} reviews
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((review) => {
            const isPending =
              moderateMutation.isPending && moderateMutation.variables?.reviewId === review.id
            return (
              <div key={review.id} className="rounded-lg border p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{review.name}</span>
                      <Badge variant="outline" className={STATUS_CLASSNAME[review.status]}>
                        {review.status}
                      </Badge>
                    </div>
                    <div className="mt-1 flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <StarIcon
                          key={i}
                          className={`size-3.5 ${
                            i < review.rating ? 'fill-amber-400 text-amber-400' : 'fill-transparent text-muted-foreground/40'
                          }`}
                        />
                      ))}
                      <span className="ml-1 text-xs text-muted-foreground">
                        {dayjs(review.createdAt).format('D MMM YYYY, h:mm A')}
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-line text-sm text-foreground/90">{review.message}</p>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    {review.status !== 'approved' && (
                      <Button
                        size="sm"
                        disabled={isPending}
                        onClick={() => moderateMutation.mutate({ reviewId: review.id, status: 'approved' })}
                        className="gap-1.5"
                      >
                        <CheckIcon className="size-4" />
                        Approve
                      </Button>
                    )}
                    {review.status !== 'rejected' && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isPending}
                        onClick={() => moderateMutation.mutate({ reviewId: review.id, status: 'rejected' })}
                        className="gap-1.5"
                      >
                        <XIcon className="size-4" />
                        Reject
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
