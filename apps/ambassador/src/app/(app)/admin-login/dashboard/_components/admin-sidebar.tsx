'use client'

import { usePathname } from 'next/navigation'
import { SidebarNav } from '@/components/sidebar-nav'
import { NavigationItem } from '@/lib/types'

const sidebarNavItems: NavigationItem[] = [
  { title: 'Enrollments', path: `/admin-login/dashboard` },
  { title: 'Ambassadors', path: `/admin-login/dashboard/ambassadors` },
  { title: 'Task Reports', path: `/admin-login/dashboard/task-reports` },
  { title: 'Daily Updates', path: `/admin-login/dashboard/daily-updates` },
]

export default function AdminSidebar() {
  const pathname = usePathname()

  if (pathname.startsWith('/admin-login/dashboard/enrollment/')) {
    return null
  }

  return (
    <aside className="-mx-4 flex-shrink-0 border-r pr-2 lg:w-72">
      <SidebarNav items={sidebarNavItems} />
    </aside>
  )
}
