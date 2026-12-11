'use client'

import type { Home } from '@/payload/types'
import { getURLFromMedia } from '@/payload/utils'
import { Button } from '@/components/ui/button'
import { CallIcon, ClipBoardNotesWithQuestionMark } from '@/components/ui/icons'
import SVGImageIcon from '@/components/svg-image-icon'

type WhyChooseSectionProps = {
  data: Home['whyChooseSection']
}

// Heading on top, the reasons right underneath it. The CMS image is intentionally not shown here.
export default function WhyChooseSection({ data }: WhyChooseSectionProps) {
  const handleBooking = () => {
    document.getElementById('appointement-section')?.scrollIntoView({ behavior: 'smooth' })
  }
  return (
    <section className="bg-accent">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 space-y-5 sm:space-y-6 section-y">
        <div className="flex flex-col items-center text-center gap-4 md:flex-row md:items-end md:justify-between md:text-left">
          <div className="space-y-3">
            <h2 className="section-title text-primary">
              {data?.title ?? ''}
            </h2>
            {data?.imageCaption && (
              <p className="text-base sm:text-lg text-muted-foreground max-w-2xl">{data.imageCaption}</p>
            )}
          </div>
          <Button icon={<CallIcon />} className="font-normal shrink-0" onClick={handleBooking}>
            {data?.action}
          </Button>
        </div>

        {data?.featuresCards && data.featuresCards.length !== 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {data.featuresCards.map((feature, index) => (
              <div
                key={index}
                className="flex flex-col bg-card space-y-3 sm:space-y-4 p-5 sm:p-6 w-full rounded-md shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
              >
                {feature.featureIcon ? (
                  <SVGImageIcon
                    src={getURLFromMedia(feature.featureIcon)}
                    className="h-10 w-10 sm:h-12 sm:w-12 text-primary-foreground flex-shrink-0"
                  />
                ) : (
                  <ClipBoardNotesWithQuestionMark className="h-10 w-10 sm:h-12 sm:w-12 text-primary-foreground flex-shrink-0" />
                )}
                <p className="font-semibold text-base sm:text-lg md:text-xl text-primary-foreground leading-tight">
                  {feature.featureTitle}
                </p>
                <p className="font-normal text-sm sm:text-base md:text-lg leading-relaxed flex-1 text-primary-foreground">
                  {feature.featureDescription}
                </p>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  )
}
