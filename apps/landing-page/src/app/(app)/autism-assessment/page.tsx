import Link from 'next/link'
import { pageMeta } from '@/lib/seo/meta'

const assessmentOptions = [
  {
    title: 'Indian Scale for Assessment of Autism (ISAA)',
    description: [
      <>
        The <strong>ISAA</strong> evaluates the <strong>severity and characteristics of autism-related difficulties</strong>,
        covering social interaction, communication, sensory responses, and behavioral patterns. It helps professionals
        plan appropriate support and interventions.
      </>,
    ],
  },
  {
    title: 'Childhood Autism Rating Scale (CARS)',
    description: [
      <>
        The <strong>Childhood Autism Rating Scale (CARS)</strong> evaluates behaviors associated with{' '}
        <strong>Autism Spectrum Disorder</strong> by assessing social interaction, communication, sensory responses,
        and adaptability. It’s interpreted by a qualified professional as part of a developmental evaluation.
      </>,
    ],
  },
]

export const metadata = pageMeta('/autism-assessment', 'Autism Assessment in Gurugram | Positive Mind Care', 'Autism assessment for children and adults in Gurugram with ISAA and CARS tools. Experienced clinical psychologists, detailed reports. Book online or in person.', ['autism assessment in Gurugram', 'autism test for children', 'ISAA assessment', 'CARS autism rating scale', 'autism diagnosis Delhi NCR', 'autism psychologist Gurugram'])

export default function AutismAssessmentPage() {
  return (
    <main className="min-h-screen bg-accent px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/#expert-assessments"
          className="inline-flex rounded-md text-sm font-medium text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          ← Back to assessments
        </Link>

        <header className="mb-8 mt-8 text-center sm:mb-10">
          <h1 className="page-title text-primary">
            Autism Assessments
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-primary/80">
            Learn what each assessment is designed to understand.
          </p>
        </header>

        <div className="grid gap-6 md:grid-cols-2">
          {assessmentOptions.map((assessment) => (
            <article
              key={assessment.title}
              className="rounded-2xl bg-card p-6 shadow-[0_12px_28px_rgba(30,51,42,0.08)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_36px_rgba(30,51,42,0.16)] sm:p-8"
            >
              <h2 className="card-title text-white">{assessment.title}</h2>
              <div className="mt-4 space-y-4 leading-relaxed text-white">
                {assessment.description.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
              <Link
                href="/contact-us"
                className="mt-6 inline-flex w-full items-center justify-center rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-accent/90"
              >
                Talk with us
              </Link>
            </article>
          ))}
        </div>
      </div>
    </main>
  )
}
