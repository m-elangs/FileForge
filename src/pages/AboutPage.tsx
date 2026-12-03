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
    role: 'Rendering halaman PDF lokal berakurasi tinggi dan pembuatan pratinjau thumbnail visual.',
  },
  {
    name: 'pdf-lib',
    role: 'Penggabungan PDF lossless, pengurutan halaman, rotasi, ekstraksi, dan optimasi object-stream.',
  },
  {
    name: 'HTML5 Canvas & Image Compression',
    role: 'Encoding JPEG, PNG, dan WebP di sisi klien, pengubahan ukuran, serta downsampling gambar tertanam.',
  },
  {
    name: 'JSZip',
    role: 'Pengemasan arsip di dalam memori sehingga hasil multi-file dapat diunduh sekaligus dalam satu klik.',
  },
]

export const AboutPage: React.FC = () => {
  return (
    <div className="container py-12 md:py-16 max-w-4xl space-y-12">
      <div className="space-y-3 border-b border-border pb-6">
        <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-primary">
          <FileStack className="h-4 w-4" />
          <span>Tentang FileForge</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Dibangun untuk Alur Kerja Dokumen Lokal yang Cepat dan Jujur.
        </h1>
        <p className="text-base text-muted-foreground leading-relaxed max-w-2xl">
          FileForge hadir untuk mengatasi masalah sederhana: pekerjaan harian seperti menggabungkan dua PDF, memutar halaman hasil pindaian, atau memperkecil ukuran gambar seharusnya tidak memaksa Anda mengunggah dokumen pribadi ke server asing atau terhalang paywall.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">Rekayasa Local-First</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground leading-relaxed">
            Browser modern sudah sangat mumpuni untuk memproses dokumen. Dengan menjalankan manipulasi PDF dan kompresi gambar langsung di perangkat pengguna, FileForge menghilangkan waktu tunggu upload serta risiko kebocoran data sekaligus.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <CardTitle className="text-base">Metrik Output yang Transparan</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground leading-relaxed">
            Kompresi file tunduk pada hukum matematika, bukan sekadar pemasaran. Saat PDF atau gambar sudah terkompresi optimal, FileForge menyampaikannya dengan jujur alih-alih mengklaim penghematan palsu atau merusak ketajaman teks tanpa peringatan.
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-primary" />
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            Teknologi Inti Client-Side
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
            Siap mengelola dokumen Anda?
          </h3>
          <p className="text-sm text-muted-foreground">
            Langsung gunakan alat yang Anda butuhkan—tanpa perlu registrasi.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button asChild variant="outline" size="sm">
            <Link to="/organize-pdf">Atur Halaman PDF</Link>
          </Button>
          <Button asChild size="sm">
            <Link to="/compress">
              <span>Kompres File</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
