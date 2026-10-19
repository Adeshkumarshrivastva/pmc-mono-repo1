import { Separator } from '@/components/ui/separator'
import AdminSidebar from './_components/admin-sidebar'
import { getUserSession } from '@/lib/auth'
import { redirect } from 'next/navigation'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getUserSession()
  if (!session || session.user.type !== 'ADMIN') {
    redirect('/admin-login')
  }
  return (
    <div className="min-h-screen w-full">
      <div className="container mx-auto px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6 space-y-4">
          <div className="flex flex-col space-y-2">
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl md:text-3xl">
              Admin Dashboard
            </h1>
            <p className="text-sm text-muted-foreground sm:text-base">
              Approve, Reject or Query based on the Enrollment form
            </p>
          </div>
        </div>
        <Separator className="mb-6" />
        <div className="flex flex-col lg:flex-row">
          <aside>
            <AdminSidebar />
          </aside>
          <main className="flex-1">
            <div className="mx-auto px-0 lg:px-8">{children}</div>
          </main>
        </div>
      </div>
    </div>
  )
}
