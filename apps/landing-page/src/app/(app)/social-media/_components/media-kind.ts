import type { Media } from '@/payload/types'

export type MediaKind = 'pdf' | 'video' | 'image'

export function getMediaKind(media: Media | null): MediaKind | null {
  if (!media) return null
  const mimeType = media.mimeType ?? ''
  if (mimeType === 'application/pdf' || media.filename?.toLowerCase().endsWith('.pdf')) return 'pdf'
  if (mimeType.startsWith('video/')) return 'video'
  return 'image'
}

export function formatPublishedDate(date: string | null | undefined) {
  if (!date) return ''
  return new Date(date).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })
}
