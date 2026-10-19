'use client'

import { signIn } from 'next-auth/react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import {
  Form,
  FormItem,
  FormField,
  FormControl,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useToast } from '@/hooks/use-toast'
import { trpc } from '@/client/trpc/client'
import { signInFormSchema, SignInFormSchema } from '@/types/signin-schema'
import { getErrorMessage } from '@/lib/utils'
import { Clock, XCircle } from 'lucide-react'
import { withBasePath } from '@/lib/base-path'

type FormMode = 'mobile-input' | 'otp-input' | 'under-review' | 'rejected'

export default function SigninPage() {
  const { toast } = useToast()
  const [formMode, setFormMode] = useState<FormMode>('mobile-input')
  const utils = trpc.useUtils()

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
      const errorMessage = getErrorMessage(error)
      toast({
        variant: 'destructive',
        title: 'Failed to send OTP',
        description: errorMessage,
      })
    },
  })

  const verifyOTPMutation = trpc.otp.verifyOtp.useMutation({
    onSuccess: async (data) => {
      try {
        // Check if this mobile number belongs to an admin user first
        const userType = await utils.otp.getUserType.fetch({
          mobileNumber: data.mobileNumber,
        })

        if (userType === 'ADMIN') {
          await signIn('credentials', {
            mobileNumber: data.mobileNumber,
            otp: data.otp,
            callbackUrl: withBasePath('/admin-login/dashboard'),
          })
          return
        }

        // Not an admin — check ambassador enrollment status
        const enrollment = await utils.enrollment.getStatusByMobile.fetch({
          mobileNumber: data.mobileNumber,
        })

        if (!enrollment) {
          toast({
            variant: 'destructive',
            title: 'Account not found',
            description: 'No account found for this mobile number.',
          })
          return
        }

        if (enrollment.status === 'PENDING') {
          setFormMode('under-review')
          return
        }

        if (enrollment.status === 'REJECTED') {
          setFormMode('rejected')
          return
        }

        // APPROVED — proceed to sign in as ambassador
        await signIn('credentials', {
          mobileNumber: data.mobileNumber,
          otp: data.otp,
          callbackUrl: withBasePath('/ambassador/dashboard'),
        })
      } catch {
        toast({
          variant: 'destructive',
          title: 'Login failed',
          description: 'Unable to verify your account. Please try again.',
        })
      }
    },
    onError: (error) => {
      const errorMessage = getErrorMessage(error)
      toast({
        variant: 'destructive',
        title: 'Failed to verify OTP',
        description: errorMessage,
      })
    },
  })

  async function handleSendOTP() {
    const isValid = await form.trigger('mobileNumber')

    try {
      if (isValid) {
        createOtpMutation.mutate({
          mobileNumber: form.getValues('mobileNumber'),
        })
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'OTP Failed to Send',
        description: getErrorMessage(error),
      })
    }
  }

  async function onSubmit(values: SignInFormSchema) {
    verifyOTPMutation.mutate({
      otp: values.otp,
      mobileNumber: values.mobileNumber,
    })
  }

  return (
    <div className="grid h-screen grid-cols-1 md:grid-cols-2">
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
        {formMode === 'under-review' && (
          <Card className="w-full max-w-[420px]">
            <CardHeader className="text-center pb-2">
              <div className="flex justify-center mb-3">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 border-2 border-amber-200">
                  <Clock className="h-8 w-8 text-amber-500" />
                </div>
              </div>
              <CardTitle className="text-xl text-amber-700">
                Your Profile is Not Approved Yet
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-center">
              <p className="text-muted-foreground text-sm leading-relaxed">
                Your ambassador application is currently{' '}
                <span className="font-semibold text-amber-600">under review</span>.
                Once our team approves your profile, you will receive a
                confirmation email and can log in to your dashboard.
              </p>
              <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
                Please wait for the approval email before attempting to log in.
              </div>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  setFormMode('mobile-input')
                  form.reset()
                }}
              >
                Back
              </Button>
            </CardContent>
          </Card>
        )}

        {formMode === 'rejected' && (
          <Card className="w-full max-w-[420px]">
            <CardHeader className="text-center pb-2">
              <div className="flex justify-center mb-3">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-50 border-2 border-red-200">
                  <XCircle className="h-8 w-8 text-destructive" />
                </div>
              </div>
              <CardTitle className="text-xl text-destructive">
                Your Profile is Not Approved
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-center">
              <p className="text-muted-foreground text-sm leading-relaxed">
                Unfortunately, your ambassador application was not approved.
                Please contact our team for more information or to reapply.
              </p>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  setFormMode('mobile-input')
                  form.reset()
                }}
              >
                Back
              </Button>
            </CardContent>
          </Card>
        )}

        {(formMode === 'mobile-input' || formMode === 'otp-input') && (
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
                  {formMode === 'mobile-input' ? (
                    <>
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
                      <div className="">
                        <Button
                          type="button"
                          className="w-full"
                          onClick={handleSendOTP}
                          disabled={
                            createOtpMutation.isPending ||
                            createOtpMutation.isError
                          }
                        >
                          {createOtpMutation.isPending
                            ? 'Sending...'
                            : createOtpMutation.isError
                              ? 'Retry'
                              : 'Send OTP'}
                        </Button>
                      </div>
                    </>
                  ) : (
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
                  )}
                  <div className="flex justify-between space-x-2">
                    {formMode === 'otp-input' && (
                      <>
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
                      </>
                    )}
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
