import React from 'react'
import { Link } from 'react-router-dom'
import {
  FileStack,
  Cpu,
  Layers,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const techStack = [
  {
    name: 'PDF.js',
    role: 'High-accuracy local PDF page rendering and visual thumbnail generation.',
  },
  {
    name: 'pdf-lib',
    role: 'Lossless PDF merging, page reordering, rotation, extraction, and object-stream optimization.',
  },
  {
    name: 'HTML5 Canvas & Image Compression',
    role: 'Client-side JPEG, PNG, and WebP encoding, resizing, and embedded image downsampling.',
  },
  {
    name: 'JSZip',
    role: 'In-memory archive bundling so multi-file outputs download cleanly in a single click.',
  },
]

export const AboutPage: React.FC = () => {
  return (
    <div className="container py-12 md:py-16 max-w-4xl space-y-12">
      <div className="space-y-3 border-b border-border pb-6">
        <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-primary">
          <FileStack className="h-4 w-4" />
          <span>About FileForge</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Built for Fast, Honest, Local Document Workflows.
        </h1>
        <p className="text-base text-muted-foreground leading-relaxed max-w-2xl">
          FileForge was created to solve a common frustration: everyday tasks like merging two PDFs, rotating a scanned page, or shrinking an image shouldn’t require uploading private documents to unknown servers or hitting paywalls.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">Local-First Engineering</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground leading-relaxed">
            Modern browsers are capable execution environments. By running PDF manipulation and image compression directly on the client, FileForge eliminates upload bottlenecks, cloud hosting costs, and data-exposure risks simultaneously.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <CardTitle className="text-base">Transparent Output Metrics</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground leading-relaxed">
            File compression is governed by math, not marketing. When a PDF or image is already optimally encoded, FileForge tells you clearly rather than inflating claims or silently degrading text clarity without warning.
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-primary" />
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            Core Client-Side Stack
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {techStack.map((item) => (
            <div
              key={item.name}
              className="rounded-lg border border-border bg-card p-4 space-y-1"
            >
              <p className="font-mono text-sm font-semibold text-foreground">{item.name}</p>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {item.role}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-foreground">
            Ready to manage your documents?
          </h3>
          <p className="text-sm text-muted-foreground">
            Jump straight into any utility—no registration required.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button asChild variant="outline" size="sm">
            <Link to="/organize-pdf">Organize PDF</Link>
          </Button>
          <Button asChild size="sm">
            <Link to="/compress">
              <span>Compress Files</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
