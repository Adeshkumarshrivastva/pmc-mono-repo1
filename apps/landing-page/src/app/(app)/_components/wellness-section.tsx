import Image from 'next/image'
import Link from 'next/link'
import type { Home } from '@/payload/types'
import { getURLFromMedia } from '@/payload/utils'
import { ChevronRight } from 'lucide-react'

type WellnessSectionProps = {
  data: Home['wellnessSection']
}

export default function WellnessSection({ data }: WellnessSectionProps) {
  return (
    <section className="w-full bg-primary">
      <div className="px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 section-y">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col items-center justify-center">
            <h2 className="section-title text-primary-foreground text-center">
              {data?.title}
            </h2>
            <p className="sm:text-lg lg:text-xl font-medium text-primary-foreground text-center mt-3">
              {data?.subTitle}
            </p>
          </div>

          <div className="flex flex-col items-center justify-center w-full">
            <div className="flex flex-wrap justify-center gap-5 mt-6 w-full">
              {data?.topRow?.map((card) => {
                return (
                  <div key={card.id} className="bg-accent p-5 rounded-lg w-full lg:w-[calc(33.333%-1rem)]">
                    {card.icon && (
                      <div className="flex justify-between">
                        <Image
                          src={getURLFromMedia(card.icon)}
                          alt={card.heading ?? "Icon"}
                          width={40}
                          height={40}
                          className="object-contain text-primary"
                        />
                        <Link href={'/contact-us'} className="text-primary items-center justify-center">
                          <p className="px-1 py-2 underline underline-offset-1">
                            KNOW MORE <ChevronRight className="inline size-4" />
                          </p>
                        </Link>
                      </div>
                    )}
                    <h3 className="card-title text-primary mt-3 uppercase">{card.heading}</h3>
                    <p className="text-lg font-medium text-primary mt-2">{card.subHeading}</p>
                    <p className="text-primary mt-2">{card.description}</p>
                  </div>
                )
              })}
            </div>

            <div className="flex flex-wrap justify-center gap-5 mt-5 w-full">
              {data?.bottomRow?.map((card) => {
                return (
                  <div key={card.id} className="bg-accent p-5 rounded-lg w-full lg:w-[calc(33.333%-1rem)]">
                    {card.icon && (
                      <div className="flex justify-between">
                        <Image
                          src={getURLFromMedia(card.icon)}
                          alt={card.heading ?? "Icon"}
                          width={40}
                          height={40}
                          className="object-contain text-primary"
                        />
                        <Link href={'/contact-us'} className="text-primary items-center justify-center">
                          <p className="px-1 py-2 underline underline-offset-1">
                            KNOW MORE <ChevronRight className="inline size-4" />
                          </p>
                        </Link>
                      </div>
                    )}
                    <h3 className="card-title text-primary mt-3 uppercase">{card.heading}</h3>
                    <p className="text-lg font-medium text-primary mt-2">{card.subHeading}</p>
                    <p className="text-primary mt-2">{card.description}</p>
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
