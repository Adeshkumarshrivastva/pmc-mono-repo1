'use client'

import { useEffect, useRef, useState } from 'react'
import type { PDFDocumentLoadingTask, PDFPageProxy } from 'pdfjs-dist'
import { loadPdfjs } from '@/lib/pdfjs'

type LinkOverlay = {
  id: string
  url: string
  left: number
  top: number
  width: number
  height: number
}

type PdfDocumentViewerProps = {
  url: string
  title?: string
}

// Shows every page of a PDF stacked top to bottom at the width of its container,
// so a newsletter reads like a normal scrolling page. Links inside the PDF stay clickable.
export default function PdfDocumentViewer({ url, title }: PdfDocumentViewerProps) {
  const [pages, setPages] = useState<PDFPageProxy[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')

  useEffect(() => {
    let cancelled = false
    let loadingTask: PDFDocumentLoadingTask | undefined
    setStatus('loading')
    setPages([])

    async function load() {
      try {
        const pdfjsLib = await loadPdfjs()
        if (cancelled) return
        loadingTask = pdfjsLib.getDocument(url)
        const pdf = await loadingTask.promise
        const loaded = await Promise.all(
          Array.from({ length: pdf.numPages }, (_, index) => pdf.getPage(index + 1)),
        )
        if (cancelled) return
        setPages(loaded)
        setStatus('ready')
      } catch {
        if (!cancelled) setStatus('error')
      }
    }

    load()

    return () => {
      cancelled = true
      loadingTask?.destroy()
    }
  }, [url])

  if (status === 'error') {
    return (
      <div className="rounded-2xl bg-white p-8 text-center shadow-md ring-1 ring-primary/10">
        <p className="text-muted-foreground">We couldn&apos;t display this newsletter here.</p>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          Open the PDF instead
        </a>
      </div>
    )
  }

  if (status === 'loading') {
    return (
      <div className="flex aspect-[1/1.414] w-full animate-pulse items-center justify-center rounded-xl bg-white shadow-md ring-1 ring-primary/10">
        <p className="text-sm text-muted-foreground">Loading newsletter…</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {pages.map((page, index) => (
        <PdfPageCanvas
          key={index}
          page={page}
          label={`${title ?? 'PDF'} — page ${index + 1} of ${pages.length}`}
        />
      ))}
    </div>
  )
}

function PdfPageCanvas({ page, label }: { page: PDFPageProxy; label: string }) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [width, setWidth] = useState(0)
  const [visible, setVisible] = useState(false)
  const [links, setLinks] = useState<LinkOverlay[]>([])
  const base = page.getViewport({ scale: 1 })

  // Track the page's width (to re-render sharply on resize) and only render once
  // it's close to the viewport, so long newsletters don't draw every page up front.
  useEffect(() => {
    const wrapper = wrapperRef.current
    if (!wrapper) return
    const resizeObserver = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.round(entry.contentRect.width))
    })
    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        setVisible(true)
        intersectionObserver.disconnect()
      },
      { rootMargin: '800px 0px' },
    )
    resizeObserver.observe(wrapper)
    intersectionObserver.observe(wrapper)
    return () => {
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!visible || !width || !canvas) return
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
    const viewport = page.getViewport({ scale: (width / page.getViewport({ scale: 1 }).width) * pixelRatio })
    canvas.width = Math.floor(viewport.width)
    canvas.height = Math.floor(viewport.height)
    const context = canvas.getContext('2d')
    if (!context) return
    const renderTask = page.render({ canvasContext: context, viewport })
    // A resize mid-render cancels the old task; that rejection is expected.
    renderTask.promise.catch(() => {})
    return () => renderTask.cancel()
  }, [page, visible, width])

  useEffect(() => {
    let cancelled = false
    page
      .getAnnotations()
      .then((annotations) => {
        if (cancelled) return
        const viewport = page.getViewport({ scale: 1 })
        setLinks(
          annotations
            .filter((annotation: any) => annotation.subtype === 'Link' && annotation.url)
            .map((annotation: any, index: number) => {
              const [x1, y1, x2, y2] = viewport.convertToViewportRectangle(annotation.rect)
              return {
                id: `${index}`,
                url: annotation.url as string,
                left: (Math.min(x1, x2) / viewport.width) * 100,
                top: (Math.min(y1, y2) / viewport.height) * 100,
                width: (Math.abs(x2 - x1) / viewport.width) * 100,
                height: (Math.abs(y2 - y1) / viewport.height) * 100,
              }
            }),
        )
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [page])

  return (
    <div
      ref={wrapperRef}
      className="relative w-full overflow-hidden rounded-xl bg-white shadow-md ring-1 ring-primary/10"
      style={{ aspectRatio: `${base.width} / ${base.height}` }}
    >
      <canvas ref={canvasRef} aria-label={label} className="absolute inset-0 block h-full w-full" />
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
  )
}
