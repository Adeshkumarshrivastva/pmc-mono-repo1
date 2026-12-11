'use client'

import { useState, type CSSProperties } from 'react'
import type { Home } from '@/payload/types'
import { getAltFromFromMedia, getURLFromMedia } from '@/payload/utils'
import Image from 'next/image'
import { Marquee } from '@/components/ui/marquee'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type PartnersSectionProps = {
  data?: Home['partnersSection']
}

export default function PartnersSection({ data }: PartnersSectionProps) {
  const [activeTab, setActiveTab] = useState<'university' | 'hospital'>('university')
  if (!data || (!data.universityPartners?.length && !data.hospitalPartners?.length)) {
    return null
  }

  const partners = activeTab === 'university' ? (data.universityPartners ?? []) : (data.hospitalPartners ?? [])

  // More logos than fit in one row can loop seamlessly.
  const isLongList = partners.length > 4
  // Duration grows with the number of logos so the speed stays the same.
  const marqueeStyle = { '--duration': `${Math.max(18, partners.length * 6)}s`, '--gap': '1rem' } as CSSProperties

  const logoCards = partners.map((partner) => {
    const logoUrl = typeof partner.logo === 'string' ? partner.logo : getURLFromMedia(partner.logo)

    return (
      <div
        key={partner.id}
        className="flex w-40 shrink-0 items-center justify-center rounded-xl border bg-primary-foreground px-6 py-5 shadow-sm transition-shadow hover:shadow-md sm:w-64 lg:w-[300px]"
      >
        <Image
          src={logoUrl}
          alt={getAltFromFromMedia(partner.logo) || 'Partner logo'}
          width={160}
          height={80}
          className="h-20 w-auto max-w-full object-contain"
        />
      </div>
    )
  })

  return (
    <section className="w-full bg-background">
      <div className="px-4 sm:px-6 lg:px-12 section-y">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row lg:justify-between gap-4 mb-6">
            {data.title && <h2 className="section-title text-left text-primary">{data.title}</h2>}

            <div className="md:flex md:justify-end md:pt-1">
              <div className="border p-1 flex space-x-2 rounded-md">
                <Button
                  className={cn(
                    buttonVariants({
                      variant: activeTab === 'university' ? 'default' : 'secondary',
                      size: 'sm',
                    }),
                    'min-w-32 h-6',
                  )}
                  onClick={() => setActiveTab('university')}
                >
                  University
                </Button>

                <Button
                  className={cn(
                    buttonVariants({
                      variant: activeTab === 'hospital' ? 'default' : 'secondary',
                      size: 'sm',
                    }),
                    'min-w-32 h-6',
                  )}
                  onClick={() => setActiveTab('hospital')}
                >
                  Hospital
                </Button>
              </div>
            </div>
          </div>

          {isLongList ? (
            <Marquee key={activeTab} pauseOnHover repeat={2} className="group/marquee px-0" style={marqueeStyle}>
              {logoCards}
            </Marquee>
          ) : (
            // A short list would show its own copies side by side, so scroll a single set instead.
            <div key={activeTab} className="group overflow-hidden py-2 [container-type:inline-size]">
              <div
                className="flex w-max gap-4 animate-marquee-single group-hover:[animation-play-state:paused]"
                style={marqueeStyle}
              >
                {logoCards}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
