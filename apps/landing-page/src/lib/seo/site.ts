export const SITE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL || 'https://positivemindcare.com').replace(/\/$/, '')
export const SITE_NAME = 'Positive Mind Care'
export const CLINIC_PHONE = '+918920530832'
export const CLINIC_PHONE_DISPLAY = '+91 89205 30832'
export const CLINIC_ADDRESS = {
  streetAddress: 'GF - 43, M2K Corporate Park, N Block, Mayfield Garden, Sector 51',
  addressLocality: 'Gurugram',
  addressRegion: 'Haryana',
  postalCode: '122018',
  addressCountry: 'IN',
}
export const CLINIC_GEO = { latitude: 28.4266007, longitude: 77.0588524 }
export const DEFAULT_OG_IMAGE = `${SITE_URL}/pmc-logo.svg`

/** Static public pages that belong in the sitemap. */
export const STATIC_PAGES: { path: string; priority: number; changeFrequency: 'daily' | 'weekly' | 'monthly' }[] = [
  { path: '/', priority: 1, changeFrequency: 'daily' },
  { path: '/services', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/deep-tms', priority: 0.9, changeFrequency: 'monthly' },
  { path: '/areas-we-serve', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/dubai', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/about-us', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/contact-us', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/blogs', priority: 0.8, changeFrequency: 'daily' },
  { path: '/webinars', priority: 0.6, changeFrequency: 'weekly' },
  { path: '/reviews', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/offers', priority: 0.6, changeFrequency: 'weekly' },
  { path: '/news', priority: 0.5, changeFrequency: 'weekly' },
  { path: '/mind-check', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/minds-ai', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/adhd-assessment', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/autism-assessment', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/iq-assessment', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/personality-assessment', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/quiz', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/academy', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/internship', priority: 0.4, changeFrequency: 'monthly' },
  { path: '/franchise', priority: 0.4, changeFrequency: 'monthly' },
  { path: '/privacy-policy', priority: 0.2, changeFrequency: 'monthly' },
  { path: '/terms-and-conditions', priority: 0.2, changeFrequency: 'monthly' },
  { path: '/return-policy', priority: 0.2, changeFrequency: 'monthly' },
]
