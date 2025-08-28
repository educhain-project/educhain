'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { ConnectButton } from '@/components/wallet'
import { RoleRedirect } from '@/components/navigation/role-redirect'
import { useUserRole } from '@/hooks/use-user-role'
import {
  Shield,
  GraduationCap,
  Building2,
  Users,
  CheckCircle,
  FileCheck,
  Globe,
  Lock,
  Zap,
  Award,
} from 'lucide-react'

export default function Home() {
  const { isConnected } = useUserRole()

  return (
    <RoleRedirect>
      <div className="min-h-screen">
        {/* Hero Section */}
        <section className="min-h-[calc(100vh-140px)] bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center">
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
                    Register As Institution
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20 bg-white">
          <div className="container mx-auto px-6">
            <div className="text-center mb-16">
              <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
                Why Choose Educhain?
              </h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                Transform how academic credentials are issued, stored, and
                verified with blockchain technology
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              <Card className="text-center hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                    <Shield className="w-8 h-8 text-blue-600" />
                  </div>
                  <CardTitle className="text-xl">
                    Tamper-Proof Security
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    Blockchain technology ensures your credentials cannot be
                    forged or tampered with, providing ultimate security and
                    trust.
                  </CardDescription>
                </CardContent>
              </Card>

              <Card className="text-center hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                    <Zap className="w-8 h-8 text-green-600" />
                  </div>
                  <CardTitle className="text-xl">
                    Instant Verification
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    Verify academic credentials in seconds, not days. Employers
                    can instantly confirm authenticity without lengthy
                    processes.
                  </CardDescription>
                </CardContent>
              </Card>

              <Card className="text-center hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="mx-auto w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mb-4">
                    <Globe className="w-8 h-8 text-purple-600" />
                  </div>
                  <CardTitle className="text-xl">Global Access</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    Access your credentials from anywhere in the world. No
                    physical certificates needed, just secure digital
                    verification.
                  </CardDescription>
                </CardContent>
              </Card>

              <Card className="text-center hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="mx-auto w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mb-4">
                    <Lock className="w-8 h-8 text-orange-600" />
                  </div>
                  <CardTitle className="text-xl">Privacy Protected</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    Your personal data remains private while credential
                    authenticity is publicly verifiable on the blockchain.
                  </CardDescription>
                </CardContent>
              </Card>

              <Card className="text-center hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
                    <FileCheck className="w-8 h-8 text-red-600" />
                  </div>
                  <CardTitle className="text-xl">Easy Management</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    Simple dashboard for institutions to issue credentials and
                    for students to manage their academic achievements.
                  </CardDescription>
                </CardContent>
              </Card>

              <Card className="text-center hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="mx-auto w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mb-4">
                    <Award className="w-8 h-8 text-indigo-600" />
                  </div>
                  <CardTitle className="text-xl">Industry Standard</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    Built on established blockchain standards and protocols,
                    ensuring compatibility and long-term reliability.
                  </CardDescription>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="py-20 bg-gray-50">
          <div className="container mx-auto px-6">
            <div className="text-center mb-16">
              <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
                How It Works
              </h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                Simple, secure, and efficient credential management in three
                easy steps
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="mx-auto w-20 h-20 bg-blue-600 text-white rounded-full flex items-center justify-center text-2xl font-bold mb-6">
                  1
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">
                  Issue Credentials
                </h3>
                <p className="text-gray-600 text-lg">
                  Educational institutions register on the platform and issue
                  digital credentials to students upon completion of courses or
                  degrees.
                </p>
              </div>

              <div className="text-center">
                <div className="mx-auto w-20 h-20 bg-green-600 text-white rounded-full flex items-center justify-center text-2xl font-bold mb-6">
                  2
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">
                  Store Securely
                </h3>
                <p className="text-gray-600 text-lg">
                  Credentials are stored on the blockchain with cryptographic
                  security, making them tamper-proof and permanently accessible.
                </p>
              </div>

              <div className="text-center">
                <div className="mx-auto w-20 h-20 bg-purple-600 text-white rounded-full flex items-center justify-center text-2xl font-bold mb-6">
                  3
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">
                  Verify Instantly
                </h3>
                <p className="text-gray-600 text-lg">
                  Employers and third parties can instantly verify the
                  authenticity of credentials without contacting the issuing
                  institution.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* User Types Section */}
        <section className="py-20 bg-white">
          <div className="container mx-auto px-6">
            <div className="text-center mb-16">
              <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
                For Everyone in Education
              </h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                Educhain serves the entire educational ecosystem with tailored
                solutions
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader className="text-center">
                  <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                    <Building2 className="w-8 h-8 text-blue-600" />
                  </div>
                  <CardTitle className="text-2xl">For Institutions</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 text-gray-600">
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      Issue digital credentials instantly
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      Batch process multiple credentials
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      Reduce administrative overhead
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      Enhance institutional reputation
                    </li>
                  </ul>
                  <div className="mt-6">
                    <Link href="/register">
                      <Button className="w-full">Register Institution</Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader className="text-center">
                  <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                    <GraduationCap className="w-8 h-8 text-green-600" />
                  </div>
                  <CardTitle className="text-2xl">For Students</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 text-gray-600">
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      Own your credentials forever
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      Share with employers instantly
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      No risk of document loss
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      Global recognition
                    </li>
                  </ul>
                  <div className="mt-6">
                    <ConnectButton className="w-full" />
                  </div>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader className="text-center">
                  <div className="mx-auto w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mb-4">
                    <Users className="w-8 h-8 text-purple-600" />
                  </div>
                  <CardTitle className="text-2xl">For Employers</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 text-gray-600">
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      Verify credentials instantly
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      No verification delays
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      100% authentic guarantees
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      Batch verification support
                    </li>
                  </ul>
                  <div className="mt-6">
                    <Link href="/verify">
                      <Button variant="outline" className="w-full">
                        Verify Credentials
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 bg-gradient-to-r from-blue-600 to-purple-600 text-white">
          <div className="container mx-auto px-6 text-center">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Ready to Get Started?
            </h2>
            <p className="text-xl mb-8 max-w-2xl mx-auto opacity-90">
              Join the future of academic credential verification. Secure,
              instant, and globally trusted.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {!isConnected && (
                <ConnectButton
                  size="lg"
                  className="w-full sm:w-auto text-lg px-8 py-4 h-auto bg-white text-blue-600 hover:bg-gray-100"
                />
              )}
              <Link href="/register">
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto text-lg px-8 py-4 h-auto border-white text-white hover:bg-white hover:text-blue-600"
                >
                  Register Institution
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </RoleRedirect>
  )
}
