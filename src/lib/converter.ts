import JSZip from 'jszip'
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import { generateId, getBaseFileName, getFileExtension } from './format'
import { formatPdfError, loadPdfJsDocument } from './pdfjs'
import { parsePageRanges } from './pdf-split'

export type ConvertModeId =
  | 'img-to-pdf'
  | 'docx-to-pdf'
  | 'pptx-to-pdf'
  | 'pdf-to-img'
  | 'img-format'
  | 'text-pdf'

export interface ImageToPdfOptions {
  pageSize: 'fit' | 'a4' | 'letter'
  orientation: 'auto' | 'portrait' | 'landscape'
  margin: 'none' | 'small' | 'medium'
  combineIntoSinglePdf: boolean
}

export interface PdfToImageOptions {
  format: 'image/jpeg' | 'image/png' | 'image/webp'
  dpi: number
  quality: number // 50 - 100
  pageRange?: string
}

export interface ImageFormatConvertOptions {
  targetFormat: 'image/jpeg' | 'image/png' | 'image/webp'
  quality: number // 30 - 100
}

export type TextPdfDirection = 'text-to-pdf' | 'pdf-to-text'

export interface ConvertedOutputItem {
  id: string
  filename: string
  blob: Blob
  metaText: string
  previewUrl?: string
  fileType: 'image' | 'pdf' | 'text'
}

const WIN_ANSI_EXTRA = new Set<number>([
  0x20ac, 0x201a, 0x0192, 0x201e, 0x2026, 0x2020, 0x2021, 0x02c6, 0x2030, 0x0160, 0x2039, 0x0152,
  0x017d, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014, 0x02dc, 0x2122, 0x0161, 0x203a,
  0x0153, 0x017e, 0x0178,
])

export function sanitizeForWinAnsi(text: string): string {
  const preNormalized = text
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/[\u2713\u2714]/g, '[v]')
    .replace(/[\u2717\u2718]/g, '[x]')
    .replace(/\u2026/g, '...')
    .replace(/[\u25AA\u25CF\u25CB]/g, '\u2022')
    .replace(/\u00A0/g, ' ')
    .replace(/[\u200B\uFEFF\r]/g, '')

  let out = ''
  for (const ch of preNormalized) {
    const code = ch.codePointAt(0) ?? 32
    if (
      code === 0x09 ||
      code === 0x0a ||
      (code >= 0x20 && code <= 0x7e) ||
      (code >= 0xa0 && code <= 0xff) ||
      WIN_ANSI_EXTRA.has(code)
    ) {
      out += ch
    } else {
      out += ' '
    }
  }
  return out
}

export function wrapTextLines(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const safe = sanitizeForWinAnsi(text)
  if (!safe.trim()) return ['']

  const effectiveMax = Math.max(20, maxWidth)
  const words = safe.split(/\s+/).filter((w) => w.length > 0)
  const lines: string[] = []
  let currentLine = ''

  for (const word of words) {
    const candidate = currentLine ? `${currentLine} ${word}` : word
    if (font.widthOfTextAtSize(candidate, fontSize) <= effectiveMax) {
      currentLine = candidate
      continue
    }

    if (currentLine) {
      lines.push(currentLine)
      currentLine = ''
    }

    if (font.widthOfTextAtSize(word, fontSize) <= effectiveMax) {
      currentLine = word
    } else {
      // Break single oversized token character by character
      let chunk = ''
      for (const ch of word) {
        const nextChunk = chunk + ch
        if (font.widthOfTextAtSize(nextChunk, fontSize) > effectiveMax && chunk) {
          lines.push(chunk)
          chunk = ch
        } else {
          chunk = nextChunk
        }
      }
      currentLine = chunk
    }
  }

  if (currentLine) {
    lines.push(currentLine)
  }

  return lines.length > 0 ? lines : ['']
}

async function decodeImageElement(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob)
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('Gagal membaca data gambar.'))
      img.src = url
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function normalizeImageForPdfLib(
  blob: Blob
): Promise<{ bytes: Uint8Array; kind: 'png' | 'jpg'; width: number; height: number } | null> {
  try {
    const img = await decodeImageElement(blob)
    const width = img.naturalWidth
    const height = img.naturalHeight
    if (width <= 0 || height <= 0) return null

    if (blob.type === 'image/jpeg') {
      const bytes = new Uint8Array(await blob.arrayBuffer())
      return { bytes, kind: 'jpg', width, height }
    }
    if (blob.type === 'image/png') {
      const bytes = new Uint8Array(await blob.arrayBuffer())
      return { bytes, kind: 'png', width, height }
    }

    // Convert WebP, GIF, BMP, SVG, etc. to PNG via canvas
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    ctx.drawImage(img, 0, 0, width, height)
    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png')
    )
    canvas.width = 0
    canvas.height = 0
    if (!pngBlob) return null

    const bytes = new Uint8Array(await pngBlob.arrayBuffer())
    return { bytes, kind: 'png', width, height }
  } catch {
    return null
  }
}

export function parseHexColorToRgb(hex: string) {
  const clean = hex.trim().replace(/^#/, '')
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return rgb(0.1, 0.1, 0.1)
  const r = parseInt(clean.slice(0, 2), 16) / 255
  const g = parseInt(clean.slice(2, 4), 16) / 255
  const b = parseInt(clean.slice(4, 6), 16) / 255
  return rgb(r, g, b)
}

function getMarginPoints(margin: ImageToPdfOptions['margin']): number {
  if (margin === 'small') return 24
  if (margin === 'medium') return 48
  return 0
}

function computeTargetPageDimensions(
  imgWidth: number,
  imgHeight: number,
  options: ImageToPdfOptions
): { pageW: number; pageH: number } {
  const marginPt = getMarginPoints(options.margin)

  if (options.pageSize === 'fit') {
    const longest = Math.max(imgWidth, imgHeight)
    const scale = longest > 1440 ? 1440 / longest : 1
    return {
      pageW: Math.max(72, imgWidth * scale + marginPt * 2),
      pageH: Math.max(72, imgHeight * scale + marginPt * 2),
    }
  }

  const base = options.pageSize === 'letter' ? [612, 792] : [595.28, 841.89]
  const isLandscape =
    options.orientation === 'landscape' ||
    (options.orientation === 'auto' && imgWidth > imgHeight)

  return isLandscape
    ? { pageW: base[1], pageH: base[0] }
    : { pageW: base[0], pageH: base[1] }
}

export async function convertImagesToPdf(
  files: File[],
  options: ImageToPdfOptions,
  onProgress?: (pct: number) => void
): Promise<ConvertedOutputItem[]> {
  if (files.length === 0) {
    throw new Error('Unggah minimal satu gambar untuk dikonversi ke PDF.')
  }

  const marginPt = getMarginPoints(options.margin)

  if (options.combineIntoSinglePdf) {
    const pdfDoc = await PDFDocument.create()
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const normalized = await normalizeImageForPdfLib(file)
      if (!normalized) {
        throw new Error(`Gambar "${file.name}" tidak valid atau tidak dapat didekode.`)
      }

      const embedded =
        normalized.kind === 'jpg'
          ? await pdfDoc.embedJpg(normalized.bytes)
          : await pdfDoc.embedPng(normalized.bytes)

      const { pageW, pageH } = computeTargetPageDimensions(
        normalized.width,
        normalized.height,
        options
      )
      const page = pdfDoc.addPage([pageW, pageH])

      const availW = Math.max(10, pageW - marginPt * 2)
      const availH = Math.max(10, pageH - marginPt * 2)
      const scale = Math.min(availW / normalized.width, availH / normalized.height)
      const drawW = normalized.width * scale
      const drawH = normalized.height * scale

      page.drawImage(embedded, {
        x: (pageW - drawW) / 2,
        y: (pageH - drawH) / 2,
        width: drawW,
        height: drawH,
      })

      onProgress?.(Math.round(((i + 1) / files.length) * 90))
    }

    pdfDoc.setProducer('FileForge')
    pdfDoc.setCreator('FileForge')
    const pdfBytes = await pdfDoc.save({ useObjectStreams: true })
    onProgress?.(100)

    const blob = new Blob([pdfBytes], { type: 'application/pdf' })
    const outName =
      files.length === 1
        ? `${getBaseFileName(files[0].name)}.pdf`
        : 'fileforge_images_to_pdf.pdf'

    return [
      {
        id: generateId(),
        filename: outName,
        blob,
        metaText: `${files.length} halaman · PDF`,
        fileType: 'pdf',
      },
    ]
  }

  // Export 1 PDF per image
  const results: ConvertedOutputItem[] = []
  for (let i = 0; i < files.length; i++) {
    const file = files[i]
    const normalized = await normalizeImageForPdfLib(file)
    if (!normalized) {
      throw new Error(`Gambar "${file.name}" tidak valid atau tidak dapat didekode.`)
    }

    const pdfDoc = await PDFDocument.create()
    const embedded =
      normalized.kind === 'jpg'
        ? await pdfDoc.embedJpg(normalized.bytes)
        : await pdfDoc.embedPng(normalized.bytes)

    const { pageW, pageH } = computeTargetPageDimensions(
      normalized.width,
      normalized.height,
      options
    )
    const page = pdfDoc.addPage([pageW, pageH])

    const availW = Math.max(10, pageW - marginPt * 2)
    const availH = Math.max(10, pageH - marginPt * 2)
    const scale = Math.min(availW / normalized.width, availH / normalized.height)
    const drawW = normalized.width * scale
    const drawH = normalized.height * scale

    page.drawImage(embedded, {
      x: (pageW - drawW) / 2,
      y: (pageH - drawH) / 2,
      width: drawW,
      height: drawH,
    })

    pdfDoc.setProducer('FileForge')
    const pdfBytes = await pdfDoc.save({ useObjectStreams: true })
    const blob = new Blob([pdfBytes], { type: 'application/pdf' })

    results.push({
      id: generateId(),
      filename: `${getBaseFileName(file.name)}.pdf`,
      blob,
      metaText: `1 halaman · ${Math.round(pageW)}×${Math.round(pageH)} pt`,
      fileType: 'pdf',
    })

    onProgress?.(Math.round(((i + 1) / files.length) * 100))
  }

  return results
}

function extensionForImageMime(mime: 'image/jpeg' | 'image/png' | 'image/webp'): string {
  if (mime === 'image/png') return 'png'
  if (mime === 'image/webp') return 'webp'
  return 'jpg'
}

export async function convertPdfToImages(
  file: File,
  options: PdfToImageOptions,
  onProgress?: (pct: number) => void
): Promise<ConvertedOutputItem[]> {
  let buffer: ArrayBuffer
  try {
    buffer = await file.arrayBuffer()
  } catch {
    throw new Error(`Tidak dapat membaca "${file.name}" dari perangkat.`)
  }

  let pdfDoc
  try {
    pdfDoc = await loadPdfJsDocument(buffer)
  } catch (err) {
    throw new Error(formatPdfError(err, file.name))
  }

  try {
    const totalPages = pdfDoc.numPages
    let targetPages: number[]
    if (options.pageRange && options.pageRange.trim()) {
      const segments = parsePageRanges(options.pageRange, totalPages)
      const unique = new Set<number>()
      for (const seg of segments) {
        for (const p of seg.pages) unique.add(p)
      }
      targetPages = Array.from(unique).sort((a, b) => a - b)
    } else {
      targetPages = Array.from({ length: totalPages }, (_, idx) => idx + 1)
    }

    const scale = Math.max(72, options.dpi) / 72
    const ext = extensionForImageMime(options.format)
    const baseName = getBaseFileName(file.name)
    const quality = Math.max(0.3, Math.min(1, options.quality / 100))
    const outputs: ConvertedOutputItem[] = []

    for (let i = 0; i < targetPages.length; i++) {
      const pageNum = targetPages[i]
      const page = await pdfDoc.getPage(pageNum)
      const viewport = page.getViewport({ scale })

      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.floor(viewport.width))
      canvas.height = Math.max(1, Math.floor(viewport.height))
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        throw new Error('Konteks Canvas 2D browser tidak tersedia.')
      }

      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      await page.render({ canvasContext: ctx, viewport }).promise

      const outBlob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Gagal mengonversi halaman ke gambar.'))),
          options.format,
          quality
        )
      })

      const w = canvas.width
      const h = canvas.height
      canvas.width = 0
      canvas.height = 0

      outputs.push({
        id: generateId(),
        filename: `${baseName}_hal_${pageNum}.${ext}`,
        blob: outBlob,
        metaText: `Halaman ${pageNum} · ${w}×${h} px`,
        previewUrl: URL.createObjectURL(outBlob),
        fileType: 'image',
      })

      onProgress?.(Math.round(((i + 1) / targetPages.length) * 100))
    }

    return outputs
  } finally {
    await pdfDoc.destroy()
  }
}

export async function convertImageFormats(
  files: File[],
  options: ImageFormatConvertOptions,
  onProgress?: (pct: number) => void
): Promise<ConvertedOutputItem[]> {
  if (files.length === 0) {
    throw new Error('Unggah minimal satu gambar untuk diubah formatnya.')
  }

  const ext = extensionForImageMime(options.targetFormat)
  const quality = Math.max(0.3, Math.min(1, options.quality / 100))
  const results: ConvertedOutputItem[] = []

  for (let i = 0; i < files.length; i++) {
    const file = files[i]
    const img = await decodeImageElement(file)
    const w = img.naturalWidth
    const h = img.naturalHeight

    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Konteks Canvas 2D browser tidak tersedia.')
    }

    if (options.targetFormat === 'image/jpeg') {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, w, h)
    }
    ctx.drawImage(img, 0, 0, w, h)

    const outBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error(`Gagal mengonversi "${file.name}".`))),
        options.targetFormat,
        quality
      )
    })

    canvas.width = 0
    canvas.height = 0

    results.push({
      id: generateId(),
      filename: `${getBaseFileName(file.name)}.${ext}`,
      blob: outBlob,
      metaText: `${ext.toUpperCase()} · ${w}×${h} px`,
      previewUrl: URL.createObjectURL(outBlob),
      fileType: 'image',
    })

    onProgress?.(Math.round(((i + 1) / files.length) * 100))
  }

  return results
}

function getDirectChildElementsByLocalName(parent: Element, localName: string): Element[] {
  const result: Element[] = []
  for (let i = 0; i < parent.children.length; i++) {
    const child = parent.children[i]
    if (child.localName === localName) {
      result.push(child)
    }
  }
  return result
}

function findFirstDescendantByLocalName(root: Element, localName: string): Element | null {
  for (let i = 0; i < root.children.length; i++) {
    const child = root.children[i]
    if (child.localName === localName) return child
    const nested = findFirstDescendantByLocalName(child, localName)
    if (nested) return nested
  }
  return null
}

function findAllDescendantsByLocalName(root: Element, localName: string): Element[] {
  const matches: Element[] = []
  const visit = (el: Element) => {
    for (let i = 0; i < el.children.length; i++) {
      const child = el.children[i]
      if (child.localName === localName) {
        matches.push(child)
      }
      visit(child)
    }
  }
  visit(root)
  return matches
}

function normalizeZipPath(baseDir: string, target: string): string {
  const cleanTarget = target.replace(/\\/g, '/')
  if (cleanTarget.startsWith('/')) {
    return cleanTarget.slice(1)
  }
  const baseParts = baseDir.split('/').filter(Boolean)
  const targetParts = cleanTarget.split('/').filter(Boolean)
  const combined = [...baseParts]
  for (const part of targetParts) {
    if (part === '.') continue
    if (part === '..') {
      combined.pop()
    } else {
      combined.push(part)
    }
  }
  return combined.join('/')
}

async function parseRelationshipsMap(
  zip: JSZip,
  relsPath: string,
  baseDir: string
): Promise<Map<string, string>> {
  const map = new Map<string, string>()
  const relFile = zip.file(relsPath)
  if (!relFile) return map

  const xmlText = await relFile.async('string')
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml')
  const rels = findAllDescendantsByLocalName(doc.documentElement, 'Relationship')
  for (const rel of rels) {
    const id = rel.getAttribute('Id')
    const target = rel.getAttribute('Target')
    const targetMode = rel.getAttribute('TargetMode')
    if (id && target && targetMode !== 'External') {
      map.set(id, normalizeZipPath(baseDir, target))
    }
  }
  return map
}

function getRelAttr(el: Element, localAttrName: string): string | null {
  return (
    el.getAttribute(`r:${localAttrName}`) ??
    el.getAttributeNS(
      'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
      localAttrName
    ) ??
    el.getAttribute(localAttrName)
  )
}

function guessMimeFromPath(path: string): string {
  const lower = path.toLowerCase()
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg'
  if (lower.endsWith('.png')) return 'image/png'
  if (lower.endsWith('.webp')) return 'image/webp'
  if (lower.endsWith('.gif')) return 'image/gif'
  if (lower.endsWith('.bmp')) return 'image/bmp'
  return 'application/octet-stream'
}

export async function convertDocxToPdf(
  file: File,
  onProgress?: (pct: number) => void
): Promise<ConvertedOutputItem> {
  const ext = getFileExtension(file.name)
  if (ext === 'doc') {
    throw new Error(
      'Format .doc lama tidak didukung di browser. Harap simpan ulang dokumen sebagai .docx di Microsoft Word atau LibreOffice.'
    )
  }

  let zip: JSZip
  try {
    zip = await JSZip.loadAsync(await file.arrayBuffer())
  } catch {
    throw new Error(`File "${file.name}" bukan dokumen .docx yang valid.`)
  }

  const docXmlFile = zip.file('word/document.xml')
  if (!docXmlFile) {
    throw new Error(`Dokumen "${file.name}" tidak memiliki struktur word/document.xml yang valid.`)
  }

  onProgress?.(15)
  const xmlStr = await docXmlFile.async('string')
  const xmlDoc = new DOMParser().parseFromString(xmlStr, 'application/xml')
  const bodyEl = findFirstDescendantByLocalName(xmlDoc.documentElement, 'body')
  if (!bodyEl) {
    throw new Error(`Isi dokumen "${file.name}" tidak dapat dibaca.`)
  }

  const relsMap = await parseRelationshipsMap(zip, 'word/_rels/document.xml.rels', 'word')

  const pdfDoc = await PDFDocument.create()
  const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
  const italicFont = await pdfDoc.embedFont(StandardFonts.HelveticaOblique)
  const boldItalicFont = await pdfDoc.embedFont(StandardFonts.HelveticaBoldOblique)

  const pageW = 595.28
  const pageH = 841.89
  const marginX = 50
  const marginTop = 52
  const marginBottom = 52
  const contentW = pageW - marginX * 2

  let currentPage: PDFPage = pdfDoc.addPage([pageW, pageH])
  let cursorY = pageH - marginTop

  const ensureSpace = (neededHeight: number) => {
    if (cursorY - neededHeight < marginBottom) {
      currentPage = pdfDoc.addPage([pageW, pageH])
      cursorY = pageH - marginTop
    }
  }

  const pickFont = (isBold: boolean, isItalic: boolean): PDFFont => {
    if (isBold && isItalic) return boldItalicFont
    if (isBold) return boldFont
    if (isItalic) return italicFont
    return regularFont
  }

  const children = Array.from(bodyEl.children)
  for (let idx = 0; idx < children.length; idx++) {
    const node = children[idx]

    if (node.localName === 'p') {
      // Handle embedded images inside paragraph drawings
      const blips = findAllDescendantsByLocalName(node, 'blip')
      for (const blip of blips) {
        const relId = getRelAttr(blip, 'embed')
        if (!relId) continue
        const targetPath = relsMap.get(relId)
        if (!targetPath) continue
        const imgZipFile = zip.file(targetPath)
        if (!imgZipFile) continue
        const imgBytes = await imgZipFile.async('uint8array')
        const imgBlob = new Blob([imgBytes], { type: guessMimeFromPath(targetPath) })
        const normalized = await normalizeImageForPdfLib(imgBlob)
        if (!normalized) continue

        const embeddedImg =
          normalized.kind === 'jpg'
            ? await pdfDoc.embedJpg(normalized.bytes)
            : await pdfDoc.embedPng(normalized.bytes)

        const maxImgW = contentW
        const maxImgH = pageH - marginTop - marginBottom - 20
        const scale = Math.min(1, maxImgW / normalized.width, maxImgH / normalized.height)
        const drawW = normalized.width * scale
        const drawH = normalized.height * scale

        ensureSpace(drawH + 10)
        currentPage.drawImage(embeddedImg, {
          x: marginX,
          y: cursorY - drawH,
          width: drawW,
          height: drawH,
        })
        cursorY -= drawH + 10
      }

      // Inspect paragraph properties
      const pPr = getDirectChildElementsByLocalName(node, 'pPr')[0]
      const styleVal = pPr
        ? findFirstDescendantByLocalName(pPr, 'pStyle')?.getAttribute('w:val') ??
          findFirstDescendantByLocalName(pPr, 'pStyle')?.getAttribute('val') ??
          ''
        : ''
      const jcVal = pPr
        ? findFirstDescendantByLocalName(pPr, 'jc')?.getAttribute('w:val') ??
          findFirstDescendantByLocalName(pPr, 'jc')?.getAttribute('val') ??
          'left'
        : 'left'
      const hasListMarker = pPr ? Boolean(findFirstDescendantByLocalName(pPr, 'numPr')) : false

      let fontSize = 11
      let defaultBold = false
      let extraSpaceBefore = 0
      let extraSpaceAfter = 6

      const normalizedStyle = styleVal.toLowerCase()
      if (normalizedStyle.includes('title')) {
        fontSize = 22
        defaultBold = true
        extraSpaceAfter = 10
      } else if (normalizedStyle.includes('heading1') || normalizedStyle === '1') {
        fontSize = 18
        defaultBold = true
        extraSpaceBefore = 8
        extraSpaceAfter = 8
      } else if (normalizedStyle.includes('heading2') || normalizedStyle === '2') {
        fontSize = 15
        defaultBold = true
        extraSpaceBefore = 6
        extraSpaceAfter = 6
      } else if (normalizedStyle.includes('heading3') || normalizedStyle === '3') {
        fontSize = 13
        defaultBold = true
        extraSpaceBefore = 4
        extraSpaceAfter = 5
      }

      // Gather text across runs
      const runs = findAllDescendantsByLocalName(node, 'r')
      let rawParagraphText = ''
      let hasBoldRun = false
      let hasItalicRun = false

      for (const r of runs) {
        const rPr = getDirectChildElementsByLocalName(r, 'rPr')[0]
        if (rPr) {
          if (findFirstDescendantByLocalName(rPr, 'b')) hasBoldRun = true
          if (findFirstDescendantByLocalName(rPr, 'i')) hasItalicRun = true
        }
        for (let c = 0; c < r.children.length; c++) {
          const child = r.children[c]
          if (child.localName === 't') {
            rawParagraphText += child.textContent ?? ''
          } else if (child.localName === 'tab') {
            rawParagraphText += '    '
          } else if (child.localName === 'br') {
            rawParagraphText += '\n'
          }
        }
      }

      if (!rawParagraphText.trim()) {
        cursorY -= 8
        continue
      }

      if (hasListMarker) {
        rawParagraphText = `\u2022 ${rawParagraphText}`
      }

      const indentX = hasListMarker ? 14 : 0
      const activeFont = pickFont(defaultBold || hasBoldRun, hasItalicRun)
      const lineHeight = fontSize * 1.4

      cursorY -= extraSpaceBefore
      const hardLines = rawParagraphText.split('\n')
      for (const segment of hardLines) {
        const wrapped = wrapTextLines(segment, activeFont, fontSize, contentW - indentX)
        for (const line of wrapped) {
          ensureSpace(lineHeight)
          const safeLine = sanitizeForWinAnsi(line)
          const lineW = activeFont.widthOfTextAtSize(safeLine, fontSize)
          let drawX = marginX + indentX
          if (jcVal === 'center') {
            drawX = marginX + Math.max(0, (contentW - lineW) / 2)
          } else if (jcVal === 'right') {
            drawX = marginX + Math.max(0, contentW - lineW)
          }

          currentPage.drawText(safeLine, {
            x: drawX,
            y: cursorY - fontSize,
            size: fontSize,
            font: activeFont,
            color: rgb(0.1, 0.12, 0.16),
          })
          cursorY -= lineHeight
        }
      }
      cursorY -= extraSpaceAfter
    } else if (node.localName === 'tbl') {
      const rows = getDirectChildElementsByLocalName(node, 'tr')
      for (let rIdx = 0; rIdx < rows.length; rIdx++) {
        const row = rows[rIdx]
        const cells = getDirectChildElementsByLocalName(row, 'tc')
        if (cells.length === 0) continue

        const colW = contentW / cells.length
        const cellFontSize = 9.5
        const cellLineHeight = cellFontSize * 1.35
        const cellPad = 6
        const cellFont = rIdx === 0 ? boldFont : regularFont

        const cellWrappedLines: string[][] = cells.map((cell) => {
          const cellParagraphs = getDirectChildElementsByLocalName(cell, 'p')
          const cellText = cellParagraphs
            .map((p) =>
              findAllDescendantsByLocalName(p, 't')
                .map((t) => t.textContent ?? '')
                .join('')
            )
            .filter(Boolean)
            .join('\n')
          return cellText
            .split('\n')
            .flatMap((part) => wrapTextLines(part, cellFont, cellFontSize, colW - cellPad * 2))
        })

        const maxLines = Math.max(1, ...cellWrappedLines.map((l) => l.length))
        const rowH = maxLines * cellLineHeight + cellPad * 2
        ensureSpace(rowH + 4)

        for (let cIdx = 0; cIdx < cells.length; cIdx++) {
          const cellX = marginX + cIdx * colW
          const cellTopY = cursorY

          currentPage.drawRectangle({
            x: cellX,
            y: cellTopY - rowH,
            width: colW,
            height: rowH,
            borderColor: rgb(0.8, 0.83, 0.88),
            borderWidth: 0.6,
            color: rIdx === 0 ? rgb(0.95, 0.96, 0.98) : undefined,
          })

          const lines = cellWrappedLines[cIdx]
          for (let lIdx = 0; lIdx < lines.length; lIdx++) {
            const safe = sanitizeForWinAnsi(lines[lIdx])
            currentPage.drawText(safe, {
              x: cellX + cellPad,
              y: cellTopY - cellPad - cellFontSize - lIdx * cellLineHeight,
              size: cellFontSize,
              font: cellFont,
              color: rgb(0.12, 0.14, 0.18),
            })
          }
        }

        cursorY -= rowH
      }
      cursorY -= 10
    }

    onProgress?.(20 + Math.round(((idx + 1) / Math.max(1, children.length)) * 70))
  }

  // Add subtle page numbering footer
  const allPages = pdfDoc.getPages()
  for (let i = 0; i < allPages.length; i++) {
    const label = sanitizeForWinAnsi(`Halaman ${i + 1} / ${allPages.length}`)
    const labelW = regularFont.widthOfTextAtSize(label, 8.5)
    allPages[i].drawText(label, {
      x: pageW - marginX - labelW,
      y: 26,
      size: 8.5,
      font: regularFont,
      color: rgb(0.45, 0.5, 0.56),
    })
  }

  pdfDoc.setProducer('FileForge')
  pdfDoc.setCreator('FileForge')
  const pdfBytes = await pdfDoc.save({ useObjectStreams: true })
  onProgress?.(100)

  const blob = new Blob([pdfBytes], { type: 'application/pdf' })
  return {
    id: generateId(),
    filename: `${getBaseFileName(file.name)}.pdf`,
    blob,
    metaText: `${allPages.length} halaman · A4 PDF`,
    fileType: 'pdf',
  }
}

const EMU_PER_POINT = 12700

function readXfrmBox(
  container: Element
): { x: number; y: number; w: number; h: number } | null {
  const xfrm = findFirstDescendantByLocalName(container, 'xfrm')
  if (!xfrm) return null
  const off = findFirstDescendantByLocalName(xfrm, 'off')
  const ext = findFirstDescendantByLocalName(xfrm, 'ext')
  if (!off || !ext) return null

  const x = Number(off.getAttribute('x') ?? 0) / EMU_PER_POINT
  const y = Number(off.getAttribute('y') ?? 0) / EMU_PER_POINT
  const w = Number(ext.getAttribute('cx') ?? 0) / EMU_PER_POINT
  const h = Number(ext.getAttribute('cy') ?? 0) / EMU_PER_POINT

  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return null
  return { x, y, w, h }
}

export async function convertPptxToPdf(
  file: File,
  onProgress?: (pct: number) => void
): Promise<ConvertedOutputItem> {
  const ext = getFileExtension(file.name)
  if (ext === 'ppt') {
    throw new Error(
      'Format .ppt lama tidak didukung di browser. Harap simpan ulang presentasi sebagai .pptx di PowerPoint atau Google Slides.'
    )
  }

  let zip: JSZip
  try {
    zip = await JSZip.loadAsync(await file.arrayBuffer())
  } catch {
    throw new Error(`File "${file.name}" bukan presentasi .pptx yang valid.`)
  }

  const presXmlFile = zip.file('ppt/presentation.xml')
  if (!presXmlFile) {
    throw new Error(`Presentasi "${file.name}" tidak memiliki struktur ppt/presentation.xml yang valid.`)
  }

  onProgress?.(12)
  const presDoc = new DOMParser().parseFromString(await presXmlFile.async('string'), 'application/xml')
  const sldSz = findFirstDescendantByLocalName(presDoc.documentElement, 'sldSz')
  const slideW = sldSz
    ? Math.max(200, Number(sldSz.getAttribute('cx') ?? 12192000) / EMU_PER_POINT)
    : 960
  const slideH = sldSz
    ? Math.max(150, Number(sldSz.getAttribute('cy') ?? 6858000) / EMU_PER_POINT)
    : 540

  const presRels = await parseRelationshipsMap(zip, 'ppt/_rels/presentation.xml.rels', 'ppt')
  const slidePaths: string[] = []
  const sldIds = findAllDescendantsByLocalName(presDoc.documentElement, 'sldId')
  for (const sldId of sldIds) {
    const rId = getRelAttr(sldId, 'id')
    if (rId && presRels.has(rId)) {
      slidePaths.push(presRels.get(rId)!)
    }
  }

  if (slidePaths.length === 0) {
    const fallback = Object.keys(zip.files)
      .filter((p) => /^ppt\/slides\/slide\d+\.xml$/i.test(p))
      .sort((a, b) => {
        const na = Number(a.match(/slide(\d+)\.xml/i)?.[1] ?? 0)
        const nb = Number(b.match(/slide(\d+)\.xml/i)?.[1] ?? 0)
        return na - nb
      })
    slidePaths.push(...fallback)
  }

  if (slidePaths.length === 0) {
    throw new Error(`Tidak ditemukan slide di dalam "${file.name}".`)
  }

  const pdfDoc = await PDFDocument.create()
  const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
  const italicFont = await pdfDoc.embedFont(StandardFonts.HelveticaOblique)
  const boldItalicFont = await pdfDoc.embedFont(StandardFonts.HelveticaBoldOblique)

  const pickFont = (isBold: boolean, isItalic: boolean): PDFFont => {
    if (isBold && isItalic) return boldItalicFont
    if (isBold) return boldFont
    if (isItalic) return italicFont
    return regularFont
  }

  for (let sIdx = 0; sIdx < slidePaths.length; sIdx++) {
    const slidePath = slidePaths[sIdx]
    const slideFile = zip.file(slidePath)
    if (!slideFile) continue

    const slideXml = new DOMParser().parseFromString(await slideFile.async('string'), 'application/xml')
    const slideFilename = slidePath.split('/').pop() ?? ''
    const slideDir = slidePath.slice(0, slidePath.lastIndexOf('/'))
    const slideRels = await parseRelationshipsMap(
      zip,
      `${slideDir}/_rels/${slideFilename}.rels`,
      slideDir
    )

    const page = pdfDoc.addPage([slideW, slideH])

    // Background color
    const bgEl = findFirstDescendantByLocalName(slideXml.documentElement, 'bg')
    const bgColorHex = bgEl
      ? findFirstDescendantByLocalName(bgEl, 'srgbClr')?.getAttribute('val')
      : null

    page.drawRectangle({
      x: 0,
      y: 0,
      width: slideW,
      height: slideH,
      color: bgColorHex ? parseHexColorToRgb(bgColorHex) : rgb(1, 1, 1),
    })

    const spTree = findFirstDescendantByLocalName(slideXml.documentElement, 'spTree')
    if (spTree) {
      for (let i = 0; i < spTree.children.length; i++) {
        const el = spTree.children[i]

        if (el.localName === 'pic') {
          const box = readXfrmBox(el)
          const blip = findFirstDescendantByLocalName(el, 'blip')
          const relId = blip ? getRelAttr(blip, 'embed') : null
          if (!box || !relId) continue
          const mediaPath = slideRels.get(relId)
          if (!mediaPath) continue
          const mediaFile = zip.file(mediaPath)
          if (!mediaFile) continue

          const imgBytes = await mediaFile.async('uint8array')
          const normalized = await normalizeImageForPdfLib(
            new Blob([imgBytes], { type: guessMimeFromPath(mediaPath) })
          )
          if (!normalized) continue

          const embedded =
            normalized.kind === 'jpg'
              ? await pdfDoc.embedJpg(normalized.bytes)
              : await pdfDoc.embedPng(normalized.bytes)

          page.drawImage(embedded, {
            x: box.x,
            y: slideH - box.y - box.h,
            width: box.w,
            height: box.h,
          })
        } else if (el.localName === 'sp') {
          const box = readXfrmBox(el)
          if (!box) continue

          const spPr = getDirectChildElementsByLocalName(el, 'spPr')[0]
          const solidFill = spPr ? getDirectChildElementsByLocalName(spPr, 'solidFill')[0] : null
          const fillHex = solidFill
            ? findFirstDescendantByLocalName(solidFill, 'srgbClr')?.getAttribute('val')
            : null

          if (fillHex) {
            page.drawRectangle({
              x: box.x,
              y: slideH - box.y - box.h,
              width: box.w,
              height: box.h,
              color: parseHexColorToRgb(fillHex),
            })
          }

          const txBody = getDirectChildElementsByLocalName(el, 'txBody')[0]
          if (!txBody) continue

          const paragraphs = getDirectChildElementsByLocalName(txBody, 'p')
          let textY = slideH - box.y - 8
          const bottomLimit = slideH - box.y - box.h + 4
          const padX = 6
          const maxLineW = Math.max(20, box.w - padX * 2)

          for (const p of paragraphs) {
            const pPr = getDirectChildElementsByLocalName(p, 'pPr')[0]
            const algn = pPr?.getAttribute('algn') ?? 'l'
            const runs = getDirectChildElementsByLocalName(p, 'r')

            let paraText = ''
            let fontSize = 18
            let isBold = false
            let isItalic = false
            let textHex: string | null = null

            for (const r of runs) {
              const rPr = getDirectChildElementsByLocalName(r, 'rPr')[0]
              if (rPr) {
                const szAttr = rPr.getAttribute('sz')
                if (szAttr) {
                  const pt = Number(szAttr) / 100
                  if (Number.isFinite(pt) && pt > 0) {
                    fontSize = Math.max(8, Math.min(64, pt))
                  }
                }
                if (rPr.getAttribute('b') === '1') isBold = true
                if (rPr.getAttribute('i') === '1') isItalic = true
                const rFill = getDirectChildElementsByLocalName(rPr, 'solidFill')[0]
                if (rFill && !textHex) {
                  textHex =
                    findFirstDescendantByLocalName(rFill, 'srgbClr')?.getAttribute('val') ?? null
                }
              }
              const tEl = getDirectChildElementsByLocalName(r, 't')[0]
              if (tEl) {
                paraText += tEl.textContent ?? ''
              }
            }

            if (!paraText.trim()) {
              textY -= fontSize * 0.7
              continue
            }

            const activeFont = pickFont(isBold, isItalic)
            const lineH = fontSize * 1.25
            const wrapped = wrapTextLines(paraText, activeFont, fontSize, maxLineW)
            const color = textHex ? parseHexColorToRgb(textHex) : rgb(0.1, 0.12, 0.16)

            for (const line of wrapped) {
              if (textY - fontSize < bottomLimit) break
              const safe = sanitizeForWinAnsi(line)
              const lw = activeFont.widthOfTextAtSize(safe, fontSize)
              let drawX = box.x + padX
              if (algn === 'ctr') {
                drawX = box.x + Math.max(padX, (box.w - lw) / 2)
              } else if (algn === 'r') {
                drawX = box.x + Math.max(padX, box.w - padX - lw)
              }

              page.drawText(safe, {
                x: drawX,
                y: textY - fontSize,
                size: fontSize,
                font: activeFont,
                color,
              })
              textY -= lineH
            }
            textY -= 4
          }
        } else if (el.localName === 'graphicFrame') {
          const box = readXfrmBox(el)
          const tbl = findFirstDescendantByLocalName(el, 'tbl')
          if (!box || !tbl) continue

          const rows = getDirectChildElementsByLocalName(tbl, 'tr')
          if (rows.length === 0) continue

          const rowH = Math.max(18, box.h / rows.length)
          let currTopY = slideH - box.y

          for (let rIdx = 0; rIdx < rows.length; rIdx++) {
            const cells = getDirectChildElementsByLocalName(rows[rIdx], 'tc')
            if (cells.length === 0) continue
            const colW = box.w / cells.length
            const font = rIdx === 0 ? boldFont : regularFont
            const fSize = 10

            for (let cIdx = 0; cIdx < cells.length; cIdx++) {
              const cellX = box.x + cIdx * colW
              page.drawRectangle({
                x: cellX,
                y: currTopY - rowH,
                width: colW,
                height: rowH,
                borderColor: rgb(0.78, 0.81, 0.86),
                borderWidth: 0.6,
                color: rIdx === 0 ? rgb(0.94, 0.95, 0.98) : rgb(1, 1, 1),
              })

              const txt = findAllDescendantsByLocalName(cells[cIdx], 't')
                .map((t) => t.textContent ?? '')
                .join(' ')
              const lines = wrapTextLines(txt, font, fSize, colW - 8)
              if (lines[0]) {
                page.drawText(sanitizeForWinAnsi(lines[0]), {
                  x: cellX + 4,
                  y: currTopY - 14,
                  size: fSize,
                  font,
                  color: rgb(0.1, 0.12, 0.16),
                })
              }
            }
            currTopY -= rowH
          }
        }
      }
    }

    onProgress?.(15 + Math.round(((sIdx + 1) / slidePaths.length) * 80))
  }

  pdfDoc.setProducer('FileForge')
  pdfDoc.setCreator('FileForge')
  const pdfBytes = await pdfDoc.save({ useObjectStreams: true })
  onProgress?.(100)

  const blob = new Blob([pdfBytes], { type: 'application/pdf' })
  return {
    id: generateId(),
    filename: `${getBaseFileName(file.name)}.pdf`,
    blob,
    metaText: `${slidePaths.length} slide · ${Math.round(slideW)}×${Math.round(slideH)} pt`,
    fileType: 'pdf',
  }
}

export async function convertTextToPdf(
  file: File,
  onProgress?: (pct: number) => void
): Promise<ConvertedOutputItem> {
  const rawText = await file.text()
  onProgress?.(20)

  const pdfDoc = await PDFDocument.create()
  const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
  const monoFont = await pdfDoc.embedFont(StandardFonts.Courier)

  const pageW = 595.28
  const pageH = 841.89
  const marginX = 50
  const marginTop = 52
  const marginBottom = 52
  const contentW = pageW - marginX * 2

  let page = pdfDoc.addPage([pageW, pageH])
  let cursorY = pageH - marginTop

  const ensureSpace = (needed: number) => {
    if (cursorY - needed < marginBottom) {
      page = pdfDoc.addPage([pageW, pageH])
      cursorY = pageH - marginTop
    }
  }

  const lines = rawText.replace(/\r\n/g, '\n').split('\n')
  let inCodeBlock = false

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i]
    const trimmed = rawLine.trim()

    if (trimmed.startsWith('```')) {
      inCodeBlock = !inCodeBlock
      cursorY -= 4
      continue
    }

    if (!trimmed) {
      cursorY -= 8
      continue
    }

    let font = regularFont
    let fontSize = 11
    let displayLine = rawLine
    let indent = 0
    let extraAfter = 3

    if (inCodeBlock) {
      font = monoFont
      fontSize = 9.5
      indent = 12
    } else if (rawLine.startsWith('### ')) {
      font = boldFont
      fontSize = 13
      displayLine = rawLine.slice(4)
      extraAfter = 5
    } else if (rawLine.startsWith('## ')) {
      font = boldFont
      fontSize = 15
      displayLine = rawLine.slice(3)
      extraAfter = 6
    } else if (rawLine.startsWith('# ')) {
      font = boldFont
      fontSize = 19
      displayLine = rawLine.slice(2)
      extraAfter = 8
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      displayLine = `\u2022 ${trimmed.slice(2)}`
      indent = 12
    }

    const lineHeight = fontSize * 1.4
    const wrapped = wrapTextLines(displayLine, font, fontSize, contentW - indent)

    for (const wLine of wrapped) {
      ensureSpace(lineHeight)
      page.drawText(sanitizeForWinAnsi(wLine), {
        x: marginX + indent,
        y: cursorY - fontSize,
        size: fontSize,
        font,
        color: rgb(0.1, 0.12, 0.16),
      })
      cursorY -= lineHeight
    }

    cursorY -= extraAfter
    onProgress?.(20 + Math.round(((i + 1) / Math.max(1, lines.length)) * 75))
  }

  const pages = pdfDoc.getPages()
  for (let i = 0; i < pages.length; i++) {
    const footerText = sanitizeForWinAnsi(`Halaman ${i + 1} / ${pages.length}`)
    const w = regularFont.widthOfTextAtSize(footerText, 8.5)
    pages[i].drawText(footerText, {
      x: pageW - marginX - w,
      y: 26,
      size: 8.5,
      font: regularFont,
      color: rgb(0.45, 0.5, 0.56),
    })
  }

  pdfDoc.setProducer('FileForge')
  const pdfBytes = await pdfDoc.save({ useObjectStreams: true })
  onProgress?.(100)

  const blob = new Blob([pdfBytes], { type: 'application/pdf' })
  return {
    id: generateId(),
    filename: `${getBaseFileName(file.name)}.pdf`,
    blob,
    metaText: `${pages.length} halaman · A4 PDF`,
    fileType: 'pdf',
  }
}

export async function convertPdfToText(
  file: File,
  onProgress?: (pct: number) => void
): Promise<ConvertedOutputItem> {
  let buffer: ArrayBuffer
  try {
    buffer = await file.arrayBuffer()
  } catch {
    throw new Error(`Tidak dapat membaca "${file.name}" dari perangkat.`)
  }

  let pdfDoc
  try {
    pdfDoc = await loadPdfJsDocument(buffer)
  } catch (err) {
    throw new Error(formatPdfError(err, file.name))
  }

  try {
    const totalPages = pdfDoc.numPages
    const pageChunks: string[] = []

    for (let p = 1; p <= totalPages; p++) {
      const page = await pdfDoc.getPage(p)
      const content = await page.getTextContent()
      let pageText = ''
      let lastY: number | null = null

      for (const item of content.items) {
        if (!('str' in item)) continue
        const y = Array.isArray(item.transform) ? item.transform[5] : null
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
          pageText += '\n'
        } else if (pageText && !pageText.endsWith('\n') && !pageText.endsWith(' ')) {
          pageText += ' '
        }
        pageText += item.str
        if (item.hasEOL) {
          pageText += '\n'
        }
        lastY = y
      }

      pageChunks.push(`--- Halaman ${p} ---\n${pageText.trim()}`)
      onProgress?.(Math.round((p / totalPages) * 100))
    }

    const combined = pageChunks.join('\n\n')
    const blob = new Blob([combined], { type: 'text/plain;charset=utf-8' })

    return {
      id: generateId(),
      filename: `${getBaseFileName(file.name)}.txt`,
      blob,
      metaText: `${totalPages} halaman diekstrak · TXT`,
      fileType: 'text',
    }
  } finally {
    await pdfDoc.destroy()
  }
}
