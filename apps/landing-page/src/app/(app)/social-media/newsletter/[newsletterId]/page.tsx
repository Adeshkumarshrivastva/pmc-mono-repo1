import { cache } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { getPayloadClient } from '@/lib/payload'
import { getURLFromMedia } from '@/payload/utils'
import PdfDocumentViewer from '../../../_components/pdf-document-viewer'
import { formatPublishedDate, getMediaKind } from '../../_components/media-kind'
import { fitDescription, fitTitle } from '@/lib/seo/meta'

interface NewsletterDetailPageProps {
  params: Promise<{ newsletterId: string }>
}

// Shared by the page and its metadata so the document is fetched once per request.
const getNewsletter = cache(async (id: string) => {
  const payload = await getPayloadClient()
  try {
    const doc = await payload.findByID({ collection: 'social-media', id, depth: 1 })
    return doc.type === 'newsletter' ? doc : null
  } catch {
    // Unknown or malformed id
    return null
  }
})

export async function generateMetadata({ params }: NewsletterDetailPageProps) {
  const { newsletterId } = await params
  const newsletter = await getNewsletter(newsletterId)
  if (!newsletter) return { title: 'Newsletter Not Found' }
  return {
    title: { absolute: fitTitle(`${newsletter.title || 'Newsletter'} | Positive Mind Care`, `${newsletter.title || 'Newsletter'} | PMC`, newsletter.title || 'Newsletter') },
    description: fitDescription(newsletter.caption || '', `${newsletter.caption || 'Mental health newsletter'} Read the full newsletter from Positive Mind Care, Gurugram.`, 'Read the latest mental health newsletter from Positive Mind Care, Gurugram, with practical tips on anxiety, stress, sleep and emotional wellbeing.'),
  }
}

export default async function NewsletterDetailPage({ params }: NewsletterDetailPageProps) {
  const { newsletterId } = await params
  const newsletter = await getNewsletter(newsletterId)
  if (!newsletter) return notFound()

  const media = typeof newsletter.media === 'object' && newsletter.media ? newsletter.media : null
  const url = media ? getURLFromMedia(media) : ''
  const kind = getMediaKind(media)
  const title = newsletter.title || 'Newsletter'
  const date = formatPublishedDate(newsletter.publishedAt || newsletter.createdAt)

  return (
    <main className="w-full bg-accent">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:py-14 md:py-20">
        <Link
          href="/social-media/newsletter"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary transition-opacity hover:opacity-75"
        >
          <ArrowLeft className="size-4" />
          All newsletters
        </Link>

        <header className="mt-8 text-center">
          <p className="mb-2 text-sm font-medium uppercase tracking-[0.2em] text-card">Newsletter</p>
          <h1 className="page-title text-primary">
            {title}
          </h1>
          {date && <p className="mt-3 text-sm text-muted-foreground">{date}</p>}
          {newsletter.caption && (
            <p className="mx-auto mt-4 max-w-2xl text-lg whitespace-pre-line text-foreground/80">
              {newsletter.caption}
            </p>
          )}
          <div className="mx-auto mt-6 h-1 w-16 rounded-full bg-card" />
        </header>

        {kind === 'pdf' && (
          <section className="mt-10">
            <PdfDocumentViewer url={url} title={title} />
          </section>
        )}

        {kind === 'image' && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt={title}
            className="mt-10 h-auto w-full rounded-2xl shadow-md ring-1 ring-primary/10"
          />
        )}

        {kind === 'video' && (
          <video src={url} controls playsInline className="mt-10 w-full rounded-2xl bg-black shadow-md" />
        )}

        {(newsletter.description || newsletter.content) && (
          <article className="mt-10 rounded-2xl bg-white p-6 shadow-md ring-1 ring-primary/10 sm:p-10">
            {newsletter.description && (
              <p className="text-base leading-relaxed whitespace-pre-line text-foreground sm:text-lg">
                {newsletter.description}
              </p>
            )}
            {newsletter.content && (
              <div
                className={`prose prose-lg max-w-none prose-headings:text-primary prose-a:text-primary prose-img:rounded-xl ${
                  newsletter.description ? 'mt-6 border-t border-primary/10 pt-6' : ''
                }`}
              >
                <RichText data={newsletter.content} disableContainer={true} />
              </div>
            )}
          </article>
        )}

        {newsletter.link && (
          <div className="mt-8 text-center">
            <a
              href={newsletter.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              View original post
              <ExternalLink className="size-4" />
            </a>
          </div>
        )}
      </div>
    </main>
  )
}
