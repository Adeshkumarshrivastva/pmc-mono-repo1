'use client'

import {
  enrollmentFormSchema,
  EnrollmentFormSchema,
} from '@/types/enrollment-schema'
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
import { useToast } from '@/hooks/use-toast'
import { trpc } from '@/client/trpc/client'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { uploadFile } from '@/lib/upload'
import { FileUploader } from './file-uploader/file-uploader'
import { getErrorMessage } from '@/lib/utils'
import MobileInput from '../../../../components/mobile-input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { CheckCircle, Clock, Mail } from 'lucide-react'
import { useState } from 'react'
import Link from 'next/link'

export default function EnrollmentForm() {
  const { toast } = useToast()
  const [showSuccessDialog, setShowSuccessDialog] = useState(false)
  const [designationIsOther, setDesignationIsOther] = useState(false)
  const [designationSelectValue, setDesignationSelectValue] = useState('')

  const form = useForm<EnrollmentFormSchema>({
    resolver: zodResolver(enrollmentFormSchema),
    defaultValues: {
      name: '',
      mobileNumber: '',
      email: '',
      educationalQualification: '',
      currentProfession: '',
      designation: '',
      governmentId: undefined,
      educationalDocument: undefined,
    },
  })

  const createEnrollmentFormMutation =
    trpc.enrollment.createEnrollment.useMutation({
      onSuccess: () => {
        form.reset()
        setShowSuccessDialog(true)
      },
      onError: (error) => {
        const errorMessage = getErrorMessage(error)
        toast({
          variant: 'destructive',
          title: 'Uh oh! Something went wrong.',
          description: errorMessage,
        })
      },
    })

  return (
    <>
      {/* Success Dialog */}
      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="text-center items-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 border-2 border-amber-200">
              <Clock className="h-8 w-8 text-amber-500" />
            </div>
            <DialogTitle className="text-xl font-semibold text-center">
              Application Submitted!
            </DialogTitle>
            <DialogDescription asChild>
              <div className="space-y-4 text-center">
                <p className="text-muted-foreground">
                  Your profile is currently{' '}
                  <span className="font-semibold text-amber-600">
                    Under Review
                  </span>
                  . Our team will carefully evaluate your application.
                </p>

                <div className="rounded-lg bg-amber-50 border border-amber-200 p-4 text-sm text-amber-800 text-left space-y-2">
                  <div className="flex items-start gap-2">
                    <CheckCircle className="h-4 w-4 mt-0.5 shrink-0 text-amber-600" />
                    <span>Application received and is under review</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Mail className="h-4 w-4 mt-0.5 shrink-0 text-amber-600" />
                    <span>
                      Once approved by our team, you will receive a confirmation
                      email with your login credentials
                    </span>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground">
                  Thank you for your patience. We will get back to you shortly.
                </p>
              </div>
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 flex flex-col gap-2">
            <Link href="/" className="w-full">
              <Button variant="default" className="w-full" onClick={() => setShowSuccessDialog(false)}>
                Go to Home
              </Button>
            </Link>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => setShowSuccessDialog(false)}
            >
              Submit Another Application
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Enrollment Form */}
      <Card>
        <CardHeader>
          <div className="text-2xl font-semibold text-foreground">
            Enrollment Form
          </div>
          <div className="font-light">
            Fill the below for the ambassador consideration
          </div>
        </CardHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((value) => {
              createEnrollmentFormMutation.mutate({
                ...value,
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
                              placeholder="Adesh Shrivastava"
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
                  <legend>Career Details</legend>
                  <p className="text-red text-xs font-light">
                    This entire section is required.
                  </p>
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
                        name="designation"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Current designation</FormLabel>
                            <Select
                              value={designationSelectValue}
                              onValueChange={(val) => {
                                setDesignationSelectValue(val)
                                if (val === 'other') {
                                  setDesignationIsOther(true)
                                  field.onChange('')
                                } else {
                                  setDesignationIsOther(false)
                                  field.onChange(val)
                                }
                              }}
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
                                <SelectItem value="other">Other</SelectItem>
                              </SelectContent>
                            </Select>
                            {designationIsOther && (
                              <Input
                                value={field.value}
                                onChange={(e) => field.onChange(e.target.value)}
                                placeholder="Other — please specify your designation"
                                className="mt-2 lg:w-[50%]"
                              />
                            )}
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
                              value={designationSelectValue}
                              onValueChange={(val) => {
                                setDesignationSelectValue(val)
                                if (val === 'other') {
                                  setDesignationIsOther(true)
                                  field.onChange('')
                                } else {
                                  setDesignationIsOther(false)
                                  field.onChange(val)
                                }
                              }}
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
                                <SelectItem value="other">Other</SelectItem>
                              </SelectContent>
                            </Select>
                            {designationIsOther && (
                              <Input
                                value={field.value}
                                onChange={(e) => field.onChange(e.target.value)}
                                placeholder="Other — please specify your designation"
                                className="mt-2 lg:w-[50%]"
                              />
                            )}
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
                  <legend>Identities</legend>
                  <p className="text-red text-xs font-light">
                    This entire section is required.
                  </p>
                </div>
                <div className="mb:mt-0 mt-2 md:flex-1 md:px-3">
                  <div className="mb-6">
                    <FormField
                      control={form.control}
                      name="governmentId"
                      render={({ field: { onChange, ...fieldProps } }) => (
                        <FormItem>
                          <FormLabel>Government ID (PAN / Aadhar / Voter ID / Driving Licence)</FormLabel>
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
                          <FormLabel>Educational Document (Enrollment Card / Marksheet / Degree)</FormLabel>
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
                </div>
              </div>
              <hr className="m-auto my-8 flex h-px w-[95%]" />
            </CardContent>
            <CardFooter className="flex h-full items-end justify-end pr-9">
              <Button
                type="submit"
                disabled={createEnrollmentFormMutation.isPending}
              >
                {createEnrollmentFormMutation.isPending
                  ? 'Submitting...'
                  : 'Submit'}
              </Button>
            </CardFooter>
          </form>
        </Form>
      </Card>
    </>
  )
}
