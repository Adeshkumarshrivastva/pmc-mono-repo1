import z from 'zod'
import type { C } from '../../lib/context'
import { env } from '../../lib/env'
import { getErrorMessage } from '../../lib/utils'
import { INTERNAL_SECRET_HEADER } from '../../middleware/internal.middleware'
import type { ReorderEventsGalleryInput } from './events-gallery.input'

// The Events & Camps gallery lives on the landing page's Payload CMS (the `events` global) —
// this proxies the portal admin dashboard to it, the same pattern as reviews.service.ts.
const imageSchema = z.object({ id: z.string(), url: z.string(), caption: z.string().nullable() })

function websiteBaseUrl() {
  if (!env.LANDING_PAGE_URL || !env.INTERNAL_API_SECRET) return null
  return env.LANDING_PAGE_URL.replace(/\/+$/, '')
}

export async function listEventsGalleryImages(c: C) {
  const base = websiteBaseUrl()
  if (!base) {
    return c.json(
      { error: 'Events gallery is not connected: set LANDING_PAGE_URL and INTERNAL_API_SECRET on the server.' },
      503,
    )
  }

  try {
    const response = await fetch(`${base}/api/internal/events-gallery`, {
      headers: { [INTERNAL_SECRET_HEADER]: env.INTERNAL_API_SECRET! },
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)

    const data = z.object({ images: z.array(imageSchema) }).parse(await response.json())
    return c.json(data)
  } catch (error) {
    return c.json({ error: `Failed to load events gallery - ${getErrorMessage(error)}` }, 502)
  }
}

export async function reorderEventsGallery(c: C, input: ReorderEventsGalleryInput) {
  const base = websiteBaseUrl()
  if (!base) {
    return c.json(
      { error: 'Events gallery is not connected: set LANDING_PAGE_URL and INTERNAL_API_SECRET on the server.' },
      503,
    )
  }

  try {
    const response = await fetch(`${base}/api/internal/events-gallery`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', [INTERNAL_SECRET_HEADER]: env.INTERNAL_API_SECRET! },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) {
      return c.json({ error: `Failed to reorder images (HTTP ${response.status})` }, 502)
    }
    return c.json({ success: true })
  } catch (error) {
    return c.json({ error: `Failed to reorder images - ${getErrorMessage(error)}` }, 502)
  }
}
