'use client'

import { useEffect, useMemo, useState } from 'react'
import { useAccount, useReadContract, useReadContracts } from 'wagmi'
import type { Address } from 'viem'

import { CredentialRegistryABI } from '@/constants/abi'
import { CREDENTIAL_REGISTRY_ADDRESS } from '@/constants'
import type { Credential } from '@/types'
import { useUserRole } from '@/hooks/use-user-role'

type OnChainCredential = {
  issuer: Address
  recipient: Address
  cid: string
  issuedAt: bigint
  isValid: boolean
}

type CredentialMetadata = {
  studentName?: string
  credentialName?: string
  issuerName?: string
  issuedAt?: string
  documentCid?: string
}

const IPFS_GATEWAY = 'https://gateway.pinata.cloud/ipfs/'

export function useIssuedCredentials() {
  const { address, isConnected } = useAccount()
  const { isInstitution } = useUserRole()

  const [credentials, setCredentials] = useState<Credential[]>([])
  const [isLoadingMeta, setIsLoadingMeta] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 1) Get list of issued credential hashes for the connected institution (msg.sender)
  const {
    data: credHashesData,
    isLoading: isLoadingHashes,
    refetch: refetchHashes,
  } = useReadContract({
    address: CREDENTIAL_REGISTRY_ADDRESS,
    abi: CredentialRegistryABI,
    functionName: 'getInstitutionCredentials',
    // Important: set msg.sender for the contract read (required by onlyInstitution modifier)
    account: address,
    query: {
      enabled: Boolean(isConnected && address && isInstitution),
      refetchOnWindowFocus: false,
      // cacheTime kept default
    },
  })

  const credHashes: readonly Address[] = useMemo(() => {
    if (Array.isArray(credHashesData))
      return credHashesData as readonly Address[]
    return []
  }, [credHashesData])

  // 2) Batch read each credential struct by hash
  const {
    data: credsData,
    isLoading: isLoadingCreds,
    refetch: refetchCreds,
  } = useReadContracts({
    contracts: credHashes.map((h) => ({
      address: CREDENTIAL_REGISTRY_ADDRESS,
      abi: CredentialRegistryABI,
      functionName: 'getCredential',
      args: [h],
    })),
    query: {
      enabled: credHashes.length > 0,
      refetchOnWindowFocus: false,
    },
    allowFailure: true,
  })

  // 3) Fetch metadata JSON from IPFS for each credential and map into app type
  useEffect(() => {
    let cancelled = false

    async function run() {
      // Reset only on fresh fetch
      setError(null)
      if (!credsData || credHashes.length === 0) {
        setCredentials([])
        return
      }

      setIsLoadingMeta(true)
      try {
        const results = await Promise.all(
          credHashes.map(async (hash, i) => {
            const datum = credsData?.[i] as
              | { result?: OnChainCredential }
              | undefined
            const oc = datum?.result
            if (!oc) {
              // Fallback placeholder if read failed
              return {
                id: hash,
                studentName: 'Unknown',
                studentAddress:
                  '0x0000000000000000000000000000000000000000' as Address,
                credentialName: 'Credential',
                credentialDetails: '',
                credentialType: 'Credential',
                institutionId: '0x0000000000000000000000000000000000000000',
                institutionName: 'Unknown',
                issueDate: new Date(0),
                status: 'revoked' as const,
                ipfsHash: '',
              } as Credential
            }

            // Fetch metadata JSON via IPFS gateway for the on-chain cid (metadataCid)
            let metadata: CredentialMetadata | null = null
            try {
              if (oc.cid && oc.cid.length > 0) {
                const res = await fetch(`${IPFS_GATEWAY}${oc.cid}`)
                if (res.ok) {
                  metadata = (await res.json()) as CredentialMetadata
                }
              }
            } catch {
              // ignore metadata failure; we'll fallback below
            }

            const issuedAtMs =
              typeof oc.issuedAt === 'bigint'
                ? Number(oc.issuedAt) * 1000
                : Number(oc.issuedAt || 0) * 1000

            const documentCid =
              typeof metadata?.documentCid === 'string'
                ? metadata.documentCid
                : ''
            const documentUrl = documentCid
              ? `${IPFS_GATEWAY}${documentCid}`
              : undefined

            const studentName =
              typeof metadata?.studentName === 'string'
                ? metadata.studentName
                : truncateAddress(oc.recipient)
            const credentialName =
              typeof metadata?.credentialName === 'string'
                ? metadata.credentialName
                : 'Credential'
            const institutionName =
              typeof metadata?.issuerName === 'string'
                ? metadata.issuerName
                : oc.issuer

            const cred: Credential = {
              id: hash,
              studentName,
              studentAddress: oc.recipient,
              credentialName,
              credentialDetails: '',
              credentialType: 'Credential',
              institutionId: oc.issuer,
              institutionName,
              issueDate:
                isFinite(issuedAtMs) && issuedAtMs > 0
                  ? new Date(issuedAtMs)
                  : new Date(),
              status: oc.isValid ? 'issued' : 'revoked',
              documentUrl,
              ipfsHash: oc.cid,
              // Optional fields left undefined if not present
              verificationUrl: undefined,
              grade: undefined,
              credits: undefined,
            }
            return cred
          })
        )

        // Sort newest first by issueDate
        const sorted = results.sort(
          (a, b) =>
            Number(b.issueDate?.getTime?.() || 0) -
            Number(a.issueDate?.getTime?.() || 0)
        )
        if (!cancelled) setCredentials(sorted)
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to fetch credentials'
          )
          setCredentials([])
        }
      } finally {
        if (!cancelled) setIsLoadingMeta(false)
      }
    }

    run()
    return () => {
      cancelled = true
    }
  }, [credsData, credHashes])

  const isLoading = isLoadingHashes || isLoadingCreds || isLoadingMeta

  return {
    credentials,
    isLoading,
    error,
    refetch: async () => {
      await refetchHashes()
      await refetchCreds()
    },
  }
}

function truncateAddress(addr: string) {
  if (!addr) return '-'
  return addr.length <= 10 ? addr : `${addr.slice(0, 6)}...${addr.slice(-4)}`
}
