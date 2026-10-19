'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { $Enums } from '@prisma/client'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardTitle } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import { trpc } from '@/client/trpc/client'
import {
  queryResponseSchema,
  QueryResponseSchema,
} from '@/types/check-status-schema'
import { FileUploader } from '../../_components/file-uploader/file-uploader'
import { uploadFile } from '@/lib/upload'
import invariant from 'tiny-invariant'

type EnrollmentQueryFromProps = {
  data:
    | {
        id: string
        createdAt: Date
        updatedAt: Date
        status: $Enums.QueryStatus
        query: string
        enrollmentId: string
        fromAdminId: string
        response: string | null
        fileId: string | null
      }
    | undefined
}

export function EnrollmentQueryForm({ data }: EnrollmentQueryFromProps) {
  invariant(data, 'Expected data to be defined')

  const { toast } = useToast()

  const form = useForm<QueryResponseSchema>({
    resolver: zodResolver(queryResponseSchema),
    defaultValues: {
      id: data.id,
      response: '',
    },
  })

  if (data.status === 'CLOSED' || data.status === 'RESOLVED') {
    return (
      <Card>
        <CardContent>
          <div>This Query has been closed</div>
        </CardContent>
      </Card>
    )
  }

  const queryResponseMutation = trpc.enrollment.createQueryResponse.useMutation(
    {
      onSuccess: () => {
        toast({
          title: 'Success',
          description: 'Response submitted successfully',
        })
      },
      onError: () => {
        toast({
          title: 'Error',
          description: `Error submitting response.`,
          variant: 'destructive',
        })
      },
    },
  )

  function onSubmit(data: QueryResponseSchema) {
    try {
      queryResponseMutation.mutate(data)
    } catch (error) {
      toast({
        title: 'An error occurred',
        description: `We couldn't submit your response. ${error}`,
      })
    }
  }

  return (
    <Card className="rounded-lg border bg-white p-6 shadow-md">
      <CardTitle className="mb-4 text-xl font-semibold">
        You have Query!
      </CardTitle>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-1 items-center gap-4 rounded-md bg-primary-foreground p-4">
          <div className="text-md w-3/4 text-left">{data.query}</div>
          <Dialog>
            <DialogTrigger asChild>
              <Button>Reply</Button>
            </DialogTrigger>
            <DialogContent className="rounded-lg p-6 sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle className="text-lg font-medium">Query</DialogTitle>
                <DialogDescription className="text-sm">
                  Click submit when you&apos;re done.
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="space-y-6"
                >
                  <FormField
                    control={form.control}
                    name="response"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-medium">Query</FormLabel>
                        <FormDescription className="text-sm">
                          {data.query}
                        </FormDescription>
                        <FormControl>
                          <Textarea
                            placeholder="Explain..."
                            className="w-full rounded-md shadow-sm focus:outline-none focus:ring"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="file"
                    render={({ field: { onChange, ...fieldProps } }) => (
                      <FormItem>
                        <FormLabel className="font-medium">File</FormLabel>
                        <FormControl>
                          <FileUploader
                            value={fieldProps.value}
                            onValueChange={onChange}
                            uploadHandler={uploadFile}
                            accept={{
                              'image/*': [
                                '.jpeg',
                                '.jpg',
                                '.png',
                                '.gif',
                                '.bmp',
                                '.webp',
                              ],
                              'application/pdf': ['.pdf'],
                            }}
                            className="rounded-md border-2 border-dashed p-4"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <DialogFooter>
                    <Button type="submit" className="w-full">
                      Submit
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </CardContent>
    </Card>
  )
}
