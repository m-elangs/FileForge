import imageCompression from 'browser-image-compression'
import compressionWorkerUrl from 'browser-image-compression/dist/browser-image-compression.js?url'
import { PDFDocument, PDFName, PDFNumber, PDFRawStream } from 'pdf-lib'
import { getBaseFileName, getFileExtension } from './format'
import { formatPdfError, loadPdfJsDocument, renderPdfPageToJpegBytes } from './pdfjs'

export type ImageQualityPreset = 'low' | 'medium' | 'high' | 'custom'
export type ImageOutputFormat = 'original' | 'image/jpeg' | 'image/png' | 'image/webp'

export interface ImageCompressionOptions {
  preset: ImageQualityPreset
  customQuality: number // 30 - 100
  resizeWidth?: number
  resizeHeight?: number
  outputFormat: ImageOutputFormat
}

export type PdfCompressionPreset = 'low' | 'recommended' | 'high'
export type PdfOptimizationMode = 'non-raster' | 'raster'

export interface PdfCompressionOptions {
  preset: PdfCompressionPreset
  mode: PdfOptimizationMode
  imageQuality: number // 30 - 95
  downsampleDpi: number // 72 - 200
}

export interface CompressionResult {
  outputBlob: Blob
  outputSize: number
  outputFilename: string
  isSmaller: boolean
  methodNote: string
  originalDimensions?: { width: number; height: number }
  outputDimensions?: { width: number; height: number }
}

export function getQualityFromImageOptions(options: ImageCompressionOptions): number {
  if (options.preset === 'low') return 0.5
  if (options.preset === 'medium') return 0.75
  if (options.preset === 'high') return 0.9
  return Math.max(0.3, Math.min(1, options.customQuality / 100))
}

function resolveTargetMime(file: File, outputFormat: ImageOutputFormat): string {
  if (outputFormat !== 'original') return outputFormat
  const ext = getFileExtension(file.name)
  if (ext === 'png') return 'image/png'
  if (ext === 'webp') return 'image/webp'
  return 'image/jpeg'
}

function extensionForMime(mime: string): string {
  if (mime === 'image/png') return 'png'
  if (mime === 'image/webp') return 'webp'
  return 'jpg'
}

async function loadHtmlImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob)
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('Failed to decode image file.'))
      img.src = url
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function compressImageFile(
  file: File,
  options: ImageCompressionOptions,
  onProgress?: (pct: number) => void
): Promise<CompressionResult> {
  const quality = getQualityFromImageOptions(options)
  const targetMime = resolveTargetMime(file, options.outputFormat)
  const outExt = extensionForMime(targetMime)
  const baseName = getBaseFileName(file.name)
  const outputFilename = `${baseName}_compressed.${outExt}`

  const sourceImg = await loadHtmlImageFromBlob(file)
  const origW = sourceImg.naturalWidth
  const origH = sourceImg.naturalHeight

  let targetW = origW
  let targetH = origH

  const reqW = options.resizeWidth && options.resizeWidth > 0 ? Math.round(options.resizeWidth) : undefined
  const reqH = options.resizeHeight && options.resizeHeight > 0 ? Math.round(options.resizeHeight) : undefined

  if (reqW && reqH) {
    targetW = reqW
    targetH = reqH
  } else if (reqW) {
    targetW = reqW
    targetH = Math.max(1, Math.round((origH * reqW) / origW))
  } else if (reqH) {
    targetH = reqH
    targetW = Math.max(1, Math.round((origW * reqH) / origH))
  }

  onProgress?.(20)

  // Step 1: If custom dimensions are specified or format conversion is requested, render cleanly on canvas
  const canvas = document.createElement('canvas')
  canvas.width = targetW
  canvas.height = targetH
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Canvas 2D context is not available.')
  }

  if (targetMime === 'image/jpeg') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, targetW, targetH)
  }
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(sourceImg, 0, 0, targetW, targetH)

  const canvasBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to encode compressed image.'))),
      targetMime,
      quality
    )
  })
  canvas.width = 0
  canvas.height = 0

  onProgress?.(60)

  // Step 2: Run browser-image-compression for iterative size/quality optimization
  const intermediateFile = new File([canvasBlob], outputFilename, {
    type: targetMime,
    lastModified: Date.now(),
  })

  let finalBlob: Blob = canvasBlob
  try {
    const libCompressed = await imageCompression(intermediateFile, {
      maxSizeMB: Math.max(0.05, (file.size / (1024 * 1024)) * quality),
      maxWidthOrHeight: Math.max(targetW, targetH),
      initialQuality: quality,
      fileType: targetMime,
      alwaysKeepResolution: true,
      useWebWorker: true,
      libURL: compressionWorkerUrl,
      onProgress: (p) => onProgress?.(60 + Math.round(p * 0.4)),
    })
    if (libCompressed.size < canvasBlob.size) {
      finalBlob = libCompressed
    }
  } catch {
    // Fallback to canvasBlob if worker initialization is restricted
    finalBlob = canvasBlob
  }

  onProgress?.(100)

  const dimensionsChanged = targetW !== origW || targetH !== origH
  const formatChanged = options.outputFormat !== 'original' && targetMime !== file.type
  const isSmaller = finalBlob.size < file.size

  let methodNote = `${outExt.toUpperCase()} · ${targetW}×${targetH}px · Quality ${Math.round(quality * 100)}%`
  if (!isSmaller && !dimensionsChanged && !formatChanged) {
    methodNote =
      'Output was not smaller than original; this image is already tightly compressed at these settings.'
  }

  return {
    outputBlob: finalBlob,
    outputSize: finalBlob.size,
    outputFilename,
    isSmaller,
    methodNote,
    originalDimensions: { width: origW, height: origH },
    outputDimensions: { width: targetW, height: targetH },
  }
}

async function recompressEmbeddedJpegBytes(
  jpegBytes: Uint8Array,
  maxDimension: number,
  quality: number
): Promise<{ bytes: Uint8Array; width: number; height: number } | null> {
  const srcBlob = new Blob([jpegBytes], { type: 'image/jpeg' })
  let img: HTMLImageElement
  try {
    img = await loadHtmlImageFromBlob(srcBlob)
  } catch {
    return null
  }

  const origW = img.naturalWidth
  const origH = img.naturalHeight
  if (origW <= 0 || origH <= 0) return null

  let targetW = origW
  let targetH = origH
  const longest = Math.max(origW, origH)
  if (longest > maxDimension) {
    const ratio = maxDimension / longest
    targetW = Math.max(1, Math.round(origW * ratio))
    targetH = Math.max(1, Math.round(origH * ratio))
  }

  const canvas = document.createElement('canvas')
  canvas.width = targetW
  canvas.height = targetH
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, targetW, targetH)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, targetW, targetH)

  const outBlob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/jpeg', quality)
  )
  canvas.width = 0
  canvas.height = 0

  if (!outBlob) return null
  const outBytes = new Uint8Array(await outBlob.arrayBuffer())
  if (outBytes.length >= jpegBytes.length) {
    return null
  }

  return { bytes: outBytes, width: targetW, height: targetH }
}

export async function compressPdfFile(
  file: File,
  options: PdfCompressionOptions,
  onProgress?: (pct: number) => void
): Promise<CompressionResult> {
  const baseName = getBaseFileName(file.name)
  const outputFilename = `${baseName}_compressed.pdf`
  let rawBuffer: ArrayBuffer

  try {
    rawBuffer = await file.arrayBuffer()
  } catch {
    throw new Error(`Unable to read "${file.name}".`)
  }

  onProgress?.(10)

  if (options.mode === 'raster') {
    // Raster downsampling mode: renders pages via PDF.js and rebuilds PDF preserving exact page dimensions
    let pdfJsDoc
    try {
      pdfJsDoc = await loadPdfJsDocument(rawBuffer)
    } catch (err) {
      throw new Error(formatPdfError(err, file.name))
    }

    try {
      const totalPages = pdfJsDoc.numPages
      const outDoc = await PDFDocument.create()
      const quality = Math.max(0.25, Math.min(0.92, options.imageQuality / 100))
      const dpi = Math.max(72, Math.min(220, options.downsampleDpi))

      for (let i = 1; i <= totalPages; i++) {
        const rendered = await renderPdfPageToJpegBytes(pdfJsDoc, i, dpi, quality)
        const embeddedJpg = await outDoc.embedJpg(rendered.bytes)
        const page = outDoc.addPage([rendered.widthPt, rendered.heightPt])
        page.drawImage(embeddedJpg, {
          x: 0,
          y: 0,
          width: rendered.widthPt,
          height: rendered.heightPt,
        })
        onProgress?.(10 + Math.round((i / totalPages) * 80))
      }

      const savedBytes = await outDoc.save({ useObjectStreams: true })
      onProgress?.(100)

      const outBlob = new Blob([savedBytes], { type: 'application/pdf' })
      const isSmaller = outBlob.size < file.size

      return {
        outputBlob: outBlob,
        outputSize: outBlob.size,
        outputFilename,
        isSmaller,
        methodNote: isSmaller
          ? `Rasterized at ${dpi} DPI (${options.imageQuality}% JPEG quality)`
          : `Rasterized output (${dpi} DPI) is larger than the vector/text original. Use non-raster mode or keep the original file.`,
      }
    } finally {
      await pdfJsDoc.destroy()
    }
  }

  // Non-raster optimization mode: preserves selectable text, vector paths, links, and forms!
  let srcDoc: PDFDocument
  try {
    srcDoc = await PDFDocument.load(rawBuffer, { updateMetadata: false })
  } catch (err) {
    throw new Error(formatPdfError(err, file.name))
  }

  onProgress?.(25)

  // Copy pages into a clean PDFDocument to strip incremental revision history & unreferenced objects
  const cleanDoc = await PDFDocument.create()
  const indices = srcDoc.getPageIndices()
  const copiedPages = await cleanDoc.copyPages(srcDoc, indices)
  for (const p of copiedPages) {
    cleanDoc.addPage(p)
  }

  // Clear non-essential metadata bloat
  cleanDoc.setTitle('')
  cleanDoc.setAuthor('')
  cleanDoc.setSubject('')
  cleanDoc.setKeywords([])
  cleanDoc.setProducer('FileForge')
  cleanDoc.setCreator('FileForge')

  onProgress?.(45)

  // Optimize embedded /DCTDecode (JPEG) image streams in-place while preserving text & vector layers
  let optimizedImageCount = 0
  if (options.preset !== 'low') {
    const maxDim = options.preset === 'high' ? 1100 : 1600
    const quality = Math.max(0.3, Math.min(0.9, options.imageQuality / 100))
    const indirectObjects = cleanDoc.context.enumerateIndirectObjects()
    const candidateStreams: PDFRawStream[] = []

    for (const [, obj] of indirectObjects) {
      if (obj instanceof PDFRawStream) {
        const subtype = obj.dict.get(PDFName.of('Subtype'))
        const filter = obj.dict.get(PDFName.of('Filter'))
        const colorSpace = obj.dict.get(PDFName.of('ColorSpace'))
        const smask = obj.dict.get(PDFName.of('SMask'))
        const decode = obj.dict.get(PDFName.of('Decode'))

        const isImage = subtype === PDFName.of('Image')
        const isDct = filter === PDFName.of('DCTDecode')
        const isSafeColorSpace =
          colorSpace === PDFName.of('DeviceRGB') || colorSpace === PDFName.of('DeviceGray')

        if (isImage && isDct && isSafeColorSpace && !smask && !decode) {
          candidateStreams.push(obj)
        }
      }
    }

    for (let i = 0; i < candidateStreams.length; i++) {
      const stream = candidateStreams[i]
      const result = await recompressEmbeddedJpegBytes(stream.contents, maxDim, quality)
      if (result) {
        ;(stream as unknown as { contents: Uint8Array }).contents = result.bytes
        stream.dict.set(PDFName.of('Width'), PDFNumber.of(result.width))
        stream.dict.set(PDFName.of('Height'), PDFNumber.of(result.height))
        stream.dict.set(PDFName.of('Length'), PDFNumber.of(result.bytes.length))
        optimizedImageCount++
      }
      onProgress?.(45 + Math.round(((i + 1) / Math.max(1, candidateStreams.length)) * 40))
    }
  }

  const savedBytes = await cleanDoc.save({
    useObjectStreams: true,
    addDefaultPage: false,
  })
  onProgress?.(100)

  const outBlob = new Blob([savedBytes], { type: 'application/pdf' })
  const isSmaller = outBlob.size < file.size

  let methodNote =
    optimizedImageCount > 0
      ? `Text & vectors preserved · Downsampled ${optimizedImageCount} embedded JPEG image${
          optimizedImageCount > 1 ? 's' : ''
        } + object stream compression`
      : 'Text & vectors preserved · Structural & object-stream optimization'

  if (!isSmaller) {
    methodNote =
      'This PDF is already tightly compressed (text/vector or Flate streams). Non-raster optimization cannot shrink it further.'
  }

  return {
    outputBlob: outBlob,
    outputSize: outBlob.size,
    outputFilename,
    isSmaller,
    methodNote,
  }
}
