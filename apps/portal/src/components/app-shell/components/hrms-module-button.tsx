import { useMutation } from '@tanstack/react-query'
import { UsersRoundIcon } from 'lucide-react'
import { toast } from 'sonner'
import { SidebarMenuButton, SidebarMenuItem } from '../../ui/sidebar'
import { Spinner } from '../../ui/spinner'
import { honoClient } from '@/lib/hono-client'
import { isInsideMobileApp, unwrap } from '@/routes/_app/reception/-lib/billing'

// Opens the HRMS module (attendance, leaves, payroll, salary slips) in a new tab, already signed in
export default function HrmsModuleButton() {
  const open = useMutation({
    mutationFn: async () => {
      // Open the tab right away (inside the click) so the browser doesn't treat it as a blocked popup
      const tab = isInsideMobileApp() ? null : window.open('', '_blank')
      try {
        const { url } = await unwrap<{ url: string }>(honoClient.server.reception['hrms-link'].$get())
        if (tab) tab.location.href = url
        else window.location.href = url
      } catch (error) {
        tab?.close()
        throw error
      }
    },
    onError: (error: Error) => toast.error(error.message),
  })

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        className="border border-transparent"
        disabled={open.isPending}
        onClick={() => open.mutate()}
      >
        {open.isPending ? <Spinner className="size-5" /> : <UsersRoundIcon className="size-5" />}
        <span>HRMS Module</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}
