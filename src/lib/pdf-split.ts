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
    throw new Error('Masukkan minimal satu halaman atau rentang halaman (contoh: 1-3, 4-6, 8).')
  }

  const parts = trimmed
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)

  if (parts.length === 0) {
    throw new Error('Masukkan nomor halaman yang valid dan pisahkan dengan koma.')
  }

  const segments: PageRangeSegment[] = []

  for (const part of parts) {
    if (part.includes('-')) {
      const bounds = part.split('-').map((s) => s.trim())
      if (bounds.length !== 2 || !bounds[0] || !bounds[1]) {
        throw new Error(`Rentang "${part}" tidak valid. Gunakan format seperti "1-3".`)
      }
      const start = Number(bounds[0])
      const end = Number(bounds[1])
      if (!Number.isInteger(start) || !Number.isInteger(end)) {
        throw new Error(`Nomor halaman pada "${part}" tidak valid.`)
      }
      if (start < 1 || end < 1) {
        throw new Error(`Nomor halaman harus 1 atau lebih besar ("${part}").`)
      }
      if (start > maxPage || end > maxPage) {
        throw new Error(`Rentang "${part}" melebihi total halaman (${maxPage}).`)
      }
      if (start > end) {
        throw new Error(`Halaman awal tidak boleh lebih besar dari halaman akhir pada "${part}".`)
      }
      const pages: number[] = []
      for (let p = start; p <= end; p++) {
        pages.push(p)
      }
      segments.push({
        label: start === end ? `Halaman ${start}` : `Halaman ${start}–${end}`,
        pages,
      })
    } else {
      const pageNum = Number(part)
      if (!Number.isInteger(pageNum) || pageNum < 1) {
        throw new Error(`Nomor halaman "${part}" tidak valid.`)
      }
      if (pageNum > maxPage) {
        throw new Error(`Halaman ${pageNum} melebihi total halaman (${maxPage}).`)
      }
      segments.push({
        label: `Halaman ${pageNum}`,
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
        label: `${combinedPages.length} halaman diekstrak`,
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
