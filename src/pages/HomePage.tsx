import React from 'react'
import { Link } from 'react-router-dom'
import {
  Minimize2,
  Combine,
  LayoutGrid,
  Scissors,
  ArrowLeftRight,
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
    title: 'Kompres File',
    description:
      'Perkecil ukuran file JPG, PNG, WebP, dan PDF dengan kontrol kualitas, ubah resolusi, serta metrik penghematan yang transparan.',
    href: '/compress',
    icon: Minimize2,
    formats: 'JPG · PNG · WEBP · PDF',
    ctaLabel: 'Kompres File',
  },
  {
    title: 'Gabung PDF',
    description:
      'Gabungkan beberapa dokumen PDF menjadi satu file. Drag and drop untuk mengatur urutan dokumen sebelum digabungkan.',
    href: '/merge-pdf',
    icon: Combine,
    formats: 'Multi-PDF',
    ctaLabel: 'Gabung PDF',
  },
  {
    title: 'Atur Halaman PDF',
    description:
      'Kelola setiap halaman PDF secara visual. Geser urutan, putar, duplikat, hapus, atau ekstrak halaman dengan pratinjau thumbnail.',
    href: '/organize-pdf',
    icon: LayoutGrid,
    formats: 'Visual Grid',
    ctaLabel: 'Atur Halaman',
  },
  {
    title: 'Pisah PDF',
    description:
      'Bagi PDF berukuran besar berdasarkan rentang halaman, interval tetap, atau ekstrak halaman pilihan ke dalam arsip ZIP.',
    href: '/split-pdf',
    icon: Scissors,
    formats: 'Rentang · ZIP',
    ctaLabel: 'Pisah PDF',
  },
  {
    title: 'Konversi File',
    description:
      'Ubah format gambar ke PDF, Word (.docx) & PowerPoint (.pptx) ke PDF, PDF ke gambar, hingga konversi format gambar & teks.',
    href: '/convert',
    icon: ArrowLeftRight,
    formats: 'JPG · DOCX · PPTX · PDF',
    ctaLabel: 'Konversi File',
  },
]

const steps = [
  {
    step: '01',
    title: 'Pilih file dari perangkat Anda',
    description:
      'Tarik dan lepas PDF atau gambar ke area kerja. File dibaca langsung di memori browser lokal—tidak pernah diunggah ke internet.',
  },
  {
    step: '02',
    title: 'Atur & proses secara lokal',
    description:
      'Sesuaikan kualitas kompresi, atur ulang halaman secara visual, atau tentukan rentang pemisahan. Proses berjalan seketika di CPU Anda.',
  },
  {
    step: '03',
    title: 'Unduh hasil secara langsung',
    description:
      'Simpan dokumen hasil optimasi satu per satu atau gabungkan seluruh hasil ke dalam satu file ZIP—tanpa watermark atau batas kuota.',
  },
]

const advantages = [
  {
    icon: Lock,
    title: 'Tanpa Upload ke Server',
    description:
      'Kontrak rahasia, laporan keuangan, dan dokumen pribadi tidak pernah meninggalkan perangkat Anda. Semua proses berjalan di memori browser.',
  },
  {
    icon: Zap,
    title: 'Bebas Antrean & Waktu Upload',
    description:
      'Tidak perlu menunggu upload dan download PDF puluhan MB di koneksi lambat. Pemrosesan lokal dimulai seketika saat file dipilih.',
  },
  {
    icon: FileCheck2,
    title: 'Kualitas Dokumen Tetap Tajam',
    description:
      'Menjaga ketajaman vector, dimensi halaman, metadata rotasi, serta teks yang dapat diseleksi saat menggabung, memisah, atau mengoptimasi.',
  },
  {
    icon: WifiOff,
    title: 'Tanpa Akun, Biaya, atau Batas Kuota',
    description:
      'Gunakan seluruh fitur tanpa perlu mendaftar, tanpa batas jumlah file harian, dan tanpa watermark. Tetap bekerja offline setelah dimuat.',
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
              <span>Toolkit File & PDF Client-Side · Tanpa Upload Cloud</span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl sm:leading-[1.12]">
              Semua yang Anda Butuhkan untuk Mengelola File.
            </h1>

            <p className="max-w-2xl text-base text-muted-foreground sm:text-lg leading-relaxed">
              Kompres, ubah format, gabungkan, atur halaman, dan pisahkan dokumen Anda langsung di browser.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button size="lg" onClick={() => scrollToSection('tools')}>
                <span>Jelajahi Alat</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => scrollToSection('how-it-works')}
              >
                Pelajari Lebih Lanjut
              </Button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-6 border-t border-border max-w-xl text-xs text-muted-foreground">
              <div>
                <p className="font-mono font-semibold text-foreground text-sm">100% Lokal</p>
                <p>Diproses di RAM browser</p>
              </div>
              <div>
                <p className="font-mono font-semibold text-foreground text-sm">Tanpa Batas File</p>
                <p>Proses batch & ekspor ZIP</p>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <p className="font-mono font-semibold text-foreground text-sm">Tanpa Daftar</p>
                <p>Bebas akun & pelacakan</p>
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
                Alat Utama
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
                Lima utilitas esensial yang dirancang untuk presisi
              </h2>
            </div>
            <p className="text-sm text-muted-foreground max-w-md">
              Pilih alat di bawah ini untuk mulai mengolah PDF dan gambar secara lokal di perangkat Anda.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
              Alur Kerja
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
              Cara Kerja
            </h2>
            <p className="mt-2 text-sm sm:text-base text-muted-foreground">
              Situs PDF online biasa mengunggah dokumen Anda ke server jarak jauh, memprosesnya dalam antrean, lalu mengirimkannya kembali. FileForge menjalankan seluruh mesin dokumen langsung di dalam tab browser Anda.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {steps.map((item) => (
              <div
                key={item.step}
                className="rounded-lg border border-border bg-background p-6 space-y-3"
              >
                <span className="inline-block rounded bg-secondary px-2.5 py-1 font-mono text-xs font-semibold text-foreground">
                  LANGKAH {item.step}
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
              Prinsip Rekayasa
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
              Mengapa Memilih FileForge
            </h2>
            <p className="mt-2 text-sm sm:text-base text-muted-foreground">
              Dirancang untuk profesional yang menangani dokumen sensitif serta menginginkan hasil yang transparan dan dapat diprediksi.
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
                <span>Arsitektur Privasi & Keamanan</span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                Dokumen Anda tidak pernah menyentuh server eksternal.
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                FileForge tidak memiliki backend API, cloud storage, maupun layanan pemrosesan pihak ketiga. Setiap byte tetap berada di memori sementara perangkat Anda dan langsung dibersihkan saat tab ditutup. Anda bahkan bisa memutus koneksi internet setelah membuka FileForge dan tetap menggunakan seluruh fiturnya.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-muted-foreground font-mono">
                <span className="inline-flex items-center gap-1.5">
                  <HardDrive className="h-3.5 w-3.5 text-foreground" />
                  Pemrosesan ArrayBuffer di Memori
                </span>
                <span>·</span>
                <span>Nol Payload Jaringan</span>
                <span>·</span>
                <span>Dapat Diverifikasi di DevTools</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 shrink-0">
              <Button asChild variant="outline">
                <Link to="/privacy">Baca Kebijakan Privasi</Link>
              </Button>
              <Button asChild>
                <Link to="/compress">Mulai Proses File</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
