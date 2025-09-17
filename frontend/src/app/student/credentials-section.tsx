'use client'

import { useMemo, useState } from 'react'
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
  CalendarIcon,
  DownloadIcon,
  EyeIcon,
  FileTextIcon,
  SearchIcon,
} from 'lucide-react'
import type { Credential } from '@/types'
import { toast } from 'sonner'
import { IPFS_GATEWAY } from '@/constants'

type Props = {
  credentials: Credential[]
  isLoading: boolean
  error: string | null
}

export default function CredentialsSection({
  credentials,
  isLoading,
  error,
}: Props) {
  const [credentialSearch, setCredentialSearch] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  const filteredCredentials = useMemo(() => {
    const q = credentialSearch.toLowerCase()
    return credentials.filter(
      (credential) =>
        credential.credentialName.toLowerCase().includes(q) ||
        (credential.institutionName?.toLowerCase() || '').includes(q)
    )
  }, [credentials, credentialSearch])

  const totalPages = Math.ceil(filteredCredentials.length / itemsPerPage) || 1
  const startIndex = (currentPage - 1) * itemsPerPage
  const paginatedCredentials = filteredCredentials.slice(
    startIndex,
    startIndex + itemsPerPage
  )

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

  // Resolve a usable document URL for a credential, preferring embedded documentUrl,
  // then falling back to fetching metadata JSON via its ipfsHash (metadata CID).
  const resolveDocumentUrl = async (
    credential: Credential
  ): Promise<string | null> => {
    if (credential.documentUrl) return credential.documentUrl
    if (!credential.ipfsHash) return null
    try {
      const res = await fetch(`${IPFS_GATEWAY}${credential.ipfsHash}`)
      if (!res.ok) return null
      const meta = (await res.json()) as { documentCid?: string }
      if (meta?.documentCid) return `${IPFS_GATEWAY}${meta.documentCid}`
    } catch {
      // fallthrough
    }
    return null
  }

  const handleViewCredential = async (credential: Credential) => {
    const url = await resolveDocumentUrl(credential)
    if (!url) {
      toast.error('Document not available for this credential')
      return
    }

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
            <iframe src="${url}" type="application/pdf"></iframe>
          </body>
        </html>
      `)
      newWindow.document.close()
    } else {
      toast.error('Please allow pop-ups to view the PDF')
    }
  }
  const sanitizeFilename = (s: string) =>
    s
      .trim()
      .replace(/\s+/g, '_')
      .replace(/[^a-zA-Z0-9_\-\.]/g, '')
      .slice(0, 80)

  const handleDownloadCredential = async (credential: Credential) => {
    try {
      const url = await resolveDocumentUrl(credential)
      if (!url) {
        toast.error('Document not available for this credential')
        return
      }

      const res = await fetch(url)
      if (!res.ok) {
        toast.error('Failed to download credential document')
        return
      }
      const blob = await res.blob()
      const objectUrl = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      const base =
        `${sanitizeFilename(credential.studentName || 'student')}` +
        `_${sanitizeFilename(credential.credentialName || 'credential')}.pdf`
      a.href = objectUrl
      a.download = base
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(objectUrl)

      toast.success(`Downloaded credential for ${credential.studentName}`)
    } catch {
      toast.error('Failed to download credential document')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Your Credentials</h2>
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
          {isLoading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
              <p className="mt-2 text-sm text-gray-500">
                Loading credentials...
              </p>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-sm text-red-600">{error}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.location.reload()}
                className="mt-2"
              >
                Retry
              </Button>
            </div>
          ) : filteredCredentials.length > 0 ? (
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
  )
}
