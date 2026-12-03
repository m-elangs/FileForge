import React from 'react'
import { ShieldCheck, Lock, EyeOff, ServerOff, Terminal } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export const PrivacyPage: React.FC = () => {
  return (
    <div className="container py-12 md:py-16 max-w-4xl space-y-10">
      <div className="space-y-3 border-b border-border pb-6">
        <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-700">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span>Privacy Policy</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Privacy by Architecture, Not Just Policy.
        </h1>
        <p className="text-base text-muted-foreground leading-relaxed">
          Effective Date: January 1, 2026 · Last Reviewed: {new Date().getFullYear()}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <ServerOff className="h-5 w-5 text-emerald-600 mb-1" />
            <CardTitle className="text-sm">Zero File Uploads</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground leading-relaxed">
            Your PDFs and images are never transmitted to any backend server, API, or cloud bucket.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <EyeOff className="h-5 w-5 text-emerald-600 mb-1" />
            <CardTitle className="text-sm">Zero Tracking or Analytics</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground leading-relaxed">
            We do not collect filenames, document contents, behavioral telemetry, or advertising cookies.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <Lock className="h-5 w-5 text-emerald-600 mb-1" />
            <CardTitle className="text-sm">Volatile RAM Lifecycle</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground leading-relaxed">
            Files exist only in temporary browser memory and are cleared immediately when you close the tab.
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6 text-sm sm:text-base text-foreground/90 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">1. How FileForge Processes Your Files</h2>
          <p className="text-muted-foreground">
            FileForge is a purely static client-side web application. When you drag and drop or select a file, your browser reads the file locally using standard HTML5 <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-foreground">File</code> and <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-foreground">ArrayBuffer</code> APIs. Compression, PDF merging, page organization, thumbnail rendering, and ZIP packaging run inside your own device’s CPU and RAM.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">2. Personal Information & Accounts</h2>
          <p className="text-muted-foreground">
            FileForge does not implement user accounts, sign-ups, login forms, databases, or payment processors. We cannot sell, share, or leak your personal data or documents because we never receive or store them in the first place.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">3. Cookies & Local Storage</h2>
          <p className="text-muted-foreground">
            FileForge does not set third-party tracking cookies or persist your uploaded documents in <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-foreground">localStorage</code> or <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-foreground">IndexedDB</code>. Exported files are written to your device only when you explicitly click a Download button.
          </p>
        </section>

        <section className="rounded-lg border border-border bg-card p-6 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-foreground">
            <Terminal className="h-4 w-4 text-primary" />
            <h2>How to Verify This Yourself</h2>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            You never have to take our word on trust alone:
          </p>
          <ol className="list-decimal list-inside space-y-1.5 text-sm text-muted-foreground pt-1">
            <li>Open your browser’s Developer Tools and switch to the <strong>Network</strong> tab.</li>
            <li>Upload, compress, merge, organize, or split any file in FileForge.</li>
            <li>Observe that <strong>zero network requests</strong> are sent during file processing—or turn off Wi-Fi completely after loading the app and verify every feature still works.</li>
          </ol>
        </section>
      </div>
    </div>
  )
}
