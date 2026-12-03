import React from 'react'
import { AlertCircle, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

export interface ErrorStateProps {
  title?: string
  message: string
  onDismiss?: () => void
  onRetry?: () => void
  className?: string
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Gagal memproses file',
  message,
  onDismiss,
  onRetry,
  className,
}) => {
  return (
    <div
      role="alert"
      className={cn(
        'flex items-start justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive',
        className
      )}
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <p className="font-semibold leading-tight">{title}</p>
          <p className="mt-0.5 text-xs sm:text-sm text-destructive/90 leading-relaxed">{message}</p>
          {onRetry && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="mt-2 h-7 border-destructive/30 text-xs text-destructive hover:bg-destructive/10"
            >
              Coba Lagi
            </Button>
          )}
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded p-1 text-destructive/70 hover:bg-destructive/10 hover:text-destructive"
          aria-label="Tutup pesan error"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}
