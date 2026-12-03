import React, { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Navbar } from '@/components/shared/Navbar'
import { Footer } from '@/components/shared/Footer'
import { HomePage } from '@/pages/HomePage'
import { CompressPage } from '@/pages/CompressPage'
import { MergePdfPage } from '@/pages/MergePdfPage'
import { OrganizePdfPage } from '@/pages/OrganizePdfPage'
import { SplitPdfPage } from '@/pages/SplitPdfPage'
import { ConvertPage } from '@/pages/ConvertPage'
import { PrivacyPage } from '@/pages/PrivacyPage'
import { AboutPage } from '@/pages/AboutPage'

const ScrollManager: React.FC = () => {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.replace('#', ''))
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' })
        return
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname, hash])

  return null
}

export const App: React.FC = () => {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ScrollManager />
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <Navbar />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/compress" element={<CompressPage />} />
            <Route path="/merge-pdf" element={<MergePdfPage />} />
            <Route path="/organize-pdf" element={<OrganizePdfPage />} />
            <Route path="/split-pdf" element={<SplitPdfPage />} />
            <Route path="/convert" element={<ConvertPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  )
}

export default App
