'use client'

import { useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { mockPendingRequests, mockInstitutions, mockEmployers } from '@/mock'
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

export default function AdminDashboard() {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedInstitution, setSelectedInstitution] = useState<
    InstitutionRegistrationRequest | Institution | Employer | null
  >(null)
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false)

  // Local state management for dynamic updates
  const [pendingRequests, setPendingRequests] = useState(mockPendingRequests)
  const [approvedInstitutions, setApprovedInstitutions] =
    useState(mockInstitutions)
  const [approvedEmployers, setApprovedEmployers] = useState(mockEmployers)

  // Calculate statistics from dynamic data
  const totalPendingInstitutions = pendingRequests.filter(
    (r) => r.role === 'institution' && r.status === 'pending'
  ).length
  const totalPendingEmployers = pendingRequests.filter(
    (r) => r.role === 'employer' && r.status === 'pending'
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

  // Filter pending employer requests
  const filteredPendingEmployerRequests = pendingRequests.filter((request) => {
    const matchesRole = request.role === 'employer'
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
    const request = pendingRequests.find((req) => req.id === requestId)
    if (request) {
      // Remove from pending requests
      setPendingRequests((prev) => prev.filter((req) => req.id !== requestId))

      if (request.role === 'institution') {
        // Add to approved institutions
        const newInstitution: Institution = {
          id: `inst-${Date.now()}`,
          name: request.institutionName,
          email: request.contactEmail,
          website: request.website,
          walletAddress: request.walletAddress,
          status: 'approved',
          submittedDate: request.submittedDate,
          approvedDate: new Date(),
          documentUrl: request.documentUrl,
          description: request.description,
        }
        setApprovedInstitutions((prev) => [...prev, newInstitution])
      } else if (request.role === 'employer') {
        // Add to approved employers
        const newEmployer: Employer = {
          id: `emp-${Date.now()}`,
          name: request.institutionName,
          email: request.contactEmail,
          website: request.website,
          walletAddress: request.walletAddress,
          description: request.description,
          approvedDate: new Date(),
        }
        setApprovedEmployers((prev) => [...prev, newEmployer])
      }

      toast.success(
        `${request.institutionName} has been approved successfully!`
      )
    }
  }

  const handleRejectRequest = (requestId: string) => {
    const request = pendingRequests.find((req) => req.id === requestId)
    if (request) {
      // Update status to rejected (keep in pending list but mark as rejected)
      setPendingRequests((prev) =>
        prev.map((req) =>
          req.id === requestId ? { ...req, status: 'rejected' as const } : req
        )
      )

      toast.error(`${request.institutionName} registration has been rejected.`)
    }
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
      <div>
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <p className="text-muted-foreground">
          Manage organization registrations and system oversight
        </p>
      </div>

      {/* Statistics Cards */}
      <AdminOverview
        totalPendingInstitutions={totalPendingInstitutions}
        totalPendingEmployers={totalPendingEmployers}
        totalApprovedInstitutions={totalApprovedInstitutions}
        totalApprovedEmployers={totalApprovedEmployers}
      />

      {/* Main Content Tabs */}
      <Tabs defaultValue="pending-institutions" className="space-y-4">
        <TabsList className="flex flex-wrap">
          <TabsTrigger value="pending-institutions">
            Pending Institutions ({totalPendingInstitutions})
          </TabsTrigger>
          <TabsTrigger value="pending-employers">
            Pending Employers ({totalPendingEmployers})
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

        {/* Pending Employers Tab */}
        <TabsContent value="pending-employers" className="space-y-4">
          <PendingRequestsTable
            filteredRequests={filteredPendingEmployerRequests}
            onViewDetails={handleViewDetails}
            onApproveRequest={handleApproveRequest}
            onRejectRequest={handleRejectRequest}
            entityLabel="Employer"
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
    </div>
  )
}
