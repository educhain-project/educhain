import { useReadContract } from 'wagmi'
import { CREDENTIAL_REGISTRY_ADDRESS } from '@/constants'
import { CredentialRegistryABI } from '@/constants/abi'
import { useAccount } from 'wagmi'
import { useMemo } from 'react'

export interface EmployerInfo {
  address: string
  cid: string
  name?: string // We might need to parse this from IPFS data in the future
  isValid: boolean
}

/**
 * Hook to fetch employer information from the smart contract
 * Uses the getEmployerInfo contract function to retrieve employer CID
 */
export function useEmployerInfo() {
  const { address, isConnected } = useAccount()

  const {
    data: employerCid,
    isLoading,
    error,
    refetch,
  } = useReadContract({
    address: CREDENTIAL_REGISTRY_ADDRESS,
    abi: CredentialRegistryABI,
    functionName: 'getEmployerInfo',
    args: address ? [address] : undefined,
    query: {
      enabled: Boolean(isConnected && address),
      retry: false,
      refetchOnWindowFocus: false,
    },
  })

  const employerInfo: EmployerInfo | null = useMemo(() => {
    if (!address || !employerCid) return null
    
    return {
      address,
      cid: employerCid as string,
      name: `Employer ${address.slice(0, 6)}...${address.slice(-4)}`, // Fallback name
      isValid: true,
    }
  }, [address, employerCid])

  // Transform error message for better UX
  const friendlyError = useMemo(() => {
    if (!error) return null
    const errorString = String(error)
    if (errorString.includes('not a Employer') || errorString.includes('not an Employer')) {
      return 'This wallet address is not registered as an employer. Please register as an employer first.'
    }
    return errorString
  }, [error])

  return {
    employerInfo,
    isLoading,
    error: friendlyError,
    refetch,
  }
}
