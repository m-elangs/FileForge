import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, type LucideIcon } from 'lucide-react'
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export interface ToolCardProps {
  title: string
  description: string
  href: string
  icon: LucideIcon
  formats?: string
  ctaLabel?: string
}

export const ToolCard: React.FC<ToolCardProps> = ({
  title,
  description,
  href,
  icon: Icon,
  formats,
  ctaLabel = 'Open Tool',
}) => {
  return (
    <Card className="group relative flex flex-col justify-between transition-all duration-200 hover:border-foreground/30 hover:-translate-y-0.5">
      <CardHeader className="pb-3">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-border bg-secondary/70 text-foreground transition-colors group-hover:bg-foreground group-hover:text-background">
            <Icon className="h-5 w-5" />
          </div>
          {formats && (
            <span className="rounded bg-secondary px-2 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
              {formats}
            </span>
          )}
        </div>
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
        <CardDescription className="text-sm leading-relaxed pt-1">{description}</CardDescription>
      </CardHeader>
      <CardContent className="pb-2" />
      <CardFooter className="pt-0">
        <Button asChild variant="outline" size="sm" className="w-full justify-between group-hover:border-foreground/40">
          <Link to={href}>
            <span>{ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
