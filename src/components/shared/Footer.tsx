import React from 'react'
import { Link } from 'react-router-dom'
import { FileStack, Lock } from 'lucide-react'

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-border bg-card mt-auto">
      <div className="container py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-foreground text-background">
                <FileStack className="h-3.5 w-3.5" />
              </div>
              <span className="text-base font-bold tracking-tight">FileForge</span>
            </Link>
            <p className="max-w-md text-sm text-muted-foreground leading-relaxed">
              Professional document and image utilities built to run entirely inside your browser.
              Zero server uploads, zero accounts, and complete ownership of your files.
            </p>
            <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground pt-1">
              <Lock className="h-3.5 w-3.5 text-emerald-600" />
              <span>Files never leave your device. All processing runs via WebAssembly & HTML5 APIs.</span>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground mb-3">
              Tools
            </h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link to="/compress" className="hover:text-foreground transition-colors">
                  Compress Files
                </Link>
              </li>
              <li>
                <Link to="/merge-pdf" className="hover:text-foreground transition-colors">
                  Merge PDF
                </Link>
              </li>
              <li>
                <Link to="/organize-pdf" className="hover:text-foreground transition-colors">
                  Organize PDF Pages
                </Link>
              </li>
              <li>
                <Link to="/split-pdf" className="hover:text-foreground transition-colors">
                  Split PDF
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground mb-3">
              Platform
            </h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link to="/about" className="hover:text-foreground transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-foreground transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/#how-it-works" className="hover:text-foreground transition-colors">
                  How It Works
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-border pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} FileForge. Client-side File & PDF Toolkit.</p>
          <p>No servers · No tracking · Works offline once loaded</p>
        </div>
      </div>
    </footer>
  )
}
