import Image from 'next/image'
import { cn, renderSafe, getURLFromMedia } from '@/lib/utils'
import type { Home, Media } from '@/payload/types'

type HighlightSectionProps = {
  data: Home['keyHighlightsSection']
}

export default function KeyHighlights({ data }: HighlightSectionProps) {
  return (
    <section className="w-full">
      <div className="container mx-auto space-y-10 px-4 py-8 md:px-8 md:py-20">
        <div className="text-left">
          <div className="text-4xl font-medium text-primary">
            {renderSafe(data?.sectionTitle)}
          </div>
          <div className="mt-2 text-lg font-medium text-primary">
            {renderSafe(data?.sectionDescription)}
          </div>
        </div>
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4">
          {data?.sectionCards?.map((card, index) => (
            <FeatureCard key={card.cardTitle || index} {...card} index={index} />
          ))}
        </div>
      </div>
    </section>
  )
}

type FeatureCardProps = {
  cardTitle?: string | null
  cardDescription?: string | null
  cardIcon?: string | Media | null
  index: number
}

function FeatureCard({
  cardTitle,
  cardDescription,
  cardIcon,
  index,
}: FeatureCardProps) {
  return (
    <div
      className={cn(
        'group/feature relative flex flex-col py-10 lg:border-r',
        (index === 0 || index === 4) && 'lg:border-l',
        index < 4 && 'lg:border-b',
      )}
    >
      <div
        className={cn(
          'pointer-events-none absolute inset-0 h-full w-full from-primary/10 to-transparent opacity-0 transition duration-200 group-hover/feature:opacity-100',
          index < 4 ? 'bg-gradient-to-t' : 'bg-gradient-to-b',
        )}
      />
      {cardIcon ? (
        <div className="relative z-10 mb-4 px-10 text-primary">
          <Image
            src={getURLFromMedia(cardIcon)}
            alt={cardTitle || 'Key highlight icon'}
            width={40}
            height={40}
            className="object-contain text-primary"
          />
        </div>
      ) : null}
      <div className="relative z-10 mb-2 px-10 text-lg font-semibold">
        <div className="absolute inset-y-0 left-0 h-6 w-1 origin-center rounded-br-full rounded-tr-full bg-primary/80 transition-all duration-200 group-hover/feature:h-8 group-hover/feature:bg-primary" />
        <span className="inline-block text-primary transition duration-200 group-hover/feature:translate-x-2">
          {renderSafe(cardTitle)}
        </span>
      </div>
      <div className="relative z-10 max-w-xs px-10 text-sm text-foreground">
        {renderSafe(cardDescription)}
      </div>
    </div>
  )
}
