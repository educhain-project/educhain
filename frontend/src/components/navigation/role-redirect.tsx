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

  // useEffect(() => {
  //   // Redirect role-specific users immediately (login detection handled by LoginToast globally)
  //   if (isConnected && userRole !== 'guest') {
  //     router.push(dashboardRoute)
  //   }
  // }, [isConnected, userRole, dashboardRoute, router])

  // Show children (usually the homepage) if not redirecting
  return <>{children}</>
}
