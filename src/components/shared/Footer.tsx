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
              Utilitas dokumen dan gambar profesional yang berjalan sepenuhnya di dalam browser Anda.
              Tanpa upload ke server, tanpa akun, dan kendali penuh atas file Anda.
            </p>
            <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground pt-1">
              <Lock className="h-3.5 w-3.5 text-emerald-600" />
              <span>File tidak pernah keluar dari perangkat Anda. Semua proses berjalan via WebAssembly & HTML5 API.</span>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground mb-3">
              Alat
            </h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link to="/compress" className="hover:text-foreground transition-colors">
                  Kompres File
                </Link>
              </li>
              <li>
                <Link to="/merge-pdf" className="hover:text-foreground transition-colors">
                  Gabung PDF
                </Link>
              </li>
              <li>
                <Link to="/organize-pdf" className="hover:text-foreground transition-colors">
                  Atur Halaman PDF
                </Link>
              </li>
              <li>
                <Link to="/split-pdf" className="hover:text-foreground transition-colors">
                  Pisah PDF
                </Link>
              </li>
              <li>
                <Link to="/convert" className="hover:text-foreground transition-colors">
                  Konversi File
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
                  Tentang Kami
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-foreground transition-colors">
                  Kebijakan Privasi
                </Link>
              </li>
              <li>
                <Link to="/#how-it-works" className="hover:text-foreground transition-colors">
                  Cara Kerja
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-border pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} FileForge. Toolkit File & PDF Client-Side.</p>
          <p>Tanpa server · Tanpa pelacakan · Dapat bekerja offline setelah dimuat</p>
        </div>
      </div>
    </footer>
  )
}
