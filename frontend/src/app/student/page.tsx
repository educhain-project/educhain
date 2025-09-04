'use client'

import { useState } from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { mockCredentials } from '@/mock'
import {
  EyeIcon,
  DownloadIcon,
  SearchIcon,
  CalendarIcon,
  FileTextIcon,
  BriefcaseIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import type { Credential } from '@/types'
import StudentApplicationModal from './application-modal'

export default function StudentPage() {
  // Mock student wallet address (in real app, this would come from wallet connection)
  const studentAddress = '0xstudent1234567890123456789012345678901234'

  // State for search and pagination
  const [credentialSearch, setCredentialSearch] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  // Application modal
  const [isApplicationOpen, setIsApplicationOpen] = useState(false)

  // Filter credentials for this student
  const studentCredentials = mockCredentials
    .filter((credential) => credential.studentAddress === studentAddress)
    .sort(
      (a, b) =>
        new Date(b.issueDate).getTime() - new Date(a.issueDate).getTime()
    )

  // Filter credentials based on search
  const filteredCredentials = studentCredentials.filter(
    (credential) =>
      credential.credentialName
        .toLowerCase()
        .includes(credentialSearch.toLowerCase()) ||
      credential.institutionName
        .toLowerCase()
        .includes(credentialSearch.toLowerCase())
  )

  // Pagination logic
  const totalPages = Math.ceil(filteredCredentials.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const paginatedCredentials = filteredCredentials.slice(
    startIndex,
    startIndex + itemsPerPage
  )

  // Reset to page 1 when search changes
  const handleSearchChange = (value: string) => {
    setCredentialSearch(value)
    setCurrentPage(1)
  }

  // Date formatting function
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(date)
  }

  // PDF handling functions (reused from institution dashboard)
  const handleViewCredential = (credential: Credential) => {
    // Simulate opening PDF in new browser tab
    const pdfUrl = `data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iago8PAovVHlwZSAvQ2F0YWxvZwovUGFnZXMgMiAwIFIKPj4KZW5kb2JqCjIgMCBvYmoKPDwKL1R5cGUgL1BhZ2VzCi9LaWRzIFszIDAgUl0KL0NvdW50IDEKPD4KZW5kb2JqCjMgMCBvYmoKPDwKL1R5cGUgL1BhZ2UKL1BhcmVudCAyIDAgUgovUmVzb3VyY2VzIDw8Ci9Gb250IDw8Ci9GMSA0IDAgUgo+Pgo+PgovTWVkaWFCb3ggWzAgMCA2MTIgNzkyXQovQ29udGVudHMgNSAwIFIKPj4KZW5kb2JqCjQgMCBvYmoKPDwKL1R5cGUgL0ZvbnQKL1N1YnR5cGUgL1R5cGUxCi9CYXNlRm9udCAvSGVsdmV0aWNhCj4+CmVuZG9iago1IDAgb2JqCjw8Ci9MZW5ndGggNDQKPj4Kc3RyZWFtCkJUCi9GMSAyNCBUZgo1MCA3MDAgVGQKKENyZWRlbnRpYWwgUERGKSBUagpFVApzdHJlYW0KZW5kb2JqCnhyZWYKMCA2CjAwMDAwMDAwMDAgNjU1MzUgZgowMDAwMDAwMDE1IDAwMDAwIG4KMDAwMDAwMDA2NiAwMDAwMCBuCjAwMDAwMDAxMjUgMDAwMDAgbgowMDAwMDAwMjc5IDAwMDAwIG4KMDAwMDAwMDM3NiAwMDAwMCBuCnRyYWlsZXIKPDwKL1NpemUgNgovUm9vdCAxIDAgUgo+PgpzdGFydHhyZWYKNDcwCiUlRU9G`

    // Open PDF in new tab
    const newWindow = window.open('', '_blank')
    if (newWindow) {
      newWindow.document.write(`
        <html>
          <head>
            <title>Credential PDF - ${credential.credentialName}</title>
            <style>
              body { margin: 0; padding: 0; }
              iframe { width: 100vw; height: 100vh; border: none; }
            </style>
          </head>
          <body>
            <iframe src="${pdfUrl}" type="application/pdf"></iframe>
          </body>
        </html>
      `)
      newWindow.document.close()
    } else {
      toast.error('Please allow pop-ups to view the PDF')
    }
  }

  const handleDownloadCredential = (credential: Credential) => {
    // Simulate PDF download
    toast.success(`Downloaded credential: ${credential.credentialName}`)
    // In real implementation, this would generate and download a PDF
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Student Dashboard</h1>
          <p className="text-muted-foreground">
            View and manage your academic credentials
          </p>
        </div>
        <Button onClick={() => setIsApplicationOpen(true)} className="gap-2">
          <BriefcaseIcon className="h-4 w-4" />
          Submit Application
        </Button>
      </div>

      {/* Dashboard Overview */}
      <div className="grid gap-4 md:grid-cols-1">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Credentials Earned
            </CardTitle>
            <FileTextIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {studentCredentials.length}
            </div>
            <p className="text-xs text-muted-foreground">
              Academic credentials in your wallet
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Credentials Table */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold">Your Credentials</h2>
            <p className="text-sm text-muted-foreground">
              {studentCredentials.length} credentials earned
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardDescription>
                View and download all your earned credentials
              </CardDescription>
              <div className="relative w-80">
                <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search by credential or institution name..."
                  value={credentialSearch}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {filteredCredentials.length > 0 ? (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Credential Name</TableHead>
                      <TableHead>Institution</TableHead>
                      <TableHead>Issue Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedCredentials.map((credential) => (
                      <TableRow key={credential.id}>
                        <TableCell className="font-medium">
                          {credential.credentialName}
                        </TableCell>
                        <TableCell>{credential.institutionName}</TableCell>
                        <TableCell>
                          <div className="flex items-center text-sm text-gray-600">
                            <CalendarIcon className="h-4 w-4 mr-2" />
                            {formatDate(credential.issueDate)}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleViewCredential(credential)}
                            >
                              <EyeIcon className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                handleDownloadCredential(credential)
                              }
                            >
                              <DownloadIcon className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-4">
                    <div className="text-sm text-muted-foreground">
                      Showing {startIndex + 1} to{' '}
                      {Math.min(
                        startIndex + itemsPerPage,
                        filteredCredentials.length
                      )}{' '}
                      of {filteredCredentials.length} credentials
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setCurrentPage((prev) => Math.max(prev - 1, 1))
                        }
                        disabled={currentPage === 1}
                      >
                        Previous
                      </Button>
                      <div className="flex items-center gap-1">
                        {Array.from(
                          { length: totalPages },
                          (_, i) => i + 1
                        ).map((page) => (
                          <Button
                            key={page}
                            variant={
                              currentPage === page ? 'default' : 'outline'
                            }
                            size="sm"
                            onClick={() => setCurrentPage(page)}
                            className="w-8 h-8 p-0"
                          >
                            {page}
                          </Button>
                        ))}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setCurrentPage((prev) =>
                            Math.min(prev + 1, totalPages)
                          )
                        }
                        disabled={currentPage === totalPages}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12">
                <FileTextIcon className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">
                  {credentialSearch
                    ? 'No matching credentials'
                    : 'No credentials found'}
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  {credentialSearch
                    ? 'Try adjusting your search terms'
                    : "You haven't earned any credentials yet"}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <StudentApplicationModal
        isOpen={isApplicationOpen}
        onOpenChange={setIsApplicationOpen}
        studentCredentials={studentCredentials}
      />
    </div>
  )
}
