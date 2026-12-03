import React from 'react'
import { ShieldCheck, Lock, EyeOff, ServerOff, Terminal } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export const PrivacyPage: React.FC = () => {
  return (
    <div className="container py-12 md:py-16 max-w-4xl space-y-10">
      <div className="space-y-3 border-b border-border pb-6">
        <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-700">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span>Kebijakan Privasi</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Privasi Berdasarkan Arsitektur, Bukan Sekadar Janji.
        </h1>
        <p className="text-base text-muted-foreground leading-relaxed">
          Berlaku sejak: 1 Januari 2026 · Terakhir ditinjau: {new Date().getFullYear()}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <ServerOff className="h-5 w-5 text-emerald-600 mb-1" />
            <CardTitle className="text-sm">Nol Upload File</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground leading-relaxed">
            PDF dan gambar Anda tidak pernah dikirim ke server backend, API, atau penyimpanan cloud mana pun.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <EyeOff className="h-5 w-5 text-emerald-600 mb-1" />
            <CardTitle className="text-sm">Tanpa Pelacakan & Analitik</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground leading-relaxed">
            Kami tidak mengumpulkan nama file, isi dokumen, telemetri perilaku, atau cookie iklan.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <Lock className="h-5 w-5 text-emerald-600 mb-1" />
            <CardTitle className="text-sm">Siklus Memori RAM Sementara</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground leading-relaxed">
            File hanya berada di memori browser sementara dan langsung terhapus saat Anda menutup tab.
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6 text-sm sm:text-base text-foreground/90 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">1. Bagaimana FileForge Memproses File Anda</h2>
          <p className="text-muted-foreground">
            FileForge adalah aplikasi web statis yang berjalan sepenuhnya di sisi klien (client-side). Saat Anda memilih atau menarik file, browser membacanya secara lokal menggunakan HTML5 <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-foreground">File</code> dan <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-foreground">ArrayBuffer</code> API. Kompresi, penggabungan PDF, pengaturan halaman, pembuatan thumbnail, dan pengemasan ZIP berjalan di CPU dan RAM perangkat Anda sendiri.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">2. Informasi Pribadi & Akun</h2>
          <p className="text-muted-foreground">
            FileForge tidak memiliki sistem akun, pendaftaran, form login, database, ataupun pemroses pembayaran. Kami tidak dapat menjual, membagikan, atau membocorkan dokumen Anda karena kami tidak pernah menerima maupun menyimpannya.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">3. Cookie & Penyimpanan Lokal</h2>
          <p className="text-muted-foreground">
            FileForge tidak memasang cookie pelacakan pihak ketiga atau menyimpan dokumen yang Anda unggah ke dalam <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-foreground">localStorage</code> maupun <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-foreground">IndexedDB</code>. File hasil hanya disimpan ke perangkat Anda saat Anda mengklik tombol Unduh.
          </p>
        </section>

        <section className="rounded-lg border border-border bg-card p-6 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-foreground">
            <Terminal className="h-4 w-4 text-primary" />
            <h2>Cara Memverifikasi Sendiri</h2>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Anda dapat membuktikan klaim ini secara langsung kapan saja:
          </p>
          <ol className="list-decimal list-inside space-y-1.5 text-sm text-muted-foreground pt-1">
            <li>Buka Developer Tools di browser Anda lalu pilih tab <strong>Network</strong>.</li>
            <li>Unggah, kompres, gabungkan, atur halaman, atau pisahkan file apa pun di FileForge.</li>
            <li>Perhatikan bahwa <strong>tidak ada permintaan jaringan (network request)</strong> yang dikirim saat pemrosesan file—atau matikan Wi-Fi setelah halaman dimuat dan pastikan semua fitur tetap bekerja.</li>
          </ol>
        </section>
      </div>
    </div>
  )
}
