import { PDFDocument, degrees } from 'pdf-lib'
import { formatPdfError } from './pdfjs'

export interface OrganizedPageSpec {
  id: string
  originalPageIndex: number // 0-based index in the source PDF
  rotationDelta: number // additional degrees (0, 90, 180, 270)
}

export async function buildOrganizedPdf(
  sourceBuffer: ArrayBuffer,
  pages: OrganizedPageSpec[],
  sourceFilename?: string,
  onProgress?: (percent: number) => void
): Promise<Blob> {
  if (pages.length === 0) {
    throw new Error('Minimal satu halaman diperlukan untuk membuat PDF.')
  }

  let srcDoc: PDFDocument
  try {
    srcDoc = await PDFDocument.load(sourceBuffer.slice(0))
  } catch (err) {
    throw new Error(formatPdfError(err, sourceFilename))
  }

  onProgress?.(20)
  const outDoc = await PDFDocument.create()

  // Copy each page individually so duplicated pages become independent PDFPage instances
  for (let i = 0; i < pages.length; i++) {
    const spec = pages[i]
    const [copiedPage] = await outDoc.copyPages(srcDoc, [spec.originalPageIndex])
    const currentRotation = copiedPage.getRotation().angle
    const newRotation = (((currentRotation + spec.rotationDelta) % 360) + 360) % 360
    copiedPage.setRotation(degrees(newRotation))
    outDoc.addPage(copiedPage)
    onProgress?.(20 + Math.round(((i + 1) / pages.length) * 65))
  }

  outDoc.setProducer('FileForge')
  outDoc.setCreator('FileForge')

  const pdfBytes = await outDoc.save({ useObjectStreams: true })
  onProgress?.(100)

  return new Blob([pdfBytes], { type: 'application/pdf' })
}
