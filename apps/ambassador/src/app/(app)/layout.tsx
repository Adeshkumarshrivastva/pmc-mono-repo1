import type { Metadata } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import { SessionProvider } from 'next-auth/react'
import { TRPCProvider } from '@/client/trpc/provider'
import { Toaster } from '@/components/ui/toaster'
import { getUserSession } from '@/lib/auth'
import { ReactNode } from 'react'
import { NuqsAdapter } from 'nuqs/adapters/next/app'
import { withBasePath } from '@/lib/base-path'

const geistSans = localFont({
  src: './fonts/GeistVF.woff',
  variable: '--font-sans',
  weight: '100 900',
})
const geistMono = localFont({
  src: './fonts/GeistMonoVF.woff',
  variable: '--font-mono',
  weight: '100 900',
})

export const metadata: Metadata = {
  title: 'Proactive Ambassador',
  description:
    'Proactive Ambassador Program for Promoting Mental Health and Well-being',
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  const user = await getUserSession()
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        suppressHydrationWarning
      >
        <NuqsAdapter>
          <TRPCProvider>
            <SessionProvider session={user} basePath={withBasePath('/api/auth')}>
              {children}
              <Toaster />
            </SessionProvider>
          </TRPCProvider>
        </NuqsAdapter>
      </body>
    </html>
  )
}
