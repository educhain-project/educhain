import type { Metadata } from 'next'
import './globals.css'
import { Header, Footer } from '@/components/layout'
import { Providers } from '@/components/providers'
import { RouteGuard } from '@/components/navigation/route-guard'
import { LoginToast } from '@/components/navigation/login-toast'
import { Toaster } from '@/components/ui/sonner'

export const metadata: Metadata = {
  title: 'Educhain - Decentralized Academic Credential Verification',
  description:
    'Blockchain-based system for issuing, managing, and verifying academic credentials',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning={true}>
      <body
        className="antialiased min-h-screen flex flex-col"
        suppressHydrationWarning={true}
      >
        <Providers>
          <RouteGuard>
            <LoginToast />
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </RouteGuard>
          <Toaster />
        </Providers>
      </body>
    </html>
  )
}
