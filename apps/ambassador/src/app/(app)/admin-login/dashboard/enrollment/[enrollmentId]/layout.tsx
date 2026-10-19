import { Metadata } from 'next'
import { Separator } from '@/components/ui/separator'
import { SidebarNav } from '@/components/sidebar-nav'
import DataProvider from './_components/data-provider'
import EnrollmentAction from './_components/enrollment-action'

export const metadata: Metadata = {
  title: 'Forms',
  description: 'Advanced form example using react-hook-form and Zod.',
}

type EnrollmentLayoutProps = {
  children: React.ReactNode
  params: Promise<{ enrollmentId: string }>
}

export default async function EnrollmentLayout({
  children,
  params,
}: EnrollmentLayoutProps) {
  const { enrollmentId: id } = await params
  const sidebarNavItems = [
    {
      title: 'Profile',
      path: `/admin-login/dashboard/enrollment/${id}`,
    },
    {
      title: 'Identity',
      path: `/admin-login/dashboard/enrollment/${id}/identity`,
    },
    {
      title: 'Career details',
      path: `/admin-login/dashboard/enrollment/${id}/career-details`,
    },
  ]

  return (
    <div className="min-h-screen w-full">
      <div className="container mx-auto px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col space-y-4 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
          <div className="space-y-1">
            <div className="text-xl font-bold tracking-tight sm:text-2xl">
              Enrollment Form Details
            </div>
            <div className="text-sm text-muted-foreground">
              Approve, Reject or Query based on the enrollment form
            </div>
          </div>
          <div className="flex justify-start sm:justify-end">
            <EnrollmentAction id={id} />
          </div>
        </div>
        <Separator className="my-4 sm:my-6" />
        <div className="flex flex-col lg:flex-row lg:space-x-8">
          <aside className="mb-8 w-full lg:mb-0 lg:w-56">
            <div className="sticky top-8">
              <SidebarNav items={sidebarNavItems} />
            </div>
          </aside>
          <div className="flex-1">
            <div className="mx-auto">
              <DataProvider>{children}</DataProvider>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
