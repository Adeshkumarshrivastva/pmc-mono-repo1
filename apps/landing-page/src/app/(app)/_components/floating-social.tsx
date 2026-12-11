'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import type { Footer } from '@/payload/types'
import { getURLFromMedia } from '@/payload/utils'
import { toSiteHref } from '@/lib/links'

type SocialItem = NonNullable<NonNullable<Footer['footer']>['social']>[number]

type FloatingSocialProps = { items?: SocialItem[] | null }

export default function FloatingSocial({ items }: FloatingSocialProps) {
  const pathname = usePathname()
  const social = (items ?? []).filter((item) => getURLFromMedia(item.icon || ''))

  // Fixed + vertically centered in the viewport means it stays on screen at any scroll
  // position — including once the footer has scrolled into view, where it visually
  // overlapped the footer's own content. Hide it once we're near the bottom of the page.
  const [nearBottom, setNearBottom] = useState(false)

  useEffect(() => {
    let ticking = false
    function checkPosition() {
      const distanceFromBottom =
        document.documentElement.scrollHeight - window.scrollY - window.innerHeight
      setNearBottom(distanceFromBottom < 600)
      ticking = false
    }
    function onScroll() {
      if (!ticking) {
        window.requestAnimationFrame(checkPosition)
        ticking = true
      }
    }
    checkPosition()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  if ((pathname !== '/' && pathname !== '/dubai') || social.length === 0 || nearBottom) return null

  return (
    <div className="fixed left-0 top-1/2 -translate-y-1/2 z-40 hidden sm:flex flex-col shadow-lg rounded-r-lg overflow-hidden">
      {social.map((item) => (
        <a
          key={item.id}
          href={toSiteHref(item.url || '')}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center size-12 hover:opacity-80 transition-opacity"
        >
          <Image src={getURLFromMedia(item.icon || '')} alt={item.name || 'Social media'} width={25} height={25} />
        </a>
      ))}
    </div>
  )
}
