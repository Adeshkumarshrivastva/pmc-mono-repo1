'use client'

import { useState } from 'react'
import { match } from 'ts-pattern'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { useToast } from '@/hooks/use-toast'
import { trpc } from '@/client/trpc/client'
import { signInFormSchema, SignInFormSchema } from '@/types/signin-schema'
import { cn, getErrorMessage } from '@/lib/utils'
import { useRouter } from 'next/navigation'

type FormMode = 'mobile-input' | 'otp-input'

type VerifyMobileNumberProps = {
  className?: string
  style?: React.CSSProperties
}

export default function VerifyMobileNumber({
  className,
  style,
}: VerifyMobileNumberProps) {
  const [formMode, setFormMode] = useState<FormMode>('mobile-input')
  const { toast } = useToast()
  const router = useRouter()

  const form = useForm<SignInFormSchema>({
    resolver: zodResolver(signInFormSchema),
    defaultValues: {
      mobileNumber: '',
      otp: '',
    },
  })

  const createOtpMutation = trpc.otp.sendOtp.useMutation({
    onSuccess: () => {
      setFormMode('otp-input')
      toast({
        title: 'OTP Sent',
        description: `OTP has been sent to ${form.getValues('mobileNumber')}`,
      })
    },
    onError: (error) => {
      toast({
        variant: 'destructive',
        title: 'Failed to send OTP',
        description: getErrorMessage(error),
      })
    },
  })

  const verifyOTPMutation = trpc.otp.verifyEnrollmentOtp.useMutation({
    onSuccess: async () => {
      router.push('/enroll/check-status/status')
    },
    onError: (error) => {
      toast({
        variant: 'destructive',
        title: 'Failed to verify OTP',
        description: getErrorMessage(error),
      })
    },
  })

  async function handleSendOTP() {
    createOtpMutation.mutate({
      mobileNumber: form.getValues('mobileNumber'),
    })
  }

  function onSubmit(values: SignInFormSchema) {
    verifyOTPMutation.mutate({
      otp: values.otp,
      mobileNumber: values.mobileNumber,
    })
  }

  return (
    <div
      className={cn('grid h-screen grid-cols-1 md:grid-cols-2', className)}
      style={style}
    >
      <div className="hidden flex-col rounded-r-2xl border-r border-primary-foreground/25 bg-primary p-8 text-primary-foreground md:flex">
        <div className="flex items-center gap-2">
          <div className="text-4xl font-semibold">Ambassador Program</div>
        </div>
        <div className="flex-1" />
        <div className="text-base text-primary-foreground">
          Join our community of ambassadors dedicated to promoting mental
          well-being.
        </div>
      </div>
      <div className="flex flex-col items-center justify-center p-4">
        <Card className="w-full max-w-[350px]">
          <CardHeader>
            <CardTitle>
              {formMode === 'mobile-input'
                ? 'Enter Mobile Number'
                : 'Verify OTP'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-4"
              >
                {match(formMode)
                  .with('mobile-input', () => (
                    <div>
                      <FormField
                        control={form.control}
                        name="mobileNumber"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Mobile Number</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                type="tel"
                                placeholder="Enter your mobile number"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="mt-4">
                        <Button
                          type="button"
                          className="w-full"
                          onClick={handleSendOTP}
                          disabled={createOtpMutation.isPending}
                        >
                          {match(createOtpMutation)
                            .with({ isPending: true }, () => 'Sending...')
                            .with({ isError: true }, () => 'Retry')
                            .otherwise(() => 'Send OTP')}
                        </Button>
                      </div>
                    </div>
                  ))
                  .with('otp-input', () => (
                    <div>
                      <FormField
                        control={form.control}
                        name="otp"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>OTP</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                type="text"
                                placeholder="Enter OTP"
                              />
                            </FormControl>
                            <FormMessage />
                            <FormDescription>
                              OTP sent to {form.getValues('mobileNumber')}
                            </FormDescription>
                          </FormItem>
                        )}
                      />
                      <div className="mt-4 flex justify-between space-x-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setFormMode('mobile-input')}
                          disabled={verifyOTPMutation.isPending}
                        >
                          Back
                        </Button>
                        <Button
                          type="submit"
                          disabled={verifyOTPMutation.isPending}
                        >
                          {verifyOTPMutation.isPending
                            ? 'Verifying...'
                            : 'Submit'}
                        </Button>
                      </div>
                    </div>
                  ))
                  .otherwise(() => null)}
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
