'use client'

import { useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { mockPendingRequests, mockInstitutions } from '@/mock'
import type { InstitutionRegistrationRequest, Institution } from '@/types'
import { toast } from 'sonner'
import { AdminOverview } from '@/components/admin/admin-overview'
import { SearchAndFilters } from '@/components/admin/search-and-filters'
import { PendingRequestsTable } from '@/components/admin/pending-requests-table'
import { ApprovedInstitutionsTable } from '@/components/admin/approved-institutions-table'
import { InstitutionDetailsModal } from '@/components/admin/institution-details-modal'

export default function AdminDashboard() {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [selectedInstitution, setSelectedInstitution] = useState<
    InstitutionRegistrationRequest | Institution | null
  >(null)
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false)

  // Local state management for dynamic updates
  const [pendingRequests, setPendingRequests] = useState(mockPendingRequests)
  const [approvedInstitutions, setApprovedInstitutions] =
    useState(mockInstitutions)

  // Calculate statistics from dynamic data
  const totalPending = pendingRequests.length
  const totalApproved = approvedInstitutions.length

  // Filter pending requests
  const filteredPendingRequests = pendingRequests.filter((request) => {
    const matchesSearch =
      request.institutionName
        .toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      request.contactEmail.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus =
      statusFilter === 'all' || request.status === statusFilter
    return matchesSearch && matchesStatus
  })

  // Filter approved institutions
  const filteredInstitutions = approvedInstitutions.filter((institution) => {
    const matchesSearch =
      institution.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      institution.email.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesSearch
  })

  const handleViewDetails = (
    item: InstitutionRegistrationRequest | Institution
  ) => {
    setSelectedInstitution(item)
    setIsDetailsModalOpen(true)
  }

  const handleApproveRequest = (requestId: string) => {
    const request = pendingRequests.find((req) => req.id === requestId)
    if (request) {
      // Remove from pending requests
      setPendingRequests((prev) => prev.filter((req) => req.id !== requestId))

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
          Manage institution registrations and system oversight
        </p>
      </div>

      {/* Statistics Cards */}
      <AdminOverview
        totalPending={totalPending}
        totalApproved={totalApproved}
      />

      {/* Main Content Tabs */}
      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pending">
            Pending Requests ({totalPending})
          </TabsTrigger>
          <TabsTrigger value="approved">
            Registered Institutions ({totalApproved})
          </TabsTrigger>
        </TabsList>

        {/* Search and Filter Controls */}
        <SearchAndFilters
          searchQuery={searchQuery}
          statusFilter={statusFilter}
          onSearchChange={setSearchQuery}
          onStatusFilterChange={setStatusFilter}
        />

        {/* Pending Requests Tab */}
        <TabsContent value="pending" className="space-y-4">
          <PendingRequestsTable
            filteredRequests={filteredPendingRequests}
            onViewDetails={handleViewDetails}
            onApproveRequest={handleApproveRequest}
            onRejectRequest={handleRejectRequest}
            formatDate={formatDate}
          />
        </TabsContent>

        {/* Approved Institutions Tab */}
        <TabsContent value="approved" className="space-y-4">
          <ApprovedInstitutionsTable
            filteredInstitutions={filteredInstitutions}
            onViewDetails={handleViewDetails}
            formatDate={formatDate}
          />
        </TabsContent>
      </Tabs>

      {/* Institution Details Modal */}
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
