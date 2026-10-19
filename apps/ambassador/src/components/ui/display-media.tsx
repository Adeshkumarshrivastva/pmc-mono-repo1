'use client'

import type { JSX } from 'react'
import { buttonVariants } from '@/components/ui/button'
import ZoomdImage from '@/app/(app)/_components/zoomed-image'
import { resolveS3Url } from '@/lib/utils'

type DisplayMediaProps = {
  media: string
  mimeType: string
  alt?: string
  className?: string
  width?: number
  height?: number
  fallback?: JSX.Element
}

export default function DisplayMedia({
  media,
  mimeType,
  alt,
  className,
  width = 500,
  height = 500,
  fallback = <div className="text-red-500">Unable to display media</div>,
}: DisplayMediaProps) {
  if (!media) {
    return fallback
  }

  const resolvedUrl = resolveS3Url(media)

  if (!mimeType) {
    if (media.endsWith('.pdf')) {
      // Plain <a>: resolvedUrl already carries the base path, which <Link>
      // would prepend a second time.
      return (
        <a
          href={resolvedUrl}
          target="_blank"
          rel="noreferrer"
          className={buttonVariants({ variant: 'default' })}
        >
          View PDF
        </a>
      )
    } else {
      return (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={resolvedUrl}
          alt={alt ?? 'Image content'}
          className={className}
          width={width}
          height={height}
        />
      )
    }
  }

  const renderMedia = () => {
    if (mimeType.startsWith('image/')) {
      return (
        <ZoomdImage
          src={resolvedUrl}
          alt={alt ?? 'Image content'}
          className={className}
          width={width}
          height={height}
        />
      )
    }

    if (mimeType.startsWith('video/')) {
      return (
        <video
          src={resolvedUrl}
          className={className}
          width={width}
          height={height}
          controls
        >
          Your browser does not support the video tag.
        </video>
      )
    }

    if (mimeType === 'application/pdf') {
      return (
        <a
          href={resolvedUrl}
          target="_blank"
          rel="noreferrer"
          className={buttonVariants({ variant: 'default' })}
        >
          View PDF
        </a>
      )
    }
    return fallback
  }

  return <div className={className}>{renderMedia()}</div>
}
