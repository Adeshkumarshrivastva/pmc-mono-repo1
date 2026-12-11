import type { Field } from 'payload'
import type { Media, Webinar } from './types'

// A webinar's image lives in speaker.image; `poster` is the older, now-hidden field
// that still holds images uploaded before the CMS was trimmed to one control.
export function getWebinarImage(webinar: Webinar) {
  return webinar.speaker?.image || webinar.poster || null
}

export const METADATA_FIELD: Field = {
  type: 'group',
  name: 'metadata',
  label: 'Metadata',
  fields: [{ type: 'text', name: 'title', localized: true }],
}

export function getURLFromMedia(media: Media | string) {
  if (typeof media === 'string') {
    return `${media}`
  } else if (media && typeof media.url === 'string') {
    return `${media.url}`
  }
  return ''
}

export function getAltFromFromMedia(media: Media | string) {
  if (typeof media === 'string') return ''
  if (media && typeof media.alt === 'string' && media.alt.trim()) return media.alt
  // No alt saved in the CMS: build one from the file name so the image is never alt-less.
  const raw = media?.filename
  if (raw) {
    const words = raw.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim()
    if (words) return words.charAt(0).toUpperCase() + words.slice(1)
  }
  return ''
}
