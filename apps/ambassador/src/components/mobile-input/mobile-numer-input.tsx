import { CSSProperties, useState } from 'react'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { trpc } from '@/client/trpc/client'

type MobileNumberInputProps = {
  mobileNumber?: string
  onOTPSuccess: (mobileNumber: string) => void
  className?: string
  style?: CSSProperties
}

export default function MobileNumberInput({
  mobileNumber: initialMobileNumber,
  onOTPSuccess,
  className,
  style,
}: MobileNumberInputProps) {
  const [mobileNumber, setMobileNumber] = useState(initialMobileNumber ?? '')
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  const createOTPMutation = trpc.otp.sendOtp.useMutation({
    onSuccess: () => {
      toast({
        title: 'Sent OTP Successfully',
      })
      onOTPSuccess(mobileNumber)
    },
    onError: () => {
      setError('Failed to send OTP')
    },
  })

  function handleClick() {
    createOTPMutation.mutate({ mobileNumber })
  }

  return (
    /**
     * TODO
     * 1. Convert this into a form
     */

    <>
      <div className={cn('flex gap-2', className)} style={style}>
        <Input
          type="tel"
          value={mobileNumber}
          onChange={(event) => {
            setMobileNumber(event.target.value)
          }}
          placeholder="123456789"
        />

        {error && <p className="box text-sm text-red-500">{error}</p>}

        <Button
          type="button"
          onClick={handleClick}
          disabled={!mobileNumber || mobileNumber === initialMobileNumber}
          loading={createOTPMutation.isPending}
        >
          Verify
        </Button>
      </div>
    </>
  )
}
