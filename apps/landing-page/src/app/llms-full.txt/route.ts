import { LOCATIONS, TOPICS, landingSlug } from '@/lib/seo/landing'
import { CLINIC_ADDRESS, CLINIC_PHONE_DISPLAY, SITE_URL } from '@/lib/seo/site'

export const revalidate = 3600

export function GET() {
  const topics = TOPICS.map(
    (t) => `### ${t.name}
${t.intro.replaceAll('{loc}', 'Gurugram and Delhi NCR')}

Signs: ${t.signs.join('; ')}.
How we treat it: ${t.approach.join('; ')}.
${t.faqs.map((f) => `Q: ${f.q}\nA: ${f.a}`).join('\n')}
Pages: ${LOCATIONS.map((l) => `${SITE_URL}/${landingSlug(t, l)}`).join(' ')}
`,
  ).join('\n')

  const locations = LOCATIONS.map(
    (l) => `### ${l.name}${l.alias ? ` (${l.alias})` : ''}
${l.about}
Travel: ${l.travel}
`,
  ).join('\n')

  const body = `# Positive Mind Care - full content

Positive Mind Care is a mental health centre at ${CLINIC_ADDRESS.streetAddress}, ${CLINIC_ADDRESS.addressLocality}, ${CLINIC_ADDRESS.addressRegion} ${CLINIC_ADDRESS.postalCode}, India. Phone/WhatsApp ${CLINIC_PHONE_DISPLAY}. Website ${SITE_URL}.

## Treatments
${topics}
## Locations served
${locations}
Informational content only; not a substitute for professional medical advice. Crisis helpline in India: Tele-MANAS 14416.
`

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
