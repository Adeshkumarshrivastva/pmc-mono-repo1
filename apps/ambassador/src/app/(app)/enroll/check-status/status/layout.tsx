import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { ReactNode } from 'react'

export default async function StatusLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  const cookieStore = await cookies()
  const enrollmentCookie = cookieStore.get('enrollment')
  if (!enrollmentCookie) {
    redirect('/enroll')
  }

  return <>{children}</>
}
