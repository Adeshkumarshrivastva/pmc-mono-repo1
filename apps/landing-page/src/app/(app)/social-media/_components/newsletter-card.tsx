import Link from 'next/link'
import { ArrowRight, MailOpen } from 'lucide-react'
import { getURLFromMedia } from '@/payload/utils'
import type { SocialMedia } from '@/payload/types'
import PdfThumbnail from '../../_components/pdf-thumbnail'
import { formatPublishedDate, getMediaKind } from './media-kind'

// Newsletters are long reads, so the card links to their own page instead of
// opening a dialog. The cover (PDF first page or uploaded image) sits on a tinted
// mat like a sheet of paper and is never cropped.
export default function NewsletterCard({ post }: { post: SocialMedia }) {
  const media = typeof post.media === 'object' && post.media ? post.media : null
  const url = media ? getURLFromMedia(media) : ''
  const kind = getMediaKind(media)
  const title = post.title || 'Newsletter'
  const date = formatPublishedDate(post.publishedAt || post.createdAt)
  const sheetClass =
    'w-full overflow-hidden rounded-md shadow-md ring-1 ring-black/5 transition-shadow duration-300 group-hover:shadow-xl'

  return (
    <Link
      href={`/social-media/newsletter/${post.id}`}
      className="group block w-full overflow-hidden rounded-2xl bg-white shadow-md ring-1 ring-primary/10 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
    >
      <div className="bg-primary/5 p-4 sm:p-5">
        {kind === 'pdf' ? (
          <PdfThumbnail url={url} title={title} className={`aspect-[3/4] ${sheetClass}`} />
        ) : kind === 'image' ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={title} className={`block h-auto max-h-[36rem] bg-white object-contain ${sheetClass}`} />
        ) : kind === 'video' ? (
          <video
            src={`${url}#t=0.1`}
            preload="metadata"
            muted
            playsInline
            className={`aspect-[4/3] bg-black object-cover ${sheetClass}`}
          />
        ) : (
          <div
            className={`flex aspect-[4/3] flex-col items-center justify-center gap-3 bg-gradient-to-br from-card/20 via-white to-primary/10 text-primary ${sheetClass}`}
          >
            <span className="flex size-16 items-center justify-center rounded-full bg-white shadow-md">
              <MailOpen className="size-8" strokeWidth={1.5} />
            </span>
            <span className="text-sm font-medium uppercase tracking-[0.2em]">Newsletter</span>
          </div>
        )}
      </div>
      <div className="border-t border-primary/10 p-4 sm:p-5">
        <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-card">
          <MailOpen className="size-3.5" />
          Newsletter
          {date && (
            <>
              <span aria-hidden="true">•</span>
              {date}
            </>
          )}
        </p>
        <p className="mt-2 text-lg font-semibold leading-snug text-primary line-clamp-2">{title}</p>
        {post.caption && <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{post.caption}</p>}
        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary">
          Read newsletter
          <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  )
}
