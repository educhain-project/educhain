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
import type { StudentApplication } from '@/types'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'

type Props = {
  applications: StudentApplication[]
  isLoading: boolean
  error: string | null
}

export default function ApplicationsSection({
  applications,
  isLoading,
  error,
}: Props) {
  const [applicationSearch, setApplicationSearch] = useState('')

  const filteredApplications = useMemo(() => {
    const q = applicationSearch.toLowerCase()
    return applications.filter(
      (application) =>
        application.employerName.toLowerCase().includes(q) ||
        application.status.toLowerCase().includes(q) ||
        application.attachedCredentialNames.some((name) =>
          name.toLowerCase().includes(q)
        )
    )
  }, [applications, applicationSearch])

  const formatDate = (date: Date) => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }).format(date)
    } catch {
      return String(date)
    }
  }

  const handleViewResume = (application: StudentApplication) => {
    const pdfUrl = application.resumeUrl
    if (!pdfUrl) {
      toast.error('No resume URL available')
      return
    }

    const newWindow = window.open('', '_blank')
    if (newWindow) {
      newWindow.document.write(`
        <html>
          <head>
            <title>Resume - ${application.employerName}</title>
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
  const sanitizeFilename = (s: string) =>
    s
      .trim()
      .replace(/\s+/g, '_')
      .replace(/[^a-zA-Z0-9_\-\.]/g, '')
      .slice(0, 80)

  const handleDownloadResume = async (application: StudentApplication) => {
    try {
      const url = application.resumeUrl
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

      a.href = objectUrl

      const base =
        `${sanitizeFilename(application.employerName)}_application_` +
        formatDate(application.dateSent).replace(/ /g, '_') +
        '.pdf'
      a.download = base

      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(objectUrl)

      toast.success(`Downloaded application ${application.resumeFileName}`)
    } catch (error) {
      toast.error('Failed to download application document')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Submitted Applications</h2>
          <p className="text-sm text-muted-foreground">
            {filteredApplications.length} applications submitted
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between align-baseline">
            <div>
              View your applications, attached credentials, and resume actions
            </div>
            <div className="relative w-80">
              <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search by employer, status, or credential..."
                value={applicationSearch}
                onChange={(e) => setApplicationSearch(e.target.value)}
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
                Loading applications...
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
          ) : filteredApplications.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employer</TableHead>
                  <TableHead>Date Sent</TableHead>
                  <TableHead>Attached Credentials</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredApplications.map((app) => (
                  <TableRow key={app.id}>
                    <TableCell className="font-medium">
                      {app.employerName}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center text-sm text-gray-600">
                        <CalendarIcon className="h-4 w-4 mr-2" />
                        {formatDate(app.dateSent)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-gray-700 space-y-1">
                        {app.attachedCredentialNames.map((cred, idx) => (
                          <div key={idx}>{cred}</div>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          app.status === 'verified'
                            ? 'secondary'
                            : app.status === 'refuted'
                              ? 'destructive'
                              : 'outline'
                        }
                      >
                        {app.status.charAt(0).toUpperCase() +
                          app.status.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewResume(app)}
                          title="View resume"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDownloadResume(app)}
                          title="Download resume"
                        >
                          <DownloadIcon className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12">
              <FileTextIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">
                {applicationSearch
                  ? 'No matching applications'
                  : 'No applications found'}
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                {applicationSearch
                  ? 'Try adjusting your search terms'
                  : 'You have not submitted any applications yet'}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
