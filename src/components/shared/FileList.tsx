import React from 'react'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export interface FileListProps {
  count: number
  title?: string
  subtitle?: string
  onClearAll?: () => void
  headerActions?: React.ReactNode
  children: React.ReactNode
  className?: string
}

export const FileList: React.FC<FileListProps> = ({
  count,
  title = 'Uploaded Files',
  subtitle,
  onClearAll,
  headerActions,
  children,
  className,
}) => {
  if (count === 0) return null

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            {title}{' '}
            <span className="ml-1 rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-muted-foreground tabular-nums">
              {count}
            </span>
          </h3>
          {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-2">
          {headerActions}
          {onClearAll && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClearAll}
              className="text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear All</span>
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-2">{children}</div>
    </div>
  )
}
