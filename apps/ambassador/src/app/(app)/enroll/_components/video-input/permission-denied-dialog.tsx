import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { useVideoContext } from '@/hooks/use-video-context'

type PermissionDeniedDialogProps = {
  className?: string
  style?: React.CSSProperties
}

export default function PermissionDeniedDialog({
  className,
  style,
}: PermissionDeniedDialogProps) {
  const { cancelRecording } = useVideoContext()

  return (
    <AlertDialog defaultOpen>
      <AlertDialogContent className={className} style={style}>
        <AlertDialogHeader>
          <AlertDialogTitle>Permissions Denied</AlertDialogTitle>
          <AlertDialogDescription>
            We need camera and microphone access to record videos. Please allow
            them in your device settings if you&apos;d like to record.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel asChild>
            <Button variant="outline" onClick={cancelRecording}>
              Close
            </Button>
          </AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
