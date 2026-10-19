import AppLayout from './_components/app-layout'
import Benefits from './_components/benefits'
import Hero from './_components/hero'
import KeyHighlights from './_components/key-highlights'
import WhoCanApply from './_components/who-can-apply'
import { getPayloadClient } from '@/payload/client'

export default async function Home() {
  const payload = await getPayloadClient()
  const {
    heroSection,
    keyHighlightsSection,
    whoCanApplySection,
    benefitsSection,
  } = await payload.findGlobal({
    slug: 'home',
  })

  return (
    <AppLayout>
      <div className="min-h-screen">
        <Hero data={heroSection} />
        <KeyHighlights data={keyHighlightsSection} />
        <WhoCanApply data={whoCanApplySection} />
        <Benefits data={benefitsSection} />
      </div>
    </AppLayout>
  )
}
