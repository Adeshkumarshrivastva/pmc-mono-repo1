import { CSSProperties, ReactNode, useState } from 'react'
import { match } from 'ts-pattern'
import { cn } from '@/lib/utils'
import MobileNumberInput from './mobile-numer-input'
import OTPInput from './otp-input'

type MobileInputProps = {
  mobileNumber?: string
  onValueChange: (mobileNumber: string) => void
  className?: string
  style?: CSSProperties
}

type Mode =
  | { mode: 'mobile-input'; mobileNumber?: string }
  | { mode: 'otp-input'; mobileNumber: string }

export default function MobileInput({
  onValueChange,
  className,
  style,
}: MobileInputProps) {
  const [mode, setMode] = useState<Mode>({ mode: 'mobile-input' })

  return (
    <div className={cn(className)} style={style}>
      {match(mode)
        .returnType<ReactNode>()
        .with({ mode: 'mobile-input' }, ({ mobileNumber }) => (
          <MobileNumberInput
            mobileNumber={mobileNumber}
            onOTPSuccess={(mobileNumber) => {
              setMode({ mode: 'otp-input', mobileNumber })
            }}
          />
        ))
        .with({ mode: 'otp-input' }, ({ mobileNumber }) => (
          <OTPInput
            mobileNumber={mobileNumber}
            onSuccess={(mobileNumber) => {
              onValueChange(mobileNumber)
            }}
            onReset={(mobileNumber) => {
              setMode({ mode: 'mobile-input', mobileNumber })
            }}
          />
        ))
        .otherwise(() => null)}
    </div>
  )
}
