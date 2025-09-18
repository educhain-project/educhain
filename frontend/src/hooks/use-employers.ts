'use client'

import { useReadContract } from 'wagmi'
import { CREDENTIAL_REGISTRY_ADDRESS } from '@/constants'
import { CredentialRegistryABI } from '@/constants/abi'
import type { Employer } from '@/types'
import { useInstitutionMetadata, mapToEmployer } from '@/app/admin/use-institution-metadata'

type OnChainInstitution = {
  addr: `0x${string}`
  cid: string
  role: number
}

export function useEmployers() {
  const {
    data: onChainEmployers,
    isLoading: isLoadingOnChain,
    error: onChainError,
    refetch: refetchOnChain,
  } = useReadContract({
    address: CREDENTIAL_REGISTRY_ADDRESS,
    abi: CredentialRegistryABI,
    functionName: 'getEmployers',
    query: {
      enabled: true,
      refetchOnWindowFocus: false,
    },
  })

  const {
    institutions: employers,
    isLoading: isLoadingMeta,
    error: metaError,
  } = useInstitutionMetadata<Employer>({
    data: onChainEmployers as readonly OnChainInstitution[] | undefined,
    mapToFormat: mapToEmployer,
    errorToastId: 'ipfs-employer-fetch',
    errorMessage: 'Failed to load employer details',
  })

  return {
    employers,
    isLoading: isLoadingOnChain || isLoadingMeta,
    error: metaError || (onChainError ? String(onChainError) : null),
    refetch: async () => {
      await refetchOnChain()
    },
  }
}