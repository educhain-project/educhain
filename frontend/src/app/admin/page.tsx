'use client'

import { useState, useEffect } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { mockInstitutions, mockEmployers } from '@/mock'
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
import { useUserRole } from '@/hooks/use-user-role'
import { CredentialRegistryABI } from '@/abis/CredentialRegistry'
// stored onchain
type InstitutionInfo = {
  addr: `0x${string}`;
  cid: string;
  role: number;
};
// stored offchain take from ipfs document
type InstitutionMetadata = {
  institutionName: string;
  contactEmail: string;
  website: string;
  documentCid: string;
}

// deployed contract address
const contractAddress = '0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9'; 

export default function AdminDashboard() {
  const { address: connectedAddress, isConnected } = useAccount();
  const { isAdmin, userRole } = useUserRole();
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedInstitution, setSelectedInstitution] = useState<
    InstitutionRegistrationRequest | Institution | Employer | null
  >(null)
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false)
  // This state will hold the final data after fetching from both the contract and IPFS
  const [pendingRequests, setPendingRequests] = useState<InstitutionRegistrationRequest[]>([]);
  // Fetch Pending Institutions from Smart Contract
  const { 
    data: pendingContractData, 
    isLoading: isLoadingOnChain,
    error: onChainError 
  } = useReadContract({
    address: contractAddress,
    abi: CredentialRegistryABI,
    functionName: 'getPendingInstitutions',
    account: connectedAddress,
    query: {
      enabled: isConnected && !!connectedAddress && isAdmin,
    }
  });

  // Loading and error states
  const [isLoadingMetadata, setIsLoadingMetadata] = useState(false);
  const [metadataError, setMetadataError] = useState<string | null>(null);

  // Auto-retry if we get undefined after loading
    useEffect(() => {
    const fetchMetadata = async () => {
      if (!pendingContractData || (pendingContractData as InstitutionInfo[]).length === 0) {
        setPendingRequests([]); // Clear previous data if there's nothing new
        setIsLoadingMetadata(false);
        return;
      }
      
      setIsLoadingMetadata(true);
      setMetadataError(null);
      toast.loading('Fetching registration details from IPFS...', { id: 'ipfs-fetch' });

      try {
        // Create a fetch request for each institution's metadata
        const requests = (pendingContractData as InstitutionInfo[]).map(async (info) => {
          try {
            const response = await fetch(`https://gateway.pinata.cloud/ipfs/${info.cid}`);
            if (!response.ok) {
              throw new Error(`Failed to fetch IPFS data for CID: ${info.cid}`);
            }
            const metadata: InstitutionMetadata = await response.json();
            
            // Combine on-chain data (addr, cid) with off-chain metadata
            return {
              id: info.addr, // Use wallet address as the unique ID
              walletAddress: info.addr,
              institutionName: metadata.institutionName,
              contactEmail: metadata.contactEmail,
              website: metadata.website,
              status: 'pending' as const,
              role: 'institution' as const,
              submittedDate: new Date(), // Placeholder
              documentUrl: `https://gateway.pinata.cloud/ipfs/${metadata.documentCid}`,
              ipfsHash: info.cid,
            };
          } catch {
            // Return a fallback object if a specific fetch fails
            return {
              id: info.addr,
              walletAddress: info.addr,
              institutionName: 'Error fetching metadata',
              contactEmail: 'N/A',
              website: 'N/A',
              status: 'pending' as const,
              role: 'institution' as const,
              submittedDate: new Date(),
              documentUrl: '',
              ipfsHash: info.cid,
            };
          }
        });

        // Wait for all fetch requests to complete
        const settledRequests = await Promise.all(requests);
        setPendingRequests(settledRequests);
        toast.success('Registration details loaded!', { id: 'ipfs-fetch' });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Failed to fetch metadata';
        setMetadataError(errorMessage);
        toast.error('Failed to load registration details', { id: 'ipfs-fetch' });
      } finally {
        setIsLoadingMetadata(false);
      }
    };

    fetchMetadata();
  }, [pendingContractData]); // This effect re-runs whenever the on-chain data changes

  const [approvedInstitutions] = useState(mockInstitutions)
  const [approvedEmployers] = useState(mockEmployers)

  // Calculate statistics from dynamic data
  const totalPendingInstitutions = pendingRequests.filter(
    (r) => r.role === 'institution' && r.status === 'pending'
  ).length
  const totalApprovedInstitutions = approvedInstitutions.length
  const totalApprovedEmployers = approvedEmployers.length

  // Filter pending institution requests
  const filteredPendingInstitutionRequests = pendingRequests.filter((request) => {
    const matchesRole = request.role === 'institution'
    const isPending = request.status === 'pending'
    const matchesSearch =
      request.institutionName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      request.contactEmail.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesRole && isPending && matchesSearch
  })


  // Filter approved institutions
  const filteredInstitutions = approvedInstitutions.filter((institution) => {
    const matchesSearch =
      institution.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      institution.email.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesSearch
  })

  // Filter approved employers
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
    toast.success(`Approval functionality would be triggered for request ${requestId}`)
  }

  const handleRejectRequest = (requestId: string) => {
    // For now, just show success message since we're using read-only contract data  
    // In a full implementation, this would call the smart contract's reject function
    toast.success(`Rejection functionality would be triggered for request ${requestId}`)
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
          <h2 className="text-lg font-semibold text-yellow-800">Wallet Not Connected</h2>
          <p className="text-yellow-700">Please connect your wallet to access the admin dashboard.</p>
        </div>
      )}
      
      {isConnected && !isAdmin && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h2 className="text-lg font-semibold text-red-800">Access Denied</h2>
          <p className="text-red-700">Your wallet address does not have admin privileges.</p>
          <p className="text-sm text-red-600 mt-2">Address: {connectedAddress}</p>
          <p className="text-sm text-red-600">Current role: {userRole}</p>
        </div>
      )}
      
      {isConnected && isAdmin && onChainError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h2 className="text-lg font-semibold text-red-800">Contract Error</h2>
          <p className="text-red-700">Failed to connect to smart contract: {onChainError.message}</p>
        </div>
      )}
      
      {isConnected && isAdmin && (isLoadingOnChain || isLoadingMetadata) && (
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
      
      {/* Main Content - only show if user has admin access and data is loaded */}
      {isConnected && isAdmin && !onChainError && !isLoadingOnChain && !isLoadingMetadata && (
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
                Registered Institutions ({totalApprovedInstitutions})
              </TabsTrigger>
              <TabsTrigger value="approved-employers">
                Registered Employers ({totalApprovedEmployers})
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
