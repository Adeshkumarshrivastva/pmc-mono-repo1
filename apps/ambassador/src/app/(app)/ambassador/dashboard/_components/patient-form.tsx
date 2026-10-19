'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Form,
  FormItem,
  FormField,
  FormControl,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import { useRouter } from 'next/navigation'
import {
  patientFormSchema,
  PatientFormSchema,
} from '@/server/api/router/ambassador/ambassador.input'
import { trpc } from '@/client/trpc/client'
import { ToastAction } from '@/components/ui/toast'
import { Input } from '@/components/ui/input'
import MobileInput from '@/components/mobile-input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useSession } from 'next-auth/react'
import { cn, getErrorMessage } from '@/lib/utils'
import { useAppStore } from '@/app/(app)/_stores/app-state-store'

type PatientFormProps = {
  className?: string
  style?: React.CSSProperties
}

export default function PatientForm({ className, style }: PatientFormProps) {
  const { toast } = useToast()
  const router = useRouter()
  const userId = useSession().data?.user.id
  const setPatiendId = useAppStore((state) => state.setPatientId)

  const form = useForm<PatientFormSchema>({
    resolver: zodResolver(patientFormSchema),
    defaultValues: {
      name: '',
      age: '',
      gender: undefined,
      email: '',
      mobileNumber: '',
      ambassadorId: userId,
    },
  })

  const createPatientFormMutation = trpc.ambassador.createPatient.useMutation({
    onSuccess: (data) => {
      toast({
        title: 'Submission successful',
      })
      setPatiendId(data.id)
      router.push('/ambassador/advance-test')
    },
    onError: (error) => {
      toast({
        variant: 'destructive',
        title: 'Uh oh! Something went wrong.',
        description: getErrorMessage(error),
        action: (
          <ToastAction altText="Try again" onClick={() => router.refresh()}>
            Try again
          </ToastAction>
        ),
      })
    },
  })

  return (
    <Card className={cn(className)} style={style}>
      <CardHeader>
        <div className="text-2xl font-semibold text-foreground">
          Patient Form
        </div>
        <div className="font-light">
          Fill the below from to be eligible for the Advance Test
        </div>
      </CardHeader>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit((value) => {
            createPatientFormMutation.mutate({
              ...value,
            })
          })}
        >
          <CardContent>
            <hr className="m-auto my-8 flex h-px" />
            <div className="mb-8 block md:flex">
              <div className="md:w-1/3">
                <legend className="">Personal Information</legend>
                <div className="text-red text-xs font-light">
                  This entire section is required.
                </div>
              </div>
              <div className="mb:mt-0 mt-2 md:flex-1 md:px-3">
                <div className="mb-6">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="John Doe"
                            className="lg:w-1/2"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="mb-6">
                  <FormField
                    control={form.control}
                    name="age"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Age</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            className="lg:w-1/2"
                            placeholder="23"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="mb-6">
                  <FormField
                    control={form.control}
                    name="gender"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Gender</FormLabel>
                        <FormControl>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <SelectTrigger className="lg:w-1/2">
                              <SelectValue placeholder="Select gender" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="MALE">Male</SelectItem>
                              <SelectItem value="FEMALE">Female</SelectItem>
                              <SelectItem value="OTHER">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="mb-6">
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="john.doe@example.com"
                            type="email"
                            className="lg:w-1/2"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="mb-6">
                  <FormField
                    control={form.control}
                    name="mobileNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Mobile</FormLabel>
                        <FormControl>
                          <MobileInput
                            className="lg:w-1/2"
                            mobileNumber={field.value}
                            onValueChange={field.onChange}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex h-full items-end justify-end pr-9">
            <Button type="submit">Submit</Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  )
}
