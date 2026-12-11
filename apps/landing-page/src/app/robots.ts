import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/seo/site'

// Private / transactional areas that should never be crawled.
const DISALLOW = ['/admin', '/admin/', '/api/', '/portal', '/portal/', '/hrms-app', '/hrms-app/', '/server/', '/ambassador-app/api/', '/academy-api/']

// AI / answer-engine crawlers are explicitly welcome on public pages.
const AI_BOTS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'anthropic-ai',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
  'Bingbot',
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: DISALLOW },
      { userAgent: AI_BOTS, allow: ['/', '/llms.txt', '/llms-full.txt'], disallow: DISALLOW },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
