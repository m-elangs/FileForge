import React, { useCallback, useRef, useState } from 'react'
import { Upload, FileUp } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

export interface UploadDropzoneProps {
  onFilesSelected: (files: File[]) => void
  accept?: string
  acceptedExtensions?: string[]
  multiple?: boolean
  title?: string
  description?: string
  helperText?: string
  disabled?: boolean
  compact?: boolean
  onValidationError?: (message: string) => void
}

export const UploadDropzone: React.FC<UploadDropzoneProps> = ({
  onFilesSelected,
  accept,
  acceptedExtensions,
  multiple = true,
  title = 'Tarik & lepas file di sini atau klik untuk memilih',
  description = 'Proses dokumen secara lokal di browser Anda tanpa upload ke server.',
  helperText,
  disabled = false,
  compact = false,
  onValidationError,
}) => {
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const validateAndEmit = useCallback(
    (rawFiles: FileList | File[]) => {
      const list = Array.from(rawFiles)
      if (list.length === 0) return

      const candidateFiles = multiple ? list : [list[0]]

      if (acceptedExtensions && acceptedExtensions.length > 0) {
        const normalizedAllowed = acceptedExtensions.map((ext) =>
          ext.toLowerCase().replace(/^\./, '')
        )
        const valid: File[] = []
        const rejected: string[] = []

        for (const file of candidateFiles) {
          const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
          if (normalizedAllowed.includes(ext)) {
            valid.push(file)
          } else {
            rejected.push(file.name)
          }
        }

        if (rejected.length > 0 && onValidationError) {
          onValidationError(
            `Format tidak didukung (${rejected.join(', ')}). Format yang diizinkan: ${normalizedAllowed
              .map((e) => e.toUpperCase())
              .join(', ')}.`
          )
        }

        if (valid.length > 0) {
          onFilesSelected(valid)
        }
      } else {
        onFilesSelected(candidateFiles)
      }
    },
    [acceptedExtensions, multiple, onFilesSelected, onValidationError]
  )

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    if (!disabled) setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    if (disabled) return
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndEmit(e.dataTransfer.files)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndEmit(e.target.files)
      e.target.value = ''
    }
  }

  const openPicker = () => {
    if (!disabled) {
      inputRef.current?.click()
    }
  }

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      onClick={openPicker}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          openPicker()
        }
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        'relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed text-center transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        compact ? 'px-6 py-6' : 'px-6 py-12',
        isDragging
          ? 'border-primary bg-primary/5'
          : 'border-border bg-card hover:border-foreground/30 hover:bg-secondary/30',
        disabled && 'opacity-60 cursor-not-allowed pointer-events-none'
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleInputChange}
        className="hidden"
        disabled={disabled}
      />

      <div
        className={cn(
          'flex items-center justify-center rounded-full border border-border bg-secondary/70 text-foreground',
          compact ? 'h-10 w-10 mb-2.5' : 'h-12 w-12 mb-4'
        )}
      >
        {isDragging ? <FileUp className="h-5 w-5 text-primary" /> : <Upload className="h-5 w-5" />}
      </div>

      <p className={cn('font-semibold text-foreground', compact ? 'text-sm' : 'text-base')}>
        {title}
      </p>
      {description && (
        <p className="mt-1 max-w-md text-xs sm:text-sm text-muted-foreground">{description}</p>
      )}

      {!compact && (
        <div className="mt-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              openPicker()
            }}
            disabled={disabled}
          >
            Pilih {multiple ? 'File' : 'File'}
          </Button>
        </div>
      )}

      {helperText && (
        <p className="mt-3 font-mono text-[11px] text-muted-foreground">{helperText}</p>
      )}
    </div>
  )
}
