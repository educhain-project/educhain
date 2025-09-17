'use client'

import { useMemo } from 'react'
import { useAccount, useReadContract } from 'wagmi'
import type { UserRole } from '@/types'
import { CredentialRegistryABI } from '@/constants/abi'
import { CREDENTIAL_REGISTRY_ADDRESS } from '@/constants'

// Enum mapping from the smart contract
const roleMap: { [key: number]: UserRole } = {
  0: 'student',
  1: 'institution',
  2: 'admin',
  3: 'pending',
  4: 'employer',
}

export function useUserRole() {
  const { address, isConnected } = useAccount()

  const {
    data: contractRole,
    isLoading: isLoadingRole,
    isError,
  } = useReadContract({
    address: CREDENTIAL_REGISTRY_ADDRESS,
    abi: CredentialRegistryABI,
    functionName: 'getRole',
    args: address ? [address] : undefined,
    query: {
      enabled: isConnected && !!address,
    },
  })

  const userRole: UserRole = useMemo(() => {
    if (
      !isConnected ||
      !address ||
      (isLoadingRole && !isError) ||
      contractRole === undefined ||
      contractRole === null
    ) {
      return 'student'
    }

    const roleNumber =
      typeof contractRole === 'bigint'
        ? Number(contractRole)
        : typeof contractRole === 'number'
          ? contractRole
          : 0
    // Default to 'student' if unexpected type

    const mapped = roleMap[roleNumber] || 'student'

    return mapped
  }, [address, isConnected, contractRole, isLoadingRole, isError])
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
        return '/'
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
    isError,
    dashboardRoute,
  }
}
