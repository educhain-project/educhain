'use client'

import { useAccount, useReadContract } from 'wagmi'
import { useEffect, useState } from 'react'
import type { Address } from 'viem'

import { CredentialRegistryABI } from '@/constants/abi'
import { CREDENTIAL_REGISTRY_ADDRESS, IPFS_GATEWAY } from '@/constants'

type EmployerMetadata = {
  institutionName?: string
  // Add other fields if needed based on your metadata structure
}

interface EmployerInfo {
  cid: string
  name: string
  address: Address
}

interface UseEmployerInfoResult {
  employerInfo: EmployerInfo | null
  isLoading: boolean
  error: string | null
  refetch: () => Promise<void>
}

export function useEmployerInfo(
  employerAddress: Address | undefined
): UseEmployerInfoResult {
  const { isConnected } = useAccount()

  const [employerInfo, setEmployerInfo] = useState<EmployerInfo | null>(null)
  const [isLoadingMeta, setIsLoadingMeta] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 1) Fetch CID for the employer
  const {
    data: cidData,
    isLoading: isLoadingCid,
    error: cidError,
    refetch: refetchCid,
  } = useReadContract({
    address: CREDENTIAL_REGISTRY_ADDRESS,
    abi: CredentialRegistryABI,
    functionName: 'getEmployerInfo',
    args: employerAddress ? [employerAddress] : undefined,
    query: {
      enabled: Boolean(isConnected && employerAddress),
      refetchOnWindowFocus: false,
    },
  })


  // 2) Fetch metadata from IPFS
  useEffect(() => {
    let cancelled = false

    async function run() {
      setError(null)

      if (!cidData || !employerAddress) {
        setEmployerInfo(null)
        return
      }

      setIsLoadingMeta(true)
      try {
        const res = await fetch(`${IPFS_GATEWAY}${cidData}`)
        if (!res.ok) {
          throw new Error('Failed to fetch employer metadata')
        }
        const metadata: EmployerMetadata = await res.json()

        const name =
          typeof metadata?.institutionName === 'string'
            ? metadata.institutionName
            : 'Unknown Employer'

        const info: EmployerInfo = {
          cid: cidData,
          name,
          address: employerAddress,
        }

        if (!cancelled) setEmployerInfo(info)
      } catch (e) {
        if (!cancelled) {
          setError(
            e instanceof Error ? e.message : 'Failed to load employer info'
          )
          setEmployerInfo(null)
        }
      } finally {
        if (!cancelled) setIsLoadingMeta(false)
      }
    }

    run()

    return () => {
      cancelled = true
    }
  }, [cidData, employerAddress, IPFS_GATEWAY])

  return {
    employerInfo,
    isLoading: isLoadingCid || isLoadingMeta,
    error: error || (cidError ? cidError.message : null),
    refetch: async () => {
      setEmployerInfo(null)
      setError(null)
      setIsLoadingMeta(false)

      await refetchCid()
    },
  }
}
