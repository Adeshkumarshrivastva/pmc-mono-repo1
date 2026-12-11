import Image from 'next/image'
import type { Home } from '@/payload/types'
import { renderSafe, getURLFromMedia } from '@/lib/utils'

type WhoCanApplySectionProps = {
  data: Home['whoCanApplySection']
}

export default function WhoCanApplySection({ data }: WhoCanApplySectionProps) {
  return (
    <section className="w-full bg-primary pb-2">
      <div className="xl:py-18 px-4 py-8 sm:px-6 sm:py-8 md:px-8 md:py-10 lg:px-12 lg:py-14 xl:px-16">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col items-center justify-center">
            <h1 className="text-center text-2xl font-semibold text-primary-foreground md:text-3xl xl:text-5xl">
              {renderSafe(data?.sectionTitle)}
            </h1>
            <p className="mt-6 text-center font-medium text-primary-foreground sm:text-lg lg:text-xl">
              {renderSafe(data?.sectionDescription)}
            </p>
          </div>

          <div className="flex w-full flex-col items-center justify-center">
            <div className="mt-12 flex w-full flex-wrap justify-center gap-6">
              {data?.topRow?.map((card, index) => {
                return (
                  <div
                    key={card.id || index}
                    className="w-full rounded-lg bg-background px-6 py-6 lg:w-[calc(33.333%-1rem)]"
                  >
                    {card.icon && (
                      <div className="flex justify-between">
                        <Image
                          src={getURLFromMedia(card.icon)}
                          alt={typeof card.heading === 'string' ? card.heading : 'Eligibility icon'}
                          width={40}
                          height={40}
                          className="object-contain text-primary"
                        />
                      </div>
                    )}
                    <p className="mt-5 text-2xl font-medium uppercase text-primary">
                      {renderSafe(card.heading)}
                    </p>
                    <p className="mt-3 font-medium text-primary">
                      {renderSafe(card.subHeading)}
                    </p>
                  </div>
                )
              })}
            </div>

            <div className="mt-6 flex w-full flex-wrap justify-center gap-6">
              {data?.bottomRow?.map((card, index) => {
                return (
                  <div
                    key={card.id || index}
                    className="w-full rounded-lg bg-background px-6 py-6 lg:w-[calc(33.333%-1rem)]"
                  >
                    {card.icon && (
                      <div className="flex justify-between">
                        <Image
                          src={getURLFromMedia(card.icon)}
                          alt={typeof card.heading === 'string' ? card.heading : 'Eligibility icon'}
                          width={40}
                          height={40}
                          className="object-contain text-primary"
                        />
                      </div>
                    )}
                    <p className="mt-5 text-2xl font-medium uppercase text-primary">
                      {renderSafe(card.heading)}
                    </p>
                    <p className="mt-3 font-medium text-primary">
                      {renderSafe(card.subHeading)}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
