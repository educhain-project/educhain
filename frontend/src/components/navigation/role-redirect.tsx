'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useUserRole } from '@/hooks/use-user-role'
import { toast } from 'sonner'

interface RoleRedirectProps {
  children?: React.ReactNode
}

export function RoleRedirect({ children }: RoleRedirectProps) {
  const router = useRouter()
  const { userRole, isConnected, dashboardRoute } = useUserRole()
  const hasShownConnectToast = useRef(false)
  const hasShownDisconnectToast = useRef(false)
  const previousConnectionState = useRef(isConnected)

  useEffect(() => {
    // Check if user just connected (changed from disconnected to connected)
    const justConnected = !previousConnectionState.current && isConnected
    
    // Check if user just disconnected (changed from connected to disconnected)
    const justDisconnected = previousConnectionState.current && !isConnected
    
    if (justConnected && !hasShownConnectToast.current) {
      hasShownConnectToast.current = true
      
      // Show success toast based on role
      const getRoleDisplayName = (role: string) => {
        switch (role) {
          case 'admin': return 'Administrator'
          case 'institution': return 'Institution'
          case 'student': return 'Student'
          case 'guest': return 'Guest'
          default: return 'User'
        }
      }

      const roleDisplayName = getRoleDisplayName(userRole)
      toast.success(`Successfully logged in as ${roleDisplayName}!`, {
        duration: 3000,
      })
    }

    if (justDisconnected && !hasShownDisconnectToast.current) {
      hasShownDisconnectToast.current = true
      
      toast.info('Wallet disconnected successfully', {
        duration: 2500,
      })
    }

    // Update previous connection state
    previousConnectionState.current = isConnected

    // Only redirect if user is connected and has a specific role
    if (isConnected && userRole !== 'guest') {
      // Small delay to show the toast before redirecting
      const timeout = setTimeout(() => {
        router.push(dashboardRoute)
      }, 1500) // Longer delay to see the toast

      return () => clearTimeout(timeout)
    }
  }, [isConnected, userRole, dashboardRoute, router])

  // Reset toast flags when user disconnects/connects
  useEffect(() => {
    if (!isConnected) {
      hasShownConnectToast.current = false
    } else {
      hasShownDisconnectToast.current = false
    }
  }, [isConnected])

  // Show children (usually the homepage) if not redirecting
  return <>{children}</>
}