import z from 'zod';
import { env } from '../../lib/env';
import { getErrorMessage } from '../../lib/utils';
import { INTERNAL_SECRET_HEADER } from '../../middleware/internal.middleware';
// Reviews live on the landing page's Payload CMS (apps/landing-page/src/payload/collections/reviews.ts)
// — this just proxies the portal admin dashboard to it, the same way reception.sources.ts pulls
// website bookings, so moderation doesn't need the separate Payload admin panel at all.
const reviewSchema = z.object({
    id: z.string(),
    name: z.string(),
    rating: z.number(),
    message: z.string(),
    status: z.enum(['pending', 'approved', 'rejected']),
    createdAt: z.string(),
});
function websiteBaseUrl() {
    if (!env.LANDING_PAGE_URL || !env.INTERNAL_API_SECRET)
        return null;
    return env.LANDING_PAGE_URL.replace(/\/+$/, '');
}
export async function listReviews(c) {
    const base = websiteBaseUrl();
    if (!base) {
        return c.json({ error: 'Reviews are not connected: set LANDING_PAGE_URL and INTERNAL_API_SECRET on the server.' }, 503);
    }
    try {
        const response = await fetch(`${base}/api/internal/reviews`, {
            headers: { [INTERNAL_SECRET_HEADER]: env.INTERNAL_API_SECRET },
            signal: AbortSignal.timeout(10_000),
        });
        if (!response.ok)
            throw new Error(`HTTP ${response.status}`);
        const data = z.object({ reviews: z.array(reviewSchema) }).parse(await response.json());
        return c.json(data);
    }
    catch (error) {
        return c.json({ error: `Failed to load reviews - ${getErrorMessage(error)}` }, 502);
    }
}
export async function moderateReview(c, reviewId, input) {
    const base = websiteBaseUrl();
    if (!base) {
        return c.json({ error: 'Reviews are not connected: set LANDING_PAGE_URL and INTERNAL_API_SECRET on the server.' }, 503);
    }
    try {
        const response = await fetch(`${base}/api/internal/reviews/${reviewId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', [INTERNAL_SECRET_HEADER]: env.INTERNAL_API_SECRET },
            body: JSON.stringify(input),
            signal: AbortSignal.timeout(10_000),
        });
        if (response.status === 404) {
            return c.json({ error: 'Review not found' }, 404);
        }
        if (!response.ok) {
            return c.json({ error: `Failed to update review (HTTP ${response.status})` }, 502);
        }
        return c.json({ success: true });
    }
    catch (error) {
        return c.json({ error: `Failed to update review - ${getErrorMessage(error)}` }, 502);
    }
}
