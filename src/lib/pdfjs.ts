import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

export interface LoadedPdfSummary {
  pageCount: number
  firstPageThumbnail: string
  pageDimensions: { width: number; height: number }
}

export function formatPdfError(err: unknown, filename?: string): string {
  const prefix = filename ? `"${filename}": ` : ''
  if (err && typeof err === 'object') {
    const name = 'name' in err ? String((err as { name?: unknown }).name) : ''
    const message = 'message' in err ? String((err as { message?: unknown }).message) : ''

    if (
      name === 'PasswordException' ||
      message.toLowerCase().includes('password') ||
      message.toLowerCase().includes('encrypted')
    ) {
      return `${prefix}PDF ini dilindungi kata sandi atau terenkripsi. Harap buka kunci dokumen terlebih dahulu.`
    }
    if (name === 'InvalidPDFException' || message.toLowerCase().includes('invalid pdf')) {
      return `${prefix}File ini rusak atau bukan dokumen PDF yang valid.`
    }
    if (message) {
      return `${prefix}${message}`
    }
  }
  return `${prefix}Tidak dapat membaca dokumen PDF ini. Pastikan file valid dan tidak terenkripsi.`
}

export async function loadPdfJsDocument(data: ArrayBuffer | Uint8Array): Promise<pdfjsLib.PDFDocumentProxy> {
  const copy = data instanceof Uint8Array ? data.slice() : new Uint8Array(data.slice(0))
  const loadingTask = pdfjsLib.getDocument({
    data: copy,
    useSystemFonts: true,
  })
  return await loadingTask.promise
}

export async function renderPdfPageToDataUrl(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  targetScale = 0.45,
  mimeType: 'image/jpeg' | 'image/png' = 'image/jpeg',
  quality = 0.82
): Promise<string> {
  const page = await pdfDoc.getPage(pageNumber)
  const viewport = page.getViewport({ scale: targetScale })

  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.floor(viewport.width))
  canvas.height = Math.max(1, Math.floor(viewport.height))

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Browser canvas context is unavailable.')
  }

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  await page.render({
    canvasContext: ctx,
    viewport,
  }).promise

  const dataUrl = canvas.toDataURL(mimeType, quality)
  canvas.width = 0
  canvas.height = 0
  return dataUrl
}

export async function renderPdfPageToJpegBytes(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  dpi: number,
  jpegQuality: number
): Promise<{ bytes: Uint8Array; widthPt: number; heightPt: number }> {
  const page = await pdfDoc.getPage(pageNumber)
  const baseViewport = page.getViewport({ scale: 1 })
  const scale = dpi / 72
  const renderViewport = page.getViewport({ scale })

  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.floor(renderViewport.width))
  canvas.height = Math.max(1, Math.floor(renderViewport.height))

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Browser canvas context is unavailable.')
  }

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  await page.render({
    canvasContext: ctx,
    viewport: renderViewport,
  }).promise

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to encode page image.'))),
      'image/jpeg',
      jpegQuality
    )
  })

  canvas.width = 0
  canvas.height = 0

  const arrayBuffer = await blob.arrayBuffer()
  return {
    bytes: new Uint8Array(arrayBuffer),
    widthPt: baseViewport.width,
    heightPt: baseViewport.height,
  }
}

export async function inspectPdfFile(file: File): Promise<LoadedPdfSummary> {
  const buffer = await file.arrayBuffer()
  const pdfDoc = await loadPdfJsDocument(buffer)
  try {
    const pageCount = pdfDoc.numPages
    const firstPage = await pdfDoc.getPage(1)
    const vp = firstPage.getViewport({ scale: 1 })
    const firstPageThumbnail = await renderPdfPageToDataUrl(pdfDoc, 1, 0.35)
    return {
      pageCount,
      firstPageThumbnail,
      pageDimensions: {
        width: Math.round(vp.width),
        height: Math.round(vp.height),
      },
    }
  } finally {
    await pdfDoc.destroy()
  }
}
