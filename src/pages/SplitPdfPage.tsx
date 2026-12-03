import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Scissors, Archive, FolderSync, CheckSquare, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { UploadDropzone } from '@/components/shared/UploadDropzone'
import { PDFPageThumbnail } from '@/components/shared/PDFPageThumbnail'
import { FileList } from '@/components/shared/FileList'
import { FileCard } from '@/components/shared/FileCard'
import { ProcessingStatus, type ProcessingState } from '@/components/shared/ProcessingStatus'
import { ErrorState } from '@/components/shared/ErrorState'
import { formatPdfError, loadPdfJsDocument, renderPdfPageToDataUrl } from '@/lib/pdfjs'
import {
  buildIntervalSegments,
  parsePageRanges,
  splitPdfBySegments,
  type PageRangeSegment,
  type SplitPdfOutputItem,
} from '@/lib/pdf-split'
import { createZipArchive } from '@/lib/zip'
import { formatFileSize, getBaseFileName, triggerBlobDownload } from '@/lib/format'

type SplitMode = 'ranges' | 'interval' | 'select' | 'every'

export const SplitPdfPage: React.FC = () => {
  const [sourceFile, setSourceFile] = useState<File | null>(null)
  const [sourceBuffer, setSourceBuffer] = useState<ArrayBuffer | null>(null)
  const [pageCount, setPageCount] = useState<number>(0)
  const [thumbnails, setThumbnails] = useState<Record<number, string>>({})

  const [splitMode, setSplitMode] = useState<SplitMode>('ranges')
  const [rangeInput, setRangeInput] = useState<string>('1')
  const [combineRanges, setCombineRanges] = useState<boolean>(false)
  const [intervalCount, setIntervalCount] = useState<string>('2')
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set()) // 1-based page numbers
  const [combineSelected, setCombineSelected] = useState<boolean>(true)

  const [outputs, setOutputs] = useState<SplitPdfOutputItem[]>([])
  const [zipLoading, setZipLoading] = useState<boolean>(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [statusState, setStatusState] = useState<ProcessingState>('idle')
  const [statusMessage, setStatusMessage] = useState<string>('')
  const [statusProgress, setStatusProgress] = useState<number>(0)

  const tokenRef = useRef(0)

  useEffect(() => {
    return () => {
      tokenRef.current++
    }
  }, [])

  const loadPdf = async (file: File) => {
    const token = ++tokenRef.current
    setErrorMsg(null)
    setOutputs([])
    setStatusState('processing')
    setStatusMessage(`Inspecting "${file.name}"...`)
    setStatusProgress(5)

    try {
      const buffer = await file.arrayBuffer()
      const pdfDoc = await loadPdfJsDocument(buffer)

      if (token !== tokenRef.current) {
        await pdfDoc.destroy()
        return
      }

      const total = pdfDoc.numPages
      setSourceFile(file)
      setSourceBuffer(buffer)
      setPageCount(total)
      setThumbnails({})
      setSelectedPages(new Set())
      setRangeInput(
        total >= 4 ? `1-2, 3-${total}` : total > 1 ? `1, 2-${total}` : '1'
      )

      for (let p = 1; p <= total; p++) {
        if (token !== tokenRef.current) {
          await pdfDoc.destroy()
          return
        }
        const url = await renderPdfPageToDataUrl(pdfDoc, p, 0.42)
        if (token !== tokenRef.current) {
          await pdfDoc.destroy()
          return
        }
        setThumbnails((prev) => ({ ...prev, [p]: url }))
        setStatusProgress(Math.round((p / total) * 100))
        setStatusMessage(`Rendering page previews (${p} of ${total})...`)
      }

      await pdfDoc.destroy()
      if (token === tokenRef.current) {
        setStatusState('idle')
        setStatusMessage('')
      }
    } catch (err) {
      if (token === tokenRef.current) {
        setStatusState('error')
        setStatusMessage('')
        setErrorMsg(formatPdfError(err, file.name))
      }
    }
  }

  const resetDocument = () => {
    tokenRef.current++
    setSourceFile(null)
    setSourceBuffer(null)
    setPageCount(0)
    setThumbnails({})
    setOutputs([])
    setSelectedPages(new Set())
    setErrorMsg(null)
    setStatusState('idle')
  }

  // Highlight which pages are active based on current split mode
  const highlightedPages = useMemo<Set<number>>(() => {
    if (pageCount === 0) return new Set()
    if (splitMode === 'select') return selectedPages
    if (splitMode === 'every' || splitMode === 'interval') {
      return new Set(Array.from({ length: pageCount }, (_, i) => i + 1))
    }
    try {
      const segs = parsePageRanges(rangeInput, pageCount)
      return new Set(segs.flatMap((s) => s.pages))
    } catch {
      return new Set()
    }
  }, [splitMode, rangeInput, pageCount, selectedPages])

  const togglePageNumber = (pageNum: number) => {
    if (splitMode !== 'select') {
      setSplitMode('select')
    }
    setSelectedPages((prev) => {
      const next = new Set(prev)
      if (next.has(pageNum)) next.delete(pageNum)
      else next.add(pageNum)
      return next
    })
  }

  const handleSplit = async () => {
    if (!sourceBuffer || !sourceFile || pageCount === 0) return
    setErrorMsg(null)
    setOutputs([])

    let segments: PageRangeSegment[] = []
    let mergeIntoOne = false

    try {
      if (splitMode === 'ranges') {
        segments = parsePageRanges(rangeInput, pageCount)
        mergeIntoOne = combineRanges
      } else if (splitMode === 'interval') {
        const step = Number(intervalCount)
        if (!Number.isInteger(step) || step < 1 || step > pageCount) {
          throw new Error(`Interval must be a whole number between 1 and ${pageCount}.`)
        }
        segments = buildIntervalSegments(step, pageCount)
      } else if (splitMode === 'select') {
        const sorted = Array.from(selectedPages).sort((a, b) => a - b)
        if (sorted.length === 0) {
          throw new Error('Click one or more page thumbnails on the left to select pages.')
        }
        segments = sorted.map((p) => ({ label: `Page ${p}`, pages: [p] }))
        mergeIntoOne = combineSelected
      } else {
        segments = buildIntervalSegments(1, pageCount)
      }
    } catch (validationErr) {
      setErrorMsg(
        validationErr instanceof Error ? validationErr.message : 'Invalid split configuration.'
      )
      return
    }

    setStatusState('processing')
    setStatusProgress(5)
    setStatusMessage('Splitting PDF document...')

    try {
      const generated = await splitPdfBySegments(
        sourceBuffer,
        sourceFile.name,
        segments,
        mergeIntoOne,
        (pct) => setStatusProgress(pct)
      )
      setOutputs(generated)
      setStatusState('success')
      setStatusMessage(
        `Created ${generated.length} PDF file${generated.length === 1 ? '' : 's'}. Download individually below or as a single ZIP archive.`
      )
    } catch (err) {
      setStatusState('error')
      setStatusMessage(err instanceof Error ? err.message : 'Failed to split PDF.')
    }
  }

  const handleDownloadAllZip = async () => {
    if (outputs.length === 0 || !sourceFile) return
    setZipLoading(true)
    try {
      const zipBlob = await createZipArchive(
        outputs.map((o) => ({ filename: o.filename, blob: o.blob }))
      )
      triggerBlobDownload(zipBlob, `${getBaseFileName(sourceFile.name)}_split_files.zip`)
    } finally {
      setZipLoading(false)
    }
  }

  return (
    <div className="container py-8 md:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-primary">
            <Scissors className="h-3.5 w-3.5" />
            <span>Document Splitter</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Split PDF Document
          </h1>
          <p className="text-sm text-muted-foreground">
            Divide PDFs by custom page ranges, fixed intervals, or visual page selection.
          </p>
        </div>

        {sourceFile && (
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-medium text-foreground truncate max-w-[220px]">
                {sourceFile.name}
              </p>
              <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {formatFileSize(sourceFile.size)} · {pageCount} page{pageCount === 1 ? '' : 's'}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={resetDocument}>
              <FolderSync className="h-3.5 w-3.5" />
              <span>Change PDF</span>
            </Button>
          </div>
        )}
      </div>

      {errorMsg && (
        <ErrorState
          title="Split Configuration Error"
          message={errorMsg}
          onDismiss={() => setErrorMsg(null)}
        />
      )}

      {!sourceFile ? (
        <div className="max-w-3xl mx-auto py-4">
          <UploadDropzone
            onFilesSelected={(files) => {
              if (files[0]) loadPdf(files[0])
            }}
            accept=".pdf,application/pdf"
            acceptedExtensions={['pdf']}
            multiple={false}
            title="Drop a PDF file here to split or extract pages"
            description="Preview every page and split into custom ranges, intervals, or individual files."
            helperText="SUPPORTED FORMAT: PDF"
            onValidationError={(msg) => setErrorMsg(msg)}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Left Column: Generated Files + Visual Page Grid */}
          <div className="lg:col-span-8 space-y-6">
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
                    title="Generated PDF Files"
                    subtitle="Download split segments individually or bundle all into a ZIP file."
                    headerActions={
                      outputs.length > 1 ? (
                        <Button size="sm" onClick={handleDownloadAllZip} disabled={zipLoading}>
                          <Archive className="h-3.5 w-3.5" />
                          <span>
                            {zipLoading ? 'Creating ZIP...' : `Download All ZIP (${outputs.length})`}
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
                        fileType="pdf"
                        metaText={`${out.label} (${out.pageCount} page${
                          out.pageCount === 1 ? '' : 's'
                        })`}
                      />
                    ))}
                  </FileList>
                </CardContent>
              </Card>
            )}

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  Document Pages ({pageCount})
                </h2>
                {splitMode === 'select' ? (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setSelectedPages(
                          new Set(Array.from({ length: pageCount }, (_, i) => i + 1))
                        )
                      }
                    >
                      <CheckSquare className="h-3.5 w-3.5" />
                      <span>Select All</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedPages(new Set())}
                      disabled={selectedPages.size === 0}
                    >
                      <Square className="h-3.5 w-3.5" />
                      <span>Clear</span>
                    </Button>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Click any page thumbnail to switch to Visual Selection mode.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4">
                {Array.from({ length: pageCount }, (_, idx) => {
                  const pageNum = idx + 1
                  const isIncluded = highlightedPages.has(pageNum)
                  return (
                    <PDFPageThumbnail
                      key={pageNum}
                      id={String(pageNum)}
                      displayNumber={pageNum}
                      originalPageNumber={pageNum}
                      thumbnailUrl={thumbnails[pageNum]}
                      rotation={0}
                      selected={isIncluded}
                      showActions={false}
                      badgeLabel={isIncluded ? 'Included' : undefined}
                      onToggleSelect={() => togglePageNumber(pageNum)}
                    />
                  )
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Split Mode Controls */}
          <div className="lg:col-span-4 space-y-5">
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-base">Split Options</CardTitle>
                <CardDescription>
                  Choose how you want to divide your {pageCount}-page document.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-5">
                <Tabs
                  value={splitMode}
                  onValueChange={(v) => {
                    setSplitMode(v as SplitMode)
                    setErrorMsg(null)
                  }}
                >
                  <TabsList className="grid w-full grid-cols-2 h-auto gap-1 p-1">
                    <TabsTrigger value="ranges">Page Ranges</TabsTrigger>
                    <TabsTrigger value="interval">Fixed Interval</TabsTrigger>
                    <TabsTrigger value="select">Visual Pick</TabsTrigger>
                    <TabsTrigger value="every">Every Page</TabsTrigger>
                  </TabsList>

                  <TabsContent value="ranges" className="space-y-4 pt-3">
                    <div className="space-y-2">
                      <Label htmlFor="range-input">Custom Page Ranges</Label>
                      <Input
                        id="range-input"
                        placeholder="e.g. 1-3, 4-6, 8"
                        value={rangeInput}
                        onChange={(e) => setRangeInput(e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Separate ranges or single page numbers with commas (1 to {pageCount}). Each comma-separated range produces one PDF unless merged below.
                      </p>
                    </div>

                    <div className="flex items-center justify-between rounded-md border border-border p-3">
                      <div className="space-y-0.5 pr-2">
                        <Label htmlFor="merge-ranges-switch">Merge ranges into 1 PDF</Label>
                        <p className="text-[11px] text-muted-foreground">
                          Combine all specified ranges into a single output file.
                        </p>
                      </div>
                      <Switch
                        id="merge-ranges-switch"
                        checked={combineRanges}
                        onCheckedChange={setCombineRanges}
                      />
                    </div>
                  </TabsContent>

                  <TabsContent value="interval" className="space-y-4 pt-3">
                    <div className="space-y-2">
                      <Label htmlFor="interval-input">Pages per Split File</Label>
                      <Input
                        id="interval-input"
                        type="number"
                        min={1}
                        max={pageCount}
                        value={intervalCount}
                        onChange={(e) => setIntervalCount(e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Splits the document every{' '}
                        <span className="font-mono font-medium text-foreground">
                          {Math.max(1, Number(intervalCount) || 1)}
                        </span>{' '}
                        page(s), producing{' '}
                        <span className="font-mono font-medium text-foreground">
                          {Math.ceil(pageCount / Math.max(1, Number(intervalCount) || 1))}
                        </span>{' '}
                        separate PDF file(s).
                      </p>
                    </div>
                  </TabsContent>

                  <TabsContent value="select" className="space-y-4 pt-3">
                    <div className="rounded-md border border-border bg-secondary/40 p-3 text-xs space-y-1">
                      <p className="font-semibold text-foreground">
                        {selectedPages.size} of {pageCount} page(s) selected
                      </p>
                      <p className="text-muted-foreground leading-relaxed">
                        Click thumbnails in the page grid to toggle which pages to extract.
                      </p>
                    </div>

                    <div className="flex items-center justify-between rounded-md border border-border p-3">
                      <div className="space-y-0.5 pr-2">
                        <Label htmlFor="combine-selected-switch">Combine into one PDF</Label>
                        <p className="text-[11px] text-muted-foreground">
                          Turn off to export each selected page as a separate PDF.
                        </p>
                      </div>
                      <Switch
                        id="combine-selected-switch"
                        checked={combineSelected}
                        onCheckedChange={setCombineSelected}
                      />
                    </div>
                  </TabsContent>

                  <TabsContent value="every" className="space-y-3 pt-3">
                    <div className="rounded-md border border-border bg-secondary/40 p-3 text-xs space-y-1">
                      <p className="font-semibold text-foreground">
                        Extract all {pageCount} single-page PDFs
                      </p>
                      <p className="text-muted-foreground leading-relaxed">
                        Every page in this document will be exported as its own standalone PDF file.
                      </p>
                    </div>
                  </TabsContent>
                </Tabs>

                <Button
                  className="w-full"
                  onClick={handleSplit}
                  disabled={statusState === 'processing'}
                >
                  <Scissors className="h-4 w-4" />
                  <span>
                    {statusState === 'processing' ? 'Splitting PDF...' : 'Split PDF Now'}
                  </span>
                </Button>

                {outputs.length > 1 && (
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={handleDownloadAllZip}
                    disabled={zipLoading}
                  >
                    <Archive className="h-4 w-4" />
                    <span>Download All as ZIP ({outputs.length})</span>
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
