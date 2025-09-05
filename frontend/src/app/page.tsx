'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ConnectButton } from '@/components/wallet'
import { RoleRedirect } from '@/components/navigation/role-redirect'
import { useUserRole } from '@/hooks/use-user-role'

export default function Home() {
  const { isConnected } = useUserRole()

  return (
    <RoleRedirect>
      <div className="min-h-screen">
        {/* Hero Section */}
        <section className="min-h-[calc(100vh)] bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center">
          <div className="container mx-auto px-6">
            <div className="text-center max-w-5xl mx-auto">
              <h1 className="text-6xl md:text-7xl lg:text-8xl font-extrabold text-gray-900 mb-8 leading-tight tracking-tight">
                Secure Academic
                <br />
                <span className="text-blue-600">Credentials</span>
              </h1>

              <p className="text-xl md:text-2xl text-gray-600 mb-12 max-w-4xl mx-auto leading-relaxed font-light">
                Blockchain-based platform for issuing, managing, and verifying
                academic credentials with tamper-proof security.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                {!isConnected && (
                  <div className="group">
                    <ConnectButton
                      size="lg"
                      className="w-full sm:w-auto text-lg px-8 py-4 h-auto shadow-lg hover:shadow-xl transition-all duration-300 group-hover:scale-105"
                    />
                  </div>
                )}
                <Link href="/verify" className="group">
                  <Button
                    size="lg"
                    className="w-full sm:w-auto text-lg px-8 py-4 h-auto shadow-lg hover:shadow-xl transition-all duration-300 group-hover:scale-105"
                  >
                    Verify Credentials
                  </Button>
                </Link>
                <Link href="/register" className="group">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full sm:w-auto text-lg px-8 py-4 h-auto shadow-lg hover:shadow-xl transition-all duration-300 group-hover:scale-105"
                  >
                    Register
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </RoleRedirect>
  )
}
