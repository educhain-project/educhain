'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useUserRole } from '@/hooks/use-user-role'
import { useAccount } from 'wagmi'

interface RoleRedirectProps {
  children?: React.ReactNode
}

export function RoleRedirect({ children }: RoleRedirectProps) {
  const router = useRouter()
  const { userRole, isConnected, dashboardRoute, isLoadingRole } = useUserRole()
  const { isConnecting, isReconnecting } = useAccount()
  const [isChecking, setIsChecking] = useState(true)

  useEffect(() => {
    setIsChecking(true)

    // Wait for wallet to finish (re)connecting and for role to load to avoid premature redirects
    if (isConnecting || isReconnecting || isLoadingRole) {
      return
    }

    // Redirect connected users based on role; guests (no on-chain role) go to /no-role
    if (isConnected) {
      if (userRole === 'guest') {
        router.replace('/no-role')
      } else {
        router.replace(dashboardRoute)
      }
      setIsChecking(false)
      return
    }

    setIsChecking(false)
  }, [
    isConnected,
    isConnecting,
    isReconnecting,
    isLoadingRole,
    userRole,
    dashboardRoute,
    router,
  ])

  if (isChecking) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="flex items-center gap-3 text-gray-600">
          <div className="h-6 w-6 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin" />
          <span>Loading...</span>
        </div>
      </div>
    )
  }

  // Show children (usually the homepage) if not redirecting
  return <>{children}</>
}
