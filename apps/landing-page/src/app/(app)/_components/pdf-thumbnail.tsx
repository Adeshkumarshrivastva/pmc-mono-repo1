'use client'

import { useEffect, useRef, useState } from 'react'
import type { PDFDocumentLoadingTask } from 'pdfjs-dist'
import { FileText } from 'lucide-react'
import { loadPdfjs } from '@/lib/pdfjs'

type PdfThumbnailProps = {
  url: string
  title?: string
  className?: string
}

// The box takes the first page's own shape, so the whole page shows uncropped.
// Pages taller than A4 or wider than 3:2 are clamped and letterboxed instead,
// which keeps cards a sensible height.
const MIN_RATIO = 0.7
const MAX_RATIO = 1.5

// Renders a PDF's first page as a preview. Give it a placeholder aspect class
// (used until the page loads). The PDF is only fetched once it nears the viewport.
export default function PdfThumbnail({ url, title, className }: PdfThumbnailProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [aspectRatio, setAspectRatio] = useState<number | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    let cancelled = false
    let loadingTask: PDFDocumentLoadingTask | undefined

    async function render() {
      try {
        const pdfjsLib = await loadPdfjs()
        if (cancelled) return
        loadingTask = pdfjsLib.getDocument(url)
        const pdf = await loadingTask.promise
        const page = await pdf.getPage(1)
        const canvas = canvasRef.current
        if (cancelled || !container || !canvas) return

        const base = page.getViewport({ scale: 1 })
        const ratio = Math.min(Math.max(base.width / base.height, MIN_RATIO), MAX_RATIO)
        const boxWidth = container.clientWidth
        const fitScale = Math.min(boxWidth / base.width, boxWidth / ratio / base.height)
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
        const viewport = page.getViewport({ scale: fitScale * pixelRatio })
        canvas.width = Math.floor(viewport.width)
        canvas.height = Math.floor(viewport.height)
        const context = canvas.getContext('2d')
        if (!context) return
        await page.render({ canvasContext: context, viewport }).promise
        if (cancelled) return
        setAspectRatio(ratio)
        setStatus('ready')
        // The canvas keeps its pixels; free the document.
        loadingTask.destroy()
      } catch {
        if (!cancelled) setStatus('error')
      }
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        observer.disconnect()
        render()
      },
      { rootMargin: '300px' },
    )
    observer.observe(container)

    return () => {
      cancelled = true
      observer.disconnect()
      loadingTask?.destroy()
    }
  }, [url])

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-white ${className ?? ''}`}
      style={aspectRatio ? { aspectRatio } : undefined}
    >
      <canvas
        ref={canvasRef}
        aria-label={title}
        className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-500 ${
          status === 'ready' ? 'opacity-100' : 'opacity-0'
        }`}
      />
      {status !== 'ready' && (
        <div
          className={`absolute inset-0 flex items-center justify-center bg-primary/5 text-primary/40 ${
            status === 'loading' ? 'animate-pulse' : ''
          }`}
        >
          <FileText className="size-12" strokeWidth={1.25} />
        </div>
      )}
    </div>
  )
}
