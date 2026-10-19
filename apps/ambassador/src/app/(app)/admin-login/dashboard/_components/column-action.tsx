import { useState, useTransition } from 'react'
import { Row } from '@tanstack/react-table'
import { CheckCircle2, MessageSquare, Pencil, Trash2, XCircle } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { EnrollmentsType } from '@/types/enrollment-schema'
import QueryInput from './query-input'
import { trpc } from '@/client/trpc/client'
import { useRouter } from 'next/navigation'
import { deleteEnrollmentAction } from './delete-enrollment.action'
import { editEnrollmentAction } from './edit-enrollment.action'
import { FileUploader } from '@/app/(app)/enroll/_components/file-uploader/file-uploader'
import { uploadFile } from '@/lib/upload'

const ACTION_TYPES = {
  APPROVE: 'approve',
  REJECT: 'reject',
  QUERY: 'query',
  DELETE: 'delete',
  EDIT: 'edit',
} as const

type ActionType = (typeof ACTION_TYPES)[keyof typeof ACTION_TYPES]

export default function ColumnsAction({ row }: { row: Row<EnrollmentsType> }) {
  const data = row.original
  const [activeAction, setActiveAction] = useState<ActionType | null>(null)
  const { toast } = useToast()
  const utils = trpc.useUtils()
  const router = useRouter()

  const isPending = data.status === 'PENDING'
  const [isDeleting, startDeleteTransition] = useTransition()

  const approveUserMutation = trpc.enrollment.approveEnrollment.useMutation({
    onSuccess: () => {
      toast({ title: 'Approved', description: `${data.name} has been approved successfully.` })
      utils.enrollment.getAllEnrollments.invalidate()
      router.refresh()
    },
    onError: () => {
      toast({ title: 'Error', description: 'Could not approve. Please try again.', variant: 'destructive' })
    },
  })

  const rejectUserMutation = trpc.enrollment.rejectEnrollment.useMutation({
    onSuccess: () => {
      toast({ title: 'Rejected', description: `${data.name}'s application has been rejected.` })
      utils.enrollment.getAllEnrollments.invalidate()
      router.refresh()
    },
    onError: () => {
      toast({ title: 'Error', description: 'Could not reject. Please try again.', variant: 'destructive' })
    },
  })

  const handleClose = () => setActiveAction(null)

  const handleConfirm = () => {
    if (activeAction === ACTION_TYPES.APPROVE) {
      approveUserMutation.mutate({ id: data.id })
      handleClose()
    } else if (activeAction === ACTION_TYPES.REJECT) {
      rejectUserMutation.mutate({ id: data.id })
      handleClose()
    } else if (activeAction === ACTION_TYPES.DELETE) {
      handleClose()
      startDeleteTransition(async () => {
        try {
          await deleteEnrollmentAction(data.id)
          toast({ title: 'Deleted', description: `${data.name}'s enrollment has been deleted.` })
          utils.enrollment.getAllEnrollments.invalidate()
          router.refresh()
        } catch {
          toast({ title: 'Error', description: 'Could not delete. Please try again.', variant: 'destructive' })
        }
      })
    }
  }

  return (
    <>
      <ConfirmationDialog
        isOpen={activeAction === ACTION_TYPES.APPROVE}
        onClose={handleClose}
        onConfirm={handleConfirm}
        title="Approve Ambassador"
        description={`Are you sure you want to approve ${data.name}? They will be able to log in to their ambassador dashboard.`}
        isLoading={approveUserMutation.isPending}
        confirmLabel="Approve"
        confirmClassName="bg-emerald-600 hover:bg-emerald-700 text-white"
      />

      <ConfirmationDialog
        isOpen={activeAction === ACTION_TYPES.REJECT}
        onClose={handleClose}
        onConfirm={handleConfirm}
        title="Reject Application"
        description={`Are you sure you want to reject ${data.name}'s application? This action cannot be undone.`}
        isLoading={rejectUserMutation.isPending}
        confirmLabel="Reject"
        confirmClassName="bg-red-600 hover:bg-red-700 text-white"
      />

      <ConfirmationDialog
        isOpen={activeAction === ACTION_TYPES.DELETE}
        onClose={handleClose}
        onConfirm={handleConfirm}
        title="Delete Enrollment"
        description={`Are you sure you want to permanently delete ${data.name}'s enrollment? This cannot be undone.`}
        isLoading={isDeleting}
        confirmLabel="Delete"
        confirmClassName="bg-red-600 hover:bg-red-700 text-white"
      />

      {activeAction === ACTION_TYPES.QUERY && (
        <QueryInput open={true} handleClose={handleClose} applicationId={data.id} />
      )}

      {activeAction === ACTION_TYPES.EDIT && (
        <EditDialog
          data={data}
          isOpen={true}
          onClose={handleClose}
          onSuccess={() => {
            utils.enrollment.getAllEnrollments.invalidate()
            router.refresh()
          }}
        />
      )}

      <div className="flex items-center gap-1.5">
        {isPending && (
          <>
            <Button
              size="sm"
              className="h-8 gap-1.5 bg-emerald-600 px-3 text-xs font-medium text-white hover:bg-emerald-700"
              onClick={() => setActiveAction(ACTION_TYPES.APPROVE)}
              disabled={approveUserMutation.isPending}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Approve
            </Button>

            <Button
              size="sm"
              className="h-8 gap-1.5 bg-red-600 px-3 text-xs font-medium text-white hover:bg-red-700"
              onClick={() => setActiveAction(ACTION_TYPES.REJECT)}
              disabled={rejectUserMutation.isPending}
            >
              <XCircle className="h-3.5 w-3.5" />
              Reject
            </Button>

            <Button
              size="sm"
              variant="outline"
              className="h-8 gap-1.5 border-slate-300 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
              onClick={() => setActiveAction(ACTION_TYPES.QUERY)}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Query
            </Button>
          </>
        )}

        <Button
          size="sm"
          variant="ghost"
          className="h-8 w-8 p-0 text-slate-400 hover:bg-blue-50 hover:text-blue-600"
          onClick={() => setActiveAction(ACTION_TYPES.EDIT)}
          title="Edit enrollment"
        >
          <Pencil className="h-4 w-4" />
        </Button>

        <Button
          size="sm"
          variant="ghost"
          className="h-8 w-8 p-0 text-slate-400 hover:bg-red-50 hover:text-red-600"
          onClick={() => setActiveAction(ACTION_TYPES.DELETE)}
          disabled={isDeleting}
          title="Delete enrollment"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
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
  confirmLabel,
  confirmClassName,
}: {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  description: string
  isLoading: boolean
  confirmLabel: string
  confirmClassName: string
}) => (
  <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle className="text-base">{title}</DialogTitle>
        <DialogDescription className="text-sm text-muted-foreground">
          {description}
        </DialogDescription>
      </DialogHeader>
      <div className="flex justify-end gap-3 pt-2">
        <Button onClick={onClose} variant="outline" size="sm" className="px-4">
          Cancel
        </Button>
        <Button
          onClick={onConfirm}
          size="sm"
          className={`px-4 ${confirmClassName}`}
          disabled={isLoading}
        >
          {isLoading ? 'Processing...' : confirmLabel}
        </Button>
      </div>
    </DialogContent>
  </Dialog>
)

const FILE_ACCEPT = {
  'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.bmp', '.webp'],
  'application/pdf': ['.pdf'],
}

function EditDialog({
  data,
  isOpen,
  onClose,
  onSuccess,
}: {
  data: EnrollmentsType
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}) {
  const { toast } = useToast()
  const [isPending, startTransition] = useTransition()
  const [values, setValues] = useState({
    name: data.name,
    email: data.email,
    mobileNumber: data.mobileNumber,
    educationalQualification: data.educationalQualification,
    currentProfession: data.currentProfession,
    designation: data.designation,
  })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [govDoc, setGovDoc] = useState<Record<string, any> | null>(data.governmentDocument)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [eduDoc, setEduDoc] = useState<Record<string, any> | null>(data.educationalDocument)

  const handleSubmit = () => {
    startTransition(async () => {
      try {
        await editEnrollmentAction(data.id, {
          ...values,
          governmentDocument: govDoc
            ? { url: govDoc.url, mimeType: govDoc.mimeType, fileName: govDoc.fileName, bucket: govDoc.bucket }
            : undefined,
          educationalDocument: eduDoc
            ? { url: eduDoc.url, mimeType: eduDoc.mimeType, fileName: eduDoc.fileName, bucket: eduDoc.bucket }
            : undefined,
        })
        toast({ title: 'Updated', description: `${data.name}'s enrollment has been updated.` })
        onSuccess()
        onClose()
      } catch {
        toast({ title: 'Error', description: 'Could not update. Please try again.', variant: 'destructive' })
      }
    })
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-base">Edit Enrollment</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Update details for {data.name}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Name</Label>
              <Input
                value={values.name}
                onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
                className="h-8 text-sm"
                disabled={isPending}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Mobile Number</Label>
              <Input
                value={values.mobileNumber}
                onChange={(e) => setValues((v) => ({ ...v, mobileNumber: e.target.value }))}
                className="h-8 text-sm"
                disabled={isPending}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Email</Label>
            <Input
              value={values.email}
              onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
              className="h-8 text-sm"
              type="email"
              disabled={isPending}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Educational Qualification</Label>
              <Input
                value={values.educationalQualification}
                onChange={(e) => setValues((v) => ({ ...v, educationalQualification: e.target.value }))}
                className="h-8 text-sm"
                disabled={isPending}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Designation</Label>
              <Input
                value={values.designation}
                onChange={(e) => setValues((v) => ({ ...v, designation: e.target.value }))}
                className="h-8 text-sm"
                disabled={isPending}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Current Profession</Label>
            <Input
              value={values.currentProfession}
              onChange={(e) => setValues((v) => ({ ...v, currentProfession: e.target.value }))}
              className="h-8 text-sm"
              disabled={isPending}
            />
          </div>

          <div className="grid grid-cols-2 gap-4 pt-1">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Government ID</Label>
              <FileUploader
                value={govDoc}
                onValueChange={setGovDoc}
                uploadHandler={uploadFile}
                accept={FILE_ACCEPT}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Educational Document</Label>
              <FileUploader
                value={eduDoc}
                onValueChange={setEduDoc}
                uploadHandler={uploadFile}
                accept={FILE_ACCEPT}
              />
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Button onClick={onClose} variant="outline" size="sm" className="px-4" disabled={isPending}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            size="sm"
            className="bg-blue-600 px-4 text-white hover:bg-blue-700"
            disabled={isPending}
          >
            {isPending ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
