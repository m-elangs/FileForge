import React, { useEffect, useMemo, useRef, useState } from 'react'
import { LayoutGrid, FileSpreadsheet, FolderSync } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { UploadDropzone } from '@/components/shared/UploadDropzone'
import { PDFPageThumbnail } from '@/components/shared/PDFPageThumbnail'
import { PageToolbar } from '@/components/shared/PageToolbar'
import { ProcessingStatus, type ProcessingState } from '@/components/shared/ProcessingStatus'
import { ErrorState } from '@/components/shared/ErrorState'
import { ConfirmationDialog } from '@/components/shared/ConfirmationDialog'
import { formatPdfError, loadPdfJsDocument, renderPdfPageToDataUrl } from '@/lib/pdfjs'
import { buildOrganizedPdf } from '@/lib/pdf-organize'
import {
  formatFileSize,
  generateId,
  getBaseFileName,
  triggerBlobDownload,
} from '@/lib/format'

interface EditablePageItem {
  id: string
  originalPageIndex: number // 0-based
  rotationDelta: number
  isDuplicate?: boolean
}

export const OrganizePdfPage: React.FC = () => {
  const [sourceFile, setSourceFile] = useState<File | null>(null)
  const [sourceBuffer, setSourceBuffer] = useState<ArrayBuffer | null>(null)
  const [originalPageCount, setOriginalPageCount] = useState<number>(0)
  const [pages, setPages] = useState<EditablePageItem[]>([])
  const [thumbnails, setThumbnails] = useState<Record<number, string>>({})
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [lastSelectedId, setLastSelectedId] = useState<string | null>(null)

  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null)

  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [statusState, setStatusState] = useState<ProcessingState>('idle')
  const [statusMessage, setStatusMessage] = useState<string>('')
  const [statusProgress, setStatusProgress] = useState<number>(0)

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false)
  const [replaceConfirmOpen, setReplaceConfirmOpen] = useState(false)

  const loadTokenRef = useRef(0)

  useEffect(() => {
    return () => {
      loadTokenRef.current++
    }
  }, [])

  const loadPdfFile = async (file: File) => {
    const token = ++loadTokenRef.current
    setErrorMsg(null)
    setStatusState('processing')
    setStatusMessage(`Loading "${file.name}"...`)
    setStatusProgress(5)

    try {
      const buffer = await file.arrayBuffer()
      const pdfDoc = await loadPdfJsDocument(buffer)

      if (token !== loadTokenRef.current) {
        await pdfDoc.destroy()
        return
      }

      const numPages = pdfDoc.numPages
      const initialPages: EditablePageItem[] = Array.from({ length: numPages }, (_, idx) => ({
        id: generateId(),
        originalPageIndex: idx,
        rotationDelta: 0,
      }))

      setSourceFile(file)
      setSourceBuffer(buffer)
      setOriginalPageCount(numPages)
      setPages(initialPages)
      setThumbnails({})
      setSelectedIds(new Set())
      setLastSelectedId(null)

      // Render thumbnails progressively
      for (let p = 1; p <= numPages; p++) {
        if (token !== loadTokenRef.current) {
          await pdfDoc.destroy()
          return
        }
        const dataUrl = await renderPdfPageToDataUrl(pdfDoc, p, 0.5)
        if (token !== loadTokenRef.current) {
          await pdfDoc.destroy()
          return
        }
        setThumbnails((prev) => ({ ...prev, [p - 1]: dataUrl }))
        setStatusProgress(Math.round((p / numPages) * 100))
        setStatusMessage(`Rendering page thumbnails (${p} of ${numPages})...`)
      }

      await pdfDoc.destroy()
      if (token === loadTokenRef.current) {
        setStatusState('idle')
        setStatusMessage('')
      }
    } catch (err) {
      if (token === loadTokenRef.current) {
        setStatusState('error')
        setStatusMessage('')
        setErrorMsg(formatPdfError(err, file.name))
      }
    }
  }

  const hasChanges = useMemo(() => {
    if (!sourceFile) return false
    if (pages.length !== originalPageCount) return true
    return pages.some(
      (p, idx) =>
        p.originalPageIndex !== idx ||
        ((p.rotationDelta % 360) + 360) % 360 !== 0 ||
        p.isDuplicate
    )
  }, [sourceFile, pages, originalPageCount])

  const handleToggleSelect = (id: string, shiftKey = false) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (shiftKey && lastSelectedId && lastSelectedId !== id) {
        const startIdx = pages.findIndex((p) => p.id === lastSelectedId)
        const endIdx = pages.findIndex((p) => p.id === id)
        if (startIdx !== -1 && endIdx !== -1) {
          const [low, high] = startIdx < endIdx ? [startIdx, endIdx] : [endIdx, startIdx]
          for (let i = low; i <= high; i++) {
            next.add(pages[i].id)
          }
          return next
        }
      }

      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
    setLastSelectedId(id)
  }

  const selectAll = () => {
    setSelectedIds(new Set(pages.map((p) => p.id)))
  }

  const deselectAll = () => {
    setSelectedIds(new Set())
  }

  const rotateByIds = (targetIds: Set<string>, delta: number) => {
    if (targetIds.size === 0) return
    setPages((prev) =>
      prev.map((p) =>
        targetIds.has(p.id)
          ? { ...p, rotationDelta: (((p.rotationDelta + delta) % 360) + 360) % 360 }
          : p
      )
    )
  }

  const duplicateByIds = (targetIds: Set<string>) => {
    if (targetIds.size === 0) return
    setPages((prev) => {
      const next: EditablePageItem[] = []
      for (const p of prev) {
        next.push(p)
        if (targetIds.has(p.id)) {
          next.push({
            id: generateId(),
            originalPageIndex: p.originalPageIndex,
            rotationDelta: p.rotationDelta,
            isDuplicate: true,
          })
        }
      }
      return next
    })
  }

  const deleteByIds = (targetIds: Set<string>) => {
    if (targetIds.size === 0) return
    if (targetIds.size >= pages.length) {
      setErrorMsg('Cannot delete all pages. A PDF document must contain at least one page.')
      return
    }
    setErrorMsg(null)
    setPages((prev) => prev.filter((p) => !targetIds.has(p.id)))
    setSelectedIds((prev) => {
      const next = new Set(prev)
      for (const id of targetIds) next.delete(id)
      return next
    })
  }

  const movePage = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || toIdx < 0 || toIdx >= pages.length) return
    setPages((prev) => {
      const next = [...prev]
      const [moved] = next.splice(fromIdx, 1)
      next.splice(toIdx, 0, moved)
      return next
    })
  }

  const resetPages = () => {
    const restored: EditablePageItem[] = Array.from({ length: originalPageCount }, (_, idx) => ({
      id: generateId(),
      originalPageIndex: idx,
      rotationDelta: 0,
    }))
    setPages(restored)
    setSelectedIds(new Set())
    setLastSelectedId(null)
    setErrorMsg(null)
  }

  const closeDocument = () => {
    loadTokenRef.current++
    setSourceFile(null)
    setSourceBuffer(null)
    setOriginalPageCount(0)
    setPages([])
    setThumbnails({})
    setSelectedIds(new Set())
    setErrorMsg(null)
    setStatusState('idle')
  }

  const handleExportDocument = async (onlySelected = false) => {
    if (!sourceBuffer || !sourceFile) return
    const targetSpecs = onlySelected
      ? pages.filter((p) => selectedIds.has(p.id))
      : pages

    if (targetSpecs.length === 0) {
      setErrorMsg('Please select at least one page to extract.')
      return
    }

    setErrorMsg(null)
    setStatusState('processing')
    setStatusProgress(10)
    setStatusMessage(
      onlySelected
        ? `Extracting ${targetSpecs.length} selected page${targetSpecs.length > 1 ? 's' : ''}...`
        : 'Building modified PDF document...'
    )

    try {
      const blob = await buildOrganizedPdf(sourceBuffer, targetSpecs, sourceFile.name, (p) =>
        setStatusProgress(p)
      )
      const base = getBaseFileName(sourceFile.name)
      const outName = onlySelected
        ? `${base}_extracted_${targetSpecs.length}_pages.pdf`
        : `${base}_organized.pdf`

      triggerBlobDownload(blob, outName)
      setStatusState('success')
      setStatusMessage(
        onlySelected
          ? `Extracted ${targetSpecs.length} page${targetSpecs.length === 1 ? '' : 's'} into "${outName}".`
          : `Downloaded organized PDF "${outName}" (${targetSpecs.length} pages).`
      )
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to build PDF.'
      setStatusState('error')
      setStatusMessage(msg)
    }
  }

  return (
    <div className="container py-8 md:py-12 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-primary">
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Visual Page Organizer</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Organize PDF Pages
          </h1>
          <p className="text-sm text-muted-foreground">
            Reorder pages via drag-and-drop, rotate, duplicate, delete, or extract selected pages visually.
          </p>
        </div>

        {sourceFile && (
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-medium text-foreground truncate max-w-[220px]">
                {sourceFile.name}
              </p>
              <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {formatFileSize(sourceFile.size)} · {pages.length} page{pages.length === 1 ? '' : 's'}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (hasChanges) {
                  setReplaceConfirmOpen(true)
                } else {
                  closeDocument()
                }
              }}
            >
              <FolderSync className="h-3.5 w-3.5" />
              <span>Change PDF</span>
            </Button>
          </div>
        )}
      </div>

      {errorMsg && (
        <ErrorState
          title="Page Organizer Notice"
          message={errorMsg}
          onDismiss={() => setErrorMsg(null)}
        />
      )}

      <ProcessingStatus
        state={statusState}
        message={statusMessage}
        progress={statusProgress}
      />

      {!sourceFile ? (
        <div className="max-w-3xl mx-auto py-4">
          <UploadDropzone
            onFilesSelected={(files) => {
              if (files[0]) loadPdfFile(files[0])
            }}
            accept=".pdf,application/pdf"
            acceptedExtensions={['pdf']}
            multiple={false}
            title="Drop a PDF file here to inspect and organize its pages"
            description="Renders interactive thumbnails for every page directly in your browser."
            helperText="SINGLE PDF UPLOAD · DRAG TO REORDER · SHIFT+CLICK TO MULTI-SELECT"
            onValidationError={(msg) => setErrorMsg(msg)}
          />
        </div>
      ) : (
        <div className="space-y-5">
          <PageToolbar
            totalPages={pages.length}
            selectedCount={selectedIds.size}
            onSelectAll={selectAll}
            onDeselectAll={deselectAll}
            onRotateLeft={() => rotateByIds(selectedIds, -90)}
            onRotateRight={() => rotateByIds(selectedIds, 90)}
            onDuplicateSelected={() => duplicateByIds(selectedIds)}
            onDeleteSelected={() => deleteByIds(selectedIds)}
            onExtractSelected={() => handleExportDocument(true)}
            onReset={() => setResetConfirmOpen(true)}
            onExport={() => handleExportDocument(false)}
            exportLabel="Download Modified PDF"
            isProcessing={statusState === 'processing'}
            hasChanges={hasChanges}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground px-1">
            <span className="inline-flex items-center gap-1.5">
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Tip: Drag any page card to reorder. Click to select, or hold{' '}
              <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                Shift
              </kbd>{' '}
              to select a range.
            </span>
            {hasChanges && (
              <span className="font-medium text-primary">
                Unsaved page modifications active
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {pages.map((page, index) => (
              <PDFPageThumbnail
                key={page.id}
                id={page.id}
                displayNumber={index + 1}
                originalPageNumber={page.originalPageIndex + 1}
                thumbnailUrl={thumbnails[page.originalPageIndex]}
                rotation={page.rotationDelta}
                selected={selectedIds.has(page.id)}
                badgeLabel={page.isDuplicate ? 'Copy' : undefined}
                draggable
                isDragging={dragIdx === index}
                isDragOver={dragOverIdx === index && dragIdx !== index}
                onToggleSelect={handleToggleSelect}
                onRotateLeft={(id) => rotateByIds(new Set([id]), -90)}
                onRotateRight={(id) => rotateByIds(new Set([id]), 90)}
                onDuplicate={(id) => duplicateByIds(new Set([id]))}
                onDelete={(id) => deleteByIds(new Set([id]))}
                onDragStart={() => setDragIdx(index)}
                onDragOver={(e) => {
                  e.preventDefault()
                  if (dragOverIdx !== index) setDragOverIdx(index)
                }}
                onDrop={(e) => {
                  e.preventDefault()
                  if (dragIdx !== null && dragIdx !== index) {
                    movePage(dragIdx, index)
                  }
                  setDragIdx(null)
                  setDragOverIdx(null)
                }}
                onDragEnd={() => {
                  setDragIdx(null)
                  setDragOverIdx(null)
                }}
              />
            ))}
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={resetConfirmOpen}
        onOpenChange={setResetConfirmOpen}
        title="Reset all page changes?"
        description="This will restore the original page sequence, remove duplicated pages, bring back deleted pages, and reset all rotations."
        confirmLabel="Reset Document"
        onConfirm={resetPages}
      />

      <ConfirmationDialog
        open={replaceConfirmOpen}
        onOpenChange={setReplaceConfirmOpen}
        title="Close current PDF?"
        description="You have unsaved page modifications. Closing this file will discard your current arrangement."
        confirmLabel="Close PDF"
        onConfirm={closeDocument}
      />
    </div>
  )
}
