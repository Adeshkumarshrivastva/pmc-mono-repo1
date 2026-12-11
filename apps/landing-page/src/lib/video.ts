// CMS editors paste whatever YouTube link they have (watch, youtu.be, shorts, embed); only
// the /embed/ form is allowed inside an iframe, so anything else renders a blocked frame.
export function toYouTubeEmbedUrl(input?: string | null): string {
  const raw = input?.trim()
  if (!raw) return ''

  let url: URL
  try {
    url = new URL(raw.startsWith('http') ? raw : `https://${raw}`)
  } catch {
    return raw
  }

  const host = url.hostname.replace(/^(www|m)\./, '')
  let id: string | null = null

  if (host === 'youtu.be') {
    id = url.pathname.split('/')[1] || null
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const [, kind, pathId] = url.pathname.split('/')
    if (kind === 'watch') id = url.searchParams.get('v')
    else if (kind === 'embed' || kind === 'shorts' || kind === 'live' || kind === 'v') id = pathId || null
  }

  // Older CMS entries were typed as ".../embed/v=ID" following the old placeholder.
  id = id?.replace(/^v=/, '') ?? null

  return id ? `https://www.youtube.com/embed/${id}` : raw
}
