import type { Metadata } from 'next'
import { GULF_MAP, gulfMetadata } from '@/lib/seo/gulf'
import DubaiPage from './_components/dubai-page'

export const metadata: Metadata = gulfMetadata(GULF_MAP.dubai)

// Reads CMS data on each request, like the rest of the CMS-driven pages.
export const dynamic = 'force-dynamic'

export default function Page() {
  return <DubaiPage place={GULF_MAP.dubai} />
}
