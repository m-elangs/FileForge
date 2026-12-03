import React from 'react'
import { Loader2, CheckCircle2, AlertTriangle, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ProgressIndicator } from './ProgressIndicator'

export type ProcessingState = 'idle' | 'processing' | 'success' | 'warning' | 'error'

export interface ProcessingStatusProps {
  state: ProcessingState
  message?: string
  submessage?: string
  progress?: number
  className?: string
}

export const ProcessingStatus: React.FC<ProcessingStatusProps> = ({
  state,
  message,
  submessage,
  progress,
  className,
}) => {
  if (state === 'idle') return null

  return (
    <div
      className={cn(
        'rounded-lg border px-4 py-3 text-sm transition-colors',
        state === 'processing' && 'border-primary/25 bg-primary/5 text-foreground',
        state === 'success' && 'border-emerald-200 bg-emerald-50/70 text-emerald-950',
        state === 'warning' && 'border-amber-200 bg-amber-50/80 text-amber-950',
        state === 'error' && 'border-destructive/30 bg-destructive/5 text-destructive',
        className
      )}
    >
      <div className="flex items-start gap-2.5">
        {state === 'processing' && (
          <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-primary" />
        )}
        {state === 'success' && (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        )}
        {state === 'warning' && (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        )}
        {state === 'error' && (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
        )}

        <div className="flex-1 space-y-1">
          {message && <p className="font-medium leading-snug">{message}</p>}
          {submessage && (
            <p className="text-xs opacity-85 leading-relaxed">{submessage}</p>
          )}
          {state === 'processing' && typeof progress === 'number' && (
            <ProgressIndicator value={progress} className="pt-1.5" />
          )}
        </div>
      </div>
    </div>
  )
}
