import type { MetadataRoute } from 'next'
import { getPayloadClient } from '@/lib/payload'
import { ALL_LANDING_PAGES } from '@/lib/seo/landing'
import { GULF_PLACES, gulfPath } from '@/lib/seo/gulf'
import { SITE_URL, STATIC_PAGES } from '@/lib/seo/site'

// Built per request (cached by Next) so new blogs/services appear without a redeploy,
// and so a build machine without database access does not freeze a partial sitemap.
export const dynamic = 'force-dynamic'

const abs = (path: string) => `${SITE_URL}${path === '/' ? '' : path}`

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()
  const entries: MetadataRoute.Sitemap = [
    ...STATIC_PAGES.map((p) => ({
      url: abs(p.path),
      lastModified: now,
      changeFrequency: p.changeFrequency,
      priority: p.priority,
    })),
    ...GULF_PLACES.filter((p) => p.slug !== 'dubai').map((p) => ({
      url: abs(gulfPath(p)),
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...ALL_LANDING_PAGES.map((p) => ({
      url: abs(`/${p.slug}`),
      lastModified: now,
      changeFrequency: 'monthly' as const,
      // Gurugram + Delhi NCR pages are the primary targets
      priority: p.location.slug === 'gurugram' || p.location.slug === 'delhi-ncr' ? 0.9 : 0.7,
    })),
  ]
  try {
    const payload = await getPayloadClient()
    const [blogs, services, quizzes, webinars] = await Promise.all([
      payload.find({ collection: 'blog', limit: 0, depth: 0, pagination: false }),
      payload.find({ collection: 'services', limit: 0, depth: 1, pagination: false, where: { isActive: { not_equals: false } } }),
      payload.find({ collection: 'quiz', limit: 0, depth: 0, pagination: false }),
      payload.find({ collection: 'webinars', limit: 0, depth: 0, pagination: false }),
    ])
    for (const b of blogs.docs as any[]) {
      if (!b.slug) continue
      entries.push({ url: abs(`/blogs/${b.slug}`), lastModified: b.updatedAt ? new Date(b.updatedAt) : now, changeFrequency: 'monthly', priority: 0.7 })
    }
    for (const s of services.docs as any[]) {
      if (!s.slug) continue
      const parentSlug = typeof s.parent === 'object' && s.parent ? s.parent.slug : null
      entries.push({
        url: abs(parentSlug ? `/services/${parentSlug}/${s.slug}` : `/services/${s.slug}`),
        lastModified: s.updatedAt ? new Date(s.updatedAt) : now,
        changeFrequency: 'monthly',
        priority: parentSlug ? 0.8 : 0.85,
      })
    }
    for (const q of quizzes.docs as any[]) {
      if (!q.slug) continue
      entries.push({ url: abs(`/quiz/${q.slug}`), lastModified: q.updatedAt ? new Date(q.updatedAt) : now, changeFrequency: 'monthly', priority: 0.5 })
    }
    for (const w of webinars.docs as any[]) {
      if (!w.slug) continue
      entries.push({ url: abs(`/webinars/${w.slug}`), lastModified: w.updatedAt ? new Date(w.updatedAt) : now, changeFrequency: 'monthly', priority: 0.5 })
    }
  } catch (error) {
    console.error('[sitemap] CMS content unavailable, serving static + landing pages only:', error)
  }
  return entries
}
