import { TRPCClientError } from '@trpc/client'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

import { customAlphabet } from 'nanoid'
import { Media } from '@/payload/types'
import { withBasePath } from '@/lib/base-path'
const nanoid = customAlphabet('1234567890', 6)

export function generateOtp(): string {
  const code = nanoid()
  return code
}

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getErrorMessage(error: unknown) {
  let message = 'Something went wrong. Please try again!'

  if (error instanceof TRPCClientError) {
    message = error.message
  } else if (error instanceof Error) {
    message = error.message
  }

  return message
}

export function getBaseUrl() {
  if (typeof window !== 'undefined') {
    return ''
  }
  // dev SSR should use localhost
  return `http://localhost:${process.env.PORT ?? 3000}`
}

export function getUrl(path: string) {
  return `${getBaseUrl()}${path}`
}

type PageData =
  | {
      type: 'item'
      value: number
    }
  | {
      type: 'ellipsis'
    }

export function getPages(
  activePage: number,
  totalPages: number,
  pageRangeDisplayed: number = 2,
  boundaryPageButtons: number = 1,
): PageData[] {
  const items: PageData[] = []

  if (totalPages <= pageRangeDisplayed) {
    for (let page = 1; page <= totalPages; page++) {
      items.push({
        type: 'item',
        value: page,
      })
    }
  } else {
    // Number of buttons to render on the left side of selected button
    let leftSide = pageRangeDisplayed / 2

    // Number of buttons to render on the right side of selected button
    let rightSide = pageRangeDisplayed - leftSide

    // If the selected page index is on the default right side of the pagination,
    // we consider that the new right side is made up of it (= only one break element).
    // If the selected page index is on the default left side of the pagination,
    // we consider that the new left side is made up of it (= only one break element).
    if (activePage > totalPages - pageRangeDisplayed / 2) {
      rightSide = totalPages - activePage
      leftSide = pageRangeDisplayed - rightSide
    } else if (activePage < pageRangeDisplayed / 2) {
      leftSide = activePage
      rightSide = pageRangeDisplayed - leftSide
    }

    for (let page = 1; page <= totalPages; page++) {
      // If the page index is lower than
      // the number of boundary buttons defined,
      // the page has to be displayed on the left side of
      // the pagination.
      if (page <= boundaryPageButtons) {
        items.push({
          type: 'item',
          value: page,
        })
        continue
      }

      // If the page index is greater than the total pages
      // minus the number of boundary buttons defined,
      // the page has to be displayed on the right side of the pagination.
      if (page > totalPages - boundaryPageButtons) {
        items.push({
          type: 'item',
          value: page,
        })
        continue
      }

      // If the page index is near the activePage page index
      // and inside the defined range (pageRangeDisplayed)
      // we have to display it (it will create the center
      // part of the pagination).
      if (page >= activePage - leftSide && page <= activePage + rightSide) {
        items.push({
          type: 'item',
          value: page,
        })
        continue
      }

      // If the page index doesn't meet any of the conditions above,
      // we check if the last item of the current "items" array
      // is a break element. If not, we add a break element, else,
      // we do nothing (because we don't want to display the page).
      if (items[items.length - 1].type !== 'ellipsis') {
        items.push({
          type: 'ellipsis',
        })
      }
    }
  }
  return items
}

export function getURLFromMedia(media: Media | string) {
  const rawUrl = typeof media === 'string' ? media : (media?.url ?? '')
  if (!rawUrl) return ''
  if (rawUrl.startsWith('http')) return resolveS3Url(rawUrl)

  // Only the origin is taken from the app URL: Payload already puts the base
  // path into its upload URLs (its API route is NEXT_BASE_PATH + '/api'), and
  // withBasePath() adds it to any relative URL that is missing it.
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? process.env.NEXTAUTH_URL
  const origin = appUrl
    ? new URL(appUrl).origin
    : typeof window === 'undefined'
      ? `http://localhost:${process.env.PORT ?? 3000}`
      : ''

  return `${origin}${withBasePath(rawUrl)}`
}

// Rewrite private S3 URLs through the server-side proxy so browsers can load them
export function resolveS3Url(url: string): string {
  if (!url) return url
  const s3Match = url.match(/^https?:\/\/([^.]+)\.s3\.[^.]+\.amazonaws\.com\/(.+)$/)
  if (s3Match) {
    const bucket = encodeURIComponent(s3Match[1])
    const key = encodeURIComponent(s3Match[2])
    return withBasePath(`/api/s3?bucket=${bucket}&key=${key}`)
  }
  return url
}

// Super-safe function to render any value as string - NEVER renders objects
export function renderSafe(value: unknown): string {
  if (typeof value === 'string') return value
  if (value == null) return ''
  if (Array.isArray(value)) return value.map(renderSafe).join('')
  // Never render objects - this prevents the {root} Lexical error
  if (typeof value === 'object') return ''
  return String(value)
}

type LexicalNode = {
  type?: string
  text?: string
  children?: LexicalNode[]
}

// Extract plain text from Lexical rich text JSON ({root: ...} format)
export function lexicalToPlainText(value: unknown): string {
  if (typeof value === 'string') return value
  if (value == null) return ''
  const obj = value as { root?: LexicalNode }
  if (obj.root) return extractText(obj.root)
  return ''
}

function extractText(node: LexicalNode): string {
  if (node.text) return node.text
  if (node.children) return node.children.map(extractText).join(' ').trim()
  return ''
}
