'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { ConnectButton } from '@/components/wallet'
import { useUserRole } from '@/hooks/use-user-role'
import { GraduationCapIcon } from 'lucide-react'

export function Header() {
  const pathname = usePathname()
  const { userRole, isConnected, dashboardRoute } = useUserRole()

  // Check if we're on a role-specific page
  const isOnRoleSpecificPage = () => {
    const roleSpecificRoutes = [
      '/admin',
      '/institution',
      '/student',
      '/employer',
      '/pending',
    ]
    return roleSpecificRoutes.some((route) => pathname.startsWith(route))
  }

  // Define navigation based on user role
  const getNavigation = () => {
    // Hide navigation items when on role-specific pages
    if (isOnRoleSpecificPage()) {
      return []
    }

    if (!isConnected) {
      return [
        { name: 'Home', href: '/' },
        { name: 'Verify', href: '/verify' },
        { name: 'Register', href: '/register' },
      ]
    }

    // Role-specific users should only see their dashboard navigation
    // They are not allowed to access public routes like verify/register
    switch (userRole) {
      case 'admin':
        return [
          { name: 'Dashboard', href: '/admin' },
          { name: 'Institutions', href: '/admin/institutions' },
        ]
      case 'institution':
        return [
          { name: 'Dashboard', href: '/institution' },
          { name: 'Issue Credential', href: '/institution/issue' },
          { name: 'My Credentials', href: '/institution/credentials' },
        ]
      case 'student':
        return [{ name: 'My Credentials', href: '/student' }]
      case 'employer':
        return [{ name: 'Dashboard', href: '/employer' }]
      case 'pending':
        return [{ name: 'Application Status', href: '/pending' }]
      default: // guest - only guests can access public routes
        return [
          { name: 'Home', href: '/' },
          { name: 'Verify', href: '/verify' },
          { name: 'Register', href: '/register' },
        ]
    }
  }

  const navigation = getNavigation()

  // Logo should redirect to user's dashboard if connected with a role, otherwise home
  const logoHref = isConnected && userRole !== 'guest' ? dashboardRoute : '/'

  return (
    <header className="bg-white shadow-sm border-b">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <Link href={logoHref} className="flex items-center space-x-2">
            <GraduationCapIcon className="w-6 h-6 text-blue-600" />
            <span className="text-xl font-bold text-gray-900">Educhain</span>
          </Link>

          <nav className="hidden md:flex space-x-6">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  'px-3 py-2 text-sm font-medium transition-colors rounded-md',
                  pathname === item.href
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                )}
              >
                {item.name}
              </Link>
            ))}
          </nav>

          <div className="flex items-center space-x-3">
            <ConnectButton size="default" />
          </div>
        </div>
      </div>
    </header>
  )
}
