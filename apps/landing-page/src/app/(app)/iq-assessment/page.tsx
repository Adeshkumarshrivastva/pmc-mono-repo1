import Link from 'next/link'

const assessmentOptions = [
  {
    title: 'Vineland Social Maturity Scale (VSMS)',
    description: [
      <>
        The <strong>Vineland Social Maturity Scale (VSMS)</strong> assesses an individual’s{' '}
        <strong>social maturity, adaptive functioning, and everyday life skills</strong> — including communication,
        self-help, and social interaction. It’s administered by a qualified psychologist to understand developmental
        strengths and support needs.
      </>,
    ],
  },
  {
    title: 'Malin’s Intelligence Scale for Indian Children (MISIC)',
    description: [
      <>
        <strong>MISIC</strong> is an individually administered assessment that evaluates a child’s{' '}
        <strong>cognitive abilities</strong>, including verbal reasoning, memory, and problem-solving. It helps identify
        learning strengths and support needs, and is interpreted by a qualified psychologist.
      </>,
    ],
  },
]

export const metadata = {
  title: 'IQ Assessments | Positive Mind Care',
  description: 'Learn about the VSMS and MISIC assessments.',
}

export default function IQAssessmentPage() {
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
          <h1 className="text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-tight tracking-[-0.04em] text-primary">
            IQ Assessments
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-primary/80">
            Explore these assessments to learn what each one is designed to understand.
          </p>
        </header>

        <div className="grid gap-6 md:grid-cols-2">
          {assessmentOptions.map((assessment) => {
            return (
              <article
                key={assessment.title}
                className="rounded-2xl bg-card p-6 shadow-[0_12px_28px_rgba(30,51,42,0.08)] sm:p-8"
              >
                <h2 className="text-xl font-semibold leading-snug text-accent sm:text-2xl">
                  {assessment.title}
                </h2>
                <div className="mt-4 space-y-4 leading-relaxed text-accent/80">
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
            )
          })}
        </div>
      </div>
    </main>
  )
}
