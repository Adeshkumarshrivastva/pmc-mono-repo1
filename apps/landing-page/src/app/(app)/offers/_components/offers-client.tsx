'use client'

import { useState } from 'react'
import Image from 'next/image'
import { CalendarDays, XIcon } from 'lucide-react'
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { getAltFromFromMedia, getURLFromMedia } from '@/payload/utils'
import type { Media, Offer } from '@/payload/types'

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  })
}

function getValidity(offer: Offer) {
  if (offer.startDate && offer.endDate) return `${formatDate(offer.startDate)} – ${formatDate(offer.endDate)}`
  if (offer.startDate) return `From ${formatDate(offer.startDate)}`
  if (offer.endDate) return `Valid till ${formatDate(offer.endDate)}`
  return null
}

export default function OffersClient({ offers }: { offers: Offer[] }) {
  const [activeOffer, setActiveOffer] = useState<Offer | null>(null)

  if (offers.length === 0) {
    return (
      <div className="text-center py-24 text-muted-foreground">No offers available right now. Check back soon!</div>
    )
  }

  const activeImageUrl = activeOffer ? getURLFromMedia(activeOffer.image as string | Media) : ''

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-sm sm:max-w-none lg:max-w-5xl mx-auto">
        {offers.map((offer) => {
          const imageUrl = getURLFromMedia(offer.image as string | Media)

          return (
            <div
              key={offer.id}
              className="bg-white rounded-2xl shadow-sm border border-border overflow-hidden flex flex-col group transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              <button
                type="button"
                onClick={() => setActiveOffer(offer)}
                className="relative block w-full aspect-[4/5] overflow-hidden bg-accent/20 cursor-zoom-in"
                aria-label={`View ${offer.title} full screen`}
              >
                {/* Fixed-size preview so a tall poster doesn't push the page into a long scroll;
                    the full image is shown in the lightbox on click */}
                {imageUrl ? (
                  <Image
                    src={imageUrl}
                    alt={getAltFromFromMedia(offer.image as string | Media) || offer.title}
                    fill
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover object-top transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">
                    No image
                  </div>
                )}
              </button>
              <div className="p-4 flex flex-col gap-1">
                <h3 className="font-bold text-base text-foreground leading-tight">{offer.title}</h3>
                {getValidity(offer) && (
                  <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                    <CalendarDays className="size-4" />
                    {getValidity(offer)}
                  </p>
                )}
                {offer.description && (
                  <p className="text-sm text-muted-foreground whitespace-pre-line">{offer.description}</p>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <Dialog open={activeOffer !== null} onOpenChange={(open) => !open && setActiveOffer(null)}>
        <DialogContent
          showCloseButton={false}
          className="inset-0 sm:top-0 sm:left-0 sm:bottom-0 sm:translate-x-0 sm:translate-y-0 w-screen h-dvh max-w-none sm:max-w-none flex items-center justify-center p-2 sm:p-6 gap-0 rounded-none border-0 bg-black/95 shadow-none"
          onClick={() => setActiveOffer(null)}
        >
          <DialogTitle className="sr-only">{activeOffer?.title ?? 'Offer'}</DialogTitle>
          {activeImageUrl && (
            <div className="relative w-full h-full">
              <Image
                src={activeImageUrl}
                alt={activeOffer?.title ?? 'Offer'}
                fill
                sizes="100vw"
                className="object-contain"
                priority
              />
            </div>
          )}
          <DialogClose className="absolute top-3 right-3 sm:top-5 sm:right-5 z-10 rounded-full bg-white/15 p-2 text-white hover:bg-white/25 transition-colors cursor-pointer">
            <XIcon className="size-6" />
            <span className="sr-only">Close</span>
          </DialogClose>
        </DialogContent>
      </Dialog>
    </>
  )
}
