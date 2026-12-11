import type { Home } from '@/payload/types'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { MindCheckQuiz } from './mind-check-quiz'

type MindCheckSectionProps = {
  data: Home['meterSection']
}

export default function MindCheckSection(_props: MindCheckSectionProps) {
  return (
    <section className="w-full bg-accent">
      {/* Top padding kept small: the section right above (Services) already ends in a large
          bg-accent padding block, and both share the same background, so stacking two big
          paddings left a big empty gap between them. */}
      <div className="px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 pt-2 pb-0">
        <div className="mx-auto max-w-7xl">
          <div className="mind-check">
        {/* The quiz's own intro screen already shows "Explore Our Best Package For you" as its
            heading (mind-check-quiz.tsx) — a second heading here duplicated it and added extra
            vertical gap before the quiz card. */}
        {/* CMS heading (hidden):
        <div className="mb-5 text-center sm:mb-6">
          <h2 className="section-title text-primary">
            {data?.title ? <RichText data={data.title} disableContainer={true} /> : null}
          </h2>
          {data?.description ? (
            <p className="mx-auto mt-4 max-w-3xl text-base leading-relaxed text-primary opacity-80 sm:text-lg">
              {data.description}
            </p>
          ) : null}
        </div>
        */}
        {/* Hardcoded heading (hidden):
        <div className="mb-5 text-center sm:mb-6">
          <h2 className="section-title text-primary">
            Check your mental health within 2 minutes
          </h2>
          <p className="mx-auto mt-4 max-w-3xl text-base leading-relaxed text-primary opacity-80 sm:text-lg">
            Take the 2-minute Mind Check and get your personalised wellness score.
          </p>
        </div>
        */}

            <MindCheckQuiz mode="intro" />
          </div>
        </div>
      </div>
    </section>
  )
}
