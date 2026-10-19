import { ReactNode } from 'react'
import AppLayout from '../_components/app-layout'

export default async function AdminLayout({
  children,
}: {
  children: ReactNode
}) {
  return <AppLayout>{children}</AppLayout>
}
