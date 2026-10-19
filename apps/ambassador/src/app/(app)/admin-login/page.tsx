'use client'

import { signIn } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import { getErrorMessage } from '@/lib/utils'
import { withBasePath } from '@/lib/base-path'

export default function SigninPage() {
  const { toast } = useToast()

  const handleSignin = async (provider: 'google') => {
    const response = await signIn(provider, {
      callbackUrl: withBasePath('/admin-login/dashboard'),
      redirect: false,
    })
    if (response?.error) {
      toast({
        title: 'Sign-in failed',
        description: getErrorMessage(response.error),
        variant: 'destructive',
      })
    }
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <div className="flex flex-col items-center justify-center rounded-b-2xl border-b border-primary-foreground/25 bg-primary p-8 text-primary-foreground md:w-1/2 md:rounded-r-2xl md:border-b-0 md:border-r">
        <div className="flex items-center gap-2">
          <div className="text-3xl font-semibold md:text-4xl">
            Ambassador Program
          </div>
        </div>
        <div className="flex-1" />
      </div>
      <div className="flex flex-1 flex-col items-center justify-center bg-background p-4 md:w-1/2">
        <Card className="w-full max-w-[350px]">
          <CardHeader>
            <CardTitle>Sign in to Admin dashboard</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex w-full items-center gap-x-2">
              <Button
                size="lg"
                className="w-full"
                onClick={() => {
                  handleSignin('google')
                }}
              >
                Google
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
