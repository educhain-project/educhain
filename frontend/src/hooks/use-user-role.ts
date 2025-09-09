'use client'

import { useMemo } from 'react'
import { useAccount } from 'wagmi'
import { mockUsers } from '@/mock'
import type { UserRole } from '@/types'

export function useUserRole() {
  const { address, isConnected } = useAccount()

  const userRole: UserRole = useMemo(() => {
    if (!isConnected || !address) return 'guest'

    // Check session override first to support instant role updates (e.g., employer onboarding)
    let override: UserRole | null = null
    try {
      if (typeof window !== 'undefined') {
        const key = `roleOverride:${address.toLowerCase()}`
        const val = sessionStorage.getItem(key)
        if (
          val === 'admin' ||
          val === 'institution' ||
          val === 'employer' ||
          val === 'student'
        ) {
          override = val as UserRole
        }
      }
    } catch {
      // ignore storage access issues in non-browser environments
    }
    if (override) return override

    // Find user role from mock data
    const user = mockUsers.find(
      (u) => u.address.toLowerCase() === address.toLowerCase()
    )

    const finalRole = user?.role || 'guest'

    return finalRole
  }, [address, isConnected])

  const isAdmin = userRole === 'admin'
  const isInstitution = userRole === 'institution'
  const isStudent = userRole === 'student'
  const isEmployer = userRole === 'employer'
  const isGuest = userRole === 'guest'

  const canAccessRoute = (requiredRole?: UserRole | UserRole[]) => {
    if (!requiredRole) return true

    if (Array.isArray(requiredRole)) {
      return requiredRole.includes(userRole)
    }

    return userRole === requiredRole
  }

  const dashboardRoute = useMemo(() => {
    switch (userRole) {
      case 'admin':
        return '/admin'
      case 'institution':
        return '/institution'
      case 'student':
        return '/student'
      case 'employer':
        return '/employer'
      default:
        return '/verify'
    }
  }, [userRole])

  return {
    userRole,
    isAdmin,
    isInstitution,
    isStudent,
    isEmployer,
    isGuest,
    isConnected,
    address,
    canAccessRoute,
    dashboardRoute,
  }
}
