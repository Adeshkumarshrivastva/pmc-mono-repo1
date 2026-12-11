import type { Metadata } from 'next'
import Script from 'next/script'
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from '@/lib/seo/site'
import { GoogleTagManager } from '@next/third-parties/google'
import { Toaster } from '@/components/ui/sonner'
import AppShell from './_components/app-shell'
import Providers from './_components/providers'
import FloatingWhatsapp from './_components/floating-whatsapp'
import OneSignalComponent from './_components/one-signal'
import QuikwitChatWidget from './_components/quikwit-chat-widget'
import '@/app/styles.css'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Psychiatrist & Deep TMS in Gurugram | Positive Mind Care',
    template: '%s | Positive Mind Care',
  },
  description:
    'Psychiatrists, psychologists and Deep TMS in Sector 51 Gurugram for anxiety, depression, OCD, ADHD and addiction. Online care across India.',
  keywords: [
    'anxiety treatment in Gurugram',
    'depression treatment in Gurugram',
    'OCD treatment in Gurugram',
    'psychiatrist in Gurugram',
    'mental health clinic Gurgaon',
    'Deep TMS in Gurugram',
    'psychiatrist in Delhi NCR',
    'anxiety treatment in Faridabad',
    'best psychiatrist in Gurgaon',
    'best psychologist in Gurugram',
    'online psychiatrist India',
    'online therapy India',
    'ADHD treatment in Gurugram',
    'de-addiction centre Gurugram',
    'Deep TMS treatment India',
    'bipolar disorder treatment Gurugram',
    'child psychologist in Gurugram',
    'marriage counselling Gurugram',
    'mental health clinic near me',
  ],
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  alternates: { canonical: './', languages: { 'en-IN': './' } },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
  },
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    locale: 'en_IN',
    url: SITE_URL,
    title: 'Psychiatrist & Deep TMS in Gurugram | Positive Mind Care',
    description:
      'Psychiatrists, psychologists and Deep TMS in Sector 51 Gurugram for anxiety, depression, OCD, ADHD and addiction. Online care across India.',
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Psychiatrist & Deep TMS in Gurugram | Positive Mind Care',
    description: 'Psychiatrists, psychologists and Deep TMS in Sector 51 Gurugram for anxiety, depression, OCD, ADHD and addiction. Online care across India.',
    images: [DEFAULT_OG_IMAGE],
  },
  icons: {
    icon: '/favicon.ico',
    apple: '/favicon.ico',
    shortcut: '/favicon.ico',
  },
}

export default async function RootLayout({ children }: React.PropsWithChildren) {
  return (
    <html lang="en">
      <GoogleTagManager gtmId="AW-11360558230" />
      <body>
        <OneSignalComponent />
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
        <Toaster />
        <FloatingWhatsapp />
        <QuikwitChatWidget />
        {/* Zoho SalesIQ loader — disabled (kept in code, not removed).
            Was popping open its own "Sandra" chat panel over the UI; only
            WhatsApp + Dr Shy should show as chat launchers, so these scripts
            are commented out rather than loaded.
        <Script
          id="zoho-salesiq-init"
          defer
          dangerouslySetInnerHTML={{
            __html: `
              window.$zoho = window.$zoho || {};
              $zoho.salesiq = $zoho.salesiq || { ready: function() {} };
            `,
          }}
        />
        <Script
          id="zsiqscript"
          src="https://salesiq.zohopublic.in/widget?wc=siqb5ebcc68f690c8c01503c350f12ae3bf5a6fa772a9b447169c32afb30ac509a2"
          defer
        />
        */}
      </body>
    </html>
  )
}
