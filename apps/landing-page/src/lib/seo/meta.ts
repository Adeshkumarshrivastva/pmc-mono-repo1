import type { Metadata } from 'next'
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from './site'

export const TITLE_MIN = 50
export const TITLE_MAX = 60
export const DESC_MIN = 120
export const DESC_MAX = 160

/** Returns the first candidate that is 50-60 chars; otherwise the longest one that still fits 60. */
export function fitTitle(...candidates: string[]): string {
  const ok = candidates.find((c) => c.length >= TITLE_MIN && c.length <= TITLE_MAX)
  if (ok) return ok
  const fits = candidates.filter((c) => c.length <= TITLE_MAX).sort((a, b) => b.length - a.length)[0]
  return fits ?? candidates[candidates.length - 1].slice(0, TITLE_MAX)
}

/** Returns the first candidate that is 120-160 chars; otherwise trims the longest at a word boundary. */
export function fitDescription(...candidates: string[]): string {
  const ok = candidates.find((c) => c.length >= DESC_MIN && c.length <= DESC_MAX)
  if (ok) return ok
  const longest = [...candidates].sort((a, b) => b.length - a.length)[0]
  if (longest.length <= DESC_MAX) return longest
  const cut = longest.slice(0, DESC_MAX - 1)
  return `${cut.slice(0, cut.lastIndexOf(' '))}.`.replace(/[,;:.]+\.$/, '.')
}

/** Standard per-page metadata. `title` must already be the full 50-60 char title (brand included). */
export function pageMeta(path: string, title: string, description: string, keywords?: string[]): Metadata {
  const url = `${SITE_URL}${path === '/' ? '' : path}`
  return {
    title: { absolute: title },
    description,
    ...(keywords ? { keywords } : {}),
    alternates: { canonical: url, languages: { 'en-IN': url } },
    openGraph: { type: 'website', url, title, description, siteName: SITE_NAME, locale: 'en_IN', images: [DEFAULT_OG_IMAGE] },
    twitter: { card: 'summary_large_image', title, description, images: [DEFAULT_OG_IMAGE] },
  }
}
