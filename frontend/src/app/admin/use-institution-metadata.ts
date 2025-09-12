import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import type {
  InstitutionRegistrationRequest,
  Institution,
  Employer,
} from '@/types'
import type { Address } from 'viem'
import { IPFS_GATEWAY } from '@/constants'

type InstitutionMetadata = {
  institutionName: string
  contactEmail: string
  website: string
  documentCid: string
}

type OnChainInstitution = {
  readonly addr: Address
  readonly cid: string
  readonly role: number
}

type InstitutionFetchConfig<T> = {
  data: readonly OnChainInstitution[] | undefined
  transformToPending?: boolean
  mapToFormat: (info: OnChainInstitution, metadata: InstitutionMetadata) => T
  errorToastId: string
  errorMessage: string
}

export function useInstitutionMetadata<T>(config: InstitutionFetchConfig<T>) {
  const [institutions, setInstitutions] = useState<T[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { data, mapToFormat, errorToastId, errorMessage } = config

  useEffect(() => {
    const fetchMetadata = async () => {
      if (!data || data.length === 0) {
        setInstitutions([])
        setIsLoading(false)
        return
      }

      setIsLoading(true)
      setError(null)

      try {
        const requests = data.map(async (info) => {
          try {
            const response = await fetch(`${IPFS_GATEWAY}${info.cid}`)
            if (!response.ok) {
              throw new Error(`Failed to fetch IPFS data for CID: ${info.cid}`)
            }
            const metadata: InstitutionMetadata = await response.json()

            return mapToFormat(info, metadata)
          } catch {
            // Return error fallback format
            return mapToFormat(info, {
              institutionName: 'Error fetching metadata',
              contactEmail: 'N/A',
              website: 'N/A',
              documentCid: '',
            })
          }
        })

        const settledRequests = await Promise.all(requests)
        setInstitutions(settledRequests)
      } catch (error) {
        const errorMsg =
          error instanceof Error ? error.message : 'Failed to fetch metadata'
        setError(errorMsg)
        toast.error(errorMessage, { id: errorToastId })
      } finally {
        setIsLoading(false)
      }
    }

    fetchMetadata()
  }, [data, mapToFormat, errorToastId, errorMessage])

  return {
    institutions,
    isLoading,
    error,
  }
}

// Helper functions for transforming data
export const mapToPendingInstitution = (
  info: OnChainInstitution,
  metadata: InstitutionMetadata
): InstitutionRegistrationRequest => ({
  id: info.addr,
  walletAddress: info.addr,
  institutionName: metadata.institutionName,
  contactEmail: metadata.contactEmail,
  website: metadata.website,
  status: 'pending' as const,
  role: 'institution' as const,
  submittedDate: new Date(), // Placeholder
  documentUrl: metadata.documentCid
    ? `${IPFS_GATEWAY}${metadata.documentCid}`
    : '',
  ipfsHash: info.cid,
})

export const mapToApprovedInstitution = (
  info: OnChainInstitution,
  metadata: InstitutionMetadata
): Institution => ({
  id: info.addr,
  name: metadata.institutionName,
  email: metadata.contactEmail,
  website: metadata.website,
  walletAddress: info.addr,
  status: 'approved',
  submittedDate: new Date(), // Placeholder (no timestamp on-chain)
  approvedDate: new Date(), // Placeholder
  documentUrl: metadata.documentCid
    ? `${IPFS_GATEWAY}${metadata.documentCid}`
    : undefined,
})

export const mapToEmployer = (
  info: OnChainInstitution,
  metadata: InstitutionMetadata
): Employer => ({
  id: info.addr,
  name: metadata.institutionName,
  email: metadata.contactEmail,
  website: metadata.website,
  walletAddress: info.addr,
  approvedDate: new Date(),
})
