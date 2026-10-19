import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { XIcon } from 'lucide-react'
import FilePreview from '../file-preview'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import Uploader from './uploader'
import { Spinner } from '@/components/ui/spinner'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type FileData = { mimeType?: string } & Record<string, any>

type FileUploaderProps = React.ComponentProps<typeof Uploader> & {
  value?: File | FileData | null
  onValueChange?: (file: File | FileData | null) => void
  uploadHandler?: (
    file: File,
    onUploadProgress?: (args: { progress?: number }) => void,
  ) => Promise<FileData>
  getPreviewUrl?: (file: FileData) => string
}

export function FileUploader({
  value,
  onValueChange,
  uploadHandler,
  getPreviewUrl,
  className,
  style,
  ...props
}: FileUploaderProps) {
  const [progress, setProgress] = useState(0)

  const { toast } = useToast()

  const uploadImageMutation = useMutation({
    mutationFn: async (file: File | null) => {
      if (uploadHandler && file) {
        return uploadHandler(file, ({ progress }) => {
          setProgress(progress ?? 0)
        })
      }
      return file
    },
    onSuccess: onValueChange,
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to upload image',
        variant: 'destructive',
      })
    },
  })

  return (
    <div
      className={cn(
        'relative cursor-pointer overflow-hidden rounded-md',
        className,
      )}
      style={style}
    >
      {progress !== 0 && progress !== 1 ? (
        <div className="absolute left-0 right-0 top-0 h-1 overflow-hidden rounded-full">
          <div
            className="h-full bg-primary transition-all"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      ) : null}
      <Uploader
        {...props}
        onDropAccepted={(files) => {
          uploadImageMutation.mutate(files[0])
        }}
      />
      {uploadImageMutation.isPending ? (
        <Spinner className="absolute right-3 top-3 h-4 w-4" />
      ) : null}
      {value ? (
        <div className="relative mt-2">
          <FilePreview
            file={
              value instanceof File
                ? value
                : (value.url ?? getPreviewUrl?.(value))
            }
            mimeType={value instanceof File ? undefined : value.mimeType}
            hideExtraActions={true}
          />
          <button
            onClick={() => {
              uploadImageMutation.mutate(null)
            }}
            type="button"
            className="absolute left-6 top-1 flex items-center justify-center rounded bg-card p-1 text-card-foreground"
          >
            <XIcon className="h-3 w-3" />
          </button>
        </div>
      ) : null}
    </div>
  )
}
