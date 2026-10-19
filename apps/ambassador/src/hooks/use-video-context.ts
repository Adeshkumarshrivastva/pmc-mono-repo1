import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import constate from 'constate'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useToast } from './use-toast'
import {
  checkIfNeedPermissions,
  getMediaDevices,
  requestDevicePermissions,
} from '@/lib/queries'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type FileData = Record<string, any>

type UseVideoProps = {
  value?: File | FileData | null
  onValueChange?: (file: File | FileData | null) => void
  videoUploadHandler?: (
    file: File,
    onUploadProgress?: (args: { progress?: number }) => void,
  ) => Promise<FileData>
  getPreviewUrl?: (file: FileData) => string
}

export type VideoRecorderStatus =
  | { state: 'idle' }
  | { state: 'permission-denied' }
  | { state: 'permission-granted' }
  | { state: 'recording' }
  // intermediate step to show the recording will start in 3..2..1
  | { state: 'prerecording-timer' }
  | { state: 'recording-complete'; data: Blob }
  | { state: 'recording-saved' }
  | { state: 'error'; error: string }

function useVideo({
  value,
  onValueChange,
  videoUploadHandler,
  getPreviewUrl,
}: UseVideoProps) {
  const [recorderStatus, setRecorderStatus] = useState<VideoRecorderStatus>({
    state: 'idle',
  })

  const queryClient = useQueryClient()
  const { toast } = useToast()

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])

  const uploadRecordingMutation = useMutation({
    mutationFn: async (file: File | null) => {
      if (videoUploadHandler && file) {
        return videoUploadHandler(file)
      }

      return file
    },
    onSuccess: (response) => {
      onValueChange?.(response)
      resetRecorder()
      setRecorderStatus({ state: 'recording-saved' })
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to upload recording, please try again.',
        variant: 'destructive',
      })
    },
  })

  const previewUrl = useMemo(() => {
    if (recorderStatus.state === 'recording-complete') {
      return URL.createObjectURL(recorderStatus.data)
    }

    if (value) {
      return getPreviewUrl?.(value)
    }
  }, [getPreviewUrl, recorderStatus, value])

  const permissionsQuery = useQuery({
    queryKey: ['is-permission-needed'],
    queryFn: checkIfNeedPermissions,
    enabled: recorderStatus.state === 'idle',
  })

  const initializeRecorder = useCallback(async () => {
    try {
      const stream = await requestDevicePermissions()
      setRecorderStatus({ state: 'permission-granted' })
      // stop the dangling media streams
      stream.getTracks().forEach((track) => {
        track.stop()
      })
    } catch (error) {
      if (error instanceof DOMException && error.name === 'NotAllowedError') {
        setRecorderStatus({ state: 'permission-denied' })
        return
      }

      setRecorderStatus({
        state: 'error',
        error: 'Something went wrong while requesting permissions!',
      })
    }
  }, [])

  const showPrecordingTimer = useCallback(() => {
    setRecorderStatus({ state: 'prerecording-timer' })
  }, [])

  const startRecording = useCallback((stream: MediaStream) => {
    try {
      mediaRecorderRef.current = new MediaRecorder(stream)

      mediaRecorderRef.current.ondataavailable = (event: BlobEvent) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }

      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' })
        setRecorderStatus({ state: 'recording-complete', data: blob })
        chunksRef.current = []
      }

      mediaRecorderRef.current.start()
      setRecorderStatus({ state: 'recording' })
    } catch (error) {
      setRecorderStatus({
        state: 'error',
        error:
          error instanceof Error
            ? error.message
            : 'Something went wrong while recording!',
      })
    }
  }, [])

  const stopRecording = useCallback(() => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== 'inactive'
    ) {
      mediaRecorderRef.current.stop()
    }
  }, [])

  const resetRecorder = useCallback(() => {
    const queryData = queryClient.getQueriesData({ queryKey: ['media-stream'] })

    /** Stop each track of media stream */
    for (const query of queryData) {
      const [, data] = query
      if (data instanceof MediaStream) {
        const tracks = data.getTracks()
        tracks.forEach((track) => track.stop())
      }
    }

    queryClient.removeQueries({ queryKey: ['media-stream'] })
  }, [queryClient])

  const retakeRecording = useCallback(() => {
    setRecorderStatus({ state: 'prerecording-timer' })
  }, [])

  const cancelRecording = useCallback(() => {
    resetRecorder()
    setRecorderStatus({ state: 'idle' })
  }, [resetRecorder])

  const saveRecording = useCallback(() => {
    if (recorderStatus.state === 'recording-complete') {
      uploadRecordingMutation.mutate(
        new File([recorderStatus.data], 'video.webm', { type: 'video/webm' }),
      )
    }
  }, [recorderStatus, uploadRecordingMutation])

  const [selectedVideoDevice, setSelectedVideoDevice] = useState('')
  const [selectedAudioDevice, setSelectedAudioDevice] = useState('')
  const {
    data: mediaDevices,
    status: mediaDevicesStatus,
    refetch: refetchMediaDevices,
  } = useQuery({
    queryKey: ['user-media-devices'],
    queryFn: getMediaDevices,
  })
  const anyMediaDeviceFound =
    (mediaDevices?.audioDevices.length ?? 0) > 0 &&
    (mediaDevices?.videoDevices.length ?? 0) > 0

  useEffect(
    function refetchMediaDevicesOncePermissionIsGranted() {
      if (
        !anyMediaDeviceFound &&
        recorderStatus.state === 'permission-granted'
      ) {
        refetchMediaDevices()
      }
    },
    [anyMediaDeviceFound, recorderStatus.state, refetchMediaDevices],
  )

  useEffect(
    function setDefaultMediaDevices() {
      if (mediaDevicesStatus === 'success') {
        setSelectedAudioDevice?.(mediaDevices.audioDevices[0]?.deviceId)
        setSelectedVideoDevice?.(mediaDevices.videoDevices[0]?.deviceId)
      }
    },
    [
      mediaDevices?.audioDevices,
      mediaDevices?.videoDevices,
      mediaDevicesStatus,
      setSelectedAudioDevice,
      setSelectedVideoDevice,
    ],
  )

  const constraints = {
    audio: { deviceId: selectedAudioDevice },
    video: { deviceId: selectedAudioDevice },
  } satisfies MediaStreamConstraints

  const mediaStreamQuery = useQuery({
    queryKey: ['media-stream', constraints],
    queryFn: () => requestDevicePermissions(constraints),
    enabled:
      (recorderStatus.state === 'permission-granted' ||
        recorderStatus.state === 'recording-complete') &&
      !!selectedAudioDevice &&
      !!selectedVideoDevice,
    retry: false,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    staleTime: Infinity,
  })

  return {
    recorderStatus,
    previewUrl,
    permissionsQuery,

    initializeRecorder,
    showPrecordingTimer,
    startRecording,
    stopRecording,
    retakeRecording,
    cancelRecording,
    saveRecording,

    selectedVideoDevice,
    setSelectedVideoDevice,
    selectedAudioDevice,
    setSelectedAudioDevice,
    mediaDevices,
    mediaStreamQuery,
  }
}

export const [VideoContextProvider, useVideoContext] = constate(useVideo)
