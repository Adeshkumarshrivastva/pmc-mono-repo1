import Link from 'next/link'
import type { Metadata } from 'next'
import { LOCATIONS, TOPICS, landingSlug, locationLabel } from '@/lib/seo/landing'
import { SITE_NAME, SITE_URL } from '@/lib/seo/site'

const title = `Areas We Serve: Gurugram & Delhi NCR | ${SITE_NAME}`
const description =
  'Anxiety, depression, OCD, ADHD and Deep TMS treatment in Gurugram, Delhi, Noida, Faridabad, Ghaziabad and across Delhi NCR. Visit us or consult online.'

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: `${SITE_URL}/areas-we-serve`, languages: { 'en-IN': `${SITE_URL}/areas-we-serve` } },
  openGraph: { title, description, url: `${SITE_URL}/areas-we-serve`, type: 'website' },
}

export default function AreasWeServePage() {
  return (
    <main className="w-full bg-accent">
      <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6 lg:py-16">
        <header className="space-y-3">
          <h1 className="text-3xl font-bold text-primary sm:text-4xl">Mental Health Treatment Across Gurugram &amp; Delhi NCR</h1>
          <p className="text-lg">
            Positive Mind Care, Sector 51 Gurugram, provides psychiatry, psychology and Deep TMS to patients from Gurugram, Delhi,
            Noida, Faridabad, Ghaziabad and the wider NCR - in person or online. Choose your area and the care you need.
          </p>
        </header>

        {LOCATIONS.map((loc) => (
          <section key={loc.slug} className="space-y-3">
            <h2 className="text-2xl font-semibold text-primary">Treatment in {locationLabel(loc)}</h2>
            <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
              {TOPICS.map((t) => (
                <li key={t.slug}>
                  <Link className="hover:underline" href={`/${landingSlug(t, loc)}`}>
                    {t.name} in {loc.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  )
}
