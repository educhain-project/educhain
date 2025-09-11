import { useState } from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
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
import {
  EyeIcon,
  DownloadIcon,
  SearchIcon,
  CalendarIcon,
  FileTextIcon,
  CopyIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import type { Credential } from '@/types'

interface IssuedCredentialsTableProps {
  credentials: Credential[]
}

export function IssuedCredentialsTable({
  credentials,
}: IssuedCredentialsTableProps) {
  const [credentialSearch, setCredentialSearch] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  // Filter credentials based on search
  const filteredCredentials = credentials.filter(
    (credential) =>
      credential.studentName
        .toLowerCase()
        .includes(credentialSearch.toLowerCase()) ||
      credential.credentialName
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

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(date)
  }

  const handleViewCredential = (credential: Credential) => {
    const pdfUrl = `data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iago8PAovVHlwZSAvQ2F0YWxvZwovUGFnZXMgMiAwIFIKPj4KZW5kb2JqCjIgMCBvYmoKPDwKL1R5cGUgL1BhZ2VzCi9LaWRzIFszIDAgUl0KL0NvdW50IDEKPD4KZW5kb2JqCjMgMCBvYmoKPDwKL1R5cGUgL1BhZ2UKL1BhcmVudCAyIDAgUgovUmVzb3VyY2VzIDw8Ci9Gb250IDw8Ci9GMSA0IDAgUgo+Pgo+PgovTWVkaWFCb3ggWzAgMCA2MTIgNzkyXQovQ29udGVudHMgNSAwIFIKPj4KZW5kb2JqCjQgMCBvYmoKPDwKL1R5cGUgL0ZvbnQKL1N1YnR5cGUgL1R5cGUxCi9CYXNlRm9udCAvSGVsdmV0aWNhCj4+CmVuZG9iago1IDAgb2JqCjw8Ci9MZW5ndGggNDQKPj4Kc3RyZWFtCkJUCi9GMSAyNCBUZgo1MCA3MDAgVGQKKENyZWRlbnRpYWwgUERGKSBUagpFVApzdHJlYW0KZW5kb2JqCnhyZWYKMCA2CjAwMDAwMDAwMDAgNjU1MzUgZgowMDAwMDAwMDE1IDAwMDAwIG4KMDAwMDAwMDA2NiAwMDAwMCBuCjAwMDAwMDAxMjUgMDAwMDAgbgowMDAwMDAwMjc5IDAwMDAwIG4KMDAwMDAwMDM3NiAwMDAwMCBuCnRyYWlsZXIKPDwKL1NpemUgNgovUm9vdCAxIDAgUgo+PgpzdGFydHhyZWYKNDcwCiUlRU9G`

    const newWindow = window.open('', '_blank')
    if (newWindow) {
      newWindow.document.write(`
        <html>
          <head>
            <title>Credential PDF - ${credential.studentName}</title>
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
    toast.success(`Downloaded credential for ${credential.studentName}`)
  }

  const handleCopyAddress = (address: string) => {
    navigator.clipboard
      .writeText(address)
      .then(() => {
        toast.success('Wallet address copied to clipboard')
      })
      .catch(() => {
        toast.error('Failed to copy wallet address')
      })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Issued Credentials</h2>
          <p className="text-sm text-muted-foreground">
            {credentials.length} credentials issued in total
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardDescription>
              View and manage all credentials you&apos;ve issued
            </CardDescription>
            <div className="relative w-80">
              <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search by student name or credential name..."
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
                    <TableHead>Student Name</TableHead>
                    <TableHead>Credential Name</TableHead>
                    <TableHead>Issue Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedCredentials.map((credential) => (
                    <TableRow key={credential.id}>
                      <TableCell className="font-medium">
                        <div>
                          <div className="font-medium">
                            {credential.studentName}
                          </div>
                          <div className="flex items-center gap-1 text-xs font-mono text-muted-foreground mt-1">
                            <span>
                              {credential.studentAddress.slice(0, 6)}...
                              {credential.studentAddress.slice(-4)}
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-4 w-4 p-0"
                              onClick={() =>
                                handleCopyAddress(credential.studentAddress)
                              }
                            >
                              <CopyIcon className="h-1.5 w-1.5" />
                            </Button>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{credential.credentialName}</TableCell>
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
                            onClick={() => handleDownloadCredential(credential)}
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
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                        (page) => (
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
                        )
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setCurrentPage((prev) => Math.min(prev + 1, totalPages))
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
                  : 'No credentials issued yet'}
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                {credentialSearch
                  ? 'Try adjusting your search terms'
                  : 'Start by issuing your first credential'}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
