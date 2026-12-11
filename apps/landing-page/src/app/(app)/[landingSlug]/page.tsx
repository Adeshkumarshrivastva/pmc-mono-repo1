import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import {
  ALL_LANDING_PAGES,
  LOCATION_MAP,
  TOPIC_MAP,
  getLandingPage,
  landingFaqs,
  landingJsonLd,
  landingMetadata,
  landingSlug,
  locationLabel,
} from '@/lib/seo/landing'
import { CLINIC_ADDRESS, CLINIC_PHONE, CLINIC_PHONE_DISPLAY } from '@/lib/seo/site'

type Props = { params: Promise<{ landingSlug: string }> }

// Pre-render every topic x location page at build time.
export const dynamicParams = false
export const dynamic = 'force-static'

export function generateStaticParams() {
  return ALL_LANDING_PAGES.map((p) => ({ landingSlug: p.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = getLandingPage((await params).landingSlug)
  return page ? landingMetadata(page) : {}
}

const STEPS = [
  { t: 'Book', d: 'Call, WhatsApp or use the booking form to choose an in-person or online slot.' },
  { t: 'Assessment', d: 'A psychiatrist or clinical psychologist listens, assesses and explains what is going on.' },
  { t: 'Personalised plan', d: 'You get a clear plan - therapy, medication where needed, and Deep TMS if suitable.' },
  { t: 'Follow-up', d: 'Regular reviews in person or online until you are well, plus relapse-prevention guidance.' },
]

export default async function LandingPage({ params }: Props) {
  const page = getLandingPage((await params).landingSlug)
  if (!page) return notFound()
  const { topic, location } = page
  const where = locationLabel(location)
  const faqs = landingFaqs(page)

  const otherTopics = topic.related.map((s) => TOPIC_MAP[s]).filter(Boolean)
  const nearby = location.nearby.map((s) => LOCATION_MAP[s]).filter(Boolean)

  return (
    <main className="w-full bg-accent">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(landingJsonLd(page)) }} />

      <div className="mx-auto max-w-5xl space-y-12 px-4 py-10 sm:px-6 lg:py-16">
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <Link href="/" className="hover:underline">Home</Link> {' / '}
          <Link href="/areas-we-serve" className="hover:underline">Areas We Serve</Link> {' / '}
          <span>{topic.name} in {location.name}</span>
        </nav>

        <header className="space-y-4">
          <h1 className="text-3xl font-bold text-primary sm:text-4xl">{topic.name} in {where}</h1>
          <p className="text-lg leading-relaxed">{topic.intro.replaceAll('{loc}', location.name)}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <a href={`tel:${CLINIC_PHONE}`} className="rounded-full bg-primary px-6 py-3 font-medium text-primary-foreground">
              Call {CLINIC_PHONE_DISPLAY}
            </a>
            <a
              href={`https://wa.me/${CLINIC_PHONE.replace('+', '')}?text=${encodeURIComponent(`Hi, I want to book an appointment for ${topic.name} (${location.name})`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-primary px-6 py-3 font-medium text-primary"
            >
              WhatsApp Us
            </a>
            <Link href="/contact-us" className="rounded-full border border-primary px-6 py-3 font-medium text-primary">
              Book Appointment
            </Link>
          </div>
        </header>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold text-primary">{topic.signsTitle}</h2>
          <ul className="list-disc space-y-2 pl-6">
            {topic.signs.map((s) => <li key={s}>{s}</li>)}
          </ul>
          <p className="text-sm text-muted-foreground">
            Having one or two of these does not confirm a diagnosis. A professional assessment is the only way to know.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold text-primary">How we provide {topic.name.toLowerCase()} for patients from {location.name}</h2>
          <ul className="list-disc space-y-2 pl-6">
            {topic.approach.map((a) => <li key={a}>{a}</li>)}
          </ul>
        </section>

        <section className="space-y-3 rounded-2xl bg-background p-6">
          <h2 className="text-2xl font-semibold text-primary">Serving {where}</h2>
          <p>{location.about}</p>
          <p><strong>Getting here:</strong> {location.travel}</p>
          <address className="not-italic">
            <strong>Positive Mind Care</strong><br />
            {CLINIC_ADDRESS.streetAddress}, {CLINIC_ADDRESS.addressLocality}, {CLINIC_ADDRESS.addressRegion} {CLINIC_ADDRESS.postalCode}
          </address>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-primary">Your care journey</h2>
          <ol className="grid gap-4 sm:grid-cols-2">
            {STEPS.map((s, i) => (
              <li key={s.t} className="rounded-2xl bg-background p-5">
                <div className="text-sm font-semibold text-primary">Step {i + 1}</div>
                <div className="font-semibold">{s.t}</div>
                <p className="text-sm text-muted-foreground">{s.d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-primary">Frequently asked questions</h2>
          <div className="space-y-4">
            {faqs.map((f) => (
              <div key={f.q}>
                <h3 className="font-semibold">{f.q}</h3>
                <p className="text-muted-foreground">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold text-primary">Also searched in {location.name}</h2>
          <ul className="flex flex-wrap gap-2">
            {otherTopics.map((t) => (
              <li key={t.slug}>
                <Link className="inline-block rounded-full border border-primary/30 px-4 py-2 text-sm hover:bg-primary/10" href={`/${landingSlug(t, location)}`}>
                  {t.name} in {location.name}
                </Link>
              </li>
            ))}
          </ul>
          <h2 className="pt-4 text-2xl font-semibold text-primary">{topic.name} in nearby areas</h2>
          <ul className="flex flex-wrap gap-2">
            {nearby.map((l) => (
              <li key={l.slug}>
                <Link className="inline-block rounded-full border border-primary/30 px-4 py-2 text-sm hover:bg-primary/10" href={`/${landingSlug(topic, l)}`}>
                  {topic.name} in {l.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl bg-primary p-6 text-primary-foreground">
          <h2 className="text-xl font-semibold">Ready to take the first step?</h2>
          <p className="mt-1">
            Speak to our team at {CLINIC_PHONE_DISPLAY}. If you or someone you know is in crisis or at risk of self-harm,
            go to the nearest emergency department or call the Tele-MANAS helpline at 14416 (free, 24x7).
          </p>
        </section>

        <p className="text-xs text-muted-foreground">
          This page is for general information and is not a substitute for professional medical advice, diagnosis or treatment.
        </p>
      </div>
    </main>
  )
}
