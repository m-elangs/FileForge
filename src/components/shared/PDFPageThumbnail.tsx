import React from 'react'
import {
  RotateCcw,
  RotateCw,
  Copy,
  Trash2,
  GripVertical,
  Loader2,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Checkbox } from '@/components/ui/checkbox'

export interface PDFPageThumbnailProps {
  id: string
  displayNumber: number
  originalPageNumber: number
  thumbnailUrl?: string | null
  rotation: number
  selected: boolean
  draggable?: boolean
  isDragging?: boolean
  isDragOver?: boolean
  showActions?: boolean
  badgeLabel?: string
  onToggleSelect: (id: string, shiftKey?: boolean) => void
  onRotateLeft?: (id: string) => void
  onRotateRight?: (id: string) => void
  onDuplicate?: (id: string) => void
  onDelete?: (id: string) => void
  onDragStart?: (e: React.DragEvent<HTMLDivElement>) => void
  onDragOver?: (e: React.DragEvent<HTMLDivElement>) => void
  onDrop?: (e: React.DragEvent<HTMLDivElement>) => void
  onDragEnd?: () => void
}

export const PDFPageThumbnail: React.FC<PDFPageThumbnailProps> = ({
  id,
  displayNumber,
  originalPageNumber,
  thumbnailUrl,
  rotation,
  selected,
  draggable = false,
  isDragging = false,
  isDragOver = false,
  showActions = true,
  badgeLabel,
  onToggleSelect,
  onRotateLeft,
  onRotateRight,
  onDuplicate,
  onDelete,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}) => {
  const normalizedRotation = ((rotation % 360) + 360) % 360

  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      onClick={(e) => onToggleSelect(id, e.shiftKey)}
      className={cn(
        'group relative flex flex-col rounded-lg border bg-card p-2.5 transition-all select-none cursor-pointer',
        selected
          ? 'border-primary ring-2 ring-primary/20 bg-primary/[0.03]'
          : 'border-border hover:border-foreground/30',
        isDragging && 'opacity-40 scale-[0.98]',
        isDragOver && 'border-primary border-dashed bg-primary/5'
      )}
    >
      {/* Top bar: checkbox + drag grip + rotation indicator */}
      <div className="mb-2 flex items-center justify-between gap-1">
        <div
          className="flex items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <Checkbox
            checked={selected}
            onCheckedChange={() => onToggleSelect(id)}
            aria-label={`Select page ${displayNumber}`}
          />
          <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
            P.{displayNumber}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {normalizedRotation !== 0 && (
            <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-amber-800">
              {normalizedRotation}°
            </span>
          )}
          {badgeLabel && (
            <span className="rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-primary">
              {badgeLabel}
            </span>
          )}
          {draggable && (
            <GripVertical className="h-3.5 w-3.5 text-muted-foreground opacity-60 group-hover:opacity-100 cursor-grab" />
          )}
        </div>
      </div>

      {/* Thumbnail canvas preview */}
      <div className="relative flex aspect-[3/4] w-full items-center justify-center overflow-hidden rounded border border-border/70 bg-secondary/50 p-2">
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={`Page ${displayNumber}`}
            draggable={false}
            style={{ transform: `rotate(${normalizedRotation}deg)` }}
            className={cn(
              'max-h-full max-w-full object-contain shadow-sm bg-white transition-transform duration-200',
              (normalizedRotation === 90 || normalizedRotation === 270) && 'scale-[0.78]'
            )}
          />
        ) : (
          <div className="flex flex-col items-center gap-1.5 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span className="text-[11px]">Merender...</span>
          </div>
        )}
      </div>

      {/* Footer info + quick actions */}
      <div className="mt-2 flex items-center justify-between gap-1 min-h-[26px]">
        <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
          {originalPageNumber !== displayNumber
            ? `Asli #${originalPageNumber}`
            : `Hal. ${displayNumber}`}
        </span>

        {showActions && (
          <div
            className="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
            onClick={(e) => e.stopPropagation()}
          >
            {onRotateLeft && (
              <button
                type="button"
                onClick={() => onRotateLeft(id)}
                className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
                title="Putar Berlawanan Jarum Jam (-90°)"
                aria-label={`Putar halaman ${displayNumber} ke kiri`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
            {onRotateRight && (
              <button
                type="button"
                onClick={() => onRotateRight(id)}
                className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
                title="Putar Searah Jarum Jam (+90°)"
                aria-label={`Putar halaman ${displayNumber} ke kanan`}
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>
            )}
            {onDuplicate && (
              <button
                type="button"
                onClick={() => onDuplicate(id)}
                className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
                title="Duplikat Halaman"
                aria-label={`Duplikat halaman ${displayNumber}`}
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(id)}
                className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                title="Hapus Halaman"
                aria-label={`Hapus halaman ${displayNumber}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
