import React from 'react'
import {
  CheckSquare,
  Square,
  RotateCcw,
  RotateCw,
  Copy,
  Trash2,
  FileOutput,
  Undo2,
  Download,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'

export interface PageToolbarProps {
  totalPages: number
  selectedCount: number
  onSelectAll: () => void
  onDeselectAll: () => void
  onRotateLeft?: () => void
  onRotateRight?: () => void
  onDuplicateSelected?: () => void
  onDeleteSelected?: () => void
  onExtractSelected?: () => void
  onReset?: () => void
  onExport: () => void
  exportLabel?: string
  isProcessing?: boolean
  hasChanges?: boolean
}

export const PageToolbar: React.FC<PageToolbarProps> = ({
  totalPages,
  selectedCount,
  onSelectAll,
  onDeselectAll,
  onRotateLeft,
  onRotateRight,
  onDuplicateSelected,
  onDeleteSelected,
  onExtractSelected,
  onReset,
  onExport,
  exportLabel = 'Download PDF',
  isProcessing = false,
  hasChanges = false,
}) => {
  const hasSelection = selectedCount > 0

  return (
    <div className="sticky top-[4.25rem] z-30 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card/95 p-3 shadow-sm backdrop-blur-sm">
      {/* Selection Controls */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 rounded bg-secondary px-2.5 py-1 font-mono text-xs font-medium text-foreground tabular-nums">
          {selectedCount} / {totalPages} selected
        </span>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onSelectAll}
          disabled={selectedCount === totalPages || totalPages === 0}
        >
          <CheckSquare className="h-3.5 w-3.5" />
          <span>Select All</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onDeselectAll}
          disabled={!hasSelection}
        >
          <Square className="h-3.5 w-3.5" />
          <span>Deselect</span>
        </Button>

        {(onRotateLeft || onRotateRight || onDuplicateSelected || onDeleteSelected) && (
          <Separator orientation="vertical" className="mx-1 hidden sm:block h-6" />
        )}

        {onRotateLeft && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRotateLeft}
            disabled={!hasSelection}
            title="Rotate selected counterclockwise (-90°)"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Rotate Left</span>
          </Button>
        )}

        {onRotateRight && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRotateRight}
            disabled={!hasSelection}
            title="Rotate selected clockwise (+90°)"
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Rotate Right</span>
          </Button>
        )}

        {onDuplicateSelected && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onDuplicateSelected}
            disabled={!hasSelection}
            title="Duplicate selected pages"
          >
            <Copy className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Duplicate</span>
          </Button>
        )}

        {onExtractSelected && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onExtractSelected}
            disabled={!hasSelection || isProcessing}
            title="Extract selected pages as a separate PDF"
          >
            <FileOutput className="h-3.5 w-3.5" />
            <span>Extract ({selectedCount})</span>
          </Button>
        )}

        {onDeleteSelected && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onDeleteSelected}
            disabled={!hasSelection || selectedCount >= totalPages}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            title={
              selectedCount >= totalPages
                ? 'Cannot delete all pages in the document'
                : 'Delete selected pages'
            }
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Delete</span>
          </Button>
        )}
      </div>

      {/* Right-side Export / Reset Controls */}
      <div className="flex items-center gap-2 ml-auto">
        {onReset && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            disabled={!hasChanges || isProcessing}
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span>Reset</span>
          </Button>
        )}

        <Button
          type="button"
          size="sm"
          onClick={onExport}
          disabled={totalPages === 0 || isProcessing}
        >
          {isProcessing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          <span>{exportLabel}</span>
        </Button>
      </div>
    </div>
  )
}
