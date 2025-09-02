'use client'

import { useEffect, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useUserRole } from '@/hooks/use-user-role'
import { toast } from 'sonner'

export function LoginToast() {
  const pathname = usePathname()
  const router = useRouter()
  const { userRole, isConnected, dashboardRoute } = useUserRole()
  const hasShownConnectToast = useRef(false)
  const hasShownDisconnectToast = useRef(false)
  const previousConnectionState = useRef(isConnected)

  // useEffect(() => {
  //   // Check if user just connected (changed from disconnected to connected)
  //   const justConnected = !previousConnectionState.current && isConnected

  //   // Check if user just disconnected (changed from connected to disconnected)
  //   const justDisconnected = previousConnectionState.current && !isConnected

  //   // Handle login detection globally (works from any page)
  //   if (justConnected && !hasShownConnectToast.current) {
  //     hasShownConnectToast.current = true

  //     const getRoleDisplayName = (role: string) => {
  //       switch (role) {
  //         case 'admin':
  //           return 'Administrator'
  //         case 'institution':
  //           return 'Institution'
  //         case 'student':
  //           return 'Student'
  //         case 'guest':
  //           return 'Guest'
  //         default:
  //           return 'User'
  //       }
  //     }

  //     if (userRole === 'guest') {
  //       // Show toast immediately for guests
  //       toast.success('Successfully logged in as Guest!', {
  //         duration: 3000,
  //       })
  //     } else {
  //       // Store login state in sessionStorage for role-specific users and redirect
  //       sessionStorage.setItem(
  //         'justLoggedIn',
  //         JSON.stringify({
  //           role: userRole,
  //           displayName: getRoleDisplayName(userRole),
  //           timestamp: Date.now(),
  //         })
  //       )

  //       // Redirect to dashboard
  //       router.push(dashboardRoute)
  //     }
  //   }

  //   // Handle disconnect toast
  //   if (justDisconnected && !hasShownDisconnectToast.current) {
  //     hasShownDisconnectToast.current = true

  //     toast.info('Wallet disconnected successfully', {
  //       duration: 2500,
  //     })
  //   }

  //   // Update previous connection state
  //   previousConnectionState.current = isConnected
  // }, [isConnected, userRole, dashboardRoute, router])

  // useEffect(() => {
  //   // Check if user just logged in by looking at sessionStorage (for role-specific users)
  //   const justLoggedInData = sessionStorage.getItem('justLoggedIn')

  //   if (justLoggedInData && isConnected) {
  //     try {
  //       const loginData = JSON.parse(justLoggedInData)
  //       const { role, displayName, timestamp } = loginData

  //       // Check if the login was recent (within last 10 seconds) and user is on correct dashboard
  //       const isRecentLogin = Date.now() - timestamp < 10000
  //       const isOnCorrectDashboard =
  //         (role === 'admin' && pathname.startsWith('/admin')) ||
  //         (role === 'institution' && pathname.startsWith('/institution')) ||
  //         (role === 'student' && pathname.startsWith('/student'))

  //       if (isRecentLogin && isOnCorrectDashboard && role === userRole) {
  //         // Clear the flag and show toast
  //         sessionStorage.removeItem('justLoggedIn')

  //         // Small delay to ensure page has loaded
  //         setTimeout(() => {
  //           toast.success(`Successfully logged in as ${displayName}!`, {
  //             duration: 3000,
  //           })
  //         }, 200)
  //       }
  //     } catch {
  //       // Clean up invalid data
  //       sessionStorage.removeItem('justLoggedIn')
  //     }
  //   }
  // }, [pathname, userRole, isConnected])

  // // Reset toast flags when user disconnects/connects
  // useEffect(() => {
  //   if (!isConnected) {
  //     hasShownConnectToast.current = false
  //     sessionStorage.removeItem('justLoggedIn')
  //   } else {
  //     hasShownDisconnectToast.current = false
  //   }
  // }, [isConnected])

  return null // This component doesn't render anything
}
