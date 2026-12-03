import React from 'react'
import { Download, Loader2 } from 'lucide-react'
import { Button, type ButtonProps } from '@/components/ui/button'
import { formatFileSize, triggerBlobDownload } from '@/lib/format'

export interface DownloadButtonProps extends Omit<ButtonProps, 'onClick'> {
  blob?: Blob | null
  filename?: string
  label?: string
  showSize?: boolean
  loading?: boolean
  onDownload?: () => void
}

export const DownloadButton: React.FC<DownloadButtonProps> = ({
  blob,
  filename = 'download',
  label = 'Download',
  showSize = false,
  loading = false,
  onDownload,
  disabled,
  children,
  ...props
}) => {
  const handleClick = () => {
    if (onDownload) {
      onDownload()
      return
    }
    if (blob) {
      triggerBlobDownload(blob, filename)
    }
  }

  return (
    <Button
      type="button"
      onClick={handleClick}
      disabled={disabled || loading || (!blob && !onDownload)}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
      <span>
        {children ?? label}
        {showSize && blob ? ` (${formatFileSize(blob.size)})` : ''}
      </span>
    </Button>
  )
}
