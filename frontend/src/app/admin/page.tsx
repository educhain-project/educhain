'use client'

import { useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { mockEmployers } from '@/mock'
import type {
  InstitutionRegistrationRequest,
  Institution,
  Employer,
} from '@/types'
import { toast } from 'sonner'
import { AdminOverview } from '@/app/admin/admin-overview'
import { SearchAndFilters } from '@/app/admin/search-and-filters'
import { PendingRequestsTable } from '@/app/admin/pending-requests-table'
import { ApprovedInstitutionsTable } from '@/app/admin/approved-institutions-table'
import { ApprovedEmployersTable } from '@/app/admin/approved-employers-table'
import { InstitutionDetailsModal } from '@/app/admin/institution-details-modal'
import { useAccount, useReadContract } from 'wagmi'
import {
  useUserRole,
  useInstitutionMetadata,
  mapToPendingInstitution,
  mapToApprovedInstitution,
} from '@/hooks'
import { CredentialRegistryABI } from '@/constants/abi'
import { CREDENTIAL_REGISTRY_ADDRESS } from '@/constants'

export default function AdminDashboard() {
  const { address: connectedAddress, isConnected } = useAccount()
  const { isAdmin, userRole } = useUserRole()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedInstitution, setSelectedInstitution] = useState<
    InstitutionRegistrationRequest | Institution | Employer | null
  >(null)
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false)

  const {
    data: institutionRequests,
    isLoading: isLoadingOnChain,
    error: onChainError,
  } = useReadContract({
    address: CREDENTIAL_REGISTRY_ADDRESS,
    abi: CredentialRegistryABI,
    functionName: 'getPendingInstitutions',
    query: {
      enabled: isConnected && !!connectedAddress && isAdmin,
    },
  })

  const {
    data: verifiedInstitutions,
    isLoading: isLoadingVerifiedOnChain,
    error: verifiedOnChainError,
  } = useReadContract({
    address: CREDENTIAL_REGISTRY_ADDRESS,
    abi: CredentialRegistryABI,
    functionName: 'getVerifiedInstitutions',
    query: {
      enabled: isConnected && !!connectedAddress && isAdmin,
    },
  })

  // Use the custom hook for pending institutions
  const {
    institutions: pendingRequests,
    isLoading: isLoadingMetadata,
    error: metadataError,
  } = useInstitutionMetadata({
    data: institutionRequests,
    mapToFormat: mapToPendingInstitution,
    errorToastId: 'ipfs-fetch',
    errorMessage: 'Failed to load registration details',
  })

  // Use the custom hook for verified institutions
  const {
    institutions: approvedInstitutions,
    isLoading: isLoadingVerifiedMetadata,
    error: verifiedMetadataError,
  } = useInstitutionMetadata({
    data: verifiedInstitutions,
    mapToFormat: mapToApprovedInstitution,
    errorToastId: 'ipfs-verified-fetch',
    errorMessage: 'Failed to load verified institution details',
  })

  const [approvedEmployers] = useState(mockEmployers)

  const totalPendingInstitutions = pendingRequests.filter(
    (r) => r.role === 'institution' && r.status === 'pending'
  ).length
  const totalApprovedInstitutions = approvedInstitutions.length
  const totalApprovedEmployers = approvedEmployers.length

  const filteredPendingInstitutionRequests = pendingRequests.filter(
    (request) => {
      const matchesRole = request.role === 'institution'
      const isPending = request.status === 'pending'
      const matchesSearch =
        request.institutionName
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        request.contactEmail.toLowerCase().includes(searchQuery.toLowerCase())
      return matchesRole && isPending && matchesSearch
    }
  )

  const filteredInstitutions = approvedInstitutions.filter((institution) => {
    const matchesSearch =
      institution.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      institution.email.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesSearch
  })

  const filteredEmployers = approvedEmployers.filter((employer) => {
    const matchesSearch =
      employer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      employer.email.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesSearch
  })

  const handleViewDetails = (
    item: InstitutionRegistrationRequest | Institution | Employer
  ) => {
    setSelectedInstitution(item)
    setIsDetailsModalOpen(true)
  }

  const handleApproveRequest = (requestId: string) => {
    // For now, just show success message since we're using read-only contract data
    // In a full implementation, this would call the smart contract's approve function
    toast.success(
      `Approval functionality would be triggered for request ${requestId}`
    )
  }

  const handleRejectRequest = (requestId: string) => {
    // For now, just show success message since we're using read-only contract data
    // In a full implementation, this would call the smart contract's reject function
    toast.success(
      `Rejection functionality would be triggered for request ${requestId}`
    )
  }

  const handleCopyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success('Copied to clipboard!')
    } catch {
      toast.error('Failed to copy to clipboard')
    }
  }

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(date)
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Access Control Check */}
      {!isConnected && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <h2 className="text-lg font-semibold text-yellow-800">
            Wallet Not Connected
          </h2>
          <p className="text-yellow-700">
            Please connect your wallet to access the admin dashboard.
          </p>
        </div>
      )}

      {isConnected && !isAdmin && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h2 className="text-lg font-semibold text-red-800">Access Denied</h2>
          <p className="text-red-700">
            Your wallet address does not have admin privileges.
          </p>
          <p className="text-sm text-red-600 mt-2">
            Address: {connectedAddress}
          </p>
          <p className="text-sm text-red-600">Current role: {userRole}</p>
        </div>
      )}

      {isConnected && isAdmin && onChainError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h2 className="text-lg font-semibold text-red-800">Contract Error</h2>
          <p className="text-red-700">
            Failed to connect to smart contract (pending):{' '}
            {onChainError.message}
          </p>
        </div>
      )}

      {isConnected && isAdmin && verifiedOnChainError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h2 className="text-lg font-semibold text-red-800">Contract Error</h2>
          <p className="text-red-700">
            Failed to connect to smart contract (verified):{' '}
            {verifiedOnChainError.message}
          </p>
        </div>
      )}

      {isConnected &&
        isAdmin &&
        (isLoadingOnChain ||
          isLoadingVerifiedOnChain ||
          isLoadingMetadata ||
          isLoadingVerifiedMetadata) && (
          <div className="flex items-center justify-center min-h-[200px]">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        )}

      {isConnected && isAdmin && metadataError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h2 className="text-lg font-semibold text-red-800">IPFS Error</h2>
          <p className="text-red-700">{metadataError}</p>
        </div>
      )}

      {isConnected && isAdmin && verifiedMetadataError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h2 className="text-lg font-semibold text-red-800">IPFS Error</h2>
          <p className="text-red-700">{verifiedMetadataError}</p>
        </div>
      )}

      {/* Main Content - only show if user has admin access and data is loaded */}
      {isConnected &&
        isAdmin &&
        !onChainError &&
        !verifiedOnChainError &&
        !isLoadingOnChain &&
        !isLoadingVerifiedOnChain &&
        !isLoadingMetadata &&
        !isLoadingVerifiedMetadata && (
          <>
            <div>
              <h1 className="text-3xl font-bold">Admin Dashboard</h1>
              <p className="text-muted-foreground">
                Manage organization registrations and system oversight
              </p>
            </div>

            {/* Statistics Cards */}
            <AdminOverview
              totalPendingInstitutions={totalPendingInstitutions}
              totalApprovedInstitutions={totalApprovedInstitutions}
              totalApprovedEmployers={totalApprovedEmployers}
            />

            {/* Main Content Tabs */}
            <Tabs defaultValue="pending-institutions" className="space-y-4">
              <TabsList className="flex flex-wrap">
                <TabsTrigger value="pending-institutions">
                  Pending Institutions ({totalPendingInstitutions})
                </TabsTrigger>
                <TabsTrigger value="approved-institutions">
                  Verified Institutions ({totalApprovedInstitutions})
                </TabsTrigger>
                <TabsTrigger value="approved-employers">
                  Verified Employers ({totalApprovedEmployers})
                </TabsTrigger>
              </TabsList>

              {/* Search and Filter Controls */}
              <SearchAndFilters
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
              />

              {/* Pending Institutions Tab */}
              <TabsContent value="pending-institutions" className="space-y-4">
                <PendingRequestsTable
                  filteredRequests={filteredPendingInstitutionRequests}
                  onViewDetails={handleViewDetails}
                  onApproveRequest={handleApproveRequest}
                  onRejectRequest={handleRejectRequest}
                  entityLabel="Institution"
                />
              </TabsContent>

              {/* Approved Institutions Tab */}
              <TabsContent value="approved-institutions" className="space-y-4">
                <ApprovedInstitutionsTable
                  filteredInstitutions={filteredInstitutions}
                  onViewDetails={handleViewDetails}
                />
              </TabsContent>

              {/* Approved Employers Tab */}
              <TabsContent value="approved-employers" className="space-y-4">
                <ApprovedEmployersTable
                  filteredEmployers={filteredEmployers}
                  onViewDetails={handleViewDetails}
                />
              </TabsContent>
            </Tabs>

            {/* Organization Details Modal */}
            <InstitutionDetailsModal
              isOpen={isDetailsModalOpen}
              onOpenChange={setIsDetailsModalOpen}
              selectedInstitution={selectedInstitution}
              formatDate={formatDate}
              onCopyToClipboard={handleCopyToClipboard}
            />
          </>
        )}
    </div>
  )
}
