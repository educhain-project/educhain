'use client'

import { useAccount, useReadContract, useReadContracts } from 'wagmi'
import { useEffect, useMemo, useState } from 'react'
import type { Address } from 'viem'

import { CredentialRegistryABI } from '@/constants/abi'
import { CREDENTIAL_REGISTRY_ADDRESS, IPFS_GATEWAY } from '@/constants'
import type { Credential } from '@/types'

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
  documentCid?: string
  issuedAt?: string
}

interface UseStudentCredentialsResult {
  credentials: Credential[]
  stats: {
    total: number
    issued: number
    revoked: number
  }
  isLoading: boolean
  error: string | null
  refetch: () => Promise<void>
}

export function useStudentCredentials(): UseStudentCredentialsResult {
  const { address, isConnected } = useAccount()

  const [credentials, setCredentials] = useState<Credential[]>([])
  const [isLoadingMeta, setIsLoadingMeta] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 1) Fetch hashes of credentials for the connected student (msg.sender)
  const {
    data: credHashesData,
    isLoading: isLoadingHashes,
    refetch: refetchHashes,
  } = useReadContract({
    address: CREDENTIAL_REGISTRY_ADDRESS,
    abi: CredentialRegistryABI,
    functionName: 'getStudentCredentials',
    account: address,
    query: {
      enabled: Boolean(isConnected && address),
      refetchOnWindowFocus: false,
    },
  })

  const credHashes: readonly Address[] = useMemo(() => {
    if (Array.isArray(credHashesData)) return credHashesData as readonly Address[]
    return []
  }, [credHashesData])

  // 2) Fetch each credential struct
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

  // 3) Resolve metadata + map
  useEffect(() => {
    let cancelled = false

    async function run() {
      setError(null)
      if (!credsData || credHashes.length === 0) {
        setCredentials([])
        return
      }

      setIsLoadingMeta(true)
      try {
        const results = await Promise.all(
          credHashes.map(async (hash, i) => {
            const entry = credsData?.[i] as { result?: OnChainCredential } | undefined
            const oc = entry?.result

            console.log('oc', oc)
            if (!oc) {
              return placeholderCredential(hash)
            }

            // Fetch metadata JSON (optional)
            let metadata: CredentialMetadata | null = null
            if (oc.cid) {
              try {
                const res = await fetch(`${IPFS_GATEWAY}${oc.cid}`)
                if (res.ok) {
                  metadata = (await res.json()) as CredentialMetadata
                }
              } catch {
                /* ignore */
              }
            }

            const issuedAtMs =
              typeof oc.issuedAt === 'bigint' ? Number(oc.issuedAt) * 1000 : 0

            const documentCid =
              typeof metadata?.documentCid === 'string' ? metadata.documentCid : ''
            const documentUrl = documentCid ? `${IPFS_GATEWAY}${documentCid}` : undefined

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
                : truncateAddress(oc.issuer)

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
                issuedAtMs > 0 && isFinite(issuedAtMs) ? new Date(issuedAtMs) : new Date(),
              status: oc.isValid ? 'issued' : 'revoked',
              documentUrl,
              ipfsHash: oc.cid,
              verificationUrl: undefined,
              grade: undefined,
              credits: undefined,
            }
            return cred
          })
        )

        const sorted = results.sort(
          (a, b) =>
            Number(b.issueDate?.getTime?.() || 0) - Number(a.issueDate?.getTime?.() || 0)
        )

        if (!cancelled) setCredentials(sorted)
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Failed to load credentials')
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

  const stats = useMemo(
    () => ({
      total: credentials.length,
      issued: credentials.filter((c) => c.status === 'issued').length,
      revoked: credentials.filter((c) => c.status === 'revoked').length,
    }),
    [credentials]
  )

  const isLoading = isLoadingHashes || isLoadingCreds || isLoadingMeta

  return {
    credentials,
    stats,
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

function placeholderCredential(hash: Address): Credential {
  return {
    id: hash,
    studentName: 'Unknown',
    studentAddress: '0x0000000000000000000000000000000000000000' as Address,
    credentialName: 'Credential',
    credentialDetails: '',
    credentialType: 'Credential',
    institutionId: '0x0000000000000000000000000000000000000000',
    institutionName: 'Unknown',
    issueDate: new Date(0),
    status: 'revoked',
    ipfsHash: '',
  }
}