'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useUserRole } from '@/hooks/use-user-role'
import { Header, Footer } from '@/components/layout'
import { useAccount } from 'wagmi'

const routePermissions: Record<string, string[]> = {
  '/admin': ['admin'],
  '/institution': ['institution'],
  '/student': ['student'],
  '/employer': ['employer'],
  '/pending': ['pending'],
}

const roleSpecificUsers = [
  'admin',
  'institution',
  'student',
  'employer',
  'pending',
]

interface RouteGuardProps {
  children: React.ReactNode
}

export function RouteGuard({ children }: RouteGuardProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { userRole, isConnected, dashboardRoute, isLoadingRole } = useUserRole()
  const { isConnecting, isReconnecting } = useAccount()
  const [isChecking, setIsChecking] = useState(true)

  const requiredRoles = useMemo(() => {
    return Object.entries(routePermissions).find(([route]) =>
      pathname.startsWith(route)
    )?.[1]
  }, [pathname])

  useEffect(() => {
    setIsChecking(true)

    // Wait for wallet to finish (re)connecting and role to load to avoid premature redirects
    if (isConnecting || isReconnecting || isLoadingRole) {
      return
    }

    // Prevent rapid redirects - add a small delay
    const timer = setTimeout(() => {
      // If route requires specific role
      if (requiredRoles) {
        if (!isConnected || !requiredRoles.includes(userRole)) {
          if (pathname !== '/') {
            router.replace('/')
          }
          setIsChecking(false)
          return
        }
      }

      // Restrict role-specific users from accessing public routes
      if (isConnected && roleSpecificUsers.includes(userRole)) {
        if (pathname === '/') {
          if (pathname !== dashboardRoute) {
            router.replace(dashboardRoute)
          }
          setIsChecking(false)
          return
        }
      }

      // Redirect connected guests (no on-chain role) to /no-role, except when on /register or already on /no-role
      if (isConnected && userRole === 'guest') {
        if (pathname !== '/register' && pathname !== '/no-role') {
          router.replace('/no-role')
          setIsChecking(false)
          return
        }
      }

      // Handle logout - if user was on a role-specific page and disconnects
      if (!isConnected && pathname !== '/' && pathname !== '/register') {
        // If user disconnects while on /no-role, send them to home
        if (pathname === '/no-role') {
          router.replace('/')
          setIsChecking(false)
          return
        }

        const isRoleSpecificRoute = Object.keys(routePermissions).some(
          (route) => pathname.startsWith(route)
        )
        if (isRoleSpecificRoute) {
          if (pathname !== '/') {
            router.replace('/')
          }
          setIsChecking(false)
          return
        }
      }

      setIsChecking(false)
    }, 100) // Small delay to prevent rapid redirects

    return () => clearTimeout(timer)
  }, [
    isConnected,
    isConnecting,
    isReconnecting,
    isLoadingRole,
    userRole,
    pathname,
    router,
    requiredRoles,
    dashboardRoute,
  ])

  if (isChecking) {
    return (
      <>
        <Header />
        <div className="flex-1 flex items-center justify-center py-24">
          <div className="flex items-center gap-3 text-gray-600">
            <div className="h-6 w-6 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin" />
            <span>Loading...</span>
          </div>
        </div>
        <Footer />
      </>
    )
  }

  return <>{children}</>
}
