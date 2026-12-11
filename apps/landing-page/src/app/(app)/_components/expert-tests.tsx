import Link from 'next/link'

import { Marquee } from '@/components/ui/marquee'

const EXPERT_TESTS = ['IQ Assessment', 'Adhd Assessment', 'Personality Assessment','Autism Assessment']

export const testButtonClass =
  'flex items-center justify-center w-[220px] sm:w-[280px] shrink-0 h-16 sm:h-[72px] px-4 rounded-[1.5rem] bg-white border-2 border-primary text-primary text-base sm:text-lg font-semibold whitespace-nowrap shadow-[0_12px_28px_rgba(30,51,42,0.15)] transition-all hover:scale-[1.01] hover:bg-primary hover:text-white'

export default function ExpertTests() {
  return (
    <div id="expert-assessments" className="mt-6 sm:mt-8">
      <h3 className="mb-2 text-center text-[clamp(1.375rem,2vw,2rem)] font-semibold leading-[1.1] tracking-[-0.04em] text-primary ">
        Check your mental health with our Experts (Online/Offline)
      </h3>
      <Marquee
        pauseOnHover
        repeat={4}
        className="group/marquee py-3 [--duration:30s] [--gap:1.25rem]"
      >
        {EXPERT_TESTS.map((test) => (
          <Link
            key={test}
            href={
              test === 'IQ Assessment'
                ? '/iq-assessment'
                : test === 'Adhd Assessment'
                  ? '/adhd-assessment'
                  : test === 'Personality Assessment'
                    ? '/personality-assessment'
                  : test === 'Autism Assessment'
                    ? '/autism-assessment'
                    : '/quiz'
            }
            className={testButtonClass}
          >
            {test}
          </Link>
        ))}
      </Marquee>
    </div>
  )
}
