import { getServices } from '@/payload/actions'
import { getPayloadClient } from '@/lib/payload'
import Footer from './footer'
import Navbar from './navbar'
import FloatingSocial from './floating-social'

export default async function AppShell({ children }: React.PropsWithChildren) {
  const payload = await getPayloadClient()
  const footerData = await payload.findGlobal({
    slug: 'footer',
  })

  const services = await getServices({})

  return (
    <div>
      <Navbar services={services.docs} />
      <FloatingSocial items={footerData.footer?.social} />
      {children}
      <Footer data={footerData} />
    </div>
  )
}
