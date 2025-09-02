'use client'

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useUserRole } from '@/hooks/use-user-role'

interface RouteGuardProps {
  children: React.ReactNode
}

export function RouteGuard({ children }: RouteGuardProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { userRole, isConnected } = useUserRole()


  // useEffect(() => {
  //   // Define protected routes and their required roles
  //   const routePermissions: Record<string, string[]> = {
  //     '/admin': ['admin'],
  //     '/institution': ['institution'],
  //     '/student': ['student'],
  //   }

  //   // Define public routes that role-specific users should not access
  //   const publicRoutes = ['/verify', '/register']

  //   // Define role-specific users (not guest)
  //   const roleSpecificUsers = ['admin', 'institution', 'student']

  //   // Check if current path requires specific role
  //   const requiredRoles = Object.entries(routePermissions).find(([route]) =>
  //     pathname.startsWith(route)
  //   )?.[1]

  //   // If route requires specific role
  //   if (requiredRoles) {
  //     // If not connected or doesn't have required role, redirect to home
  //     if (!isConnected || !requiredRoles.includes(userRole)) {
  //       router.push('/')
  //       return
  //     }
  //   }

  //   // Restrict role-specific users from accessing public routes
  //   if (isConnected && roleSpecificUsers.includes(userRole)) {
  //     if (publicRoutes.includes(pathname)) {
  //       // Redirect to their appropriate dashboard
  //       const dashboardRoute =
  //         userRole === 'admin'
  //           ? '/admin'
  //           : userRole === 'institution'
  //             ? '/institution'
  //             : '/student'
  //       router.push(dashboardRoute)
  //       return
  //     }
  //   }

  //   // Handle logout - if user was on a role-specific page and disconnects
  //   if (
  //     !isConnected &&
  //     pathname !== '/' &&
  //     pathname !== '/verify' &&
  //     pathname !== '/register'
  //   ) {
  //     // Check if current path is a role-specific route
  //     const isRoleSpecificRoute = Object.keys(routePermissions).some((route) =>
  //       pathname.startsWith(route)
  //     )

  //     if (isRoleSpecificRoute) {
  //       router.push('/')
  //       return
  //     }
  //   }
  // }, [isConnected, userRole, pathname, router])


  return <>{children}</>
}
