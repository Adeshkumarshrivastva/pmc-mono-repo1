import Image from 'next/image'
import type { Home } from '@/payload/types'
import { renderSafe, getURLFromMedia } from '@/lib/utils'

type HeroSectionProps = {
  data: Home['heroSection']
}

export default function Hero({ data }: HeroSectionProps) {
  const backgroundImageUrl = getURLFromMedia(data?.heroSectionImage ?? '')

  return (
    <div className="relative flex min-h-[600px] items-center overflow-hidden bg-primary px-4 py-8">
      <Image
        src={backgroundImageUrl}
        alt="Hero background"
        fill
        sizes="33vw"
        className="hidden object-cover sm:block"
        priority
      />

      <div className="relative z-10 mx-auto w-full 2xl:container xl:px-10">
        <div className="flex flex-col items-center justify-center md:flex-row">
          <div className="max-w-4xl space-y-10">
            <h1 className="text-center text-2xl font-semibold text-background md:text-4xl lg:text-6xl lg:leading-[1.2]">
              {renderSafe(data?.heroSectionTitle)}
            </h1>
            <div className="mx-auto max-w-2xl text-center text-lg text-background md:text-xl lg:text-2xl">
              {renderSafe(data?.heroSectionDescription)}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
