import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useVideoContext } from '@/hooks/use-video-context'
import { cn } from '@/lib/utils'

type MediaDeviceSelectorProps = {
  className?: string
  style?: React.CSSProperties
}

export default function MediaDeviceSelector({
  className,
  style,
}: MediaDeviceSelectorProps) {
  const {
    selectedAudioDevice,
    selectedVideoDevice,
    setSelectedAudioDevice,
    setSelectedVideoDevice,
    recorderStatus,
    mediaDevices,
  } = useVideoContext()

  const disabled =
    recorderStatus.state === 'recording' ||
    recorderStatus.state === 'prerecording-timer'

  return (
    <div className={cn('flex flex-col gap-4', className)} style={style}>
      <div className="flex items-center justify-between">
        <span className="text-sm">Select microphone</span>
        <Select
          value={selectedAudioDevice}
          disabled={disabled}
          onValueChange={(deviceId) => {
            setSelectedAudioDevice?.(deviceId)
          }}
        >
          <div>
            <SelectTrigger className="w-64">
              <SelectValue placeholder="Change audio capture device" />
            </SelectTrigger>
            {!mediaDevices?.audioDevices?.length ? (
              <div className="text-warning text-xs">
                No audio devices available
              </div>
            ) : null}
          </div>
          <SelectContent>
            {mediaDevices?.audioDevices?.map((audioDevice) => {
              return (
                <SelectItem
                  key={audioDevice.deviceId}
                  value={audioDevice.deviceId}
                >
                  {audioDevice.label}
                </SelectItem>
              )
            })}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-sm">Select camera</span>
        <Select
          value={selectedVideoDevice}
          disabled={disabled}
          onValueChange={(deviceId) => {
            setSelectedVideoDevice?.(deviceId)
          }}
        >
          <div>
            <SelectTrigger className="w-64">
              <SelectValue placeholder="Change video capture device" />
            </SelectTrigger>
            {!mediaDevices?.videoDevices?.length ? (
              <div className="text-warning text-xs">
                No video devices available
              </div>
            ) : null}
          </div>
          <SelectContent>
            {mediaDevices?.videoDevices?.map((videoDevice) => {
              return (
                <SelectItem
                  key={videoDevice.deviceId}
                  value={videoDevice.deviceId}
                >
                  {videoDevice.label}
                </SelectItem>
              )
            })}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
