import type { Metadata } from 'next'
import { LOCATIONS, LOCATION_MAP, type SeoLocation } from './locations'
import { TOPICS, TOPIC_MAP, type SeoTopic } from './topics'
import { fitDescription, fitTitle } from './meta'
import { CLINIC_ADDRESS, CLINIC_GEO, CLINIC_PHONE, DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from './site'

export type LandingPage = { slug: string; topic: SeoTopic; location: SeoLocation }

export const landingSlug = (topic: SeoTopic, location: SeoLocation) => `${topic.slug}-in-${location.slug}`

export const ALL_LANDING_PAGES: LandingPage[] = TOPICS.flatMap((topic) =>
  LOCATIONS.map((location) => ({ slug: landingSlug(topic, location), topic, location })),
)

const LANDING_MAP = new Map(ALL_LANDING_PAGES.map((p) => [p.slug, p]))

export const getLandingPage = (slug: string) => LANDING_MAP.get(slug) ?? null

export const locationLabel = (l: SeoLocation) => (l.alias ? `${l.name} (${l.alias})` : l.name)

export function landingKeywords({ topic, location }: LandingPage): string[] {
  const names = [location.name, ...(location.alias ? [location.alias] : [])]
  const list = new Set<string>()
  for (const n of names) {
    list.add(`${topic.name} in ${n}`)
    for (const v of topic.variants) list.add(v.replaceAll('{loc}', n))
  }
  return [...list]
}

export function landingTitle({ topic, location }: LandingPage) {
  const full = `${topic.name} in ${locationLabel(location)}`
  const plain = `${topic.name} in ${location.name}`
  return fitTitle(
    `${full} | ${SITE_NAME}`,
    `${plain} | ${SITE_NAME}`,
    `Best ${plain} | ${SITE_NAME}`,
    `${plain} | ${SITE_NAME} Gurugram`,
    `Best ${plain} | ${SITE_NAME} Gurugram`,
    `${plain} | PMC Gurugram`,
    `${plain} | PMC`,
    `Best ${plain} | PMC`,
    `${plain} - Book Online | PMC`,
    plain,
  )
}

export function landingDescription({ topic, location }: LandingPage) {
  const full = location.alias ? `${location.name} (${location.alias})` : location.name
  const n = topic.name
  return fitDescription(
    `${n} in ${full}: expert psychiatrists and psychologists at Positive Mind Care, Gurugram. Deep TMS, online and in-person visits. Call +91 89205 30832.`,
    `${n} in ${location.name}: expert psychiatrists and psychologists at Positive Mind Care, Gurugram. Deep TMS and online visits. Call +91 89205 30832.`,
    `${n} in ${location.name}: psychiatrists and psychologists at Positive Mind Care, Gurugram. Confidential care, online visits. Call +91 89205 30832.`,
    `${n} in ${location.name} by expert psychiatrists at Positive Mind Care Gurugram. Online and in-person care. Call +91 89205 30832 to book today.`,
  )
}

export function landingMetadata(page: LandingPage): Metadata {
  const url = `${SITE_URL}/${page.slug}`
  const title = landingTitle(page)
  const description = landingDescription(page)
  return {
    title: { absolute: title },
    description,
    keywords: landingKeywords(page),
    alternates: { canonical: url, languages: { 'en-IN': url } },
    openGraph: { type: 'website', url, title, description, siteName: SITE_NAME, locale: 'en_IN', images: [DEFAULT_OG_IMAGE] },
    twitter: { card: 'summary_large_image', title, description },
  }
}

/** FAQs: topic-specific ones plus location-aware ones. */
export function landingFaqs({ topic, location }: LandingPage) {
  const where = location.alias ? `${location.name} (${location.alias})` : location.name
  const local = [
    {
      q: `Where is your clinic for ${topic.name} in ${where}?`,
      a: `Positive Mind Care is located at ${CLINIC_ADDRESS.streetAddress}, ${CLINIC_ADDRESS.addressLocality}, ${CLINIC_ADDRESS.addressRegion} ${CLINIC_ADDRESS.postalCode}. ${location.travel} You can also consult online.`,
    },
    {
      q: `How do I book an appointment from ${location.name}?`,
      a: `Call +91 89205 30832, message us on WhatsApp or use the booking form on this website. Pick an in-person slot at our Gurugram centre or a secure video consultation.`,
    },
  ]
  return [...topic.faqs, ...local]
}
export function landingJsonLd(page: LandingPage) {
  const { topic, location, slug } = page
  const url = `${SITE_URL}/${slug}`
  const faqs = landingFaqs(page)
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['MedicalClinic', 'LocalBusiness'],
        '@id': `${SITE_URL}/#clinic`,
        name: SITE_NAME,
        url: SITE_URL,
        telephone: CLINIC_PHONE,
        image: DEFAULT_OG_IMAGE,
        address: { '@type': 'PostalAddress', ...CLINIC_ADDRESS },
        geo: { '@type': 'GeoCoordinates', ...CLINIC_GEO },
        medicalSpecialty: 'Psychiatric',
        areaServed: [location.name, 'Gurugram', 'Delhi NCR'].filter((v, i, a) => a.indexOf(v) === i).map((name) => ({ '@type': 'Place', name })),
      },
      {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name: landingTitle(page),
        description: landingDescription(page),
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: { '@type': 'MedicalTherapy', name: topic.name },
        mainEntity: { '@id': `${url}#faq` },
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Areas We Serve', item: `${SITE_URL}/areas-we-serve` },
          { '@type': 'ListItem', position: 3, name: `${topic.name} in ${location.name}`, item: url },
        ],
      },
    ],
  }
}

export { LOCATIONS, LOCATION_MAP, TOPICS, TOPIC_MAP }
