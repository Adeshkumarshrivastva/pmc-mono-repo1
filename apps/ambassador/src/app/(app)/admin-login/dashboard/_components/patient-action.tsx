import { useState } from 'react'
import { Row } from '@tanstack/react-table'
import { MoreHorizontal } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useToast } from '@/hooks/use-toast'
import { trpc } from '@/client/trpc/client'
import { PatientsAmbassadorType } from '@/lib/types'

const ACTION_TYPES = {
  APPROVE: 'approve',
  REJECT: 'reject',
} as const

type ActionType = (typeof ACTION_TYPES)[keyof typeof ACTION_TYPES]

export default function PatientAction({
  row,
}: {
  row: Row<PatientsAmbassadorType>
}) {
  const data = row.original
  const [activeAction, setActiveAction] = useState<ActionType | null>(null)
  const { toast } = useToast()
  const utils = trpc.useUtils()

  const approvePatientMutation = trpc.enrollment.approvePatient.useMutation({
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Patient approved successfully',
      })
      utils.ambassador.getAllPatients.invalidate()
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Error approving patient, please try again',
        variant: 'destructive',
      })
    },
  })

  const rejectPatientMutation = trpc.enrollment.rejectPatient.useMutation({
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Patient rejected successfully',
      })
      utils.ambassador.getAllPatients.invalidate()
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Error rejecting patient, please try again',
        variant: 'destructive',
      })
    },
  })

  const handleAction = (action: ActionType) => setActiveAction(action)
  const handleClose = () => setActiveAction(null)

  const handleConfirm = () => {
    if (activeAction === ACTION_TYPES.APPROVE) {
      approvePatientMutation.mutate({ id: data.id })
    } else if (activeAction === ACTION_TYPES.REJECT) {
      rejectPatientMutation.mutate({ id: data.id })
    }
    handleClose()
  }

  return (
    <>
      <ConfirmationDialog
        isOpen={activeAction === ACTION_TYPES.APPROVE}
        onClose={handleClose}
        onConfirm={handleConfirm}
        title="Approve Patient"
        description="Are you sure you want to approve this user? This action cannot be undone."
        isLoading={approvePatientMutation.isPending}
      />

      <ConfirmationDialog
        isOpen={activeAction === ACTION_TYPES.REJECT}
        onClose={handleClose}
        onConfirm={handleConfirm}
        title="Reject User"
        description="Are you sure you want to reject this user? This action cannot be undone."
        isLoading={rejectPatientMutation.isPending}
      />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Open menu</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Actions</DropdownMenuLabel>
          <DropdownMenuItem
            onClick={() => navigator.clipboard.writeText(String(data.id))}
          >
            Copy ID
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => handleAction(ACTION_TYPES.APPROVE)}>
            Approve
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleAction(ACTION_TYPES.REJECT)}>
            Reject
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}

const ConfirmationDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  isLoading,
}: {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  description: string
  isLoading: boolean
}) => (
  <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <div className="flex items-center justify-between">
        <Button onClick={onClose} variant="secondary" size="lg">
          No
        </Button>
        <Button
          onClick={onConfirm}
          variant="destructive"
          size="lg"
          disabled={isLoading}
        >
          {isLoading ? 'Processing...' : 'Yes'}
        </Button>
      </div>
    </DialogContent>
  </Dialog>
)
