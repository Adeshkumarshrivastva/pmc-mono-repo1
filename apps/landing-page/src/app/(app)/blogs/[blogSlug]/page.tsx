import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { SITE_NAME, SITE_URL } from '@/lib/seo/site'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { getBlog } from '@/payload/actions/blogs/blogs.actions'
import { getURLFromMedia } from '@/payload/utils'
import Image from 'next/image'
import { fitDescription, fitTitle } from '@/lib/seo/meta'

interface BlogDetailPageProps {
  params: Promise<{ blogSlug: string }>
}

export async function generateMetadata({ params }: BlogDetailPageProps): Promise<Metadata> {
  const { blogSlug } = await params
  const blog: any = await getBlog({ blogSlug })
  if (!blog) return {}
  const url = `${SITE_URL}/blogs/${blogSlug}`
  const description =
    (typeof blog.excerpt === 'string' && blog.excerpt) ||
    (typeof blog.description === 'string' && blog.description) ||
    `${blog.title} - read this mental health article by the clinical team at ${SITE_NAME}, Gurugram.`
  const title = fitTitle(`${blog.title} | ${SITE_NAME}`, `${blog.title} | PMC`, blog.title)
  const desc = fitDescription(description, `${description} Read more from ${SITE_NAME}, Gurugram.`, `${description} Expert advice from ${SITE_NAME}, Gurugram. Read the full article.`)
  const image = blog.image ? getURLFromMedia(blog.image) : undefined
  return {
    title: { absolute: title },
    description: desc,
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      url,
      title,
      description: desc,
      publishedTime: blog.publishedAt,
      authors: blog.author ? [blog.author] : undefined,
      images: image ? [image] : undefined,
    },
    twitter: { card: 'summary_large_image', title, description: desc },
  }
}

export default async function BlogDetailPage({ params }: BlogDetailPageProps) {
  const { blogSlug } = await params
  const blog = await getBlog({ blogSlug })

  if (!blog) return notFound()

  return (
    <main className="w-full bg-accent">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: blog.title,
            datePublished: blog.publishedAt,
            dateModified: (blog as any).updatedAt || blog.publishedAt,
            author: { '@type': 'Person', name: blog.author || SITE_NAME },
            publisher: { '@type': 'Organization', name: SITE_NAME, logo: { '@type': 'ImageObject', url: `${SITE_URL}/pmc-logo.svg` } },
            mainEntityOfPage: `${SITE_URL}/blogs/${blogSlug}`,
            image: blog.image ? getURLFromMedia(blog.image) : undefined,
          }),
        }}
      />
      <div className="max-w-4xl mx-auto py-12 px-4">
        {blog.image && (
          <div className="mb-8 w-full rounded-2xl overflow-hidden">
            <Image
              src={getURLFromMedia(blog.image)}
              alt={blog.title}
              width={0}
              height={0}
              sizes="(max-width: 896px) 100vw, 896px"
              className="w-full h-auto rounded-2xl"
              priority
            />
          </div>
        )}
        <h1 className="text-3xl font-bold mb-2">{blog.title}</h1>
        <div className="text-muted-foreground mb-4">
          By {blog.author} •{' '}
          {new Date(blog.publishedAt).toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </div>
        <article className="prose prose-lg max-w-none">
          {blog?.content ? (
            // Force left alignment: some blog content comes out of the CMS editor with
            // paragraph-level "justify" alignment, which stretches word-spacing to fill the
            // line width — ugly, uneven horizontal gaps on normal (non-newspaper-column) text.
            <div className="lg:text-lg [&_p]:!text-left [&_li]:!text-left [&_h1]:!text-left [&_h2]:!text-left [&_h3]:!text-left">
              <RichText data={blog.content} disableContainer={true} />
            </div>
          ) : null}
        </article>
      </div>
    </main>
  )
}
