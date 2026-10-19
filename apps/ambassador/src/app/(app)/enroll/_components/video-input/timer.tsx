import { forwardRef, useEffect, useImperativeHandle, useState } from 'react'

type TimerProps = {
  duration: number
  onTimerComplete?: () => void
  children: (timer: number) => React.ReactNode
}

export type TimerRef = {
  resetTimer: (duration: number) => void
}

const Timer = forwardRef<TimerRef, TimerProps>(function (
  { duration, onTimerComplete, children },
  ref,
) {
  const [timer, setTimer] = useState<number>(duration)

  useImperativeHandle(ref, () => ({
    resetTimer: (duration) => {
      setTimer(duration)
    },
  }))

  useEffect(
    function updateTimer() {
      const timeout = setTimeout(
        () => {
          onTimerComplete?.()
          clearTimeout(timeout)
        },
        // adding another 10ms to the duration to make sure the timer is reset
        // after the recording is complete
        duration * 1000 + 10,
      )

      /** Update timer each second */
      const interval = setInterval(() => {
        setTimer((prev) => Math.max(1, prev - 1))
      }, 1000)

      return () => {
        clearTimeout(timeout)
        clearInterval(interval)
      }
    },
    [duration, onTimerComplete],
  )

  return children(timer)
})

Timer.displayName = 'Timer'
export default Timer
