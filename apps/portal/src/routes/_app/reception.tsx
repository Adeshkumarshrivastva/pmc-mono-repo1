import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/reception')({
  component: RouteComponent,
  beforeLoad: ({ context: { user }, location }) => {
    if (user.role !== 'RECEPTION') {
      throw redirect({ to: '/' })
    }
    // An assistant reception account can only add patients, raise bills and handle prescriptions
    const assistantPages = ['/reception/billing/new', '/reception/add-patient', '/reception/prescriptions']
    if (
      user.receptionLevel === 'ASSISTANT' &&
      !assistantPages.some((page) => location.pathname.replace(/\/+$/, '').endsWith(page))
    ) {
      throw redirect({ to: '/reception/billing/new' })
    }
  },
})

function RouteComponent() {
  return <Outlet />
}
