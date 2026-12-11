'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { XIcon } from 'lucide-react'
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { getAltFromFromMedia, getURLFromMedia } from '@/payload/utils'
import type { Media, PopupNotification } from '@/payload/types'
import { toSiteHref } from '@/lib/links'
import PdfPagePreview from './pdf-page-preview'

type PopupNotificationDialogProps = {
  popups: PopupNotification[]
}

// Keyed to which popups are currently active, so a new/changed CMS popup shows again even if an
// older one was already dismissed this session; sessionStorage (not localStorage) so it comes back
// on a fresh visit, just not every time the visitor navigates back to the home page mid-session.
function dismissedKey(popups: PopupNotification[]) {
  return `pmc_popup_shown_${popups.map((p) => p.id).sort().join('_')}`
}

export default function PopupNotificationDialog({ popups }: PopupNotificationDialogProps) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const key = dismissedKey(popups)
    try {
      if (sessionStorage.getItem(key) === '1') return
    } catch {
      // storage blocked (private mode etc.) — fall through and show it, same as a first visit
    }

    // Open popup after 600ms
    const openTimer = setTimeout(() => {
      setOpen(true)
      try {
        sessionStorage.setItem(key, '1')
      } catch {
        // can't persist — it may show again on the next page visit, but that's the pre-existing
        // behaviour for this browser, not a regression
      }
    }, 600)

    return () => clearTimeout(openTimer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (popups.length === 0) return null

  const isSingle = popups.length === 1

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value)
      }}
    >
      {/* Content hugs the uploaded image so it shows exactly as uploaded — no backdrop box around it */}
      <DialogContent
        showCloseButton={false}
        className="top-1/2 left-1/2 bottom-auto -translate-x-1/2 -translate-y-1/2 w-auto max-w-none sm:max-w-none gap-0 p-0 border-0 rounded-none bg-transparent shadow-none"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Notifications</DialogTitle>
        </DialogHeader>

        <div
          className={`flex ${
            isSingle ? 'justify-center' : 'flex-col lg:flex-row max-h-[92vh] overflow-y-auto'
          } gap-4 lg:gap-6`}
        >
          {popups.map((popup) => {
            const hasButtons = Boolean(
              popup.primaryButton?.link || popup.secondaryButton?.link || popup.seeMoreLink,
            )

            return (
              <div key={popup.id} className="relative flex w-fit flex-col items-center mx-auto">
                {popup.image ? (
                  <img
                    src={getURLFromMedia(popup.image as Media)}
                    alt={getAltFromFromMedia(popup.image as Media) || 'Positive Mind Care announcement'}
                    className={`block h-auto w-auto rounded-xl shadow-2xl ${
                      hasButtons ? 'max-h-[75vh]' : 'max-h-[88vh]'
                    } ${isSingle ? 'max-w-[92vw]' : 'max-w-[92vw] lg:max-w-[44vw]'}`}
                  />
                ) : popup.pdf ? (
                  <PdfPagePreview
                    url={getURLFromMedia(popup.pdf as Media)}
                    title={popup.heading}
                    className="w-[92vw] max-w-3xl flex items-center justify-center"
                  />
                ) : (
                  <div className="rounded-xl bg-white p-8 text-center">
                    <p className="text-gray-700">No image available</p>
                  </div>
                )}

                {hasButtons && (
                  // w-0 min-w-full: buttons take the image's width without widening the card
                  <div className="w-0 min-w-full pt-3">
                    <div className="flex flex-col gap-3">
                      {/* Primary and Secondary Buttons Row */}
                      <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
                        {popup.primaryButton?.link && (
                          <Link
                            href={toSiteHref(popup.primaryButton.link)}
                            className="w-full sm:w-auto inline-flex items-center justify-center rounded-lg bg-yellow-500 hover:bg-yellow-600 px-6 sm:px-8 py-2.5 sm:py-3 text-sm sm:text-base font-bold text-black shadow-xl transition-all hover:scale-105 uppercase"
                          >
                            {popup.primaryButton.text || 'BOOK NOW'}
                          </Link>
                        )}

                        {popup.secondaryButton?.link && (
                          <Link
                            href={toSiteHref(popup.secondaryButton.link)}
                            className="w-full sm:w-auto inline-flex items-center justify-center rounded-lg bg-white hover:bg-gray-100 px-6 sm:px-8 py-2.5 sm:py-3 text-sm sm:text-base font-bold text-black shadow-xl transition-all hover:scale-105 uppercase"
                          >
                            {popup.secondaryButton.text || 'RETURN POLICY'}
                          </Link>
                        )}
                      </div>

                      {/* See More Button */}
                      {popup.seeMoreLink && (
                        <Link
                          href={popup.seeMoreLink}
                          className="w-full inline-flex items-center justify-center rounded-lg bg-gray-700 hover:bg-gray-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg transition-all hover:scale-105"
                        >
                          See More Details →
                        </Link>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <DialogClose
          className="absolute -top-3 -right-3 z-10 flex size-9 cursor-pointer items-center justify-center rounded-full bg-white text-gray-900 shadow-lg transition-transform hover:scale-110 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-yellow-500"
          aria-label="Close"
        >
          <XIcon className="size-5" />
        </DialogClose>
      </DialogContent>
    </Dialog>
  )
}
