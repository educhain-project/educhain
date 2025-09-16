import { IPFS_GATEWAY } from "@/constants"
import { CREDENTIAL_REGISTRY_ADDRESS } from '@/constants'
import { CredentialRegistryABI } from '@/constants/abi'
import { StudentApplication } from "@/types"
import { useEffect, useState, useMemo } from "react"
import { useAccount, useReadContract } from 'wagmi'
import { toast } from "sonner"
import type { Address } from 'viem'

type OnChainApplication = {
    appId: string 
    applicant: Address
    name: string // name of student
    employer: Address
    cid:string,// cid of resume
    creds: string[] // Array of credential CIDs
    applicationStatus?: number // 0 = pending, 1 = accepted, 2 = rejected
    status?: number // Alternative field name for applicationStatus in some returns
    appliedAt: bigint // Timestamp
}

type CredentialMetadata = {
  attachedCredentialNames: string[]

}

type ResumeMetadata = { 
  resumeFileName: string; 
  resumeUrl?: string 
}

export interface UseEmployerApplicationsResult {
  pendingApplications: StudentApplication[]
  completedApplications: StudentApplication[]
  refutedApplications: StudentApplication[]
  stats: {
    total: number
    pending: number
    completed: number
    refuted: number
  }
  isLoading: boolean
  error: string | null
  refetch: () => Promise<void>
}

export const mapToVerifiedApplication = (
  app: OnChainApplication, 
  resumeMeta: ResumeMetadata, 
  credsMeta: CredentialMetadata[]
): StudentApplication => {
  return {
    id: app.appId,
    studentAddress: app.applicant,
    studentName: app.name,
    employerAddress: app.employer,
    cid: app.cid,
    dateSent: new Date(Number(app.appliedAt) * 1000),
    attachedCredentialIds: app.creds,
    attachedCredentialNames: credsMeta.map(c => c.attachedCredentialNames).flat(),
    resumeFileName: resumeMeta.resumeFileName,
    resumeUrl: resumeMeta.resumeUrl,
    status: 'verified',
  }
}

export const mapToRefutedApplication = (
  app: OnChainApplication, 
  resumeMeta: ResumeMetadata, 
  credsMeta: CredentialMetadata[]
): StudentApplication => {
  return {
    id: app.appId,
    studentAddress: app.applicant,
    studentName: app.name,
    employerAddress: app.employer,
    cid: app.cid,
    dateSent: new Date(Number(app.appliedAt) * 1000),
    attachedCredentialIds: app.creds,
    attachedCredentialNames: credsMeta.map(c => c.attachedCredentialNames).flat(),
    resumeFileName: resumeMeta.resumeFileName,
    resumeUrl: resumeMeta.resumeUrl,
    status: 'refuted',
  }
}
export const mapToPendingApplication = (
  app: OnChainApplication, 
  resumeMeta: ResumeMetadata, 
  credsMeta: CredentialMetadata[]): 
  StudentApplication => {
  return {
    id: app.appId,
    cid:app.cid,
    studentAddress: app.applicant,
    studentName: app.name,
    employerAddress: app.employer,
    dateSent: new Date(Number(app.appliedAt) * 1000),
    attachedCredentialIds: app.creds,
    attachedCredentialNames: credsMeta.map(c => c.attachedCredentialNames).flat(),
    resumeFileName: resumeMeta.resumeFileName,
    resumeUrl: resumeMeta.resumeUrl,
    status: 'pending', // Always pending since this is from getPendingApplications
  }
}

export function useEmployerApplications(): UseEmployerApplicationsResult {
  const { address, isConnected } = useAccount()
  
  const [pendingApplications, setPendingApplications] = useState<StudentApplication[]>([])
  const [completedApplications, setCompletedApplications] = useState<StudentApplication[]>([])
  const [refutedApplications, setRefutedApplications] = useState<StudentApplication[]>([])
  const [isLoadingMeta, setIsLoadingMeta] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 1) Fetch pending applications
  const {
    data: pendingData,
    isLoading: isLoadingPending,
    refetch: refetchPending,
  } = useReadContract({
    address: CREDENTIAL_REGISTRY_ADDRESS,
    abi: CredentialRegistryABI,
    functionName: 'getPendingApplications',
    account: address,
    query: {
      enabled: Boolean(isConnected && address),
      refetchOnWindowFocus: false,
    },
  })

  // 2) Fetch completed (verified) applications
  const {
    data: completedData,
    isLoading: isLoadingCompleted,
    refetch: refetchCompleted,
  } = useReadContract({
    address: CREDENTIAL_REGISTRY_ADDRESS,
    abi: CredentialRegistryABI,
    functionName: 'getVerifiedApplications',
    account: address,
    query: {
      enabled: Boolean(isConnected && address),
      refetchOnWindowFocus: false,
    },
  })

  // 3) Fetch refuted applications
  const {
    data: refutedData,
    isLoading: isLoadingRefuted,
    refetch: refetchRefuted,
  } = useReadContract({
    address: CREDENTIAL_REGISTRY_ADDRESS,
    abi: CredentialRegistryABI,
    functionName: 'getRefutedApplications',
    account: address,
    query: {
      enabled: Boolean(isConnected && address),
      refetchOnWindowFocus: false,
    },
  })

  // Convert raw contract data to typed arrays
  const allRawApplications = useMemo(() => {
    const pending = Array.isArray(pendingData) ? (pendingData as OnChainApplication[]) : []
    const completed = Array.isArray(completedData) ? (completedData as OnChainApplication[]) : []
    const refuted = Array.isArray(refutedData) ? (refutedData as OnChainApplication[]) : []
    
    return { pending, completed, refuted }
  }, [pendingData, completedData, refutedData])

  // 4) Process applications and fetch metadata
  useEffect(() => {
    let cancelled = false

    async function processApplications() {
      setError(null)
      
      const { pending, completed, refuted } = allRawApplications
      const totalApps = pending.length + completed.length + refuted.length
      
      if (totalApps === 0) {
        setPendingApplications([])
        setCompletedApplications([])
        setRefutedApplications([])
        return
      }

      setIsLoadingMeta(true)
      
      try {
        // Process each category separately
        const processCategory = async (
          apps: OnChainApplication[], 
          isPending = false
        ): Promise<StudentApplication[]> => {
          return Promise.all(
            apps.map(async (app) => {
              // Create resume metadata - use appId as cid for IPFS
              const resumeMeta: ResumeMetadata = {
                resumeFileName: `${app.name}.pdf`,
                resumeUrl: `${IPFS_GATEWAY}${app.cid}` 
              }

              // Create credential metadata (placeholder for now)
              const credsMeta: CredentialMetadata[] = app.creds.map(credId => ({
                attachedCredentialNames: [`Credential ${credId.slice(0, 6)}...`],
                documentCid: credId
              }))
              
              
              // Use appropriate mapping function based on application category and status
              if (isPending) {
                return mapToPendingApplication(app, resumeMeta, credsMeta);
              } else if (app.status === 1 || app.applicationStatus === 1) {
                return mapToVerifiedApplication(app, resumeMeta, credsMeta);
              } else {
                return mapToRefutedApplication(app, resumeMeta, credsMeta);
              }
      
            })
            
          )
        }

        const [pendingResults, completedResults, refutedResults] = await Promise.all([
          processCategory(pending, true), // true for pending
          processCategory(completed, false), // false for completed/refuted
          processCategory(refuted, false), // false for completed/refuted
        ])

        if (!cancelled) {
          // Sort by date (newest first)
          setPendingApplications(pendingResults.sort((a, b) => 
            b.dateSent.getTime() - a.dateSent.getTime()
          ))
          setCompletedApplications(completedResults.sort((a, b) => 
            b.dateSent.getTime() - a.dateSent.getTime()
          ))
          setRefutedApplications(refutedResults.sort((a, b) => 
            b.dateSent.getTime() - a.dateSent.getTime()
          ))
        }
      } catch (e) {
        if (!cancelled) {
          const errorMsg = e instanceof Error ? e.message : 'Failed to load applications'
          setError(errorMsg)
          toast.error(errorMsg)
          setPendingApplications([])
          setCompletedApplications([])
          setRefutedApplications([])
        }
      } finally {
        if (!cancelled) setIsLoadingMeta(false)
      }
    }

    processApplications()
    return () => {
      cancelled = true
    }
  }, [allRawApplications])

  const stats = useMemo(() => {
    const pending = pendingApplications.length
    const completed = completedApplications.length
    const refuted = refutedApplications.length
    const total = pending + completed + refuted

    return { total, pending, completed, refuted }
  }, [pendingApplications, completedApplications, refutedApplications])

  const isLoading = isLoadingPending || isLoadingCompleted || isLoadingRefuted || isLoadingMeta

  return {
    pendingApplications,
    completedApplications,
    refutedApplications,
    stats,
    isLoading,
    error,
    refetch: async () => {
      await Promise.all([
        refetchPending(),
        refetchCompleted(),
        refetchRefuted(),
      ])
    },
  }
}