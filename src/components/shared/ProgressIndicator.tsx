import React from 'react'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

export interface ProgressIndicatorProps {
  value: number
  label?: string
  detail?: string
  className?: string
}

export const ProgressIndicator: React.FC<ProgressIndicatorProps> = ({
  value,
  label,
  detail,
  className,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(value)))

  return (
    <div className={cn('space-y-1.5', className)}>
      {(label || detail !== undefined) && (
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-foreground">{label ?? 'Processing...'}</span>
          <span className="font-mono text-muted-foreground tabular-nums">
            {detail ?? `${clamped}%`}
          </span>
        </div>
      )}
      <Progress value={clamped} />
    </div>
  )
}
