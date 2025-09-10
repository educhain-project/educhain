'use client'

import { useMemo } from 'react'
import { useAccount, useReadContract } from 'wagmi'
import type { UserRole } from '@/types'
import { CredentialRegistryABI } from '@/abis/CredentialRegistry'
const contractAddress = '0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9'; 
// Enum mapping from the smart contract
const roleMap: { [key: number]: UserRole } = {
  0: 'guest',
  1: 'institution',
  2: 'admin',
  3: 'guest', // Pending institution is treated as a guest until approved
  4: 'employer',
};

export function useUserRole() {
  const { address, isConnected } = useAccount()
  // --- Fetch the user's role directly from the smart contract ---
  const { data: contractRole, isLoading: isLoadingRole } = useReadContract({
    address: contractAddress,
    abi: CredentialRegistryABI,
    functionName: 'getRole',
    // Pass the connected address as an argument to the getRole function
    args: address ? [address] : undefined,
    // Only run this query if the user is connected
    query: {
      enabled: isConnected && !!address,
    }
  });
  const userRole: UserRole = useMemo(() => {
    if (!isConnected || !address || isLoadingRole || typeof contractRole !== 'number') {
      return 'guest';
    }
    // Use the roleMap to convert the number from the contract to a string role
    return roleMap[contractRole as number] || 'guest';
  }, [address, isConnected, contractRole, isLoadingRole]);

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
    isLoadingRole,
    dashboardRoute,
  }
}
