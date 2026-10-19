'use client'

import { match, P } from 'ts-pattern'
import { CameraIcon, InfoIcon } from 'lucide-react'
import PermissionDeniedDialog from './permission-denied-dialog'
import MediaCaptureDialog from './media-capture-dialog'
import {
  useVideoContext,
  VideoContextProvider,
} from '@/hooks/use-video-context'
import RecordingPreviewDialog from './recording-preview-dialog'
import { ErrorMessage } from '@/components/ui/error-message'
import { Button } from '@/components/ui/button'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type FileData = Record<string, any>

type VideoInputProps = {
  value?: File | FileData | null
  onValueChange?: (file: File | FileData | null) => void
  videoUploadHandler?: (
    file: File,
    onUploadProgress?: (args: { progress?: number }) => void,
  ) => Promise<FileData>
  getPreviewUrl?: (file: FileData) => string
  duration?: number
  description?: string
  extraContent?: React.ReactNode
}

function VideoInputComponent({
  duration = 20,
  description,
  extraContent,
}: VideoInputProps) {
  const {
    recorderStatus,
    initializeRecorder,
    permissionsQuery,
    mediaStreamQuery,
  } = useVideoContext()

  return (
    <div className="flex items-center justify-start gap-4">
      <div>
        <Button
          type="button"
          className="mb-1"
          icon={<CameraIcon />}
          onClick={initializeRecorder}
          loading={mediaStreamQuery.isFetching}
        >
          Start Recording
        </Button>
        {permissionsQuery.data === true ? (
          <div className="text-warning flex items-center gap-2 text-xs">
            <InfoIcon className="size-4" />
            Need permissions
          </div>
        ) : null}
      </div>
      {match(recorderStatus)
        .with({ state: 'permission-denied' }, () => <PermissionDeniedDialog />)
        .with({ state: 'recording-saved' }, () => <RecordingPreviewDialog />)
        .with({ state: 'error' }, ({ error }) => (
          <ErrorMessage title="Error recording video" description={error} />
        ))
        .with(
          {
            state: P.union(
              'permission-granted',
              'prerecording-timer',
              'recording',
              'recording-complete',
            ),
          },
          () => (
            <MediaCaptureDialog
              duration={duration}
              description={description}
              extraContent={extraContent}
            />
          ),
        )
        .otherwise(() => null)}
    </div>
  )
}

export function VideoInput(props: VideoInputProps) {
  return (
    <VideoContextProvider
      onValueChange={props.onValueChange}
      value={props.value}
      videoUploadHandler={props.videoUploadHandler}
      getPreviewUrl={props.getPreviewUrl}
    >
      <VideoInputComponent {...props} />
    </VideoContextProvider>
  )
}
