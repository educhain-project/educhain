'use client'

import { useMemo } from 'react'
import { useAccount, useReadContract } from 'wagmi'
import type { UserRole } from '@/types'
import { CredentialRegistryABI } from '@/abis/CredentialRegistry'
import { CREDENTIAL_REGISTRY_ADDRESS } from '@/constant/addressConstant'

// Enum mapping from the smart contract
const roleMap: { [key: number]: UserRole } = {
  0: 'guest',
  1: 'institution',
  2: 'admin',
  3: 'pending', // Pending institution gets its own role
  4: 'employer',
};

export function useUserRole() {
  const { address, isConnected } = useAccount()
  // --- Fetch the user's role directly from the smart contract ---
  const { data: contractRole, isLoading: isLoadingRole } = useReadContract({
    address: CREDENTIAL_REGISTRY_ADDRESS as `0x${string}`,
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
  const isPending = userRole === 'pending'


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
      case 'pending':
        return '/pending'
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
    isPending,
    isConnected,
    address,
    isLoadingRole,
    dashboardRoute,
  }
}
