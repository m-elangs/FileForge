import { PDFDocument } from 'pdf-lib'
import { formatPdfError } from './pdfjs'

export interface MergePdfResult {
  blob: Blob
  totalPages: number
  filename: string
}

export async function mergePdfFiles(
  files: File[],
  onProgress?: (percent: number, currentFile?: string) => void
): Promise<MergePdfResult> {
  if (files.length === 0) {
    throw new Error('Harap unggah minimal satu dokumen PDF untuk digabungkan.')
  }

  const mergedPdf = await PDFDocument.create()
  let totalPages = 0

  for (let i = 0; i < files.length; i++) {
    const file = files[i]
    onProgress?.(Math.round((i / files.length) * 85), file.name)

    let bytes: ArrayBuffer
    try {
      bytes = await file.arrayBuffer()
    } catch {
      throw new Error(`Tidak dapat membaca "${file.name}" dari perangkat.`)
    }

    let donorPdf: PDFDocument
    try {
      donorPdf = await PDFDocument.load(bytes)
    } catch (err) {
      throw new Error(formatPdfError(err, file.name))
    }

    const pageIndices = donorPdf.getPageIndices()
    const copiedPages = await mergedPdf.copyPages(donorPdf, pageIndices)
    for (const page of copiedPages) {
      mergedPdf.addPage(page)
      totalPages++
    }
  }

  onProgress?.(92, 'Menyelesaikan dokumen gabungan...')
  mergedPdf.setProducer('FileForge')
  mergedPdf.setCreator('FileForge')

  const mergedBytes = await mergedPdf.save({ useObjectStreams: true })
  onProgress?.(100)

  return {
    blob: new Blob([mergedBytes], { type: 'application/pdf' }),
    totalPages,
    filename: 'fileforge_merged_document.pdf',
  }
}
