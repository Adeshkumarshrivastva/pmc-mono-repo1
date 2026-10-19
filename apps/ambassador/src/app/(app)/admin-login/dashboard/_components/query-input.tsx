'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useSession } from 'next-auth/react'
import invariant from 'tiny-invariant'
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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Textarea } from '@/components/ui/textarea'
import { trpc } from '@/client/trpc/client'
import { useToast } from '@/hooks/use-toast'
import { getErrorMessage } from '@/lib/utils'

const FormSchema = z.object({
  from: z.string(),
  to: z.string(),
  query: z.string(),
})

type QueryInputProps = {
  applicationId: string
  open?: boolean
  handleClose?: () => void
}

export default function QueryInput({
  applicationId,
  open,
  handleClose,
}: QueryInputProps) {
  const user = useSession().data?.user

  invariant(user, 'Expected user to be defined')

  const adminId = user.id

  const { toast } = useToast()

  const createEnrollmentQueryFormMutation =
    trpc.enrollment.createEnrollmentQueryForm.useMutation()

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      from: adminId,
      to: applicationId,
      query: '',
    },
  })

  function onSubmit(data: z.infer<typeof FormSchema>) {
    try {
      createEnrollmentQueryFormMutation.mutate(data)
      toast({
        title: 'You submitted the Query',
      })
    } catch (error) {
      toast({
        title: 'An error occurred',
        description: getErrorMessage(error),
      })
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(open) => {
        if (!open) {
          handleClose?.()
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline">Query</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Ask Query</DialogTitle>
          <DialogDescription>
            Click submit when you&apos;re done.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="query"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Query</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Explain..."
                      className="w-full"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit">Submit</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
