import Link from 'next/link'
import type { Metadata } from 'next'
import { SITE_NAME, SITE_URL } from '@/lib/seo/site'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { Button } from '@/components/ui/button'
import SquareArrowRightIcon from '@/components/ui/icons'
import { getService, getServices } from '@/payload/actions'
import { getURLFromMedia } from '@/payload/utils'
import Image from 'next/image'
import { fitDescription, fitTitle } from '@/lib/seo/meta'

type MainServicePageProps = {
  params: Promise<{ serviceSlug: string }>
}

export async function generateMetadata({ params }: MainServicePageProps): Promise<Metadata> {
  const { serviceSlug } = await params
  const service = await getService({ serviceSlug }).catch(() => null)
  if (!service) return {}
  const title = fitTitle(`${service.name} in Gurugram | ${SITE_NAME}`, `${service.name} in Gurugram | PMC`, `${service.name} in Gurugram`, `${service.name} | ${SITE_NAME}`)
  const description = fitDescription(
    `${service.name} in Gurugram at ${SITE_NAME}, Sector 51. Expert psychiatrists, therapists and Deep TMS for Delhi NCR. Book online or in person.`,
    `${service.name} at ${SITE_NAME}, Sector 51 Gurugram. Expert psychiatrists and therapists for Delhi NCR. Book online or in person.`,
    `${service.name} in Gurugram: expert psychiatrists and therapists at ${SITE_NAME}. Call +91 89205 30832 to book an online or in-person visit.`,
  )
  const url = `${SITE_URL}/services/${serviceSlug}`
  return {
    title: { absolute: title },
    description,
    keywords: [`${service.name} in Gurugram`, `${service.name} treatment`, `${service.name} in Delhi NCR`, `${service.name} online`, `best ${service.name} doctor Gurugram`],
    alternates: { canonical: url },
    openGraph: { title, description, url, type: 'website', siteName: SITE_NAME },
  }
}

export default async function MainServicePage({ params }: MainServicePageProps) {
  const { serviceSlug } = await params

  const service = await getService({ serviceSlug })
  const subServices = await getServices({
    parentServiceSlug: service.slug,
  })

  return (
    <>
      <section className="w-full bg-accent">
        <div className="px-4 py-8 sm:px-6 sm:py-12 md:px-8 md:py-16 lg:px-12 lg:py-20">
          <div className="max-w-7xl mx-auto mb-8 sm:mb-12 lg:mb-16 space-y-20">
            <div className="grid gap-6 md:gap-8 lg:gap-12">
              <div className="space-y-4 mx-auto">
                <h1 className="page-title text-primary">
                  {service?.name}
                </h1>
                {service?.description ? (
                  <article className="prose prose-sm sm:prose-base lg:prose-lg">
                    <RichText data={service?.description} />
                  </article>
                ) : null}
              </div>
              <div className="grid gap-6 md:grid-cols-3 md:gap-8 lg:gap-12">
                {subServices?.docs.map((subService: any) => (
                  <div key={subService.id} className="space-y-2">
                    {subService.image && (
                      <div className="relative rounded-3xl w-full h-64 sm:h-80 lg:h-96 lg:w-96 mx-auto overflow-hidden">
                        <Image
                          src={getURLFromMedia(subService.image)}
                          alt={subService?.name || 'Sub Service Image'}
                          fill
                          className="object-cover"
                          loading="lazy"
                        />
                      </div>
                    )}
                    <Link href={`${service.slug}/${subService.slug}`}>
                      <Button
                        className="w-full rounded-2xl justify-between h-16 text-left"
                        icon={<SquareArrowRightIcon className="size-12" />}
                        iconPosition="right"
                      >
                        {subService.name}
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
