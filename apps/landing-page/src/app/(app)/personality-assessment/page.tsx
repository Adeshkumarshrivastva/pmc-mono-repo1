import Link from 'next/link'
import { pageMeta } from '@/lib/seo/meta'

const assessmentOptions = [
  {
    title: 'TCI – Temperament and Character Inventory',
    description: [
      <>
        The <strong>Temperament and Character Inventory (TCI)</strong> assesses an individual’s{' '}
        <strong>temperament, character, and personality patterns</strong> — including emotional responses,
        self-regulation, and interpersonal functioning. It’s interpreted by a qualified psychologist as part of a
        broader personality assessment.
      </>,
    ],
  },
  {
    title: 'International Personality Disorder Examination (IPDE)',
    description: [
      <>
        The <strong>IPDE</strong> is a structured clinical assessment of{' '}
        <strong>long-standing personality patterns</strong>, including interpersonal relationships, emotional
        regulation, and impulse control. It’s used by mental health professionals when evaluating personality-related
        concerns.
      </>,
    ],
  },
]

export const metadata = pageMeta('/personality-assessment', 'Personality Assessment in Gurugram | Positive Mind Care', 'Personality assessment in Gurugram with TCI and IPDE by clinical psychologists. Understand personality traits and disorders. Book online or in person.', ['personality assessment in Gurugram', 'personality test psychologist', 'TCI assessment', 'IPDE assessment', 'personality disorder test Delhi NCR'])

export default function PersonalityAssessmentPage() {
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
            Personality Assessments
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
