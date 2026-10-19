import React, { useId } from 'react'
import { match } from 'ts-pattern'
import Markdown from 'react-markdown'
import { VideoInput } from '../video-input'
import { Button } from '@/components/ui/button'
import { trpc } from '@/client/trpc/client'
import { ErrorMessage } from '@/components/ui/error-message'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type FileData = Record<string, any>

type VideoKYCProps = React.ComponentProps<typeof VideoInput> & {
  value?: { video: File | FileData | null; code: string }
  onValueChange?: (file: {
    video: File | FileData | null
    code: string
  }) => void
  generateKYCMessage: (code: string) => string
}

export function VideoKYC({
  value,
  onValueChange,
  generateKYCMessage,
  ...videoInputProps
}: VideoKYCProps) {
  const id = useId()

  const generateKYCCodeQuery = trpc.kyc.generateKYCCode.useQuery({ id })

  return match(generateKYCCodeQuery)
    .returnType<React.ReactNode>()
    .with({ status: 'pending' }, () => (
      <Button loading disabled>
        Loading Verification Code
      </Button>
    ))
    .with({ status: 'error' }, () => {
      return (
        <ErrorMessage
          title="Error fetching verification code"
          description="Something went wrong."
        />
      )
    })
    .with({ status: 'success' }, ({ data: { code } }) => {
      const kycMessage = generateKYCMessage(code)
      return (
        <VideoInput
          value={value?.video}
          onValueChange={(uploadedVideo) => {
            if (uploadedVideo && onValueChange) {
              onValueChange({ video: uploadedVideo, code })
            }
          }}
          {...videoInputProps}
          extraContent={
            <div className="rounded-md border p-2 text-sm">
              <Markdown
                components={{
                  ul: ({ children }) => (
                    <ul className="list-outside list-disc pl-4">{children}</ul>
                  ),
                }}
              >
                {kycMessage}
              </Markdown>
            </div>
          }
        />
      )
    })
    .otherwise(() => null)
}
