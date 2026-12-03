import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowLeftRight,
  Image as ImageIcon,
  FileText,
  Presentation,
  FileImage,
  FileCode2,
  Archive,
  Play,
  Info,
  Sliders,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { UploadDropzone } from '@/components/shared/UploadDropzone'
import { FileList } from '@/components/shared/FileList'
import { FileCard } from '@/components/shared/FileCard'
import { ProcessingStatus, type ProcessingState } from '@/components/shared/ProcessingStatus'
import { EmptyState } from '@/components/shared/EmptyState'
import { ErrorState } from '@/components/shared/ErrorState'
import { ConfirmationDialog } from '@/components/shared/ConfirmationDialog'
import { createZipArchive } from '@/lib/zip'
import { generateId, getFileExtension, triggerBlobDownload } from '@/lib/format'
import {
  convertDocxToPdf,
  convertImageFormats,
  convertImagesToPdf,
  convertPdfToImages,
  convertPdfToText,
  convertPptxToPdf,
  convertTextToPdf,
  type ConvertModeId,
  type ConvertedOutputItem,
  type ImageToPdfOptions,
  type TextPdfDirection,
} from '@/lib/converter'
import { cn } from '@/lib/utils'

interface QueuedInputFile {
  id: string
  file: File
  previewUrl?: string
  fileType: 'image' | 'pdf' | 'document' | 'presentation' | 'text'
}

interface ModeDefinition {
  id: ConvertModeId
  title: string
  subtitle: string
  badge: string
  icon: React.ComponentType<{ className?: string }>
  multiple: boolean
  accept: string
  acceptedExtensions: string[]
  dropTitle: string
  dropDescription: string
  dropHelper: string
}

const MODES: ModeDefinition[] = [
  {
    id: 'img-to-pdf',
    title: 'Gambar ke PDF',
    subtitle: 'JPG, PNG, WebP ke PDF',
    badge: 'IMG → PDF',
    icon: ImageIcon,
    multiple: true,
    accept: '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp',
    acceptedExtensions: ['jpg', 'jpeg', 'png', 'webp'],
    dropTitle: 'Tarik & lepas gambar di sini untuk diubah ke PDF',
    dropDescription: 'Unggah satu atau banyak gambar (JPG, PNG, WebP) lalu atur urutan halaman.',
    dropHelper: 'DIDUKUNG: JPG · JPEG · PNG · WEBP',
  },
  {
    id: 'docx-to-pdf',
    title: 'Word ke PDF',
    subtitle: 'Dokumen .docx ke PDF',
    badge: 'DOCX → PDF',
    icon: FileText,
    multiple: true,
    accept: '.docx,.doc,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    acceptedExtensions: ['docx', 'doc'],
    dropTitle: 'Tarik & lepas file Word (.docx) di sini',
    dropDescription: 'Konversi dokumen .docx lokal di browser dengan teks, tabel, dan gambar.',
    dropHelper: 'DIDUKUNG: DOCX',
  },
  {
    id: 'pptx-to-pdf',
    title: 'PowerPoint ke PDF',
    subtitle: 'Presentasi .pptx ke PDF',
    badge: 'PPTX → PDF',
    icon: Presentation,
    multiple: true,
    accept: '.pptx,.ppt,application/vnd.openxmlformats-officedocument.presentationml.presentation',
    acceptedExtensions: ['pptx', 'ppt'],
    dropTitle: 'Tarik & lepas presentasi PowerPoint (.pptx) di sini',
    dropDescription: 'Konversi slide .pptx ke halaman PDF dengan rasio dan posisi elemen.',
    dropHelper: 'DIDUKUNG: PPTX',
  },
  {
    id: 'pdf-to-img',
    title: 'PDF ke Gambar',
    subtitle: 'Ekspor halaman PDF ke JPG/PNG/WebP',
    badge: 'PDF → IMG',
    icon: FileImage,
    multiple: false,
    accept: '.pdf,application/pdf',
    acceptedExtensions: ['pdf'],
    dropTitle: 'Tarik & lepas file PDF di sini untuk dirender ke gambar',
    dropDescription: 'Pilih format gambar, DPI resolusi, dan rentang halaman opsional.',
    dropHelper: 'DIDUKUNG: PDF',
  },
  {
    id: 'img-format',
    title: 'Ubah Format Gambar',
    subtitle: 'JPG, PNG, WebP saling konversi',
    badge: 'JPG ↔ PNG ↔ WEBP',
    icon: ArrowLeftRight,
    multiple: true,
    accept: '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp',
    acceptedExtensions: ['jpg', 'jpeg', 'png', 'webp'],
    dropTitle: 'Tarik & lepas gambar di sini untuk ubah format',
    dropDescription: 'Konversi batch antar format JPG, PNG, dan WebP secara lokal.',
    dropHelper: 'DIDUKUNG: JPG · JPEG · PNG · WEBP',
  },
  {
    id: 'text-pdf',
    title: 'Teks / MD ke PDF',
    subtitle: 'TXT / Markdown ke PDF atau ekstrak teks',
    badge: 'TXT / MD ↔ PDF',
    icon: FileCode2,
    multiple: true,
    accept: '.txt,.md,.markdown,.pdf,text/plain,text/markdown,application/pdf',
    acceptedExtensions: ['txt', 'md', 'markdown', 'pdf'],
    dropTitle: 'Tarik & lepas file .txt / .md atau .pdf di sini',
    dropDescription: 'Buat PDF dari catatan/Markdown, atau ekstrak teks dari PDF.',
    dropHelper: 'DIDUKUNG: TXT · MD · PDF',
  },
]

function detectCardFileType(file: File): QueuedInputFile['fileType'] {
  const ext = getFileExtension(file.name)
  if (ext === 'pdf') return 'pdf'
  if (ext === 'docx' || ext === 'doc') return 'document'
  if (ext === 'pptx' || ext === 'ppt') return 'presentation'
  if (ext === 'txt' || ext === 'md' || ext === 'markdown') return 'text'
  return 'image'
}

export const ConvertPage: React.FC = () => {
  const [mode, setMode] = useState<ConvertModeId>('img-to-pdf')
  const [inputs, setInputs] = useState<QueuedInputFile[]>([])
  const [outputs, setOutputs] = useState<ConvertedOutputItem[]>([])
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [clearOpen, setClearOpen] = useState(false)

  const [statusState, setStatusState] = useState<ProcessingState>('idle')
  const [statusMessage, setStatusMessage] = useState<string>('')
  const [statusProgress, setStatusProgress] = useState<number>(0)
  const [zipLoading, setZipLoading] = useState(false)

  // Mode 1: Image -> PDF options
  const [imgPdfPageSize, setImgPdfPageSize] = useState<ImageToPdfOptions['pageSize']>('a4')
  const [imgPdfOrientation, setImgPdfOrientation] =
    useState<ImageToPdfOptions['orientation']>('auto')
  const [imgPdfMargin, setImgPdfMargin] = useState<ImageToPdfOptions['margin']>('small')
  const [imgPdfCombine, setImgPdfCombine] = useState<boolean>(true)

  // Mode 4: PDF -> Image options
  const [pdfImgFormat, setPdfImgFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>(
    'image/png'
  )
  const [pdfImgDpi, setPdfImgDpi] = useState<number>(150)
  const [pdfImgQuality, setPdfImgQuality] = useState<number>(90)
  const [pdfImgRange, setPdfImgRange] = useState<string>('')

  // Mode 5: Image Format options
  const [targetImgFormat, setTargetImgFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>(
    'image/webp'
  )
  const [targetImgQuality, setTargetImgQuality] = useState<number>(90)

  // Mode 6: Text / MD <-> PDF direction
  const [textDirection, setTextDirection] = useState<TextPdfDirection>('text-to-pdf')

  const urlsToRevokeRef = useRef<string[]>([])

  useEffect(() => {
    return () => {
      for (const u of urlsToRevokeRef.current) {
        URL.revokeObjectURL(u)
      }
    }
  }, [])

  const activeModeDef = MODES.find((m) => m.id === mode) ?? MODES[0]

  const switchMode = (nextMode: ConvertModeId) => {
    if (nextMode === mode) return
    setMode(nextMode)
    setInputs([])
    setOutputs([])
    setErrorMsg(null)
    setStatusState('idle')
    setStatusMessage('')
    setStatusProgress(0)
  }

  const handleFilesSelected = (files: File[]) => {
    setErrorMsg(null)
    setOutputs([])
    if (statusState === 'success' || statusState === 'error') {
      setStatusState('idle')
      setStatusMessage('')
    }

    // Validate direction mismatch in text-pdf mode
    if (mode === 'text-pdf') {
      const invalidForDirection: string[] = []
      const validFiles: File[] = []
      for (const f of files) {
        const ext = getFileExtension(f.name)
        if (textDirection === 'text-to-pdf' && ext === 'pdf') {
          invalidForDirection.push(f.name)
        } else if (textDirection === 'pdf-to-text' && ext !== 'pdf') {
          invalidForDirection.push(f.name)
        } else {
          validFiles.push(f)
        }
      }
      if (invalidForDirection.length > 0) {
        setErrorMsg(
          textDirection === 'text-to-pdf'
            ? `Mode aktif adalah Teks/MD ke PDF. Ganti arah ke "PDF ke Teks" untuk memproses ${invalidForDirection.join(', ')}.`
            : `Mode aktif adalah PDF ke Teks. Pilih file .pdf atau ubah arah ke "Teks/MD ke PDF".`
        )
      }
      if (validFiles.length === 0) return
      files = validFiles
    }

    const mapped: QueuedInputFile[] = files.map((file) => {
      const fType = detectCardFileType(file)
      let previewUrl: string | undefined
      if (fType === 'image') {
        previewUrl = URL.createObjectURL(file)
        urlsToRevokeRef.current.push(previewUrl)
      }
      return {
        id: generateId(),
        file,
        previewUrl,
        fileType: fType,
      }
    })

    if (activeModeDef.multiple) {
      setInputs((prev) => [...prev, ...mapped])
    } else {
      setInputs([mapped[0]])
    }
  }

  const moveInput = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || toIdx < 0 || toIdx >= inputs.length) return
    setOutputs([])
    setInputs((prev) => {
      const next = [...prev]
      const [moved] = next.splice(fromIdx, 1)
      next.splice(toIdx, 0, moved)
      return next
    })
  }

  const removeInput = (id: string) => {
    setInputs((prev) => prev.filter((item) => item.id !== id))
    setOutputs([])
  }

  const clearAll = () => {
    setInputs([])
    setOutputs([])
    setErrorMsg(null)
    setStatusState('idle')
    setStatusMessage('')
    setStatusProgress(0)
  }

  const runConversion = async () => {
    if (inputs.length === 0) return
    setErrorMsg(null)
    setOutputs([])
    setStatusState('processing')
    setStatusProgress(5)
    setStatusMessage('Memulai konversi di browser...')

    try {
      let generated: ConvertedOutputItem[] = []

      if (mode === 'img-to-pdf') {
        setStatusMessage('Menyusun gambar ke dokumen PDF...')
        generated = await convertImagesToPdf(
          inputs.map((i) => i.file),
          {
            pageSize: imgPdfPageSize,
            orientation: imgPdfOrientation,
            margin: imgPdfMargin,
            combineIntoSinglePdf: imgPdfCombine,
          },
          (p) => setStatusProgress(p)
        )
      } else if (mode === 'docx-to-pdf') {
        for (let i = 0; i < inputs.length; i++) {
          const item = inputs[i]
          setStatusMessage(`Mengonversi dokumen Word (${i + 1}/${inputs.length}): ${item.file.name}`)
          const out = await convertDocxToPdf(item.file, (p) =>
            setStatusProgress(Math.round(((i + p / 100) / inputs.length) * 100))
          )
          generated.push(out)
        }
      } else if (mode === 'pptx-to-pdf') {
        for (let i = 0; i < inputs.length; i++) {
          const item = inputs[i]
          setStatusMessage(
            `Mengonversi presentasi PowerPoint (${i + 1}/${inputs.length}): ${item.file.name}`
          )
          const out = await convertPptxToPdf(item.file, (p) =>
            setStatusProgress(Math.round(((i + p / 100) / inputs.length) * 100))
          )
          generated.push(out)
        }
      } else if (mode === 'pdf-to-img') {
        setStatusMessage(`Merender halaman PDF menjadi gambar...`)
        generated = await convertPdfToImages(
          inputs[0].file,
          {
            format: pdfImgFormat,
            dpi: pdfImgDpi,
            quality: pdfImgQuality,
            pageRange: pdfImgRange,
          },
          (p) => setStatusProgress(p)
        )
      } else if (mode === 'img-format') {
        setStatusMessage('Mengubah format gambar...')
        generated = await convertImageFormats(
          inputs.map((i) => i.file),
          {
            targetFormat: targetImgFormat,
            quality: targetImgQuality,
          },
          (p) => setStatusProgress(p)
        )
      } else if (mode === 'text-pdf') {
        for (let i = 0; i < inputs.length; i++) {
          const item = inputs[i]
          setStatusMessage(
            textDirection === 'text-to-pdf'
              ? `Membuat PDF dari teks (${i + 1}/${inputs.length}): ${item.file.name}`
              : `Mengekstrak teks dari PDF (${i + 1}/${inputs.length}): ${item.file.name}`
          )
          const out =
            textDirection === 'text-to-pdf'
              ? await convertTextToPdf(item.file, (p) =>
                  setStatusProgress(Math.round(((i + p / 100) / inputs.length) * 100))
                )
              : await convertPdfToText(item.file, (p) =>
                  setStatusProgress(Math.round(((i + p / 100) / inputs.length) * 100))
                )
          generated.push(out)
        }
      }

      for (const out of generated) {
        if (out.previewUrl) {
          urlsToRevokeRef.current.push(out.previewUrl)
        }
      }

      setOutputs(generated)
      setStatusState('success')
      setStatusMessage(
        `Konversi selesai! Dihasilkan ${generated.length} file siap unduh.`
      )
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengonversi file.'
      setStatusState('error')
      setStatusMessage('')
      setErrorMsg(msg)
    }
  }

  const handleDownloadZip = async () => {
    if (outputs.length === 0) return
    setZipLoading(true)
    try {
      const zipBlob = await createZipArchive(
        outputs.map((o) => ({ filename: o.filename, blob: o.blob }))
      )
      triggerBlobDownload(zipBlob, `fileforge_converted_${mode}.zip`)
    } finally {
      setZipLoading(false)
    }
  }

  const effectiveAccept =
    mode === 'text-pdf'
      ? textDirection === 'text-to-pdf'
        ? '.txt,.md,.markdown,text/plain,text/markdown'
        : '.pdf,application/pdf'
      : activeModeDef.accept

  const effectiveAllowedExts =
    mode === 'text-pdf'
      ? textDirection === 'text-to-pdf'
        ? ['txt', 'md', 'markdown']
        : ['pdf']
      : activeModeDef.acceptedExtensions

  return (
    <div className="container py-8 md:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-primary">
            <ArrowLeftRight className="h-3.5 w-3.5" />
            <span>Konverter Format File</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Ubah Format File
          </h1>
          <p className="text-sm text-muted-foreground">
            Konversi gambar, Word (.docx), PowerPoint (.pptx), PDF, dan teks secara lokal di browser tanpa upload server.
          </p>
        </div>

        {outputs.length > 1 && (
          <Button onClick={handleDownloadZip} disabled={zipLoading} variant="outline">
            <Archive className="h-4 w-4" />
            <span>{zipLoading ? 'Membuat ZIP...' : `Unduh Semua ZIP (${outputs.length})`}</span>
          </Button>
        )}
      </div>

      {/* Mode Selector Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {MODES.map((m) => {
          const Icon = m.icon
          const isActive = m.id === mode
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => switchMode(m.id)}
              className={cn(
                'flex flex-col items-start justify-between rounded-lg border p-3.5 text-left transition-all',
                isActive
                  ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                  : 'border-border bg-card hover:border-foreground/30 hover:bg-secondary/30'
              )}
            >
              <div className="flex w-full items-center justify-between gap-1 mb-2.5">
                <div
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-md border',
                    isActive
                      ? 'border-primary/30 bg-primary text-primary-foreground'
                      : 'border-border bg-secondary/70 text-foreground'
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <span className="font-mono text-[10px] font-semibold text-muted-foreground">
                  {m.badge}
                </span>
              </div>
              <div>
                <p className="text-xs sm:text-sm font-semibold text-foreground leading-snug">
                  {m.title}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground line-clamp-2">
                  {m.subtitle}
                </p>
              </div>
            </button>
          )
        })}
      </div>

      {errorMsg && (
        <ErrorState
          title="Gagal Mengonversi File"
          message={errorMsg}
          onDismiss={() => setErrorMsg(null)}
        />
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Left Column: Upload + Input Queue + Output List */}
        <div className="lg:col-span-8 space-y-6">
          <UploadDropzone
            onFilesSelected={handleFilesSelected}
            accept={effectiveAccept}
            acceptedExtensions={effectiveAllowedExts}
            multiple={activeModeDef.multiple}
            compact={inputs.length > 0}
            title={
              inputs.length > 0 && activeModeDef.multiple
                ? 'Tambah file lainnya ke antrean konversi'
                : mode === 'text-pdf' && textDirection === 'pdf-to-text'
                ? 'Tarik & lepas file PDF untuk diekstrak menjadi teks (.txt)'
                : activeModeDef.dropTitle
            }
            description={activeModeDef.dropDescription}
            helperText={
              mode === 'text-pdf'
                ? textDirection === 'text-to-pdf'
                  ? 'DIDUKUNG: TXT · MD'
                  : 'DIDUKUNG: PDF'
                : activeModeDef.dropHelper
            }
            onValidationError={(msg) => setErrorMsg(msg)}
          />

          <ProcessingStatus
            state={statusState}
            message={statusMessage}
            progress={statusProgress}
          />

          {outputs.length > 0 && (
            <Card className="border-emerald-200 bg-emerald-50/30">
              <CardContent className="p-5">
                <FileList
                  count={outputs.length}
                  title="Hasil Konversi"
                  subtitle="Unduh file hasil konversi satu per satu atau gabungkan semua ke arsip ZIP."
                  headerActions={
                    outputs.length > 1 ? (
                      <Button size="sm" onClick={handleDownloadZip} disabled={zipLoading}>
                        <Archive className="h-3.5 w-3.5" />
                        <span>
                          {zipLoading ? 'Membuat ZIP...' : `Unduh Semua ZIP (${outputs.length})`}
                        </span>
                      </Button>
                    ) : undefined
                  }
                >
                  {outputs.map((out) => (
                    <FileCard
                      key={out.id}
                      id={out.id}
                      name={out.filename}
                      originalSize={out.blob.size}
                      outputBlob={out.blob}
                      outputFilename={out.filename}
                      thumbnailUrl={out.previewUrl}
                      fileType={out.fileType}
                      metaText={out.metaText}
                    />
                  ))}
                </FileList>
              </CardContent>
            </Card>
          )}

          {inputs.length === 0 ? (
            <EmptyState
              icon={ArrowLeftRight}
              title="Belum ada file yang dipilih"
              description={`Unggah file untuk mode "${activeModeDef.title}" di atas, sesuaikan pengaturan di sebelah kanan, lalu klik Konversi Sekarang.`}
            />
          ) : (
            <FileList
              count={inputs.length}
              title="File Sumber"
              subtitle={
                mode === 'img-to-pdf'
                  ? 'Geser kartu atau gunakan panah untuk mengatur urutan halaman di PDF.'
                  : 'Daftar file siap dikonversi.'
              }
              onClearAll={() => setClearOpen(true)}
              headerActions={
                <Button
                  size="sm"
                  onClick={runConversion}
                  disabled={statusState === 'processing'}
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Konversi Sekarang</span>
                </Button>
              }
            >
              {inputs.map((item, idx) => (
                <FileCard
                  key={item.id}
                  id={item.id}
                  index={idx}
                  totalCount={inputs.length}
                  name={item.file.name}
                  originalSize={item.file.size}
                  thumbnailUrl={item.previewUrl}
                  fileType={item.fileType}
                  metaText={getFileExtension(item.file.name).toUpperCase()}
                  reorderable={mode === 'img-to-pdf' && inputs.length > 1}
                  isDragging={dragIndex === idx}
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault()
                    if (dragIndex !== null && dragIndex !== idx) {
                      moveInput(dragIndex, idx)
                    }
                    setDragIndex(null)
                  }}
                  onDragEnd={() => setDragIndex(null)}
                  onMoveUp={() => moveInput(idx, idx - 1)}
                  onMoveDown={() => moveInput(idx, idx + 1)}
                  onRemove={() => removeInput(item.id)}
                />
              ))}
            </FileList>
          )}
        </div>

        {/* Right Column: Contextual Options */}
        <div className="lg:col-span-4 space-y-5">
          <Card>
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-primary" />
                <CardTitle className="text-base">Pengaturan {activeModeDef.title}</CardTitle>
              </div>
              <CardDescription>{activeModeDef.subtitle}</CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              {mode === 'img-to-pdf' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="img-pdf-size">Ukuran Halaman</Label>
                    <Select
                      value={imgPdfPageSize}
                      onValueChange={(v) => setImgPdfPageSize(v as ImageToPdfOptions['pageSize'])}
                    >
                      <SelectTrigger id="img-pdf-size">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="a4">A4 (Standar Dokumen)</SelectItem>
                        <SelectItem value="letter">Letter (US)</SelectItem>
                        <SelectItem value="fit">Sesuai Ukuran Gambar</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {imgPdfPageSize !== 'fit' && (
                    <div className="space-y-2">
                      <Label htmlFor="img-pdf-orient">Orientasi Halaman</Label>
                      <Select
                        value={imgPdfOrientation}
                        onValueChange={(v) =>
                          setImgPdfOrientation(v as ImageToPdfOptions['orientation'])
                        }
                      >
                        <SelectTrigger id="img-pdf-orient">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="auto">Otomatis (Ikuti Gambar)</SelectItem>
                          <SelectItem value="portrait">Portrait (Tegak)</SelectItem>
                          <SelectItem value="landscape">Landscape (Mendatar)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="img-pdf-margin">Margin Halaman</Label>
                    <Select
                      value={imgPdfMargin}
                      onValueChange={(v) => setImgPdfMargin(v as ImageToPdfOptions['margin'])}
                    >
                      <SelectTrigger id="img-pdf-margin">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Tanpa Margin (Penuh)</SelectItem>
                        <SelectItem value="small">Kecil (24 pt)</SelectItem>
                        <SelectItem value="medium">Sedang (48 pt)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center justify-between rounded-md border border-border p-3">
                    <div className="space-y-0.5 pr-2">
                      <Label htmlFor="combine-img-pdf">Gabung jadi 1 PDF</Label>
                      <p className="text-[11px] text-muted-foreground">
                        Matikan untuk mengekspor setiap gambar menjadi PDF terpisah.
                      </p>
                    </div>
                    <Switch
                      id="combine-img-pdf"
                      checked={imgPdfCombine}
                      onCheckedChange={setImgPdfCombine}
                    />
                  </div>
                </>
              )}

              {mode === 'docx-to-pdf' && (
                <div className="rounded-md border border-border bg-secondary/40 p-3.5 text-xs text-muted-foreground space-y-2">
                  <div className="flex items-center gap-1.5 font-semibold text-foreground">
                    <Info className="h-4 w-4 text-primary shrink-0" />
                    <span>Konverter Word (.docx) Client-Side</span>
                  </div>
                  <p className="leading-relaxed">
                    FileForge membaca struktur OpenXML <code className="font-mono text-[11px] text-foreground">.docx</code> langsung di browser dan menyusunnya ke halaman A4 PDF—termasuk judul, paragraf, daftar poin, tabel, dan gambar tertanam.
                  </p>
                  <p className="leading-relaxed">
                    Catatan: Font khusus, SmartArt, atau tata letak Word yang sangat kompleks dapat tampil sedikit berbeda dibandingkan Microsoft Word desktop. Format <code className="font-mono text-[11px]">.doc</code> lama perlu disimpan ulang sebagai <code className="font-mono text-[11px]">.docx</code>.
                  </p>
                </div>
              )}

              {mode === 'pptx-to-pdf' && (
                <div className="rounded-md border border-border bg-secondary/40 p-3.5 text-xs text-muted-foreground space-y-2">
                  <div className="flex items-center gap-1.5 font-semibold text-foreground">
                    <Info className="h-4 w-4 text-primary shrink-0" />
                    <span>Konverter PowerPoint (.pptx) Client-Side</span>
                  </div>
                  <p className="leading-relaxed">
                    Membaca dimensi slide, warna latar, kotak teks, gambar, dan tabel dari file <code className="font-mono text-[11px] text-foreground">.pptx</code> lalu mengekspornya ke PDF sesuai rasio slide asli.
                  </p>
                  <p className="leading-relaxed">
                    Catatan: Animasi, grafik chart/SmartArt kompleks, serta efek tema master tingkat lanjut tidak dirender secara penuh di browser. Format <code className="font-mono text-[11px]">.ppt</code> lama perlu disimpan ulang sebagai <code className="font-mono text-[11px]">.pptx</code>.
                  </p>
                </div>
              )}

              {mode === 'pdf-to-img' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="pdf-img-format">Format Gambar Output</Label>
                    <Select
                      value={pdfImgFormat}
                      onValueChange={(v) =>
                        setPdfImgFormat(v as 'image/jpeg' | 'image/png' | 'image/webp')
                      }
                    >
                      <SelectTrigger id="pdf-img-format">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="image/png">PNG (.png — Tajam / Lossless)</SelectItem>
                        <SelectItem value="image/jpeg">JPG (.jpg — Ukuran Ringkas)</SelectItem>
                        <SelectItem value="image/webp">WebP (.webp — Modern & Efisien)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="pdf-img-dpi">Resolusi Render (DPI)</Label>
                    <Select
                      value={String(pdfImgDpi)}
                      onValueChange={(v) => setPdfImgDpi(Number(v))}
                    >
                      <SelectTrigger id="pdf-img-dpi">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="100">100 DPI (Pratinjau cepat)</SelectItem>
                        <SelectItem value="150">150 DPI (Standar tajam)</SelectItem>
                        <SelectItem value="200">200 DPI (Detail tinggi)</SelectItem>
                        <SelectItem value="300">300 DPI (Kualitas cetak)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {pdfImgFormat !== 'image/png' && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <Label>Kualitas Gambar</Label>
                        <span className="font-mono text-xs font-semibold tabular-nums">
                          {pdfImgQuality}%
                        </span>
                      </div>
                      <Slider
                        min={50}
                        max={100}
                        step={5}
                        value={[pdfImgQuality]}
                        onValueChange={([val]) => setPdfImgQuality(val)}
                      />
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="pdf-img-range">Rentang Halaman (Opsional)</Label>
                    <Input
                      id="pdf-img-range"
                      placeholder="contoh: 1-3, 5 (kosong = semua)"
                      value={pdfImgRange}
                      onChange={(e) => setPdfImgRange(e.target.value)}
                    />
                  </div>
                </>
              )}

              {mode === 'img-format' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="target-img-fmt">Format Tujuan</Label>
                    <Select
                      value={targetImgFormat}
                      onValueChange={(v) =>
                        setTargetImgFormat(v as 'image/jpeg' | 'image/png' | 'image/webp')
                      }
                    >
                      <SelectTrigger id="target-img-fmt">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="image/jpeg">JPEG (.jpg)</SelectItem>
                        <SelectItem value="image/png">PNG (.png)</SelectItem>
                        <SelectItem value="image/webp">WebP (.webp)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {targetImgFormat !== 'image/png' && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <Label>Kualitas Output</Label>
                        <span className="font-mono text-xs font-semibold tabular-nums">
                          {targetImgQuality}%
                        </span>
                      </div>
                      <Slider
                        min={30}
                        max={100}
                        step={1}
                        value={[targetImgQuality]}
                        onValueChange={([val]) => setTargetImgQuality(val)}
                      />
                    </div>
                  )}
                </>
              )}

              {mode === 'text-pdf' && (
                <div className="space-y-3">
                  <Label>Arah Konversi</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={textDirection === 'text-to-pdf' ? 'default' : 'outline'}
                      onClick={() => {
                        setTextDirection('text-to-pdf')
                        setInputs([])
                        setOutputs([])
                        setErrorMsg(null)
                      }}
                    >
                      Teks / MD → PDF
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={textDirection === 'pdf-to-text' ? 'default' : 'outline'}
                      onClick={() => {
                        setTextDirection('pdf-to-text')
                        setInputs([])
                        setOutputs([])
                        setErrorMsg(null)
                      }}
                    >
                      PDF → Teks (.txt)
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {textDirection === 'text-to-pdf'
                      ? 'Mengubah file .txt atau Markdown (.md) menjadi PDF A4 rapi lengkap dengan heading, daftar poin, dan blok kode.'
                      : 'Mengekstrak seluruh teks yang dapat dibaca dari dokumen PDF menjadi file teks polos (.txt).'}
                  </p>
                </div>
              )}

              <Button
                className="w-full"
                onClick={runConversion}
                disabled={inputs.length === 0 || statusState === 'processing'}
              >
                <Play className="h-4 w-4" />
                <span>
                  {statusState === 'processing' ? 'Mengonversi...' : 'Konversi Sekarang'}
                </span>
              </Button>

              {outputs.length > 1 && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleDownloadZip}
                  disabled={zipLoading}
                >
                  <Archive className="h-4 w-4" />
                  <span>Unduh Semua sebagai ZIP ({outputs.length})</span>
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmationDialog
        open={clearOpen}
        onOpenChange={setClearOpen}
        title="Hapus semua file sumber?"
        description="Tindakan ini akan menghapus seluruh file dari antrean konversi saat ini."
        confirmLabel="Hapus Semua"
        onConfirm={clearAll}
      />
    </div>
  )
}
