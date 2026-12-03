import React, { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import {
  FileStack,
  Minimize2,
  Combine,
  LayoutGrid,
  Scissors,
  ArrowLeftRight,
  ShieldCheck,
  Menu,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

const navItems = [
  { to: '/compress', label: 'Kompres', icon: Minimize2 },
  { to: '/merge-pdf', label: 'Gabung PDF', icon: Combine },
  { to: '/organize-pdf', label: 'Atur Halaman', icon: LayoutGrid },
  { to: '/split-pdf', label: 'Pisah PDF', icon: Scissors },
  { to: '/convert', label: 'Konversi', icon: ArrowLeftRight },
]

export const Navbar: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-card/95 backdrop-blur-sm">
      <div className="container flex h-16 items-center justify-between">
        <div className="flex items-center gap-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-foreground transition-opacity hover:opacity-90"
            onClick={() => setMobileOpen(false)}
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-foreground text-background">
              <FileStack className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight">FileForge</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1" aria-label="Main tools">
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-secondary text-foreground'
                        : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                    )
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </NavLink>
              )
            })}
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-4">
          <NavLink
            to="/about"
            className={({ isActive }) =>
              cn(
                'text-sm font-medium transition-colors',
                isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
              )
            }
          >
            Tentang
          </NavLink>
          <NavLink
            to="/privacy"
            className={({ isActive }) =>
              cn(
                'inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/80 px-3 py-1 text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-100/80',
                isActive && 'ring-1 ring-emerald-400'
              )
            }
          >
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>100% Lokal & Privat</span>
          </NavLink>
        </div>

        <div className="flex md:hidden">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-border bg-card md:hidden">
          <div className="container py-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-secondary text-foreground'
                        : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                    )
                  }
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              )
            })}
            <div className="my-2 border-t border-border pt-2 flex items-center justify-between px-3 py-1.5">
              <div className="flex items-center gap-4">
                <Link
                  to="/about"
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                  Tentang Kami
                </Link>
                <Link
                  to="/privacy"
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                  Kebijakan Privasi
                </Link>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Lokal Saja
              </span>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
