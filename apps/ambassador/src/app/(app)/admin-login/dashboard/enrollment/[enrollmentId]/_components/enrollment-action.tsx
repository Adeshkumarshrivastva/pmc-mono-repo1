'use client'

import { useState } from 'react'
import { trpc } from '@/client/trpc/client'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { cn, getErrorMessage } from '@/lib/utils'
import { CheckCircle2, MessageSquare, XCircle } from 'lucide-react'
import QueryInput from '../../../_components/query-input'

type EnrollmentActionProps = {
  id: string
  className?: string
  style?: React.CSSProperties
}

export default function EnrollmentAction({ id, className, style }: EnrollmentActionProps) {
  const { toast } = useToast()
  const utils = trpc.useUtils()
  const [activeAction, setActiveAction] = useState<'approve' | 'reject' | 'query' | null>(null)

  const rejectUserMutation = trpc.enrollment.rejectEnrollment.useMutation({
    onSuccess: () => {
      toast({ title: 'Application Rejected', description: 'The application has been rejected.' })
      utils.enrollment.getAllEnrollments.invalidate()
    },
    onError: (error) => {
      toast({ title: 'Error', description: getErrorMessage(error), variant: 'destructive' })
    },
  })

  const approveUserMutation = trpc.enrollment.approveEnrollment.useMutation({
    onSuccess: () => {
      toast({ title: 'Application Approved', description: 'The ambassador has been approved.' })
      utils.enrollment.getAllEnrollments.invalidate()
    },
    onError: (error) => {
      toast({ title: 'Error', description: getErrorMessage(error), variant: 'destructive' })
    },
  })

  const handleConfirm = () => {
    if (activeAction === 'approve') approveUserMutation.mutate({ id })
    if (activeAction === 'reject') rejectUserMutation.mutate({ id })
    setActiveAction(null)
  }

  return (
    <>
      <Dialog open={activeAction === 'approve'} onOpenChange={(open) => !open && setActiveAction(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Approve Ambassador</DialogTitle>
            <DialogDescription>
              Are you sure you want to approve this application? The ambassador will gain access to their dashboard.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" size="sm" className="px-4" onClick={() => setActiveAction(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              className="bg-emerald-600 px-4 text-white hover:bg-emerald-700"
              onClick={handleConfirm}
              disabled={approveUserMutation.isPending}
            >
              {approveUserMutation.isPending ? 'Approving...' : 'Approve'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={activeAction === 'reject'} onOpenChange={(open) => !open && setActiveAction(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Application</DialogTitle>
            <DialogDescription>
              Are you sure you want to reject this application? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" size="sm" className="px-4" onClick={() => setActiveAction(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              className="bg-red-600 px-4 text-white hover:bg-red-700"
              onClick={handleConfirm}
              disabled={rejectUserMutation.isPending}
            >
              {rejectUserMutation.isPending ? 'Rejecting...' : 'Reject'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {activeAction === 'query' && (
        <QueryInput open={true} handleClose={() => setActiveAction(null)} applicationId={id} />
      )}

      <div className={cn('flex items-center gap-2', className)} style={style}>
        <Button
          size="sm"
          className="gap-2 bg-emerald-600 px-4 font-medium text-white hover:bg-emerald-700"
          onClick={() => setActiveAction('approve')}
          disabled={approveUserMutation.isPending}
        >
          <CheckCircle2 className="h-4 w-4" />
          Approve
        </Button>

        <Button
          size="sm"
          variant="outline"
          className="gap-2 border-slate-300 px-4 font-medium text-slate-600 hover:bg-slate-50"
          onClick={() => setActiveAction('query')}
        >
          <MessageSquare className="h-4 w-4" />
          Query
        </Button>

        <Button
          size="sm"
          className="gap-2 bg-red-600 px-4 font-medium text-white hover:bg-red-700"
          onClick={() => setActiveAction('reject')}
          disabled={rejectUserMutation.isPending}
        >
          <XCircle className="h-4 w-4" />
          Reject
        </Button>
      </div>
    </>
  )
}
