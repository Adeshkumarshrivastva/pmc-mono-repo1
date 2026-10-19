import { EyeIcon } from 'lucide-react'
import { useVideoContext } from '@/hooks/use-video-context'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

type RecordingPreviewDialogProps = {
  className?: string
  style?: React.CSSProperties
}

export default function RecordingPreviewDialog({
  className,
  style,
}: RecordingPreviewDialogProps) {
  const { previewUrl } = useVideoContext()

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="secondary" icon={<EyeIcon />}>
          Preview Recording
        </Button>
      </DialogTrigger>

      <DialogContent className={className} style={style}>
        <DialogHeader>
          <DialogTitle>Preview Recording</DialogTitle>
        </DialogHeader>
        <video
          className="aspect-video w-full rounded-lg bg-gray-800"
          id="preview"
          src={previewUrl}
          autoPlay
          controls
        />
      </DialogContent>
    </Dialog>
  )
}
