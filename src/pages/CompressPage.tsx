import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Minimize2,
  Archive,
  Play,
  AlertTriangle,
  Info,
  Sliders,
  Image as ImageIcon,
  FileText,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { UploadDropzone } from '@/components/shared/UploadDropzone'
import { FileList } from '@/components/shared/FileList'
import { FileCard } from '@/components/shared/FileCard'
import { ProcessingStatus, type ProcessingState } from '@/components/shared/ProcessingStatus'
import { EmptyState } from '@/components/shared/EmptyState'
import { ErrorState } from '@/components/shared/ErrorState'
import { ConfirmationDialog } from '@/components/shared/ConfirmationDialog'
import { DownloadButton } from '@/components/shared/DownloadButton'
import {
  compressImageFile,
  compressPdfFile,
  type ImageCompressionOptions,
  type ImageOutputFormat,
  type ImageQualityPreset,
  type PdfCompressionOptions,
  type PdfCompressionPreset,
  type PdfOptimizationMode,
} from '@/lib/compression'
import { createZipArchive } from '@/lib/zip'
import {
  calculateSavingsPercent,
  formatFileSize,
  generateId,
  getFileExtension,
  triggerBlobDownload,
} from '@/lib/format'

interface CompressItem {
  id: string
  file: File
  kind: 'image' | 'pdf'
  previewUrl?: string
  compressedPreviewUrl?: string
  status: 'idle' | 'processing' | 'done' | 'optimal' | 'error'
  progress: number
  outputBlob?: Blob
  outputSize?: number
  outputFilename?: string
  methodNote?: string
  errorMessage?: string
  originalDimensions?: { width: number; height: number }
  outputDimensions?: { width: number; height: number }
}

const ACCEPTED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'pdf']

export const CompressPage: React.FC = () => {
  const [items, setItems] = useState<CompressItem[]>([])
  const [validationError, setValidationError] = useState<string | null>(null)
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false)
  const [previewItemId, setPreviewItemId] = useState<string | null>(null)

  // Image settings
  const [imgPreset, setImgPreset] = useState<ImageQualityPreset>('medium')
  const [imgCustomQuality, setImgCustomQuality] = useState<number>(75)
  const [resizeWidth, setResizeWidth] = useState<string>('')
  const [resizeHeight, setResizeHeight] = useState<string>('')
  const [imgOutputFormat, setImgOutputFormat] = useState<ImageOutputFormat>('original')

  // PDF settings
  const [pdfPreset, setPdfPreset] = useState<PdfCompressionPreset>('recommended')
  const [pdfMode, setPdfMode] = useState<PdfOptimizationMode>('non-raster')
  const [pdfImageQuality, setPdfImageQuality] = useState<number>(72)
  const [pdfDpi, setPdfDpi] = useState<number>(120)

  // Overall processing status
  const [batchState, setBatchState] = useState<ProcessingState>('idle')
  const [batchMessage, setBatchMessage] = useState<string>('')
  const [batchProgress, setBatchProgress] = useState<number>(0)
  const [zipLoading, setZipLoading] = useState(false)

  const urlsToRevokeRef = useRef<string[]>([])

  useEffect(() => {
    return () => {
      for (const u of urlsToRevokeRef.current) {
        URL.revokeObjectURL(u)
      }
    }
  }, [])

  const handlePdfPresetChange = (preset: PdfCompressionPreset) => {
    setPdfPreset(preset)
    if (preset === 'low') {
      setPdfImageQuality(85)
      setPdfDpi(150)
    } else if (preset === 'recommended') {
      setPdfImageQuality(72)
      setPdfDpi(120)
    } else {
      setPdfImageQuality(55)
      setPdfDpi(96)
    }
  }

  const handleImgPresetChange = (preset: ImageQualityPreset) => {
    setImgPreset(preset)
    if (preset === 'low') setImgCustomQuality(50)
    else if (preset === 'medium') setImgCustomQuality(75)
    else if (preset === 'high') setImgCustomQuality(90)
  }

  const handleFilesSelected = (files: File[]) => {
    setValidationError(null)
    const newItems: CompressItem[] = files.map((file) => {
      const ext = getFileExtension(file.name)
      const kind: 'image' | 'pdf' = ext === 'pdf' ? 'pdf' : 'image'
      let previewUrl: string | undefined
      if (kind === 'image') {
        previewUrl = URL.createObjectURL(file)
        urlsToRevokeRef.current.push(previewUrl)
      }
      return {
        id: generateId(),
        file,
        kind,
        previewUrl,
        status: 'idle',
        progress: 0,
      }
    })
    setItems((prev) => [...prev, ...newItems])
  }

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id))
    if (previewItemId === id) setPreviewItemId(null)
  }

  const clearAll = () => {
    setItems([])
    setBatchState('idle')
    setBatchMessage('')
    setBatchProgress(0)
    setPreviewItemId(null)
  }

  const runCompression = async () => {
    if (items.length === 0) return
    setValidationError(null)
    setBatchState('processing')
    setBatchProgress(0)

    const parsedW = resizeWidth.trim() ? Number(resizeWidth) : undefined
    const parsedH = resizeHeight.trim() ? Number(resizeHeight) : undefined

    if (
      (parsedW !== undefined && (!Number.isFinite(parsedW) || parsedW < 1 || parsedW > 12000)) ||
      (parsedH !== undefined && (!Number.isFinite(parsedH) || parsedH < 1 || parsedH > 12000))
    ) {
      setBatchState('error')
      setBatchMessage('Resize dimensions must be valid numbers between 1 and 12,000 pixels.')
      return
    }

    const imageOpts: ImageCompressionOptions = {
      preset: imgPreset,
      customQuality: imgCustomQuality,
      resizeWidth: parsedW,
      resizeHeight: parsedH,
      outputFormat: imgOutputFormat,
    }

    const pdfOpts: PdfCompressionOptions = {
      preset: pdfPreset,
      mode: pdfMode,
      imageQuality: pdfImageQuality,
      downsampleDpi: pdfDpi,
    }

    let reducedCount = 0
    let optimalCount = 0
    let errorCount = 0

    for (let i = 0; i < items.length; i++) {
      const target = items[i]
      setBatchMessage(`Compressing ${i + 1} of ${items.length}: ${target.file.name}`)
      setItems((prev) =>
        prev.map((it) =>
          it.id === target.id ? { ...it, status: 'processing', progress: 5, errorMessage: undefined } : it
        )
      )

      try {
        const result =
          target.kind === 'image'
            ? await compressImageFile(target.file, imageOpts, (p) => {
                setBatchProgress(Math.round(((i + p / 100) / items.length) * 100))
              })
            : await compressPdfFile(target.file, pdfOpts, (p) => {
                setBatchProgress(Math.round(((i + p / 100) / items.length) * 100))
              })

        let compressedPreviewUrl: string | undefined
        if (target.kind === 'image') {
          compressedPreviewUrl = URL.createObjectURL(result.outputBlob)
          urlsToRevokeRef.current.push(compressedPreviewUrl)
        }

        if (result.isSmaller) {
          reducedCount++
        } else {
          optimalCount++
        }

        setItems((prev) =>
          prev.map((it) =>
            it.id === target.id
              ? {
                  ...it,
                  status: result.isSmaller ? 'done' : 'optimal',
                  progress: 100,
                  outputBlob: result.outputBlob,
                  outputSize: result.outputSize,
                  outputFilename: result.outputFilename,
                  compressedPreviewUrl,
                  methodNote: result.methodNote,
                  originalDimensions: result.originalDimensions,
                  outputDimensions: result.outputDimensions,
                }
              : it
          )
        )
      } catch (err) {
        errorCount++
        const msg = err instanceof Error ? err.message : 'Compression failed for this file.'
        setItems((prev) =>
          prev.map((it) =>
            it.id === target.id
              ? { ...it, status: 'error', progress: 0, errorMessage: msg }
              : it
          )
        )
      }

      setBatchProgress(Math.round(((i + 1) / items.length) * 100))
    }

    if (errorCount > 0 && reducedCount === 0 && optimalCount === 0) {
      setBatchState('error')
      setBatchMessage(`Failed to process ${errorCount} file${errorCount > 1 ? 's' : ''}.`)
    } else if (optimalCount > 0 && reducedCount === 0) {
      setBatchState('warning')
      setBatchMessage(
        `Finished processing. Output was not smaller than the original for ${optimalCount} file${
          optimalCount > 1 ? 's' : ''
        }—no artificial compression savings claimed.`
      )
    } else {
      setBatchState('success')
      setBatchMessage(
        `Compressed ${reducedCount} file${reducedCount === 1 ? '' : 's'} successfully${
          optimalCount > 0 ? ` (${optimalCount} already optimal)` : ''
        }.`
      )
    }
  }

  const handleDownloadZip = async () => {
    const ready = items.filter((it) => it.outputBlob && it.outputFilename)
    if (ready.length === 0) return
    setZipLoading(true)
    try {
      const zipBlob = await createZipArchive(
        ready.map((it) => ({
          // If compressed output was larger than original and format wasn't changed, keep user's choice or export output
          filename: it.outputFilename!,
          blob: it.outputBlob!,
        }))
      )
      triggerBlobDownload(zipBlob, 'fileforge_compressed_files.zip')
    } finally {
      setZipLoading(false)
    }
  }

  const hasImages = items.some((i) => i.kind === 'image')
  const hasPdfs = items.some((i) => i.kind === 'pdf')
  const completedItems = items.filter((i) => i.outputBlob)

  const summaryStats = useMemo(() => {
    const processed = items.filter((i) => typeof i.outputSize === 'number')
    if (processed.length === 0) return null
    const totalOrig = processed.reduce((acc, i) => acc + i.file.size, 0)
    const totalOut = processed.reduce((acc, i) => acc + (i.outputSize ?? i.file.size), 0)
    const savedBytes = totalOrig - totalOut
    const pct = calculateSavingsPercent(totalOrig, totalOut)
    return { totalOrig, totalOut, savedBytes, pct }
  }, [items])

  const previewItem = items.find((i) => i.id === previewItemId) ?? null

  return (
    <div className="container py-8 md:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-primary">
            <Minimize2 className="h-3.5 w-3.5" />
            <span>Compression Engine</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Compress Images & PDFs
          </h1>
          <p className="text-sm text-muted-foreground">
            Optimize JPG, PNG, WebP, and PDF files locally with transparent before-and-after metrics.
          </p>
        </div>

        {completedItems.length > 1 && (
          <Button onClick={handleDownloadZip} disabled={zipLoading} variant="outline">
            <Archive className="h-4 w-4" />
            <span>{zipLoading ? 'Building ZIP...' : `Download All as ZIP (${completedItems.length})`}</span>
          </Button>
        )}
      </div>

      {validationError && (
        <ErrorState
          title="Unsupported File Format"
          message={validationError}
          onDismiss={() => setValidationError(null)}
        />
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Left / Main Column: Dropzone + File List */}
        <div className="lg:col-span-8 space-y-6">
          <UploadDropzone
            onFilesSelected={handleFilesSelected}
            accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
            acceptedExtensions={ACCEPTED_EXTENSIONS}
            multiple
            compact={items.length > 0}
            title={
              items.length > 0
                ? 'Add more images or PDFs'
                : 'Drop images or PDF documents here'
            }
            description="Supports batch compression of JPG, JPEG, PNG, WebP, and PDF files."
            helperText="SUPPORTED: JPG · JPEG · PNG · WEBP · PDF"
            onValidationError={(msg) => setValidationError(msg)}
          />

          <ProcessingStatus
            state={batchState}
            message={batchMessage}
            progress={batchProgress}
          />

          {summaryStats && (
            <div className="grid grid-cols-3 gap-3 rounded-lg border border-border bg-card p-4 text-center sm:text-left">
              <div>
                <p className="text-xs text-muted-foreground">Original Total</p>
                <p className="mt-0.5 font-mono text-sm sm:text-base font-semibold tabular-nums">
                  {formatFileSize(summaryStats.totalOrig)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Output Total</p>
                <p className="mt-0.5 font-mono text-sm sm:text-base font-semibold tabular-nums">
                  {formatFileSize(summaryStats.totalOut)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Net Change</p>
                <p
                  className={`mt-0.5 font-mono text-sm sm:text-base font-semibold tabular-nums ${
                    summaryStats.savedBytes > 0 ? 'text-emerald-600' : 'text-amber-700'
                  }`}
                >
                  {summaryStats.savedBytes > 0
                    ? `-${formatFileSize(summaryStats.savedBytes)} (${summaryStats.pct}%)`
                    : 'No net reduction'}
                </p>
              </div>
            </div>
          )}

          {items.length === 0 ? (
            <EmptyState
              icon={Minimize2}
              title="No files queued yet"
              description="Upload one or more JPG, PNG, WebP, or PDF files above to configure compression settings and inspect savings."
            />
          ) : (
            <FileList
              count={items.length}
              title="Queued Files"
              subtitle="Review individual file sizes, compression ratios, and previews."
              onClearAll={() => setClearConfirmOpen(true)}
              headerActions={
                <Button
                  size="sm"
                  onClick={runCompression}
                  disabled={batchState === 'processing'}
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>
                    {completedItems.length > 0 ? 'Re-Compress All' : `Compress ${items.length} File${items.length > 1 ? 's' : ''}`}
                  </span>
                </Button>
              }
            >
              {items.map((item) => (
                <FileCard
                  key={item.id}
                  id={item.id}
                  name={item.file.name}
                  originalSize={item.file.size}
                  outputSize={item.outputSize}
                  outputBlob={item.outputBlob}
                  outputFilename={item.outputFilename}
                  thumbnailUrl={item.compressedPreviewUrl ?? item.previewUrl}
                  fileType={item.kind}
                  metaText={item.kind.toUpperCase()}
                  status={item.status}
                  statusNote={item.methodNote}
                  errorMessage={item.errorMessage}
                  onPreview={
                    item.kind === 'image' ? () => setPreviewItemId(item.id) : undefined
                  }
                  onRemove={() => removeItem(item.id)}
                />
              ))}
            </FileList>
          )}
        </div>

        {/* Right Column: Settings Panel */}
        <div className="lg:col-span-4 space-y-5">
          <Card>
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-primary" />
                <CardTitle className="text-base">Compression Settings</CardTitle>
              </div>
              <CardDescription>
                Adjust optimization parameters for images and PDFs before running.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              <Tabs defaultValue={hasPdfs && !hasImages ? 'pdf' : 'image'}>
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="image" className="gap-1.5">
                    <ImageIcon className="h-3.5 w-3.5" />
                    Images
                  </TabsTrigger>
                  <TabsTrigger value="pdf" className="gap-1.5">
                    <FileText className="h-3.5 w-3.5" />
                    PDFs
                  </TabsTrigger>
                </TabsList>

                {/* IMAGE SETTINGS TAB */}
                <TabsContent value="image" className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label>Quality Preset</Label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(['low', 'medium', 'high', 'custom'] as ImageQualityPreset[]).map(
                        (preset) => (
                          <Button
                            key={preset}
                            type="button"
                            size="sm"
                            variant={imgPreset === preset ? 'default' : 'outline'}
                            onClick={() => handleImgPresetChange(preset)}
                            className="capitalize px-2"
                          >
                            {preset}
                          </Button>
                        )
                      )}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <Label>Quality Level</Label>
                      <span className="font-mono text-xs font-semibold tabular-nums">
                        {imgCustomQuality}%
                      </span>
                    </div>
                    <Slider
                      min={30}
                      max={100}
                      step={1}
                      value={[imgCustomQuality]}
                      onValueChange={([val]) => {
                        setImgCustomQuality(val)
                        setImgPreset('custom')
                      }}
                    />
                    <div className="flex justify-between text-[11px] text-muted-foreground">
                      <span>30% (Smallest)</span>
                      <span>100% (Max Fidelity)</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="img-output-format">Output Format</Label>
                    <Select
                      value={imgOutputFormat}
                      onValueChange={(v) => setImgOutputFormat(v as ImageOutputFormat)}
                    >
                      <SelectTrigger id="img-output-format">
                        <SelectValue placeholder="Keep original format" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="original">Keep Original Format</SelectItem>
                        <SelectItem value="image/jpeg">Convert to JPEG (.jpg)</SelectItem>
                        <SelectItem value="image/webp">Convert to WebP (.webp)</SelectItem>
                        <SelectItem value="image/png">Convert to PNG (.png)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Resize Dimensions (Optional, px)</Label>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Input
                          type="number"
                          min={1}
                          max={12000}
                          placeholder="Width (auto)"
                          value={resizeWidth}
                          onChange={(e) => setResizeWidth(e.target.value)}
                        />
                      </div>
                      <div>
                        <Input
                          type="number"
                          min={1}
                          max={12000}
                          placeholder="Height (auto)"
                          value={resizeHeight}
                          onChange={(e) => setResizeHeight(e.target.value)}
                        />
                      </div>
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      Enter one dimension to preserve aspect ratio automatically, or leave both blank to keep original dimensions.
                    </p>
                  </div>
                </TabsContent>

                {/* PDF SETTINGS TAB */}
                <TabsContent value="pdf" className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label>PDF Compression Preset</Label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'low', label: 'Low' },
                          { id: 'recommended', label: 'Recommended' },
                          { id: 'high', label: 'High' },
                        ] as { id: PdfCompressionPreset; label: string }[]
                      ).map((p) => (
                        <Button
                          key={p.id}
                          type="button"
                          size="sm"
                          variant={pdfPreset === p.id ? 'default' : 'outline'}
                          onClick={() => handlePdfPresetChange(p.id)}
                          className="px-2 text-xs"
                        >
                          {p.label}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="pdf-opt-mode">Optimization Strategy</Label>
                    <Select
                      value={pdfMode}
                      onValueChange={(v) => setPdfMode(v as PdfOptimizationMode)}
                    >
                      <SelectTrigger id="pdf-opt-mode">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="non-raster">
                          Preserve Text & Vectors (Recommended)
                        </SelectItem>
                        <SelectItem value="raster">
                          Rasterize Pages (Image-Heavy / Scanned)
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {pdfMode === 'raster' && (
                    <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 space-y-1.5">
                      <div className="flex items-center gap-1.5 font-semibold text-amber-900">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                        <span>Rasterization Trade-off Warning</span>
                      </div>
                      <p className="leading-relaxed">
                        Each page will be converted into a compressed JPEG image.{' '}
                        <strong>
                          Selectable text, clickable links, form fields, and crisp vector details will be lost.
                        </strong>{' '}
                        Use this only for scanned or photo-heavy PDFs.
                      </p>
                    </div>
                  )}

                  {(pdfMode === 'raster' || pdfPreset !== 'low') && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <Label>Embedded Image Quality</Label>
                        <span className="font-mono text-xs font-semibold tabular-nums">
                          {pdfImageQuality}%
                        </span>
                      </div>
                      <Slider
                        min={30}
                        max={95}
                        step={5}
                        value={[pdfImageQuality]}
                        onValueChange={([val]) => setPdfImageQuality(val)}
                      />
                    </div>
                  )}

                  {pdfMode === 'raster' && (
                    <div className="space-y-2">
                      <Label htmlFor="pdf-dpi-select">Page Resolution (DPI)</Label>
                      <Select
                        value={String(pdfDpi)}
                        onValueChange={(v) => setPdfDpi(Number(v))}
                      >
                        <SelectTrigger id="pdf-dpi-select">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="72">72 DPI (Screen / Smallest size)</SelectItem>
                          <SelectItem value="96">96 DPI (Compact reading)</SelectItem>
                          <SelectItem value="120">120 DPI (Balanced)</SelectItem>
                          <SelectItem value="150">150 DPI (Sharp print/tablet)</SelectItem>
                          <SelectItem value="200">200 DPI (High detail)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="rounded-md border border-border bg-secondary/50 p-3 text-xs text-muted-foreground space-y-1">
                    <div className="flex items-center gap-1.5 font-medium text-foreground">
                      <Info className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span>About PDF Compression</span>
                    </div>
                    <p className="leading-relaxed">
                      Non-raster mode strips unused objects, enables compressed object streams, and downsamples embedded JPEG images while keeping text selectable. Already-optimized text PDFs may not shrink further—FileForge always reports exact output sizes honestly.
                    </p>
                  </div>
                </TabsContent>
              </Tabs>

              <Button
                className="w-full"
                onClick={runCompression}
                disabled={items.length === 0 || batchState === 'processing'}
              >
                <Play className="h-4 w-4" />
                <span>
                  {batchState === 'processing'
                    ? 'Compressing...'
                    : `Compress ${items.length > 0 ? items.length : ''} File${items.length === 1 ? '' : 's'}`}
                </span>
              </Button>

              {completedItems.length > 0 && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleDownloadZip}
                  disabled={zipLoading}
                >
                  <Archive className="h-4 w-4" />
                  <span>Download All as ZIP ({completedItems.length})</span>
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Before / After Image Preview Modal */}
      <Dialog
        open={Boolean(previewItem)}
        onOpenChange={(open) => {
          if (!open) setPreviewItemId(null)
        }}
      >
        <DialogContent className="max-w-4xl">
          {previewItem && (
            <>
              <DialogHeader>
                <DialogTitle className="truncate pr-6">{previewItem.file.name}</DialogTitle>
                <DialogDescription>
                  Visual comparison before and after local browser compression.
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
                {/* Before */}
                <div className="space-y-2 rounded-lg border border-border p-3 bg-secondary/20">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-foreground">Original</span>
                    <span className="font-mono text-muted-foreground tabular-nums">
                      {formatFileSize(previewItem.file.size)}
                      {previewItem.originalDimensions
                        ? ` · ${previewItem.originalDimensions.width}×${previewItem.originalDimensions.height}`
                        : ''}
                    </span>
                  </div>
                  <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded border border-border bg-card">
                    {previewItem.previewUrl && (
                      <img
                        src={previewItem.previewUrl}
                        alt="Original preview"
                        className="max-h-full max-w-full object-contain"
                      />
                    )}
                  </div>
                </div>

                {/* After */}
                <div className="space-y-2 rounded-lg border border-border p-3 bg-secondary/20">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-foreground">Compressed Output</span>
                    {typeof previewItem.outputSize === 'number' ? (
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-foreground font-medium tabular-nums">
                          {formatFileSize(previewItem.outputSize)}
                          {previewItem.outputDimensions
                            ? ` · ${previewItem.outputDimensions.width}×${previewItem.outputDimensions.height}`
                            : ''}
                        </span>
                        {previewItem.outputSize < previewItem.file.size ? (
                          <Badge variant="success" className="font-mono text-[10px]">
                            -{calculateSavingsPercent(previewItem.file.size, previewItem.outputSize)}%
                          </Badge>
                        ) : (
                          <Badge variant="warning" className="text-[10px]">
                            Already optimal
                          </Badge>
                        )}
                      </div>
                    ) : (
                      <span className="text-muted-foreground">Not compressed yet</span>
                    )}
                  </div>
                  <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded border border-border bg-card">
                    {previewItem.compressedPreviewUrl ? (
                      <img
                        src={previewItem.compressedPreviewUrl}
                        alt="Compressed preview"
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <p className="text-xs text-muted-foreground px-4 text-center">
                        Click &ldquo;Compress&rdquo; to generate the optimized preview.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {previewItem.outputBlob && (
                <div className="flex justify-end gap-2 pt-2">
                  <DownloadButton
                    blob={previewItem.outputBlob}
                    filename={previewItem.outputFilename ?? previewItem.file.name}
                    label="Download Compressed Image"
                    showSize
                  />
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={clearConfirmOpen}
        onOpenChange={setClearConfirmOpen}
        title="Clear all queued files?"
        description="This will remove all uploaded files and their compressed outputs from the current workspace."
        confirmLabel="Clear All"
        onConfirm={clearAll}
      />
    </div>
  )
}
