import {
  FileBoxIcon,
  RefreshCcwIcon,
  RotateCwSquare,
  ZoomInIcon,
  ZoomOutIcon,
} from 'lucide-react'
import { match } from 'ts-pattern'
import { ReactNode, useCallback, useState } from 'react'
import { Document, DocumentProps, Page, PageProps, pdfjs } from 'react-pdf'
import { Button } from '@/components/ui/button'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { getPages } from '@/lib/utils'
import { Spinner } from '@/components/ui/spinner'

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/legacy/build/pdf.worker.min.js`

type PDFViewerProps = DocumentProps & {
  width?: PageProps['width']
}

export default function PDFViewer({ width, ...props }: PDFViewerProps) {
  const [pages, setPages] = useState({
    current: 0,
    total: 0,
  })
  const [degreeOfRotation, setDegreeOfRotation] = useState<number>(0)
  const [zoom, setZoom] = useState(1)

  const changeDegreeOfRotation = useCallback(() => {
    /**
     * 0 = default, 90 = rotated to the right, 180 = upside down, 270 = rotated to the left.
     */
    setDegreeOfRotation((prev) => (prev >= 270 ? 0 : prev + 90))
  }, [])

  const zoomIn = useCallback(() => {
    setZoom((prev) => prev + 0.1)
  }, [])

  const zoomOut = useCallback(() => {
    setZoom((prev) => prev - 0.1)
  }, [])

  return (
    <div>
      <div className="flex w-full gap-x-2 border-b border-primary-foreground pb-2">
        <Button
          icon={<RefreshCcwIcon />}
          type="button"
          onClick={changeDegreeOfRotation}
          variant="outline"
        >
          Rotate
        </Button>
        <Button
          icon={<ZoomInIcon />}
          type="button"
          onClick={zoomIn}
          disabled={zoom > 2}
          variant="outline"
        />
        <span className="p-2 text-sm font-semibold">
          {Math.round(zoom * 100)}%
        </span>
        <Button
          icon={<ZoomOutIcon />}
          type="button"
          onClick={zoomOut}
          disabled={zoom < 0.5}
          variant="outline"
        />
        <Button
          icon={<RotateCwSquare />}
          type="button"
          onClick={() => {
            setZoom(1)
            setDegreeOfRotation(0)
          }}
          variant="outline"
        >
          Reset
        </Button>

        <div className="flex-1" />
        {pages.total > 1 ? (
          <Pagination className="flex flex-row">
            <PaginationContent className="flex flex-row">
              <PaginationItem>
                <PaginationPrevious
                  onClick={() => {
                    setPages((prev) => ({
                      ...prev,
                      current: prev.current - 1,
                    }))
                  }}
                  disabled={pages.current === 1}
                />
              </PaginationItem>
              {getPages(pages.current, pages.total).map((pageItem, index) => {
                return match(pageItem)
                  .returnType<ReactNode>()
                  .with({ type: 'item' }, ({ value }) => {
                    return (
                      <PaginationItem key={`page-${value}`}>
                        <PaginationLink
                          onClick={() => {
                            setPages((prev) => ({
                              ...prev,
                              current: value,
                            }))
                          }}
                          isActive={pages.current === value}
                        >
                          {value}
                        </PaginationLink>
                      </PaginationItem>
                    )
                  })
                  .with({ type: 'ellipsis' }, () => {
                    return (
                      <PaginationItem key={`ellipsis-${index}`}>
                        <PaginationEllipsis />
                      </PaginationItem>
                    )
                  })
                  .exhaustive()
              })}
            </PaginationContent>
          </Pagination>
        ) : null}
      </div>
      <div className="flex items-center justify-center">
        <Document
          rotate={degreeOfRotation}
          className="h-[80vh] overflow-x-auto"
          onLoadSuccess={(pdf) => {
            setPages((prev) => ({
              ...prev,
              total: pdf.numPages,
              current: 1,
            }))
          }}
          loading={
            <div className="flex w-full items-center justify-center p-4">
              <Spinner />
            </div>
          }
          error={
            <div className="flex w-full items-center justify-center gap-2 p-4 text-base text-destructive">
              <FileBoxIcon />
              <h4 className="truncate text-current">Failed to load PDF file</h4>
            </div>
          }
          {...props}
        >
          <Page
            key={pages.current}
            pageNumber={pages.current}
            width={width}
            scale={zoom}
            renderAnnotationLayer={false}
            renderTextLayer={false}
          />
        </Document>
      </div>
    </div>
  )
}
