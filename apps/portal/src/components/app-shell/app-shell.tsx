import {
  CalendarCheckIcon,
  CalendarDaysIcon,
  CalendarPlusIcon,
  ClipboardListIcon,
  CreditCardIcon,
  DatabaseIcon,
  ClockIcon,
  FileBarChartIcon,
  GlobeIcon,
  HomeIcon,
  ImageIcon,
  LayoutDashboardIcon,
  PillIcon,
  ReceiptIcon,
  SettingsIcon,
  StarIcon,
  StethoscopeIcon,
  UserIcon,
  UserPlusIcon,
  UsersIcon,
  type LucideIcon,
} from 'lucide-react'
import { Fragment } from 'react'
import { Link, useNavigate, type ToPathOption } from '@tanstack/react-router'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { UserRole } from '@pmc/server/src/generated/prisma/client'
import { Logo } from '../ui/logo'
import { authClient, type AuthClient } from '@/lib/auth-client'
import {
  Sidebar,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarProvider,
  SidebarTrigger,
} from '../ui/sidebar'
import { Button } from '../ui/button'
import { Spinner } from '../ui/spinner'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '../ui/dropdown-menu'

import { getErrorMessage } from '@/lib/utils'
import HrmsModuleButton from './components/hrms-module-button'
import NavLink from './components/nav-link'
import ReceptionTopbarActions from './components/reception-topbar-actions'
import { queryClient } from '@/lib/query-client'

type AppShellProps = {
  children: React.ReactNode
  user: AuthClient['$Infer']['Session']['user']
}

export default function AppShell({ children, user }: AppShellProps) {
  const navigate = useNavigate()
  const isAssistant = user.role === 'RECEPTION' && user.receptionLevel === 'ASSISTANT'
  const signOutMutation = useMutation({
    mutationFn: () => {
      return authClient.signOut()
    },
    onSuccess: () => {
      toast.success('Signed out successfully')
      queryClient.clear()
      navigate({ to: '/login', replace: true })
    },
    onError: (error) => {
      toast.error('Failed to sign out', {
        description: getErrorMessage(error),
      })
    },
  })

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <Link to="/" className="flex items-center gap-4 h-14">
            <Logo className="size-14" />
          </Link>
        </SidebarHeader>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <div className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col space-y-1">
                {APP_SHELL_ITEMS.filter(
                  (item) =>
                    item.availableForUserRoles.includes(user?.role) &&
                    (user.role !== 'RECEPTION' ||
                      (isAssistant ? !item.mainOnly : !item.assistantOnly)),
                ).map((item) => (
                  <Fragment key={item.path}>
                    {/* HRMS sits just above Settings, which stays last */}
                    {item.path === '/reception/billing-settings' && <HrmsModuleButton />}
                    <NavLink to={item.path} icon={item.icon}>
                      {item.name}
                    </NavLink>
                  </Fragment>
                ))}
              </div>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </Sidebar>
      <SidebarInset className="relative min-w-0">
        <div className="bg-background sticky top-0 z-50 flex items-center gap-4 border-b px-3 py-1.5">
          <SidebarTrigger className="mr-4 md:hidden" />
          <div className="flex-1" />
          {user.role === 'RECEPTION' && !isAssistant && <ReceptionTopbarActions />}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" icon={signOutMutation.isPending ? <Spinner /> : <UserIcon />} />
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem disabled>
                <div>
                  <div>{user.name}</div>
                  <div className="text-muted-foreground text-xs">{user.email}</div>
                </div>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  signOutMutation.mutate()
                }}
              >
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="p-4 sm:p-6 md:p-8">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  )
}

type AppShellItem = {
  type: 'link'
  icon: LucideIcon
  path: ToPathOption
  name: string
  availableForUserRoles: UserRole[]
  // Reception only: an ASSISTANT sees just the items marked for assistants
  assistantOnly?: boolean
  mainOnly?: boolean
}

const APP_SHELL_ITEMS: AppShellItem[] = [
  {
    type: 'link',
    icon: HomeIcon,
    name: 'Home',
    path: '/expert/dashboard',
    availableForUserRoles: ['EXPERT'],
  },
  {
    type: 'link',
    icon: CalendarDaysIcon,
    name: 'Bookings',
    path: '/expert/bookings',
    availableForUserRoles: ['EXPERT'],
  },
  {
    type: 'link',
    icon: LayoutDashboardIcon,
    name: 'Home',
    path: '/patient/dashboard',
    availableForUserRoles: ['PATIENT'],
  },
  {
    type: 'link',
    icon: LayoutDashboardIcon,
    name: 'Home',
    path: '/admin/dashboard',
    availableForUserRoles: ['ADMIN'],
  },
  {
    type: 'link',
    icon: CalendarDaysIcon,
    name: 'My Bookings',
    path: '/patient/bookings',
    availableForUserRoles: ['PATIENT'],
  },
  {
    type: 'link',
    icon: UserIcon,
    name: 'Profile',
    path: '/patient/profile',
    availableForUserRoles: ['PATIENT'],
  },
  {
    type: 'link',
    icon: ClipboardListIcon,
    name: 'Services',
    path: '/expert/services',
    availableForUserRoles: ['EXPERT'],
  },
  {
    type: 'link',
    icon: ClockIcon,
    name: 'Availability',
    path: '/expert/availability',
    availableForUserRoles: ['EXPERT'],
  },
  {
    type: 'link',
    icon: UserIcon,
    name: 'Profile',
    path: '/expert/profile',
    availableForUserRoles: ['EXPERT'],
  },
  {
    type: 'link',
    icon: CalendarDaysIcon,
    name: 'All Bookings',
    path: '/admin/bookings',
    availableForUserRoles: ['ADMIN'],
  },
  {
    type: 'link',
    icon: UserIcon,
    name: 'Experts',
    path: '/admin/experts',
    availableForUserRoles: ['ADMIN'],
  },
  {
    type: 'link',
    icon: UserIcon,
    name: 'Patients',
    path: '/admin/patients',
    availableForUserRoles: ['ADMIN'],
  },
  {
    type: 'link',
    icon: CreditCardIcon,
    name: 'Payments',
    path: '/admin/payments',
    availableForUserRoles: ['ADMIN'],
  },
  {
    type: 'link',
    icon: GlobeIcon,
    name: 'Country Prices',
    path: '/admin/country-prices',
    availableForUserRoles: ['ADMIN'],
  },
  {
    type: 'link',
    icon: StarIcon,
    name: 'Reviews',
    path: '/admin/reviews',
    availableForUserRoles: ['ADMIN'],
  },
  {
    type: 'link',
    icon: ImageIcon,
    name: 'Events Gallery',
    path: '/admin/events-gallery',
    availableForUserRoles: ['ADMIN'],
  },
  {
    type: 'link',
    icon: LayoutDashboardIcon,
    name: 'Overview',
    path: '/reception/dashboard',
    availableForUserRoles: ['RECEPTION'],
    mainOnly: true,
  },
  {
    type: 'link',
    icon: CalendarPlusIcon,
    name: 'New bookings',
    path: '/reception/new-bookings',
    availableForUserRoles: ['RECEPTION'],
    mainOnly: true,
  },
  {
    type: 'link',
    icon: CalendarDaysIcon,
    name: 'Manage bookings',
    path: '/reception/bookings',
    availableForUserRoles: ['RECEPTION'],
    mainOnly: true,
  },
  {
    type: 'link',
    icon: UsersIcon,
    name: 'Patients in clinic',
    path: '/reception/patients',
    availableForUserRoles: ['RECEPTION'],
    mainOnly: true,
  },
  {
    type: 'link',
    icon: ReceiptIcon,
    name: 'Bills',
    path: '/reception/billing',
    availableForUserRoles: ['RECEPTION'],
    mainOnly: true,
  },
  {
    type: 'link',
    icon: CalendarCheckIcon,
    name: 'Day log',
    path: '/reception/day-log',
    availableForUserRoles: ['RECEPTION'],
    mainOnly: true,
  },
  {
    type: 'link',
    icon: PillIcon,
    name: 'Prescriptions',
    path: '/reception/prescriptions',
    availableForUserRoles: ['RECEPTION'],
  },
  {
    type: 'link',
    icon: StethoscopeIcon,
    name: 'Services',
    path: '/reception/price-list',
    availableForUserRoles: ['RECEPTION'],
    mainOnly: true,
  },
  {
    type: 'link',
    icon: FileBarChartIcon,
    name: 'Reports',
    path: '/reception/reports',
    availableForUserRoles: ['RECEPTION'],
    mainOnly: true,
  },
  {
    type: 'link',
    icon: DatabaseIcon,
    name: 'Old data',
    path: '/reception/old-data',
    availableForUserRoles: ['RECEPTION'],
    mainOnly: true,
  },
  {
    type: 'link',
    icon: SettingsIcon,
    name: 'Settings',
    path: '/reception/billing-settings',
    availableForUserRoles: ['RECEPTION'],
    mainOnly: true,
  },
  {
    type: 'link',
    icon: UserPlusIcon,
    name: 'Add patient',
    path: '/reception/add-patient',
    availableForUserRoles: ['RECEPTION'],
    assistantOnly: true,
  },
  {
    type: 'link',
    icon: ReceiptIcon,
    name: 'New bill',
    path: '/reception/billing/new',
    availableForUserRoles: ['RECEPTION'],
    assistantOnly: true,
  },
]
