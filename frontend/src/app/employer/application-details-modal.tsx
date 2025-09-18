'use client'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge, badgeVariants } from '@/components/ui/badge'
import type { Credential, StudentApplication } from '@/types'
import { CalendarIcon, DownloadIcon, EyeIcon, FileTextIcon } from 'lucide-react'
import type { VariantProps } from 'class-variance-authority'
import { toast } from 'sonner'
import { IPFS_GATEWAY } from '@/constants'

type BadgeVariant = VariantProps<typeof badgeVariants>['variant']

type Props = {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  application: StudentApplication | null
  attachedCredentials: Credential[]
}

export default function EmployerApplicationDetailsModal({
  isOpen,
  onOpenChange,
  application,
  attachedCredentials,
}: Props) {
  const formatDate = (date?: Date) => {
    if (!date) return '-'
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

  const statusBadgeVariant: BadgeVariant =
    application?.status === 'verified'
      ? 'success'
      : application?.status === 'refuted'
        ? 'destructive'
        : 'outline'

  const truncateAddress = (addr?: string) => {
    if (!addr) return '-'
    if (addr.length <= 10) return addr
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`
  }

  const handleViewResume = async (application: StudentApplication) => {
    const applicationCid = application.cid
    if (!applicationCid) {
      toast.error('No application CID available')
      return
    }

    try {
      const res = await fetch(`${IPFS_GATEWAY}${applicationCid}`)

      if (!res.ok) {
        toast.error('Failed to fetch application data from IPFS')
        return
      }

      // Get the content type to determine how to display
      const contentType = res.headers.get('content-type') || ''

      if (
        contentType.includes('application/json') ||
        contentType.includes('text/')
      ) {
        // Handle JSON or text content
        const text = await res.text()
        let displayData

        try {
          // Try to parse as JSON
          displayData = JSON.parse(text)
        } catch {
          // If not JSON, display as text
          displayData = text
        }

        const json =
          typeof displayData === 'string'
            ? displayData
            : JSON.stringify(displayData, null, 2)

        const newWindow = window.open('', '_blank')
        if (newWindow) {
          newWindow.document.write(`
            <html>
              <head>
                <title>Application - IPFS Content</title>
                <style>
                  body { margin: 0; padding: 1rem; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace; background: #0b1020; color: #e6edf3; }
                  pre { white-space: pre-wrap; word-wrap: break-word; }
                </style>
              </head>
              <body>
                <h3>Application Resume</h3>
                <p><strong>IPFS Hash:</strong> ${applicationCid}</p>
                <pre>${json}</pre>
              </body>
            </html>
          `)
          newWindow.document.close()
        }
      } else {
        // For other content types (images, PDFs, etc.), display in iframe
        const newWindow = window.open('', '_blank')
        if (newWindow) {
          newWindow.document.write(`
            <html>
              <head>
                <style>
                  body { margin: 0; padding: 0; }
                  iframe { width: 100vw; height: 100vh; border: none; }
                </style>
              </head>
              <body>
                <iframe src="${IPFS_GATEWAY}${applicationCid}" type="application/pdf"></iframe>
              </body>
            </html>
          `)
          newWindow.document.close()
        }
      }
    } catch {
      toast.error('Failed to fetch application data from IPFS')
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
      const applicationCid = application.cid
      if (!applicationCid) {
        toast.error('No application CID available')
        return
      }

      const res = await fetch(`${IPFS_GATEWAY}${applicationCid}`)

      if (!res.ok) {
        toast.error('Failed to download application document')
        return
      }

      const blob = await res.blob()
      const objectUrl = window.URL.createObjectURL(blob)
      const a = document.createElement('a')

      a.href = objectUrl

      const base =
        `${sanitizeFilename(application.employerName || 'employer')}_application_` +
        formatDate(application.dateSent).replace(/ /g, '_') +
        '.pdf'
      a.download = base

      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(objectUrl)

      toast.success(`Downloaded application ${application.resumeFileName}`)
    } catch {
      toast.error('Failed to download application document')
    }
  }

  const handleViewCredential = async (cred: Credential) => {
    const hasDoc = !!cred.documentUrl
    if (hasDoc) {
      const w = window.open('', '_blank')
      if (w) {
        w.document.write(`
          <html>
            <head>
              <title>${cred.credentialName} - Document</title>
              <style>
                body { margin: 0; padding: 0; }
                iframe { width: 100vw; height: 100vh; border: none; }
              </style>
            </head>
            <body>
              <iframe src="${cred.documentUrl}" />
            </body>
          </html>
        `)
        w.document.close()
      }
      return
    }

    // Check if we have an IPFS CID to fetch data from
    const credentialCid = cred.cid || cred.ipfsHash
    if (credentialCid) {
      try {
        const res = await fetch(`${IPFS_GATEWAY}${credentialCid}`)

        if (!res.ok) {
          toast.error('Failed to fetch credential data from IPFS')
          return
        }

        // Get the credential metadata
        const credentialData = await res.json()

        // Check if we have a documentCid to fetch the actual document
        if (credentialData.documentCid) {
          // Fetch the actual credential document
          const docRes = await fetch(
            `${IPFS_GATEWAY}${credentialData.documentCid}`
          )

          if (!docRes.ok) {
            toast.error('Failed to fetch credential document from IPFS')
            return
          }

          // Get the content type of the document
          const contentType = docRes.headers.get('content-type') || ''

          if (
            contentType.includes('application/json') ||
            contentType.includes('text/')
          ) {
            // Handle JSON or text document
            const text = await docRes.text()
            let displayData

            try {
              displayData = JSON.parse(text)
            } catch {
              displayData = text
            }

            const json =
              typeof displayData === 'string'
                ? displayData
                : JSON.stringify(displayData, null, 2)

            const w = window.open('', '_blank')
            if (w) {
              w.document.write(`
                <html>
                  <head>
                    <title>${cred.credentialName} - Document</title>
                    <style>
                      body { margin: 0; padding: 1rem; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace; background: #0b1020; color: #e6edf3; }
                      pre { white-space: pre-wrap; word-wrap: break-word; }
                    </style>
                  </head>
                  <body>
                    <h3>${cred.credentialName} - Document</h3>
                    <p><strong>Document CID:</strong> ${credentialData.documentCid}</p>
                    <pre>${json}</pre>
                  </body>
                </html>
              `)
              w.document.close()
            }
          } else {
            // For other content types (images, PDFs, etc.), display in iframe
            const w = window.open('', '_blank')
            if (w) {
              w.document.write(`
                <html>
                  <head>
                    <title>${cred.credentialName} - Document</title>
                    <style>
                      body { margin: 0; padding: 0; }
                      iframe { width: 100vw; height: 100vh; border: none; }
                    </style>
                  </head>
                  <body>
                    <iframe src="${IPFS_GATEWAY}${credentialData.documentCid}" />
                  </body>
                </html>
              `)
              w.document.close()
            }
          }
        } else {
          // If no documentCid, show the credential metadata instead
          const json = JSON.stringify(credentialData, null, 2)

          const w = window.open('', '_blank')
          if (w) {
            w.document.write(`
              <html>
                <head>
                  <title>${cred.credentialName} - Metadata</title>
                  <style>
                    body { margin: 0; padding: 1rem; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace; background: #0b1020; color: #e6edf3; }
                    pre { white-space: pre-wrap; word-wrap: break-word; }
                  </style>
                </head>
                <body>
                  <h3>${cred.credentialName} - Metadata</h3>
                  <p><strong>IPFS Hash:</strong> ${credentialCid}</p>
                  <p><strong>Note:</strong> No document CID found in metadata</p>
                  <pre>${json}</pre>
                </body>
              </html>
            `)
            w.document.close()
          }
        }
      } catch {
        toast.error('Failed to fetch credential data from IPFS')
        return
      }
      return
    }

    // Fallback to JSON view with available data
    const json = JSON.stringify(
      {
        id: cred.id,
        credentialName: cred.credentialName,
        institutionName: cred.institutionName,
        studentName: cred.studentName,
        issueDate: cred.issueDate,
        status: cred.status,
        details: cred.credentialDetails,
        cid: credentialCid || 'Not available',
      },
      null,
      2
    )
    const w = window.open('', '_blank')
    if (w) {
      w.document.write(`
        <html>
          <head>
            <title>${cred.credentialName} - Details</title>
            <style>
              body { margin: 0; padding: 1rem; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace; background: #0b1020; color: #e6edf3; }
              pre { white-space: pre-wrap; word-wrap: break-word; }
            </style>
          </head>
          <body>
            <h3>${cred.credentialName}</h3>
            <p><strong>Note:</strong> No IPFS data available</p>
            <pre>${json}</pre>
          </body>
        </html>
      `)
      w.document.close()
    }
  }

  const handleDownloadCredential = async (cred: Credential) => {
    try {
      if (cred.documentUrl) {
        const a = document.createElement('a')
        a.href = cred.documentUrl
        a.download = `${cred.credentialName.replace(/\s+/g, '_')}.pdf`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        return
      }

      // Use the CID from the credential to fetch from IPFS
      const credentialCid = cred.cid || cred.ipfsHash
      if (!credentialCid) {
        toast.error('No IPFS hash available for this credential')
        return
      }

      const res = await fetch(`${IPFS_GATEWAY}${credentialCid}`)

      if (!res.ok) {
        toast.error('Failed to download credential document')
        return
      }

      // Get the credential metadata
      const credentialData = await res.json()

      // Check if we have a documentCid to download the actual document
      if (credentialData.documentCid) {
        // Fetch the actual credential document
        const docRes = await fetch(
          `${IPFS_GATEWAY}${credentialData.documentCid}`
        )

        if (!docRes.ok) {
          toast.error('Failed to download credential document from IPFS')
          return
        }

        // Download the document
        const blob = await docRes.blob()
        const objectUrl = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = objectUrl

        // Determine file extension based on content type
        const contentType = docRes.headers.get('content-type') || ''
        let extension = '.bin' // Default extension

        if (contentType.includes('application/pdf')) {
          extension = '.pdf'
        } else if (contentType.includes('image/png')) {
          extension = '.png'
        } else if (contentType.includes('image/jpeg')) {
          extension = '.jpg'
        } else if (
          contentType.includes('application/json') ||
          contentType.includes('text/')
        ) {
          extension = '.json'
        }

        a.download = `${cred.credentialName.replace(/\s+/g, '_')}_document${extension}`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        window.URL.revokeObjectURL(objectUrl)
        toast.success(`Downloaded credential document: ${cred.credentialName}`)
      } else {
        // If no documentCid, download the metadata instead
        const blob = await res.blob()
        const objectUrl = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = objectUrl
        a.download = `${cred.credentialName.replace(/\s+/g, '_')}_metadata.json`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        window.URL.revokeObjectURL(objectUrl)
        toast.success(`Downloaded credential metadata: ${cred.credentialName}`)
      }
    } catch {
      toast.error('Failed to download credential')
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Application Details</DialogTitle>
          <DialogDescription>
            View application information, resume, and attached credentials.
          </DialogDescription>
        </DialogHeader>

        {!application ? (
          <div className="text-sm text-muted-foreground">
            No application selected.
          </div>
        ) : (
          <div className="space-y-6">
            {/* Application Info */}
            <section className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Applicant</p>
                <div className="flex flex-col">
                  <span className="font-medium">
                    {application.studentName ?? '—'}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {truncateAddress(application.studentAddress)}
                  </span>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Date Sent</p>
                <p className="flex items-center gap-2">
                  <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                  <span>{formatDate(application.dateSent)}</span>
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Status</p>
                <Badge variant={statusBadgeVariant}>
                  {application.status.charAt(0).toUpperCase() +
                    application.status.slice(1)}
                </Badge>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Resume</p>
                <p className="font-medium break-all">
                  {application.resumeFileName}
                </p>
                <div className="flex gap-1 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleViewResume(application)}
                    title="View resume"
                  >
                    <EyeIcon className="h-4 w-4 mr-2" />
                    View
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDownloadResume(application)}
                    title="Download resume"
                  >
                    <DownloadIcon className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                </div>
              </div>
            </section>

            {/* Attached Credentials */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <FileTextIcon className="h-4 w-4 text-muted-foreground" />
                <h3 className="text-sm font-semibold">
                  Attached Credentials ({attachedCredentials.length})
                </h3>
              </div>

              {attachedCredentials.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No credentials attached.
                </p>
              ) : (
                <div className="max-h-64 overflow-y-auto rounded-md border divide-y">
                  {attachedCredentials.map((cred) => (
                    <div
                      key={cred.id}
                      className="p-3 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <p className="text-sm font-medium">
                          {cred.credentialName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {cred.institutionName} • Issued{' '}
                          {formatDate(cred.issueDate)}
                        </p>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewCredential(cred)}
                          title="View credential"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDownloadCredential(cred)}
                          title="Download credential"
                        >
                          <DownloadIcon className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
