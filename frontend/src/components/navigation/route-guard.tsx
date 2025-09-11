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

const publicRoutes = ['/verify', '/register']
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
  const { userRole, isConnected, dashboardRoute } = useUserRole()
  const { isConnecting, isReconnecting } = useAccount()
  const [isChecking, setIsChecking] = useState(true)
  const [lastRedirect, setLastRedirect] = useState<string | null>(null)

  const requiredRoles = useMemo(() => {
    return Object.entries(routePermissions).find(([route]) =>
      pathname.startsWith(route)
    )?.[1]
  }, [pathname])

  useEffect(() => {
    setIsChecking(true)

    // Wait for wallet to finish (re)connecting to avoid premature redirects
    if (isConnecting || isReconnecting) {
      return
    }

    // Prevent rapid redirects - add a small delay
    const timer = setTimeout(() => {
      // If route requires specific role
      if (requiredRoles) {
        if (!isConnected || !requiredRoles.includes(userRole)) {
          if (lastRedirect !== '/') {
            setLastRedirect('/')
            router.replace('/')
          }
          setIsChecking(false)
          return
        }
      }

      // Restrict role-specific users from accessing public routes
      if (isConnected && roleSpecificUsers.includes(userRole)) {
        if (publicRoutes.includes(pathname)) {
          if (lastRedirect !== dashboardRoute) {
            setLastRedirect(dashboardRoute)
            router.replace(dashboardRoute)
          }
          setIsChecking(false)
          return
        }
      }

      // Handle logout - if user was on a role-specific page and disconnects
      if (
        !isConnected &&
        pathname !== '/' &&
        pathname !== '/verify' &&
        pathname !== '/register'
      ) {
        const isRoleSpecificRoute = Object.keys(routePermissions).some(
          (route) => pathname.startsWith(route)
        )
        if (isRoleSpecificRoute) {
          if (lastRedirect !== '/') {
            setLastRedirect('/')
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
    userRole,
    pathname,
    router,
    requiredRoles,
    dashboardRoute,
    lastRedirect,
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
