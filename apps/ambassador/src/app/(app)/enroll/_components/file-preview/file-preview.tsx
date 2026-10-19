import {
  DownloadIcon,
  EyeIcon,
  FileIcon,
  FileSpreadsheetIcon,
  LucideIcon,
} from 'lucide-react'
import { match, P } from 'ts-pattern'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn, resolveS3Url } from '@/lib/utils'
import PDFViewer from '@/components/mobile-input/pdf-viewer'

type FilePreviewProps = {
  file: File | string
  mimeType?: string
  className?: string
  style?: React.CSSProperties
  hideExtraActions?: boolean
}

export default function FilePreview({
  file,
  mimeType,
  className,
  style,
  hideExtraActions,
}: FilePreviewProps) {
  const fileName = typeof file === 'string' ? file : file.name

  let fileUrl: string | undefined
  if (file instanceof File && file.type.startsWith('image/')) {
    fileUrl = URL.createObjectURL(file)
  } else if (typeof file === 'string' && mimeType?.startsWith('image/')) {
    fileUrl = resolveS3Url(file)
  }

  let icon: React.ReactNode
  if (fileUrl) {
    icon = (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={fileUrl}
        alt={fileName ?? 'File Name'}
        className="h-12 w-12 rounded-md object-cover"
      />
    )
  } else {
    const FileIcon = MIME_TYPE_ICONS[mimeType ?? ''] ?? FileSpreadsheetIcon
    icon = (
      <FileIcon
        className="h-12 w-12 text-muted-foreground"
        strokeWidth={1.25}
      />
    )
  }

  const handleDownload = () => {
    if (typeof file === 'string') {
      window.open(resolveS3Url(file), '_blank')
    }
  }

  return (
    <div className={cn('flex items-center gap-2', className)} style={style}>
      {icon}
      <div className="max-w-40 space-y-1 truncate text-xs text-foreground">
        <div className="truncate">{fileName}</div>
        {mimeType ? (
          <div className="uppercase text-muted-foreground">{mimeType}</div>
        ) : null}
      </div>
      <div className="flex gap-2">
        {!hideExtraActions ? (
          <>
            <Button
              onClick={handleDownload}
              size="sm"
              icon={<DownloadIcon />}
              type="button"
            />

            <Dialog>
              <DialogTrigger>
                <Button size="sm" icon={<EyeIcon />} type="button" />
              </DialogTrigger>

              <DialogContent className="max-w-screen-lg overflow-hidden">
                <DialogHeader>
                  <DialogTitle>Preview</DialogTitle>
                </DialogHeader>

                {match(mimeType)
                  .with(P.string.startsWith('image/'), () => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      alt={fileName ?? 'File Name'}
                      src={fileUrl}
                      className="h-full w-full object-contain"
                    />
                  ))
                  .with('application/pdf', () => {
                    return <PDFViewer file={file} width={500} />
                  })

                  .otherwise(() => {
                    return (
                      <div className="flex h-full items-center justify-center text-muted-foreground">
                        Preview not available
                      </div>
                    )
                  })}
              </DialogContent>
            </Dialog>
          </>
        ) : null}
      </div>
    </div>
  )
}

const MIME_TYPE_ICONS: Record<string, LucideIcon> = {
  'application/pdf': FileIcon,
}
