import React, { useEffect, useRef } from 'react'
import { match } from 'ts-pattern'
import { PlayIcon, RefreshCcwIcon, SaveIcon } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import invariant from 'tiny-invariant'
import Timer, { TimerRef } from './timer'
import MediaDeviceSelector from './media-device-selector'
import { cn } from '@/lib/utils'
import { useVideoContext } from '@/hooks/use-video-context'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

type MediaCaptureDialogProps = {
  duration: number
  description?: string
  extraContent?: React.ReactNode
}

export default function MediaCaptureDialog({
  duration,
  description,
  extraContent,
}: MediaCaptureDialogProps) {
  const {
    recorderStatus,
    startRecording,
    stopRecording,
    retakeRecording,
    saveRecording,
    cancelRecording,
    showPrecordingTimer,
    previewUrl,
    mediaStreamQuery,
  } = useVideoContext()

  const livePreviewVideoRef = useRef<React.ElementRef<'video'>>(null)
  const timerRef = useRef<TimerRef>(null)

  useEffect(
    function updateVideoLivePreviewSrc() {
      if (mediaStreamQuery.status === 'success') {
        // moving the assignment to the next tick, so that the video component would be present
        new Promise((resolve) => {
          setTimeout(resolve)
        }).then(() => {
          if (livePreviewVideoRef.current) {
            livePreviewVideoRef.current.srcObject = mediaStreamQuery.data
          }
        })
      }
    },
    [mediaStreamQuery],
  )

  return (
    <Dialog
      open={mediaStreamQuery.status === 'success'}
      onOpenChange={(open) => {
        if (open === false) {
          cancelRecording()
        }
      }}
    >
      <DialogContent>
        <div className="max-w-[464px]">
          <DialogHeader>
            <DialogTitle>Record Video</DialogTitle>
          </DialogHeader>

          <MediaDeviceSelector className="mb-4" />

          <div className="relative overflow-hidden rounded-lg">
            <video
              ref={livePreviewVideoRef}
              className={cn(
                'aspect-video w-full -scale-x-100 rounded-lg bg-gray-800',
                {
                  hidden: recorderStatus.state === 'recording-complete',
                },
              )}
              id="preview"
              muted
              autoPlay
            />
            {/* Preview when recording is complete */}
            {recorderStatus.state === 'recording-complete' &&
            typeof previewUrl !== 'undefined' ? (
              <video
                className={cn('aspect-video w-full rounded-lg bg-gray-800')}
                id="preview"
                src={previewUrl}
                autoPlay
                controls
              />
            ) : null}

            {/* Timer */}
            {match(recorderStatus.state)
              .with('recording', () => {
                return (
                  <Timer
                    key="recording-timer"
                    ref={timerRef}
                    duration={duration}
                    onTimerComplete={stopRecording}
                  >
                    {(value) => (
                      <div className="animate-pulse absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs text-white">
                        {value}
                      </div>
                    )}
                  </Timer>
                )
              })
              .with('prerecording-timer', () => {
                return (
                  <Timer
                    key="pre-recording-timer"
                    duration={3}
                    onTimerComplete={() => {
                      invariant(
                        mediaStreamQuery.status === 'success',
                        'Recording cannot start without MediaStream.',
                      )
                      startRecording(mediaStreamQuery.data)
                    }}
                  >
                    {(value) => (
                      <div className="light absolute inset-0 bg-foreground/50">
                        <AnimatePresence>
                          <motion.div
                            initial={{ opacity: 0, scale: 0 }}
                            animate={{
                              opacity: 1,
                              scale: 1,
                              transition: { ease: 'easeIn' },
                            }}
                            exit={{
                              opacity: 0,
                              scale: 10,
                              transition: { ease: 'easeIn' },
                            }}
                            key={value}
                            className="absolute inset-0 flex items-center justify-center text-4xl text-background"
                          >
                            {value}
                          </motion.div>
                        </AnimatePresence>
                      </div>
                    )}
                  </Timer>
                )
              })
              .otherwise(() => null)}
          </div>
          {description ? (
            <div className="text-center text-sm text-muted-foreground">
              {description}
            </div>
          ) : null}

          {extraContent ? <div className="mb-2">{extraContent}</div> : null}

          {recorderStatus.state === 'recording-complete' ? (
            <div className="text-warning text-center text-xs">
              This video is not uploaded yet. Closing the dialog box or retaking
              the video would delete the recorded video.
            </div>
          ) : null}

          <DialogFooter>
            {recorderStatus.state !== 'recording' ? (
              <Button variant="outline" onClick={cancelRecording}>
                Cancel
              </Button>
            ) : null}

            {match(recorderStatus)
              .with({ state: 'permission-granted' }, () => (
                <Button
                  loading={mediaStreamQuery.isLoading}
                  disabled={!mediaStreamQuery.data?.active}
                  onClick={() => {
                    showPrecordingTimer()
                  }}
                  icon={<PlayIcon />}
                >
                  Start Recording
                </Button>
              ))
              .with({ state: 'recording' }, () => (
                <Button
                  onClick={stopRecording}
                  icon={<div className="h-3 w-3 bg-red-500" />}
                >
                  Stop
                </Button>
              ))
              .with({ state: 'recording-complete' }, () => (
                <>
                  <Button
                    variant="secondary"
                    icon={<RefreshCcwIcon className="h-5 w-5" />}
                    onClick={() => {
                      timerRef.current?.resetTimer(duration)
                      retakeRecording()
                    }}
                  >
                    Retake
                  </Button>

                  <Button
                    icon={<SaveIcon className="h-5 w-5" />}
                    onClick={saveRecording}
                  >
                    Save
                  </Button>
                </>
              ))
              .otherwise(() => null)}
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  )
}
