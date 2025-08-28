'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useUserRole } from '@/hooks/use-user-role'

interface RoleRedirectProps {
  children?: React.ReactNode
}

export function RoleRedirect({ children }: RoleRedirectProps) {
  const router = useRouter()
  const { userRole, isConnected, dashboardRoute } = useUserRole()

  useEffect(() => {
    // Only redirect if user is connected and has a specific role
    if (isConnected && userRole !== 'guest') {
      // Small delay to ensure proper wallet connection state
      const timeout = setTimeout(() => {
        router.push(dashboardRoute)
      }, 100)

      return () => clearTimeout(timeout)
    }
  }, [isConnected, userRole, dashboardRoute, router])

  // Show children (usually the homepage) if not redirecting
  return <>{children}</>
}
