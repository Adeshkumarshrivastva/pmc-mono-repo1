'use client'

import { ImgHTMLAttributes, useState } from 'react'
import { cn } from '@/lib/utils'

type ZoomedImageProps = ImgHTMLAttributes<HTMLImageElement>

export default function ZoomdImage({ className, ...rest }: ZoomedImageProps) {
  const [zoomedImage, setZoomedImage] = useState(false)
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={cn('rounded-2xl', className)}
        {...rest}
        role="button"
        alt={rest.alt}
        tabIndex={0}
        onClick={() => setZoomedImage(true)}
      />
      {zoomedImage && (
        <div
          className="zoomed-image-container fixed inset-0 flex items-center justify-center bg-black bg-opacity-75"
          onClick={() => {
            setZoomedImage(false)
          }}
          role="button"
          tabIndex={0}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={rest.src as string}
            alt={rest.alt}
            className="max-h-full max-w-full object-contain"
          />
        </div>
      )}
    </>
  )
}
