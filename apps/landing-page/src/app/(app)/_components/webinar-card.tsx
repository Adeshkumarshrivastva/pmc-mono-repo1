'use client'

import Image from 'next/image'
import { CalendarIcon, Maximize2Icon } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog'

export type WebinarCardData = {
  title: string
  slug: string
  imageUrl: string | null
  speakerName?: string | null
  speakerProfession?: string | null
  date: string
}

/**
 * Webinar images are usually posters with text on them, so they are shown whole (object-contain)
 * over a blurred copy of themselves instead of being cropped to fill the box.
 * Must be rendered inside a `relative` container with a fixed size.
 */
export function WebinarPoster({ src, alt, sizes }: { src: string; alt: string; sizes: string }) {
  return (
    <>
      <Image src={src} alt="" aria-hidden fill sizes="96px" className="scale-110 object-cover opacity-60 blur-xl" />
      <Image src={src} alt={alt} fill sizes={sizes} loading="lazy" className="object-contain" />
    </>
  )
}

export default function WebinarCard({ webinar }: { webinar: WebinarCardData }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="group flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-2xl bg-card text-left text-card-foreground shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <div className="relative aspect-square w-full overflow-hidden bg-muted">
            {webinar.imageUrl && (
              <div className="absolute inset-0 transition-transform duration-300 group-hover:scale-105 motion-reduce:duration-0">
                <WebinarPoster
                  src={webinar.imageUrl}
                  alt={webinar.title}
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                />
              </div>
            )}
            <span className="absolute right-3 top-3 rounded-full bg-black/50 p-2 text-white opacity-0 transition-opacity group-hover:opacity-100">
              <Maximize2Icon className="size-4" />
            </span>
          </div>

          <div className="flex flex-1 flex-col p-5">
            <h3 className="card-title line-clamp-2 text-primary-foreground">
              {webinar.title}
            </h3>
            {webinar.speakerName && (
              <p className="mt-1 line-clamp-1 text-sm text-primary-foreground/80">{webinar.speakerName}</p>
            )}
            <p className="mt-auto pt-3 text-sm text-primary-foreground/80">{webinar.date}</p>
          </div>
        </button>
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] gap-0 overflow-y-auto p-0 sm:max-w-2xl [&>[data-slot=dialog-close]]:rounded-full [&>[data-slot=dialog-close]]:bg-background/90 [&>[data-slot=dialog-close]]:p-1.5 [&>[data-slot=dialog-close]]:opacity-100">
        {webinar.imageUrl && (
          <div className="flex justify-center rounded-t-lg bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={webinar.imageUrl}
              alt={webinar.title}
              className="max-h-[65vh] w-auto max-w-full rounded-t-lg object-contain"
            />
          </div>
        )}

        <div className="space-y-4 p-6">
          <div className="space-y-1">
            <DialogTitle className="text-xl leading-snug">{webinar.title}</DialogTitle>
            {webinar.speakerName ? (
              <DialogDescription className="text-base">
                {webinar.speakerName}
                {webinar.speakerProfession && ` · ${webinar.speakerProfession}`}
              </DialogDescription>
            ) : (
              <DialogDescription className="sr-only">Webinar details</DialogDescription>
            )}
          </div>

          <div className="flex items-center gap-2 text-sm font-medium">
            <CalendarIcon className="size-4" />
            {webinar.date}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
