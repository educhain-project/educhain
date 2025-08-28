'use client'

import { useState } from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { mockPendingRequests, mockInstitutions } from '@/mock'
import type { InstitutionRegistrationRequest, Institution } from '@/types'
import {
  CheckIcon,
  XIcon,
  EyeIcon,
  SearchIcon,
  FilterIcon,
  CopyIcon,
  ExternalLinkIcon,
} from 'lucide-react'
import { toast } from 'sonner'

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
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Pending Review
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalPending}</div>
            <p className="text-xs text-muted-foreground">
              Awaiting approval or rejection
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Approved Institutions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalApproved}</div>
            <p className="text-xs text-muted-foreground">
              Active on the platform
            </p>
          </CardContent>
        </Card>
      </div>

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
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search institutions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex items-center gap-2">
            <FilterIcon className="h-4 w-4 text-muted-foreground" />
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Pending Requests Tab */}
        <TabsContent value="pending" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Pending Institution Requests</CardTitle>
              <CardDescription>
                Review and approve institution registration requests
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Institution</TableHead>
                    <TableHead>Contact Email</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPendingRequests.map((request) => (
                    <TableRow key={request.id}>
                      <TableCell className="font-medium">
                        <div>
                          <div>{request.institutionName}</div>
                          <div className="text-sm text-muted-foreground">
                            <a
                              href={request.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:underline inline-flex items-center gap-1"
                            >
                              {request.website}
                              <ExternalLinkIcon className="h-3 w-3" />
                            </a>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{request.contactEmail}</TableCell>
                      <TableCell>{formatDate(request.submittedDate)}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            request.status === 'rejected'
                              ? 'destructive'
                              : 'secondary'
                          }
                        >
                          {request.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewDetails(request)}
                          >
                            <EyeIcon className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleApproveRequest(request.id)}
                            className="text-green-600 hover:text-green-700 hover:bg-green-50"
                          >
                            <CheckIcon className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRejectRequest(request.id)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <XIcon className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {filteredPendingRequests.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  No pending requests found matching your criteria.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Approved Institutions Tab */}
        <TabsContent value="approved" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Registered Institutions</CardTitle>
              <CardDescription>
                Manage approved institutions on the platform
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Institution</TableHead>
                    <TableHead>Contact Email</TableHead>
                    <TableHead>Approved Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInstitutions.map((institution) => (
                    <TableRow key={institution.id}>
                      <TableCell className="font-medium">
                        <div>
                          <div>{institution.name}</div>
                          <div className="text-sm text-muted-foreground">
                            <a
                              href={institution.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:underline inline-flex items-center gap-1"
                            >
                              {institution.website}
                              <ExternalLinkIcon className="h-3 w-3" />
                            </a>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{institution.email}</TableCell>
                      <TableCell>
                        {institution.approvedDate
                          ? formatDate(institution.approvedDate)
                          : 'N/A'}
                      </TableCell>
                      <TableCell>
                        <Badge variant="default">{institution.status}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewDetails(institution)}
                        >
                          <EyeIcon className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {filteredInstitutions.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  No approved institutions found matching your criteria.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Institution Details Modal */}
      <Dialog open={isDetailsModalOpen} onOpenChange={setIsDetailsModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Institution Details</DialogTitle>
            <DialogDescription>
              Complete information about the institution
            </DialogDescription>
          </DialogHeader>

          {selectedInstitution && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Institution Name
                  </label>
                  <p className="text-sm font-medium">
                    {'institutionName' in selectedInstitution
                      ? selectedInstitution.institutionName
                      : selectedInstitution.name}
                  </p>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Contact Email
                  </label>
                  <p className="text-sm">
                    {'contactEmail' in selectedInstitution
                      ? selectedInstitution.contactEmail
                      : selectedInstitution.email}
                  </p>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Website
                  </label>
                  <a
                    href={selectedInstitution.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-blue-600 hover:underline inline-flex items-center gap-1"
                  >
                    {selectedInstitution.website}
                    <ExternalLinkIcon className="h-3 w-3" />
                  </a>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Status
                  </label>
                  <div>
                    <Badge
                      variant={
                        selectedInstitution.status === 'approved'
                          ? 'default'
                          : selectedInstitution.status === 'rejected'
                            ? 'destructive'
                            : 'secondary'
                      }
                    >
                      {selectedInstitution.status}
                    </Badge>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Submitted Date
                  </label>
                  <p className="text-sm">
                    {formatDate(selectedInstitution.submittedDate)}
                  </p>
                </div>
                {'approvedDate' in selectedInstitution &&
                  selectedInstitution.approvedDate && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-muted-foreground">
                        Approved Date
                      </label>
                      <p className="text-sm">
                        {formatDate(selectedInstitution.approvedDate)}
                      </p>
                    </div>
                  )}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">
                  Wallet Address
                </label>
                <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                  <p className="text-sm font-mono flex-1 break-all">
                    {selectedInstitution.walletAddress}
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      handleCopyToClipboard(selectedInstitution.walletAddress)
                    }
                    className="shrink-0"
                  >
                    <CopyIcon className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {selectedInstitution.description && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Description
                  </label>
                  <p className="text-sm text-muted-foreground">
                    {selectedInstitution.description}
                  </p>
                </div>
              )}

              {selectedInstitution.documentUrl && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    Accreditation Document
                  </label>
                  <div>
                    <a
                      href={selectedInstitution.documentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-blue-600 hover:underline inline-flex items-center gap-1"
                    >
                      View Document
                      <ExternalLinkIcon className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              )}

              {'ipfsHash' in selectedInstitution &&
                selectedInstitution.ipfsHash && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-muted-foreground">
                      IPFS Hash
                    </label>
                    <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                      <p className="text-sm font-mono flex-1 break-all">
                        {selectedInstitution.ipfsHash}
                      </p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          selectedInstitution.ipfsHash &&
                          handleCopyToClipboard(selectedInstitution.ipfsHash)
                        }
                        className="shrink-0"
                      >
                        <CopyIcon className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
