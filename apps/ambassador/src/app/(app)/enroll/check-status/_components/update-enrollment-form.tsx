'use client'

import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { EnrollmentWithQuery } from '@/types/check-status-schema'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import {
  Form,
  FormItem,
  FormField,
  FormControl,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { uploadFile } from '@/lib/upload'
import { FileUploader } from '../../_components/file-uploader/file-uploader'
import DisplayMedia from '@/components/ui/display-media'
import { trpc } from '@/client/trpc/client'
import {
  UpdateEnrollmentInput,
  updateEnrollmentInput,
} from '@/server/api/router/enrollment/enrollment.input'
import { useToast } from '@/hooks/use-toast'
import { getErrorMessage } from '@/lib/utils'
import { useRouter } from 'next/navigation'
import { Spinner } from '@/components/ui/spinner'
import MobileInput from '@/components/mobile-input'

export type UpdateEnrollmentFormProps = {
  data: EnrollmentWithQuery
}

export default function UpdateEnrollmentForm({
  data,
}: UpdateEnrollmentFormProps) {
  const form = useForm<UpdateEnrollmentInput>({
    resolver: zodResolver(updateEnrollmentInput),
    defaultValues: {
      id: data.id,
      name: data.name,
      mobileNumber: data.mobileNumber,
      email: data.email,
      educationalQualification: data.educationalQualification,
      currentProfession: data.currentProfession,
      designation: data.designation,
      governmentDocument: data.governmentDocument,
      educationalDocument: data.educationalDocument,
    },
  })
  const { toast } = useToast()
  const router = useRouter()

  const updateEnrollmentFormMutation =
    trpc.enrollment.updateEnrollment.useMutation()

  const logoutMutation = trpc.enrollment.enrollmentLogout.useMutation({
    onSuccess: () => {
      toast({
        title: 'Logged out successfully',
      })
      router.replace('/')
    },
    onError: (error) => {
      toast({
        title: 'Error logging out',
        description: getErrorMessage(error),
      })
    },
  })

  function handleLogout() {
    logoutMutation.mutate()
  }

  return (
    <Card>
      <CardHeader>
        <div className="text-2xl font-semibold text-foreground">
          Enrollment Form
        </div>
        <div className="font-light">
          Your form is currently being processed, and we will notify you of any
          updates or actions.
        </div>
      </CardHeader>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit((value) => {
            updateEnrollmentFormMutation.mutate({
              id: value.id,
              designation: value.designation,
              currentProfession: value.currentProfession,
              name: value.name,
              email: value.email,
              mobileNumber: value.mobileNumber,
              governmentDocument: value.governmentDocument,
              educationalDocument: value.educationalDocument,
              educationalQualification: value.educationalQualification,
            })
          })}
        >
          <CardContent>
            <hr className="m-auto my-8 flex h-px w-[95%]" />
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
                            className="lg:w-[50%]"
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
                            className="lg:w-[50%]"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </div>
            <hr className="m-auto my-8 flex h-px w-[95%]" />
            <div className="mb-8 md:flex">
              <div className="md:w-1/3">
                <legend className="">Career Details</legend>
                <div className="text-red text-xs font-light">
                  This entire section is required.
                </div>
              </div>
              <div className="mb:mt-0 mt-2 md:flex-1 md:px-3">
                <div className="mb-6">
                  <FormField
                    control={form.control}
                    name="educationalQualification"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Educational Qualification</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="MBBS"
                            className="lg:w-[50%]"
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
                    name="currentProfession"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Current profession</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl className="lg:w-[50%]">
                            <SelectTrigger>
                              <SelectValue placeholder="Select your profession" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="student">Student</SelectItem>
                            <SelectItem value="practitioner">
                              Practitioner
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="mb-6">
                  {form.watch('currentProfession') === 'student' && (
                    <FormField
                      control={form.control}
                      name="currentProfession"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Current designation</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl className="lg:w-[50%]">
                              <SelectTrigger>
                                <SelectValue placeholder="Select your designation" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="pursuingGraduation">
                                Pursuing Graduation
                              </SelectItem>
                              <SelectItem value="graduate">Graduate</SelectItem>
                              <SelectItem value="masters">Masters</SelectItem>
                              <SelectItem value="phD">PhD</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </div>
                <div className="mb-6">
                  {form.watch('currentProfession') === 'practitioner' && (
                    <FormField
                      control={form.control}
                      name="designation"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Current designation</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl className="lg:w-[50%]">
                              <SelectTrigger>
                                <SelectValue placeholder="Select your designation" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="psychologist">
                                Psychologist
                              </SelectItem>
                              <SelectItem value="psychiatrist">
                                Psychiatrist
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </div>
              </div>
            </div>
            <hr className="m-auto my-8 flex h-px w-[95%]" />
            <div className="mb-8 md:flex">
              <div className="md:w-1/3">
                <legend className="">Identities</legend>
                <div className="text-red text-xs font-light">
                  This entire section is required.
                </div>
              </div>
              <div className="mb:mt-0 mt-2 md:flex-1 md:px-3">
                {data.governmentDocument && (
                  <div className="mb-6">
                    <div className="mb-2 text-sm font-medium">Submitted Government ID</div>
                    <DisplayMedia
                      media={data.governmentDocument.url}
                      mimeType={data.governmentDocument.mimeType}
                      width={300}
                      height={200}
                      className="max-h-48 rounded-lg object-cover"
                      alt="Government ID"
                    />
                  </div>
                )}
                <div className="mb-6">
                  <FormField
                    control={form.control}
                    name="governmentDocument"
                    render={({ field: { onChange, ...fieldProps } }) => (
                      <FormItem>
                        <FormLabel>Government ID</FormLabel>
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
                    name="educationalDocument"
                    render={({ field: { onChange, ...fieldProps } }) => (
                      <FormItem>
                        <FormLabel>Educational Document</FormLabel>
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
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="mb-6"></div>
              </div>
            </div>
            <hr className="m-auto my-8 flex h-px w-[95%]" />
          </CardContent>
          <CardFooter className="flex h-full items-end justify-end space-x-4 pr-9">
            <Button
              type="button"
              variant="destructive"
              disabled={logoutMutation.isPending}
              onClick={handleLogout}
            >
              {logoutMutation.isPending ? <Spinner /> : 'Logout'}
            </Button>
            <Button type="submit">
              {updateEnrollmentFormMutation.isPending ? <Spinner /> : 'Submit'}
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  )
}
