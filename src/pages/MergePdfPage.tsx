import React, { useState } from 'react'
import { Combine, FileCheck, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { UploadDropzone } from '@/components/shared/UploadDropzone'
import { FileList } from '@/components/shared/FileList'
import { FileCard } from '@/components/shared/FileCard'
import { ProcessingStatus, type ProcessingState } from '@/components/shared/ProcessingStatus'
import { EmptyState } from '@/components/shared/EmptyState'
import { ErrorState } from '@/components/shared/ErrorState'
import { ConfirmationDialog } from '@/components/shared/ConfirmationDialog'
import { DownloadButton } from '@/components/shared/DownloadButton'
import { formatPdfError, inspectPdfFile } from '@/lib/pdfjs'
import { mergePdfFiles } from '@/lib/pdf-merge'
import { formatFileSize, generateId } from '@/lib/format'

interface MergeDocItem {
  id: string
  file: File
  pageCount?: number
  thumbnailUrl?: string
  dimensions?: { width: number; height: number }
  status: 'idle' | 'processing' | 'done' | 'error'
  errorMessage?: string
}

const EXPORT_FILENAME = 'fileforge_merged_document.pdf'

export const MergePdfPage: React.FC = () => {
  const [docs, setDocs] = useState<MergeDocItem[]>([])
  const [errorBanner, setErrorBanner] = useState<string | null>(null)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [previewDocId, setPreviewDocId] = useState<string | null>(null)
  const [clearOpen, setClearOpen] = useState(false)

  const [mergeState, setMergeState] = useState<ProcessingState>('idle')
  const [mergeMessage, setMergeMessage] = useState<string>('')
  const [mergeProgress, setMergeProgress] = useState<number>(0)
  const [mergedOutput, setMergedOutput] = useState<{
    blob: Blob
    totalPages: number
  } | null>(null)

  const invalidateMergedResult = () => {
    setMergedOutput(null)
    if (mergeState === 'success') {
      setMergeState('idle')
      setMergeMessage('')
    }
  }

  const handleFilesSelected = async (files: File[]) => {
    setErrorBanner(null)
    invalidateMergedResult()

    const placeholders: MergeDocItem[] = files.map((file) => ({
      id: generateId(),
      file,
      status: 'processing',
    }))

    setDocs((prev) => [...prev, ...placeholders])

    for (const item of placeholders) {
      try {
        const summary = await inspectPdfFile(item.file)
        setDocs((prev) =>
          prev.map((d) =>
            d.id === item.id
              ? {
                  ...d,
                  status: 'idle',
                  pageCount: summary.pageCount,
                  thumbnailUrl: summary.firstPageThumbnail,
                  dimensions: summary.pageDimensions,
                }
              : d
          )
        )
      } catch (err) {
        const readable = formatPdfError(err, item.file.name)
        setDocs((prev) =>
          prev.map((d) =>
            d.id === item.id
              ? {
                  ...d,
                  status: 'error',
                  errorMessage: readable,
                }
              : d
          )
        )
      }
    }
  }

  const moveDoc = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || toIdx < 0 || toIdx >= docs.length) return
    invalidateMergedResult()
    setDocs((prev) => {
      const next = [...prev]
      const [moved] = next.splice(fromIdx, 1)
      next.splice(toIdx, 0, moved)
      return next
    })
  }

  const removeDoc = (id: string) => {
    invalidateMergedResult()
    setDocs((prev) => prev.filter((d) => d.id !== id))
    if (previewDocId === id) setPreviewDocId(null)
  }

  const clearAll = () => {
    setDocs([])
    setMergedOutput(null)
    setMergeState('idle')
    setMergeMessage('')
    setErrorBanner(null)
  }

  const handleMerge = async () => {
    setErrorBanner(null)
    const invalidDocs = docs.filter((d) => d.status === 'error')
    if (invalidDocs.length > 0) {
      setErrorBanner(
        `Harap hapus file PDF yang rusak atau dilindungi kata sandi (${invalidDocs
          .map((d) => d.file.name)
          .join(', ')}) sebelum menggabungkan.`
      )
      return
    }

    if (docs.length < 2) {
      setErrorBanner('Unggah minimal 2 dokumen PDF untuk digabungkan.')
      return
    }

    setMergeState('processing')
    setMergeProgress(5)
    setMergeMessage('Memulai penggabungan PDF...')

    try {
      const result = await mergePdfFiles(
        docs.map((d) => d.file),
        (pct, currentFile) => {
          setMergeProgress(pct)
          if (currentFile) {
            setMergeMessage(`Memproses: ${currentFile}`)
          }
        }
      )

      setMergedOutput({
        blob: result.blob,
        totalPages: result.totalPages,
      })
      setMergeState('success')
      setMergeMessage(
        `Berhasil menggabungkan ${docs.length} dokumen (${result.totalPages} total halaman) menjadi ${EXPORT_FILENAME}.`
      )
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Tidak dapat menggabungkan dokumen PDF.'
      setMergeState('error')
      setMergeMessage(msg)
    }
  }

  const validDocs = docs.filter((d) => d.status !== 'error')
  const totalPagesCount = validDocs.reduce((acc, d) => acc + (d.pageCount ?? 0), 0)
  const totalInputBytes = validDocs.reduce((acc, d) => acc + d.file.size, 0)
  const previewDoc = docs.find((d) => d.id === previewDocId) ?? null

  return (
    <div className="container py-8 md:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-primary">
            <Combine className="h-3.5 w-3.5" />
            <span>Penggabung Dokumen</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Gabung Dokumen PDF
          </h1>
          <p className="text-sm text-muted-foreground">
            Gabungkan beberapa PDF sesuai urutan yang Anda inginkan sambil menjaga dimensi dan orientasi halaman.
          </p>
        </div>

        {mergedOutput && (
          <DownloadButton
            blob={mergedOutput.blob}
            filename={EXPORT_FILENAME}
            label="Unduh PDF Gabungan"
            showSize
          />
        )}
      </div>

      {errorBanner && (
        <ErrorState
          title="Tidak Dapat Menggabungkan Dokumen"
          message={errorBanner}
          onDismiss={() => setErrorBanner(null)}
        />
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        <div className="lg:col-span-8 space-y-6">
          <UploadDropzone
            onFilesSelected={handleFilesSelected}
            accept=".pdf,application/pdf"
            acceptedExtensions={['pdf']}
            multiple
            compact={docs.length > 0}
            title={
              docs.length > 0
                ? 'Tambah file PDF ke antrean penggabungan'
                : 'Tarik & lepas file PDF di sini atau klik untuk memilih'
            }
            description="Unggah dua atau lebih dokumen PDF lalu geser kartu untuk mengatur urutannya."
            helperText="FORMAT DIDUKUNG: PDF"
            onValidationError={(msg) => setErrorBanner(msg)}
          />

          <ProcessingStatus
            state={mergeState}
            message={mergeMessage}
            progress={mergeProgress}
          />

          {docs.length === 0 ? (
            <EmptyState
              icon={Combine}
              title="Belum ada dokumen PDF diunggah"
              description="Tambahkan dua atau lebih file PDF di atas. Anda dapat mengatur urutannya secara bebas dengan drag-and-drop sebelum menggabungkan."
            />
          ) : (
            <FileList
              count={docs.length}
              title="Urutan Dokumen"
              subtitle="Tarik & lepas item atau gunakan tombol panah untuk menentukan urutan penggabungan."
              onClearAll={() => setClearOpen(true)}
            >
              {docs.map((doc, index) => (
                <FileCard
                  key={doc.id}
                  id={doc.id}
                  index={index}
                  totalCount={docs.length}
                  name={doc.file.name}
                  originalSize={doc.file.size}
                  thumbnailUrl={doc.thumbnailUrl}
                  fileType="pdf"
                  metaText={
                    doc.pageCount !== undefined
                      ? `${doc.pageCount} halaman`
                      : 'Memeriksa...'
                  }
                  status={doc.status}
                  errorMessage={doc.errorMessage}
                  reorderable
                  isDragging={dragIndex === index}
                  onDragStart={() => setDragIndex(index)}
                  onDragOver={(e) => {
                    e.preventDefault()
                  }}
                  onDrop={(e) => {
                    e.preventDefault()
                    if (dragIndex !== null && dragIndex !== index) {
                      moveDoc(dragIndex, index)
                    }
                    setDragIndex(null)
                  }}
                  onDragEnd={() => setDragIndex(null)}
                  onMoveUp={() => moveDoc(index, index - 1)}
                  onMoveDown={() => moveDoc(index, index + 1)}
                  onPreview={
                    doc.status !== 'error' ? () => setPreviewDocId(doc.id) : undefined
                  }
                  onRemove={() => removeDoc(doc.id)}
                />
              ))}
            </FileList>
          )}
        </div>

        {/* Summary & Action Panel */}
        <div className="lg:col-span-4 space-y-5">
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-base">Ringkasan Penggabungan</CardTitle>
              <CardDescription>
                Tinjau total halaman gabungan dan ekspor dokumen akhir Anda.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="rounded-md border border-border bg-secondary/40 p-3.5 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Dokumen Valid</span>
                  <span className="font-mono font-medium tabular-nums">{validDocs.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Halaman</span>
                  <span className="font-mono font-medium tabular-nums">{totalPagesCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Ukuran Input</span>
                  <span className="font-mono font-medium tabular-nums">
                    {formatFileSize(totalInputBytes)}
                  </span>
                </div>
                <div className="pt-1 border-t border-border flex justify-between text-xs">
                  <span className="text-muted-foreground">Nama File Output</span>
                  <span className="font-mono text-foreground truncate max-w-[175px]" title={EXPORT_FILENAME}>
                    {EXPORT_FILENAME}
                  </span>
                </div>
              </div>

              <Button
                className="w-full"
                onClick={handleMerge}
                disabled={
                  docs.length < 2 ||
                  mergeState === 'processing' ||
                  docs.some((d) => d.status === 'processing')
                }
              >
                <Combine className="h-4 w-4" />
                <span>
                  {mergeState === 'processing' ? 'Menggabungkan PDF...' : 'Gabungkan Semua Dokumen'}
                </span>
              </Button>

              {mergedOutput && (
                <div className="pt-1 space-y-2">
                  <DownloadButton
                    blob={mergedOutput.blob}
                    filename={EXPORT_FILENAME}
                    variant="outline"
                    className="w-full border-emerald-300 bg-emerald-50/60 text-emerald-900 hover:bg-emerald-100/70"
                    label={`Unduh (${formatFileSize(mergedOutput.blob.size)})`}
                  />
                </div>
              )}

              <div className="rounded-md border border-border bg-card p-3 text-xs text-muted-foreground flex items-start gap-2">
                <Info className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Dimensi halaman asli, orientasi portrait/landscape, grafis vector, serta teks yang dapat diseleksi tetap dipertahankan di seluruh dokumen gabungan.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Document Info Preview Modal */}
      <Dialog
        open={Boolean(previewDoc)}
        onOpenChange={(open) => {
          if (!open) setPreviewDocId(null)
        }}
      >
        <DialogContent className="sm:max-w-lg">
          {previewDoc && (
            <>
              <DialogHeader>
                <DialogTitle className="truncate pr-6">{previewDoc.file.name}</DialogTitle>
                <DialogDescription>Pratinjau sampul & metadata dokumen</DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="flex h-72 items-center justify-center overflow-hidden rounded-md border border-border bg-secondary/40 p-3">
                  {previewDoc.thumbnailUrl ? (
                    <img
                      src={previewDoc.thumbnailUrl}
                      alt={previewDoc.file.name}
                      className="max-h-full max-w-full object-contain shadow-sm bg-white"
                    />
                  ) : (
                    <FileCheck className="h-8 w-8 text-muted-foreground" />
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-md border border-border bg-secondary/30 p-3 text-xs">
                  <div>
                    <p className="text-muted-foreground">Ukuran File</p>
                    <p className="mt-0.5 font-mono font-semibold">
                      {formatFileSize(previewDoc.file.size)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Halaman</p>
                    <p className="mt-0.5 font-mono font-semibold">
                      {previewDoc.pageCount ?? '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Ukuran Hal. 1</p>
                    <p className="mt-0.5 font-mono font-semibold">
                      {previewDoc.dimensions
                        ? `${previewDoc.dimensions.width}×${previewDoc.dimensions.height} pt`
                        : '—'}
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={clearOpen}
        onOpenChange={setClearOpen}
        title="Hapus semua dokumen PDF?"
        description="Tindakan ini akan menghapus seluruh PDF yang diunggah dari antrean penggabungan."
        confirmLabel="Hapus Antrean"
        onConfirm={clearAll}
      />
    </div>
  )
}
