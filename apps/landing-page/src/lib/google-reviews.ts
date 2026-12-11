import { env } from '@/env'

export const GOOGLE_REVIEWS_URL =
  'https://www.google.com/search?q=positivemindcare#lrd=0x390d23e654c134cd:0x44c0585d514db050,1,,,,'
export const GOOGLE_WRITE_REVIEW_URL =
  'https://www.google.com/search?q=positivemindcare#lrd=0x390d23e654c134cd:0x44c0585d514db050,3,,,,'

export type GoogleReview = {
  name: string
  photoUrl?: string
  rating: number
  text: string
  relativeTime: string
  authorUrl?: string
}

export type GoogleReviewsData = {
  rating: number
  total: number
  reviews: GoogleReview[]
}

const PLACES = 'https://places.googleapis.com/v1'

async function resolvePlaceId(key: string): Promise<string | null> {
  if (env.GOOGLE_PLACE_ID) return env.GOOGLE_PLACE_ID
  const res = await fetch(`${PLACES}/places:searchText`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'places.id' },
    body: JSON.stringify({ textQuery: 'Positive Mind Care Gurgaon' }),
    next: { revalidate: 86_400 },
  })
  if (!res.ok) return null
  const json = (await res.json()) as { places?: { id: string }[] }
  return json.places?.[0]?.id ?? null
}

/**
 * Real reviews from the clinic's Google Business listing (Places API New).
 * Google returns at most 5 reviews per call. Cached for 6h. Returns null when the key is
 * missing or the call fails so the caller can fall back to CMS reviews.
 */
export async function getGoogleReviews(): Promise<GoogleReviewsData | null> {
  const key = env.GOOGLE_PLACES_API_KEY
  if (!key) return null
  try {
    const id = await resolvePlaceId(key)
    if (!id) return null
    const res = await fetch(`${PLACES}/places/${id}?languageCode=en`, {
      headers: {
        'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': 'rating,userRatingCount,reviews',
      },
      next: { revalidate: 21_600 },
    })
    if (!res.ok) {
      console.error('[google-reviews] Places API error', res.status)
      return null
    }
    const j = (await res.json()) as {
      rating?: number
      userRatingCount?: number
      reviews?: {
        rating: number
        relativePublishTimeDescription: string
        text?: { text: string }
        originalText?: { text: string }
        authorAttribution?: { displayName: string; uri?: string; photoUri?: string }
      }[]
    }
    const reviews = (j.reviews ?? [])
      .map((r) => ({
        name: r.authorAttribution?.displayName ?? 'Google user',
        photoUrl: r.authorAttribution?.photoUri,
        authorUrl: r.authorAttribution?.uri,
        rating: r.rating,
        text: r.text?.text ?? r.originalText?.text ?? '',
        relativeTime: r.relativePublishTimeDescription,
      }))
      .filter((r) => r.text)
    if (reviews.length === 0) return null
    return { rating: j.rating ?? 0, total: j.userRatingCount ?? reviews.length, reviews }
  } catch (e) {
    console.error('[google-reviews] failed', e)
    return null
  }
}
