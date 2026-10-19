import { CSSProperties, useState } from 'react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { trpc } from '@/client/trpc/client'

type OTPInputProps = {
  mobileNumber: string
  onSuccess: (mobileNumber: string) => void
  onReset: (mobileNumber: string) => void
  className?: string
  style?: CSSProperties
}

export default function OTPInput({
  mobileNumber,
  onReset,
  onSuccess,
  className,
  style,
}: OTPInputProps) {
  const [otp, setOTP] = useState('')
  const { toast } = useToast()

  const verifyOTPMutation = trpc.otp.verifyOtp.useMutation({
    onSuccess: () => {
      onSuccess(mobileNumber)
      onReset(mobileNumber)
    },
    onError: () => {
      toast({
        variant: 'destructive',
        title: 'Failed to verify OTP',
      })
    },
  })

  const resendOTPMutation = trpc.otp.resendOtp.useMutation({
    onSuccess: () => {
      toast({
        title: 'OTP Resent',
      })
    },
    onError: ({ message }) => {
      toast({
        variant: 'destructive',
        title: 'Failed to resend OTP',
        description: message,
      })
    },
  })

  return (
    <div
      className={cn(
        'flex w-full flex-col items-start gap-2 sm:flex-row sm:items-center',
        className,
      )}
      style={style}
    >
      <Input
        className="w-full sm:w-auto sm:min-w-64"
        value={otp}
        onChange={(event) => {
          setOTP(event.target.value)
        }}
        placeholder="Enter OTP"
      />
      <div className="mt-2 flex w-full gap-2 sm:mt-0 sm:w-auto">
        <Button
          type="button"
          onClick={() => {
            verifyOTPMutation.mutate({ mobileNumber, otp })
          }}
          disabled={verifyOTPMutation.isPending}
        >
          {verifyOTPMutation.isPending ? 'Verifying...' : 'Verify'}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            resendOTPMutation.mutate({ mobileNumber })
          }}
          disabled={resendOTPMutation.isPending}
        >
          {resendOTPMutation.isPending ? 'Resending...' : 'Resend'}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            onReset(mobileNumber)
          }}
        >
          Change
        </Button>
      </div>
    </div>
  )
}
