'use client'

import { useAccount, useReadContract, useReadContracts, useConfig } from 'wagmi'
import { readContract } from 'wagmi/actions'
import { useEffect, useMemo, useState } from 'react'
import type { Address } from 'viem'

import { CredentialRegistryABI } from '@/constants/abi'
import { CREDENTIAL_REGISTRY_ADDRESS, IPFS_GATEWAY } from '@/constants'
import { StudentApplication } from '@/types'
import { useEmployerInfo } from './use-employer-info'
import { useStudentCredentials } from './use-issued-credentials'

type ApplicationStatus = 0 | 1 | 2 // 0=Pending, 1=Verified, 2=Refuted

type OnChainApplication = {
  appId: `0x${string}`
  applicant: Address
  name: string
  employer: Address
  cId: string
  creds: readonly `0x${string}`[]
  status: ApplicationStatus
  appliedAt: bigint
}

type ApplicationMetadata = {
  institutionName?: string
}

interface UseSubmittedApplicationsResult {
  applications: StudentApplication[]
  isLoading: boolean
  error: string | null
  refetch: () => Promise<void>
}

export function useSubmittedApplications(): UseSubmittedApplicationsResult {
  const { address, isConnected } = useAccount()
  const config = useConfig()

  const [applications, setApplications] = useState<StudentApplication[]>([])
  const [isLoadingMeta, setIsLoadingMeta] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { credentials } = useStudentCredentials()

  // 1) Fetch applications for the connected student
  const {
    data: appsData,
    isLoading: isLoadingApps,
    error: appsError,
    refetch: refetchApps,
  } = useReadContract({
    address: CREDENTIAL_REGISTRY_ADDRESS,
    abi: CredentialRegistryABI,
    functionName: 'getStudentApplications',
    account: address,
    query: {
      enabled: Boolean(isConnected && address),
      refetchOnWindowFocus: false,
    },
  })

  const rawApplications = useMemo(() => {
    return Array.isArray(appsData)
      ? (appsData as readonly OnChainApplication[])
      : []
  }, [appsData])

  // 2) Fetch metadata and enrich applications
  useEffect(() => {
    let cancelled = false

    async function run() {
      setError(null)
      if (rawApplications.length === 0) {
        setApplications([])
        return
      }

      setIsLoadingMeta(true)
      try {
        const enrichedApps = await Promise.all(
          rawApplications.map(async (app) => {
            let employerName = truncateAddress(app.employer)
            let resumeUrl: string | undefined
            try {
              
              const employerCid = (await readContract(config, {
                address: CREDENTIAL_REGISTRY_ADDRESS,
                abi: CredentialRegistryABI,
                functionName: 'getEmployerInfo',
                args: [app.employer],
              })) as string

              if (employerCid) {
                const res = await fetch(`${IPFS_GATEWAY}${employerCid}`)
                if (res.ok) {
                  const metadata: ApplicationMetadata = await res.json()
                  if (metadata?.institutionName) {
                    employerName = metadata.institutionName
                  }
                }
              }
            } catch {
              // Ignore fetch errors
            }

            const attachedCredentialNames = app.creds
              .map(
                (credId) =>
                  credentials.find((c) => c.id === credId)?.credentialName
              )
              .filter(Boolean) as string[]

            const appliedAtMs = Number(app.appliedAt) * 1000
            const appliedAt = isFinite(appliedAtMs)
              ? new Date(appliedAtMs)
              : new Date()

            const status: 'pending' | 'verified' | 'refuted' =
              app.status === 0
                ? 'pending'
                : app.status === 1
                  ? 'verified'
                  : 'refuted'

            resumeUrl = app.cId ? `${IPFS_GATEWAY}${app.cId}` : undefined

            return {
              id: app.appId,
              studentAddress: app.applicant,
              employerAddress: app.employer,
              studentName: app.name,
              cid: app.cId,
              employerId: app.employer,
              employerName,
              dateSent: appliedAt,
              attachedCredentialIds: [...app.creds],
              attachedCredentialNames,
              resumeUrl,
              resumeFileName: app.cId || 'resume.pdf',
              status,
            } as StudentApplication
          })
        )

        const sorted = enrichedApps.sort(
          (a, b) => Number(b.dateSent.getTime()) - Number(a.dateSent.getTime())
        )

        if (!cancelled) setApplications(sorted)
      } catch (e) {
        if (!cancelled) {
          setError(
            e instanceof Error ? e.message : 'Failed to load applications'
          )
          setApplications([])
        }
      } finally {
        if (!cancelled) setIsLoadingMeta(false)
      }
    }

    run()
    return () => {
      cancelled = true
    }
  }, [rawApplications, credentials])

  const isLoading = isLoadingApps || isLoadingMeta
  const combinedError = appsError
    ? appsError instanceof Error
      ? appsError.message
      : 'Contract error'
    : error

  return {
    applications,
    isLoading,
    error: combinedError,
    refetch: async () => {
      await refetchApps()
    },
  }
}

function truncateAddress(addr: string) {
  if (!addr) return '-'
  return addr.length <= 10 ? addr : `${addr.slice(0, 6)}...${addr.slice(-4)}`
}
