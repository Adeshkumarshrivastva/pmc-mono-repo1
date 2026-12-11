import Image from 'next/image'
import { cn, renderSafe, getURLFromMedia } from '@/lib/utils'
import type { Home } from '@/payload/types'
import { BadgeCheckIcon } from 'lucide-react'

type BenefitsSectionProps = {
  data: Home['benefitsSection']
}

export default function Benefits({ data }: BenefitsSectionProps) {
  return (
    <div className="container mx-auto space-y-12 px-4 py-8 md:px-8 md:py-20">
      <div>
        <div className="text-3xl font-semibold text-primary">
          {renderSafe(data?.sectionTitle)}
        </div>
        <div className="text-lg text-primary">
          {renderSafe(data?.sectionDescription)}
        </div>
      </div>
      <div className="space-y-24">
        {data?.reasons?.map((reason, index) => {
          return (
            <div
              key={index}
              className={cn(
                'flex flex-col-reverse items-start gap-20 md:flex-row',
                index % 2 !== 0 ? 'md:flex-row-reverse' : undefined,
              )}
            >
              <div className="flex-1 space-y-4 md:flex-[4]">
                <div className="text-2xl font-medium text-primary">
                  {renderSafe(reason.title)}
                </div>
                <div className="text-base text-primary">
                  {renderSafe(reason.description)}
                </div>
                <div className="space-y-2">
                  {reason.points?.map((point, index) => {
                    return (
                      <div key={index} className="flex items-start gap-2">
                        <BadgeCheckIcon className="size-5 text-primary" />
                        <div className="text-primary">
                          {renderSafe(point.point)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              {reason.image && (
                <div className="relative h-[400px] w-full overflow-hidden rounded-md md:w-auto md:flex-[3]">
                  <Image
                    src={getURLFromMedia(reason.image)}
                    alt={typeof reason.title === 'string' ? reason.title : 'Ambassador program benefit'}
                    className="object-cover"
                    fill
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
