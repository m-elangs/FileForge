import React from 'react'
import { Link } from 'react-router-dom'
import {
  Minimize2,
  Combine,
  LayoutGrid,
  Scissors,
  ShieldCheck,
  Zap,
  WifiOff,
  FileCheck2,
  HardDrive,
  Lock,
  ArrowRight,
  Cpu,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ToolCard } from '@/components/shared/ToolCard'

const tools = [
  {
    title: 'Compress Files',
    description:
      'Reduce JPG, PNG, WebP, and PDF file sizes with granular quality controls, resizing, and honest savings metrics.',
    href: '/compress',
    icon: Minimize2,
    formats: 'JPG · PNG · WEBP · PDF',
    ctaLabel: 'Compress Files',
  },
  {
    title: 'Merge PDF',
    description:
      'Combine multiple PDF documents into a single file. Drag and drop to set exact document sequence before merging.',
    href: '/merge-pdf',
    icon: Combine,
    formats: 'Multi-PDF',
    ctaLabel: 'Merge PDFs',
  },
  {
    title: 'Organize PDF',
    description:
      'Inspect every page visually. Reorder, rotate, duplicate, delete, or extract selected pages with live thumbnails.',
    href: '/organize-pdf',
    icon: LayoutGrid,
    formats: 'Visual Grid',
    ctaLabel: 'Organize Pages',
  },
  {
    title: 'Split PDF',
    description:
      'Divide large PDFs by custom page ranges, fixed page intervals, or extract individual pages into a ZIP archive.',
    href: '/split-pdf',
    icon: Scissors,
    formats: 'Ranges · ZIP',
    ctaLabel: 'Split PDF',
  },
]

const steps = [
  {
    step: '01',
    title: 'Select files from your device',
    description:
      'Drag and drop PDFs or images directly into any workspace. Files are read into local browser memory—never uploaded.',
  },
  {
    step: '02',
    title: 'Configure & process locally',
    description:
      'Adjust compression quality, reorder pages visually, or define custom split ranges. Processing runs instantaneously on your CPU.',
  },
  {
    step: '03',
    title: 'Download results immediately',
    description:
      'Save optimized documents individually or bundle batch results into a single ZIP archive—with zero watermarks or limits.',
  },
]

const advantages = [
  {
    icon: Lock,
    title: 'Zero Server Uploads',
    description:
      'Confidential contracts, financial statements, and personal IDs never leave your machine. Everything executes in sandboxed browser memory.',
  },
  {
    icon: Zap,
    title: 'No Upload or Queue Delays',
    description:
      'Skip waiting for 50 MB PDFs to upload and download over slow connections. Local processing starts the millisecond you drop a file.',
  },
  {
    icon: FileCheck2,
    title: 'Authentic Document Fidelity',
    description:
      'Preserves vector sharpness, page dimensions, rotation metadata, and selectable text when merging, splitting, or optimizing structure.',
  },
  {
    icon: WifiOff,
    title: 'No Accounts, Paywalls, or Quotas',
    description:
      'Use every tool without signing up, hitting daily file caps, or dealing with watermarked exports. Works offline once loaded.',
  },
]

export const HomePage: React.FC = () => {
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="border-b border-border bg-card">
        <div className="container py-16 md:py-24">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/70 px-3 py-1 text-xs font-medium text-foreground">
              <Cpu className="h-3.5 w-3.5 text-primary" />
              <span>Client-Side File & PDF Utility Suite · Zero Cloud Uploads</span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl sm:leading-[1.12]">
              Everything You Need to Manage Your Files.
            </h1>

            <p className="max-w-2xl text-base text-muted-foreground sm:text-lg leading-relaxed">
              Compress, merge, organize, and split your documents directly in your browser.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button size="lg" onClick={() => scrollToSection('tools')}>
                <span>Explore Tools</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => scrollToSection('how-it-works')}
              >
                Learn More
              </Button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-6 border-t border-border max-w-xl text-xs text-muted-foreground">
              <div>
                <p className="font-mono font-semibold text-foreground text-sm">100% Local</p>
                <p>Processed in browser RAM</p>
              </div>
              <div>
                <p className="font-mono font-semibold text-foreground text-sm">No File Caps</p>
                <p>Batch process & ZIP export</p>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <p className="font-mono font-semibold text-foreground text-sm">Zero Sign-Up</p>
                <p>No accounts or telemetry</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Tools Section */}
      <section id="tools" className="scroll-mt-16 py-16 md:py-20">
        <div className="container space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                Core Toolkit
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
                Four essential utilities, built for precision
              </h2>
            </div>
            <p className="text-sm text-muted-foreground max-w-md">
              Select a tool below to start working with PDFs and images locally on your device.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {tools.map((tool) => (
              <ToolCard key={tool.href} {...tool} />
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="scroll-mt-16 border-y border-border bg-card py-16 md:py-20">
        <div className="container space-y-10">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
              Workflow
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
              How It Works
            </h2>
            <p className="mt-2 text-sm sm:text-base text-muted-foreground">
              Traditional online PDF tools upload your documents to remote servers, process them in a queue, and send them back. FileForge runs the entire document engine inside your browser tab.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {steps.map((item) => (
              <div
                key={item.step}
                className="rounded-lg border border-border bg-background p-6 space-y-3"
              >
                <span className="inline-block rounded bg-secondary px-2.5 py-1 font-mono text-xs font-semibold text-foreground">
                  STEP {item.step}
                </span>
                <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose FileForge */}
      <section className="py-16 md:py-20">
        <div className="container space-y-10">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
              Engineering Principles
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
              Why Choose FileForge
            </h2>
            <p className="mt-2 text-sm sm:text-base text-muted-foreground">
              Designed for professionals who handle sensitive paperwork and expect transparent, predictable results.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {advantages.map((adv) => {
              const Icon = adv.icon
              return (
                <div
                  key={adv.title}
                  className="flex items-start gap-4 rounded-lg border border-border bg-card p-6"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-secondary/70 text-foreground">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-semibold text-foreground">{adv.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {adv.description}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Privacy & Security Section */}
      <section className="border-t border-border bg-card py-16 md:py-20">
        <div className="container">
          <div className="rounded-lg border border-border bg-background p-6 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-700">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>Privacy & Security Architecture</span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                Your documents never touch an external server.
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                FileForge has no backend API, no cloud storage buckets, and no third-party processing endpoints. Every byte stays in your device’s volatile memory and is released as soon as you close the tab. You can even disconnect from the internet after opening FileForge and continue using every tool.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-muted-foreground font-mono">
                <span className="inline-flex items-center gap-1.5">
                  <HardDrive className="h-3.5 w-3.5 text-foreground" />
                  In-Memory ArrayBuffer Processing
                </span>
                <span>·</span>
                <span>Zero Network Payloads</span>
                <span>·</span>
                <span>Verifiable in DevTools</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 shrink-0">
              <Button asChild variant="outline">
                <Link to="/privacy">Read Privacy Policy</Link>
              </Button>
              <Button asChild>
                <Link to="/compress">Start Processing Files</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
