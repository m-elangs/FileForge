import { PDFDocument } from 'pdf-lib'
import { getBaseFileName } from './format'
import { formatPdfError } from './pdfjs'

export interface PageRangeSegment {
  label: string
  pages: number[] // 1-based page numbers
}

export interface SplitPdfOutputItem {
  id: string
  filename: string
  label: string
  pageCount: number
  blob: Blob
}

export function parsePageRanges(input: string, maxPage: number): PageRangeSegment[] {
  const trimmed = input.trim()
  if (!trimmed) {
    throw new Error('Please enter at least one page or page range (e.g., 1-3, 4-6, 8).')
  }

  const parts = trimmed
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)

  if (parts.length === 0) {
    throw new Error('Please enter valid page numbers separated by commas.')
  }

  const segments: PageRangeSegment[] = []

  for (const part of parts) {
    if (part.includes('-')) {
      const bounds = part.split('-').map((s) => s.trim())
      if (bounds.length !== 2 || !bounds[0] || !bounds[1]) {
        throw new Error(`Invalid range "${part}". Use format like "1-3".`)
      }
      const start = Number(bounds[0])
      const end = Number(bounds[1])
      if (!Number.isInteger(start) || !Number.isInteger(end)) {
        throw new Error(`Invalid page numbers in "${part}".`)
      }
      if (start < 1 || end < 1) {
        throw new Error(`Page numbers must be 1 or greater ("${part}").`)
      }
      if (start > maxPage || end > maxPage) {
        throw new Error(`Range "${part}" exceeds total pages (${maxPage}).`)
      }
      if (start > end) {
        throw new Error(`Start page cannot be greater than end page in "${part}".`)
      }
      const pages: number[] = []
      for (let p = start; p <= end; p++) {
        pages.push(p)
      }
      segments.push({
        label: start === end ? `Page ${start}` : `Pages ${start}–${end}`,
        pages,
      })
    } else {
      const pageNum = Number(part)
      if (!Number.isInteger(pageNum) || pageNum < 1) {
        throw new Error(`Invalid page number "${part}".`)
      }
      if (pageNum > maxPage) {
        throw new Error(`Page ${pageNum} exceeds total pages (${maxPage}).`)
      }
      segments.push({
        label: `Page ${pageNum}`,
        pages: [pageNum],
      })
    }
  }

  return segments
}

export function buildIntervalSegments(interval: number, totalPages: number): PageRangeSegment[] {
  const step = Math.max(1, Math.floor(interval))
  const segments: PageRangeSegment[] = []
  for (let start = 1; start <= totalPages; start += step) {
    const end = Math.min(totalPages, start + step - 1)
    const pages: number[] = []
    for (let p = start; p <= end; p++) pages.push(p)
    segments.push({
      label: start === end ? `Page ${start}` : `Pages ${start}–${end}`,
      pages,
    })
  }
  return segments
}

export async function splitPdfBySegments(
  sourceBuffer: ArrayBuffer,
  sourceFilename: string,
  segments: PageRangeSegment[],
  combineIntoSinglePdf = false,
  onProgress?: (percent: number) => void
): Promise<SplitPdfOutputItem[]> {
  let srcDoc: PDFDocument
  try {
    srcDoc = await PDFDocument.load(sourceBuffer.slice(0))
  } catch (err) {
    throw new Error(formatPdfError(err, sourceFilename))
  }

  const baseName = getBaseFileName(sourceFilename)

  if (combineIntoSinglePdf) {
    const combinedPages = segments.flatMap((s) => s.pages)
    const outDoc = await PDFDocument.create()
    const copied = await outDoc.copyPages(
      srcDoc,
      combinedPages.map((p) => p - 1)
    )
    for (const page of copied) outDoc.addPage(page)
    outDoc.setProducer('FileForge')
    const bytes = await outDoc.save({ useObjectStreams: true })
    onProgress?.(100)
    return [
      {
        id: 'combined-extract',
        filename: `${baseName}_extracted.pdf`,
        label: `${combinedPages.length} extracted page${combinedPages.length === 1 ? '' : 's'}`,
        pageCount: combinedPages.length,
        blob: new Blob([bytes], { type: 'application/pdf' }),
      },
    ]
  }

  const outputs: SplitPdfOutputItem[] = []
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i]
    const outDoc = await PDFDocument.create()
    const copied = await outDoc.copyPages(
      srcDoc,
      seg.pages.map((p) => p - 1)
    )
    for (const page of copied) outDoc.addPage(page)
    outDoc.setProducer('FileForge')
    const bytes = await outDoc.save({ useObjectStreams: true })

    const firstP = seg.pages[0]
    const lastP = seg.pages[seg.pages.length - 1]
    const rangeSuffix =
      seg.pages.length === 1 ? `page_${firstP}` : `pages_${firstP}-${lastP}`

    outputs.push({
      id: `split-${i}-${rangeSuffix}`,
      filename: `${baseName}_${rangeSuffix}.pdf`,
      label: seg.label,
      pageCount: seg.pages.length,
      blob: new Blob([bytes], { type: 'application/pdf' }),
    })

    onProgress?.(Math.round(((i + 1) / segments.length) * 100))
  }

  return outputs
}
