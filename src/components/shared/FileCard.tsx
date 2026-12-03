import React from 'react'
import {
  FileText,
  FileSpreadsheet,
  Presentation,
  Image as ImageIcon,
  GripVertical,
  Trash2,
  Eye,
  ArrowUp,
  ArrowDown,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatFileSize } from '@/lib/format'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DownloadButton } from './DownloadButton'

export interface FileCardProps {
  id: string
  name: string
  originalSize: number
  outputSize?: number
  outputBlob?: Blob | null
  outputFilename?: string
  thumbnailUrl?: string | null
  fileType?: 'image' | 'pdf' | 'document' | 'presentation' | 'text'
  metaText?: string
  status?: 'idle' | 'processing' | 'done' | 'optimal' | 'error'
  statusNote?: string
  errorMessage?: string
  progress?: number
  index?: number
  totalCount?: number
  reorderable?: boolean
  isDragging?: boolean
  onDragStart?: (e: React.DragEvent<HTMLDivElement>) => void
  onDragOver?: (e: React.DragEvent<HTMLDivElement>) => void
  onDrop?: (e: React.DragEvent<HTMLDivElement>) => void
  onDragEnd?: () => void
  onMoveUp?: () => void
  onMoveDown?: () => void
  onPreview?: () => void
  onRemove?: () => void
}

export const FileCard: React.FC<FileCardProps> = ({
  name,
  originalSize,
  outputSize,
  outputBlob,
  outputFilename,
  thumbnailUrl,
  fileType = 'pdf',
  metaText,
  status = 'idle',
  statusNote,
  errorMessage,
  index,
  totalCount,
  reorderable = false,
  isDragging = false,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onMoveUp,
  onMoveDown,
  onPreview,
  onRemove,
}) => {
  const hasSavings =
    typeof outputSize === 'number' && outputSize > 0 && outputSize < originalSize
  const savingsPct = hasSavings
    ? Math.round(((originalSize - outputSize!) / originalSize) * 1000) / 10
    : 0

  return (
    <div
      draggable={reorderable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      className={cn(
        'group flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-border bg-card p-3.5 transition-all',
        reorderable && 'cursor-grab active:cursor-grabbing',
        isDragging && 'opacity-50 border-primary bg-primary/5',
        status === 'error' && 'border-destructive/40 bg-destructive/[0.02]'
      )}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {reorderable && (
          <div className="flex items-center gap-1 text-muted-foreground">
            <GripVertical className="h-4 w-4 shrink-0" />
            {typeof index === 'number' && (
              <span className="font-mono text-xs w-5 text-center tabular-nums">
                {index + 1}
              </span>
            )}
          </div>
        )}

        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-secondary/50">
          {thumbnailUrl ? (
            <img
              src={thumbnailUrl}
              alt={name}
              className="h-full w-full object-cover"
            />
          ) : fileType === 'image' ? (
            <ImageIcon className="h-5 w-5 text-muted-foreground" />
          ) : fileType === 'document' ? (
            <FileText className="h-5 w-5 text-indigo-600" />
          ) : fileType === 'presentation' ? (
            <Presentation className="h-5 w-5 text-orange-600" />
          ) : fileType === 'text' ? (
            <FileSpreadsheet className="h-5 w-5 text-slate-600" />
          ) : (
            <FileText className="h-5 w-5 text-muted-foreground" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground" title={name}>
            {name}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground tabular-nums">
            <span className="font-mono">{formatFileSize(originalSize)}</span>
            {typeof outputSize === 'number' && status !== 'error' && (
              <>
                <span>→</span>
                <span className="font-mono font-medium text-foreground">
                  {formatFileSize(outputSize)}
                </span>
              </>
            )}
            {metaText && (
              <>
                <span>·</span>
                <span>{metaText}</span>
              </>
            )}
          </div>

          {status === 'error' && errorMessage && (
            <p className="mt-1 flex items-center gap-1 text-xs text-destructive">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{errorMessage}</span>
            </p>
          )}
          {statusNote && status !== 'error' && (
            <p className="mt-1 text-xs text-muted-foreground">{statusNote}</p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-border">
        {status === 'processing' && (
          <Badge variant="secondary" className="gap-1">
            <Loader2 className="h-3 w-3 animate-spin" />
            Memproses
          </Badge>
        )}

        {status === 'done' && hasSavings && (
          <Badge variant="success" className="font-mono tabular-nums">
            -{savingsPct}% hemat
          </Badge>
        )}

        {(status === 'optimal' || (status === 'done' && !hasSavings)) && (
          <Badge variant="warning">Sudah optimal</Badge>
        )}

        {reorderable && (onMoveUp || onMoveDown) && (
          <div className="flex items-center">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              disabled={index === 0}
              onClick={onMoveUp}
              title="Naikkan urutan"
              aria-label="Naikkan urutan"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              disabled={typeof index === 'number' && typeof totalCount === 'number' && index >= totalCount - 1}
              onClick={onMoveDown}
              title="Turunkan urutan"
              aria-label="Turunkan urutan"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}

        {onPreview && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onPreview}
            title="Pratinjau"
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Pratinjau</span>
          </Button>
        )}

        {outputBlob && (
          <DownloadButton
            blob={outputBlob}
            filename={outputFilename ?? name}
            size="sm"
            variant="outline"
            label="Unduh"
          />
        )}

        {onRemove && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
            onClick={onRemove}
            title="Hapus file"
            aria-label={`Hapus ${name}`}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  )
}
