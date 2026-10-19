import { Separator } from '@/components/ui/separator'
import { getUserSession } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { ReactNode } from 'react'
import { SidebarNav } from '../../../../components/sidebar-nav'
import { NavigationItem } from '@/lib/types'

export default async function AmbassadorLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  const session = await getUserSession()
  const sidebarNavItems: NavigationItem[] = [
    {
      title: 'My Tasks',
      path: `/ambassador/dashboard`,
    },
    {
      title: 'Daily Working Update',
      path: `/ambassador/dashboard/daily-update`,
    },
  ]

  if (!session || session.user.type !== 'AMBASSADOR') {
    redirect('/ambassador')
  }

  return (
    <div className="space-y-6 p-4 pb-16 sm:p-6 md:p-8 lg:p-10">
      <div className="flex flex-col space-y-2 sm:flex-row sm:items-end sm:justify-between sm:space-y-0">
        <div>
          <div className="text-xl font-bold tracking-tight sm:text-2xl">
            Ambassador Dashboard
          </div>
        </div>
      </div>
      <Separator className="my-4 sm:my-6" />
      <div className="flex flex-col space-y-6 lg:flex-row lg:space-x-8 lg:space-y-0 xl:space-x-12">
        <aside className="w-full lg:w-1/4 xl:w-1/5">
          <SidebarNav items={sidebarNavItems} />
        </aside>
        <div className="flex-1">{children}</div>
      </div>
    </div>
  )
}
