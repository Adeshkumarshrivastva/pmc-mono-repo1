'use client'

import { useState } from 'react'
import { ExternalLink, Maximize2, Play, XIcon } from 'lucide-react'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { getURLFromMedia } from '@/payload/utils'
import type { SocialMedia } from '@/payload/types'
import PdfThumbnail from '../../_components/pdf-thumbnail'
import PdfDocumentViewer from '../../_components/pdf-document-viewer'
import { getMediaKind } from './media-kind'

// Every card on a page gets the same box so the grid lines up; the media is
// cropped to fill it (object-cover) and shown in full when the card is opened.
// Reels and Stories are shot portrait, so they get a portrait box instead.
const PORTRAIT_TYPES = new Set(['reels', 'story'])

export default function SocialMediaCard({ post }: { post: SocialMedia }) {
  const [open, setOpen] = useState(false)
  const media = typeof post.media === 'object' && post.media ? post.media : null
  const url = media ? getURLFromMedia(media) : ''
  const kind = getMediaKind(media)
  const isVideo = kind === 'video'
  const isPdf = kind === 'pdf'
  const aspectClass = PORTRAIT_TYPES.has(post.type) ? 'aspect-[3/4]' : 'aspect-[3/2]'

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group block w-full cursor-pointer overflow-hidden rounded-2xl bg-white text-left shadow-md ring-1 ring-primary/10 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
      >
        <div className={`relative w-full overflow-hidden bg-black/5 ${aspectClass}`}>
          {isPdf ? (
            <PdfThumbnail url={url} title={post.title ?? undefined} className="h-full w-full" />
          ) : isVideo ? (
            // #t=0.1 makes mobile browsers paint the first frame as a thumbnail
            <video
              src={`${url}#t=0.1`}
              preload="metadata"
              muted
              playsInline
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={url}
              alt={post.title || 'Positive Mind Care social media post'}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          )}
          <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors duration-300 group-hover:bg-black/25">
            <span
              className={`flex size-12 items-center justify-center rounded-full bg-white/90 text-primary shadow-lg transition-opacity duration-300 ${
                isVideo ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
              }`}
            >
              {isVideo ? <Play className="size-5 fill-current" /> : <Maximize2 className="size-5" />}
            </span>
          </div>
        </div>
        <div className="border-t border-primary/10 p-4">
          <p className="font-semibold text-primary line-clamp-1">{post.title}</p>
          {post.caption && <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{post.caption}</p>}
        </div>
      </button>

      <DialogContent
        showCloseButton={false}
        className="top-1/2 bottom-auto left-1/2 flex max-h-[92vh] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col gap-0 overflow-hidden rounded-2xl border-0 bg-white p-0 sm:max-w-4xl"
      >
        <div
          className={`relative flex min-h-0 flex-1 ${isPdf ? 'items-stretch justify-stretch overflow-y-auto bg-primary/5 p-4' : 'items-center justify-center bg-black'}`}
        >
          {isPdf ? (
            <div className="w-full">
              <PdfDocumentViewer url={url} title={post.title ?? undefined} />
            </div>
          ) : isVideo ? (
            <video src={url} controls autoPlay playsInline className="max-h-[70vh] w-full object-contain" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt={post.title || 'Positive Mind Care social media post'} className="max-h-[70vh] w-full object-contain" />
          )}
          <DialogClose className="absolute top-3 right-3 flex size-9 cursor-pointer items-center justify-center rounded-full bg-white/90 text-primary shadow-md transition-colors hover:bg-white">
            <XIcon className="size-5" />
            <span className="sr-only">Close</span>
          </DialogClose>
        </div>
        <div className="overflow-y-auto p-5 sm:p-6">
          <DialogTitle className="text-xl leading-snug text-primary">{post.title}</DialogTitle>
          {post.caption ? (
            <DialogDescription className="mt-2 text-base whitespace-pre-line">{post.caption}</DialogDescription>
          ) : (
            <DialogDescription className="sr-only">{post.title}</DialogDescription>
          )}
          {post.description && (
            <p className="mt-4 border-t border-primary/10 pt-4 text-[15px] leading-relaxed whitespace-pre-line text-foreground">
              {post.description}
            </p>
          )}
          {post.link && (
            <a
              href={post.link}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              View original post
              <ExternalLink className="size-4" />
            </a>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
