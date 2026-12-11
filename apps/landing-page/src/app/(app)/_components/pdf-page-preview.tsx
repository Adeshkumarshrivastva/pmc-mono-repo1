'use client'

import { useEffect, useRef, useState } from 'react'

type LinkOverlay = {
  id: string
  url: string
  left: number
  top: number
  width: number
  height: number
}

type PdfPagePreviewProps = {
  url: string
  title?: string
  className?: string
}

export default function PdfPagePreview({ url, title, className }: PdfPagePreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [stageSize, setStageSize] = useState<{ width: number; height: number } | null>(null)
  const [links, setLinks] = useState<LinkOverlay[]>([])
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    let resizeObserver: ResizeObserver | undefined
    let pending = false
    let pdfDoc: { destroy: () => void } | null = null

    async function run() {
      try {
        const pdfjsLib = await import('pdfjs-dist')
        pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
          'pdfjs-dist/build/pdf.worker.min.mjs',
          import.meta.url,
        ).toString()

        const pdf = await pdfjsLib.getDocument(url).promise
        if (cancelled) {
          pdf.destroy()
          return
        }
        pdfDoc = pdf

        const page = await pdf.getPage(1)
        const baseViewport = page.getViewport({ scale: 1 })
        const annotations = await page.getAnnotations()

        async function draw() {
          const container = containerRef.current
          const canvas = canvasRef.current
          if (!container || !canvas || cancelled) return

          const availableWidth = container.clientWidth || 1
          const availableHeight = window.innerHeight * 0.6
          const scale = Math.min(
            availableWidth / baseViewport.width,
            availableHeight / baseViewport.height,
          )
          const viewport = page.getViewport({ scale })
          const pixelRatio = window.devicePixelRatio || 1

          canvas.width = viewport.width * pixelRatio
          canvas.height = viewport.height * pixelRatio
          canvas.style.width = `${viewport.width}px`
          canvas.style.height = `${viewport.height}px`

          const context = canvas.getContext('2d')
          if (!context) return
          const renderViewport = page.getViewport({ scale: scale * pixelRatio })
          await page.render({ canvasContext: context, viewport: renderViewport }).promise
          if (cancelled) return

          setStageSize({ width: viewport.width, height: viewport.height })

          const linkOverlays: LinkOverlay[] = annotations
            .filter((annotation: any) => annotation.subtype === 'Link' && annotation.url)
            .map((annotation: any, index: number) => {
              const [x1, y1, x2, y2] = viewport.convertToViewportRectangle(annotation.rect)
              const left = Math.min(x1, x2)
              const top = Math.min(y1, y2)
              return {
                id: `${index}`,
                url: annotation.url as string,
                left: (left / viewport.width) * 100,
                top: (top / viewport.height) * 100,
                width: (Math.abs(x2 - x1) / viewport.width) * 100,
                height: (Math.abs(y2 - y1) / viewport.height) * 100,
              }
            })
          setLinks(linkOverlays)
        }

        await draw()

        resizeObserver = new ResizeObserver(() => {
          if (pending) return
          pending = true
          requestAnimationFrame(() => {
            pending = false
            draw()
          })
        })
        if (containerRef.current) resizeObserver.observe(containerRef.current)
      } catch {
        if (!cancelled) setError(true)
      }
    }

    run()

    return () => {
      cancelled = true
      resizeObserver?.disconnect()
      pdfDoc?.destroy()
    }
  }, [url])

  if (error) {
    return (
      <div className="p-8 text-center">
        <p className="text-white">Unable to preview PDF</p>
      </div>
    )
  }

  return (
    <div ref={containerRef} className={className}>
      <div
        className="relative"
        style={stageSize ? { width: stageSize.width, height: stageSize.height } : undefined}
      >
        <canvas ref={canvasRef} aria-label={title} className="block" />
        {links.map((link) => (
          <a
            key={link.id}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute cursor-pointer"
            style={{
              left: `${link.left}%`,
              top: `${link.top}%`,
              width: `${link.width}%`,
              height: `${link.height}%`,
            }}
          />
        ))}
      </div>
    </div>
  )
}
